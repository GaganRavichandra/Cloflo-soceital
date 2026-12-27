import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MAPBOX_CONFIG, hasValidMapboxToken } from "@/config/apis";
import { computeCellScore, coordToCellIndex, type RiskGridData } from "@/engine/riskEngine";
import type { GeoJsonFeatureCollection } from "@/types/geo";
import {
  buildBlockBoundaryGeoJSON,
  classifyThreeTierBuildingRisk,
  computeBlockBounds,
  lookupBlockCellDepth,
  pooledCellsToGeoJSON,
  simulateBlock24Hours,
} from "@/utils/geo";
import { queryBlockBuildingFeatures, resolveRunTargetHour } from "@/utils/insights/blockAnalysis";
import { getPolygonCentroid } from "@/utils/insights/geometry";
import {
  clearIntegratedAnalysisLayers,
  registerIntegratedAnalysisLayers,
  setAnalysisSourceData,
} from "@/utils/insights/insightsMapLayers";
import { aggregateBlockFootprints } from "@/utils/insights/rwhEngine";
import { HARVEST_QUERY_ZOOM } from "@/config/rwhEngineConfig";
import MapControlStack from "./MapControlStack";

export interface MapPinItem {
  id: string;
  lng: number;
  lat: number;
  label?: string;
  color: string;
  unverified?: boolean;
}

export interface MapRouteHazard {
  lng: number;
  lat: number;
  level: string;
  kind: string;
  label: string;
}

export interface MapRouteLine {
  id: string;
  coordinates: [number, number][];
  color: string;
  selected?: boolean;
  durationMin?: number;
  riskLevel?: string;
  label?: string;
  hazards?: MapRouteHazard[];
}

export interface BlockSimulationStats {
  maxDepthM: number;
  floodedCells: number;
  buildingsAtRisk: number;
}

export interface HarvestFootprintStats {
  buildingCount: number;
  totalRoofAreaSqM: number;
}

export interface BengaluruMapViewProps {
  activeScreen: "home" | "my-area" | "route" | "report" | "harvest" | "authority" | "about";
  center?: [number, number] | null;
  blockCenter?: [number, number] | null;
  riskGrid?: RiskGridData | null;
  riskGeoJson?: GeoJsonFeatureCollection | null;
  drainsGeoJson?: GeoJsonFeatureCollection | null;
  hotspots?: Array<{ lat: number; lng: number; name?: string }>;
  showDrains?: boolean;
  showReports?: boolean;
  routes?: MapRouteLine[];
  pins?: MapPinItem[];
  activeRainMmHr?: number;
  panelOpen?: boolean;
  isLocating?: boolean;
  locateNotice?: string | null;
  isNavigating?: boolean;
  navFollowUser?: boolean;
  navHeadingUp?: boolean;
  userGpsLocation?: [number, number] | null;
  userGpsHeading?: number | null;
  userGpsAccuracyM?: number | null;
  onMapUserDrag?: () => void;
  onRecenterNav?: () => void;
  onToggleNavHeading?: () => void;
  onDismissLocateNotice?: () => void;
  onLocateMe?: () => void;
  onBlockSimStats?: (stats: BlockSimulationStats | null) => void;
  onHarvestFootprintsChange?: (stats: HarvestFootprintStats | null) => void;
  onSelectRoute?: (id: string) => void;
  onMapClick?: (coords: [number, number]) => void;
}

const EMPTY_FC: GeoJsonFeatureCollection = { type: "FeatureCollection", features: [] };

/** Creates a crisp Google Maps-style navigation chevron puck + forward direction cone. */
function createNavArrowImageData(): ImageData | null {
  if (typeof document === "undefined") return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;

  // Soft directional beam cone pointing straight UP (0 deg = north in image space)
  const coneGrad = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy - 6, 56);
  coneGrad.addColorStop(0, "rgba(56, 189, 248, 0.58)");
  coneGrad.addColorStop(0.65, "rgba(10, 132, 255, 0.18)");
  coneGrad.addColorStop(1, "rgba(10, 132, 255, 0)");
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, 56, -Math.PI / 2 - 0.52, -Math.PI / 2 + 0.52);
  ctx.closePath();
  ctx.fillStyle = coneGrad;
  ctx.fill();

  // Outer shadow ring
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx + 21, cy + 20);
  ctx.lineTo(cx, cy + 10);
  ctx.lineTo(cx - 21, cy + 20);
  ctx.closePath();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  // Inner blue/cyan directional chevron arrow
  const arrowGrad = ctx.createLinearGradient(cx, cy - 20, cx, cy + 16);
  arrowGrad.addColorStop(0, "#38bdf8");
  arrowGrad.addColorStop(1, "#0a84ff");
  ctx.beginPath();
  ctx.moveTo(cx, cy - 19);
  ctx.lineTo(cx + 14.5, cy + 13);
  ctx.lineTo(cx, cy + 5.5);
  ctx.lineTo(cx - 14.5, cy + 13);
  ctx.closePath();
  ctx.fillStyle = arrowGrad;
  ctx.fill();

  return ctx.getImageData(0, 0, size, size);
}

function densifyLines(fc: GeoJsonFeatureCollection | null | undefined, stepsPerSeg = 6): GeoJsonFeatureCollection {
  if (!fc || !Array.isArray(fc.features)) return EMPTY_FC;
  return {
    type: "FeatureCollection",
    features: fc.features.map((feat) => {
      if (feat?.geometry?.type !== "LineString" || !Array.isArray(feat.geometry.coordinates)) {
        return feat;
      }
      const coords = feat.geometry.coordinates as [number, number][];
      if (coords.length < 2) return feat;
      const out: [number, number][] = [coords[0]];
      for (let i = 0; i < coords.length - 1; i++) {
        const [x1, y1] = coords[i];
        const [x2, y2] = coords[i + 1];
        for (let s = 1; s <= stepsPerSeg; s++) {
          const t = s / stepsPerSeg;
          out.push([
            Number((x1 + (x2 - x1) * t).toFixed(6)),
            Number((y1 + (y2 - y1) * t).toFixed(6)),
          ]);
        }
      }
      return {
        ...feat,
        geometry: { ...feat.geometry, coordinates: out },
      };
    }),
  };
}

export function BengaluruMapView({
  activeScreen,
  center,
  blockCenter,
  riskGrid = null,
  riskGeoJson,
  drainsGeoJson,
  hotspots = [],
  showDrains = true,
  showReports = true,
  routes = [],
  pins = [],
  activeRainMmHr = 0,
  isLocating = false,
  locateNotice = null,
  isNavigating = false,
  navFollowUser = true,
  navHeadingUp = true,
  userGpsLocation = null,
  userGpsHeading = null,
  userGpsAccuracyM = null,
  onMapUserDrag,
  onRecenterNav,
  onToggleNavHeading,
  onDismissLocateNotice,
  onLocateMe,
  onBlockSimStats,
  onHarvestFootprintsChange,
  onSelectRoute,
  onMapClick,
}: BengaluruMapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapboxglRef = useRef<any>(null);
  const [mapboxReady, setMapboxReady] = useState(false);
  const [tokenMissing, setTokenMissing] = useState(!hasValidMapboxToken());
  const [is3DView, setIs3DView] = useState(true);
  const [isPan360, setIsPan360] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const activeHourStateRef = useRef<any>(null);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;
  const onSelectRouteRef = useRef(onSelectRoute);
  onSelectRouteRef.current = onSelectRoute;
  const onBlockSimStatsRef = useRef(onBlockSimStats);
  onBlockSimStatsRef.current = onBlockSimStats;
  const onHarvestStatsRef = useRef(onHarvestFootprintsChange);
  onHarvestStatsRef.current = onHarvestFootprintsChange;
  const activeScreenRef = useRef(activeScreen);
  activeScreenRef.current = activeScreen;
  const onMapUserDragRef = useRef(onMapUserDrag);
  onMapUserDragRef.current = onMapUserDrag;

  // Sync highlighted 3D buildings inside the active 1 km simulated block
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const syncBlockBuildings = useCallback((map: any, hourState: any): number => {
    const src = map?.getSource?.("flooded-buildings-source");
    if (!src) return 0;
    if (!hourState?.bounds || activeScreenRef.current === "harvest") {
      src.setData(EMPTY_FC);
      return 0;
    }

    const { bounds } = hourState;
    const rawFeatures = queryBlockBuildingFeatures(map);
    const seenKeys = new Set<string>();
    const colored: GeoJsonFeatureCollection["features"] = [];

    for (let i = 0; i < rawFeatures.length; i++) {
      const feat = rawFeatures[i];
      if (!feat?.geometry) continue;
      const centroid = getPolygonCentroid(feat.geometry);
      if (!centroid) continue;
      const [cLng, cLat] = centroid;
      if (
        cLng < bounds.minLng ||
        cLng > bounds.maxLng ||
        cLat < bounds.minLat ||
        cLat > bounds.maxLat
      ) {
        continue;
      }

      const key =
        feat.id != null ? `id_${feat.id}` : `${cLng.toFixed(5)},${cLat.toFixed(5)}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const depthM = lookupBlockCellDepth(hourState, cLng, cLat);
      const risk = classifyThreeTierBuildingRisk(depthM);
      if (!risk.color) continue;

      const rawHeight =
        feat.properties?.height ??
        feat.properties?.render_height ??
        (feat.properties?.levels ? Number(feat.properties.levels) * 3.2 : null);
      const rawMin = feat.properties?.min_height ?? feat.properties?.render_min_height ?? 0;

      colored.push({
        type: "Feature",
        properties: {
          severityColor: risk.color,
          risk_tier: risk.tier,
          height: Math.max(6, Number(rawHeight) || 14) + 0.4,
          min_height: Math.max(0, Number(rawMin) || 0),
          depth_meters: depthM,
        },
        geometry: feat.geometry,
      });
    }

    src.setData({ type: "FeatureCollection", features: colored });
    return colored.length;
  }, []);

  // Initialize Mapbox GL JS once (both 2D Top View & 3D Terrain+Buildings run natively on Mapbox)
  useEffect(() => {
    if (!hasValidMapboxToken() || !containerRef.current) {
      setTokenMissing(true);
      return undefined;
    }

    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let mapInstance: any = null;

    Promise.all([import("mapbox-gl"), import("mapbox-gl/dist/mapbox-gl.css")])
      .then(([mod]) => {
        if (cancelled || !containerRef.current) return;
        const mapboxgl = mod.default || mod;
        mapboxgl.accessToken = MAPBOX_CONFIG.token;
        mapboxglRef.current = mapboxgl;

        mapInstance = new mapboxgl.Map({
          container: containerRef.current,
          style: MAPBOX_CONFIG.style,
          center: (center || MAPBOX_CONFIG.center) as [number, number],
          zoom: 14.2,
          pitch: 52,
          bearing: -15,
          antialias: true,
        });

        mapRef.current = mapInstance;
        setTokenMissing(false);

        mapInstance.on("error", (evt: { error?: { status?: number } }) => {
          if (evt?.error?.status === 401) {
            setTokenMissing(true);
          }
        });

        mapInstance.on("style.load", () => {
          if (cancelled) return;

          if (!mapInstance.getSource("mapbox-dem")) {
            mapInstance.addSource("mapbox-dem", {
              type: "raster-dem",
              url: MAPBOX_CONFIG.terrainDemUrl,
              tileSize: 512,
              maxzoom: 14,
            });
            mapInstance.setTerrain({
              source: "mapbox-dem",
              exaggeration: MAPBOX_CONFIG.terrainExaggeration,
            });
          }

          const layers = mapInstance.getStyle()?.layers || [];
          const labelLayerId = layers.find(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (l: any) => l.type === "symbol" && l.layout && l.layout["text-field"],
          )?.id;

          // Citywide precomputed risk overlay
          mapInstance.addSource("v2-risk-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer(
            {
              id: "v2-risk-fill",
              type: "fill",
              source: "v2-risk-source",
              paint: {
                "fill-color": [
                  "match",
                  ["get", "level"],
                  "Low", "#22c55e",
                  "Moderate", "#f59e0b",
                  "High", "#f97316",
                  "Severe", "#ef4444",
                  "#22c55e",
                ],
                "fill-opacity": [
                  "match",
                  ["get", "level"],
                  "Low", 0.05,
                  "Moderate", 0.28,
                  "High", 0.42,
                  "Severe", 0.56,
                  0.05,
                ],
              },
            },
            labelLayerId,
          );

          // Localized 1 km x 1 km predicted water depth surface
          mapInstance.addSource("block-water-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer(
            {
              id: "block-water-fill",
              type: "fill",
              source: "block-water-source",
              paint: {
                "fill-color": [
                  "interpolate",
                  ["linear"],
                  ["get", "depth_meters"],
                  0.02, "#D4F8FF",
                  0.10, "#A3EEFF",
                  0.20, "#74DEFF",
                  0.32, "#47C9FA",
                  0.48, "#27AEF2",
                  0.65, "#1A8FE6",
                  0.82, "#1470D6",
                  1.00, "#0B52B8",
                  1.40, "#083D91",
                ],
                "fill-opacity": ["coalesce", ["get", "opacity"], 0.65],
                "fill-antialias": false,
              },
            },
            labelLayerId,
          );

          // Mapped stormwater drains draped onto 3D terrain
          mapInstance.addSource("v2-drains-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer(
            {
              id: "v2-drains-line",
              type: "line",
              source: "v2-drains-source",
              layout: {
                visibility: "visible",
                "line-cap": "round",
                "line-join": "round",
                "line-elevation-reference": "ground",
                "line-z-offset": 0.4,
              },
              paint: {
                "line-color": "#38bdf8",
                "line-width": 1.6,
                "line-opacity": 0.68,
              },
            },
            labelLayerId,
          );

          // Base 3D extruded buildings
          if (mapInstance.getSource("composite") && !mapInstance.getLayer("3d-buildings")) {
            mapInstance.addLayer(
              {
                id: "3d-buildings",
                source: "composite",
                "source-layer": "building",
                filter: ["==", "extrude", "true"],
                type: "fill-extrusion",
                minzoom: 12.5,
                paint: {
                  "fill-extrusion-color": [
                    "interpolate",
                    ["linear"],
                    ["get", "height"],
                    0, "#242426",
                    40, "#2C2C2E",
                    120, "#3A3A3C",
                  ],
                  "fill-extrusion-height": [
                    "interpolate",
                    ["linear"],
                    ["zoom"],
                    12.5, 0,
                    13.8, ["get", "height"],
                  ],
                  "fill-extrusion-base": [
                    "interpolate",
                    ["linear"],
                    ["zoom"],
                    12.5, 0,
                    13.8, ["get", "min_height"],
                  ],
                  "fill-extrusion-opacity": 0.88,
                },
              },
              labelLayerId,
            );
          }

          // Flooded buildings overlay (3-tier height-preserved extrusions above base buildings)
          mapInstance.addSource("flooded-buildings-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer(
            {
              id: "flooded-buildings-layer",
              type: "fill-extrusion",
              source: "flooded-buildings-source",
              minzoom: 12.5,
              paint: {
                "fill-extrusion-color": ["coalesce", ["get", "severityColor"], "#0A84FF"],
                "fill-extrusion-height": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  12.5, 0,
                  13.8, ["get", "height"],
                ],
                "fill-extrusion-base": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  12.5, 0,
                  13.8, ["get", "min_height"],
                ],
                "fill-extrusion-opacity": 0.9,
              },
            },
            labelLayerId,
          );

          // 1 km x 1 km cyan grid boundary & lines
          mapInstance.addSource("block-boundary-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer(
            {
              id: "block-boundary-line",
              type: "line",
              source: "block-boundary-source",
              layout: {
                "line-elevation-reference": "ground",
                "line-z-offset": 0.6,
              },
              paint: {
                "line-color": [
                  "case",
                  ["boolean", ["get", "is_perimeter"], false],
                  "#38BDF8",
                  "rgba(125, 211, 252, 0.36)",
                ],
                "line-width": [
                  "case",
                  ["boolean", ["get", "is_perimeter"], false],
                  2.6,
                  1.0,
                ],
                "line-opacity": 0.92,
              },
            },
            labelLayerId,
          );

          // Routes, route issue markers & citizen report pins
          mapInstance.addSource("v2-routes-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer({
            id: "v2-routes-casing",
            type: "line",
            source: "v2-routes-source",
            layout: {
              "line-join": "round",
              "line-cap": "round",
              "line-elevation-reference": "ground",
              "line-z-offset": 0.7,
            },
            paint: {
              "line-color": "#05070a",
              "line-width": ["case", ["get", "selected"], 10, 5.5],
              "line-opacity": ["case", ["get", "selected"], 0.85, 0.45],
            },
          });
          mapInstance.addLayer({
            id: "v2-routes-line",
            type: "line",
            source: "v2-routes-source",
            layout: {
              "line-join": "round",
              "line-cap": "round",
              "line-elevation-reference": "ground",
              "line-z-offset": 0.9,
            },
            paint: {
              "line-color": ["get", "color"],
              "line-width": ["case", ["get", "selected"], 6.5, 5.0],
              "line-opacity": ["case", ["get", "selected"], 0.98, 0.72],
            },
          });

          // Clickable Google Maps-style time-delta bubbles for alternate routes
          mapInstance.addSource("v2-route-alt-labels-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer({
            id: "v2-route-alt-labels-bg",
            type: "circle",
            source: "v2-route-alt-labels-source",
            paint: {
              "circle-radius": 1,
              "circle-opacity": 0,
            },
          });
          mapInstance.addLayer({
            id: "v2-route-alt-labels-text",
            type: "symbol",
            source: "v2-route-alt-labels-source",
            layout: {
              "text-field": ["get", "labelText"],
              "text-size": 12,
              "text-font": ["Open Sans Bold", "Arial Unicode MS Bold"],
              "text-allow-overlap": true,
              "text-ignore-placement": true,
              "text-offset": [0, 0],
            },
            paint: {
              "text-color": "#e5f6ff",
              "text-halo-color": "#0b1420",
              "text-halo-width": 4.5,
              "text-halo-blur": 0.4,
            },
          });

          mapInstance.addSource("v2-route-hazards-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer({
            id: "v2-route-hazards-ring",
            type: "circle",
            source: "v2-route-hazards-source",
            paint: {
              "circle-radius": 13,
              "circle-color": ["get", "color"],
              "circle-opacity": 0.22,
              "circle-stroke-width": 2,
              "circle-stroke-color": ["get", "color"],
            },
          });
          mapInstance.addLayer({
            id: "v2-route-hazards-dot",
            type: "circle",
            source: "v2-route-hazards-source",
            paint: {
              "circle-radius": 5,
              "circle-color": "#ffffff",
              "circle-stroke-width": 2,
              "circle-stroke-color": ["get", "color"],
            },
          });

          mapInstance.addSource("v2-pins-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer({
            id: "v2-pins-circle",
            type: "circle",
            source: "v2-pins-source",
            paint: {
              "circle-radius": ["case", ["get", "unverified"], 5.5, 7.5],
              "circle-color": ["get", "color"],
              "circle-stroke-width": 2,
              "circle-stroke-color": "#0a0a0d",
            },
          });

          // Live GPS navigation puck + accuracy ring + Google Maps directional chevron arrow
          if (!mapInstance.hasImage("v2-nav-puck-arrow")) {
            const imgData = createNavArrowImageData();
            if (imgData) {
              mapInstance.addImage("v2-nav-puck-arrow", imgData, { pixelRatio: 2 });
            }
          }
          mapInstance.addSource("v2-gps-puck-source", { type: "geojson", data: EMPTY_FC });
          mapInstance.addLayer({
            id: "v2-gps-halo",
            type: "circle",
            source: "v2-gps-puck-source",
            paint: {
              "circle-radius": [
                "interpolate",
                ["exponential", 2],
                ["zoom"],
                12, ["*", ["coalesce", ["get", "accuracyM"], 18], 0.08],
                16, ["*", ["coalesce", ["get", "accuracyM"], 18], 1.25],
                19, ["*", ["coalesce", ["get", "accuracyM"], 18], 10],
              ],
              "circle-color": "#38bdf8",
              "circle-opacity": 0.14,
              "circle-stroke-width": 1.2,
              "circle-stroke-color": "#64d2ff",
              "circle-stroke-opacity": 0.45,
              "circle-pitch-alignment": "map",
            },
          });
          mapInstance.addLayer({
            id: "v2-gps-arrow",
            type: "symbol",
            source: "v2-gps-puck-source",
            layout: {
              "icon-image": "v2-nav-puck-arrow",
              "icon-size": 0.86,
              "icon-allow-overlap": true,
              "icon-ignore-placement": true,
              "icon-rotation-alignment": "map",
              "icon-pitch-alignment": "map",
              "icon-rotate": ["coalesce", ["get", "bearing"], 0],
            },
          });

          // RWH rooftop footprints + integrated analysis layers
          registerIntegratedAnalysisLayers(mapInstance, labelLayerId);
          setMapboxReady(true);
        });

        // Only disengage follow mode for genuine user pan/rotate gestures (never programmatic easeTo)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mapInstance.on("dragstart", (e: any) => {
          if (e?.originalEvent) {
            onMapUserDragRef.current?.();
          }
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mapInstance.on("rotatestart", (e: any) => {
          if (e?.originalEvent) {
            onMapUserDragRef.current?.();
          }
        });

        mapInstance.on("idle", () => {
          if (cancelled) return;
          if (activeHourStateRef.current) {
            syncBlockBuildings(mapInstance, activeHourStateRef.current);
          }
        });

        // Allow choosing routes directly on map & inspecting corridor flood hazards
        mapInstance.on("mouseenter", "v2-routes-line", () => {
          mapInstance.getCanvas().style.cursor = "pointer";
        });
        mapInstance.on("mouseleave", "v2-routes-line", () => {
          mapInstance.getCanvas().style.cursor = "";
        });
        mapInstance.on("mouseenter", "v2-route-alt-labels-text", () => {
          mapInstance.getCanvas().style.cursor = "pointer";
        });
        mapInstance.on("mouseleave", "v2-route-alt-labels-text", () => {
          mapInstance.getCanvas().style.cursor = "";
        });
        mapInstance.on("mouseenter", "v2-route-hazards-dot", () => {
          mapInstance.getCanvas().style.cursor = "pointer";
        });
        mapInstance.on("mouseleave", "v2-route-hazards-dot", () => {
          mapInstance.getCanvas().style.cursor = "";
        });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mapInstance.on("click", (e: any) => {
          if (e?.point && mapInstance.getLayer("v2-route-hazards-ring")) {
            const hazardHits = mapInstance.queryRenderedFeatures(e.point, {
              layers: ["v2-route-hazards-ring", "v2-route-hazards-dot"],
            });
            if (hazardHits?.length > 0 && mapboxglRef.current) {
              const p = hazardHits[0].properties || {};
              const PopupClass = mapboxglRef.current.Popup;
              new PopupClass({ closeButton: true, maxWidth: "260px" })
                .setLngLat(e.lngLat)
                .setHTML(
                  `<div style="background:#14141a;color:#f5f5f7;padding:6px 8px;border-radius:8px;font-size:12px;line-height:1.4">` +
                    `<strong style="color:${p.color || "#f59e0b"}">${p.level || "Flagged"} corridor issue</strong><br/>` +
                    `<span>${p.label || "Predicted waterlogging spot"}</span>` +
                  `</div>`,
                )
                .addTo(mapInstance);
              return;
            }
          }

          if (e?.point && mapInstance.getLayer("v2-route-alt-labels-text")) {
            const altLabelHits = mapInstance.queryRenderedFeatures(e.point, {
              layers: ["v2-route-alt-labels-text"],
            });
            const altId = altLabelHits?.[0]?.properties?.id;
            if (altId && onSelectRouteRef.current) {
              onSelectRouteRef.current(String(altId));
              return;
            }
          }

          if (e?.point && mapInstance.getLayer("v2-routes-line")) {
            const routeHits = mapInstance.queryRenderedFeatures(e.point, {
              layers: ["v2-routes-line"],
            });
            const hitId = routeHits?.[0]?.properties?.id;
            if (hitId && onSelectRouteRef.current) {
              onSelectRouteRef.current(String(hitId));
              return;
            }
          }

          if (e?.lngLat && onMapClickRef.current) {
            onMapClickRef.current([
              Number(e.lngLat.lng.toFixed(5)),
              Number(e.lngLat.lat.toFixed(5)),
            ]);
          }
        });
      })
      .catch(() => {
        if (!cancelled) setTokenMissing(true);
      });

    return () => {
      cancelled = true;
      setMapboxReady(false);
      mapRef.current?.remove?.();
      mapRef.current = null;
    };
  }, [syncBlockBuildings]);

  // Camera follow selected coordinates cleanly when NOT actively viewing a fitted route or navigating
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapboxReady || !center) return;
    if (isNavigating) return;
    if (activeScreen === "route" && routes.length > 0) return;
    const targetZoom =
      activeScreen === "harvest"
        ? Math.max(map.getZoom(), HARVEST_QUERY_ZOOM)
        : Math.max(map.getZoom(), 14.3);
    map.easeTo({ center, zoom: targetZoom, duration: 800 });
  }, [center, activeScreen, routes.length, isNavigating, mapboxReady]);

  // Active navigation live GPS directional puck + precise heading-up camera following
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapboxReady) return;
    const bearingDeg =
      typeof userGpsHeading === "number" && Number.isFinite(userGpsHeading)
        ? userGpsHeading
        : 0;
    const accuracyClamped =
      typeof userGpsAccuracyM === "number" && Number.isFinite(userGpsAccuracyM)
        ? Math.max(8, Math.min(80, userGpsAccuracyM))
        : 16;

    const puckFc: GeoJsonFeatureCollection =
      isNavigating && userGpsLocation
        ? {
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {
                  bearing: bearingDeg,
                  accuracyM: accuracyClamped,
                },
                geometry: { type: "Point", coordinates: userGpsLocation },
              },
            ],
          }
        : EMPTY_FC;
    map.getSource("v2-gps-puck-source")?.setData(puckFc);

    if (isNavigating && navFollowUser && userGpsLocation) {
      const isDesktop = typeof window !== "undefined" && window.innerWidth >= 768;
      const leftPad = isDesktop ? 448 : 24;
      const topPad = isDesktop ? 210 : 120;
      const bottomPad = isDesktop ? 90 : 210;
      map.easeTo({
        center: userGpsLocation,
        zoom: Math.max(map.getZoom?.() ?? 16.5, 16.8),
        pitch: is3DView ? 60 : 0,
        bearing: navHeadingUp ? bearingDeg : 0,
        padding: { top: topPad, bottom: bottomPad, left: leftPad, right: 48 },
        duration: 620,
      });
    }
  }, [
    isNavigating,
    navFollowUser,
    navHeadingUp,
    userGpsLocation,
    userGpsHeading,
    userGpsAccuracyM,
    is3DView,
    mapboxReady,
  ]);

  // Real Mapbox 2D Top-Down <-> 3D Extruded Terrain + Buildings toggle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapboxReady) return;
    if (isNavigating && navFollowUser) {
      map.easeTo({
        pitch: is3DView ? 60 : 0,
        duration: 500,
      });
      return;
    }
    if (is3DView) {
      map.easeTo({ pitch: 52, bearing: -15, duration: 750 });
    } else {
      map.easeTo({ pitch: 0, bearing: 0, duration: 750 });
    }
  }, [is3DView, isNavigating, navFollowUser, mapboxReady]);

  // Citywide risk overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapboxReady) return;
    map.getSource("v2-risk-source")?.setData(riskGeoJson || EMPTY_FC);
  }, [riskGeoJson, mapboxReady]);

  // Stormwater drains overlay (terrain-densified)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapboxReady) return;
    if (drainsGeoJson) {
      map.getSource("v2-drains-source")?.setData(densifyLines(drainsGeoJson, 4));
    }
    if (map.getLayer("v2-drains-line")) {
      map.setLayoutProperty(
        "v2-drains-line",
        "visibility",
        showDrains ? "visible" : "none",
      );
    }
  }, [drainsGeoJson, showDrains, mapboxReady]);

  // Routes overlay + visual corridor hazard dots + clickable alternate time-delta labels
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapboxReady) return;
    // Render unselected alternate routes first so selected route always renders cleanly on top
    const orderedRoutes = [
      ...routes.filter((r) => !r.selected),
      ...routes.filter((r) => Boolean(r.selected)),
    ];
    const fc: GeoJsonFeatureCollection = {
      type: "FeatureCollection",
      features: orderedRoutes.map((r) => ({
        type: "Feature",
        properties: { id: r.id, color: r.color, selected: Boolean(r.selected) },
        geometry: { type: "LineString", coordinates: r.coordinates },
      })),
    };
    map.getSource("v2-routes-source")?.setData(fc);

    const activeRoute = routes.find((r) => r.selected) || routes[0] || null;
    const altLabelsFc: GeoJsonFeatureCollection = {
      type: "FeatureCollection",
      features: routes
        .filter((r) => !r.selected && r.coordinates.length >= 2)
        .map((r) => {
          // Pick midpoint farthest from the active route so the badge sits cleanly on the divergent stretch
          const activePts = activeRoute?.coordinates || [];
          let bestPt = r.coordinates[Math.floor(r.coordinates.length / 2)];
          let bestDistSq = -1;
          const step = Math.max(1, Math.floor(r.coordinates.length / 16));
          for (let i = 1; i < r.coordinates.length - 1; i += step) {
            const p = r.coordinates[i];
            let minDSq = Infinity;
            for (let j = 0; j < activePts.length; j += Math.max(1, Math.floor(activePts.length / 20))) {
              const q = activePts[j];
              const dSq = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
              if (dSq < minDSq) minDSq = dSq;
            }
            if (minDSq > bestDistSq) {
              bestDistSq = minDSq;
              bestPt = p;
            }
          }
          const delta =
            activeRoute?.durationMin != null && r.durationMin != null
              ? r.durationMin - activeRoute.durationMin
              : null;
          const deltaText =
            delta === null
              ? r.label || "Alt"
              : delta === 0
                ? "Same ETA"
                : delta > 0
                  ? `+${delta} min`
                  : `${delta} min`;
          const labelText = r.riskLevel ? `${deltaText} · ${r.riskLevel}` : deltaText;
          return {
            type: "Feature" as const,
            properties: { id: r.id, labelText },
            geometry: { type: "Point" as const, coordinates: bestPt },
          };
        }),
    };
    map.getSource("v2-route-alt-labels-source")?.setData(altLabelsFc);
    const hazardColor = (lvl: string) =>
      lvl === "Severe" ? "#ef4444" : lvl === "High" ? "#f97316" : lvl === "Moderate" ? "#f59e0b" : "#38bdf8";

    const hazardsFc: GeoJsonFeatureCollection = {
      type: "FeatureCollection",
      features: (activeRoute?.hazards || []).map((h) => ({
        type: "Feature",
        properties: {
          level: h.level,
          kind: h.kind,
          label: h.label,
          color: hazardColor(h.level),
        },
        geometry: { type: "Point", coordinates: [h.lng, h.lat] },
      })),
    };
    map.getSource("v2-route-hazards-source")?.setData(hazardsFc);

    if (!isNavigating && activeScreen === "route" && activeRoute && activeRoute.coordinates.length >= 2) {
      let minLng = Infinity;
      let minLat = Infinity;
      let maxLng = -Infinity;
      let maxLat = -Infinity;
      for (const r of routes) {
        const coords = r.id === activeRoute.id ? r.coordinates : r.coordinates;
        for (const [lng, lat] of coords) {
          if (lng < minLng) minLng = lng;
          if (lat < minLat) minLat = lat;
          if (lng > maxLng) maxLng = lng;
          if (lat > maxLat) maxLat = lat;
        }
      }
      if (Number.isFinite(minLng) && Number.isFinite(maxLng)) {
        const leftPad = typeof window !== "undefined" && window.innerWidth >= 768 ? 460 : 60;
        map.fitBounds(
          [
            [minLng, minLat],
            [maxLng, maxLat],
          ],
          {
            padding: { top: 84, bottom: 96, left: leftPad, right: 80 },
            pitch: is3DView ? 42 : 0,
            bearing: is3DView ? -10 : 0,
            duration: 900,
          },
        );
      }
    }
  }, [routes, activeScreen, is3DView, mapboxReady]);

  // Citizen pins overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapboxReady) return;
    const visiblePins = showReports ? pins : pins.filter((p) => p.id === "user-pin");
    const fc: GeoJsonFeatureCollection = {
      type: "FeatureCollection",
      features: visiblePins.map((p) => ({
        type: "Feature",
        properties: {
          id: p.id,
          color: p.color,
          unverified: Boolean(p.unverified),
        },
        geometry: { type: "Point", coordinates: [p.lng, p.lat] },
      })),
    };
    map.getSource("v2-pins-source")?.setData(fc);
  }, [pins, showReports, mapboxReady]);

  // 1 km x 1 km 3D Block Flood Simulation + Flooded Buildings + RWH Building Footprints
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapboxReady) return;

    const targetCenter = blockCenter || MAPBOX_CONFIG.center;
    const shouldShowBlock =
      activeScreen === "my-area" ||
      activeScreen === "harvest" ||
      (activeScreen === "home" && Boolean(blockCenter));

    if (!shouldShowBlock) {
      activeHourStateRef.current = null;
      map.getSource("block-boundary-source")?.setData(EMPTY_FC);
      map.getSource("block-water-source")?.setData(EMPTY_FC);
      map.getSource("flooded-buildings-source")?.setData(EMPTY_FC);
      clearIntegratedAnalysisLayers(map);
      onBlockSimStatsRef.current?.(null);
      onHarvestStatsRef.current?.(null);
      return;
    }

    const bounds = computeBlockBounds(targetCenter[0], targetCenter[1]);
    map.getSource("block-boundary-source")?.setData(buildBlockBoundaryGeoJSON(bounds));

    if (activeScreen === "harvest") {
      activeHourStateRef.current = null;
      map.getSource("block-water-source")?.setData(EMPTY_FC);
      map.getSource("flooded-buildings-source")?.setData(EMPTY_FC);
      onBlockSimStatsRef.current?.(null);

      let timerId: number | null = null;
      const runFootprintQuery = () => {
        const raw = queryBlockBuildingFeatures(map);
        const agg = aggregateBlockFootprints(raw, bounds);
        setAnalysisSourceData(map, "harvest-footprints-source", {
          type: "FeatureCollection",
          features: agg.countedFeatures,
        });
        onHarvestStatsRef.current?.({
          buildingCount: agg.buildingCount,
          totalRoofAreaSqM: agg.totalRoofAreaSqM,
        });
      };

      const scheduleRetry = () => {
        if (timerId !== null) window.clearTimeout(timerId);
        timerId = window.setTimeout(runFootprintQuery, 220);
      };

      // Force camera zoom >= 15.6 so composite 3D building vector tiles populate immediately
      if (typeof map.getZoom === "function" && map.getZoom() < HARVEST_QUERY_ZOOM) {
        map.easeTo({
          center: targetCenter,
          zoom: HARVEST_QUERY_ZOOM,
          duration: 650,
        });
      }

      runFootprintQuery();
      map.on("idle", runFootprintQuery);
      map.on("moveend", scheduleRetry);
      return () => {
        if (timerId !== null) window.clearTimeout(timerId);
        map.off("idle", runFootprintQuery);
        map.off("moveend", scheduleRetry);
      };
    }

    // Predicted flood simulation for the active rainfall intensity over the 1 km x 1 km block
    setAnalysisSourceData(map, "harvest-footprints-source", EMPTY_FC);
    onHarvestStatsRef.current?.(null);

    if (activeRainMmHr <= 0) {
      activeHourStateRef.current = null;
      map.getSource("block-water-source")?.setData(EMPTY_FC);
      map.getSource("flooded-buildings-source")?.setData(EMPTY_FC);
      onBlockSimStatsRef.current?.({ maxDepthM: 0, floodedCells: 0, buildingsAtRisk: 0 });
      return;
    }

    const sampleCombinedElevation = (lng: number, lat: number): number | null => {
      const mapDem = map.queryTerrainElevation?.([lng, lat]);
      if (typeof mapDem === "number" && Number.isFinite(mapDem) && mapDem > 50) {
        return mapDem;
      }
      if (riskGrid) {
        const idx = coordToCellIndex(riskGrid, lng, lat);
        if (idx !== null && Number.isFinite(riskGrid.elev[idx])) {
          return riskGrid.elev[idx];
        }
      }
      return null;
    };

    const runBlockSim = simulateBlock24Hours as unknown as (args: {
      bounds: ReturnType<typeof computeBlockBounds>;
      rainfallMmHr: number;
      cloggingPercent: number;
      queryElevation?: (lng: number, lat: number) => number | null;
      floodLocations?: Array<{ lat: number; lng: number; name?: string }>;
      stormDrains?: GeoJsonFeatureCollection["features"];
    }) => {
      hours: Array<{
        bounds?: ReturnType<typeof computeBlockBounds>;
        cells?: Array<{
          lng: number;
          lat: number;
          row: number;
          col: number;
          depth_meters?: number;
          depth_m?: number;
        }>;
      }>;
    };

    const series = runBlockSim({
      bounds,
      rainfallMmHr: activeRainMmHr,
      cloggingPercent: 60,
      queryElevation: sampleCombinedElevation,
      floodLocations: hotspots,
      stormDrains: drainsGeoJson?.features || [],
    });

    const targetHourIdx = resolveRunTargetHour(series, 0);
    const hourState = series.hours[targetHourIdx] || series.hours[0];

    // Fuse precomputed SRTM 30m terrain bowls, drain distance, and hotspot risk into block cells
    // so every flood-prone street/depression in the 1 km block renders accurately (not just sparse dots)
    if (riskGrid && hourState?.cells) {
      const rainFactor = Math.min(1.6, Math.max(0.2, activeRainMmHr / 40));
      for (const c of hourState.cells) {
        const idx = coordToCellIndex(riskGrid, c.lng, c.lat);
        if (idx === null) continue;
        const score = computeCellScore(riskGrid, idx, activeRainMmHr);
        const bowlM = Math.max(0, -(riskGrid.lownessDm[idx] ?? 0) / 10);
        const drainGap = Math.min(1, (riskGrid.drainDist[idx] ?? 200) / 450);

        let terrainPondM = 0;
        if (score >= 0.16) {
          terrainPondM =
            (score - 0.12) * 0.85 * rainFactor +
            bowlM * 0.06 * rainFactor +
            drainGap * 0.05 * rainFactor;
        } else if (bowlM > 0.7 && activeRainMmHr >= 25) {
          terrainPondM = (bowlM - 0.6) * 0.11 * rainFactor;
        }

        const merged = Math.min(1.5, Math.max(Number(c.depth_meters ?? c.depth_m ?? 0), terrainPondM));
        c.depth_meters = Number(merged.toFixed(3));
        c.depth_m = c.depth_meters;
      }
    }

    activeHourStateRef.current = hourState;

    map.getSource("block-water-source")?.setData(pooledCellsToGeoJSON(hourState));
    const buildingsAtRisk = syncBlockBuildings(map, hourState);

    let maxDepthM = 0;
    let floodedCells = 0;
    for (const c of hourState?.cells || []) {
      const d = Number(c.depth_meters ?? c.depth_m ?? 0);
      if (d > maxDepthM) maxDepthM = d;
      if (d >= 0.08) floodedCells++;
    }
    onBlockSimStatsRef.current?.({
      maxDepthM: Number(maxDepthM.toFixed(2)),
      floodedCells,
      buildingsAtRisk,
    });
    return undefined;
  }, [
    activeScreen,
    blockCenter,
    riskGrid,
    activeRainMmHr,
    hotspots,
    drainsGeoJson,
    mapboxReady,
    syncBlockBuildings,
  ]);

  const handleToggleView = () => setIs3DView((v) => !v);
  const handleTogglePan360 = () => {
    const map = mapRef.current;
    setIsPan360((prev) => {
      const next = !prev;
      if (map && !next) {
        map.easeTo({ bearing: is3DView ? -15 : 0, duration: 500 });
      }
      return next;
    });
  };
  const handleZoomIn = () => mapRef.current?.zoomIn?.({ duration: 280 });
  const handleZoomOut = () => mapRef.current?.zoomOut?.({ duration: 280 });

  return (
    <div className="relative h-full w-full bg-[#141416]">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Bengaluru Mapbox 2D/3D risk map"
      />
      {tokenMissing && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#141416]/95 p-6 text-center text-xs text-[#d1d5db]">
          Mapbox token missing or invalid — add <code className="mx-1 text-[#64d2ff]">VITE_MAPBOX_TOKEN</code> to render the 3D/2D map.
        </div>
      )}
      {!tokenMissing && (() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ControlStack = MapControlStack as React.ComponentType<any>;
        return (
          <ControlStack
            isRightPanelOpen={true}
            isAngled3D={is3DView}
            isPan360={isPan360}
            isLocating={isLocating}
            isNavigating={isNavigating}
            navFollowUser={navFollowUser}
            navHeadingUp={navHeadingUp}
            navBearing={userGpsHeading ?? 0}
            onRecenterNav={onRecenterNav}
            onToggleNavHeading={onToggleNavHeading}
            locateNotice={locateNotice}
            onDismissLocateNotice={onDismissLocateNotice}
            onToggleView={handleToggleView}
            onTogglePan360={handleTogglePan360}
            onLocateMe={onLocateMe}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
          />
        );
      })()}
    </div>
  );
}
