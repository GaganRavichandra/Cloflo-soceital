import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { computeBlockBounds, simulateBlock24Hours } from '../utils/geo';
import {
  formatDepth2,
  classifyDepthTierMeta,
  getEmptyFloodState,
  buildBlockSummarySentence,
  getShortHotspotReason,
} from '../utils/insights/blockSummary';
import BlockAnalysisCard from '../components/simulation/BlockAnalysisCard';

const TEST_BOUNDS = computeBlockBounds(77.5946, 12.9716);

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

describe('Task 2: Concise Block Analysis Card UI Helpers & Layout Rules', () => {
  it('builds deterministic 1-sentence summaries and omits missing/zero optional clauses', () => {
    const full = buildBlockSummarySentence({
      hourIndex: 13,
      floodedSharePct: 42.5,
      maxDepthHourM: 0.64,
      peakDepth24hM: 0.64,
      peakHour24h: 13,
      buildings: { totalInLoadedTiles: 40, exposedTotal: 12 },
      roads: { affectedLengthKm: 0.85 },
    });
    expect(full).toBe(
      'At hour 13h, 42.5% of this block is modelled flooded (max 0.64 m), with 12 of 40 loaded buildings potentially exposed and 0.85 km of arterial road affected.'
    );

    const noBuildings = buildBlockSummarySentence({
      hourIndex: 13,
      floodedSharePct: 42.5,
      maxDepthHourM: 0.64,
      peakDepth24hM: 0.64,
      peakHour24h: 13,
      buildings: { totalInLoadedTiles: 0, exposedTotal: 0 },
      roads: { affectedLengthKm: 0.85 },
    });
    expect(noBuildings).toBe(
      'At hour 13h, 42.5% of this block is modelled flooded (max 0.64 m), with 0.85 km of arterial road affected.'
    );

    const neitherOptional = buildBlockSummarySentence({
      hourIndex: 13,
      floodedSharePct: 42.5,
      maxDepthHourM: 0.64,
      peakDepth24hM: 0.64,
      peakHour24h: 13,
      buildings: { totalInLoadedTiles: 0, exposedTotal: 0 },
      roads: { affectedLengthKm: 0 },
    });
    expect(neitherOptional).toBe(
      'At hour 13h, 42.5% of this block is modelled flooded (max 0.64 m).'
    );
  });

  it('classifies severity chips strictly at 0.29 / 0.30 / 0.59 / 0.60 / 0.79 / 0.80 m boundaries', () => {
    expect(classifyDepthTierMeta(0.29)).toMatchObject({ tier: 'NONE', toneClass: 'tier-none' });
    expect(classifyDepthTierMeta(0.30)).toMatchObject({
      tier: 'MODERATE',
      toneClass: 'tier-moderate',
      color: '#FDE047',
    });
    expect(classifyDepthTierMeta(0.59)).toMatchObject({
      tier: 'MODERATE',
      toneClass: 'tier-moderate',
    });
    expect(classifyDepthTierMeta(0.60)).toMatchObject({
      tier: 'HIGH',
      toneClass: 'tier-high',
      color: '#F97316',
    });
    expect(classifyDepthTierMeta(0.79)).toMatchObject({
      tier: 'HIGH',
      toneClass: 'tier-high',
    });
    expect(classifyDepthTierMeta(0.80)).toMatchObject({
      tier: 'CRITICAL',
      toneClass: 'tier-critical',
      color: '#EF4444',
    });
    expect(formatDepth2(0.6)).toBe('0.60 m');
  });

  it('assigns hotspot short-reason priority deterministically (terrain dip -> BBMP -> SWD -> fallback)', () => {
    expect(
      getShortHotspotReason({
        deltaZM: -1.4,
        nearbyFloodLocation: { name: 'A', distanceM: 100 },
        nearbyStormDrain: { hierarchy: 'PRIMARY', distanceM: 40 },
      })
    ).toContain('Low-lying');

    expect(
      getShortHotspotReason({
        deltaZM: -0.2,
        nearbyFloodLocation: { name: 'Bellandur Underpass', distanceM: 120 },
        nearbyStormDrain: { hierarchy: 'PRIMARY', distanceM: 40 },
      })
    ).toContain('Near BBMP spot');

    expect(
      getShortHotspotReason({
        deltaZM: null,
        nearbyFloodLocation: null,
        nearbyStormDrain: { hierarchy: 'PRIMARY', distanceM: 40 },
      })
    ).toContain('Near primary drain');

    expect(
      getShortHotspotReason({
        deltaZM: 0.2,
        nearbyFloodLocation: null,
        nearbyStormDrain: null,
      })
    ).toBe('Modelled ponding depression');
  });

  it('handles DRY_NOW (Level 1 + Jump to peak) and NONE_24H without clutter while preserving Level 2 sections', () => {
    const floodedSeries = simulateBlock24Hours({
      bounds: TEST_BOUNDS,
      rainfallMmHr: 120,
      cloggingPercent: 70,
      queryElevation: () => 885,
    });

    // State classification check
    expect(getEmptyFloodState({ maxDepthHourM: 0, peakDepth24hM: 0.64 })).toBe('DRY_NOW');
    expect(getEmptyFloodState({ maxDepthHourM: 0.12, peakDepth24hM: 0.25 })).toBe('NONE_24H');
    expect(getEmptyFloodState({ maxDepthHourM: 0.64, peakDepth24hM: 0.64 })).toBe('FLOODED_NOW');

    // Level 1 DRY_NOW: shows 2x2 stats (no Now/Peak chips), Jump to peak + hour, and "More" button (no accordion yet)
    const dryNowLevel1Html = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, {
        activeMode: 'SIMULATE',
        series: floodedSeries,
        currentHour: 0,
        liveRainfallMmHr: 120,
        liveCloggingPercent: 70,
        initialFacilitiesState: { facilities: [], error: null, cachedAt: null, loadedForKey: 'x' },
        initialBuildingFeatures: [
          makeBuildingPolygon(1, TEST_BOUNDS.center[0], TEST_BOUNDS.center[1]),
        ],
      })
    );
    expect(dryNowLevel1Html).toContain('No flooding modelled at hour 0h');
    expect(dryNowLevel1Html).toContain('Jump to peak · ');
    expect(dryNowLevel1Html).toContain('Flooded area');
    expect(dryNowLevel1Html).toContain('Max depth');
    expect(dryNowLevel1Html).toContain('Buildings exposed');
    expect(dryNowLevel1Html).toContain('Roads affected');
    expect(dryNowLevel1Html).not.toContain('ba-severity-chip');
    expect(dryNowLevel1Html).not.toContain('Now:');
    expect(dryNowLevel1Html).not.toContain('Peak:');
    expect(dryNowLevel1Html).toContain('ba-summary-header');
    expect(dryNowLevel1Html).toContain('>More<');
    expect(dryNowLevel1Html).not.toContain('id="ba-trigger-impact"');
    expect(dryNowLevel1Html).not.toContain('id="ba-trigger-catchment"');
    expect(dryNowLevel1Html).not.toContain('id="ba-trigger-evidence"');

    // Verify Max depth numeric value uses tier color class at boundary depths 0.29 / 0.30 / 0.60 / 0.80 m
    const makeSingleDepthSeries = (depthVal) => ({
      bounds: TEST_BOUNDS,
      gridSize: 16,
      minElev: 880,
      maxElev: 895,
      peakRainfallMmHr: 120,
      cloggingPercent: 70,
      hours: [
        {
          hour: 0,
          bounds: TEST_BOUNDS,
          gridSize: 16,
          lngStep: TEST_BOUNDS.lngStep,
          latStep: TEST_BOUNDS.latStep,
          cells: Array.from({ length: 256 }, (_, i) => ({
            row: Math.floor(i / 16),
            col: i % 16,
            lng: TEST_BOUNDS.center[0],
            lat: TEST_BOUNDS.center[1],
            elevation_m: 885,
            depth_meters: i === 0 ? depthVal : 0,
          })),
        },
      ],
    });
    for (const [d, cls] of [
      [0.29, 'tier-none'],
      [0.30, 'tier-moderate'],
      [0.60, 'tier-high'],
      [0.80, 'tier-critical'],
    ]) {
      const html = renderToStaticMarkup(
        React.createElement(BlockAnalysisCard, {
          activeMode: 'SIMULATE',
          series: makeSingleDepthSeries(d),
          currentHour: 0,
          liveRainfallMmHr: 120,
          liveCloggingPercent: 70,
          initialFacilitiesState: { facilities: [], error: null, cachedAt: null, loadedForKey: 'x' },
          initialBuildingFeatures: [],
        })
      );
      expect(html).toContain(`ba-headline-val ${cls}`);
    }

    // NONE_24H Level 1 & Level 2: completely dry 24h series
    const drySeries = simulateBlock24Hours({
      bounds: TEST_BOUNDS,
      rainfallMmHr: 20,
      cloggingPercent: 10,
      queryElevation: () => 885,
    });
    const none24Level1Html = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, {
        activeMode: 'SIMULATE',
        series: drySeries,
        currentHour: 0,
        liveRainfallMmHr: 20,
        liveCloggingPercent: 10,
        initialFacilitiesState: { facilities: [], error: null, cachedAt: null, loadedForKey: 'x' },
        initialBuildingFeatures: [
          makeBuildingPolygon(1, TEST_BOUNDS.center[0], TEST_BOUNDS.center[1]),
        ],
      })
    );
    expect(none24Level1Html).toContain(
      'No flooding modelled in this block for the current inputs (peak 0.00 m).'
    );
    expect(none24Level1Html).not.toContain('Jump to peak');

    const none24Level2Html = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, {
        activeMode: 'SIMULATE',
        series: drySeries,
        currentHour: 0,
        liveRainfallMmHr: 20,
        liveCloggingPercent: 10,
        initialShowMore: true,
        initialFacilitiesState: { facilities: [], error: null, cachedAt: null, loadedForKey: 'x' },
        initialBuildingFeatures: [
          makeBuildingPolygon(1, TEST_BOUNDS.center[0], TEST_BOUNDS.center[1]),
        ],
      })
    );
    expect(none24Level2Html).toContain('>Less<');
    expect(none24Level2Html).not.toContain('Top hotspots');
    expect(none24Level2Html).not.toContain('Arterial roads');
    expect(none24Level2Html).toContain('id="ba-trigger-catchment"');
    expect(none24Level2Html).toContain('id="ba-trigger-evidence"');
  });

  it('Level 2 shows Less toggle and full Impact, Catchment, and Evidence content with nested Details toggles removed', () => {
    const floodedSeries = simulateBlock24Hours({
      bounds: TEST_BOUNDS,
      rainfallMmHr: 140,
      cloggingPercent: 70,
      queryElevation: () => 885,
    });
    // Find exact peak hour
    let peakHr = 0;
    let peakVal = 0;
    for (let h = 0; h < floodedSeries.hours.length; h++) {
      for (const c of floodedSeries.hours[h].cells) {
        if (c.depth_meters > peakVal) {
          peakVal = c.depth_meters;
          peakHr = h;
        }
      }
    }

    const commonProps = {
      activeMode: 'SIMULATE',
      series: floodedSeries,
      currentHour: peakHr,
      liveRainfallMmHr: 140,
      liveCloggingPercent: 70,
      initialShowMore: true,
      initialFacilitiesState: { facilities: [], error: null, cachedAt: null, loadedForKey: 'x' },
      initialBuildingFeatures: [
        makeBuildingPolygon(1, TEST_BOUNDS.center[0], TEST_BOUNDS.center[1]),
      ],
    };

    const impactHtml = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, { ...commonProps, initialOpenSection: 'impact' })
    );
    expect(impactHtml).toContain('>Less<');
    expect(impactHtml).toContain('id="ba-panel-impact"');
    expect(impactHtml).not.toContain('id="ba-panel-catchment"');
    expect(impactHtml).not.toContain('id="ba-panel-evidence"');
    expect(impactHtml).toContain('ba-sev-bar');
    expect(impactHtml).toContain('Buildings (loaded tiles):');
    expect(impactHtml).toContain('Arterial roads');
    expect(impactHtml).not.toContain('<details');
    expect(impactHtml).not.toContain('Jump to peak');

    const catchmentHtml = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, { ...commonProps, initialOpenSection: 'catchment' })
    );
    expect(catchmentHtml).toContain('id="ba-panel-catchment"');
    expect(catchmentHtml).not.toContain('id="ba-panel-impact"');
    expect(catchmentHtml).not.toContain('<details');
    expect(catchmentHtml).toContain('Cell resolution:');
    expect(catchmentHtml).toContain('Show contributing area');

    const evidenceHtml = renderToStaticMarkup(
      React.createElement(BlockAnalysisCard, { ...commonProps, initialOpenSection: 'evidence' })
    );
    expect(evidenceHtml).toContain('id="ba-panel-evidence"');
    expect(evidenceHtml).not.toContain('id="ba-panel-impact"');
    expect(evidenceHtml).not.toContain('<details');
    expect(evidenceHtml).toContain('Not an accuracy score and not validation against an observed event.');
    expect(evidenceHtml).toContain('Trunk SWD in block:');
  });
});
