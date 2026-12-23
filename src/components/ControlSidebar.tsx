"use client";

import React, { useRef } from "react";
import {
  Camera,
  Download,
  Image as ImageIcon,
  Layers,
  MapPin,
  Sparkles,
  Tag,
  Upload,
  X,
} from "lucide-react";
import { THEME_LIST } from "@/lib/themes";
import {
  DatePresetId,
  DurationPreset,
  ExportResolution,
  ParsedTimeline,
  StudioConfig,
  ThemeId,
} from "@/lib/types";

interface ControlSidebarProps {
  timeline: ParsedTimeline;
  config: StudioConfig;
  activePreset: DatePresetId;
  customStart: string;
  customEnd: string;
  exportProgress: number | null;
  exportStatus: string;
  onConfigChange: (patch: Partial<StudioConfig>) => void;
  onPresetChange: (preset: DatePresetId) => void;
  onCustomDateChange: (start: string, end: string) => void;
  onUploadNewJson: (file: File) => void;
  onExportPng: () => void;
  onExportVideo: () => void;
  onCancelExport: () => void;
}

const DATE_PRESETS: Array<{ id: DatePresetId; label: string }> = [
  { id: "rekap-tahun-ini", label: "Rekap Tahun Ini" },
  { id: "bulan-terbaik", label: "Bulan Terbaik" },
  { id: "hari-terjauh", label: "Hari Terjauh" },
  { id: "custom", label: "Custom Range" },
];

const DURATIONS: DurationPreset[] = [15, 30, 60];

export function ControlSidebar({
  timeline,
  config,
  activePreset,
  customStart,
  customEnd,
  exportProgress,
  exportStatus,
  onConfigChange,
  onPresetChange,
  onCustomDateChange,
  onUploadNewJson,
  onExportPng,
  onExportVideo,
  onCancelExport,
}: ControlSidebarProps) {
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onConfigChange({ avatarDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const totalKm = Math.round(timeline.stats.totalDistanceMeters / 1000).toLocaleString(
    "id-ID"
  );

  return (
    <aside className="w-full lg:w-[390px] shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-[#09090b] flex flex-col lg:h-[calc(100vh-57px)] lg:overflow-y-auto">
      <div className="p-5 space-y-6">
        {/* Telemetry Summary */}
        <section className="rounded-lg border border-zinc-800 bg-zinc-950 p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Telemetri Rute ({timeline.stats.formatDetected})
            </span>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-1 font-mono text-[10px] text-zinc-300 hover:bg-zinc-800"
            >
              <Upload className="h-3 w-3" />
              Ganti JSON
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadNewJson(f);
              }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono">
            <div className="rounded border border-zinc-800/80 bg-zinc-900/50 p-2">
              <p className="text-xs font-bold text-zinc-100">{totalKm} km</p>
              <p className="text-[10px] text-zinc-500">Jarak</p>
            </div>
            <div className="rounded border border-zinc-800/80 bg-zinc-900/50 p-2">
              <p className="text-xs font-bold text-zinc-100">
                {timeline.stats.travelDays} hr
              </p>
              <p className="text-[10px] text-zinc-500">Aktif</p>
            </div>
            <div className="rounded border border-zinc-800/80 bg-zinc-900/50 p-2">
              <p className="text-xs font-bold text-zinc-100">
                {timeline.stats.pointCount}
              </p>
              <p className="text-[10px] text-zinc-500">Titik</p>
            </div>
          </div>
        </section>

        {/* Date Range Presets */}
        <section className="space-y-2.5">
          <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            Rentang Waktu
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {DATE_PRESETS.map((p) => {
              const active = activePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPresetChange(p.id)}
                  className={`rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? "border-zinc-200 bg-zinc-100 text-zinc-950"
                      : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {activePreset === "custom" && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <span className="block font-mono text-[10px] text-zinc-500 mb-1">
                  Mulai
                </span>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => onCustomDateChange(e.target.value, customEnd)}
                  className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-200"
                />
              </div>
              <div>
                <span className="block font-mono text-[10px] text-zinc-500 mb-1">
                  Akhir
                </span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => onCustomDateChange(customStart, e.target.value)}
                  className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-200"
                />
              </div>
            </div>
          )}
        </section>

        {/* Story Title & Avatar */}
        <section className="space-y-3">
          <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            Judul &amp; Profil Penjelajah
          </label>
          <input
            type="text"
            value={config.title}
            onChange={(e) => onConfigChange({ title: e.target.value })}
            placeholder="Judul cerita (mis. Hari dengan jarak terjauh)"
            className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={config.authorName}
              onChange={(e) => onConfigChange({ authorName: e.target.value })}
              placeholder="Nama Anda"
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
            <input
              type="text"
              value={config.authorHandle}
              onChange={(e) => onConfigChange({ authorHandle: e.target.value })}
              placeholder="@username"
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              {config.avatarDataUrl ? "Ganti Foto" : "Upload Foto Profil"}
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleAvatarFile(f);
              }}
            />
            {config.avatarDataUrl ? (
              <button
                type="button"
                onClick={() => onConfigChange({ avatarDataUrl: null })}
                className="rounded border border-zinc-800 p-1.5 text-zinc-400 hover:text-zinc-100"
                title="Hapus foto"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <input
                type="text"
                maxLength={2}
                value={config.initials}
                onChange={(e) => onConfigChange({ initials: e.target.value })}
                placeholder="Inisial"
                className="w-20 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-200 placeholder:text-zinc-600"
              />
            )}
          </div>
        </section>

        {/* 6 Visual Themes */}
        <section className="space-y-2.5">
          <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            Tema Visual (6 Kurasi)
          </label>
          <div className="grid grid-cols-2 gap-2">
            {THEME_LIST.map((t) => {
              const selected = config.themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onConfigChange({ themeId: t.id as ThemeId })}
                  className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors ${
                    selected
                      ? "border-zinc-200 bg-zinc-900"
                      : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
                  }`}
                >
                  <span
                    className="h-5 w-5 rounded-full border shrink-0 flex items-center justify-center text-[10px]"
                    style={{
                      backgroundColor: t.mapBgFallback,
                      borderColor: t.routeColor,
                      color: t.routeColor,
                    }}
                  >
                    {t.iconSymbol}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-100 truncate">
                      {t.name}
                    </p>
                    <p className="font-mono text-[9px] text-zinc-500 truncate">
                      {t.tagline}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Overlay Toggles */}
        <section className="space-y-2">
          <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            Elemen Overlay
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onConfigChange({ showCityStickers: !config.showCityStickers })
              }
              className={`flex items-center justify-center gap-1 rounded border py-1.5 text-[11px] ${
                config.showCityStickers
                  ? "border-zinc-300 bg-zinc-900 text-zinc-100"
                  : "border-zinc-800 bg-zinc-950 text-zinc-500"
              }`}
            >
              <MapPin className="h-3 w-3" />
              Stiker
            </button>
            <button
              type="button"
              onClick={() => onConfigChange({ showMinimap: !config.showMinimap })}
              className={`flex items-center justify-center gap-1 rounded border py-1.5 text-[11px] ${
                config.showMinimap
                  ? "border-zinc-300 bg-zinc-900 text-zinc-100"
                  : "border-zinc-800 bg-zinc-950 text-zinc-500"
              }`}
            >
              <Layers className="h-3 w-3" />
              Minimap
            </button>
            <button
              type="button"
              onClick={() => onConfigChange({ showParticles: !config.showParticles })}
              className={`flex items-center justify-center gap-1 rounded border py-1.5 text-[11px] ${
                config.showParticles
                  ? "border-zinc-300 bg-zinc-900 text-zinc-100"
                  : "border-zinc-800 bg-zinc-950 text-zinc-500"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Partikel
            </button>
            <button
              type="button"
              onClick={() => onConfigChange({ showWatermark: !config.showWatermark })}
              className={`flex items-center justify-center gap-1 rounded border py-1.5 text-[11px] ${
                config.showWatermark
                  ? "border-zinc-300 bg-zinc-900 text-zinc-100"
                  : "border-zinc-800 bg-zinc-950 text-zinc-500"
              }`}
            >
              <Tag className="h-3 w-3" />
              Watermark
            </button>
          </div>
        </section>

        {/* Duration & Resolution */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Durasi &amp; Resolusi
            </label>
            <select
              value={config.resolution}
              onChange={(e) =>
                onConfigChange({
                  resolution: e.target.value as ExportResolution,
                })
              }
              className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-[10px] text-zinc-200"
            >
              <option value="720x1280">720×1280 (HD)</option>
              <option value="1080x1920">1080×1920 (FHD)</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {DURATIONS.map((sec) => {
              const active = config.durationSec === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onConfigChange({ durationSec: sec })}
                  className={`rounded-md border py-2 font-mono text-xs font-medium ${
                    active
                      ? "border-zinc-200 bg-zinc-100 text-zinc-950"
                      : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {sec} detik
                </button>
              );
            })}
          </div>
        </section>

        {/* Export Controls */}
        <section className="pt-2 border-t border-zinc-800 space-y-2.5">
          {exportProgress !== null ? (
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-zinc-200 truncate">{exportStatus}</span>
                <span className="text-zinc-400">{exportProgress}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-zinc-100 transition-all duration-150"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
              <button
                type="button"
                onClick={onCancelExport}
                className="w-full rounded border border-red-900/60 bg-red-950/30 py-1.5 font-mono text-[11px] text-red-300 hover:bg-red-950/60"
              >
                Batalkan Ekspor
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportPng}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>PNG 9:16</span>
              </button>
              <button
                type="button"
                onClick={onExportVideo}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-100 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Ekspor Video</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}
