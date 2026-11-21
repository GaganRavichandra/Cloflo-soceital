import { BENGALURU_FLOOD_LOCATIONS } from '../data/bengaluruFloodLocations';
import { BENGALURU_STORM_DRAINS } from '../data/bengaluruStormDrains';

/**
 * High-Density Municipal Grid Constants for Bengaluru
 * Bounds: 77.46°E to 77.74°E (Δlng = 0.28° ≈ 30,375 m at 12.98°N)
 *         12.85°N to 13.11°N (Δlat = 0.26° ≈ 28,749 m)
 * Grid Dimensions: 1024 columns × 960 rows = 983,040 cells (~29.7 m × 29.9 m per cell)
 */
export const BENGALURU_GRID_BOUNDS = {
  minLng: 77.46,
  maxLng: 77.74,
  minLat: 12.85,
  maxLat: 13.11,
};

export const GRID_COLS = 1024;
export const GRID_ROWS = 960;
export const TOTAL_GRID_CELLS = GRID_COLS * GRID_ROWS; // 983,040

export const LNG_STEP =
  (BENGALURU_GRID_BOUNDS.maxLng - BENGALURU_GRID_BOUNDS.minLng) / (GRID_COLS - 1);
export const LAT_STEP =
  (BENGALURU_GRID_BOUNDS.maxLat - BENGALURU_GRID_BOUNDS.minLat) / (GRID_ROWS - 1);

export const SEVERE_DEPTH_M = 0.80;
export const MODERATE_DEPTH_M = 0.30;
export const DRY_THRESHOLD_M = 0.10;

export const BUILDING_COLORS = {
  RED: '#ef4444',
  YELLOW: '#eab308',
};

// Cached typed-array terrain & depression buffers across the 1024 × 960 grid (983,040 cells)
let cachedTerrainBuffers = null;

// Real Mapbox Terrain-DEM sampler (lng, lat) => meters. When set, the city grid is built from
// real elevation instead of the synthetic ridge/valley model.
let externalDemSampler = null;

export function setCityDemSampler(sampler) {
  externalDemSampler = typeof sampler === 'function' ? sampler : null;
  cachedTerrainBuffers = null;
}

export function isCityDemActive() {
  return externalDemSampler !== null;
}

/**
 * Builds and caches typed arrays across the 1024 × 960 (983,040-cell) Bengaluru grid:
 *  - elevations: Float32Array(983040)
 *  - depressionFactors: Float32Array(983040)
 *  - nearDrainMask: Uint8Array(983040) (1 = Primary drain corridor, 2 = Secondary drain corridor, 0 = upland)
 *
 * Optionally accepts a Mapbox DEM sampler function `(lng, lat) => elevationMeters | null`
 * to calibrate with Mapbox terrain-dem-v1 alongside our ingested BBMP flood & SWD datasets.
 */
export function getOrBuildElevationGrid(demSampler = null) {
  if (cachedTerrainBuffers && !demSampler) {
    return cachedTerrainBuffers;
  }

  const elevations = new Float32Array(TOTAL_GRID_CELLS);
  const depressionFactors = new Float32Array(TOTAL_GRID_CELLS);
  const floodPull = new Float32Array(TOTAL_GRID_CELLS);
  const nearDrainMask = new Uint8Array(TOTAL_GRID_CELLS);

  // 1. Stamp localized topographic depressions from 398 ingested Bengaluru flood locations
  const floodFeatures = BENGALURU_FLOOD_LOCATIONS?.features || [];
  for (let i = 0; i < floodFeatures.length; i++) {
    const coords = floodFeatures[i]?.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lng, lat] = coords;
    const colCenter = Math.round((lng - BENGALURU_GRID_BOUNDS.minLng) / LNG_STEP);
    const rowCenter = Math.round((lat - BENGALURU_GRID_BOUNDS.minLat) / LAT_STEP);
    const radiusCells = 8; // ~240m depression influence radius at 30m resolution

    const rStart = Math.max(0, rowCenter - radiusCells);
    const rEnd = Math.min(GRID_ROWS - 1, rowCenter + radiusCells);
    const cStart = Math.max(0, colCenter - radiusCells);
    const cEnd = Math.min(GRID_COLS - 1, colCenter + radiusCells);

    for (let r = rStart; r <= rEnd; r++) {
      const dr = r - rowCenter;
      const rowOffset = r * GRID_COLS;
      for (let c = cStart; c <= cEnd; c++) {
        const dc = c - colCenter;
        const distSq = dr * dr + dc * dc;
        if (distSq <= radiusCells * radiusCells) {
          const weight = 1 - Math.sqrt(distSq) / (radiusCells + 0.5);
          const idx = rowOffset + c;
          const pull = weight * 12.0;
          if (pull > floodPull[idx]) {
            floodPull[idx] = pull;
          }
        }
      }
    }
  }

  // 2. Stamp valley channels along ingested Primary (163) & Secondary (870) Stormwater Drains
  const drainFeatures = BENGALURU_STORM_DRAINS?.features || [];
  for (let i = 0; i < drainFeatures.length; i++) {
    const f = drainFeatures[i];
    const hierarchy = f?.properties?.hierarchy;
    if (hierarchy !== 'PRIMARY' && hierarchy !== 'SECONDARY') continue;

    const lineGroups =
      f.geometry.type === 'LineString'
        ? [f.geometry.coordinates]
        : f.geometry.type === 'MultiLineString'
        ? f.geometry.coordinates
        : [];

    const drainPullStrength = hierarchy === 'PRIMARY' ? 9.0 : 5.8;
    const drainRadius = hierarchy === 'PRIMARY' ? 5 : 3;
    const maskCode = hierarchy === 'PRIMARY' ? 1 : 2;

    for (const line of lineGroups) {
      const step = Math.max(1, Math.floor(line.length / 45));
      for (let p = 0; p < line.length; p += step) {
        const [lng, lat] = line[p];
        const colCenter = Math.round((lng - BENGALURU_GRID_BOUNDS.minLng) / LNG_STEP);
        const rowCenter = Math.round((lat - BENGALURU_GRID_BOUNDS.minLat) / LAT_STEP);

        if (
          colCenter < 0 ||
          colCenter >= GRID_COLS ||
          rowCenter < 0 ||
          rowCenter >= GRID_ROWS
        ) {
          continue;
        }

        const rStart = Math.max(0, rowCenter - drainRadius);
        const rEnd = Math.min(GRID_ROWS - 1, rowCenter + drainRadius);
        const cStart = Math.max(0, colCenter - drainRadius);
        const cEnd = Math.min(GRID_COLS - 1, colCenter + drainRadius);

        for (let r = rStart; r <= rEnd; r++) {
          const dr = r - rowCenter;
          const rowOffset = r * GRID_COLS;
          for (let c = cStart; c <= cEnd; c++) {
            const dc = c - colCenter;
            const distSq = dr * dr + dc * dc;
            if (distSq <= drainRadius * drainRadius) {
              const weight = 1 - Math.sqrt(distSq) / (drainRadius + 0.5);
              const idx = rowOffset + c;
              const pull = weight * drainPullStrength;
              if (pull > floodPull[idx]) {
                floodPull[idx] = pull;
              }
              if (nearDrainMask[idx] === 0 || maskCode === 1) {
                nearDrainMask[idx] = maskCode;
              }
            }
          }
        }
      }
    }
  }

  // Optional DEM calibration offset from Mapbox terrain-dem-v1 if available
  let demBias = 0;
  if (typeof demSampler === 'function') {
    try {
      const sampleCenter = demSampler(77.5946, 12.9716);
      if (typeof sampleCenter === 'number' && !isNaN(sampleCenter) && sampleCenter > 500) {
        demBias = sampleCenter - 920.0;
      }
    } catch {
      demBias = 0;
    }
  }

  // 3. Compute Bengaluru plateau ridge-and-valley elevation across 1024 × 960 cells
  const realDem = externalDemSampler;
  let minElev = Infinity;
  let maxElev = -Infinity;

  for (let r = 0; r < GRID_ROWS; r++) {
    const lat = BENGALURU_GRID_BOUNDS.minLat + r * LAT_STEP;
    const rowOffset = r * GRID_COLS;

    const dyRidge = (lat - 12.98) / 0.11;
    const dyBel = (lat - 12.925) / 0.045;
    const dyHeb = (lat - 13.045) / 0.04;
    const dyVri = (lat - 12.92) / 0.05;
    const cosLat140 = Math.cos(lat * 140);

    for (let c = 0; c < GRID_COLS; c++) {
      const lng = BENGALURU_GRID_BOUNDS.minLng + c * LNG_STEP;
      const idx = rowOffset + c;

      const dxRidge = (lng - 77.59) / 0.12;
      const centralRidge = 22 * Math.exp(-(dxRidge * dxRidge + dyRidge * dyRidge));

      const dxBel = (lng - 77.685) / 0.055;
      const bellandurValley = 16 * Math.exp(-(dxBel * dxBel + dyBel * dyBel));

      const dxHeb = (lng - 77.605) / 0.05;
      const hebbalValley = 13 * Math.exp(-(dxHeb * dxHeb + dyHeb * dyHeb));

      const dxVri = (lng - 77.535) / 0.05;
      const vrishValley = 14 * Math.exp(-(dxVri * dxVri + dyVri * dyVri));

      const microRelief =
        Math.sin(lng * 140) * cosLat140 * 2.5 + Math.sin((lng + lat) * 90) * 1.8;

      const elevSynthetic =
        904.0 +
        demBias +
        centralRidge -
        bellandurValley -
        hebbalValley -
        vrishValley +
        microRelief -
        floodPull[idx];

      let elev = elevSynthetic;
      if (realDem) {
        const e = realDem(lng, lat);
        // Real DEM already contains the valleys; ingested flood points / drains add only a small
        // local depression (road underpasses are finer than DEM resolution).
        elev = Number.isFinite(e) ? e - floodPull[idx] * 0.25 : elevSynthetic;
      }

      elevations[idx] = elev;
      if (elev < minElev) minElev = elev;
      if (elev > maxElev) maxElev = elev;
    }
  }

  const elevRange = Math.max(1.0, maxElev - minElev);
  const invScaledRange = 1.0 / (elevRange * 0.75);

  // 4. Compute depression_factor for each cell
  if (realDem) {
    // Real-terrain ponding potential: how far a cell sits below its ~1.5 km neighbourhood mean.
    // Cells >= 6 m below the local mean are full sinks (1.0); flat ground keeps a small base
    // potential (0.15); local high ground (above its surroundings) does not pond.
    const R = 50; // cells (~1.5 km)
    const stride = GRID_COLS + 1;
    const integral = new Float64Array((GRID_ROWS + 1) * stride);
    for (let r = 0; r < GRID_ROWS; r++) {
      let rowSum = 0;
      for (let c = 0; c < GRID_COLS; c++) {
        rowSum += elevations[r * GRID_COLS + c];
        integral[(r + 1) * stride + (c + 1)] = integral[r * stride + (c + 1)] + rowSum;
      }
    }
    for (let r = 0; r < GRID_ROWS; r++) {
      const r0 = Math.max(0, r - R);
      const r1 = Math.min(GRID_ROWS - 1, r + R);
      for (let c = 0; c < GRID_COLS; c++) {
        const c0 = Math.max(0, c - R);
        const c1 = Math.min(GRID_COLS - 1, c + R);
        const area = (r1 - r0 + 1) * (c1 - c0 + 1);
        const sum =
          integral[(r1 + 1) * stride + (c1 + 1)] -
          integral[r0 * stride + (c1 + 1)] -
          integral[(r1 + 1) * stride + c0] +
          integral[r0 * stride + c0];
        const relief = sum / area - elevations[r * GRID_COLS + c];
        depressionFactors[r * GRID_COLS + c] = Math.max(0.0, Math.min(1.0, 0.15 + relief / 7.0));
      }
    }
  } else {
    for (let i = 0; i < TOTAL_GRID_CELLS; i++) {
      depressionFactors[i] = Math.max(
        0.0,
        1.0 - (elevations[i] - minElev) * invScaledRange
      );
    }
  }

  cachedTerrainBuffers = {
    elevations,
    depressionFactors,
    nearDrainMask,
    minElev,
    maxElev,
    elevRange,
  };

  return cachedTerrainBuffers;
}

/**
 * Exact Hydrologic Equations:
 * - Gross Inflow: Q_in = Rainfall * 0.85
 * - Drain Outflow Capacity: Q_out = 30.0 * max(0.05, 1 - 0.95 * CloggingRatio)
 * - Base Ponding Depth:
 *   - If Rainfall <= 0 or Q_in <= Q_out (no net surface overflow): BaseDepth = 0.0 m
 *   - When Q_in > Q_out: BaseDepth = clamp((Q_in - Q_out) * 0.015, 0.20 m, 1.80 m)
 */
export function computeHydrologicMetrics(rainfallMmHr, cloggingPercent) {
  const rainfall = Math.max(0, Math.min(300, Number(rainfallMmHr) || 0));
  const cloggingPct = Math.max(0, Math.min(100, Number(cloggingPercent) || 0));
  const cloggingRatio = cloggingPct / 100;

  const qIn = rainfall * 0.85;
  const qOut = 30.0 * Math.max(0.05, 1 - 0.95 * cloggingRatio);
  const netFlux = qIn - qOut;

  let baseDepthM = 0.0;
  if (rainfall > 0 && netFlux > 0) {
    baseDepthM = Math.max(0.20, Math.min(1.80, netFlux * 0.015));
  }

  return {
    rainfallMmHr: rainfall,
    cloggingPercent: cloggingPct,
    cloggingRatio,
    qIn,
    qOut,
    netFlux,
    baseDepthM,
  };
}

export function computeCellDepth(baseDepthM, cellElev, minElev, elevRange) {
  if (baseDepthM <= 0) return 0.0;
  const safeRange = Math.max(1.0, elevRange);
  const depressionFactor = Math.max(
    0.0,
    1.0 - (cellElev - minElev) / (safeRange * 0.75)
  );
  const depth = baseDepthM * depressionFactor;
  return depth < DRY_THRESHOLD_M ? 0.0 : depth;
}

/**
 * Flood Severity Tiers:
 * - SEVERE: cell_depth >= 0.80 m
 * - MODERATE: 0.30 m <= cell_depth < 0.80 m
 * - SAFE: cell_depth < 0.30 m
 */
export function classifyFloodSeverity(depthM) {
  if (depthM >= SEVERE_DEPTH_M) return 'SEVERE';
  if (depthM >= MODERATE_DEPTH_M) return 'MODERATE';
  return 'SAFE';
}

/**
 * Building Color Rules on 3D Map:
 * - Severe Flooding (depth_meters >= 0.80 m): Red (#ef4444)
 * - Moderate Flooding (0.30 m <= depth_meters < 0.80 m): Yellow (#eab308)
 * - No Flooding (depth_meters < 0.30 m or dry/unflooded): null (uncolored / no flood tint)
 */
export function classifyBuildingFloodColor(cellDepthM) {
  if (cellDepthM >= SEVERE_DEPTH_M) {
    return BUILDING_COLORS.RED;
  }
  if (cellDepthM >= MODERATE_DEPTH_M) {
    return BUILDING_COLORS.YELLOW;
  }
  return null;
}

/**
 * O(1) lookup of water depth (in meters) at any [lng, lat] coordinate.
 */
export function lookupDepthAtCoord(depthGrid, lng, lat) {
  if (
    !depthGrid ||
    lng < BENGALURU_GRID_BOUNDS.minLng ||
    lng > BENGALURU_GRID_BOUNDS.maxLng ||
    lat < BENGALURU_GRID_BOUNDS.minLat ||
    lat > BENGALURU_GRID_BOUNDS.maxLat
  ) {
    return 0.0;
  }
  const col = Math.min(
    GRID_COLS - 1,
    Math.max(0, Math.round((lng - BENGALURU_GRID_BOUNDS.minLng) / LNG_STEP))
  );
  const row = Math.min(
    GRID_ROWS - 1,
    Math.max(0, Math.round((lat - BENGALURU_GRID_BOUNDS.minLat) / LAT_STEP))
  );
  return depthGrid[row * GRID_COLS + col] || 0.0;
}

/**
 * Runs the 1024 × 960 (983,040-cell) city-wide water accumulation pass in non-blocking chunks.
 * Water pools/settles directly into grid cells based on depression_factor and BaseDepth.
 */
export async function runCityGridSimulationAsync({
  rainfallMmHr = 0,
  cloggingPercent = 0,
  demSampler = null,
  shouldAbort = () => false,
}) {
  const terrain = getOrBuildElevationGrid(demSampler);
  const {
    depressionFactors,
    nearDrainMask,
    minElev,
    maxElev,
    elevRange,
  } = terrain;

  const metrics = computeHydrologicMetrics(rainfallMmHr, cloggingPercent);
  const depthGrid = new Float32Array(TOTAL_GRID_CELLS);

  let wetCount = 0;
  let severeCount = 0;
  let moderateCount = 0;
  let maxDepthM = 0;

  // Fast path when dry or inflow does not exceed drain capacity (BaseDepth == 0)
  if (metrics.baseDepthM > 0) {
    const CHUNK_ROWS = 160; // 6 non-blocking chunks of 163,840 cells each
    for (let startRow = 0; startRow < GRID_ROWS; startRow += CHUNK_ROWS) {
      if (shouldAbort()) return null;

      const endRow = Math.min(GRID_ROWS, startRow + CHUNK_ROWS);
      for (let r = startRow; r < endRow; r++) {
        const rowOffset = r * GRID_COLS;
        for (let c = 0; c < GRID_COLS; c++) {
          const idx = rowOffset + c;
          const rawDepth = metrics.baseDepthM * depressionFactors[idx];
          const depth = rawDepth < DRY_THRESHOLD_M ? 0.0 : rawDepth;
          depthGrid[idx] = depth;

          if (depth >= MODERATE_DEPTH_M) {
            wetCount++;
            if (depth >= SEVERE_DEPTH_M) {
              severeCount++;
            } else {
              moderateCount++;
            }
            if (depth > maxDepthM) maxDepthM = depth;
          }
        }
      }

      if (endRow < GRID_ROWS) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
  }

  if (shouldAbort()) return null;

  return {
    gridCols: GRID_COLS,
    gridRows: GRID_ROWS,
    totalCells: TOTAL_GRID_CELLS,
    bounds: BENGALURU_GRID_BOUNDS,
    lngStep: LNG_STEP,
    latStep: LAT_STEP,
    minElev,
    maxElev,
    elevRange,
    metrics,
    depthGrid,
    nearDrainMask,
    stats: {
      wetCount,
      severeCount,
      moderateCount,
      safeCount: TOTAL_GRID_CELLS - severeCount - moderateCount,
      maxDepthM: Number(maxDepthM.toFixed(2)),
    },
  };
}

/**
 * Generates GeoJSON water pooling polygons ONLY for flooded cells (depth_meters >= 0.30 m)
 * using 0.50 half-step tile bounds and depth-scaled opacity min(0.85, 0.45 + depth * 0.25).
 * Dry and safe cells (< 0.30 m) emit zero water polygons.
 */
export function buildWetWaterTilesGeoJSON(
  simResult,
  viewportBounds = null,
  maxFeatures = 14000
) {
  if (!simResult?.depthGrid || simResult.metrics?.baseDepthM <= 0) {
    return { type: 'FeatureCollection', features: [] };
  }

  const { depthGrid, nearDrainMask, metrics } = simResult;
  const halfLng = LNG_STEP * 0.50;
  const halfLat = LAT_STEP * 0.50;

  let cStart = 0;
  let cEnd = GRID_COLS - 1;
  let rStart = 0;
  let rEnd = GRID_ROWS - 1;

  if (viewportBounds) {
    cStart = Math.max(
      0,
      Math.floor((viewportBounds.west - BENGALURU_GRID_BOUNDS.minLng) / LNG_STEP) - 2
    );
    cEnd = Math.min(
      GRID_COLS - 1,
      Math.ceil((viewportBounds.east - BENGALURU_GRID_BOUNDS.minLng) / LNG_STEP) + 2
    );
    rStart = Math.max(
      0,
      Math.floor((viewportBounds.south - BENGALURU_GRID_BOUNDS.minLat) / LAT_STEP) - 2
    );
    rEnd = Math.min(
      GRID_ROWS - 1,
      Math.ceil((viewportBounds.north - BENGALURU_GRID_BOUNDS.minLat) / LAT_STEP) + 2
    );
  }

  const visibleRowSpan = Math.max(1, rEnd - rStart + 1);
  const visibleColSpan = Math.max(1, cEnd - cStart + 1);
  const estimatedVisible = visibleRowSpan * visibleColSpan;

  const stride =
    estimatedVisible > maxFeatures * 2.4
      ? Math.max(1, Math.ceil(Math.sqrt(estimatedVisible / maxFeatures)))
      : 1;

  const features = [];
  for (let r = rStart; r <= rEnd; r += stride) {
    const lat = BENGALURU_GRID_BOUNDS.minLat + r * LAT_STEP;
    const rowOffset = r * GRID_COLS;
    for (let c = cStart; c <= cEnd; c += stride) {
      const idx = rowOffset + c;
      const depth = depthGrid[idx];
      // Only render water fill where actual flooding/waterlogging occurs (depth >= 0.30 m)
      if (depth < MODERATE_DEPTH_M) continue;

      const lng = BENGALURU_GRID_BOUNDS.minLng + c * LNG_STEP;
      const severity = classifyFloodSeverity(depth);
      const opacity = Number(Math.min(0.85, 0.45 + depth * 0.25).toFixed(3));
      const isDrain = nearDrainMask ? nearDrainMask[idx] > 0 : false;
      const padLng = halfLng * stride;
      const padLat = halfLat * stride;

      features.push({
        type: 'Feature',
        properties: {
          depth_meters: Number(depth.toFixed(3)),
          opacity,
          severity,
          is_drain_corridor: isDrain,
          clogging_percent: metrics.cloggingPercent,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [lng - padLng, lat - padLat],
              [lng + padLng, lat - padLat],
              [lng + padLng, lat + padLat],
              [lng - padLng, lat + padLat],
              [lng - padLng, lat - padLat],
            ],
          ],
        },
      });

      if (features.length >= maxFeatures) {
        return { type: 'FeatureCollection', features };
      }
    }
  }

  return { type: 'FeatureCollection', features };
}

/**
 * Evaluates Bengaluru hotspots + all 398 ingested BBMP flood-prone KML locations
 * against the active 1024 × 960 depthGrid so route hazard checks work city-wide.
 */
export function evaluateHotspotsFromGrid(simResult, baseHotspots = []) {
  if (!simResult?.depthGrid) return baseHotspots;

  const evaluated = baseHotspots.map((hs) => {
    const [lng, lat] = hs.coordinates;
    const depthM = lookupDepthAtCoord(simResult.depthGrid, lng, lat);
    const depthCm = Math.round(depthM * 100 * 10) / 10;
    const gridSev = classifyFloodSeverity(depthM);

    let severity = 'SAFE';
    let trafficStatus = 'CLEAR';

    if (gridSev === 'SEVERE') {
      severity = 'CRITICAL';
      trafficStatus = 'IMPASSABLE';
    } else if (gridSev === 'MODERATE') {
      severity = 'MODERATE';
      trafficStatus = 'CAUTION';
    }

    return {
      ...hs,
      water_depth_cm: depthCm,
      water_depth_m: Number(depthM.toFixed(2)),
      severity,
      traffic_status: trafficStatus,
      is_flooded: depthM >= MODERATE_DEPTH_M,
    };
  });

  // Extend evaluation across all 398 ingested BBMP KML flood locations city-wide
  const kmlFeatures = BENGALURU_FLOOD_LOCATIONS?.features || [];
  for (let i = 0; i < kmlFeatures.length; i++) {
    const f = kmlFeatures[i];
    const coords = f?.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lng, lat] = coords;
    const depthM = lookupDepthAtCoord(simResult.depthGrid, lng, lat);
    if (depthM < 0.15) continue;

    const depthCm = Math.round(depthM * 100 * 10) / 10;
    const gridSev = classifyFloodSeverity(depthM);
    evaluated.push({
      id: f.properties?.id || `bbmp_kml_${i}`,
      name: f.properties?.name || `BBMP Flood Location #${i + 1}`,
      locality: f.properties?.zone || f.properties?.ward_name || 'Bengaluru BBMP',
      coordinates: [lng, lat],
      elevation_m: 885.0,
      water_depth_cm: depthCm,
      water_depth_m: Number(depthM.toFixed(2)),
      severity: gridSev === 'SEVERE' ? 'CRITICAL' : 'MODERATE',
      traffic_status: gridSev === 'SEVERE' ? 'IMPASSABLE' : 'CAUTION',
      critical_threshold_cm: 20.0,
      radius_m: 220,
      is_flooded: depthM >= MODERATE_DEPTH_M,
    });
  }

  return evaluated;
}
