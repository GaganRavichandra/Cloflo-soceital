/**
 * Presentation-only per-vehicle travel-time multiplier table.
 * Mapbox Directions returns car-based durations (driving-traffic profile),
 * so these factors adjust ONLY the displayed travel time per vehicle profile
 * without altering flood evaluation, hydrology, or route ranking.
 *
 * NOTE: Values below are unsourced placeholder assumptions you can tune freely.
 */
export const VEHICLE_TIME_MULTIPLIERS = {
  STANDARD_CAR: 1.0, // baseline (car traffic)
  SUV_HIGH_CLEARANCE: 1.0, // placeholder assumption
  TWO_WHEELER: 0.8, // placeholder assumption (~20% faster filtering in urban traffic)
  EMERGENCY_VEHICLE: 0.7, // placeholder assumption (~30% faster priority transit)
};

export const VEHICLE_SHORT_LABELS = {
  STANDARD_CAR: 'Standard Car',
  SUV_HIGH_CLEARANCE: 'SUV',
  TWO_WHEELER: 'Two-Wheeler',
  EMERGENCY_VEHICLE: 'Emergency',
};

/**
 * Converts a car-baseline duration in minutes to a display duration for the
 * active vehicle profile. Always returns a whole number >= 1 minute.
 */
export function getVehicleDisplayMinutes(baseDurationMins, vehicleTypeId = 'STANDARD_CAR') {
  const base = Number(baseDurationMins);
  const multiplier = VEHICLE_TIME_MULTIPLIERS[vehicleTypeId] ?? 1.0;
  if (!Number.isFinite(base) || base <= 0) return 1;
  return Math.max(1, Math.round(base * multiplier));
}

export function getVehicleShortLabel(vehicleTypeId = 'STANDARD_CAR') {
  return VEHICLE_SHORT_LABELS[vehicleTypeId] || 'Standard Car';
}
