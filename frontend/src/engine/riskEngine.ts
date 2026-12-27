import { RISK_MODEL_CONFIG, classifyRiskScore } from "../config/risk.config.ts";
import type { RiskLevel } from "../components/ui/RiskBadge.tsx";
import type { GeoJsonFeatureCollection } from "../types/geo.ts";

export interface RiskGridData {
  version: number;
  bounds: { minLng: number; maxLng: number; minLat: number; maxLat: number };
  cols: number;
  rows: number;
  cellSizeM: number;
  sources: {
    dem: string;
    drains: string;
    water: string;
    hotspots: string;
  };
  zones: string[];
  // Columnar arrays of length cols * rows
  elev: number[]; // meters
  lownessDm: number[]; // decimeters (elev - mean500m) * 10; negative = bowl
  drainDist: number[]; // meters to nearest mapped drain
  drainDensity: number[]; // meters of mapped drain within 300 m
  waterDist: number[]; // meters to nearest lake/waterway
  hotspot: number[]; // 0 or 1 (within 150 m of known hotspot)
  zoneIdx: number[]; // index into zones[]
}

export interface HotspotItem {
  id: string;
  name: string;
  lat: number;
  lng: number;
  wardName?: string | null;
  zone?: string | null;
  sourceUrl: string;
  date: string;
  approximate: boolean;
}

export interface ConfirmedReportSignal {
  id: string;
  lat: number;
  lng: number;
  depthBucket: "lt_10" | "10_30" | "gt_30";
  type?: "waterlogging" | "blocked_drain";
  vehicleStuck?: boolean;
  confirmed: boolean;
}

const LEVEL_ORDER: RiskLevel[] = ["Low", "Moderate", "High", "Severe"];

export function bumpRiskLevel(level: RiskLevel, steps = 1): RiskLevel {
  const idx = LEVEL_ORDER.indexOf(level);
  const nextIdx = Math.min(LEVEL_ORDER.length - 1, Math.max(0, idx + steps));
  return LEVEL_ORDER[nextIdx];
}

export function computeRainMultiplier(rainfallMmHr: number): number {
  const mm = Math.max(0, Number(rainfallMmHr) || 0);
  if (mm <= 0) return RISK_MODEL_CONFIG.rainIntensity.minDryMultiplier;
  const sat = RISK_MODEL_CONFIG.rainIntensity.saturationMmHr;
  const norm = Math.min(1, mm / sat);
  // Concave response: even 15-25 mm/hr raises vulnerable bowls noticeably
  return Number(
    (Math.pow(norm, 0.72) * RISK_MODEL_CONFIG.rainIntensity.maxMultiplier).toFixed(4),
  );
}

/**
 * Computes static susceptibility [0..1] for cell index `i` using precomputed features.
 * Drains lower the score slightly via proximity/density ONLY (never implies guaranteed drainage).
 */
export function computeCellStaticSusceptibility(grid: RiskGridData, i: number): number {
  const { normalization, weights } = RISK_MODEL_CONFIG;
  const lownessM = (grid.lownessDm[i] ?? 0) / 10;
  const bowlDepth = Math.max(0, -lownessM);
  const normLowness = Math.min(1, bowlDepth / normalization.lownessBowlCapM);

  const wDist = grid.waterDist[i] ?? normalization.waterDistMaxM;
  const normWater = Math.max(0, 1 - wDist / normalization.waterDistMaxM);

  const hs = grid.hotspot[i] ? 1 : 0;

  const dDist = grid.drainDist[i] ?? normalization.drainDistMaxM;
  const dDens = grid.drainDensity[i] ?? 0;
  const proxFactor = Math.max(0, 1 - dDist / normalization.drainDistMaxM);
  const densFactor = Math.min(1, dDens / normalization.drainDensityCapM);
  const drainRelief = weights.drainReliefMax * (0.5 * proxFactor + 0.5 * densFactor);

  const raw =
    weights.lowness * normLowness +
    weights.waterDist * normWater +
    weights.hotspot * hs -
    drainRelief;

  return Math.max(0, Math.min(1, raw));
}

export function computeCellScore(
  grid: RiskGridData,
  i: number,
  rainfallMmHr: number,
): number {
  if (rainfallMmHr <= 0) return 0;
  const staticSusc = computeCellStaticSusceptibility(grid, i);
  const mult = computeRainMultiplier(rainfallMmHr);
  return staticSusc * mult;
}

export function haversineMeters(
  lng1: number,
  lat1: number,
  lng2: number,
  lat2: number,
): number {
  const R = 6371008.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

export function cellLngLat(grid: RiskGridData, idx: number): [number, number] {
  const row = Math.floor(idx / grid.cols);
  const col = idx % grid.cols;
  const lng =
    grid.bounds.minLng +
    ((col + 0.5) / grid.cols) * (grid.bounds.maxLng - grid.bounds.minLng);
  const lat =
    grid.bounds.minLat +
    ((row + 0.5) / grid.rows) * (grid.bounds.maxLat - grid.bounds.minLat);
  return [lng, lat];
}

export function coordToCellIndex(
  grid: RiskGridData,
  lng: number,
  lat: number,
): number | null {
  if (
    lng < grid.bounds.minLng ||
    lng > grid.bounds.maxLng ||
    lat < grid.bounds.minLat ||
    lat > grid.bounds.maxLat
  ) {
    return null;
  }
  const col = Math.min(
    grid.cols - 1,
    Math.max(
      0,
      Math.floor(
        ((lng - grid.bounds.minLng) / (grid.bounds.maxLng - grid.bounds.minLng)) *
          grid.cols,
      ),
    ),
  );
  const row = Math.min(
    grid.rows - 1,
    Math.max(
      0,
      Math.floor(
        ((lat - grid.bounds.minLat) / (grid.bounds.maxLat - grid.bounds.minLat)) *
          grid.rows,
      ),
    ),
  );
  return row * grid.cols + col;
}

export function lookupRiskAtCoord(
  grid: RiskGridData | null,
  lng: number,
  lat: number,
  rainfallMmHr: number,
  confirmedReports: ConfirmedReportSignal[] = [],
): { score: number; level: RiskLevel } {
  if (!grid) return { score: 0, level: "Low" };
  const idx = coordToCellIndex(grid, lng, lat);
  if (idx === null) return { score: 0, level: "Low" };

  const score = computeCellScore(grid, idx, rainfallMmHr);
  let level = classifyRiskScore(score);

  // Confirmed citizen reports within 250 m can raise risk by AT MOST 1 level
  if (confirmedReports.length > 0) {
    const hasNearbyConfirmed = confirmedReports.some(
      (r) => r.confirmed && haversineMeters(lng, lat, r.lng, r.lat) <= 250,
    );
    if (hasNearbyConfirmed) {
      level = bumpRiskLevel(level, 1);
    }
  }
  return { score, level };
}

export interface AreaForecastSummary {
  overallLevel: RiskLevel;
  peakWindow: string;
  hourly: Array<{ label: string; windowLabel: string; mmHr: number; level: RiskLevel }>;
  topSpots: Array<{ name: string; distanceM: number; level: RiskLevel; lat: number; lng: number }>;
  actionLine: string;
}

export function evaluateAreaNext3Hours(params: {
  grid: RiskGridData | null;
  hotspots: HotspotItem[];
  lng: number;
  lat: number;
  hourlyMmHr: Array<{ timeIso: string; mmHr: number }>;
  overrideMmHr?: number | null;
  confirmedReports?: ConfirmedReportSignal[];
}): AreaForecastSummary {
  const {
    grid,
    hotspots,
    lng,
    lat,
    hourlyMmHr,
    overrideMmHr = null,
    confirmedReports = [],
  } = params;

  const hours3 = hourlyMmHr.slice(0, 3);
  while (hours3.length < 3) {
    hours3.push({ timeIso: "", mmHr: hours3[hours3.length - 1]?.mmHr ?? 0 });
  }

  // Evaluate max cell risk within 1.5 km radius for each of the 3 hours
  const nearbyIndices: number[] = [];
  if (grid) {
    const rDegLat = RISK_MODEL_CONFIG.areaLookupRadiusM / 111320;
    const rDegLng =
      RISK_MODEL_CONFIG.areaLookupRadiusM /
      (111320 * Math.cos((lat * Math.PI) / 180));
    const minC = Math.max(
      0,
      Math.floor(
        ((lng - rDegLng - grid.bounds.minLng) /
          (grid.bounds.maxLng - grid.bounds.minLng)) *
          grid.cols,
      ),
    );
    const maxC = Math.min(
      grid.cols - 1,
      Math.ceil(
        ((lng + rDegLng - grid.bounds.minLng) /
          (grid.bounds.maxLng - grid.bounds.minLng)) *
          grid.cols,
      ),
    );
    const minR = Math.max(
      0,
      Math.floor(
        ((lat - rDegLat - grid.bounds.minLat) /
          (grid.bounds.maxLat - grid.bounds.minLat)) *
          grid.rows,
      ),
    );
    const maxR = Math.min(
      grid.rows - 1,
      Math.ceil(
        ((lat + rDegLat - grid.bounds.minLat) /
          (grid.bounds.maxLat - grid.bounds.minLat)) *
          grid.rows,
      ),
    );
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const idx = r * grid.cols + c;
        const [cLng, cLat] = cellLngLat(grid, idx);
        if (haversineMeters(lng, lat, cLng, cLat) <= RISK_MODEL_CONFIG.areaLookupRadiusM) {
          nearbyIndices.push(idx);
        }
      }
    }
  }

  const hourly = hours3.map((h, i) => {
    const mm = overrideMmHr !== null ? overrideMmHr : h.mmHr;
    let peakScore = 0;
    if (grid && nearbyIndices.length > 0) {
      for (const idx of nearbyIndices) {
        const sc = computeCellScore(grid, idx, mm);
        if (sc > peakScore) peakScore = sc;
      }
    }
    let level = classifyRiskScore(peakScore);
    const hasConfirmedNearby = confirmedReports.some(
      (rep) =>
        rep.confirmed &&
        haversineMeters(lng, lat, rep.lng, rep.lat) <= RISK_MODEL_CONFIG.areaLookupRadiusM,
    );
    if (hasConfirmedNearby && mm > 0) {
      level = bumpRiskLevel(level, 1);
    }

    const hh = h.timeIso ? h.timeIso.slice(11, 16) : `+${i + 1}h`;
    const nextHh = h.timeIso
      ? `${String((Number(h.timeIso.slice(11, 13)) + 1) % 24).padStart(2, "0")}:${h.timeIso.slice(14, 16)}`
      : `+${i + 2}h`;

    return {
      label: hh,
      windowLabel: h.timeIso ? `${hh}–${nextHh}` : `Hour +${i + 1}`,
      mmHr: Number(mm.toFixed(1)),
      level,
    };
  });

  let peakIdx = 0;
  for (let i = 1; i < hourly.length; i++) {
    const currRank = LEVEL_ORDER.indexOf(hourly[i].level);
    const bestRank = LEVEL_ORDER.indexOf(hourly[peakIdx].level);
    if (currRank > bestRank || (currRank === bestRank && hourly[i].mmHr > hourly[peakIdx].mmHr)) {
      peakIdx = i;
    }
  }
  const overallLevel = hourly[peakIdx].level;
  const peakRainMm = hourly[peakIdx].mmHr;

  // Top 3 nearest high-risk spots within 3 km (prioritizing within 1.5 km)
  const spotRanked = hotspots
    .map((hs) => {
      const dM = Math.round(haversineMeters(lng, lat, hs.lng, hs.lat));
      const { score, level } = lookupRiskAtCoord(
        grid,
        hs.lng,
        hs.lat,
        peakRainMm,
        confirmedReports,
      );
      return { name: hs.name, distanceM: dM, level, score, lat: hs.lat, lng: hs.lng };
    })
    .filter((s) => s.distanceM <= 3500)
    .sort((a, b) => {
      const rDiff = LEVEL_ORDER.indexOf(b.level) - LEVEL_ORDER.indexOf(a.level);
      if (rDiff !== 0) return rDiff;
      return a.distanceM - b.distanceM;
    })
    .slice(0, 3)
    .map(({ name, distanceM, level, lat: sLat, lng: sLng }) => ({
      name,
      distanceM,
      level,
      lat: sLat,
      lng: sLng,
    }));

  const topSpot = spotRanked[0];
  let actionLine = "Low predicted ponding around your location; monitor forecast updates.";
  if (overallLevel === "Severe" || overallLevel === "High") {
    actionLine = topSpot
      ? `Avoid ${topSpot.name} during ${hourly[peakIdx].windowLabel} and pick a lower-risk route.`
      : `Avoid low-lying roads and underpasses during ${hourly[peakIdx].windowLabel}.`;
  } else if (overallLevel === "Moderate") {
    actionLine = topSpot
      ? `Watch for surface water near ${topSpot.name} (${hourly[peakIdx].windowLabel}); allow extra travel time.`
      : `Expect minor ponding in low dips around ${hourly[peakIdx].windowLabel}.`;
  }

  return {
    overallLevel,
    peakWindow: hourly[peakIdx].windowLabel,
    hourly,
    topSpots: spotRanked,
    actionLine,
  };
}

/**
 * Builds a coarse overlay GeoJSON (2x2 pooled cells -> ~220 m polygons for smooth GPU fill)
 * containing only Moderate/High/Severe cells so Mapbox stays fast.
 */
export function buildRiskOverlayGeoJson(
  grid: RiskGridData | null,
  rainfallMmHr: number,
  stride = 2,
): { geoJson: GeoJsonFeatureCollection; previewCells: Array<{ lng: number; lat: number; level: RiskLevel }> } {
  if (!grid || rainfallMmHr <= 0) {
    return {
      geoJson: { type: "FeatureCollection", features: [] },
      previewCells: [],
    };
  }
  const features: GeoJsonFeatureCollection["features"] = [];
  const previewCells: Array<{ lng: number; lat: number; level: RiskLevel }> = [];
  const dLng = (grid.bounds.maxLng - grid.bounds.minLng) / grid.cols;
  const dLat = (grid.bounds.maxLat - grid.bounds.minLat) / grid.rows;

  for (let r = 0; r < grid.rows; r += stride) {
    for (let c = 0; c < grid.cols; c += stride) {
      let maxScore = 0;
      for (let dr = 0; dr < stride && r + dr < grid.rows; dr++) {
        for (let dc = 0; dc < stride && c + dc < grid.cols; dc++) {
          const sc = computeCellScore(grid, (r + dr) * grid.cols + (c + dc), rainfallMmHr);
          if (sc > maxScore) maxScore = sc;
        }
      }
      const level = classifyRiskScore(maxScore);
      if (level === "Low") continue;
      const w = grid.bounds.minLng + c * dLng;
      const e = Math.min(grid.bounds.maxLng, w + dLng * stride);
      const s = grid.bounds.minLat + r * dLat;
      const n = Math.min(grid.bounds.maxLat, s + dLat * stride);
      previewCells.push({ lng: (w + e) / 2, lat: (s + n) / 2, level });
      features.push({
        type: "Feature",
        properties: { level },
        geometry: {
          type: "Polygon",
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
    geoJson: { type: "FeatureCollection", features },
    previewCells,
  };
}
