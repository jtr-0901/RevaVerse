import type {
  BuildingFootprint,
  Edge,
  IntersectionNode,
  LatLngPoint,
  LineId,
  MetroLine,
  PathType,
  Station,
} from '../types/campus';
import {
  rawPolylineDistanceMeters,
  walkingMinutesFromPoints,
} from '../utils/distance';

/**
 * Geographic center & full boundary of REVA University, Kattigenahalli,
 * Yelahanka, Bengaluru from OpenStreetMap (way/353766456).
 */
export const CAMPUS_CENTER: LatLngPoint = [13.115403, 77.63577];

export const CAMPUS_BOUNDS: [LatLngPoint, LatLngPoint] = [
  [13.11325, 77.63288],
  [13.11782, 77.63765],
];

/**
 * Restricted panning boundary padded slightly around REVA University's
 * official OSM perimeter (way/353766456) and Outer Parking (way/1453040562)
 * so users keep surrounding road context without panning out of campus.
 */
export const CAMPUS_MAX_BOUNDS: [LatLngPoint, LatLngPoint] = [
  [13.11255, 77.6321],
  [13.11855, 77.63845],
];

/**
 * Official OSM campus boundary polygon (way/353766456).
 */
export const CAMPUS_BOUNDARY_POLYGON: LatLngPoint[] = [
  [13.113359, 77.634435],
  [13.113425, 77.63517],
  [13.113615, 77.635655],
  [13.11486, 77.637601],
  [13.116039, 77.636867],
  [13.116868, 77.636913],
  [13.117724, 77.63696],
  [13.117651, 77.635813],
  [13.117552, 77.634157],
  [13.117059, 77.634181],
  [13.115946, 77.634238],
  [13.114613, 77.634334],
  [13.113959, 77.63439],
  [13.113436, 77.634429],
  [13.113359, 77.634435],
];

/**
 * Verified OpenStreetMap building footprints, parks, stadium, and restricted zones
 * inside REVA University. Used both for map alignment and to verify that no
 * walkable edge passes through buildings or restricted interiors.
 */
export const CAMPUS_FOOTPRINTS: BuildingFootprint[] = [
  {
    id: 'bld-main-block',
    name: 'Main Block (C.V. Raman)',
    kind: 'building',
    osmId: 'way/362345636',
    polygon: [
      [13.117185, 77.63442],
      [13.117194, 77.634811],
      [13.116105, 77.634837],
      [13.116096, 77.634447],
      [13.117185, 77.63442],
    ],
  },
  {
    id: 'bld-smv-block',
    name: 'Sir M. Visvesvaraya Block',
    kind: 'building',
    osmId: 'relation/19873116',
    polygon: [
      [13.11607, 77.634449],
      [13.116089, 77.634846],
      [13.11523, 77.634888],
      [13.115211, 77.634491],
      [13.11607, 77.634449],
    ],
  },
  {
    id: 'bld-sv-block',
    name: 'Swami Vivekananda Block',
    kind: 'building',
    osmId: 'way/1427144680',
    polygon: [
      [13.11509, 77.634483],
      [13.115113, 77.634888],
      [13.114397, 77.63493],
      [13.114374, 77.634525],
      [13.11509, 77.634483],
    ],
  },
  {
    id: 'bld-admin-block',
    name: 'Admin Block',
    kind: 'building',
    osmId: 'way/1427144683',
    polygon: [
      [13.113934, 77.634571],
      [13.113973, 77.635191],
      [13.11365, 77.635212],
      [13.113611, 77.634593],
      [13.113934, 77.634571],
    ],
  },
  {
    id: 'bld-science-block',
    name: 'Science Block',
    kind: 'building',
    osmId: 'way/363368972',
    polygon: [
      [13.114082, 77.635267],
      [13.114102, 77.635525],
      [13.114055, 77.635529],
      [13.114067, 77.635694],
      [13.113813, 77.635715],
      [13.1138, 77.635554],
      [13.113768, 77.635557],
      [13.113747, 77.635294],
      [13.114082, 77.635267],
    ],
  },
  {
    id: 'bld-library',
    name: 'REVA University Library',
    kind: 'building',
    osmId: 'way/363368963',
    polygon: [
      [13.114708, 77.635112],
      [13.114729, 77.635554],
      [13.114513, 77.635565],
      [13.114492, 77.635123],
      [13.114708, 77.635112],
    ],
  },
  {
    id: 'bld-guest-house',
    name: 'Guest House Building',
    kind: 'building',
    osmId: 'way/363368959',
    polygon: [
      [13.114263, 77.635832],
      [13.114285, 77.636121],
      [13.113958, 77.636151],
      [13.113936, 77.635867],
      [13.114263, 77.635832],
    ],
  },
  {
    id: 'bld-annex-east',
    name: 'South-East Annex Building',
    kind: 'building',
    osmId: 'way/363368965',
    polygon: [
      [13.11434, 77.636343],
      [13.114349, 77.636567],
      [13.114216, 77.636572],
      [13.114207, 77.636348],
      [13.11434, 77.636343],
    ],
  },
  {
    id: 'bld-faculty-quarters',
    name: 'Faculty Quarters Building',
    kind: 'building',
    osmId: 'way/363368968',
    polygon: [
      [13.114831, 77.636588],
      [13.114861, 77.636934],
      [13.114637, 77.636953],
      [13.114607, 77.636604],
      [13.114831, 77.636588],
    ],
  },
  {
    id: 'bld-boys-hostel-1',
    name: 'Boys Hostel 1',
    kind: 'restricted',
    osmId: 'relation/5404697',
    restricted: true,
    polygon: [
      [13.115704, 77.635816],
      [13.115736, 77.636205],
      [13.115427, 77.636233],
      [13.115395, 77.635843],
      [13.115704, 77.635816],
    ],
  },
  {
    id: 'bld-boys-hostel-2',
    name: 'Boys Hostel 2',
    kind: 'restricted',
    osmId: 'relation/5404698',
    restricted: true,
    polygon: [
      [13.115307, 77.635854],
      [13.115335, 77.636243],
      [13.115006, 77.636268],
      [13.114978, 77.635879],
      [13.115307, 77.635854],
    ],
  },
  {
    id: 'bld-rbs-block',
    name: 'RBS Block Building',
    kind: 'building',
    osmId: 'relation/5404696',
    polygon: [
      [13.114875, 77.635891],
      [13.114905, 77.63628],
      [13.114589, 77.636306],
      [13.114558, 77.635917],
      [13.114875, 77.635891],
    ],
  },
  {
    id: 'bld-mess',
    name: 'Campus Mess Building',
    kind: 'building',
    osmId: 'way/1453040555',
    polygon: [
      [13.11582, 77.636527],
      [13.11584, 77.636871],
      [13.114894, 77.636931],
      [13.114873, 77.636586],
      [13.11582, 77.636527],
    ],
  },
  {
    id: 'bld-stp',
    name: 'Sewage Treatment Plant (Restricted)',
    kind: 'restricted',
    osmId: 'way/362345292',
    restricted: true,
    polygon: [
      [13.1157, 77.636953],
      [13.115441, 77.636969],
      [13.115448, 77.63708],
      [13.115706, 77.637064],
      [13.1157, 77.636953],
    ],
  },
  {
    id: 'bld-north-admin-annex',
    name: 'North Gate Security & Annex',
    kind: 'building',
    osmId: 'way/1453040559',
    polygon: [
      [13.117536, 77.634391],
      [13.117546, 77.634668],
      [13.117361, 77.634675],
      [13.117351, 77.634398],
      [13.117536, 77.634391],
    ],
  },
  {
    id: 'bld-bank-annex',
    name: 'Karnataka Bank & ATM Building',
    kind: 'building',
    osmId: 'way/1453040558',
    polygon: [
      [13.117423, 77.634395],
      [13.117418, 77.634276],
      [13.117524, 77.634272],
      [13.117529, 77.634391],
      [13.117423, 77.634395],
    ],
  },
  {
    id: 'bld-saugandhika',
    name: 'Saugandhika Amphitheatre Pavilion',
    kind: 'building',
    osmId: 'way/1453040557',
    polygon: [
      [13.115176, 77.635139],
      [13.115188, 77.635442],
      [13.115047, 77.635447],
      [13.115035, 77.635144],
      [13.115176, 77.635139],
    ],
  },
  {
    id: 'park-saugandhika',
    name: 'Saugandhika & Open Lawn',
    kind: 'park',
    osmId: 'way/363378774',
    polygon: [
      [13.116007, 77.63493],
      [13.116042, 77.635485],
      [13.114997, 77.635554],
      [13.114962, 77.634999],
      [13.116007, 77.63493],
    ],
  },
  {
    id: 'park-temple-lawn',
    name: 'Temple Lawn',
    kind: 'park',
    osmId: 'way/363378772',
    polygon: [
      [13.116776, 77.634906],
      [13.116087, 77.634945],
      [13.116116, 77.635485],
      [13.116806, 77.635445],
      [13.116776, 77.634906],
    ],
  },
  {
    id: 'park-north-lawn',
    name: 'North Campus Lawn',
    kind: 'park',
    osmId: 'way/363378775',
    polygon: [
      [13.117205, 77.634882],
      [13.116842, 77.634903],
      [13.116867, 77.635402],
      [13.11723, 77.635381],
      [13.117205, 77.634882],
    ],
  },
  {
    id: 'stadium-ground',
    name: 'Sports Ground & Track',
    kind: 'stadium',
    osmId: 'way/363373284',
    polygon: [
      [13.117343, 77.635797],
      [13.117272, 77.63575],
      [13.117174, 77.635731],
      [13.116313, 77.635848],
      [13.11624, 77.635896],
      [13.116158, 77.635989],
      [13.116105, 77.636102],
      [13.116112, 77.636229],
      [13.116169, 77.636349],
      [13.116258, 77.63646],
      [13.116366, 77.636497],
      [13.116462, 77.636504],
      [13.117279, 77.636391],
      [13.117355, 77.636342],
      [13.117423, 77.636274],
      [13.117474, 77.636185],
      [13.117492, 77.636079],
      [13.117472, 77.635952],
      [13.117401, 77.635846],
      [13.117343, 77.635797],
    ],
  },
];

export const METRO_LINES: Record<LineId, MetroLine> = {
  blue: {
    id: 'blue',
    name: 'Blue Line',
    shortName: 'Blue',
    corridor: 'Academic Spine (Main Gate → Blocks → Admin & Science)',
    color: '#1A73E8',
    lightBg: '#E8F0FE',
    textColor: '#174EA6',
  },
  green: {
    id: 'green',
    name: 'Green Line',
    shortName: 'Green',
    corridor: 'Central Quad (Roundabout → Temple → Saugandhika → Library)',
    color: '#1E8E3E',
    lightBg: '#E6F4EA',
    textColor: '#137333',
  },
  amber: {
    id: 'amber',
    name: 'Amber Line',
    shortName: 'Amber',
    corridor: 'Sports, Food Court & Hostels',
    color: '#F29900',
    lightBg: '#FEF7E0',
    textColor: '#B06000',
  },
  purple: {
    id: 'purple',
    name: 'Purple Line',
    shortName: 'Purple',
    corridor: 'East Campus & Wellness (Library → RBS → Health Centre)',
    color: '#9334E6',
    lightBg: '#F3E8FD',
    textColor: '#681DA8',
  },
};

export const LINE_ORDER: LineId[] = ['blue', 'green', 'amber', 'purple'];

/**
 * Campus destinations aligned with verified OpenStreetMap coordinates.
 * Building stations store both their building footprint center (`lat`, `lng`)
 * and their pedestrian pathway entrance (`accessLat`, `accessLng`).
 */
export const STATIONS: Station[] = [
  {
    id: 'outer-parking',
    name: 'Outer Parking',
    shortName: 'Outer Parking',
    subtitle: 'REVA College Visitor & Two-Wheeler Parking • Bellahalli Main Road',
    category: 'parking',
    iconKind: 'parking',
    lat: 13.115943,
    lng: 77.63357,
    accessLat: 13.115796,
    accessLng: 77.633471,
    osmRef: 'way/1453040562',
    lines: ['blue'],
    highlights: ['REVA College Parking', 'Visitor Parking', 'Car & Bike Parking'],
  },
  {
    id: 'main-gate',
    name: 'Main Gate',
    shortName: 'Main Gate',
    subtitle: 'Main Entrance • Bellahalli Main Road',
    category: 'gate',
    lat: 13.117292,
    lng: 77.634118,
    accessLat: 13.117292,
    accessLng: 77.634118,
    osmRef: 'node/3669882353',
    lines: ['blue', 'green'],
    highlights: ['Visitor Entry', 'BMTC Bus Stop', 'Security'],
  },
  {
    id: 'atm',
    name: 'Karnataka Bank & ATM',
    shortName: 'Bank & ATM',
    subtitle: 'Karnataka Bank Branch & 24x7 ATM',
    category: 'facility',
    lat: 13.11746,
    lng: 77.634238,
    accessLat: 13.117275,
    accessLng: 77.634238,
    osmRef: 'node/3666723642',
    lines: ['green'],
    highlights: ['ATM', 'Bank Branch'],
  },
  {
    id: 'reva-security-office',
    name: 'REVA Security Office',
    shortName: 'Security Office',
    subtitle: 'Main Gate Campus Security & Visitor Checkpost',
    category: 'facility',
    iconKind: 'security',
    lat: 13.117397,
    lng: 77.634482,
    accessLat: 13.117254,
    accessLng: 77.634439,
    osmRef: 'node/3669882341',
    lines: ['blue', 'green'],
    highlights: [
      'REVA Security Office',
      'Security Desk',
      'Visitor Pass',
      'Gatehouse',
    ],
  },
  {
    id: 'inner-faculty-parking',
    name: 'Inner Faculty Parking',
    shortName: 'Inner Faculty Parking',
    subtitle: 'Internal Faculty & Staff Parking • North Service Road',
    category: 'parking',
    iconKind: 'faculty-parking',
    lat: 13.117469,
    lng: 77.634953,
    accessLat: 13.117496,
    accessLng: 77.634964,
    osmRef: 'way/363378778',
    lines: ['green'],
    highlights: ['Faculty Parking', 'Staff Parking', 'Internal Parking'],
  },
  {
    id: 'roundabout',
    name: 'Campus Roundabout',
    shortName: 'Roundabout',
    subtitle: 'North Internal Road Junction',
    category: 'venue',
    lat: 13.117272,
    lng: 77.635505,
    accessLat: 13.117235,
    accessLng: 77.635435,
    osmRef: 'way/362726438',
    lines: ['green', 'amber'],
    highlights: ['Sports Access', 'Central Spine'],
  },
  {
    id: 'cv-raman',
    name: 'Main Block (C.V. Raman Block)',
    shortName: 'Main Block',
    subtitle: 'ECE, EEE, REVA NEST & Kuvempu Auditorium',
    category: 'academic',
    lat: 13.116753,
    lng: 77.63462,
    accessLat: 13.11681,
    accessLng: 77.63485,
    osmRef: 'way/362345636',
    lines: ['blue'],
    highlights: ['C.V. Raman Block', 'Kuvempu Auditorium', 'ECE & EEE'],
  },
  {
    id: 'research-building',
    name: 'Research & Innovation Wing',
    shortName: 'Research Wing',
    subtitle: 'Main Block South Wing • R&D Centres',
    category: 'academic',
    lat: 13.11622,
    lng: 77.63462,
    accessLat: 13.11622,
    accessLng: 77.634873,
    osmRef: 'way/362345636',
    lines: ['blue'],
    highlights: ['R&D Labs', 'Main Block South'],
  },
  {
    id: 'smv-block',
    name: 'Sir M. Visvesvaraya Block',
    shortName: 'Visvesvaraya Block',
    subtitle: 'C&IT, Civil, Mechanical, Architecture & Cafeteria',
    category: 'academic',
    lat: 13.11565,
    lng: 77.634668,
    accessLat: 13.11574,
    accessLng: 77.634903,
    osmRef: 'relation/19873116',
    lines: ['blue'],
    highlights: ['SMV Block', 'C&IT', 'Civil & Mech'],
  },
  {
    id: 'sv-block',
    name: 'Swami Vivekananda Block (Rangasthala)',
    shortName: 'Vivekananda Block',
    subtitle: 'CSE, CSA, Law, Commerce & REVA Rangasthala',
    category: 'academic',
    lat: 13.114744,
    lng: 77.634706,
    accessLat: 13.114922,
    accessLng: 77.63496,
    osmRef: 'way/1427144680',
    lines: ['blue'],
    highlights: ['SV Block', 'REVA Rangasthala', 'CSE & Law'],
  },
  {
    id: 'admin-block',
    name: 'Administrative Block',
    shortName: 'Admin Block',
    subtitle: 'Admissions, COE, Finance & University Offices',
    category: 'facility',
    lat: 13.113792,
    lng: 77.634892,
    accessLat: 13.114015,
    accessLng: 77.63485,
    osmRef: 'way/1427144683',
    lines: ['blue'],
    highlights: ['Admissions', 'Controller of Exams', 'Helpdesk'],
  },
  {
    id: 'science-block',
    name: 'Science Block',
    shortName: 'Science Block',
    subtitle: 'Applied Sciences, Biotech & Research Labs',
    category: 'academic',
    lat: 13.113925,
    lng: 77.63549,
    accessLat: 13.114358,
    accessLng: 77.63559,
    osmRef: 'way/363368972',
    lines: ['blue', 'green'],
    highlights: ['Science Labs', 'Biotech'],
  },
  {
    id: 'guest-house',
    name: 'Guest House',
    shortName: 'Guest House',
    subtitle: 'University Guest House & South Plaza',
    category: 'facility',
    iconKind: 'hotel',
    lat: 13.114117,
    lng: 77.635949,
    accessLat: 13.114392,
    accessLng: 77.63601,
    osmRef: 'way/363368959',
    lines: ['blue', 'purple'],
    highlights: ['Guest House', 'Visitor Accommodation', 'South Plaza'],
  },
  {
    id: 'green-park',
    name: 'Green Park',
    shortName: 'Green Park',
    subtitle: 'South-East Garden & Perimeter Walkway',
    category: 'venue',
    lat: 13.113782,
    lng: 77.635773,
    accessLat: 13.113782,
    accessLng: 77.635773,
    osmRef: 'node/4950292338',
    lines: ['blue'],
    highlights: ['Garden', 'Walkways'],
  },
  {
    id: 'reva-temple',
    name: 'REVA Temple',
    shortName: 'REVA Temple',
    subtitle: 'Campus Temple • First North Square',
    category: 'venue',
    lat: 13.117034,
    lng: 77.63514,
    accessLat: 13.117235,
    accessLng: 77.635144,
    osmRef: 'way/363378775',
    lines: ['green'],
    highlights: ['Temple', 'First Square', 'North Boulevard'],
  },
  {
    id: 'saugandhika',
    name: 'Saugandhika Amphitheatre',
    shortName: 'Saugandhika',
    subtitle: 'Open-Air Amphitheatre Pavilion & Central Lawn',
    category: 'venue',
    lat: 13.115112,
    lng: 77.635293,
    accessLat: 13.114937,
    accessLng: 77.635293,
    osmRef: 'way/1453040557',
    lines: ['green'],
    highlights: ['Amphitheatre', 'Cultural Stage', 'Central Lawn'],
  },
  {
    id: 'nandini-point',
    name: 'Nandini Point',
    shortName: 'Nandini Point',
    subtitle: 'Dairy & Refreshments Kiosk',
    category: 'dining',
    lat: 13.116098,
    lng: 77.635474,
    accessLat: 13.116087,
    accessLng: 77.635549,
    osmRef: 'node/13325810043',
    lines: ['amber', 'green'],
    highlights: ['Beverages', 'Dairy', 'Snacks'],
  },
  {
    id: 'library',
    name: 'REVA University Library (Central Library)',
    shortName: 'Central Library',
    subtitle: 'Knowledge Resource Centre & Reading Hall',
    category: 'facility',
    lat: 13.11461,
    lng: 77.635338,
    accessLat: 13.114788,
    accessLng: 77.6353,
    osmRef: 'way/363368963',
    lines: ['green', 'purple'],
    highlights: ['Central Library', 'REVA University Library', 'Reading Hall'],
  },
  {
    id: 'panchami-sagar-cafe',
    name: 'Panchami Sagar Cafe',
    shortName: 'Panchami Sagar Cafe',
    subtitle: 'Campus Cafe, Coffee & Quick Snacks',
    category: 'dining',
    iconKind: 'cafe',
    lat: 13.114896,
    lng: 77.635886,
    accessLat: 13.114948,
    accessLng: 77.635946,
    osmRef: 'node/3666723647',
    lines: ['purple'],
    highlights: ['Panchami Sagar Cafe', 'Cafe', 'Coffee', 'Snacks'],
  },
  {
    id: 'rbs-block',
    name: 'RBS Block',
    shortName: 'RBS Block',
    subtitle: 'REVA Business School • Academic Block',
    category: 'academic',
    iconKind: 'academic',
    lat: 13.114747,
    lng: 77.636109,
    accessLat: 13.114471,
    accessLng: 77.636096,
    osmRef: 'relation/5404696',
    lines: ['purple'],
    highlights: ['RBS Block', 'REVA Business School', 'Management'],
  },
  {
    id: 'sports-ground',
    name: 'Sports Ground',
    shortName: 'Sports Ground',
    subtitle: 'Athletics Track, Cricket & Football Stadium',
    category: 'sports',
    lat: 13.11682,
    lng: 77.636112,
    accessLat: 13.116841,
    accessLng: 77.635493,
    osmRef: 'way/363373284',
    lines: ['amber', 'green'],
    highlights: ['Running Track', 'Stadium', 'Cricket & Football'],
  },
  {
    id: 'basketball-court',
    name: 'Basketball & Tennis Courts',
    shortName: 'Basketball Court',
    subtitle: 'Outdoor Basketball & Tennis Courts',
    category: 'sports',
    lat: 13.116861,
    lng: 77.636641,
    accessLat: 13.11671,
    accessLng: 77.636641,
    osmRef: 'way/363378771',
    lines: ['amber'],
    highlights: ['Basketball', 'Tennis'],
  },
  {
    id: 'food-court',
    name: 'REVA Food Court & Plaza',
    shortName: 'Food Court',
    subtitle: 'Main Campus Cafeteria, Brand Store & Outdoor Seating',
    category: 'dining',
    lat: 13.115675,
    lng: 77.635999,
    accessLat: 13.115912,
    accessLng: 77.635982,
    osmRef: 'node/13325810056',
    lines: ['amber', 'purple'],
    highlights: ['Dining', 'Brand Store', 'Outdoor Seating'],
  },
  {
    id: 'reva-health-care',
    name: 'REVA Health Care',
    shortName: 'REVA Health Care',
    subtitle: '24x7 Campus Medical Clinic & First Aid',
    category: 'facility',
    iconKind: 'medical',
    lat: 13.115486,
    lng: 77.635823,
    accessLat: 13.115351,
    accessLng: 77.635805,
    osmRef: 'node/7579683218',
    lines: ['amber', 'green'],
    highlights: ['Medical Clinic', 'First Aid', 'Health Centre', 'Doctor'],
  },
  {
    id: 'boys-hostels',
    name: 'Boys Hostels (Blocks 1–2)',
    shortName: 'Boys Hostels',
    subtitle: 'Central-East Residential Hostel Complex (Restricted Entry)',
    category: 'facility',
    iconKind: 'hostel',
    lat: 13.11517,
    lng: 77.636074,
    accessLat: 13.115375,
    accessLng: 77.636125,
    osmRef: 'relation/5404698',
    restricted: true,
    lines: ['amber', 'purple'],
    highlights: ['Boys Hostel', 'Student Residence', 'Restricted Access'],
  },
  {
    id: 'mess',
    name: 'Mess',
    shortName: 'Mess',
    subtitle: 'Campus Student Mess & Dining Hall',
    category: 'dining',
    iconKind: 'dining',
    lat: 13.115357,
    lng: 77.636729,
    accessLat: 13.11588,
    accessLng: 77.636778,
    osmRef: 'way/1453040555',
    lines: ['amber', 'purple'],
    highlights: ['Mess', 'Campus Mess', 'Student Dining'],
  },
  {
    id: 'girls-hostels',
    name: 'Girls Hostels (Gate 1)',
    shortName: 'Girls Hostels',
    subtitle: 'East Campus Hostel Complex (Restricted Entry)',
    category: 'facility',
    iconKind: 'hostel',
    lat: 13.115108,
    lng: 77.63698,
    accessLat: 13.115108,
    accessLng: 77.63698,
    osmRef: 'node/3666719649',
    restricted: true,
    lines: ['amber'],
    highlights: ['Girls Hostel', 'Hostel Gate', 'Restricted Access'],
  },
  {
    id: 'faculty-quarters',
    name: 'Faculty Quarters',
    shortName: 'Faculty Quarters',
    subtitle: 'East Campus Faculty Residences',
    category: 'facility',
    iconKind: 'residential',
    lat: 13.114734,
    lng: 77.636766,
    accessLat: 13.114528,
    accessLng: 77.636793,
    osmRef: 'way/363368968',
    lines: ['purple'],
    highlights: ['Faculty Quarters', 'Faculty Housing', 'Residences'],
  },
  {
    id: 'back-gate',
    name: 'Back Gate (South-West)',
    shortName: 'Back Gate',
    subtitle: 'South-West Campus Exit • Private Gate',
    category: 'gate',
    lat: 13.113436,
    lng: 77.634429,
    accessLat: 13.113436,
    accessLng: 77.634429,
    osmRef: 'node/11027573765',
    restricted: true,
    lines: ['blue'],
    highlights: ['Perimeter Gate', 'Restricted Access'],
  },
  {
    id: 'gate-2',
    name: 'Gate 2 (External East Road)',
    shortName: 'Gate 2',
    subtitle: 'Outside Campus Perimeter • No Internal Footpath Mapped',
    category: 'gate',
    lat: 13.117084,
    lng: 77.637339,
    osmRef: 'node/7374251324',
    disconnected: true,
    lines: ['amber'],
    highlights: ['External Road', 'No Mapped Internal Path'],
  },
];

/**
 * Verified OpenStreetMap road & footway intersections so routes turn cleanly
 * along real campus pathways instead of cutting across buildings or lawns.
 */
export const INTERSECTIONS: IntersectionNode[] = [
  {
    id: 'ix-main-gate-inner',
    name: 'Main Gate Inner Junction',
    lat: 13.117256,
    lng: 77.634394,
    lines: ['blue', 'green'],
    osmNodeId: '2463098148',
  },
  {
    id: 'ix-north-spine-west',
    name: 'North Academic Spine Junction',
    lat: 13.117236,
    lng: 77.634853,
    lines: ['blue', 'green'],
    osmNodeId: '3669882343',
  },
  {
    id: 'ix-smv-north-quad',
    name: 'Main Block / SMV Footway Junction',
    lat: 13.116059,
    lng: 77.63488,
    lines: ['blue', 'green'],
    osmNodeId: '3669882334',
  },
  {
    id: 'ix-sv-north-footway',
    name: 'Library West Footway Junction',
    lat: 13.114922,
    lng: 77.63496,
    lines: ['blue', 'green'],
    osmNodeId: '3669882328',
  },
  {
    id: 'ix-sv-south-junction',
    name: 'SV Block South-East Junction',
    lat: 13.114388,
    lng: 77.634998,
    lines: ['blue'],
    osmNodeId: '3669873323',
  },
  {
    id: 'ix-admin-courtyard',
    name: 'Admin & Science Courtyard Junction',
    lat: 13.114318,
    lng: 77.635123,
    lines: ['blue'],
    osmNodeId: '13887520291',
  },
  {
    id: 'ix-science-east-corner',
    name: 'Science Block North-East Junction',
    lat: 13.114365,
    lng: 77.635728,
    lines: ['blue', 'green'],
    osmNodeId: '4950292337',
  },
  {
    id: 'ix-central-north',
    name: 'Roundabout South Entry',
    lat: 13.117204,
    lng: 77.635508,
    lines: ['amber', 'green'],
    osmNodeId: '3669882337',
  },
  {
    id: 'ix-central-fc-west',
    name: 'Central Spine Food Court Junction',
    lat: 13.115886,
    lng: 77.635564,
    lines: ['amber', 'green', 'purple'],
    osmNodeId: '3669882331',
  },
  {
    id: 'ix-central-library-east',
    name: 'Central Spine Library Junction',
    lat: 13.114952,
    lng: 77.635634,
    lines: ['green', 'purple'],
    osmNodeId: '3669882329',
  },
  {
    id: 'ix-central-south',
    name: 'Central & South Road Junction',
    lat: 13.114438,
    lng: 77.635672,
    lines: ['blue', 'green', 'purple'],
    osmNodeId: '3669873324',
  },
  {
    id: 'ix-central-mid-spine',
    name: 'Central Spine Hostel Steps Junction',
    lat: 13.115335,
    lng: 77.635605,
    lines: ['amber', 'green'],
    osmNodeId: '3675480177',
  },
  {
    id: 'ix-food-court-east',
    name: 'Food Court East Road Junction',
    lat: 13.115935,
    lng: 77.636357,
    lines: ['amber', 'purple'],
    osmNodeId: '3669882332',
  },
  {
    id: 'ix-fc-east-corner',
    name: 'Food Court East Perimeter Corner',
    lat: 13.115961,
    lng: 77.636783,
    lines: ['amber'],
    osmNodeId: '3675506594',
  },
  {
    id: 'ix-east-mid-steps',
    name: 'East Road Hostel Steps Junction',
    lat: 13.115396,
    lng: 77.6364,
    lines: ['amber', 'purple'],
    osmNodeId: '3675480182',
  },
  {
    id: 'ix-east-south-steps',
    name: 'East Road South Footway Junction',
    lat: 13.114976,
    lng: 77.636433,
    lines: ['purple'],
    osmNodeId: '3675480167',
  },
  {
    id: 'ix-east-south-road',
    name: 'East & South Road Junction',
    lat: 13.1145,
    lng: 77.636472,
    lines: ['purple'],
    osmNodeId: '3669882325',
  },
  {
    id: 'ix-girls-hostel-south-gate',
    name: 'Girls Hostel South Gate Junction',
    lat: 13.114578,
    lng: 77.636989,
    lines: ['amber'],
    osmNodeId: '3666719649',
  },
];

function createEdge(
  id: string,
  from: string,
  to: string,
  line: LineId,
  points: LatLngPoint[],
  meta: {
    osmWayId?: string;
    roadName?: string;
    pathType?: PathType;
    restricted?: boolean;
  } = {}
): Edge {
  const exactMeters = rawPolylineDistanceMeters(points);
  return {
    id,
    from,
    to,
    line,
    points,
    distanceMeters: Math.round(exactMeters),
    minutes: walkingMinutesFromPoints(points),
    osmWayId: meta.osmWayId,
    roadName: meta.roadName ?? METRO_LINES[line].name,
    pathType: meta.pathType ?? 'service',
    restricted: meta.restricted ?? false,
  };
}

/**
 * Verified pedestrian pathway edges tracing OpenStreetMap ways & footways.
 * Zero edges cut through buildings or restricted interiors.
 */
export const EDGES: Edge[] = [
  // ============================================================================
  // BLUE LINE — West Academic Spine & South Admin/Science Corridor
  // ============================================================================
  createEdge(
    'blue-0',
    'outer-parking',
    'main-gate',
    'blue',
    [
      [13.115796, 77.633471],
      [13.11679, 77.633587],
      [13.116777, 77.633863],
      [13.116858, 77.633944],
      [13.11688, 77.634051],
      [13.117264, 77.634029],
      [13.117286, 77.634027],
      [13.117292, 77.634118],
    ],
    {
      osmWayId: 'way/661653497+778814432',
      roadName: 'Outer Parking Sidewalk & Main Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-1',
    'main-gate',
    'ix-main-gate-inner',
    'blue',
    [
      [13.117292, 77.634118],
      [13.117256, 77.634394],
    ],
    {
      osmWayId: 'way/1187579418',
      roadName: 'Main Gate Entry Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-2a',
    'ix-main-gate-inner',
    'reva-security-office',
    'blue',
    [
      [13.117256, 77.634394],
      [13.117254, 77.634439],
    ],
    {
      osmWayId: 'way/1531853016',
      roadName: 'Main Gate Security Driveway',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-2b',
    'reva-security-office',
    'ix-north-spine-west',
    'blue',
    [
      [13.117254, 77.634439],
      [13.117263, 77.634609],
      [13.117228, 77.634685],
      [13.117236, 77.634853],
    ],
    {
      osmWayId: 'way/1531853016+362726446',
      roadName: 'Main Entrance Driveway',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-3',
    'ix-north-spine-west',
    'cv-raman',
    'blue',
    [
      [13.117236, 77.634853],
      [13.11681, 77.63485],
    ],
    {
      osmWayId: 'way/362726442',
      roadName: 'West Academic Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-4',
    'cv-raman',
    'research-building',
    'blue',
    [
      [13.11681, 77.63485],
      [13.11622, 77.634873],
    ],
    {
      osmWayId: 'way/362726442',
      roadName: 'West Academic Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-5',
    'research-building',
    'ix-smv-north-quad',
    'blue',
    [
      [13.11622, 77.634873],
      [13.116059, 77.63488],
    ],
    {
      osmWayId: 'way/362726442',
      roadName: 'West Academic Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-6',
    'ix-smv-north-quad',
    'smv-block',
    'blue',
    [
      [13.116059, 77.63488],
      [13.11574, 77.634903],
    ],
    {
      osmWayId: 'way/362726442',
      roadName: 'West Academic Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-7',
    'smv-block',
    'sv-block',
    'blue',
    [
      [13.11574, 77.634903],
      [13.114922, 77.63496],
    ],
    {
      osmWayId: 'way/362726442',
      roadName: 'West Academic Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-8',
    'sv-block',
    'ix-sv-south-junction',
    'blue',
    [
      [13.114922, 77.63496],
      [13.114388, 77.634998],
    ],
    {
      osmWayId: 'way/362726442',
      roadName: 'West Academic Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-9',
    'ix-sv-south-junction',
    'ix-admin-courtyard',
    'blue',
    [
      [13.114388, 77.634998],
      [13.114398, 77.635118],
      [13.114318, 77.635123],
    ],
    {
      osmWayId: 'way/362726447+1523428095',
      roadName: 'SV-Admin Connector Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-10',
    'ix-admin-courtyard',
    'admin-block',
    'blue',
    [
      [13.114318, 77.635123],
      [13.114311, 77.63504],
      [13.114033, 77.635058],
      [13.114015, 77.63485],
    ],
    {
      osmWayId: 'way/363382374',
      roadName: 'Admin Courtyard Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-11',
    'admin-block',
    'back-gate',
    'blue',
    [
      [13.114015, 77.63485],
      [13.113984, 77.634556],
      [13.113997, 77.634541],
      [13.114258, 77.634523],
      [13.114354, 77.634481],
      [13.114388, 77.634998],
      [13.114398, 77.635118],
      [13.114318, 77.635123],
      [13.114365, 77.635728],
      [13.1138, 77.635773],
      [13.113743, 77.63574],
      [13.11352, 77.635343],
      [13.113482, 77.635168],
      [13.113436, 77.634429],
    ],
    {
      osmWayId: 'way/363382374+504958460',
      roadName: 'South Campus Perimeter Road',
      pathType: 'service',
      restricted: true,
    }
  ),
  createEdge(
    'blue-12',
    'ix-admin-courtyard',
    'science-block',
    'blue',
    [
      [13.114318, 77.635123],
      [13.114358, 77.63559],
    ],
    {
      osmWayId: 'way/363382374',
      roadName: 'Science Block North Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-13',
    'science-block',
    'ix-science-east-corner',
    'blue',
    [
      [13.114358, 77.63559],
      [13.114365, 77.635728],
    ],
    {
      osmWayId: 'way/363382374',
      roadName: 'Science Block North Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-14',
    'ix-science-east-corner',
    'green-park',
    'blue',
    [
      [13.114365, 77.635728],
      [13.113782, 77.635773],
    ],
    {
      osmWayId: 'way/504958460',
      roadName: 'Green Park East Path',
      pathType: 'service',
    }
  ),
  createEdge(
    'blue-15',
    'ix-science-east-corner',
    'guest-house',
    'blue',
    [
      [13.114365, 77.635728],
      [13.114392, 77.63601],
    ],
    {
      osmWayId: 'way/363382374',
      roadName: 'Guest House North Road',
      pathType: 'service',
    }
  ),

  // ============================================================================
  // GREEN LINE — North Entrance, Central Quad, Temple Lawn, Saugandhika, Library
  // ============================================================================
  createEdge(
    'green-1',
    'main-gate',
    'ix-main-gate-inner',
    'green',
    [
      [13.117292, 77.634118],
      [13.117256, 77.634394],
    ],
    {
      osmWayId: 'way/1187579418',
      roadName: 'Main Gate Entry Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'green-2',
    'ix-main-gate-inner',
    'atm',
    'green',
    [
      [13.117256, 77.634394],
      [13.117275, 77.634238],
    ],
    {
      osmWayId: 'way/1187579418',
      roadName: 'Bank & ATM Walkway',
      pathType: 'footway',
    }
  ),
  createEdge(
    'green-3',
    'reva-security-office',
    'roundabout',
    'green',
    [
      [13.117254, 77.634439],
      [13.117263, 77.634609],
      [13.117303, 77.634674],
      [13.117318, 77.63545],
      [13.117235, 77.635435],
    ],
    {
      osmWayId: 'way/1531853016+362726444+362726438',
      roadName: 'Main Boulevard to Roundabout',
      pathType: 'service',
    }
  ),
  createEdge(
    'green-3b',
    'roundabout',
    'inner-faculty-parking',
    'green',
    [
      [13.117235, 77.635435],
      [13.117318, 77.63545],
      [13.11734, 77.635489],
      [13.117497, 77.635478],
      [13.117513, 77.635468],
      [13.117496, 77.634964],
    ],
    {
      osmWayId: 'way/363378782',
      roadName: 'Inner Faculty Parking Service Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'green-4a',
    'roundabout',
    'reva-temple',
    'green',
    [
      [13.117235, 77.635435],
      [13.117235, 77.635144],
    ],
    {
      osmWayId: 'way/362726446',
      roadName: 'Main Boulevard South Walk',
      pathType: 'service',
    }
  ),
  createEdge(
    'green-4b',
    'reva-temple',
    'ix-north-spine-west',
    'green',
    [
      [13.117235, 77.635144],
      [13.117236, 77.634853],
    ],
    {
      osmWayId: 'way/362726446',
      roadName: 'Main Boulevard South Walk',
      pathType: 'service',
    }
  ),
  createEdge(
    'green-5',
    'cv-raman',
    'sports-ground',
    'green',
    [
      [13.11681, 77.63485],
      [13.116841, 77.635493],
    ],
    {
      osmWayId: 'way/363373288',
      roadName: 'North Temple Lawn Footway',
      pathType: 'footway',
    }
  ),
  createEdge(
    'green-6',
    'ix-smv-north-quad',
    'nandini-point',
    'green',
    [
      [13.116059, 77.63488],
      [13.116087, 77.635549],
    ],
    {
      osmWayId: 'way/362726439',
      roadName: 'Central Quad Cross Footway',
      pathType: 'footway',
    }
  ),
  createEdge(
    'green-8',
    'nandini-point',
    'ix-central-fc-west',
    'green',
    [
      [13.116087, 77.635549],
      [13.115886, 77.635564],
    ],
    {
      osmWayId: 'way/362726445',
      roadName: 'Central Campus Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'green-9',
    'ix-central-fc-west',
    'ix-central-mid-spine',
    'green',
    [
      [13.115886, 77.635564],
      [13.115335, 77.635605],
    ],
    {
      osmWayId: 'way/362726445',
      roadName: 'Central Campus Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'green-10',
    'ix-central-mid-spine',
    'ix-central-library-east',
    'green',
    [
      [13.115335, 77.635605],
      [13.114952, 77.635634],
    ],
    {
      osmWayId: 'way/362726445',
      roadName: 'Central Campus Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'green-11',
    'ix-central-library-east',
    'saugandhika',
    'green',
    [
      [13.114952, 77.635634],
      [13.114937, 77.635293],
    ],
    {
      osmWayId: 'way/362726440',
      roadName: 'Saugandhika & Library North Walk',
      pathType: 'footway',
    }
  ),
  createEdge(
    'green-12',
    'saugandhika',
    'library',
    'green',
    [
      [13.114937, 77.635293],
      [13.114788, 77.6353],
    ],
    {
      osmWayId: 'way/363378786',
      roadName: 'Central Library Entrance Walk',
      pathType: 'footway',
    }
  ),
  createEdge(
    'green-13',
    'saugandhika',
    'sv-block',
    'green',
    [
      [13.114937, 77.635293],
      [13.114922, 77.63496],
    ],
    {
      osmWayId: 'way/362726440',
      roadName: 'Library West Footway',
      pathType: 'footway',
    }
  ),
  createEdge(
    'green-14',
    'ix-central-library-east',
    'ix-central-south',
    'green',
    [
      [13.114952, 77.635634],
      [13.11493, 77.635636],
      [13.114438, 77.635672],
    ],
    {
      osmWayId: 'way/362726445',
      roadName: 'Central Campus Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'green-15',
    'ix-central-south',
    'science-block',
    'green',
    [
      [13.114438, 77.635672],
      [13.11442, 77.635585],
      [13.114358, 77.63559],
    ],
    {
      osmWayId: 'way/362726447+363382374',
      roadName: 'Science Block Access Path',
      pathType: 'service',
    }
  ),

  // ============================================================================
  // AMBER LINE — Sports Ground, Courts, Food Court & Residential Hostels
  // ============================================================================
  createEdge(
    'amber-1',
    'roundabout',
    'ix-central-north',
    'amber',
    [
      [13.117235, 77.635435],
      [13.117204, 77.635508],
    ],
    {
      osmWayId: 'way/1531853017',
      roadName: 'Roundabout South Turn',
      pathType: 'service',
    }
  ),
  createEdge(
    'amber-2',
    'ix-central-north',
    'sports-ground',
    'amber',
    [
      [13.117204, 77.635508],
      [13.116841, 77.635493],
    ],
    {
      osmWayId: 'way/362726445',
      roadName: 'Central Campus Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'amber-3',
    'sports-ground',
    'nandini-point',
    'amber',
    [
      [13.116841, 77.635493],
      [13.116087, 77.635549],
    ],
    {
      osmWayId: 'way/362726445',
      roadName: 'Central Campus Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'amber-3b',
    'nandini-point',
    'ix-central-fc-west',
    'amber',
    [
      [13.116087, 77.635549],
      [13.115886, 77.635564],
    ],
    {
      osmWayId: 'way/362726445',
      roadName: 'Central Campus Spine',
      pathType: 'service',
    }
  ),
  createEdge(
    'amber-4',
    'ix-central-fc-west',
    'food-court',
    'amber',
    [
      [13.115886, 77.635564],
      [13.115912, 77.635982],
    ],
    {
      osmWayId: 'way/362726443',
      roadName: 'Food Court Avenue',
      pathType: 'service',
    }
  ),
  createEdge(
    'amber-4b',
    'food-court',
    'ix-food-court-east',
    'amber',
    [
      [13.115912, 77.635982],
      [13.115935, 77.636357],
    ],
    {
      osmWayId: 'way/362726443',
      roadName: 'Food Court Avenue',
      pathType: 'service',
    }
  ),
  createEdge(
    'amber-5',
    'ix-food-court-east',
    'ix-fc-east-corner',
    'amber',
    [
      [13.115935, 77.636357],
      [13.115961, 77.636783],
    ],
    {
      osmWayId: 'way/362726443',
      roadName: 'Food Court East Path',
      pathType: 'service',
    }
  ),
  createEdge(
    'amber-5b',
    'ix-fc-east-corner',
    'mess',
    'amber',
    [
      [13.115961, 77.636783],
      [13.11588, 77.636778],
    ],
    {
      osmWayId: 'way/362726443',
      roadName: 'Campus Mess North Entrance Walk',
      pathType: 'footway',
    }
  ),
  createEdge(
    'amber-6',
    'ix-fc-east-corner',
    'basketball-court',
    'amber',
    [
      [13.115961, 77.636783],
      [13.11671, 77.636641],
    ],
    {
      roadName: 'Sports Courts East Walkway',
      pathType: 'connector',
    }
  ),
  createEdge(
    'amber-7a',
    'ix-central-mid-spine',
    'reva-health-care',
    'amber',
    [
      [13.115335, 77.635605],
      [13.115351, 77.635805],
    ],
    {
      osmWayId: 'way/363378787',
      roadName: 'REVA Health Care Footway',
      pathType: 'footway',
    }
  ),
  createEdge(
    'amber-7b',
    'reva-health-care',
    'boys-hostels',
    'amber',
    [
      [13.115351, 77.635805],
      [13.115364, 77.63597],
      [13.115375, 77.636125],
    ],
    {
      osmWayId: 'way/363378787+363378780',
      roadName: 'Boys Hostel Steps & Footway',
      pathType: 'steps',
      restricted: true,
    }
  ),
  createEdge(
    'amber-8',
    'boys-hostels',
    'ix-east-mid-steps',
    'amber',
    [
      [13.115375, 77.636125],
      [13.115396, 77.6364],
    ],
    {
      osmWayId: 'way/363378784',
      roadName: 'Boys Hostel East Footway',
      pathType: 'footway',
      restricted: true,
    }
  ),
  createEdge(
    'amber-9',
    'ix-girls-hostel-south-gate',
    'girls-hostels',
    'amber',
    [
      [13.114578, 77.636989],
      [13.114657, 77.636995],
      [13.115108, 77.63698],
    ],
    {
      osmWayId: 'way/363382374',
      roadName: 'Girls Hostel Entrance Road',
      pathType: 'service',
      restricted: true,
    }
  ),

  // ============================================================================
  // PURPLE LINE — East Campus, Hostels Exterior, RBS Block & Health Centre
  // ============================================================================
  createEdge(
    'purple-1',
    'ix-central-fc-west',
    'food-court',
    'purple',
    [
      [13.115886, 77.635564],
      [13.115912, 77.635982],
    ],
    {
      osmWayId: 'way/362726443',
      roadName: 'Food Court Avenue',
      pathType: 'service',
    }
  ),
  createEdge(
    'purple-1b',
    'food-court',
    'ix-food-court-east',
    'purple',
    [
      [13.115912, 77.635982],
      [13.115935, 77.636357],
    ],
    {
      osmWayId: 'way/362726443',
      roadName: 'Food Court Avenue',
      pathType: 'service',
    }
  ),
  createEdge(
    'purple-2',
    'ix-food-court-east',
    'ix-east-mid-steps',
    'purple',
    [
      [13.115935, 77.636357],
      [13.115396, 77.6364],
    ],
    {
      osmWayId: 'way/362726441',
      roadName: 'East Campus Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'purple-3',
    'ix-east-mid-steps',
    'ix-east-south-steps',
    'purple',
    [
      [13.115396, 77.6364],
      [13.114976, 77.636433],
    ],
    {
      osmWayId: 'way/362726441',
      roadName: 'East Campus Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'purple-4',
    'ix-east-south-steps',
    'ix-east-south-road',
    'purple',
    [
      [13.114976, 77.636433],
      [13.1145, 77.636472],
    ],
    {
      osmWayId: 'way/362726441',
      roadName: 'East Campus Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'purple-5a',
    'ix-central-library-east',
    'panchami-sagar-cafe',
    'purple',
    [
      [13.114952, 77.635634],
      [13.11493, 77.635636],
      [13.114948, 77.635946],
    ],
    {
      osmWayId: 'way/363378779',
      roadName: 'Panchami Sagar Cafe Footway',
      pathType: 'footway',
    }
  ),
  createEdge(
    'purple-5b',
    'panchami-sagar-cafe',
    'ix-east-south-steps',
    'purple',
    [
      [13.114948, 77.635946],
      [13.114962, 77.636184],
      [13.114976, 77.636433],
    ],
    {
      osmWayId: 'way/363378783+363378785',
      roadName: 'Central-East Pedestrian Steps',
      pathType: 'steps',
    }
  ),
  createEdge(
    'purple-6',
    'ix-central-south',
    'guest-house',
    'purple',
    [
      [13.114438, 77.635672],
      [13.114471, 77.636096],
      [13.1144, 77.636102],
      [13.114392, 77.63601],
    ],
    {
      osmWayId: 'way/362726447+363382374',
      roadName: 'Guest House Access Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'purple-7a',
    'guest-house',
    'rbs-block',
    'purple',
    [
      [13.114392, 77.63601],
      [13.1144, 77.636102],
      [13.114471, 77.636096],
    ],
    {
      osmWayId: 'way/362726447',
      roadName: 'RBS Block South Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'purple-7b',
    'rbs-block',
    'ix-east-south-road',
    'purple',
    [
      [13.114471, 77.636096],
      [13.1145, 77.636472],
    ],
    {
      osmWayId: 'way/362726447',
      roadName: 'RBS South Campus Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'purple-8',
    'ix-east-south-road',
    'faculty-quarters',
    'purple',
    [
      [13.1145, 77.636472],
      [13.114528, 77.636793],
    ],
    {
      osmWayId: 'way/362726447',
      roadName: 'Faculty Quarters Access Road',
      pathType: 'service',
    }
  ),
  createEdge(
    'purple-9',
    'faculty-quarters',
    'ix-girls-hostel-south-gate',
    'purple',
    [
      [13.114528, 77.636793],
      [13.114478, 77.636892],
      [13.114535, 77.636973],
      [13.114578, 77.636989],
    ],
    {
      osmWayId: 'way/363382374',
      roadName: 'South-East Perimeter Road',
      pathType: 'service',
      restricted: true,
    }
  ),
];

export const STATION_BY_ID: Record<string, Station> = Object.fromEntries(
  STATIONS.map((s) => [s.id, s])
);

export const INTERSECTION_BY_ID: Record<string, IntersectionNode> =
  Object.fromEntries(INTERSECTIONS.map((ix) => [ix.id, ix]));

export const POPULAR_SPOTS = [
  { id: 'main-gate', label: 'Main Gate' },
  { id: 'reva-temple', label: 'REVA Temple' },
  { id: 'saugandhika', label: 'Saugandhika' },
  { id: 'library', label: 'Central Library' },
  { id: 'food-court', label: 'Food Court' },
  { id: 'rbs-block', label: 'RBS Block' },
  { id: 'reva-health-care', label: 'Health Care' },
  { id: 'mess', label: 'Mess' },
  { id: 'outer-parking', label: 'Outer Parking' },
];
