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
    source: 'SCS_CN_GRID_SIMULATION' | 'LOCAL_CACHE' | 'CITY_GRID_MODEL';
    active_closures_count: number;
    rainfall_source?: string;
    routing_source?: string;
    terrain_source?: string;
  };
  // Optional flag to allow strict safety exclusion when requested
  strictSafetyExclusion?: boolean;
  // Real road-following route geometries (e.g. Mapbox Directions API). When supplied they
  // replace the approximate road-graph geometry and carry their own real distance/time.
  externalRoutes?: ExternalRoute[];
}

export interface ExternalRoute {
  coordinates: [number, number][];
  distance_km: number;
  duration_mins: number;
  source?: string;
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

  const geo = generateCandidateRouteGeometries(origin, destination);
  const directDistanceKm = geo.directDistanceKm;

  const ext =
    options.externalRoutes && options.externalRoutes.length > 0
      ? options.externalRoutes.filter((r) => r.coordinates && r.coordinates.length >= 2)
      : [];
  const hasExt = ext.length > 0;
  const safeIsDuplicate = hasExt && ext.length < 2;

  const primaryCoordinates: [number, number][] = hasExt ? ext[0].coordinates : geo.primaryCoordinates;
  const safeCoordinates: [number, number][] = hasExt
    ? (ext[1] ? ext[1].coordinates : ext[0].coordinates)
    : geo.safeCoordinates;
  const tertiaryCoordinates: [number, number][] | null | undefined = hasExt
    ? ext[2]?.coordinates
    : geo.tertiaryCoordinates;
  // Approximate "ridge" depth reduction only applies to the synthetic graph geometry,
  // never to real road geometry.
  const ridgeFlag = !hasExt;

  // 1. Evaluate Primary Route
  const primaryHazards = evaluateHazardsOnPath(primaryCoordinates, hotspots, alerts);
  const primarySegments = sampleRouteAlongGrid(primaryCoordinates, depthGrid, alerts, vehicle);
  const primaryMaxDepth = Math.max(
    primaryHazards.reduce((max, h) => Math.max(max, h.water_depth_cm), 0),
    primarySegments.reduce((max, s) => Math.max(max, s.maxDepthCm), 0)
  );
  const primaryDistanceKm = hasExt
    ? Math.round(ext[0].distance_km * 10) / 10
    : Math.round((directDistanceKm * 1.18) * 10) / 10;
  const primaryFloodDelay = primaryMaxDepth > 20 ? 35 : primaryMaxDepth > 10 ? 15 : 0;
  const primaryDurationMins = hasExt
    ? Math.round(ext[0].duration_mins + primaryFloodDelay)
    : Math.round(primaryDistanceKm * 3.2 + primaryFloodDelay);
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

  const primaryOutOfBoundsDist = primarySegments
    .filter((s) => {
      const midLng = (s.coordinates[0][0] + s.coordinates[1][0]) / 2;
      const midLat = (s.coordinates[0][1] + s.coordinates[1][1]) / 2;
      return (
        midLng < BENGALURU_GRID_BOUNDS.minLng ||
        midLng > BENGALURU_GRID_BOUNDS.maxLng ||
        midLat < BENGALURU_GRID_BOUNDS.minLat ||
        midLat > BENGALURU_GRID_BOUNDS.maxLat
      );
    })
    .reduce((sum, s) => sum + s.lengthKm, 0);
  const primaryTotalSegDist = Math.max(
    0.1,
    primarySegments.reduce((sum, s) => sum + s.lengthKm, 0)
  );
  const primaryUnknownPct = Math.min(
    100,
    Math.round((primaryOutOfBoundsDist / primaryTotalSegDist) * 100)
  );

  const primaryRoute: RouteOption = {
    id: 'route_primary_arterial',
    name: hasExt ? 'Fastest Route' : 'Primary Arterial Corridor (ORR / Main St)',
    is_flood_safe:
      primaryPassability === 'CLEAR' && !primaryHasClosure && primaryUnknownPct <= 50,
    distance_km: primaryDistanceKm,
    duration_mins: primaryDurationMins,
    elevation_gain_m: 32,
    elevation_min_m: 874,
    elevation_max_m: 908,
    max_water_depth_cm: primaryMaxDepth,
    mean_water_depth_cm: primaryExposedDist > 0 ? Math.round(primaryMaxDepth * 0.6 * 10) / 10 : 0,
    flood_exposed_distance_km: Math.round(primaryExposedDist * 10) / 10,
    flood_exposed_pct: Math.min(100, Math.round((primaryExposedDist / primaryDistanceKm) * 100)),
    unknown_coverage_pct: primaryUnknownPct,
    confirmed_closures_count: primarySegments.filter((s) => s.restriction === 'CONFIRMED_CLOSURE').length,
    passability: primaryPassability,
    risk_score: primaryRiskScore,
    coordinates: primaryCoordinates,
    segments: primarySegments,
    elevation_profile: primaryProfile,
    hazard_points: primaryHazards,
    has_confirmed_closure: primaryHasClosure,
    summary:
      primaryUnknownPct > 50
        ? `Flood data unavailable for ${primaryUnknownPct}% of route (outside monitored Bengaluru bounds).`
        : primaryHazards.length > 0
        ? `Crosses ${primaryHazards.length} flood hazard area(s) with peak water depth of ${primaryMaxDepth} cm.`
        : 'Direct arterial path currently clear of modelled inundation.',
  };

  // 2. Evaluate Safe Detour Route (Ridge route)
  const safeHazards = evaluateHazardsOnPath(safeCoordinates, hotspots, alerts, ridgeFlag);
  const safeSegments = sampleRouteAlongGrid(safeCoordinates, depthGrid, alerts, vehicle, ridgeFlag);
  const safeMaxDepth = Math.max(
    safeHazards.reduce((max, h) => Math.max(max, h.water_depth_cm), 0),
    safeSegments.reduce((max, s) => Math.max(max, s.maxDepthCm), 0)
  );
  const safeBaseExt = hasExt ? (ext[1] || ext[0]) : null;
  const safeDistanceKm = safeBaseExt
    ? Math.round(safeBaseExt.distance_km * 10) / 10
    : Math.round((directDistanceKm * 1.34) * 10) / 10; // ~15-20% longer
  const safeFloodDelay = hasExt ? (safeMaxDepth > 20 ? 35 : safeMaxDepth > 10 ? 15 : 0) : (safeMaxDepth > 10 ? 6 : 0);
  const safeDurationMins = safeBaseExt
    ? Math.round(safeBaseExt.duration_mins + safeFloodDelay)
    : Math.round(safeDistanceKm * 2.8 + safeFloodDelay);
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

  const safeOutOfBoundsDist = safeSegments
    .filter((s) => {
      const midLng = (s.coordinates[0][0] + s.coordinates[1][0]) / 2;
      const midLat = (s.coordinates[0][1] + s.coordinates[1][1]) / 2;
      return (
        midLng < BENGALURU_GRID_BOUNDS.minLng ||
        midLng > BENGALURU_GRID_BOUNDS.maxLng ||
        midLat < BENGALURU_GRID_BOUNDS.minLat ||
        midLat > BENGALURU_GRID_BOUNDS.maxLat
      );
    })
    .reduce((sum, s) => sum + s.lengthKm, 0);
  const safeTotalSegDist = Math.max(
    0.1,
    safeSegments.reduce((sum, s) => sum + s.lengthKm, 0)
  );
  const safeUnknownPct = Math.min(
    100,
    Math.round((safeOutOfBoundsDist / safeTotalSegDist) * 100)
  );

  const safeAlternateRoute: RouteOption = {
    id: 'route_safe_ridge',
    name: hasExt ? 'Alternative Route 2' : 'Safe Ridge Detour (Elevation Bypass)',
    is_flood_safe: !safeHasClosure && safeUnknownPct <= 50,
    distance_km: safeDistanceKm,
    duration_mins: safeDurationMins,
    elevation_gain_m: 48,
    elevation_min_m: 888,
    elevation_max_m: 924,
    max_water_depth_cm: safeMaxDepth,
    mean_water_depth_cm: safeExposedDist > 0 ? Math.round(safeMaxDepth * 0.5 * 10) / 10 : 0,
    flood_exposed_distance_km: Math.round(safeExposedDist * 10) / 10,
    flood_exposed_pct: Math.min(100, Math.round((safeExposedDist / safeDistanceKm) * 100)),
    unknown_coverage_pct: safeUnknownPct,
    confirmed_closures_count: safeSegments.filter((s) => s.restriction === 'CONFIRMED_CLOSURE').length,
    passability: safePassability,
    risk_score: safeRiskScore,
    coordinates: safeCoordinates,
    segments: safeSegments,
    elevation_profile: safeProfile,
    hazard_points: safeHazards,
    has_confirmed_closure: safeHasClosure,
    summary:
      safeUnknownPct > 50
        ? `Flood data unavailable for ${safeUnknownPct}% of route (outside monitored Bengaluru bounds).`
        : `Circumvents low-lying underpasses via high-ridge road network. (+${Math.max(0, Math.round(safeDistanceKm - primaryDistanceKm))} km)`,
  };

  // 3. Evaluate 3rd Alternative Corridor (if available)
  let tertiaryRoute: RouteOption | null = null;
  if (tertiaryCoordinates && tertiaryCoordinates.length >= 2) {
    const tertiaryHazards = evaluateHazardsOnPath(tertiaryCoordinates, hotspots, alerts);
    const tertiarySegments = sampleRouteAlongGrid(tertiaryCoordinates, depthGrid, alerts, vehicle);
    const tertiaryMaxDepth = Math.max(
      tertiaryHazards.reduce((max, h) => Math.max(max, h.water_depth_cm), 0),
      tertiarySegments.reduce((max, s) => Math.max(max, s.maxDepthCm), 0)
    );
    const tertiaryDistanceKm = hasExt && ext[2]
      ? Math.round(ext[2].distance_km * 10) / 10
      : Math.round(directDistanceKm * 1.22 * 10) / 10;
    const tertiaryFloodDelay = tertiaryMaxDepth > 20 ? 35 : tertiaryMaxDepth > 10 ? 15 : 0;
    const tertiaryDurationMins = hasExt && ext[2]
      ? Math.round(ext[2].duration_mins + tertiaryFloodDelay)
      : Math.round(tertiaryDistanceKm * 3.1 + (tertiaryMaxDepth > 10 ? 10 : 0));
    const tertiaryHasClosure = tertiarySegments.some((s) => s.restriction === 'CONFIRMED_CLOSURE');
    const tertiaryPassability = getPassability(tertiaryMaxDepth, tertiaryHasClosure, vehicle);
    const tertiaryRiskScore = Math.min(100, Math.round(tertiaryMaxDepth * 1.3 + tertiaryHazards.length * 10));

    const tertiaryProfile = generateElevationProfile(
      tertiaryCoordinates,
      tertiaryHazards,
      tertiarySegments,
      880.0,
      915.0
    );

    const tertiaryExposedDist = tertiarySegments
      .filter((s) => s.maxDepthCm >= 10)
      .reduce((sum, s) => sum + s.lengthKm, 0);

    const tertiaryOutOfBoundsDist = tertiarySegments
      .filter((s) => {
        const midLng = (s.coordinates[0][0] + s.coordinates[1][0]) / 2;
        const midLat = (s.coordinates[0][1] + s.coordinates[1][1]) / 2;
        return (
          midLng < BENGALURU_GRID_BOUNDS.minLng ||
          midLng > BENGALURU_GRID_BOUNDS.maxLng ||
          midLat < BENGALURU_GRID_BOUNDS.minLat ||
          midLat > BENGALURU_GRID_BOUNDS.maxLat
        );
      })
      .reduce((sum, s) => sum + s.lengthKm, 0);
    const tertiaryTotalSegDist = Math.max(
      0.1,
      tertiarySegments.reduce((sum, s) => sum + s.lengthKm, 0)
    );
    const tertiaryUnknownPct = Math.min(
      100,
      Math.round((tertiaryOutOfBoundsDist / tertiaryTotalSegDist) * 100)
    );

    tertiaryRoute = {
      id: 'route_alternative_arterial',
      name: hasExt ? 'Alternative Route 3' : 'Alternative Arterial Bypass',
      is_flood_safe:
        tertiaryPassability === 'CLEAR' && !tertiaryHasClosure && tertiaryUnknownPct <= 50,
      distance_km: tertiaryDistanceKm,
      duration_mins: tertiaryDurationMins,
      elevation_gain_m: 38,
      elevation_min_m: 880,
      elevation_max_m: 915,
      max_water_depth_cm: tertiaryMaxDepth,
      mean_water_depth_cm:
        tertiaryExposedDist > 0 ? Math.round(tertiaryMaxDepth * 0.5 * 10) / 10 : 0,
      flood_exposed_distance_km: Math.round(tertiaryExposedDist * 10) / 10,
      flood_exposed_pct: Math.min(100, Math.round((tertiaryExposedDist / tertiaryDistanceKm) * 100)),
      unknown_coverage_pct: tertiaryUnknownPct,
      confirmed_closures_count: tertiarySegments.filter(
        (s) => s.restriction === 'CONFIRMED_CLOSURE'
      ).length,
      passability: tertiaryPassability,
      risk_score: tertiaryRiskScore,
      coordinates: tertiaryCoordinates,
      segments: tertiarySegments,
      elevation_profile: tertiaryProfile,
      hazard_points: tertiaryHazards,
      has_confirmed_closure: tertiaryHasClosure,
      summary:
        tertiaryUnknownPct > 50
          ? `Flood data unavailable for ${tertiaryUnknownPct}% of route (outside monitored Bengaluru bounds).`
          : 'Alternative surface corridor avoiding major underpass depressions.',
    };
  }

  const allCandidateRoutes = [primaryRoute];
  if (!safeIsDuplicate) {
    allCandidateRoutes.push(safeAlternateRoute);
  }
  if (tertiaryRoute) {
    allCandidateRoutes.push(tertiaryRoute);
  }

  // Multi-objective Ranking & Score Breakdown
  rankRouteOptions(allCandidateRoutes, weights, vehicle);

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
  } else if (primaryUnknownPct > 50) {
    advisory = `COVERAGE NOTICE: ${primaryUnknownPct}% of corridor lies outside monitored Bengaluru dataset bounds (77.46°E–77.74°E, 12.85°N–13.11°N). Flood exposure is UNKNOWN — do not assume clear conditions.`;
  } else {
    advisory = `All assessed corridors are currently passable (<15cm modelled water film). Normal transit conditions.`;
  }

  primaryRoute.recommendation_reason =
    primaryUnknownPct > 50
      ? `Shortest path (${primaryUnknownPct}% unmonitored flood data outside Bengaluru grid bounds).`
      : recommendedId === primaryRoute.id
      ? 'Optimal travel time with negligible flood inundation.'
      : primaryPassability === 'IMPASSABLE'
      ? 'Severe inundation (>30cm) or confirmed closure along path.'
      : 'Elevated waterlogging risk compared to ridge detour.';

  safeAlternateRoute.recommendation_reason =
    safeUnknownPct > 50
      ? `Ridge detour (${safeUnknownPct}% unmonitored flood data outside Bengaluru grid bounds).`
      : recommendedId === safeAlternateRoute.id
      ? 'Higher elevation ridge circumvents flooded valley underpasses.'
      : safePassability === 'IMPASSABLE'
      ? 'Ridge corridor obstructed or impassable.'
      : 'Longer distance; primary arterial is clear.';

  if (tertiaryRoute) {
    tertiaryRoute.recommendation_reason =
      tertiaryRoute.unknown_coverage_pct && tertiaryRoute.unknown_coverage_pct > 50
        ? `Secondary corridor (${tertiaryRoute.unknown_coverage_pct}% unmonitored flood data).`
        : recommendedId === tertiaryRoute.id
        ? 'Secondary arterial with balanced elevation and clear surface roads.'
        : tertiaryRoute.passability === 'IMPASSABLE'
        ? 'Surface waterlogging or road restrictions present.'
        : 'Alternative option; longer travel time than primary.';
  }

  // Real-road mode: choose the best of up to 3 real alternatives by composite score
  // (travel time + distance + modelled flood depth + unverified coverage), excluding impassable ones.
  if (hasExt) {
    const usable = allCandidateRoutes.filter((r) => r.passability !== 'IMPASSABLE');
    const allBlocked = usable.length === 0;
    const pool = allBlocked ? allCandidateRoutes : usable;
    const best = [...pool].sort((a, b) => (a.composite_score ?? 0) - (b.composite_score ?? 0))[0];
    const fastest = allCandidateRoutes[0];

    if (allBlocked && options.strictSafetyExclusion) {
      recommendedId = null;
      hasSafeRoute = false;
    } else {
      recommendedId = best.id;
      hasSafeRoute = !allBlocked;
    }

    for (const r of allCandidateRoutes) {
      if (r.id === best.id && recommendedId) {
        r.recommendation_reason =
          allBlocked
            ? 'Least-flooded option, but every route crosses waterlogged or closed roads.'
            : r.id === fastest.id
            ? `Fastest route${r.max_water_depth_cm >= 10 ? ' with acceptable flooding' : ' with no modelled flooding'} (${r.duration_mins} min, peak ${r.max_water_depth_cm} cm).`
            : `Avoids flooded roads on the fastest route; only +${Math.max(0, r.duration_mins - fastest.duration_mins)} min (peak ${r.max_water_depth_cm} cm).`;
      } else if (r.passability === 'IMPASSABLE') {
        r.recommendation_reason = 'Crosses a waterlogged or closed road section for your vehicle.';
      } else if ((r.unknown_coverage_pct || 0) > 50) {
        r.recommendation_reason = `Flood data unavailable for ${r.unknown_coverage_pct}% of this route (outside monitored area).`;
      } else {
        r.recommendation_reason = `${Math.max(0, r.duration_mins - best.duration_mins)} min slower than the recommended route.`;
      }
    }

    const blockedName =
      primaryHazards[0]?.hotspot?.name ||
      primarySegments.find((s) => s.restrictionReason)?.restrictionReason ||
      'a flooded road section';
    if (allBlocked) {
      advisory = `CRITICAL ALERT: All ${allCandidateRoutes.length} route option(s) cross waterlogged or closed roads. Avoid non-emergency travel.`;
    } else if (primaryPassability === 'IMPASSABLE' && best.id !== primaryRoute.id) {
      advisory = `CRITICAL ALERT: The fastest route is flooded at ${blockedName}. Rerouted via ${best.name} to the same destination.`;
    } else if (primaryPassability === 'CAUTION') {
      advisory = `CAUTION: Standing water (${vehicle.cautionThresholdCm}+ cm) on the fastest route${best.id !== primaryRoute.id ? `; ${best.name} is recommended instead.` : '. Drive carefully or choose another route.'}`;
    } else if (primaryUnknownPct > 50) {
      advisory = `COVERAGE NOTICE: ${primaryUnknownPct}% of the route lies outside the monitored Bengaluru area (77.46°E–77.74°E, 12.85°N–13.11°N). Flood exposure there is UNKNOWN.`;
    } else {
      advisory = 'No flooding detected on the available routes from current rainfall data and modelling.';
    }
  }

  return {
    origin,
    destination,
    primary_route: primaryRoute,
    safe_alternate_route: safeAlternateRoute,
    candidate_routes: allCandidateRoutes,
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
        const distAlert = Math.min(
          calculateDistanceKm([midLng, midLat], alert.coordinates),
          calculateDistanceKm(p1, alert.coordinates),
          calculateDistanceKm(p2, alert.coordinates)
        );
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
