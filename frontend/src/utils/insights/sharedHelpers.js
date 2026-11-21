import { classifyThreeTierBuildingRisk } from '../geo';
import { lookupDepthAtCoord } from '../cityGridSimulation';
import { fetchCityRainSamples, rainfallNearPoint } from '../../services/liveRainfall';
import { isWithinBengaluruBounds } from './geometry';

/**
 * Classifies modelled water depth (m) using the repository's existing thresholds:
 * <0.30m NONE, 0.30-0.59m MODERATE, 0.60-0.79m HIGH, >=0.80m CRITICAL.
 */
export function classifyExposureTier(depthM) {
  return classifyThreeTierBuildingRisk(depthM);
}

/**
 * Samples terrain elevation (m above datum) using an optional DEM sampler or Mapbox map instance.
 */
export function sampleElevationAtPoint(lng, lat, { map = null, demSampler = null } = {}) {
  if (typeof demSampler === 'function') {
    const val = demSampler(lng, lat);
    if (typeof val === 'number' && Number.isFinite(val)) {
      return { valueM: Number(val.toFixed(2)), source: 'Mapbox Terrain-DEM v1' };
    }
  }
  if (map && typeof map.queryTerrainElevation === 'function') {
    const val = map.queryTerrainElevation([lng, lat], { exaggerated: false });
    if (typeof val === 'number' && Number.isFinite(val)) {
      return { valueM: Number(val.toFixed(2)), source: 'Mapbox Terrain-DEM v1' };
    }
  }
  return { valueM: null, source: 'Unavailable' };
}

/**
 * Reads modelled water depth (m) at [lng, lat] from the 1024x960 city depth grid,
 * returning null when the grid is unavailable or coordinates fall outside Bengaluru bounds.
 */
export function getCityDepthAtPoint(depthGrid, lng, lat) {
  if (!depthGrid || !isWithinBengaluruBounds(lng, lat)) {
    return null;
  }
  const d = lookupDepthAtCoord(depthGrid, lng, lat);
  return typeof d === 'number' && Number.isFinite(d) ? Number(d.toFixed(3)) : null;
}

/**
 * Fetches live rainfall samples across the Open-Meteo 3x3 Bengaluru lattice and records fetch time.
 */
export async function fetchLiveRainfallSnapshot() {
  const samples = await fetchCityRainSamples().catch(() => []);
  const hasSamples = Array.isArray(samples) && samples.length > 0;
  return {
    samples: hasSamples ? samples : [],
    fetchedAt: hasSamples ? Date.now() : null,
    unit: 'mm/hr',
    source: 'Open-Meteo (3x3 Bengaluru lattice)',
  };
}

/**
 * Computes interpolated live rainfall rate (mm/hr) at [lng, lat] from a fetched snapshot.
 */
export function getRainfallAtPoint(snapshot, lng, lat) {
  if (!snapshot || !Array.isArray(snapshot.samples) || snapshot.samples.length === 0) {
    return {
      valueMmHr: null,
      unit: 'mm/hr',
      fetchedAt: snapshot?.fetchedAt ?? null,
      source: 'Open-Meteo (unavailable)',
    };
  }
  const val = rainfallNearPoint(snapshot.samples, lng, lat);
  return {
    valueMmHr: typeof val === 'number' && Number.isFinite(val) ? Number(val.toFixed(2)) : null,
    unit: 'mm/hr',
    fetchedAt: snapshot.fetchedAt ?? null,
    source: snapshot.source || 'Open-Meteo (3x3 Bengaluru lattice)',
  };
}
