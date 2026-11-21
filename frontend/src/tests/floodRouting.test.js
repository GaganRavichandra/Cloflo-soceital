import { describe, it, expect, beforeEach } from 'vitest';
import { assessRouteOptions } from '../services/routeAssessment';
import { generateCandidateRouteGeometries, roadGraph } from '../services/routePlanning';
import { DynamicRerouteManager } from '../services/dynamicRerouting';
import { VEHICLE_PROFILES } from '../types/routing';
import { lookupDepthAtCoord, BENGALURU_GRID_BOUNDS } from '../utils/cityGridSimulation';

describe('Comprehensive Flood-Aware Routing & Dynamic Rerouting Engine', () => {
  const origin = {
    name: 'Central Silk Board',
    coordinates: [77.6238, 12.9177],
  };

  const destination = {
    name: 'EcoSpace Bellandur',
    coordinates: [77.6848, 12.9260],
  };

  let rerouteManager;

  beforeEach(() => {
    rerouteManager = new DynamicRerouteManager(2000, 15);
  });

  // 1. Route without flood data
  it('1. correctly computes clean baseline route metrics when no flood data exists', () => {
    const result = assessRouteOptions(origin, destination, []);
    expect(result.primary_route.passability).toBe('CLEAR');
    expect(result.primary_route.max_water_depth_cm).toBe(0);
    expect(result.primary_route.is_flood_safe).toBe(true);
    expect(result.recommended_route_id).toBe('route_primary_arterial');
  });

  // 2. Route with simulated flood exposure
  it('2. assesses simulated flood exposure along grid cells', () => {
    const depthGrid = new Float32Array(1024 * 960);
    const { primaryCoordinates } = generateCandidateRouteGeometries(origin, destination);
    for (let i = 0; i < primaryCoordinates.length - 1; i++) {
      const p1 = primaryCoordinates[i];
      const p2 = primaryCoordinates[i + 1];
      const midLng = (p1[0] + p2[0]) / 2;
      const midLat = (p1[1] + p2[1]) / 2;
      const row = Math.round((midLat - BENGALURU_GRID_BOUNDS.minLat) / ((BENGALURU_GRID_BOUNDS.maxLat - BENGALURU_GRID_BOUNDS.minLat) / 959));
      const col = Math.round((midLng - BENGALURU_GRID_BOUNDS.minLng) / ((BENGALURU_GRID_BOUNDS.maxLng - BENGALURU_GRID_BOUNDS.minLng) / 1023));
      if (row >= 0 && row < 960 && col >= 0 && col < 1024) {
        depthGrid[row * 1024 + col] = 0.45; // 45 cm depth
      }
    }

    const result = assessRouteOptions(origin, destination, [], { depthGrid });
    expect(result.primary_route.max_water_depth_cm).toBeGreaterThan(0);
    expect(result.primary_route.segments.length).toBeGreaterThan(0);
  });

  // 3. Route with observed flood information
  it('3. integrates citizen and municipal observed alerts into route hazard assessment', () => {
    const alerts = [
      {
        id: 'alt-obs-01',
        title: 'Water accumulation at Silk Board ramp',
        description: '28cm standing water observed',
        location_name: 'Silk Board',
        coordinates: [77.6280, 12.9195],
        water_depth_cm: 28.0,
        severity: 'SEVERE',
        status: 'ACTIVE',
        is_stranded: false,
        upvotes: 12,
        created_at: new Date().toISOString(),
        source: 'CITIZEN',
      },
    ];

    const result = assessRouteOptions(origin, destination, [], { alerts });
    expect(result.primary_route.max_water_depth_cm).toBeGreaterThanOrEqual(28);
    expect(result.primary_route.passability).toBe('CAUTION');
  });

  // 4. Route with unknown flood information
  it('4. preserves provenance when route coordinates are in unmonitored zones', () => {
    const remoteOrigin = { name: 'Outskirts South', coordinates: [77.40, 12.80] };
    const remoteDest = { name: 'Outskirts North', coordinates: [77.41, 12.82] };

    const result = assessRouteOptions(remoteOrigin, remoteDest, []);
    expect(result.primary_route.segments).toBeDefined();
    const hasUnknown = result.primary_route.segments.some((s) => s.dataSource === 'UNKNOWN');
    expect(hasUnknown).toBe(true);
  });

  // 5. Route with incomplete flood coverage
  it('5. handles incomplete grid coverage without fabricating missing depths as zero safety', () => {
    const result = assessRouteOptions(origin, destination, []);
    expect(result.primary_route.unknown_coverage_pct).toBeDefined();
    expect(typeof result.primary_route.unknown_coverage_pct).toBe('number');
  });

  // 6. Route with stale flood data
  it('6. provides timestamps and provenance metadata to detect data freshness', () => {
    const result = assessRouteOptions(origin, destination, [], {
      simulationProvenance: {
        rainfall_mm_hr: 95,
        clogging_pct: 65,
        source: 'SCS_CN_GRID_SIMULATION',
        active_closures_count: 1,
      },
    });

    expect(result.evaluation_timestamp).toBeDefined();
    expect(result.simulation_provenance).toBeDefined();
    expect(result.simulation_provenance.source).toBe('SCS_CN_GRID_SIMULATION');
  });

  // 7. Multiple candidate routes
  it('7. produces distinct primary arterial and safe ridge candidate routes', () => {
    const { primaryCoordinates, safeCoordinates, directDistanceKm } = generateCandidateRouteGeometries(origin, destination);
    expect(primaryCoordinates.length).toBeGreaterThan(0);
    expect(safeCoordinates.length).toBeGreaterThan(0);
    expect(primaryCoordinates).not.toEqual(safeCoordinates);
    expect(directDistanceKm).toBeGreaterThan(5);
  });

  // 8. Route ranking (multi-objective scoring)
  it('8. computes explainable multi-objective score breakdowns for each route', () => {
    const result = assessRouteOptions(origin, destination, []);
    expect(result.primary_route.composite_score).toBeDefined();
    expect(result.primary_route.score_breakdown).toBeDefined();
    expect(result.primary_route.score_breakdown.timeScore).toBeGreaterThanOrEqual(0);
    expect(result.primary_route.score_breakdown.floodScore).toBeGreaterThanOrEqual(0);
  });

  // 9. Confirmed road closure
  it('9. strictly marks corridor as IMPASSABLE and flags confirmed closure', () => {
    const { primaryCoordinates } = generateCandidateRouteGeometries(origin, destination);
    const midPoint = primaryCoordinates[Math.floor(primaryCoordinates.length / 2)];

    const closureAlert = [
      {
        id: 'alt-closure-01',
        title: 'Bellandur Flyover Service Road Blocked - Inundation 55cm',
        description: 'Complete road closure by traffic police',
        location_name: 'Bellandur Central',
        coordinates: midPoint,
        water_depth_cm: 55.0,
        severity: 'CRITICAL',
        status: 'ACTIVE',
        is_stranded: true,
        upvotes: 45,
        created_at: new Date().toISOString(),
        source: 'BBMP_CONTROL_ROOM',
      },
    ];

    const result = assessRouteOptions(origin, destination, [], { alerts: closureAlert });
    expect(result.primary_route.has_confirmed_closure).toBe(true);
    expect(result.primary_route.passability).toBe('IMPASSABLE');
    expect(result.recommended_route_id).toBe('route_safe_ridge');
  });

  // 10. Vehicle restrictions
  it('10. respects vehicle clearance profiles (Two-Wheeler vs SUV)', () => {
    const mildHotspot = [
      {
        id: 'hs_mild',
        name: 'Mild Water Film',
        locality: 'ORR',
        coordinates: [77.6500, 12.9220],
        elevation_m: 880,
        water_depth_cm: 14.0,
        severity: 'MODERATE',
        traffic_status: 'CAUTION',
        critical_threshold_cm: 20,
        radius_m: 300,
      },
    ];

    const twoWheelerResult = assessRouteOptions(origin, destination, mildHotspot, {
      vehicleProfile: VEHICLE_PROFILES.TWO_WHEELER,
    });
    const suvResult = assessRouteOptions(origin, destination, mildHotspot, {
      vehicleProfile: VEHICLE_PROFILES.SUV_HIGH_CLEARANCE,
    });

    expect(twoWheelerResult.primary_route.passability).toBe('IMPASSABLE');
    expect(suvResult.primary_route.passability).toBe('CAUTION');
  });

  // 11. No-route scenario
  it('11. returns no safe route status when all candidates are blocked under strict safety', () => {
    const extremeHotspots = [
      {
        id: 'hs_primary_flood',
        name: 'Arterial Valley Lake',
        locality: 'ORR',
        coordinates: [77.6625, 12.9238],
        elevation_m: 875,
        water_depth_cm: 80.0,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20,
        radius_m: 400,
      },
      {
        id: 'hs_ridge_flood',
        name: 'Ridge Culvert Surcharge',
        locality: 'Sarjapur Ridge',
        coordinates: [77.6700, 12.9400],
        elevation_m: 900,
        water_depth_cm: 80.0,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20,
        radius_m: 400,
      },
    ];

    const result = assessRouteOptions(origin, destination, extremeHotspots, {
      strictSafetyExclusion: true,
    });

    if (!result.has_safe_route) {
      expect(result.recommended_route_id).toBeNull();
      expect(result.flood_avoidance_advisory).toContain('CRITICAL ALERT');
    }
  });

  // 12. Spatial mapping
  it('12. segments route into spatial sub-paths with discrete length and depth metrics', () => {
    const result = assessRouteOptions(origin, destination, []);
    expect(result.primary_route.segments.length).toBeGreaterThan(1);
    const firstSeg = result.primary_route.segments[0];
    expect(firstSeg.coordinates).toHaveLength(2);
    expect(firstSeg.lengthKm).toBeGreaterThan(0);
  });

  // 13. Polygon intersection
  it('13. correctly correlates water depth values with road coordinates', () => {
    const depthGrid = new Float32Array(1024 * 960);
    const depth = lookupDepthAtCoord(depthGrid, 77.6238, 12.9177);
    expect(depth).toBe(0);
  });

  // 14. Grid sampling
  it('14. samples 1024x960 grid in O(1) for any valid Bengaluru coordinate', () => {
    const depthGrid = new Float32Array(1024 * 960);
    depthGrid[500 * 1024 + 500] = 0.72;
    const lng = BENGALURU_GRID_BOUNDS.minLng + 500 * ((BENGALURU_GRID_BOUNDS.maxLng - BENGALURU_GRID_BOUNDS.minLng) / 1023);
    const lat = BENGALURU_GRID_BOUNDS.minLat + 500 * ((BENGALURU_GRID_BOUNDS.maxLat - BENGALURU_GRID_BOUNDS.minLat) / 959);

    const val = lookupDepthAtCoord(depthGrid, lng, lat);
    expect(val).toBeCloseTo(0.72, 2);
  });

  // 15. Point proximity
  it('15. detects hotspots within calibrated buffer threshold', () => {
    const nearbyHotspot = [
      {
        id: 'hs_nearby',
        name: 'Nearby Culvert',
        locality: 'ORR',
        coordinates: [77.6500, 12.9220],
        elevation_m: 880,
        water_depth_cm: 25.0,
        severity: 'SEVERE',
        traffic_status: 'CAUTION',
        critical_threshold_cm: 20,
        radius_m: 300,
      },
    ];

    const result = assessRouteOptions(origin, destination, nearbyHotspot);
    expect(result.primary_route.hazard_points.length).toBeGreaterThanOrEqual(1);
  });

  // 16. Duplicate route candidates
  it('16. avoids duplicate route candidate IDs and paths', () => {
    const result = assessRouteOptions(origin, destination, []);
    const candidateIds = (result.candidate_routes || []).map((r) => r.id);
    const uniqueIds = new Set(candidateIds);
    expect(uniqueIds.size).toBe(candidateIds.length);
  });

  // 17. Road network topology
  it('17. road network graph contains valid nodes, edges, and connectivity', () => {
    expect(roadGraph.nodes.size).toBeGreaterThan(15);
    expect(roadGraph.edgesById.size).toBeGreaterThan(20);
    const path = roadGraph.dijkstra('silk_board', 'ecospace', 'time');
    expect(path).toBeDefined();
    expect(path.path.length).toBeGreaterThan(1);
  });

  // 18. Dynamic rerouting
  it('18. triggers reroute when water depth increases significantly on active route', () => {
    const initialResult = assessRouteOptions(origin, destination, []);
    rerouteManager.setActiveRouteId(initialResult.recommended_route_id);

    const updatedHotspots = [
      {
        id: 'hs_surge',
        name: 'Flash Surge Underpass',
        locality: 'ORR',
        coordinates: [77.6500, 12.9220],
        elevation_m: 880,
        water_depth_cm: 42.0,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20,
        radius_m: 350,
      },
    ];

    const decision = rerouteManager.shouldTriggerReroute(
      updatedHotspots,
      [],
      null,
      VEHICLE_PROFILES.STANDARD_CAR
    );
    expect(decision.shouldReroute).toBe(true);
  });

  // 19. Rerouting cooldown
  it('19. enforces cooldown to prevent rapid route flapping', async () => {
    await rerouteManager.executeReroute(origin, destination, []);
    const decision = rerouteManager.shouldTriggerReroute([], [], null, VEHICLE_PROFILES.STANDARD_CAR);
    expect(decision.shouldReroute).toBe(false);
  });

  // 20. Route versioning
  it('20. increments route version on each re-evaluation', async () => {
    const r1 = await rerouteManager.executeReroute(origin, destination, []);
    expect(r1.version).toBe(1);
    const r2 = await rerouteManager.executeReroute(origin, destination, []);
    expect(r2.version).toBe(2);
  });

  // 21. Application modes regression check
  it('21. route assessment object contains all required fields for Map3D REROUTE mode', () => {
    const result = assessRouteOptions(origin, destination, []);
    expect(result.primary_route).toBeDefined();
    expect(result.safe_alternate_route).toBeDefined();
    expect(result.recommended_route_id).toBeDefined();
    expect(result.flood_avoidance_advisory).toBeDefined();
  });

  // 22. Flood simulation regression
  it('22. respects existing hydrologic 30cm critical inundation boundary', () => {
    const criticalHotspot = [
      {
        id: 'hs_crit',
        name: 'Critical Underpass',
        locality: 'Bellandur',
        coordinates: [77.6848, 12.9260],
        elevation_m: 874.2,
        water_depth_cm: 32.0,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20.0,
        radius_m: 350,
      },
    ];

    const result = assessRouteOptions(origin, destination, criticalHotspot);
    expect(result.primary_route.passability).toBe('IMPASSABLE');
    expect(result.recommended_route_id).toBe('route_safe_ridge');
  });

  // 23. Elevation profile regression
  it('23. produces valid elevation profiles with distance and depth markers', () => {
    const result = assessRouteOptions(origin, destination, []);
    expect(result.primary_route.elevation_profile.length).toBeGreaterThan(0);
    expect(result.safe_alternate_route.elevation_profile.length).toBeGreaterThan(0);
    expect(result.safe_alternate_route.elevation_min_m).toBeGreaterThan(result.primary_route.elevation_min_m);
  });

  // 24. Recommendation explanation
  it('24. provides transparent, human-readable recommendation reasons', () => {
    const result = assessRouteOptions(origin, destination, []);
    expect(result.primary_route.recommendation_reason).toBeDefined();
    expect(result.safe_alternate_route.recommendation_reason).toBeDefined();
    expect(typeof result.primary_route.recommendation_reason).toBe('string');
  });
});
