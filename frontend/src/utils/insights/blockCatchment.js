import { computeBlockAreaMetrics } from './geometry';

// Exact 8-connected DIRS ordering mirrored from utils/geo.js (read-only reference)
const DIRS = [
  [-1, -1, 1.414],
  [-1, 0, 1.0],
  [-1, 1, 1.414],
  [0, -1, 1.0],
  [0, 1, 1.0],
  [1, -1, 1.414],
  [1, 0, 1.0],
  [1, 1, 1.414],
];

/**
 * Computes local terrain-derived contributing area inside a SIMULATE block using the
 * same 8-neighbour gradient rule and deterministic DIRS tie-breaking as geo.js.
 */
export function computeBlockCatchment({ cells, bounds, gridSize = 16 }) {
  if (!Array.isArray(cells) || cells.length === 0 || !bounds) {
    return null;
  }

  const n = Math.max(1, Math.round(Math.sqrt(cells.length)) || gridSize);
  const rows = gridSize && cells.length === gridSize * gridSize ? gridSize : n;
  const cols = gridSize && cells.length === gridSize * gridSize ? gridSize : n;

  // Map grid by (row, col)
  const ordered = new Array(rows * cols);
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    const r = cell.row ?? Math.floor(i / cols);
    const c = cell.col ?? i % cols;
    if (r >= 0 && r < rows && c >= 0 && c < cols) {
      ordered[r * cols + c] = cell;
    }
  }

  const metrics = computeBlockAreaMetrics(bounds, rows);
  const cellWidthM = metrics.cellWidthM;
  const cellHeightM = metrics.cellHeightM;
  const cellAreaSqM = metrics.cellAreaSqM;

  // 1. Compute steepest-descent downstream receiver per cell (DIRS order breaks ties)
  const receiver = new Int32Array(rows * cols).fill(-1);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const centerCell = ordered[idx];
      if (!centerCell) continue;
      const z0 = Number(centerCell.elevation_m) || 0;

      let bestGrad = 0;
      let bestNeighbor = -1;

      for (let d = 0; d < DIRS.length; d++) {
        const nr = r + DIRS[d][0];
        const nc = c + DIRS[d][1];
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const nIdx = nr * cols + nc;
        const nCell = ordered[nIdx];
        if (!nCell) continue;
        const dz = z0 - (Number(nCell.elevation_m) || 0);
        if (dz > 0) {
          const grad = dz / DIRS[d][2];
          if (grad > bestGrad + 1e-12) {
            bestGrad = grad;
            bestNeighbor = nIdx;
          }
        }
      }

      receiver[idx] = bestNeighbor;
    }
  }

  // 2. Accumulate flow counts from highest cell to lowest cell
  const indicesByElevDesc = [];
  for (let i = 0; i < ordered.length; i++) {
    if (ordered[i]) indicesByElevDesc.push(i);
  }
  indicesByElevDesc.sort(
    (a, b) => (Number(ordered[b].elevation_m) || 0) - (Number(ordered[a].elevation_m) || 0)
  );

  const flowAccum = new Int32Array(rows * cols).fill(1);
  for (let i = 0; i < indicesByElevDesc.length; i++) {
    const idx = indicesByElevDesc[i];
    const target = receiver[idx];
    if (target >= 0) {
      flowAccum[target] += flowAccum[idx];
    }
  }

  // 3. Extract cell stats, sinks (low points where water collects), and GeoJSON overlay
  const lngStep = (bounds.maxLng - bounds.minLng) / Math.max(1, cols - 1);
  const latStep = (bounds.maxLat - bounds.minLat) / Math.max(1, rows - 1);
  const halfLng = (bounds.maxLng - bounds.minLng) / (2 * cols);
  const halfLat = (bounds.maxLat - bounds.minLat) / (2 * rows);

  let maxAccum = 1;
  const enriched = [];
  const sinks = [];
  const overlayFeatures = [];

  for (let idx = 0; idx < ordered.length; idx++) {
    const cell = ordered[idx];
    if (!cell) continue;
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const fa = flowAccum[idx];
    if (fa > maxAccum) maxAccum = fa;
    const areaSqM = Number((fa * cellAreaSqM).toFixed(0));
    const lng = cell.lng ?? bounds.minLng + c * lngStep;
    const lat = cell.lat ?? bounds.minLat + r * latStep;

    const item = {
      row: r,
      col: c,
      lng,
      lat,
      elevationM: Number(cell.elevation_m) || 0,
      flowAccumCells: fa,
      contributingAreaSqM: areaSqM,
      contributingAreaHa: Number((areaSqM / 10000).toFixed(2)),
      isSink: receiver[idx] === -1,
    };
    enriched.push(item);

    if (item.isSink && fa > 1) {
      sinks.push(item);
    }
  }

  sinks.sort((a, b) => b.flowAccumCells - a.flowAccumCells);
  const topContributingCells = [...enriched]
    .filter((c) => c.flowAccumCells > 1)
    .sort((a, b) => b.flowAccumCells - a.flowAccumCells)
    .slice(0, 5);

  for (let i = 0; i < enriched.length; i++) {
    const c = enriched[i];
    if (c.flowAccumCells < 2) continue;
    const ratio = maxAccum > 1 ? Math.min(1, c.flowAccumCells / maxAccum) : 0;
    const opacity = Number((0.16 + ratio * 0.34).toFixed(2));
    const color = ratio >= 0.6 ? '#10B981' : '#34D399';
    overlayFeatures.push({
      type: 'Feature',
      properties: {
        flowAccumCells: c.flowAccumCells,
        contributingAreaSqM: c.contributingAreaSqM,
        opacity,
        color,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [c.lng - halfLng, c.lat - halfLat],
            [c.lng + halfLng, c.lat - halfLat],
            [c.lng + halfLng, c.lat + halfLat],
            [c.lng - halfLng, c.lat + halfLat],
            [c.lng - halfLng, c.lat - halfLat],
          ],
        ],
      },
    });
  }

  return {
    rows,
    cols,
    totalCells: ordered.filter(Boolean).length,
    cellWidthM: Number(cellWidthM.toFixed(1)),
    cellHeightM: Number(cellHeightM.toFixed(1)),
    cellAreaSqM: Number(cellAreaSqM.toFixed(1)),
    maxAccumCells: maxAccum,
    maxContributingAreaSqM: Number((maxAccum * cellAreaSqM).toFixed(0)),
    sinks: sinks.slice(0, 4),
    topContributingCells,
    cells: enriched,
    overlayGeoJSON: {
      type: 'FeatureCollection',
      features: overlayFeatures,
    },
    caveat:
      'Block-scale estimate from terrain only. Water from outside the block, roads, culverts, embankments and the underground stormwater network are not represented.',
  };
}
