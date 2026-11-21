/**
 * Geospatial utility functions for distances, circles, coordinate projections,
 * and 16 × 16 (1 km × 1 km) localized 24-hour block flood simulation geometry.
 */

export const EARTH_RADIUS_KM = 6371.0088;
export const BLOCK_HALF_SPAN_DEG = 0.005; // ~500m half-span => ~1 km × 1 km square block
export const BLOCK_GRID_SIZE = 16; // 16 × 16 = 256 cells
export const TIMELINE_HOURS_COUNT = 25; // Hour 0 through Hour 24
export const TIMELINE_MARKERS = [0, 3, 6, 9, 12, 15, 18, 21, 24];

/**
 * Vibrant Terrain-Aware Water Visualization Palette (No Dark Navy / Near-Black):
 * - Shallow: Light Cyan (#7DEBFF)
 * - Moderate: Sky Blue (#38BDF8)
 * - Deep: Bright Blue (#168BEB)
 * - Very Deep: Electric Blue (#075EDB)
 */
export const WATER_DEPTH_PALETTE = {
  SHALLOW: '#7DEBFF',
  MODERATE: '#38BDF8',
  DEEP: '#168BEB',
  VERY_DEEP: '#075EDB',
};

/**
 * Strict 3-Tier Building Flood Severity Color Scale (Inside 16×16 Block Only):
 * - < 0.30 m: Original building color / unhighlighted (null)
 * - 0.30 m – 0.59 m (Moderate exposure): Yellow (#FDE047)
 * - 0.60 m – 0.79 m (High exposure): Orange (#F97316)
 * - >= 0.80 m (Critical exposure): Red (#EF4444)
 * Forbidden: #991B1B (maroon/dark red), amber (#F59E0B), or any 4th highlight color.
 */
export const STRICT_THREE_TIER_BUILDING_COLORS = {
  NONE: null,
  MODERATE: '#FDE047',
  HIGH: '#F97316',
  CRITICAL: '#EF4444',
};

export const THREE_TIER_BUILDING_COLORS = STRICT_THREE_TIER_BUILDING_COLORS;

// Backward-compatible aliases
export const SIX_TIER_BUILDING_COLORS = {
  NO_RISK: null,
  NONE: null,
  LOW: '#FDE047',
  MODERATE: '#FDE047',
  HIGH: '#F97316',
  VERY_HIGH: '#EF4444',
  CRITICAL: '#EF4444',
};

export const FIVE_TIER_BUILDING_COLORS = SIX_TIER_BUILDING_COLORS;

export function classifyThreeTierBuildingRisk(depthMeters) {
  const d = Number(depthMeters) || 0;
  if (d >= 0.80) {
    return {
      tier: 'CRITICAL',
      label: 'Critical (>=0.80m)',
      description: 'Critical flood exposure',
      color: STRICT_THREE_TIER_BUILDING_COLORS.CRITICAL,
    };
  }
  if (d >= 0.60) {
    return {
      tier: 'HIGH',
      label: 'High (0.60–0.79m)',
      description: 'High flood exposure',
      color: STRICT_THREE_TIER_BUILDING_COLORS.HIGH,
    };
  }
  if (d >= 0.30) {
    return {
      tier: 'MODERATE',
      label: 'Moderate (0.30–0.59m)',
      description: 'Moderate flood exposure',
      color: STRICT_THREE_TIER_BUILDING_COLORS.MODERATE,
    };
  }
  return {
    tier: 'NONE',
    label: 'No/Low Exposure (<0.30m)',
    description: 'Dry or low exposure — unhighlighted',
    color: null,
  };
}

export function classifySixTierBuildingRisk(depthMeters) {
  return classifyThreeTierBuildingRisk(depthMeters);
}

export function classifyFiveTierBuildingRisk(depthMeters) {
  return classifyThreeTierBuildingRisk(depthMeters);
}

/**
 * Computes the 1 km × 1 km bounding box around a clicked [lng, lat] center point.
 */
export function computeBlockBounds(centerLng, centerLat, halfSpanDeg = BLOCK_HALF_SPAN_DEG) {
  const minLng = Number((centerLng - halfSpanDeg).toFixed(6));
  const maxLng = Number((centerLng + halfSpanDeg).toFixed(6));
  const minLat = Number((centerLat - halfSpanDeg).toFixed(6));
  const maxLat = Number((centerLat + halfSpanDeg).toFixed(6));
  return {
    center: [Number(centerLng.toFixed(6)), Number(centerLat.toFixed(6))],
    minLng,
    minLat,
    maxLng,
    maxLat,
    halfSpanDeg,
    lngStep: (maxLng - minLng) / (BLOCK_GRID_SIZE - 1),
    latStep: (maxLat - minLat) / (BLOCK_GRID_SIZE - 1),
  };
}

/**
 * Builds the inverted "Spotlight" GeoJSON Polygon mask:
 * - Outer ring covering South India ([70, 5] to [85, 20])
 * - Counter-wound inner hole over the active 1 km × 1 km block
 */
export function buildSpotlightMaskGeoJSON(bounds) {
  if (!bounds) return { type: 'FeatureCollection', features: [] };
  const { minLng, minLat, maxLng, maxLat } = bounds;

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { role: 'spotlight-mask' },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [70.0, 5.0],
              [85.0, 5.0],
              [85.0, 20.0],
              [70.0, 20.0],
              [70.0, 5.0],
            ],
            [
              [minLng, minLat],
              [minLng, maxLat],
              [maxLng, maxLat],
              [maxLng, minLat],
              [minLng, minLat],
            ],
          ],
        },
      },
    ],
  };
}

/**
 * Builds the crisp boundary outline and 16 × 16 grid GeoJSON FeatureCollection
 * around and inside the selected 1 km × 1 km block.
 * Persistent selection layer that remains visible throughout the simulation lifecycle.
 */
export function buildBlockBoundaryGeoJSON(bounds) {
  if (!bounds) return { type: 'FeatureCollection', features: [] };
  const { minLng, minLat, maxLng, maxLat } = bounds;
  const lngStep = (maxLng - minLng) / (BLOCK_GRID_SIZE - 1);
  const latStep = (maxLat - minLat) / (BLOCK_GRID_SIZE - 1);

  const features = [
    // Outer perimeter boundary
    {
      type: 'Feature',
      properties: { role: 'block-boundary', is_perimeter: true },
      geometry: {
        type: 'LineString',
        coordinates: [
          [minLng, minLat],
          [maxLng, minLat],
          [maxLng, maxLat],
          [minLng, maxLat],
          [minLng, minLat],
        ],
      },
    },
  ];

  // Internal 16 × 16 grid division lines
  for (let c = 1; c < BLOCK_GRID_SIZE - 1; c++) {
    const lng = Number((minLng + c * lngStep).toFixed(6));
    features.push({
      type: 'Feature',
      properties: { role: 'block-grid', is_perimeter: false },
      geometry: {
        type: 'LineString',
        coordinates: [
          [lng, minLat],
          [lng, maxLat],
        ],
      },
    });
  }
  for (let r = 1; r < BLOCK_GRID_SIZE - 1; r++) {
    const lat = Number((minLat + r * latStep).toFixed(6));
    features.push({
      type: 'Feature',
      properties: { role: 'block-grid', is_perimeter: false },
      geometry: {
        type: 'LineString',
        coordinates: [
          [minLng, lat],
          [maxLng, lat],
        ],
      },
    });
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

/**
 * 24-Hour Storm Hyetograph & Drainage Progression Profile for hour t in [0..24].
 * Combines Open-Meteo hourly forecast profile (when non-zero) with convective storm evolution:
 *  - Hours 0..2: Storm onset & initial depression wetting
 *  - Hours 3..8: Convective cloudburst peak & down-gradient runoff accumulation
 *  - Hours 9..16: Secondary squall & valley ponding retention
 *  - Hours 17..24: Gradual recession where high-elevation cells drain first while deep depressions retain water
 */
export function get24HourStormProfileFactor(hour, cloggingRatio = 0.7) {
  const h = Math.max(0, Math.min(24, Number(hour) || 0));
  if (h === 0) return 0.0;
  // Primary convective peak around Hour 6, secondary wave around Hour 14
  const primaryWave = Math.exp(-Math.pow((h - 6.0) / 3.4, 2));
  const secondaryWave = 0.38 * Math.exp(-Math.pow((h - 14.0) / 3.2, 2));
  // Storage memory: higher drain clogging slows post-peak recession
  const recessionRetention =
    h > 6
      ? (0.16 + 0.36 * cloggingRatio) * Math.exp(-(h - 6) / (6.5 + 8.5 * cloggingRatio))
      : 0.08 * (h / 6);
  return Math.min(1.25, Math.max(0.0, primaryWave * 0.95 + secondaryWave + recessionRetention));
}

/**
 * Precomputes and caches the complete 24-hour (Hour 0..24) localized simulation on the 16 × 16 grid.
 * Lower-elevation depression cells accumulate water readily and retain ponding longer, while
 * higher-elevation ridge cells shed runoff down-gradient to their lowest neighbors.
 */
export function simulateBlock24Hours({
  bounds,
  rainfallMmHr = 120,
  cloggingPercent = 70,
  hourlyForecastMm = null,
  queryElevation = null,
  floodLocations = [],
  stormDrains = [],
}) {
  const { minLng, minLat, maxLng, maxLat } = bounds;
  const lngStep = (maxLng - minLng) / (BLOCK_GRID_SIZE - 1);
  const latStep = (maxLat - minLat) / (BLOCK_GRID_SIZE - 1);

  const peakRainfall = Math.max(0, Math.min(300, Number(rainfallMmHr) || 0));
  const cloggingPct = Math.max(0, Math.min(100, Number(cloggingPercent) || 0));
  const cloggingRatio = Math.max(0, Math.min(1.0, cloggingPct / 100));

  // Filter nearby ingested flood locations & drains within ~1.2km of block center for terrain depression enrichment
  const nearbyFloodPts = [];
  for (let i = 0; i < floodLocations.length; i++) {
    const coords = floodLocations[i]?.geometry?.coordinates;
    if (!coords) continue;
    if (
      coords[0] >= minLng - 0.006 &&
      coords[0] <= maxLng + 0.006 &&
      coords[1] >= minLat - 0.006 &&
      coords[1] <= maxLat + 0.006
    ) {
      nearbyFloodPts.push(coords);
    }
  }

  const nearbyDrainPts = [];
  for (let i = 0; i < stormDrains.length; i++) {
    const geom = stormDrains[i]?.geometry;
    if (!geom) continue;
    const lines =
      geom.type === 'LineString'
        ? [geom.coordinates]
        : geom.type === 'MultiLineString'
        ? geom.coordinates
        : [];
    for (const line of lines) {
      for (let p = 0; p < line.length; p += 3) {
        const pt = line[p];
        if (
          pt[0] >= minLng - 0.004 &&
          pt[0] <= maxLng + 0.004 &&
          pt[1] >= minLat - 0.004 &&
          pt[1] <= maxLat + 0.004
        ) {
          nearbyDrainPts.push(pt);
        }
      }
    }
  }

  // 1. Sample 16 × 16 = 256 base cell elevations once
  const baseCells = [];
  let minElev = Infinity;
  let maxElev = -Infinity;

  for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
    const lat = minLat + r * latStep;
    for (let c = 0; c < BLOCK_GRID_SIZE; c++) {
      const lng = minLng + c * lngStep;

      let demElev = null;
      if (typeof queryElevation === 'function') {
        try {
          demElev = queryElevation(lng, lat);
        } catch {
          demElev = null;
        }
      }

      let elev =
        typeof demElev === 'number' && !isNaN(demElev)
          ? demElev
          : 885.0 +
            Math.sin(lng * 950) * 4.2 +
            Math.cos(lat * 950) * 3.8 +
            Math.sin((lng - lat) * 620) * 2.4;

      let datasetPull = 0;
      let drainProximity = 0;
      for (let i = 0; i < nearbyFloodPts.length; i++) {
        const dKm = calculateDistanceKm([lng, lat], nearbyFloodPts[i]);
        if (dKm < 0.35) {
          datasetPull = Math.max(datasetPull, (1 - dKm / 0.35) * 4.5);
        }
      }
      for (let i = 0; i < nearbyDrainPts.length; i++) {
        const dKm = calculateDistanceKm([lng, lat], nearbyDrainPts[i]);
        if (dKm < 0.22) {
          const prox = 1 - dKm / 0.22;
          datasetPull = Math.max(datasetPull, prox * 3.2);
          drainProximity = Math.max(drainProximity, prox);
        }
      }

      elev -= datasetPull;

      if (elev < minElev) minElev = elev;
      if (elev > maxElev) maxElev = elev;

      baseCells.push({
        row: r,
        col: c,
        lng: Number(lng.toFixed(6)),
        lat: Number(lat.toFixed(6)),
        elevation_m: Number(elev.toFixed(2)),
        drain_proximity: Number(drainProximity.toFixed(3)),
      });
    }
  }

  const elevRange = Math.max(1.0, maxElev - minElev);

  // 8-Connected neighbor topology & flow accumulation
  const DIRS = [
    [-1, -1, 1.414],
    [-1,  0, 1.0],
    [-1,  1, 1.414],
    [ 0, -1, 1.0],
    [ 0,  1, 1.0],
    [ 1, -1, 1.414],
    [ 1,  0, 1.0],
    [ 1,  1, 1.414],
  ];

  const neighbors = new Array(baseCells.length);
  const incomingCount = new Uint8Array(baseCells.length);

  for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
    for (let c = 0; c < BLOCK_GRID_SIZE; c++) {
      const idx = r * BLOCK_GRID_SIZE + c;
      const list = [];
      const isEdge = r === 0 || r === BLOCK_GRID_SIZE - 1 || c === 0 || c === BLOCK_GRID_SIZE - 1;
      for (let d = 0; d < DIRS.length; d++) {
        const nr = r + DIRS[d][0];
        const nc = c + DIRS[d][1];
        if (nr >= 0 && nr < BLOCK_GRID_SIZE && nc >= 0 && nc < BLOCK_GRID_SIZE) {
          const nIdx = nr * BLOCK_GRID_SIZE + nc;
          list.push({ idx: nIdx, dist: DIRS[d][2] });
          if (baseCells[nIdx].elevation_m > baseCells[idx].elevation_m) {
            incomingCount[idx]++;
          }
        }
      }
      // Edge cell slopes outward if its elevation is in the lower half of the block or along downslope boundary
      const isOutwardSlope = isEdge && (baseCells[idx].elevation_m <= minElev + elevRange * 0.45);
      neighbors[idx] = { list, isEdge, isOutwardSlope };
    }
  }

  // Determine if Open-Meteo hourly forecast array has active rain
  const hasForecastRain =
    Array.isArray(hourlyForecastMm) &&
    hourlyForecastMm.length > 0 &&
    hourlyForecastMm.some((v) => Number(v) > 0.5);
  const maxForecastMm = hasForecastRain
    ? Math.max(...hourlyForecastMm.slice(0, 25).map((v) => Number(v) || 0), 1)
    : 0;

  // 2. Time-Stepped Mass-Balance & Overland Routing Engine
  const currentDepths = new Float64Array(baseCells.length);
  const SUB_STEPS = 6;
  const dt = 1.0 / SUB_STEPS;
  const hours = [];

  for (let hr = 0; hr < TIMELINE_HOURS_COUNT; hr++) {
    const profileFactor = get24HourStormProfileFactor(hr, cloggingRatio);
    const forecastWeight =
      hasForecastRain && hourlyForecastMm[hr] != null
        ? 0.75 * profileFactor + 0.25 * ((Number(hourlyForecastMm[hr]) || 0) / maxForecastMm)
        : profileFactor;

    const effectiveRainHr = Number((peakRainfall * forecastWeight).toFixed(1));
    // 1. Rainfall Inflow Rate (m/hr): (R_mm_hr * 0.85) / 1000
    const qIn_m_hr = (effectiveRainHr * 0.85) / 1000.0;
    const baseDrainCapacity_mm_hr = cloggingRatio >= 1.0 ? 0.0 : 35.0 * (1.0 - cloggingRatio);

    if (hr > 0) {
      for (let step = 0; step < SUB_STEPS; step++) {
        // Step A: Rainfall Inflow & Municipal Drain Discharge
        for (let i = 0; i < baseCells.length; i++) {
          const drainFactor = 1.0 + baseCells[i].drain_proximity * 0.8;
          // When clogRatio >= 1.0 (100% clogged), drain discharge must equal 0.0 m/hr
          const qOut_m_hr = cloggingRatio >= 1.0
            ? 0.0
            : (35.0 * (1.0 - cloggingRatio) * drainFactor) / 1000.0;

          const netInflow = (qIn_m_hr - qOut_m_hr) * dt;
          currentDepths[i] = Math.max(0.0, currentDepths[i] + netInflow);
        }

        // Step B: Compute Water Surface Elevation (WSE)
        const wse = new Float64Array(baseCells.length);
        for (let i = 0; i < baseCells.length; i++) {
          wse[i] = baseCells[i].elevation_m + currentDepths[i];
        }

        // Step C: Downslope Overland Gravity Routing (conserving total water volume)
        const delta = new Float64Array(baseCells.length);
        for (let i = 0; i < baseCells.length; i++) {
          if (currentDepths[i] <= 0.001) continue;

          const { list } = neighbors[i];
          let totalGrad = 0;
          let lowerCount = 0;
          let sumHeadDiff = 0;
          const lowerList = [];

          for (let k = 0; k < list.length; k++) {
            const nIdx = list[k].idx;
            const headDiff = wse[i] - wse[nIdx];
            if (headDiff > 0.0001) {
              const grad = headDiff / list[k].dist;
              totalGrad += grad;
              sumHeadDiff += headDiff;
              lowerCount++;
              lowerList.push({ idx: nIdx, grad });
            }
          }

          if (lowerCount > 0 && totalGrad > 0) {
            const transferOut = Math.min(
              currentDepths[i] * 0.35,
              sumHeadDiff / (2.0 * lowerCount)
            );
            delta[i] -= transferOut;
            for (let k = 0; k < lowerList.length; k++) {
              const fraction = lowerList[k].grad / totalGrad;
              delta[lowerList[k].idx] += transferOut * fraction;
            }
          }
        }

        for (let i = 0; i < baseCells.length; i++) {
          currentDepths[i] = Math.max(0.0, currentDepths[i] + delta[i]);
        }

        // Step D: Perimeter edge drainage when sloping outward AND clogRatio < 1.0
        // When 100% clogged, boundary drainage is 0.0 so full block inundates
        if (cloggingRatio < 1.0) {
          const edgeOutflowFactor = (1.0 - cloggingRatio) * (hr > 8 ? 2.5 : 0.8) * dt;
          for (let i = 0; i < baseCells.length; i++) {
            if (neighbors[i].isOutwardSlope && currentDepths[i] > 0.01) {
              currentDepths[i] = Math.max(0.0, currentDepths[i] * (1.0 - edgeOutflowFactor));
            }
          }
        }
      }
    }

    // Step E: Severity Mapping & Metrics from actual cell depth at hour hr
    let wetCount = 0;
    let maxDepthM = 0;
    let sumWetDepth = 0;
    const tierCounts = {
      NONE: 0,
      MODERATE: 0,
      HIGH: 0,
      CRITICAL: 0,
      NO_RISK: 0,
      LOW: 0,
      VERY_HIGH: 0,
    };

    const hourCells = new Array(baseCells.length);
    for (let i = 0; i < baseCells.length; i++) {
      const cell = baseCells[i];
      const df = Math.max(0.0, 1.0 - (cell.elevation_m - minElev) / (elevRange * 0.75));
      // Treat < 0.10 m as drained / dry (0.0 m)
      const rawD = currentDepths[i];
      const depthM = rawD < 0.10 ? 0.0 : Number(rawD.toFixed(3));
      const riskInfo = classifyThreeTierBuildingRisk(depthM);

      if (tierCounts[riskInfo.tier] !== undefined) {
        tierCounts[riskInfo.tier]++;
      }
      if (riskInfo.tier === 'NONE') {
        tierCounts.NO_RISK++;
      }
      if (depthM >= 0.10) {
        wetCount++;
        sumWetDepth += depthM;
        if (depthM > maxDepthM) maxDepthM = depthM;
      }

      hourCells[i] = {
        row: cell.row,
        col: cell.col,
        lng: cell.lng,
        lat: cell.lat,
        elevation_m: cell.elevation_m,
        depression_factor: Number(df.toFixed(3)),
        depth_meters: depthM,
        risk_tier: riskInfo.tier,
        flow_accumulation: incomingCount[i],
      };
    }

    const avgWetDepth = wetCount > 0 ? sumWetDepth / wetCount : 0.0;
    const qInHr = effectiveRainHr * 0.85;
    const qOutHr = baseDrainCapacity_mm_hr;

    hours.push({
      hour: hr,
      label: `Hour ${hr}`,
      bounds,
      gridSize: BLOCK_GRID_SIZE,
      totalCells: baseCells.length,
      lngStep,
      latStep,
      minElev: Number(minElev.toFixed(2)),
      maxElev: Number(maxElev.toFixed(2)),
      elevRange: Number(elevRange.toFixed(2)),
      metrics: {
        hour: hr,
        rainfallMmHr: effectiveRainHr,
        peakRainfallMmHr: peakRainfall,
        cloggingPercent: cloggingPct,
        qIn: Number(qInHr.toFixed(2)),
        qOut: Number(qOutHr.toFixed(2)),
        baseDepthM: Number(avgWetDepth.toFixed(3)),
      },
      stats: {
        wetCount,
        maxDepthM: Number(maxDepthM.toFixed(2)),
        tierCounts,
        nearbyFloodHotspotsCount: nearbyFloodPts.length,
        nearbyDrainVerticesCount: nearbyDrainPts.length,
      },
      cells: hourCells,
    });
  }

  return {
    bounds,
    gridSize: BLOCK_GRID_SIZE,
    totalCells: baseCells.length,
    lngStep,
    latStep,
    minElev: Number(minElev.toFixed(2)),
    maxElev: Number(maxElev.toFixed(2)),
    elevRange: Number(elevRange.toFixed(2)),
    peakRainfallMmHr: peakRainfall,
    cloggingPercent: cloggingPct,
    hours,
  };
}

/**
 * Single-hour block simulation convenience wrapper (defaults to peak Hour 6 or direct slider values).
 */
export function simulateBlock16x16({
  bounds,
  rainfallMmHr = 120,
  cloggingPercent = 70,
  queryElevation = null,
  floodLocations = [],
  stormDrains = [],
}) {
  const series = simulateBlock24Hours({
    bounds,
    rainfallMmHr,
    cloggingPercent,
    queryElevation,
    floodLocations,
    stormDrains,
  });
  return series.hours[6] || series.hours[0];
}

/**
 * Converts wet cells from the active hour of the 16 × 16 block simulation into draped GeoJSON polygons,
 * strictly clipped within the 1 km × 1 km block boundary (never spilling outside).
 */
export function pooledCellsToGeoJSON(blockSim) {
  if (!blockSim?.cells || !blockSim?.bounds) {
    return { type: 'FeatureCollection', features: [] };
  }

  const { cells, bounds, lngStep, latStep } = blockSim;
  const G = BLOCK_GRID_SIZE;
  const U = 6; // each 16x16 cell is bilinearly resampled into 6x6 sub-cells (~10 m) for a smooth surface

  // Dense depth lattice (row-major) from the 256 simulated cells
  const depth = new Float32Array(G * G);
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    depth[c.row * G + c.col] = c.depth_meters || 0;
  }

  const sample = (gr, gc) => {
    const r0 = Math.max(0, Math.min(G - 2, Math.floor(gr)));
    const c0 = Math.max(0, Math.min(G - 2, Math.floor(gc)));
    const fr = gr - r0;
    const fc = gc - c0;
    const d00 = depth[r0 * G + c0];
    const d01 = depth[r0 * G + c0 + 1];
    const d10 = depth[(r0 + 1) * G + c0];
    const d11 = depth[(r0 + 1) * G + c0 + 1];
    return d00 * (1 - fr) * (1 - fc) + d01 * (1 - fr) * fc + d10 * fr * (1 - fc) + d11 * fr * fc;
  };

  const M = (G - 1) * U;
  const subLng = lngStep / U;
  const subLat = latStep / U;
  const features = [];

  for (let j = 0; j < M; j++) {
    for (let i = 0; i < M; i++) {
      const d = sample((j + 0.5) / U, (i + 0.5) / U);
      if (d < 0.012) continue;

      const w = bounds.minLng + i * subLng;
      const e = Math.min(bounds.maxLng, w + subLng);
      const s = bounds.minLat + j * subLat;
      const n = Math.min(bounds.maxLat, s + subLat);

      // Soft shoreline: opacity fades in over the first ~15 cm, then deepens with depth.
      const feather = Math.min(1, d / 0.15);
      const opacity = Number((feather * (0.46 + 0.36 * Math.min(1, d))).toFixed(3));

      features.push({
        type: 'Feature',
        properties: {
          depth_meters: Number(d.toFixed(3)),
          opacity,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [w, s],
              [e, s],
              [e, n],
              [w, n],
              [w, s],
            ],
          ],
        },
      });
    }
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

/**
 * Flow lines, stripes, and particle textures have been removed per municipal solid water fill specification.
 * Retained as a clean empty FeatureCollection stub for backward compatibility.
 */
export function blockFlowPathsToGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: [],
  };
}

/**
 * Look up the nearest cell depth inside the active 16 × 16 block for a building centroid [lng, lat].
 * Returns 0 if the building is outside the 1 km × 1 km block bounds.
 */
export function lookupBlockCellDepth(blockSim, lng, lat) {
  if (!blockSim?.bounds || !blockSim?.cells) return 0;
  const { bounds, lngStep, latStep, cells } = blockSim;
  if (
    lng < bounds.minLng ||
    lng > bounds.maxLng ||
    lat < bounds.minLat ||
    lat > bounds.maxLat
  ) {
    return 0;
  }
  const col = Math.min(
    BLOCK_GRID_SIZE - 1,
    Math.max(0, Math.round((lng - bounds.minLng) / lngStep))
  );
  const row = Math.min(
    BLOCK_GRID_SIZE - 1,
    Math.max(0, Math.round((lat - bounds.minLat) / latStep))
  );
  return cells[row * BLOCK_GRID_SIZE + col]?.depth_meters || 0;
}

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
