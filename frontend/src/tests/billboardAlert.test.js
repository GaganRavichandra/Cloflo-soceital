import { describe, it, expect } from 'vitest';
import {
  computeRouteBearingAndDirection,
  findNearestNamedJunction,
  identifyRouteDivergenceAndAffectedSection,
  generateBillboardAlert,
} from '../services/billboardAlert';
import { assessRouteOptions } from '../services/routeAssessment';

describe('Billboard Alert Panel & Highway VMS Digital Signage Service', () => {
  const origin = {
    name: 'Central Silk Board',
    coordinates: [77.6238, 12.9177],
  };

  const destination = {
    name: 'EcoSpace Bellandur',
    coordinates: [77.6848, 12.9260],
  };

  it('1. computes correct cardinal compass direction of travel', () => {
    const dir = computeRouteBearingAndDirection(origin.coordinates, destination.coordinates);
    expect(dir).toBe('Eastbound (EB)');

    const nbDir = computeRouteBearingAndDirection([77.60, 12.90], [77.60, 12.98]);
    expect(nbDir).toBe('Northbound (NB)');

    const sbDir = computeRouteBearingAndDirection([77.60, 12.98], [77.60, 12.90]);
    expect(sbDir).toBe('Southbound (SB)');
  });

  it('2. finds nearest named junction from topological Bengaluru road nodes', () => {
    const junction = findNearestNamedJunction([77.6238, 12.9177]);
    expect(junction).toContain('Silk Board');
  });

  it('3. isolates divergence point and affected road coordinates', () => {
    const assessment = assessRouteOptions(origin, destination, [
      {
        id: 'hs_bellandur',
        name: 'Bellandur Central Waterlogging',
        locality: 'Bellandur',
        coordinates: [77.6848, 12.9260],
        elevation_m: 874.2,
        water_depth_cm: 35.0,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20.0,
        radius_m: 350,
      },
    ]);

    const {
      divergencePoint,
      divergenceJunction,
      affectedSectionCoords,
      affectedRoadName,
      nextJunction,
    } = identifyRouteDivergenceAndAffectedSection(
      assessment.primary_route,
      assessment.safe_alternate_route,
      assessment.primary_route.hazard_points
    );

    expect(divergencePoint).toBeDefined();
    expect(divergenceJunction).toBeDefined();
    expect(affectedSectionCoords.length).toBeGreaterThan(0);
    expect(nextJunction).toBeDefined();
  });

  it('4. returns GREEN state when corridor has zero flood exposure', () => {
    const assessment = assessRouteOptions(origin, destination, []);
    const alert = generateBillboardAlert({
      assessment,
      activeRouteId: assessment.recommended_route_id,
      origin,
      destination,
      liveWeather: { precipitationMm: 0 },
    });

    expect(alert.alertState).toBe('GREEN');
    expect(alert.stateLabel).toBe('ALL CLEAR');
    expect(alert.confirmedClosureStatus).toBe('Roadway Open');
    expect(alert.suggestedDiversion).toContain('Maintain standard');
  });

  it('5. returns ORANGE state when corridor has moderate flood exposure (15-29cm)', () => {
    const assessment = assessRouteOptions(origin, destination, [
      {
        id: 'hs_moderate',
        name: 'Moderate Water Ponding',
        locality: 'ORR',
        coordinates: [77.6500, 12.9220],
        elevation_m: 880,
        water_depth_cm: 20.0,
        severity: 'MODERATE',
        traffic_status: 'CAUTION',
        critical_threshold_cm: 20.0,
        radius_m: 300,
      },
    ]);

    const alert = generateBillboardAlert({
      assessment,
      activeRouteId: assessment.recommended_route_id,
      origin,
      destination,
      liveWeather: { precipitationMm: 10 },
    });

    expect(alert.alertState).toBe('ORANGE');
    expect(alert.stateLabel).toBe('MODERATE FLOOD');
    expect(alert.confirmedClosureStatus).toBe('Passable With Caution');
    expect(alert.suggestedDiversion).toBeDefined();
  });

  it('6. returns RED state when corridor has critical modeled flood condition (>= 30cm)', () => {
    const assessment = assessRouteOptions(origin, destination, [
      {
        id: 'hs_critical',
        name: 'Severe Inundation Underpass',
        locality: 'ORR',
        coordinates: [77.6500, 12.9220],
        elevation_m: 875,
        water_depth_cm: 45.0,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20.0,
        radius_m: 350,
      },
    ]);

    const alert = generateBillboardAlert({
      assessment,
      activeRouteId: assessment.recommended_route_id,
      origin,
      destination,
      liveWeather: { precipitationMm: 50 },
    });

    expect(alert.alertState).toBe('RED');
    expect(alert.stateLabel).toBe('CRITICAL FLOOD');
    // Strictly does NOT invent confirmed municipal closure for modeled flood
    expect(alert.confirmedClosureStatus).toContain('Simulated Hazard');
    expect(alert.suggestedDiversion).toContain(destination.name);
  });

  it('7. returns RED state with CONFIRMED MUNICIPAL CLOSURE when official closure is present', () => {
    const assessment = assessRouteOptions(origin, destination, [], {
      alerts: [
        {
          id: 'closure-01',
          title: 'Bellandur Underpass Closed by Police',
          description: 'Official barrier erected',
          location_name: 'Bellandur',
          coordinates: [77.6625, 12.9238], // Exact ORR corridor coordinate
          water_depth_cm: 60.0,
          severity: 'CRITICAL',
          status: 'ACTIVE',
          is_stranded: true,
          upvotes: 20,
          created_at: new Date().toISOString(),
          source: 'BBMP_CONTROL_ROOM',
        },
      ],
    });

    const alert = generateBillboardAlert({
      assessment,
      activeRouteId: assessment.recommended_route_id,
      origin,
      destination,
      liveWeather: { precipitationMm: 60 },
    });

    expect(alert.alertState).toBe('RED');
    expect(alert.stateLabel).toBe('ROAD CLOSED');
    expect(alert.hasConfirmedClosure).toBe(true);
    expect(alert.confirmedClosureStatus).toBe('CONFIRMED MUNICIPAL CLOSURE');
    expect(alert.suggestedDiversion).toContain(destination.name);
  });

  it('8. returns GREY state when data is stale or unknown coverage is high', () => {
    const assessment = assessRouteOptions(origin, destination, []);
    // Force high unknown coverage
    assessment.primary_route.unknown_coverage_pct = 75;

    const alert = generateBillboardAlert({
      assessment,
      activeRouteId: assessment.recommended_route_id,
      origin,
      destination,
      liveWeather: { precipitationMm: 0 },
      isStale: true,
    });

    expect(alert.alertState).toBe('GREY');
    expect(alert.stateLabel).toBe('DATA UNCONFIRMED');
    expect(alert.severityLabel).toBe('UNKNOWN');
    expect(alert.confirmedClosureStatus).toBe('Unconfirmed');
    // Never treat unknown data as clear!
    expect(alert.alertState).not.toBe('GREEN');
  });

  it('9. returns GREY state when assessment is null', () => {
    const alert = generateBillboardAlert({
      assessment: null,
      activeRouteId: null,
      origin,
      destination,
    });

    expect(alert.alertState).toBe('GREY');
    expect(alert.stateLabel).toBe('UNKNOWN / INITIALIZING');
  });

  it('10. alternative route strictly reaches user currently selected destination', () => {
    const customDest = {
      name: 'Whitefield ITPL',
      coordinates: [77.7499, 12.9850],
    };

    const assessment = assessRouteOptions(origin, customDest, [
      {
        id: 'hs_block',
        name: 'Marathahalli Inundation',
        locality: 'Marathahalli',
        coordinates: [77.6980, 12.9550],
        elevation_m: 878,
        water_depth_cm: 50.0,
        severity: 'CRITICAL',
        traffic_status: 'IMPASSABLE',
        critical_threshold_cm: 20.0,
        radius_m: 400,
      },
    ]);

    const alert = generateBillboardAlert({
      assessment,
      activeRouteId: assessment.recommended_route_id,
      origin,
      destination: customDest,
      liveWeather: { precipitationMm: 40 },
    });

    expect(alert.suggestedDiversion).toContain('Whitefield ITPL');
  });
});
