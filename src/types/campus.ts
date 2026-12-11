export type LineId = 'blue' | 'green' | 'amber' | 'purple';

export type LatLngPoint = [number, number];

export type StationCategory =
  | 'gate'
  | 'academic'
  | 'facility'
  | 'dining'
  | 'sports'
  | 'parking'
  | 'venue';

export type SemanticStationKind =
  | 'gate'
  | 'security'
  | 'academic'
  | 'dining'
  | 'cafe'
  | 'medical'
  | 'residential'
  | 'hotel'
  | 'hostel'
  | 'sports'
  | 'library'
  | 'parking'
  | 'faculty-parking'
  | 'facility'
  | 'venue';

export type WalkingSpeedPreset = 'slow' | 'normal' | 'brisk';

export type PathType = 'service' | 'footway' | 'steps' | 'connector';

export interface MetroLine {
  id: LineId;
  name: string;
  shortName: string;
  corridor: string;
  color: string;
  lightBg: string;
  textColor: string;
}

export interface Station {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  category: StationCategory;
  /** Optional explicit semantic icon kind (medical, cafe, residential, hotel, parking, etc.) */
  iconKind?: SemanticStationKind;
  /** Verified geographic location of the building/landmark */
  lat: number;
  lng: number;
  /** Pedestrian entrance / nearest road-network access point */
  accessLat?: number;
  accessLng?: number;
  /** OpenStreetMap element reference (way/node/relation) */
  osmRef?: string;
  /** True for residential hostels or gated zones that cannot be used as pass-through shortcuts */
  restricted?: boolean;
  /** True if no mapped internal campus path connects to this point */
  disconnected?: boolean;
  /** True if created by campus administrator in Location Manager */
  isCustom?: boolean;
  lines: LineId[];
  highlights?: string[];
}

export interface IntersectionNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
  lines: LineId[];
  osmNodeId?: string;
}

export interface Edge {
  id: string;
  from: string;
  to: string;
  line: LineId;
  /** List of [lat, lng] bends tracing the verified campus walkway */
  points: LatLngPoint[];
  /** Total walkway length in metres computed from `points` */
  distanceMeters: number;
  /** Walking duration in minutes computed at default 1.3 m/s */
  minutes: number;
  /** Optional OSM way reference */
  osmWayId?: string;
  /** Human-readable walkway/corridor segment name for turn-by-turn directions */
  roadName?: string;
  /** Pedestrian surface/path classification */
  pathType?: PathType;
  /** True if segment enters a restricted area (only traversable at origin/destination) */
  restricted?: boolean;
}

export interface BuildingFootprint {
  id: string;
  name: string;
  kind: 'building' | 'park' | 'stadium' | 'restricted';
  osmId: string;
  polygon: LatLngPoint[];
  restricted?: boolean;
}

export interface RouteStep {
  type: 'board' | 'ride' | 'transfer' | 'arrive';
  line: LineId;
  fromStation: Station;
  toStation: Station;
  minutes: number;
  distanceMeters: number;
  stopsCount: number;
  stations: Station[];
}

export interface TurnDirection {
  id: string;
  instruction: string;
  landmarkName: string;
  roadName: string;
  corridor: LineId;
  pathType: PathType;
  distanceMeters: number;
  minutes: number;
  startPoint: LatLngPoint;
  endPoint: LatLngPoint;
  points: LatLngPoint[];
  bearingDeg: number;
  isTransfer?: boolean;
}

export interface RouteResult {
  status: 'found' | 'same-station' | 'no-route';
  from: Station | null;
  to: Station | null;
  totalMinutes: number;
  totalDistanceMeters: number;
  lineChanges: number;
  steps: RouteStep[];
  /** Turn-by-turn pedestrian navigation instructions along intersections */
  turnSteps: TurnDirection[];
  /** Complete ordered sequence of node IDs (stations + intersections) */
  nodeSequence: string[];
  /** Complete stitched polyline coordinates along pedestrian pathways */
  fullPathPoints: LatLngPoint[];
  /** Edge IDs along the optimal path for highlighting on the map */
  activeEdgeIds: string[];
  /** Station IDs along the optimal path */
  activeStationIds: string[];
  /** Interchange station IDs where the user changes lines */
  transferStationIds: string[];
  /** Walking speed in m/s used for time estimates */
  walkingSpeedMps: number;
  /** Optional descriptive label (e.g., "Fastest Walk" or "Via Central Quad") */
  label?: string;
  /** Optional reason when status is 'no-route' */
  errorMessage?: string;
  /** True when origin or destination is inside a restricted zone */
  usesRestrictedAccess?: boolean;
}
