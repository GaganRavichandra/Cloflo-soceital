import {
  MAX_BLOCK_HOTSPOTS,
  ROAD_SAMPLE_STEP_M,
  MAX_ROAD_SAMPLES_PER_EDGE,
  SURROUNDING_ELEV_RADIUS_M,
} from '../../config/insightsConfig';
import { MODERATE_DEPTH_M } from '../cityGridSimulation';
import {
  classifyThreeTierBuildingRisk,
  lookupBlockCellDepth,
  calculateDistanceKm,
} from '../geo';
import {
  haversineDistanceM,
  sampleLineString,
  getPolygonCentroid,
  computeBlockAreaMetrics,
} from './geometry';
import { analyseLocation } from './locationRisk';
import { filterFacilitiesInBounds } from './essentialServices';

/**
 * Shared Mapbox vector-tile building query across SIMULATE, Block analysis, and HARVEST.
 * Combines rendered features from 3d-buildings/building layers with composite building
 * source features so partially pitched or edge tiles are captured consistently.
 */
export function queryBlockBuildingFeatures(map) {
  if (!map) return [];
  const queryLayers = [];
  if (map.getLayer?.('3d-buildings')) queryLayers.push('3d-buildings');
  if (map.getLayer?.('building')) queryLayers.push('building');

  let rawFeatures = [];
  if (queryLayers.length > 0 && typeof map.queryRenderedFeatures === 'function') {
    try {
      const rendered = map.queryRenderedFeatures({ layers: queryLayers });
      if (Array.isArray(rendered)) rawFeatures = rawFeatures.concat(rendered);
    } catch {
      // ignore if tiles not ready
    }
  }

  if (map.getSource?.('composite') && typeof map.querySourceFeatures === 'function') {
    try {
      const srcFeatures = map.querySourceFeatures('composite', { sourceLayer: 'building' });
      if (Array.isArray(srcFeatures)) rawFeatures = rawFeatures.concat(srcFeatures);
    } catch {
      // ignore if source not ready
    }
  }

  return rawFeatures;
}

/**
 * Extracts deduplicated Mapbox vector-tile building features whose centroid sits inside `bounds`
 * (using the exact same sources & deduplication key strategy as syncBlockBuildings3Tier in Map3D.jsx).
 */
export function extractUniqueBlockBuildings(map, bounds) {
  if (!map || !bounds) return { features: [], splitIdsCount: 0 };

  const rawFeatures = queryBlockBuildingFeatures(map);

  const seenKeys = new Set();
  const splitKeys = new Set();
  const features = [];

  for (let i = 0; i < rawFeatures.length; i++) {
    const feat = rawFeatures[i];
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

    const key =
      feat.id != null ? `id_${feat.id}` : `${cLng.toFixed(5)},${cLat.toFixed(5)}`;
    if (seenKeys.has(key)) {
      splitKeys.add(key);
      continue;
    }
    seenKeys.add(key);
    features.push(feat);
  }

  return { features, splitIdsCount: splitKeys.size };
}

function isPointInBounds(lng, lat, bounds) {
  return (
    lng >= bounds.minLng &&
    lng <= bounds.maxLng &&
    lat >= bounds.minLat &&
    lat <= bounds.maxLat
  );
}

/**
 * Determines which hour index Execute Run/Update should immediately render:
 * - If requestedHour > 0 (user explicitly scrubbed or is updating at a chosen hour), stay at requestedHour.
 * - If requestedHour === 0 (freshly selected block or Reset), jump to 24h peak hour when any cell
 *   floods (> 0 m) so water and 3-tier severity colours reflect the current slider values immediately.
 */
export function resolveRunTargetHour(series, requestedHour = 0) {
  const hours = series?.hours;
  if (!Array.isArray(hours) || hours.length === 0) return 0;
  const maxIdx = hours.length - 1;
  const clampedReq = Math.max(0, Math.min(maxIdx, Number(requestedHour) || 0));
  if (clampedReq > 0) return clampedReq;

  let peakDepth = 0;
  let peakHour = 0;
  for (let h = 0; h < hours.length; h++) {
    const cells = hours[h]?.cells || [];
    for (let i = 0; i < cells.length; i++) {
      const d = Number(cells[i]?.depth_meters ?? cells[i]?.depth_m) || 0;
      if (d > peakDepth) {
        peakDepth = d;
        peakHour = h;
      }
    }
  }
  return peakDepth > 0 ? peakHour : 0;
}

/**
 * Computes run-level (hour-invariant) block context ONCE per simulation Run:
 * 24h peak depth/hour, deduplicated building centroids, sampled arterial road segments,
 * facilities in bounds, and top-3 hotspot explanations (including BBMP + SWD distances).
 */
export function computeBlockRunContext({
  series,
  buildingFeatures = [],
  roadEdges = [],
  facilities = [],
  facilitiesError = null,
  facilitiesCachedAt = null,
  sampleElevation,
  rainfallSnapshot = null,
  floodLocations = [],
  stormDrains = [],
}) {
  if (!series?.bounds || !Array.isArray(series.hours) || series.hours.length === 0) {
    return null;
  }

  const bounds = series.bounds;
  const baseCells = series.hours[0]?.cells || [];
  const blockMetrics = computeBlockAreaMetrics(bounds, series.gridSize || 16);
  const blockAreaSqKm = blockMetrics.areaSqKm;
  const cellAreaSqKm =
    baseCells.length > 0 ? (blockMetrics.areaSqM / 1e6) / baseCells.length : 0;

  // Peak depth & hour across ALL hourly simulation states (geo.js writes `depth_meters`)
  let peakDepth24hM = 0;
  let peakHour24h = 0;
  const cellPeakDepths = new Float64Array(baseCells.length);
  for (let h = 0; h < series.hours.length; h++) {
    const hCells = series.hours[h]?.cells || [];
    for (let i = 0; i < hCells.length; i++) {
      const d = Number(hCells[i]?.depth_meters ?? hCells[i]?.depth_m) || 0;
      if (d > cellPeakDepths[i]) cellPeakDepths[i] = d;
      if (d > peakDepth24hM) {
        peakDepth24hM = d;
        peakHour24h = h;
      }
    }
  }

  // Extract & deduplicate building centroids once per Run (matches Map3D syncBlockBuildings3Tier)
  const buildingEntries = [];
  const seenBld = new Set();
  for (let i = 0; i < buildingFeatures.length; i++) {
    const feat = buildingFeatures[i];
    if (!feat?.geometry) continue;
    const centroid = getPolygonCentroid(feat.geometry);
    if (!centroid) continue;
    const [cLng, cLat] = centroid;
    if (!isPointInBounds(cLng, cLat, bounds)) continue;

    const key =
      feat.id != null ? `id_${feat.id}` : `${cLng.toFixed(5)},${cLat.toFixed(5)}`;
    if (seenBld.has(key)) continue;
    seenBld.add(key);
    buildingEntries.push({ key, cLng, cLat });
  }

  // Pre-sample arterial road segments intersecting bounds once per Run
  const roadEntries = [];
  for (let i = 0; i < roadEdges.length; i++) {
    const edge = roadEdges[i];
    const coords = edge?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;

    const samples = sampleLineString(coords, ROAD_SAMPLE_STEP_M, MAX_ROAD_SAMPLES_PER_EDGE);
    const insideSamples = [];
    for (let s = 0; s < samples.length; s++) {
      if (isPointInBounds(samples[s][0], samples[s][1], bounds)) {
        insideSamples.push(samples[s]);
      }
    }
    if (insideSamples.length === 0) continue;

    let edgeLengthKm = Number(edge.distanceKm);
    if (!Number.isFinite(edgeLengthKm) || edgeLengthKm <= 0) {
      edgeLengthKm = 0;
      for (let p = 0; p < coords.length - 1; p++) {
        edgeLengthKm += calculateDistanceKm(coords[p], coords[p + 1]);
      }
    }

    roadEntries.push({
      id: edge.id || `road_${i}`,
      name: edge.name || 'Unnamed arterial segment',
      coordinates: coords,
      edgeLengthKm,
      totalSamples: samples.length,
      insideSamples,
    });
  }

  // Filter essential services inside block once per Run
  const facilitiesInBlock = filterFacilitiesInBounds(facilities, bounds);

  // Top-3 24h peak hotspots (>= 0.30 m) + full location risk context computed ONCE per Run
  const rankedCells = baseCells
    .map((cell, idx) => ({ cell, idx, peakDepthM: cellPeakDepths[idx] }))
    .filter((item) => item.cell && item.peakDepthM >= MODERATE_DEPTH_M)
    .sort((a, b) => {
      if (b.peakDepthM !== a.peakDepthM) return b.peakDepthM - a.peakDepthM;
      if ((a.cell.row ?? 0) !== (b.cell.row ?? 0)) return (a.cell.row ?? 0) - (b.cell.row ?? 0);
      return (a.cell.col ?? 0) - (b.cell.col ?? 0);
    });

  const selectedHotspots = [];
  for (let i = 0; i < rankedCells.length && selectedHotspots.length < MAX_BLOCK_HOTSPOTS; i++) {
    const item = rankedCells[i];
    const tooClose = selectedHotspots.some(
      (s) => haversineDistanceM([s.cell.lng, s.cell.lat], [item.cell.lng, item.cell.lat]) < 120
    );
    if (tooClose) continue;
    selectedHotspots.push(item);
  }

  const peakHourState = series.hours[peakHour24h] || series.hours[0];
  const hotspotBases = selectedHotspots.map(({ cell, idx, peakDepthM }) => {
    const explanation = analyseLocation(cell.lat, cell.lng, {
      sampleElevation: sampleElevation
        ? sampleElevation
        : (xLng, xLat) => {
            const matched = baseCells.find(
              (c) => haversineDistanceM([c.lng, c.lat], [xLng, xLat]) < 45
            );
            return matched
              ? { valueM: matched.elevation_m, source: 'Block simulation DEM grid' }
              : { valueM: null, source: 'Unavailable' };
          },
      rainfallSnapshot,
      cityDepthGrid: null,
      simulateBlockState: {
        hour: peakHour24h,
        bounds,
        hourState: peakHourState,
      },
      floodLocations,
      stormDrains,
    });

    return {
      cellIdx: idx,
      row: cell.row,
      col: cell.col,
      lng: cell.lng,
      lat: cell.lat,
      peakDepthM: Number(peakDepthM.toFixed(2)),
      elevationM: cell.elevation_m,
      deltaZM: explanation?.elevation?.deltaZM ?? null,
      surroundingRadiusM: SURROUNDING_ELEV_RADIUS_M,
      nearbyFloodLocation:
        explanation?.nearby?.floodLocation &&
        explanation.nearby.floodLocation.distanceM <= explanation.nearby.floodLocationRadiusM
          ? explanation.nearby.floodLocation
          : null,
      nearbyStormDrain:
        explanation?.nearby?.stormDrain &&
        explanation.nearby.stormDrain.distanceM <= explanation.nearby.stormDrainRadiusM
          ? explanation.nearby.stormDrain
          : null,
      mainFactors: explanation?.mainFactors || [],
    };
  });

  return {
    series,
    bounds,
    blockAreaSqKm,
    cellAreaSqKm,
    peakDepth24hM: Number(peakDepth24hM.toFixed(2)),
    peakHour24h,
    buildingEntries,
    roadEntries,
    roadGraphEdgeCountInRepo: roadEdges.length,
    facilitiesInBlock,
    facilitiesError,
    facilitiesCachedAt,
    hotspotBases,
  };
}

/**
 * Fast per-hour Impact evaluation using precomputed `computeBlockRunContext` output.
 * Executes in O(cells + buildings + roadSamples) with zero spatial dataset re-scans.
 */
export function computeBlockHourImpact(runContext, hourIndex = 0) {
  if (!runContext?.series?.hours || runContext.series.hours.length === 0) {
    return null;
  }

  const {
    series,
    blockAreaSqKm,
    cellAreaSqKm,
    peakDepth24hM,
    peakHour24h,
    buildingEntries,
    roadEntries,
    roadGraphEdgeCountInRepo,
    facilitiesInBlock,
    facilitiesError,
    facilitiesCachedAt,
    hotspotBases,
  } = runContext;

  const clampedHr = Math.max(0, Math.min(series.hours.length - 1, Number(hourIndex) || 0));
  const hourState = series.hours[clampedHr];
  const cells = hourState?.cells || [];

  // Active hour-t flooded area and tier shares
  let maxDepthHourM = 0;
  const tierCellCounts = { MODERATE: 0, HIGH: 0, CRITICAL: 0 };
  for (let i = 0; i < cells.length; i++) {
    const d = Number(cells[i]?.depth_meters ?? cells[i]?.depth_m) || 0;
    if (d > maxDepthHourM) maxDepthHourM = d;
    const { tier } = classifyThreeTierBuildingRisk(d);
    if (tier === 'MODERATE') tierCellCounts.MODERATE++;
    else if (tier === 'HIGH') tierCellCounts.HIGH++;
    else if (tier === 'CRITICAL') tierCellCounts.CRITICAL++;
  }

  const floodedCellsCount =
    tierCellCounts.MODERATE + tierCellCounts.HIGH + tierCellCounts.CRITICAL;
  const floodedAreaSqKm = floodedCellsCount * cellAreaSqKm;
  const floodedSharePct =
    blockAreaSqKm > 0 ? Math.min(100, (floodedAreaSqKm / blockAreaSqKm) * 100) : 0;

  const tierDistribution = {
    MODERATE: {
      cells: tierCellCounts.MODERATE,
      areaSqKm: Number((tierCellCounts.MODERATE * cellAreaSqKm).toFixed(4)),
      sharePct:
        floodedCellsCount > 0
          ? Number(((tierCellCounts.MODERATE / floodedCellsCount) * 100).toFixed(1))
          : 0,
    },
    HIGH: {
      cells: tierCellCounts.HIGH,
      areaSqKm: Number((tierCellCounts.HIGH * cellAreaSqKm).toFixed(4)),
      sharePct:
        floodedCellsCount > 0
          ? Number(((tierCellCounts.HIGH / floodedCellsCount) * 100).toFixed(1))
          : 0,
    },
    CRITICAL: {
      cells: tierCellCounts.CRITICAL,
      areaSqKm: Number((tierCellCounts.CRITICAL * cellAreaSqKm).toFixed(4)),
      sharePct:
        floodedCellsCount > 0
          ? Number(((tierCellCounts.CRITICAL / floodedCellsCount) * 100).toFixed(1))
          : 0,
    },
  };

  // Exposed buildings at hour t (matches Map3D syncBlockBuildings3Tier)
  const buildingTierCounts = { MODERATE: 0, HIGH: 0, CRITICAL: 0 };
  for (let i = 0; i < buildingEntries.length; i++) {
    const { cLng, cLat } = buildingEntries[i];
    const d = lookupBlockCellDepth(hourState, cLng, cLat);
    const { tier } = classifyThreeTierBuildingRisk(d);
    if (tier === 'MODERATE') buildingTierCounts.MODERATE++;
    else if (tier === 'HIGH') buildingTierCounts.HIGH++;
    else if (tier === 'CRITICAL') buildingTierCounts.CRITICAL++;
  }

  const exposedBuildingsTotal =
    buildingTierCounts.MODERATE + buildingTierCounts.HIGH + buildingTierCounts.CRITICAL;

  // Affected road segments at hour t using pre-sampled points
  let affectedSegmentsCount = 0;
  let affectedLengthKm = 0;
  const affectedRoadFeatures = [];

  for (let i = 0; i < roadEntries.length; i++) {
    const entry = roadEntries[i];
    let wetInsideCount = 0;
    let maxRoadDepthM = 0;
    for (let s = 0; s < entry.insideSamples.length; s++) {
      const [sLng, sLat] = entry.insideSamples[s];
      const d = lookupBlockCellDepth(hourState, sLng, sLat);
      if (d > maxRoadDepthM) maxRoadDepthM = d;
      if (d >= MODERATE_DEPTH_M) wetInsideCount++;
    }

    if (wetInsideCount > 0) {
      const fJ = wetInsideCount / entry.totalSamples;
      affectedSegmentsCount++;
      affectedLengthKm += entry.edgeLengthKm * fJ;
      affectedRoadFeatures.push({
        type: 'Feature',
        properties: {
          id: entry.id,
          name: entry.name,
          color: maxRoadDepthM >= 0.8 ? '#EF4444' : '#F97316',
        },
        geometry: {
          type: 'LineString',
          coordinates:
            entry.insideSamples.length >= 2 ? entry.insideSamples : entry.coordinates,
        },
      });
    }
  }

  // Essential services at hour t
  const servicesInBlock = facilitiesInBlock.map((svc) => {
    const d = lookupBlockCellDepth(hourState, svc.coordinates[0], svc.coordinates[1]);
    return {
      ...svc,
      depthM: Number(d.toFixed(2)),
      tier: classifyThreeTierBuildingRisk(d),
    };
  });

  // Update active hour depth on precomputed hotspot bases
  const hotspots = hotspotBases.map((hp) => {
    const hCell = cells[hp.cellIdx];
    const hourDepthM =
      hCell != null
        ? Number(hCell.depth_meters ?? hCell.depth_m) || 0
        : lookupBlockCellDepth(hourState, hp.lng, hp.lat);
    return {
      row: hp.row,
      col: hp.col,
      lng: hp.lng,
      lat: hp.lat,
      hourDepthM: Number(hourDepthM.toFixed(2)),
      peakDepthM: hp.peakDepthM,
      elevationM: hp.elevationM,
      deltaZM: hp.deltaZM,
      surroundingRadiusM: hp.surroundingRadiusM,
      nearbyFloodLocation: hp.nearbyFloodLocation,
      nearbyStormDrain: hp.nearbyStormDrain,
      mainFactors: hp.mainFactors,
    };
  });

  return {
    hourIndex: clampedHr,
    blockAreaSqKm: Number(blockAreaSqKm.toFixed(2)),
    floodedAreaSqKm: Number(floodedAreaSqKm.toFixed(3)),
    floodedSharePct: Number(floodedSharePct.toFixed(1)),
    maxDepthHourM: Number(maxDepthHourM.toFixed(2)),
    peakDepth24hM,
    peakHour24h,
    tierDistribution,
    buildings: {
      totalInLoadedTiles: buildingEntries.length,
      exposedTotal: exposedBuildingsTotal,
      tiers: buildingTierCounts,
    },
    roads: {
      affectedSegmentsCount,
      affectedLengthKm: Number(affectedLengthKm.toFixed(2)),
      roadGraphEdgeCountInRepo,
      geoJSON: {
        type: 'FeatureCollection',
        features: affectedRoadFeatures,
      },
    },
    services: {
      items: servicesInBlock,
      error: facilitiesError,
      cachedAt: facilitiesCachedAt,
      attribution: '© OpenStreetMap contributors',
    },
    hotspots,
  };
}

/**
 * Computes comprehensive hour-t Impact + 24h peak + road fraction + buildings + services + hotspot explanations
 * strictly inside the selected SIMULATE 1 km x 1 km block.
 */
export function computeBlockImpact(params) {
  const runContext = computeBlockRunContext(params || {});
  if (!runContext) return null;
  return computeBlockHourImpact(runContext, params?.hourIndex ?? 0);
}

/**
 * Builds the transparent Evidence ("Data used") summary and historical BBMP cross-check
 * (never an accuracy score) for a run SIMULATE block.
 */
export function computeBlockEvidence({
  series,
  isRealDem = false,
  rainfallSnapshot = null,
  hourlyForecastUsed = false,
  floodLocations = [],
  stormDrains = [],
}) {
  if (!series?.bounds || !Array.isArray(series.hours) || series.hours.length === 0) {
    return null;
  }

  const bounds = series.bounds;
  const blockMetrics = computeBlockAreaMetrics(bounds, series.gridSize || 16);
  const midLat = (bounds.minLat + bounds.maxLat) / 2;
  const midLng = (bounds.minLng + bounds.maxLng) / 2;
  const cellWidthM = blockMetrics.cellWidthM;
  const cellHeightM = blockMetrics.cellHeightM;

  // Nearest Open-Meteo lattice point to block center (for transparency only — block rainfall comes from slider)
  let nearestLattice = null;
  if (Array.isArray(rainfallSnapshot?.samples) && rainfallSnapshot.samples.length > 0) {
    for (const s of rainfallSnapshot.samples) {
      const d = haversineDistanceM([midLng, midLat], [s.lng, s.lat]);
      if (!nearestLattice || d < nearestLattice.distanceM) {
        nearestLattice = {
          lng: s.lng,
          lat: s.lat,
          precipitationMmHr: s.precipitationMmHr,
          distanceM: Math.round(d),
        };
      }
    }
  }

  // Recorded trunk SWD corridors intersecting block bounds
  let drainsCount = 0;
  let drainsApproxLengthM = 0;
  for (let i = 0; i < stormDrains.length; i++) {
    const f = stormDrains[i];
    const hierarchy = f?.properties?.hierarchy;
    if (hierarchy !== 'PRIMARY' && hierarchy !== 'SECONDARY') continue;
    const lines =
      f.geometry?.type === 'LineString'
        ? [f.geometry.coordinates]
        : f.geometry?.type === 'MultiLineString'
          ? f.geometry.coordinates
          : [];

    let touchesBlock = false;
    let inBlockMeters = 0;
    for (const line of lines) {
      for (let p = 0; p < line.length - 1; p++) {
        const a = line[p];
        const b = line[p + 1];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (
          isPointInBounds(a[0], a[1], bounds) ||
          isPointInBounds(b[0], b[1], bounds) ||
          isPointInBounds(mid[0], mid[1], bounds)
        ) {
          touchesBlock = true;
          inBlockMeters += haversineDistanceM(a, b);
        }
      }
    }
    if (touchesBlock) {
      drainsCount++;
      drainsApproxLengthM += inBlockMeters;
    }
  }

  // BBMP flood-prone locations inside this block + peak modelled depth at each location
  const bbmpLocations = [];
  for (let i = 0; i < floodLocations.length; i++) {
    const f = floodLocations[i];
    const coords = f?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;
    if (!isPointInBounds(coords[0], coords[1], bounds)) continue;

    let peakM = 0;
    for (let h = 0; h < series.hours.length; h++) {
      const d = lookupBlockCellDepth(series.hours[h], coords[0], coords[1]);
      if (d > peakM) peakM = d;
    }

    bbmpLocations.push({
      name: f.properties?.name || f.properties?.Name || 'BBMP flood-prone location',
      coordinates: coords,
      peakDepthM: Number(peakM.toFixed(2)),
      meetsModerateThreshold: peakM >= MODERATE_DEPTH_M,
    });
  }

  bbmpLocations.sort((a, b) => b.peakDepthM - a.peakDepthM);
  const matchedCount = bbmpLocations.filter((l) => l.meetsModerateThreshold).length;
  const totalBbmp = bbmpLocations.length;

  const crossCheckText =
    totalBbmp > 0
      ? `${matchedCount} of ${totalBbmp} BBMP-listed flood-prone locations in this block show modelled peak depth at or above 0.30 m.`
      : 'There is no BBMP-listed flood-prone location recorded inside this block to compare with.';

  return {
    inputs: {
      rainfallMmHr: series.peakRainfallMmHr,
      cloggingPercent: series.cloggingPercent,
      rainfallSourceDescription: hourlyForecastUsed
        ? 'Peak Intensity slider scaled with Open-Meteo 24h hourly curve (see geo.js)'
        : 'User Peak Rainfall Intensity slider with synthetic 24h storm profile (not live Open-Meteo)',
      liveLatticeNote: nearestLattice
        ? `Nearest Open-Meteo lattice point (${nearestLattice.lat}°N, ${nearestLattice.lng}°E): ${nearestLattice.precipitationMmHr} mm/hr`
        : 'Live Open-Meteo lattice point not loaded',
      liveFetchedAt: rainfallSnapshot?.fetchedAt || null,
    },
    terrain: {
      source: isRealDem
        ? 'Mapbox Terrain-DEM v1'
        : 'Mapbox Terrain-DEM v1 (or synthetic ridge/valley fallback if DEM tile unloaded)',
      gridSize: `${series.gridSize || 16} x ${series.gridSize || 16}`,
      cellSizeLabel: `~${cellWidthM} m x ${cellHeightM} m`,
      minElevM: series.minElev,
      maxElevM: series.maxElev,
    },
    recordedData: {
      drainsCount,
      drainsTotalLengthKm: Number((drainsApproxLengthM / 1000).toFixed(2)),
      bbmpTotalInBlock: totalBbmp,
      bbmpPreview: bbmpLocations.slice(0, 5),
      bbmpExtraCount: Math.max(0, totalBbmp - 5),
    },
    crossCheck: {
      matchedCount,
      totalCount: totalBbmp,
      statement: crossCheckText,
      label:
        'Cross-check against historical flood-prone locations. Not an accuracy score and not validation against an observed event.',
    },
  };
}
