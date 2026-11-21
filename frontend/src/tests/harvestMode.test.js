import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { computeBlockBounds } from '../utils/geo';
import { computeBlockAreaMetrics } from '../utils/insights/geometry';
import {
  aggregateBlockFootprints,
  computeRwhEngineResult,
  deriveZoningLabel,
} from '../utils/insights/rwhEngine';
import { RWH_MATERIALS } from '../config/rwhEngineConfig';
import HarvestPanel from '../components/harvest/HarvestPanel';
import { clearModeLayers } from '../components/Map3D';
import { INTEGRATED_ANALYSIS_SOURCES } from '../utils/insights/insightsMapLayers';

const SAMPLE_BOUNDS = computeBlockBounds(77.56, 13.12);

function makeBuildingPolygon(id, lng, lat, widthM, heightM) {
  const dLat = heightM / 111320;
  const dLng = widthM / (111320 * Math.cos((lat * Math.PI) / 180));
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

describe('Phase 2: HARVEST Mode — Area-Specific Rainwater Harvesting Engine', () => {
  it('computes Harvestable_Volume (L) = P * A * C * efficiency (30 * 200 * 0.85 * 0.90 = 4,590 L)', () => {
    const out = computeRwhEngineResult({
      blockAreaSqM: 1200000,
      roofAreaSqM: 200,
      precipMm: 30,
      materialId: 'rcc',
    });
    expect(out.material.c).toBe(0.85);
    expect(out.material.efficiency).toBe(0.9);
    expect(out.volumeLiters).toBe(4590);
    expect(out.volumeKL).toBe(4.59);

    const metal = computeRwhEngineResult({
      blockAreaSqM: 1200000,
      roofAreaSqM: 200,
      precipMm: 30,
      materialId: 'metal',
    });
    expect(metal.volumeLiters).toBe(4860);

    const tiles = computeRwhEngineResult({
      blockAreaSqM: 1200000,
      roofAreaSqM: 200,
      precipMm: 30,
      materialId: 'tiles',
    });
    expect(tiles.volumeLiters).toBe(4050);
  });

  it('preserves existing RWH absence of 50 mm block so 75 mm and 150 mm Monsoon events calculate normally', () => {
    const heavy = computeRwhEngineResult({
      blockAreaSqM: 1200000,
      roofAreaSqM: 200,
      precipMm: 75,
      materialId: 'rcc',
    });
    expect(heavy.volumeLiters).toBe(Math.round(75 * 200 * 0.85 * 0.9));

    const monsoon = computeRwhEngineResult({
      blockAreaSqM: 1200000,
      roofAreaSqM: 200,
      precipMm: 150,
      materialId: 'rcc',
    });
    expect(monsoon.volumeLiters).toBe(Math.round(150 * 200 * 0.85 * 0.9));
  });

  it('deduplicates vector-tile split features (by ID and geometry hash) and enforces centroid inside bounds', () => {
    const in1 = makeBuildingPolygon(101, SAMPLE_BOUNDS.minLng + 0.001, SAMPLE_BOUNDS.minLat + 0.001, 10, 10);
    const in1Dup = makeBuildingPolygon(101, SAMPLE_BOUNDS.minLng + 0.001, SAMPLE_BOUNDS.minLat + 0.001, 10, 10);
    const noId = makeBuildingPolygon(null, SAMPLE_BOUNDS.minLng + 0.003, SAMPLE_BOUNDS.minLat + 0.003, 20, 10);
    const noIdDup = makeBuildingPolygon(null, SAMPLE_BOUNDS.minLng + 0.003, SAMPLE_BOUNDS.minLat + 0.003, 20, 10);
    const outside = makeBuildingPolygon(999, SAMPLE_BOUNDS.maxLng + 0.01, SAMPLE_BOUNDS.maxLat + 0.01, 20, 20);

    const agg = aggregateBlockFootprints([in1, in1Dup, noId, noIdDup, outside], SAMPLE_BOUNDS);
    expect(agg.buildingCount).toBe(2);
    expect(agg.totalRoofAreaSqM).toBeGreaterThan(290);
    expect(agg.totalRoofAreaSqM).toBeLessThan(310);
    expect(agg.countedFeatures).toHaveLength(2);
  });

  it('renders HarvestPanel with live Open-Meteo precipitation, loading/manual/reset/unavailable states, and shared comma formatting', () => {
    const metrics = computeBlockAreaMetrics(SAMPLE_BOUNDS, 16);

    // 1. Live rainfall active (18.4 mm -> shows Live badge, no preset active, explicit footnote)
    const liveHtml = renderToStaticMarkup(
      React.createElement(HarvestPanel, {
        activeMode: 'HARVEST',
        bounds: SAMPLE_BOUNDS,
        areaName: 'Avalahalli',
        footprintInfo: { buildingCount: 1112, totalRoofAreaSqM: 381172 },
        roofAreaSqM: 381172,
        isManualOverride: false,
        precipMm: 18.4,
        isPrecipLoading: false,
        livePrecipInfo: {
          valueMm: 18.4,
          fetchedAt: 1700000000000,
          source: 'Open-Meteo (3x3 Bengaluru lattice)',
        },
        isPrecipUnavailable: false,
        isPrecipManual: false,
        materialId: 'rcc',
      })
    );
    expect(liveHtml).toContain('Rainwater Harvesting');
    expect(liveHtml).toContain('Avalahalli');
    expect(liveHtml).toContain(`${metrics.areaSqKm} km²`);
    expect(liveHtml).toContain('Auto');
    expect(liveHtml).toContain('Live');
    expect(liveHtml).toContain('18.4 mm');
    expect(liveHtml).toContain('1h Open-Meteo');
    expect(liveHtml).toContain('1,112 buildings');
    expect(liveHtml).toContain('3,81,172 m²');
    expect(liveHtml).toContain('kL');
    expect(liveHtml).toContain('buffer');
    expect(liveHtml).not.toContain('Reset to block values');
    expect(liveHtml).not.toContain('Reset to live');
    expect(liveHtml).not.toContain('harvest-tick-btn active');
    // Verify formulas and technical C / efficiency labels are removed
    expect(liveHtml).not.toContain('Standard Hydrology Formula');
    expect(liveHtml).not.toContain('Filter Efficiency');
    expect(liveHtml).not.toContain('C =');
    expect(liveHtml).not.toContain('eff.');
    expect(RWH_MATERIALS.every((m) => liveHtml.includes(m.label))).toBe(true);

    // 2. Loading precipitation state (never flashes default 50 mm)
    const loadingHtml = renderToStaticMarkup(
      React.createElement(HarvestPanel, {
        activeMode: 'HARVEST',
        bounds: SAMPLE_BOUNDS,
        areaName: 'Avalahalli',
        footprintInfo: { buildingCount: 1112, totalRoofAreaSqM: 381172 },
        roofAreaSqM: 381172,
        precipMm: 50,
        isPrecipLoading: true,
        materialId: 'rcc',
      })
    );
    expect(loadingHtml).toContain('Fetching live rainfall');
    expect(loadingHtml).toContain('>Loading…<');
    expect(loadingHtml).not.toContain('>50 mm<');
    expect(loadingHtml).not.toContain('>50.0 mm<');

    // 3. Manual override on both roof coverage and precipitation (shows Reset to block values + Reset to live + comma grouping)
    const overrideHtml = renderToStaticMarkup(
      React.createElement(HarvestPanel, {
        activeMode: 'HARVEST',
        bounds: SAMPLE_BOUNDS,
        areaName: 'Avalahalli',
        footprintInfo: { buildingCount: 1112, totalRoofAreaSqM: 381172 },
        roofAreaSqM: 381172,
        isManualOverride: true,
        precipMm: 75,
        isPrecipLoading: false,
        livePrecipInfo: { valueMm: 18.4, fetchedAt: 1700000000000, source: 'Open-Meteo' },
        isPrecipManual: true,
        materialId: 'metal',
      })
    );
    expect(overrideHtml).toContain('Manual');
    expect(overrideHtml).toContain('Reset to block values');
    expect(overrideHtml).toContain('Reset to live');
    expect(overrideHtml).toContain('harvest-tick-btn active');

    // 4. Live rainfall unavailable + zero buildings fallback
    const emptyHtml = renderToStaticMarkup(
      React.createElement(HarvestPanel, {
        activeMode: 'HARVEST',
        bounds: SAMPLE_BOUNDS,
        areaName: 'Selected block',
        footprintInfo: { buildingCount: 0, totalRoofAreaSqM: 0 },
        roofAreaSqM: 480000,
        isManualOverride: false,
        precipMm: 50,
        isPrecipLoading: false,
        livePrecipInfo: null,
        isPrecipUnavailable: true,
        isPrecipManual: true,
        materialId: 'rcc',
      })
    );
    expect(emptyHtml).toContain('Manual');
    expect(emptyHtml).toContain('Live data unavailable');
    expect(emptyHtml).not.toContain('Reset to live');
    expect(emptyHtml).toContain('No building footprints in loaded tiles');

    expect(
      renderToStaticMarkup(
        React.createElement(HarvestPanel, { activeMode: 'IDLE', bounds: SAMPLE_BOUNDS })
      )
    ).toBe('');
  });

  it('derives Suburban / Residential / Commercial zoning labels cleanly and clears Harvest layers on mode exit', () => {
    expect(deriveZoningLabel(15)).toBe('Suburban');
    expect(deriveZoningLabel(40)).toBe('Residential');
    expect(deriveZoningLabel(70)).toBe('Commercial');

    const clearedSources = new Map();
    const mockMap = {
      getSource: (id) => ({
        setData: (d) => clearedSources.set(id, d),
      }),
      getLayer: () => null,
      setLayoutProperty: vi.fn(),
    };

    clearModeLayers(mockMap);
    expect(clearedSources.has('block-boundary-source')).toBe(true);
    expect(clearedSources.has('harvest-footprints-source')).toBe(true);
    for (const id of INTEGRATED_ANALYSIS_SOURCES) {
      expect(clearedSources.get(id)).toEqual({ type: 'FeatureCollection', features: [] });
    }
  });
});
