import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  computeBlockBounds,
  simulateBlock24Hours,
  pooledCellsToGeoJSON,
  classifyThreeTierBuildingRisk,
} from '../utils/geo';
import { BENGALURU_FLOOD_LOCATIONS } from '../data/bengaluruFloodLocations';
import { BENGALURU_ROAD_EDGES } from '../data/bengaluruRoadGraph';
import { getStormDrainsByHierarchy } from '../data/bengaluruStormDrains';
import {
  resolveRunTargetHour,
  computeBlockRunContext,
  computeBlockHourImpact,
  computeBlockImpact,
} from '../utils/insights/blockAnalysis';
import BlockAnalysisCard from '../components/simulation/BlockAnalysisCard';

const TEST_BOUNDS = computeBlockBounds(77.5946, 12.9716);
const TRUNK_DRAINS = [
  ...getStormDrainsByHierarchy('PRIMARY'),
  ...getStormDrainsByHierarchy('SECONDARY'),
];

function makeBuildingPolygon(id, lng, lat, sizeM = 14) {
  const dLat = sizeM / 111320;
  const dLng = sizeM / (111320 * Math.cos((lat * Math.PI) / 180));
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

describe('Task 1: SIMULATE Responsiveness, Time Axis, Severity & Performance Regression Guards', () => {
  it('responds monotonically across (rain, clogging) slider settings in engine, GeoJSON water tiles, and impact', () => {
    const configs = [
      { rain: 20, clog: 10 },
      { rain: 60, clog: 70 },
      { rain: 120, clog: 70 },
      { rain: 200, clog: 100 },
    ];

    const peakDepths = [];
    const peakWetCounts = [];
    const peakWaterFeatureCounts = [];

    for (const cfg of configs) {
      const series = simulateBlock24Hours({
        bounds: TEST_BOUNDS,
        rainfallMmHr: cfg.rain,
        cloggingPercent: cfg.clog,
        queryElevation: () => 885,
        floodLocations: BENGALURU_FLOOD_LOCATIONS.features,
        stormDrains: TRUNK_DRAINS,
      });

      const targetHr = resolveRunTargetHour(series, 0);
      const impact = computeBlockImpact({
        series,
        hourIndex: targetHr,
        buildingFeatures: [],
        roadEdges: [],
        facilities: [],
        floodLocations: [],
        stormDrains: [],
      });

      const waterFc = pooledCellsToGeoJSON(series.hours[targetHr]);
      peakDepths.push(impact.peakDepth24hM);
      peakWetCounts.push(series.hours[targetHr].stats.wetCount);
      peakWaterFeatureCounts.push(waterFc.features.length);
    }

    for (let i = 1; i < peakDepths.length; i++) {
      expect(peakDepths[i]).toBeGreaterThanOrEqual(peakDepths[i - 1]);
      expect(peakWetCounts[i]).toBeGreaterThanOrEqual(peakWetCounts[i - 1]);
    }
    expect(peakDepths[0]).toBe(0);
    expect(peakDepths[2]).toBeGreaterThan(0.5);
    expect(peakDepths[3]).toBeGreaterThan(peakDepths[2]);
    expect(peakWaterFeatureCounts[0]).toBe(0);
    expect(peakWaterFeatureCounts[2]).toBeGreaterThan(0);
    expect(peakWaterFeatureCounts[3]).toBeGreaterThanOrEqual(peakWaterFeatureCounts[2]);
  });

  it('replaces previous simulation results completely when re-running with lower slider inputs', () => {
    const heavySeries = simulateBlock24Hours({
      bounds: TEST_BOUNDS,
      rainfallMmHr: 200,
      cloggingPercent: 90,
      queryElevation: () => 885,
    });
    const heavyHour = resolveRunTargetHour(heavySeries, 0);
    const heavyImpact = computeBlockImpact({ series: heavySeries, hourIndex: heavyHour });
    expect(heavyImpact.peakDepth24hM).toBeGreaterThan(1.0);
    expect(heavyImpact.maxDepthHourM).toBeGreaterThan(1.0);

    // Re-running with light rain clears flood impact at the same hour or resolved hour
    const lightSeries = simulateBlock24Hours({
      bounds: TEST_BOUNDS,
      rainfallMmHr: 20,
      cloggingPercent: 10,
      queryElevation: () => 885,
    });
    const lightAtPrevHour = computeBlockImpact({ series: lightSeries, hourIndex: heavyHour });
    const lightResolved = computeBlockImpact({
      series: lightSeries,
      hourIndex: resolveRunTargetHour(lightSeries, 0),
    });

    expect(lightAtPrevHour.peakDepth24hM).toBe(0);
    expect(lightAtPrevHour.maxDepthHourM).toBe(0);
    expect(lightAtPrevHour.floodedSharePct).toBe(0);
    expect(lightResolved.peakDepth24hM).toBe(0);
    expect(pooledCellsToGeoJSON(lightSeries.hours[heavyHour]).features).toHaveLength(0);
  });

  it('preserves Run gating and advances 0h Run to 24h peak hour while respecting scrubbed hours > 0', () => {
    const preRunHtml = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, {
        activeMode: 'SIMULATE',
        series: null,
        currentHour: 0,
      })
    );
    expect(preRunHtml).toBe('');

    const floodedSeries = simulateBlock24Hours({
      bounds: TEST_BOUNDS,
      rainfallMmHr: 120,
      cloggingPercent: 70,
      queryElevation: () => 885,
    });
    const impactMeta = computeBlockImpact({ series: floodedSeries, hourIndex: 0 });
    expect(floodedSeries.hours[0].stats.maxDepthM).toBe(0);
    expect(resolveRunTargetHour(floodedSeries, 0)).toBe(impactMeta.peakHour24h);
    expect(resolveRunTargetHour(floodedSeries, 0)).toBeGreaterThan(0);
    // Explicit non-zero hour chosen by user stays pinned on Update
    expect(resolveRunTargetHour(floodedSeries, 9)).toBe(9);

    const drySeries = simulateBlock24Hours({
      bounds: TEST_BOUNDS,
      rainfallMmHr: 20,
      cloggingPercent: 10,
      queryElevation: () => 885,
    });
    expect(resolveRunTargetHour(drySeries, 0)).toBe(0);
  });

  it('enforces exact 3-tier severity boundaries (0.29 / 0.30 / 0.59 / 0.60 / 0.79 / 0.80 m)', () => {
    expect(classifyThreeTierBuildingRisk(0.29)).toMatchObject({
      tier: 'NONE',
      color: null,
    });
    expect(classifyThreeTierBuildingRisk(0.30)).toMatchObject({
      tier: 'MODERATE',
      color: '#FDE047',
    });
    expect(classifyThreeTierBuildingRisk(0.59)).toMatchObject({
      tier: 'MODERATE',
      color: '#FDE047',
    });
    expect(classifyThreeTierBuildingRisk(0.60)).toMatchObject({
      tier: 'HIGH',
      color: '#F97316',
    });
    expect(classifyThreeTierBuildingRisk(0.79)).toMatchObject({
      tier: 'HIGH',
      color: '#F97316',
    });
    expect(classifyThreeTierBuildingRisk(0.80)).toMatchObject({
      tier: 'CRITICAL',
      color: '#EF4444',
    });

    // Verify building classification in computeBlockImpact matches exact cutoffs
    const depths = [0.29, 0.30, 0.59, 0.60, 0.79, 0.80];
    const cells = [];
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 16; c++) {
        cells.push({
          row: r,
          col: c,
          lng: TEST_BOUNDS.minLng + c * TEST_BOUNDS.lngStep,
          lat: TEST_BOUNDS.minLat + r * TEST_BOUNDS.latStep,
          elevation_m: 885,
          depth_meters: r === 0 && c < depths.length ? depths[c] : 0,
        });
      }
    }
    const syntheticSeries = {
      bounds: TEST_BOUNDS,
      gridSize: 16,
      minElev: 885,
      maxElev: 885,
      peakRainfallMmHr: 120,
      cloggingPercent: 70,
      hours: [
        {
          hour: 0,
          bounds: TEST_BOUNDS,
          gridSize: 16,
          lngStep: TEST_BOUNDS.lngStep,
          latStep: TEST_BOUNDS.latStep,
          cells,
        },
      ],
    };

    const buildings = depths.map((_, c) =>
      makeBuildingPolygon(
        c + 1,
        TEST_BOUNDS.minLng + c * TEST_BOUNDS.lngStep,
        TEST_BOUNDS.minLat
      )
    );
    const impact = computeBlockImpact({
      series: syntheticSeries,
      hourIndex: 0,
      buildingFeatures: buildings,
    });
    // 0.29 -> none, 0.30 & 0.59 -> 2 Mod, 0.60 & 0.79 -> 2 High, 0.80 -> 1 Crit
    expect(impact.buildings.totalInLoadedTiles).toBe(6);
    expect(impact.buildings.exposedTotal).toBe(5);
    expect(impact.buildings.tiers).toEqual({ MODERATE: 2, HIGH: 2, CRITICAL: 1 });
  });

  it('tracks active hour depth and 24h peak accurately across the time axis', () => {
    const series = simulateBlock24Hours({
      bounds: TEST_BOUNDS,
      rainfallMmHr: 140,
      cloggingPercent: 70,
      queryElevation: () => 885,
    });

    const ctx = computeBlockRunContext({ series });
    // Compute ground-truth max manually from raw hours
    let expectedPeak = 0;
    let expectedPeakHr = 0;
    for (let h = 0; h < series.hours.length; h++) {
      for (const cell of series.hours[h].cells) {
        if (cell.depth_meters > expectedPeak) {
          expectedPeak = cell.depth_meters;
          expectedPeakHr = h;
        }
      }
    }

    expect(ctx.peakDepth24hM).toBe(Number(expectedPeak.toFixed(2)));
    expect(ctx.peakHour24h).toBe(expectedPeakHr);

    const hr0 = computeBlockHourImpact(ctx, 0);
    const hrPeak = computeBlockHourImpact(ctx, expectedPeakHr);
    expect(hr0.hourIndex).toBe(0);
    expect(hr0.maxDepthHourM).toBe(0);
    expect(hrPeak.hourIndex).toBe(expectedPeakHr);
    expect(hrPeak.maxDepthHourM).toBe(ctx.peakDepth24hM);
  });

  it('executes heavy hotspot/BBMP/SWD analysis once per run and scrubs all 25 hours rapidly', () => {
    const series = simulateBlock24Hours({
      bounds: TEST_BOUNDS,
      rainfallMmHr: 140,
      cloggingPercent: 80,
      queryElevation: () => 885,
      floodLocations: BENGALURU_FLOOD_LOCATIONS.features,
      stormDrains: TRUNK_DRAINS,
    });

    const sampleElevSpy = vi.fn(() => ({ valueM: 885, source: 'Mock DEM' }));
    const ctx = computeBlockRunContext({
      series,
      roadEdges: BENGALURU_ROAD_EDGES,
      sampleElevation: sampleElevSpy,
      floodLocations: BENGALURU_FLOOD_LOCATIONS.features,
      stormDrains: TRUNK_DRAINS,
    });

    // At most 3 hotspots * (1 center + 8 ring elevation samples) = 27 calls, executed once per Run
    expect(ctx.hotspotBases.length).toBeGreaterThan(0);
    expect(ctx.hotspotBases.length).toBeLessThanOrEqual(3);
    const elevCallsAfterRun = sampleElevSpy.mock.calls.length;
    expect(elevCallsAfterRun).toBe(ctx.hotspotBases.length * 9);

    const tStart = performance.now();
    for (let h = 0; h < series.hours.length; h++) {
      const hrImpact = computeBlockHourImpact(ctx, h);
      expect(hrImpact.hourIndex).toBe(h);
    }
    const elapsedMs = performance.now() - tStart;

    // Hour scrubbing across 25 hours never re-runs hotspot / elevation ring / BBMP / SWD scans
    expect(sampleElevSpy.mock.calls.length).toBe(elevCallsAfterRun);
    // 25 hour switches complete in well under 500ms total
    expect(elapsedMs).toBeLessThan(500);
  });
});
