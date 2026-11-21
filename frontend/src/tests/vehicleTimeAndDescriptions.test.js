import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  VEHICLE_TIME_MULTIPLIERS,
  getVehicleDisplayMinutes,
  getVehicleShortLabel,
} from '../utils/vehicleTravelTime';
import { buildRouteDescription } from '../utils/routeDescription';
import {
  DEMO_REROUTE_SCENARIOS,
  buildDemoRouteAssessment,
} from '../data/demoRerouteScenarios';
import LoginPage from '../components/auth/LoginPage';
import BillboardAlertPanel from '../components/routing/BillboardAlertPanel';

describe('Vehicle Display Travel Time Multipliers (Presentation Only)', () => {
  it('applies documented multipliers across all 4 vehicle profiles with rounding and >= 1 min clamp', () => {
    expect(VEHICLE_TIME_MULTIPLIERS).toEqual({
      STANDARD_CAR: 1.0,
      SUV_HIGH_CLEARANCE: 1.0,
      TWO_WHEELER: 0.8,
      EMERGENCY_VEHICLE: 0.7,
    });

    // 20 min baseline
    expect(getVehicleDisplayMinutes(20, 'STANDARD_CAR')).toBe(20);
    expect(getVehicleDisplayMinutes(20, 'SUV_HIGH_CLEARANCE')).toBe(20);
    expect(getVehicleDisplayMinutes(20, 'TWO_WHEELER')).toBe(16);
    expect(getVehicleDisplayMinutes(20, 'EMERGENCY_VEHICLE')).toBe(14);

    // Whole-minute rounding (19 * 0.8 = 15.2 -> 15, 19 * 0.7 = 13.3 -> 13)
    expect(getVehicleDisplayMinutes(19, 'TWO_WHEELER')).toBe(15);
    expect(getVehicleDisplayMinutes(19, 'EMERGENCY_VEHICLE')).toBe(13);

    // Clamps zero / negative / non-finite durations to 1 minute
    expect(getVehicleDisplayMinutes(0, 'EMERGENCY_VEHICLE')).toBe(1);
    expect(getVehicleDisplayMinutes(-5, 'TWO_WHEELER')).toBe(1);
    expect(getVehicleDisplayMinutes(NaN, 'STANDARD_CAR')).toBe(1);

    // Unknown profile falls back to 1.0 multiplier
    expect(getVehicleDisplayMinutes(25, 'UNKNOWN_PROFILE')).toBe(25);
    expect(getVehicleShortLabel('EMERGENCY_VEHICLE')).toBe('Emergency');
  });

  it('preserves relative duration ordering of candidate routes across all vehicle profiles', () => {
    const baseDurations = [14, 21, 32];
    for (const profileId of Object.keys(VEHICLE_TIME_MULTIPLIERS)) {
      const scaled = baseDurations.map((m) => getVehicleDisplayMinutes(m, profileId));
      expect(scaled[0]).toBeLessThanOrEqual(scaled[1]);
      expect(scaled[1]).toBeLessThanOrEqual(scaled[2]);
    }
  });
});

describe('Deterministic Route Descriptions', () => {
  it('generates data-backed descriptions for both DEMO scenarios', () => {
    for (const demo of DEMO_REROUTE_SCENARIOS) {
      const assessment = buildDemoRouteAssessment(demo, []);
      const recRoute = assessment.candidate_routes.find(
        (r) => r.id === assessment.recommended_route_id
      );
      const affectedRoute = assessment.candidate_routes.find(
        (r) => r.id !== assessment.recommended_route_id
      );

      const recDesc = buildRouteDescription({
        route: recRoute,
        allRoutes: assessment.candidate_routes,
        recommendedRouteId: assessment.recommended_route_id,
        vehicleTypeId: 'STANDARD_CAR',
      });
      const affectedDesc = buildRouteDescription({
        route: affectedRoute,
        allRoutes: assessment.candidate_routes,
        recommendedRouteId: assessment.recommended_route_id,
        vehicleTypeId: 'TWO_WHEELER',
      });

      expect(recDesc).toContain('Avoids flooded segments');
      expect(affectedDesc).toContain(demo.simulatedAlert.location_name);
      expect(affectedDesc).toContain('Two-Wheeler');
    }
  });

  it('covers Affected, Unknown / Unverified, Moderate exposure (CAUTION), Recommended, and Alternative cases', () => {
    const recClear = {
      id: 'r_rec',
      name: 'Recommended route',
      passability: 'CLEAR',
      has_confirmed_closure: false,
      unknown_coverage_pct: 0,
      duration_mins: 24,
      segments: [],
      hazard_points: [],
    };
    const altClear = {
      id: 'r_alt',
      name: 'Alternative route',
      passability: 'CLEAR',
      has_confirmed_closure: false,
      unknown_coverage_pct: 0,
      duration_mins: 29,
      segments: [],
      hazard_points: [],
    };
    const affectedNamed = {
      id: 'r_bad',
      name: 'Shortest route',
      passability: 'IMPASSABLE',
      has_confirmed_closure: true,
      unknown_coverage_pct: 0,
      duration_mins: 18,
      segments: [{ restriction: 'CONFIRMED_CLOSURE', restrictionReason: 'Silk Board Underpass' }],
      hazard_points: [],
    };
    const cautionRoute = {
      id: 'r_caution',
      name: 'Second best',
      passability: 'CAUTION',
      has_confirmed_closure: false,
      unknown_coverage_pct: 5,
      max_water_depth_cm: 12,
      duration_mins: 26,
      segments: [],
      hazard_points: [{ hotspot: { name: 'HSR Sector 2' } }],
    };
    const unknownRoute = {
      id: 'r_unknown',
      name: 'Outer corridor',
      passability: 'CLEAR',
      has_confirmed_closure: false,
      unknown_coverage_pct: 72,
      duration_mins: 35,
      segments: [],
      hazard_points: [],
    };

    const allRoutes = [affectedNamed, recClear, cautionRoute, altClear, unknownRoute];

    expect(
      buildRouteDescription({
        route: affectedNamed,
        allRoutes,
        recommendedRouteId: 'r_rec',
        vehicleTypeId: 'STANDARD_CAR',
      })
    ).toBe('Fastest option, but passes through Silk Board Underpass, which is flooded for Standard Car.');

    expect(
      buildRouteDescription({
        route: unknownRoute,
        allRoutes,
        recommendedRouteId: 'r_rec',
        vehicleTypeId: 'STANDARD_CAR',
      })
    ).toContain('72% of this corridor lies outside monitored Bengaluru bounds');

    expect(
      buildRouteDescription({
        route: cautionRoute,
        allRoutes,
        recommendedRouteId: 'r_rec',
        vehicleTypeId: 'SUV_HIGH_CLEARANCE',
      })
    ).toBe('Passable with caution (up to 12 cm) near HSR Sector 2 for SUV.');

    expect(
      buildRouteDescription({
        route: recClear,
        allRoutes,
        recommendedRouteId: 'r_rec',
        vehicleTypeId: 'STANDARD_CAR',
      })
    ).toBe('Avoids flooded segments; 6 min longer than the shortest route.');

    expect(
      buildRouteDescription({
        route: altClear,
        allRoutes: [recClear, altClear],
        recommendedRouteId: 'r_rec',
        vehicleTypeId: 'EMERGENCY_VEHICLE',
      })
    ).toBe('Clear alternative corridor for Emergency; 3 min slower than recommended.');
  });
});

describe('UI Integration: Login Show/Hide Password & Billboard Vehicle Times', () => {
  it('renders show/hide password toggle and upgraded brand markup on LoginPage', () => {
    const html = renderToStaticMarkup(React.createElement(LoginPage, { onContinueAsGuest: () => {} }));
    expect(html).toContain('Real-time flood simulation and flood-aware routing for Bengaluru');
    expect(html).toContain('aria-label="Show password"');
  });

  it('displays vehicle-adjusted durations inside BillboardAlertPanel modal', () => {
    const html = renderToStaticMarkup(
      React.createElement(BillboardAlertPanel, {
        isOpen: true,
        onDismiss: () => {},
        vehicleProfile: { id: 'TWO_WHEELER', label: 'Two-Wheeler', advisoryMaxDepthCm: 15 },
        selectedRoute: {
          id: 'r_blocked',
          name: 'Shortest route',
          passability: 'IMPASSABLE',
          has_confirmed_closure: true,
          confirmed_closures_count: 1,
          distance_km: 8.0,
          duration_mins: 20,
          segments: [{ restriction: 'CONFIRMED_CLOSURE', restrictionReason: 'ORR Underpass' }],
          hazard_points: [],
        },
        assessment: {
          candidate_routes: [
            {
              id: 'r_rec',
              name: 'Recommended route',
              passability: 'CLEAR',
              has_confirmed_closure: false,
              distance_km: 10.0,
              duration_mins: 25,
            },
          ],
        },
        origin: { name: 'Origin' },
        destination: { name: 'Dest' },
      })
    );

    expect(html).toContain('16 min'); // 20 * 0.8
    expect(html).toContain('20 MIN'); // 25 * 0.8 diversion
    expect(html).toContain('Two-Wheeler');
  });
});
