import { getVehicleDisplayMinutes, getVehicleShortLabel } from './vehicleTravelTime';

/**
 * Extracts unique real road / hazard location names already present on a RouteOption
 * (from confirmed closure reasons and discrete flood-prone hazard points).
 */
function extractNamedHazards(route) {
  const names = [];
  const push = (val) => {
    if (!val || typeof val !== 'string') return;
    const clean = val.trim();
    if (!clean || clean.startsWith('Water depth (')) return;
    if (!names.includes(clean)) names.push(clean);
  };

  for (const seg of route?.segments || []) {
    if (
      seg.restriction === 'CONFIRMED_CLOSURE' ||
      seg.restriction === 'WATERLOGGED_IMPASSABLE' ||
      seg.passability === 'IMPASSABLE' ||
      seg.passability === 'CAUTION'
    ) {
      push(seg.restrictionReason);
    }
  }

  for (const h of route?.hazard_points || []) {
    push(h.hotspot?.name);
  }

  return names;
}

/**
 * Deterministic, data-backed 1–2 line description for a route card built strictly
 * from existing route evaluation fields (no invented roads, counts, or APIs).
 */
export function buildRouteDescription({
  route,
  allRoutes = [],
  recommendedRouteId,
  vehicleTypeId = 'STANDARD_CAR',
}) {
  if (!route) return '';

  const vehicleLabel = getVehicleShortLabel(vehicleTypeId);
  const isAffected = Boolean(route.passability === 'IMPASSABLE' || route.has_confirmed_closure);
  const isExposure = !isAffected && route.passability === 'CAUTION';
  const isUnknown = (route.unknown_coverage_pct || 0) > 50;
  const isRecommended = !isAffected && route.id === recommendedRouteId;

  const myMins = getVehicleDisplayMinutes(route.duration_mins, vehicleTypeId);
  const validSiblings = (allRoutes || []).filter((r) => r && typeof r.duration_mins === 'number');
  const minMins =
    validSiblings.length > 0
      ? Math.min(...validSiblings.map((r) => getVehicleDisplayMinutes(r.duration_mins, vehicleTypeId)))
      : myMins;
  const recRoute = validSiblings.find((r) => r.id === recommendedRouteId);
  const recMins = recRoute
    ? getVehicleDisplayMinutes(recRoute.duration_mins, vehicleTypeId)
    : myMins;

  const isShortestTime = validSiblings.length > 1 && myMins <= minMins;
  const hazards = extractNamedHazards(route);
  const hazardCount = (route.hazard_points || []).length;
  const primaryHazard = hazards[0];
  const anyOtherAffected = validSiblings.some(
    (r) => r.id !== route.id && (r.passability === 'IMPASSABLE' || r.has_confirmed_closure)
  );

  // 1. Affected / blocked corridor
  if (isAffected) {
    const prefix = isShortestTime ? 'Fastest option, but passes through' : 'Passes through';
    if (primaryHazard) {
      return `${prefix} ${primaryHazard}, which is flooded for ${vehicleLabel}.`;
    }
    if (hazardCount > 0) {
      return `${prefix} ${hazardCount} flooded location(s), impassable for ${vehicleLabel}.`;
    }
    const peak = route.max_water_depth_cm ? ` (peak ${route.max_water_depth_cm} cm)` : '';
    return `Crosses inundated or closed segments${peak} for ${vehicleLabel}.`;
  }

  // 2. Unknown / Unverified outside Bengaluru dataset bounds
  if (isUnknown) {
    return `${route.unknown_coverage_pct}% of this corridor lies outside monitored Bengaluru bounds; flood status unverified.`;
  }

  // 3. Moderate flood exposure (CAUTION)
  if (isExposure) {
    const depthText = route.max_water_depth_cm ? `up to ${route.max_water_depth_cm} cm` : 'standing water';
    if (primaryHazard) {
      return `Passable with caution (${depthText}) near ${primaryHazard} for ${vehicleLabel}.`;
    }
    return `Minor flood exposure (${depthText}) along parts of route for ${vehicleLabel}.`;
  }

  // 4. Recommended (clear)
  if (isRecommended) {
    const diffVsShortest = myMins - minMins;
    if (anyOtherAffected) {
      return diffVsShortest > 0
        ? `Avoids flooded segments; ${diffVsShortest} min longer than the shortest route.`
        : `Avoids flooded segments with clear passage for ${vehicleLabel}.`;
    }
    return `Clear route with best overall travel time for ${vehicleLabel}.`;
  }

  // 5. Clear non-recommended alternative
  const diffVsRec = myMins - recMins;
  if (diffVsRec > 0) {
    return `Clear alternative corridor for ${vehicleLabel}; ${diffVsRec} min slower than recommended.`;
  }
  return `Clear alternative corridor available for ${vehicleLabel}.`;
}
