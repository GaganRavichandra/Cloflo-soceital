import { BENGALURU_BOUNDS } from '../../config/insightsConfig';

const EARTH_RADIUS_M = 6371008.8;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const METERS_PER_DEG_LAT = 111320;

export function isWithinBengaluruBounds(lng, lat, bounds = BENGALURU_BOUNDS) {
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= bounds.minLng &&
    lng <= bounds.maxLng &&
    lat >= bounds.minLat &&
    lat <= bounds.maxLat
  );
}

/**
 * Great-circle Haversine distance in meters between two [lng, lat] points.
 */
export function haversineDistanceM(coordA, coordB) {
  if (!coordA || !coordB) return Infinity;
  const [lng1, lat1] = coordA;
  const [lng2, lat2] = coordB;
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);
  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) * sinHalfLng * sinHalfLng;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

/**
 * Computes destination [lng, lat] offset from start coordinate by distanceM along bearingDeg.
 */
export function destinationPoint(lng, lat, distanceM, bearingDeg) {
  const angDist = distanceM / EARTH_RADIUS_M;
  const brng = bearingDeg * DEG_TO_RAD;
  const lat1 = lat * DEG_TO_RAD;
  const lng1 = lng * DEG_TO_RAD;

  const sinLat2 =
    Math.sin(lat1) * Math.cos(angDist) + Math.cos(lat1) * Math.sin(angDist) * Math.cos(brng);
  const lat2 = Math.asin(sinLat2);
  const y = Math.sin(brng) * Math.sin(angDist) * Math.cos(lat1);
  const x = Math.cos(angDist) - Math.sin(lat1) * sinLat2;
  const lng2 = lng1 + Math.atan2(y, x);

  return [Number((lng2 * RAD_TO_DEG).toFixed(6)), Number((lat2 * RAD_TO_DEG).toFixed(6))];
}

/**
 * Generates `count` evenly spaced [lng, lat] points around center at `radiusM`.
 */
export function generateRingCoordinates(lng, lat, radiusM, count = 8) {
  const pts = [];
  const n = Math.max(1, Math.round(count));
  for (let i = 0; i < n; i++) {
    pts.push(destinationPoint(lng, lat, radiusM, (360 * i) / n));
  }
  return pts;
}

function ringSignedAreaSqM(ring, refLatRad) {
  if (!Array.isArray(ring) || ring.length < 3) return 0;
  const cosLat = Math.cos(refLatRad);
  const originLng = ring[0][0];
  const originLat = ring[0][1];
  let sum = 0;

  for (let i = 0; i < ring.length; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % ring.length];
    const x1 = (p1[0] - originLng) * METERS_PER_DEG_LAT * cosLat;
    const y1 = (p1[1] - originLat) * METERS_PER_DEG_LAT;
    const x2 = (p2[0] - originLng) * METERS_PER_DEG_LAT * cosLat;
    const y2 = (p2[1] - originLat) * METERS_PER_DEG_LAT;
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

function singlePolygonAreaSqM(rings) {
  if (!Array.isArray(rings) || rings.length === 0 || !Array.isArray(rings[0]) || rings[0].length < 3) {
    return 0;
  }
  const refLatRad = rings[0][0][1] * DEG_TO_RAD;
  let area = ringSignedAreaSqM(rings[0], refLatRad);
  for (let h = 1; h < rings.length; h++) {
    area -= ringSignedAreaSqM(rings[h], refLatRad);
  }
  return Math.max(0, area);
}

/**
 * Computes true geodesic dimensions and cell area for a grid bounding box.
 */
export function computeBlockAreaMetrics(bounds, gridSize = 16) {
  if (!bounds) {
    return {
      widthM: 0,
      heightM: 0,
      areaSqM: 0,
      areaSqKm: 0,
      cellWidthM: 0,
      cellHeightM: 0,
      cellAreaSqM: 0,
    };
  }
  const midLat = (bounds.minLat + bounds.maxLat) / 2;
  const midLng = (bounds.minLng + bounds.maxLng) / 2;
  const widthM = haversineDistanceM([bounds.minLng, midLat], [bounds.maxLng, midLat]);
  const heightM = haversineDistanceM([midLng, bounds.minLat], [midLng, bounds.maxLat]);
  const areaSqM = widthM * heightM;
  const areaSqKm = areaSqM / 1e6;
  const n = Math.max(1, Number(gridSize) || 16);
  const cellWidthM = widthM / n;
  const cellHeightM = heightM / n;
  const cellAreaSqM = areaSqM / (n * n);

  return {
    widthM: Number(widthM.toFixed(1)),
    heightM: Number(heightM.toFixed(1)),
    areaSqM: Math.round(areaSqM),
    areaSqKm: Number(areaSqKm.toFixed(2)),
    cellWidthM: Number(cellWidthM.toFixed(1)),
    cellHeightM: Number(cellHeightM.toFixed(1)),
    cellAreaSqM: Number(cellAreaSqM.toFixed(1)),
  };
}

/**
 * Computes planar area in square meters for a GeoJSON Polygon or MultiPolygon using
 * local equirectangular projection around the polygon latitude.
 */
export function polygonAreaSqM(geometry) {
  if (!geometry || !geometry.coordinates) return 0;
  if (geometry.type === 'Polygon') {
    return singlePolygonAreaSqM(geometry.coordinates);
  }
  if (geometry.type === 'MultiPolygon') {
    let total = 0;
    for (const poly of geometry.coordinates) {
      total += singlePolygonAreaSqM(poly);
    }
    return total;
  }
  return 0;
}

function pointInRing(point, ring) {
  if (!Array.isArray(ring) || ring.length < 3) return false;
  const [px, py] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersects = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-15) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInSinglePolygon(point, rings) {
  if (!Array.isArray(rings) || rings.length === 0) return false;
  if (!pointInRing(point, rings[0])) return false;
  for (let h = 1; h < rings.length; h++) {
    if (pointInRing(point, rings[h])) return false;
  }
  return true;
}

export function pointInPolygon(point, geometry) {
  if (!point || !geometry || !geometry.coordinates) return false;
  if (geometry.type === 'Polygon') {
    return pointInSinglePolygon(point, geometry.coordinates);
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((poly) => pointInSinglePolygon(point, poly));
  }
  return false;
}

/**
 * Samples points along a coordinate array roughly every `stepM` meters (capped at `maxSamples`).
 */
export function sampleLineString(coords, stepM = 40, maxSamples = 60) {
  if (!Array.isArray(coords) || coords.length === 0) return [];
  if (coords.length === 1) return [coords[0]];

  const segLengths = [];
  let totalLen = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const len = haversineDistanceM(coords[i], coords[i + 1]);
    segLengths.push(len);
    totalLen += len;
  }

  if (totalLen === 0) return [coords[0]];

  const numIntervals = Math.max(1, Math.min(maxSamples - 1, Math.ceil(totalLen / Math.max(5, stepM))));
  const samples = [];

  for (let s = 0; s <= numIntervals; s++) {
    const targetDist = (totalLen * s) / numIntervals;
    let accum = 0;
    let placed = false;
    for (let i = 0; i < segLengths.length; i++) {
      const segLen = segLengths[i];
      if (accum + segLen >= targetDist || i === segLengths.length - 1) {
        const frac = segLen > 0 ? Math.min(1, Math.max(0, (targetDist - accum) / segLen)) : 0;
        samples.push([
          coords[i][0] + (coords[i + 1][0] - coords[i][0]) * frac,
          coords[i][1] + (coords[i + 1][1] - coords[i][1]) * frac,
        ]);
        placed = true;
        break;
      }
      accum += segLen;
    }
    if (!placed) samples.push(coords[coords.length - 1]);
  }

  return samples;
}

/**
 * Minimum distance in meters from `point` [lng, lat] to a polyline coordinate array.
 */
export function minDistanceToLineM(point, coords) {
  if (!point || !Array.isArray(coords) || coords.length === 0) return Infinity;
  if (coords.length === 1) return haversineDistanceM(point, coords[0]);

  const [pxLng, pxLat] = point;
  const cosLat = Math.cos(pxLat * DEG_TO_RAD);
  let bestDist = Infinity;

  for (let i = 0; i < coords.length - 1; i++) {
    const [aLng, aLat] = coords[i];
    const [bLng, bLat] = coords[i + 1];
    const ax = (aLng - pxLng) * METERS_PER_DEG_LAT * cosLat;
    const ay = (aLat - pxLat) * METERS_PER_DEG_LAT;
    const bx = (bLng - pxLng) * METERS_PER_DEG_LAT * cosLat;
    const by = (bLat - pxLat) * METERS_PER_DEG_LAT;
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq)) : 0;
    const projX = ax + t * dx;
    const projY = ay + t * dy;
    const d = Math.hypot(projX, projY);
    if (d < bestDist) bestDist = d;
  }

  return bestDist;
}

export function minDistanceToGeometryM(point, geometry) {
  if (!geometry || !geometry.coordinates) return Infinity;
  if (geometry.type === 'LineString') {
    return minDistanceToLineM(point, geometry.coordinates);
  }
  if (geometry.type === 'MultiLineString') {
    let best = Infinity;
    for (const line of geometry.coordinates) {
      const d = minDistanceToLineM(point, line);
      if (d < best) best = d;
    }
    return best;
  }
  return Infinity;
}

export function getPolygonCentroid(geometry) {
  if (!geometry || !geometry.coordinates) return null;
  const ring =
    geometry.type === 'Polygon'
      ? geometry.coordinates[0]
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates[0]?.[0]
        : null;
  if (!Array.isArray(ring) || ring.length === 0) return null;
  let sumLng = 0;
  let sumLat = 0;
  for (let i = 0; i < ring.length; i++) {
    sumLng += ring[i][0];
    sumLat += ring[i][1];
  }
  return [sumLng / ring.length, sumLat / ring.length];
}
