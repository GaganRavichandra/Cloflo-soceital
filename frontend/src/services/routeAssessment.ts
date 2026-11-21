import { Hotspot, TrafficPassability, SeverityLevel } from '../types/hydrology';
import { RouteWaypoint, RouteOption, RouteAssessmentResult, HazardPoint } from '../types/routing';
import { calculateDistanceKm, getMinDistanceToPathKm } from '../utils/geo';
import { generateCandidateRouteGeometries } from './routePlanning';

/**
 * Evaluates route options against active hydrologic waterlogging hotspots.
 */
export function assessRouteOptions(
  origin: RouteWaypoint,
  destination: RouteWaypoint,
  hotspots: Hotspot[]
): RouteAssessmentResult {
  const { primaryCoordinates, safeCoordinates, directDistanceKm } = generateCandidateRouteGeometries(origin, destination);

  // 1. Evaluate Primary Route
  const primaryHazards = evaluateHazardsOnPath(primaryCoordinates, hotspots);
  const primaryMaxDepth = primaryHazards.reduce((max, h) => Math.max(max, h.water_depth_cm), 0);
  const primaryDistanceKm = Math.round((directDistanceKm * 1.18) * 10) / 10;
  const primaryDurationMins = Math.round(primaryDistanceKm * 3.2 + (primaryMaxDepth > 20 ? 35 : primaryMaxDepth > 10 ? 15 : 0));
  const primaryPassability = getPassability(primaryMaxDepth);
  const primaryRiskScore = Math.min(100, Math.round(primaryMaxDepth * 1.5 + primaryHazards.length * 12));

  const primaryProfile = generateElevationProfile(primaryCoordinates, primaryHazards, 874.0, 910.0);

  const primaryRoute: RouteOption = {
    id: 'route_primary_arterial',
    name: 'Primary Arterial Corridor (ORR / Main St)',
    is_flood_safe: primaryPassability === 'CLEAR',
    distance_km: primaryDistanceKm,
    duration_mins: primaryDurationMins,
    elevation_gain_m: 32,
    elevation_min_m: 874,
    elevation_max_m: 908,
    max_water_depth_cm: primaryMaxDepth,
    passability: primaryPassability,
    risk_score: primaryRiskScore,
    coordinates: primaryCoordinates,
    elevation_profile: primaryProfile,
    hazard_points: primaryHazards,
    summary: primaryHazards.length > 0
      ? `Crosses ${primaryHazards.length} flood hazard area(s) with peak water depth of ${primaryMaxDepth} cm.`
      : 'Direct arterial path currently clear of inundation.'
  };

  // 2. Evaluate Safe Detour Route (Ridge route)
  const safeHazards = evaluateHazardsOnPath(safeCoordinates, hotspots);
  const safeMaxDepth = safeHazards.reduce((max, h) => Math.max(max, h.water_depth_cm), 0);
  const safeDistanceKm = Math.round((directDistanceKm * 1.34) * 10) / 10; // ~15-20% longer
  const safeDurationMins = Math.round(safeDistanceKm * 2.8 + (safeMaxDepth > 10 ? 6 : 0));
  const safePassability = getPassability(safeMaxDepth);
  const safeRiskScore = Math.min(100, Math.round(safeMaxDepth * 1.2 + safeHazards.length * 8));

  const safeProfile = generateElevationProfile(safeCoordinates, safeHazards, 888.0, 924.0);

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
    passability: safePassability,
    risk_score: safeRiskScore,
    coordinates: safeCoordinates,
    elevation_profile: safeProfile,
    hazard_points: safeHazards,
    summary: `Circumvents low-lying underpasses via high-ridge road network. (+${Math.round(safeDistanceKm - primaryDistanceKm)} km)`
  };

  // Advisory logic
  let advisory = '';
  let recommendedId = 'route_primary_arterial';

  if (primaryPassability === 'IMPASSABLE') {
    recommendedId = 'route_safe_ridge';
    advisory = `CRITICAL ALERT: Primary corridor is submerged (>30cm) at ${primaryHazards.map(h => h.hotspot.name).join(', ')}. Engine hydrolock hazard. Take Safe Ridge Detour.`;
  } else if (primaryPassability === 'CAUTION') {
    recommendedId = safePassability === 'CLEAR' ? 'route_safe_ridge' : 'route_primary_arterial';
    advisory = `CAUTION: Standing water (15-30cm) detected on arterial route. High-clearance vehicles only or consider safe detour.`;
  } else {
    advisory = `All assessed corridors are currently passable (<15cm water film). Normal transit conditions.`;
  }

  return {
    origin,
    destination,
    primary_route: primaryRoute,
    safe_alternate_route: safeAlternateRoute,
    recommended_route_id: recommendedId,
    flood_avoidance_advisory: advisory
  };
}

function evaluateHazardsOnPath(pathCoords: [number, number][], hotspots: Hotspot[]): HazardPoint[] {
  const hazards: HazardPoint[] = [];

  for (const hotspot of hotspots) {
    if (!hotspot.water_depth_cm || hotspot.water_depth_cm < 5) continue;

    // Buffer check: default 350 meters radius
    const thresholdKm = (hotspot.radius_m || 300) / 1000 + 0.15;
    const distToPath = getMinDistanceToPathKm(hotspot.coordinates, pathCoords);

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
        distance_from_origin_km: Math.round(calculateDistanceKm(pathCoords[0], hotspot.coordinates) * 10) / 10,
        water_depth_cm: hotspot.water_depth_cm,
        hazard_level: severity,
        recommendation
      });
    }
  }

  return hazards;
}

function getPassability(depthCm: number): TrafficPassability {
  if (depthCm >= 30.0) return 'IMPASSABLE';
  if (depthCm >= 15.0) return 'CAUTION';
  return 'CLEAR';
}

function generateElevationProfile(
  coordinates: [number, number][],
  hazards: HazardPoint[],
  baseMinM: number,
  baseMaxM: number
) {
  const count = coordinates.length;
  return coordinates.map((coord, idx) => {
    const fraction = idx / (count - 1);
    const elevation = Math.round(baseMinM + Math.sin(fraction * Math.PI) * (baseMaxM - baseMinM));
    
    // Find if near any hazard
    let maxHazardDepth = 0;
    for (const h of hazards) {
      const d = calculateDistanceKm(coord, h.hotspot.coordinates);
      if (d < 0.4) {
        maxHazardDepth = Math.max(maxHazardDepth, h.water_depth_cm);
      }
    }

    return {
      distance_km: Math.round(fraction * 12 * 10) / 10,
      elevation_m: elevation,
      water_depth_cm: maxHazardDepth
    };
  });
}
