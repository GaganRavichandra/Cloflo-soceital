import {
  haversineMeters,
  lookupRiskAtCoord,
  type ConfirmedReportSignal,
  type HotspotItem,
  type RiskGridData,
} from "../engine/riskEngine.ts";
import {
  VEHICLE_ROUTING_CONFIG,
  ROUTE_PRESET_PLACES,
} from "../config/routing.config.ts";
import {
  BENGALURU_ROAD_NODES,
  BENGALURU_ROAD_EDGES,
} from "../data/bengaluruRoadGraph.js";
import { generateAllCandidateRouteGeometries } from "../services/routePlanning.js";
import { fetchDirectionsRoutes } from "../services/directionsClient.js";
import { matchLocalBengaluruPlaces } from "../services/locationiq.js";
import type { RiskLevel } from "../components/ui/RiskBadge.tsx";
import type { VehicleKind } from "../components/screens/RouteScreen.tsx";

export interface RouteEndpoint {
  name: string;
  coordinates: [number, number];
}

export interface RouteHazardMarker {
  lng: number;
  lat: number;
  level: RiskLevel;
  kind: "waterlogging_cell" | "hotspot" | "confirmed_report";
  label: string;
  confirmedClosure?: boolean;
}

export interface RouteStep {
  instruction: string;
  distanceM: number;
  durationS: number;
  maneuverType: string;
  maneuverModifier?: string;
  location: [number, number] | null;
  streetName?: string;
}

export interface EvaluatedRouteOption {
  id: string;
  role: "fastest" | "lower_risk" | "alternative";
  label: string;
  coordinates: [number, number][];
  distanceKm: number;
  durationMin: number;
  riskLevel: RiskLevel;
  riskPenalty: number;
  zonesCrossed: number;
  floodExposurePct: number;
  passable: boolean;
  hazards: RouteHazardMarker[];
  steps: RouteStep[];
  reason: string;
  color: string;
  isRealRoad?: boolean;
}

interface GraphNode {
  id: string;
  coordinates: [number, number];
}

interface GraphEdge {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
  baseSpeedKmH: number;
  isRidge?: boolean;
  oneWay?: boolean;
  coordinates: [number, number][];
}

const LEVEL_RANK: Record<RiskLevel, number> = {
  Low: 0,
  Moderate: 1,
  High: 2,
  Severe: 3,
};

export function resolvePlaceByName(query: string): RouteEndpoint {
  const q = query.trim().toLowerCase();
  const presetMatch =
    ROUTE_PRESET_PLACES.find((p) => p.name.toLowerCase().includes(q)) ||
    ROUTE_PRESET_PLACES.find((p) =>
      q.split(/\s+/).some((tok) => tok.length >= 3 && p.name.toLowerCase().includes(tok)),
    );
  if (presetMatch) return presetMatch;

  const localMatches = matchLocalBengaluruPlaces(query, 1) as unknown as Array<{
    name: string;
    coordinates: [number, number];
  }>;
  if (localMatches.length > 0) {
    return { name: localMatches[0].name, coordinates: localMatches[0].coordinates };
  }
  return ROUTE_PRESET_PLACES[0];
}

function measurePathKm(coords: [number, number][]): number {
  let sum = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    sum += haversineMeters(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1]) / 1000;
  }
  return Math.max(0.4, Number(sum.toFixed(1)));
}

function scorePolylineRisk(
  coords: [number, number][],
  grid: RiskGridData | null,
  rainfallMmHr: number,
  vehicle: VehicleKind,
  confirmedReports: ConfirmedReportSignal[],
  hotspots: HotspotItem[] = [],
  collectHazards = false,
): {
  riskLevel: RiskLevel;
  riskPenalty: number;
  zonesCrossed: number;
  floodExposurePct: number;
  passable: boolean;
  hazards: RouteHazardMarker[];
} {
  const cfg = VEHICLE_ROUTING_CONFIG[vehicle];
  const hasConfirmed = confirmedReports.some((r) => r.confirmed);
  if (rainfallMmHr <= 0 && !hasConfirmed && !collectHazards) {
    return {
      riskLevel: "Low",
      riskPenalty: 0,
      zonesCrossed: 0,
      floodExposurePct: 0,
      passable: true,
      hazards: [],
    };
  }

  const totalM = measurePathKm(coords) * 1000;
  const endpointBufferM = totalM > 800 ? 200 : 0;

  let penalty = 0;
  let maxLevel: RiskLevel = "Low";
  let zonesCrossed = 0;
  let inHazardZone = false;
  let exposedSamples = 0;
  let totalSamples = 0;
  let hasClosureOrSevere = false;
  let cumM = 0;
  const hazards: RouteHazardMarker[] = [];

  const pushHazard = (h: RouteHazardMarker) => {
    const tooClose = hazards.some(
      (ex) => haversineMeters(ex.lng, ex.lat, h.lng, h.lat) < 350,
    );
    if (!tooClose && hazards.length < 18) hazards.push(h);
  };

  for (let i = 0; i < coords.length - 1; i++) {
    const [ax, ay] = coords[i];
    const [bx, by] = coords[i + 1];
    const segM = haversineMeters(ax, ay, bx, by);
    const steps = Math.max(1, Math.min(20, Math.ceil(segM / 150)));
    const startStep = i === 0 ? 0 : 1;

    for (let s = startStep; s <= steps; s++) {
      const t = s / steps;
      const sampleM = cumM + segM * t;
      const lng = ax + (bx - ax) * t;
      const lat = ay + (by - ay) * t;
      const { level } = lookupRiskAtCoord(grid, lng, lat, rainfallMmHr, confirmedReports);

      totalSamples++;
      if (LEVEL_RANK[level] >= LEVEL_RANK[cfg.cautionLevel]) {
        exposedSamples++;
      }

      penalty += cfg.penalties[level];
      if (LEVEL_RANK[level] > LEVEL_RANK[maxLevel]) {
        maxLevel = level;
      }

      const rep = confirmedReports.find(
        (r) => r.confirmed && haversineMeters(lng, lat, r.lng, r.lat) <= 250,
      );
      if (rep && (rep.vehicleStuck || rep.depthBucket === "gt_30")) {
        hasClosureOrSevere = true;
      }
      if (LEVEL_RANK[level] >= LEVEL_RANK[cfg.avoidLevel] && LEVEL_RANK[level] >= LEVEL_RANK.Severe) {
        hasClosureOrSevere = true;
      }

      if (collectHazards) {
        if (rep) {
          const isClosure = Boolean(rep.vehicleStuck || rep.depthBucket === "gt_30");
          pushHazard({
            lng: rep.lng,
            lat: rep.lat,
            level: level === "Low" ? "High" : level,
            kind: "confirmed_report",
            confirmedClosure: isClosure,
            label: isClosure
              ? "Road closure / deep waterlogging reported on corridor"
              : rep.type === "blocked_drain"
                ? "Clogged stormwater drain confirmed on corridor"
                : "Waterlogging reported on corridor",
          });
        } else {
          const hs = hotspots.find(
            (spot) => haversineMeters(lng, lat, spot.lng, spot.lat) <= 260,
          );
          if (hs && (rainfallMmHr > 0 || hazards.length < 8)) {
            pushHazard({
              lng: hs.lng,
              lat: hs.lat,
              level: rainfallMmHr <= 0 ? "Moderate" : level === "Low" ? "Moderate" : level,
              kind: "hotspot",
              label:
                rainfallMmHr <= 0
                  ? `${hs.name} — known flood-prone stretch (dry at 0 mm/hr)`
                  : `${hs.name} — ${level} predicted risk`,
            });
          } else if (LEVEL_RANK[level] >= LEVEL_RANK.High) {
            pushHazard({
              lng,
              lat,
              level,
              kind: "waterlogging_cell",
              label: `${level} predicted waterlogging zone (${Math.round(rainfallMmHr)} mm/hr)`,
            });
          }
        }
      }

      // Skip endpoint snap buffer when counting distinct mid-corridor hazard zones
      if (sampleM >= endpointBufferM && sampleM <= totalM - endpointBufferM) {
        const isBad = LEVEL_RANK[level] >= LEVEL_RANK[cfg.avoidLevel];
        if (isBad && !inHazardZone) {
          zonesCrossed++;
          inHazardZone = true;
        } else if (!isBad) {
          inHazardZone = false;
        }
      }
    }
    cumM += segM;
  }

  const floodExposurePct =
    totalSamples > 0 ? Math.round((exposedSamples / totalSamples) * 100) : 0;

  return {
    riskLevel: maxLevel,
    riskPenalty: Math.round(penalty),
    zonesCrossed,
    floodExposurePct,
    passable: !hasClosureOrSevere,
    hazards,
  };
}

function snapCoordToGraphNode(coord: [number, number], nodes: Record<string, GraphNode>): GraphNode | null {
  let best: GraphNode | null = null;
  let bestDist = Infinity;
  for (const node of Object.values(nodes)) {
    const d = haversineMeters(coord[0], coord[1], node.coordinates[0], node.coordinates[1]);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

/**
 * Run Dijkstra over Bengaluru's arterial/ridge road graph using configurable edge cost.
 */
function findGraphRoute(params: {
  id: string;
  origin: RouteEndpoint;
  destination: RouteEndpoint;
  weightFn: (edge: GraphEdge) => number;
}): { id: string; coordinates: [number, number][]; distanceKm: number; baseDurationMin: number } | null {
  const nodes = BENGALURU_ROAD_NODES as unknown as Record<string, GraphNode>;
  const edges = BENGALURU_ROAD_EDGES as unknown as GraphEdge[];
  const startNode = snapCoordToGraphNode(params.origin.coordinates, nodes);
  const endNode = snapCoordToGraphNode(params.destination.coordinates, nodes);
  if (!startNode || !endNode) return null;

  const adj = new Map<string, Array<{ to: string; edge: GraphEdge; reverse: boolean }>>();
  for (const edge of edges) {
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    adj.get(edge.from)!.push({ to: edge.to, edge, reverse: false });
    if (!edge.oneWay) {
      if (!adj.has(edge.to)) adj.set(edge.to, []);
      adj.get(edge.to)!.push({ to: edge.from, edge, reverse: true });
    }
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: GraphEdge; reverse: boolean }>();
  const visited = new Set<string>();
  dist.set(startNode.id, 0);

  while (true) {
    let curr: string | null = null;
    let currCost = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < currCost) {
        currCost = d;
        curr = id;
      }
    }
    if (!curr || curr === endNode.id) break;
    visited.add(curr);

    for (const next of adj.get(curr) || []) {
      if (visited.has(next.to)) continue;
      const alt = currCost + params.weightFn(next.edge);
      if (alt < (dist.get(next.to) ?? Infinity)) {
        dist.set(next.to, alt);
        prev.set(next.to, { nodeId: curr, edge: next.edge, reverse: next.reverse });
      }
    }
  }

  if (!prev.has(endNode.id) && startNode.id !== endNode.id) return null;

  const segments: GraphEdge[] = [];
  const reversedFlags: boolean[] = [];
  let cursor = endNode.id;
  while (cursor !== startNode.id) {
    const step = prev.get(cursor);
    if (!step) break;
    segments.unshift(step.edge);
    reversedFlags.unshift(step.reverse);
    cursor = step.nodeId;
  }

  const coordinates: [number, number][] = [params.origin.coordinates];
  let baseDurationMin = 0;
  for (let i = 0; i < segments.length; i++) {
    const edge = segments[i];
    const pts = reversedFlags[i] ? [...edge.coordinates].reverse() : edge.coordinates;
    baseDurationMin += (edge.distanceKm / Math.max(15, edge.baseSpeedKmH)) * 60;
    for (const pt of pts) {
      const last = coordinates[coordinates.length - 1];
      if (!last || Math.abs(last[0] - pt[0]) > 1e-5 || Math.abs(last[1] - pt[1]) > 1e-5) {
        coordinates.push(pt);
      }
    }
  }
  const last = coordinates[coordinates.length - 1];
  if (
    !last ||
    haversineMeters(last[0], last[1], params.destination.coordinates[0], params.destination.coordinates[1]) > 25
  ) {
    coordinates.push(params.destination.coordinates);
  }

  const distanceKm = measurePathKm(coordinates);
  const realisticMin = Math.max(3, Math.round(distanceKm * 2.4));
  return {
    id: params.id,
    coordinates,
    distanceKm,
    baseDurationMin: Math.max(realisticMin, Math.round(baseDurationMin)),
  };
}

function bearingDeg(a: [number, number], b: [number, number]): number {
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function compassLabel(deg: number): string {
  const dirs = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
  return dirs[Math.round(deg / 45) % 8];
}

function buildGeometricStepsFromCoords(coords: [number, number][], durationMin: number): RouteStep[] {
  if (coords.length < 2) return [];
  let totalM = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    totalM += haversineMeters(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1]);
  }
  totalM = Math.max(100, totalM);
  const avgSpeedMs = Math.max(2, totalM / Math.max(60, durationMin * 60));
  const steps: RouteStep[] = [];

  let accumDist = haversineMeters(coords[0][0], coords[0][1], coords[1][0], coords[1][1]);
  let prevBearing = bearingDeg(coords[0], coords[1]);

  steps.push({
    instruction: `Head ${compassLabel(prevBearing)} along route`,
    distanceM: Math.round(accumDist),
    durationS: Math.round(accumDist / avgSpeedMs),
    maneuverType: "depart",
    maneuverModifier: "straight",
    location: coords[0],
  });

  for (let i = 1; i < coords.length - 1; i++) {
    const segM = haversineMeters(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1]);
    if (segM < 20) continue;
    const nextBearing = bearingDeg(coords[i], coords[i + 1]);
    let delta = nextBearing - prevBearing;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    if (Math.abs(delta) >= 28 && accumDist >= 120) {
      const modifier =
        delta > 65 ? "right" : delta > 25 ? "slight right" : delta < -65 ? "left" : "slight left";
      const label =
        modifier === "right"
          ? "Turn right"
          : modifier === "slight right"
            ? "Keep right"
            : modifier === "left"
              ? "Turn left"
              : "Keep left";
      steps.push({
        instruction: label,
        distanceM: Math.round(segM),
        durationS: Math.round(segM / avgSpeedMs),
        maneuverType: "turn",
        maneuverModifier: modifier,
        location: coords[i],
      });
      accumDist = segM;
      prevBearing = nextBearing;
    } else {
      accumDist += segM;
      if (steps.length > 0) {
        steps[steps.length - 1].distanceM += Math.round(segM);
        steps[steps.length - 1].durationS += Math.round(segM / avgSpeedMs);
      }
      prevBearing = nextBearing;
    }
  }

  steps.push({
    instruction: "Arrive at destination",
    distanceM: 0,
    durationS: 0,
    maneuverType: "arrive",
    maneuverModifier: "straight",
    location: coords[coords.length - 1],
  });

  return steps;
}

function polylineSignature(coords: [number, number][]): string {
  return coords
    .filter((_, idx) => idx === 0 || idx === coords.length - 1 || idx % 2 === 0)
    .map(([lng, lat]) => `${lng.toFixed(3)},${lat.toFixed(3)}`)
    .join("|");
}

export async function planAndRankRoutes(params: {
  origin: RouteEndpoint;
  destination: RouteEndpoint;
  vehicle: VehicleKind;
  rainfallMmHr: number;
  grid: RiskGridData | null;
  confirmedReports?: ConfirmedReportSignal[];
  hotspots?: HotspotItem[];
  useExternalDirections?: boolean;
  originHeadingDeg?: number | null;
}): Promise<EvaluatedRouteOption[]> {
  const {
    origin,
    destination,
    vehicle,
    rainfallMmHr,
    grid,
    confirmedReports = [],
    hotspots = [],
    useExternalDirections = true,
    originHeadingDeg = null,
  } = params;

  const cfg = VEHICLE_ROUTING_CONFIG[vehicle];

  const extRoutes = useExternalDirections
    ? await fetchDirectionsRoutes(origin, destination, { originHeadingDeg }).catch(() => [])
    : [];

  const rawPool: Array<{
    id: string;
    coordinates: [number, number][];
    distanceKm: number;
    baseDurationMin: number;
    steps?: RouteStep[];
    isRealRoad: boolean;
  }> = [];

  if (extRoutes.length > 0) {
    // STRICTLY use real road-following Mapbox Directions routes when available.
    // Never mix synthetic straight-line node-graph chords into the same pool.
    for (let i = 0; i < extRoutes.length; i++) {
      const r = extRoutes[i];
      rawPool.push({
        id: `ext_${i}`,
        coordinates: r.coordinates,
        distanceKm: r.distance_km,
        baseDurationMin: r.duration_mins,
        steps: Array.isArray(r.steps) && r.steps.length > 0 ? r.steps : undefined,
        isRealRoad: true,
      });
    }
  } else {
    // Fallback ONLY when offline / no Mapbox token / useExternalDirections === false
    const graphCandidates = await generateAllCandidateRouteGeometries(origin, destination);

    const graphFastest = findGraphRoute({
      id: "graph_fastest",
      origin,
      destination,
      weightFn: (edge) => (edge.distanceKm / Math.max(15, edge.baseSpeedKmH)) * 60,
    });
    if (graphFastest) rawPool.push({ ...graphFastest, isRealRoad: false });

    if (rainfallMmHr > 0 || confirmedReports.some((r) => r.confirmed)) {
      const graphLowerRisk = findGraphRoute({
        id: "graph_lower_risk",
        origin,
        destination,
        weightFn: (edge) => {
          const travelMin = (edge.distanceKm / Math.max(15, edge.baseSpeedKmH)) * 60;
          const { riskPenalty } = scorePolylineRisk(
            edge.coordinates,
            grid,
            rainfallMmHr,
            vehicle,
            confirmedReports,
          );
          return travelMin + riskPenalty * 3.0;
        },
      });
      if (graphLowerRisk) rawPool.push({ ...graphLowerRisk, isRealRoad: false });

      const graphRidge = findGraphRoute({
        id: "graph_ridge_detour",
        origin,
        destination,
        weightFn: (edge) => {
          const travelMin = (edge.distanceKm / Math.max(15, edge.baseSpeedKmH)) * 60;
          const { riskPenalty } = scorePolylineRisk(
            edge.coordinates,
            grid,
            rainfallMmHr,
            vehicle,
            confirmedReports,
          );
          return travelMin * (edge.isRidge ? 0.65 : 1.35) + riskPenalty * 5.0;
        },
      });
      if (graphRidge) rawPool.push({ ...graphRidge, isRealRoad: false });
    }

    for (const g of graphCandidates) {
      const distKm = measurePathKm(g.coordinates);
      rawPool.push({
        id: g.id,
        coordinates: g.coordinates,
        distanceKm: distKm,
        baseDurationMin: Math.max(3, Math.round(distKm * 2.8)),
        isRealRoad: false,
      });
    }
  }

  const seenSigs = new Set<string>();
  const dedupedPool = rawPool.filter((cand) => {
    const sig = polylineSignature(cand.coordinates);
    if (seenSigs.has(sig)) return false;
    seenSigs.add(sig);
    return true;
  });

  const scored = dedupedPool.map((cand) => {
    const { riskLevel, riskPenalty, zonesCrossed, floodExposurePct, passable, hazards } = scorePolylineRisk(
      cand.coordinates,
      grid,
      rainfallMmHr,
      vehicle,
      confirmedReports,
      hotspots,
      true,
    );
    const durationMin = Math.max(
      1,
      Math.round(cand.baseDurationMin * cfg.durationMultiplier),
    );
    const steps =
      cand.steps && cand.steps.length > 0
        ? cand.steps
        : buildGeometricStepsFromCoords(cand.coordinates, durationMin);
    return {
      ...cand,
      durationMin,
      riskLevel,
      riskPenalty,
      zonesCrossed,
      floodExposurePct,
      passable,
      hazards,
      steps,
      totalCost: durationMin + riskPenalty,
    };
  });

  if (scored.length === 0) return [];

  // Fastest route = lowest duration (tie-break: lowest riskPenalty)
  const fastest = [...scored].sort(
    (a, b) => a.durationMin - b.durationMin || a.riskPenalty - b.riskPenalty,
  )[0];

  // Lower-risk route = lowest riskPenalty first (when rainfall > 0), then lowest totalCost
  const lowerRisk =
    rainfallMmHr <= 0 && confirmedReports.filter((r) => r.confirmed).length === 0
      ? fastest
      : [...scored].sort(
          (a, b) =>
            Number(b.passable) - Number(a.passable) ||
            a.riskPenalty - b.riskPenalty ||
            a.zonesCrossed - b.zonesCrossed ||
            a.durationMin - b.durationMin,
        )[0];

  const result: EvaluatedRouteOption[] = [];

  if (fastest.id === lowerRisk.id) {
    result.push({
      id: fastest.id,
      role: "lower_risk",
      label: "Fastest & lower predicted risk",
      coordinates: fastest.coordinates,
      distanceKm: fastest.distanceKm,
      durationMin: fastest.durationMin,
      riskLevel: fastest.riskLevel,
      riskPenalty: fastest.riskPenalty,
      zonesCrossed: fastest.zonesCrossed,
      floodExposurePct: fastest.floodExposurePct,
      passable: fastest.passable,
      hazards: fastest.hazards,
      steps: fastest.steps,
      isRealRoad: fastest.isRealRoad,
      reason:
        fastest.zonesCrossed === 0
          ? fastest.hazards.length > 0
            ? `${fastest.hazards.length} historical flood-prone spot(s) along route (dry now).`
            : "0 predicted waterlogging zones along this corridor."
          : `Lowest available predicted risk (${fastest.zonesCrossed} zone(s) flagged).`,
      color: "#22c55e",
    });

    if (useExternalDirections) {
      for (const alt of scored.filter((s) => s.id !== fastest.id)) {
        result.push({
          id: alt.id,
          role: "alternative",
          label: "Alternative corridor",
          coordinates: alt.coordinates,
          distanceKm: alt.distanceKm,
          durationMin: alt.durationMin,
          riskLevel: alt.riskLevel,
          riskPenalty: alt.riskPenalty,
          zonesCrossed: alt.zonesCrossed,
          floodExposurePct: alt.floodExposurePct,
          passable: alt.passable,
          hazards: alt.hazards,
          steps: alt.steps,
          isRealRoad: alt.isRealRoad,
          reason: `${alt.distanceKm} km · ${alt.hazards.length} flagged spot(s) nearby.`,
          color: "#64d2ff",
        });
      }
    }
  } else {
    const extraMin = Math.max(0, lowerRisk.durationMin - fastest.durationMin);
    const avoidedZones = Math.max(1, fastest.zonesCrossed - lowerRisk.zonesCrossed);

    result.push({
      id: lowerRisk.id,
      role: "lower_risk",
      label: "Lower predicted risk",
      coordinates: lowerRisk.coordinates,
      distanceKm: lowerRisk.distanceKm,
      durationMin: lowerRisk.durationMin,
      riskLevel: lowerRisk.riskLevel,
      riskPenalty: lowerRisk.riskPenalty,
      zonesCrossed: lowerRisk.zonesCrossed,
      floodExposurePct: lowerRisk.floodExposurePct,
      passable: lowerRisk.passable,
      hazards: lowerRisk.hazards,
      steps: lowerRisk.steps,
      isRealRoad: lowerRisk.isRealRoad,
      reason: `Avoids ${avoidedZones} predicted waterlogging zone${avoidedZones > 1 ? "s" : ""}, +${extraMin} min.`,
      color: "#22c55e",
    });

    result.push({
      id: fastest.id,
      role: "fastest",
      label: "Fastest route",
      coordinates: fastest.coordinates,
      distanceKm: fastest.distanceKm,
      durationMin: fastest.durationMin,
      riskLevel: fastest.riskLevel,
      riskPenalty: fastest.riskPenalty,
      zonesCrossed: fastest.zonesCrossed,
      floodExposurePct: fastest.floodExposurePct,
      passable: fastest.passable,
      hazards: fastest.hazards,
      steps: fastest.steps,
      isRealRoad: fastest.isRealRoad,
      reason:
        fastest.zonesCrossed > 0
          ? `Crosses ${fastest.zonesCrossed} predicted waterlogging zone${fastest.zonesCrossed > 1 ? "s" : ""} (${fastest.riskLevel} risk).`
          : `Fastest travel time (${fastest.riskLevel} risk).`,
      color: fastest.riskLevel === "Severe" ? "#ef4444" : fastest.riskLevel === "High" ? "#f97316" : "#64d2ff",
    });

    for (const alt of scored.filter((s) => s.id !== fastest.id && s.id !== lowerRisk.id)) {
      result.push({
        id: alt.id,
        role: "alternative",
        label: "Alternative detour",
        coordinates: alt.coordinates,
        distanceKm: alt.distanceKm,
        durationMin: alt.durationMin,
        riskLevel: alt.riskLevel,
        riskPenalty: alt.riskPenalty,
        zonesCrossed: alt.zonesCrossed,
        floodExposurePct: alt.floodExposurePct,
        passable: alt.passable,
        hazards: alt.hazards,
        steps: alt.steps,
        isRealRoad: alt.isRealRoad,
        reason: `${alt.zonesCrossed} zone(s) flagged (${alt.riskLevel} risk), ${alt.distanceKm} km.`,
        color: "#64d2ff",
      });
    }
  }

  return result;
}
