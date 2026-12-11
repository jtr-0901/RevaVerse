import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Crosshair,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  CAMPUS_FOOTPRINTS,
  LINE_ORDER,
  METRO_LINES,
} from '../data/campusNetwork';
import type {
  LatLngPoint,
  LineId,
  Station,
  StationCategory,
} from '../types/campus';
import {
  CATEGORY_LABELS,
  SEMANTIC_META,
  getSemanticKind,
} from '../utils/stationIcons';
import {
  type StationDraft,
  findDuplicateStations,
  slugifyStationId,
  validateStationDraft,
} from '../utils/locationManager';

export type MapPickTarget = 'location' | 'entrance' | null;

interface LocationManagerProps {
  open: boolean;
  adminUnlocked: boolean;
  stations: Station[];
  editingStationId: string | null;
  pickTarget: MapPickTarget;
  pickedLocation: LatLngPoint | null;
  pickedEntrance: LatLngPoint | null;
  onUnlockAdmin: () => void;
  onLockAdmin: () => void;
  onClose: () => void;
  onStartPickOnMap: (target: MapPickTarget) => void;
  onClearPickedTarget: (target: 'location' | 'entrance') => void;
  onSaveStation: (station: Station, isNew: boolean) => void;
  onDeleteStation: (stationId: string) => void;
  onResetDefaults: () => void;
}

const EMPTY_DRAFT: StationDraft = {
  name: '',
  shortName: '',
  subtitle: '',
  category: 'academic',
  lat: '13.116000',
  lng: '77.635200',
  accessLat: '13.116059',
  accessLng: '77.634880',
  lines: ['green'],
  restricted: false,
  disconnected: false,
  highlightsText: '',
};

function stationToDraft(st: Station): StationDraft {
  return {
    id: st.id,
    name: st.name,
    shortName: st.shortName,
    subtitle: st.subtitle,
    category: st.category,
    lat: st.lat.toFixed(6),
    lng: st.lng.toFixed(6),
    accessLat: (st.accessLat ?? st.lat).toFixed(6),
    accessLng: (st.accessLng ?? st.lng).toFixed(6),
    lines: [...st.lines],
    restricted: Boolean(st.restricted),
    disconnected: Boolean(st.disconnected),
    highlightsText: (st.highlights ?? []).join(', '),
  };
}

export const LocationManager: React.FC<LocationManagerProps> = ({
  open,
  adminUnlocked,
  stations,
  editingStationId,
  pickTarget,
  pickedLocation,
  pickedEntrance,
  onUnlockAdmin,
  onLockAdmin,
  onClose,
  onStartPickOnMap,
  onClearPickedTarget,
  onSaveStation,
  onDeleteStation,
  onResetDefaults,
}) => {
  const initialStation = editingStationId
    ? stations.find((s) => s.id === editingStationId)
    : undefined;

  const [search, setSearch] = useState('');
  const [activeEditId, setActiveEditId] = useState<string | null>(
    initialStation?.id ?? null
  );
  const [isCreating, setIsCreating] = useState(false);
  const [draft, setDraft] = useState<StationDraft>(() =>
    initialStation ? stationToDraft(initialStation) : EMPTY_DRAFT
  );
  const [adminConfirmInput, setAdminConfirmInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const effectiveDraft: StationDraft = useMemo(
    () => ({
      ...draft,
      lat: pickedLocation ? pickedLocation[0].toFixed(6) : draft.lat,
      lng: pickedLocation ? pickedLocation[1].toFixed(6) : draft.lng,
      accessLat: pickedEntrance
        ? pickedEntrance[0].toFixed(6)
        : draft.accessLat,
      accessLng: pickedEntrance
        ? pickedEntrance[1].toFixed(6)
        : draft.accessLng,
    }),
    [draft, pickedLocation, pickedEntrance]
  );

  const duplicates = useMemo(() => findDuplicateStations(stations), [stations]);

  const filteredStations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return stations;
    return stations.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.shortName.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q) ||
        s.category.includes(q)
    );
  }, [stations, search]);

  const validation = useMemo(() => {
    if (!isCreating && !activeEditId) {
      return { valid: true, errors: [], warnings: [] };
    }
    return validateStationDraft(
      effectiveDraft,
      stations,
      CAMPUS_FOOTPRINTS,
      isCreating ? null : activeEditId
    );
  }, [effectiveDraft, stations, isCreating, activeEditId]);

  if (!open) return null;

  if (pickTarget) {
    return (
      <div className="pointer-events-auto fixed bottom-6 left-1/2 z-[650] -translate-x-1/2 w-[calc(100%-24px)] max-w-md rounded-2xl bg-slate-900 px-4 py-3 text-white shadow-2xl ring-1 ring-slate-700">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Crosshair className="h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <div className="font-display text-sm font-bold">
                {pickTarget === 'location'
                  ? 'Tap map to set building pin'
                  : 'Tap walkway to set accessible entrance'}
              </div>
              <p className="text-xs text-slate-300">
                Click directly on the REVA campus map to capture coordinates.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onStartPickOnMap(null)}
            className="min-h-[40px] rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 whitespace-nowrap"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const handleOpenCreate = () => {
    onClearPickedTarget('location');
    onClearPickedTarget('entrance');
    setIsCreating(true);
    setActiveEditId(null);
    setDraft(EMPTY_DRAFT);
    setSavedNotice(null);
  };

  const handleOpenEdit = (station: Station) => {
    onClearPickedTarget('location');
    onClearPickedTarget('entrance');
    setIsCreating(false);
    setActiveEditId(station.id);
    setDraft(stationToDraft(station));
    setSavedNotice(null);
  };

  const toggleLine = (lineId: LineId) => {
    setDraft((prev) => {
      const exists = prev.lines.includes(lineId);
      const next = exists
        ? prev.lines.filter((l) => l !== lineId)
        : [...prev.lines, lineId];
      return { ...prev, lines: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.valid) return;

    const existingIds = new Set(stations.map((s) => s.id));
    const existingStation = activeEditId
      ? stations.find((s) => s.id === activeEditId)
      : undefined;

    const id = isCreating
      ? slugifyStationId(effectiveDraft.shortName.trim(), existingIds)
      : activeEditId!;

    const lat = Number(effectiveDraft.lat);
    const lng = Number(effectiveDraft.lng);
    const accessLat = effectiveDraft.accessLat.trim()
      ? Number(effectiveDraft.accessLat)
      : lat;
    const accessLng = effectiveDraft.accessLng.trim()
      ? Number(effectiveDraft.accessLng)
      : lng;
    const highlights = effectiveDraft.highlightsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const updated: Station = {
      id,
      name: effectiveDraft.name.trim(),
      shortName: effectiveDraft.shortName.trim(),
      subtitle:
        effectiveDraft.subtitle.trim() || 'REVA University Campus Location',
      category: effectiveDraft.category,
      iconKind: existingStation?.iconKind,
      lat,
      lng,
      accessLat,
      accessLng,
      osmRef: existingStation?.osmRef,
      restricted: effectiveDraft.restricted,
      disconnected: effectiveDraft.disconnected,
      isCustom: isCreating ? true : existingStation?.isCustom,
      lines: effectiveDraft.lines,
      highlights,
    };

    onSaveStation(updated, isCreating);
    onClearPickedTarget('location');
    onClearPickedTarget('entrance');
    setSavedNotice(
      isCreating
        ? `Added "${updated.shortName}" and linked to walkable path network.`
        : `Updated "${updated.shortName}" coordinates and details.`
    );
    setIsCreating(false);
    setActiveEditId(null);
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminConfirmInput.trim().toUpperCase() === 'ADMIN') {
      setUnlockError('');
      setAdminConfirmInput('');
      onUnlockAdmin();
    } else {
      setUnlockError('Type ADMIN to confirm campus map editor access.');
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-[650] flex items-end justify-end bg-slate-900/40 backdrop-blur-[2px] sm:items-stretch">
      <div className="flex h-[88dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:h-full sm:max-w-[460px] sm:rounded-none">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Campus Location Manager
            </h2>
            <p className="text-xs text-slate-500">
              {stations.length} mapped spots · Verified coordinates &amp; entrances
            </p>
          </div>
          <div className="flex items-center gap-2">
            {adminUnlocked && (
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setActiveEditId(null);
                  onLockAdmin();
                }}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Lock className="h-3.5 w-3.5" />
                Lock
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setActiveEditId(null);
                onStartPickOnMap(null);
                onClose();
              }}
              aria-label="Close Location Manager"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!adminUnlocked ? (
          <div className="flex flex-1 flex-col justify-between overflow-y-auto p-5">
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                  Administrator Verification Required
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Location coordinates, entrances, and building categories are
                  locked to prevent accidental changes. Unlock Admin Mode to add,
                  relocate, deduplicate, or re-anchor campus pins on the map.
                </p>

                <form onSubmit={handleUnlockSubmit} className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="admin-confirm-code"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Confirmation phrase (type{' '}
                      <span className="font-mono">ADMIN</span>)
                    </label>
                    <input
                      id="admin-confirm-code"
                      type="text"
                      value={adminConfirmInput}
                      onChange={(e) => {
                        setAdminConfirmInput(e.target.value);
                        setUnlockError('');
                      }}
                      placeholder="ADMIN"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    {unlockError && (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {unlockError}
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Unlock className="h-4 w-4" />
                    Enable Admin Editor
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="text-xs font-semibold text-slate-800">
                  Dataset Health Check
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {duplicates.length === 0
                    ? 'Zero duplicate campus locations detected across all mapped coordinates.'
                    : `${duplicates.length} potential duplicate location(s) detected.`}
                </p>
              </div>
            </div>
          </div>
        ) : isCreating || activeEditId ? (
          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto p-5 thin-scrollbar">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  {isCreating ? 'Add Campus Location' : 'Edit Campus Location'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setActiveEditId(null);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Back to List
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={effectiveDraft.name}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. REVA Temple"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Map Label
                  </label>
                  <input
                    type="text"
                    value={effectiveDraft.shortName}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        shortName: e.target.value,
                      }))
                    }
                    placeholder="e.g. REVA Temple"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    value={effectiveDraft.category}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        category: e.target.value as StationCategory,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    {(Object.keys(CATEGORY_LABELS) as StationCategory[]).map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Description / Departments
                  </label>
                  <input
                    type="text"
                    value={effectiveDraft.subtitle}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, subtitle: e.target.value }))
                    }
                    placeholder="e.g. Campus Temple · First North Square"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Pin Coordinates + Interactive Map Picker */}
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Building / Landmark Pin Coordinates
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartPickOnMap('location')}
                    className="flex min-h-[34px] items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    Pick on Map
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500">
                      Latitude
                    </label>
                    <input
                      type="text"
                      value={effectiveDraft.lat}
                      onChange={(e) => {
                        onClearPickedTarget('location');
                        setDraft((prev) => ({
                          ...prev,
                          lat: e.target.value,
                          lng: effectiveDraft.lng,
                        }));
                      }}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500">
                      Longitude
                    </label>
                    <input
                      type="text"
                      value={effectiveDraft.lng}
                      onChange={(e) => {
                        onClearPickedTarget('location');
                        setDraft((prev) => ({
                          ...prev,
                          lat: effectiveDraft.lat,
                          lng: e.target.value,
                        }));
                      }}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Accessible Entrance + Interactive Map Picker */}
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Walkable Entrance Coordinates
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartPickOnMap('entrance')}
                    className="flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    Pick Entrance
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500">
                      Entrance Lat
                    </label>
                    <input
                      type="text"
                      value={effectiveDraft.accessLat}
                      onChange={(e) => {
                        onClearPickedTarget('entrance');
                        setDraft((prev) => ({
                          ...prev,
                          accessLat: e.target.value,
                          accessLng: effectiveDraft.accessLng,
                        }));
                      }}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500">
                      Entrance Lng
                    </label>
                    <input
                      type="text"
                      value={effectiveDraft.accessLng}
                      onChange={(e) => {
                        onClearPickedTarget('entrance');
                        setDraft((prev) => ({
                          ...prev,
                          accessLat: effectiveDraft.accessLat,
                          accessLng: e.target.value,
                        }));
                      }}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Corridor Lines */}
              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  Corridor Lines
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {LINE_ORDER.map((lineId) => {
                    const line = METRO_LINES[lineId];
                    const selected = effectiveDraft.lines.includes(lineId);
                    return (
                      <button
                        key={lineId}
                        type="button"
                        onClick={() => toggleLine(lineId)}
                        className={`flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          selected
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: line.color }}
                        />
                        {line.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={effectiveDraft.restricted}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        restricted: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  Restricted access (no pass-through)
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={effectiveDraft.disconnected}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        disconnected: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  Outside walkable network
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Search Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={effectiveDraft.highlightsText}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      highlightsText: e.target.value,
                    }))
                  }
                  placeholder="e.g. Auditorium, First Floor, Labs"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {validation.errors.length > 0 && (
                <div className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {validation.errors.map((err) => (
                    <div key={err} className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{err}</span>
                    </div>
                  ))}
                </div>
              )}

              {validation.warnings.length > 0 && (
                <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  {validation.warnings.map((warn) => (
                    <div key={warn} className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{warn}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-5 py-3.5">
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setActiveEditId(null);
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!validation.valid}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-45"
              >
                <Check className="h-4 w-4" />
                Save Validated Location
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="space-y-3 border-b border-slate-100 p-4">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter campus locations..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Add Spot
                </button>
              </div>

              {savedNotice && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  {savedNotice}
                </div>
              )}

              {duplicates.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    Duplicate Locations Detected ({duplicates.length})
                  </div>
                  {duplicates.map((dup) => (
                    <div
                      key={`${dup.primary.id}-${dup.duplicate.id}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{dup.reason}</span>
                      <button
                        type="button"
                        onClick={() => onDeleteStation(dup.duplicate.id)}
                        className="shrink-0 font-semibold text-red-700 hover:underline"
                      >
                        Remove Duplicate
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-4 thin-scrollbar">
              {filteredStations.map((st) => {
                const kind = getSemanticKind(st);
                const meta = SEMANTIC_META[kind];
                return (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {st.shortName}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {meta.label}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate pl-4.5 font-mono text-[11px] tabular-nums text-slate-500">
                        {st.lat.toFixed(6)}, {st.lng.toFixed(6)}
                        {st.accessLat !== undefined &&
                        st.accessLng !== undefined
                          ? ` · Gate ${st.accessLat.toFixed(5)}, ${st.accessLng.toFixed(5)}`
                          : ''}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(st)}
                        aria-label={`Edit ${st.shortName}`}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteStation(st.id)}
                        aria-label={`Remove ${st.shortName}`}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
              <span className="text-xs text-slate-500">
                Changes saved locally in browser
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setSavedNotice('Restored verified OpenStreetMap campus defaults.');
                }}
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset OSM Defaults
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
