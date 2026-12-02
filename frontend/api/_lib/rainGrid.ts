import { RISK_MODEL_CONFIG } from "../../src/config/risk.config.ts";

export interface RainGridCell {
  id: string;
  lat: number;
  lng: number;
}

export function getRainGridCells(): RainGridCell[] {
  const { bounds, rainGridCols, rainGridRows } = RISK_MODEL_CONFIG;
  const cells: RainGridCell[] = [];
  for (let r = 0; r < rainGridRows; r++) {
    const lat =
      bounds.minLat + ((r + 0.5) / rainGridRows) * (bounds.maxLat - bounds.minLat);
    for (let c = 0; c < rainGridCols; c++) {
      const lng =
        bounds.minLng + ((c + 0.5) / rainGridCols) * (bounds.maxLng - bounds.minLng);
      cells.push({
        id: `r${r}_c${c}`,
        lat: Number(lat.toFixed(4)),
        lng: Number(lng.toFixed(4)),
      });
    }
  }
  return cells;
}

const RAIN_CELLS = getRainGridCells();
const CELL_BY_ID = new Map(RAIN_CELLS.map((c) => [c.id, c]));

export function findRainCell(cellId?: string | null, lng?: number, lat?: number): RainGridCell {
  if (cellId && CELL_BY_ID.has(cellId)) {
    return CELL_BY_ID.get(cellId)!;
  }
  if (typeof lng === "number" && typeof lat === "number" && Number.isFinite(lng) && Number.isFinite(lat)) {
    let best = RAIN_CELLS[0];
    let bestD = Infinity;
    for (const c of RAIN_CELLS) {
      const d = Math.hypot(c.lng - lng, c.lat - lat);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }
  // Default center cell
  return CELL_BY_ID.get("r4_c4") || RAIN_CELLS[0];
}
