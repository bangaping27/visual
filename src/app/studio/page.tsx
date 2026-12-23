"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Pause, Play, RotateCcw } from "lucide-react";
import { ControlSidebar } from "@/components/ControlSidebar";
import { StoryCanvas, StoryCanvasHandle } from "@/components/StoryCanvas";
import { exportSnapshotPng, exportStoryVideo } from "@/lib/exporter";
import {
  computeDatePreset,
  filterTimelineByRange,
  parseTimelineJson,
} from "@/lib/parser";
import { getSampleParsedTimeline } from "@/lib/sample-data";
import { loadActiveTimeline, saveActiveTimeline } from "@/lib/storage";
import { DatePresetId, ParsedTimeline, StudioConfig } from "@/lib/types";

export default function StudioPage() {
  const canvasRef = useRef<StoryCanvasHandle | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const [rawTimeline, setRawTimeline] = useState<ParsedTimeline | null>(null);
  const [activePreset, setActivePreset] = useState<DatePresetId>("rekap-tahun-ini");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportStatus, setExportStatus] = useState("");
  const [toastError, setToastError] = useState<string | null>(null);

  const [config, setConfig] = useState<StudioConfig>({
    title: "Rekap Tahun Ini",
    subtitle: "",
    authorName: "Penjelajah",
    authorHandle: "@timeline",
    themeId: "mekar",
    durationSec: 15,
    avatarDataUrl: null,
    initials: "TV",
    showMinimap: true,
    showCityStickers: true,
    showParticles: true,
    showWatermark: true,
    resolution: "720x1280",
  });

  // Load uploaded timeline from IndexedDB or fallback to sample
  useEffect(() => {
    let mounted = true;
    void (async () => {
      const saved = await loadActiveTimeline();
      if (!mounted) return;
      const data = saved ?? getSampleParsedTimeline();
      setRawTimeline(data);
      const startIso = new Date(data.stats.startTime).toISOString().slice(0, 10);
      const endIso = new Date(data.stats.endTime).toISOString().slice(0, 10);
      setCustomStart(startIso);
      setCustomEnd(endIso);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredTimeline = useMemo(() => {
    if (!rawTimeline) return null;
    if (activePreset === "custom" && customStart && customEnd) {
      const s = Date.parse(customStart);
      const e = Date.parse(customEnd) + 86_399_999;
      if (Number.isFinite(s) && Number.isFinite(e) && e >= s) {
        return filterTimelineByRange(rawTimeline, s, e);
      }
      return rawTimeline;
    }
    const presetRange = computeDatePreset(rawTimeline, activePreset);
    return filterTimelineByRange(
      rawTimeline,
      presetRange.startMs,
      presetRange.endMs
    );
  }, [rawTimeline, activePreset, customStart, customEnd]);

  // Playback loop driven by performance.now()
  useEffect(() => {
    if (!isPlaying) return;
    const durationMs = config.durationSec * 1000;
    const startOffsetMs = progress * durationMs;
    const startPerf = performance.now() - startOffsetMs;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startPerf;
      const next = Math.min(1, elapsed / durationMs);
      setProgress(next);
      if (next >= 1) {
        setIsPlaying(false);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, config.durationSec]);

  const handleUploadNewJson = useCallback(async (file: File) => {
    setToastError(null);
    try {
      const text = await file.text();
      const parsed = parseTimelineJson(text);
      await saveActiveTimeline(parsed);
      setRawTimeline(parsed);
      setIsPlaying(false);
      setProgress(0);
    } catch (err) {
      setToastError(
        err instanceof Error ? err.message : "Gagal memproses Timeline.json."
      );
    }
  }, []);

  const handleExportPng = useCallback(async () => {
    const el = canvasRef.current?.getContainerElement();
    if (!el) return;
    setToastError(null);
    setIsPlaying(false);
    try {
      await exportSnapshotPng(el, `timeline-story-${config.themeId}.png`);
    } catch (err) {
      setToastError(
        err instanceof Error ? err.message : "Gagal mengekspor gambar PNG."
      );
    }
  }, [config.themeId]);

  const handleExportVideo = useCallback(async () => {
    const handle = canvasRef.current;
    const el = handle?.getContainerElement();
    if (!handle || !el) return;

    setToastError(null);
    setIsPlaying(false);
    const controller = new AbortController();
    exportAbortRef.current = controller;
    setExportProgress(0);
    setExportStatus("Menyiapkan frame...");

    try {
      await exportStoryVideo({
        containerEl: el,
        durationSec: config.durationSec,
        resolution: config.resolution,
        fps: 30,
        signal: controller.signal,
        onProgressFrame: async (p) => {
          setProgress(p);
          await handle.seekToProgress(p);
        },
        onExportProgress: (pct, statusLabel) => {
          setExportProgress(pct);
          setExportStatus(statusLabel);
        },
      });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setToastError(
          err instanceof Error ? err.message : "Gagal mengekspor video."
        );
      }
    } finally {
      exportAbortRef.current = null;
      setExportProgress(null);
      setExportStatus("");
    }
  }, [config.durationSec, config.resolution]);

  if (!filteredTimeline) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center font-mono text-xs text-zinc-400">
        Memuat studio perjalanan...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
      {/* Studio Top Bar */}
      <header className="h-[57px] border-b border-zinc-800 px-5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Beranda</span>
          </Link>
          <span className="font-semibold text-sm tracking-tight">
            Timeline Studio
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-400">
          <span className="hidden sm:inline">
            {filteredTimeline.stats.citiesVisited.slice(0, 4).join(" → ")}
            {filteredTimeline.stats.citiesVisited.length > 4 ? " ..." : ""}
          </span>
          <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-emerald-400">
            100% Client-Side
          </span>
        </div>
      </header>

      {toastError && (
        <div className="border-b border-red-900/60 bg-red-950/40 px-5 py-2 font-mono text-xs text-red-300 flex items-center justify-between">
          <span>{toastError}</span>
          <button
            type="button"
            onClick={() => setToastError(null)}
            className="underline"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Split Studio Body */}
      <div className="flex-1 flex flex-col lg:flex-row">
        <ControlSidebar
          timeline={filteredTimeline}
          config={config}
          activePreset={activePreset}
          customStart={customStart}
          customEnd={customEnd}
          exportProgress={exportProgress}
          exportStatus={exportStatus}
          onConfigChange={(patch) =>
            setConfig((prev) => ({ ...prev, ...patch }))
          }
          onPresetChange={(preset) => {
            setActivePreset(preset);
            setIsPlaying(false);
            setProgress(0);
            const presetTitles: Record<DatePresetId, string> = {
              "rekap-tahun-ini": "Rekap Tahun Ini",
              "bulan-terbaik": "Bulan Terbaik",
              "hari-terjauh": "Hari dengan jarak terjauh",
              custom: "Perjalanan Pilihan",
            };
            setConfig((prev) => ({ ...prev, title: presetTitles[preset] }));
          }}
          onCustomDateChange={(s, e) => {
            setCustomStart(s);
            setCustomEnd(e);
            setIsPlaying(false);
            setProgress(0);
          }}
          onUploadNewJson={(file) => void handleUploadNewJson(file)}
          onExportPng={() => void handleExportPng()}
          onExportVideo={() => void handleExportVideo()}
          onCancelExport={() => exportAbortRef.current?.abort()}
        />

        {/* Right Live 9:16 Story Preview Stage */}
        <main className="flex-1 bg-[#09090b] flex flex-col items-center justify-center p-6 lg:p-8 gap-5">
          <StoryCanvas
            ref={canvasRef}
            timeline={filteredTimeline}
            config={config}
            progress={progress}
            isPlaying={isPlaying}
          />

          {/* Playback Scrubber Bar */}
          <div className="w-full max-w-[390px] rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (progress >= 1) setProgress(0);
                setIsPlaying((p) => !p);
              }}
              className="h-8 w-8 rounded-lg bg-zinc-100 text-zinc-950 flex items-center justify-center hover:bg-zinc-200 shrink-0"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current ml-0.5" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.002}
              value={progress}
              onChange={(e) => {
                setIsPlaying(false);
                setProgress(Number.parseFloat(e.target.value));
              }}
              className="flex-1 accent-zinc-100 cursor-pointer"
            />

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setProgress(0);
              }}
              className="h-8 w-8 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 flex items-center justify-center hover:bg-zinc-800 shrink-0"
              aria-label="Reset"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <span className="font-mono text-[11px] text-zinc-400 w-10 text-right">
              {Math.round(progress * config.durationSec)}s
            </span>
          </div>
        </main>
      </div>
    </div>
  );
}
