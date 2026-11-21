import { describe, it, expect } from 'vitest';
import {
  BENGALURU_GRID_BOUNDS,
  GRID_COLS,
  GRID_ROWS,
  TOTAL_GRID_CELLS,
  LNG_STEP,
  LAT_STEP,
  computeHydrologicMetrics,
  computeCellDepth,
  classifyFloodSeverity,
  runCityGridSimulationAsync,
  buildWetWaterTilesGeoJSON,
} from '../utils/cityGridSimulation';
import {
  BLOCK_GRID_SIZE,
  BLOCK_HALF_SPAN_DEG,
  TIMELINE_HOURS_COUNT,
  TIMELINE_MARKERS,
  WATER_DEPTH_PALETTE,
  STRICT_THREE_TIER_BUILDING_COLORS,
  SIX_TIER_BUILDING_COLORS,
  computeBlockBounds,
  buildSpotlightMaskGeoJSON,
  simulateBlock16x16,
  simulateBlock24Hours,
  pooledCellsToGeoJSON,
  blockFlowPathsToGeoJSON,
  classifyThreeTierBuildingRisk,
  classifySixTierBuildingRisk,
  lookupBlockCellDepth,
} from '../utils/geo';

describe('SIMULATE Mode: Localized 24-Hour 16x16 (1 km x 1 km) Block Simulation', () => {
  it('computes 1 km x 1 km bounds (halfSpanDeg = 0.005) and inverted South India spotlight mask', () => {
    const bounds = computeBlockBounds(77.5946, 12.9716);
    expect(bounds.halfSpanDeg).toBe(BLOCK_HALF_SPAN_DEG);
    expect(bounds.minLng).toBeCloseTo(77.5896, 6);
    expect(bounds.maxLng).toBeCloseTo(77.5996, 6);
    expect(bounds.minLat).toBeCloseTo(12.9666, 6);
    expect(bounds.maxLat).toBeCloseTo(12.9766, 6);
    expect(bounds.lngStep).toBeCloseTo((bounds.maxLng - bounds.minLng) / 15, 10);
    expect(bounds.latStep).toBeCloseTo((bounds.maxLat - bounds.minLat) / 15, 10);

    const spotlight = buildSpotlightMaskGeoJSON(bounds);
    expect(spotlight.type).toBe('FeatureCollection');
    expect(spotlight.features.length).toBe(1);
    const rings = spotlight.features[0].geometry.coordinates;
    expect(rings.length).toBe(2);
    expect(rings[0][0]).toEqual([70.0, 5.0]);
  });

  it('precomputes 25 hourly states (Hour 0..24) with terrain-guided depression accumulation and strict clipping', () => {
    expect(TIMELINE_MARKERS).toEqual([0, 3, 6, 9, 12, 15, 18, 21, 24]);

    const bounds = computeBlockBounds(77.6848, 12.9260);
    const series = simulateBlock24Hours({
      bounds,
      rainfallMmHr: 120,
      cloggingPercent: 70,
      queryElevation: (lng, lat) =>
        885.0 + (lng - bounds.minLng) * 800 + (lat - bounds.minLat) * 600,
    });

    expect(series.gridSize).toBe(BLOCK_GRID_SIZE);
    expect(series.totalCells).toBe(256);
    expect(series.hours.length).toBe(TIMELINE_HOURS_COUNT);

    // Peak Hour 6 has higher water accumulation than Onset Hour 0 and Recession Hour 24
    const h0 = series.hours[0];
    const h6 = series.hours[6];
    const h24 = series.hours[24];
    expect(h6.stats.maxDepthM).toBeGreaterThan(h0.stats.maxDepthM);
    expect(h6.stats.maxDepthM).toBeGreaterThan(h24.stats.maxDepthM);

    // Lower-elevation depression corner cell (idx 0) accumulates more water than highest ridge corner cell (idx 255)
    expect(h6.cells[0].elevation_m).toBeLessThan(h6.cells[255].elevation_m);
    expect(h6.cells[0].depth_meters).toBeGreaterThan(h6.cells[255].depth_meters);

    // Strictly clipped within block boundary
    const waterFC = pooledCellsToGeoJSON(h6);
    // Water surface is a smooth bilinear resample (6x6 sub-cells per cell) strictly clipped to the block
    expect(waterFC.features.length).toBeGreaterThanOrEqual(h6.stats.wetCount);
    for (const feat of waterFC.features) {
      for (const [lng, lat] of feat.geometry.coordinates[0]) {
        expect(lng).toBeGreaterThanOrEqual(bounds.minLng - 1e-9);
        expect(lng).toBeLessThanOrEqual(bounds.maxLng + 1e-9);
        expect(lat).toBeGreaterThanOrEqual(bounds.minLat - 1e-9);
        expect(lat).toBeLessThanOrEqual(bounds.maxLat + 1e-9);
      }
    }

    // Outside block returns 0 depth
    expect(lookupBlockCellDepth(h6, bounds.maxLng + 0.01, bounds.maxLat + 0.01)).toBe(0);
  });

  it('enforces vibrant cyan/blue water palette and strictly 3 building flood severity colors', () => {
    expect(WATER_DEPTH_PALETTE).toEqual({
      SHALLOW: '#7DEBFF',
      MODERATE: '#38BDF8',
      DEEP: '#168BEB',
      VERY_DEEP: '#075EDB',
    });

    expect(STRICT_THREE_TIER_BUILDING_COLORS).toEqual({
      NONE: null,
      MODERATE: '#FDE047',
      HIGH: '#F97316',
      CRITICAL: '#EF4444',
    });

    // < 0.30 m: Original building color / unhighlighted (color: null)
    expect(classifyThreeTierBuildingRisk(0.05)).toMatchObject({
      tier: 'NONE',
      color: null,
    });
    expect(classifyThreeTierBuildingRisk(0.25)).toMatchObject({
      tier: 'NONE',
      color: null,
    });

    // 0.30 m – 0.59 m: Yellow (#FDE047)
    expect(classifyThreeTierBuildingRisk(0.35)).toMatchObject({
      tier: 'MODERATE',
      color: '#FDE047',
    });

    // 0.60 m – 0.79 m: Orange (#F97316)
    expect(classifyThreeTierBuildingRisk(0.65)).toMatchObject({
      tier: 'HIGH',
      color: '#F97316',
    });

    // >= 0.80 m: Red (#EF4444) — no maroon (#991B1B) or amber (#F59E0B)
    expect(classifyThreeTierBuildingRisk(0.85)).toMatchObject({
      tier: 'CRITICAL',
      color: '#EF4444',
    });
    expect(classifyThreeTierBuildingRisk(1.20)).toMatchObject({
      tier: 'CRITICAL',
      color: '#EF4444',
    });

    const single = simulateBlock16x16({
      bounds: computeBlockBounds(77.5946, 12.9716),
      rainfallMmHr: 120,
      cloggingPercent: 70,
    });
    expect(single.totalCells).toBe(256);
    expect(single.stats.tierCounts.MODERATE).toBeDefined();
    expect(single.stats.tierCounts.CRITICAL).toBeDefined();
  });

  it('evaluates building severity timing per active hour: dry at Hour 0, peak exposure at Hour 6, dynamic recession', () => {
    const bounds = computeBlockBounds(77.6848, 12.9260);
    const series = simulateBlock24Hours({
      bounds,
      rainfallMmHr: 120,
      cloggingPercent: 70,
      queryElevation: (lng, lat) =>
        885.0 + (lng - bounds.minLng) * 800 + (lat - bounds.minLat) * 600,
    });

    const h0 = series.hours[0];
    const h6 = series.hours[6];
    const h24 = series.hours[24];

    // At Hour 0 (onset start), no buildings are exposed (< 0.30 m)
    expect(h0.stats.tierCounts.MODERATE).toBe(0);
    expect(h0.stats.tierCounts.HIGH).toBe(0);
    expect(h0.stats.tierCounts.CRITICAL).toBe(0);
    expect(h0.stats.tierCounts.NONE).toBe(256);

    // At Peak Hour 6, buildings in depressions are exposed across Yellow, Orange, and Red
    expect(h6.stats.tierCounts.CRITICAL).toBeGreaterThan(0);
    expect(h6.stats.tierCounts.HIGH + h6.stats.tierCounts.MODERATE).toBeGreaterThan(0);

    // At Hour 24 (post-storm recession), water recedes and high exposure cells downgrade
    expect(h24.stats.tierCounts.CRITICAL).toBeLessThan(h6.stats.tierCounts.CRITICAL);
  });

  it('verifies solid water fills without decorative flow lines, stripes, or particle textures', () => {
    const bounds = computeBlockBounds(77.5946, 12.9716);
    const single = simulateBlock16x16({
      bounds,
      rainfallMmHr: 120,
      cloggingPercent: 70,
    });

    const flowGeoJSON = blockFlowPathsToGeoJSON(single);
    expect(flowGeoJSON.type).toBe('FeatureCollection');
    expect(flowGeoJSON.features.length).toBe(0); // Flow lines completely removed

    const waterGeoJSON = pooledCellsToGeoJSON(single);
    expect(waterGeoJSON.type).toBe('FeatureCollection');
    expect(waterGeoJSON.features.length).toBeGreaterThan(0);
    // Water polygons have depth_meters and opacity for solid fills
    for (const feat of waterGeoJSON.features) {
      expect(feat.geometry.type).toBe('Polygon');
      expect(feat.properties.depth_meters).toBeGreaterThan(0);
      // Soft shoreline: opacity feathers in with depth, capped for terrain/road readability
      expect(feat.properties.opacity).toBeGreaterThan(0);
      expect(feat.properties.opacity).toBeLessThanOrEqual(0.82);
    }
  });

  it('validates extreme clogging (300 mm/hr, 100% clogging) and dry clearing (5 mm/hr, 0% clogging)', () => {
    const bounds = computeBlockBounds(77.5946, 12.9716);

    // 1. Extreme 300 mm/hr rainfall with 100% drain clogging
    const extremeSeries = simulateBlock24Hours({
      bounds,
      rainfallMmHr: 300,
      cloggingPercent: 100,
    });

    const extPeak = extremeSeries.hours[6];
    const extLate = extremeSeries.hours[18];

    // Under 100% clogging, discharge is 0 m/hr so water accumulates heavily across the grid
    expect(extPeak.stats.wetCount).toBeGreaterThan(200);
    expect(extPeak.stats.tierCounts.CRITICAL).toBeGreaterThan(50);
    expect(extLate.stats.tierCounts.CRITICAL).toBeGreaterThan(100);
    expect(extLate.stats.maxDepthM).toBeGreaterThan(2.0);

    // 2. Low rainfall (5 mm/hr) with 0% clogging (unblocked municipal drains)
    const drySeries = simulateBlock24Hours({
      bounds,
      rainfallMmHr: 5,
      cloggingPercent: 0,
    });

    // Drains easily evacuate water at 35 mm/hr > 4.25 mm/hr runoff: zero false flooding
    for (let hr = 0; hr < drySeries.hours.length; hr++) {
      expect(drySeries.hours[hr].stats.wetCount).toBe(0);
      expect(drySeries.hours[hr].stats.maxDepthM).toBe(0);
      expect(drySeries.hours[hr].stats.tierCounts.CRITICAL).toBe(0);
      expect(drySeries.hours[hr].stats.tierCounts.NONE).toBe(256);
    }
  });
});

describe('REROUTE Mode: Bengaluru City-Wide Flood Grid (1024 x 960 = 983,040 Cells)', () => {
  it('defines exact 1024 x 960 grid dimensions across Bengaluru city bounds', () => {
    expect(GRID_COLS).toBe(1024);
    expect(GRID_ROWS).toBe(960);
    expect(TOTAL_GRID_CELLS).toBe(983040);
    expect(BENGALURU_GRID_BOUNDS).toEqual({
      minLng: 77.46,
      maxLng: 77.74,
      minLat: 12.85,
      maxLat: 13.11,
    });
    expect(LNG_STEP).toBeCloseTo((77.74 - 77.46) / 1023, 10);
    expect(LAT_STEP).toBeCloseTo((13.11 - 12.85) / 959, 10);
  });

  it('computes exact hydrologic mass balance and runs city-wide simulation', async () => {
    const m = computeHydrologicMetrics(120, 70);
    expect(m.qIn).toBeCloseTo(102.0, 4);
    expect(m.qOut).toBeCloseTo(10.05, 4);
    expect(m.baseDepthM).toBeCloseTo(1.37925, 4);

    const minElev = 860;
    const elevRange = 80;
    const cellElevFor058 = minElev + (1 - 0.58) * (elevRange * 0.75);
    const depth = computeCellDepth(m.baseDepthM, cellElevFor058, minElev, elevRange);
    expect(depth).toBeGreaterThanOrEqual(0.799);
    expect(classifyFloodSeverity(0.80)).toBe('SEVERE');

    const sim = await runCityGridSimulationAsync({
      rainfallMmHr: 120,
      cloggingPercent: 70,
    });
    expect(sim.depthGrid.length).toBe(983040);
    const geojson = buildWetWaterTilesGeoJSON(sim, {
      west: 77.67,
      east: 77.70,
      south: 12.91,
      north: 12.94,
    });
    expect(geojson.features.length).toBeGreaterThan(0);
  });
});
