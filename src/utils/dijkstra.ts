import type {
  BuildingFootprint,
  Edge,
  IntersectionNode,
  LatLngPoint,
  LineId,
  RouteResult,
  RouteStep,
  Station,
  TurnDirection,
} from '../types/campus';
import {
  WALKING_SPEED_MPS,
  bearingDegrees,
  exactWalkingMinutes,
  formatTurnAction,
  haversineMeters,
  polylineIntersectsPolygon,
  rawPolylineDistanceMeters,
} from './distance';

export interface RouteFinderOptions {
  intersections?: IntersectionNode[];
  footprints?: BuildingFootprint[];
  walkingSpeedMps?: number;
  maxAlternatives?: number;
  blockedEdgeIds?: Set<string>;
}

export interface RouteValidationReport {
  valid: boolean;
  invalidEdgeIds: string[];
  reasons: string[];
}

interface GraphState {
  nodeId: string;
  line: LineId;
}

interface Cost {
  /** Exact integer millimetres for strict weak ordering without float drift */
  mm: number;
  transfers: number;
}

interface QueueNode {
  key: string;
  state: GraphState;
  g: Cost;
  fMm: number;
}

interface PrevRecord {
  prevKey: string | null;
  edgeId: string | null;
  isTransfer: boolean;
}

interface AdjEdge {
  toNodeId: string;
  line: LineId;
  mm: number;
  edge: Edge;
  reversed: boolean;
}

interface Hop {
  nodeId: string;
  line: LineId;
  edge: Edge | null;
  reversed: boolean;
  isTransfer: boolean;
}

function stateKey(nodeId: string, line: LineId): string {
  return `${nodeId}::${line}`;
}

/**
 * Strict weak ordering on (fMm, gTransfers) for A* priority queue.
 */
function isBetterQueueOrder(a: QueueNode, b: QueueNode): boolean {
  if (a.fMm !== b.fMm) return a.fMm < b.fMm;
  if (a.g.transfers !== b.g.transfers) return a.g.transfers < b.g.transfers;
  return a.g.mm < b.g.mm;
}

function isBetterCost(a: Cost, b: Cost): boolean {
  if (a.mm !== b.mm) return a.mm < b.mm;
  return a.transfers < b.transfers;
}

/**
 * Min-Heap priority queue written from scratch for A* / Dijkstra.
 */
class MinHeap {
  private heap: QueueNode[] = [];

  get size(): number {
    return this.heap.length;
  }

  push(node: QueueNode): void {
    this.heap.push(node);
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): QueueNode | undefined {
    if (this.heap.length === 0) return undefined;
    const top = this.heap[0];
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  private bubbleUp(index: number): void {
    let idx = index;
    while (idx > 0) {
      const parentIdx = Math.floor((idx - 1) / 2);
      if (isBetterQueueOrder(this.heap[idx], this.heap[parentIdx])) {
        [this.heap[idx], this.heap[parentIdx]] = [
          this.heap[parentIdx],
          this.heap[idx],
        ];
        idx = parentIdx;
      } else {
        break;
      }
    }
  }

  private sinkDown(index: number): void {
    let idx = index;
    const length = this.heap.length;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let smallest = idx;

      if (left < length && isBetterQueueOrder(this.heap[left], this.heap[smallest])) {
        smallest = left;
      }
      if (right < length && isBetterQueueOrder(this.heap[right], this.heap[smallest])) {
        smallest = right;
      }
      if (smallest !== idx) {
        [this.heap[idx], this.heap[smallest]] = [
          this.heap[smallest],
          this.heap[idx],
        ];
        idx = smallest;
      } else {
        break;
      }
    }
  }
}

function edgeWeightMillimetres(edge: Edge): number {
  if (edge.points.length >= 2) {
    const raw = rawPolylineDistanceMeters(edge.points);
    if (raw > 0) return Math.round(raw * 1000);
  }
  if (edge.distanceMeters > 0) {
    return Math.round(edge.distanceMeters * 1000);
  }
  return 0;
}

/**
 * Determines which restricted edges are allowed for a specific (fromId, toId) query.
 * Any restricted edge whose connected restricted-edge component touches `fromId`
 * or `toId` is permitted as access to/from that restricted destination, while all
 * other restricted edges/stations are blocked as pass-through shortcuts.
 */
function computeAllowedRestrictedEdges(
  fromId: string,
  toId: string,
  edges: Edge[]
): Set<string> {
  const allowed = new Set<string>();
  const restrictedEdges = edges.filter((e) => e.restricted);
  if (restrictedEdges.length === 0) return allowed;

  const adjRestricted = new Map<string, Edge[]>();
  for (const e of restrictedEdges) {
    if (!adjRestricted.has(e.from)) adjRestricted.set(e.from, []);
    if (!adjRestricted.has(e.to)) adjRestricted.set(e.to, []);
    adjRestricted.get(e.from)!.push(e);
    adjRestricted.get(e.to)!.push(e);
  }

  const queue: string[] = [];
  const visitedNodes = new Set<string>();
  if (adjRestricted.has(fromId)) {
    queue.push(fromId);
    visitedNodes.add(fromId);
  }
  if (adjRestricted.has(toId) && !visitedNodes.has(toId)) {
    queue.push(toId);
    visitedNodes.add(toId);
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const e of adjRestricted.get(curr) ?? []) {
      allowed.add(e.id);
      const other = e.from === curr ? e.to : e.from;
      if (!visitedNodes.has(other)) {
        visitedNodes.add(other);
        queue.push(other);
      }
    }
  }

  return allowed;
}

function runAStarChain(
  fromId: string,
  toId: string,
  stations: Station[],
  edges: Edge[],
  nodeCoords: Map<string, LatLngPoint>,
  blockedEdges: Set<string>,
  allowedRestrictedEdges: Set<string>,
  blockedNodes: Set<string>
): { chain: Hop[]; cost: Cost } | null {
  const stationMap = new Map<string, Station>(stations.map((s) => [s.id, s]));
  const adj = new Map<string, AdjEdge[]>();
  const linesAtNode = new Map<string, Set<LineId>>();
  const seenEdgeIds = new Set<string>();

  const registerNodeLine = (nodeId: string, line: LineId) => {
    if (!linesAtNode.has(nodeId)) linesAtNode.set(nodeId, new Set<LineId>());
    linesAtNode.get(nodeId)!.add(line);
  };

  for (const edge of edges) {
    if (seenEdgeIds.has(edge.id)) continue;
    seenEdgeIds.add(edge.id);

    if (blockedEdges.has(edge.id)) continue;
    if (edge.from === edge.to) continue;
    if (edge.restricted && !allowedRestrictedEdges.has(edge.id)) continue;

    // Prevent passing through restricted stations unless origin or destination
    const fromSt = stationMap.get(edge.from);
    const toSt = stationMap.get(edge.to);
    if (fromSt?.restricted && edge.from !== fromId && edge.from !== toId) continue;
    if (toSt?.restricted && edge.to !== fromId && edge.to !== toId) continue;
    if (blockedNodes.has(edge.from) || blockedNodes.has(edge.to)) continue;

    const mm = edgeWeightMillimetres(edge);
    if (mm <= 0) continue;

    registerNodeLine(edge.from, edge.line);
    registerNodeLine(edge.to, edge.line);

    const k1 = stateKey(edge.from, edge.line);
    if (!adj.has(k1)) adj.set(k1, []);
    adj.get(k1)!.push({
      toNodeId: edge.to,
      line: edge.line,
      mm,
      edge,
      reversed: false,
    });

    const k2 = stateKey(edge.to, edge.line);
    if (!adj.has(k2)) adj.set(k2, []);
    adj.get(k2)!.push({
      toNodeId: edge.from,
      line: edge.line,
      mm,
      edge,
      reversed: true,
    });
  }

  const goalCoord = nodeCoords.get(toId);
  const heuristicMm = (nodeId: string): number => {
    if (!goalCoord || nodeId === toId) return 0;
    const coord = nodeCoords.get(nodeId);
    if (!coord) return 0;
    return Math.round(haversineMeters(coord, goalCoord) * 1000);
  };

  const dist = new Map<string, Cost>();
  const prev = new Map<string, PrevRecord>();
  const visited = new Set<string>();
  const pq = new MinHeap();

  const startLines = linesAtNode.get(fromId);
  if (!startLines || startLines.size === 0) return null;

  for (const line of startLines) {
    const k = stateKey(fromId, line);
    const initialCost: Cost = { mm: 0, transfers: 0 };
    dist.set(k, initialCost);
    prev.set(k, { prevKey: null, edgeId: null, isTransfer: false });
    pq.push({
      key: k,
      state: { nodeId: fromId, line },
      g: initialCost,
      fMm: heuristicMm(fromId),
    });
  }

  const edgeById = new Map<string, Edge>(edges.map((e) => [e.id, e]));
  let bestEndKey: string | null = null;
  let bestEndCost: Cost | null = null;

  while (pq.size > 0) {
    const current = pq.pop()!;
    if (visited.has(current.key)) continue;
    visited.add(current.key);

    if (current.state.nodeId === toId) {
      if (!bestEndCost || isBetterCost(current.g, bestEndCost)) {
        bestEndCost = current.g;
        bestEndKey = current.key;
      }
      break;
    }

    const neighbors = adj.get(current.key) ?? [];
    for (const next of neighbors) {
      const nextKey = stateKey(next.toNodeId, next.line);
      if (visited.has(nextKey)) continue;

      const candidateG: Cost = {
        mm: current.g.mm + next.mm,
        transfers: current.g.transfers,
      };
      const existing = dist.get(nextKey);
      if (!existing || isBetterCost(candidateG, existing)) {
        dist.set(nextKey, candidateG);
        prev.set(nextKey, {
          prevKey: current.key,
          edgeId: next.edge.id,
          isTransfer: false,
        });
        pq.push({
          key: nextKey,
          state: { nodeId: next.toNodeId, line: next.line },
          g: candidateG,
          fMm: candidateG.mm + heuristicMm(next.toNodeId),
        });
      }
    }

    const nodeLines = linesAtNode.get(current.state.nodeId);
    if (nodeLines && nodeLines.size > 1) {
      for (const otherLine of nodeLines) {
        if (otherLine === current.state.line) continue;
        const nextKey = stateKey(current.state.nodeId, otherLine);
        if (visited.has(nextKey)) continue;

        const candidateG: Cost = {
          mm: current.g.mm,
          transfers: current.g.transfers + 1,
        };
        const existing = dist.get(nextKey);
        if (!existing || isBetterCost(candidateG, existing)) {
          dist.set(nextKey, candidateG);
          prev.set(nextKey, {
            prevKey: current.key,
            edgeId: null,
            isTransfer: true,
          });
          pq.push({
            key: nextKey,
            state: { nodeId: current.state.nodeId, line: otherLine },
            g: candidateG,
            fMm: candidateG.mm + heuristicMm(current.state.nodeId),
          });
        }
      }
    }
  }

  if (!bestEndKey || !bestEndCost) return null;

  const chain: Hop[] = [];
  let cursor: string | null = bestEndKey;
  while (cursor) {
    const sepIdx = cursor.lastIndexOf('::');
    const nodeId = cursor.slice(0, sepIdx);
    const line = cursor.slice(sepIdx + 2) as LineId;
    const rec = prev.get(cursor);
    const edge = rec?.edgeId ? edgeById.get(rec.edgeId) ?? null : null;
    chain.push({
      nodeId,
      line,
      edge,
      reversed: edge ? edge.from === nodeId : false,
      isTransfer: rec?.isTransfer ?? false,
    });
    cursor = rec?.prevKey ?? null;
  }
  chain.reverse();

  return { chain, cost: bestEndCost };
}

function buildRouteResultFromChain(
  chain: Hop[],
  cost: Cost,
  fromStation: Station,
  toStation: Station,
  stationMap: Map<string, Station>,
  nodeNameMap: Map<string, string>,
  walkingSpeedMps: number,
  label?: string
): RouteResult {
  const activeEdgeIds: string[] = [];
  const activeStationIds: string[] = [];
  const transferStationIds: string[] = [];
  const nodeSequence: string[] = [];
  const fullPathPoints: LatLngPoint[] = [];
  const steps: RouteStep[] = [];
  const turnSteps: TurnDirection[] = [];

  for (const hop of chain) {
    if (nodeSequence[nodeSequence.length - 1] !== hop.nodeId) {
      nodeSequence.push(hop.nodeId);
    }
    if (stationMap.has(hop.nodeId) && !activeStationIds.includes(hop.nodeId)) {
      activeStationIds.push(hop.nodeId);
    }
    if (hop.edge) {
      activeEdgeIds.push(hop.edge.id);
      const orderedPts = hop.reversed
        ? [...hop.edge.points].reverse()
        : hop.edge.points;
      for (const pt of orderedPts) {
        const last = fullPathPoints[fullPathPoints.length - 1];
        if (!last || last[0] !== pt[0] || last[1] !== pt[1]) {
          fullPathPoints.push(pt);
        }
      }
    }
  }

  const totalDistanceMeters = Math.round(cost.mm / 1000);
  const totalMinutes =
    Math.round(exactWalkingMinutes(cost.mm / 1000, walkingSpeedMps) * 10) / 10;

  // Build metro-line RouteSteps (for compatibility + line overview)
  // Note: when intermediate intersection nodes exist, `stations` in RouteStep only keeps Station entries
  // so stopsCount & via labels stay meaningful and clean.
  let legStations: Station[] = stationMap.has(chain[0].nodeId)
    ? [stationMap.get(chain[0].nodeId)!]
    : [];
  let legStartStation: Station = fromStation;
  let legLine: LineId = chain[0].line;
  let legMm = 0;

  for (let i = 1; i < chain.length; i++) {
    const hop = chain[i];
    if (hop.isTransfer) {
      const currentEndStation =
        stationMap.get(hop.nodeId) ??
        legStations[legStations.length - 1] ??
        toStation;

      if (legMm > 0) {
        const legDist = Math.round(legMm / 1000);
        steps.push({
          type: 'ride',
          line: legLine,
          fromStation: legStartStation,
          toStation: currentEndStation,
          minutes:
            Math.round(
              exactWalkingMinutes(legMm / 1000, walkingSpeedMps) * 10
            ) / 10,
          distanceMeters: legDist,
          stopsCount: Math.max(1, legStations.length - 1),
          stations: legStations.length > 0 ? legStations : [legStartStation, currentEndStation],
        });
      }

      const transferSt = stationMap.get(hop.nodeId);
      transferStationIds.push(hop.nodeId);
      const transferDisplayStation =
        transferSt ?? {
          id: hop.nodeId,
          name: nodeNameMap.get(hop.nodeId) ?? 'Campus Junction',
          shortName: nodeNameMap.get(hop.nodeId) ?? 'Junction',
          subtitle: 'Pathway Intersection',
          category: 'venue',
          lat: 0,
          lng: 0,
          lines: [hop.line],
        };

      steps.push({
        type: 'transfer',
        line: hop.line,
        fromStation: transferDisplayStation,
        toStation: transferDisplayStation,
        minutes: 0,
        distanceMeters: 0,
        stopsCount: 0,
        stations: [transferDisplayStation],
      });

      legLine = hop.line;
      legStartStation = transferDisplayStation;
      legStations = transferSt ? [transferSt] : [];
      legMm = 0;
    } else {
      const st = stationMap.get(hop.nodeId);
      if (st) legStations.push(st);
      if (hop.edge) {
        legMm += edgeWeightMillimetres(hop.edge);
      }
    }
  }

  if (legMm > 0) {
    const legDist = Math.round(legMm / 1000);
    steps.push({
      type: 'ride',
      line: legLine,
      fromStation: legStartStation,
      toStation: toStation,
      minutes:
        Math.round(exactWalkingMinutes(legMm / 1000, walkingSpeedMps) * 10) /
        10,
      distanceMeters: legDist,
      stopsCount: Math.max(1, legStations.length - 1),
      stations:
        legStations.length > 1 ? legStations : [legStartStation, toStation],
    });
  }

  // Build Google-Maps-style turn-by-turn pedestrian directions merged by road segment & direction
  const edgeHops = chain.filter((h) => h.edge !== null);
  let prevBearing: number | null = null;
  let currentGroup: {
    roadName: string;
    corridor: LineId;
    pathType: NonNullable<Edge['pathType']>;
    mm: number;
    points: LatLngPoint[];
    endNodeId: string;
    bearingDeg: number;
    instruction: string;
  } | null = null;

  for (let i = 0; i < edgeHops.length; i++) {
    const hop = edgeHops[i];
    const edge = hop.edge!;
    const pts = hop.reversed ? [...edge.points].reverse() : [...edge.points];
    const roadName = edge.roadName ?? `${edge.line} corridor`;
    const pathType = edge.pathType ?? 'service';
    const segMm = edgeWeightMillimetres(edge);
    const startPt = pts[0];
    const secondPt = pts[1] ?? pts[0];
    const endPt = pts[pts.length - 1];
    const segStartBearing = bearingDegrees(startPt, secondPt);
    const segEndBearing = bearingDegrees(pts[pts.length - 2] ?? startPt, endPt);

    const deltaFromPrev =
      prevBearing === null
        ? 0
        : Math.abs(((segStartBearing - prevBearing + 540) % 360) - 180);

    const canMerge =
      currentGroup !== null &&
      currentGroup.roadName === roadName &&
      currentGroup.pathType === pathType &&
      deltaFromPrev < 28;

    if (canMerge && currentGroup) {
      currentGroup.mm += segMm;
      for (const p of pts.slice(1)) {
        currentGroup.points.push(p);
      }
      currentGroup.endNodeId = hop.nodeId;
      currentGroup.bearingDeg = segEndBearing;
    } else {
      if (currentGroup) {
        const distM = Math.round(currentGroup.mm / 1000);
        turnSteps.push({
          id: `turn-${turnSteps.length + 1}`,
          instruction: currentGroup.instruction,
          landmarkName:
            nodeNameMap.get(currentGroup.endNodeId) ?? currentGroup.endNodeId,
          roadName: currentGroup.roadName,
          corridor: currentGroup.corridor,
          pathType: currentGroup.pathType,
          distanceMeters: distM,
          minutes:
            Math.round(
              exactWalkingMinutes(currentGroup.mm / 1000, walkingSpeedMps) * 10
            ) / 10,
          startPoint: currentGroup.points[0],
          endPoint: currentGroup.points[currentGroup.points.length - 1],
          points: currentGroup.points,
          bearingDeg: currentGroup.bearingDeg,
        });
      }

      const instruction = formatTurnAction(
        prevBearing,
        segStartBearing,
        roadName,
        pathType
      );
      currentGroup = {
        roadName,
        corridor: edge.line,
        pathType,
        mm: segMm,
        points: [...pts],
        endNodeId: hop.nodeId,
        bearingDeg: segEndBearing,
        instruction,
      };
    }

    prevBearing = segEndBearing;
  }

  if (currentGroup) {
    const distM = Math.round(currentGroup.mm / 1000);
    turnSteps.push({
      id: `turn-${turnSteps.length + 1}`,
      instruction: currentGroup.instruction,
      landmarkName:
        nodeNameMap.get(currentGroup.endNodeId) ?? currentGroup.endNodeId,
      roadName: currentGroup.roadName,
      corridor: currentGroup.corridor,
      pathType: currentGroup.pathType,
      distanceMeters: distM,
      minutes:
        Math.round(
          exactWalkingMinutes(currentGroup.mm / 1000, walkingSpeedMps) * 10
        ) / 10,
      startPoint: currentGroup.points[0],
      endPoint: currentGroup.points[currentGroup.points.length - 1],
      points: currentGroup.points,
      bearingDeg: currentGroup.bearingDeg,
    });
  }

  const usesRestrictedAccess = Boolean(
    fromStation.restricted ||
      toStation.restricted ||
      chain.some((h) => h.edge?.restricted)
  );

  return {
    status: 'found',
    from: fromStation,
    to: toStation,
    totalMinutes,
    totalDistanceMeters,
    lineChanges: cost.transfers,
    steps,
    turnSteps,
    nodeSequence,
    fullPathPoints,
    activeEdgeIds,
    activeStationIds,
    transferStationIds,
    walkingSpeedMps,
    label,
    usesRestrictedAccess,
  };
}

/**
 * Validates a generated route before display:
 * 1. Verifies every edge belongs to the verified pedestrian graph.
 * 2. Verifies spatial continuity between consecutive edges (no diagonal jumps).
 * 3. Checks every edge and stitched route segment against building, stadium,
 *    and restricted zone polygons.
 */
export function validateRoute(
  route: RouteResult,
  edges: Edge[],
  footprints: BuildingFootprint[] = []
): RouteValidationReport {
  if (route.status !== 'found') {
    return { valid: true, invalidEdgeIds: [], reasons: [] };
  }

  const edgeMap = new Map<string, Edge>(edges.map((e) => [e.id, e]));
  const invalidEdgeIds = new Set<string>();
  const reasons: string[] = [];

  // 1. Verify graph edge membership & node chain continuity
  if (route.activeEdgeIds.length === 0) {
    reasons.push('Route contains no pedestrian edges.');
  }

  let prevEndPoint: LatLngPoint | null = null;
  let currNode = route.from?.id ?? null;

  for (const edgeId of route.activeEdgeIds) {
    const edge = edgeMap.get(edgeId);
    if (!edge) {
      invalidEdgeIds.add(edgeId);
      reasons.push(`Edge "${edgeId}" is not in the verified pedestrian graph.`);
      continue;
    }

    if (currNode !== null) {
      let orderedPts = edge.points;
      if (edge.from === currNode) {
        currNode = edge.to;
      } else if (edge.to === currNode) {
        currNode = edge.from;
        orderedPts = [...edge.points].reverse();
      } else {
        invalidEdgeIds.add(edgeId);
        reasons.push(
          `Discontinuous edge "${edgeId}" (${edge.from} <-> ${edge.to}) after node "${currNode}".`
        );
        continue;
      }

      if (prevEndPoint && orderedPts.length > 0) {
        const gap = haversineMeters(prevEndPoint, orderedPts[0]);
        if (gap > 0.5) {
          invalidEdgeIds.add(edgeId);
          reasons.push(
            `Spatial discontinuity (${gap.toFixed(1)} m) entering edge "${edgeId}".`
          );
        }
      }
      if (orderedPts.length > 0) {
        prevEndPoint = orderedPts[orderedPts.length - 1];
      }
    }

    // 2. Check edge against solid building/stadium/restricted footprints
    for (const fp of footprints) {
      if (fp.kind === 'park') continue;
      if (polylineIntersectsPolygon(edge.points, fp.polygon)) {
        invalidEdgeIds.add(edgeId);
        reasons.push(`Edge "${edgeId}" intersects "${fp.name}" (${fp.osmId}).`);
      }
    }
  }

  // 3. Check stitched fullPathPoints against footprints (catches rendering jumps)
  if (route.fullPathPoints.length >= 2) {
    for (const fp of footprints) {
      if (fp.kind === 'park') continue;
      if (polylineIntersectsPolygon(route.fullPathPoints, fp.polygon)) {
        reasons.push(`Route path intersects "${fp.name}" (${fp.osmId}).`);
      }
    }
  }

  return {
    valid: invalidEdgeIds.size === 0 && reasons.length === 0,
    invalidEdgeIds: [...invalidEdgeIds],
    reasons,
  };
}

/**
 * Finds the primary optimal walking route and up to `maxAlternatives - 1`
 * genuinely distinct alternative walking routes using A* + Yen-style edge-penalty/spur search.
 */
export function findCampusRoutes(
  fromId: string,
  toId: string,
  stations: Station[],
  edges: Edge[],
  options: RouteFinderOptions = {}
): RouteResult[] {
  const walkingSpeedMps =
    options.walkingSpeedMps && options.walkingSpeedMps > 0
      ? options.walkingSpeedMps
      : WALKING_SPEED_MPS;
  const maxAlternatives = Math.max(1, options.maxAlternatives ?? 3);

  const stationMap = new Map<string, Station>(stations.map((s) => [s.id, s]));
  const fromStation = stationMap.get(fromId) ?? null;
  const toStation = stationMap.get(toId) ?? null;

  if (!fromStation || !toStation) {
    const missing = !fromStation && !toStation
      ? 'Start and destination locations were not found.'
      : !fromStation
        ? `Unknown start location "${fromId}".`
        : `Unknown destination "${toId}".`;
    return [
      {
        status: 'no-route',
        from: fromStation,
        to: toStation,
        totalMinutes: 0,
        totalDistanceMeters: 0,
        lineChanges: 0,
        steps: [],
        turnSteps: [],
        nodeSequence: [],
        fullPathPoints: [],
        activeEdgeIds: [],
        activeStationIds: [],
        transferStationIds: [],
        walkingSpeedMps,
        errorMessage: missing,
      },
    ];
  }

  if (fromId === toId) {
    return [
      {
        status: 'same-station',
        from: fromStation,
        to: toStation,
        totalMinutes: 0,
        totalDistanceMeters: 0,
        lineChanges: 0,
        steps: [],
        turnSteps: [],
        nodeSequence: [fromId],
        fullPathPoints: [[fromStation.accessLat ?? fromStation.lat, fromStation.accessLng ?? fromStation.lng]],
        activeEdgeIds: [],
        activeStationIds: [fromId],
        transferStationIds: [],
        walkingSpeedMps,
      },
    ];
  }

  if (fromStation.disconnected || toStation.disconnected) {
    const disconnectedName = fromStation.disconnected
      ? fromStation.shortName
      : toStation.shortName;
    return [
      {
        status: 'no-route',
        from: fromStation,
        to: toStation,
        totalMinutes: 0,
        totalDistanceMeters: 0,
        lineChanges: 0,
        steps: [],
        turnSteps: [],
        nodeSequence: [],
        fullPathPoints: [],
        activeEdgeIds: [],
        activeStationIds: [],
        transferStationIds: [],
        walkingSpeedMps,
        errorMessage: `${disconnectedName} lies outside the mapped internal pedestrian network.`,
      },
    ];
  }

  // Build coordinate & name lookup for stations, intersections, and inferred endpoints
  const nodeCoords = new Map<string, LatLngPoint>();
  const nodeNameMap = new Map<string, string>();

  for (const s of stations) {
    nodeCoords.set(s.id, [s.accessLat ?? s.lat, s.accessLng ?? s.lng]);
    nodeNameMap.set(s.id, s.shortName);
  }
  for (const ix of options.intersections ?? []) {
    nodeCoords.set(ix.id, [ix.lat, ix.lng]);
    nodeNameMap.set(ix.id, ix.name);
  }
  for (const e of edges) {
    if (!nodeCoords.has(e.from) && e.points.length > 0) {
      nodeCoords.set(e.from, e.points[0]);
      nodeNameMap.set(e.from, e.from);
    }
    if (!nodeCoords.has(e.to) && e.points.length > 0) {
      nodeCoords.set(e.to, e.points[e.points.length - 1]);
      nodeNameMap.set(e.to, e.to);
    }
  }

  const baseBlockedEdges = new Set(options.blockedEdgeIds ?? []);
  const footprints = options.footprints ?? [];
  const allowedRestrictedEdges = computeAllowedRestrictedEdges(
    fromId,
    toId,
    edges
  );

  // Pre-filter any edges that intersect solid building/stadium obstacles
  if (footprints.length > 0) {
    for (const edge of edges) {
      for (const fp of footprints) {
        if (fp.kind === 'park') continue;
        if (polylineIntersectsPolygon(edge.points, fp.polygon)) {
          baseBlockedEdges.add(edge.id);
          break;
        }
      }
    }
  }

  // Solve primary route and automatically recalculate if route validation rejects an edge
  let primary: { chain: Hop[]; cost: Cost } | null = null;
  let primaryResult: RouteResult | null = null;

  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = runAStarChain(
      fromId,
      toId,
      stations,
      edges,
      nodeCoords,
      baseBlockedEdges,
      allowedRestrictedEdges,
      new Set<string>()
    );
    if (!candidate) break;

    const built = buildRouteResultFromChain(
      candidate.chain,
      candidate.cost,
      fromStation,
      toStation,
      stationMap,
      nodeNameMap,
      walkingSpeedMps,
      'Fastest walk'
    );
    const report = validateRoute(built, edges, footprints);
    if (report.valid) {
      primary = candidate;
      primaryResult = built;
      break;
    }

    if (report.invalidEdgeIds.length === 0) break;
    for (const badId of report.invalidEdgeIds) {
      baseBlockedEdges.add(badId);
    }
  }

  if (!primary || !primaryResult) {
    return [
      {
        status: 'no-route',
        from: fromStation,
        to: toStation,
        totalMinutes: 0,
        totalDistanceMeters: 0,
        lineChanges: 0,
        steps: [],
        turnSteps: [],
        nodeSequence: [],
        fullPathPoints: [],
        activeEdgeIds: [],
        activeStationIds: [],
        transferStationIds: [],
        walkingSpeedMps,
        errorMessage: `No valid obstacle-free pedestrian pathway found between ${fromStation.shortName} and ${toStation.shortName}.`,
      },
    ];
  }

  if (maxAlternatives <= 1) {
    return [primaryResult];
  }

  // Generate genuinely distinct, validated alternative walking routes
  const results: RouteResult[] = [primaryResult];
  const seenSignatures = new Set<string>([
    primaryResult.activeEdgeIds.join('|'),
  ]);
  const candidatePool: Array<{
    chain: Hop[];
    cost: Cost;
    built: RouteResult;
  }> = [];

  const primaryEdges = primary.chain
    .map((h) => h.edge?.id)
    .filter((id): id is string => Boolean(id));

  for (const edgeIdToSkip of primaryEdges) {
    const blocked = new Set(baseBlockedEdges);
    blocked.add(edgeIdToSkip);
    const alt = runAStarChain(
      fromId,
      toId,
      stations,
      edges,
      nodeCoords,
      blocked,
      allowedRestrictedEdges,
      new Set<string>()
    );
    if (!alt) continue;
    // Keep only reasonable walking detours (within 1.75x or +200m of shortest path)
    if (alt.cost.mm > Math.max(primary.cost.mm * 1.75, primary.cost.mm + 200_000)) {
      continue;
    }
    const altEdgeIds = alt.chain
      .map((h) => h.edge?.id)
      .filter((id): id is string => Boolean(id));
    const sig = altEdgeIds.join('|');
    if (seenSignatures.has(sig)) continue;

    // Require meaningful route diversity (at least 20% non-overlapping edges)
    const primarySet = new Set(primaryEdges);
    const diffCount = altEdgeIds.filter((id) => !primarySet.has(id)).length;
    if (diffCount / Math.max(1, altEdgeIds.length) < 0.2) continue;

    const deltaMeters = Math.round((alt.cost.mm - primary.cost.mm) / 1000);
    const altLabel =
      deltaMeters <= 5
        ? 'Alternative path'
        : `Alternative (+${deltaMeters} m)`;

    const builtAlt = buildRouteResultFromChain(
      alt.chain,
      alt.cost,
      fromStation,
      toStation,
      stationMap,
      nodeNameMap,
      walkingSpeedMps,
      altLabel
    );

    const altReport = validateRoute(builtAlt, edges, footprints);
    if (!altReport.valid) continue;

    seenSignatures.add(sig);
    candidatePool.push({ chain: alt.chain, cost: alt.cost, built: builtAlt });
  }

  candidatePool.sort((a, b) =>
    a.cost.mm !== b.cost.mm ? a.cost.mm - b.cost.mm : a.cost.transfers - b.cost.transfers
  );

  for (const cand of candidatePool) {
    if (results.length >= maxAlternatives) break;
    const altEdgeIds = cand.built.activeEdgeIds;
    const prevSet = new Set(results[results.length - 1].activeEdgeIds);
    const diffCount = altEdgeIds.filter((id) => !prevSet.has(id)).length;
    if (diffCount === 0) continue;

    results.push(cand.built);
  }

  return results;
}

/**
 * Finds the single best walking route between two campus stations using A*
 * over `(node, line)` states. Preserves backward-compatible API.
 */
export function findBestCampusRoute(
  fromId: string,
  toId: string,
  stations: Station[],
  edges: Edge[],
  options: RouteFinderOptions = {}
): RouteResult {
  return findCampusRoutes(fromId, toId, stations, edges, {
    ...options,
    maxAlternatives: 1,
  })[0];
}
