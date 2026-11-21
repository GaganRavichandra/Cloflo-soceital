import {
  BENGALURU_BOUNDS,
  SURROUNDING_ELEV_RADIUS_M,
  SURROUNDING_ELEV_SAMPLES,
  LOWER_THAN_SURROUNDINGS_DELTA_M,
  NEARBY_FLOOD_LOCATION_RADIUS_M,
  NEARBY_SWD_RADIUS_M,
} from '../../config/insightsConfig';
import { lookupBlockCellDepth } from '../geo';
import {
  isWithinBengaluruBounds,
  haversineDistanceM,
  generateRingCoordinates,
  minDistanceToGeometryM,
} from './geometry';
import {
  classifyExposureTier,
  getCityDepthAtPoint,
  getRainfallAtPoint,
} from './sharedHelpers';

/**
 * Pure Location Risk Explanation analysis for a clicked [lat, lng] inside Bengaluru bounds.
 */
export function analyseLocation(lat, lng, deps = {}) {
  if (!isWithinBengaluruBounds(lng, lat, BENGALURU_BOUNDS)) {
    return {
      inBounds: false,
      lat,
      lng,
      message: 'Outside the supported area',
      updatedAt: Date.now(),
    };
  }

  const {
    sampleElevation = () => ({ valueM: null, source: 'Unavailable' }),
    rainfallSnapshot = null,
    cityDepthGrid = null,
    cityGridStats = null,
    simulateBlockState = null,
    floodLocations = [],
    stormDrains = [],
  } = deps;

  // 1. Point elevation & surrounding ring relative elevation
  const centerElev = sampleElevation(lng, lat) || { valueM: null, source: 'Unavailable' };
  const ringPts = generateRingCoordinates(
    lng,
    lat,
    SURROUNDING_ELEV_RADIUS_M,
    SURROUNDING_ELEV_SAMPLES
  );
  const ringValues = [];
  for (const [rLng, rLat] of ringPts) {
    const res = sampleElevation(rLng, rLat);
    if (res && typeof res.valueM === 'number' && Number.isFinite(res.valueM)) {
      ringValues.push(res.valueM);
    }
  }

  const zLocationM = centerElev.valueM;
  const zSurroundingsM =
    ringValues.length > 0
      ? Number((ringValues.reduce((acc, v) => acc + v, 0) / ringValues.length).toFixed(2))
      : null;
  const deltaZM =
    zLocationM !== null && zSurroundingsM !== null
      ? Number((zLocationM - zSurroundingsM).toFixed(2))
      : null;

  // 2. Live rainfall at point
  const rainfall = getRainfallAtPoint(rainfallSnapshot, lng, lat);

  // 3. Modelled city-grid flood depth & exposure tier
  const modelledDepthM = getCityDepthAtPoint(cityDepthGrid, lng, lat);
  const exposureTier =
    modelledDepthM !== null ? classifyExposureTier(modelledDepthM) : null;

  // 4. Optional active SIMULATE block readout (read-only)
  let simulateReadout = null;
  const simBounds = simulateBlockState?.hourState?.bounds || simulateBlockState?.bounds;
  if (
    simulateBlockState?.hourState &&
    simBounds &&
    lng >= simBounds.minLng &&
    lng <= simBounds.maxLng &&
    lat >= simBounds.minLat &&
    lat <= simBounds.maxLat
  ) {
    const simDepthM = lookupBlockCellDepth(simulateBlockState.hourState, lng, lat);
    simulateReadout = {
      depthM: Number(simDepthM.toFixed(2)),
      hour: simulateBlockState.hour,
      tier: classifyExposureTier(simDepthM),
      label: `SIMULATE block run (Hour ${simulateBlockState.hour}h, read-only)`,
    };
  }

  // 5. Nearest listed BBMP flood-prone location
  let nearestFloodLoc = null;
  for (let i = 0; i < floodLocations.length; i++) {
    const f = floodLocations[i];
    const coords = f?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;
    const distM = haversineDistanceM([lng, lat], coords);
    if (!nearestFloodLoc || distM < nearestFloodLoc.distanceM) {
      nearestFloodLoc = {
        name: f.properties?.name || f.properties?.Name || 'Listed BBMP flood-prone location',
        ward: f.properties?.ward_name || null,
        distanceM: Math.round(distM),
      };
    }
  }

  // 6. Nearest trunk SWD corridor
  let nearestDrain = null;
  for (let i = 0; i < stormDrains.length; i++) {
    const f = stormDrains[i];
    const hierarchy = f?.properties?.hierarchy;
    if (hierarchy !== 'PRIMARY' && hierarchy !== 'SECONDARY') continue;
    const distM = minDistanceToGeometryM([lng, lat], f.geometry);
    if (!nearestDrain || distM < nearestDrain.distanceM) {
      nearestDrain = {
        id: f.properties?.id || `drain_${i}`,
        hierarchy,
        distanceM: Math.round(distM),
      };
    }
  }

  // 7. Rule-based main factors strictly from observed inputs
  const mainFactors = [];
  if (deltaZM !== null && deltaZM <= LOWER_THAN_SURROUNDINGS_DELTA_M) {
    mainFactors.push(
      `Location is ${Math.abs(deltaZM).toFixed(1)} m lower than the mean elevation within a ${SURROUNDING_ELEV_RADIUS_M} m radius (terrain context only, not proof of flooding).`
    );
  }
  if (modelledDepthM !== null && modelledDepthM >= 0.30) {
    mainFactors.push(
      `Modelled city-grid depth is ${modelledDepthM.toFixed(2)} m (${exposureTier.tier} exposure tier).`
    );
  }
  if (rainfall.valueMmHr !== null && rainfall.valueMmHr > 0) {
    mainFactors.push(
      `Active Open-Meteo rainfall rate interpolated near this location: ${rainfall.valueMmHr} ${rainfall.unit}.`
    );
  }
  if (nearestFloodLoc && nearestFloodLoc.distanceM <= NEARBY_FLOOD_LOCATION_RADIUS_M) {
    mainFactors.push(
      `Within ${NEARBY_FLOOD_LOCATION_RADIUS_M} m of listed BBMP flood-prone location "${nearestFloodLoc.name}" (${nearestFloodLoc.distanceM} m away).`
    );
  }
  if (nearestDrain && nearestDrain.distanceM <= NEARBY_SWD_RADIUS_M) {
    mainFactors.push(
      `Within ${NEARBY_SWD_RADIUS_M} m of a mapped ${nearestDrain.hierarchy.toLowerCase()} trunk stormwater drain (${nearestDrain.distanceM} m away).`
    );
  }

  if (mainFactors.length === 0) {
    mainFactors.push('No contributing factors were identified in the available data.');
  }

  return {
    inBounds: true,
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    elevation: {
      zLocationM,
      zSurroundingsM,
      deltaZM,
      radiusM: SURROUNDING_ELEV_RADIUS_M,
      samplesCount: ringValues.length,
      source: centerElev.source,
      caveat: 'Terrain context (a location lower than its surroundings) is not proof of flooding.',
    },
    rainfall,
    floodModel: {
      depthM: modelledDepthM,
      tier: exposureTier,
      gridStats: cityGridStats || null,
      caveat: 'Depth values are MODELLED estimates, not sensor measurements.',
    },
    simulateReadout,
    nearby: {
      floodLocation: nearestFloodLoc,
      floodLocationRadiusM: NEARBY_FLOOD_LOCATION_RADIUS_M,
      stormDrain: nearestDrain,
      stormDrainRadiusM: NEARBY_SWD_RADIUS_M,
    },
    mainFactors,
    sources: [
      centerElev.source === 'Unavailable' ? 'Terrain elevation (Not available)' : centerElev.source,
      rainfall.source,
      'City 1024x960 modelled depth grid',
      'BBMP Flood-Prone Locations (398 features)',
      'BBMP Trunk SWD Corridors (1,033 features)',
    ],
    updatedAt: rainfall.fetchedAt || Date.now(),
  };
}
