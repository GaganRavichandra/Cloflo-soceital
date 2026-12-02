import type { RainApiResponse } from "../../api/rain.ts";

export interface RainGridCellInfo {
  id: string;
  lat: number;
  lng: number;
}

export function snapToNearestRainCell(
  cells: RainGridCellInfo[],
  lng: number,
  lat: number,
): RainGridCellInfo | null {
  if (!cells.length) return null;
  let best = cells[0];
  let bestDist = Infinity;
  for (const c of cells) {
    const d = Math.hypot(c.lng - lng, c.lat - lat);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

export async function fetchRainForCell(
  cellId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<RainApiResponse> {
  const res = await fetchImpl(`/api/rain?cell=${encodeURIComponent(cellId)}`);
  if (res.status === 429) {
    throw new Error("Too many weather requests right now. Please try again in a moment.");
  }
  if (!res.ok) {
    throw new Error(`Rain proxy returned ${res.status}`);
  }
  return res.json();
}
