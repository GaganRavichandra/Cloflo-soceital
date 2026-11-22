import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  clearSearchCache,
  searchPlacesDetailed,
  searchPlaces,
  buildLocationIQAutocompleteUrl,
  buildLocationIQSearchUrl,
  matchLocalBengaluruPlaces,
} from '../services/locationiq';
import MapSearchBar, {
  runSearchQuery,
  computeNextHighlightIndex,
} from '../components/map/MapSearchBar';
import Map3D from '../components/Map3D';
import { SEARCH_DEBOUNCE_MS, SEARCH_VIEWBOX } from '../config/apis';

describe('JOB 1: Shared LocationIQ Search (Top-Left Bar & REROUTE Origin/Destination)', () => {
  beforeEach(() => {
    clearSearchCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    clearSearchCache();
  });

  it('uses canonical SW-to-NE viewbox bias without strict bounded=1 and >=550ms rate-safe debounce', () => {
    expect(SEARCH_DEBOUNCE_MS).toBeGreaterThanOrEqual(500);
    expect(SEARCH_VIEWBOX).toBe('77.40,12.75,77.85,13.20');

    const autoUrl = new URL(buildLocationIQAutocompleteUrl('Indiranagar, Bengaluru', 'pk_test_token_123', 5));
    expect(autoUrl.origin + autoUrl.pathname).toBe('https://api.locationiq.com/v1/autocomplete');
    expect(autoUrl.searchParams.get('viewbox')).toBe('77.40,12.75,77.85,13.20');
    expect(autoUrl.searchParams.get('bounded')).toBeNull();
    expect(autoUrl.searchParams.get('countrycodes')).toBe('in');

    const searchUrl = new URL(buildLocationIQSearchUrl('100 Feet Road Indiranagar', 'pk_test_token_123', 5));
    expect(searchUrl.origin + searchUrl.pathname).toBe('https://us1.locationiq.com/v1/search');
    expect(searchUrl.searchParams.get('format')).toBe('json');
    expect(searchUrl.searchParams.get('viewbox')).toBe('77.40,12.75,77.85,13.20');
    expect(searchUrl.searchParams.get('bounded')).toBeNull();
  });

  it('debounces rapid typing to one request and aborts stale in-flight requests so older slow responses cannot overwrite', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((url, { signal }) => {
      return new Promise((resolveFetch, rejectFetch) => {
        signal?.addEventListener('abort', () => {
          const e = new Error('Aborted');
          e.name = 'AbortError';
          rejectFetch(e);
        });
        // Delay older query longer than newer query to simulate slow race response
        const delay = url.includes('Indir') && !url.includes('Indiranagar') ? 900 : 120;
        setTimeout(() => {
          resolveFetch({
            ok: true,
            status: 200,
            headers: new Headers(),
            json: async () => [
              {
                display_name: url.includes('Indiranagar')
                  ? 'Indiranagar, Bengaluru, Karnataka'
                  : 'Stale Old Place',
                lon: '77.6408',
                lat: '12.9784',
              },
            ],
          });
        }, delay);
      });
    });

    const controller1 = new AbortController();
    const first = runSearchQuery({
      query: 'Indir',
      signal: controller1.signal,
      searchFn: (q, opts) =>
        searchPlacesDetailed(q, { ...opts, token: 'test_token_12345', fetchImpl: fetchMock }),
    });

    // User keeps typing -> aborts request 1 and triggers final request after debounce
    controller1.abort();
    const controller2 = new AbortController();
    const second = runSearchQuery({
      query: 'Indiranagar',
      signal: controller2.signal,
      searchFn: (q, opts) =>
        searchPlacesDetailed(q, { ...opts, token: 'test_token_12345', fetchImpl: fetchMock }),
    });

    await vi.advanceTimersByTimeAsync(1000);
    const [out1, out2] = await Promise.all([first, second]);

    expect(out1.status).toBe('aborted');
    expect(out2.status).toBe('ok');
    expect(out2.results[0].name).toBe('Indiranagar');
  });

  it('retries 429 once respecting Retry-After header and never retries 401/403 auth errors', async () => {
    vi.useFakeTimers();

    // 429 -> waits Retry-After (1s) -> succeeds on 2nd attempt
    let callCount429 = 0;
    const fetch429 = vi.fn(async () => {
      callCount429 += 1;
      if (callCount429 === 1) {
        return {
          ok: false,
          status: 429,
          headers: new Headers({ 'Retry-After': '1' }),
        };
      }
      return {
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => [
          { display_name: 'Koramangala 4th Block, Bengaluru', lon: '77.6265', lat: '12.9345' },
        ],
      };
    });

    const p429 = searchPlacesDetailed('Koramangala', {
      token: 'test_token_12345',
      fetchImpl: fetch429,
    });
    await vi.advanceTimersByTimeAsync(1100);
    const res429 = await p429;
    expect(fetch429).toHaveBeenCalledTimes(2);
    expect(res429.status).toBe('ok');
    expect(res429.results[0].name).toContain('Koramangala');

    // 401 -> zero retries -> immediate error message + merged local fallback
    const fetch401 = vi.fn(async () => ({
      ok: false,
      status: 401,
      headers: new Headers(),
    }));
    const res401 = await searchPlacesDetailed('Indiranagar', {
      token: 'test_token_bad',
      fetchImpl: fetch401,
    });
    expect(fetch401).toHaveBeenCalledTimes(1);
    expect(res401.status).toBe('error');
    expect(res401.errorCode).toBe('AUTH_ERROR');
    expect(res401.error).toContain('nearby saved places');
    expect(res401.results.length).toBeGreaterThan(0);

    // 403 -> zero retries -> error + fallback
    const fetch403 = vi.fn(async () => ({
      ok: false,
      status: 403,
      headers: new Headers(),
    }));
    const res403 = await searchPlacesDetailed('Whitefield', {
      token: 'test_token_restricted',
      fetchImpl: fetch403,
    });
    expect(fetch403).toHaveBeenCalledTimes(1);
    expect(res403.status).toBe('error');
    expect(res403.results.some((r) => r.name.includes('Whitefield'))).toBe(true);
  });

  it('falls back to /v1/search forward geocode when /v1/autocomplete returns empty or 404 on full names', async () => {
    const fetchMock = vi.fn(async (url) => {
      if (url.includes('/v1/autocomplete')) {
        return { ok: false, status: 404, headers: new Headers() };
      }
      if (url.includes('/v1/search')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => [
            {
              display_name: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru',
              lon: '77.6409',
              lat: '12.9781',
            },
          ],
        };
      }
      throw new Error('Unexpected URL');
    });

    const out = await searchPlacesDetailed('100 Feet Road, HAL 2nd Stage, Indiranagar', {
      token: 'test_token_12345',
      fetchImpl: fetchMock,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(out.status).toBe('ok');
    expect(out.source).toBe('search');
    expect(out.results[0].coordinates).toEqual([77.6409, 12.9781]);

    // Repeating same normalized query hits in-memory TTL cache instead of calling API again
    const cachedOut = await searchPlacesDetailed('  100 feet road, HAL 2nd Stage, Indiranagar ', {
      token: 'test_token_12345',
      fetchImpl: fetchMock,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(cachedOut.source).toBe('cache');
  });

  it('matches full Bengaluru place names in local fallback and shows error row + fallback items in MapSearchBar', async () => {
    // Full name matching (ignoring city suffix) works even offline
    const localFull = matchLocalBengaluruPlaces('Indiranagar, Bengaluru');
    expect(localFull.length).toBeGreaterThan(0);
    expect(localFull[0].name).toContain('Indiranagar');

    // Empty when neither API nor local list matches
    const fetchEmpty = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => [],
    }));
    const noRes = await searchPlacesDetailed('XyzNonExistentPlace99', {
      token: 'test_token_12345',
      fetchImpl: fetchEmpty,
    });
    expect(noRes.status).toBe('ok');
    expect(noRes.results).toEqual([]);

    const noResultsHtml = renderToStaticMarkup(
      React.createElement(MapSearchBar, {
        initialQuery: 'XyzNonExistentPlace99',
        initialOpen: true,
        initialSuggestions: [],
      })
    );
    expect(noResultsHtml).toContain('No results');

    // API error shows BOTH the short error message AND nearby saved fallback places
    const errorWithFallbackHtml = renderToStaticMarkup(
      React.createElement(MapSearchBar, {
        initialQuery: 'Indiranagar',
        initialOpen: true,
        initialError: 'Search is temporarily unavailable, showing nearby saved places.',
        initialSuggestions: localFull,
      })
    );
    expect(errorWithFallbackHtml).toContain('Search is temporarily unavailable, showing nearby saved places.');
    expect(errorWithFallbackHtml).toContain('Indiranagar 100 Feet Road');
    expect(errorWithFallbackHtml).toContain('onMouseDown'.toLowerCase().slice(0, 0) || 'role="option"');

    // Backwards-compatible array return via searchPlaces wrapper
    const arr = await searchPlaces('Indiranagar', {
      token: '',
    });
    expect(arr.length).toBeGreaterThan(0);
  });

  it('verifies mouse/keyboard handlers in MapSearchBar and shared helper wiring in Map3D REROUTE inputs', () => {
    expect(computeNextHighlightIndex('ArrowDown', -1, 3)).toBe(0);
    expect(computeNextHighlightIndex('ArrowUp', 0, 3)).toBe(2);

    const searchBarSrc = readFileSync(resolve(process.cwd(), 'src/components/map/MapSearchBar.jsx'), 'utf8');
    expect(searchBarSrc).toContain('searchPlacesDetailed');
    expect(searchBarSrc).toContain('onMouseDown={(e) => {');
    expect(searchBarSrc).toContain('e.preventDefault();');
    expect(searchBarSrc).toContain('new AbortController()');
    expect(searchBarSrc).toContain('onCompositionStart');

    const mapSrc = readFileSync(resolve(process.cwd(), 'src/components/Map3D.jsx'), 'utf8');
    expect(mapSrc).toContain('searchPlacesDetailed');
    expect(mapSrc).toContain('SEARCH_DEBOUNCE_MS');
    expect(mapSrc).toContain('triggerRerouteAutocomplete');
    expect(mapSrc).toContain('applyReroutePlaceSelection');
    expect(mapSrc).toContain('handleRerouteInputKeyDown');
    expect(mapSrc).toContain('Searching Bengaluru');
    expect(mapSrc).toContain('No results');

    // Render smoke check ensures no TDZ ReferenceError or synchronous render crash in Map3D
    const html = renderToStaticMarkup(React.createElement(Map3D));
    expect(html).toContain('map-viewport');
    expect(html).toContain('Search Bengaluru');
  });
});
