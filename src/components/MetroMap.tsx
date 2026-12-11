import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import {
  CAMPUS_BOUNDARY_POLYGON,
  CAMPUS_BOUNDS,
  CAMPUS_CENTER,
  CAMPUS_FOOTPRINTS,
  CAMPUS_MAX_BOUNDS,
  INTERSECTIONS,
  METRO_LINES,
} from '../data/campusNetwork';
import type { Edge, LatLngPoint, RouteResult, Station } from '../types/campus';
import { SEMANTIC_META, getSemanticKind } from '../utils/stationIcons';
import type { MapPickTarget } from './LocationManager';

interface MetroMapProps {
  stations: Station[];
  edges: Edge[];
  fromId: string;
  toId: string;
  routes: RouteResult[];
  selectedRouteIndex: number;
  selectedStationId: string | null;
  activeTurnIndex: number | null;
  pickTarget: MapPickTarget;
  onSelectStation: (station: Station) => void;
  onSelectRouteIndex: (index: number) => void;
  onPickMapCoords: (coords: LatLngPoint) => void;
}

function buildCategoryDivIcon(
  station: Station,
  opts: {
    isFrom: boolean;
    isTo: boolean;
    isSelected: boolean;
    isOnRoute: boolean;
    dimmed: boolean;
  }
): L.DivIcon {
  const kind = getSemanticKind(station);
  const meta = SEMANTIC_META[kind];
  const size = opts.isFrom || opts.isTo ? 34 : opts.isSelected || opts.isOnRoute ? 28 : 24;
  const iconPx = opts.isFrom || opts.isTo ? 16 : 13;

  const ringColor = opts.isTo
    ? '#DC2626'
    : opts.isFrom
      ? '#1D4ED8'
      : opts.isSelected
        ? '#0F172A'
        : station.disconnected
          ? '#94A3B8'
          : meta.color;

  const fillColor = opts.isTo
    ? '#DC2626'
    : opts.isFrom
      ? '#1D4ED8'
      : '#FFFFFF';

  const strokeColor = opts.isTo || opts.isFrom ? '#FFFFFF' : ringColor;
  const opacity = opts.dimmed ? 0.52 : 1;
  const shadow =
    opts.isFrom || opts.isTo || opts.isSelected
      ? '0 4px 12px rgba(15, 23, 42, 0.28)'
      : '0 2px 6px rgba(15, 23, 42, 0.2)';

  const haloStyle =
    opts.isFrom || opts.isTo || opts.isSelected
      ? `box-shadow: 0 0 0 4px ${
          opts.isTo
            ? 'rgba(220, 38, 38, 0.24)'
            : opts.isFrom
              ? 'rgba(29, 78, 216, 0.24)'
              : 'rgba(15, 23, 42, 0.16)'
        }, ${shadow};`
      : `box-shadow: ${shadow};`;

  const html = `
    <div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${fillColor};
      border:${opts.isFrom || opts.isTo ? 2.5 : 2}px solid ${opts.isFrom || opts.isTo ? '#FFFFFF' : ringColor};
      display:flex;
      align-items:center;
      justify-content:center;
      opacity:${opacity};
      ${haloStyle}
      box-sizing:border-box;
    ">
      <svg width="${iconPx}" height="${iconPx}" viewBox="0 0 24 24" fill="none" stroke="${strokeColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        ${meta.svgPath}
      </svg>
    </div>
  `;

  return L.divIcon({
    className: 'revaverse-div-icon',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    tooltipAnchor: [0, -(size / 2 + 2)],
  });
}

export const MetroMap: React.FC<MetroMapProps> = ({
  stations,
  edges,
  fromId,
  toId,
  routes,
  selectedRouteIndex,
  selectedStationId,
  activeTurnIndex,
  pickTarget,
  onSelectStation,
  onSelectRouteIndex,
  onPickMapCoords,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const footprintLayerRef = useRef<L.LayerGroup | null>(null);
  const networkLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectStation);
  const onSelectRouteRef = useRef(onSelectRouteIndex);
  const onPickMapRef = useRef(onPickMapCoords);
  const pickTargetRef = useRef(pickTarget);
  const lastFittedKeyRef = useRef<string>('');

  useEffect(() => {
    onSelectRef.current = onSelectStation;
    onSelectRouteRef.current = onSelectRouteIndex;
    onPickMapRef.current = onPickMapCoords;
    pickTargetRef.current = pickTarget;
  });

  const activeRoute = routes[selectedRouteIndex] ?? routes[0] ?? null;

  // Initialize Leaflet map once with campus boundaries & smooth zoom physics
  useEffect(() => {
    const containerEl = mapContainerRef.current;
    if (!containerEl || mapRef.current) return;

    const map = L.map(containerEl, {
      center: CAMPUS_CENTER,
      zoom: 17,
      minZoom: 16,
      maxZoom: 20,
      maxBounds: CAMPUS_MAX_BOUNDS,
      maxBoundsViscosity: 0.9,
      worldCopyJump: false,
      zoomControl: false,
      attributionControl: true,
      zoomAnimation: true,
      fadeAnimation: true,
      markerZoomAnimation: true,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90,
      zoomAnimationThreshold: 4,
      inertia: true,
      inertiaDeceleration: 3000,
      easeLinearity: 0.25,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      bounds: CAMPUS_MAX_BOUNDS,
      keepBuffer: 4,
      updateWhenZooming: false,
      maxZoom: 20,
    }).addTo(map);

    map.attributionControl.setPosition('bottomright');

    const footprintLayer = L.layerGroup().addTo(map);
    const networkLayer = L.layerGroup().addTo(map);

    // Draw OSM campus boundary & verified building/park/restricted footprints
    L.polygon(CAMPUS_BOUNDARY_POLYGON, {
      color: '#1A73E8',
      weight: 1.5,
      opacity: 0.32,
      dashArray: '6 6',
      fill: false,
      interactive: false,
    }).addTo(footprintLayer);

    for (const fp of CAMPUS_FOOTPRINTS) {
      const style: L.PolylineOptions =
        fp.kind === 'park'
          ? {
              color: '#16A34A',
              weight: 1,
              opacity: 0.35,
              fillColor: '#22C55E',
              fillOpacity: 0.09,
              interactive: false,
            }
          : fp.kind === 'stadium'
            ? {
                color: '#D97706',
                weight: 1.2,
                opacity: 0.4,
                fillColor: '#F59E0B',
                fillOpacity: 0.08,
                interactive: false,
              }
            : fp.restricted
              ? {
                  color: '#DC2626',
                  weight: 1.2,
                  opacity: 0.4,
                  dashArray: '3 3',
                  fillColor: '#EF4444',
                  fillOpacity: 0.1,
                  interactive: false,
                }
              : {
                  color: '#475569',
                  weight: 1.2,
                  opacity: 0.42,
                  fillColor: '#64748B',
                  fillOpacity: 0.11,
                  interactive: false,
                };

      L.polygon(fp.polygon, style).addTo(footprintLayer);
    }

    const syncZoomClasses = () => {
      const z = map.getZoom();
      containerEl.classList.toggle('revaverse-zoom-17', z >= 17);
      containerEl.classList.toggle('revaverse-zoom-18', z >= 18);
    };

    map.on('zoomend', syncZoomClasses);

    map.on('click', (evt: L.LeafletMouseEvent) => {
      if (pickTargetRef.current) {
        onPickMapRef.current([evt.latlng.lat, evt.latlng.lng]);
      }
    });

    mapRef.current = map;
    footprintLayerRef.current = footprintLayer;
    networkLayerRef.current = networkLayer;

    map.fitBounds(CAMPUS_BOUNDS, { padding: [52, 52], animate: false });
    syncZoomClasses();

    return () => {
      map.remove();
      mapRef.current = null;
      footprintLayerRef.current = null;
      networkLayerRef.current = null;
    };
  }, []);

  // Re-render walkways, alternative routes, active route, and category markers
  useEffect(() => {
    const layerGroup = networkLayerRef.current;
    const map = mapRef.current;
    const containerEl = mapContainerRef.current;
    if (!layerGroup || !map || !containerEl) return;
    layerGroup.clearLayers();

    const hasActiveRoute = activeRoute !== null && activeRoute.status === 'found';
    containerEl.classList.toggle('revaverse-has-route', hasActiveRoute);
    const activeEdgeSet = new Set(activeRoute?.activeEdgeIds ?? []);
    const activeStationSet = new Set(activeRoute?.activeStationIds ?? []);
    const activeNodeSet = new Set(activeRoute?.nodeSequence ?? []);
    const transferStationSet = new Set(activeRoute?.transferStationIds ?? []);

    // 1. Background campus pathway network
    for (const edge of edges) {
      if (hasActiveRoute && activeEdgeSet.has(edge.id)) continue;
      L.polyline(edge.points, {
        color: METRO_LINES[edge.line].color,
        weight: hasActiveRoute ? 3.5 : 5,
        opacity: hasActiveRoute ? 0.2 : 0.78,
        dashArray: edge.restricted ? '4 5' : undefined,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(layerGroup);
    }

    // 2. Alternative routes (Google Maps-style clickable dashed routes)
    if (hasActiveRoute && routes.length > 1) {
      routes.forEach((altRoute, idx) => {
        if (
          idx === selectedRouteIndex ||
          altRoute.status !== 'found' ||
          altRoute.fullPathPoints.length < 2
        ) {
          return;
        }

        L.polyline(altRoute.fullPathPoints, {
          color: '#FFFFFF',
          weight: 8,
          opacity: 0.85,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(layerGroup);

        const altLine = L.polyline(altRoute.fullPathPoints, {
          color: '#64748B',
          weight: 5,
          opacity: 0.82,
          dashArray: '8 8',
          lineCap: 'round',
          lineJoin: 'round',
        });

        altLine.bindTooltip(
          `${altRoute.label ?? 'Alternative'} · ${altRoute.totalMinutes} min (${altRoute.totalDistanceMeters} m)`,
          { sticky: true, className: 'revaverse-tooltip' }
        );
        altLine.on('click', () => {
          onSelectRouteRef.current(idx);
        });
        altLine.addTo(layerGroup);
      });
    }

    // 3. Active selected route along validated pedestrian pathways
    if (hasActiveRoute && activeRoute) {
      for (const turnStep of activeRoute.turnSteps) {
        if (turnStep.points.length < 2) continue;
        L.polyline(turnStep.points, {
          color: '#FFFFFF',
          weight: 11,
          opacity: 0.96,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(layerGroup);

        L.polyline(turnStep.points, {
          color: METRO_LINES[turnStep.corridor].color,
          weight: 6.5,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(layerGroup);
      }

      if (activeRoute.fullPathPoints.length >= 2) {
        L.polyline(activeRoute.fullPathPoints, {
          color: '#FFFFFF',
          weight: 2.5,
          opacity: 0.78,
          dashArray: '6 12',
          lineCap: 'round',
          className: 'animate-route-flow',
          interactive: false,
        }).addTo(layerGroup);
      }

      const drawEntranceMarker = (station: Station | null, isDest: boolean) => {
        if (
          !station ||
          station.accessLat === undefined ||
          station.accessLng === undefined
        ) {
          return;
        }
        if (
          Math.abs(station.accessLat - station.lat) < 1e-6 &&
          Math.abs(station.accessLng - station.lng) < 1e-6
        ) {
          return;
        }
        L.circleMarker([station.accessLat, station.accessLng], {
          radius: 5.5,
          color: isDest ? '#DC2626' : '#1D4ED8',
          weight: 2.5,
          fillColor: '#FFFFFF',
          fillOpacity: 1,
        })
          .bindTooltip(`${station.shortName} Entrance`, {
            direction: 'top',
            offset: [0, -6],
            className: 'revaverse-tooltip',
          })
          .addTo(layerGroup);
      };

      drawEntranceMarker(activeRoute.from, false);
      drawEntranceMarker(activeRoute.to, true);

      if (
        activeTurnIndex !== null &&
        activeRoute.turnSteps[activeTurnIndex] &&
        activeRoute.turnSteps[activeTurnIndex].points.length >= 2
      ) {
        const turnStep = activeRoute.turnSteps[activeTurnIndex];
        L.polyline(turnStep.points, {
          color: '#0F172A',
          weight: 12,
          opacity: 0.25,
          lineCap: 'round',
        }).addTo(layerGroup);

        L.polyline(turnStep.points, {
          color: '#10B981',
          weight: 7,
          opacity: 1,
          lineCap: 'round',
        }).addTo(layerGroup);

        L.circleMarker(turnStep.endPoint, {
          radius: 7,
          color: '#065F46',
          weight: 2.5,
          fillColor: '#34D399',
          fillOpacity: 1,
          interactive: false,
        }).addTo(layerGroup);
      }
    }

    // 4. Intermediate intersection nodes along active route
    if (hasActiveRoute) {
      for (const ix of INTERSECTIONS) {
        if (!activeNodeSet.has(ix.id)) continue;
        const isTransfer = transferStationSet.has(ix.id);
        L.circleMarker([ix.lat, ix.lng], {
          radius: isTransfer ? 5.5 : 3.5,
          color: isTransfer ? '#111827' : '#334155',
          weight: isTransfer ? 2.5 : 1.5,
          fillColor: '#FFFFFF',
          fillOpacity: 1,
        })
          .bindTooltip(ix.name, {
            direction: 'top',
            offset: [0, -6],
            className: 'revaverse-tooltip',
          })
          .addTo(layerGroup);
      }
    }

    // 5. Category-distinct Station markers anchored cleanly at [station.lat, station.lng]
    for (const station of stations) {
      const isFrom = station.id === fromId;
      const isTo = station.id === toId;
      const isSelected = station.id === selectedStationId;
      const isOnRoute = activeStationSet.has(station.id);
      const dimmed = hasActiveRoute && !isOnRoute && !isFrom && !isTo;

      const marker = L.marker([station.lat, station.lng], {
        icon: buildCategoryDivIcon(station, {
          isFrom,
          isTo,
          isSelected,
          isOnRoute,
          dimmed,
        }),
        zIndexOffset: isFrom || isTo ? 400 : isSelected ? 300 : isOnRoute ? 200 : 0,
      });

      const badge = isFrom
        ? `Start: ${station.shortName}`
        : isTo
          ? `Dest: ${station.shortName}`
          : station.shortName;

      const labelClass =
        isFrom || isTo || isSelected
          ? 'revaverse-label-always'
          : hasActiveRoute && isOnRoute
            ? 'revaverse-label-route'
            : 'revaverse-label-default';

      marker.bindTooltip(badge, {
        permanent: true,
        direction: 'top',
        className: `revaverse-tooltip ${labelClass}`,
      });

      marker.on('mouseover', () => {
        marker.getTooltip()?.getElement()?.classList.add('revaverse-label-hover');
      });
      marker.on('mouseout', () => {
        marker.getTooltip()?.getElement()?.classList.remove('revaverse-label-hover');
      });

      marker.on('click', () => {
        if (pickTargetRef.current) {
          onPickMapRef.current([station.lat, station.lng]);
          return;
        }
        onSelectRef.current(station);
      });

      marker.addTo(layerGroup);
    }

    // Smoothly frame route when origin/destination/choice changes (without interfering with manual zoom/pan)
    const routeKey = `${fromId}->${toId}#${selectedRouteIndex}`;
    if (
      hasActiveRoute &&
      activeRoute &&
      activeRoute.fullPathPoints.length >= 2 &&
      lastFittedKeyRef.current !== routeKey
    ) {
      lastFittedKeyRef.current = routeKey;
      const pts: LatLngPoint[] = [...activeRoute.fullPathPoints];
      if (activeRoute.from) pts.push([activeRoute.from.lat, activeRoute.from.lng]);
      if (activeRoute.to) pts.push([activeRoute.to.lat, activeRoute.to.lng]);
      const bounds = L.latLngBounds(pts);
      map.flyToBounds(bounds, {
        paddingTopLeft: [40, 150],
        paddingBottomRight: [40, 175],
        maxZoom: 18,
        duration: 0.55,
        easeLinearity: 0.25,
      });
    } else if (!hasActiveRoute && lastFittedKeyRef.current !== '') {
      lastFittedKeyRef.current = '';
      map.flyToBounds(CAMPUS_BOUNDS, {
        padding: [52, 52],
        duration: 0.55,
        easeLinearity: 0.25,
      });
    }
  }, [
    stations,
    edges,
    fromId,
    toId,
    routes,
    activeRoute,
    selectedRouteIndex,
    selectedStationId,
    activeTurnIndex,
  ]);

  // Pan smoothly to active turn step during live navigation
  useEffect(() => {
    const map = mapRef.current;
    if (
      !map ||
      activeTurnIndex === null ||
      !activeRoute ||
      activeRoute.status !== 'found'
    ) {
      return;
    }
    const step = activeRoute.turnSteps[activeTurnIndex];
    if (!step || step.points.length < 2) return;
    const bounds = L.latLngBounds(step.points);
    map.flyToBounds(bounds, {
      paddingTopLeft: [60, 160],
      paddingBottomRight: [60, 210],
      maxZoom: 19,
      duration: 0.45,
      easeLinearity: 0.25,
    });
  }, [activeTurnIndex, activeRoute]);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn(0.5, { animate: true });
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut(0.5, { animate: true });
  };

  const handleReset = () => {
    lastFittedKeyRef.current = '';
    mapRef.current?.flyToBounds(CAMPUS_BOUNDS, {
      padding: [52, 52],
      duration: 0.55,
      easeLinearity: 0.25,
    });
  };

  return (
    <div className={`relative h-full w-full ${pickTarget ? 'cursor-crosshair' : ''}`}>
      <div
        ref={mapContainerRef}
        className={`h-full w-full z-0 ${pickTarget ? '!cursor-crosshair' : ''}`}
      />

      {/* Zoom & Reset Controls */}
      <div className="absolute right-3.5 bottom-52 sm:bottom-10 z-[400] flex flex-col gap-2">
        <div className="flex flex-col overflow-hidden rounded-2xl bg-white/95 shadow-lg ring-1 ring-slate-200/90 backdrop-blur-md">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="flex h-11 w-11 items-center justify-center border-b border-slate-100 text-slate-700 transition hover:bg-slate-100 active:bg-slate-200"
          >
            <Plus className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="flex h-11 w-11 items-center justify-center text-slate-700 transition hover:bg-slate-100 active:bg-slate-200"
          >
            <Minus className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset map view"
          title="Center on REVA University"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/95 text-blue-600 shadow-lg ring-1 ring-slate-200/90 backdrop-blur-md transition hover:bg-blue-50 active:bg-blue-100"
        >
          <LocateFixed className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
