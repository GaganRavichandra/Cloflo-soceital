import type { RiskLevel } from "../components/ui/RiskBadge";

/**
 * Transparent, tunable risk model parameters and assumptions.
 * ALL weights, normalization caps, and level thresholds live in this single file.
 */
export const RISK_MODEL_CONFIG = {
  // initial, tunable — Monitored Greater Bengaluru bounding box (EPSG:4326)
  bounds: {
    minLng: 77.46,
    maxLng: 77.78,
    minLat: 12.83,
    maxLat: 13.14,
  },

  // initial, tunable — Precomputed cell spacing (~110 m at 12.97°N)
  gridCols: 280,
  gridRows: 280,

  // initial, tunable — Rain sample grid (~3 km over Bengaluru -> 9 x 9 = 81 cells)
  rainGridCols: 9,
  rainGridRows: 9,

  // initial, tunable — Feature normalization caps (calibrated via scripts/validate.mjs)
  normalization: {
    // Negative lowness (bowl depth below 500 m neighborhood mean) saturated at -2.2 m
    lownessBowlCapM: 2.2,
    // Distance to nearest lake/waterway where proximity risk reaches 0
    waterDistMaxM: 600.0,
    // Distance to nearest mapped drain where proximity relief reaches 0
    drainDistMaxM: 350.0,
    // Total drain length within 300 m that saturates drain-density relief
    drainDensityCapM: 900.0,
  },

  // initial, tunable — Feature weights (calibrated via scripts/validate.mjs)
  weights: {
    lowness: 0.56, // Terrain bowl depth relative to 500 m surrounding mean
    waterDist: 0.16, // Proximity to lakes / waterways (overflow / low shoreline)
    hotspot: 0.44, // Within 150 m of published flood/waterlogging hotspot
    // Drains reduce score slightly via proximity/density ONLY (capped; never implies guaranteed drainage)
    drainReliefMax: 0.08,
  },

  // initial, tunable — Rain intensity multiplier: scales static susceptibility by mm/hr
  rainIntensity: {
    sliderMinMmHr: 0,
    sliderMaxMmHr: 120,
    sliderStepMmHr: 5,
    // Reference heavy rain used by scripts/validate.mjs (40 mm/hr ~ IMD heavy rain)
    standardHeavyRainMmHr: 40,
    // Saturation intensity (mm/hr) where rain multiplier reaches maxMultiplier
    saturationMmHr: 90,
    minDryMultiplier: 0.0,
    maxMultiplier: 1.45,
  },

  // initial, tunable — What-if preset assumptions (explicitly labelled in UI)
  presets: [
    { id: "light", label: "Light (10 mm/hr)", mmHr: 10, assumption: "Light rain assumption" },
    { id: "heavy", label: "Heavy (40 mm/hr)", mmHr: 40, assumption: "Heavy downpour assumption" },
    { id: "extreme", label: "Extreme (85 mm/hr)", mmHr: 85, assumption: "Extreme cloudburst assumption" },
  ] as const,

  // initial, tunable — Score thresholds for the 4 risk tiers
  thresholds: {
    moderate: 0.22,
    high: 0.34,
    severe: 0.54,
  },

  // initial, tunable — Lookup radius for "Next 3 hours for my area"
  areaLookupRadiusM: 1500,

  // initial, tunable — Maximum confirmed citizen report boost (+1 level, capped at High unless already Severe)
  reportMaxLevelCeiling: "Severe" as RiskLevel,
};

export function classifyRiskScore(score: number): RiskLevel {
  if (score >= RISK_MODEL_CONFIG.thresholds.severe) return "Severe";
  if (score >= RISK_MODEL_CONFIG.thresholds.high) return "High";
  if (score >= RISK_MODEL_CONFIG.thresholds.moderate) return "Moderate";
  return "Low";
}
