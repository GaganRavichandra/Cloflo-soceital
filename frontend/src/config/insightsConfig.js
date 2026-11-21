/**
 * Centralized adjustable assumptions & configuration constants for SIMULATE & REROUTE analysis.
 * Every numeric radius, threshold, and coefficient below is an adjustable assumption and
 * is displayed in the UI wherever it affects a result.
 */

// Monitored Greater Bengaluru bounding box (matches cityGridSimulation.js)
export const BENGALURU_BOUNDS = {
  minLng: 77.46,
  maxLng: 77.74,
  minLat: 12.85,
  maxLat: 13.11,
};

// Location explanation — surrounding terrain ring (adjustable assumptions)
export const SURROUNDING_ELEV_RADIUS_M = 250; // adjustable assumption
export const SURROUNDING_ELEV_SAMPLES = 8; // adjustable assumption
export const LOWER_THAN_SURROUNDINGS_DELTA_M = -0.5; // adjustable assumption

// Location & route hazard proximity search radii (adjustable assumptions)
export const NEARBY_FLOOD_LOCATION_RADIUS_M = 400; // adjustable assumption
export const NEARBY_SWD_RADIUS_M = 250; // adjustable assumption
export const ROUTE_BBMP_PROXIMITY_M = 300; // adjustable assumption
export const MAX_BLOCK_HOTSPOTS = 3; // adjustable assumption

// Shared city depth grid default clogging assumption (matches Map3D.jsx REROUTE evaluation)
export const CITY_GRID_DEFAULT_CLOGGING_PCT = 50; // adjustable assumption

// Rainwater Harvesting — block-level live calculation (adjustable assumptions)
export const RWH_DEFAULT_RUNOFF_COEFF = 0.8; // adjustable assumption
export const RWH_FLOOD_BLOCK_THRESHOLD_MM = 50; // project flood-condition eligibility threshold (> 50)
export const RWH_MIN_ROOF_AREA_SQM = 20; // adjustable assumption to ignore tiny sheds/fragments

// Road flood fraction sampling step & cap (adjustable assumptions)
export const ROAD_SAMPLE_STEP_M = 40; // adjustable assumption
export const MAX_ROAD_SAMPLES_PER_EDGE = 60; // adjustable assumption

// OpenStreetMap Overpass Essential Services query & cache settings (adjustable assumptions)
export const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';
export const OVERPASS_CACHE_KEY = 'b2w_osm_essential_services_v1';
export const OVERPASS_CACHE_VERSION = 1;
export const OVERPASS_CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days (adjustable assumption)
// Client-side abort for a stalled Overpass request (server query timeout is 25 s) (adjustable assumption)
export const OVERPASS_FETCH_TIMEOUT_MS = 30000;

// Evidence cross-check radius against BBMP historical flood-prone locations (adjustable assumption)
export const BBMP_AGREEMENT_RADIUS_M = 150; // adjustable assumption
