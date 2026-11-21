/**
 * Geospatial utility functions for distances, circles, and coordinate projections.
 */

export const EARTH_RADIUS_KM = 6371.0088;

/**
 * Calculates Haversine distance between two [lon, lat] coordinates in kilometers
 */
export function calculateDistanceKm(coord1, coord2) {
  const [lon1, lat1] = coord1;
  const [lon2, lat2] = coord2;

  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Creates a GeoJSON Polygon circle around a [lon, lat] center point
 */
export function createGeoJsonCircle(center, radiusInMeters, points = 32) {
  const [lon, lat] = center;
  const coords = [];
  const km = radiusInMeters / 1000;

  const distanceX = km / (EARTH_RADIUS_KM * Math.cos((lat * Math.PI) / 180));
  const distanceY = km / EARTH_RADIUS_KM;

  for (let i = 0; i < points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    const x = distanceX * Math.cos(theta);
    const y = distanceY * Math.sin(theta);

    coords.push([lon + (x * 180) / Math.PI, lat + (y * 180) / Math.PI]);
  }
  // close polygon ring
  coords.push(coords[0]);

  return {
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [coords],
    },
    properties: {},
  };
}

/**
 * Finds closest point on a segmented path to a query point
 */
export function getMinDistanceToPathKm(point, pathCoords) {
  if (!pathCoords || pathCoords.length === 0) return Infinity;
  let minDistance = Infinity;

  for (let i = 0; i < pathCoords.length; i++) {
    const d = calculateDistanceKm(point, pathCoords[i]);
    if (d < minDistance) {
      minDistance = d;
    }
  }
  return minDistance;
}

export function formatWaterDepth(depthCm) {
  if (depthCm == null) return '0 cm';
  if (depthCm >= 100) {
    return `${(depthCm / 100).toFixed(2)} m`;
  }
  return `${Math.round(depthCm)} cm`;
}
