import { useMemo, useRef, useState } from 'react';
import { LineLegend } from './components/LineLegend';
import {
  LocationManager,
  type MapPickTarget,
} from './components/LocationManager';
import { MetroMap } from './components/MetroMap';
import { RoutePlannerBar } from './components/RoutePlannerBar';
import { RouteSheet } from './components/RouteSheet';
import {
  CAMPUS_FOOTPRINTS,
  EDGES,
  INTERSECTIONS,
  STATIONS,
} from './data/campusNetwork';
import type { LatLngPoint, Station, WalkingSpeedPreset } from './types/campus';
import { findCampusRoutes } from './utils/dijkstra';
import { WALKING_SPEED_PRESETS } from './utils/distance';
import {
  buildDynamicCampusEdges,
  clearManagedStations,
  loadManagedStations,
  saveManagedStations,
} from './utils/locationManager';

export function App() {
  const [stations, setStations] = useState<Station[]>(() =>
    loadManagedStations(STATIONS)
  );
  const [fromId, setFromId] = useState<string>('main-gate');
  const [toId, setToId] = useState<string>('');
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState<number>(0);
  const [activeTurnIndex, setActiveTurnIndex] = useState<number | null>(null);
  const [speedPreset, setSpeedPreset] = useState<WalkingSpeedPreset>('normal');
  const [isRecalculating, setIsRecalculating] = useState<boolean>(false);
  const recalcTimerRef = useRef<number | null>(null);
  const [legendOpen, setLegendOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );

  // Admin Location Manager state
  const [managerOpen, setManagerOpen] = useState<boolean>(false);
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(false);
  const [editingStationId, setEditingStationId] = useState<string | null>(null);
  const [pickTarget, setPickTarget] = useState<MapPickTarget>(null);
  const [pickedLocation, setPickedLocation] = useState<LatLngPoint | null>(null);
  const [pickedEntrance, setPickedEntrance] = useState<LatLngPoint | null>(null);

  const walkingSpeedMps = WALKING_SPEED_PRESETS[speedPreset].mps;

  const triggerRecalcFeedback = () => {
    if (recalcTimerRef.current !== null) {
      window.clearTimeout(recalcTimerRef.current);
    }
    setIsRecalculating(true);
    recalcTimerRef.current = window.setTimeout(() => {
      setIsRecalculating(false);
      recalcTimerRef.current = null;
    }, 150);
  };

  const edges = useMemo(
    () =>
      buildDynamicCampusEdges(
        stations,
        STATIONS,
        EDGES,
        INTERSECTIONS,
        CAMPUS_FOOTPRINTS
      ),
    [stations]
  );

  const routes = useMemo(() => {
    if (!fromId || !toId) return [];
    return findCampusRoutes(fromId, toId, stations, edges, {
      intersections: INTERSECTIONS,
      footprints: CAMPUS_FOOTPRINTS,
      walkingSpeedMps,
      maxAlternatives: 3,
    });
  }, [fromId, toId, stations, edges, walkingSpeedMps]);

  const safeRouteIndex =
    selectedRouteIndex < routes.length ? selectedRouteIndex : 0;

  const handleSwap = () => {
    setFromId(toId);
    setToId(fromId);
    setSelectedStation(null);
    setSelectedRouteIndex(0);
    setActiveTurnIndex(null);
    triggerRecalcFeedback();
  };

  const handleClear = () => {
    setFromId('');
    setToId('');
    setSelectedStation(null);
    setSelectedRouteIndex(0);
    setActiveTurnIndex(null);
  };

  const handleSelectStation = (station: Station) => {
    setSelectedStation((prev) => (prev?.id === station.id ? null : station));
  };

  const handleSaveStation = (saved: Station, isNew: boolean) => {
    setStations((prev) => {
      const next = isNew
        ? [...prev, saved]
        : prev.map((s) => (s.id === saved.id ? saved : s));
      saveManagedStations(next);
      return next;
    });
    if (selectedStation?.id === saved.id) {
      setSelectedStation(saved);
    }
    setEditingStationId(null);
    triggerRecalcFeedback();
  };

  const handleDeleteStation = (stationId: string) => {
    setStations((prev) => {
      const next = prev.filter((s) => s.id !== stationId);
      saveManagedStations(next);
      return next;
    });
    if (fromId === stationId) setFromId('');
    if (toId === stationId) setToId('');
    if (selectedStation?.id === stationId) setSelectedStation(null);
    triggerRecalcFeedback();
  };

  const handleResetDefaults = () => {
    clearManagedStations();
    setStations(STATIONS);
    setSelectedStation(null);
    setSelectedRouteIndex(0);
    setActiveTurnIndex(null);
    triggerRecalcFeedback();
  };

  const handlePickMapCoords = (coords: LatLngPoint) => {
    if (pickTarget === 'location') {
      setPickedLocation(coords);
    } else if (pickTarget === 'entrance') {
      setPickedEntrance(coords);
    }
    setPickTarget(null);
  };

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#F4F6F9]">
      {/* Fullscreen Interactive Campus Map */}
      <MetroMap
        stations={stations}
        edges={edges}
        fromId={fromId}
        toId={toId}
        routes={routes}
        selectedRouteIndex={safeRouteIndex}
        selectedStationId={selectedStation?.id ?? null}
        activeTurnIndex={activeTurnIndex}
        pickTarget={pickTarget}
        onSelectStation={handleSelectStation}
        onSelectRouteIndex={(idx) => {
          setSelectedRouteIndex(idx);
          setActiveTurnIndex(null);
        }}
        onPickMapCoords={handlePickMapCoords}
      />

      {/* Top Overlay: Floating Route Planner Bar & Map Key / Manager */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[500] flex flex-col gap-2 p-3 sm:flex-row sm:items-start sm:justify-between sm:p-4">
        <RoutePlannerBar
          stations={stations}
          fromId={fromId}
          toId={toId}
          speedPreset={speedPreset}
          onChangeFrom={(id) => {
            setFromId(id);
            setSelectedStation(null);
            setSelectedRouteIndex(0);
            setActiveTurnIndex(null);
            triggerRecalcFeedback();
          }}
          onChangeTo={(id) => {
            setToId(id);
            setSelectedStation(null);
            setSelectedRouteIndex(0);
            setActiveTurnIndex(null);
            triggerRecalcFeedback();
          }}
          onChangeSpeed={(preset) => {
            setSpeedPreset(preset);
            triggerRecalcFeedback();
          }}
          onSwap={handleSwap}
          onClear={handleClear}
        />

        <div className="flex justify-end">
          <LineLegend
            open={legendOpen}
            onToggle={() => setLegendOpen((v) => !v)}
            onOpenLocationManager={() => {
              setEditingStationId(null);
              setPickedLocation(null);
              setPickedEntrance(null);
              setManagerOpen(true);
            }}
          />
        </div>
      </div>

      {/* Bottom Overlay: Route Summary Sheet / Turn-by-Turn Navigation / Place Card */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[500] flex justify-center sm:justify-start sm:p-4">
        <RouteSheet
          stations={stations}
          routes={routes}
          selectedRouteIndex={safeRouteIndex}
          selectedStation={selectedStation}
          activeTurnIndex={activeTurnIndex}
          isRecalculating={isRecalculating}
          onSelectRouteIndex={(idx) => {
            setSelectedRouteIndex(idx);
            setActiveTurnIndex(null);
          }}
          onChangeTurnIndex={(idx) => setActiveTurnIndex(idx)}
          onCloseSelectedStation={() => setSelectedStation(null)}
          onSetFrom={(id) => {
            setFromId(id);
            setSelectedRouteIndex(0);
            setActiveTurnIndex(null);
            triggerRecalcFeedback();
          }}
          onSetTo={(id) => {
            setToId(id);
            setSelectedRouteIndex(0);
            setActiveTurnIndex(null);
            triggerRecalcFeedback();
          }}
          onClearRoute={handleClear}
          onEditStation={(id) => {
            setEditingStationId(id);
            setPickedLocation(null);
            setPickedEntrance(null);
            setManagerOpen(true);
          }}
        />
      </div>

      {/* Admin Location Manager Drawer */}
      <LocationManager
        key={`${managerOpen}-${editingStationId ?? 'list'}`}
        open={managerOpen}
        adminUnlocked={adminUnlocked}
        stations={stations}
        editingStationId={editingStationId}
        pickTarget={pickTarget}
        pickedLocation={pickedLocation}
        pickedEntrance={pickedEntrance}
        onUnlockAdmin={() => setAdminUnlocked(true)}
        onLockAdmin={() => setAdminUnlocked(false)}
        onClose={() => {
          setManagerOpen(false);
          setEditingStationId(null);
          setPickTarget(null);
          setPickedLocation(null);
          setPickedEntrance(null);
        }}
        onStartPickOnMap={(target) => setPickTarget(target)}
        onClearPickedTarget={(target) => {
          if (target === 'location') setPickedLocation(null);
          else setPickedEntrance(null);
        }}
        onSaveStation={handleSaveStation}
        onDeleteStation={handleDeleteStation}
        onResetDefaults={handleResetDefaults}
      />
    </div>
  );
}

export default App;
