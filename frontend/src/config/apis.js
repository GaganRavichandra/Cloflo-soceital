/**
 * Centralized API Configuration & Ready-to-Use Client Helpers
 *
 * Security Notes:
 * 1. Keep `frontend/.env` in `.gitignore` so tokens are never committed to version control.
 * 2. Restrict `VITE_LOCATIONIQ_TOKEN` and `VITE_MAPBOX_TOKEN` by allowed HTTP referrers
 *    in their respective developer dashboards.
 * 3. Keep secret keys (such as `OPENWEATHER_API_KEY`) server-side in production deployments.
 */

// ---------------------------------------------------------------------------
// 1. Mapbox GL JS Configuration & Camera Views
// ---------------------------------------------------------------------------
export const MAPBOX_TOKEN = (import.meta.env.VITE_MAPBOX_TOKEN || '').trim();

export const MAPBOX_CONFIG = {
  token: MAPBOX_TOKEN,
  style: 'mapbox://styles/mapbox/dark-v11',
  // Mapbox official terrain DEM raster source (alias: mapbox://mapbox-terrain-dem-v1)
  terrainDemUrl: 'mapbox://mapbox.mapbox-terrain-dem-v1',
  terrainDemAlias: 'mapbox://mapbox-terrain-dem-v1',
  terrainExaggeration: 1.5,
  center: [77.5946, 12.9716], // Bengaluru
};

export const CAMERA_VIEWS = {
  angled3D: {
    id: 'angled3D',
    label: '3D View',
    center: [77.5946, 12.9716],
    zoom: 14.5,
    pitch: 55,
    bearing: -15,
    duration: 1200,
  },
  topDown3D: {
    id: 'topDown3D',
    label: 'Top View',
    center: [77.5946, 12.9716],
    zoom: 14.5,
    pitch: 0,
    bearing: 0,
    duration: 1200,
  },
};

export const SEARCH_RESULT_ZOOM = 16;
// LocationIQ free-tier limit is 2 req/sec; >=550ms debounce + AbortController prevents 429 bursts.
export const SEARCH_DEBOUNCE_MS = 550;
export const SEARCH_REQUEST_TIMEOUT_MS = 6000;
export const SEARCH_RETRY_BACKOFF_MS = 650;
export const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
export const SEARCH_MAX_RESULTS = 5;
// Canonical SW-to-NE viewbox (min_lon,min_lat,max_lon,max_lat) biasing Greater Bengaluru results.
export const SEARCH_VIEWBOX = '77.40,12.75,77.85,13.20';
export const CONTROL_STACK_ZOOM_IDLE_MS = 1800;

// Geolocation ("Locate Me") refinement & accuracy thresholds (adjustable assumptions)
export const LOCATE_TIMEOUT_MS = 10000;
export const LOCATE_REFINE_WINDOW_MS = 10000;
export const LOCATE_TARGET_ACCURACY_M = 50;
export const LOCATE_APPROXIMATE_THRESHOLD_M = 500;

export function hasValidMapboxToken(token = MAPBOX_TOKEN) {
  return Boolean(
    token &&
      token.startsWith('pk.') &&
      !token.includes('example') &&
      !token.includes('your_mapbox_public_token_here')
  );
}

// ---------------------------------------------------------------------------
// 2. LocationIQ Configuration & Client Helpers
// NOTE: Keep .env in .gitignore and restrict this token by HTTP referrers in LocationIQ.
// ---------------------------------------------------------------------------
export const LOCATIONIQ_CONFIG = {
  token: (import.meta.env.VITE_LOCATIONIQ_TOKEN || '').trim(),
  baseUrl: 'https://us1.locationiq.com/v1',
};

/**
 * Forward geocode a search query via LocationIQ (biased to Bengaluru / Karnataka).
 */
export async function searchLocationIQ(query, options = {}) {
  if (!LOCATIONIQ_CONFIG.token) {
    throw new Error('VITE_LOCATIONIQ_TOKEN is not configured in frontend/.env');
  }
  const params = new URLSearchParams({
    key: LOCATIONIQ_CONFIG.token,
    q: query,
    format: 'json',
    limit: String(options.limit || 5),
    countrycodes: options.countrycodes || 'in',
    viewbox: options.viewbox || SEARCH_VIEWBOX,
  });
  const response = await fetch(`${LOCATIONIQ_CONFIG.baseUrl}/search?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`LocationIQ search failed with status ${response.status}`);
  }
  return response.json();
}

/**
 * Reverse geocode coordinates ([lng, lat]) via LocationIQ.
 */
export async function reverseGeocodeLocationIQ(lng, lat) {
  if (!LOCATIONIQ_CONFIG.token) {
    throw new Error('VITE_LOCATIONIQ_TOKEN is not configured in frontend/.env');
  }
  const params = new URLSearchParams({
    key: LOCATIONIQ_CONFIG.token,
    lon: String(lng),
    lat: String(lat),
    format: 'json',
  });
  const response = await fetch(`${LOCATIONIQ_CONFIG.baseUrl}/reverse?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`LocationIQ reverse geocode failed with status ${response.status}`);
  }
  return response.json();
}

// ---------------------------------------------------------------------------
// 3. Open-Meteo Forecast Client Helper (No API key required)
// ---------------------------------------------------------------------------
export const OPEN_METEO_URL =
  import.meta.env.VITE_OPEN_METEO_URL || 'https://api.open-meteo.com/v1/forecast';

/**
 * Fetch live & hourly weather/precipitation forecast from Open-Meteo for given coordinates.
 */
export async function fetchOpenMeteoForecast(
  lat = 12.9716,
  lng = 77.5946,
  forecastDays = 1
) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: 'temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,precipitation_probability,precipitation,rain,weather_code',
    forecast_days: String(forecastDays),
    timezone: 'Asia/Kolkata',
  });
  const response = await fetch(`${OPEN_METEO_URL}?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Open-Meteo request failed with status ${response.status}`);
  }
  return response.json();
}

// ---------------------------------------------------------------------------
// 4. OpenWeather Configuration Placeholder
// NOTE: Keep secret keys (OPENWEATHER_API_KEY) server-side when deploying to production.
// ---------------------------------------------------------------------------
export const OPENWEATHER_CONFIG = {
  apiKey: (import.meta.env.VITE_OPENWEATHER_API_KEY || '').trim(),
  baseUrl: 'https://api.openweathermap.org/data/2.5',
};

export async function fetchOpenWeatherCurrent(lat = 12.9716, lng = 77.5946) {
  if (!OPENWEATHER_CONFIG.apiKey) {
    throw new Error(
      'OpenWeather API key is not set. Keep OPENWEATHER_API_KEY server-side in production.'
    );
  }
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    appid: OPENWEATHER_CONFIG.apiKey,
    units: 'metric',
  });
  const response = await fetch(`${OPENWEATHER_CONFIG.baseUrl}/weather?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`OpenWeather request failed with status ${response.status}`);
  }
  return response.json();
}

// ---------------------------------------------------------------------------
// 5. ISRO Bhuvan WMS Geospatial Helper
// Ready for future thematic/hydrology layer toggles.
// ---------------------------------------------------------------------------
export const BHUVAN_WMS_URL =
  import.meta.env.VITE_BHUVAN_WMS_URL || 'https://bhuvan-vec1.nrsc.gov.in/bhuvan/wms';

/**
 * Builds a Mapbox GL JS compatible WMS raster tile URL template for ISRO Bhuvan layers.
 */
export function buildBhuvanWmsTileUrl(layerName = 'lulc:KA_LULC50K_1516') {
  const params = [
    'SERVICE=WMS',
    'VERSION=1.1.1',
    'REQUEST=GetMap',
    `LAYERS=${encodeURIComponent(layerName)}`,
    'STYLES=',
    'FORMAT=image/png',
    'TRANSPARENT=true',
    'SRS=EPSG:3857',
    'WIDTH=256',
    'HEIGHT=256',
    'BBOX={bbox-epsg-3857}',
  ];
  return `${BHUVAN_WMS_URL}?${params.join('&')}`;
}
