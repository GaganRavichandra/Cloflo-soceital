import {
  BENGALURU_BOUNDS,
  OVERPASS_ENDPOINT,
  OVERPASS_CACHE_KEY,
  OVERPASS_CACHE_VERSION,
  OVERPASS_CACHE_MAX_AGE_MS,
  OVERPASS_FETCH_TIMEOUT_MS,
} from '../../config/insightsConfig';

export const SERVICE_CATEGORY_META = {
  hospital: { label: 'Hospital', color: '#EF4444' },
  clinic: { label: 'Clinic', color: '#F59E0B' },
  school: { label: 'School', color: '#38BDF8' },
  fire_station: { label: 'Fire station', color: '#FB7185' },
};

/**
 * Builds a fast non-regex Overpass query over explicit amenity tags for a given bounding box.
 */
export function buildOverpassQuery(bounds = BENGALURU_BOUNDS) {
  const b = `${bounds.minLat},${bounds.minLng},${bounds.maxLat},${bounds.maxLng}`;
  return `[out:json][timeout:25];
(
  nwr["amenity"="hospital"](${b});
  nwr["amenity"="clinic"](${b});
  nwr["amenity"="school"](${b});
  nwr["amenity"="fire_station"](${b});
);
out center;`;
}

export function parseOverpassElements(elements = []) {
  const facilities = [];
  const seen = new Set();

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const category = el?.tags?.amenity;
    if (!SERVICE_CATEGORY_META[category]) continue;

    const lng = Number(el?.lon ?? el?.center?.lon);
    const lat = Number(el?.lat ?? el?.center?.lat);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;

    const key = `${el.type || 'node'}_${el.id || `${lng.toFixed(5)},${lat.toFixed(5)}`}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const rawName = typeof el.tags?.name === 'string' ? el.tags.name.trim() : '';
    const phone = el.tags?.phone || el.tags?.['contact:phone'] || null;
    const address =
      [el.tags?.['addr:street'], el.tags?.['addr:suburb'], el.tags?.['addr:city']]
        .filter(Boolean)
        .join(', ') || null;

    facilities.push({
      id: key,
      name: rawName || `Unnamed ${SERVICE_CATEGORY_META[category].label.toLowerCase()}`,
      category,
      categoryLabel: SERVICE_CATEGORY_META[category].label,
      color: SERVICE_CATEGORY_META[category].color,
      coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
      phone,
      address,
    });
  }

  return facilities;
}

function getCacheKey(bounds) {
  if (!bounds) return OVERPASS_CACHE_KEY;
  return `${OVERPASS_CACHE_KEY}_${bounds.minLng.toFixed(3)}_${bounds.minLat.toFixed(3)}`;
}

function readCachedFacilities(storage, cacheKey, nowMs) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const raw = storage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      parsed.version !== OVERPASS_CACHE_VERSION ||
      !Array.isArray(parsed.facilities) ||
      typeof parsed.cachedAt !== 'number'
    ) {
      return null;
    }
    if (nowMs - parsed.cachedAt > OVERPASS_CACHE_MAX_AGE_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedFacilities(storage, cacheKey, facilities, cachedAt) {
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    storage.setItem(
      cacheKey,
      JSON.stringify({
        version: OVERPASS_CACHE_VERSION,
        cachedAt,
        facilities,
      })
    );
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

/**
 * Fetches hospitals, clinics, schools, and fire stations via Overpass (scoped to optional `bounds`
 * or full Bengaluru bounds) and caches parsed results in localStorage.
 */
export async function fetchEssentialServices({
  bounds = null,
  fetchImpl = typeof fetch === 'function' ? fetch : null,
  storage = typeof window !== 'undefined' ? window.localStorage : null,
  nowMs = Date.now(),
} = {}) {
  // Reuse full-city cache if available before issuing a block-scoped query
  const cityCached = readCachedFacilities(storage, OVERPASS_CACHE_KEY, nowMs);
  if (cityCached) {
    return {
      ok: true,
      facilities: bounds ? filterFacilitiesInBounds(cityCached.facilities, bounds) : cityCached.facilities,
      cachedAt: cityCached.cachedAt,
      fromCache: true,
      attribution: '© OpenStreetMap contributors',
      error: null,
    };
  }

  const cacheKey = getCacheKey(bounds);
  const blockCached = bounds ? readCachedFacilities(storage, cacheKey, nowMs) : null;
  if (blockCached) {
    return {
      ok: true,
      facilities: blockCached.facilities,
      cachedAt: blockCached.cachedAt,
      fromCache: true,
      attribution: '© OpenStreetMap contributors',
      error: null,
    };
  }

  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      facilities: [],
      cachedAt: null,
      fromCache: false,
      attribution: '© OpenStreetMap contributors',
      error: 'Facility data unavailable',
    };
  }

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const abortTimer = controller
    ? setTimeout(() => controller.abort(), OVERPASS_FETCH_TIMEOUT_MS)
    : null;
  try {
    const query = buildOverpassQuery(bounds || BENGALURU_BOUNDS);
    const res = await fetchImpl(OVERPASS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: `data=${encodeURIComponent(query)}`,
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!res.ok) {
      throw new Error(`Overpass ${res.status}`);
    }
    const json = await res.json();
    const facilities = parseOverpassElements(json?.elements || []);
    const fetchedAt = nowMs;
    writeCachedFacilities(storage, cacheKey, facilities, fetchedAt);

    return {
      ok: true,
      facilities,
      cachedAt: fetchedAt,
      fromCache: false,
      attribution: '© OpenStreetMap contributors',
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      facilities: [],
      cachedAt: null,
      fromCache: false,
      attribution: '© OpenStreetMap contributors',
      error: 'Facility data unavailable',
      diagnostic: err?.name === 'AbortError' ? 'Overpass request timed out' : err?.message || 'Network or Overpass error',
    };
  } finally {
    if (abortTimer) clearTimeout(abortTimer);
  }
}

export function filterFacilitiesInBounds(facilities = [], bounds) {
  if (!Array.isArray(facilities) || !bounds) return [];
  return facilities.filter((f) => {
    const coords = f?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) return false;
    return (
      coords[0] >= bounds.minLng &&
      coords[0] <= bounds.maxLng &&
      coords[1] >= bounds.minLat &&
      coords[1] <= bounds.maxLat
    );
  });
}

export function facilitiesToGeoJSON(facilities = []) {
  return {
    type: 'FeatureCollection',
    features: facilities.map((f) => ({
      type: 'Feature',
      properties: {
        id: f.id,
        name: f.name,
        category: f.category,
        categoryLabel: f.categoryLabel,
        color: f.color,
        phone: f.phone || '',
        address: f.address || '',
        lng: f.coordinates[0],
        lat: f.coordinates[1],
      },
      geometry: {
        type: 'Point',
        coordinates: f.coordinates,
      },
    })),
  };
}
