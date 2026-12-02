import type { RoofMaterialKind } from "../components/screens/HarvestScreen.tsx";

export const ROOF_RUNOFF_COEFFS: Record<RoofMaterialKind, number> = {
  rcc: 0.85,
  metal: 0.9,
  tiles: 0.75,
};

/** IMD / BBMP reference long-term average annual rainfall for Bengaluru (~970 mm/yr). */
export const BENGALURU_ANNUAL_RAIN_MM = 970;
export const FILTER_EFFICIENCY = 0.9;
export const SQ_M_TO_SQ_FT = 10.7639;
/** Above 50 mm/hr, domestic filters/gutters & roof sumps saturate; excess becomes flood overflow runoff. */
export const MAX_STORABLE_RAIN_MM = 50;

export interface PropertyRwhSummary {
  annualLiters: number;
  /** Actual water safely stored on-site during this storm (capped at 50 mm storage threshold) */
  stormLiters: number;
  /** Excess rainwater above 50 mm that cannot be stored and spills into street flood runoff */
  overflowRunoffLiters: number;
  /** Uncapped gross rainfall runoff before 50 mm storage limit */
  grossStormRunoffLiters: number;
  isOverflowing: boolean;
  storableMm: number;
  overflowMm: number;
  recommendedTankLiters: number;
  rechargePitsSuggested: number;
  roofAreaSqFt: number;
  bwssbApplicableNew: boolean;
  bwssbApplicableExisting: boolean;
  bwssbRuleSummary: string;
  illustrativePenalty50PctInr: number;
  illustrativePenalty100PctInr: number;
}

export interface WardRwhSummary {
  householdsAssumed: number;
  participatingProperties: number;
  wardHeldLiters: number;
  wardOverflowLiters: number;
  tankerEquivalents6kL: number;
}

/**
 * Pure property-level RWH calculator following BBMP/BWSSB runoff methodology,
 * enforcing a 50 mm storage saturation limit: rain exceeding 50 mm overflows
 * directly to stormwater runoff and cannot be stored.
 */
export function calculatePropertyRwh(params: {
  roofAreaSqM: number;
  roofType: RoofMaterialKind;
  stormMm: number;
  annualRainMm?: number;
  monthlyWaterBillInr?: number;
}): PropertyRwhSummary {
  const area = Math.max(10, Number(params.roofAreaSqM) || 0);
  const coeff = ROOF_RUNOFF_COEFFS[params.roofType] ?? ROOF_RUNOFF_COEFFS.rcc;
  const stormMm = Math.max(0, Number(params.stormMm) || 0);
  const annualRainMm = Math.max(0, Number(params.annualRainMm ?? BENGALURU_ANNUAL_RAIN_MM));
  const bill = Math.max(0, Number(params.monthlyWaterBillInr ?? 800));

  const annualLiters = Math.round(annualRainMm * area * coeff * FILTER_EFFICIENCY);
  const storableMm = Math.min(stormMm, MAX_STORABLE_RAIN_MM);
  const overflowMm = Math.max(0, stormMm - MAX_STORABLE_RAIN_MM);
  const isOverflowing = stormMm > MAX_STORABLE_RAIN_MM;

  const stormLiters = Math.round(storableMm * area * coeff * FILTER_EFFICIENCY);
  const grossStormRunoffLiters = Math.round(stormMm * area * coeff);
  const overflowRunoffLiters = Math.round(overflowMm * area);

  const recommendedTankLiters = Math.max(1000, Math.round(stormLiters / 500) * 500);
  const rechargePitsSuggested = Math.max(1, Math.ceil(area / 120));
  const roofAreaSqFt = Math.round(area * SQ_M_TO_SQ_FT);

  const bwssbApplicableNew = roofAreaSqFt >= 1200;
  const bwssbApplicableExisting = roofAreaSqFt >= 2400;

  let bwssbRuleSummary =
    "Below 1,200 sq.ft plot/roof threshold (voluntary RWH still cuts local street runoff).";
  if (bwssbApplicableExisting) {
    bwssbRuleSummary =
      "Mandatory under BWSSB RWH rules (>=2,400 sq.ft / 40x60 site). Non-compliance attracts 50%–100% water/sanitary bill surcharge. Check BWSSB for current rates.";
  } else if (bwssbApplicableNew) {
    bwssbRuleSummary =
      "Mandatory for new buildings (>=1,200 sq.ft / 30x40 site) under BWSSB RWH rules (50%–100% surcharge if non-compliant). Check BWSSB for current rates.";
  }

  return {
    annualLiters,
    stormLiters,
    overflowRunoffLiters,
    grossStormRunoffLiters,
    isOverflowing,
    storableMm,
    overflowMm,
    recommendedTankLiters,
    rechargePitsSuggested,
    roofAreaSqFt,
    bwssbApplicableNew,
    bwssbApplicableExisting,
    bwssbRuleSummary,
    illustrativePenalty50PctInr: Math.round(bill * 0.5),
    illustrativePenalty100PctInr: Math.round(bill),
  };
}

/**
 * Pure neighbourhood / ward-level runoff mitigation calculator.
 */
export function calculateWardRwhImpact(params: {
  stormLitersPerProperty: number;
  overflowLitersPerProperty?: number;
  adoptionPct: number;
  householdsAssumed?: number;
}): WardRwhSummary {
  const householdsAssumed = Math.max(100, Math.round(params.householdsAssumed ?? 1200));
  const adoption = Math.min(100, Math.max(0, Number(params.adoptionPct) || 0));
  const participatingProperties = Math.round(householdsAssumed * (adoption / 100));
  const wardHeldLiters = Math.round(Math.max(0, params.stormLitersPerProperty) * participatingProperties);
  const wardOverflowLiters = Math.round(
    Math.max(0, params.overflowLitersPerProperty ?? 0) * participatingProperties,
  );

  return {
    householdsAssumed,
    participatingProperties,
    wardHeldLiters,
    wardOverflowLiters,
    tankerEquivalents6kL: Math.round(wardHeldLiters / 6000),
  };
}
