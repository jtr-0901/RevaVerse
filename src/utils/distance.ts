import type { LatLngPoint, PathType, WalkingSpeedPreset } from '../types/campus';

export const WALKING_SPEED_MPS = 1.3;
const EARTH_RADIUS_M = 6371000;

export const WALKING_SPEED_PRESETS: Record<
  WalkingSpeedPreset,
  { label: string; mps: number; description: string }
> = {
  slow: { label: 'Leisurely', mps: 1.0, description: '1.0 m/s' },
  normal: { label: 'Normal', mps: 1.3, description: '1.3 m/s' },
  brisk: { label: 'Brisk', mps: 1.6, description: '1.6 m/s' },
};

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Computes great-circle distance in metres between two [lat, lng] coordinates
 * using the Haversine formula.
 */
export function haversineMeters(a: LatLngPoint, b: LatLngPoint): number {
  const dLat = toRadians(b[0] - a[0]);
  const dLng = toRadians(b[1] - a[1]);
  const lat1 = toRadians(a[0]);
  const lat2 = toRadians(b[0]);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Unrounded polyline length in metres for accurate additive graph weights.
 */
export function rawPolylineDistanceMeters(points: LatLngPoint[]): number {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    total += haversineMeters(points[i], points[i + 1]);
  }
  return total;
}

/**
 * Sums the segment lengths along a polyline of [lat, lng] points in metres (rounded).
 */
export function polylineDistanceMeters(points: LatLngPoint[]): number {
  return Math.round(rawPolylineDistanceMeters(points));
}

/**
 * Computes unrounded walking minutes from distance in metres and speed in m/s.
 */
export function exactWalkingMinutes(
  distanceMeters: number,
  speedMps = WALKING_SPEED_MPS
): number {
  const safeSpeed = speedMps > 0 ? speedMps : WALKING_SPEED_MPS;
  return distanceMeters / safeSpeed / 60;
}

/**
 * Converts a polyline of [lat, lng] points to walking minutes at given speed (1 decimal).
 */
export function walkingMinutesFromPoints(
  points: LatLngPoint[],
  speedMps = WALKING_SPEED_MPS
): number {
  const meters = polylineDistanceMeters(points);
  const minutes = exactWalkingMinutes(meters, speedMps);
  return Math.round(minutes * 10) / 10;
}

/**
 * Computes initial compass bearing (0..360 deg, 0 = North, 90 = East) from point A to B.
 */
export function bearingDegrees(a: LatLngPoint, b: LatLngPoint): number {
  const lat1 = toRadians(a[0]);
  const lat2 = toRadians(b[0]);
  const dLng = toRadians(b[1] - a[1]);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const deg = (toDegrees(Math.atan2(y, x)) + 360) % 360;
  return deg;
}

export function compassDirection(bearingDeg: number): string {
  const dirs = [
    'north',
    'northeast',
    'east',
    'southeast',
    'south',
    'southwest',
    'west',
    'northwest',
  ];
  const idx = Math.round(((bearingDeg % 360) / 45)) % 8;
  return dirs[idx];
}

export function formatTurnAction(
  prevBearing: number | null,
  nextBearing: number,
  roadName: string,
  pathType: PathType = 'service'
): string {
  const viaPhrase =
    pathType === 'steps'
      ? `via steps on ${roadName}`
      : pathType === 'footway'
        ? `along ${roadName}`
        : `along ${roadName}`;

  if (prevBearing === null) {
    return `Head ${compassDirection(nextBearing)} ${viaPhrase}`;
  }

  // Signed angle delta in [-180, 180]
  const delta = ((nextBearing - prevBearing + 540) % 360) - 180;
  const absDelta = Math.abs(delta);

  if (absDelta < 25) {
    return `Continue straight ${viaPhrase}`;
  }
  if (absDelta < 60) {
    return delta > 0
      ? `Bear right ${viaPhrase}`
      : `Bear left ${viaPhrase}`;
  }
  if (absDelta < 135) {
    return delta > 0
      ? `Turn right onto ${roadName}`
      : `Turn left onto ${roadName}`;
  }
  return `Make a sharp turn onto ${roadName}`;
}

/**
 * Point-in-polygon check (ray casting) in [lat, lng] coordinates.
 */
export function pointInPolygon(pt: LatLngPoint, polygon: LatLngPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];
    const intersect =
      yi > pt[1] !== yj > pt[1] &&
      pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-18) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function orientation(p: LatLngPoint, q: LatLngPoint, r: LatLngPoint): number {
  const val = (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]);
  if (Math.abs(val) < 1e-12) return 0;
  return val > 0 ? 1 : 2;
}

function onSegment(p: LatLngPoint, q: LatLngPoint, r: LatLngPoint): boolean {
  return (
    q[0] <= Math.max(p[0], r[0]) + 1e-12 &&
    q[0] >= Math.min(p[0], r[0]) - 1e-12 &&
    q[1] <= Math.max(p[1], r[1]) + 1e-12 &&
    q[1] >= Math.min(p[1], r[1]) - 1e-12
  );
}

/**
 * Checks whether segment AB properly intersects segment CD (strictly interior or crossing).
 */
export function segmentsIntersect(
  a: LatLngPoint,
  b: LatLngPoint,
  c: LatLngPoint,
  d: LatLngPoint
): boolean {
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);

  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(a, c, b)) return true;
  if (o2 === 0 && onSegment(a, d, b)) return true;
  if (o3 === 0 && onSegment(c, a, d)) return true;
  if (o4 === 0 && onSegment(c, b, d)) return true;
  return false;
}

/**
 * Checks whether any segment of a polyline crosses into or through a polygon.
 */
export function polylineIntersectsPolygon(
  points: LatLngPoint[],
  polygon: LatLngPoint[]
): boolean {
  if (points.length < 2 || polygon.length < 3) return false;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const mid: LatLngPoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pointInPolygon(mid, polygon) || pointInPolygon(a, polygon) || pointInPolygon(b, polygon)) {
      return true;
    }
    for (let k = 0; k < polygon.length - 1; k++) {
      if (segmentsIntersect(a, b, polygon[k], polygon[k + 1])) {
        return true;
      }
    }
  }
  return false;
}
