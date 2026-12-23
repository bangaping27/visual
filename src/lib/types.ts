export type ThemeId =
  | "mekar"
  | "kilas-balik"
  | "malam"
  | "salju"
  | "senja"
  | "klasik";

export type DatePresetId =
  | "rekap-tahun-ini"
  | "bulan-terbaik"
  | "hari-terjauh"
  | "custom";

export type DurationPreset = 15 | 30 | 60;

export type ExportResolution = "720x1280" | "1080x1920";

export interface TimelinePoint {
  lat: number;
  lng: number;
  timestamp: number; // Unix ms
  cumulativeDistanceMeters: number;
  activityType?: string;
  city?: string;
}

export interface TimelineSegmentSummary {
  startTime: number;
  endTime: number;
  distanceMeters: number;
  activityType: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
}

export interface TimelineStats {
  totalDistanceMeters: number;
  haversineDistanceMeters: number;
  startTime: number;
  endTime: number;
  travelDays: number;
  longestHopMeters: number;
  farthestFromStartMeters: number;
  pointCount: number;
  rawPointCount: number;
  citiesVisited: string[];
  formatDetected: "on-device-2025" | "semantic-segments" | "legacy-timeline-objects" | "legacy-records";
}

export interface ParsedTimeline {
  points: TimelinePoint[];
  segments: TimelineSegmentSummary[];
  stats: TimelineStats;
}

export interface DateRangeFilter {
  preset: DatePresetId;
  startMs: number;
  endMs: number;
  label: string;
}

export interface CityEntry {
  name: string;
  country: string;
  lat: number;
  lng: number;
  radiusKm: number;
}

export interface StudioConfig {
  title: string;
  subtitle: string;
  authorName: string;
  authorHandle: string;
  themeId: ThemeId;
  durationSec: DurationPreset;
  avatarDataUrl: string | null;
  initials: string;
  showMinimap: boolean;
  showCityStickers: boolean;
  showParticles: boolean;
  showWatermark: boolean;
  resolution: ExportResolution;
}
