/**
 * Geocoding & Place Autocomplete Service for Bengaluru & Karnataka
 * Uses LocationIQ if token provided, with instant local hotspot and corridor matching fallback.
 */

const LOCAL_BENGALURU_PLACES = [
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
  { display_name: 'MG Road Metro Station / Brigade Road', lat: 12.9756, lon: 77.6066, locality: 'CBD' },
  { display_name: 'Domlur Intermediate Ring Road Flyover', lat: 12.9609, lon: 77.6387, locality: 'Domlur' }
];

export async function searchPlaces(query) {
  if (!query || query.trim().length < 2) return [];

  const token = import.meta.env.VITE_LOCATIONIQ_TOKEN;
  const cleanQ = query.trim().toLowerCase();

  // 1. Try remote geocoding if token available
  if (token) {
    try {
      const url = `https://api.locationiq.com/v1/autocomplete?key=${token}&q=${encodeURIComponent(query)}&countrycodes=in&viewbox=77.40,13.20,77.85,12.75&bounded=1&limit=5`;
      const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const remoteData = await res.json();
        return remoteData.map((item) => ({
          name: item.display_name.split(',')[0],
          display_name: item.display_name,
          coordinates: [parseFloat(item.lon), parseFloat(item.lat)],
          locality: item.address?.suburb || item.address?.neighbourhood || 'Bengaluru'
        }));
      }
    } catch {
      // Fallback to local places
    }
  }

  // 2. High-speed local fuzzy match
  return LOCAL_BENGALURU_PLACES.filter(
    (p) =>
      p.display_name.toLowerCase().includes(cleanQ) ||
      p.locality.toLowerCase().includes(cleanQ)
  ).map((p) => ({
    name: p.display_name.split(',')[0],
    display_name: p.display_name,
    coordinates: [p.lon, p.lat],
    locality: p.locality
  }));
}
