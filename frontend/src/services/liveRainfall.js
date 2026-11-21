import { OPEN_METEO_URL } from '../config/apis';

/**
 * Live rainfall across Bengaluru from Open-Meteo, sampled on a 3 x 3 lattice inside the
 * monitored bounds (77.46E-77.74E, 12.85N-13.11N) with ONE multi-location request.
 * Values are the current precipitation (mm over the preceding hour ~ mm/hr).
 */
const SAMPLE_LNGS = [77.52, 77.60, 77.68];
const SAMPLE_LATS = [12.91, 12.98, 13.05];
const CACHE_TTL_MS = 10 * 60 * 1000;

let cache = { at: 0, samples: null };

export async function fetchCityRainSamples() {
  if (cache.samples && Date.now() - cache.at < CACHE_TTL_MS) return cache.samples;

  const pts = [];
  for (const lat of SAMPLE_LATS) for (const lng of SAMPLE_LNGS) pts.push({ lat, lng });

  const params = new URLSearchParams({
    latitude: pts.map((p) => p.lat).join(','),
    longitude: pts.map((p) => p.lng).join(','),
    current: 'precipitation,rain',
    timezone: 'Asia/Kolkata',
  });

  try {
    const res = await fetch(`${OPEN_METEO_URL}?${params.toString()}`);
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
  } catch {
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
