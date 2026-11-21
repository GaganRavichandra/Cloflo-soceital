import {
  RWH_MATERIALS,
  RWH_ROOF_SQM_PER_OCCUPANT,
  RWH_NON_POTABLE_LPCD,
  RWH_SUMP_EVENT_MULTIPLIER,
} from '../../config/rwhEngineConfig';
import { getPolygonCentroid, polygonAreaSqM } from './geometry';

export function deriveZoningLabel(coveragePct) {
  const pct = Number(coveragePct) || 0;
  if (pct < 25) return 'Suburban';
  if (pct < 55) return 'Residential';
  return 'Commercial';
}

function hashGeometryFallback(geometry) {
  const ring =
    geometry?.type === 'Polygon'
      ? geometry.coordinates?.[0]
      : geometry?.type === 'MultiPolygon'
        ? geometry.coordinates?.[0]?.[0]
        : null;
  if (!Array.isArray(ring) || ring.length === 0) return 'empty';
  const first = ring[0];
  const mid = ring[Math.floor(ring.length / 2)];
  return `g_${ring.length}_${first[0].toFixed(5)},${first[1].toFixed(5)}_${mid[0].toFixed(5)},${mid[1].toFixed(5)}`;
}

/**
 * Deduplicates building footprints split across vector tiles (by feature id, else geometry hash),
 * enforces centroid strictly inside `bounds`, and sums footprint areas in m^2.
 */
export function aggregateBlockFootprints(features = [], bounds) {
  if (!Array.isArray(features) || !bounds) {
    return { buildingCount: 0, totalRoofAreaSqM: 0, countedFeatures: [] };
  }

  const seenKeys = new Set();
  const countedFeatures = [];
  let sumArea = 0;

  for (let i = 0; i < features.length; i++) {
    const feat = features[i];
    if (!feat?.geometry) continue;
    const centroid = getPolygonCentroid(feat.geometry);
    if (!centroid) continue;
    const [cLng, cLat] = centroid;

    if (
      cLng < bounds.minLng ||
      cLng > bounds.maxLng ||
      cLat < bounds.minLat ||
      cLat > bounds.maxLat
    ) {
      continue;
    }

    const dedupKey =
      feat.id != null ? `id_${feat.id}` : hashGeometryFallback(feat.geometry);
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    const area = polygonAreaSqM(feat.geometry);
    if (!Number.isFinite(area) || area <= 0) continue;

    sumArea += area;
    countedFeatures.push({
      type: 'Feature',
      properties: {
        areaSqM: Number(area.toFixed(1)),
      },
      geometry: feat.geometry,
    });
  }

  return {
    buildingCount: countedFeatures.length,
    totalRoofAreaSqM: Math.round(sumArea),
    countedFeatures,
  };
}

/**
 * Computes Area-Specific Rainwater Harvesting (RWH) Engine outputs:
 *   Harvestable_Volume (L) = P (mm) * A (m^2) * C * efficiency
 * Preserves the material runoff coefficients (0.85 / 0.90 / 0.75) and 90% filter efficiency.
 */
export function computeRwhEngineResult({
  blockAreaSqM = 1000000,
  roofAreaSqM = 0,
  precipMm = 50,
  materialId = 'rcc',
}) {
  const material = RWH_MATERIALS.find((m) => m.id === materialId) || RWH_MATERIALS[0];
  const safeBlockArea = Math.max(1, Number(blockAreaSqM) || 1000000);
  const safeRoofArea = Math.max(0, Number(roofAreaSqM) || 0);
  const safePrecip = Math.max(0, Number(precipMm) || 0);

  const volumeLiters = Math.round(
    safePrecip * safeRoofArea * material.c * material.efficiency
  );
  const volumeKL = Number((volumeLiters / 1000).toFixed(2));
  const coveragePct = Number(((safeRoofArea / safeBlockArea) * 100).toFixed(1));
  const zoningLabel = deriveZoningLabel(coveragePct);

  const estimatedOccupants =
    safeRoofArea > 0 ? Math.max(1, Math.round(safeRoofArea / RWH_ROOF_SQM_PER_OCCUPANT)) : 0;
  const nonPotableSupplyDays =
    estimatedOccupants > 0
      ? Math.round(volumeLiters / (estimatedOccupants * RWH_NON_POTABLE_LPCD))
      : 0;
  const recommendedSumpLiters = Math.round(volumeLiters * RWH_SUMP_EVENT_MULTIPLIER);

  return {
    material,
    roofAreaSqM: Math.round(safeRoofArea),
    precipMm: safePrecip,
    coveragePct,
    zoningLabel,
    volumeLiters,
    volumeKL,
    estimatedOccupants,
    nonPotableSupplyDays,
    recommendedSumpLiters,
  };
}
