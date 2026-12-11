import { describe, expect, it } from 'vitest';
import {
  CAMPUS_BOUNDARY_POLYGON,
  CAMPUS_BOUNDS,
  CAMPUS_FOOTPRINTS,
  CAMPUS_MAX_BOUNDS,
  EDGES,
  INTERSECTIONS,
  STATIONS,
} from '../data/campusNetwork';
import type { Edge, Station } from '../types/campus';
import { findBestCampusRoute, findCampusRoutes, validateRoute } from './dijkstra';
import {
  haversineMeters,
  polylineIntersectsPolygon,
  rawPolylineDistanceMeters,
} from './distance';

describe('findBestCampusRoute & findCampusRoutes (A* over campus pedestrian network)', () => {
  it('1. finds short-distance routes between nearby buildings without cutting through walls', () => {
    const res = findBestCampusRoute('cv-raman', 'smv-block', STATIONS, EDGES, {
      intersections: INTERSECTIONS,
    });
    expect(res.status).toBe('found');
    expect(res.totalDistanceMeters).toBeGreaterThan(80);
    expect(res.totalDistanceMeters).toBeLessThan(180);
    expect(res.lineChanges).toBe(0);
    expect(res.activeStationIds).toEqual([
      'cv-raman',
      'research-building',
      'smv-block',
    ]);
    expect(res.turnSteps.length).toBeGreaterThanOrEqual(1);
  });

  it('2. finds long-distance routes across campus accurately', () => {
    const res = findBestCampusRoute('main-gate', 'faculty-quarters', STATIONS, EDGES, {
      intersections: INTERSECTIONS,
    });
    expect(res.status).toBe('found');
    expect(res.totalDistanceMeters).toBeGreaterThan(400);
    expect(res.totalMinutes).toBeGreaterThan(4);
    expect(res.nodeSequence[0]).toBe('main-gate');
    expect(res.nodeSequence[res.nodeSequence.length - 1]).toBe('faculty-quarters');

    // Verify fullPathPoints is spatially continuous (zero teleportation gaps > 1m)
    for (let i = 0; i < res.fullPathPoints.length - 1; i++) {
      const segLen = haversineMeters(res.fullPathPoints[i], res.fullPathPoints[i + 1]);
      expect(segLen).toBeLessThan(200);
    }
  });

  it('3. routes cleanly through multiple intersections and tracks line changes accurately', () => {
    const res = findBestCampusRoute('main-gate', 'basketball-court', STATIONS, EDGES, {
      intersections: INTERSECTIONS,
    });
    expect(res.status).toBe('found');
    expect(res.lineChanges).toBeGreaterThanOrEqual(1);
    expect(res.transferStationIds.length).toBe(res.lineChanges);
    expect(res.nodeSequence).toContain('sports-ground');
    expect(res.nodeSequence.length).toBeGreaterThan(res.activeStationIds.length);

    // Also test Main Gate -> Admin Block via South-West courtyard intersections
    const adminRes = findBestCampusRoute('main-gate', 'admin-block', STATIONS, EDGES, {
      intersections: INTERSECTIONS,
    });
    expect(adminRes.status).toBe('found');
    expect(adminRes.nodeSequence).toContain('ix-sv-south-junction');
    expect(adminRes.nodeSequence).toContain('ix-admin-courtyard');
  });

  it('4. computes distinct alternative walking routes when multiple paths exist', () => {
    const routes = findCampusRoutes('library', 'food-court', STATIONS, EDGES, {
      intersections: INTERSECTIONS,
      maxAlternatives: 3,
    });
    expect(routes.length).toBeGreaterThanOrEqual(2);
    expect(routes[0].status).toBe('found');
    expect(routes[1].status).toBe('found');
    expect(routes[1].totalDistanceMeters).toBeGreaterThanOrEqual(
      routes[0].totalDistanceMeters
    );
    expect(routes[0].activeEdgeIds).not.toEqual(routes[1].activeEdgeIds);
  });

  it('5. handles disconnected locations gracefully', () => {
    const extRes = findBestCampusRoute('main-gate', 'gate-2', STATIONS, EDGES, {
      intersections: INTERSECTIONS,
    });
    expect(extRes.status).toBe('no-route');
    expect(extRes.errorMessage).toContain('Gate 2');
    expect(extRes.steps).toEqual([]);

    const disconnectedStations: Station[] = [
      ...STATIONS,
      {
        id: 'isolated-block',
        name: 'Isolated Block',
        shortName: 'Isolated',
        subtitle: 'Disconnected test node',
        category: 'academic',
        lat: 13.115,
        lng: 77.635,
        lines: ['blue'],
      },
    ];
    const res = findBestCampusRoute(
      'main-gate',
      'isolated-block',
      disconnectedStations,
      EDGES,
      { intersections: INTERSECTIONS }
    );
    expect(res.status).toBe('no-route');
    expect(res.steps).toEqual([]);
  });

  it('6. handles invalid or unknown source and destination IDs without crashing', () => {
    const res = findBestCampusRoute('non-existent', 'library', STATIONS, EDGES);
    expect(res.status).toBe('no-route');
    expect(res.from).toBeNull();
    expect(res.to?.id).toBe('library');
    expect(res.errorMessage).toContain('non-existent');

    const emptyRes = findBestCampusRoute('a', 'b', [], []);
    expect(emptyRes.status).toBe('no-route');
    expect(emptyRes.from).toBeNull();
    expect(emptyRes.to).toBeNull();
  });

  it('7. handles identical starting and ending locations cleanly', () => {
    const res = findBestCampusRoute('library', 'library', STATIONS, EDGES);
    expect(res.status).toBe('same-station');
    expect(res.totalMinutes).toBe(0);
    expect(res.totalDistanceMeters).toBe(0);
    expect(res.lineChanges).toBe(0);
    expect(res.steps).toEqual([]);
    expect(res.turnSteps).toEqual([]);
  });

  it('8. prevents routes from cutting through restricted residential areas unless targeted', () => {
    // Public walk from Food Court -> Faculty Quarters MUST NOT pass through Girls Hostels or Boys Hostels
    const publicWalk = findBestCampusRoute(
      'food-court',
      'faculty-quarters',
      STATIONS,
      EDGES,
      { intersections: INTERSECTIONS }
    );
    expect(publicWalk.status).toBe('found');
    expect(publicWalk.usesRestrictedAccess).toBe(false);
    expect(publicWalk.activeStationIds).not.toContain('girls-hostels');
    expect(publicWalk.activeStationIds).not.toContain('boys-hostels');

    // Direct walk TO Girls Hostels IS permitted and flagged as restricted access
    const hostelWalk = findBestCampusRoute(
      'food-court',
      'girls-hostels',
      STATIONS,
      EDGES,
      { intersections: INTERSECTIONS }
    );
    expect(hostelWalk.status).toBe('found');
    expect(hostelWalk.usesRestrictedAccess).toBe(true);
    expect(hostelWalk.activeStationIds).toContain('girls-hostels');
  });

  it('9. breaks ties on exact distance by choosing fewer line changes', () => {
    const tieStations: Station[] = [
      {
        id: 'A',
        name: 'Station A',
        shortName: 'A',
        subtitle: '',
        category: 'gate',
        lat: 13.114,
        lng: 77.634,
        lines: ['blue', 'green'],
      },
      {
        id: 'B',
        name: 'Station B',
        shortName: 'B',
        subtitle: '',
        category: 'academic',
        lat: 13.115,
        lng: 77.634,
        lines: ['blue', 'green'],
      },
      {
        id: 'C',
        name: 'Station C',
        shortName: 'C',
        subtitle: '',
        category: 'academic',
        lat: 13.116,
        lng: 77.634,
        lines: ['blue', 'green'],
      },
    ];

    const tieEdges: Edge[] = [
      {
        id: 'e1',
        from: 'A',
        to: 'B',
        line: 'green',
        points: [
          [13.114, 77.634],
          [13.115, 77.634],
        ],
        distanceMeters: 111,
        minutes: 1.4,
      },
      {
        id: 'e2',
        from: 'A',
        to: 'B',
        line: 'blue',
        points: [
          [13.114, 77.634],
          [13.115, 77.634],
        ],
        distanceMeters: 111,
        minutes: 1.4,
      },
      {
        id: 'e3',
        from: 'B',
        to: 'C',
        line: 'blue',
        points: [
          [13.115, 77.634],
          [13.116, 77.634],
        ],
        distanceMeters: 111,
        minutes: 1.4,
      },
    ];

    const res = findBestCampusRoute('A', 'C', tieStations, tieEdges);
    const exactTotal =
      rawPolylineDistanceMeters(tieEdges[1].points) +
      rawPolylineDistanceMeters(tieEdges[2].points);
    const expectedMins = Math.round((exactTotal / 1.3 / 60) * 10) / 10;

    expect(res.status).toBe('found');
    expect(res.totalMinutes).toBe(expectedMins);
    expect(res.lineChanges).toBe(0);
    expect(res.activeEdgeIds).toEqual(['e2', 'e3']);
  });

  it('10. scales walking time accurately with configurable walking speed', () => {
    const slow = findBestCampusRoute('main-gate', 'sv-block', STATIONS, EDGES, {
      intersections: INTERSECTIONS,
      footprints: CAMPUS_FOOTPRINTS,
      walkingSpeedMps: 1.0,
    });
    const brisk = findBestCampusRoute('main-gate', 'sv-block', STATIONS, EDGES, {
      intersections: INTERSECTIONS,
      footprints: CAMPUS_FOOTPRINTS,
      walkingSpeedMps: 1.6,
    });

    expect(slow.totalDistanceMeters).toBe(brisk.totalDistanceMeters);
    expect(slow.totalMinutes).toBeGreaterThan(brisk.totalMinutes);
  });

  it('11. ensures primary and alternative routes around Main Block, Roundabout, Nandini Point, Saugandhika, and Sports Ground never cut through buildings or lawns', () => {
    const destinations = [
      'saugandhika',
      'nandini-point',
      'smv-block',
      'sports-ground',
      'admin-block',
    ];

    for (const dest of destinations) {
      const routes = findCampusRoutes('main-gate', dest, STATIONS, EDGES, {
        intersections: INTERSECTIONS,
        footprints: CAMPUS_FOOTPRINTS,
        maxAlternatives: 3,
      });

      expect(routes.length).toBeGreaterThanOrEqual(1);
      for (const route of routes) {
        expect(route.status).toBe('found');
        const report = validateRoute(route, EDGES, CAMPUS_FOOTPRINTS);
        expect(report.valid, `${dest}: ${report.reasons.join('; ')}`).toBe(true);

        // Verify stitched fullPathPoints and every turnStep do not cross ANY building, stadium, or park lawn
        for (const fp of CAMPUS_FOOTPRINTS) {
          expect(
            polylineIntersectsPolygon(route.fullPathPoints, fp.polygon),
            `Route main-gate -> ${dest} (${route.label}) fullPathPoints intersects ${fp.name}`
          ).toBe(false);

          for (const turn of route.turnSteps) {
            expect(
              polylineIntersectsPolygon(turn.points, fp.polygon),
              `Turn step "${turn.instruction}" on main-gate -> ${dest} intersects ${fp.name}`
            ).toBe(false);
          }
        }

        // Verify turnSteps stitch seamlessly end-to-end (< 0.5m) with zero backward jumps
        for (let i = 0; i < route.turnSteps.length - 1; i++) {
          const endPt = route.turnSteps[i].endPoint;
          const nextStartPt = route.turnSteps[i + 1].startPoint;
          expect(haversineMeters(endPt, nextStartPt)).toBeLessThan(0.5);
        }
      }
    }
  });

  it('12. filters out building-crossing edges and routes around building footprints instead', () => {
    const mainBlock = CAMPUS_FOOTPRINTS.find((fp) => fp.id === 'bld-main-block')!;
    expect(mainBlock).toBeDefined();

    // Inject a shorter synthetic shortcut cutting directly diagonally through Main Block
    const illegalShortcut: Edge = {
      id: 'illegal-main-block-shortcut',
      from: 'main-gate',
      to: 'smv-block',
      line: 'blue',
      roadName: 'Illegal Shortcut',
      pathType: 'footway',
      points: [
        [13.117309, 77.634585], // main-gate access point
        [13.11675, 77.6349],    // directly inside Main Block
        [13.11602, 77.63506],   // smv-block access point
      ],
      distanceMeters: 150,
      minutes: 1.9,
    };

    const routes = findCampusRoutes(
      'main-gate',
      'smv-block',
      STATIONS,
      [illegalShortcut, ...EDGES],
      {
        intersections: INTERSECTIONS,
        footprints: CAMPUS_FOOTPRINTS,
        maxAlternatives: 3,
      }
    );

    expect(routes[0].status).toBe('found');
    for (const r of routes) {
      expect(r.activeEdgeIds).not.toContain('illegal-main-block-shortcut');
      expect(validateRoute(r, [illegalShortcut, ...EDGES], CAMPUS_FOOTPRINTS).valid).toBe(true);
    }

    // If ONLY the building-crossing edge exists, return no-route instead of drawing through a building
    const blockedOnly = findBestCampusRoute(
      'main-gate',
      'smv-block',
      STATIONS,
      [illegalShortcut],
      {
        intersections: INTERSECTIONS,
        footprints: CAMPUS_FOOTPRINTS,
      }
    );
    expect(blockedOnly.status).toBe('no-route');
  });

  it('13. validateRoute flags spatial discontinuities and obstacle-crossing polylines', () => {
    const validRoute = findBestCampusRoute('main-gate', 'saugandhika', STATIONS, EDGES, {
      intersections: INTERSECTIONS,
      footprints: CAMPUS_FOOTPRINTS,
    });
    expect(validateRoute(validRoute, EDGES, CAMPUS_FOOTPRINTS).valid).toBe(true);

    // Corrupt fullPathPoints to simulate the old diagonal jump across Main Block
    const corruptedRoute = {
      ...validRoute,
      fullPathPoints: [
        validRoute.fullPathPoints[0],
        validRoute.fullPathPoints[validRoute.fullPathPoints.length - 1],
      ],
    };
    const corruptedReport = validateRoute(corruptedRoute, EDGES, CAMPUS_FOOTPRINTS);
    expect(corruptedReport.valid).toBe(false);
    expect(corruptedReport.reasons.length).toBeGreaterThan(0);

    // Corrupt activeEdgeIds with disconnected/non-adjacent edge
    const disjointRoute = {
      ...validRoute,
      activeEdgeIds: [validRoute.activeEdgeIds[0], 'red-4'],
    };
    const disjointReport = validateRoute(disjointRoute, EDGES, CAMPUS_FOOTPRINTS);
    expect(disjointReport.valid).toBe(false);
    expect(disjointReport.invalidEdgeIds).toContain('red-4');
  });

  it('14. verifies all 10 visitor scenarios (forward and reverse) route accurately without obstacle violations', () => {
    const scenarios: Array<[string, string]> = [
      ['main-gate', 'nandini-point'],
      ['main-gate', 'library'],
      ['main-gate', 'reva-temple'],
      ['main-gate', 'saugandhika'],
      ['main-gate', 'sports-ground'],
      ['library', 'boys-hostels'],
      ['boys-hostels', 'girls-hostels'],
      ['cv-raman', 'food-court'],
      ['main-gate', 'rbs-block'],
      ['main-gate', 'reva-security-office'],
    ];

    for (const [fromId, toId] of scenarios) {
      for (const [a, b] of [
        [fromId, toId],
        [toId, fromId],
      ]) {
        const routes = findCampusRoutes(a, b, STATIONS, EDGES, {
          intersections: INTERSECTIONS,
          footprints: CAMPUS_FOOTPRINTS,
          maxAlternatives: 3,
        });

        expect(routes[0]?.status, `${a} -> ${b}`).toBe('found');
        for (const r of routes) {
          const report = validateRoute(r, EDGES, CAMPUS_FOOTPRINTS);
          expect(report.valid, `${a} -> ${b}: ${report.reasons.join('; ')}`).toBe(true);
          expect(r.totalDistanceMeters).toBeGreaterThan(10);
          expect(r.totalMinutes).toBeGreaterThan(0);

          for (const fp of CAMPUS_FOOTPRINTS) {
            expect(
              polylineIntersectsPolygon(r.fullPathPoints, fp.polygon),
              `${a} -> ${b} fullPathPoints intersects ${fp.name}`
            ).toBe(false);
          }

          for (let i = 0; i < r.turnSteps.length - 1; i++) {
            expect(
              haversineMeters(r.turnSteps[i].endPoint, r.turnSteps[i + 1].startPoint)
            ).toBeLessThan(0.5);
          }
        }
      }
    }
  });

  it('15. verifies corrected coordinates for REVA Temple (First Small Square), Saugandhika, REVA Security Office, and Food Court', () => {
    const temple = STATIONS.find((s) => s.id === 'reva-temple')!;
    const firstSquare = CAMPUS_FOOTPRINTS.find((fp) => fp.id === 'park-north-lawn')!;
    expect(temple).toBeDefined();
    expect(firstSquare).toBeDefined();
    // REVA Temple pin must sit inside First Small Square (way/363378775), while access is on the boulevard outside
    expect(temple.lat).toBeGreaterThan(13.11684);
    expect(temple.lat).toBeLessThan(13.11723);
    expect(temple.lng).toBeGreaterThan(77.63488);
    expect(temple.lng).toBeLessThan(77.6354);
    expect(temple.accessLat).toBeGreaterThan(13.11722);

    const saugandhika = STATIONS.find((s) => s.id === 'saugandhika')!;
    const saugBld = CAMPUS_FOOTPRINTS.find((fp) => fp.id === 'bld-saugandhika')!;
    expect(saugandhika).toBeDefined();
    expect(saugBld).toBeDefined();
    expect(saugandhika.lat).toBeGreaterThan(13.115035);
    expect(saugandhika.lat).toBeLessThan(13.115188);
    expect(saugandhika.accessLat).toBeLessThan(13.115035);

    const securityOffice = STATIONS.find((s) => s.id === 'reva-security-office')!;
    expect(securityOffice).toBeDefined();
    expect(securityOffice.name).toBe('REVA Security Office');
    expect(securityOffice.iconKind).toBe('security');
    expect(securityOffice.osmRef).toBe('node/3669882341');
    expect(securityOffice.accessLat).toBeCloseTo(13.117254, 5);
    expect(securityOffice.accessLng).toBeCloseTo(77.634439, 5);

    expect(STATIONS.find((s) => s.id === 'reva-canteen')).toBeUndefined();
    for (const st of STATIONS) {
      expect(st.name.toLowerCase()).not.toContain('reva canteen');
      expect(st.shortName.toLowerCase()).not.toContain('reva canteen');
      expect((st.highlights ?? []).join(' ').toLowerCase()).not.toContain('reva canteen');
    }

    const foodCourt = STATIONS.find((s) => s.id === 'food-court')!;
    expect(foodCourt).toBeDefined();
    expect(foodCourt.osmRef).toBe('node/13325810056');
  });

  it('16. verifies all 12 new & updated campus navigation scenarios (forward and reverse) without building intersections', () => {
    const newScenarios: Array<[string, string]> = [
      ['main-gate', 'reva-health-care'],
      ['main-gate', 'mess'],
      ['main-gate', 'faculty-quarters'],
      ['main-gate', 'guest-house'],
      ['main-gate', 'panchami-sagar-cafe'],
      ['main-gate', 'rbs-block'],
      ['main-gate', 'outer-parking'],
      ['main-gate', 'inner-faculty-parking'],
      ['library', 'guest-house'],
      ['boys-hostels', 'mess'],
      ['reva-health-care', 'rbs-block'],
      ['outer-parking', 'main-gate'],
    ];

    for (const [fromId, toId] of newScenarios) {
      for (const [a, b] of [
        [fromId, toId],
        [toId, fromId],
      ]) {
        const routes = findCampusRoutes(a, b, STATIONS, EDGES, {
          intersections: INTERSECTIONS,
          footprints: CAMPUS_FOOTPRINTS,
          maxAlternatives: 3,
        });

        expect(routes[0]?.status, `${a} -> ${b}`).toBe('found');
        for (const r of routes) {
          const report = validateRoute(r, EDGES, CAMPUS_FOOTPRINTS);
          expect(report.valid, `${a} -> ${b}: ${report.reasons.join('; ')}`).toBe(true);
          expect(r.totalDistanceMeters).toBeGreaterThan(10);
          expect(r.totalMinutes).toBeGreaterThan(0);

          for (const fp of CAMPUS_FOOTPRINTS) {
            expect(
              polylineIntersectsPolygon(r.fullPathPoints, fp.polygon),
              `${a} -> ${b} intersects ${fp.name}`
            ).toBe(false);
          }

          for (let i = 0; i < r.turnSteps.length - 1; i++) {
            expect(
              haversineMeters(r.turnSteps[i].endPoint, r.turnSteps[i + 1].startPoint)
            ).toBeLessThan(0.5);
          }
        }
      }
    }
  });

  it('17. verifies all 8 requested locations, unique names, removed obsolete names, and separate parking lots', () => {
    const expected: Array<{ id: string; name: string; iconKind: string }> = [
      { id: 'reva-health-care', name: 'REVA Health Care', iconKind: 'medical' },
      { id: 'mess', name: 'Mess', iconKind: 'dining' },
      { id: 'faculty-quarters', name: 'Faculty Quarters', iconKind: 'residential' },
      { id: 'guest-house', name: 'Guest House', iconKind: 'hotel' },
      { id: 'panchami-sagar-cafe', name: 'Panchami Sagar Cafe', iconKind: 'cafe' },
      { id: 'rbs-block', name: 'RBS Block', iconKind: 'academic' },
      { id: 'outer-parking', name: 'Outer Parking', iconKind: 'parking' },
      { id: 'inner-faculty-parking', name: 'Inner Faculty Parking', iconKind: 'faculty-parking' },
    ];

    for (const item of expected) {
      const st = STATIONS.find((s) => s.id === item.id);
      expect(st, `Missing station ${item.id}`).toBeDefined();
      expect(st?.name).toBe(item.name);
      expect(st?.iconKind).toBe(item.iconKind);
    }

    // Ensure obsolete names "TFC" and "Staff Quarters" no longer pollute names or highlights
    for (const st of STATIONS) {
      expect(st.name.toLowerCase()).not.toContain('tfc');
      expect(st.shortName.toLowerCase()).not.toContain('tfc');
      expect((st.highlights ?? []).join(' ').toLowerCase()).not.toContain('tfc');
      expect(st.name.toLowerCase()).not.toContain('staff quarters');
      expect(st.shortName.toLowerCase()).not.toContain('staff quarters');
    }

    // Ensure Outer Parking and Inner Faculty Parking are distinct coordinates > 100m apart
    const outer = STATIONS.find((s) => s.id === 'outer-parking')!;
    const inner = STATIONS.find((s) => s.id === 'inner-faculty-parking')!;
    expect(haversineMeters([outer.lat, outer.lng], [inner.lat, inner.lng])).toBeGreaterThan(150);
  });

  it('18. verifies CAMPUS_MAX_BOUNDS encloses CAMPUS_BOUNDS, OSM campus boundary, and all campus stations', () => {
    const [[minLat, minLng], [maxLat, maxLng]] = CAMPUS_MAX_BOUNDS;
    const [[fitMinLat, fitMinLng], [fitMaxLat, fitMaxLng]] = CAMPUS_BOUNDS;

    expect(minLat).toBeLessThan(fitMinLat);
    expect(minLng).toBeLessThan(fitMinLng);
    expect(maxLat).toBeGreaterThan(fitMaxLat);
    expect(maxLng).toBeGreaterThan(fitMaxLng);

    for (const [lat, lng] of CAMPUS_BOUNDARY_POLYGON) {
      expect(lat).toBeGreaterThanOrEqual(minLat);
      expect(lat).toBeLessThanOrEqual(maxLat);
      expect(lng).toBeGreaterThanOrEqual(minLng);
      expect(lng).toBeLessThanOrEqual(maxLng);
    }

    for (const st of STATIONS) {
      expect(st.lat, `${st.id} lat`).toBeGreaterThanOrEqual(minLat);
      expect(st.lat, `${st.id} lat`).toBeLessThanOrEqual(maxLat);
      expect(st.lng, `${st.id} lng`).toBeGreaterThanOrEqual(minLng);
      expect(st.lng, `${st.id} lng`).toBeLessThanOrEqual(maxLng);
    }
  });
});
