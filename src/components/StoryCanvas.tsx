"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import maplibregl from "maplibre-gl";
import { Car, Plane, Train, Footprints } from "lucide-react";
import { createParticles, Particle, stepAndDrawParticles } from "@/lib/particles";
import { THEMES } from "@/lib/themes";
import { ParsedTimeline, StudioConfig, TimelinePoint } from "@/lib/types";
import { haversineMeters } from "@/lib/cities";

export interface StoryCanvasHandle {
  getContainerElement: () => HTMLDivElement | null;
  seekToProgress: (progress: number) => Promise<void>;
}

interface StoryCanvasProps {
  timeline: ParsedTimeline;
  config: StudioConfig;
  progress: number; // 0..1
  isPlaying: boolean;
}

interface InterpolatedState {
  lat: number;
  lng: number;
  cumulativeDistanceMeters: number;
  timestamp: number;
  activityType?: string;
  city?: string;
  pointIndex: number;
  localSpeedKmh: number;
}

function interpolateAtProgress(
  points: TimelinePoint[],
  progress: number
): InterpolatedState {
  if (points.length === 0) {
    return {
      lat: -6.2088,
      lng: 106.8456,
      cumulativeDistanceMeters: 0,
      timestamp: Date.now(),
      pointIndex: 0,
      localSpeedKmh: 40,
    };
  }
  if (points.length === 1 || progress <= 0) {
    return {
      lat: points[0].lat,
      lng: points[0].lng,
      cumulativeDistanceMeters: 0,
      timestamp: points[0].timestamp,
      activityType: points[0].activityType,
      city: points[0].city,
      pointIndex: 0,
      localSpeedKmh: 40,
    };
  }
  if (progress >= 1) {
    const last = points[points.length - 1];
    return {
      lat: last.lat,
      lng: last.lng,
      cumulativeDistanceMeters: last.cumulativeDistanceMeters,
      timestamp: last.timestamp,
      activityType: last.activityType,
      city: last.city,
      pointIndex: points.length - 1,
      localSpeedKmh: 40,
    };
  }

  // Map 0..0.88 of story progress to full 0..1 route traversal,
  // leaving 0.88..1.0 for the smooth zoom-out outro
  const routeProgress = Math.min(1, progress / 0.88);
  const exactIdx = routeProgress * (points.length - 1);
  const idx = Math.floor(exactIdx);
  const frac = exactIdx - idx;
  const p0 = points[idx];
  const p1 = points[Math.min(points.length - 1, idx + 1)];

  const lat = p0.lat + (p1.lat - p0.lat) * frac;
  const lng = p0.lng + (p1.lng - p0.lng) * frac;
  const dist =
    p0.cumulativeDistanceMeters +
    (p1.cumulativeDistanceMeters - p0.cumulativeDistanceMeters) * frac;
  const ts = p0.timestamp + (p1.timestamp - p0.timestamp) * frac;

  const segMeters = haversineMeters(p0.lat, p0.lng, p1.lat, p1.lng);
  const dtHours = Math.max(0.01, (p1.timestamp - p0.timestamp) / 3_600_000);
  const localSpeedKmh = segMeters / 1000 / dtHours;

  return {
    lat,
    lng,
    cumulativeDistanceMeters: dist,
    timestamp: ts,
    activityType: p1.activityType ?? p0.activityType,
    city: p1.city ?? p0.city,
    pointIndex: idx,
    localSpeedKmh,
  };
}

function buildRouteGeoJson(
  points: TimelinePoint[],
  current: InterpolatedState,
  progress: number
): GeoJSON.Feature<GeoJSON.LineString> {
  const routeProgress = Math.min(1, progress / 0.88);
  const endIdx = Math.floor(routeProgress * (points.length - 1));
  const coords: [number, number][] = [];

  for (let i = 0; i <= endIdx && i < points.length; i++) {
    coords.push([points[i].lng, points[i].lat]);
  }
  coords.push([current.lng, current.lat]);

  if (coords.length < 2 && points.length > 0) {
    coords.push([points[0].lng, points[0].lat]);
  }

  return {
    type: "Feature",
    properties: {},
    geometry: {
      type: "LineString",
      coordinates: coords,
    },
  };
}

function ActivityVehicleIcon({ activityType }: { activityType?: string }) {
  const upper = (activityType ?? "").toUpperCase();
  if (upper.includes("FLY")) return <Plane className="h-3.5 w-3.5" />;
  if (upper.includes("TRAIN") || upper.includes("RAIL") || upper.includes("SUBWAY"))
    return <Train className="h-3.5 w-3.5" />;
  if (upper.includes("WALK") || upper.includes("RUN"))
    return <Footprints className="h-3.5 w-3.5" />;
  return <Car className="h-3.5 w-3.5" />;
}

export const StoryCanvas = forwardRef<StoryCanvasHandle, StoryCanvasProps>(
  function StoryCanvas({ timeline, config, progress, isPlaying }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const mapLoadedRef = useRef(false);
    const outroFitTriggeredRef = useRef(false);
    const smoothedCenterRef = useRef<{ lat: number; lng: number } | null>(null);
    const particlesRef = useRef<Particle[]>([]);

    const theme = THEMES[config.themeId];
    const [activeCitySticker, setActiveCitySticker] = useState<string | null>(null);
    const lastCityRef = useRef<string | null>(null);
    const stickerTimerRef = useRef<number | null>(null);

    const current = useMemo(
      () => interpolateAtProgress(timeline.points, progress),
      [timeline.points, progress]
    );

    const fullBounds = useMemo(() => {
      const bounds = new maplibregl.LngLatBounds();
      for (const p of timeline.points) {
        bounds.extend([p.lng, p.lat]);
      }
      return bounds;
    }, [timeline.points]);

    const dateRangeLabel = useMemo(() => {
      const start = new Date(timeline.stats.startTime).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      });
      const end = new Date(timeline.stats.endTime).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      return `${start} — ${end}`;
    }, [timeline.stats.startTime, timeline.stats.endTime]);

    // Trigger temporary tilted Polaroid city sticker when crossing into a new city
    useEffect(() => {
      if (!config.showCityStickers) {
        setActiveCitySticker(null);
        return;
      }
      if (current.city && current.city !== lastCityRef.current) {
        lastCityRef.current = current.city;
        setActiveCitySticker(current.city);
        if (stickerTimerRef.current) {
          window.clearTimeout(stickerTimerRef.current);
        }
        stickerTimerRef.current = window.setTimeout(() => {
          setActiveCitySticker(null);
        }, 2300);
      }
    }, [current.city, config.showCityStickers]);

    useEffect(() => {
      return () => {
        if (stickerTimerRef.current) window.clearTimeout(stickerTimerRef.current);
      };
    }, []);

    // Initialize MapLibre GL JS instance
    useEffect(() => {
      if (!mapContainerRef.current) return;
      const startPt = timeline.points[0];
      smoothedCenterRef.current = { lat: startPt.lat, lng: startPt.lng };

      let usingFallback = false;
      const map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: theme.styleUrl,
        center: [startPt.lng, startPt.lat],
        zoom: 10,
        interactive: false,
        attributionControl: { compact: true },
        canvasContextAttributes: {
          preserveDrawingBuffer: true,
          antialias: true,
        },
      });

      map.on("error", () => {
        if (!usingFallback) {
          usingFallback = true;
          map.setStyle(theme.fallbackStyleUrl);
        }
      });

      map.on("load", () => {
        mapLoadedRef.current = true;
        map.addSource("route", {
          type: "geojson",
          data: buildRouteGeoJson(timeline.points, current, progress),
        });

        map.addLayer({
          id: "route-glow",
          type: "line",
          source: "route",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": theme.routeGlowColor,
            "line-width": theme.routeWidth + 2.2,
            "line-blur": 1.5,
          },
        });

        map.addLayer({
          id: "route-line",
          type: "line",
          source: "route",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": theme.routeColor,
            "line-width": theme.routeWidth,
            ...(theme.routeDashed ? { "line-dasharray": [2, 2] } : {}),
          },
        });
      });

      mapRef.current = map;

      return () => {
        mapLoadedRef.current = false;
        map.remove();
        mapRef.current = null;
      };
      // Re-create map only when timeline or theme tile URL changes
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timeline, theme.id]);

    // Update route & hybrid camera on progress change
    const applyProgressToMap = (targetProgress: number, instant = false) => {
      const map = mapRef.current;
      if (!map || !mapLoadedRef.current) return;

      const state = interpolateAtProgress(timeline.points, targetProgress);
      const src = map.getSource("route") as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData(buildRouteGeoJson(timeline.points, state, targetProgress));
      }

      if (targetProgress < 0.88) {
        outroFitTriggeredRef.current = false;
        const prev = smoothedCenterRef.current ?? { lat: state.lat, lng: state.lng };
        const alpha = instant ? 1 : 0.22;
        const nextLat = prev.lat + (state.lat - prev.lat) * alpha;
        const nextLng = prev.lng + (state.lng - prev.lng) * alpha;
        smoothedCenterRef.current = { lat: nextLat, lng: nextLng };

        // Zoom 9..11 based on local speed
        const targetZoom =
          state.localSpeedKmh > 180
            ? 8.8
            : state.localSpeedKmh > 75
              ? 9.6
              : 10.8;

        map.jumpTo({
          center: [nextLng, nextLat],
          zoom: targetZoom,
        });
      } else if (!outroFitTriggeredRef.current || instant) {
        outroFitTriggeredRef.current = true;
        map.fitBounds(fullBounds, {
          padding: { top: 110, bottom: 165, left: 48, right: 48 },
          duration: instant ? 0 : 950,
          maxZoom: 12,
        });
      }
    };

    useEffect(() => {
      applyProgressToMap(progress, !isPlaying);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [progress, isPlaying]);

    // Expose imperative handle for video exporter
    useImperativeHandle(ref, () => ({
      getContainerElement: () => containerRef.current,
      seekToProgress: async (p: number) => {
        applyProgressToMap(p, true);
      },
    }));

    // Particle canvas animation loop
    useEffect(() => {
      const canvas = particleCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        canvas.width = Math.max(1, Math.round(rect.width));
        canvas.height = Math.max(1, Math.round(rect.height));
        particlesRef.current = createParticles(
          34,
          canvas.width,
          canvas.height,
          theme.particleType
        );
      };

      resize();
      let rafId = 0;

      const render = (timeMs: number) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (config.showParticles && theme.particleType !== "none") {
          stepAndDrawParticles(
            ctx,
            particlesRef.current,
            canvas.width,
            canvas.height,
            theme,
            timeMs
          );
        }
        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);
      return () => cancelAnimationFrame(rafId);
    }, [theme, config.showParticles]);

    // Live miniature route preview (minimap) in bottom-right
    useEffect(() => {
      const canvas = minimapCanvasRef.current;
      if (!canvas || !config.showMinimap) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      let minLat = Infinity;
      let maxLat = -Infinity;
      let minLng = Infinity;
      let maxLng = -Infinity;
      for (const p of timeline.points) {
        if (p.lat < minLat) minLat = p.lat;
        if (p.lat > maxLat) maxLat = p.lat;
        if (p.lng < minLng) minLng = p.lng;
        if (p.lng > maxLng) maxLng = p.lng;
      }

      const latSpan = Math.max(0.01, maxLat - minLat);
      const lngSpan = Math.max(0.01, maxLng - minLng);
      const pad = 10;

      const project = (lat: number, lng: number): [number, number] => {
        const x = pad + ((lng - minLng) / lngSpan) * (w - pad * 2);
        const y = h - pad - ((lat - minLat) / latSpan) * (h - pad * 2);
        return [x, y];
      };

      // Full route track
      ctx.beginPath();
      timeline.points.forEach((p, idx) => {
        const [x, y] = project(p.lat, p.lng);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = theme.isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.2)";
      ctx.lineWidth = 1.75;
      ctx.stroke();

      // Active traversed route
      ctx.beginPath();
      for (let i = 0; i <= current.pointIndex; i++) {
        const p = timeline.points[i];
        const [x, y] = project(p.lat, p.lng);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const [cx, cy] = project(current.lat, current.lng);
      ctx.lineTo(cx, cy);
      ctx.strokeStyle = theme.routeColor;
      ctx.lineWidth = 2.25;
      ctx.stroke();

      // Moving progress dot
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = theme.avatarRingColor;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
    }, [timeline.points, current, theme, config.showMinimap]);

    const currentKm = (current.cumulativeDistanceMeters / 1000).toFixed(1);
    const totalKm = Math.round(timeline.stats.totalDistanceMeters / 1000).toLocaleString(
      "id-ID"
    );
    const isOutro = progress >= 0.88;

    return (
      <div
        ref={containerRef}
        data-hud-title={config.title || "Perjalanan Saya"}
        data-hud-dates={dateRangeLabel}
        data-hud-distance={`${currentKm} / ${totalKm} km`}
        data-hud-city={activeCitySticker ?? ""}
        data-hud-progress={progress.toFixed(4)}
        data-hud-text={theme.textPrimary}
        data-hud-accent={theme.routeColor}
        data-hud-card-bg={theme.cardBg}
        data-hud-bg-fallback={theme.mapBgFallback}
        data-hud-map-filter={theme.mapFilter}
        data-hud-map-tint={theme.mapTintColor}
        data-hud-watermark={
          config.showWatermark ? "visualizer.raflianggoro.com" : ""
        }
        data-hud-author-name={config.authorName || "Penjelajah"}
        data-hud-author-handle={config.authorHandle || ""}
        data-hud-initials={(config.initials || "TV").slice(0, 2).toUpperCase()}
        data-hud-avatar={config.avatarDataUrl ?? ""}
        data-hud-avatar-bg={theme.avatarBgColor}
        data-hud-avatar-text={theme.avatarTextColor}
        data-hud-tape={theme.stickerTape}
        data-hud-card-border={theme.cardBorder}
        data-hud-total-km={totalKm}
        data-hud-days={String(timeline.stats.travelDays)}
        data-hud-cities-count={String(timeline.stats.citiesVisited.length)}
        data-hud-farthest-km={String(
          Math.round(timeline.stats.farthestFromStartMeters / 1000)
        )}
        className="relative w-full max-w-[390px] aspect-[9/16] rounded-[28px] overflow-hidden border border-zinc-800 shadow-2xl select-none"
        style={{ backgroundColor: theme.mapBgFallback }}
      >
        {/* 1. MapLibre GL JS Layer (OpenFreeMap Vector Tiles) */}
        <div
          ref={mapContainerRef}
          className="absolute inset-0 h-full w-full"
          style={{ filter: theme.mapFilter }}
        />

        {/* 2. Theme Color Tint Overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundColor: theme.mapTintColor }}
        />

        {/* 3. Particle Canvas Overlay */}
        <canvas
          ref={particleCanvasRef}
          className="absolute inset-0 h-full w-full pointer-events-none"
        />

        {/* 3b. Soft Top & Bottom Gradient Scrims so map labels never clash with HUD text */}
        <div
          className="absolute inset-x-0 top-0 h-44 pointer-events-none"
          style={{
            background: `linear-gradient(to bottom, ${theme.mapBgFallback}eb 0%, ${theme.mapBgFallback}b8 55%, transparent 100%)`,
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
          style={{
            background: `linear-gradient(to top, ${theme.mapBgFallback}eb 0%, ${theme.mapBgFallback}b8 55%, transparent 100%)`,
          }}
        />

        {/* 4. Center Moving Avatar / Vehicle Marker (visible during route tracking) */}
        {!isOutro && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="relative flex items-center justify-center">
              <span
                className="absolute h-12 w-12 rounded-full animate-ping opacity-25"
                style={{ backgroundColor: theme.avatarRingColor }}
              />
              <div
                className="relative h-8 w-8 rounded-full border-2 overflow-hidden flex items-center justify-center shadow-md"
                style={{
                  borderColor: theme.avatarRingColor,
                  backgroundColor: theme.avatarBgColor,
                  color: theme.avatarTextColor,
                }}
              >
                {config.avatarDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={config.avatarDataUrl}
                    alt="Avatar"
                    className="h-full w-full object-cover"
                  />
                ) : config.initials.trim() ? (
                  <span className="font-mono text-[10px] font-bold">
                    {config.initials.slice(0, 2).toUpperCase()}
                  </span>
                ) : (
                  <ActivityVehicleIcon activityType={current.activityType} />
                )}
              </div>
            </div>
          </div>
        )}

        {/* 5. Top Editorial Header (Borderless) & Temporary Tilted Polaroid City Sticker */}
        <div className="relative z-10 p-5 pt-5 pointer-events-none">
          {/* Top Author Row */}
          <div className="flex items-center gap-2.5">
            <div
              className="h-7 w-7 rounded-full border-[1.5px] overflow-hidden flex items-center justify-center shrink-0"
              style={{
                borderColor: theme.avatarRingColor,
                backgroundColor: theme.avatarBgColor,
                color: theme.avatarTextColor,
              }}
            >
              {config.avatarDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={config.avatarDataUrl}
                  alt="Avatar"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-mono text-[9px] font-bold">
                  {(config.initials || "TV").slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="leading-tight">
              <p
                className="text-[11px] font-semibold tracking-tight"
                style={{ color: theme.textPrimary }}
              >
                {config.authorName || "Penjelajah"}
              </p>
              {config.authorHandle && (
                <p
                  className="text-[9px] opacity-70"
                  style={{ color: theme.textSecondary }}
                >
                  {config.authorHandle}
                </p>
              )}
            </div>
          </div>

          {/* Editorial Italic Serif Title + Dash + Date */}
          <div className="mt-3">
            <h2
              className="font-serif italic text-[24px] leading-[1.08] tracking-tight"
              style={{ color: theme.textPrimary }}
            >
              {config.title || "Perjalanan Saya"}
            </h2>
            <div className="mt-1.5 flex items-center gap-2">
              <span
                className="inline-block h-[2px] w-3.5 rounded-full"
                style={{ backgroundColor: theme.routeColor }}
              />
              <p
                className="font-mono text-[10px] tracking-wide opacity-85"
                style={{ color: theme.textSecondary }}
              >
                {config.subtitle || dateRangeLabel}
              </p>
            </div>
          </div>

          {/* Tilted Polaroid City Sticker */}
          {activeCitySticker && (
            <div className="mt-4 flex justify-start pl-3 transition-all duration-300">
              <div
                className="relative -rotate-2 px-5 py-1.5 shadow-lg border"
                style={{
                  backgroundColor: theme.stickerBg,
                  color: theme.stickerText,
                  borderColor: theme.stickerBorder,
                }}
              >
                <span
                  className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-2.5 w-8"
                  style={{ backgroundColor: theme.stickerTape }}
                />
                <p className="font-serif italic text-base leading-none tracking-tight">
                  {activeCitySticker}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 6. Outro Final Summary Card (88% - 100%) */}
        {isOutro && (
          <div className="absolute inset-x-5 top-28 z-20 pointer-events-none animate-fade-in">
            <div
              className="rounded-2xl border p-4 shadow-2xl"
              style={{
                backgroundColor: theme.cardBg,
                borderColor: theme.cardBorder,
              }}
            >
              <p
                className="font-mono text-[10px] uppercase tracking-widest opacity-80"
                style={{ color: theme.textSecondary }}
              >
                Ringkasan Perjalanan
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <p
                    className="font-mono text-lg font-bold"
                    style={{ color: theme.textPrimary }}
                  >
                    {totalKm} km
                  </p>
                  <p
                    className="text-[10px]"
                    style={{ color: theme.textSecondary }}
                  >
                    Total Jarak
                  </p>
                </div>
                <div>
                  <p
                    className="font-mono text-lg font-bold"
                    style={{ color: theme.textPrimary }}
                  >
                    {timeline.stats.travelDays} hari
                  </p>
                  <p
                    className="text-[10px]"
                    style={{ color: theme.textSecondary }}
                  >
                    Hari Aktif
                  </p>
                </div>
                <div>
                  <p
                    className="font-mono text-lg font-bold"
                    style={{ color: theme.textPrimary }}
                  >
                    {timeline.stats.citiesVisited.length} kota
                  </p>
                  <p
                    className="text-[10px]"
                    style={{ color: theme.textSecondary }}
                  >
                    Kota Terdeteksi
                  </p>
                </div>
                <div>
                  <p
                    className="font-mono text-lg font-bold"
                    style={{ color: theme.textPrimary }}
                  >
                    {Math.round(timeline.stats.farthestFromStartMeters / 1000)} km
                  </p>
                  <p
                    className="text-[10px]"
                    style={{ color: theme.textSecondary }}
                  >
                    Titik Terjauh
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top-Right Watermark Pill */}
        {config.showWatermark && (
          <div className="absolute top-5 right-5 z-10 pointer-events-none">
            <span
              className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[9px] tracking-wide shadow-sm"
              style={{
                backgroundColor: theme.cardBg,
                borderColor: theme.cardBorder,
                color: theme.textSecondary,
              }}
            >
              visualizer.raflianggoro.com
            </span>
          </div>
        )}

        {/* 7. Bottom HUD (Borderless Editorial): Distance Counter, Dotted Progress Bar & Floating Minimap */}
        <div className="absolute inset-x-5 bottom-5 z-10 pointer-events-none">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p
                className="font-serif text-[26px] leading-none tracking-tight"
                style={{ color: theme.textPrimary }}
              >
                <span className="font-semibold">
                  {Math.round(current.cumulativeDistanceMeters / 1000)}
                </span>{" "}
                <span className="opacity-70 text-[20px]">/ {totalKm} km</span>
              </p>
            </div>

            {config.showMinimap && (
              <div className="shrink-0">
                <canvas
                  ref={minimapCanvasRef}
                  data-minimap="true"
                  width={78}
                  height={64}
                  className="block"
                />
              </div>
            )}
          </div>

          {/* Dotted Progress Bar across bottom */}
          <div className="mt-2.5 flex items-center gap-1.5">
            {Array.from({ length: 20 }).map((_, idx) => {
              const threshold = (idx + 1) / 20;
              const filled = progress >= threshold - 0.025;
              const isTip =
                filled && (idx === 19 || progress < (idx + 2) / 20 - 0.025);
              return isTip ? (
                <span
                  key={idx}
                  className="text-[11px] leading-none"
                  style={{ color: theme.progressFill }}
                >
                  {theme.iconSymbol}
                </span>
              ) : (
                <span
                  key={idx}
                  className="h-1 w-1 rounded-full transition-colors"
                  style={{
                    backgroundColor: filled
                      ? theme.progressFill
                      : theme.progressTrack,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    );
  }
);
