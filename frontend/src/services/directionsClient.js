import { MAPBOX_TOKEN, hasValidMapboxToken } from '../config/apis';

/**
 * Real road-following routes from the Mapbox Directions API (driving-traffic profile,
 * so durations reflect live traffic). Returns up to 3 alternatives, fastest first.
 *
 * Returns [] (never throws) when the token is missing or the request fails, so callers
 * can fall back to the approximate road-graph geometry.
 */
export async function fetchDirectionsRoutes(origin, destination, { signal } = {}) {
  if (!hasValidMapboxToken(MAPBOX_TOKEN)) return [];
  if (!origin?.coordinates || !destination?.coordinates) return [];

  const [oLng, oLat] = origin.coordinates;
  const [dLng, dLat] = destination.coordinates;
  const coords = `${oLng},${oLat};${dLng},${dLat}`;

  const attempt = async (alternatives) => {
    const params = new URLSearchParams({
      alternatives: String(alternatives),
      geometries: 'geojson',
      overview: 'full',
      steps: 'false',
      access_token: MAPBOX_TOKEN,
    });
    const url = `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coords}?${params.toString()}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Directions ${res.status}`);
    return res.json();
  };

  try {
    let data;
    try {
      data = await attempt(3);
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      data = await attempt(true);
    }
    if (!Array.isArray(data?.routes)) return [];
    return data.routes
      .filter((r) => r?.geometry?.coordinates?.length >= 2)
      .map((r) => ({
        coordinates: r.geometry.coordinates,
        distance_km: Math.round((r.distance / 1000) * 10) / 10,
        duration_mins: Math.max(1, Math.round(r.duration / 60)),
        source: 'MAPBOX_DIRECTIONS_TRAFFIC',
      }));
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return [];
  }
}
