import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { computeBlockBounds } from '../utils/geo';
import { computeBlockAreaMetrics } from '../utils/insights/geometry';
import { fetchEssentialServices } from '../utils/insights/essentialServices';
import { OVERPASS_FETCH_TIMEOUT_MS } from '../config/insightsConfig';

afterEach(() => {
  vi.useRealTimers();
});

describe('QA pass regression tests', () => {
  it('QA-1: block size labels match the calculated block (~1.1 km x 1.1 km, 1.2 km2), not "1 km x 1 km"', () => {
    const m = computeBlockAreaMetrics(computeBlockBounds(77.5946, 12.9716), 16);
    expect(m.areaSqKm).toBe(1.2);
    expect(m.widthM).toBeGreaterThan(1050);
    expect(m.widthM).toBeLessThan(1150);
    expect(m.heightM).toBeGreaterThan(1050);
    expect(m.heightM).toBeLessThan(1150);

    const src = readFileSync(resolve(process.cwd(), 'src/components/Map3D.jsx'), 'utf8');
    expect(src).not.toContain('1 km &times; 1 km Spotlight');
    expect(src).not.toContain('<strong>1 km &times; 1 km (16&times;16)</strong>');
    expect(src).toContain('&asymp;1.1 km &times; 1.1 km Spotlight');
  });

  it('QA-2: a stalled Overpass request is aborted after the named timeout and reported as unavailable (never hangs)', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn(
      (_url, opts) =>
        new Promise((_resolve, reject) => {
          opts?.signal?.addEventListener('abort', () => {
            const e = new Error('aborted');
            e.name = 'AbortError';
            reject(e);
          });
        })
    );
    const storage = { getItem: () => null, setItem: vi.fn() };
    const pending = fetchEssentialServices({
      bounds: { minLng: 77.59, minLat: 12.967, maxLng: 77.6, maxLat: 12.977 },
      fetchImpl,
      storage,
      nowMs: 1,
    });
    await vi.advanceTimersByTimeAsync(OVERPASS_FETCH_TIMEOUT_MS + 10);
    const res = await pending;
    expect(res.ok).toBe(false);
    expect(res.error).toBe('Facility data unavailable');
    expect(res.diagnostic).toBe('Overpass request timed out');
    expect(res.facilities).toEqual([]);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('QA-3: Map3D clears Harvest idle timeout, invalidates in-flight request IDs on unmount, and marks route buttons aria-pressed', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/components/Map3D.jsx'), 'utf8');
    expect(src).toContain('if (idleTimeoutId) clearTimeout(idleTimeoutId);');
    expect(src).toContain('aria-pressed={isSelected}');

    // Extract the unmount cleanup block inside Map3D's map initialisation effect
    const cleanupStart = src.indexOf('      return () => {\r\n        simulationRequestIdRef.current++;');
    const altStart = cleanupStart !== -1 ? cleanupStart : src.indexOf('      return () => {\n        simulationRequestIdRef.current++;');
    expect(altStart).toBeGreaterThan(-1);
    const cleanupSnippet = src.slice(altStart, altStart + 220);
    expect(cleanupSnippet).toContain('simulationRequestIdRef.current++');
    expect(cleanupSnippet).toContain('rerouteRequestIdRef.current++');
    expect(cleanupSnippet).toContain('harvestRequestIdRef.current++');
  });
});
