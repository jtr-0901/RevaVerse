import { describe, expect, it } from 'vitest';
import {
  CAMPUS_FOOTPRINTS,
  EDGES,
  INTERSECTIONS,
  STATIONS,
} from '../data/campusNetwork';
import {
  WALKING_SPEED_MPS,
  haversineMeters,
  polylineDistanceMeters,
  polylineIntersectsPolygon,
  walkingMinutesFromPoints,
} from './distance';

describe('Geographic distance, OSM geometry alignment & building clearance', () => {
  it('computes polyline distance and minutes at 1.3 m/s', () => {
    const pts: [number, number][] = [
      [13.114, 77.635],
      [13.115, 77.635],
    ];
    const meters = polylineDistanceMeters(pts);
    expect(meters).toBeGreaterThan(105);
    expect(meters).toBeLessThan(118);

    const mins = walkingMinutesFromPoints(pts, WALKING_SPEED_MPS);
    const expected = Math.round((meters / 1.3 / 60) * 10) / 10;
    expect(mins).toBe(expected);
  });

  it('uses valid lat/lng coordinates inside REVA University for all stations, intersections, and edges', () => {
    for (const s of STATIONS) {
      expect(s.lat).toBeGreaterThan(13.113);
      expect(s.lat).toBeLessThan(13.119);
      expect(s.lng).toBeGreaterThan(77.633);
      expect(s.lng).toBeLessThan(77.638);
    }

    for (const ix of INTERSECTIONS) {
      expect(ix.lat).toBeGreaterThan(13.113);
      expect(ix.lat).toBeLessThan(13.119);
      expect(ix.lng).toBeGreaterThan(77.633);
      expect(ix.lng).toBeLessThan(77.638);
    }

    for (const e of EDGES) {
      expect(e.points.length).toBeGreaterThanOrEqual(2);
      expect(e.distanceMeters).toBeGreaterThan(0);
      expect(e.minutes).toBeGreaterThan(0);
    }
  });

  it('ensures every edge endpoint aligns cleanly with its station access point or intersection node', () => {
    const nodeCoords = new Map<string, [number, number]>();
    for (const s of STATIONS) {
      nodeCoords.set(s.id, [s.accessLat ?? s.lat, s.accessLng ?? s.lng]);
    }
    for (const ix of INTERSECTIONS) {
      nodeCoords.set(ix.id, [ix.lat, ix.lng]);
    }

    for (const e of EDGES) {
      const fromCoord = nodeCoords.get(e.from);
      const toCoord = nodeCoords.get(e.to);
      expect(fromCoord, `Missing from node ${e.from} on edge ${e.id}`).toBeDefined();
      expect(toCoord, `Missing to node ${e.to} on edge ${e.id}`).toBeDefined();

      const startGap = haversineMeters(e.points[0], fromCoord!);
      const endGap = haversineMeters(e.points[e.points.length - 1], toCoord!);
      expect(startGap, `Start gap on ${e.id}`).toBeLessThan(0.5);
      expect(endGap, `End gap on ${e.id}`).toBeLessThan(0.5);
    }
  });

  it('guarantees zero walkable edges pass through any OSM building, stadium, restricted polygon, or campus lawn', () => {
    expect(CAMPUS_FOOTPRINTS.some((fp) => fp.id === 'park-north-lawn')).toBe(true);

    for (const e of EDGES) {
      for (const fp of CAMPUS_FOOTPRINTS) {
        const hits = polylineIntersectsPolygon(e.points, fp.polygon);
        expect(
          hits,
          `Edge ${e.id} (${e.from} -> ${e.to}) intersects ${fp.name} (${fp.osmId})`
        ).toBe(false);
      }
    }
  });
});
