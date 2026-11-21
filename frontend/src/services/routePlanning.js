import { calculateDistanceKm, getMinDistanceToPathKm } from '../utils/geo';
import {
  BENGALURU_ROAD_NODES,
  BENGALURU_ROAD_EDGES,
} from '../data/bengaluruRoadGraph';

/**
 * Adjacency List Graph for Dijkstra & Yen's K-Shortest Paths
 */
class RoadNetworkGraph {
  constructor() {
    this.nodes = new Map();
    this.adjacency = new Map();
    this.edgesById = new Map();
    this.buildGraph();
  }

  buildGraph() {
    for (const [key, node] of Object.entries(BENGALURU_ROAD_NODES)) {
      this.nodes.set(key, node);
      this.adjacency.set(key, []);
    }

    for (const edge of BENGALURU_ROAD_EDGES) {
      this.edgesById.set(edge.id, edge);

      // Forward directed edge
      if (this.adjacency.has(edge.from)) {
        this.adjacency.get(edge.from).push({
          to: edge.to,
          edgeId: edge.id,
          distanceKm: edge.distanceKm,
          baseSpeedKmH: edge.baseSpeedKmH,
          isRidge: edge.isRidge,
          roadClass: edge.roadClass,
        });
      }

      // Reverse edge if not strictly one-way
      if (!edge.oneWay && this.adjacency.has(edge.to)) {
        this.adjacency.get(edge.to).push({
          to: edge.from,
          edgeId: edge.id,
          distanceKm: edge.distanceKm,
          baseSpeedKmH: edge.baseSpeedKmH,
          isRidge: edge.isRidge,
          roadClass: edge.roadClass,
        });
      }
    }
  }

  /**
   * Snaps a [lon, lat] coordinate to the nearest road network node.
   */
  findNearestNode(coord) {
    let bestNodeId = null;
    let minDistance = Infinity;

    for (const [nodeId, node] of this.nodes.entries()) {
      const d = calculateDistanceKm(coord, node.coordinates);
      if (d < minDistance) {
        minDistance = d;
        bestNodeId = nodeId;
      }
    }

    return { nodeId: bestNodeId, distanceKm: minDistance };
  }

  /**
   * Dijkstra's Shortest Path algorithm with custom edge cost weighting.
   * costMode: 'distance' | 'time' | 'ridge_preferred'
   */
  dijkstra(startNodeId, targetNodeId, costMode = 'time', excludedEdgeIds = new Set()) {
    if (startNodeId === targetNodeId) {
      return { path: [startNodeId], edgeIds: [], totalDistKm: 0, totalDurationMins: 0 };
    }

    const distances = new Map();
    const durations = new Map();
    const previous = new Map();
    const visited = new Set();
    const queue = new Set();

    for (const nodeId of this.nodes.keys()) {
      distances.set(nodeId, Infinity);
      durations.set(nodeId, Infinity);
      queue.add(nodeId);
    }

    distances.set(startNodeId, 0);
    durations.set(startNodeId, 0);

    while (queue.size > 0) {
      let current = null;
      let lowestDist = Infinity;
      for (const nodeId of queue) {
        const d = distances.get(nodeId);
        if (d < lowestDist) {
          lowestDist = d;
          current = nodeId;
        }
      }

      if (current === null || lowestDist === Infinity || current === targetNodeId) {
        break;
      }

      queue.delete(current);
      visited.add(current);

      const neighbors = this.adjacency.get(current) || [];
      for (const edge of neighbors) {
        if (visited.has(edge.to) || excludedEdgeIds.has(edge.edgeId)) continue;

        let edgeCost = 0;
        const durationMins = (edge.distanceKm / edge.baseSpeedKmH) * 60;

        if (costMode === 'distance') {
          edgeCost = edge.distanceKm;
        } else if (costMode === 'ridge_preferred') {
          // Ridge bypass preference: penalize low-lying valley edges
          const ridgeBonus = edge.isRidge ? 0.65 : 2.2;
          edgeCost = durationMins * ridgeBonus;
        } else {
          // Standard travel time
          edgeCost = durationMins;
        }

        const altDist = distances.get(current) + edgeCost;
        if (altDist < distances.get(edge.to)) {
          distances.set(edge.to, altDist);
          durations.set(edge.to, durations.get(current) + durationMins);
          previous.set(edge.to, { node: current, edgeId: edge.edgeId });
        }
      }
    }

    // Reconstruct path
    const path = [];
    const edgeIds = [];
    let curr = targetNodeId;

    if (!previous.has(curr) && curr !== startNodeId) {
      return null; // No path found
    }

    while (curr) {
      path.unshift(curr);
      const step = previous.get(curr);
      if (step) {
        edgeIds.unshift(step.edgeId);
        curr = step.node;
      } else {
        break;
      }
    }

    let totalDistKm = 0;
    let totalDurationMins = 0;
    for (const eId of edgeIds) {
      const e = this.edgesById.get(eId);
      if (e) {
        totalDistKm += e.distanceKm;
        totalDurationMins += (e.distanceKm / e.baseSpeedKmH) * 60;
      }
    }

    return {
      path,
      edgeIds,
      totalDistKm: Math.round(totalDistKm * 10) / 10,
      totalDurationMins: Math.round(totalDurationMins),
    };
  }

  /**
   * Yen's K-Shortest Paths Algorithm to generate loopless alternative routes.
   */
  findKShortestPaths(startNodeId, targetNodeId, K = 3) {
    const A = []; // Container for the K shortest paths
    const B = []; // Potential candidate paths

    const initialRoute = this.dijkstra(startNodeId, targetNodeId, 'time');
    if (!initialRoute) return [];

    A.push(initialRoute);

    for (let k = 1; k < K; k++) {
      const prevPath = A[k - 1].path;
      for (let i = 0; i < prevPath.length - 1; i++) {
        const spurNode = prevPath[i];
        const rootPath = prevPath.slice(0, i + 1);

        const excludedEdges = new Set();
        for (const p of A) {
          if (p.path.length > i && p.path.slice(0, i + 1).join('-') === rootPath.join('-')) {
            if (p.edgeIds[i]) excludedEdges.add(p.edgeIds[i]);
          }
        }

        const spurPath = this.dijkstra(spurNode, targetNodeId, 'time', excludedEdges);
        if (spurPath) {
          const totalPath = rootPath.slice(0, -1).concat(spurPath.path);
          const rootEdgeIds = A[k - 1].edgeIds.slice(0, i);
          const totalEdgeIds = rootEdgeIds.concat(spurPath.edgeIds);

          let totalDist = 0;
          let totalDuration = 0;
          for (const eId of totalEdgeIds) {
            const e = this.edgesById.get(eId);
            if (e) {
              totalDist += e.distanceKm;
              totalDuration += (e.distanceKm / e.baseSpeedKmH) * 60;
            }
          }

          const candidate = {
            path: totalPath,
            edgeIds: totalEdgeIds,
            totalDistKm: Math.round(totalDist * 10) / 10,
            totalDurationMins: Math.round(totalDuration),
          };

          const key = totalPath.join('->');
          if (!B.some((b) => b.path.join('->') === key)) {
            B.push(candidate);
          }
        }
      }

      if (B.length === 0) break;
      B.sort((a, b) => a.totalDurationMins - b.totalDurationMins);
      A.push(B.shift());
    }

    return A;
  }

  /**
   * Assembles connected line coordinates from an array of edge IDs.
   */
  getCoordinatesForEdgeIds(edgeIds, startCoord, endCoord) {
    const coords = [];
    if (startCoord) coords.push(startCoord);

    for (const eId of edgeIds) {
      const edge = this.edgesById.get(eId);
      if (edge && edge.coordinates) {
        for (const pt of edge.coordinates) {
          const last = coords[coords.length - 1];
          if (!last || last[0] !== pt[0] || last[1] !== pt[1]) {
            coords.push(pt);
          }
        }
      }
    }

    if (endCoord) {
      const last = coords[coords.length - 1];
      if (!last || last[0] !== endCoord[0] || last[1] !== endCoord[1]) {
        coords.push(endCoord);
      }
    }

    return coords;
  }
}

export const roadGraph = new RoadNetworkGraph();

/**
 * Generates route geometry and waypoints between origin and destination.
 * Preserves strict backward compatibility with existing tests and UI.
 */
export function generateCandidateRouteGeometries(origin, destination) {
  const [oLon, oLat] = origin.coordinates;
  const [dLon, dLat] = destination.coordinates;

  const directDist = calculateDistanceKm([oLon, oLat], [dLon, dLat]);

  // Attempt real topological road graph routing
  const startSnap = roadGraph.findNearestNode([oLon, oLat]);
  const endSnap = roadGraph.findNearestNode([dLon, dLat]);

  if (startSnap.nodeId && endSnap.nodeId && startSnap.nodeId !== endSnap.nodeId) {
    const primaryPath = roadGraph.dijkstra(startSnap.nodeId, endSnap.nodeId, 'time');
    const ridgePath = roadGraph.dijkstra(startSnap.nodeId, endSnap.nodeId, 'ridge_preferred');

    if (primaryPath && primaryPath.edgeIds.length > 0) {
      const primaryCoords = roadGraph.getCoordinatesForEdgeIds(
        primaryPath.edgeIds,
        [oLon, oLat],
        [dLon, dLat]
      );

      let safeCoords = null;
      if (
        ridgePath &&
        ridgePath.edgeIds.length > 0 &&
        ridgePath.path.join('-') !== primaryPath.path.join('-')
      ) {
        safeCoords = roadGraph.getCoordinatesForEdgeIds(
          ridgePath.edgeIds,
          [oLon, oLat],
          [dLon, dLat]
        );
      } else {
        // Find alternative via Yen's K-shortest
        const kPaths = roadGraph.findKShortestPaths(startSnap.nodeId, endSnap.nodeId, 3);
        const alt = kPaths.find((p) => p.path.join('-') !== primaryPath.path.join('-'));
        if (alt) {
          safeCoords = roadGraph.getCoordinatesForEdgeIds(
            alt.edgeIds,
            [oLon, oLat],
            [dLon, dLat]
          );
        }
      }

      if (primaryCoords.length >= 2 && safeCoords && safeCoords.length >= 2) {
        // Search for a 3rd distinct alternative via Yen's K-shortest paths
        let tertiaryCoords = null;
        const kPaths = roadGraph.findKShortestPaths(startSnap.nodeId, endSnap.nodeId, 4);
        const usedPaths = new Set([primaryPath.path.join('-')]);
        if (ridgePath) usedPaths.add(ridgePath.path.join('-'));
        for (const p of kPaths) {
          const pKey = p.path.join('-');
          if (!usedPaths.has(pKey)) {
            usedPaths.add(pKey);
            const tCoords = roadGraph.getCoordinatesForEdgeIds(p.edgeIds, [oLon, oLat], [dLon, dLat]);
            if (tCoords && tCoords.length >= 2) {
              tertiaryCoords = tCoords;
              break;
            }
          }
        }

        return {
          primaryCoordinates: primaryCoords,
          safeCoordinates: safeCoords,
          tertiaryCoordinates: tertiaryCoords,
          directDistanceKm: directDist,
          isRoadGraph: true,
        };
      }
    }
  }

  // Graceful deterministic geometric curve fallback for off-graph coordinates
  const steps = Math.max(16, Math.min(40, Math.round(directDist * 3.5)));
  const primaryCoords = [];
  const safeCoords = [];
  const tertiaryCoords = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const currLon = oLon + (dLon - oLon) * t;
    const currLat = oLat + (dLat - oLat) * t;

    // Primary route: sag toward low-lying ORR valley
    const sag = Math.sin(t * Math.PI) * 0.007;
    primaryCoords.push([currLon, currLat - sag]);

    // Alternate safe route: arcs upward toward higher elevation ridge
    const ridgeOffset = Math.sin(t * Math.PI) * 0.018;
    safeCoords.push([currLon + ridgeOffset * 0.4, currLat + ridgeOffset]);

    // Alternative 3: Southern / Arterial bypass
    const southOffset = Math.sin(t * Math.PI) * 0.014;
    tertiaryCoords.push([currLon - southOffset * 0.3, currLat - southOffset]);
  }

  return {
    primaryCoordinates: primaryCoords,
    safeCoordinates: safeCoords,
    tertiaryCoordinates: tertiaryCoords,
    directDistanceKm: directDist,
    isRoadGraph: false,
  };
}

/**
 * Generates an expanded set of candidate route options using graph topology
 * or external Directions APIs if configured.
 */
export async function generateAllCandidateRouteGeometries(origin, destination) {
  const base = generateCandidateRouteGeometries(origin, destination);
  const candidates = [
    {
      id: 'route_primary_arterial',
      name: 'Primary Arterial Corridor',
      coordinates: base.primaryCoordinates,
      isRidge: false,
    },
    {
      id: 'route_safe_ridge',
      name: 'Safe Ridge Detour (Elevation Bypass)',
      coordinates: base.safeCoordinates,
      isRidge: true,
    },
  ];

  const [oLon, oLat] = origin.coordinates;
  const [dLon, dLat] = destination.coordinates;
  const startSnap = roadGraph.findNearestNode([oLon, oLat]);
  const endSnap = roadGraph.findNearestNode([dLon, dLat]);

  if (startSnap.nodeId && endSnap.nodeId && startSnap.nodeId !== endSnap.nodeId) {
    const kPaths = roadGraph.findKShortestPaths(startSnap.nodeId, endSnap.nodeId, 4);
    for (let i = 0; i < kPaths.length; i++) {
      const p = kPaths[i];
      const coords = roadGraph.getCoordinatesForEdgeIds(p.edgeIds, [oLon, oLat], [dLon, dLat]);
      const candidateId = `route_candidate_k${i + 1}`;
      if (!candidates.some((c) => c.coordinates.length === coords.length)) {
        candidates.push({
          id: candidateId,
          name: `Corridor Alternative ${i + 1} (${p.path[0]} → ${p.path[p.path.length - 1]})`,
          coordinates: coords,
          isRidge: p.edgeIds.some((eId) => roadGraph.edgesById.get(eId)?.isRidge),
        });
      }
    }
  }

  return candidates;
}
