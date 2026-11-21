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

  it('uses real road geometries and recommends the unflooded alternative to the same destination', () => {
    // Fastest road passes through a flooded point; the alternative bends away from it.
    const fastest = {
      coordinates: [[77.6238, 12.9177], [77.6500, 12.9200], [77.6740, 12.9250], [77.6848, 12.9260]],
      distance_km: 8.0,
      duration_mins: 20,
    };
    const alternative = {
      coordinates: [[77.6238, 12.9177], [77.6400, 12.9000], [77.6800, 12.8950], [77.6848, 12.9260]],
      distance_km: 10.5,
      duration_mins: 26,
    };
    const alerts = [
      {
        id: 'a1',
        title: 'Water accumulation blocked underpass',
        description: 'test',
        location_name: 'Bellandur',
        coordinates: [77.6740, 12.9250],
        water_depth_cm: 50,
        severity: 'CRITICAL',
        status: 'ACTIVE',
        is_stranded: false,
        upvotes: 1,
        created_at: new Date().toISOString(),
        source: 'CITIZEN',
      },
    ];

    const result = assessRouteOptions(origin, destination, [], {
      alerts,
      externalRoutes: [fastest, alternative],
    });

    expect(result.candidate_routes.length).toBe(2);
    expect(result.primary_route.coordinates).toEqual(fastest.coordinates);
    expect(result.primary_route.passability).toBe('IMPASSABLE');
    expect(result.recommended_route_id).toBe(result.safe_alternate_route.id);
    expect(result.safe_alternate_route.coordinates).toEqual(alternative.coordinates);
    expect(result.safe_alternate_route.duration_mins).toBeGreaterThanOrEqual(26);
  });

  it('with a single real route, does not duplicate it as an alternative', () => {
    const only = {
      coordinates: [[77.6238, 12.9177], [77.6848, 12.9260]],
      distance_km: 8,
      duration_mins: 20,
    };
    const result = assessRouteOptions(origin, destination, [], { externalRoutes: [only] });
    expect(result.candidate_routes.length).toBe(1);
    expect(result.recommended_route_id).toBe('route_primary_arterial');
  });
});
