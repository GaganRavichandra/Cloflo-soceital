import { calculateDistanceKm } from '../utils/geo';
import { BENGALURU_ROAD_NODES } from '../data/bengaluruRoadGraph';

/**
 * Computes cardinal compass direction of travel from origin to destination coordinates.
 */
export function computeRouteBearingAndDirection(originCoords, destCoords) {
  if (!originCoords || !destCoords) return 'Eastbound (EB)';
  const [lon1, lat1] = originCoords;
  const [lon2, lat2] = destCoords;

  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const lat1Rad = (lat1 * Math.PI) / 180;
  const lat2Rad = (lat2 * Math.PI) / 180;

  const y = Math.sin(dLon) * Math.cos(lat2Rad);
  const x =
    Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);

  let brng = (Math.atan2(y, x) * 180) / Math.PI;
  brng = (brng + 360) % 360;

  if (brng >= 337.5 || brng < 22.5) return 'Northbound (NB)';
  if (brng >= 22.5 && brng < 67.5) return 'Northeastbound (NEB)';
  if (brng >= 67.5 && brng < 112.5) return 'Eastbound (EB)';
  if (brng >= 112.5 && brng < 157.5) return 'Southeastbound (SEB)';
  if (brng >= 157.5 && brng < 202.5) return 'Southbound (SB)';
  if (brng >= 202.5 && brng < 247.5) return 'Southwestbound (SWB)';
  if (brng >= 247.5 && brng < 292.5) return 'Westbound (WB)';
  return 'Northwestbound (NWB)';
}

/**
 * Finds the nearest named road node/junction in Bengaluru for any [lng, lat] coordinate.
 */
export function findNearestNamedJunction(coord) {
  if (!coord) return 'Major Arterial Crossing';
  let bestName = 'Major Arterial Crossing';
  let minDist = Infinity;

  for (const node of Object.values(BENGALURU_ROAD_NODES)) {
    const d = calculateDistanceKm(coord, node.coordinates);
    if (d < minDist) {
      minDist = d;
      bestName = node.name;
    }
  }

  return bestName;
}

/**
 * Analyzes primary and alternative route geometries to isolate:
 * - Divergence point: where rerouting begins
 * - Affected road section: coordinates where flood depth or confirmed closure occurs
 * - Next upcoming junction / crossing
 */
export function identifyRouteDivergenceAndAffectedSection(
  primaryRoute,
  safeRoute,
  hazards = [],
  alerts = []
) {
  if (!primaryRoute || !primaryRoute.coordinates || primaryRoute.coordinates.length < 2) {
    return {
      divergencePoint: null,
      divergenceJunction: 'Origin Departure',
      affectedSectionCoords: [],
      affectedRoadName: 'No affected road detected',
      nextJunction: 'Destination Arrival',
    };
  }

  const pCoords = primaryRoute.coordinates;
  const sCoords = safeRoute?.coordinates || [];

  // 1. Locate divergence point between primary and safe alternate
  let divergencePoint = null;
  let divergenceIndex = 0;

  for (let i = 0; i < Math.min(pCoords.length, sCoords.length); i++) {
    const dist = calculateDistanceKm(pCoords[i], sCoords[i]);
    if (dist > 0.12) {
      // Divergence detected (>120 meters apart)
      divergenceIndex = Math.max(0, i - 1);
      divergencePoint = pCoords[divergenceIndex];
      break;
    }
  }

  if (!divergencePoint && sCoords.length > 0) {
    divergencePoint = pCoords[0];
  }

  // 2. Identify affected road section on primary path
  let affectedSectionCoords = [];
  let affectedRoadName = 'Primary Corridor';

  // Check segments with water depth >= 15 cm or confirmed closure
  if (primaryRoute.segments && primaryRoute.segments.length > 0) {
    const floodedSegs = primaryRoute.segments.filter(
      (s) => s.maxDepthCm >= 15 || s.restriction === 'CONFIRMED_CLOSURE'
    );

    if (floodedSegs.length > 0) {
      for (const seg of floodedSegs) {
        if (seg.coordinates) {
          for (const pt of seg.coordinates) {
            affectedSectionCoords.push(pt);
          }
        }
      }
    }
  }

  // Fallback to hazard points or alert if segment geometries are sparse
  if (affectedSectionCoords.length === 0 && hazards.length > 0) {
    const worstHazard = hazards[0];
    affectedRoadName = worstHazard.hotspot.name;
    // Extract a 3-point window on primary route closest to hazard
    let closestIdx = 0;
    let minHdist = Infinity;
    for (let i = 0; i < pCoords.length; i++) {
      const d = calculateDistanceKm(pCoords[i], worstHazard.hotspot.coordinates);
      if (d < minHdist) {
        minHdist = d;
        closestIdx = i;
      }
    }
    const start = Math.max(0, closestIdx - 2);
    const end = Math.min(pCoords.length, closestIdx + 3);
    affectedSectionCoords = pCoords.slice(start, end);
  } else if (hazards.length > 0) {
    affectedRoadName = hazards[0].hotspot.name;
  }

  // 3. Find named junctions
  const divergenceJunction = findNearestNamedJunction(divergencePoint || pCoords[0]);
  const nextJunction = findNearestNamedJunction(
    affectedSectionCoords.length > 0 ? affectedSectionCoords[0] : pCoords[Math.floor(pCoords.length / 2)]
  );

  return {
    divergencePoint,
    divergenceJunction,
    affectedSectionCoords,
    affectedRoadName,
    nextJunction,
  };
}

/**
 * Builds the complete dynamic alert payload for the Billboard Alert Panel.
 *
 * Alert States:
 * - RED: Critical flood condition (>= 30cm) or confirmed closure.
 * - ORANGE: Moderate flood exposure (15cm - 29cm).
 * - GREEN: No flood exposure detected (< 15cm).
 * - GREY: Unknown, missing, or stale information.
 */
export function generateBillboardAlert({
  assessment,
  activeRouteId,
  origin,
  destination,
  liveWeather,
  isStale = false,
}) {
  if (!assessment) {
    return {
      alertState: 'GREY',
      stateColor: '#8E8E93',
      stateLabel: 'UNKNOWN / INITIALIZING',
      affectedRoad: 'Awaiting route assessment',
      floodCondition: 'No sensor or simulation data available',
      severityLabel: 'UNKNOWN',
      confirmedClosureStatus: 'Unconfirmed',
      hasConfirmedClosure: false,
      nextJunction: 'Pending Route',
      suggestedDiversion: 'Calculating optimal path...',
      directionOfTravel: 'En Route',
      warningMessage: 'Data is unconfirmed. Exercise caution.',
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      dataFreshness: 'No Data',
      alternativeRouteName: 'Standard Corridor',
      isRerouted: false,
      divergencePoint: null,
      affectedSectionCoords: [],
    };
  }

  const primary = assessment.primary_route;
  const safe = assessment.safe_alternate_route;
  const isRerouted = assessment.recommended_route_id === safe.id;
  const activeRoute = isRerouted ? safe : primary;

  const hazards = primary.hazard_points || [];
  const hasConfirmedClosure = Boolean(primary.has_confirmed_closure);
  const maxDepth = primary.max_water_depth_cm || 0;
  const isUnknown = primary.unknown_coverage_pct > 60 || isStale;

  const {
    divergencePoint,
    divergenceJunction,
    affectedSectionCoords,
    affectedRoadName,
    nextJunction,
  } = identifyRouteDivergenceAndAffectedSection(primary, safe, hazards);

  const directionOfTravel = computeRouteBearingAndDirection(
    origin?.coordinates,
    destination?.coordinates
  );

  let alertState = 'GREEN';
  let stateColor = '#30D158';
  let stateLabel = 'ALL CLEAR';
  let floodCondition = 'No waterlogging detected on corridor (<15cm)';
  let severityLabel = 'SAFE';
  let confirmedClosureStatus = 'Roadway Open';
  let warningMessage = 'Corridor clear of flood hazard. Normal speeds permitted.';
  let suggestedDiversion = 'Maintain standard primary arterial corridor';

  if (isUnknown) {
    alertState = 'GREY';
    stateColor = '#8E8E93';
    stateLabel = 'DATA UNCONFIRMED';
    floodCondition = 'Simulation coverage incomplete or unmonitored';
    severityLabel = 'UNKNOWN';
    confirmedClosureStatus = 'Unconfirmed';
    warningMessage = 'Flood conditions unverified for this corridor. Proceed with caution.';
    suggestedDiversion = isRerouted
      ? `Precautionary detour via ${safe.name}`
      : 'Maintain visual vigilance';
  } else if (hasConfirmedClosure) {
    alertState = 'RED';
    stateColor = '#EF4444';
    stateLabel = 'ROAD CLOSED';
    floodCondition = `Confirmed Closure / Inundation (${maxDepth} cm)`;
    severityLabel = 'CRITICAL';
    confirmedClosureStatus = 'CONFIRMED MUNICIPAL CLOSURE';
    warningMessage = `ROADWAY BLOCKED at ${affectedRoadName}. Divert immediately at ${divergenceJunction}.`;
    suggestedDiversion = `Divert via ${safe.name} to ${destination.name}`;
  } else if (maxDepth >= 30 || primary.passability === 'IMPASSABLE') {
    alertState = 'RED';
    stateColor = '#EF4444';
    stateLabel = 'CRITICAL FLOOD';
    floodCondition = `Simulated Inundation: ${maxDepth} cm (Severe Hydro-Lock Hazard)`;
    severityLabel = 'CRITICAL';
    confirmedClosureStatus = 'Simulated Hazard (No Municipal Closure Filed Yet)';
    warningMessage = `Severe waterlogging on ${affectedRoadName}. Take elevated bypass.`;
    suggestedDiversion = `Divert via ${safe.name} to ${destination.name}`;
  } else if (maxDepth >= 15 || primary.passability === 'CAUTION') {
    alertState = 'ORANGE';
    stateColor = '#F59E0B';
    stateLabel = 'MODERATE FLOOD';
    floodCondition = `Standing Water: ${maxDepth} cm (Moderate Ponding)`;
    severityLabel = 'MODERATE';
    confirmedClosureStatus = 'Passable With Caution';
    warningMessage = `Water ponding on ${affectedRoadName}. High-clearance vehicles only.`;
    suggestedDiversion = isRerouted
      ? `Suggested diversion via ${safe.name}`
      : 'Reduce speed to 20 km/h in curb lanes';
  }

  const now = new Date();
  const timestamp = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const rainMm = liveWeather?.precipitationMm ?? 0;
  const dataFreshness = hasConfirmedClosure
    ? 'BBMP Control Room Incident Feed (Live Verified)'
    : rainMm > 0
    ? `SCS-CN Model Active (${rainMm} mm/hr Open-Meteo Rain)`
    : 'Hydrologic Model (Real-Time)';

  return {
    alertState,
    stateColor,
    stateLabel,
    affectedRoad: affectedRoadName || primary.name,
    floodCondition,
    severityLabel,
    confirmedClosureStatus,
    hasConfirmedClosure,
    nextJunction,
    divergenceJunction,
    suggestedDiversion,
    directionOfTravel,
    warningMessage,
    timestamp,
    dataFreshness,
    alternativeRouteName: safe.name,
    alternativeRouteDistanceKm: safe.distance_km,
    alternativeRouteDurationMins: safe.duration_mins,
    isRerouted,
    divergencePoint,
    affectedSectionCoords,
    activeRouteName: activeRoute.name,
    activeRouteDistanceKm: activeRoute.distance_km,
    activeRouteDurationMins: activeRoute.duration_mins,
  };
}
