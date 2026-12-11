import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Footprints,
  Loader2,
  Navigation,
  Pencil,
  Repeat,
  ShieldAlert,
  X,
} from 'lucide-react';
import { METRO_LINES } from '../data/campusNetwork';
import type { RouteResult, Station } from '../types/campus';
import { SEMANTIC_META, getSemanticKind } from '../utils/stationIcons';

interface RouteSheetProps {
  stations: Station[];
  routes: RouteResult[];
  selectedRouteIndex: number;
  selectedStation: Station | null;
  activeTurnIndex: number | null;
  isRecalculating?: boolean;
  onSelectRouteIndex: (index: number) => void;
  onChangeTurnIndex: (index: number | null) => void;
  onCloseSelectedStation: () => void;
  onSetFrom: (id: string) => void;
  onSetTo: (id: string) => void;
  onClearRoute: () => void;
  onEditStation: (stationId: string) => void;
}

export const RouteSheet: React.FC<RouteSheetProps> = ({
  stations,
  routes,
  selectedRouteIndex,
  selectedStation,
  activeTurnIndex,
  isRecalculating = false,
  onSelectRouteIndex,
  onChangeTurnIndex,
  onCloseSelectedStation,
  onSetFrom,
  onSetTo,
  onClearRoute,
  onEditStation,
}) => {
  const [expanded, setExpanded] = useState(false);

  const route = routes[selectedRouteIndex] ?? routes[0] ?? null;

  // 1. Place quick card when user taps a marker directly on the map
  if (selectedStation) {
    const kind = getSemanticKind(selectedStation);
    const meta = SEMANTIC_META[kind];

    return (
      <div className="pointer-events-auto w-full sm:w-[420px] rounded-t-3xl sm:rounded-2xl bg-white/95 p-4 shadow-2xl ring-1 ring-slate-200/90 backdrop-blur-md">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span className="font-semibold" style={{ color: meta.color }}>
                {meta.label}
              </span>
              {selectedStation.lines.map((lineId) => (
                <React.Fragment key={lineId}>
                  <span aria-hidden="true">·</span>
                  <span
                    className="font-semibold"
                    style={{ color: METRO_LINES[lineId].textColor }}
                  >
                    {METRO_LINES[lineId].shortName}
                  </span>
                </React.Fragment>
              ))}
              {selectedStation.restricted && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                    <ShieldAlert className="h-3 w-3" />
                    Restricted
                  </span>
                </>
              )}
            </div>

            <h3 className="mt-1 font-display text-base font-bold text-slate-900">
              {selectedStation.name}
            </h3>
            <p className="text-xs text-slate-500">{selectedStation.subtitle}</p>
            <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
              {selectedStation.lat.toFixed(6)}°N, {selectedStation.lng.toFixed(6)}°E
            </p>
          </div>

          <button
            type="button"
            onClick={onCloseSelectedStation}
            aria-label="Close spot details"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {selectedStation.highlights && selectedStation.highlights.length > 0 && (
          <div className="mt-2 text-xs text-slate-500">
            {selectedStation.highlights.join(' · ')}
          </div>
        )}

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onSetFrom(selectedStation.id);
              onCloseSelectedStation();
            }}
            className="min-h-[44px] flex-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 active:scale-[0.98]"
          >
            Start Here
          </button>
          <button
            type="button"
            onClick={() => {
              onSetTo(selectedStation.id);
              onCloseSelectedStation();
            }}
            className="min-h-[44px] flex-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98]"
          >
            Walk Here
          </button>
          <button
            type="button"
            onClick={() => onEditStation(selectedStation.id)}
            title="Edit location coordinates"
            aria-label="Edit location coordinates"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-blue-600"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // 2. Browsing state when route was cleared
  if (!route) {
    return (
      <div className="pointer-events-auto w-full sm:w-[420px] rounded-t-3xl sm:rounded-2xl bg-white/95 p-4 shadow-2xl ring-1 ring-slate-200/90 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-sm font-bold text-slate-900">
              Explore REVA University Campus
            </div>
            <p className="text-xs text-slate-500">
              Choose a destination above or tap any campus marker to start walking navigation.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 3. Same From & To
  if (route.status === 'same-station') {
    return (
      <div className="pointer-events-auto w-full sm:w-[420px] rounded-t-3xl sm:rounded-2xl bg-white/95 p-4 shadow-2xl ring-1 ring-slate-200/90 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-slate-900">
                You&apos;re already at {route.from?.shortName ?? 'this location'}
              </div>
              <p className="text-xs text-slate-500">
                0 min walk · Select a different destination to start navigation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearRoute}
            aria-label="Clear selection"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // 4. No Route Found (disconnected or invalid)
  if (route.status === 'no-route') {
    return (
      <div className="pointer-events-auto w-full sm:w-[420px] rounded-t-3xl sm:rounded-2xl bg-white/95 p-4 shadow-2xl ring-1 ring-slate-200/90 backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-slate-900">
                No campus walking route found
              </div>
              <p className="text-xs text-slate-500">
                {route.errorMessage ??
                  'Could not find a connected pedestrian pathway between these spots.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearRoute}
            aria-label="Clear selection"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // 5. Active Step-by-Step Navigation HUD Mode
  if (activeTurnIndex !== null && route.turnSteps.length > 0) {
    const safeIdx = Math.min(activeTurnIndex, route.turnSteps.length - 1);
    const currentStep = route.turnSteps[safeIdx];
    const nextStep = route.turnSteps[safeIdx + 1] ?? null;
    const isLast = safeIdx === route.turnSteps.length - 1;
    const lineColor = METRO_LINES[currentStep.corridor].color;

    return (
      <div className="pointer-events-auto w-full sm:w-[420px] overflow-hidden rounded-t-3xl sm:rounded-2xl bg-slate-900 text-white shadow-2xl ring-1 ring-slate-800">
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-400 tabular-nums">
              <Navigation className="h-3.5 w-3.5" />
              Step {safeIdx + 1} of {route.turnSteps.length}
            </span>
            <button
              type="button"
              onClick={() => onChangeTurnIndex(null)}
              className="min-h-[36px] rounded-lg bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Exit Navigation
            </button>
          </div>

          <div className="mt-2.5 flex items-start gap-3">
            <div
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: lineColor }}
            >
              <Footprints className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-base font-bold leading-snug text-white">
                {currentStep.instruction}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300 tabular-nums">
                <span className="font-semibold text-emerald-300">
                  {currentStep.distanceMeters} m
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {currentStep.minutes < 0.2 ? '< 0.2' : currentStep.minutes} min
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate text-slate-400">
                  Toward {isLast ? route.to?.shortName : currentStep.landmarkName}
                </span>
              </div>
            </div>
          </div>

          {nextStep ? (
            <div className="mt-3 rounded-xl bg-slate-800/90 px-3 py-2 text-xs text-slate-300">
              <span className="font-semibold text-slate-400">Next: </span>
              {nextStep.instruction} ({nextStep.distanceMeters} m)
            </div>
          ) : (
            <div className="mt-3 rounded-xl bg-emerald-950/80 px-3 py-2 text-xs text-emerald-300 ring-1 ring-emerald-800/60">
              Final leg — arrive at{' '}
              <strong className="text-white">{route.to?.name}</strong>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => onChangeTurnIndex(Math.max(0, safeIdx - 1))}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-slate-800 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={() => onChangeTurnIndex(null)}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-4 w-4" />
                Finish Walk
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onChangeTurnIndex(
                    Math.min(route.turnSteps.length - 1, safeIdx + 1)
                  )
                }
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
              >
                Next Step
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const stationLookup = new Map(stations.map((s) => [s.id, s]));
  const intermediateNames = route.activeStationIds
    .slice(1, -1)
    .map((id) => stationLookup.get(id)?.shortName)
    .filter((name): name is string => Boolean(name));

  return (
    <div className="pointer-events-auto w-full sm:w-[420px] overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white/95 shadow-2xl ring-1 ring-slate-200/90 backdrop-blur-md">
      {/* Alternative route switcher */}
      {routes.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/80 px-3.5 py-2 thin-scrollbar">
          {routes.map((cand, idx) => {
            if (cand.status !== 'found') return null;
            const active = idx === selectedRouteIndex;
            return (
              <button
                key={`alt-route-${idx}`}
                type="button"
                onClick={() => onSelectRouteIndex(idx)}
                className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition tabular-nums whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                {cand.label ?? `Route ${idx + 1}`} · {cand.totalMinutes}m (
                {cand.totalDistanceMeters}m)
              </button>
            );
          })}
        </div>
      )}

      {/* Route Summary Header */}
      <div className="px-4 pt-2.5 pb-3.5">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex flex-1 items-center gap-3 text-left min-w-0"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              {isRecalculating ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Footprints className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
                <span className="font-display text-xl font-extrabold text-slate-900">
                  {route.totalMinutes} min
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  {route.totalDistanceMeters} m
                </span>
                <span className="text-xs text-slate-400" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-medium text-emerald-700">
                  {route.walkingSpeedMps} m/s
                </span>
              </div>

              <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
                <span className="truncate font-medium text-slate-700">
                  {route.from?.shortName} → {route.to?.shortName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="flex shrink-0 items-center gap-1">
                  <Repeat className="h-3 w-3" />
                  {route.lineChanges === 0
                    ? 'Direct'
                    : `${route.lineChanges} ${
                        route.lineChanges === 1 ? 'change' : 'changes'
                      }`}
                </span>
              </div>

              {intermediateNames.length > 0 && (
                <div className="mt-0.5 truncate text-[11px] text-slate-500">
                  Via {intermediateNames.join(' · ')}
                </div>
              )}
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            {route.turnSteps.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeTurnIndex(0)}
                className="flex min-h-[44px] items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 whitespace-nowrap"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Start</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Hide directions' : 'Show directions'}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              {expanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {route.usesRestrictedAccess && (
          <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              Includes restricted campus gate access strictly for your start or
              destination.
            </span>
          </div>
        )}
      </div>

      {/* Expandable Turn-by-Turn Pedestrian Directions */}
      {expanded && (
        <div className="max-h-64 sm:max-h-72 space-y-2 overflow-y-auto border-t border-slate-100 px-4 py-3 thin-scrollbar">
          {route.turnSteps.map((turn, idx) => {
            const line = METRO_LINES[turn.corridor];
            return (
              <button
                key={turn.id}
                type="button"
                onClick={() => onChangeTurnIndex(idx)}
                className="flex w-full items-start gap-3 rounded-xl p-2 text-left transition hover:bg-slate-50"
              >
                <div className="mt-0.5 flex flex-col items-center">
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm"
                    style={{ backgroundColor: line.color }}
                  >
                    {idx + 1}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {turn.instruction}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-slate-700">
                      {turn.distanceMeters} m
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="tabular-nums">
                      {turn.minutes < 0.2 ? '< 0.2' : turn.minutes} min
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{turn.pathType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">
                      to{' '}
                      {idx === route.turnSteps.length - 1
                        ? route.to?.shortName
                        : turn.landmarkName}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
