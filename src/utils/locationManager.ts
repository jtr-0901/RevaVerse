import type {
  BuildingFootprint,
  Edge,
  IntersectionNode,
  LatLngPoint,
  LineId,
  Station,
  StationCategory,
} from '../types/campus';
import {
  haversineMeters,
  pointInPolygon,
  polylineIntersectsPolygon,
  rawPolylineDistanceMeters,
  walkingMinutesFromPoints,
} from './distance';

export const MANAGED_STATIONS_STORAGE_KEY = 'revaverse_managed_stations_v3';

export const VALID_CAMPUS_BOUNDS = {
  minLat: 13.1128,
  maxLat: 13.1182,
  minLng: 77.6327,
  maxLng: 77.6378,
};

export interface StationDraft {
  id?: string;
  name: string;
  shortName: string;
  subtitle: string;
  category: StationCategory;
  lat: string;
  lng: string;
  accessLat: string;
  accessLng: string;
  lines: LineId[];
  restricted: boolean;
  disconnected: boolean;
  highlightsText: string;
}

export interface StationValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function isWithinCampusBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= VALID_CAMPUS_BOUNDS.minLat &&
    lat <= VALID_CAMPUS_BOUNDS.maxLat &&
    lng >= VALID_CAMPUS_BOUNDS.minLng &&
    lng <= VALID_CAMPUS_BOUNDS.maxLng
  );
}

export function slugifyStationId(label: string, existingIds: Set<string>): string {
  const base = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'campus-spot';
  if (!existingIds.has(base)) return base;
  let idx = 2;
  while (existingIds.has(`${base}-${idx}`)) idx++;
  return `${base}-${idx}`;
}

export function findDuplicateStations(
  stations: Station[]
): Array<{ primary: Station; duplicate: Station; reason: string }> {
  const duplicates: Array<{ primary: Station; duplicate: Station; reason: string }> = [];
  for (let i = 0; i < stations.length; i++) {
    for (let j = i + 1; j < stations.length; j++) {
      const a = stations[i];
      const b = stations[j];
      const normA = a.shortName.trim().toLowerCase();
      const normB = b.shortName.trim().toLowerCase();
      const fullA = a.name.trim().toLowerCase();
      const fullB = b.name.trim().toLowerCase();

      if (normA === normB || fullA === fullB) {
        duplicates.push({
          primary: a,
          duplicate: b,
          reason: `Identical name "${b.shortName}"`,
        });
        continue;
      }

      const dist = haversineMeters([a.lat, a.lng], [b.lat, b.lng]);
      if (dist < 10 && a.category === b.category) {
        duplicates.push({
          primary: a,
          duplicate: b,
          reason: `Within ${dist.toFixed(1)} m of "${a.shortName}"`,
        });
      }
    }
  }
  return duplicates;
}

export function validateStationDraft(
  draft: StationDraft,
  existingStations: Station[],
  footprints: BuildingFootprint[],
  editingStationId?: string | null
): StationValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const name = draft.name.trim();
  const shortName = draft.shortName.trim();

  if (name.length < 2) {
    errors.push('Full location name must be at least 2 characters.');
  }
  if (shortName.length < 2) {
    errors.push('Short map label must be at least 2 characters.');
  }
  if (draft.lines.length === 0) {
    errors.push('Select at least one campus corridor line.');
  }

  const lat = Number(draft.lat);
  const lng = Number(draft.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    errors.push('Location latitude and longitude must be valid numbers.');
  } else if (!isWithinCampusBounds(lat, lng)) {
    errors.push(
      `Location coordinates must lie within REVA University campus bounds (${VALID_CAMPUS_BOUNDS.minLat}–${VALID_CAMPUS_BOUNDS.maxLat}°N, ${VALID_CAMPUS_BOUNDS.minLng}–${VALID_CAMPUS_BOUNDS.maxLng}°E).`
    );
  }

  const hasAccessInput =
    draft.accessLat.trim().length > 0 || draft.accessLng.trim().length > 0;
  const accessLat = hasAccessInput ? Number(draft.accessLat) : lat;
  const accessLng = hasAccessInput ? Number(draft.accessLng) : lng;

  if (!Number.isFinite(accessLat) || !Number.isFinite(accessLng)) {
    errors.push('Accessible entrance coordinates must be valid numbers.');
  } else {
    if (!isWithinCampusBounds(accessLat, accessLng)) {
      errors.push('Accessible entrance must lie inside REVA University campus bounds.');
    }

    const solidObstacles = footprints.filter((fp) => fp.kind !== 'park');
    for (const fp of solidObstacles) {
      if (pointInPolygon([accessLat, accessLng], fp.polygon)) {
        errors.push(
          `Accessible entrance cannot be placed inside "${fp.name}". Pick a walkway outside the building perimeter.`
        );
        break;
      }
    }
  }

  // Duplicate name / proximity check
  const normShort = shortName.toLowerCase();
  const normName = name.toLowerCase();
  for (const existing of existingStations) {
    if (editingStationId && existing.id === editingStationId) continue;
    if (
      existing.shortName.trim().toLowerCase() === normShort ||
      existing.name.trim().toLowerCase() === normName
    ) {
      errors.push(
        `A location named "${existing.shortName}" already exists. Edit or remove the duplicate instead.`
      );
      break;
    }
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const dist = haversineMeters([lat, lng], [existing.lat, existing.lng]);
      if (dist < 10) {
        warnings.push(
          `This pin is only ${dist.toFixed(1)} m from "${existing.shortName}". Verify it is not a duplicate.`
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function loadManagedStations(defaultStations: Station[]): Station[] {
  if (typeof window === 'undefined') return defaultStations;
  try {
    const raw = window.localStorage.getItem(MANAGED_STATIONS_STORAGE_KEY);
    if (!raw) return defaultStations;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return defaultStations;
    // Basic schema guard
    const valid = parsed.filter(
      (item): item is Station =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Station).id === 'string' &&
        typeof (item as Station).name === 'string' &&
        typeof (item as Station).shortName === 'string' &&
        typeof (item as Station).lat === 'number' &&
        typeof (item as Station).lng === 'number' &&
        Array.isArray((item as Station).lines)
    );
    return valid.length > 0 ? valid : defaultStations;
  } catch {
    return defaultStations;
  }
}

export function saveManagedStations(stations: Station[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      MANAGED_STATIONS_STORAGE_KEY,
      JSON.stringify(stations)
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearManagedStations(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(MANAGED_STATIONS_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Rebuilds the active pedestrian edge network whenever an admin adds, removes,
 * or relocates a station's accessible entrance, ensuring every dynamic connector
 * strictly avoids solid building polygons.
 */
export function buildDynamicCampusEdges(
  stations: Station[],
  baseStations: Station[],
  baseEdges: Edge[],
  intersections: IntersectionNode[],
  footprints: BuildingFootprint[]
): Edge[] {
  const stationMap = new Map<string, Station>(stations.map((s) => [s.id, s]));
  const baseStationMap = new Map<string, Station>(
    baseStations.map((s) => [s.id, s])
  );
  const solidObstacles = footprints.filter((fp) => fp.kind !== 'park');

  const nodeCoords = new Map<string, LatLngPoint>();
  for (const ix of intersections) {
    nodeCoords.set(ix.id, [ix.lat, ix.lng]);
  }
  for (const st of stations) {
    nodeCoords.set(st.id, [st.accessLat ?? st.lat, st.accessLng ?? st.lng]);
  }

  // Identify stations whose access point was added or relocated from base OSM defaults
  const relocatedIds = new Set<string>();
  const addedIds = new Set<string>();

  for (const st of stations) {
    const base = baseStationMap.get(st.id);
    if (!base) {
      if (!st.disconnected) addedIds.add(st.id);
      continue;
    }
    const currAccess: LatLngPoint = [st.accessLat ?? st.lat, st.accessLng ?? st.lng];
    const baseAccess: LatLngPoint = [
      base.accessLat ?? base.lat,
      base.accessLng ?? base.lng,
    ];
    if (haversineMeters(currAccess, baseAccess) > 0.5) {
      relocatedIds.add(st.id);
    }
  }

  // Keep verified base edges whose endpoints still exist and weren't relocated into invalid geometry
  const resultingEdges: Edge[] = [];
  for (const edge of baseEdges) {
    const fromValid = nodeCoords.has(edge.from);
    const toValid = nodeCoords.has(edge.to);
    if (!fromValid || !toValid) continue;

    if (!relocatedIds.has(edge.from) && !relocatedIds.has(edge.to)) {
      resultingEdges.push(edge);
      continue;
    }

    // Update endpoint if relocated station only shifted cleanly along an obstacle-free path
    const nextPts = [...edge.points];
    if (relocatedIds.has(edge.from)) {
      nextPts[0] = nodeCoords.get(edge.from)!;
    }
    if (relocatedIds.has(edge.to)) {
      nextPts[nextPts.length - 1] = nodeCoords.get(edge.to)!;
    }

    const hitsObstacle = solidObstacles.some((fp) =>
      polylineIntersectsPolygon(nextPts, fp.polygon)
    );
    if (!hitsObstacle) {
      const meters = rawPolylineDistanceMeters(nextPts);
      resultingEdges.push({
        ...edge,
        points: nextPts,
        distanceMeters: Math.round(meters),
        minutes: walkingMinutesFromPoints(nextPts),
      });
    }
  }

  // Connect newly added stations (or relocated stations that lost all valid edges)
  // to the nearest obstacle-free verified walkway node
  const anchorCandidates: Array<{ id: string; point: LatLngPoint; line: LineId }> = [
    ...intersections.map((ix) => ({
      id: ix.id,
      point: [ix.lat, ix.lng] as LatLngPoint,
      line: ix.lines[0] ?? ('green' as LineId),
    })),
    ...baseStations
      .filter((s) => !s.disconnected && !s.restricted && stationMap.has(s.id))
      .map((s) => ({
        id: s.id,
        point: [s.accessLat ?? s.lat, s.accessLng ?? s.lng] as LatLngPoint,
        line: s.lines[0] ?? ('green' as LineId),
      })),
  ];

  const stationsNeedingConnector = new Set<string>(addedIds);
  for (const relId of relocatedIds) {
    const hasEdge = resultingEdges.some(
      (e) => e.from === relId || e.to === relId
    );
    if (!hasEdge && !stationMap.get(relId)?.disconnected) {
      stationsNeedingConnector.add(relId);
    }
  }

  for (const stationId of stationsNeedingConnector) {
    const st = stationMap.get(stationId);
    if (!st || st.disconnected) continue;
    const accessPt: LatLngPoint = [st.accessLat ?? st.lat, st.accessLng ?? st.lng];

    const ranked = anchorCandidates
      .filter((cand) => cand.id !== stationId)
      .map((cand) => ({
        cand,
        dist: haversineMeters(accessPt, cand.point),
      }))
      .sort((a, b) => a.dist - b.dist);

    for (const item of ranked) {
      if (item.dist > 250) break;
      const seg: LatLngPoint[] = [accessPt, item.cand.point];
      const blocked = solidObstacles.some((fp) =>
        polylineIntersectsPolygon(seg, fp.polygon)
      );
      if (!blocked) {
        const meters = rawPolylineDistanceMeters(seg);
        resultingEdges.push({
          id: `custom-link-${st.id}`,
          from: st.id,
          to: item.cand.id,
          line: st.lines[0] ?? item.cand.line,
          points: seg,
          distanceMeters: Math.round(meters),
          minutes: walkingMinutesFromPoints(seg),
          roadName: `${st.shortName} Access Walkway`,
          pathType: 'connector',
          restricted: st.restricted,
        });
        break;
      }
    }
  }

  return resultingEdges;
}
