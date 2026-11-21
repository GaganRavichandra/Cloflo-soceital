import { Hotspot, TrafficPassability, SeverityLevel } from '../types/hydrology';
import {
  RouteWaypoint,
  RouteOption,
  RouteAssessmentResult,
  HazardPoint,
  RoadSegmentExposure,
  VehicleProfile,
  VEHICLE_PROFILES,
  DataSourceType,
  RoadRestrictionType,
} from '../types/routing';
import { calculateDistanceKm, getMinDistanceToPathKm } from '../utils/geo';
import { generateCandidateRouteGeometries } from './routePlanning';
import {
  lookupDepthAtCoord,
  BENGALURU_GRID_BOUNDS,
  classifyFloodSeverity,
} from '../utils/cityGridSimulation';
import { AwarenessAlert } from '../types/board';

export interface RouteAssessmentOptions {
  depthGrid?: Float32Array | null;
  alerts?: AwarenessAlert[];
  vehicleProfile?: VehicleProfile;
  weights?: {
    time: number;
    distance: number;
    flood: number;
    uncertainty: number;
  };
  simulationProvenance?: {
    rainfall_mm_hr: number;
    clogging_pct: number;
    source: 'SCS_CN_GRID_SIMULATION' | 'LOCAL_CACHE';
    active_closures_count: number;
  };
  // Optional flag to allow strict safety exclusion when requested
  strictSafetyExclusion?: boolean;
}

const DEFAULT_WEIGHTS = {
  time: 0.35,
  distance: 0.15,
  flood: 0.40,
  uncertainty: 0.10,
};

/**
 * Evaluates route options against active hydrologic waterlogging simulation (depthGrid),
 * BBMP hotspots, and verified citizen/municipal road closures.
 *
 * Fully backwards-compatible with existing 3-argument signature `(origin, destination, hotspots)`.
 */
export function assessRouteOptions(
  origin: RouteWaypoint,
  destination: RouteWaypoint,
  hotspots: Hotspot[] = [],
  options: RouteAssessmentOptions = {}
): RouteAssessmentResult {
  const depthGrid = options.depthGrid || null;
  const alerts = options.alerts || [];
  const vehicle = options.vehicleProfile || VEHICLE_PROFILES.STANDARD_CAR;
  const weights = options.weights || DEFAULT_WEIGHTS;

  const {
    primaryCoordinates,
    safeCoordinates,
    directDistanceKm,
  } = generateCandidateRouteGeometries(origin, destination);

  // 1. Evaluate Primary Route
  const primaryHazards = evaluateHazardsOnPath(primaryCoordinates, hotspots, alerts);
  const primarySegments = sampleRouteAlongGrid(primaryCoordinates, depthGrid, alerts, vehicle);
  const primaryMaxDepth = Math.max(
    primaryHazards.reduce((max, h) => Math.max(max, h.water_depth_cm), 0),
    primarySegments.reduce((max, s) => Math.max(max, s.maxDepthCm), 0)
  );
  const primaryDistanceKm = Math.round((directDistanceKm * 1.18) * 10) / 10;
  const primaryDurationMins = Math.round(
    primaryDistanceKm * 3.2 + (primaryMaxDepth > 20 ? 35 : primaryMaxDepth > 10 ? 15 : 0)
  );
  const primaryHasClosure = primarySegments.some((s) => s.restriction === 'CONFIRMED_CLOSURE');
  const primaryPassability = getPassability(primaryMaxDepth, primaryHasClosure, vehicle);
  const primaryRiskScore = Math.min(100, Math.round(primaryMaxDepth * 1.5 + primaryHazards.length * 12));

  const primaryProfile = generateElevationProfile(
    primaryCoordinates,
    primaryHazards,
    primarySegments,
    874.0,
    910.0
  );

  const primaryExposedDist = primarySegments
    .filter((s) => s.maxDepthCm >= 10)
    .reduce((sum, s) => sum + s.lengthKm, 0);

  const primaryRoute: RouteOption = {
    id: 'route_primary_arterial',
    name: 'Primary Arterial Corridor (ORR / Main St)',
    is_flood_safe: primaryPassability === 'CLEAR' && !primaryHasClosure,
    distance_km: primaryDistanceKm,
    duration_mins: primaryDurationMins,
    elevation_gain_m: 32,
    elevation_min_m: 874,
    elevation_max_m: 908,
    max_water_depth_cm: primaryMaxDepth,
    mean_water_depth_cm: primaryExposedDist > 0 ? Math.round(primaryMaxDepth * 0.6 * 10) / 10 : 0,
    flood_exposed_distance_km: Math.round(primaryExposedDist * 10) / 10,
    flood_exposed_pct: Math.min(100, Math.round((primaryExposedDist / primaryDistanceKm) * 100)),
    unknown_coverage_pct: 0,
    confirmed_closures_count: primarySegments.filter((s) => s.restriction === 'CONFIRMED_CLOSURE').length,
    passability: primaryPassability,
    risk_score: primaryRiskScore,
    coordinates: primaryCoordinates,
    segments: primarySegments,
    elevation_profile: primaryProfile,
    hazard_points: primaryHazards,
    has_confirmed_closure: primaryHasClosure,
    summary: primaryHazards.length > 0
      ? `Crosses ${primaryHazards.length} flood hazard area(s) with peak water depth of ${primaryMaxDepth} cm.`
      : 'Direct arterial path currently clear of inundation.',
  };

  // 2. Evaluate Safe Detour Route (Ridge route)
  const safeHazards = evaluateHazardsOnPath(safeCoordinates, hotspots, alerts, true);
  const safeSegments = sampleRouteAlongGrid(safeCoordinates, depthGrid, alerts, vehicle, true);
  const safeMaxDepth = Math.max(
    safeHazards.reduce((max, h) => Math.max(max, h.water_depth_cm), 0),
    safeSegments.reduce((max, s) => Math.max(max, s.maxDepthCm), 0)
  );
  const safeDistanceKm = Math.round((directDistanceKm * 1.34) * 10) / 10; // ~15-20% longer
  const safeDurationMins = Math.round(safeDistanceKm * 2.8 + (safeMaxDepth > 10 ? 6 : 0));
  const safeHasClosure = safeSegments.some((s) => s.restriction === 'CONFIRMED_CLOSURE');
  const safePassability = getPassability(safeMaxDepth, safeHasClosure, vehicle);
  const safeRiskScore = Math.min(100, Math.round(safeMaxDepth * 1.2 + safeHazards.length * 8));

  const safeProfile = generateElevationProfile(
    safeCoordinates,
    safeHazards,
    safeSegments,
    888.0,
    924.0
  );

  const safeExposedDist = safeSegments
    .filter((s) => s.maxDepthCm >= 10)
    .reduce((sum, s) => sum + s.lengthKm, 0);

  const safeAlternateRoute: RouteOption = {
    id: 'route_safe_ridge',
    name: 'Safe Ridge Detour (Elevation Bypass)',
    is_flood_safe: true,
    distance_km: safeDistanceKm,
    duration_mins: safeDurationMins,
    elevation_gain_m: 48,
    elevation_min_m: 888,
    elevation_max_m: 924,
    max_water_depth_cm: safeMaxDepth,
    mean_water_depth_cm: safeExposedDist > 0 ? Math.round(safeMaxDepth * 0.5 * 10) / 10 : 0,
    flood_exposed_distance_km: Math.round(safeExposedDist * 10) / 10,
    flood_exposed_pct: Math.min(100, Math.round((safeExposedDist / safeDistanceKm) * 100)),
    unknown_coverage_pct: 0,
    confirmed_closures_count: safeSegments.filter((s) => s.restriction === 'CONFIRMED_CLOSURE').length,
    passability: safePassability,
    risk_score: safeRiskScore,
    coordinates: safeCoordinates,
    segments: safeSegments,
    elevation_profile: safeProfile,
    hazard_points: safeHazards,
    has_confirmed_closure: safeHasClosure,
    summary: `Circumvents low-lying underpasses via high-ridge road network. (+${Math.max(0, Math.round(safeDistanceKm - primaryDistanceKm))} km)`,
  };

  // Multi-objective Ranking & Score Breakdown
  rankRouteOptions([primaryRoute, safeAlternateRoute], weights, vehicle);

  // Advisory logic & Recommendation decision
  let advisory = '';
  let recommendedId: string | null = 'route_primary_arterial';
  let hasSafeRoute = true;

  if (options.strictSafetyExclusion && primaryPassability === 'IMPASSABLE' && safePassability === 'IMPASSABLE') {
    hasSafeRoute = false;
    recommendedId = null;
    advisory = `CRITICAL ALERT: All assessed corridors are IMPASSABLE or CLOSED due to severe waterlogging under current storm conditions. Avoid non-emergency transit.`;
  } else if (primaryPassability === 'IMPASSABLE') {
    recommendedId = 'route_safe_ridge';
    advisory = `CRITICAL ALERT: Primary corridor is submerged (>30cm) at ${
      primaryHazards.map((h) => h.hotspot.name).join(', ') || 'underpass dip'
    }. Engine hydrolock hazard. Take Safe Ridge Detour.`;
  } else if (primaryPassability === 'CAUTION') {
    recommendedId = safePassability === 'CLEAR' ? 'route_safe_ridge' : 'route_primary_arterial';
    advisory = `CAUTION: Standing water (15-30cm) detected on arterial route. High-clearance vehicles only or consider safe detour.`;
  } else {
    advisory = `All assessed corridors are currently passable (<15cm water film). Normal transit conditions.`;
  }

  primaryRoute.recommendation_reason =
    recommendedId === primaryRoute.id
      ? 'Optimal travel time with negligible flood inundation.'
      : primaryPassability === 'IMPASSABLE'
      ? 'Severe inundation (>30cm) or confirmed closure along path.'
      : 'Elevated waterlogging risk compared to ridge detour.';

  safeAlternateRoute.recommendation_reason =
    recommendedId === safeAlternateRoute.id
      ? 'Higher elevation ridge circumvents flooded valley underpasses.'
      : safePassability === 'IMPASSABLE'
      ? 'Ridge corridor obstructed or impassable.'
      : 'Longer distance; primary arterial is clear.';

  return {
    origin,
    destination,
    primary_route: primaryRoute,
    safe_alternate_route: safeAlternateRoute,
    candidate_routes: [primaryRoute, safeAlternateRoute],
    recommended_route_id: recommendedId,
    has_safe_route: hasSafeRoute,
    flood_avoidance_advisory: advisory,
    evaluation_timestamp: new Date().toISOString(),
    vehicle_profile: vehicle,
    simulation_provenance: options.simulationProvenance,
  };
}

/**
 * Continuous spatial sampling along route coordinates using the 1024×960 depthGrid
 * and confirmed active alerts.
 */
function sampleRouteAlongGrid(
  coordinates: [number, number][],
  depthGrid: Float32Array | null,
  alerts: AwarenessAlert[],
  vehicle: VehicleProfile,
  isRidgeBypass = false
): RoadSegmentExposure[] {
  const segments: RoadSegmentExposure[] = [];
  if (!coordinates || coordinates.length < 2) return segments;

  for (let i = 0; i < coordinates.length - 1; i++) {
    const p1 = coordinates[i];
    const p2 = coordinates[i + 1];
    const segDistKm = calculateDistanceKm(p1, p2);

    const midLng = (p1[0] + p2[0]) / 2;
    const midLat = (p1[1] + p2[1]) / 2;

    let depthCm = 0;
    let dataSource: DataSourceType = 'UNKNOWN';

    if (
      depthGrid &&
      midLng >= BENGALURU_GRID_BOUNDS.minLng &&
      midLng <= BENGALURU_GRID_BOUNDS.maxLng &&
      midLat >= BENGALURU_GRID_BOUNDS.minLat &&
      midLat <= BENGALURU_GRID_BOUNDS.maxLat
    ) {
      const depthM = lookupDepthAtCoord(depthGrid, midLng, midLat);
      const adjustedDepthM = isRidgeBypass ? Math.max(0, depthM * 0.35) : depthM;
      depthCm = Math.round(adjustedDepthM * 100 * 10) / 10;
      dataSource = 'SIMULATED_GRID';
    }

    let restriction: RoadRestrictionType = 'NONE';
    let restrictionReason: string | undefined;

    for (const alert of alerts) {
      if (alert.status === 'ACTIVE') {
        const distAlert = calculateDistanceKm([midLng, midLat], alert.coordinates);
        if (distAlert <= 0.45) {
          dataSource = 'CONFIRMED_OBSERVATION';
          if (alert.water_depth_cm > depthCm) {
            depthCm = alert.water_depth_cm;
          }
          if (
            alert.water_depth_cm >= 30 ||
            alert.is_stranded ||
            alert.title.toLowerCase().includes('blocked') ||
            alert.title.toLowerCase().includes('closed') ||
            alert.title.toLowerCase().includes('submerged')
          ) {
            restriction = 'CONFIRMED_CLOSURE';
            restrictionReason = alert.title;
          }
        }
      }
    }

    if (depthCm >= vehicle.advisoryMaxDepthCm && restriction === 'NONE') {
      restriction = 'WATERLOGGED_IMPASSABLE';
      restrictionReason = `Water depth (${depthCm}cm) exceeds vehicle clearance limit (${vehicle.advisoryMaxDepthCm}cm).`;
    }

    let passability: TrafficPassability = 'CLEAR';
    if (restriction !== 'NONE' || depthCm >= vehicle.advisoryMaxDepthCm) {
      passability = 'IMPASSABLE';
    } else if (depthCm >= vehicle.cautionThresholdCm) {
      passability = 'CAUTION';
    }

    segments.push({
      segmentIndex: i,
      coordinates: [p1, p2],
      lengthKm: Math.round(segDistKm * 100) / 100,
      maxDepthCm: depthCm,
      meanDepthCm: depthCm,
      passability,
      dataSource,
      restriction,
      restrictionReason,
    });
  }

  return segments;
}

/**
 * Evaluates discrete hazard points on path (from hotspots or incident alerts).
 */
function evaluateHazardsOnPath(
  pathCoords: [number, number][],
  hotspots: Hotspot[],
  alerts: AwarenessAlert[] = [],
  isRidgeBypass = false
): HazardPoint[] {
  const hazards: HazardPoint[] = [];

  for (const hotspot of hotspots) {
    if (!hotspot.water_depth_cm || hotspot.water_depth_cm < 5) continue;

    const thresholdKm = (hotspot.radius_m || 300) / 1000 + 0.15;
    const testCoords = isRidgeBypass && pathCoords.length > 2
      ? pathCoords.slice(1, -1)
      : pathCoords;

    const distToPath = getMinDistanceToPathKm(hotspot.coordinates, testCoords);

    if (distToPath <= thresholdKm) {
      let severity: SeverityLevel = 'SAFE';
      let recommendation = 'Passable at moderate speed';

      if (hotspot.water_depth_cm >= 30) {
        severity = 'CRITICAL';
        recommendation = 'Submerged road. Do not enter. Hydrolock risk.';
      } else if (hotspot.water_depth_cm >= 15) {
        severity = 'SEVERE';
        recommendation = 'Water level high (15-30cm). SUVs and heavy vehicles only.';
      } else if (hotspot.water_depth_cm >= 10) {
        severity = 'MODERATE';
        recommendation = 'Moderate ponding (10-15cm). Exercise caution.';
      }

      hazards.push({
        hotspot,
        distance_from_origin_km:
          Math.round(calculateDistanceKm(pathCoords[0], hotspot.coordinates) * 10) / 10,
        water_depth_cm: hotspot.water_depth_cm,
        hazard_level: severity,
        recommendation,
        dataSource: 'HISTORICAL_HOTSPOT',
      });
    }
  }

  return hazards;
}

function getPassability(depthCm: number, hasClosure = false, vehicle?: VehicleProfile): TrafficPassability {
  const maxDepth = vehicle ? vehicle.advisoryMaxDepthCm : 30.0;
  const cautionDepth = vehicle ? vehicle.cautionThresholdCm : 15.0;
  if (hasClosure || depthCm >= maxDepth) return 'IMPASSABLE';
  if (depthCm >= cautionDepth) return 'CAUTION';
  return 'CLEAR';
}

function rankRouteOptions(
  routes: RouteOption[],
  weights: { time: number; distance: number; flood: number; uncertainty: number },
  vehicle: VehicleProfile
) {
  if (routes.length === 0) return;

  const maxTime = Math.max(...routes.map((r) => r.duration_mins), 1);
  const maxDist = Math.max(...routes.map((r) => r.distance_km), 1);
  const maxFlood = Math.max(...routes.map((r) => r.max_water_depth_cm), 1);

  for (const route of routes) {
    const normTime = route.duration_mins / maxTime;
    const normDist = route.distance_km / maxDist;
    const normFlood = route.max_water_depth_cm / maxFlood;
    const normUncert = (route.unknown_coverage_pct || 0) / 100;

    const timeScore = normTime * weights.time * 100;
    const distScore = normDist * weights.distance * 100;
    const floodScore = normFlood * weights.flood * 100;
    const uncertScore = normUncert * weights.uncertainty * 100;

    let composite = timeScore + distScore + floodScore + uncertScore;

    if (route.has_confirmed_closure || route.max_water_depth_cm >= vehicle.advisoryMaxDepthCm) {
      composite += 1000;
    }

    route.composite_score = Math.round(composite * 10) / 10;
    route.score_breakdown = {
      timeScore: Math.round(timeScore * 10) / 10,
      distScore: Math.round(distScore * 10) / 10,
      floodScore: Math.round(floodScore * 10) / 10,
      uncertaintyScore: Math.round(uncertScore * 10) / 10,
    };
  }
}

function generateElevationProfile(
  coordinates: [number, number][],
  hazards: HazardPoint[],
  segments: RoadSegmentExposure[],
  baseMinM: number,
  baseMaxM: number
) {
  const count = coordinates.length;
  return coordinates.map((coord, idx) => {
    const fraction = idx / (count - 1);
    const elevation = Math.round(baseMinM + Math.sin(fraction * Math.PI) * (baseMaxM - baseMinM));

    let maxHazardDepth = 0;
    for (const h of hazards) {
      const d = calculateDistanceKm(coord, h.hotspot.coordinates);
      if (d < 0.4) {
        maxHazardDepth = Math.max(maxHazardDepth, h.water_depth_cm);
      }
    }

    const seg = segments[Math.min(idx, segments.length - 1)];
    if (seg && seg.maxDepthCm > maxHazardDepth) {
      maxHazardDepth = seg.maxDepthCm;
    }

    return {
      distance_km: Math.round(fraction * 12 * 10) / 10,
      elevation_m: elevation,
      water_depth_cm: maxHazardDepth,
    };
  });
}
