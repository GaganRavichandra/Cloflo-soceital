import { LOWER_THAN_SURROUNDINGS_DELTA_M } from '../../config/insightsConfig';
import { classifyThreeTierBuildingRisk } from '../geo';

/**
 * Formats a modelled depth in meters with consistent 2-decimal precision (e.g. "0.64 m").
 */
export function formatDepth2(depthM) {
  return `${(Number(depthM) || 0).toFixed(2)} m`;
}

/**
 * Wraps the single-sourced 3-tier classification from geo.js (0.30 / 0.60 / 0.80 m cutoffs)
 * with concise UI labels and tier tone classes.
 */
export function classifyDepthTierMeta(depthM) {
  const base = classifyThreeTierBuildingRisk(depthM);
  if (base.tier === 'CRITICAL') {
    return {
      tier: 'CRITICAL',
      shortLabel: 'Critical',
      color: base.color,
      toneClass: 'tier-critical',
    };
  }
  if (base.tier === 'HIGH') {
    return {
      tier: 'HIGH',
      shortLabel: 'High',
      color: base.color,
      toneClass: 'tier-high',
    };
  }
  if (base.tier === 'MODERATE') {
    return {
      tier: 'MODERATE',
      shortLabel: 'Moderate',
      color: base.color,
      toneClass: 'tier-moderate',
    };
  }
  return {
    tier: 'NONE',
    shortLabel: 'Low / Dry',
    color: null,
    toneClass: 'tier-none',
  };
}

/**
 * Distinguishes between:
 * - 'NONE_24H': all 24h depths < 0.30 m
 * - 'DRY_NOW': active hour < 0.30 m while 24h peak >= 0.30 m
 * - 'FLOODED_NOW': active hour >= 0.30 m
 */
export function getEmptyFloodState(impact) {
  if (!impact) return 'NONE_24H';
  if ((Number(impact.peakDepth24hM) || 0) < 0.30) return 'NONE_24H';
  if ((Number(impact.maxDepthHourM) || 0) < 0.30) return 'DRY_NOW';
  return 'FLOODED_NOW';
}

/**
 * Deterministic 1-sentence summary for the Block Analysis summary header.
 * Omits optional building/road clauses cleanly when zero or unavailable.
 */
export function buildBlockSummarySentence(impact) {
  if (!impact) return 'No flooding modelled in this block for the current inputs (peak 0.00 m).';

  const state = getEmptyFloodState(impact);
  if (state === 'NONE_24H') {
    return `No flooding modelled in this block for the current inputs (peak ${formatDepth2(
      impact.peakDepth24hM
    )}).`;
  }
  if (state === 'DRY_NOW') {
    return `No flooding modelled at hour ${impact.hourIndex}h; 24h peak reaches ${formatDepth2(
      impact.peakDepth24hM
    )} at ${impact.peakHour24h}h.`;
  }

  const lead = `At hour ${impact.hourIndex}h, ${impact.floodedSharePct}% of this block is modelled flooded (max ${formatDepth2(
    impact.maxDepthHourM
  )})`;

  const extras = [];
  const totalBld = Number(impact.buildings?.totalInLoadedTiles) || 0;
  if (totalBld > 0) {
    extras.push(
      `${impact.buildings.exposedTotal} of ${totalBld} loaded buildings potentially exposed`
    );
  }
  const roadKm = Number(impact.roads?.affectedLengthKm) || 0;
  if (roadKm > 0) {
    extras.push(`${roadKm} km of arterial road affected`);
  }

  if (extras.length === 2) {
    return `${lead}, with ${extras[0]} and ${extras[1]}.`;
  }
  if (extras.length === 1) {
    return `${lead}, with ${extras[0]}.`;
  }
  return `${lead}.`;
}

/**
 * Deterministic 1-phrase reason for a hotspot's 1-line summary row.
 * Priority: terrain depression <= -0.5m -> nearby BBMP location -> nearby trunk drain -> modelled ponding.
 */
export function getShortHotspotReason(hotspot) {
  if (!hotspot) return 'Modelled ponding zone';
  if (
    typeof hotspot.deltaZM === 'number' &&
    Number.isFinite(hotspot.deltaZM) &&
    hotspot.deltaZM <= LOWER_THAN_SURROUNDINGS_DELTA_M
  ) {
    return `Low-lying (${Math.abs(hotspot.deltaZM).toFixed(1)} m dip)`;
  }
  if (hotspot.nearbyFloodLocation?.name) {
    return `Near BBMP spot (${hotspot.nearbyFloodLocation.distanceM} m)`;
  }
  if (hotspot.nearbyStormDrain?.hierarchy) {
    return `Near ${hotspot.nearbyStormDrain.hierarchy.toLowerCase()} drain (${hotspot.nearbyStormDrain.distanceM} m)`;
  }
  return 'Modelled ponding depression';
}
