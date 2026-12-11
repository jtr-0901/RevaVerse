import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  Gauge,
  MapPin,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { METRO_LINES, POPULAR_SPOTS } from '../data/campusNetwork';
import type { Station, StationCategory, WalkingSpeedPreset } from '../types/campus';
import { WALKING_SPEED_PRESETS } from '../utils/distance';
import { SEMANTIC_META, getSemanticKind } from '../utils/stationIcons';
import { CategoryIconSvg } from './CategoryIconSvg';

interface RoutePlannerBarProps {
  stations: Station[];
  fromId: string;
  toId: string;
  speedPreset: WalkingSpeedPreset;
  onChangeFrom: (id: string) => void;
  onChangeTo: (id: string) => void;
  onChangeSpeed: (preset: WalkingSpeedPreset) => void;
  onSwap: () => void;
  onClear: () => void;
}

const SEARCH_FILTERS: Array<{ id: 'all' | StationCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'academic', label: 'Blocks' },
  { id: 'dining', label: 'Food' },
  { id: 'facility', label: 'Facilities' },
  { id: 'parking', label: 'Parking' },
  { id: 'sports', label: 'Sports' },
  { id: 'venue', label: 'Landmarks' },
  { id: 'gate', label: 'Gates' },
];

export const RoutePlannerBar: React.FC<RoutePlannerBarProps> = ({
  stations,
  fromId,
  toId,
  speedPreset,
  onChangeFrom,
  onChangeTo,
  onChangeSpeed,
  onSwap,
  onClear,
}) => {
  const [pickingFor, setPickingFor] = useState<'from' | 'to' | null>(null);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | StationCategory>('all');
  const [highlightedIdx, setHighlightedIdx] = useState<number>(0);

  const stationMap = useMemo(
    () => new Map<string, Station>(stations.map((s) => [s.id, s])),
    [stations]
  );

  const fromStation = stationMap.get(fromId);
  const toStation = stationMap.get(toId);
  const hasRouteSelection = Boolean(fromId || toId);

  const filteredStations = useMemo(() => {
    const q = query.trim().toLowerCase();
    const baseList =
      categoryFilter === 'all'
        ? stations
        : stations.filter((s) => s.category === categoryFilter);

    if (!q) return baseList;

    const scored = baseList
      .map((s) => {
        const name = s.name.toLowerCase();
        const shortName = s.shortName.toLowerCase();
        const subtitle = s.subtitle.toLowerCase();
        const highlights = (s.highlights ?? []).join(' ').toLowerCase();

        let score = 0;
        if (shortName.startsWith(q) || name.startsWith(q)) score = 4;
        else if (shortName.includes(q) || name.includes(q)) score = 3;
        else if (highlights.includes(q)) score = 2;
        else if (subtitle.includes(q) || s.category.includes(q)) score = 1;

        return { station: s, score };
      })
      .filter((item) => item.score > 0);

    scored.sort((a, b) => b.score - a.score);
    return scored.map((item) => item.station);
  }, [stations, query, categoryFilter]);

  const handlePickStation = (id: string) => {
    if (pickingFor === 'from') {
      onChangeFrom(id);
    } else if (pickingFor === 'to') {
      onChangeTo(id);
    }
    setPickingFor(null);
    setQuery('');
    setCategoryFilter('all');
    setHighlightedIdx(0);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        Math.min(filteredStations.length - 1, prev + 1)
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && filteredStations.length > 0) {
      e.preventDefault();
      const target = filteredStations[highlightedIdx] ?? filteredStations[0];
      handlePickStation(target.id);
    } else if (e.key === 'Escape') {
      setPickingFor(null);
      setQuery('');
      setCategoryFilter('all');
    }
  };

  return (
    <div className="pointer-events-auto relative w-full sm:w-[420px]">
      {/* Main Floating Search & Route Card */}
      <div className="rounded-2xl bg-white/95 p-3.5 shadow-xl ring-1 ring-slate-200/90 backdrop-blur-md">
        <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/logo.jpg"
              alt="RevaVerse Logo"
              className="h-7 w-7 shrink-0 rounded-lg object-cover shadow-sm ring-1 ring-slate-200"
            />
            <div className="flex items-baseline gap-1.5 min-w-0 truncate">
              <span className="font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
                RevaVerse
              </span>
              <span className="text-xs text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="truncate text-xs font-medium text-slate-500">
                REVA Campus
              </span>
            </div>
          </div>

          {/* Walking speed segmented control */}
          <div
            className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 shrink-0"
            role="group"
            aria-label="Walking speed"
          >
            <Gauge className="ml-1.5 mr-0.5 h-3 w-3 text-slate-500" />
            {(['slow', 'normal', 'brisk'] as WalkingSpeedPreset[]).map(
              (preset) => {
                const active = speedPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChangeSpeed(preset)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition whitespace-nowrap ${
                      active
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {WALKING_SPEED_PRESETS[preset].label}
                  </button>
                );
              }
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Route connector markers */}
          <div className="flex flex-col items-center justify-center gap-1 pl-1">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-blue-600 bg-white" />
            <span className="h-6 w-0.5 rounded-full bg-slate-300" />
            <MapPin className="h-3.5 w-3.5 text-red-600" />
          </div>

          {/* From & To Selectors */}
          <div className="flex flex-1 flex-col gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setPickingFor(pickingFor === 'from' ? null : 'from');
                setQuery('');
                setHighlightedIdx(0);
              }}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition ${
                pickingFor === 'from'
                  ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-100'
                  : 'border-slate-200 bg-slate-50/80 hover:bg-slate-100/80'
              }`}
            >
              <span className="truncate font-medium text-slate-800">
                <span className="mr-1.5 text-xs font-normal text-slate-400">
                  From
                </span>
                {fromStation?.shortName ?? 'Choose starting point'}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => {
                setPickingFor(pickingFor === 'to' ? null : 'to');
                setQuery('');
                setHighlightedIdx(0);
              }}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition ${
                pickingFor === 'to'
                  ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-100'
                  : 'border-slate-200 bg-slate-50/80 hover:bg-slate-100/80'
              }`}
            >
              <span className="truncate font-medium text-slate-800">
                <span className="mr-1.5 text-xs font-normal text-slate-400">
                  To
                </span>
                {toStation?.shortName ?? 'Choose destination'}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          </div>

          {/* Swap & Clear Actions */}
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onSwap}
              aria-label="Swap start and destination"
              title="Swap From and To"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 active:scale-95"
            >
              <ArrowUpDown className="h-4 w-4" />
            </button>
            {hasRouteSelection && (
              <button
                type="button"
                onClick={() => {
                  setPickingFor(null);
                  setQuery('');
                  onClear();
                }}
                aria-label="Clear route"
                title="Clear route"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-red-50 hover:text-red-600 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Quick Destination Buttons */}
        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 thin-scrollbar">
          {POPULAR_SPOTS.filter((spot) => stationMap.has(spot.id)).map(
            (spot) => {
              const active = toId === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => {
                    onChangeTo(spot.id);
                    setPickingFor(null);
                  }}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {spot.label}
                </button>
              );
            }
          )}
        </div>
      </div>

      {/* Autocomplete Search & Category Picker */}
      {pickingFor && (
        <div className="mt-2 overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3.5 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlightedIdx(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={
                pickingFor === 'from'
                  ? 'Search starting block, parking, gate...'
                  : 'Search destination (Health Care, Mess, RBS, Parking...)'
              }
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setHighlightedIdx(0);
                }}
                aria-label="Clear search query"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setPickingFor(null)}
              aria-label="Close station picker"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Category filter tabs */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-100 bg-slate-50/70 px-3 py-1.5 thin-scrollbar">
            {SEARCH_FILTERS.map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(tab.id);
                    setHighlightedIdx(0);
                  }}
                  className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto thin-scrollbar">
            {filteredStations.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500">
                No campus spot matches &ldquo;{query}&rdquo;. Try Main Gate,
                REVA Temple, Saugandhika, Central Library, or Food Court.
              </div>
            ) : (
              filteredStations.map((st, idx) => {
                const isSelected =
                  (pickingFor === 'from' && st.id === fromId) ||
                  (pickingFor === 'to' && st.id === toId);
                const isHighlighted = idx === highlightedIdx;
                const kind = getSemanticKind(st);
                const meta = SEMANTIC_META[kind];

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handlePickStation(st.id)}
                    className={`flex min-h-[52px] w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-blue-50/60 ${
                      isSelected
                        ? 'bg-blue-50/90'
                        : isHighlighted
                          ? 'bg-slate-50'
                          : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3 pr-2">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80"
                        style={{
                          backgroundColor: meta.bgTint,
                          color: meta.color,
                        }}
                      >
                        <CategoryIconSvg kind={kind} size={15} />
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {st.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate text-xs text-slate-500">
                          <span className="truncate">{st.subtitle}</span>
                          {st.restricted && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-amber-700">
                                <ShieldAlert className="h-3 w-3" />
                                Restricted
                              </span>
                            </>
                          )}
                          {st.disconnected && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="shrink-0 font-medium text-slate-400">
                                External
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {st.lines.map((lineId) => (
                        <span
                          key={lineId}
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: METRO_LINES[lineId].color }}
                          title={METRO_LINES[lineId].name}
                        />
                      ))}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
