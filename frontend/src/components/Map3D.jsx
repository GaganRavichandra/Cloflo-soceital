import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  MAPBOX_CONFIG,
  CAMERA_VIEWS,
  hasValidMapboxToken,
  fetchOpenMeteoForecast,
} from '../config/apis';
import { BENGALURU_HOTSPOTS } from '../config/bengaluruHotspots';
import { BENGALURU_FLOOD_LOCATIONS } from '../data/bengaluruFloodLocations';
import { getStormDrainsByHierarchy } from '../data/bengaluruStormDrains';
import { searchPlaces } from '../services/locationiq';
import { fetchAwarenessAlerts, submitAlertReport } from '../services/awarenessBoard';
import { fetchHydrologySimulation } from '../services/hydrologyClient';
import { assessRouteOptions } from '../services/routeAssessment';
import { VEHICLE_PROFILES } from '../types/routing';
import { DynamicRerouteManager } from '../services/dynamicRerouting';
import BillboardAlertPanel from './routing/BillboardAlertPanel';
import {
  generateBillboardAlert,
  identifyRouteDivergenceAndAffectedSection,
} from '../services/billboardAlert';
import {
  TIMELINE_MARKERS,
  WATER_DEPTH_PALETTE,
  STRICT_THREE_TIER_BUILDING_COLORS,
  SIX_TIER_BUILDING_COLORS,
  computeBlockBounds,
  buildSpotlightMaskGeoJSON,
  buildBlockBoundaryGeoJSON,
  simulateBlock24Hours,
  pooledCellsToGeoJSON,
  lookupBlockCellDepth,
  classifyThreeTierBuildingRisk,
} from '../utils/geo';
import {
  runCityGridSimulationAsync,
  buildWetWaterTilesGeoJSON,
  evaluateHotspotsFromGrid,
} from '../utils/cityGridSimulation';

const EMPTY_FC = { type: 'FeatureCollection', features: [] };

// Primary & Secondary Stormwater Drains GeoJSON (163 Primary + 870 Secondary = 1,033 trunk corridors)
const TRUNK_STORM_DRAINS_GEOJSON = {
  type: 'FeatureCollection',
  features: [
    ...getStormDrainsByHierarchy('PRIMARY'),
    ...getStormDrainsByHierarchy('SECONDARY'),
  ],
};

const PRESET_CORRIDORS = [
  {
    label: 'Silk Board → EcoSpace (ORR)',
    origin: { name: 'Silk Board Junction', coordinates: [77.6238, 12.9177] },
    destination: { name: 'EcoSpace Tech Park, Bellandur', coordinates: [77.6848, 12.9260] },
  },
  {
    label: 'KR Circle → Indiranagar',
    origin: { name: 'KR Circle / Vidhana Soudha', coordinates: [77.5946, 12.9716] },
    destination: { name: 'Indiranagar 100ft Road', coordinates: [77.6408, 12.9784] },
  },
  {
    label: 'Koramangala → Rainbow Drive',
    origin: { name: 'Koramangala Sony World', coordinates: [77.6265, 12.9345] },
    destination: { name: 'Rainbow Drive Layout', coordinates: [77.7025, 12.9114] },
  },
  {
    label: 'Hebbal → Manyata Tech Park',
    origin: { name: 'Hebbal Flyover', coordinates: [77.5970, 13.0358] },
    destination: { name: 'Manyata Tech Park', coordinates: [77.6208, 13.0478] },
  },
];

// Procedural 3D building footprint data around central Bengaluru [77.5946, 12.9716]
// Used only if VITE_MAPBOX_TOKEN is missing/invalid so 3D view works offline.
const FALLBACK_BUILDINGS = Array.from({ length: 68 }, (_, idx) => {
  const row = Math.floor(idx / 8) - 4;
  const col = (idx % 8) - 4;
  const jitterX = ((idx * 37) % 19) - 9;
  const jitterY = ((idx * 53) % 19) - 9;
  const width = 26 + ((idx * 17) % 24);
  const depth = 24 + ((idx * 23) % 22);
  const height = 28 + ((idx * 41) % 115);
  const lng = 77.5946 + col * 0.0011;
  const lat = 12.9716 + row * 0.0011;
  return {
    id: idx,
    x: col * 72 + jitterX,
    y: row * 72 + jitterY,
    w: width,
    d: depth,
    h: height,
    lng,
    lat,
  };
});

/**
 * Computes centroid [lng, lat] of a GeoJSON Polygon/MultiPolygon ring.
 */
function getBuildingCentroid(geometry) {
  if (!geometry || !geometry.coordinates) return null;
  let ring = null;
  if (geometry.type === 'Polygon') {
    ring = geometry.coordinates[0];
  } else if (geometry.type === 'MultiPolygon') {
    ring = geometry.coordinates[0]?.[0];
  }
  if (!ring || ring.length === 0) return null;

  let sumLng = 0;
  let sumLat = 0;
  for (let i = 0; i < ring.length; i++) {
    sumLng += ring[i][0];
    sumLat += ring[i][1];
  }
  return [sumLng / ring.length, sumLat / ring.length];
}

/**
 * Logically Separated Cleanup: Simulation Data Only.
 * Clears ONLY:
 *  - Water simulation overlay (block-water-source)
 *  - Building severity highlight overlay (flooded-buildings-source)
 * PRESERVES:
 *  - Selected 16×16 grid boundary layer (block-boundary-source)
 *  - Spotlight mask layer (block-spotlight-source)
 *  - Base map, terrain DEM, and 3D buildings
 */
export function clearBlockSimulationData(map) {
  if (!map) return;
  const waterSrc = map.getSource('block-water-source');
  if (waterSrc && typeof waterSrc.setData === 'function') {
    waterSrc.setData(EMPTY_FC);
  }
  const bldSrc = map.getSource('flooded-buildings-source');
  if (bldSrc && typeof bldSrc.setData === 'function') {
    bldSrc.setData(EMPTY_FC);
  }
}

/**
 * Logically Separated Cleanup: Selected Grid Boundary Layer.
 * Clears the selected 16×16 grid boundary and spotlight mask.
 * Called ONLY when selecting a new block or exiting SIMULATE mode.
 */
export function clearBlockSelection(map) {
  if (!map) return;
  const boundarySrc = map.getSource('block-boundary-source');
  if (boundarySrc && typeof boundarySrc.setData === 'function') {
    boundarySrc.setData(EMPTY_FC);
  }
  const spotlightSrc = map.getSource('block-spotlight-source');
  if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
    spotlightSrc.setData(EMPTY_FC);
  }
}

/**
 * Centralized Map Layer Cleanup Helper (Mode Exit & Mode Switch Only):
 * Clears all SIMULATE and REROUTE dynamic sources when transitioning modes or exiting to IDLE.
 * Never called during intra-simulation updates, slider scrubs, or playback.
 */
export function clearModeLayers(map) {
  if (!map) return;
  clearBlockSimulationData(map);
  clearBlockSelection(map);

  const cityWater = map.getSource('flood-water-grid');
  if (cityWater && typeof cityWater.setData === 'function') {
    cityWater.setData(EMPTY_FC);
  }
  const routes = map.getSource('commute-routes-source');
  if (routes && typeof routes.setData === 'function') {
    routes.setData(EMPTY_FC);
  }
  const markers = map.getSource('reroute-markers-source');
  if (markers && typeof markers.setData === 'function') {
    markers.setData(EMPTY_FC);
  }

  const toggleableLayers = ['bbmp-storm-drains-line', 'bbmp-flood-hotspots-circle'];
  for (const layerId of toggleableLayers) {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', 'none');
    }
  }
}

export default function Map3D() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const fallbackCanvasRef = useRef(null);

  // Strict Two-Mode State Machine: 'IDLE' | 'SIMULATE' | 'REROUTE'
  const [activeMode, setActiveMode] = useState('IDLE');
  const activeModeRef = useRef('IDLE');

  // Monotonic request ID guard so stale async simulation calls never overwrite newer runs
  const simulationRequestIdRef = useRef(0);

  // Camera view state: 'angled3D' (pitch: 55, bearing: -15) | 'topDown3D' (pitch: 0, bearing: 0)
  const [viewMode, setViewMode] = useState('angled3D');
  const [useFallback, setUseFallback] = useState(() => !hasValidMapboxToken());

  // SIMULATE Mode (Localized 16 × 16 Block 24-Hour Simulation) State
  const [selectedBlockBounds, setSelectedBlockBounds] = useState(null);
  const selectedBlockBoundsRef = useRef(null);
  const [block24hSeries, setBlock24hSeries] = useState(null);
  const block24hSeriesRef = useRef(null);
  const [currentHour, setCurrentHour] = useState(0);
  const currentHourRef = useRef(0);
  const [isPlaying24h, setIsPlaying24h] = useState(false);

  const [rainfallMmHr, setRainfallMmHr] = useState(120);
  const [cloggingPercent, setCloggingPercent] = useState(70);
  const rainfallRef = useRef(120);
  const cloggingRef = useRef(70);
  const [isSimulatingBlock, setIsSimulatingBlock] = useState(false);
  const [blockBuildingCounts, setBlockBuildingCounts] = useState({
    NO_RISK: 0,
    LOW: 0,
    MODERATE: 0,
    HIGH: 0,
    VERY_HIGH: 0,
    CRITICAL: 0,
  });

  // REROUTE Mode (City-Wide Bengaluru Flood Assessment & Corridor Rerouting) State
  const [origin, setOrigin] = useState(PRESET_CORRIDORS[0].origin);
  const [destination, setDestination] = useState(PRESET_CORRIDORS[0].destination);
  const originRef = useRef(PRESET_CORRIDORS[0].origin);
  const destinationRef = useRef(PRESET_CORRIDORS[0].destination);

  useEffect(() => {
    originRef.current = origin;
  }, [origin]);

  useEffect(() => {
    destinationRef.current = destination;
  }, [destination]);

  const [originQuery, setOriginQuery] = useState(PRESET_CORRIDORS[0].origin.name);
  const [destQuery, setDestQuery] = useState(PRESET_CORRIDORS[0].destination.name);
  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [mapClickTarget, setMapClickTarget] = useState(null); // null | 'origin' | 'destination'
  const mapClickTargetRef = useRef(null);
  const [routeAssessment, setRouteAssessment] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState('route_primary_arterial');
  const [selectedVehicleType, setSelectedVehicleType] = useState('STANDARD_CAR');
  const [rerouteNotification, setRerouteNotification] = useState(null);
  const rerouteManagerRef = useRef(new DynamicRerouteManager(3000, 15));
  const [isRerouting, setIsRerouting] = useState(false);
  const [showRerouteDrains, setShowRerouteDrains] = useState(true);
  const [showRerouteHotspots, setShowRerouteHotspots] = useState(true);
  const cityRerouteSimRef = useRef(null);

  // Live Open-Meteo Telemetry (current + 24h hourly forecast array) & Awareness Alerts
  const [liveWeather, setLiveWeather] = useState({
    precipitationMm: 0,
    tempC: 24.2,
    humidityPct: 78,
    windKmh: 12.0,
    hourlyPrecipitation: null,
  });
  const hourlyForecastRef = useRef(null);
  const [boardAlerts, setBoardAlerts] = useState([]);

  // Dynamic Island Billboard Alert state derived from active assessment & weather
  const billboardAlertData = useMemo(() => {
    if (!routeAssessment) return null;
    return generateBillboardAlert({
      assessment: routeAssessment,
      activeRouteId: selectedRouteId,
      origin: originRef.current || origin,
      destination: destinationRef.current || destination,
      liveWeather,
    });
  }, [routeAssessment, selectedRouteId, origin, destination, liveWeather]);

  // Keep refs synchronized with latest state for Mapbox event listeners
  useEffect(() => {
    activeModeRef.current = activeMode;
  }, [activeMode]);

  useEffect(() => {
    rainfallRef.current = rainfallMmHr;
  }, [rainfallMmHr]);

  useEffect(() => {
    cloggingRef.current = cloggingPercent;
  }, [cloggingPercent]);

  useEffect(() => {
    currentHourRef.current = currentHour;
  }, [currentHour]);

  useEffect(() => {
    mapClickTargetRef.current = mapClickTarget;
  }, [mapClickTarget]);

  // Fetch passive Open-Meteo telemetry & 24h hourly forecast in background (does not draw layers in IDLE)
  useEffect(() => {
    let mounted = true;
    fetchOpenMeteoForecast(12.9716, 77.5946, 2)
      .then((data) => {
        if (!mounted || !data?.current) return;
        const hourlyPrecip = Array.isArray(data?.hourly?.precipitation)
          ? data.hourly.precipitation.slice(0, 25)
          : null;
        hourlyForecastRef.current = hourlyPrecip;
        setLiveWeather({
          precipitationMm: Number(data.current.precipitation ?? data.current.rain ?? 0),
          tempC: Number(data.current.temperature_2m ?? 24.2),
          humidityPct: Number(data.current.relative_humidity_2m ?? 78),
          windKmh: Number(data.current.wind_speed_10m ?? 12.0),
          hourlyPrecipitation: hourlyPrecip,
        });
      })
      .catch(() => {});

    fetchAwarenessAlerts()
      .then((alerts) => {
        if (mounted && Array.isArray(alerts)) setBoardAlerts(alerts);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  /**
   * Styles 3D buildings strictly INSIDE the active 16 × 16 block using the strict 3-Tier Flood Severity Scale:
   *  - < 0.30 m: Original building color / unhighlighted (no highlight overlay)
   *  - 0.30 m – 0.59 m: Yellow (#FDE047) — Moderate exposure
   *  - 0.60 m – 0.79 m: Orange (#F97316) — High exposure
   *  - >= 0.80 m: Red (#EF4444) — Critical exposure
   * Buildings outside the 16 × 16 block remain completely untouched.
   * Dynamically downgrades / restores original building appearance as water recedes in later hours.
   */
  const syncBlockBuildings3Tier = useCallback((hourSimState) => {
    const map = mapRef.current;
    if (!map || activeModeRef.current !== 'SIMULATE') return;

    const buildingsSource = map.getSource('flooded-buildings-source');
    if (!buildingsSource) return;

    if (!hourSimState || !hourSimState.bounds) {
      buildingsSource.setData(EMPTY_FC);
      setBlockBuildingCounts({
        NONE: 0,
        MODERATE: 0,
        HIGH: 0,
        CRITICAL: 0,
        NO_RISK: 0,
        LOW: 0,
        VERY_HIGH: 0,
      });
      return;
    }

    const { bounds } = hourSimState;

    // Ensure flooded-buildings-layer has visibility set to visible
    if (map.getLayer('flooded-buildings-layer')) {
      try {
        map.setLayoutProperty('flooded-buildings-layer', 'visibility', 'visible');
      } catch {}
    }

    // Extract buildings: query both rendered features from available building layers
    // and composite source features so we do not miss unrendered, pitched, or partially loaded tiles
    const queryLayers = [];
    if (map.getLayer('3d-buildings')) queryLayers.push('3d-buildings');
    if (map.getLayer('building')) queryLayers.push('building');

    let rawFeatures = [];
    if (queryLayers.length > 0) {
      try {
        const rendered = map.queryRenderedFeatures({ layers: queryLayers });
        if (Array.isArray(rendered)) {
          rawFeatures = rawFeatures.concat(rendered);
        }
      } catch {}
    }

    if (map.getSource('composite') && typeof map.querySourceFeatures === 'function') {
      try {
        const srcFeatures = map.querySourceFeatures('composite', { sourceLayer: 'building' });
        if (Array.isArray(srcFeatures)) {
          rawFeatures = rawFeatures.concat(srcFeatures);
        }
      } catch {}
    }

    const coloredFeatures = [];
    const seenKeys = new Set();
    const counts = {
      NONE: 0,
      MODERATE: 0,
      HIGH: 0,
      CRITICAL: 0,
      NO_RISK: 0,
      LOW: 0,
      VERY_HIGH: 0,
    };

    for (let i = 0; i < rawFeatures.length; i++) {
      const feat = rawFeatures[i];
      if (!feat.geometry) continue;

      const centroid = getBuildingCentroid(feat.geometry);
      if (!centroid) continue;

      const [cLng, cLat] = centroid;
      // Strictly enforce inside 16 × 16 block boundary only
      if (
        cLng < bounds.minLng ||
        cLng > bounds.maxLng ||
        cLat < bounds.minLat ||
        cLat > bounds.maxLat
      ) {
        continue;
      }

      const key = feat.id != null ? `id_${feat.id}` : `${cLng.toFixed(5)},${cLat.toFixed(5)}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      // Evaluate water level/depth at the building's footprint for the currently active simulation hour t ONLY
      const depthM = lookupBlockCellDepth(hourSimState, cLng, cLat);
      const risk = classifyThreeTierBuildingRisk(depthM);

      if (counts[risk.tier] !== undefined) {
        counts[risk.tier]++;
      }
      if (risk.tier === 'NONE') {
        counts.NO_RISK++;
      }

      // < 0.30 m: Original unhighlighted building appearance (no highlight)
      if (!risk.color) continue;

      // Preserve real building height and min_height with sensible fallbacks
      const rawHeight =
        feat.properties?.height ??
        feat.properties?.render_height ??
        (feat.properties?.levels ? Number(feat.properties.levels) * 3.2 : null);
      const rawMinHeight =
        feat.properties?.min_height ??
        feat.properties?.render_min_height ??
        0;

      const baseHeight = Math.max(6, Number(rawHeight) || 14);
      const baseMinHeight = Math.max(0, Number(rawMinHeight) || 0);

      coloredFeatures.push({
        type: 'Feature',
        properties: {
          severityColor: risk.color,
          flood_color: risk.color,
          risk_tier: risk.tier,
          height: baseHeight + 0.35,
          min_height: baseMinHeight,
          depth_meters: depthM,
        },
        geometry: feat.geometry,
      });
    }

    buildingsSource.setData({
      type: 'FeatureCollection',
      features: coloredFeatures,
    });
    setBlockBuildingCounts(counts);
  }, []);

  /**
   * Binds a specific hourly state (t in 0..24) from the cached 24-hour block series
   * directly to the Mapbox water tiles and 3-tier flooded buildings.
   * Preserves the selected 16 × 16 grid boundary layer at all times.
   */
  const applyBlockHourToMap = useCallback(
    (series, hourIndex) => {
      if (!series?.hours || activeModeRef.current !== 'SIMULATE') return;
      const clampedHr = Math.max(0, Math.min(24, Number(hourIndex) || 0));
      const hourState = series.hours[clampedHr];
      if (!hourState) return;

      const map = mapRef.current;
      if (map) {
        // 1. Water simulation layer for hour t
        const waterSrc = map.getSource('block-water-source');
        if (waterSrc && typeof waterSrc.setData === 'function') {
          waterSrc.setData(pooledCellsToGeoJSON(hourState));
        }

        // 2. Building severity layer for hour t
        syncBlockBuildings3Tier(hourState);

        // 3. Persistent Selected 16 × 16 Grid Boundary & Spotlight: keep visible at all times
        if (series.bounds) {
          const boundarySrc = map.getSource('block-boundary-source');
          if (boundarySrc && typeof boundarySrc.setData === 'function') {
            boundarySrc.setData(buildBlockBoundaryGeoJSON(series.bounds));
          }
          const spotlightSrc = map.getSource('block-spotlight-source');
          if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
            spotlightSrc.setData(buildSpotlightMaskGeoJSON(series.bounds));
          }
        }
      }
    },
    [syncBlockBuildings3Tier]
  );

  /**
   * Executes the localized 24-Hour (0h..24h) 16 × 16 Block Simulation for `SIMULATE` mode.
   * Guarded by monotonic simulationRequestIdRef so stale async calls never overwrite newer runs.
   * Guarantees the selected grid boundary is visible immediately and persists throughout.
   */
  const executeBlock24hSimulation = useCallback(
    async (bounds, rainMmHr, clogPct, targetHour = 0, shouldFlyToBlock = false) => {
      if (!bounds || activeModeRef.current !== 'SIMULATE') return;

      const requestId = ++simulationRequestIdRef.current;
      setIsSimulatingBlock(true);

      const map = mapRef.current;

      // 1. Render Spotlight Mask & 1 km × 1 km Block Boundary immediately (Persistent Selection Layer)
      if (map) {
        const spotlightSrc = map.getSource('block-spotlight-source');
        if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
          spotlightSrc.setData(buildSpotlightMaskGeoJSON(bounds));
        }

        const boundarySrc = map.getSource('block-boundary-source');
        if (boundarySrc && typeof boundarySrc.setData === 'function') {
          boundarySrc.setData(buildBlockBoundaryGeoJSON(bounds));
        }

        if (shouldFlyToBlock) {
          map.easeTo({
            center: bounds.center,
            zoom: Math.max(map.getZoom(), 15.2),
            duration: 650,
            essential: true,
          });
        }
      }

      // Allow DEM & building tiles to settle if camera moved
      await new Promise((resolve) => setTimeout(resolve, shouldFlyToBlock ? 220 : 20));
      if (requestId !== simulationRequestIdRef.current || activeModeRef.current !== 'SIMULATE') {
        return;
      }

      // 2. Query 3D elevation via map.queryTerrainElevation([lng, lat]) ?? 885.0
      const queryElevation =
        map && typeof map.queryTerrainElevation === 'function'
          ? (lng, lat) =>
              map.queryTerrainElevation([lng, lat], { exaggerated: false }) ?? 885.0
          : () => 885.0;

      const series = simulateBlock24Hours({
        bounds,
        rainfallMmHr: rainMmHr,
        cloggingPercent: clogPct,
        hourlyForecastMm: hourlyForecastRef.current,
        queryElevation,
        floodLocations: BENGALURU_FLOOD_LOCATIONS?.features || [],
        stormDrains: TRUNK_STORM_DRAINS_GEOJSON.features,
      });

      if (requestId !== simulationRequestIdRef.current || activeModeRef.current !== 'SIMULATE') {
        return;
      }

      block24hSeriesRef.current = series;
      setBlock24hSeries(series);
      setCurrentHour(targetHour);
      currentHourRef.current = targetHour;
      setIsSimulatingBlock(false);

      // 3. Render the target hour state onto the 16 × 16 block
      applyBlockHourToMap(series, targetHour);

      if (shouldFlyToBlock) {
        setTimeout(() => {
          if (
            requestId === simulationRequestIdRef.current &&
            activeModeRef.current === 'SIMULATE' &&
            block24hSeriesRef.current
          ) {
            const hState =
              block24hSeriesRef.current.hours[currentHourRef.current] ||
              block24hSeriesRef.current.hours[0];
            syncBlockBuildings3TierRef.current(hState);
          }
        }, 700);
      }
    },
    [applyBlockHourToMap]
  );

  // Interactive 24-Hour Playback Loop: Advances Hour 0 -> Hour 24 and stops automatically at Hour 24
  useEffect(() => {
    if (!isPlaying24h || activeMode !== 'SIMULATE' || !block24hSeries) return;

    const timer = setInterval(() => {
      setCurrentHour((prev) => {
        if (prev >= 24) {
          setIsPlaying24h(false);
          return 24;
        }
        const nextHr = prev + 1;
        currentHourRef.current = nextHr;
        if (block24hSeriesRef.current) {
          applyBlockHourToMap(block24hSeriesRef.current, nextHr);
        }
        if (nextHr >= 24) {
          setIsPlaying24h(false);
        }
        return nextHr;
      });
    }, 650);

    return () => clearInterval(timer);
  }, [isPlaying24h, activeMode, block24hSeries, applyBlockHourToMap]);

  // Immediate slider / marker hour scrub handler
  const handleSelectHour = useCallback(
    (hr) => {
      const clamped = Math.max(0, Math.min(24, Number(hr) || 0));
      setCurrentHour(clamped);
      currentHourRef.current = clamped;
      if (block24hSeriesRef.current) {
        applyBlockHourToMap(block24hSeriesRef.current, clamped);
      }
    },
    [applyBlockHourToMap]
  );

  /**
   * Renders Primary & Safe Alternate routes + Origin/Destination markers in REROUTE mode
   * with automatic route visual distinction, affected hazard section highlight,
   * divergence marker, and automatic Google Maps-style map bounds fitting.
   */
  const syncRerouteMapLayers = useCallback((assessment, activeRouteId, orig, dest) => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded() || activeModeRef.current !== 'REROUTE') return;

    const routeSource = map.getSource('commute-routes-source');
    if (routeSource && assessment) {
      const primary = assessment.primary_route;
      const safe = assessment.safe_alternate_route;
      const isRerouted = activeRouteId === safe.id;

      const {
        divergencePoint,
        affectedSectionCoords,
      } = identifyRouteDivergenceAndAffectedSection(primary, safe, primary.hazard_points);

      const features = [];

      // 1. Primary Arterial Corridor Line
      features.push({
        type: 'Feature',
        properties: {
          id: primary.id,
          role: 'PRIMARY_CORRIDOR',
          is_selected: !isRerouted,
          passability: primary.passability,
          color: !isRerouted
            ? primary.passability === 'IMPASSABLE'
              ? '#ef4444'
              : primary.passability === 'CAUTION'
              ? '#f97316'
              : '#0A84FF'
            : 'rgba(255, 255, 255, 0.28)',
        },
        geometry: {
          type: 'LineString',
          coordinates: primary.coordinates,
        },
      });

      // 2. Safe Alternative Detour Corridor Line
      features.push({
        type: 'Feature',
        properties: {
          id: safe.id,
          role: 'SAFE_DETOUR',
          is_selected: isRerouted,
          passability: safe.passability,
          color: isRerouted ? '#30D158' : 'rgba(48, 209, 88, 0.40)',
        },
        geometry: {
          type: 'LineString',
          coordinates: safe.coordinates,
        },
      });

      // 3. Visually identified affected road section (Inundated / Blocked segment in red)
      if (affectedSectionCoords && affectedSectionCoords.length >= 2) {
        features.push({
          type: 'Feature',
          properties: {
            id: 'affected_hazard_section',
            role: 'AFFECTED_HAZARD',
            is_selected: true,
            passability: 'IMPASSABLE',
            color: '#FF3B30',
          },
          geometry: {
            type: 'LineString',
            coordinates: affectedSectionCoords,
          },
        });
      }

      routeSource.setData({
        type: 'FeatureCollection',
        features,
      });

      // Automatically adjust map bounds so complete route from origin to destination is visible
      const activeCoords = isRerouted ? safe.coordinates : primary.coordinates;
      if (activeCoords && activeCoords.length > 0) {
        try {
          const bounds = new mapboxgl.LngLatBounds();
          for (const c of activeCoords) {
            bounds.extend(c);
          }
          if (orig?.coordinates) bounds.extend(orig.coordinates);
          if (dest?.coordinates) bounds.extend(dest.coordinates);

          map.fitBounds(bounds, {
            padding: { top: 90, bottom: 90, left: 340, right: 90 },
            duration: 1000,
            maxZoom: 15.2,
          });
        } catch {
          // ignore if map canvas not ready
        }
      }

      // 4. Origin, Destination, Divergence Point, and Hazard Markers
      const markersSource = map.getSource('reroute-markers-source');
      if (markersSource && orig && dest) {
        const markerFeatures = [
          {
            type: 'Feature',
            properties: { role: 'ORIGIN', label: orig.name, color: '#0A84FF' },
            geometry: { type: 'Point', coordinates: orig.coordinates },
          },
          {
            type: 'Feature',
            properties: { role: 'DESTINATION', label: dest.name, color: '#30D158' },
            geometry: { type: 'Point', coordinates: dest.coordinates },
          },
        ];

        // Mark where rerouting begins
        if (isRerouted && divergencePoint) {
          markerFeatures.push({
            type: 'Feature',
            properties: {
              role: 'DIVERGENCE',
              label: 'Reroute Divergence',
              color: '#F59E0B',
            },
            geometry: { type: 'Point', coordinates: divergencePoint },
          });
        }

        // Mark peak waterlogging hazard point on corridor
        if (primary.hazard_points && primary.hazard_points.length > 0) {
          markerFeatures.push({
            type: 'Feature',
            properties: {
              role: 'HAZARD',
              label: primary.hazard_points[0].hotspot.name,
              color: '#EF4444',
            },
            geometry: {
              type: 'Point',
              coordinates: primary.hazard_points[0].hotspot.coordinates,
            },
          });
        }

        markersSource.setData({
          type: 'FeatureCollection',
          features: markerFeatures,
        });
      }
    }
  }, []);

  /**
   * Executes City-Wide Bengaluru Flood Risk Assessment & Corridor Rerouting for `REROUTE` mode.
   */
  const executeRerouteEvaluation = useCallback(
    async (customOrigin = origin, customDest = destination) => {
      if (activeModeRef.current !== 'REROUTE') return;

      const requestId = ++simulationRequestIdRef.current;
      setIsRerouting(true);

      const effectiveRain =
        liveWeather.precipitationMm >= 15 ? liveWeather.precipitationMm : 85;

      fetchHydrologySimulation({
        rainfallRateMmHr: effectiveRain,
        cloggingPercent: 60,
      }).catch(() => {});

      const citySim = await runCityGridSimulationAsync({
        rainfallMmHr: effectiveRain,
        cloggingPercent: 60,
        shouldAbort: () =>
          requestId !== simulationRequestIdRef.current ||
          activeModeRef.current !== 'REROUTE',
      });

      if (
        !citySim ||
        requestId !== simulationRequestIdRef.current ||
        activeModeRef.current !== 'REROUTE'
      ) {
        return;
      }

      cityRerouteSimRef.current = citySim;

      const updatedHotspots = evaluateHotspotsFromGrid(citySim, BENGALURU_HOTSPOTS);
      const activeVehicle = VEHICLE_PROFILES[selectedVehicleType] || VEHICLE_PROFILES.STANDARD_CAR;
      const assessment = assessRouteOptions(customOrigin, customDest, updatedHotspots, {
        depthGrid: citySim.depthGrid,
        alerts: boardAlerts,
        vehicleProfile: activeVehicle,
        simulationProvenance: {
          rainfall_mm_hr: effectiveRain,
          clogging_pct: 60,
          source: 'SCS_CN_GRID_SIMULATION',
          active_closures_count: boardAlerts.filter((a) => a.status === 'ACTIVE' && a.water_depth_cm >= 30).length,
        },
      });

      rerouteManagerRef.current.setActiveRouteId(assessment.recommended_route_id);
      setRouteAssessment(assessment);
      setSelectedRouteId(assessment.recommended_route_id || assessment.primary_route.id);
      setIsRerouting(false);

      const map = mapRef.current;
      if (map && map.isStyleLoaded()) {
        const bounds = map.getBounds();
        const viewportBounds = bounds
          ? {
              west: bounds.getWest(),
              east: bounds.getEast(),
              south: bounds.getSouth(),
              north: bounds.getNorth(),
            }
          : null;

        const cityWaterSrc = map.getSource('flood-water-grid');
        if (cityWaterSrc) {
          cityWaterSrc.setData(buildWetWaterTilesGeoJSON(citySim, viewportBounds, 10000));
        }

        if (map.getLayer('bbmp-storm-drains-line')) {
          map.setLayoutProperty(
            'bbmp-storm-drains-line',
            'visibility',
            showRerouteDrains ? 'visible' : 'none'
          );
        }
        if (map.getLayer('bbmp-flood-hotspots-circle')) {
          map.setLayoutProperty(
            'bbmp-flood-hotspots-circle',
            'visibility',
            showRerouteHotspots ? 'visible' : 'none'
          );
        }

        syncRerouteMapLayers(
          assessment,
          assessment.recommended_route_id,
          customOrigin,
          customDest
        );
      }

      if (assessment.primary_route.hazard_points.length > 0) {
        const worst = assessment.primary_route.hazard_points[0];
        const flagTitle = `Corridor Alert: ${worst.hotspot.name}`;
        setBoardAlerts((prev) => {
          if (prev.some((a) => a.title === flagTitle)) return prev;
          submitAlertReport({
            title: flagTitle,
            description: `Waterlogged corridor on ${customOrigin.name} → ${customDest.name} (${worst.water_depth_cm} cm).`,
            location_name: worst.hotspot.locality || worst.hotspot.name,
            coordinates: worst.hotspot.coordinates,
            water_depth_cm: worst.water_depth_cm,
            severity: worst.water_depth_cm >= 80 ? 'CRITICAL' : 'SEVERE',
            is_stranded: false,
          }).catch(() => {});
          return [
            {
              id: `flag_${Date.now()}`,
              title: flagTitle,
              location_name: worst.hotspot.locality || worst.hotspot.name,
              coordinates: worst.hotspot.coordinates,
              water_depth_cm: worst.water_depth_cm,
              severity: worst.water_depth_cm >= 80 ? 'CRITICAL' : 'SEVERE',
            },
            ...prev,
          ];
        });
      }
    },
    [
      origin,
      destination,
      liveWeather.precipitationMm,
      showRerouteDrains,
      showRerouteHotspots,
      syncRerouteMapLayers,
      selectedVehicleType,
      boardAlerts,
    ]
  );

  // ============================================================================
  // Mode Transition Handlers (Strict Two-Mode State Machine: IDLE | SIMULATE | REROUTE)
  // ============================================================================
  const handleEnterSimulateMode = useCallback(() => {
    simulationRequestIdRef.current++;
    setIsPlaying24h(false);
    setCurrentHour(0);
    currentHourRef.current = 0;
    clearModeLayers(mapRef.current);
    block24hSeriesRef.current = null;
    cityRerouteSimRef.current = null;
    setBlock24hSeries(null);
    setBlockBuildingCounts({
      NONE: 0,
      MODERATE: 0,
      HIGH: 0,
      CRITICAL: 0,
      NO_RISK: 0,
      LOW: 0,
      VERY_HIGH: 0,
    });
    setRouteAssessment(null);
    setMapClickTarget(null);
    activeModeRef.current = 'SIMULATE';
    setActiveMode('SIMULATE');

    // Automatically select default Central Bengaluru block (Vidhana Soudha area)
    const defaultBounds = computeBlockBounds(77.5946, 12.9716);
    setSelectedBlockBounds(defaultBounds);
    selectedBlockBoundsRef.current = defaultBounds;

    const map = mapRef.current;
    if (map) {
      const boundarySrc = map.getSource('block-boundary-source');
      if (boundarySrc && typeof boundarySrc.setData === 'function') {
        boundarySrc.setData(buildBlockBoundaryGeoJSON(defaultBounds));
      }
      const spotlightSrc = map.getSource('block-spotlight-source');
      if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
        spotlightSrc.setData(buildSpotlightMaskGeoJSON(defaultBounds));
      }
    }

    executeBlock24hSimulation(defaultBounds, rainfallRef.current, cloggingRef.current, 0, true);
  }, [executeBlock24hSimulation]);

  const handleEnterRerouteMode = useCallback(() => {
    simulationRequestIdRef.current++;
    setIsPlaying24h(false);
    setCurrentHour(0);
    currentHourRef.current = 0;
    clearModeLayers(mapRef.current);
    block24hSeriesRef.current = null;
    setSelectedBlockBounds(null);
    selectedBlockBoundsRef.current = null;
    setBlock24hSeries(null);
    setBlockBuildingCounts({
      NONE: 0,
      MODERATE: 0,
      HIGH: 0,
      CRITICAL: 0,
      NO_RISK: 0,
      LOW: 0,
      VERY_HIGH: 0,
    });
    setMapClickTarget(null);
    activeModeRef.current = 'REROUTE';
    setActiveMode('REROUTE');

    setTimeout(() => {
      executeRerouteEvaluation(origin, destination);
    }, 0);
  }, [executeRerouteEvaluation, origin, destination]);

  const handleExitToIdle = useCallback(() => {
    simulationRequestIdRef.current++;
    setIsPlaying24h(false);
    setCurrentHour(0);
    currentHourRef.current = 0;
    clearModeLayers(mapRef.current);
    block24hSeriesRef.current = null;
    cityRerouteSimRef.current = null;
    setSelectedBlockBounds(null);
    selectedBlockBoundsRef.current = null;
    setBlock24hSeries(null);
    setBlockBuildingCounts({
      NONE: 0,
      MODERATE: 0,
      HIGH: 0,
      CRITICAL: 0,
      NO_RISK: 0,
      LOW: 0,
      VERY_HIGH: 0,
    });
    setRouteAssessment(null);
    setMapClickTarget(null);
    setIsSimulatingBlock(false);
    setIsRerouting(false);
    activeModeRef.current = 'IDLE';
    setActiveMode('IDLE');
  }, []);

  // Callback refs to keep map event handlers completely stable without re-initializing Mapbox
  const executeBlock24hSimulationRef = useRef(executeBlock24hSimulation);
  executeBlock24hSimulationRef.current = executeBlock24hSimulation;
  const syncBlockBuildings3TierRef = useRef(syncBlockBuildings3Tier);
  syncBlockBuildings3TierRef.current = syncBlockBuildings3Tier;

  // ============================================================================
  // Mapbox GL JS v3 Initialization (Starts completely clean in IDLE mode)
  // ============================================================================
  useEffect(() => {
    if (!mapContainerRef.current || !hasValidMapboxToken()) {
      setUseFallback(true);
      return;
    }

    mapboxgl.accessToken = MAPBOX_CONFIG.token;
    let mapInstance = null;

    try {
      const initialView = CAMERA_VIEWS.angled3D;

      mapInstance = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: MAPBOX_CONFIG.style,
        center: initialView.center,
        zoom: initialView.zoom,
        pitch: initialView.pitch,
        bearing: initialView.bearing,
        antialias: true,
        attributionControl: false,
      });

      mapRef.current = mapInstance;

      mapInstance.on('error', (event) => {
        const status = event?.error?.status || event?.status;
        const msg = (event?.error?.message || '').toLowerCase();
        if (status === 401 || msg.includes('access token') || msg.includes('unauthorized')) {
          setUseFallback(true);
        }
      });

      mapInstance.on('style.load', () => {
        // 1. Enable 3D Terrain DEM (mapbox://mapbox.mapbox-terrain-dem-v1)
        if (!mapInstance.getSource('mapbox-dem')) {
          mapInstance.addSource('mapbox-dem', {
            type: 'raster-dem',
            url: MAPBOX_CONFIG.terrainDemUrl,
            tileSize: 512,
            maxzoom: 14,
          });
        }

        mapInstance.setTerrain({
          source: 'mapbox-dem',
          exaggeration: MAPBOX_CONFIG.terrainExaggeration,
        });

        const layers = mapInstance.getStyle()?.layers || [];
        const labelLayerId = layers.find(
          (layer) => layer.type === 'symbol' && layer.layout && layer.layout['text-field']
        )?.id;

        // 2. Inverted Spotlight Mask Layer (SIMULATE mode only — empty in IDLE)
        mapInstance.addSource('block-spotlight-source', {
          type: 'geojson',
          data: EMPTY_FC,
        });
        mapInstance.addLayer(
          {
            id: 'block-spotlight-mask',
            type: 'fill',
            source: 'block-spotlight-source',
            paint: {
              'fill-color': '#09090B',
              'fill-opacity': 0.58,
            },
          },
          labelLayerId
        );

        // 3. Vibrant Solid Water Fills (No Dark Navy / Near-Black, Zero Patterns/Lines):
        //    Shallow: Light Cyan (#7DEBFF) -> Moderate: Sky Blue (#38BDF8)
        //    -> Deep: Bright Blue (#168BEB) -> Very Deep: Electric Blue (#075EDB)
        mapInstance.addSource('block-water-source', {
          type: 'geojson',
          data: EMPTY_FC,
        });
        mapInstance.addLayer(
          {
            id: 'block-water-fill',
            type: 'fill',
            source: 'block-water-source',
            paint: {
              'fill-color': [
                'interpolate',
                ['linear'],
                ['get', 'depth_meters'],
                0.10,
                WATER_DEPTH_PALETTE.SHALLOW,
                0.30,
                WATER_DEPTH_PALETTE.MODERATE,
                0.60,
                WATER_DEPTH_PALETTE.DEEP,
                0.80,
                WATER_DEPTH_PALETTE.VERY_DEEP,
              ],
              'fill-opacity': ['get', 'opacity'],
              'fill-outline-color': 'transparent',
            },
          },
          labelLayerId
        );

        // 4. Crisp 1 km × 1 km Block Boundary & 16 × 16 Grid Overlay (SIMULATE mode only — empty in IDLE)
        mapInstance.addSource('block-boundary-source', {
          type: 'geojson',
          data: EMPTY_FC,
        });
        mapInstance.addLayer(
          {
            id: 'block-boundary-line',
            type: 'line',
            source: 'block-boundary-source',
            paint: {
              'line-color': [
                'case',
                ['get', 'is_perimeter'],
                '#38BDF8',
                'rgba(56, 189, 248, 0.40)',
              ],
              'line-width': [
                'case',
                ['get', 'is_perimeter'],
                3.0,
                1.0,
              ],
              'line-opacity': 0.95,
            },
          },
          labelLayerId
        );

        // 6. City-Wide Flood Water Grid (REROUTE mode only — empty in IDLE, vibrant cyan/blue palette)
        mapInstance.addSource('flood-water-grid', {
          type: 'geojson',
          data: EMPTY_FC,
        });
        mapInstance.addLayer(
          {
            id: 'water-grid-fill',
            type: 'fill',
            source: 'flood-water-grid',
            paint: {
              'fill-color': [
                'interpolate',
                ['linear'],
                ['get', 'depth_meters'],
                0.15,
                WATER_DEPTH_PALETTE.SHALLOW,
                0.35,
                WATER_DEPTH_PALETTE.MODERATE,
                0.60,
                WATER_DEPTH_PALETTE.DEEP,
                0.85,
                WATER_DEPTH_PALETTE.VERY_DEEP,
              ],
              'fill-opacity': ['get', 'opacity'],
            },
          },
          labelLayerId
        );

        // 7. Ingested Bengaluru Stormwater Drains Network (Hidden in IDLE, shown in REROUTE)
        mapInstance.addSource('bbmp-storm-drains', {
          type: 'geojson',
          data: TRUNK_STORM_DRAINS_GEOJSON,
        });
        mapInstance.addLayer(
          {
            id: 'bbmp-storm-drains-line',
            type: 'line',
            source: 'bbmp-storm-drains',
            layout: { visibility: 'none' },
            paint: {
              'line-color': [
                'match',
                ['get', 'hierarchy'],
                'PRIMARY',
                '#168BEB',
                'SECONDARY',
                '#38BDF8',
                '#7DEBFF',
              ],
              'line-width': [
                'match',
                ['get', 'hierarchy'],
                'PRIMARY',
                2.2,
                'SECONDARY',
                1.2,
                1.0,
              ],
              'line-opacity': 0.58,
            },
          },
          labelLayerId
        );

        // 8. Ingested BBMP Flood Hotspots (Hidden in IDLE, shown in REROUTE)
        mapInstance.addSource('bbmp-flood-hotspots', {
          type: 'geojson',
          data: BENGALURU_FLOOD_LOCATIONS,
        });
        mapInstance.addLayer(
          {
            id: 'bbmp-flood-hotspots-circle',
            type: 'circle',
            source: 'bbmp-flood-hotspots',
            layout: { visibility: 'none' },
            minzoom: 11,
            paint: {
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 2.5, 15, 5.5],
              'circle-color': [
                'match',
                ['get', 'category'],
                'FLOOD_VULNERABLE_LOCATION',
                '#EF4444',
                'FLOOD_PRONE_LOCATION',
                '#F59E0B',
                '#38BDF8',
              ],
              'circle-stroke-width': 1,
              'circle-stroke-color': '#141416',
              'circle-opacity': 0.85,
            },
          },
          labelLayerId
        );

        // 9. Commute Route Corridors & Origin/Destination Pins (REROUTE mode only — empty in IDLE)
        mapInstance.addSource('commute-routes-source', {
          type: 'geojson',
          data: EMPTY_FC,
        });
        mapInstance.addLayer(
          {
            id: 'commute-routes-line',
            type: 'line',
            source: 'commute-routes-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': ['case', ['get', 'is_selected'], 5.5, 3.0],
              'line-opacity': ['case', ['get', 'is_selected'], 0.96, 0.45],
            },
          },
          labelLayerId
        );

        mapInstance.addSource('reroute-markers-source', {
          type: 'geojson',
          data: EMPTY_FC,
        });
        mapInstance.addLayer({
          id: 'reroute-markers-circle',
          type: 'circle',
          source: 'reroute-markers-source',
          paint: {
            'circle-radius': 7,
            'circle-color': ['get', 'color'],
            'circle-stroke-width': 2,
            'circle-stroke-color': '#FFFFFF',
          },
        });

        // 10. Base Unhighlighted 3D Building Extrusions
        if (mapInstance.getSource('composite') && !mapInstance.getLayer('3d-buildings')) {
          mapInstance.addLayer(
            {
              id: '3d-buildings',
              source: 'composite',
              'source-layer': 'building',
              filter: ['==', 'extrude', 'true'],
              type: 'fill-extrusion',
              minzoom: 12.5,
              paint: {
                'fill-extrusion-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'height'],
                  0,
                  '#242426',
                  40,
                  '#2C2C2E',
                  120,
                  '#3A3A3C',
                ],
                'fill-extrusion-height': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  12.5,
                  0,
                  13.8,
                  ['get', 'height'],
                ],
                'fill-extrusion-base': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  12.5,
                  0,
                  13.8,
                  ['get', 'min_height'],
                ],
                'fill-extrusion-opacity': 0.88,
              },
            },
            labelLayerId
          );
        }

        // 11. Flooded Buildings Severity Overlay (SIMULATE block mode only — empty in IDLE)
        mapInstance.addSource('flooded-buildings-source', {
          type: 'geojson',
          data: EMPTY_FC,
        });
        mapInstance.addLayer(
          {
            id: 'flooded-buildings-layer',
            type: 'fill-extrusion',
            source: 'flooded-buildings-source',
            minzoom: 12.5,
            layout: {
              visibility: 'visible',
            },
            paint: {
              'fill-extrusion-color': [
                'coalesce',
                ['get', 'severityColor'],
                ['get', 'flood_color'],
                '#FDE047',
              ],
              'fill-extrusion-height': [
                'interpolate',
                ['linear'],
                ['zoom'],
                12.5,
                0,
                13.8,
                ['get', 'height'],
              ],
              'fill-extrusion-base': [
                'interpolate',
                ['linear'],
                ['zoom'],
                12.5,
                0,
                13.8,
                ['get', 'min_height'],
              ],
              'fill-extrusion-opacity': 0.90,
            },
          },
          labelLayerId
        );

        // Guarantee flooded-buildings-layer is placed above 3d-buildings
        if (mapInstance.getLayer('3d-buildings') && mapInstance.getLayer('flooded-buildings-layer')) {
          try {
            mapInstance.moveLayer('flooded-buildings-layer', labelLayerId);
          } catch {}
        }
      });

      // Handle Map Clicks according to activeMode ('SIMULATE' vs 'REROUTE')
      const handleMapClick = (e) => {
        // Prevent map click re-selection when clicking on UI panels
        const targetEl = e.originalEvent?.target;
        if (
          targetEl &&
          targetEl.closest &&
          targetEl.closest(
            '.sim-panel, .timeline-dock, .reroute-panel, .awareness-board, .map-controls-panel, .mode-toggle-banner'
          )
        ) {
          return;
        }

        const { lng, lat } = e.lngLat;

        if (activeModeRef.current === 'SIMULATE') {
          // 1. Stop existing playback
          setIsPlaying24h(false);

          // 2. Remove previous water overlay
          const waterSrc = mapInstance.getSource('block-water-source');
          if (waterSrc && typeof waterSrc.setData === 'function') {
            waterSrc.setData(EMPTY_FC);
          }

          // 3. Restore previous buildings to original colours (clear flooded buildings layer)
          const bldSrc = mapInstance.getSource('flooded-buildings-source');
          if (bldSrc && typeof bldSrc.setData === 'function') {
            bldSrc.setData(EMPTY_FC);
          }

          // 4. Remove previous grid boundary
          const boundarySrc = mapInstance.getSource('block-boundary-source');
          if (boundarySrc && typeof boundarySrc.setData === 'function') {
            boundarySrc.setData(EMPTY_FC);
          }
          const spotlightSrc = mapInstance.getSource('block-spotlight-source');
          if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
            spotlightSrc.setData(EMPTY_FC);
          }

          // 5. Remove previous block details & statistics
          block24hSeriesRef.current = null;
          setBlock24hSeries(null);
          setBlockBuildingCounts({
            NONE: 0,
            MODERATE: 0,
            HIGH: 0,
            CRITICAL: 0,
            NO_RISK: 0,
            LOW: 0,
            VERY_HIGH: 0,
          });

          // 6. Create the new 16×16 grid boundary
          const newBounds = computeBlockBounds(lng, lat);
          setSelectedBlockBounds(newBounds);
          selectedBlockBoundsRef.current = newBounds;

          // 7. Keep the new grid visible IMMEDIATELY
          if (boundarySrc && typeof boundarySrc.setData === 'function') {
            boundarySrc.setData(buildBlockBoundaryGeoJSON(newBounds));
          }
          if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
            spotlightSrc.setData(buildSpotlightMaskGeoJSON(newBounds));
          }

          // 8. Initialize the new simulation at Hour 0
          setCurrentHour(0);
          currentHourRef.current = 0;
          executeBlock24hSimulationRef.current(
            newBounds,
            rainfallRef.current,
            cloggingRef.current,
            0,
            true
          );
        } else if (activeModeRef.current === 'REROUTE' && mapClickTargetRef.current) {
          const pickedPoint = {
            name: `Map Pin (${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E)`,
            coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
          };
          if (mapClickTargetRef.current === 'origin') {
            setOrigin(pickedPoint);
            setOriginQuery(pickedPoint.name);
            originRef.current = pickedPoint;
            executeRerouteEvaluation(pickedPoint, destinationRef.current || destination);
          } else {
            setDestination(pickedPoint);
            setDestQuery(pickedPoint.name);
            destinationRef.current = pickedPoint;
            executeRerouteEvaluation(originRef.current || origin, pickedPoint);
          }
          setMapClickTarget(null);
        }
      };

      // Re-sync 3-tier buildings in SIMULATE mode or viewport water in REROUTE mode on moveend
      const handleMoveEnd = () => {
        if (activeModeRef.current === 'SIMULATE') {
          // Always ensure the selected 16×16 grid boundary stays visible on map move
          const activeBounds = selectedBlockBoundsRef.current;
          if (activeBounds) {
            const boundarySrc = mapInstance.getSource('block-boundary-source');
            if (boundarySrc && typeof boundarySrc.setData === 'function') {
              boundarySrc.setData(buildBlockBoundaryGeoJSON(activeBounds));
            }
            const spotlightSrc = mapInstance.getSource('block-spotlight-source');
            if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
              spotlightSrc.setData(buildSpotlightMaskGeoJSON(activeBounds));
            }
          }

          if (block24hSeriesRef.current) {
            const activeHourState =
              block24hSeriesRef.current.hours[currentHourRef.current] ||
              block24hSeriesRef.current.hours[0];
            syncBlockBuildings3TierRef.current(activeHourState);
          }
        } else if (activeModeRef.current === 'REROUTE' && cityRerouteSimRef.current) {
          const bounds = mapInstance.getBounds();
          const viewportBounds = bounds
            ? {
                west: bounds.getWest(),
                east: bounds.getEast(),
                south: bounds.getSouth(),
                north: bounds.getNorth(),
              }
            : null;
          const cityWaterSrc = mapInstance.getSource('flood-water-grid');
          if (cityWaterSrc) {
            cityWaterSrc.setData(
              buildWetWaterTilesGeoJSON(cityRerouteSimRef.current, viewportBounds, 10000)
            );
          }
        }
      };

      // Re-sync building highlights when map finishes rendering and becomes idle
      const handleMapIdle = () => {
        if (activeModeRef.current === 'SIMULATE' && block24hSeriesRef.current) {
          const activeHourState =
            block24hSeriesRef.current.hours[currentHourRef.current] ||
            block24hSeriesRef.current.hours[0];
          syncBlockBuildings3TierRef.current(activeHourState);
        }
      };

      mapInstance.on('click', handleMapClick);
      mapInstance.on('moveend', handleMoveEnd);
      mapInstance.on('idle', handleMapIdle);

      return () => {
        mapInstance.off('click', handleMapClick);
        mapInstance.off('moveend', handleMoveEnd);
        mapInstance.off('idle', handleMapIdle);
        mapInstance.remove();
        mapRef.current = null;
      };
    } catch {
      setUseFallback(true);
    }
  }, []);

  // Update REROUTE drain/hotspot layer visibility when checkboxes change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded() || activeMode !== 'REROUTE') return;
    if (map.getLayer('bbmp-storm-drains-line')) {
      map.setLayoutProperty(
        'bbmp-storm-drains-line',
        'visibility',
        showRerouteDrains ? 'visible' : 'none'
      );
    }
    if (map.getLayer('bbmp-flood-hotspots-circle')) {
      map.setLayoutProperty(
        'bbmp-flood-hotspots-circle',
        'visibility',
        showRerouteHotspots ? 'visible' : 'none'
      );
    }
  }, [activeMode, showRerouteDrains, showRerouteHotspots]);

  // LocationIQ Autocomplete Handlers for REROUTE Mode
  const handleOriginSearchChange = async (val) => {
    setOriginQuery(val);
    if (val.trim().length >= 2) {
      const results = await searchPlaces(val);
      setOriginSuggestions(results);
    } else {
      setOriginSuggestions([]);
    }
  };

  const handleDestSearchChange = async (val) => {
    setDestQuery(val);
    if (val.trim().length >= 2) {
      const results = await searchPlaces(val);
      setDestSuggestions(results);
    } else {
      setDestSuggestions([]);
    }
  };

  // Interactive 3D Dark-Mode Fallback Renderer when VITE_MAPBOX_TOKEN is missing
  useEffect(() => {
    if (!useFallback || !fallbackCanvasRef.current) return;

    const canvas = fallbackCanvasRef.current;
    const ctx = canvas.getContext('2d');
    let animFrameId = null;

    const targetPitch = viewMode === 'angled3D' ? 55 : 0;
    const targetBearing = viewMode === 'angled3D' ? -15 : 0;

    if (typeof canvas._currentPitch !== 'number') {
      canvas._currentPitch = targetPitch;
      canvas._currentBearing = targetBearing;
    }

    const renderScene = () => {
      canvas.width = window.innerWidth * window.devicePixelRatio;
      canvas.height = window.innerHeight * window.devicePixelRatio;
      ctx.save();
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      canvas._currentPitch += (targetPitch - canvas._currentPitch) * 0.12;
      canvas._currentBearing += (targetBearing - canvas._currentBearing) * 0.12;

      const pitchRad = (canvas._currentPitch * Math.PI) / 180;
      const bearingRad = (canvas._currentBearing * Math.PI) / 180;

      ctx.fillStyle = '#141416';
      ctx.fillRect(0, 0, vw, vh);

      const cx = vw / 2;
      const cy = vh / 2 + (canvas._currentPitch / 55) * 40;

      const project3D = (x, y, z) => {
        const rx = x * Math.cos(bearingRad) - y * Math.sin(bearingRad);
        const ry = x * Math.sin(bearingRad) + y * Math.cos(bearingRad);
        const screenX = cx + rx;
        const screenY = cy + ry * Math.cos(pitchRad) - z * Math.sin(pitchRad);
        return [screenX, screenY, ry];
      };

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      const gridRange = 560;
      const step = 56;

      for (let gx = -gridRange; gx <= gridRange; gx += step) {
        ctx.beginPath();
        for (let gy = -gridRange; gy <= gridRange; gy += step) {
          const terrainZ = Math.sin(gx * 0.008) * Math.cos(gy * 0.008) * 14;
          const [sx, sy] = project3D(gx, gy, terrainZ);
          if (gy === -gridRange) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      for (let gy = -gridRange; gy <= gridRange; gy += step) {
        ctx.beginPath();
        for (let gx = -gridRange; gx <= gridRange; gx += step) {
          const terrainZ = Math.sin(gx * 0.008) * Math.cos(gy * 0.008) * 14;
          const [sx, sy] = project3D(gx, gy, terrainZ);
          if (gx === -gridRange) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      const activeHourState =
        activeMode === 'SIMULATE' && block24hSeriesRef.current
          ? block24hSeriesRef.current.hours[currentHour]
          : null;

      const sorted = [...FALLBACK_BUILDINGS]
        .map((b) => ({
          ...b,
          depthKey: b.x * Math.sin(bearingRad) + b.y * Math.cos(bearingRad),
        }))
        .sort((a, b) => a.depthKey - b.depthKey);

      for (const b of sorted) {
        const hw = b.w / 2;
        const hd = b.d / 2;
        const baseZ = Math.sin(b.x * 0.008) * Math.cos(b.y * 0.008) * 14;
        const topZ = baseZ + b.h;

        const depthM = activeHourState
          ? lookupBlockCellDepth(activeHourState, b.lng, b.lat)
          : 0;
        const risk = activeHourState
          ? classifySixTierBuildingRisk(depthM)
          : { color: null };

        const baseCorners = [
          project3D(b.x - hw, b.y - hd, baseZ),
          project3D(b.x + hw, b.y - hd, baseZ),
          project3D(b.x + hw, b.y + hd, baseZ),
          project3D(b.x - hw, b.y + hd, baseZ),
        ];

        const topCorners = [
          project3D(b.x - hw, b.y - hd, topZ),
          project3D(b.x + hw, b.y - hd, topZ),
          project3D(b.x + hw, b.y + hd, topZ),
          project3D(b.x - hw, b.y + hd, topZ),
        ];

        ctx.fillStyle = risk.color ? `${risk.color}B8` : '#232326';
        ctx.strokeStyle = risk.color || 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;

        for (let i = 0; i < 4; i++) {
          const next = (i + 1) % 4;
          ctx.beginPath();
          ctx.moveTo(baseCorners[i][0], baseCorners[i][1]);
          ctx.lineTo(baseCorners[next][0], baseCorners[next][1]);
          ctx.lineTo(topCorners[next][0], topCorners[next][1]);
          ctx.lineTo(topCorners[i][0], topCorners[i][1]);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.fillStyle = risk.color || '#2C2C2E';
        ctx.beginPath();
        ctx.moveTo(topCorners[0][0], topCorners[0][1]);
        for (let i = 1; i < 4; i++) {
          ctx.lineTo(topCorners[i][0], topCorners[i][1]);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();

      if (
        Math.abs(targetPitch - canvas._currentPitch) > 0.15 ||
        Math.abs(targetBearing - canvas._currentBearing) > 0.15
      ) {
        animFrameId = requestAnimationFrame(renderScene);
      }
    };

    animFrameId = requestAnimationFrame(renderScene);
    window.addEventListener('resize', renderScene);

    return () => {
      if (animFrameId) cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', renderScene);
    };
  }, [useFallback, viewMode, activeMode, block24hSeries, currentHour]);

  // Toggle between Angled 3D View and Top-Down 3D View
  const handleToggleView = useCallback(() => {
    const nextMode = viewMode === 'angled3D' ? 'topDown3D' : 'angled3D';
    const targetCamera = CAMERA_VIEWS[nextMode];
    setViewMode(nextMode);

    if (mapRef.current && !useFallback) {
      const currentCenter = mapRef.current.getCenter();
      mapRef.current.easeTo({
        center: [currentCenter.lng, currentCenter.lat],
        zoom: targetCamera.zoom,
        pitch: targetCamera.pitch,
        bearing: targetCamera.bearing,
        duration: targetCamera.duration,
        essential: true,
      });
    }
  }, [viewMode, useFallback]);

  // Core Map Control: Locate Me / Recenter Bengaluru
  const handleLocateMe = useCallback(() => {
    const flyToCoord = (lng, lat) => {
      if (mapRef.current && !useFallback) {
        mapRef.current.easeTo({
          center: [lng, lat],
          zoom: 15.0,
          duration: 900,
          essential: true,
        });
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => flyToCoord(pos.coords.longitude, pos.coords.latitude),
        () => flyToCoord(77.5946, 12.9716),
        { timeout: 3500 }
      );
    } else {
      flyToCoord(77.5946, 12.9716);
    }
  }, [useFallback]);

  const isAngled3D = viewMode === 'angled3D';
  const activeHourState =
    activeMode === 'SIMULATE' && block24hSeries
      ? block24hSeries.hours[currentHour] || block24hSeries.hours[0]
      : null;

  return (
    <div className="map-viewport">
      {/* Mapbox GL JS 3D container */}
      <div
        ref={mapContainerRef}
        className="map-canvas"
        style={{
          display: useFallback ? 'none' : 'block',
          cursor:
            activeMode === 'SIMULATE' || mapClickTarget ? 'crosshair' : 'grab',
        }}
      />

      {/* Fallback 3D Canvas if VITE_MAPBOX_TOKEN is missing */}
      {useFallback && (
        <>
          <canvas
            ref={fallbackCanvasRef}
            className="map-canvas"
            onClick={() => {
              if (activeMode === 'SIMULATE') {
                const bounds = computeBlockBounds(77.5946, 12.9716);
                setSelectedBlockBounds(bounds);
                executeBlock24hSimulation(
                  bounds,
                  rainfallMmHr,
                  cloggingPercent,
                  0,
                  false
                );
              }
            }}
          />
          <div className="fallback-notice" role="status">
            <span className="fallback-dot" />
            <span>
              3D Preview Mode (Bengaluru <code>77.5946, 12.9716</code>) — Set{' '}
              <code>VITE_MAPBOX_TOKEN</code> in <code>frontend/.env</code> for live Mapbox
              dark-v11 tiles
            </span>
          </div>
        </>
      )}

      {/* Top-Left Core Map Controls: 3D/Top View Toggle + Locate Me */}
      <div className="top-left-controls">
        <button
          type="button"
          onClick={handleToggleView}
          className={`view-toggle-btn ${isAngled3D ? 'is-3d' : 'is-top'}`}
          title="Toggle between Angled 3D View (pitch 55°) and Top-Down 3D View (pitch 0°)"
        >
          <span className="view-toggle-badge">{isAngled3D ? '3D' : '2D'}</span>
          <span className="view-toggle-text">
            {isAngled3D ? '3D View · 55°' : 'Top View · 0°'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleLocateMe}
          className="locate-me-btn"
          title="Locate Me / Recenter Bengaluru"
        >
          Locate Me
        </button>
      </div>

      {/* Primary Two-Mode Launcher Bar (SIMULATE | REROUTE) */}
      <div className="mode-launcher-bar" role="toolbar" aria-label="Operational Modes">
        <button
          type="button"
          onClick={handleEnterSimulateMode}
          className={`mode-launcher-btn ${activeMode === 'SIMULATE' ? 'active' : ''}`}
        >
          SIMULATE
        </button>
        <button
          type="button"
          onClick={handleEnterRerouteMode}
          className={`mode-launcher-btn ${activeMode === 'REROUTE' ? 'active' : ''}`}
        >
          REROUTE
        </button>
        {activeMode !== 'IDLE' && (
          <button
            type="button"
            onClick={handleExitToIdle}
            className="mode-exit-pill"
          >
            {activeMode === 'SIMULATE' ? 'Exit Block View' : 'Exit Reroute'}
          </button>
        )}
      </div>

      {/* Prompt Banner when SIMULATE mode is entered before a block is clicked */}
      {activeMode === 'SIMULATE' && !selectedBlockBounds && (
        <div className="simulate-prompt-banner" role="status">
          <span className="prompt-pulse-dot" />
          <span>Select a block on the map to simulate.</span>
        </div>
      )}

      {/* Prompt Banner when picking Origin / Destination on map in REROUTE mode */}
      {activeMode === 'REROUTE' && mapClickTarget && (
        <div className="simulate-prompt-banner" role="status">
          <span className="prompt-pulse-dot" />
          <span>
            Click anywhere on the map to set{' '}
            <strong>{mapClickTarget === 'origin' ? 'Origin' : 'Destination'}</strong>.
          </span>
        </div>
      )}

      {/* =====================================================================
          MODE 1: SIMULATE — Localized 24-Hour 16 × 16 Block Panel & Legend
          ===================================================================== */}
      {activeMode === 'SIMULATE' && (
        <aside className="sim-panel" aria-label="16x16 Block 24-Hour Flood Simulation Controls">
          <div className="sim-panel-header">
            <div>
              <div className="sim-panel-title">16&times;16 Block 24h Twin</div>
              <div className="sim-panel-subtitle">
                1 km &times; 1 km Spotlight &middot; 256 DEM Cells
              </div>
            </div>
            <span className="sim-badge">Modelled 24h</span>
          </div>

          {selectedBlockBounds ? (
            <div className="sim-block-coords">
              Block Center: <code>{selectedBlockBounds.center[1].toFixed(4)}°N</code>,{' '}
              <code>{selectedBlockBounds.center[0].toFixed(4)}°E</code>
              <div className="sim-block-hint">
                Click any other location on the map to re-locate the 16&times;16 grid.
              </div>
            </div>
          ) : (
            <div className="sim-idle-hint">
              Click any neighborhood block on the 3D map to lock the{' '}
              <strong>1 km &times; 1 km (16&times;16)</strong> 24-hour simulation grid.
            </div>
          )}

          {/* Peak Rainfall Intensity Slider (0 - 300 mm/hr) */}
          <div className="sim-control-group">
            <div className="sim-control-label">
              <span>Peak Storm Rainfall</span>
              <span className="sim-control-value">{rainfallMmHr} mm/hr</span>
            </div>
            <input
              type="range"
              min={0}
              max={300}
              step={5}
              value={rainfallMmHr}
              onChange={(e) => setRainfallMmHr(Number(e.target.value))}
              className="sim-slider"
              aria-label="Peak storm rainfall intensity in millimeters per hour"
            />
          </div>

          {/* Drain Clogging Slider (0 - 100%) */}
          <div className="sim-control-group">
            <div className="sim-control-label">
              <span>Drain Clogging</span>
              <span className="sim-control-value">{cloggingPercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={cloggingPercent}
              onChange={(e) => setCloggingPercent(Number(e.target.value))}
              className="sim-slider"
              aria-label="Drain clogging percentage"
            />
          </div>

          {/* Run / Update 24h Simulation & Exit Buttons */}
          <div className="sim-action-row">
            <button
              type="button"
              disabled={!selectedBlockBounds || isSimulatingBlock}
              onClick={() => {
                setIsPlaying24h(false);
                executeBlock24hSimulation(
                  selectedBlockBounds,
                  rainfallMmHr,
                  cloggingPercent,
                  currentHour,
                  false
                );
              }}
              className="sim-run-btn"
            >
              {isSimulatingBlock
                ? 'Simulating 24h Series...'
                : selectedBlockBounds
                ? 'Run / Update 24h Simulation'
                : 'Click Map to Select Block'}
            </button>
            <button
              type="button"
              onClick={handleExitToIdle}
              className="sim-reset-btn"
            >
              Exit
            </button>
          </div>

          {/* Strict 3-Tier Building Flood Severity Legend & Water Depth Palette */}
          <div className="sim-metrics">
            <div className="sim-section-caption">
              Building Flood Severity Legend (Inside 16&times;16 Block)
            </div>

            <div className="sim-legend-row">
              <span className="sim-legend-item">
                <span
                  className="sim-dot"
                  style={{ backgroundColor: STRICT_THREE_TIER_BUILDING_COLORS.CRITICAL }}
                />
                Critical (&ge;0.80m)
              </span>
              <span className="sim-legend-count">
                {activeHourState
                  ? `${activeHourState.stats.tierCounts.CRITICAL || 0} cells`
                  : 'Critical'}
                {blockBuildingCounts.CRITICAL > 0
                  ? ` · ${blockBuildingCounts.CRITICAL} bldgs`
                  : ''}
              </span>
            </div>

            <div className="sim-legend-row">
              <span className="sim-legend-item">
                <span
                  className="sim-dot"
                  style={{ backgroundColor: STRICT_THREE_TIER_BUILDING_COLORS.HIGH }}
                />
                High (0.60–0.79m)
              </span>
              <span className="sim-legend-count">
                {activeHourState
                  ? `${activeHourState.stats.tierCounts.HIGH || 0} cells`
                  : 'High'}
                {blockBuildingCounts.HIGH > 0
                  ? ` · ${blockBuildingCounts.HIGH} bldgs`
                  : ''}
              </span>
            </div>

            <div className="sim-legend-row">
              <span className="sim-legend-item">
                <span
                  className="sim-dot"
                  style={{ backgroundColor: STRICT_THREE_TIER_BUILDING_COLORS.MODERATE }}
                />
                Moderate (0.30–0.59m)
              </span>
              <span className="sim-legend-count">
                {activeHourState
                  ? `${activeHourState.stats.tierCounts.MODERATE || 0} cells`
                  : 'Moderate'}
                {blockBuildingCounts.MODERATE > 0
                  ? ` · ${blockBuildingCounts.MODERATE} bldgs`
                  : ''}
              </span>
            </div>

            <div className="sim-legend-row">
              <span className="sim-legend-item">
                <span className="sim-dot sim-dot-none" />
                No / Low Risk (&lt;0.30m)
              </span>
              <span className="sim-legend-count">Original Colour</span>
            </div>

            <div className="sim-divider" />

            {/* Vibrant Solid Water Depth Palette Bar */}
            <div className="sim-section-caption">Water Depth Palette (Solid Fills)</div>
            <div className="water-palette-bar">
              <span style={{ backgroundColor: WATER_DEPTH_PALETTE.SHALLOW }}>Shallow</span>
              <span style={{ backgroundColor: WATER_DEPTH_PALETTE.MODERATE }}>Moderate</span>
              <span style={{ backgroundColor: WATER_DEPTH_PALETTE.DEEP }}>Deep</span>
              <span style={{ backgroundColor: WATER_DEPTH_PALETTE.VERY_DEEP }}>Very Deep</span>
            </div>

            {activeHourState && (
              <>
                <div className="sim-divider" />
                <div className="sim-stats-grid">
                  <div>
                    <div className="sim-stat-label">Hour {currentHour} Rain</div>
                    <div className="sim-stat-val">
                      {activeHourState.metrics.rainfallMmHr} mm/h
                    </div>
                  </div>
                  <div>
                    <div className="sim-stat-label">Base Ponding</div>
                    <div className="sim-stat-val">
                      {activeHourState.metrics.baseDepthM} m
                    </div>
                  </div>
                  <div>
                    <div className="sim-stat-label">Peak Cell</div>
                    <div className="sim-stat-val">
                      {activeHourState.stats.maxDepthM} m
                    </div>
                  </div>
                </div>
                <div className="sim-stats-grid">
                  <div>
                    <div className="sim-stat-label">DEM Min/Max</div>
                    <div className="sim-stat-val">
                      {Math.round(activeHourState.minElev)}–{Math.round(activeHourState.maxElev)}m
                    </div>
                  </div>
                  <div>
                    <div className="sim-stat-label">Wet Cells</div>
                    <div className="sim-stat-val">{activeHourState.stats.wetCount}/256</div>
                  </div>
                  <div>
                    <div className="sim-stat-label">Qin / Qout</div>
                    <div className="sim-stat-val">
                      {activeHourState.metrics.qIn}/{activeHourState.metrics.qOut}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>
      )}

      {/* =====================================================================
          INTERACTIVE 24-HOUR PLAYBACK TIMELINE
          Shown ONLY in SIMULATE mode after a 16 × 16 block has been selected
          ===================================================================== */}
      {activeMode === 'SIMULATE' && selectedBlockBounds && block24hSeries && (
        <div
          className="timeline-dock"
          role="region"
          aria-label="24-Hour Block Simulation Playback Timeline"
        >
          <div className="timeline-top-row">
            {/* PLAY / PAUSE / RESET Buttons */}
            <div className="timeline-controls">
              <button
                type="button"
                onClick={() => {
                  if (currentHour >= 24) {
                    handleSelectHour(0);
                    setIsPlaying24h(true);
                  } else {
                    setIsPlaying24h(true);
                  }
                }}
                disabled={isPlaying24h}
                className={`timeline-ctrl-btn ${isPlaying24h ? 'active' : ''}`}
              >
                PLAY
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying24h(false)}
                disabled={!isPlaying24h}
                className="timeline-ctrl-btn"
              >
                PAUSE
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying24h(false);
                  handleSelectHour(0);
                }}
                className="timeline-ctrl-btn"
                title="Reset to Hour 0"
              >
                RESET
              </button>
            </div>

            {/* Current Hour & Live State Readout */}
            <div className="timeline-readout">
              <span className="timeline-hour-pill">
                Hour {currentHour} / 24h
              </span>
              {activeHourState && (
                <span className="timeline-telemetry-text">
                  Rain: <strong>{activeHourState.metrics.rainfallMmHr} mm/hr</strong> &middot;
                  Peak Depth: <strong>{activeHourState.stats.maxDepthM} m</strong> &middot;
                  Flooded Cells: <strong>{activeHourState.stats.wetCount}/256</strong>
                </span>
              )}
            </div>
          </div>

          {/* Interactive Draggable Slider (0h - 24h) */}
          <input
            type="range"
            min={0}
            max={24}
            step={1}
            value={currentHour}
            onChange={(e) => {
              setIsPlaying24h(false);
              handleSelectHour(Number(e.target.value));
            }}
            className="timeline-slider"
            aria-label="24-hour flood simulation timeline scrubber"
          />

          {/* Clickable & Visible Hour Markers: 0h, 3h, 6h, 9h, 12h, 15h, 18h, 21h, 24h */}
          <div className="timeline-markers">
            {TIMELINE_MARKERS.map((mk) => (
              <button
                key={mk}
                type="button"
                onClick={() => {
                  setIsPlaying24h(false);
                  handleSelectHour(mk);
                }}
                className={`timeline-marker-btn ${currentHour === mk ? 'active' : ''}`}
              >
                {mk}h
              </button>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 2: REROUTE — Full Bengaluru Flood Risk & Corridor Rerouting Panel
          (Independent of 16x16 block & without 24-hour playback timeline)
          ===================================================================== */}
      {activeMode === 'REROUTE' && (
        <aside className="sim-panel" aria-label="Bengaluru Flood Rerouting Controls">
          <div className="sim-panel-header">
            <div>
              <div className="sim-panel-title">Bengaluru Flood Rerouting</div>
              <div className="sim-panel-subtitle">
                City-Wide SWD &amp; Corridor Risk Assessment
              </div>
            </div>
            <span className="sim-badge sim-badge-live">City-Wide</span>
          </div>

          {/* Live Open-Meteo Telemetry Strip */}
          <div className="sim-weather-strip">
            <div className="sim-weather-item">
              <span className="sim-weather-label">Open-Meteo Rain</span>
              <span className="sim-weather-val">{liveWeather.precipitationMm} mm/hr</span>
            </div>
            <div className="sim-weather-item">
              <span className="sim-weather-label">Conditions</span>
              <span className="sim-weather-val">
                {liveWeather.tempC}°C &middot; {liveWeather.humidityPct}% RH
              </span>
            </div>
          </div>

          {/* Origin & Destination with LocationIQ Search + Map Click Picker */}
          <div className="sim-route-inputs">
            <div className="sim-input-box">
              <div className="sim-input-header">
                <span className="sim-input-tag">Origin</span>
                <button
                  type="button"
                  onClick={() =>
                    setMapClickTarget((t) => (t === 'origin' ? null : 'origin'))
                  }
                  className={`sim-pick-btn ${mapClickTarget === 'origin' ? 'active' : ''}`}
                >
                  {mapClickTarget === 'origin' ? 'Click Map...' : 'Pick on Map'}
                </button>
              </div>
              <input
                type="text"
                value={originQuery}
                onChange={(e) => handleOriginSearchChange(e.target.value)}
                placeholder="Search Origin via LocationIQ..."
                className="sim-text-input"
              />
              {originSuggestions.length > 0 && (
                <div className="sim-suggestions">
                  {originSuggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        const newOrig = { name: s.name, coordinates: s.coordinates };
                        setOrigin(newOrig);
                        originRef.current = newOrig;
                        setOriginQuery(s.name);
                        setOriginSuggestions([]);
                        executeRerouteEvaluation(newOrig, destinationRef.current || destination);
                      }}
                      className="sim-suggestion-item"
                    >
                      {s.display_name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '-3px 0' }}>
              <button
                type="button"
                onClick={() => {
                  const nextOrigin = destinationRef.current || destination;
                  const nextDest = originRef.current || origin;
                  setOrigin(nextOrigin);
                  setDestination(nextDest);
                  originRef.current = nextOrigin;
                  destinationRef.current = nextDest;
                  setOriginQuery(nextOrigin.name);
                  setDestQuery(nextDest.name);
                  executeRerouteEvaluation(nextOrigin, nextDest);
                }}
                className="sim-pick-btn"
                style={{ fontSize: '10px', padding: '2px 8px' }}
                title="Swap Starting Point and Destination"
              >
                ⇅ Swap Origin &amp; Destination
              </button>
            </div>

            <div className="sim-input-box">
              <div className="sim-input-header">
                <span className="sim-input-tag">Destination</span>
                <button
                  type="button"
                  onClick={() =>
                    setMapClickTarget((t) =>
                      t === 'destination' ? null : 'destination'
                    )
                  }
                  className={`sim-pick-btn ${
                    mapClickTarget === 'destination' ? 'active' : ''
                  }`}
                >
                  {mapClickTarget === 'destination' ? 'Click Map...' : 'Pick on Map'}
                </button>
              </div>
              <input
                type="text"
                value={destQuery}
                onChange={(e) => handleDestSearchChange(e.target.value)}
                placeholder="Search Destination via LocationIQ..."
                className="sim-text-input"
              />
              {destSuggestions.length > 0 && (
                <div className="sim-suggestions">
                  {destSuggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        const newDest = { name: s.name, coordinates: s.coordinates };
                        setDestination(newDest);
                        destinationRef.current = newDest;
                        setDestQuery(s.name);
                        setDestSuggestions([]);
                        executeRerouteEvaluation(originRef.current || origin, newDest);
                      }}
                      className="sim-suggestion-item"
                    >
                      {s.display_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Preset Commute Corridors */}
          <div className="sim-preset-grid">
            {PRESET_CORRIDORS.map((c, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setOrigin(c.origin);
                  setDestination(c.destination);
                  originRef.current = c.origin;
                  destinationRef.current = c.destination;
                  setOriginQuery(c.origin.name);
                  setDestQuery(c.destination.name);
                  executeRerouteEvaluation(c.origin, c.destination);
                }}
                className="sim-preset-btn"
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Billboard Alert Panel (Dynamic Island Inspired) */}
          {billboardAlertData && (
            <BillboardAlertPanel
              billboardData={billboardAlertData}
              currentDestination={destination}
              onApplyReroute={() => {
                if (routeAssessment?.safe_alternate_route) {
                  setSelectedRouteId(routeAssessment.safe_alternate_route.id);
                  syncRerouteMapLayers(
                    routeAssessment,
                    routeAssessment.safe_alternate_route.id,
                    origin,
                    destination
                  );
                }
              }}
            />
          )}

          {/* Vehicle Clearance Profile Selector */}
          <div className="sim-vehicle-selector">
            <span className="sim-section-caption">Vehicle Clearance Profile</span>
            <div className="sim-vehicle-grid">
              {Object.values(VEHICLE_PROFILES).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSelectedVehicleType(v.id);
                  }}
                  className={`sim-vehicle-btn ${selectedVehicleType === v.id ? 'active' : ''}`}
                  title={v.description}
                >
                  <span className="sim-vehicle-name">{v.label.split(' ')[0]}</span>
                  <span className="sim-vehicle-limit">&le;{v.advisoryMaxDepthCm}cm</span>
                </button>
              ))}
            </div>
          </div>

          {/* City-Wide SWD Drains & BBMP Flood Hotspots Overlay Toggles */}
          <div className="sim-layer-toggles">
            <label className="sim-check-label">
              <input
                type="checkbox"
                checked={showRerouteDrains}
                onChange={(e) => setShowRerouteDrains(e.target.checked)}
              />
              <span>SWD Drains (1,033)</span>
            </label>
            <label className="sim-check-label">
              <input
                type="checkbox"
                checked={showRerouteHotspots}
                onChange={(e) => setShowRerouteHotspots(e.target.checked)}
              />
              <span>BBMP Hotspots (398)</span>
            </label>
          </div>

          <div className="sim-action-row">
            <button
              type="button"
              disabled={isRerouting}
              onClick={() => executeRerouteEvaluation(origin, destination)}
              className="sim-run-btn"
            >
              {isRerouting ? 'Evaluating Corridors...' : 'Evaluate Flood-Safe Routes'}
            </button>
            <button
              type="button"
              onClick={handleExitToIdle}
              className="sim-reset-btn"
            >
              Exit Reroute
            </button>
          </div>

          {/* Route Comparator Cards (Affected Arterial vs Suggested Safe Detour) */}
          {routeAssessment && (
            <div className="sim-route-cards">
              <div className="sim-advisory-box">
                {routeAssessment.flood_avoidance_advisory}
              </div>

              {[
                routeAssessment.primary_route,
                routeAssessment.safe_alternate_route,
              ].map((rt) => {
                const isSelected = selectedRouteId === rt.id;
                const isRecommended = routeAssessment.recommended_route_id === rt.id;
                return (
                  <div
                    key={rt.id}
                    onClick={() => {
                      setSelectedRouteId(rt.id);
                      syncRerouteMapLayers(routeAssessment, rt.id, origin, destination);
                    }}
                    className={`sim-route-card ${isSelected ? 'selected' : ''}`}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setSelectedRouteId(rt.id);
                        syncRerouteMapLayers(routeAssessment, rt.id, origin, destination);
                      }
                    }}
                  >
                    <div className="sim-route-card-top">
                      <span className="sim-route-name">{rt.name}</span>
                      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                        {rt.has_confirmed_closure && (
                          <span className="sim-route-status status-impassable">Closure</span>
                        )}
                        <span
                          className={`sim-route-status status-${rt.passability.toLowerCase()}`}
                        >
                          {rt.passability}
                        </span>
                      </div>
                    </div>
                    <div className="sim-route-metrics">
                      <span>{rt.duration_mins} mins</span>
                      <span>&middot;</span>
                      <span>{rt.distance_km} km</span>
                      <span>&middot;</span>
                      <span>Peak {rt.max_water_depth_cm} cm</span>
                      {rt.flood_exposed_distance_km > 0 && (
                        <>
                          <span>&middot;</span>
                          <span>Exp {rt.flood_exposed_distance_km} km</span>
                        </>
                      )}
                    </div>
                    {rt.recommendation_reason && (
                      <div className="sim-route-reason">{rt.recommendation_reason}</div>
                    )}
                    <div className="sim-route-footer">
                      <span>{isRecommended ? 'Recommended Safe Route' : 'Arterial Corridor'}</span>
                      <span className="sim-route-select-pill">
                        {isSelected ? 'Active on Map' : 'Select Route'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Compact Awareness Alerts Strip */}
          {boardAlerts.length > 0 && (
            <div className="sim-alerts-list">
              <div className="sim-section-caption">
                Active Corridor Alerts ({boardAlerts.length})
              </div>
              {boardAlerts.slice(0, 2).map((alert) => (
                <div key={alert.id} className="sim-alert-card">
                  <div className="sim-alert-top">
                    <span className="sim-alert-title">{alert.title}</span>
                    <span className="sim-alert-depth">{alert.water_depth_cm} cm</span>
                  </div>
                  <div className="sim-alert-loc">{alert.location_name}</div>
                </div>
              ))}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
