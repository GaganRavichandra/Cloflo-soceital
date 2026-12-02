import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BENGALURU_STORM_DRAINS } from "../src/data/bengaluruStormDrains.js";
import { BENGALURU_FLOOD_LOCATIONS } from "../src/data/bengaluruFloodLocations.js";
import { BENGALURU_HOTSPOTS } from "../src/config/bengaluruHotspots.js";
import { RISK_MODEL_CONFIG } from "../src/config/risk.config.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../public/data");

function simplifyLine(coords, tolerance = 0.00025) {
  if (!Array.isArray(coords) || coords.length <= 2) return coords || [];
  const out = [coords[0]];
  let last = coords[0];
  for (let i = 1; i < coords.length - 1; i++) {
    const dx = coords[i][0] - last[0];
    const dy = coords[i][1] - last[1];
    if (dx * dx + dy * dy >= tolerance * tolerance) {
      out.push(coords[i]);
      last = coords[i];
    }
  }
  out.push(coords[coords.length - 1]);
  return out.map(([lng, lat]) => [Number(lng.toFixed(5)), Number(lat.toFixed(5))]);
}

function buildDrainsGeoJson() {
  const features = [];
  for (const f of BENGALURU_STORM_DRAINS.features || []) {
    const h = f.properties?.hierarchy;
    const tol = h === "TERTIARY" ? 0.0005 : 0.0002;
    let geometry = f.geometry;
    if (geometry.type === "LineString") {
      geometry = { type: "LineString", coordinates: simplifyLine(geometry.coordinates, tol) };
    } else if (geometry.type === "MultiLineString") {
      geometry = {
        type: "MultiLineString",
        coordinates: geometry.coordinates.map((line) => simplifyLine(line, tol)),
      };
    }
    features.push({
      type: "Feature",
      properties: { id: f.properties?.id, hierarchy: h },
      geometry,
    });
  }
  return {
    type: "FeatureCollection",
    metadata: {
      source: "OpenCity.in / KSRSAC Bengaluru Stormwater Drains (2022 KMLs)",
      disclaimer: "Mapped drain centerline locations only; does not represent capacity or condition.",
      count: features.length,
    },
    features,
  };
}

function buildHotspotsJson() {
  const list = [];
  const seen = new Set();

  for (const h of BENGALURU_HOTSPOTS) {
    const key = `${h.coordinates[0].toFixed(4)},${h.coordinates[1].toFixed(4)}`;
    seen.add(key);
    list.push({
      id: h.id,
      name: h.name,
      lat: h.coordinates[1],
      lng: h.coordinates[0],
      wardName: h.locality || null,
      zone: null,
      sourceUrl: "https://data.opencity.in/dataset/bengaluru-flooding-locations",
      date: "2022",
      approximate: false,
    });
  }

  for (const f of BENGALURU_FLOOD_LOCATIONS.features || []) {
    const [lng, lat] = f.geometry?.coordinates || [];
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    const key = `${lng.toFixed(4)},${lat.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      id: f.properties?.id || `hs_${list.length}`,
      name: (f.properties?.name || "Bengaluru flood-prone location").trim(),
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      wardName: f.properties?.ward_name || null,
      zone: f.properties?.zone || null,
      sourceUrl:
        f.properties?.source_file === "BBMP Low Lying Areas.kml"
          ? "https://data.opencity.in/dataset/bbmp-low-lying-areas"
          : "https://data.opencity.in/dataset/bengaluru-flood-prone-locations",
      date: "2022",
      approximate: false,
    });
  }

  return list;
}

function buildRainGridJson() {
  const { bounds, rainGridCols, rainGridRows } = RISK_MODEL_CONFIG;
  const cells = [];
  for (let r = 0; r < rainGridRows; r++) {
    const lat =
      bounds.minLat + ((r + 0.5) / rainGridRows) * (bounds.maxLat - bounds.minLat);
    for (let c = 0; c < rainGridCols; c++) {
      const lng =
        bounds.minLng + ((c + 0.5) / rainGridCols) * (bounds.maxLng - bounds.minLng);
      cells.push({
        id: `r${r}_c${c}`,
        lat: Number(lat.toFixed(4)),
        lng: Number(lng.toFixed(4)),
      });
    }
  }
  return {
    cols: rainGridCols,
    rows: rainGridRows,
    approxSpacingKm: 3.5,
    cells,
  };
}

async function fetchOsmWaterOffline() {
  const cachePath = path.join(OUT_DIR, "osm-water.json");
  if (fs.existsSync(cachePath)) {
    const cached = JSON.parse(fs.readFileSync(cachePath, "utf8"));
    if (Array.isArray(cached.points) && cached.points.length > 0) {
      console.log(`Using cached OSM water points (${cached.points.length})`);
      return cached;
    }
  }

  const query = `[out:json][timeout:20];(way["natural"="water"]["name"](12.83,77.46,13.14,77.78);relation["natural"="water"]["name"](12.83,77.46,13.14,77.78);way["landuse"="reservoir"](12.83,77.46,13.14,77.78););out center;`;
  const endpoints = [
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://lz4.overpass-api.de/api/interpreter",
  ];
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "Accept": "application/json",
          "User-Agent": "bits2wave-offline-builder/2.0",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      const json = await res.json();
      const points = [];
      for (const el of json.elements || []) {
        const lat = el.center?.lat ?? el.lat;
        const lng = el.center?.lon ?? el.lon;
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          points.push({
            name: el.tags?.name || "Water body",
            lat: Number(lat.toFixed(5)),
            lng: Number(lng.toFixed(5)),
          });
        }
      }
      const payload = {
        source: "© OpenStreetMap contributors (Overpass one-time extract)",
        fetchedAt: new Date().toISOString(),
        points,
      };
      fs.writeFileSync(cachePath, JSON.stringify(payload));
      console.log(`Fetched ${points.length} OSM water features offline from ${endpoint}.`);
      return payload;
    } catch (err) {
      console.warn(`OSM Overpass (${endpoint}) unavailable:`, err.message);
    }
  }
  return { source: "Unavailable", points: [] };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const drains = buildDrainsGeoJson();
  const drainsPath = path.join(OUT_DIR, "drains.geojson");
  fs.writeFileSync(drainsPath, JSON.stringify(drains));

  const hotspots = buildHotspotsJson();
  const hotspotsPath = path.join(OUT_DIR, "hotspots.json");
  fs.writeFileSync(hotspotsPath, JSON.stringify(hotspots, null, 2));

  const rainGrid = buildRainGridJson();
  const rainGridPath = path.join(OUT_DIR, "rain-grid.json");
  fs.writeFileSync(rainGridPath, JSON.stringify(rainGrid, null, 2));

  await fetchOsmWaterOffline();

  console.log("Static data written to public/data/:");
  console.log(`- drains.geojson: ${(fs.statSync(drainsPath).size / 1024).toFixed(1)} KB (${drains.features.length} features)`);
  console.log(`- hotspots.json: ${(fs.statSync(hotspotsPath).size / 1024).toFixed(1)} KB (${hotspots.length} spots)`);
  console.log(`- rain-grid.json: ${(fs.statSync(rainGridPath).size / 1024).toFixed(1)} KB (${rainGrid.cells.length} cells)`);
}

main();
