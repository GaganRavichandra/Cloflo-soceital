import {
  SEARCH_REQUEST_TIMEOUT_MS,
  SEARCH_RETRY_BACKOFF_MS,
  SEARCH_CACHE_TTL_MS,
  SEARCH_MAX_RESULTS,
  SEARCH_VIEWBOX,
} from '../config/apis';

/**
 * Geocoding & Place Autocomplete Service for Bengaluru & Karnataka.
 * Shares debounce-compatible autocomplete + full-name forward-geocode fallback,
 * AbortController cancellation, Retry-After handling, short-TTL caching,
 * and deduplicated local Bengaluru fallback across all search inputs.
 */

const LOCAL_BENGALURU_PLACES = [
  { display_name: 'MG Road Metro Station & Boulevard, CBD', lat: 12.9756, lon: 77.6066, locality: 'MG Road' },
  { display_name: 'Brigade Road / Church Street, off MG Road', lat: 12.9736, lon: 77.6074, locality: 'MG Road' },
  { display_name: 'Trinity Circle / Halasuru, MG Road East', lat: 12.9729, lon: 77.6170, locality: 'MG Road' },
  { display_name: 'Vidhana Soudha / Cubbon Park, CBD', lat: 12.9794, lon: 77.5908, locality: 'CBD' },
  { display_name: 'EcoSpace Business Park, Outer Ring Road, Bellandur', lat: 12.9260, lon: 77.6848, locality: 'Bellandur' },
  { display_name: 'Central Silk Board Junction, Hosur Road / ORR', lat: 12.9177, lon: 77.6238, locality: 'Silk Board' },
  { display_name: 'Indiranagar 100 Feet Road & Metro Station', lat: 12.9784, lon: 77.6408, locality: 'Indiranagar' },
  { display_name: 'Koramangala 4th Block, Sony World Junction', lat: 12.9345, lon: 77.6265, locality: 'Koramangala' },
  { display_name: 'Marathahalli Bridge & Multiplex', lat: 12.9562, lon: 77.7011, locality: 'Marathahalli' },
  { display_name: 'Rainbow Drive Layout, Sarjapur Road', lat: 12.9114, lon: 77.7025, locality: 'Sarjapur Road' },
  { display_name: 'Manyata Tech Park, Nagavara Outer Ring Road', lat: 13.0478, lon: 77.6208, locality: 'Nagavara' },
  { display_name: 'Hebbal Flyover & Esteem Mall, Bellary Road', lat: 13.0358, lon: 77.5970, locality: 'Hebbal' },
  { display_name: 'HSR Layout Sector 1, Agara Lake Junction', lat: 12.9212, lon: 77.6335, locality: 'HSR Layout' },
  { display_name: 'Whitefield ITPL Main Road', lat: 12.9850, lon: 77.7310, locality: 'Whitefield' },
  { display_name: 'Kempegowda International Airport (BLR)', lat: 13.1986, lon: 77.7066, locality: 'Devanahalli' },
  { display_name: 'Electronic City Phase 1, Elevated Expressway', lat: 12.8452, lon: 77.6602, locality: 'Electronic City' },
  { display_name: 'Domlur Intermediate Ring Road Flyover', lat: 12.9609, lon: 77.6387, locality: 'Domlur' },
  { display_name: 'Majestic / Kempegowda Bus Station & Metro', lat: 12.9767, lon: 77.5713, locality: 'Majestic' },
  { display_name: 'KR Puram Cable Bridge & Tin Factory', lat: 13.0012, lon: 77.6745, locality: 'KR Puram' },
  { display_name: 'BTM Layout 2nd Stage, Udupi Garden Junction', lat: 12.9166, lon: 77.6101, locality: 'BTM Layout' },
  { display_name: 'Jayanagar 4th Block Shopping Complex', lat: 12.9250, lon: 77.5838, locality: 'Jayanagar' },
  { display_name: 'Yeshwanthpur Circle & Metro Station', lat: 13.0238, lon: 77.5529, locality: 'Yeshwanthpur' },
  { display_name: 'Ulsoor Lake & Kensington Road', lat: 12.9814, lon: 77.6197, locality: 'Ulsoor' },
  { display_name: 'HAL Old Airport Road, Murugeshpalya', lat: 12.9592, lon: 77.6578, locality: 'HAL' },
];

const LOCATIONIQ_PLACEHOLDER_PATTERNS = [
  'your_locationiq',
  'your-locationiq',
  'placeholder',
  'example',
  'changeme',
];

const CITY_STOP_WORDS = new Set(['bengaluru', 'bangalore', 'karnataka', 'india']);

const searchCache = new Map();

export function clearSearchCache() {
  searchCache.clear();
}

export function isValidLocationIQToken(rawToken) {
  if (typeof rawToken !== 'string') return false;
  const trimmed = rawToken.trim();
  if (!trimmed || trimmed.length < 8) return false;
  const lower = trimmed.toLowerCase();
  return !LOCATIONIQ_PLACEHOLDER_PATTERNS.some((p) => lower.includes(p));
}

export function normalizePlaceResult(item) {
  if (!item) return null;
  const lon = Array.isArray(item.coordinates) ? Number(item.coordinates[0]) : Number(item.lon);
  const lat = Array.isArray(item.coordinates) ? Number(item.coordinates[1]) : Number(item.lat);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  const displayName = String(item.display_name || item.name || '').trim();
  if (!displayName) return null;
  const primary = String(item.name || displayName.split(',')[0] || displayName).trim();
  return {
    name: primary,
    display_name: displayName,
    coordinates: [lon, lat],
    locality: item.locality || item.address?.suburb || item.address?.neighbourhood || 'Bengaluru',
  };
}

export function deduplicatePlaces(places = [], limit = SEARCH_MAX_RESULTS) {
  const seen = new Set();
  const out = [];
  for (const raw of places) {
    const item = normalizePlaceResult(raw);
    if (!item) continue;
    const key = `${item.name.toLowerCase()}::${item.coordinates[0].toFixed(3)},${item.coordinates[1].toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

export function matchLocalBengaluruPlaces(query, limit = SEARCH_MAX_RESULTS) {
  const rawLower = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (rawLower.length < 2) return [];

  const allTokens = rawLower
    .replace(/[,./()&-]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const significantTokens = allTokens.filter((t) => !CITY_STOP_WORDS.has(t));
  const queryTokens = significantTokens.length > 0 ? significantTokens : allTokens;
  if (queryTokens.length === 0) return [];

  const scored = [];
  for (const p of LOCAL_BENGALURU_PLACES) {
    const haystack = `${p.display_name} ${p.locality}`.toLowerCase();
    if (haystack.includes(rawLower)) {
      scored.push({ place: p, score: 100 });
      continue;
    }
    const matched = queryTokens.filter((tok) => haystack.includes(tok));
    if (matched.length === queryTokens.length) {
      scored.push({ place: p, score: 80 + matched.length });
    } else if (queryTokens.length > 1 && matched.length > 0) {
      // Partial token match only ranks below complete matches so multi-word queries don't miss full names
      scored.push({ place: p, score: matched.length * 10 });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored
    .slice(0, limit)
    .map(({ place }) => normalizePlaceResult(place))
    .filter(Boolean);
}

/**
 * LocationIQ /v1/autocomplete endpoint using canonical SW-to-NE viewbox bias (no bounded=1).
 */
export function buildLocationIQAutocompleteUrl(query, token, limit = SEARCH_MAX_RESULTS) {
  const params = new URLSearchParams({
    key: token,
    q: query.trim(),
    countrycodes: 'in',
    viewbox: SEARCH_VIEWBOX,
    dedupe: '1',
    limit: String(limit),
  });
  return `https://api.locationiq.com/v1/autocomplete?${params.toString()}`;
}

/**
 * LocationIQ /v1/search forward-geocode endpoint used when autocomplete returns empty on full names.
 */
export function buildLocationIQSearchUrl(query, token, limit = SEARCH_MAX_RESULTS) {
  const params = new URLSearchParams({
    key: token,
    q: query.trim(),
    format: 'json',
    countrycodes: 'in',
    viewbox: SEARCH_VIEWBOX,
    dedupe: '1',
    addressdetails: '1',
    limit: String(limit),
  });
  return `https://us1.locationiq.com/v1/search?${params.toString()}`;
}

export function parseRetryAfterMs(headers, fallbackMs = SEARCH_RETRY_BACKOFF_MS) {
  const raw =
    headers && typeof headers.get === 'function'
      ? headers.get('Retry-After') || headers.get('retry-after')
      : null;
  if (!raw) return fallbackMs;
  const secs = Number(raw);
  if (Number.isFinite(secs) && secs >= 0) {
    return Math.min(3000, Math.max(100, Math.round(secs * 1000)));
  }
  const targetMs = Date.parse(raw);
  if (Number.isFinite(targetMs)) {
    return Math.min(3000, Math.max(100, targetMs - Date.now()));
  }
  return fallbackMs;
}

function waitCancellable(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const err = new Error('Aborted');
      err.name = 'AbortError';
      reject(err);
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener?.('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      const err = new Error('Aborted');
      err.name = 'AbortError';
      reject(err);
    };
    signal?.addEventListener?.('abort', onAbort, { once: true });
  });
}

async function fetchLocationIQEndpoint({ url, signal, fetchImpl, timeoutMs, backoffMs }) {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (signal?.aborted) {
      const err = new Error('Aborted');
      err.name = 'AbortError';
      throw err;
    }

    const reqController = new AbortController();
    const timeoutId = setTimeout(() => reqController.abort('timeout'), timeoutMs);
    const onExternalAbort = () => reqController.abort('caller');
    signal?.addEventListener?.('abort', onExternalAbort, { once: true });

    let response;
    try {
      response = await fetchImpl(url, { signal: reqController.signal });
    } catch (err) {
      clearTimeout(timeoutId);
      signal?.removeEventListener?.('abort', onExternalAbort);
      if (signal?.aborted) {
        const abortErr = new Error('Aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      if (attempt === 0) {
        await waitCancellable(backoffMs, signal);
        continue;
      }
      return { ok: false, code: 'NETWORK_ERROR', status: 0, items: [] };
    }

    clearTimeout(timeoutId);
    signal?.removeEventListener?.('abort', onExternalAbort);

    if (response.ok) {
      try {
        const data = await response.json();
        const rawList = Array.isArray(data) ? data : [];
        const items = rawList.map(normalizePlaceResult).filter(Boolean);
        return { ok: true, status: response.status, items };
      } catch {
        return { ok: false, code: 'PARSE_ERROR', status: response.status, items: [] };
      }
    }

    if (response.status === 404) {
      // LocationIQ returns HTTP 404 when query produces zero geocoding matches
      return { ok: true, status: 404, items: [] };
    }

    if (response.status === 401 || response.status === 403) {
      return { ok: false, code: 'AUTH_ERROR', status: response.status, items: [] };
    }

    if ((response.status === 429 || response.status >= 500) && attempt === 0) {
      const waitMs = parseRetryAfterMs(response.headers, backoffMs);
      await waitCancellable(waitMs, signal);
      continue;
    }

    return {
      ok: false,
      code: response.status === 429 ? 'RATE_LIMIT' : 'HTTP_ERROR',
      status: response.status,
      items: [],
    };
  }

  return { ok: false, code: 'NETWORK_ERROR', status: 0, items: [] };
}

/**
 * Shared Bengaluru location search with status, fallback merge, full-name forward-geocode fallback,
 * AbortController support, single transient/429 retry, and short-TTL query caching.
 */
export async function searchPlacesDetailed(query, options = {}) {
  const trimmed = typeof query === 'string' ? query.trim() : '';
  if (trimmed.length < 2) {
    return { status: 'too_short', results: [], error: null, source: 'none' };
  }

  const limit = Math.max(1, Number(options.limit) || SEARCH_MAX_RESULTS);
  const nowMs = options.nowMs ?? Date.now();
  const normalizedKey = `${limit}::${trimmed.toLowerCase().replace(/\s+/g, ' ')}`;

  const cached = searchCache.get(normalizedKey);
  if (cached && nowMs - cached.at < SEARCH_CACHE_TTL_MS) {
    return {
      status: 'ok',
      results: cached.results,
      error: null,
      source: 'cache',
    };
  }

  const token =
    options.token !== undefined
      ? String(options.token || '').trim()
      : String(import.meta.env?.VITE_LOCATIONIQ_TOKEN || '').trim();
  const fetchImpl =
    options.fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  const localMatches = matchLocalBengaluruPlaces(trimmed, limit);

  if (!isValidLocationIQToken(token) || typeof fetchImpl !== 'function') {
    const out = {
      status: isValidLocationIQToken(token) ? 'error' : 'fallback',
      results: localMatches,
      error: isValidLocationIQToken(token)
        ? 'Search is temporarily unavailable, showing nearby saved places.'
        : 'Location search key missing, showing nearby saved places.',
      source: 'local',
    };
    return out;
  }

  const timeoutMs = options.timeoutMs ?? SEARCH_REQUEST_TIMEOUT_MS;
  const backoffMs = options.backoffMs ?? SEARCH_RETRY_BACKOFF_MS;

  const autoRes = await fetchLocationIQEndpoint({
    url: buildLocationIQAutocompleteUrl(trimmed, token, limit),
    signal: options.signal,
    fetchImpl,
    timeoutMs,
    backoffMs,
  });

  if (!autoRes.ok) {
    const msg =
      autoRes.code === 'AUTH_ERROR'
        ? 'Search key was rejected, showing nearby saved places.'
        : 'Search is temporarily unavailable, showing nearby saved places.';
    return {
      status: 'error',
      results: localMatches,
      error: localMatches.length > 0 ? msg : 'Search is temporarily unavailable. Check your connection and try again.',
      errorCode: autoRes.code,
      httpStatus: autoRes.status,
      source: 'local',
    };
  }

  let remoteItems = autoRes.items;
  let source = 'autocomplete';

  // Full-name fallback: if /v1/autocomplete finds nothing on a multi-character place name, try /v1/search
  if (remoteItems.length === 0 && trimmed.length >= 4) {
    const searchRes = await fetchLocationIQEndpoint({
      url: buildLocationIQSearchUrl(trimmed, token, limit),
      signal: options.signal,
      fetchImpl,
      timeoutMs,
      backoffMs,
    });
    if (!searchRes.ok) {
      return {
        status: 'error',
        results: localMatches,
        error:
          localMatches.length > 0
            ? 'Search is temporarily unavailable, showing nearby saved places.'
            : 'Search is temporarily unavailable. Check your connection and try again.',
        errorCode: searchRes.code,
        httpStatus: searchRes.status,
        source: 'local',
      };
    }
    remoteItems = searchRes.items;
    if (remoteItems.length > 0) source = 'search';
  }

  // Merge deduplicated local places when remote returns fewer than dropdown limit
  const merged =
    remoteItems.length < limit && localMatches.length > 0
      ? deduplicatePlaces([...remoteItems, ...localMatches], limit)
      : deduplicatePlaces(remoteItems, limit);

  searchCache.set(normalizedKey, { at: nowMs, results: merged });
  return {
    status: 'ok',
    results: merged,
    error: null,
    source: remoteItems.length > 0 ? source : localMatches.length > 0 ? 'local' : 'empty',
  };
}

export async function searchPlaces(query, options = {}) {
  const out = await searchPlacesDetailed(query, options);
  return out.results;
}
