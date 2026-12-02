import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RISK_MODEL_CONFIG } from "../src/config/risk.config.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../public/data");
const CACHE_DIR = path.resolve(__dirname, "./cache");

const DEG_TO_RAD = Math.PI / 180;
const METERS_PER_LAT = 111320;
const METERS_PER_LNG = 111320 * Math.cos(12.97 * DEG_TO_RAD);

function distMetersFast(lng1, lat1, lng2, lat2) {
  const dx = (lng2 - lng1) * METERS_PER_LNG;
  const dy = (lat2 - lat1) * METERS_PER_LAT;
  return Math.hypot(dx, dy);
}

function pointToSegmentDistMeters(px, py, ax, ay, bx, by) {
  const ux = (px - ax) * METERS_PER_LNG;
  const uy = (py - ay) * METERS_PER_LAT;
  const vx = (bx - ax) * METERS_PER_LNG;
  const vy = (by - ay) * METERS_PER_LAT;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 1e-6) return Math.hypot(ux, uy);
  const t = Math.max(0, Math.min(1, (ux * vx + uy * vy) / lenSq));
  const cx = ux - t * vx;
  const cy = uy - t * vy;
  return Math.hypot(cx, cy);
}

async function loadOrFetchDem(bounds) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const cachePath = path.join(CACHE_DIR, "srtm30m-30x30.json");
  if (fs.existsSync(cachePath)) {
    const cached = JSON.parse(fs.readFileSync(cachePath, "utf8"));
    if (Array.isArray(cached.elevations) && cached.elevations.length === 30 * 30) {
      console.log(`Using cached DEM (${cached.source}).`);
      return cached;
    }
  }

  const nx = 30;
  const ny = 30;
  const coords = [];
  for (let r = 0; r < ny; r++) {
    const lat = bounds.minLat + (r / (ny - 1)) * (bounds.maxLat - bounds.minLat);
    for (let c = 0; c < nx; c++) {
      const lng = bounds.minLng + (c / (nx - 1)) * (bounds.maxLng - bounds.minLng);
      coords.push({ lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) });
    }
  }

  const elevations = [];
  let source = "SRTM 30m DEM via OpenTopoData (one-time offline extract)";
  try {
    for (let i = 0; i < coords.length; i += 100) {
      const batch = coords.slice(i, i + 100);
      const locParam = batch.map((p) => `${p.lat},${p.lng}`).join("|");
      const url = `https://api.opentopodata.org/v1/srtm30m?locations=${encodeURIComponent(locParam)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`OpenTopoData ${res.status}`);
      const json = await res.json();
      if (!Array.isArray(json.results) || json.results.length !== batch.length) {
        throw new Error("Incomplete SRTM results");
      }
      for (const item of json.results) {
        elevations.push(Number(item.elevation ?? 900));
      }
      if (i + 100 < coords.length) {
        await new Promise((r) => setTimeout(r, 1150));
      }
    }
    const payload = { source, nx, ny, bounds, elevations, fetchedAt: new Date().toISOString() };
    fs.writeFileSync(cachePath, JSON.stringify(payload));
    console.log(`Fetched ${elevations.length} SRTM 30m DEM points.`);
    return payload;
  } catch (err) {
    console.warn("SRTM DEM fetch unavailable, falling back to plateau relief:", err.message);
    elevations.length = 0;
    source = "Fallback analytical plateau relief (DEM offline)";
    for (const p of coords) {
      const dxBel = (p.lng - 77.685) / 0.055;
      const dyBel = (p.lat - 12.925) / 0.045;
      const dxHeb = (p.lng - 77.605) / 0.05;
      const dyHeb = (p.lat - 13.045) / 0.04;
      const dxRidge = (p.lng - 77.59) / 0.12;
      const dyRidge = (p.lat - 12.98) / 0.11;
      const elev =
        904 +
        22 * Math.exp(-(dxRidge * dxRidge + dyRidge * dyRidge)) -
        16 * Math.exp(-(dxBel * dxBel + dyBel * dyBel)) -
        13 * Math.exp(-(dxHeb * dxHeb + dyHeb * dyHeb));
      elevations.push(Number(elev.toFixed(1)));
    }
    return { source, nx, ny, bounds, elevations };
  }
}

function sampleDemBilinear(dem, lng, lat) {
  const { nx, ny, bounds, elevations } = dem;
  const fx = Math.max(0, Math.min(nx - 1, ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * (nx - 1)));
  const fy = Math.max(0, Math.min(ny - 1, ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * (ny - 1)));
  const ix = Math.min(nx - 2, Math.floor(fx));
  const iy = Math.min(ny - 2, Math.floor(fy));
  const ax = fx - ix;
  const ay = fy - iy;
  const e00 = elevations[iy * nx + ix];
  const e10 = elevations[iy * nx + ix + 1];
  const e01 = elevations[(iy + 1) * nx + ix];
  const e11 = elevations[(iy + 1) * nx + ix + 1];
  return e00 * (1 - ax) * (1 - ay) + e10 * ax * (1 - ay) + e01 * (1 - ax) * ay + e11 * ax * ay;
}

function fallbackZoneName(lng, lat) {
  if (lat >= 13.02) return lng >= 77.60 ? "Yelahanka / Hebbal" : "Dasarahalli / North-West";
  if (lat <= 12.91) return lng >= 77.61 ? "Bommanahalli / HSR–Bellandur" : "South / Kengeri–RR Nagar";
  if (lng >= 77.66) return "Mahadevapura / Whitefield–ORR";
  if (lng <= 77.55) return "West / Vijayanagar–RR Nagar";
  return "Central / East–Koramangala";
}

async function main() {
  const { bounds, gridCols: cols, gridRows: rows } = RISK_MODEL_CONFIG;
  const drainsPath = path.join(DATA_DIR, "drains.geojson");
  const hotspotsPath = path.join(DATA_DIR, "hotspots.json");
  const waterPath = path.join(DATA_DIR, "osm-water.json");

  const drains = JSON.parse(fs.readFileSync(drainsPath, "utf8"));
  const hotspots = JSON.parse(fs.readFileSync(hotspotsPath, "utf8"));
  const waterData = fs.existsSync(waterPath)
    ? JSON.parse(fs.readFileSync(waterPath, "utf8"))
    : { source: "None", points: [] };

  const dem = await loadOrFetchDem(bounds);

  // Build drain segment spatial index (~0.005 deg buckets ~ 550 m)
  const BUCKET = 0.005;
  const drainBuckets = new Map();
  const segments = [];
  for (const f of drains.features || []) {
    const lines =
      f.geometry.type === "LineString"
        ? [f.geometry.coordinates]
        : f.geometry.type === "MultiLineString"
          ? f.geometry.coordinates
          : [];
    for (const line of lines) {
      for (let i = 0; i < line.length - 1; i++) {
        const [ax, ay] = line[i];
        const [bx, by] = line[i + 1];
        const lenM = distMetersFast(ax, ay, bx, by);
        if (lenM < 1) continue;
        const segIdx = segments.length;
        segments.push({ ax, ay, bx, by, lenM });
        const minBx = Math.floor(Math.min(ax, bx) / BUCKET);
        const maxBx = Math.floor(Math.max(ax, bx) / BUCKET);
        const minBy = Math.floor(Math.min(ay, by) / BUCKET);
        const maxBy = Math.floor(Math.max(ay, by) / BUCKET);
        for (let bxk = minBx; bxk <= maxBx; bxk++) {
          for (let byk = minBy; byk <= maxBy; byk++) {
            const key = `${bxk},${byk}`;
            if (!drainBuckets.has(key)) drainBuckets.set(key, []);
            drainBuckets.get(key).push(segIdx);
          }
        }
      }
    }
  }

  // Water point spatial index
  const waterPoints = waterData.points || [];
  const waterBuckets = new Map();
  for (let i = 0; i < waterPoints.length; i++) {
    const p = waterPoints[i];
    const key = `${Math.floor(p.lng / BUCKET)},${Math.floor(p.lat / BUCKET)}`;
    if (!waterBuckets.has(key)) waterBuckets.set(key, []);
    waterBuckets.get(key).push(i);
  }

  // Hotspot spatial index
  const hsBuckets = new Map();
  for (let i = 0; i < hotspots.length; i++) {
    const h = hotspots[i];
    const key = `${Math.floor(h.lng / BUCKET)},${Math.floor(h.lat / BUCKET)}`;
    if (!hsBuckets.has(key)) hsBuckets.set(key, []);
    hsBuckets.get(key).push(i);
  }

  const total = cols * rows;
  const rawElev = new Float32Array(total);
  const elev = new Array(total);
  const lownessDm = new Array(total);
  const drainDist = new Array(total);
  const drainDensity = new Array(total);
  const waterDist = new Array(total);
  const hotspot = new Array(total);
  const zoneIdx = new Array(total);
  const zonesList = [];
  const zoneMap = new Map();

  const getZoneId = (name) => {
    if (!zoneMap.has(name)) {
      zoneMap.set(name, zonesList.length);
      zonesList.push(name);
    }
    return zoneMap.get(name);
  };

  for (let r = 0; r < rows; r++) {
    const lat = bounds.minLat + ((r + 0.5) / rows) * (bounds.maxLat - bounds.minLat);
    for (let c = 0; c < cols; c++) {
      const lng = bounds.minLng + ((c + 0.5) / cols) * (bounds.maxLng - bounds.minLng);
      const idx = r * cols + c;
      const eVal = sampleDemBilinear(dem, lng, lat);
      rawElev[idx] = eVal;
      elev[idx] = Math.round(eVal);
    }
  }

  // 500 m neighborhood mean via 2D integral image (R=4 cells ~ 440-480 m)
  const R = 4;
  const stride = cols + 1;
  const integral = new Float64Array((rows + 1) * stride);
  for (let r = 0; r < rows; r++) {
    let rowSum = 0;
    for (let c = 0; c < cols; c++) {
      rowSum += rawElev[r * cols + c];
      integral[(r + 1) * stride + (c + 1)] = integral[r * stride + (c + 1)] + rowSum;
    }
  }

  for (let r = 0; r < rows; r++) {
    const lat = bounds.minLat + ((r + 0.5) / rows) * (bounds.maxLat - bounds.minLat);
    const r0 = Math.max(0, r - R);
    const r1 = Math.min(rows - 1, r + R);

    for (let c = 0; c < cols; c++) {
      const lng = bounds.minLng + ((c + 0.5) / cols) * (bounds.maxLng - bounds.minLng);
      const idx = r * cols + c;

      const c0 = Math.max(0, c - R);
      const c1 = Math.min(cols - 1, c + R);
      const count = (r1 - r0 + 1) * (c1 - c0 + 1);
      const mean500 =
        (integral[(r1 + 1) * stride + (c1 + 1)] -
          integral[r0 * stride + (c1 + 1)] -
          integral[(r1 + 1) * stride + c0] +
          integral[r0 * stride + c0]) /
        count;
      lownessDm[idx] = Math.round((rawElev[idx] - mean500) * 10);

      const bx = Math.floor(lng / BUCKET);
      const by = Math.floor(lat / BUCKET);

      // Drain dist + density within 300 m
      let minDDist = 999;
      let densM = 0;
      const seenSeg = new Set();
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const list = drainBuckets.get(`${bx + dx},${by + dy}`);
          if (!list) continue;
          for (const segId of list) {
            if (seenSeg.has(segId)) continue;
            seenSeg.add(segId);
            const s = segments[segId];
            const d = pointToSegmentDistMeters(lng, lat, s.ax, s.ay, s.bx, s.by);
            if (d < minDDist) minDDist = d;
            if (d <= 300) densM += Math.min(s.lenM, 300);
          }
        }
      }
      drainDist[idx] = Math.round(minDDist);
      drainDensity[idx] = Math.round(densM);

      // Water dist
      let minWDist = 999;
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          const list = waterBuckets.get(`${bx + dx},${by + dy}`);
          if (!list) continue;
          for (const wId of list) {
            const p = waterPoints[wId];
            const d = distMetersFast(lng, lat, p.lng, p.lat);
            if (d < minWDist) minWDist = d;
          }
        }
      }
      waterDist[idx] = Math.round(minWDist);

      // Hotspot within 150 m + nearest zone tag
      let isHs = 0;
      let nearestZone = null;
      let nearestHsDist = Infinity;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const list = hsBuckets.get(`${bx + dx},${by + dy}`);
          if (!list) continue;
          for (const hId of list) {
            const h = hotspots[hId];
            const d = distMetersFast(lng, lat, h.lng, h.lat);
            if (d <= 150) isHs = 1;
            if (d < nearestHsDist && (h.zone || h.wardName)) {
              nearestHsDist = d;
              nearestZone = h.zone ? `${h.zone} — ${h.wardName || "Bengaluru"}` : h.wardName;
            }
          }
        }
      }
      hotspot[idx] = isHs;
      zoneIdx[idx] = getZoneId(nearestZone && nearestHsDist <= 1800 ? nearestZone : fallbackZoneName(lng, lat));
    }
  }

  const out = {
    version: 1,
    bounds,
    cols,
    rows,
    cellSizeM: 115,
    sources: {
      dem: dem.source,
      drains: "OpenCity.in / KSRSAC Bengaluru Stormwater Drains (2022 KMLs)",
      water: waterData.source || "OpenStreetMap Overpass extract",
      hotspots: "BBMP Low Lying Areas + Flood Prone + KGIS Vulnerable Locations (2022)",
    },
    zones: zonesList,
    elev,
    lownessDm,
    drainDist,
    drainDensity,
    waterDist,
    hotspot,
    zoneIdx,
  };

  const outPath = path.join(DATA_DIR, "risk-grid.json");
  fs.writeFileSync(outPath, JSON.stringify(out));
  console.log(
    `Built risk-grid.json: ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB (${cols}x${rows} = ${total} cells, ${zonesList.length} zones)`,
  );
}

main();
