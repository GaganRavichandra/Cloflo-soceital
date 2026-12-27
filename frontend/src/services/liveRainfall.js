import { OPEN_METEO_URL, fetchOpenMeteoForecast } from '../config/apis';

/**
 * Live rainfall across Bengaluru from Open-Meteo, sampled on a 3 x 3 lattice inside the
 * monitored bounds (77.46E-77.74E, 12.85N-13.11N) with ONE multi-location request.
 * Values are the current precipitation (mm over the preceding hour ~ mm/hr).
 */
const SAMPLE_LNGS = [77.52, 77.60, 77.68];
const SAMPLE_LATS = [12.91, 12.98, 13.05];
const CACHE_TTL_MS = 10 * 60 * 1000;

let cache = { at: 0, samples: null };

export function classifyRainfallIntensity(mmHr) {
  if (mmHr === null || mmHr === undefined || !Number.isFinite(Number(mmHr))) {
    return { tier: 'unavailable', label: 'Unavailable', isRaining: false };
  }
  const mm = Math.max(0, Number(mmHr));
  if (mm < 0.1) {
    return { tier: 'dry', label: 'Dry', isRaining: false };
  }
  if (mm < 7.5) {
    return { tier: 'light', label: 'Light', isRaining: true };
  }
  if (mm < 35.5) {
    return { tier: 'moderate', label: 'Moderate', isRaining: true };
  }
  if (mm < 64.5) {
    return { tier: 'heavy', label: 'Heavy', isRaining: true };
  }
  return { tier: 'very_heavy', label: 'Very Heavy', isRaining: true };
}

export async function fetchCityRainSamples(options = {}) {
  const forceFresh = Boolean(options?.forceFresh);
  if (!forceFresh && cache.samples && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.samples;
  }

  const pts = [];
  for (const lat of SAMPLE_LATS) for (const lng of SAMPLE_LNGS) pts.push({ lat, lng });

  const params = new URLSearchParams({
    latitude: pts.map((p) => p.lat).join(','),
    longitude: pts.map((p) => p.lng).join(','),
    current: 'precipitation,rain',
    timezone: 'Asia/Kolkata',
  });

  try {
    const res = await fetch(`${OPEN_METEO_URL}?${params.toString()}`, {
      signal: options?.signal,
    });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const json = await res.json();
    const arr = Array.isArray(json) ? json : [json];
    const samples = arr.map((entry, i) => ({
      lng: pts[i]?.lng,
      lat: pts[i]?.lat,
      precipitationMmHr: Number(entry?.current?.precipitation ?? entry?.current?.rain ?? 0) || 0,
    }));
    cache = { at: Date.now(), samples };
    return samples;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return cache.samples || [];
  }
}

/** Inverse-distance-weighted rainfall at a point from the sampled lattice. */
export function rainfallNearPoint(samples, lng, lat) {
  if (!samples || samples.length === 0) return null;
  let wSum = 0;
  let vSum = 0;
  for (const s of samples) {
    const d = Math.hypot((s.lng - lng) * 0.975, s.lat - lat) + 0.005;
    const w = 1 / (d * d);
    wSum += w;
    vSum += w * s.precipitationMmHr;
  }
  return vSum / wSum;
}

/** Worst-case (max) rainfall at origin, route midpoint and destination. */
export function rainfallAlongCorridor(samples, origin, destination) {
  if (!samples || samples.length === 0) return null;
  const [oLng, oLat] = origin.coordinates;
  const [dLng, dLat] = destination.coordinates;
  const pts = [
    [oLng, oLat],
    [(oLng + dLng) / 2, (oLat + dLat) / 2],
    [dLng, dLat],
  ];
  return Math.max(...pts.map(([lng, lat]) => rainfallNearPoint(samples, lng, lat) || 0));
}

/**
 * Sample live Open-Meteo observation at user location + max across upcoming route points,
 * plus forecast hourly fallback without ever presenting simulated offline data as live.
 *
 * @param {object} [opts]
 * @param {[number, number] | null} [opts.userCoords]
 * @param {[number, number][]} [opts.routeCoordinates]
 * @param {Array<{ timeIso: string; mmHr: number; precipProbPct?: number | null }>} [opts.existingForecastHourly]
 * @param {number | null} [opts.overrideMmHr]
 * @param {AbortSignal} [opts.signal]
 */
export async function fetchRouteWeatherMonitor({
  userCoords,
  routeCoordinates = [],
  existingForecastHourly = [],
  overrideMmHr = null,
  signal,
} = {}) {
  const isSimulated = overrideMmHr !== null && overrideMmHr !== undefined;
  let samples = [];
  let liveAvailable = false;

  try {
    samples = await fetchCityRainSamples({ signal });
    liveAvailable = Array.isArray(samples) && samples.length > 0;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
  }

  let liveUserMmHr = null;
  let liveRoutePeakMmHr = null;
  if (liveAvailable && Array.isArray(userCoords) && userCoords.length >= 2) {
    const val = rainfallNearPoint(samples, userCoords[0], userCoords[1]);
    if (val !== null && Number.isFinite(val)) liveUserMmHr = Number(val.toFixed(1));
  }
  if (liveAvailable && Array.isArray(routeCoordinates) && routeCoordinates.length >= 2) {
    const sampleStep = Math.max(1, Math.floor(routeCoordinates.length / 6));
    let peak = 0;
    for (let i = 0; i < routeCoordinates.length; i += sampleStep) {
      const [lng, lat] = routeCoordinates[i];
      const val = rainfallNearPoint(samples, lng, lat);
      if (val !== null && val > peak) peak = val;
    }
    const last = routeCoordinates[routeCoordinates.length - 1];
    const endVal = rainfallNearPoint(samples, last[0], last[1]);
    if (endVal !== null && endVal > peak) peak = endVal;
    liveRoutePeakMmHr = Number(peak.toFixed(1));
  }

  let forecastHourly = Array.isArray(existingForecastHourly) ? existingForecastHourly : [];
  let forecastAvailable = forecastHourly.length > 0;

  if (!forecastAvailable && Array.isArray(userCoords) && userCoords.length >= 2) {
    try {
      const raw = await fetchOpenMeteoForecast(userCoords[1], userCoords[0], 1);
      const times = Array.isArray(raw?.hourly?.time) ? raw.hourly.time : [];
      const precips = Array.isArray(raw?.hourly?.precipitation) ? raw.hourly.precipitation : [];
      if (times.length > 0 && precips.length > 0) {
        const nowHr = new Date().getHours();
        const slice = [];
        for (let i = 0; i < 3; i++) {
          const idx = Math.min(times.length - 1, nowHr + i);
          slice.push({
            timeIso: times[idx] || '',
            mmHr: Number(precips[idx] ?? 0) || 0,
            precipProbPct:
              raw?.hourly?.precipitation_probability?.[idx] != null
                ? Number(raw.hourly.precipitation_probability[idx])
                : null,
          });
        }
        forecastHourly = slice;
        forecastAvailable = true;
      }
    } catch {
      forecastAvailable = false;
    }
  }

  const forecastPeakMmHr = forecastAvailable
    ? Math.max(0, ...forecastHourly.map((h) => Number(h?.mmHr) || 0))
    : null;

  let effectiveMmHr = null;
  let source = 'unavailable';
  if (isSimulated) {
    effectiveMmHr = Math.max(0, Number(overrideMmHr));
    source = 'simulated';
  } else if (liveAvailable) {
    effectiveMmHr = liveRoutePeakMmHr ?? liveUserMmHr ?? 0;
    source = 'live';
  } else if (forecastAvailable) {
    effectiveMmHr = forecastPeakMmHr;
    source = 'forecast';
  }

  const classification = classifyRainfallIntensity(effectiveMmHr);
  const asOfTime = new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return {
    source, // 'live' | 'forecast' | 'simulated' | 'unavailable'
    asOfTime,
    userMmHr: isSimulated ? effectiveMmHr : liveUserMmHr,
    routePeakMmHr: effectiveMmHr,
    forecastHourly,
    forecastPeakMmHr,
    classification,
    available: source !== 'unavailable',
  };
}
