import { MAPBOX_TOKEN, hasValidMapboxToken } from '../config/apis';

/**
 * Real road-following routes from the Mapbox Directions API (driving-traffic profile,
 * so durations reflect live traffic). Returns up to 3 alternatives, fastest first.
 *
 * Returns [] (never throws) when the token is missing or the request fails, so callers
 * can fall back to the approximate road-graph geometry.
 *
 * @param {{ coordinates?: [number, number] }} origin
 * @param {{ coordinates?: [number, number] }} destination
 * @param {{ signal?: AbortSignal; originHeadingDeg?: number | null }} [opts]
 */
export async function fetchDirectionsRoutes(
  origin,
  destination,
  { signal, originHeadingDeg = null } = {},
) {
  if (!hasValidMapboxToken(MAPBOX_TOKEN)) return [];
  if (!origin?.coordinates || !destination?.coordinates) return [];

  const [oLng, oLat] = origin.coordinates;
  const [dLng, dLat] = destination.coordinates;
  const coords = `${oLng},${oLat};${dLng},${dLat}`;

  const parseRoutes = (data) => {
    if (!Array.isArray(data?.routes)) return [];
    return data.routes
      .filter((r) => r?.geometry?.coordinates?.length >= 2)
      .map((r) => {
        const steps = Array.isArray(r.legs)
          ? r.legs.flatMap((leg) =>
              Array.isArray(leg?.steps)
                ? leg.steps.map((s) => ({
                    instruction:
                      s?.maneuver?.instruction ||
                      (s?.name ? `Continue on ${s.name}` : 'Continue on route'),
                    distanceM: Math.max(0, Number(s?.distance) || 0),
                    durationS: Math.max(0, Number(s?.duration) || 0),
                    maneuverType: s?.maneuver?.type || 'continue',
                    maneuverModifier: s?.maneuver?.modifier || '',
                    location: Array.isArray(s?.maneuver?.location)
                      ? s.maneuver.location
                      : null,
                    streetName: typeof s?.name === 'string' ? s.name : '',
                  }))
                : [],
            )
          : [];
        return {
          coordinates: r.geometry.coordinates,
          distance_km: Math.round((r.distance / 1000) * 10) / 10,
          duration_mins: Math.max(1, Math.round(r.duration / 60)),
          steps,
          source: 'MAPBOX_DIRECTIONS_TRAFFIC',
        };
      });
  };

  const attempt = async (profile, useBearing) => {
    const params = new URLSearchParams({
      alternatives: 'true',
      geometries: 'geojson',
      overview: 'full',
      steps: 'true',
      continue_straight: 'false',
      access_token: MAPBOX_TOKEN,
    });
    if (useBearing && typeof originHeadingDeg === 'number' && Number.isFinite(originHeadingDeg)) {
      const norm = Math.round(((originHeadingDeg % 360) + 360) % 360);
      params.set('bearings', `${norm},60;`);
    }
    const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coords}?${params.toString()}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Directions ${res.status}`);
    return res.json();
  };

  try {
    let routes = [];
    const hasHeading = typeof originHeadingDeg === 'number' && Number.isFinite(originHeadingDeg);

    // 1. Live traffic profile (with heading snap when moving, then cleanly without)
    try {
      const data = await attempt('driving-traffic', hasHeading);
      routes = parseRoutes(data);
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }

    if (routes.length === 0 && hasHeading) {
      try {
        const data = await attempt('driving-traffic', false);
        routes = parseRoutes(data);
      } catch (err) {
        if (err?.name === 'AbortError') throw err;
      }
    }

    // 2. Standard road-following driving profile fallback if traffic profile failed
    if (routes.length === 0) {
      try {
        const data = await attempt('driving', false);
        routes = parseRoutes(data);
      } catch (err) {
        if (err?.name === 'AbortError') throw err;
      }
    }

    return routes;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return [];
  }
}
