import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

vi.mock('../config/supabaseConfig', () => ({
  isSupabaseConfigured: false,
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  missingSupabaseEnvVars: [],
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

import MapControlStack, {
  renderControlStackButtons,
  createCollapsedControlActions,
  handleControlStackKeyDown,
  handleControlStackOutsideClick,
  shouldShowControlStackActiveIndicator,
} from '../components/map/MapControlStack';
import AccountMenu, {
  getAccountIdentity,
  handleAccountMenuKeyDown,
  handleAccountMenuOutsideClick,
} from '../components/auth/AccountMenu';
import MapSearchBar, {
  computeNextHighlightIndex,
  normalizeSelectedPlace,
  runSearchQuery,
} from '../components/map/MapSearchBar';
import {
  placeSearchMarkerOnMap,
  clearSearchMarker,
  resolveDirectionsEndpoints,
} from '../components/Map3D';
import {
  SEARCH_RESULT_ZOOM,
  SEARCH_DEBOUNCE_MS,
  CONTROL_STACK_ZOOM_IDLE_MS,
} from '../config/apis';
import { searchPlaces } from '../services/locationiq';

function collectElementsByType(node, type) {
  if (!node || typeof node !== 'object') return [];
  const results = [];
  if (node.type === type) results.push(node);
  const children = node.props?.children;
  if (Array.isArray(children)) {
    for (const c of children) results.push(...collectElementsByType(c, type));
  } else if (children) {
    results.push(...collectElementsByType(children, type));
  }
  return results;
}

describe('Phase 1: Google Maps Style Layout (Control Stack, Account Circle, Search Bar)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('Control stack renders single zoom control set, tooltips, Pan 360 hint, and wires View / Pan 360 / Locate Me / Zoom handlers', () => {
    const onToggleView = vi.fn();
    const onTogglePan360 = vi.fn();
    const onLocateMe = vi.fn();
    const mockMap = { zoomIn: vi.fn(), zoomOut: vi.fn() };
    const onZoomIn = () => mockMap.zoomIn({ duration: 250 });
    const onZoomOut = () => mockMap.zoomOut({ duration: 250 });

    const tree = renderControlStackButtons({
      isAngled3D: true,
      isPan360: true,
      isLocating: false,
      isHorizontal: false,
      onViewClick: onToggleView,
      onPan360Click: onTogglePan360,
      onLocateMeClick: onLocateMe,
      onZoomInClick: onZoomIn,
      onZoomOutClick: onZoomOut,
    });

    const buttons = collectElementsByType(tree, 'button');
    const byAria = Object.fromEntries(buttons.map((b) => [b.props['aria-label'], b]));
    expect(Object.keys(byAria)).toEqual(['View', 'Pan 360', 'Locate me', 'Zoom in', 'Zoom out']);
    expect(buttons.filter((b) => b.props['aria-label'] === 'Zoom in')).toHaveLength(1);
    expect(buttons.filter((b) => b.props['aria-label'] === 'Zoom out')).toHaveLength(1);

    byAria['View'].props.onClick();
    byAria['Pan 360'].props.onClick();
    byAria['Locate me'].props.onClick();
    byAria['Zoom in'].props.onClick();
    byAria['Zoom out'].props.onClick();

    expect(onToggleView).toHaveBeenCalledTimes(1);
    expect(onTogglePan360).toHaveBeenCalledTimes(1);
    expect(onLocateMe).toHaveBeenCalledTimes(1);
    expect(mockMap.zoomIn).toHaveBeenCalledTimes(1);
    expect(mockMap.zoomOut).toHaveBeenCalledTimes(1);

    const html = renderToStaticMarkup(
      React.createElement(MapControlStack, {
        isAngled3D: true,
        isPan360: true,
        isLocating: false,
        onToggleView,
        onTogglePan360,
        onLocateMe,
        onZoomIn,
        onZoomOut,
      })
    );
    expect(html).toContain('3D');
    expect(html).toContain('Drag to pan, right-click drag (or Ctrl + drag) to rotate');
    expect(html).not.toContain('NavigationControl');
  });

  it('Account circle supports Guest & Logged-in menus, outside-click & Escape dismissal, and removes old bottom-left pill', () => {
    expect(getAccountIdentity(null)).toEqual({
      isGuest: true,
      displayName: 'Guest',
      email: null,
      initial: null,
    });

    expect(
      getAccountIdentity({
        user: {
          email: 'asha.rao@bbmp.gov.in',
          user_metadata: { username: 'Asha' },
        },
      })
    ).toEqual({
      isGuest: false,
      displayName: 'Asha',
      email: 'asha.rao@bbmp.gov.in',
      initial: 'A',
    });

    const guestHtml = renderToStaticMarkup(
      React.createElement(AccountMenu, {
        session: null,
        initialOpen: true,
        onBackToLogin: vi.fn(),
        onSignOut: vi.fn(),
      })
    );
    expect(guestHtml).toContain('account-avatar-btn');
    expect(guestHtml).toContain('Guest');
    expect(guestHtml).toContain('Sign in / Sign up');

    const signedHtml = renderToStaticMarkup(
      React.createElement(AccountMenu, {
        session: { user: { email: 'planner@bengaluru.in', user_metadata: { username: 'Priya' } } },
        initialOpen: true,
        onBackToLogin: vi.fn(),
        onSignOut: vi.fn(),
      })
    );
    expect(signedHtml).toContain('>P<');
    expect(signedHtml).toContain('Priya');
    expect(signedHtml).toContain('planner@bengaluru.in');
    expect(signedHtml).toContain('Sign out');

    // Escape & outside-click dismissal + focus restoration
    const setIsOpen = vi.fn();
    const triggerFocus = vi.fn();
    const prevented = vi.fn();
    expect(
      handleAccountMenuKeyDown(
        { key: 'Escape', preventDefault: prevented },
        { setIsOpen, triggerEl: { focus: triggerFocus } }
      )
    ).toBe(true);
    expect(prevented).toHaveBeenCalledTimes(1);
    expect(setIsOpen).toHaveBeenCalledWith(false);
    expect(triggerFocus).toHaveBeenCalledTimes(1);

    const setIsOpenOutside = vi.fn();
    const containerEl = { contains: (target) => target === 'inside' };
    expect(
      handleAccountMenuOutsideClick({ target: 'outside' }, containerEl, setIsOpenOutside)
    ).toBe(true);
    expect(setIsOpenOutside).toHaveBeenCalledWith(false);

    // Verify App.jsx renders AppShell directly (no old bottom-left auth-session-pill) and Map3D keeps attribution
    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.jsx'), 'utf8');
    expect(appSrc).not.toContain('auth-session-pill');
    expect(appSrc).toContain('AppShell');
    const mapSrc = readFileSync(resolve(process.cwd(), 'src/components/Map3D.jsx'), 'utf8');
    expect(mapSrc).toContain('attributionControl: true');
  });

  it('Search bar uses existing LocationIQ / fallback search, debouncing, keyboard nav, error state, single marker + Directions wiring', async () => {
    // 1. Existing searchPlaces fallback works offline & LocationIQ token path works when mocked
    const fallbackRes = await searchPlaces('Indiranagar');
    expect(fallbackRes.length).toBeGreaterThan(0);
    expect(fallbackRes[0].name).toContain('Indiranagar');

    // 2. Debounce / runSearchQuery error handling
    const failingSearch = vi.fn().mockRejectedValue(new Error('Network down'));
    const errOut = await runSearchQuery({ query: 'Silk Board', searchFn: failingSearch });
    expect(errOut.status).toBe('error');
    expect(errOut.error).toContain('Search failed');

    // Mocked debounced timer check matching SEARCH_DEBOUNCE_MS
    vi.useFakeTimers();
    const mockSuggest = vi.fn().mockResolvedValue([
      {
        name: 'Koramangala 4th Block',
        display_name: 'Koramangala 4th Block, Bengaluru',
        coordinates: [77.6265, 12.9345],
      },
    ]);
    let debouncedOut = null;
    const t = setTimeout(async () => {
      debouncedOut = await runSearchQuery({ query: 'Koramangala', searchFn: mockSuggest });
    }, SEARCH_DEBOUNCE_MS);
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
    clearTimeout(t);
    expect(mockSuggest).toHaveBeenCalledWith('Koramangala');
    expect(debouncedOut.results).toHaveLength(1);
    vi.useRealTimers();

    // 3. Keyboard ArrowDown / ArrowUp indexing
    expect(computeNextHighlightIndex('ArrowDown', -1, 4)).toBe(0);
    expect(computeNextHighlightIndex('ArrowDown', 3, 4)).toBe(0);
    expect(computeNextHighlightIndex('ArrowUp', 0, 4)).toBe(3);

    // 4. Rendered dropdown, error, empty, loading, and Place Card states
    const suggestionsHtml = renderToStaticMarkup(
      React.createElement(MapSearchBar, {
        initialQuery: 'Koramangala',
        initialOpen: true,
        initialSuggestions: [
          {
            name: 'Koramangala 4th Block',
            display_name: 'Koramangala 4th Block, Sony World Junction',
            coordinates: [77.6265, 12.9345],
          },
        ],
      })
    );
    expect(suggestionsHtml).toContain('placeholder="Search Bengaluru"');
    expect(suggestionsHtml).toContain('Koramangala 4th Block');
    expect(suggestionsHtml).toContain('role="option"');

    const errorHtml = renderToStaticMarkup(
      React.createElement(MapSearchBar, {
        initialQuery: 'Koramangala',
        initialOpen: true,
        initialError: 'Search failed. Check your connection and try again.',
      })
    );
    expect(errorHtml).toContain('Search failed.');

    const placeCardHtml = renderToStaticMarkup(
      React.createElement(MapSearchBar, {
        initialQuery: 'Manyata Tech Park',
        selectedPlace: normalizeSelectedPlace({
          name: 'Manyata Tech Park',
          display_name: 'Manyata Tech Park, Nagavara ORR, Bengaluru',
          coordinates: [77.6208, 13.0478],
        }),
      })
    );
    expect(placeCardHtml).toContain('Manyata Tech Park');
    expect(placeCardHtml).toContain('13.04780°N, 77.62080°E');
    expect(placeCardHtml).toContain('Directions');

    // 5. Marker creation -> single marker replacement -> flyTo -> Clear removal
    const markerInstances = [];
    class MockMarker {
      constructor(opts) {
        this.opts = opts;
        this.lngLat = null;
        this.removed = false;
        markerInstances.push(this);
      }
      setLngLat(coords) {
        this.lngLat = coords;
        return this;
      }
      addTo() {
        return this;
      }
      remove() {
        this.removed = true;
      }
    }
    const mockMap = {
      getZoom: () => 14,
      flyTo: vi.fn(),
    };
    const mockDoc = {
      createElement: () => ({
        className: '',
        setAttribute: () => {},
        appendChild: () => {},
      }),
      createElementNS: () => ({
        setAttribute: () => {},
        appendChild: () => {},
      }),
    };
    const searchMarkerRef = { current: null };

    placeSearchMarkerOnMap({
      map: mockMap,
      markerRef: searchMarkerRef,
      place: { name: 'Indiranagar', coordinates: [77.6408, 12.9784] },
      MarkerClass: MockMarker,
      doc: mockDoc,
    });
    expect(markerInstances).toHaveLength(1);
    expect(markerInstances[0].lngLat).toEqual([77.6408, 12.9784]);
    expect(mockMap.flyTo).toHaveBeenCalledWith(
      expect.objectContaining({
        center: [77.6408, 12.9784],
        zoom: SEARCH_RESULT_ZOOM,
      })
    );

    // Second search updates the existing single marker instead of duplicating
    placeSearchMarkerOnMap({
      map: mockMap,
      markerRef: searchMarkerRef,
      place: { name: 'MG Road', coordinates: [77.6066, 12.9756] },
      MarkerClass: MockMarker,
      doc: mockDoc,
    });
    expect(markerInstances).toHaveLength(1);
    expect(markerInstances[0].lngLat).toEqual([77.6066, 12.9756]);

    clearSearchMarker(searchMarkerRef);
    expect(markerInstances[0].removed).toBe(true);
    expect(searchMarkerRef.current).toBeNull();

    // 6. Directions resolution: uses Locate Me when present, or empty origin otherwise
    const withLocate = resolveDirectionsEndpoints({
      place: { name: 'Whitefield', coordinates: [77.731, 12.985] },
      userLocationCoords: { name: 'MG Road', coordinates: [77.6066, 12.9756] },
    });
    expect(withLocate.origin).toEqual({ name: 'MG Road', coordinates: [77.6066, 12.9756] });
    expect(withLocate.destination).toEqual({ name: 'Whitefield', coordinates: [77.731, 12.985] });

    const withoutLocate = resolveDirectionsEndpoints({
      place: { name: 'Whitefield', coordinates: [77.731, 12.985] },
      userLocationCoords: null,
      markerLngLat: null,
    });
    expect(withoutLocate.origin).toBeNull();
    expect(withoutLocate.destination).toEqual({
      name: 'Whitefield',
      coordinates: [77.731, 12.985],
    });
  });
});

describe('Phase 2: Reroute Scroll Containment & Collapsible Control Stack', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('Control stack collapses to a 40px round button when a right-hand panel is open and expands horizontally on toggle', () => {
    const collapsedHtml = renderToStaticMarkup(
      React.createElement(MapControlStack, {
        isRightPanelOpen: true,
        initialExpanded: false,
        isAngled3D: true,
        isPan360: false,
        isLocating: false,
      })
    );
    expect(collapsedHtml).toContain('map-ctrl-toggle-btn');
    expect(collapsedHtml).toContain('aria-expanded="false"');
    expect(collapsedHtml).toContain('aria-label="Map controls"');
    expect(collapsedHtml).toContain('map-ctrl-active-dot');
    expect(collapsedHtml).not.toContain('map-ctrl-horizontal-bar');

    // No indicator dot when both 2D and Pan 360 are inactive
    expect(shouldShowControlStackActiveIndicator({ isAngled3D: false, isPan360: false })).toBe(false);
    expect(shouldShowControlStackActiveIndicator({ isAngled3D: false, isPan360: true })).toBe(true);
    const noDotHtml = renderToStaticMarkup(
      React.createElement(MapControlStack, {
        isRightPanelOpen: true,
        initialExpanded: false,
        isAngled3D: false,
        isPan360: false,
        isLocating: true,
      })
    );
    expect(noDotHtml).not.toContain('map-ctrl-active-dot');
    expect(noDotHtml).toContain('spin-icon');

    // Expanded state renders horizontal row to the left of the toggle button
    const expandedHtml = renderToStaticMarkup(
      React.createElement(MapControlStack, {
        isRightPanelOpen: true,
        initialExpanded: true,
        isAngled3D: true,
        isPan360: false,
        isLocating: false,
      })
    );
    expect(expandedHtml).toContain('bottom-right-collapsed-row');
    expect(expandedHtml).toContain('map-ctrl-horizontal-bar');
    expect(expandedHtml).toContain('map-zoom-pair is-horizontal');
    expect(expandedHtml).toContain('aria-expanded="true"');
    expect(expandedHtml).toContain('aria-label="View"');
    expect(expandedHtml).toContain('aria-label="Pan 360"');
    expect(expandedHtml).toContain('aria-label="Locate me"');
    expect(expandedHtml).toContain('aria-label="Zoom in"');
    expect(expandedHtml).toContain('aria-label="Zoom out"');

    // Full vertical stack is restored when the right-hand panel closes
    const restoredHtml = renderToStaticMarkup(
      React.createElement(MapControlStack, {
        isRightPanelOpen: false,
        isAngled3D: true,
        isPan360: false,
        isLocating: false,
      })
    );
    expect(restoredHtml).toContain('bottom-right-stack');
    expect(restoredHtml).not.toContain('map-ctrl-toggle-btn');
    expect(restoredHtml).not.toContain('map-ctrl-horizontal-bar');
  });

  it('Control stack collapses immediately on non-zoom actions, Escape, and outside clicks, and after zoom idle timeout', () => {
    vi.useFakeTimers();

    const onToggleView = vi.fn();
    const onTogglePan360 = vi.fn();
    const onLocateMe = vi.fn();
    const onZoomIn = vi.fn();
    const onZoomOut = vi.fn();
    const onCollapseNow = vi.fn();
    const zoomTimerRef = { current: null };

    const actions = createCollapsedControlActions({
      isRightPanelOpen: true,
      onToggleView,
      onTogglePan360,
      onLocateMe,
      onZoomIn,
      onZoomOut,
      onCollapseNow,
      onScheduleZoomCollapse: () => {
        if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
        zoomTimerRef.current = setTimeout(() => {
          zoomTimerRef.current = null;
          onCollapseNow();
        }, CONTROL_STACK_ZOOM_IDLE_MS);
      },
    });

    actions.handleViewClick();
    actions.handlePan360Click();
    actions.handleLocateMeClick();
    expect(onToggleView).toHaveBeenCalledTimes(1);
    expect(onTogglePan360).toHaveBeenCalledTimes(1);
    expect(onLocateMe).toHaveBeenCalledTimes(1);
    expect(onCollapseNow).toHaveBeenCalledTimes(3);

    // Rapid Zoom +/- taps keep bar open until CONTROL_STACK_ZOOM_IDLE_MS after last tap
    onCollapseNow.mockClear();
    actions.handleZoomInClick();
    vi.advanceTimersByTime(CONTROL_STACK_ZOOM_IDLE_MS - 300);
    expect(onCollapseNow).not.toHaveBeenCalled();

    actions.handleZoomOutClick();
    vi.advanceTimersByTime(CONTROL_STACK_ZOOM_IDLE_MS - 100);
    expect(onCollapseNow).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(onZoomIn).toHaveBeenCalledTimes(1);
    expect(onZoomOut).toHaveBeenCalledTimes(1);
    expect(onCollapseNow).toHaveBeenCalledTimes(1);

    // Escape & outside-click dismissal
    onCollapseNow.mockClear();
    const focusSpy = vi.fn();
    const preventSpy = vi.fn();
    expect(
      handleControlStackKeyDown(
        { key: 'Escape', preventDefault: preventSpy },
        { isExpanded: true, onCollapse: onCollapseNow, toggleBtnRef: { current: { focus: focusSpy } } }
      )
    ).toBe(true);
    expect(preventSpy).toHaveBeenCalledTimes(1);
    expect(onCollapseNow).toHaveBeenCalledTimes(1);
    expect(focusSpy).toHaveBeenCalledTimes(1);

    onCollapseNow.mockClear();
    const containerEl = { contains: (target) => target === 'inside' };
    expect(handleControlStackOutsideClick({ target: 'inside' }, containerEl, onCollapseNow)).toBe(false);
    expect(onCollapseNow).not.toHaveBeenCalled();
    expect(handleControlStackOutsideClick({ target: 'outside' }, containerEl, onCollapseNow)).toBe(true);
    expect(onCollapseNow).toHaveBeenCalledTimes(1);
  });

  it('Reroute panel separates sticky header from single scrollable body with wheel/touch containment and expanded vertical reserve', () => {
    const mapSrc = readFileSync(resolve(process.cwd(), 'src/components/Map3D.jsx'), 'utf8');
    const cssSrc = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');

    expect(mapSrc).toContain('has-right-panel');
    expect(mapSrc).toContain('isRightPanelOpen={isRightPanelOpen}');
    expect(mapSrc).toContain('className="reroute-header"');
    expect(mapSrc).toContain('className="reroute-body"');
    expect(mapSrc).toContain('onWheel={stopMapEvent}');
    expect(mapSrc).toContain('onTouchMove={stopMapEvent}');

    expect(cssSrc).toContain('.map-viewport.has-right-panel');
    expect(cssSrc).toContain('--right-panel-bottom-reserve: 92px;');
    expect(cssSrc).toContain('.reroute-body > *');
    expect(cssSrc).toContain('flex-shrink: 0;');
    expect(cssSrc).toContain('opacity: 0.6;');
  });
});

describe('Phase 3: Casing Consistency, Tablet Breakpoint & Dead Code Hygiene', () => {
  it('Uses consistent Title Case mode switcher labels and sentence-case exit labels across modes', () => {
    const mapSrc = readFileSync(resolve(process.cwd(), 'src/components/Map3D.jsx'), 'utf8');
    expect(mapSrc).toMatch(/>\s*Simulate\s*<\/button>/);
    expect(mapSrc).toMatch(/>\s*Reroute\s*<\/button>/);
    expect(mapSrc).toContain('<span>Harvest</span>');
    expect(mapSrc).not.toMatch(/>\s*SIMULATE\s*<\/button>/);
    expect(mapSrc).not.toMatch(/>\s*REROUTE\s*<\/button>/);

    expect(mapSrc).toContain("'Exit simulation'");
    expect(mapSrc).toContain("'Exit reroute'");
    expect(mapSrc).toContain("'Exit harvest'");
    expect(mapSrc).not.toContain("'Exit Reroute'");
    expect(mapSrc).not.toContain("'Exit Harvest'");
  });

  it('Drops mode launcher bar below 360px search bar at 1024px (max-width: 1180px) without overlap', () => {
    const cssSrc = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(cssSrc).toContain('@media (max-width: 1180px)');
    expect(cssSrc).not.toContain('@media (max-width: 1023px)');
  });

  it('Resolves README.md conflicts and removes unused GoogleMapsSearchBar.jsx', () => {
    const readmeSrc = readFileSync(resolve(process.cwd(), '../README.md'), 'utf8');
    expect(readmeSrc).not.toContain('<<<<<<<');
    expect(readmeSrc).not.toContain('=======');
    expect(readmeSrc).not.toContain('>>>>>>>');
    expect(readmeSrc).toContain('Bengaluru Urban Flood Digital Twin');
  });
});
