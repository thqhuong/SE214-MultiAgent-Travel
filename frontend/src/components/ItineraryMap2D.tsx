import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../styles/itinerary-map.css';
import { LocateFixed, MapPin, Pause, Play } from 'lucide-react';
import { ItineraryDay, PlanRequest, PlanResponse, StopKind } from '../types/plan';
import {
  buildDayMapTimeline,
  ClockProjectedLeg,
  ClockProjectedStop,
  evaluateClockAtMinute,
  MapStopEntry,
} from '../utils/itineraryClock';

interface ItineraryMap2DProps {
  day: ItineraryDay | undefined;
  plan: PlanResponse;
  request: PlanRequest;
  stopClocks: Record<string, ClockProjectedStop>;
  legClocks: Record<string, ClockProjectedLeg>;
  hoveredStopId: string | null;
  hoveredLegId: string | null;
  onActiveStopChange?: (stopId: string | null) => void;
}

const TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const TILE_ATTRIBUTION = '&copy; OpenStreetMap &copy; CARTO';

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

function vehicleSvgForMode(mode: string): string {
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
    default:
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>';
  }
}

export const ItineraryMap2D: React.FC<ItineraryMap2DProps> = ({
  day,
  plan,
  request,
  stopClocks,
  legClocks,
  hoveredStopId,
  hoveredLegId,
  onActiveStopChange,
}) => {
  const dayTimeline = useMemo(
    () => buildDayMapTimeline(day, plan, stopClocks, legClocks, request.constraints.day_start),
    [day, plan, stopClocks, legClocks, request.constraints.day_start]
  );

  const [currentMin, setCurrentMin] = useState<number>(dayTimeline.dayStartMin);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [isOfflineSchematic, setIsOfflineSchematic] = useState<boolean>(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const vehicleLayerRef = useRef<L.LayerGroup | null>(null);
  const tileLoadCountRef = useRef<number>(0);
  const tileErrorCountRef = useRef<number>(0);
  const lastNotifiedStopRef = useRef<string | null>(null);

  // Reset clock and stop simulation whenever the selected day changes
  useEffect(() => {
    setIsPlaying(false);
    setCurrentMin(dayTimeline.dayStartMin);
  }, [dayTimeline.dayNumber, dayTimeline.dayStartMin]);

  // Sync clock immediately when hovering a stop or leg on the left timeline
  useEffect(() => {
    if (hoveredStopId) {
      const targetStop = dayTimeline.stops.find((s) => s.stop.stop_id === hoveredStopId);
      if (targetStop) {
        setIsPlaying(false);
        setCurrentMin(targetStop.arrivalMin);
        mapRef.current?.panTo(targetStop.latLng, { animate: true, duration: 0.25 });
      }
    } else if (hoveredLegId) {
      const targetLeg = dayTimeline.legs.find((l) => l.leg.leg_id === hoveredLegId);
      if (targetLeg) {
        setIsPlaying(false);
        const midMin =
          targetLeg.endMin > targetLeg.startMin
            ? Math.round((targetLeg.startMin + targetLeg.endMin) / 2)
            : targetLeg.startMin;
        setCurrentMin(midMin);
        const midLat = (targetLeg.fromLatLng[0] + targetLeg.toLatLng[0]) / 2;
        const midLon = (targetLeg.fromLatLng[1] + targetLeg.toLatLng[1]) / 2;
        mapRef.current?.panTo([midLat, midLon], { animate: true, duration: 0.25 });
      }
    }
  }, [hoveredStopId, hoveredLegId, dayTimeline]);

  // Smooth playback loop via requestAnimationFrame (~9s full day at 1x, ~4.5s at 2x)
  useEffect(() => {
    if (!isPlaying || dayTimeline.stops.length === 0) return;

    const span = Math.max(30, dayTimeline.dayEndMin - dayTimeline.dayStartMin);
    const totalDurationMs = speed === 2 ? 4500 : 9000;
    const minsPerMs = span / totalDurationMs;
    let rafId = 0;
    let lastTs: number | null = null;

    const tick = (ts: number) => {
      if (lastTs === null) {
        lastTs = ts;
      }
      const deltaMs = ts - lastTs;
      lastTs = ts;

      let reachedEnd = false;
      setCurrentMin((prev) => {
        const next = prev + deltaMs * minsPerMs;
        if (next >= dayTimeline.dayEndMin) {
          reachedEnd = true;
          return dayTimeline.dayEndMin;
        }
        return next;
      });

      if (reachedEnd) {
        setIsPlaying(false);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, speed, dayTimeline.dayStartMin, dayTimeline.dayEndMin, dayTimeline.stops.length]);

  const clockState = useMemo(
    () =>
      evaluateClockAtMinute(
        dayTimeline,
        currentMin,
        request.transport.intercity.label,
        request.transport.local.label,
        hoveredStopId
      ),
    [dayTimeline, currentMin, request.transport.intercity.label, request.transport.local.label, hoveredStopId]
  );

  // Notify parent when active stop changes (for optional subtle timeline sync)
  useEffect(() => {
    const nextStop = hoveredStopId ?? clockState.activeStopId;
    if (nextStop !== lastNotifiedStopRef.current) {
      lastNotifiedStopRef.current = nextStop;
      onActiveStopChange?.(nextStop);
    }
  }, [hoveredStopId, clockState.activeStopId, onActiveStopChange]);

  const fitDayBounds = () => {
    const map = mapRef.current;
    if (!map || dayTimeline.stops.length === 0) return;
    const coords = dayTimeline.stops.map((s) => s.latLng);
    if (coords.length === 1) {
      map.setView(coords[0], 13, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(coords);
    map.fitBounds(bounds, {
      paddingTopLeft: [36, 78],
      paddingBottomRight: [36, 72],
      maxZoom: 14,
      animate: false,
    });
  };

  // Initialize Leaflet map instance
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || dayTimeline.stops.length === 0) return;

    tileLoadCountRef.current = 0;
    tileErrorCountRef.current = 0;

    const map = L.map(container, {
      zoomControl: false,
      attributionControl: true,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tileLayer = L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      subdomains: 'abcd',
      maxZoom: 19,
    });

    tileLayer.on('tileload', () => {
      tileLoadCountRef.current += 1;
      setIsOfflineSchematic(false);
    });
    tileLayer.on('tileerror', () => {
      tileErrorCountRef.current += 1;
      if (tileLoadCountRef.current === 0 && tileErrorCountRef.current >= 2) {
        setIsOfflineSchematic(true);
      }
    });
    tileLayer.addTo(map);

    const routeGroup = L.layerGroup().addTo(map);
    const markerGroup = L.layerGroup().addTo(map);
    const vehicleGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    routeLayerRef.current = routeGroup;
    markerLayerRef.current = markerGroup;
    vehicleLayerRef.current = vehicleGroup;

    const handleOnline = () => setIsOfflineSchematic(false);
    const handleOffline = () => setIsOfflineSchematic(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        map.invalidateSize();
      });
      observer.observe(container);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      routeLayerRef.current = null;
      markerLayerRef.current = null;
      vehicleLayerRef.current = null;
    };
  }, [dayTimeline.stops.length > 0]);

  // Fit bounds whenever the day changes
  useEffect(() => {
    if (dayTimeline.stops.length === 0) return;
    fitDayBounds();
  }, [dayTimeline]);

  // Render routes & stop markers for the active minute / hover state
  useEffect(() => {
    const routeGroup = routeLayerRef.current;
    const markerGroup = markerLayerRef.current;
    if (!routeGroup || !markerGroup) return;

    routeGroup.clearLayers();
    markerGroup.clearLayers();

    const activeStopId = hoveredStopId ?? clockState.activeStopId;
    const activeLegId = hoveredLegId ?? clockState.activeLegId;

    // 1. Draw day legs
    for (const mapLeg of dayTimeline.legs) {
      if (mapLeg.isSameLocationZeroMove) continue;
      const isActive = activeLegId === mapLeg.leg.leg_id;
      const isPassed = clockState.currentMin >= mapLeg.endMin;

      L.polyline([mapLeg.fromLatLng, mapLeg.toLatLng], {
        color: mapLeg.scope === 'intercity' ? '#1E3A8A' : '#1D4ED8',
        weight: isActive ? 4.5 : 3,
        opacity: isActive ? 0.95 : isPassed ? 0.5 : 0.45,
        dashArray: mapLeg.scope === 'intercity' ? '8 6' : undefined,
      }).addTo(routeGroup);

      if (isActive && clockState.phase === 'moving' && clockState.vehicleLatLng) {
        L.polyline([mapLeg.fromLatLng, clockState.vehicleLatLng], {
          color: '#1D4ED8',
          weight: 5,
          opacity: 1,
        }).addTo(routeGroup);
      }
    }

    // 2. Draw stop markers
    for (const entry of dayTimeline.stops) {
      const isActive = activeStopId === entry.stop.stop_id;
      const pinClass = `${pinClassForKind(entry.stop.kind)}${isActive ? ' map2d-pin--active' : ''}`;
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
        `<div class="map2d-tooltip"><strong>${escapeHtml(entry.arrivalLabel)}</strong> · ${escapeHtml(entry.stop.name)}</div>`,
        { direction: 'top', offset: [0, -14] }
      );

      marker.on('click', () => {
        setIsPlaying(false);
        setCurrentMin(entry.arrivalMin);
        onActiveStopChange?.(entry.stop.stop_id);
      });

      marker.addTo(markerGroup);
    }
  }, [dayTimeline, clockState.activeStopId, clockState.activeLegId, clockState.phase, clockState.currentMin, clockState.vehicleLatLng, hoveredStopId, hoveredLegId]);

  // Render animated vehicle marker when moving (or at current point while simulating)
  useEffect(() => {
    const vehicleGroup = vehicleLayerRef.current;
    if (!vehicleGroup) return;
    vehicleGroup.clearLayers();

    if (!clockState.vehicleLatLng) return;
    if (clockState.phase !== 'moving' && !isPlaying) return;

    const vehicleIcon = L.divIcon({
      className: 'map2d-marker-root',
      html: `<div class="map2d-vehicle-pin" data-testid="map2d-vehicle">${vehicleSvgForMode(clockState.vehicleMode)}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });

    L.marker(clockState.vehicleLatLng, {
      icon: vehicleIcon,
      interactive: false,
      zIndexOffset: 900,
    }).addTo(vehicleGroup);
  }, [clockState.vehicleLatLng, clockState.phase, clockState.vehicleMode, isPlaying]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (currentMin >= dayTimeline.dayEndMin - 1) {
      setCurrentMin(dayTimeline.dayStartMin);
    }
    setIsPlaying(true);
  };

  return (
    <section
      className="map2d-card"
      aria-label="Bản đồ hành trình 2D"
      data-offline={isOfflineSchematic ? 'true' : 'false'}
    >
      <header className="map2d-head">
        <h2 className="map2d-head__title">
          <MapPin size={16} style={{ color: 'var(--primary)' }} aria-hidden="true" />
          Bản đồ lộ trình · Ngày {dayTimeline.dayNumber}
        </h2>
        <div className="map2d-head__actions">
          {dayTimeline.stops.length > 0 && (
            <button
              type="button"
              className="map2d-btn-ghost"
              onClick={fitDayBounds}
              aria-label="Căn lại toàn bộ lộ trình trong ngày"
            >
              <LocateFixed size={13} aria-hidden="true" />
              Căn toàn tuyến
            </button>
          )}
        </div>
      </header>

      {dayTimeline.stops.length === 0 ? (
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
              aria-label="Đổi tốc độ mô phỏng"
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
                    setIsPlaying(false);
                    setCurrentMin(Number(e.target.value));
                  }}
                />
              </div>
              <div className="map2d-scrubber__bounds">
                <span>{dayTimeline.stops[0]?.arrivalLabel ?? '08:00'}</span>
                <span>{dayTimeline.stops[dayTimeline.stops.length - 1]?.departureLabel ?? '18:00'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="map2d-legend" aria-label="Chú giải bản đồ">
        <span className="map2d-legend__item">
          <span className="map2d-legend__dot" style={{ background: '#1d4ed8' }} />
          Tham quan (1, 2...)
        </span>
        <span className="map2d-legend__item">
          <span className="map2d-legend__dot" style={{ background: '#d97706' }} />
          Ăn uống / Nghỉ
        </span>
        <span className="map2d-legend__item">
          <span className="map2d-legend__dot" style={{ background: '#15803d' }} />
          Lưu trú
        </span>
        <span className="map2d-legend__item">
          <span className="map2d-legend__line map2d-legend__line--dashed" />
          Liên tỉnh
        </span>
        <span className="map2d-legend__item">
          <span className="map2d-legend__line" />
          Nội vùng
        </span>
      </footer>
    </section>
  );
};
