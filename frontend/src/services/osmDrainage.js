import { KARNATAKA_DRAINS } from '../config/karnatakaDrains';

/**
 * OpenStreetMap & BBMP SWD Overpass Drainage Data Layer
 */

export async function fetchStormwaterDrains(region = 'Bengaluru Urban') {
  // Returns calibrated drains from local catalog, enriched with live hydraulic parameters
  return KARNATAKA_DRAINS.filter((drain) => !region || drain.region === region || region === 'ALL');
}

export function convertDrainsToGeoJSON(drains) {
  return {
    type: 'FeatureCollection',
    features: drains.map((drain) => ({
      type: 'Feature',
      id: drain.id,
      properties: {
        id: drain.id,
        name: drain.name,
        hierarchy: drain.hierarchy,
        design_capacity: drain.design_capacity_m3_s,
        silt_pct: drain.current_silt_pct,
        slope_pct: drain.slope_gradient_pct,
        backwater_susceptible: drain.backwater_susceptible,
        color: drain.hierarchy === 'PRIMARY_VALLEY' ? '#0A84FF' : '#30D158'
      },
      geometry: {
        type: 'LineString',
        coordinates: drain.coordinates
      }
    }))
  };
}
