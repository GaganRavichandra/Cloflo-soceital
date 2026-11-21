import { BENGALURU_HOTSPOTS } from '../config/bengaluruHotspots';

/**
 * Generates an hourly hyetograph multiplier for a 24-hour Bengaluru monsoon convective downpour.
 * Peak cloudburst occurs at T+4h, followed by gradual recession and drainage over 24h.
 */
export function getHyetographMultiplier(hour) {
  const clampedHour = Math.max(0, Math.min(24, hour));
  // Gaussian bell peak centered at T=4.2h with long tail
  const peak = Math.exp(-Math.pow((clampedHour - 4.2) / 3.2, 2));
  // Secondary afternoon squall bump at T=15h
  const afternoonBump = 0.35 * Math.exp(-Math.pow((clampedHour - 15) / 2.5, 2));
  const baseTaper = Math.max(0.04, 1 - clampedHour / 26);
  
  return Math.min(1.6, Math.max(0.05, peak * 1.45 + afternoonBump + baseTaper * 0.1));
}

/**
 * Computes SCS Curve Number runoff depth (mm)
 * S = (25400 / CN) - 254
 * Ia = 0.2 * S
 * Q = (P - Ia)^2 / (P - Ia + S)
 */
export function computeSCS_Runoff(precipitationMm, curveNumber) {
  if (precipitationMm <= 0) return 0;
  const S = (25400 / curveNumber) - 254;
  const Ia = 0.2 * S;
  if (precipitationMm <= Ia) return 0;
  return Math.pow(precipitationMm - Ia, 2) / (precipitationMm - Ia + S);
}

/**
 * Computes complete 24-hour time series timeline for playback dock
 */
export function generate24HourTimeline(baseRainfallRate = 65, mitigationActive = false) {
  const timeline = [];

  for (let hour = 0; hour <= 24; hour++) {
    const multiplier = getHyetographMultiplier(hour);
    const hourlyPrecip = Math.round(baseRainfallRate * multiplier * 10) / 10;
    
    // Effective CN
    const effectiveCN = mitigationActive ? 83.9 : 88.4;
    const runoffMm = Math.round(computeSCS_Runoff(hourlyPrecip, effectiveCN) * 10) / 10;
    
    // Peak discharge (m3/s) across 148.5 sqkm basin
    const discharge = Math.round(((effectiveCN / 100) * hourlyPrecip * 148.5 / 3.6) * 10) / 10;

    // Hotspot depths
    const mitigationFactor = mitigationActive ? 0.48 : 0.0;
    const activeChokePoints = BENGALURU_HOTSPOTS.filter((h) => {
      const depth = runoffMm * h.base_depth_factor * (1 - mitigationFactor);
      return depth >= h.critical_threshold_cm;
    }).length;

    timeline.push({
      hour,
      label: `T+${hour}h`,
      precipitation_mm: hourlyPrecip,
      runoff_mm: runoffMm,
      discharge_m3_s: discharge,
      flooded_hotspots_count: activeChokePoints,
      alert_status: activeChokePoints >= 4 ? 'CRITICAL' : activeChokePoints >= 2 ? 'WARNING' : 'NORMAL'
    });
  }

  return timeline;
}

/**
 * Evaluates instantaneous hydrologic state at hour `t`
 */
export function evaluateInstantaneousState(hour, baseRainfallRate = 65, mitigationActive = false) {
  const multiplier = getHyetographMultiplier(hour);
  const currentRainfall = Math.round(baseRainfallRate * multiplier * 10) / 10;
  const effectiveCN = mitigationActive ? 83.9 : 88.4;
  const runoffMm = computeSCS_Runoff(currentRainfall, effectiveCN);
  const mitigationReduction = mitigationActive ? 0.48 : 0.0;

  const hotspots = BENGALURU_HOTSPOTS.map((h) => {
    const rawDepth = runoffMm * h.base_depth_factor * (1.1 - (h.elevation_m - 870) * 0.012);
    const depth = Math.max(0, Math.round(rawDepth * (1 - mitigationReduction) * 10) / 10);

    let severity = 'SAFE';
    let traffic_status = 'CLEAR';

    if (depth >= 35.0) {
      severity = 'CRITICAL';
      traffic_status = 'IMPASSABLE';
    } else if (depth >= 20.0) {
      severity = 'SEVERE';
      traffic_status = 'IMPASSABLE';
    } else if (depth >= 10.0) {
      severity = 'MODERATE';
      traffic_status = 'CAUTION';
    }

    return {
      ...h,
      water_depth_cm: depth,
      severity,
      traffic_status,
      is_flooded: depth >= h.critical_threshold_cm
    };
  });

  const peakDischarge = Math.round(((effectiveCN / 100) * currentRainfall * 148.5 / 3.6) * 10) / 10;
  const totalVolumeLiters = Math.round((runoffMm * 148.5 * 1000) * 10) / 10;

  return {
    basin_id: 'bellandur_orr_basin',
    name: 'Bellandur–Outer Ring Road Basin',
    total_area_sqkm: 148.5,
    composite_cn: effectiveCN,
    rainfall_rate_mm_hr: currentRainfall,
    simulation_hour: hour,
    mitigation_active: mitigationActive,
    effective_runoff_mm: Math.round(runoffMm * 10) / 10,
    peak_discharge_m3_s: peakDischarge,
    total_volume_million_liters: totalVolumeLiters,
    hotspots
  };
}
