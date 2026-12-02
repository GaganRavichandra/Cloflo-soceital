import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('../config/supabaseConfig', () => ({
  isSupabaseConfigured: false,
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  missingSupabaseEnvVars: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY)'],
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

import LoginPage from '../components/auth/LoginPage';
import App from '../App';
import {
  signIn,
  signUp,
  continueAsGuest,
  EMPTY_CREDENTIALS_MESSAGE,
  INVALID_EMAIL_MESSAGE,
} from '../services/authPlaceholder';
import BillboardAlertPanel, {
  shouldShowBillboardButton,
} from '../components/routing/BillboardAlertPanel';
import {
  DEMO_REROUTE_SCENARIOS,
  buildDemoRouteAssessment,
} from '../data/demoRerouteScenarios';

describe('Login Gate & Auth Service', () => {
  it('renders login page controls top-to-bottom without mounting the map', () => {
    const html = renderToStaticMarkup(React.createElement(LoginPage, { onContinueAsGuest: () => {} }));
    expect(html).toContain('Bengaluru Urban Flood Digital Twin');
    expect(html).toContain('Email');
    expect(html).toContain('type="email"');
    expect(html).toContain('Password');
    expect(html).toContain('type="password"');
    expect(html).toContain('Log in');
    expect(html).toContain('Sign up');
    expect(html).toContain('Guest');
    expect(html).not.toContain('Username (optional)');
    expect(html).not.toContain('map-viewport');
  });

  it('renders the v2 Home screen with Check my area CTA on initial load (no blocking login wall)', () => {
    const html = renderToStaticMarkup(React.createElement(App));
    expect(html).toContain('Check my area');
    expect(html).not.toContain('login-page');
  });

  it('validates empty fields and email format without hitting Supabase, and allows Guest entry', async () => {
    expect(await signIn('', '')).toEqual({
      ok: false,
      status: 'validation_error',
      message: EMPTY_CREDENTIALS_MESSAGE,
    });
    expect(await signUp('  ', 'secret12')).toEqual({
      ok: false,
      status: 'validation_error',
      message: EMPTY_CREDENTIALS_MESSAGE,
    });
    expect(await signIn('not-an-email', 'secret12')).toEqual({
      ok: false,
      status: 'validation_error',
      message: INVALID_EMAIL_MESSAGE,
    });
    expect(await signUp('not-an-email', 'secret12', 'planner')).toEqual({
      ok: false,
      status: 'validation_error',
      message: INVALID_EMAIL_MESSAGE,
    });
    expect(continueAsGuest()).toEqual({ ok: true, mode: 'guest' });
  });
});

describe('Billboard Visibility Rule & Demo Scenario Fixtures', () => {
  it('shows Send to Billboard ONLY for Affected / blocked routes and hides Route Clear', () => {
    const affectedRoute = {
      id: 'route_primary_arterial',
      name: 'Shortest route',
      passability: 'IMPASSABLE',
      has_confirmed_closure: true,
      confirmed_closures_count: 1,
      distance_km: 7.4,
      duration_mins: 19,
      segments: [],
      hazard_points: [],
    };
    const clearRoute = {
      id: 'route_safe_ridge',
      name: 'Recommended route',
      passability: 'CLEAR',
      has_confirmed_closure: false,
      confirmed_closures_count: 0,
      distance_km: 8.9,
      duration_mins: 24,
      segments: [],
      hazard_points: [],
    };
    const cautionRoute = {
      id: 'route_alt',
      name: 'Alternative route',
      passability: 'CAUTION',
      has_confirmed_closure: false,
    };

    expect(shouldShowBillboardButton(affectedRoute)).toBe(true);
    expect(shouldShowBillboardButton(clearRoute)).toBe(false);
    expect(shouldShowBillboardButton(cautionRoute)).toBe(false);
    expect(shouldShowBillboardButton(null)).toBe(false);

    // Billboard modal must not render any "Route clear" variant even if forced open on a clear route
    const clearModalHtml = renderToStaticMarkup(
      React.createElement(BillboardAlertPanel, {
        isOpen: true,
        onDismiss: () => {},
        selectedRoute: clearRoute,
        assessment: { candidate_routes: [clearRoute] },
        origin: { name: 'Origin' },
        destination: { name: 'Dest' },
      })
    );
    expect(clearModalHtml).toBe('');

    const blockedModalHtml = renderToStaticMarkup(
      React.createElement(BillboardAlertPanel, {
        isOpen: true,
        onDismiss: () => {},
        selectedRoute: {
          ...affectedRoute,
          segments: [{ restriction: 'CONFIRMED_CLOSURE', restrictionReason: 'Bellandur / EcoSpace ORR Underpass' }],
        },
        assessment: { candidate_routes: [clearRoute, affectedRoute] },
        origin: { name: 'Silk Board Junction' },
        destination: { name: 'EcoSpace Tech Park, Bellandur' },
      })
    );
    expect(blockedModalHtml).toContain('Bellandur / EcoSpace ORR Underpass');
    expect(blockedModalHtml).toContain('Dismiss');
  });

  it('builds each DEMO scenario with exactly 1 Recommended (clear) and 1 Shortest (Affected) route', () => {
    expect(DEMO_REROUTE_SCENARIOS).toHaveLength(2);

    for (const demo of DEMO_REROUTE_SCENARIOS) {
      const assessment = buildDemoRouteAssessment(demo, []);
      expect(assessment.candidate_routes).toHaveLength(2);

      const recommended = assessment.candidate_routes.find(
        (r) => r.id === assessment.recommended_route_id
      );
      const affected = assessment.candidate_routes.find(
        (r) => r.id !== assessment.recommended_route_id
      );

      expect(recommended).toBeDefined();
      expect(recommended.name).toBe('Recommended route');
      expect(recommended.passability).toBe('CLEAR');
      expect(recommended.has_confirmed_closure).toBe(false);

      expect(affected).toBeDefined();
      expect(affected.name).toBe('Shortest route');
      expect(affected.passability).toBe('IMPASSABLE');
      expect(affected.has_confirmed_closure).toBe(true);
      expect(affected.hazard_points[0].hotspot.name).toBe(demo.simulatedAlert.location_name);
    }
  });
});
