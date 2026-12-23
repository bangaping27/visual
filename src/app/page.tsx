"use client";

import React, { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Code2,
  Cpu,
  FileJson,
  Lock,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
} from "lucide-react";
import { PhoneMockups } from "@/components/PhoneMockups";
import { parseTimelineJson } from "@/lib/parser";
import { getSampleParsedTimeline } from "@/lib/sample-data";
import { saveActiveTimeline } from "@/lib/storage";

export default function LandingPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setIsLoading(true);
      try {
        const text = await file.text();
        const parsed = parseTimelineJson(text);
        await saveActiveTimeline(parsed);
        router.push("/studio");
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Gagal membaca file Timeline.json."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        void handleFile(file);
      }
    },
    [handleFile]
  );

  const handleSample = useCallback(async () => {
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const sample = getSampleParsedTimeline();
      await saveActiveTimeline(sample);
      router.push("/studio");
    } catch {
      setErrorMsg("Gagal memuat contoh perjalanan.");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="border-b border-zinc-800 px-6 py-4">
        <div className="mx-auto max-w-6xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-7 w-7 rounded border border-zinc-700 bg-zinc-900 flex items-center justify-center font-mono text-xs font-semibold text-zinc-100">
              TV
            </div>
            <div>
              <span className="font-semibold tracking-tight text-sm text-zinc-100">
                Timeline Visualizer
              </span>
              <span className="ml-2.5 hidden sm:inline-block rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                CLIENT-SIDE ONLY
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="https://github.com/bangaping27/visual"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-zinc-100 transition-colors"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Source Code</span>
            </a>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              <span>Buka Studio</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Split Layout */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column: Editorial Copy + Dropzone */}
        <div className="lg:col-span-6 space-y-7">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 font-mono text-[11px] text-zinc-300">
              <Lock className="h-3 w-3 text-emerald-400" />
              <span>Zero server upload — data tidak pernah keluar dari browser</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[52px] leading-[1.06] tracking-tight text-zinc-50">
              Ubah <span className="italic text-zinc-300">Timeline.json</span>{" "}
              menjadi cerita perjalanan 9:16.
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
              Visualisasikan riwayat perjalanan Google Maps Anda dengan kamera
              peta sinematik, stiker kota otomatis, 6 tema kurasi, dan ekspor
              video MP4/WebM langsung di perangkat Anda.
            </p>
          </div>

          {/* Drag & Drop Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                fileInputRef.current?.click();
              }
            }}
            className={`group cursor-pointer rounded-xl border border-dashed p-7 transition-colors ${
              isDragging
                ? "border-zinc-300 bg-zinc-900"
                : "border-zinc-800 bg-zinc-950 hover:border-zinc-600 hover:bg-zinc-900/50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />

            <div className="flex flex-col items-center text-center space-y-3">
              <div className="h-11 w-11 rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-center group-hover:border-zinc-600 transition-colors">
                {isLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent" />
                ) : (
                  <Upload className="h-5 w-5 text-zinc-300" />
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-zinc-100">
                  {isLoading
                    ? "Memproses koordinat perjalanan..."
                    : "Tarik & lepas Timeline.json di sini"}
                </p>
                <p className="mt-1 font-mono text-[11px] text-zinc-500">
                  Mendukung format on-device 2025/2026, semanticSegments, &amp; Takeout legacy
                </p>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-900/60 bg-red-950/40 px-4 py-3 text-xs text-red-300 font-mono">
              {errorMsg}
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleSample()}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Coba contoh perjalanan</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors disabled:opacity-50"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>Pilih file JSON</span>
            </button>
          </div>

          {/* Privacy & Tech Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-900">
            <div className="flex items-start gap-2.5 rounded-lg border border-zinc-800/80 bg-zinc-950 p-3">
              <ShieldCheck className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-zinc-200">100% Lokal</p>
                <p className="text-[11px] text-zinc-500">
                  Parsing &amp; geocoding di RAM browser
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-zinc-800/80 bg-zinc-950 p-3">
              <Cpu className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-zinc-200">WebCodecs MP4</p>
                <p className="text-[11px] text-zinc-500">
                  Render 30fps H.264 / WebM fallback
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-zinc-800/80 bg-zinc-950 p-3">
              <Sparkles className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-zinc-200">6 Tema Visual</p>
                <p className="text-[11px] text-zinc-500">
                  Mekar, Kilas Balik, Malam, Salju, Senja, Klasik
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: 3 Tilted Phone Preview Mockups */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <PhoneMockups />
          <p className="mt-4 font-mono text-[11px] text-zinc-500 text-center">
            Preview 9:16 Story — Klasik · Kilas Balik · Mekar
          </p>
        </div>
      </main>

      {/* How to export Google Maps Timeline */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-14">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-zinc-800">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Panduan Ekspor Data
              </p>
              <h2 className="mt-1 font-serif text-2xl text-zinc-100">
                How to export your Google Maps Timeline
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-zinc-300 self-start">
              <Smartphone className="h-3.5 w-3.5" />
              <span>Android · iOS · Takeout</span>
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-lg border border-zinc-800/80 bg-[#09090b] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-zinc-100">
                  1. Android (On-Device 2025/2026)
                </span>
                <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
                  Direkomendasikan
                </span>
              </div>
              <ol className="space-y-1.5 text-xs text-zinc-400 list-decimal list-inside leading-relaxed">
                <li>
                  Buka <strong className="text-zinc-200">Settings</strong> (Setelan) di HP Android Anda.
                </li>
                <li>
                  Pilih <strong className="text-zinc-200">Location → Location Services → Timeline</strong>.
                </li>
                <li>
                  Ketuk <strong className="text-zinc-200">Export Timeline data</strong>, lalu simpan file <code className="font-mono text-zinc-200">Timeline.json</code> ke perangkat Anda.
                </li>
              </ol>
            </div>

            <div className="rounded-lg border border-zinc-800/80 bg-[#09090b] p-4 space-y-2.5">
              <span className="block font-mono text-xs font-semibold text-zinc-100">
                2. iPhone / iOS (Google Maps App)
              </span>
              <ol className="space-y-1.5 text-xs text-zinc-400 list-decimal list-inside leading-relaxed">
                <li>
                  Buka aplikasi <strong className="text-zinc-200">Google Maps</strong> dan ketuk foto profil Anda di kanan atas.
                </li>
                <li>
                  Masuk ke <strong className="text-zinc-200">Your Timeline</strong> → ikon titik tiga (<strong className="text-zinc-200">⋯</strong>) → <strong className="text-zinc-200">Location &amp; privacy settings</strong>.
                </li>
                <li>
                  Pilih <strong className="text-zinc-200">Export Timeline data</strong> untuk mengunduh <code className="font-mono text-zinc-200">Timeline.json</code> ke aplikasi Files.
                </li>
              </ol>
            </div>

            <div className="rounded-lg border border-zinc-800/80 bg-[#09090b] p-4 space-y-2.5">
              <span className="block font-mono text-xs font-semibold text-zinc-100">
                3. Google Takeout (Arsip Lama)
              </span>
              <ol className="space-y-1.5 text-xs text-zinc-400 list-decimal list-inside leading-relaxed">
                <li>
                  Buka <strong className="text-zinc-200">takeout.google.com</strong> dan klik <strong className="text-zinc-200">Deselect all</strong>.
                </li>
                <li>
                  Centang hanya <strong className="text-zinc-200">Location History (Timeline)</strong> lalu buat ekspor ZIP.
                </li>
                <li>
                  Ekstrak arsipnya dan unggah <code className="font-mono text-zinc-200">Records.json</code> atau file di folder <code className="font-mono text-zinc-200">Semantic Location History</code>.
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 px-6 py-4">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px] text-zinc-500">
          <span>Timeline Visualizer · Privacy-First Client Engine</span>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/bangaping27/visual"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-400 hover:text-zinc-100 underline underline-offset-4 transition-colors"
            >
              github.com/bangaping27/visual
            </a>
            <span>MapLibre GL JS · OpenFreeMap Vector Tiles</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
