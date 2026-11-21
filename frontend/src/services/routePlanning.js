import { calculateDistanceKm } from '../utils/geo';

/**
 * Generates route geometry and waypoints between origin and destination.
 * Generates both the standard direct arterial route and a ridge-elevated detour route.
 */
export function generateCandidateRouteGeometries(origin, destination) {
  const [oLon, oLat] = origin.coordinates;
  const [dLon, dLat] = destination.coordinates;

  const directDist = calculateDistanceKm([oLon, oLat], [dLon, dLat]);
  const steps = Math.max(12, Math.min(30, Math.round(directDist * 3)));

  const primaryCoords = [];
  const safeCoords = [];

  // Intermediate curve parameters:
  // Primary route dips towards Bellandur / ORR depression valley
  // Safe route bends towards higher Sarjapur ridge or Old Airport Road ridge
  const midLon = (oLon + dLon) / 2;
  const midLat = (oLat + dLat) / 2;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Linear interpolation
    const currLon = oLon + (dLon - oLon) * t;
    const currLat = oLat + (dLat - oLat) * t;

    // Primary route: slight sag toward low-lying ORR valley
    const sag = Math.sin(t * Math.PI) * 0.007;
    primaryCoords.push([currLon, currLat - sag]);

    // Alternate safe route: arcs upward toward higher elevation ridge
    const ridgeOffset = Math.sin(t * Math.PI) * 0.018;
    safeCoords.push([currLon + ridgeOffset * 0.4, currLat + ridgeOffset]);
  }

  return {
    primaryCoordinates: primaryCoords,
    safeCoordinates: safeCoords,
    directDistanceKm: directDist
  };
}
