import { describe, it, expect } from 'vitest';
import { assessRouteOptions } from '../services/routeAssessment';

describe('Hydrologic Flood Route Assessment Engine', () => {
  const origin = {
    name: 'Silk Board Junction',
    coordinates: [77.6238, 12.9177],
  };

  const destination = {
    name: 'EcoSpace Bellandur',
    coordinates: [77.6848, 12.9260],
  };

  it('correctly assesses safe conditions when water depth is negligible', () => {
    const calmHotspots = [
      {
        id: 'hs_ecospace',
        name: 'EcoSpace Underpass',
        locality: 'Bellandur',
        coordinates: [77.6848, 12.9260],
        elevation_m: 874.2,
        water_depth_cm: 4.0,
        severity: 'SAFE',
        traffic_status: 'CLEAR',
        critical_threshold_cm: 20.0,
        radius_m: 250,
      },
    ];

    const result = assessRouteOptions(origin, destination, calmHotspots);
    expect(result).toBeDefined();
    expect(result.primary_route.passability).toBe('CLEAR');
    expect(result.primary_route.is_flood_safe).toBe(true);
    expect(result.primary_route.hazard_points.length).toBe(0);
    expect(result.recommended_route_id).toBe('route_primary_arterial');
  });

  it('marks primary route as IMPASSABLE when underpass water depth exceeds 30cm', () => {
    const floodedHotspots = [
      {
        id: 'hs_ecospace',
        name: 'EcoSpace Underpass',
        locality: 'Bellandur',
        coordinates: [77.6848, 12.9260],
        elevation_m: 874.2,
        water_depth_cm: 52.0,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20.0,
        radius_m: 350,
      },
    ];

    const result = assessRouteOptions(origin, destination, floodedHotspots);
    expect(result.primary_route.passability).toBe('IMPASSABLE');
    expect(result.primary_route.is_flood_safe).toBe(false);
    expect(result.primary_route.max_water_depth_cm).toBeGreaterThanOrEqual(30);
    expect(result.recommended_route_id).toBe('route_safe_ridge');
    expect(result.flood_avoidance_advisory).toContain('CRITICAL ALERT');
  });

  it('provides elevated ridge detour route with greater elevation gain', () => {
    const hotspots = [
      {
        id: 'hs_ecospace',
        name: 'EcoSpace Underpass',
        locality: 'Bellandur',
        coordinates: [77.6848, 12.9260],
        elevation_m: 874.2,
        water_depth_cm: 45.0,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20.0,
        radius_m: 300,
      },
    ];

    const result = assessRouteOptions(origin, destination, hotspots);
    expect(result.safe_alternate_route).toBeDefined();
    expect(result.safe_alternate_route.elevation_min_m).toBeGreaterThan(result.primary_route.elevation_min_m);
    expect(result.safe_alternate_route.is_flood_safe).toBe(true);
  });
});
