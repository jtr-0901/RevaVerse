import { describe, expect, it } from 'vitest';
import {
  CAMPUS_FOOTPRINTS,
  EDGES,
  INTERSECTIONS,
  STATIONS,
} from '../data/campusNetwork';
import type { Station } from '../types/campus';
import { findBestCampusRoute, validateRoute } from './dijkstra';
import {
  type StationDraft,
  buildDynamicCampusEdges,
  findDuplicateStations,
  validateStationDraft,
} from './locationManager';

describe('Location Manager validation, deduplication & dynamic pedestrian linking', () => {
  it('confirms the default campus dataset has zero duplicate stations', () => {
    const dups = findDuplicateStations(STATIONS);
    expect(dups).toEqual([]);
  });

  it('rejects entrances placed inside solid buildings, out-of-bounds pins, and duplicate names', () => {
    const insideMainBlockDraft: StationDraft = {
      name: 'New North Lab',
      shortName: 'North Lab',
      subtitle: 'Test Facility',
      category: 'academic',
      lat: '13.116750',
      lng: '77.634620',
      accessLat: '13.116750', // Inside Main Block building footprint
      accessLng: '77.634620',
      lines: ['blue'],
      restricted: false,
      disconnected: false,
      highlightsText: '',
    };

    const insideRes = validateStationDraft(
      insideMainBlockDraft,
      STATIONS,
      CAMPUS_FOOTPRINTS
    );
    expect(insideRes.valid).toBe(false);
    expect(insideRes.errors.some((e) => e.includes('Main Block'))).toBe(true);

    const outOfBoundsDraft: StationDraft = {
      ...insideMainBlockDraft,
      lat: '12.900000',
      lng: '77.500000',
      accessLat: '13.116810',
      accessLng: '77.634850',
    };
    const boundsRes = validateStationDraft(
      outOfBoundsDraft,
      STATIONS,
      CAMPUS_FOOTPRINTS
    );
    expect(boundsRes.valid).toBe(false);
    expect(boundsRes.errors.some((e) => e.includes('campus bounds'))).toBe(true);

    const duplicateDraft: StationDraft = {
      ...insideMainBlockDraft,
      name: 'REVA Temple',
      shortName: 'REVA Temple',
      accessLat: '13.116810',
      accessLng: '77.634850',
    };
    const dupRes = validateStationDraft(
      duplicateDraft,
      STATIONS,
      CAMPUS_FOOTPRINTS
    );
    expect(dupRes.valid).toBe(false);
    expect(dupRes.errors.some((e) => e.includes('already exists'))).toBe(true);
  });

  it('dynamically connects a newly added valid location to the walkable path network without crossing buildings', () => {
    const newStation: Station = {
      id: 'innovation-kiosk',
      name: 'Innovation Plaza Kiosk',
      shortName: 'Innovation Kiosk',
      subtitle: 'Visitor Information Desk',
      category: 'venue',
      lat: 13.11648,
      lng: 77.63547,
      accessLat: 13.11648,
      accessLng: 77.63552,
      lines: ['amber'],
      isCustom: true,
    };

    const nextStations = [...STATIONS, newStation];
    const dynamicEdges = buildDynamicCampusEdges(
      nextStations,
      STATIONS,
      EDGES,
      INTERSECTIONS,
      CAMPUS_FOOTPRINTS
    );

    const route = findBestCampusRoute(
      'main-gate',
      'innovation-kiosk',
      nextStations,
      dynamicEdges,
      {
        intersections: INTERSECTIONS,
        footprints: CAMPUS_FOOTPRINTS,
      }
    );

    expect(route.status).toBe('found');
    expect(route.to?.id).toBe('innovation-kiosk');
    expect(
      validateRoute(route, dynamicEdges, CAMPUS_FOOTPRINTS).valid
    ).toBe(true);
  });
});
