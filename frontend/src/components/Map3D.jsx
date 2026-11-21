import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  Car,
  Truck,
  Bike,
  Siren,
  LocateFixed,
  Loader2,
  Radio,
  ArrowUpDown,
  MapPin,
  Layers,
  RotateCw,
  X,
} from 'lucide-react';
import {
  MAPBOX_CONFIG,
  CAMERA_VIEWS,
  hasValidMapboxToken,
  fetchOpenMeteoForecast,
  reverseGeocodeLocationIQ,
} from '../config/apis';
import { BENGALURU_HOTSPOTS } from '../config/bengaluruHotspots';
import { BENGALURU_FLOOD_LOCATIONS } from '../data/bengaluruFloodLocations';
import { getStormDrainsByHierarchy } from '../data/bengaluruStormDrains';
import { searchPlaces } from '../services/locationiq';
import { fetchAwarenessAlerts, submitAlertReport } from '../services/awarenessBoard';
import { fetchDirectionsRoutes } from '../services/directionsClient';
import { fetchCityRainSamples, rainfallAlongCorridor } from '../services/liveRainfall';
import { sampleDemFromMap } from '../services/terrainDem';
import { assessRouteOptions } from '../services/routeAssessment';
import { VEHICLE_PROFILES } from '../types/routing';
import { DynamicRerouteManager } from '../services/dynamicRerouting';
import BillboardAlertPanel, { shouldShowBillboardButton } from './routing/BillboardAlertPanel';
import {
  DEMO_REROUTE_SCENARIOS,
  buildDemoRouteAssessment,
} from '../data/demoRerouteScenarios';
import {
  generateBillboardAlert,
  identifyRouteDivergenceAndAffectedSection,
} from '../services/billboardAlert';
import {
  TIMELINE_MARKERS,
  WATER_DEPTH_PALETTE,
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
  setCityDemSampler,
  isCityDemActive,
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
    label: 'KR Circle → Marathahalli',
    origin: { name: 'KR Circle / Vidhana Soudha', coordinates: [77.5946, 12.9716] },
    destination: { name: 'Marathahalli Bridge', coordinates: [77.7011, 12.9562] },
  },
];

const VEHICLE_UI_OPTIONS = [
  { id: 'STANDARD_CAR', shortLabel: 'Standard Car', Icon: Car },
  { id: 'SUV_HIGH_CLEARANCE', shortLabel: 'SUV', Icon: Truck },
  { id: 'TWO_WHEELER', shortLabel: 'Two-Wheeler', Icon: Bike },
  { id: 'EMERGENCY_VEHICLE', shortLabel: 'Emergency', Icon: Siren },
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
  // Separate guard for rerouting so SIMULATE activity can never abort a route calculation
  const rerouteRequestIdRef = useRef(0);
  // Resolves when the real Mapbox Terrain-DEM has been loaded for the city flood grid
  const demPromiseRef = useRef(null);

  // Camera view state: 'angled3D' (pitch: 55, bearing: -15) | 'topDown3D' (pitch: 0, bearing: 0)
  const [viewMode, setViewMode] = useState('angled3D');
  const [isPan360, setIsPan360] = useState(false);
  const isPan360Ref = useRef(false);
  const pan360CenterRef = useRef(null);
  const isInternalCameraRef = useRef(false);
  const suppressNextClickRef = useRef(false);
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

  // Locate Me state & single reusable Mapbox pin marker ref
  const [isLocating, setIsLocating] = useState(false);
  const [locateNotice, setLocateNotice] = useState(null);
  const userLocationMarkerRef = useRef(null);
  const userLocationPopupRef = useRef(null);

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
  const routeAssessmentRef = useRef(null);
  useEffect(() => {
    routeAssessmentRef.current = routeAssessment;
  }, [routeAssessment]);

  const [selectedRouteId, setSelectedRouteId] = useState('route_primary_arterial');
  const selectedRouteIdRef = useRef('route_primary_arterial');
  useEffect(() => {
    selectedRouteIdRef.current = selectedRouteId;
  }, [selectedRouteId]);
  const [selectedVehicleType, setSelectedVehicleType] = useState('STANDARD_CAR');
  const selectedVehicleTypeRef = useRef('STANDARD_CAR');
  useEffect(() => {
    selectedVehicleTypeRef.current = selectedVehicleType;
  }, [selectedVehicleType]);
  const [showBillboardModal, setShowBillboardModal] = useState(false);
  const [activeDemoScenarioId, setActiveDemoScenarioId] = useState('demo_scenario_1');
  const activeDemoScenarioIdRef = useRef('demo_scenario_1');
  const [rerouteNotification, setRerouteNotification] = useState(null);
  const rerouteManagerRef = useRef(new DynamicRerouteManager(3000, 15));
  const [isRerouting, setIsRerouting] = useState(false);
  const [showRerouteDrains, setShowRerouteDrains] = useState(false);
  const [showRerouteHotspots, setShowRerouteHotspots] = useState(false);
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

  // Rank evaluated routes for display and map status pills (Recommended / Flood exposure / Affected)
  const rankedReroutes = useMemo(() => {
    if (!routeAssessment) return [];
    const list =
      routeAssessment.candidate_routes && routeAssessment.candidate_routes.length > 0
        ? routeAssessment.candidate_routes
        : [routeAssessment.primary_route, routeAssessment.safe_alternate_route].filter(Boolean);

    const isRouteAffected = (rt) =>
      Boolean(rt.passability === 'IMPASSABLE' || rt.has_confirmed_closure);

    const openRoutes = list
      .filter((rt) => !isRouteAffected(rt))
      .sort((a, b) => {
        if (a.id === routeAssessment.recommended_route_id) return -1;
        if (b.id === routeAssessment.recommended_route_id) return 1;
        return (a.composite_score ?? 0) - (b.composite_score ?? 0);
      });
    const affectedRoutes = list.filter((rt) => isRouteAffected(rt));

    const classifyPill = (rt, isAffected) => {
      if (isAffected) return { pillText: 'Affected', pillClass: 'pill-affected' };
      if ((rt.unknown_coverage_pct || 0) > 50) {
        return { pillText: 'Unknown / Unverified', pillClass: 'pill-unverified' };
      }
      if (rt.passability === 'CAUTION') {
        return { pillText: 'Flood exposure', pillClass: 'pill-exposure' };
      }
      if (rt.id === routeAssessment.recommended_route_id) {
        return { pillText: 'Recommended', pillClass: 'pill-recommended' };
      }
      return { pillText: 'Alternative', pillClass: 'pill-clear' };
    };

    return [...openRoutes, ...affectedRoutes].map((rt) => {
      const isAffected = isRouteAffected(rt);
      const { pillText, pillClass } = classifyPill(rt, isAffected);
      return { route: rt, isClosed: isAffected, pillText, pillClass };
    });
  }, [routeAssessment]);

  const activeSelectedRoute = useMemo(() => {
    if (!routeAssessment) return null;
    const list =
      routeAssessment.candidate_routes && routeAssessment.candidate_routes.length > 0
        ? routeAssessment.candidate_routes
        : [routeAssessment.primary_route, routeAssessment.safe_alternate_route].filter(Boolean);
    return (
      list.find((r) => r.id === selectedRouteId) ||
      list.find((r) => r.id === routeAssessment.recommended_route_id) ||
      routeAssessment.primary_route ||
      null
    );
  }, [routeAssessment, selectedRouteId]);

  useEffect(() => {
    isPan360Ref.current = isPan360;
  }, [isPan360]);

  // Ensure Billboard modal closes automatically if selected route is not Affected
  useEffect(() => {
    if (showBillboardModal && !shouldShowBillboardButton(activeSelectedRoute)) {
      setShowBillboardModal(false);
    }
  }, [showBillboardModal, activeSelectedRoute]);

  // Pan 360° pivot-lock controller: keeps current map centre fixed and orbits 360° on drag/touch
  useEffect(() => {
    const map = mapRef.current;
    if (!map || useFallback) return;

    const restoreInteractions = () => {
      try {
        map.dragPan?.enable();
        map.dragRotate?.enable();
        map.doubleClickZoom?.enable();
        map.boxZoom?.enable();
        map.keyboard?.enable();
        map.scrollZoom?.enable();
        map.touchZoomRotate?.enable();
      } catch {
        // ignore if map already unmounted
      }
      pan360CenterRef.current = null;
    };

    if (!isPan360) {
      restoreInteractions();
      return;
    }

    const c = map.getCenter();
    const lockedCenter = [c.lng, c.lat];
    pan360CenterRef.current = lockedCenter;

    try {
      map.dragPan?.disable();
      map.dragRotate?.disable();
      map.doubleClickZoom?.disable();
      map.boxZoom?.disable();
      map.keyboard?.disable();
      map.scrollZoom?.enable({ around: 'center' });
      map.touchZoomRotate?.enable({ around: 'center' });
    } catch {
      // ignore if handler unavailable
    }

    const canvas = map.getCanvas();
    const dragState = {
      active: false,
      moved: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      startBearing: map.getBearing(),
    };

    const onPointerDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragState.active = true;
      dragState.moved = false;
      dragState.pointerId = e.pointerId;
      dragState.startX = e.clientX;
      dragState.startY = e.clientY;
      dragState.startBearing = map.getBearing();
    };

    const onPointerMove = (e) => {
      if (!dragState.active || e.pointerId !== dragState.pointerId) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (!dragState.moved && Math.hypot(dx, dy) > 4) {
        dragState.moved = true;
        suppressNextClickRef.current = true;
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      if (dragState.moved) {
        const nextBearing = dragState.startBearing - dx * 0.35;
        isInternalCameraRef.current = true;
        map.jumpTo({ center: pan360CenterRef.current || lockedCenter, bearing: nextBearing });
        isInternalCameraRef.current = false;
      }
    };

    const endDrag = (e) => {
      if (!dragState.active || e.pointerId !== dragState.pointerId) return;
      if (dragState.moved) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 80);
      }
      dragState.active = false;
      dragState.moved = false;
      dragState.pointerId = null;
    };

    const enforceLockedCenter = () => {
      if (isInternalCameraRef.current || !pan360CenterRef.current) return;
      const cur = map.getCenter();
      const [lx, ly] = pan360CenterRef.current;
      if (Math.abs(cur.lng - lx) > 1e-6 || Math.abs(cur.lat - ly) > 1e-6) {
        isInternalCameraRef.current = true;
        map.setCenter(pan360CenterRef.current);
        isInternalCameraRef.current = false;
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    map.on('move', enforceLockedCenter);

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', endDrag);
      canvas.removeEventListener('pointercancel', endDrag);
      map.off('move', enforceLockedCenter);
      restoreInteractions();
    };
  }, [isPan360, useFallback]);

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

  // The real Mapbox Terrain-DEM is sampled lazily (first rerouting run) via the map itself; see
  // ensureCityDem() in executeRerouteEvaluation.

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

        // 3. Persistent Selected 16 × 16 Grid Boundary (Keep surrounding map background as-is)
        if (series.bounds) {
          const boundarySrc = map.getSource('block-boundary-source');
          if (boundarySrc && typeof boundarySrc.setData === 'function') {
            boundarySrc.setData(buildBlockBoundaryGeoJSON(series.bounds));
          }
          const spotlightSrc = map.getSource('block-spotlight-source');
          if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
            spotlightSrc.setData(EMPTY_FC);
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

      // 1. Render 1 km × 1 km Block Boundary immediately while keeping surrounding map background as-is
      if (map) {
        const spotlightSrc = map.getSource('block-spotlight-source');
        if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
          spotlightSrc.setData(EMPTY_FC);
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
   * Runs `fn` as soon as the route source exists on the map (waits for `idle` if the style is
   * still loading) instead of silently skipping the draw.
   */
  const runWhenMapReady = useCallback((fn) => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getSource('commute-routes-source')) {
      fn();
      return;
    }
    const onIdle = () => {
      if (map.getSource('commute-routes-source')) {
        map.off('idle', onIdle);
        fn();
      }
    };
    map.on('idle', onIdle);
  }, []);

  /**
   * Renders Primary & Safe Alternate routes + Origin/Destination markers in REROUTE mode
   * with automatic route visual distinction, affected hazard section highlight,
   * divergence marker, and automatic Google Maps-style map bounds fitting.
   */
  const syncRerouteMapLayers = useCallback((assessment, activeRouteId, orig, dest) => {
    const map = mapRef.current;
    if (!map || activeModeRef.current !== 'REROUTE') return;

    const routeSource = map.getSource('commute-routes-source');
    if (routeSource && assessment) {
      const primary = assessment.primary_route;
      const safe = assessment.safe_alternate_route;
      const candidateRoutes =
        assessment.candidate_routes && assessment.candidate_routes.length > 0
          ? assessment.candidate_routes
          : [primary, safe];

      const activeRoute =
        candidateRoutes.find((r) => r.id === activeRouteId) ||
        candidateRoutes.find((r) => r.id === assessment.recommended_route_id) ||
        primary;
      const effectiveActiveRouteId = activeRoute.id;

      const {
        divergencePoint,
        affectedSectionCoords,
      } = identifyRouteDivergenceAndAffectedSection(primary, safe, primary.hazard_points);

      const features = [];

      // 1. Draw non-selected alternative routes first with subtle styling
      for (const rt of candidateRoutes) {
        if (rt.id === effectiveActiveRouteId) continue;
        const isSafeDetour = rt.id === safe.id;
        features.push({
          type: 'Feature',
          properties: {
            id: rt.id,
            role: isSafeDetour ? 'SAFE_DETOUR' : 'ALTERNATIVE_CORRIDOR',
            is_selected: false,
            passability: rt.passability,
            color: '#9AA0A6',
          },
          geometry: {
            type: 'LineString',
            coordinates: rt.coordinates,
          },
        });
      }

      // 2. Draw active selected / recommended route on top with bold stroke
      const activeIsSafe = activeRoute.id === safe.id;
      const activeColor =
        activeRoute.passability === 'IMPASSABLE'
          ? '#EF4444'
          : activeRoute.passability === 'CAUTION'
          ? '#F97316'
          : activeIsSafe
          ? '#30D158'
          : '#0A84FF';

      features.push({
        type: 'Feature',
        properties: {
          id: activeRoute.id,
          role: activeIsSafe ? 'SAFE_DETOUR' : 'PRIMARY_CORRIDOR',
          is_selected: true,
          passability: activeRoute.passability,
          color: activeColor,
        },
        geometry: {
          type: 'LineString',
          coordinates: activeRoute.coordinates,
        },
      });

      // 3. Draw affected road section in bright red on the very top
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

      // Automatically adjust map bounds unless Pan 360 has locked the pivot center
      if (!isPan360Ref.current) {
        try {
          const bounds = new mapboxgl.LngLatBounds();
          for (const rt of candidateRoutes) {
            if (rt.coordinates) {
              for (const c of rt.coordinates) {
                bounds.extend(c);
              }
            }
          }
          if (orig?.coordinates) bounds.extend(orig.coordinates);
          if (dest?.coordinates) bounds.extend(dest.coordinates);

          map.fitBounds(bounds, {
            padding: { top: 90, bottom: 90, left: 90, right: 360 },
            duration: 900,
            maxZoom: 15.2,
          });
        } catch {
          // ignore if map canvas not ready
        }
      }

      // 4. Origin, Destination, Divergence Point, and Hazard Markers with crisp labels
      const markersSource = map.getSource('reroute-markers-source');
      if (markersSource && orig && dest) {
        const markerFeatures = [
          {
            type: 'Feature',
            properties: {
              role: 'ORIGIN',
              badge_label: `🟢 Origin: ${orig.name.split(',')[0]}`,
              label: orig.name,
              color: '#0A84FF',
            },
            geometry: { type: 'Point', coordinates: orig.coordinates },
          },
          {
            type: 'Feature',
            properties: {
              role: 'DESTINATION',
              badge_label: `🏁 Destination: ${dest.name.split(',')[0]}`,
              label: dest.name,
              color: '#30D158',
            },
            geometry: { type: 'Point', coordinates: dest.coordinates },
          },
        ];

        // Mark where rerouting begins
        if (effectiveActiveRouteId === safe.id && divergencePoint) {
          markerFeatures.push({
            type: 'Feature',
            properties: {
              role: 'DIVERGENCE',
              badge_label: '⚠️ Detour Start',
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
              badge_label: `🚨 Inundated: ${primary.hazard_points[0].water_depth_cm}cm`,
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
    async (
      customOrigin = origin,
      customDest = destination,
      demoScenarioIdOverride = activeDemoScenarioIdRef.current
    ) => {
      if (activeModeRef.current !== 'REROUTE') return;

      const requestId = ++rerouteRequestIdRef.current;
      const isStale = () =>
        requestId !== rerouteRequestIdRef.current || activeModeRef.current !== 'REROUTE';
      setIsRerouting(true);

      try {
        const activeDemo = DEMO_REROUTE_SCENARIOS.find((d) => d.id === demoScenarioIdOverride);
        const activeVehicle =
          VEHICLE_PROFILES[selectedVehicleTypeRef.current] || VEHICLE_PROFILES.STANDARD_CAR;

        let assessment;

        if (activeDemo) {
          // Demo Scenarios: fetch real road corridors if available, then apply clean 2-route demo fixture
          const directionRoutes = await fetchDirectionsRoutes(customOrigin, customDest).catch(
            () => []
          );
          if (isStale()) return;
          assessment = buildDemoRouteAssessment(activeDemo, directionRoutes, activeVehicle);
        } else {
          // Live Mode: real Mapbox Directions + Open-Meteo 3x3 grid + DEM city flood evaluation
          const [directionRoutes, rainSamples] = await Promise.all([
            fetchDirectionsRoutes(customOrigin, customDest).catch(() => []),
            fetchCityRainSamples().catch(() => []),
          ]);
          if (isStale()) return;

          const liveRain = rainfallAlongCorridor(rainSamples, customOrigin, customDest);
          const effectiveRain =
            liveRain != null ? liveRain : Number(liveWeather.precipitationMm) || 0;
          const rainfallSource =
            liveRain != null ? 'LIVE_OPEN_METEO_GRID' : 'LIVE_OPEN_METEO_POINT';
          const cloggingPct = 50;

          if (!demPromiseRef.current && mapRef.current) {
            demPromiseRef.current = sampleDemFromMap(mapRef.current).then((sampler) => {
              if (sampler) setCityDemSampler(sampler);
              return sampler;
            });
          }
          if (demPromiseRef.current) {
            await demPromiseRef.current;
            if (isStale()) return;
          }

          const citySim = await runCityGridSimulationAsync({
            rainfallMmHr: effectiveRain,
            cloggingPercent: cloggingPct,
            shouldAbort: isStale,
          });
          if (!citySim || isStale()) return;

          cityRerouteSimRef.current = citySim;
          const updatedHotspots = evaluateHotspotsFromGrid(citySim, BENGALURU_HOTSPOTS);

          assessment = assessRouteOptions(customOrigin, customDest, updatedHotspots, {
            depthGrid: citySim.depthGrid,
            alerts: boardAlerts,
            vehicleProfile: activeVehicle,
            externalRoutes: directionRoutes,
            simulationProvenance: {
              rainfall_mm_hr: Number(effectiveRain.toFixed(1)),
              clogging_pct: cloggingPct,
              source: 'CITY_GRID_MODEL',
              rainfall_source: rainfallSource,
              routing_source:
                directionRoutes.length > 0 ? 'MAPBOX_DIRECTIONS_TRAFFIC' : 'ROAD_GRAPH_APPROXIMATE',
              terrain_source: isCityDemActive() ? 'MAPBOX_TERRAIN_DEM_V1' : 'SYNTHETIC_TERRAIN',
              active_closures_count: boardAlerts.filter(
                (a) => a.status === 'ACTIVE' && a.water_depth_cm >= 30
              ).length,
            },
          });
        }

        const autoRecommendedId =
          assessment.recommended_route_id || assessment.primary_route.id;
        rerouteManagerRef.current.setActiveRouteId(autoRecommendedId);
        routeAssessmentRef.current = assessment;
        selectedRouteIdRef.current = autoRecommendedId;
        setRouteAssessment(assessment);
        setSelectedRouteId(autoRecommendedId);

        // Keep Rerouting Page free of SWD drain lines, BBMP hotspot circles, and stray blue water tiles
        const map = mapRef.current;
        if (map) {
          const cityWaterSrc = map.getSource('flood-water-grid');
          if (cityWaterSrc && typeof cityWaterSrc.setData === 'function') {
            cityWaterSrc.setData(EMPTY_FC);
          }
          if (map.getLayer('bbmp-storm-drains-line')) {
            map.setLayoutProperty('bbmp-storm-drains-line', 'visibility', 'none');
          }
          if (map.getLayer('bbmp-flood-hotspots-circle')) {
            map.setLayoutProperty('bbmp-flood-hotspots-circle', 'visibility', 'none');
          }
        }

        // Draw as soon as the route source exists (waits for the map instead of silently skipping)
        runWhenMapReady(() =>
          syncRerouteMapLayers(assessment, autoRecommendedId, customOrigin, customDest)
        );
      } catch (err) {
        console.error('Reroute evaluation failed:', err);
      } finally {
        if (requestId === rerouteRequestIdRef.current) {
          setIsRerouting(false);
        }
      }
    },
    [
      origin,
      destination,
      liveWeather.precipitationMm,
      syncRerouteMapLayers,
      runWhenMapReady,
      selectedVehicleType,
      boardAlerts,
    ]
  );

  // ============================================================================
  // Mode Transition Handlers (Strict Two-Mode State Machine: IDLE | SIMULATE | REROUTE)
  // ============================================================================
  const handleEnterSimulateMode = useCallback(() => {
    simulationRequestIdRef.current++;
    rerouteRequestIdRef.current++;
    setIsRerouting(false);
    setShowBillboardModal(false);
    setIsPan360(false);
    setIsPlaying24h(false);
    setCurrentHour(0);
    currentHourRef.current = 0;
    clearModeLayers(mapRef.current);
    block24hSeriesRef.current = null;
    cityRerouteSimRef.current = null;
    setBlock24hSeries(null);
    setRouteAssessment(null);
    setMapClickTarget(null);
    activeModeRef.current = 'SIMULATE';
    setActiveMode('SIMULATE');

    // Automatically select default Central Bengaluru block (Vidhana Soudha area)
    // Show boundary only — wait for user to press "Run / Update 24h Simulation"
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
        spotlightSrc.setData(EMPTY_FC);
      }
    }
  }, []);

  const handleEnterRerouteMode = useCallback(() => {
    simulationRequestIdRef.current++;
    setIsPlaying24h(false);
    setCurrentHour(0);
    currentHourRef.current = 0;
    setShowBillboardModal(false);
    setIsPan360(false);
    clearModeLayers(mapRef.current);
    block24hSeriesRef.current = null;
    setSelectedBlockBounds(null);
    selectedBlockBoundsRef.current = null;
    setBlock24hSeries(null);
    setMapClickTarget(null);
    activeModeRef.current = 'REROUTE';
    setActiveMode('REROUTE');

    setTimeout(() => {
      executeRerouteEvaluation(origin, destination, activeDemoScenarioIdRef.current);
    }, 0);
  }, [executeRerouteEvaluation, origin, destination]);

  const handleExitToIdle = useCallback(() => {
    simulationRequestIdRef.current++;
    rerouteRequestIdRef.current++;
    setIsPlaying24h(false);
    setCurrentHour(0);
    currentHourRef.current = 0;
    setShowBillboardModal(false);
    setIsPan360(false);
    clearModeLayers(mapRef.current);
    block24hSeriesRef.current = null;
    cityRerouteSimRef.current = null;
    setSelectedBlockBounds(null);
    selectedBlockBoundsRef.current = null;
    setBlock24hSeries(null);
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

        // 2. Spotlight Mask Layer (Disabled / opacity 0 so surrounding map background remains as-is)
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
              'fill-opacity': 0.0,
            },
          },
          labelLayerId
        );

        // 3. Smooth Continuous Water Gradient Fills (Translucent so terrain, roads & buildings stay readable):
        //    0.10m: Light Cyan (#7DEBFF) -> 0.25m: Aqua (#56D1FB) -> 0.45m: Sky Blue (#38BDF8)
        //    -> 0.68m: Bright Blue (#168BEB) -> 0.95m: Deep Electric Blue (#075EDB)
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
                0.02, '#D4F8FF',
                0.10, '#A3EEFF',
                0.20, '#74DEFF',
                0.32, '#47C9FA',
                0.48, '#27AEF2',
                0.65, '#1A8FE6',
                0.82, '#1470D6',
                1.00, '#0B52B8',
                1.40, '#083D91',
              ],
              'fill-opacity': ['get', 'opacity'],
              // No antialiasing between adjacent sub-cells => no seams, continuous water surface
              'fill-antialias': false,
            },
          },
          labelLayerId
        );

        // 4. Crisp 1 km × 1 km Block Boundary & Subtle 16 × 16 Grid Overlay (SIMULATE mode only — empty in IDLE)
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
                'rgba(56, 189, 248, 0.18)',
              ],
              'line-width': [
                'case',
                ['get', 'is_perimeter'],
                2.6,
                0.75,
              ],
              'line-opacity': 0.92,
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
        // Route layers are added on TOP of the style (no beforeId) so 3D buildings, labels and
        // water layers can never hide a route line.
        mapInstance.addLayer({
          id: 'commute-routes-casing',
          type: 'line',
          source: 'commute-routes-source',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
            'line-sort-key': ['case', ['get', 'is_selected'], 2, 1],
          },
          paint: {
            'line-color': '#0B0B0D',
            'line-width': ['case', ['get', 'is_selected'], 9.5, 6],
            'line-opacity': ['case', ['get', 'is_selected'], 0.9, 0.55],
          },
        });
        mapInstance.addLayer({
          id: 'commute-routes-line',
          type: 'line',
          source: 'commute-routes-source',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
            'line-sort-key': ['case', ['get', 'is_selected'], 2, 1],
          },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['case', ['get', 'is_selected'], 6, 3.5],
            'line-opacity': ['case', ['get', 'is_selected'], 1, 0.7],
          },
        });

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
        mapInstance.addLayer({
          id: 'reroute-markers-label',
          type: 'symbol',
          source: 'reroute-markers-source',
          layout: {
            'text-field': ['get', 'badge_label'],
            'text-size': 11,
            'text-offset': [0, 1.2],
            'text-anchor': 'top',
            'text-allow-overlap': true,
          },
          paint: {
            'text-color': '#FFFFFF',
            'text-halo-color': '#141416',
            'text-halo-width': 2,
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
        if (suppressNextClickRef.current) return;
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

          // 5. Remove previous block details & invalidate pending simulations
          simulationRequestIdRef.current++;
          setIsSimulatingBlock(false);
          block24hSeriesRef.current = null;
          setBlock24hSeries(null);

          // 6. Create the new 16×16 grid boundary
          const newBounds = computeBlockBounds(lng, lat);
          setSelectedBlockBounds(newBounds);
          selectedBlockBoundsRef.current = newBounds;

          // 7. Keep the new grid visible IMMEDIATELY with no water/building colours until Run is pressed
          if (boundarySrc && typeof boundarySrc.setData === 'function') {
            boundarySrc.setData(buildBlockBoundaryGeoJSON(newBounds));
          }
          if (spotlightSrc && typeof spotlightSrc.setData === 'function') {
            spotlightSrc.setData(EMPTY_FC);
          }

          if (!isPan360Ref.current) {
            mapInstance.easeTo({
              center: newBounds.center,
              zoom: Math.max(mapInstance.getZoom(), 15.2),
              duration: 600,
              essential: true,
            });
          }

          // 8. Reset timeline start hour to 0h; simulation waits for the Run button
          setCurrentHour(0);
          currentHourRef.current = 0;
        } else if (activeModeRef.current === 'REROUTE' && mapClickTargetRef.current) {
          const pickedPoint = {
            name: `Map Pin (${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E)`,
            coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
          };
          setActiveDemoScenarioId(null);
          activeDemoScenarioIdRef.current = null;
          if (mapClickTargetRef.current === 'origin') {
            setOrigin(pickedPoint);
            setOriginQuery(pickedPoint.name);
            originRef.current = pickedPoint;
            executeRerouteEvaluation(pickedPoint, destinationRef.current || destination, null);
          } else {
            setDestination(pickedPoint);
            setDestQuery(pickedPoint.name);
            destinationRef.current = pickedPoint;
            executeRerouteEvaluation(originRef.current || origin, pickedPoint, null);
          }
          setMapClickTarget(null);
        }
      };

      // Re-sync 3-tier buildings in SIMULATE mode on moveend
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
              spotlightSrc.setData(EMPTY_FC);
            }
          }

          if (block24hSeriesRef.current) {
            const activeHourState =
              block24hSeriesRef.current.hours[currentHourRef.current] ||
              block24hSeriesRef.current.hours[0];
            syncBlockBuildings3TierRef.current(activeHourState);
          }
        } else if (activeModeRef.current === 'REROUTE') {
          const cityWaterSrc = mapInstance.getSource('flood-water-grid');
          if (cityWaterSrc && typeof cityWaterSrc.setData === 'function') {
            cityWaterSrc.setData(EMPTY_FC);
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

      // Handle clicking on candidate route lines directly on the map in REROUTE mode
      const handleRouteClick = (e) => {
        if (suppressNextClickRef.current || activeModeRef.current !== 'REROUTE') return;
        const feat = e.features?.[0];
        const routeId = feat?.properties?.id;
        if (routeId && routeId !== 'affected_hazard_section') {
          setSelectedRouteId(routeId);
          selectedRouteIdRef.current = routeId;
          if (routeAssessmentRef.current) {
            syncRerouteMapLayers(
              routeAssessmentRef.current,
              routeId,
              originRef.current,
              destinationRef.current
            );
          }
        }
      };

      const handleRouteMouseEnter = () => {
        if (activeModeRef.current === 'REROUTE') {
          mapInstance.getCanvas().style.cursor = 'pointer';
        }
      };

      const handleRouteMouseLeave = () => {
        if (activeModeRef.current === 'REROUTE' && !mapClickTargetRef.current) {
          mapInstance.getCanvas().style.cursor = '';
        }
      };

      mapInstance.on('click', handleMapClick);
      mapInstance.on('click', 'commute-routes-line', handleRouteClick);
      mapInstance.on('mouseenter', 'commute-routes-line', handleRouteMouseEnter);
      mapInstance.on('mouseleave', 'commute-routes-line', handleRouteMouseLeave);
      mapInstance.on('moveend', handleMoveEnd);
      mapInstance.on('idle', handleMapIdle);

      return () => {
        mapInstance.off('click', handleMapClick);
        mapInstance.off('click', 'commute-routes-line', handleRouteClick);
        mapInstance.off('mouseenter', 'commute-routes-line', handleRouteMouseEnter);
        mapInstance.off('mouseleave', 'commute-routes-line', handleRouteMouseLeave);
        mapInstance.off('moveend', handleMoveEnd);
        mapInstance.off('idle', handleMapIdle);
        userLocationMarkerRef.current?.remove();
        userLocationMarkerRef.current = null;
        userLocationPopupRef.current = null;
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

  // Toggle between Angled 3D View and Flat Top-Down 2D View
  const handleToggleView = useCallback(() => {
    const nextMode = viewMode === 'angled3D' ? 'topDown3D' : 'angled3D';
    const targetCamera = CAMERA_VIEWS[nextMode];
    setViewMode(nextMode);

    if (mapRef.current && !useFallback) {
      const currentCenter = mapRef.current.getCenter();
      mapRef.current.easeTo({
        center: pan360CenterRef.current || [currentCenter.lng, currentCenter.lat],
        zoom: targetCamera.zoom,
        pitch: targetCamera.pitch,
        bearing: targetCamera.bearing,
        duration: targetCamera.duration,
        essential: true,
      });
    }
  }, [viewMode, useFallback]);

  // Core Map Control: Locate Me via browser Geolocation + LocationIQ reverse geocoding
  const buildLocatePopupNode = useCallback((addressText, lng, lat) => {
    const wrap = document.createElement('div');
    wrap.className = 'locate-popup-body';
    const title = document.createElement('div');
    title.className = 'locate-popup-title';
    title.textContent = addressText || 'Your Current Location';
    const coords = document.createElement('div');
    coords.className = 'locate-popup-coords';
    coords.textContent = `${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E`;
    wrap.appendChild(title);
    wrap.appendChild(coords);
    return wrap;
  }, []);

  const handleLocateMe = useCallback(() => {
    if (isLocating) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocateNotice('Browser geolocation is unavailable.');
      return;
    }

    setLocateNotice(null);
    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lng = pos.coords.longitude;
        const lat = pos.coords.latitude;
        const map = mapRef.current;

        if (map && !useFallback) {
          if (!userLocationPopupRef.current) {
            userLocationPopupRef.current = new mapboxgl.Popup({
              offset: 18,
              closeButton: true,
              closeOnClick: false,
            });
          }
          userLocationPopupRef.current.setDOMContent(
            buildLocatePopupNode('Looking up address…', lng, lat)
          );

          if (!userLocationMarkerRef.current) {
            const el = document.createElement('div');
            el.className = 'user-location-pin';
            el.setAttribute('aria-label', 'Your location');
            const core = document.createElement('span');
            core.className = 'user-location-pin-core';
            el.appendChild(core);

            userLocationMarkerRef.current = new mapboxgl.Marker({
              element: el,
              anchor: 'center',
            })
              .setLngLat([lng, lat])
              .setPopup(userLocationPopupRef.current)
              .addTo(map);
          } else {
            userLocationMarkerRef.current.setLngLat([lng, lat]);
            if (!userLocationMarkerRef.current.getPopup()) {
              userLocationMarkerRef.current.setPopup(userLocationPopupRef.current);
            }
          }

          if (!userLocationPopupRef.current.isOpen()) {
            userLocationMarkerRef.current.togglePopup();
          }

          map.flyTo({
            center: [lng, lat],
            zoom: Math.max(map.getZoom(), 15.5),
            duration: 1000,
            essential: true,
          });
        }

        try {
          const rev = await reverseGeocodeLocationIQ(lng, lat);
          const readable = rev?.display_name || 'Current Location';
          if (userLocationPopupRef.current) {
            userLocationPopupRef.current.setDOMContent(
              buildLocatePopupNode(readable, lng, lat)
            );
          }
        } catch {
          if (userLocationPopupRef.current) {
            userLocationPopupRef.current.setDOMContent(
              buildLocatePopupNode('Pinned Location (Address lookup unavailable)', lng, lat)
            );
          }
          setLocateNotice(
            `Pinned ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E — LocationIQ address lookup failed.`
          );
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err?.code === 1) {
          setLocateNotice('Location permission denied. Enable browser location access.');
        } else if (err?.code === 3) {
          setLocateNotice('Location request timed out. Please try again.');
        } else {
          setLocateNotice('Current location is unavailable.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [isLocating, useFallback, buildLocatePopupNode]);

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
                selectedBlockBoundsRef.current = bounds;
                block24hSeriesRef.current = null;
                setBlock24hSeries(null);
                setCurrentHour(0);
                currentHourRef.current = 0;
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

      {/* Top-Left Core Map Controls: View Toggle + Pan 360 + Locate Me */}
      <div className="top-left-controls">
        <button
          type="button"
          onClick={handleToggleView}
          aria-pressed={isAngled3D}
          className={`view-toggle-btn ${isAngled3D ? 'active is-3d' : 'is-top'}`}
          title="Toggle between pitched 3D View and flat top-down 2D View"
        >
          <Layers size={14} />
          <span className="view-toggle-text">View</span>
          <span className={`view-toggle-state ${isAngled3D ? 'on' : 'off'}`}>
            {isAngled3D ? '3D' : '2D'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsPan360((prev) => !prev)}
          aria-pressed={isPan360}
          className={`pan360-btn ${isPan360 ? 'active' : ''}`}
          title="Lock centre point and drag to rotate 360 degrees"
        >
          <RotateCw size={14} />
          <span>Pan 360</span>
        </button>

        <button
          type="button"
          onClick={handleLocateMe}
          disabled={isLocating}
          className={`locate-me-btn ${isLocating ? 'is-loading' : ''}`}
          title="Pin and center map on your current location"
          aria-busy={isLocating}
        >
          {isLocating ? (
            <Loader2 size={14} className="spin-icon" />
          ) : (
            <LocateFixed size={14} />
          )}
          <span>{isLocating ? 'Locating…' : 'Locate Me'}</span>
        </button>
      </div>

      {(isPan360 || locateNotice) && (
        <div className="top-left-notices">
          {isPan360 && (
            <div className="pan360-hint" role="status">
              <RotateCw size={12} />
              <span>Drag to rotate 360° · centre locked</span>
            </div>
          )}
          {locateNotice && (
            <div className="locate-notice" role="status">
              <span>{locateNotice}</span>
              <button
                type="button"
                onClick={() => setLocateNotice(null)}
                className="locate-notice-close"
                aria-label="Dismiss location notice"
              >
                <X size={12} />
              </button>
            </div>
          )}
        </div>
      )}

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

          {!selectedBlockBounds && (
            <div className="sim-idle-hint">
              Click any neighborhood block on the 3D map to lock the{' '}
              <strong>1 km &times; 1 km (16&times;16)</strong> 24-hour simulation grid.
            </div>
          )}

          {/* Peak Rainfall Intensity Slider (0 - 300 mm/hr) — Applied when Run is pressed */}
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
              onChange={(e) => {
                const nextRain = Number(e.target.value);
                setRainfallMmHr(nextRain);
                rainfallRef.current = nextRain;
                setIsPlaying24h(false);
                // Simulation re-runs only when the user presses "Run / Update 24h Simulation"
              }}
              className="sim-slider"
              aria-label="Peak storm rainfall intensity in millimeters per hour"
            />
          </div>

          {/* Drain Clogging Slider (0 - 100%) — Applied when Run is pressed */}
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
              onChange={(e) => {
                const nextClog = Number(e.target.value);
                setCloggingPercent(nextClog);
                cloggingRef.current = nextClog;
                setIsPlaying24h(false);
                // Simulation re-runs only when the user presses "Run / Update 24h Simulation"
              }}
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

          {/* Simulated Water Depth Gradient Legend Only (3D building colouring remains active on the map) */}
          <div className="sim-metrics">
            <div className="sim-section-caption">Simulated Water Depth Gradient (0.02m – 1.40m+)</div>
            <div
              className="water-palette-bar"
              style={{
                background:
                  'linear-gradient(90deg, #D4F8FF 0%, #A3EEFF 12%, #74DEFF 24%, #47C9FA 38%, #27AEF2 52%, #1A8FE6 66%, #1470D6 80%, #0B52B8 92%, #083D91 100%)',
                display: 'flex',
                justifyContent: 'space-between',
                padding: '3px 6px',
                borderRadius: '6px',
                fontSize: '10px',
                color: '#0A0A0C',
                fontWeight: 600,
              }}
            >
              <span>0.02m</span>
              <span>0.30m</span>
              <span style={{ color: '#fff' }}>0.65m</span>
              <span style={{ color: '#fff' }}>1.40m+</span>
            </div>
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
          MODE 2: REROUTE — Compact Top-Right Directions & Flood-Aware Rerouting
          (Clean map view: no SWD drain lines, no BBMP hotspot dots, no blue tiles)
          ===================================================================== */}
      {activeMode === 'REROUTE' && (
        <aside className="sim-panel reroute-panel" aria-label="Bengaluru Flood Rerouting Controls">
          <div className="sim-panel-header">
            <div>
              <div className="sim-panel-title">Flood Directions</div>
              <div className="sim-panel-subtitle">
                Least-Clogged Route Finder
              </div>
            </div>
            <div className="reroute-header-actions">
              <span className="sim-badge sim-badge-live">
                {activeDemoScenarioId ? 'DEMO / SIMULATED' : 'Live'}
              </span>
              <button
                type="button"
                onClick={handleExitToIdle}
                className="reroute-close-icon-btn"
                title="Exit Reroute"
                aria-label="Exit Reroute mode"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* a) Demo 1 & Demo 2 Buttons (tagged DEMO / SIMULATED) */}
          <div className="demo-section">
            <div className="demo-section-header">
              <span className="sim-section-caption">Demo Scenarios</span>
              <span className="demo-tag">DEMO / SIMULATED</span>
            </div>
            <div className="demo-btn-row">
              {DEMO_REROUTE_SCENARIOS.map((demo, idx) => {
                const isActiveDemo = activeDemoScenarioId === demo.id;
                const shortArea =
                  idx === 0 ? 'ORR Bellandur' : 'Domlur / IRR';
                return (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => {
                      setActiveDemoScenarioId(demo.id);
                      activeDemoScenarioIdRef.current = demo.id;
                      setOrigin(demo.origin);
                      setDestination(demo.destination);
                      originRef.current = demo.origin;
                      destinationRef.current = demo.destination;
                      setOriginQuery(demo.origin.name);
                      setDestQuery(demo.destination.name);
                      setOriginSuggestions([]);
                      setDestSuggestions([]);
                      executeRerouteEvaluation(demo.origin, demo.destination, demo.id);
                    }}
                    className={`demo-btn ${isActiveDemo ? 'active' : ''}`}
                    title={demo.title}
                  >
                    <span className="demo-btn-label">Demo {idx + 1}</span>
                    <span className="demo-btn-sub">{shortArea}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* b) Origin & Destination Search Inputs (LocationIQ + Local Bengaluru fallback) */}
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
                  <MapPin size={10} />
                  <span>{mapClickTarget === 'origin' ? 'Click Map…' : 'Pin'}</span>
                </button>
              </div>
              <input
                type="text"
                value={originQuery}
                onChange={(e) => handleOriginSearchChange(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (originSuggestions.length > 0) {
                      const s = originSuggestions[0];
                      const newOrig = { name: s.name, coordinates: s.coordinates };
                      setActiveDemoScenarioId(null);
                      activeDemoScenarioIdRef.current = null;
                      setOrigin(newOrig);
                      originRef.current = newOrig;
                      setOriginQuery(s.name);
                      setOriginSuggestions([]);
                      executeRerouteEvaluation(newOrig, destinationRef.current || destination, null);
                    } else if (originQuery.trim().length >= 2) {
                      const results = await searchPlaces(originQuery);
                      if (results.length > 0) {
                        const s = results[0];
                        const newOrig = { name: s.name, coordinates: s.coordinates };
                        setActiveDemoScenarioId(null);
                        activeDemoScenarioIdRef.current = null;
                        setOrigin(newOrig);
                        originRef.current = newOrig;
                        setOriginQuery(s.name);
                        setOriginSuggestions([]);
                        executeRerouteEvaluation(newOrig, destinationRef.current || destination, null);
                      }
                    }
                  }
                }}
                placeholder="Search Origin in Bengaluru..."
                aria-label="Origin location"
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
                        setActiveDemoScenarioId(null);
                        activeDemoScenarioIdRef.current = null;
                        setOrigin(newOrig);
                        originRef.current = newOrig;
                        setOriginQuery(s.name);
                        setOriginSuggestions([]);
                        executeRerouteEvaluation(newOrig, destinationRef.current || destination, null);
                      }}
                      className="sim-suggestion-item"
                    >
                      {s.display_name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="reroute-swap-row">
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
                  executeRerouteEvaluation(nextOrigin, nextDest, activeDemoScenarioIdRef.current);
                }}
                className="sim-pick-btn"
                title="Swap Origin and Destination"
              >
                <ArrowUpDown size={10} />
                <span>Swap</span>
              </button>
              <button
                type="button"
                disabled={isRerouting}
                onClick={async () => {
                  let currentOrig = originRef.current || origin;
                  let currentDest = destinationRef.current || destination;
                  if (originQuery && originQuery.trim() !== currentOrig.name) {
                    const oRes = await searchPlaces(originQuery);
                    if (oRes.length > 0) {
                      currentOrig = { name: oRes[0].name, coordinates: oRes[0].coordinates };
                      setOrigin(currentOrig);
                      originRef.current = currentOrig;
                    }
                  }
                  if (destQuery && destQuery.trim() !== currentDest.name) {
                    const dRes = await searchPlaces(destQuery);
                    if (dRes.length > 0) {
                      currentDest = { name: dRes[0].name, coordinates: dRes[0].coordinates };
                      setDestination(currentDest);
                      destinationRef.current = currentDest;
                    }
                  }
                  executeRerouteEvaluation(currentOrig, currentDest, activeDemoScenarioIdRef.current);
                }}
                className="sim-pick-btn reroute-go-btn"
              >
                {isRerouting ? 'Routing…' : 'Find Routes'}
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
                  <MapPin size={10} />
                  <span>{mapClickTarget === 'destination' ? 'Click Map…' : 'Pin'}</span>
                </button>
              </div>
              <input
                type="text"
                value={destQuery}
                onChange={(e) => handleDestSearchChange(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (destSuggestions.length > 0) {
                      const s = destSuggestions[0];
                      const newDest = { name: s.name, coordinates: s.coordinates };
                      setActiveDemoScenarioId(null);
                      activeDemoScenarioIdRef.current = null;
                      setDestination(newDest);
                      destinationRef.current = newDest;
                      setDestQuery(s.name);
                      setDestSuggestions([]);
                      executeRerouteEvaluation(originRef.current || origin, newDest, null);
                    } else if (destQuery.trim().length >= 2) {
                      const results = await searchPlaces(destQuery);
                      if (results.length > 0) {
                        const s = results[0];
                        const newDest = { name: s.name, coordinates: s.coordinates };
                        setActiveDemoScenarioId(null);
                        activeDemoScenarioIdRef.current = null;
                        setDestination(newDest);
                        destinationRef.current = newDest;
                        setDestQuery(s.name);
                        setDestSuggestions([]);
                        executeRerouteEvaluation(originRef.current || origin, newDest, null);
                      }
                    }
                  }
                }}
                placeholder="Search Destination in Bengaluru..."
                aria-label="Destination location"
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
                        setActiveDemoScenarioId(null);
                        activeDemoScenarioIdRef.current = null;
                        setDestination(newDest);
                        destinationRef.current = newDest;
                        setDestQuery(s.name);
                        setDestSuggestions([]);
                        executeRerouteEvaluation(originRef.current || origin, newDest, null);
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

          {/* c) Vehicle Clearance Profile Segmented Button Group */}
          <div className="sim-vehicle-selector">
            <span className="sim-section-caption">Vehicle Clearance Profile</span>
            <div
              className="vehicle-segmented-group"
              role="radiogroup"
              aria-label="Vehicle clearance profile"
            >
              {VEHICLE_UI_OPTIONS.map(({ id, shortLabel, Icon }, idx) => {
                const v = VEHICLE_PROFILES[id];
                const isActive = selectedVehicleType === id;
                const selectProfile = (profileId) => {
                  if (selectedVehicleTypeRef.current === profileId) return;
                  setSelectedVehicleType(profileId);
                  selectedVehicleTypeRef.current = profileId;
                  executeRerouteEvaluation(
                    originRef.current || origin,
                    destinationRef.current || destination,
                    activeDemoScenarioIdRef.current
                  );
                };
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => selectProfile(id)}
                    onKeyDown={(e) => {
                      let nextIdx = null;
                      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                        nextIdx = (idx + 1) % VEHICLE_UI_OPTIONS.length;
                      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                        nextIdx =
                          (idx - 1 + VEHICLE_UI_OPTIONS.length) % VEHICLE_UI_OPTIONS.length;
                      }
                      if (nextIdx !== null) {
                        e.preventDefault();
                        const nextId = VEHICLE_UI_OPTIONS[nextIdx].id;
                        selectProfile(nextId);
                        const groupEl = e.currentTarget.parentElement;
                        const targetBtn = groupEl?.children?.[nextIdx];
                        targetBtn?.focus();
                      }
                    }}
                    className={`vehicle-seg-btn ${isActive ? 'active' : ''}`}
                    title={v.description}
                  >
                    <Icon size={14} className="vehicle-seg-icon" />
                    <span className="vehicle-seg-label">{shortLabel}</span>
                    <span className="vehicle-seg-limit">&le;{v.advisoryMaxDepthCm}cm</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* d) Route List: Recommended, Second best, Third best, and Closed */}
          {isRerouting && !routeAssessment && (
            <div className="reroute-loading-row">Computing routes…</div>
          )}

          {routeAssessment && (
            <>
              <div className="reroute-route-list" role="list" aria-label="Evaluated route options">
                {rankedReroutes.map(({ route: rt, isClosed, pillText, pillClass }) => {
                  const isSelected = selectedRouteId === rt.id;

                  return (
                    <div
                      key={rt.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setSelectedRouteId(rt.id);
                        selectedRouteIdRef.current = rt.id;
                        syncRerouteMapLayers(
                          routeAssessment,
                          rt.id,
                          originRef.current || origin,
                          destinationRef.current || destination
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedRouteId(rt.id);
                          selectedRouteIdRef.current = rt.id;
                          syncRerouteMapLayers(
                            routeAssessment,
                            rt.id,
                            originRef.current || origin,
                            destinationRef.current || destination
                          );
                        }
                      }}
                      className={`reroute-route-row ${isSelected ? 'selected' : ''} ${
                        isClosed ? 'is-affected' : ''
                      }`}
                    >
                      <div className="reroute-route-row-top">
                        <span className="reroute-route-name">{rt.name}</span>
                        <span className={`reroute-status-pill ${pillClass}`}>
                          {pillText}
                        </span>
                      </div>
                      <div className="reroute-route-time">{rt.duration_mins} min</div>
                      <div className="reroute-route-dist">{rt.distance_km} km</div>
                    </div>
                  );
                })}
              </div>

              {activeDemoScenarioId && (
                <div className="reroute-demo-footnote">
                  Illustrative route results, not live directions.
                </div>
              )}

              {/* e) Send to Billboard Button — visible ONLY when the selected route is Affected */}
              {shouldShowBillboardButton(activeSelectedRoute) && (
                <button
                  type="button"
                  onClick={() => setShowBillboardModal(true)}
                  className="sim-billboard-send-btn"
                >
                  <Radio size={14} />
                  <span>Send to Billboard</span>
                </button>
              )}

              {routeAssessment.simulation_provenance && (
                <div className="reroute-provenance-footnote">
                  <span>
                    {routeAssessment.simulation_provenance.rainfall_mm_hr} mm/hr (
                    {routeAssessment.simulation_provenance.rainfall_source === 'DEMO_SIMULATED_STORM'
                      ? 'DEMO / SIMULATED'
                      : 'Open-Meteo Live'}
                    )
                  </span>
                  <span>&middot;</span>
                  <span>
                    {routeAssessment.simulation_provenance.routing_source === 'MAPBOX_DIRECTIONS_TRAFFIC'
                      ? 'Mapbox Roads'
                      : 'Graph Approx'}
                  </span>
                </div>
              )}
            </>
          )}
        </aside>
      )}

      {/* Centered Dismissible Highway VMS Billboard Modal (opened by "Send to Billboard") */}
      <BillboardAlertPanel
        isOpen={activeMode === 'REROUTE' && showBillboardModal}
        onDismiss={() => setShowBillboardModal(false)}
        selectedRoute={activeSelectedRoute}
        assessment={routeAssessment}
        billboardData={billboardAlertData}
        vehicleProfile={VEHICLE_PROFILES[selectedVehicleType] || VEHICLE_PROFILES.STANDARD_CAR}
        origin={origin}
        destination={destination}
      />
    </div>
  );
}
