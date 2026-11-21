import { describe, it, expect } from 'vitest';
import { BENGALURU_FLOOD_LOCATIONS } from '../data/bengaluruFloodLocations';
import { BENGALURU_STORM_DRAINS } from '../data/bengaluruStormDrains';
import { BENGALURU_ROAD_NODES, BENGALURU_ROAD_EDGES } from '../data/bengaluruRoadGraph';
import { BENGALURU_HOTSPOTS } from '../config/bengaluruHotspots';
import { DEMO_REROUTE_SCENARIOS } from '../data/demoRerouteScenarios';
import { BENGALURU_BOUNDS } from '../config/insightsConfig';

// Datasets are READ-ONLY. These tests detect corruption (NaN, swapped [lat, lng], duplicate ids,
// broken references). Known out-of-bounds records are documented, not edited.
const inBounds = (c) =>
  c[0] >= BENGALURU_BOUNDS.minLng &&
  c[0] <= BENGALURU_BOUNDS.maxLng &&
  c[1] >= BENGALURU_BOUNDS.minLat &&
  c[1] <= BENGALURU_BOUNDS.maxLat;
// [lng, lat] order sanity: Karnataka longitudes are ~74-78, latitudes ~11-18
const plausibleLngLat = (c) =>
  Number.isFinite(c[0]) && Number.isFinite(c[1]) && c[0] > 77 && c[0] < 78 && c[1] > 12 && c[1] < 14;
const flatten = (g) => (typeof g[0] === 'number' ? [g] : g.flatMap(flatten));

describe('Dataset validation (report-only anomalies, no dataset edits)', () => {
  it('BBMP flood locations: Point features, finite [lng, lat], unique ids, required fields', () => {
    const feats = BENGALURU_FLOOD_LOCATIONS.features;
    expect(feats.length).toBe(BENGALURU_FLOOD_LOCATIONS.metadata.valid_feature_count);
    for (const f of feats) {
      expect(f.geometry.type).toBe('Point');
      expect(plausibleLngLat(f.geometry.coordinates)).toBe(true);
      expect(f.properties.id).toBeTruthy();
      expect(typeof f.properties.name).toBe('string');
      expect(f.properties.category).toBeTruthy();
    }
    expect(new Set(feats.map((f) => f.properties.id)).size).toBe(feats.length);
    // Known anomaly: records just east of 77.74E (Whitefield / Kadugodi / Varthur) and one at 13.110278N
    const outside = feats.filter((f) => !inBounds(f.geometry.coordinates));
    expect(outside.length).toBeLessThanOrEqual(8);
  });

  it('Storm drains: LineString/MultiLineString, finite vertices, unique ids', () => {
    const feats = BENGALURU_STORM_DRAINS.features;
    let total = 0;
    let outside = 0;
    for (const f of feats) {
      expect(['LineString', 'MultiLineString']).toContain(f.geometry.type);
      for (const c of flatten(f.geometry.coordinates)) {
        total += 1;
        if (!Number.isFinite(c[0]) || !Number.isFinite(c[1])) throw new Error(`NaN vertex in ${f.properties.id}`);
        if (!plausibleLngLat(c)) throw new Error(`Implausible/swapped vertex in ${f.properties.id}`);
        if (!inBounds(c)) outside += 1;
      }
      expect(f.properties.id).toBeTruthy();
      expect(f.properties.hierarchy).toBeTruthy();
    }
    expect(new Set(feats.map((f) => f.properties.id)).size).toBe(feats.length);
    // Known anomaly: roughly 8% of vertices lie outside the monitored box; guard against growth.
    expect(outside / total).toBeLessThan(0.1);
  });

  it('Road graph: nodes finite and ordered, edges reference existing nodes, unique ids', () => {
    for (const n of Object.values(BENGALURU_ROAD_NODES)) {
      expect(plausibleLngLat(n.coordinates)).toBe(true);
      expect(typeof n.id).toBe('string');
      expect(Number.isFinite(n.elevation_m)).toBe(true);
    }
    const outsideNodes = Object.values(BENGALURU_ROAD_NODES)
      .filter((n) => !inBounds(n.coordinates))
      .map((n) => n.id)
      .sort();
    // Known: the airport and Electronic City nodes are real places outside the monitored box.
    expect(outsideNodes).toEqual(['electronic_city', 'kempegowda_airport']);
    const ids = BENGALURU_ROAD_EDGES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of BENGALURU_ROAD_EDGES) {
      expect(BENGALURU_ROAD_NODES[e.from]).toBeDefined();
      expect(BENGALURU_ROAD_NODES[e.to]).toBeDefined();
      expect(Number.isFinite(e.distanceKm) && e.distanceKm > 0).toBe(true);
      expect(Number.isFinite(e.baseSpeedKmH) && e.baseSpeedKmH > 0).toBe(true);
    }
  });

  it('Hotspots and demo fixtures: inside Bengaluru bounds, finite, unique ids, required fields', () => {
    const ids = BENGALURU_HOTSPOTS.map((h) => h.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const h of BENGALURU_HOTSPOTS) {
      expect(inBounds(h.coordinates)).toBe(true);
      expect(Number.isFinite(h.critical_threshold_cm)).toBe(true);
      expect(Number.isFinite(h.radius_m)).toBe(true);
    }
    expect(DEMO_REROUTE_SCENARIOS).toHaveLength(2);
    expect(new Set(DEMO_REROUTE_SCENARIOS.map((s) => s.id)).size).toBe(2);
    for (const s of DEMO_REROUTE_SCENARIOS) {
      expect(s.badge).toBe('DEMO / SIMULATED');
      for (const c of [s.origin.coordinates, s.destination.coordinates, s.simulatedAlert.coordinates]) {
        expect(inBounds(c)).toBe(true);
      }
      expect(s.simulatedAlert.source).toBe('DEMO_SIMULATED');
    }
  });
});
