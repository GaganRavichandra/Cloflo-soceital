import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  densifyLineFeatureCollection,
  buildDensifiedBoundaryGeoJSON,
} from '../components/Map3D';
import { computeBlockBounds, simulateBlock24Hours } from '../utils/geo';
import { computeBlockHourImpact, computeBlockRunContext } from '../utils/insights/blockAnalysis';
import { registerIntegratedAnalysisLayers } from '../utils/insights/insightsMapLayers';

describe('JOB 2: SIMULATE Line Stacking & Terrain/Water/Building Visibility', () => {
  it('densifies 16x16 perimeter and grid LineStrings cleanly without altering bounds or roles', () => {
    const bounds = computeBlockBounds(77.5946, 12.9716);
    const densified = buildDensifiedBoundaryGeoJSON(bounds, 16);

    // 1 perimeter + 14 internal lng lines + 14 internal lat lines = 29 LineStrings
    expect(densified.features).toHaveLength(29);
    const perimeter = densified.features.find((f) => f.properties?.is_perimeter === true);
    const gridLines = densified.features.filter((f) => f.properties?.is_perimeter === false);
    expect(perimeter).toBeDefined();
    expect(gridLines).toHaveLength(28);

    // Perimeter has 4 sides * 16 steps + 1 closing vertex = 65 coordinates
    expect(perimeter.geometry.coordinates).toHaveLength(65);
    expect(perimeter.geometry.coordinates[0]).toEqual(perimeter.geometry.coordinates[64]);
    // Each internal grid line has 1 * 16 + 1 = 17 terrain-following vertices
    expect(gridLines[0].geometry.coordinates).toHaveLength(17);

    // Guard non-LineString / already handled edge inputs
    const untouched = densifyLineFeatureCollection(
      { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [77.59, 12.97] } }] },
      16
    );
    expect(untouched.features[0].geometry.type).toBe('Point');
  });

  it('places block-boundary-line and sim-affected-roads-line above 3D buildings/water as ground-elevated lines (outside _drapedFirstOrder)', () => {
    const mapSrc = readFileSync(resolve(process.cwd(), 'src/components/Map3D.jsx'), 'utf8');
    const waterIdx = mapSrc.indexOf("id: 'block-water-fill'");
    const bldIdx = mapSrc.indexOf("id: '3d-buildings'");
    const floodedBldIdx = mapSrc.indexOf("id: 'flooded-buildings-layer'");
    const boundaryIdx = mapSrc.indexOf("id: 'block-boundary-line'");
    const integratedIdx = mapSrc.indexOf('registerIntegratedAnalysisLayers(mapInstance, labelLayerId)');

    expect(waterIdx).toBeGreaterThan(-1);
    expect(bldIdx).toBeGreaterThan(waterIdx);
    expect(floodedBldIdx).toBeGreaterThan(bldIdx);
    expect(boundaryIdx).toBeGreaterThan(floodedBldIdx);
    expect(integratedIdx).toBeGreaterThan(boundaryIdx);

    // Confirm block-boundary-line configures Mapbox v3 3D ground elevation & occlusion visibility
    const boundarySnippet = mapSrc.slice(boundaryIdx, boundaryIdx + 850);
    expect(boundarySnippet).toContain("'line-elevation-reference': 'ground'");
    expect(boundarySnippet).toContain("'line-z-offset':");
    expect(boundarySnippet).toContain("'line-occlusion-opacity':");

    // Confirm applyBlockHourToMap never removes or re-adds layers on hour scrubbing/playback
    const applyIdx = mapSrc.indexOf('const applyBlockHourToMap = useCallback');
    const applyEndIdx = mapSrc.indexOf('const executeBlock24hSimulation', applyIdx);
    const applySnippet = mapSrc.slice(applyIdx, applyEndIdx);
    expect(applySnippet).not.toContain('removeLayer');
    expect(applySnippet).not.toContain('addLayer');
    expect(applySnippet).toContain('buildDensifiedBoundaryGeoJSON(series.bounds)');

    // Verify registerIntegratedAnalysisLayers stack with mock map
    const addedLayers = [];
    const existingSources = new Set();
    const mockMap = {
      getSource: (id) => (existingSources.has(id) ? {} : null),
      addSource: (id) => existingSources.add(id),
      getLayer: (id) =>
        id === 'block-water-fill' || addedLayers.some((l) => l.layer.id === id) ? {} : null,
      addLayer: (layer, beforeId) => addedLayers.push({ layer, beforeId }),
    };

    registerIntegratedAnalysisLayers(mockMap, 'road-label');
    const simRoads = addedLayers.find((x) => x.layer.id === 'sim-affected-roads-line');
    expect(simRoads).toBeDefined();
    expect(simRoads.beforeId).toBe('road-label');
    expect(simRoads.layer.layout['line-elevation-reference']).toBe('ground');
    expect(simRoads.layer.layout['line-z-offset']).toBeGreaterThan(0);
    expect(simRoads.layer.paint['line-occlusion-opacity']).toBeGreaterThan(0);
  });

  it('clips & densifies sim-affected-roads-line vertices strictly inside block bounds without changing road metrics', () => {
    const bounds = computeBlockBounds(77.5946, 12.9716);
    const series = simulateBlock24Hours({
      bounds,
      rainfallMmHr: 200,
      cloggingPercent: 85,
      queryElevation: () => 885,
    });
    const peakHr = series.hours.reduce(
      (best, h, idx) => ((h.stats?.maxDepthM || 0) > best.max ? { max: h.stats.maxDepthM, idx } : best),
      { max: 0, idx: 0 }
    ).idx;

    const longEdge = {
      id: 'test_edge_spanning_outside',
      name: 'Central Arterial Through Block',
      distanceKm: 5.0,
      coordinates: [
        [bounds.minLng - 0.04, bounds.center[1]],
        [bounds.maxLng + 0.04, bounds.center[1]],
      ],
    };

    const runCtx = computeBlockRunContext({
      series,
      roadEdges: [longEdge],
      sampleElevation: () => 885,
    });
    const impact = computeBlockHourImpact(runCtx, peakHr);

    expect(impact.roads.affectedSegmentsCount).toBeGreaterThanOrEqual(1);
    expect(impact.roads.geoJSON.features.length).toBe(impact.roads.affectedSegmentsCount);

    const featureCoords = impact.roads.geoJSON.features[0].geometry.coordinates;
    expect(featureCoords.length).toBeGreaterThan(2);
    for (const [lng, lat] of featureCoords) {
      expect(lng).toBeGreaterThanOrEqual(bounds.minLng);
      expect(lng).toBeLessThanOrEqual(bounds.maxLng);
      expect(lat).toBeGreaterThanOrEqual(bounds.minLat);
      expect(lat).toBeLessThanOrEqual(bounds.maxLat);
    }
  });
});
