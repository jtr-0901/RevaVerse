import React from 'react';
import { Layers, SlidersHorizontal, X } from 'lucide-react';
import { LINE_ORDER, METRO_LINES } from '../data/campusNetwork';
import { SEMANTIC_META, type SemanticStationKind } from '../utils/stationIcons';

interface LineLegendProps {
  open: boolean;
  onToggle: () => void;
  onOpenLocationManager: () => void;
}

const LEGEND_KINDS: SemanticStationKind[] = [
  'gate',
  'security',
  'academic',
  'medical',
  'dining',
  'cafe',
  'parking',
  'faculty-parking',
  'residential',
  'hotel',
  'library',
  'sports',
];

export const LineLegend: React.FC<LineLegendProps> = ({
  open,
  onToggle,
  onOpenLocationManager,
}) => {
  return (
    <div className="pointer-events-auto flex items-center gap-2">
      <button
        type="button"
        onClick={onOpenLocationManager}
        className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-md ring-1 ring-slate-200/90 backdrop-blur-md transition hover:bg-slate-50 active:scale-95 whitespace-nowrap"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-slate-600" />
        <span className="hidden sm:inline">Manage Locations</span>
        <span className="sm:hidden">Manage</span>
      </button>

      {!open ? (
        <button
          type="button"
          onClick={onToggle}
          className="flex min-h-[40px] items-center gap-2 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-md ring-1 ring-slate-200/90 backdrop-blur-md transition hover:bg-slate-50 active:scale-95 whitespace-nowrap"
        >
          <Layers className="h-3.5 w-3.5 text-blue-600" />
          <span>Map Key</span>
          <span className="flex items-center gap-1">
            {LINE_ORDER.map((id) => (
              <span
                key={id}
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: METRO_LINES[id].color }}
              />
            ))}
          </span>
        </button>
      ) : (
        <div className="w-72 rounded-2xl bg-white/95 p-4 shadow-xl ring-1 ring-slate-200/90 backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-blue-600" />
              <span className="font-display text-xs font-bold tracking-wide text-slate-800">
                Campus Map Legend
              </span>
            </div>
            <button
              type="button"
              onClick={onToggle}
              aria-label="Close legend"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2">
            {LINE_ORDER.map((id) => {
              const line = METRO_LINES[id];
              return (
                <div key={id} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 h-2 w-5 shrink-0 rounded-full"
                    style={{ backgroundColor: line.color }}
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="text-xs font-semibold text-slate-800">
                      {line.name}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {line.corridor}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <div className="mb-2 text-[11px] font-semibold text-slate-600">
              Location Categories
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px] text-slate-600">
              {LEGEND_KINDS.map((kind) => {
                const meta = SEMANTIC_META[kind];
                return (
                  <div key={kind} className="flex items-center gap-1.5 truncate">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="truncate">{meta.label.split(' / ')[0]}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-slate-500" />
              Alt Route
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-red-500 bg-red-500/15" />
              Restricted Zone
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
