/**
 * Adjustable assumptions & calibration constants for HARVEST mode
 * (Area-Specific Rainwater Harvesting (RWH) Engine).
 */

// Map zoom level ensured before querying Mapbox composite vector-tile building footprints
export const HARVEST_QUERY_ZOOM = 15.8; // adjustable assumption

// Standard filtration & collection parameters matching the RWH Engine spec
export const RWH_FILTER_EFFICIENCY = 0.9; // 90% filter efficiency
export const RWH_DEFAULT_PRECIP_MM = 50; // adjustable default storm event depth (mm)
export const RWH_PRECIP_MIN_MM = 10;
export const RWH_PRECIP_MAX_MM = 200;

export const RWH_PRECIP_TICKS = [
  { mm: 25, label: '25 mm (Shower)' },
  { mm: 75, label: '75 mm (Heavy)' },
  { mm: 150, label: '150 mm (Monsoon)' },
];

export const RWH_COVERAGE_PRESETS = [
  { pct: 15, label: 'Suburban (15%)' },
  { pct: 40, label: 'Residential (40%)' },
  { pct: 70, label: 'Commercial (70%)' },
];

export const RWH_DEFAULT_FALLBACK_COVERAGE_PCT = 40; // Residential assumption if no footprints found

export const RWH_MATERIALS = [
  {
    id: 'rcc',
    label: 'Flat RCC Concrete',
    c: 0.85,
    efficiency: RWH_FILTER_EFFICIENCY,
  },
  {
    id: 'metal',
    label: 'Corrugated Metal',
    c: 0.9,
    efficiency: RWH_FILTER_EFFICIENCY,
  },
  {
    id: 'tiles',
    label: 'Mangalore Clay Tiles',
    c: 0.75,
    efficiency: RWH_FILTER_EFFICIENCY,
  },
];

// Occupancy & non-potable supply assumptions for the collected runoff estimate
export const RWH_ROOF_SQM_PER_OCCUPANT = 35; // adjustable assumption
export const RWH_NON_POTABLE_LPCD = 45; // adjustable assumption (litres/person/day)
export const RWH_SUMP_EVENT_MULTIPLIER = 1.0; // adjustable assumption (1.0x single-event buffer)
