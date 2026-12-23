# Timeline Visualizer

100% client-side, privacy-first **Google Timeline Visualizer** built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, and **MapLibre GL JS** using **OpenFreeMap** vector tiles.

Transform your Google Maps `Timeline.json` into cinematic **9:16 vertical travel stories** — all JSON parsing, city detection, map rendering, and video export happen locally in your browser with zero server uploads.

Live / Source: [github.com/bangaping27/visual](https://github.com/bangaping27/visual)

---

## Features

- **100% Client-Side Privacy**: Your location history never leaves your device.
- **Multi-Format `Timeline.json` Parser** (`src/lib/parser.ts`):
  - Google Maps on-device 2025/2026 array format (`[ { startTime, endTime, activity, visit, timelinePath } ]` with `"geo:lat,lng"`)
  - `{ semanticSegments: [...] }`
  - Legacy Google Takeout `{ timelineObjects: [...] }` & `{ locations: [...] }`
  - Automatic `< 15m` Haversine deduplication, real distance calculation, travel days, longest hop, farthest point, and date presets (**Rekap Tahun Ini**, **Bulan Terbaik**, **Hari Terjauh**, **Custom Range**).
- **Interactive 9:16 Story Studio** (`src/components/StoryCanvas.tsx`):
  - **OpenFreeMap Vector Tiles** (`positron`, `liberty`, `bright`) with **MapLibre GL JS** (`preserveDrawingBuffer: true`).
  - **Hybrid Camera Engine**: smooth auto-follow (`0%–88%`) + `fitBounds` zoom-out outro (`88%–100%`) with final summary card.
  - **Moving Profile Avatar**: upload a custom circular photo in-memory (`FileReader`) or use initials/vehicle icon with a pulsing ring.
  - **Tilted Polaroid City Stickers**: automatic city detection with taped Polaroid pop-in labels.
  - **Toggleable Watermark**: `visualizer.raflianggoro.com` top-right pill that can be switched on or off freely.
- **6 Curated Visual Themes** (`src/lib/themes.ts`):
  - `Mekar` (Sakura), `Kilas Balik` (Golden Year), `Malam` (Midnight Neon), `Salju` (Winter Frost), `Senja` (Sunset Amber), `Klasik` (Minimal Clean).
- **Video & Snapshot Export** (`src/lib/exporter.ts`):
  - **PNG 9:16** snapshot via `html-to-image`.
  - **MP4 (H.264)** via WebCodecs + `mp4-muxer` with automatic **WebM (`MediaRecorder`)** fallback at `720x1280` or `1080x1920` (30fps) with **15s**, **30s**, and **60s** duration presets.

---

## How to Export Your Google Maps Timeline

1. **Android (On-Device 2025/2026)**
   - Open **Settings** → **Location** → **Location Services** → **Timeline**.
   - Tap **Export Timeline data** and save `Timeline.json`.
2. **iPhone / iOS (Google Maps App)**
   - Open **Google Maps** → tap your profile picture → **Your Timeline** → `⋯` → **Location & privacy settings** → **Export Timeline data**.
3. **Google Takeout (Legacy)**
   - Visit [takeout.google.com](https://takeout.google.com) → **Deselect all** → select **Location History (Timeline)** → export and extract `Records.json` or `Semantic Location History`.

---

## Getting Started (Local Development)

```bash
git clone https://github.com/bangaping27/visual.git
cd visual
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

- `npm run dev` — Start development server
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run build` — Build production bundle
- `npm run start` — Start production server

---

## Production Deployment (PM2 + Caddy)

```bash
npm run build
pm2 start npm --name "timeline-visualizer" -- start -- -H 0.0.0.0 -p 3631
pm2 save
```

Example `Caddyfile`:

```caddyfile
visualizer.raflianggoro.com {
    reverse_proxy 127.0.0.1:3631
}
```
