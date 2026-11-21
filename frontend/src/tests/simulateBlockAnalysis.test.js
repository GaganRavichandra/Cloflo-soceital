import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { computeBlockBounds, simulateBlock24Hours } from '../utils/geo';
import { computeBlockCatchment } from '../utils/insights/blockCatchment';
import { computeBlockAreaMetrics } from '../utils/insights/geometry';
import {
  computeBlockImpact,
  computeBlockEvidence,
} from '../utils/insights/blockAnalysis';
import { fetchEssentialServices } from '../utils/insights/essentialServices';
import BlockAnalysisCard from '../components/simulation/BlockAnalysisCard';

const SAMPLE_BOUNDS = computeBlockBounds(77.6, 12.97);

function makeSquareFeature(id, lng, lat, widthMeters, heightMeters) {
  const dLat = heightMeters / 111320;
  const dLng = widthMeters / (111320 * Math.cos((lat * Math.PI) / 180));
  return {
    type: 'Feature',
    id,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [lng, lat],
          [lng + dLng, lat],
          [lng + dLng, lat + dLat],
          [lng, lat + dLat],
          [lng, lat],
        ],
      ],
    },
  };
}

describe('Phase 1: True Block Area & Block Catchment Accumulation (8-Neighbour D8)', () => {
  it('computes consistent geodesic block area (~1.2 km2 for BLOCK_HALF_SPAN_DEG 0.005)', () => {
    const metrics = computeBlockAreaMetrics(SAMPLE_BOUNDS, 16);
    expect(metrics.areaSqKm).toBeGreaterThan(1.15);
    expect(metrics.areaSqKm).toBeLessThan(1.25);
    expect(metrics.areaSqM).toBeGreaterThan(1150000);
  });

  it('accumulates monotonically down a planar slope', () => {
    const cells = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        cells.push({ row: r, col: c, elevation_m: 100 - c * 2 });
      }
    }
    const res = computeBlockCatchment({ cells, bounds: SAMPLE_BOUNDS, gridSize: 5 });
    expect(res.totalCells).toBe(25);
    const row0 = res.cells.filter((c) => c.row === 0).sort((a, b) => a.col - b.col);
    expect(row0.map((c) => c.flowAccumCells)).toEqual([1, 2, 3, 4, 5]);
    expect(res.maxAccumCells).toBe(5);
    expect(res.caveat).toContain('Block-scale estimate from terrain only');
  });

  it('routes every cell into the single lowest pit of a synthetic bowl', () => {
    const cells = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const dist = Math.hypot(r - 2, c - 2);
        cells.push({ row: r, col: c, elevation_m: 880 + dist * 3 });
      }
    }
    const res = computeBlockCatchment({ cells, bounds: SAMPLE_BOUNDS, gridSize: 5 });
    const center = res.cells.find((c) => c.row === 2 && c.col === 2);
    expect(center.isSink).toBe(true);
    expect(center.flowAccumCells).toBe(25);
    expect(center.contributingAreaSqM).toBeCloseTo(25 * res.cellAreaSqM, -1);
  });

  it('keeps flow accumulation = 1 across a flat DEM with no false routing', () => {
    const cells = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        cells.push({ row: r, col: c, elevation_m: 890 });
      }
    }
    const res = computeBlockCatchment({ cells, bounds: SAMPLE_BOUNDS, gridSize: 4 });
    expect(res.maxAccumCells).toBe(1);
    expect(res.sinks).toHaveLength(0);
  });
});

describe('Phase 1: Block Impact (depth_meters 24h peak + hotspot filter), Evidence & Overpass Cache', () => {
  it('reads geo.js depth_meters field across all 24h states (non-zero 24h peak at hour 0)', () => {
    const realSeries = simulateBlock24Hours({
      bounds: SAMPLE_BOUNDS,
      rainfallMmHr: 120,
      cloggingPercent: 70,
      queryElevation: () => 885,
      floodLocations: [
        {
          type: 'Feature',
          properties: { name: 'Low Depression' },
          geometry: { type: 'Point', coordinates: SAMPLE_BOUNDS.center },
        },
      ],
      stormDrains: [],
    });

    const impactAtHr0 = computeBlockImpact({
      series: realSeries,
      hourIndex: 0,
      buildingFeatures: [],
      roadEdges: [],
      facilities: [],
      floodLocations: [],
      stormDrains: [],
    });

    expect(impactAtHr0.maxDepthHourM).toBe(0);
    expect(impactAtHr0.peakDepth24hM).toBeGreaterThan(0.3);
    expect(impactAtHr0.peakHour24h).toBeGreaterThan(0);
    expect(impactAtHr0.hotspots.length).toBeGreaterThan(0);
    expect(impactAtHr0.hotspots[0].peakDepthM).toBeGreaterThanOrEqual(0.3);
  });

  it('omits hotspots and shows empty list when 24h peak is below 0.30 m', () => {
    const dryCells = Array.from({ length: 256 }, (_, i) => ({
      row: Math.floor(i / 16),
      col: i % 16,
      lng: SAMPLE_BOUNDS.minLng,
      lat: SAMPLE_BOUNDS.minLat,
      elevation_m: 890,
      depth_meters: 0.15,
    }));
    const drySeries = {
      bounds: SAMPLE_BOUNDS,
      gridSize: 16,
      minElev: 890,
      maxElev: 890,
      peakRainfallMmHr: 15,
      cloggingPercent: 10,
      hours: [{ hour: 0, bounds: SAMPLE_BOUNDS, gridSize: 16, cells: dryCells }],
    };

    const impact = computeBlockImpact({
      series: drySeries,
      hourIndex: 0,
    });
    expect(impact.hotspots).toEqual([]);
  });

  it('computes block impact tier counts, road fraction, hotspots, and evidence cross-check', () => {
    const cells = [];
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 16; c++) {
        const lng = SAMPLE_BOUNDS.minLng + ((SAMPLE_BOUNDS.maxLng - SAMPLE_BOUNDS.minLng) * c) / 15;
        const lat = SAMPLE_BOUNDS.minLat + ((SAMPLE_BOUNDS.maxLat - SAMPLE_BOUNDS.minLat) * r) / 15;
        const depth = r < 4 ? 0.9 : r < 8 ? 0.45 : 0.05;
        cells.push({
          row: r,
          col: c,
          lng,
          lat,
          elevation_m: 890 - (15 - r),
          depth_meters: depth,
        });
      }
    }
    const series = {
      bounds: SAMPLE_BOUNDS,
      gridSize: 16,
      minElev: 875,
      maxElev: 890,
      peakRainfallMmHr: 120,
      cloggingPercent: 70,
      hours: [
        {
          hour: 0,
          bounds: SAMPLE_BOUNDS,
          gridSize: 16,
          lngStep: SAMPLE_BOUNDS.lngStep,
          latStep: SAMPLE_BOUNDS.latStep,
          cells,
        },
      ],
    };

    const bCrit = makeSquareFeature(101, SAMPLE_BOUNDS.minLng + 0.001, SAMPLE_BOUNDS.minLat + 0.0005, 15, 15);
    const bMod = makeSquareFeature(102, SAMPLE_BOUNDS.minLng + 0.002, SAMPLE_BOUNDS.minLat + 0.003, 15, 15);
    const bDry = makeSquareFeature(103, SAMPLE_BOUNDS.minLng + 0.002, SAMPLE_BOUNDS.maxLat - 0.001, 15, 15);

    const impact = computeBlockImpact({
      series,
      hourIndex: 0,
      buildingFeatures: [bCrit, bMod, bDry],
      roadEdges: [
        {
          id: 'r_test',
          name: 'Test Arterial',
          distanceKm: 1.0,
          coordinates: [
            [SAMPLE_BOUNDS.minLng + 0.002, SAMPLE_BOUNDS.minLat + 0.0005],
            [SAMPLE_BOUNDS.minLng + 0.002, SAMPLE_BOUNDS.maxLat - 0.0005],
          ],
        },
      ],
      facilities: [
        {
          id: 'node_1',
          name: 'Block Clinic',
          category: 'clinic',
          categoryLabel: 'Clinic',
          coordinates: [SAMPLE_BOUNDS.minLng + 0.002, SAMPLE_BOUNDS.minLat + 0.0005],
        },
      ],
      floodLocations: [],
      stormDrains: [],
    });

    expect(impact.buildings.exposedTotal).toBe(2);
    expect(impact.buildings.tiers.CRITICAL).toBe(1);
    expect(impact.buildings.tiers.MODERATE).toBe(1);
    expect(impact.roads.affectedSegmentsCount).toBe(1);
    expect(impact.roads.affectedLengthKm).toBeGreaterThan(0.3);
    expect(impact.services.items).toHaveLength(1);
    expect(impact.hotspots.length).toBeGreaterThan(0);

    const evidenceWithBbmp = computeBlockEvidence({
      series,
      floodLocations: [
        {
          type: 'Feature',
          properties: { name: 'BBMP Point A' },
          geometry: { type: 'Point', coordinates: [SAMPLE_BOUNDS.minLng + 0.002, SAMPLE_BOUNDS.minLat + 0.0005] },
        },
        {
          type: 'Feature',
          properties: { name: 'BBMP Point Dry' },
          geometry: { type: 'Point', coordinates: [SAMPLE_BOUNDS.minLng + 0.002, SAMPLE_BOUNDS.maxLat - 0.001] },
        },
      ],
      stormDrains: [],
    });
    expect(evidenceWithBbmp.crossCheck.statement).toContain('1 of 2 BBMP-listed flood-prone locations');
    expect(evidenceWithBbmp.crossCheck.label).toContain('Not an accuracy score');
  });

  it('caches Overpass responses cleanly and falls back to Facility data unavailable offline', async () => {
    const store = new Map();
    const mockStorage = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
    };
    const mockFetchOk = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        elements: [
          { type: 'node', id: 1, lon: 77.6, lat: 12.97, tags: { amenity: 'hospital', name: 'Test Hosp' } },
        ],
      }),
    });

    const first = await fetchEssentialServices({
      bounds: SAMPLE_BOUNDS,
      fetchImpl: mockFetchOk,
      storage: mockStorage,
      nowMs: 1000,
    });
    expect(first.ok).toBe(true);
    expect(first.facilities).toHaveLength(1);
    expect(mockFetchOk).toHaveBeenCalledTimes(1);

    const second = await fetchEssentialServices({
      bounds: SAMPLE_BOUNDS,
      fetchImpl: mockFetchOk,
      storage: mockStorage,
      nowMs: 2000,
    });
    expect(second.fromCache).toBe(true);
    expect(mockFetchOk).toHaveBeenCalledTimes(1);

    const offline = await fetchEssentialServices({
      bounds: SAMPLE_BOUNDS,
      fetchImpl: vi.fn().mockRejectedValue(new Error('Network down')),
      storage: { getItem: () => null, setItem: () => {} },
    });
    expect(offline.ok).toBe(false);
    expect(offline.error).toBe('Facility data unavailable');
  });

  it('renders single-section accordion (Impact open by default), omits Harvesting, and handles No flooding modelled', () => {
    const beforeRun = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, {
        activeMode: 'SIMULATE',
        series: null,
      })
    );
    expect(beforeRun).toBe('');

    const drySeries = {
      bounds: SAMPLE_BOUNDS,
      gridSize: 16,
      minElev: 880,
      maxElev: 895,
      peakRainfallMmHr: 20,
      cloggingPercent: 10,
      hours: [
        {
          hour: 0,
          bounds: SAMPLE_BOUNDS,
          gridSize: 16,
          lngStep: SAMPLE_BOUNDS.lngStep,
          latStep: SAMPLE_BOUNDS.latStep,
          cells: Array.from({ length: 256 }, (_, i) => ({
            row: Math.floor(i / 16),
            col: i % 16,
            lng: 77.6,
            lat: 12.97,
            elevation_m: 885,
            depth_meters: 0,
          })),
        },
      ],
    };

    const htmlDefault = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, {
        activeMode: 'SIMULATE',
        series: drySeries,
        currentHour: 0,
        liveRainfallMmHr: 120,
        liveCloggingPercent: 10,
        initialShowMore: true,
        initialFacilitiesState: { facilities: [], error: 'Facility data unavailable', cachedAt: null, loadedForKey: 'x' },
        initialBuildingFeatures: [],
      })
    );
    expect(htmlDefault).toContain('Block analysis');
    expect(htmlDefault).toContain('Parameters changed');
    expect(htmlDefault).toContain('No flooding modelled in this block for the current inputs');
    expect(htmlDefault).toContain('id="ba-panel-impact"');
    expect(htmlDefault).not.toContain('id="ba-panel-catchment"');
    expect(htmlDefault).not.toContain('id="ba-panel-evidence"');
    expect(htmlDefault).not.toContain('Harvesting');

    const htmlCollapsed = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, {
        activeMode: 'SIMULATE',
        series: drySeries,
        initialShowMore: true,
        initialOpenSection: null,
        initialFacilitiesState: { facilities: [], error: null, cachedAt: null, loadedForKey: 'x' },
        initialBuildingFeatures: [],
      })
    );
    expect(htmlCollapsed).not.toContain('id="ba-panel-impact"');
    expect(htmlCollapsed).toContain('flooded');

    const htmlCatchment = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, {
        activeMode: 'SIMULATE',
        series: drySeries,
        initialShowMore: true,
        initialOpenSection: 'catchment',
        initialFacilitiesState: { facilities: [], error: null, cachedAt: null, loadedForKey: 'x' },
        initialBuildingFeatures: [],
      })
    );
    expect(htmlCatchment).toContain('id="ba-panel-catchment"');
    expect(htmlCatchment).not.toContain('id="ba-panel-impact"');
    expect(htmlCatchment).not.toContain('id="ba-panel-evidence"');
  });
});
