import { calculateDistanceKm } from '../utils/geo';
import { generateCandidateRouteGeometries } from '../services/routePlanning';
import { VEHICLE_PROFILES } from '../types/routing';

/**
 * Strictly Two Selectable Flood Rerouting Demonstration Scenarios
 * (Explicitly labelled DEMO / SIMULATED).
 * Coordinates and road/underpass names reuse existing Bengaluru demo corridors.
 */
export const DEMO_REROUTE_SCENARIOS = [
  {
    id: 'demo_scenario_1',
    badge: 'DEMO / SIMULATED',
    title: 'Demo Scenario 1: ORR Bellandur Underpass Flood',
    subtitle: 'Silk Board Junction → EcoSpace Tech Park (Diverts via HSR / Sarjapur Ridge)',
    demoRainfallMmHr: 90,
    demoCloggingPct: 70,
    origin: { name: 'Silk Board Junction', coordinates: [77.6238, 12.9177] },
    destination: { name: 'EcoSpace Tech Park, Bellandur', coordinates: [77.6848, 12.926] },
    simulatedAlert: {
      id: 'demo_sim_alert_1',
      title: '[DEMO / SIMULATED] Bellandur ORR Underpass Blocked (56 cm)',
      description: 'Simulated 56 cm waterlogging on ORR Bellandur–EcoSpace service lane',
      location_name: 'Bellandur / EcoSpace ORR Underpass',
      coordinates: [77.674, 12.925],
      water_depth_cm: 56.0,
      severity: 'CRITICAL',
      status: 'ACTIVE',
      is_stranded: false,
      source: 'DEMO_SIMULATED',
    },
  },
  {
    id: 'demo_scenario_2',
    badge: 'DEMO / SIMULATED',
    title: 'Demo Scenario 2: Domlur / Inner Ring Road Valley Flood',
    subtitle: 'KR Circle / Vidhana Soudha → Marathahalli Bridge (Diverts via Old Airport Ridge)',
    demoRainfallMmHr: 90,
    demoCloggingPct: 70,
    origin: { name: 'KR Circle / Vidhana Soudha', coordinates: [77.5946, 12.9716] },
    destination: { name: 'Marathahalli Bridge', coordinates: [77.7011, 12.9562] },
    simulatedAlert: {
      id: 'demo_sim_alert_2',
      title: '[DEMO / SIMULATED] Domlur Flyover / IRR Valley Flooded (48 cm)',
      description: 'Simulated 48 cm road inundation at Domlur Inner Ring Road dip',
      location_name: 'Domlur Flyover / IRR Valley',
      coordinates: [77.6387, 12.9609],
      water_depth_cm: 48.0,
      severity: 'CRITICAL',
      status: 'ACTIVE',
      is_stranded: false,
      source: 'DEMO_SIMULATED',
    },
  },
];

function measurePolylineKm(coords) {
  let sum = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    sum += calculateDistanceKm(coords[i], coords[i + 1]);
  }
  return Math.max(0.5, Math.round(sum * 10) / 10);
}

/**
 * Builds an illustrative two-route assessment for Demo 1 / Demo 2:
 * - "Recommended route" (Clear, elevated bypass, slightly longer, selected by default)
 * - "Shortest route" (Affected / blocked at the demo underpass, faster nominally)
 */
export function buildDemoRouteAssessment(
  demo,
  directionRoutes = [],
  vehicleProfile = VEHICLE_PROFILES.STANDARD_CAR
) {
  const geo = generateCandidateRouteGeometries(demo.origin, demo.destination);
  const validExt = Array.isArray(directionRoutes)
    ? directionRoutes.filter((r) => r?.coordinates?.length >= 2)
    : [];

  const shortestCoords =
    validExt[0]?.coordinates?.length >= 2 ? validExt[0].coordinates : geo.primaryCoordinates;
  const recommendedCoords =
    validExt[1]?.coordinates?.length >= 2 ? validExt[1].coordinates : geo.safeCoordinates;

  const shortestDistKm =
    validExt[0]?.distance_km != null
      ? Math.round(validExt[0].distance_km * 10) / 10
      : measurePolylineKm(shortestCoords);
  const shortestBaseMins =
    validExt[0]?.duration_mins != null
      ? validExt[0].duration_mins
      : Math.max(8, Math.round(shortestDistKm * 2.6));

  const recRawDistKm =
    validExt[1]?.distance_km != null
      ? Math.round(validExt[1].distance_km * 10) / 10
      : measurePolylineKm(recommendedCoords);
  const recommendedDistKm =
    recRawDistKm > shortestDistKm
      ? recRawDistKm
      : Math.round((shortestDistKm + 1.4) * 10) / 10;

  const recRawMins =
    validExt[1]?.duration_mins != null
      ? validExt[1].duration_mins
      : Math.max(shortestBaseMins + 4, Math.round(recommendedDistKm * 2.7));
  const recommendedMins = Math.max(recRawMins, shortestBaseMins + 4);

  const alert = demo.simulatedAlert;

  // Locate closest segment on the Shortest route to highlight the flooded stretch in red
  let closestSegIdx = 0;
  let minSegDist = Infinity;
  for (let i = 0; i < shortestCoords.length - 1; i++) {
    const mid = [
      (shortestCoords[i][0] + shortestCoords[i + 1][0]) / 2,
      (shortestCoords[i][1] + shortestCoords[i + 1][1]) / 2,
    ];
    const d = calculateDistanceKm(mid, alert.coordinates);
    if (d < minSegDist) {
      minSegDist = d;
      closestSegIdx = i;
    }
  }

  const affectedWindowStart = Math.max(0, closestSegIdx - 1);
  const affectedWindowEnd = Math.min(shortestCoords.length - 2, closestSegIdx + 1);
  const shortestSegments = [];
  for (let i = 0; i < shortestCoords.length - 1; i++) {
    const isBlockedSeg = i >= affectedWindowStart && i <= affectedWindowEnd;
    shortestSegments.push({
      segmentIndex: i,
      coordinates: [shortestCoords[i], shortestCoords[i + 1]],
      lengthKm: Math.round(calculateDistanceKm(shortestCoords[i], shortestCoords[i + 1]) * 100) / 100,
      maxDepthCm: isBlockedSeg ? alert.water_depth_cm : 0,
      meanDepthCm: isBlockedSeg ? alert.water_depth_cm : 0,
      passability: isBlockedSeg ? 'IMPASSABLE' : 'CLEAR',
      dataSource: 'CONFIRMED_OBSERVATION',
      restriction: isBlockedSeg ? 'CONFIRMED_CLOSURE' : 'NONE',
      restrictionReason: isBlockedSeg ? alert.location_name : undefined,
    });
  }

  const hazardPoints = [
    {
      hotspot: {
        id: alert.id,
        name: alert.location_name,
        locality: alert.location_name,
        coordinates: alert.coordinates,
        elevation_m: 874.2,
        water_depth_cm: alert.water_depth_cm,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20,
        radius_m: 350,
      },
      distance_from_origin_km:
        Math.round(calculateDistanceKm(demo.origin.coordinates, alert.coordinates) * 10) / 10,
      water_depth_cm: alert.water_depth_cm,
      hazard_level: 'CRITICAL',
      recommendation: `Road flooded (${alert.water_depth_cm} cm). Divert via Recommended route.`,
      dataSource: 'CONFIRMED_OBSERVATION',
    },
  ];

  const shortestRoute = {
    id: 'route_primary_arterial',
    name: 'Shortest route',
    is_flood_safe: false,
    distance_km: shortestDistKm,
    duration_mins: shortestBaseMins,
    elevation_gain_m: 28,
    elevation_min_m: 874,
    elevation_max_m: 904,
    max_water_depth_cm: alert.water_depth_cm,
    mean_water_depth_cm: Math.round(alert.water_depth_cm * 0.6),
    flood_exposed_distance_km: 0.9,
    flood_exposed_pct: Math.min(100, Math.round((0.9 / shortestDistKm) * 100)),
    unknown_coverage_pct: 0,
    confirmed_closures_count: 1,
    passability: 'IMPASSABLE',
    risk_score: 92,
    composite_score: 1092,
    coordinates: shortestCoords,
    segments: shortestSegments,
    elevation_profile: [],
    hazard_points: hazardPoints,
    has_confirmed_closure: true,
    summary: `Flooded at ${alert.location_name} (${alert.water_depth_cm} cm).`,
    recommendation_reason: `Flooded at ${alert.location_name} (${alert.water_depth_cm} cm).`,
  };

  const recommendedRoute = {
    id: 'route_safe_ridge',
    name: 'Recommended route',
    is_flood_safe: true,
    distance_km: recommendedDistKm,
    duration_mins: recommendedMins,
    elevation_gain_m: 44,
    elevation_min_m: 888,
    elevation_max_m: 920,
    max_water_depth_cm: 0,
    mean_water_depth_cm: 0,
    flood_exposed_distance_km: 0,
    flood_exposed_pct: 0,
    unknown_coverage_pct: 0,
    confirmed_closures_count: 0,
    passability: 'CLEAR',
    risk_score: 5,
    composite_score: 22,
    coordinates: recommendedCoords,
    segments: [],
    elevation_profile: [],
    hazard_points: [],
    has_confirmed_closure: false,
    summary: `Avoids ${alert.location_name}; clear elevation bypass.`,
    recommendation_reason: `Avoids flooded ${alert.location_name} (+${recommendedMins - shortestBaseMins} min).`,
  };

  return {
    origin: demo.origin,
    destination: demo.destination,
    primary_route: shortestRoute,
    safe_alternate_route: recommendedRoute,
    candidate_routes: [recommendedRoute, shortestRoute],
    recommended_route_id: recommendedRoute.id,
    has_safe_route: true,
    flood_avoidance_advisory: `DEMO / SIMULATED: ${alert.location_name} flooded (${alert.water_depth_cm} cm). Recommended route bypasses the blockage.`,
    evaluation_timestamp: new Date().toISOString(),
    vehicle_profile: vehicleProfile,
    simulation_provenance: {
      rainfall_mm_hr: demo.demoRainfallMmHr,
      clogging_pct: demo.demoCloggingPct,
      source: 'CITY_GRID_MODEL',
      rainfall_source: 'DEMO_SIMULATED_STORM',
      routing_source:
        validExt.length > 0 ? 'MAPBOX_DIRECTIONS_TRAFFIC' : 'ROAD_GRAPH_APPROXIMATE',
      active_closures_count: 1,
    },
  };
}
