/**
 * Rainwater Harvesting (RWH) calculations based on BBMP Bye-laws and BWSSB mandates for Bengaluru.
 */

// Bengaluru average annual rainfall ~ 970 mm
export const BENGALURU_ANNUAL_RAINFALL_MM = 970;

/**
 * @typedef {Object} RWHCalculationInput
 * @property {number} rooftopAreaSqFt
 * @property {number} [openPavedAreaSqFt]
 * @property {number} [occupantsCount]
 * @property {number} [runoffCoeffRoof] - default 0.85 for concrete/metal slab
 */

export function calculateRWH(input) {
  const roofAreaSqFt = Math.max(100, Number(input.rooftopAreaSqFt) || 1200);
  const openAreaSqFt = Math.max(0, Number(input.openPavedAreaSqFt) || 400);
  const occupants = Math.max(1, Number(input.occupantsCount) || 4);
  const coeffRoof = Number(input.runoffCoeffRoof) || 0.85;
  const coeffPaved = 0.65;

  // Conversion: 1 sq.ft = 0.092903 sq.meter
  const roofAreaSqM = roofAreaSqFt * 0.092903;
  const openAreaSqM = openAreaSqFt * 0.092903;

  // Annual harvest volume (liters) = Area (sq.m) * Rainfall (mm) * Runoff Coefficient
  const roofAnnualHarvestLiters = Math.round(roofAreaSqM * BENGALURU_ANNUAL_RAINFALL_MM * coeffRoof);
  const pavedAnnualHarvestLiters = Math.round(openAreaSqM * BENGALURU_ANNUAL_RAINFALL_MM * coeffPaved);
  const totalAnnualLiters = roofAnnualHarvestLiters + pavedAnnualHarvestLiters;

  // Daily water consumption estimate in Bengaluru (135 Liters Per Capita per Day - LPCD)
  const annualDemandLiters = occupants * 135 * 365;
  const selfSufficiencyPct = Math.min(100, Math.round((totalAnnualLiters / annualDemandLiters) * 100));

  // Recommended storage tank capacity based on 25-day dry spell buffer
  const recommendedTankLiters = Math.round(Math.min(25000, Math.max(3000, (roofAnnualHarvestLiters / 365) * 20)));

  // Ground water recharge potential through recharge pit / injection well
  const rechargePotentialLiters = Math.round(totalAnnualLiters * 0.6);

  // Financial savings: BWSSB commercial / residential tanker offset (~ ₹80 per 1000 Liters)
  const annualSavingsINR = Math.round((totalAnnualLiters / 1000) * 85);

  return {
    roofAreaSqFt,
    openAreaSqFt,
    occupants,
    totalAnnualHarvestLiters: totalAnnualLiters,
    recommendedTankCapacityLiters: recommendedTankLiters,
    rechargePotentialLiters,
    selfSufficiencyPct,
    annualSavingsINR,
    bbmpMandatory: roofAreaSqFt >= 1200,
    bbmpComplianceNote: roofAreaSqFt >= 1200
      ? 'Mandatory under BBMP Building Bye-Laws (Rule 32) for plots >= 1200 sq.ft.'
      : 'Voluntary recommended practice for urban groundwater replenishment.'
  };
}
