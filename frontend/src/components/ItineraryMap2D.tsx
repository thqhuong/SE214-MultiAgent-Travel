import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../styles/itinerary-map.css';
import { KeyRound, LocateFixed, MapPin, Pause, Play, ZoomIn } from 'lucide-react';
import { activityLabel } from '../utils/activities';
import { PlanRequest, StopKind } from '../types/plan';
import {
  buildDayPlaybackSteps,
  DayMapTimeline,
  computeSegmentCameraTarget,
  evaluateClockAtMinute,
  evaluatePlaybackStep,
  findInitialPlaybackStepIndex,
  isBicycleCustomLabel,
  MapStopEntry,
  positionOnPath,
} from '../utils/itineraryClock';

export type MapSelection = { kind: 'stop' | 'leg'; id: string } | null;
interface ItineraryMap2DProps {
  dayTimeline: DayMapTimeline;
  request: PlanRequest;
  selection: MapSelection;
  onSelect: (selection: MapSelection) => void;
  onActiveStopChange?: (stopId: string | null) => void;
}

type BasemapStyle = 'streets' | 'satellite';

function getTileConfig(
  style: BasemapStyle,
  apiKey: string
): { url: string; attribution: string; subdomains?: string } {
  if (style === 'satellite') {
    if (apiKey) {
      return {
        url: `https://api.maptiler.com/maps/hybrid/256/{z}/{x}/{y}@2x.jpg?key=${encodeURIComponent(apiKey)}`,
        attribution: '&copy; MapTiler &copy; OpenStreetMap contributors',
      };
    }
    return {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri World Imagery',
    };
  }

  // Default 'streets'
  if (apiKey) {
    return {
      url: `https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}@2x.png?key=${encodeURIComponent(apiKey)}`,
      attribution: '&copy; MapTiler &copy; OpenStreetMap contributors',
    };
  }
  return {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pinClassForKind(kind: StopKind): string {
  switch (kind) {
    case 'poi':
      return 'map2d-pin';
    case 'break':
      return 'map2d-pin map2d-pin--break';
    case 'stay_area_anchor':
      return 'map2d-pin map2d-pin--stay';
    default:
      return 'map2d-pin map2d-pin--anchor';
  }
}

function pinInnerSvg(entry: MapStopEntry): string {
  const glyph = {
    meal: 'M4 3v6a3 3 0 0 0 6 0V3 M7 3v18 M20 3v18 M20 3q-6 3-5 11h5',
    cafe: 'M3 9h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z M17 10h2a3 3 0 0 1 0 6h-2 M7 3v2 M12 3v2',
    evening: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
    visit: '',
  }[entry.stop.purpose ?? 'visit'];
  if (glyph) return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="${glyph}"/></svg>`;
  if (entry.poiIndex !== null) {
    return String(entry.poiIndex);
  }
  switch (entry.stop.kind) {
    case 'break':
      return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>';
    case 'stay_area_anchor':
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>';
    default:
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>';
  }
}

function vehicleSvgForMode(mode: string, customLabel?: string | null): string {
  switch (mode) {
    case 'flight':
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>';
    case 'train':
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/></svg>';
    case 'coach':
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>';
    case 'motorbike':
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>';
    case 'walk':
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/></svg>';
    case 'other': {
      if (isBicycleCustomLabel(customLabel)) {
        return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><path d="M5.5 17.5 10 9h5l3.5 8.5"/><path d="M10 9 8 6H6"/><path d="M14 6h3"/><path d="M5.5 17.5h7L15 9"/></svg>';
      }
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
    }
    default:
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>';
  }
}

export const ItineraryMap2D: React.FC<ItineraryMap2DProps> = ({
  dayTimeline,
  request,
  selection,
  onSelect,
  onActiveStopChange,
}) => {
  const [currentMin, setCurrentMin] = useState<number>(dayTimeline.dayStartMin);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [playbackState, setPlaybackState] = useState<{
    stepIndex: number;
    progress: number;
  } | null>(null);
  const [autoZoomSegment, setAutoZoomSegment] = useState<boolean>(true);
  const [basemapStyle, setBasemapStyle] = useState<BasemapStyle>('streets');
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);
  const [userMapKey, setUserMapKey] = useState('');
  const devTools = new URLSearchParams(location.search).get('devtools') === '1';
  const [draftKey, setDraftKey] = useState<string>(userMapKey);
  const [viewportRevision, setViewportRevision] = useState(0);
  const [mapZoom, setMapZoom] = useState<number>(12);
  const [isOfflineSchematic, setIsOfflineSchematic] = useState<boolean>(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

  const activeApiKey = userMapKey.trim();
  const hasStops = dayTimeline.stops.length > 0;
  const selectedStop = selection?.kind === 'stop'
    ? dayTimeline.stops.find(entry => entry.stop.stop_id === selection.id)
    : undefined;
  const selectedRoute = useMemo(() => {
    if (!selection) return;
    const routes = dayTimeline.legs.filter(entry => !entry.isSameLocationZeroMove);
    if (selection.kind === 'leg') return routes.find(entry => entry.leg.leg_id === selection.id);

    // Prefer the approach to a stop, keeping local visits in view near intercity transfers.
    const incoming = routes.find(entry => entry.toStop.stop.stop_id === selection.id);
    const outgoing = routes.find(entry => entry.fromStop.stop.stop_id === selection.id);
    return incoming?.scope === 'intercity' && outgoing?.scope === 'local' ? outgoing : incoming ?? outgoing;
  }, [selection, dayTimeline]);
  const visibleLegs = useMemo(() => {
    if (!selection) return dayTimeline.legs;
    return selectedRoute ? [selectedRoute] : [];
  }, [selection, selectedRoute, dayTimeline]);
  const hasReferenceRoad = visibleLegs.some(leg => leg.path.referenceRoad && !leg.isSameLocationZeroMove);
  const hasFlightArc = visibleLegs.some(leg => leg.path.flightArc && !leg.isSameLocationZeroMove);
  const hasSimulation = visibleLegs.some(
    leg => !leg.path.routed && !leg.path.referenceRoad && !leg.path.flightArc && !leg.isSameLocationZeroMove
  );
  const routedCount = visibleLegs.filter(leg => leg.path.routed).length;

  const playbackSteps = useMemo(
    () =>
      buildDayPlaybackSteps(
        dayTimeline,
        request.transport.intercity.label,
        request.transport.local.label
      ),
    [dayTimeline, request.transport.intercity.label, request.transport.local.label]
  );

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const vehicleLayerRef = useRef<L.LayerGroup | null>(null);
  const tileLoadCountRef = useRef<number>(0);
  const tileErrorCountRef = useRef<number>(0);
  const lastNotifiedStopRef = useRef<string | null>(null);
  const prevSegmentKeyRef = useRef<string>('');
  const prevDayRef = useRef<number | null>(null);
  const speedRef = useRef<1 | 2>(speed);
  const playbackCursorRef = useRef<{ stepIndex: number; elapsedMs: number } | null>(null);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Reset clock and stop simulation whenever the selected day changes
  useEffect(() => {
    setIsPlaying(false);
    setPlaybackState(null);
    playbackCursorRef.current = null;
    setCurrentMin(dayTimeline.dayStartMin);
    prevSegmentKeyRef.current = '';
  }, [dayTimeline.dayNumber, dayTimeline.dayStartMin]);

  // Explicit selections take control from playback, including repeated clicks on the same row.
  useEffect(() => {
    if (!selection || (!selectedStop && !selectedRoute)) return;
    setIsPlaying(false);
    setPlaybackState(null);
    playbackCursorRef.current = null;
    prevSegmentKeyRef.current = '';
    setAutoZoomSegment(true);
    if (selectedStop) {
      setCurrentMin(selectedStop.arrivalMin);
    } else if (selectedRoute) {
      setCurrentMin(Math.floor((selectedRoute.startMin + selectedRoute.endMin) / 2));
    }
  }, [selection, selectedStop, selectedRoute]);

  // Use elapsed foreground time. Capping each frame at 100ms stretched the
  // departure hold to tens of seconds on slow maps. Exclude hidden-tab time.
  useEffect(() => {
    if (!isPlaying || !hasStops || playbackSteps.length === 0) return;
    let rafId = 0;
    let lastTs = performance.now();
    const onVisibilityChange = () => {
      lastTs = performance.now();
    };

    const tick = (ts: number) => {
      const rawDelta = document.hidden ? 0 : Math.max(0, ts - lastTs);
      lastTs = ts;

      const cursor = playbackCursorRef.current;
      if (!cursor) return;

      cursor.elapsedMs += rawDelta * speedRef.current;

      while (cursor.stepIndex < playbackSteps.length) {
        const curStep = playbackSteps[cursor.stepIndex];
        if (cursor.elapsedMs < curStep.durationMs) {
          break;
        }
        cursor.elapsedMs -= curStep.durationMs;
        cursor.stepIndex += 1;
      }

      if (cursor.stepIndex >= playbackSteps.length) {
        playbackCursorRef.current = null;
        setPlaybackState(null);
        setCurrentMin(dayTimeline.dayEndMin);
        setIsPlaying(false);
        return;
      }

      const activeStep = playbackSteps[cursor.stepIndex];
      const progress = Math.max(0, Math.min(1, cursor.elapsedMs / activeStep.durationMs));
      const evaluated = evaluatePlaybackStep(activeStep, progress);

      setPlaybackState({ stepIndex: cursor.stepIndex, progress });
      setCurrentMin(evaluated.currentMin);
      rafId = window.requestAnimationFrame(tick);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = window.requestAnimationFrame(tick);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, hasStops, playbackSteps, dayTimeline.dayEndMin]);

  const activePlaybackStep =
    playbackState && playbackSteps[playbackState.stepIndex]
      ? playbackSteps[playbackState.stepIndex]
      : null;

  const clockState = useMemo(() => {
    if (activePlaybackStep && playbackState && !selection) {
      return evaluatePlaybackStep(activePlaybackStep, playbackState.progress);
    }
    return evaluateClockAtMinute(
      dayTimeline,
      currentMin,
      request.transport.intercity.label,
      request.transport.local.label,
      selectedStop?.stop.stop_id
    );
  }, [
    activePlaybackStep,
    playbackState,
    dayTimeline,
    currentMin,
    request.transport.intercity.label,
    request.transport.local.label,
    selectedStop,
    selection,
  ]);

  // Notify parent when active stop changes
  useEffect(() => {
    const nextStop = clockState.activeStopId;
    if (nextStop !== lastNotifiedStopRef.current) {
      lastNotifiedStopRef.current = nextStop;
      onActiveStopChange?.(nextStop);
    }
  }, [clockState.activeStopId, onActiveStopChange]);

  const fitDayBounds = () => {
    const map = mapRef.current;
    if (!map || dayTimeline.stops.length === 0) return;
    // fitBounds and setView cancel the previous flight. Calling stop first can queue a stale zoom.
    const coords = dayTimeline.stops.map((s) => s.latLng)
      .concat(dayTimeline.legs.flatMap(entry => entry.path.points));
    if (coords.length === 1) {
      map.setView(coords[0], 13, { animate: false });
      setMapZoom(Math.round(map.getZoom()));
      return;
    }
    const bounds = L.latLngBounds(coords);
    map.fitBounds(bounds, {
      paddingTopLeft: [40, 88],
      paddingBottomRight: [40, 82],
      maxZoom: 14,
      animate: false,
    });
    setMapZoom(Math.round(map.getZoom()));
  };

  // Initialize Leaflet map instance (once per mount with valid stops)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || !hasStops) return;

    const firstCoord = dayTimeline.stops[0]?.latLng ?? [21.0285, 105.8542];
    const map = L.map(container, {
      center: firstCoord,
      zoom: 12,
      zoomControl: false,
      attributionControl: true,
      // A single resize owner keeps the camera and Leaflet viewport in sync.
      trackResize: typeof ResizeObserver === 'undefined',
      fadeAnimation: false,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const handleZoomEnd = () => {
      setMapZoom(Math.round(map.getZoom()));
    };
    map.on('zoomend', handleZoomEnd);

    const routeGroup = L.layerGroup().addTo(map);
    const markerGroup = L.layerGroup().addTo(map);
    const vehicleGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    routeLayerRef.current = routeGroup;
    markerLayerRef.current = markerGroup;
    vehicleLayerRef.current = vehicleGroup;
    prevSegmentKeyRef.current = '';
    prevDayRef.current = null;

    const handleOnline = () => setIsOfflineSchematic(false);
    const handleOffline = () => setIsOfflineSchematic(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      let width = container.clientWidth;
      let height = container.clientHeight;
      observer = new ResizeObserver(() => {
        if (mapRef.current === map && container.isConnected) {
          if (width === container.clientWidth && height === container.clientHeight) return;
          width = container.clientWidth;
          height = container.clientHeight;
          map.invalidateSize({ animate: false });
          prevDayRef.current = null;
          setViewportRevision(revision => revision + 1);
        }
      });
      observer.observe(container);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      observer?.disconnect();
      map.off('zoomend', handleZoomEnd);
      map.stop();
      map.remove();
      mapRef.current = null;
      routeLayerRef.current = null;
      markerLayerRef.current = null;
      vehicleLayerRef.current = null;
    };
  }, [hasStops]);

  // Manage real basemap TileLayer separately and guard against React.StrictMode abort errors
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hasStops) return;

    let disposed = false;
    tileLoadCountRef.current = 0;
    tileErrorCountRef.current = 0;
    setIsOfflineSchematic(typeof navigator !== 'undefined' && navigator.onLine === false);

    const config = getTileConfig(basemapStyle, activeApiKey);
    const tileLayer = L.tileLayer(config.url, {
      attribution: config.attribution,
      maxZoom: 19,
      ...(config.subdomains ? { subdomains: config.subdomains } : {}),
    });

    const onTileLoad = () => {
      if (disposed) return;
      tileLoadCountRef.current += 1;
      setIsOfflineSchematic(false);
    };

    const onTileError = () => {
      if (disposed) return;
      tileErrorCountRef.current += 1;
      if (tileLoadCountRef.current === 0 && tileErrorCountRef.current >= 4) {
        setIsOfflineSchematic(true);
      }
    };

    tileLayer.on('tileload', onTileLoad);
    tileLayer.on('tileerror', onTileError);
    tileLayer.addTo(map);

    return () => {
      disposed = true;
      tileLayer.off('tileload', onTileLoad);
      tileLayer.off('tileerror', onTileError);
      if (map.hasLayer(tileLayer)) {
        map.stop();
        map.removeLayer(tileLayer);
      }
    };
  }, [hasStops, basemapStyle, activeApiKey]);

  // Adaptive auto-zoom per segment or whole-day bounds when day changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hasStops) return;

    const isNewDayOrFirst = prevDayRef.current !== dayTimeline.dayNumber;
    if (isNewDayOrFirst) {
      prevDayRef.current = dayTimeline.dayNumber;
      prevSegmentKeyRef.current = '';
    }

    if (!autoZoomSegment) {
      if (isNewDayOrFirst) {
        fitDayBounds();
      }
      return;
    }

    const target = computeSegmentCameraTarget(dayTimeline, clockState, selectedRoute);
    if (!target) return;

    const compositeKey = `${dayTimeline.dayNumber}:${target.segmentKey}`;
    if (prevSegmentKeyRef.current === compositeKey) return;
    prevSegmentKeyRef.current = compositeKey;

    const topPadding = map.getSize().x < 480 ? 130 : 92;
    if (target.boundsPoints.length === 1) {
      if (isNewDayOrFirst || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        map.setView(target.boundsPoints[0], target.maxZoom, { animate: false });
      } else {
        map.flyTo(target.boundsPoints[0], target.maxZoom, { animate: true, duration: 0.25 });
      }
    } else {
      const bounds = L.latLngBounds(target.boundsPoints);
      if (isNewDayOrFirst || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        map.fitBounds(bounds, {
          paddingTopLeft: [48, topPadding],
          paddingBottomRight: [48, 105],
          maxZoom: target.maxZoom,
          animate: false,
        });
      } else {
        map.flyToBounds(bounds, {
          paddingTopLeft: [48, topPadding],
          paddingBottomRight: [48, 105],
          maxZoom: target.maxZoom,
          duration: 0.25,
        });
      }
    }
    setMapZoom(Math.round(map.getZoom()));
  }, [hasStops, autoZoomSegment, dayTimeline, clockState, selection, selectedRoute, viewportRevision]);

  // Rebuild the static Leaflet layers only at a leg boundary, not every clock minute.
  const passedLegCount = visibleLegs.filter(leg => leg.endMin <= clockState.currentMin).length;
  // Render routes, directional arrows & stop markers
  useEffect(() => {
    const routeGroup = routeLayerRef.current;
    const markerGroup = markerLayerRef.current;
    if (!routeGroup || !markerGroup) return;

    routeGroup.clearLayers();
    markerGroup.clearLayers();

    const activeStopId = selectedStop?.stop.stop_id ?? clockState.activeStopId;
    const activeLegId = selectedRoute?.leg.leg_id ?? clockState.activeLegId;

    // 1. Draw day legs + midpoint directional arrows
    for (const [index, mapLeg] of visibleLegs.entries()) {
      if (mapLeg.isSameLocationZeroMove) continue;
      const isActive = activeLegId === mapLeg.leg.leg_id;
      const isPassed = index < passedLegCount;

      const lineClass = mapLeg.path.routed
        ? 'ors-route'
        : mapLeg.path.referenceRoad
        ? 'simulated-leg reference-road-leg'
        : mapLeg.path.flightArc
        ? 'simulated-leg flight-arc-leg'
        : 'simulated-leg';
      L.polyline(mapLeg.path.points, {
        className: lineClass,
        color: mapLeg.scope === 'intercity' ? '#064d42' : '#007967',
        weight: isActive ? 4.5 : 3,
        opacity: isActive ? 0.95 : isPassed ? 0.55 : 0.48,
        dashArray: mapLeg.path.routed ? undefined : '6 5',
      }).on('click', () => onSelect({ kind: 'leg', id: mapLeg.leg.leg_id })).addTo(routeGroup);

      const { point, bearing } = positionOnPath(mapLeg.path, 0.5);
      const arrowDeg = Math.round(bearing);
      L.marker(point, {
        interactive: false,
        keyboard: false,
        zIndexOffset: isActive ? 450 : 120,
        icon: L.divIcon({
          className: 'map2d-marker-root',
          html: `<div class="map2d-dir-arrow${isActive ? ' map2d-dir-arrow--active' : ''}" style="transform: rotate(${arrowDeg}deg)"><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l7 19-7-4-7 4 7-19z"/></svg></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        }),
      }).addTo(routeGroup);
    }

    // 2. Draw stop markers
    for (const entry of dayTimeline.stops) {
      const isActive = activeStopId === entry.stop.stop_id;
      const pinClass = `${pinClassForKind(entry.stop.kind)} map2d-pin--${entry.stop.purpose ?? "default"}${isActive ? ' map2d-pin--active' : ''}`;
      const pulseHtml = isActive ? '<span class="map2d-pin__pulse" aria-hidden="true"></span>' : '';
      const iconHtml = `<div class="${pinClass}" data-stop-id="${escapeHtml(entry.stop.stop_id)}">${pulseHtml}${pinInnerSvg(entry)}</div>`;

      const marker = L.marker(entry.latLng, {
        icon: L.divIcon({
          className: 'map2d-marker-root',
          html: iconHtml,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
        zIndexOffset: isActive ? 500 : entry.poiIndex !== null ? 200 : 100,
      });

      marker.bindTooltip(
        `<div class="map2d-tooltip"><strong>${escapeHtml(entry.arrivalLabel)}</strong> · ${entry.stop.purpose ? activityLabel(entry.stop) + " · " : ""}${escapeHtml(entry.stop.name)}</div>`,
        { direction: 'top', offset: [0, -14] }
      );

      marker.on('click', () => onSelect({ kind: 'stop', id: entry.stop.stop_id }));

      marker.addTo(markerGroup);
      const node = marker.getElement();
      node?.setAttribute('aria-label', [entry.poiIndex, entry.stop.purpose && activityLabel(entry.stop), entry.stop.name, entry.arrivalLabel].filter(Boolean).join(' · '));
      node?.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          marker.fire('click');
        }
      });
    }
  }, [
    dayTimeline,
    clockState.activeStopId,
    clockState.activeLegId,
    passedLegCount,
    selectedStop,
    selectedRoute,
    visibleLegs,
    onSelect,
  ]);

  // Render animated vehicle marker when moving (or at current point while simulating)
  useEffect(() => {
    const vehicleGroup = vehicleLayerRef.current;
    if (!vehicleGroup) return;
    vehicleGroup.clearLayers();

    if (!clockState.vehicleLatLng) return;
    if (clockState.phase !== 'moving' && !isPlaying) return;

    const moving = dayTimeline.legs.find(entry => entry.leg.leg_id === clockState.activeLegId);
    if (moving && clockState.phase === 'moving') {
      const { next, point } = positionOnPath(moving.path, clockState.legProgress);
      L.polyline([...moving.path.points.slice(0, next), point], {
        color: '#007765', weight: 5, opacity: 1,
        dashArray: moving.path.routed ? undefined : '6 5',
      }).addTo(vehicleGroup);
    }

    const activeScope = dayTimeline.legs.find(entry => entry.leg.leg_id === clockState.activeLegId)?.scope;
    const customLabel = activeScope === 'intercity'
      ? request.transport.intercity.label
      : request.transport.local.label;
    const vehicleIcon = L.divIcon({
      className: 'map2d-marker-root',
      html: `<div class="map2d-vehicle-pin" data-testid="map2d-vehicle">${vehicleSvgForMode(clockState.vehicleMode, customLabel)}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });

    L.marker(clockState.vehicleLatLng, {
      icon: vehicleIcon,
      interactive: false,
      keyboard: false,
      zIndexOffset: 900,
    }).addTo(vehicleGroup);
  }, [dayTimeline, clockState, isPlaying]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    onSelect(null);
    const restart = currentMin >= dayTimeline.dayEndMin;
    if (restart) {
      playbackCursorRef.current = null;
      setPlaybackState(null);
      setCurrentMin(dayTimeline.dayStartMin);
    }
    if (!playbackCursorRef.current && playbackSteps.length > 0) {
      const minute = restart ? dayTimeline.dayStartMin : currentMin;
      const stepIndex = findInitialPlaybackStepIndex(playbackSteps, minute);
      const step = playbackSteps[stepIndex];
      const progress = step.kind === 'moving' && step.endMin > step.startMin
        ? Math.max(0, Math.min(1, (minute - step.startMin) / (step.endMin - step.startMin)))
        : 0;
      playbackCursorRef.current = { stepIndex, elapsedMs: progress * step.durationMs };
      setPlaybackState({ stepIndex, progress });
    }
    setIsPlaying(true);
  };

  const handleEnableAutoZoom = () => {
    setAutoZoomSegment(true);
    prevSegmentKeyRef.current = '';
  };

  const handleFitAllDay = () => {
    onSelect(null);
    setAutoZoomSegment(false);
    fitDayBounds();
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftKey.trim();
    setUserMapKey(cleaned);
    setShowKeyInput(false);
  };

  const handleClearApiKey = () => {
    setDraftKey('');
    setUserMapKey('');
    setShowKeyInput(false);
  };

  return (
    <section
      className="map2d-card"
      aria-label="Bản đồ hành trình 2D"
      data-offline={isOfflineSchematic ? 'true' : 'false'}
      data-zoom={String(mapZoom)}
      data-routed-legs={routedCount}
    >
      <header className={devTools ? 'map2d-head map2d-head--tools' : 'map2d-head'}>
        <h2 className="map2d-head__title">
          <MapPin size={16} style={{ color: 'var(--primary)' }} aria-hidden="true" />
          <span>Bản đồ<span className="map2d-title-detail"> lộ trình</span> · Ngày&nbsp;{dayTimeline.dayNumber}</span>
        </h2>
        <div className="map2d-head__actions">
          <div className="map2d-basemap-switch" role="group" aria-label="Kiểu nền bản đồ">
            <button
              type="button"
              className={`map2d-basemap-btn ${basemapStyle === 'streets' ? 'is-active' : ''}`}
              aria-pressed={basemapStyle === 'streets'}
              onClick={() => setBasemapStyle('streets')}
            >
              Đường phố
            </button>
            <button
              type="button"
              className={`map2d-basemap-btn ${basemapStyle === 'satellite' ? 'is-active' : ''}`}
              aria-pressed={basemapStyle === 'satellite'}
              onClick={() => setBasemapStyle('satellite')}
            >
              Vệ tinh
            </button>
          </div>

          {hasStops && (
            <>
              <button
                type="button"
                className={`map2d-btn-ghost ${autoZoomSegment ? 'is-active' : ''}`}
                data-testid="map2d-autozoom-btn"
                onClick={handleEnableAutoZoom}
                aria-pressed={autoZoomSegment}
              >
                <ZoomIn size={13} aria-hidden="true" />
                Theo chặng
              </button>
              <button
                type="button"
                className={`map2d-btn-ghost ${!autoZoomSegment ? 'is-active' : ''}`}
                data-testid="map2d-fitall-btn"
                onClick={handleFitAllDay}
                aria-label="Toàn tuyến trong ngày"
              >
                <LocateFixed size={13} aria-hidden="true" />
                Toàn tuyến
              </button>
            </>
          )}

          {devTools && <button
            type="button"
            className={`map2d-btn-ghost ${activeApiKey ? 'is-active' : ''}`}
            data-testid="map2d-apikey-btn"
            onClick={() => {
              setDraftKey(userMapKey);
              setShowKeyInput((prev) => !prev);
            }}
          >
            <KeyRound size={13} aria-hidden="true" />
            {activeApiKey ? 'MapTiler ✓' : 'API Key'}
          </button>}
        </div>
      </header>

      {showKeyInput && (
        <form className="map2d-keybar" onSubmit={handleSaveApiKey}>
          <input
            type="password"
            className="map2d-keybar__input"
            data-testid="map2d-apikey-input"
            placeholder="Dán MapTiler API Key miễn phí (để trống = dùng OpenStreetMap/Esri)"
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            aria-label="MapTiler API Key"
          />
          <button type="submit" className="map2d-keybar__save" data-testid="map2d-apikey-save">
            Lưu
          </button>
          <button
            type="button"
            className="map2d-btn-ghost"
            data-testid="map2d-apikey-clear"
            onClick={handleClearApiKey}
          >
            Xóa
          </button>
          <span className="map2d-keybar__hint">
            Chỉ dùng khóa thử nghiệm công khai. Khóa được gửi đến MapTiler khi tải bản đồ và mất khi đóng chế độ bản đồ.
          </span>
        </form>
      )}

      {!hasStops ? (
        <div className="map2d-empty">
          Chưa có lộ trình tọa độ cho ngày này.
        </div>
      ) : (
        <div className="map2d-stage">
          <div
            ref={mapContainerRef}
            className={`map2d-viewport ${isOfflineSchematic ? 'map2d-viewport--schematic' : ''}`}
          />

          {/* Top HUD: Đồng hồ & Hoạt động hiện tại */}
          <div className="map2d-hud-top">
            <div className="map2d-clock-pill">
              <span className="map2d-clock-pill__time" data-testid="map2d-clock-time">
                {clockState.formattedTime}
              </span>
              <span className="map2d-clock-pill__period">
                {clockState.periodLabel} · N{dayTimeline.dayNumber}
              </span>
            </div>

            <div className="map2d-activity" data-testid="map2d-clock-activity">
              {activePlaybackStep && (
                <span
                  className={`map2d-phase-badge map2d-phase-badge--${activePlaybackStep.kind}`}
                  data-testid="map2d-playback-phase"
                >
                  {activePlaybackStep.phaseBadge}
                </span>
              )}
              <div className="map2d-activity__title" title={clockState.headline}>
                {clockState.headline}
              </div>
              <div className="map2d-activity__sub" title={clockState.subline}>
                {clockState.subline}
              </div>
            </div>

            {isOfflineSchematic && (
              <span className="map2d-offline-chip">Sơ đồ tọa độ (Offline)</span>
            )}

            {activePlaybackStep && playbackState && (
              <div className="map2d-hud-progress" aria-hidden="true">
                <div
                  className="map2d-hud-progress__fill"
                  style={{ width: `${(playbackState.progress * 100).toFixed(1)}%` }}
                />
              </div>
            )}
          </div>

          {/* Bottom HUD: Nút Mô phỏng & Thanh trượt giờ */}
          <div className="map2d-hud-bottom">
            <button
              type="button"
              className="map2d-play-btn"
              data-testid="map2d-play-btn"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Tạm dừng mô phỏng' : 'Mô phỏng hành trình trong ngày'}
              title={isPlaying ? 'Tạm dừng mô phỏng' : 'Phát mô phỏng theo giờ'}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} style={{ marginLeft: '1px' }} />}
            </button>

            <button
              type="button"
              className="map2d-speed-btn"
              data-testid="map2d-speed-btn"
              onClick={() => setSpeed((prev) => (prev === 1 ? 2 : 1))}
              aria-label={speed + "x, đổi tốc độ mô phỏng"}
            >
              {speed}x
            </button>

            <div className="map2d-scrubber">
              <div className="map2d-scrubber__track-wrap">
                <input
                  type="range"
                  className="map2d-slider"
                  data-testid="map2d-time-slider"
                  aria-label="Thanh thời gian hành trình trong ngày"
                  min={dayTimeline.dayStartMin}
                  max={dayTimeline.dayEndMin}
                  step={1}
                  value={Math.round(currentMin)}
                  onChange={(e) => {
                    onSelect(null);
                    setIsPlaying(false);
                    setPlaybackState(null);
                    playbackCursorRef.current = null;
                    setCurrentMin(Number(e.target.value));
                  }}
                />
              </div>
              <div className="map2d-scrubber__bounds">
                <span>{dayTimeline.stops[0]?.arrivalLabel ?? request.constraints.day_start}</span>
                <span>{dayTimeline.stops[dayTimeline.stops.length - 1]?.departureLabel ?? request.constraints.day_end}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="map2d-legend" aria-label="Chú giải bản đồ">
        <span className="map2d-legend__item">
          <span className="map2d-legend__dot" style={{ background: '#007967' }} />
          Tham quan (1, 2...)
        </span>
        <span className="map2d-legend__item">
          <span className="map2d-legend__dot" style={{ background: '#d97706' }} />
          Ăn uống / Nghỉ
        </span>
        <span className="map2d-legend__item">
          <span className="map2d-legend__dot" style={{ background: '#47618a' }} />
          Lưu trú
        </span>
        {dayTimeline.stops.some(s => s.stop.purpose === 'evening') && <span className="map2d-legend__item">
          <span className="map2d-legend__dot" style={{ background: '#514b85' }} />
          Buổi tối
        </span>}
        {hasReferenceRoad && <span className="map2d-legend__item">
          <span className="map2d-legend__line map2d-legend__line--dashed" />
          Đường bộ tham khảo
        </span>}
        {hasFlightArc && <span className="map2d-legend__item">
          <span className="map2d-legend__line map2d-legend__line--dashed" />
          Đường bay mô phỏng
        </span>}
        {hasSimulation && <span className="map2d-legend__item">
          <span className="map2d-legend__line map2d-legend__line--dashed" />
          Mô phỏng
        </span>}
        {routedCount > 0 && <span className="map2d-legend__item">
          <span className="map2d-legend__line" />
          Đường đi
        </span>}
      </footer>
    </section>
  );
};
