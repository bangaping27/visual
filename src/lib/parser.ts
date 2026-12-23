import { findCityForCoordinate, haversineMeters } from "./cities";
import {
  DatePresetId,
  DateRangeFilter,
  ParsedTimeline,
  TimelinePoint,
  TimelineSegmentSummary,
  TimelineStats,
} from "./types";

const DEDUP_THRESHOLD_METERS = 15;

interface RawExtractedPoint {
  lat: number;
  lng: number;
  timestamp: number;
  activityType?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseGeoString(value: unknown): { lat: number; lng: number } | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  // Format: "geo:-6.2088,106.8456" or "-6.2088, 106.8456" or "-6.2088°, 106.8456°"
  const cleaned = trimmed.replace(/^geo:/i, "").replace(/°/g, "");
  const parts = cleaned.split(",");
  if (parts.length < 2) return null;

  const lat = Number.parseFloat(parts[0].trim());
  const lng = Number.parseFloat(parts[1].trim());
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

function parseLatLngObject(value: unknown): { lat: number; lng: number } | null {
  if (typeof value === "string") {
    return parseGeoString(value);
  }
  if (!isRecord(value)) return null;

  if (typeof value.latLng === "string") {
    return parseGeoString(value.latLng);
  }
  if (typeof value.latitudeE7 === "number" && typeof value.longitudeE7 === "number") {
    return {
      lat: value.latitudeE7 / 1e7,
      lng: value.longitudeE7 / 1e7,
    };
  }
  if (typeof value.latE7 === "number" && typeof value.lngE7 === "number") {
    return {
      lat: value.latE7 / 1e7,
      lng: value.lngE7 / 1e7,
    };
  }
  if (typeof value.latitude === "number" && typeof value.longitude === "number") {
    return { lat: value.latitude, lng: value.longitude };
  }
  if (typeof value.lat === "number" && typeof value.lng === "number") {
    return { lat: value.lat, lng: value.lng };
  }
  return null;
}

function parseTimestamp(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value > 1e12 ? value : value * 1000;
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
    const asNum = Number(value);
    if (Number.isFinite(asNum)) {
      return asNum > 1e12 ? asNum : asNum * 1000;
    }
  }
  return fallback;
}

function parseSemanticSegmentList(
  items: unknown[],
  formatDetected: TimelineStats["formatDetected"]
): {
  rawPoints: RawExtractedPoint[];
  segments: TimelineSegmentSummary[];
  reportedDistanceMeters: number;
  formatDetected: TimelineStats["formatDetected"];
} {
  const rawPoints: RawExtractedPoint[] = [];
  const segments: TimelineSegmentSummary[] = [];
  let reportedDistanceMeters = 0;

  for (const item of items) {
    if (!isRecord(item)) continue;

    const segStart = parseTimestamp(item.startTime);
    const segEnd = parseTimestamp(item.endTime, segStart);

    // 1. timelinePath: array of { point: "geo:lat,lng", time: "..." }
    let addedPathPoints = 0;
    if (Array.isArray(item.timelinePath)) {
      for (const pathNode of item.timelinePath) {
        if (!isRecord(pathNode)) continue;
        const coords = parseLatLngObject(pathNode.point ?? pathNode);
        if (!coords) continue;

        let ts = segStart;
        if (pathNode.time !== undefined) {
          ts = parseTimestamp(pathNode.time, segStart);
        } else if (typeof pathNode.durationMinutesOffsetFromStartTime === "number") {
          ts = segStart + pathNode.durationMinutesOffsetFromStartTime * 60_000;
        }
        rawPoints.push({
          lat: coords.lat,
          lng: coords.lng,
          timestamp: ts,
        });
        addedPathPoints++;
      }
    }

    // 2. activity: { start, end, distanceMeters, topCandidate: { type } }
    if (isRecord(item.activity)) {
      const act = item.activity;
      const startCoords = parseLatLngObject(act.start);
      const endCoords = parseLatLngObject(act.end);
      const topCandidate = isRecord(act.topCandidate) ? act.topCandidate : null;
      const activityType =
        topCandidate && typeof topCandidate.type === "string"
          ? topCandidate.type
          : "MOVING";

      let dist = 0;
      if (typeof act.distanceMeters === "number" && Number.isFinite(act.distanceMeters)) {
        dist = act.distanceMeters;
      } else if (startCoords && endCoords) {
        dist = haversineMeters(
          startCoords.lat,
          startCoords.lng,
          endCoords.lat,
          endCoords.lng
        );
      }

      reportedDistanceMeters += dist;

      // Only push activity start/end if timelinePath didn't already provide the path
      if (addedPathPoints < 2) {
        if (startCoords) {
          rawPoints.push({
            lat: startCoords.lat,
            lng: startCoords.lng,
            timestamp: segStart,
            activityType,
          });
        }
        if (endCoords) {
          rawPoints.push({
            lat: endCoords.lat,
            lng: endCoords.lng,
            timestamp: segEnd || segStart,
            activityType,
          });
        }
      }

      if (startCoords && endCoords) {
        segments.push({
          startTime: segStart,
          endTime: segEnd || segStart,
          distanceMeters: dist,
          activityType,
          startLat: startCoords.lat,
          startLng: startCoords.lng,
          endLat: endCoords.lat,
          endLng: endCoords.lng,
        });
      }
    }

    // 3. visit: { topCandidate: { placeLocation: { latLng: "geo:lat,lng" } } }
    if (isRecord(item.visit) && addedPathPoints === 0) {
      const visit = item.visit;
      const topCandidate = isRecord(visit.topCandidate) ? visit.topCandidate : null;
      const placeLoc = topCandidate
        ? parseLatLngObject(topCandidate.placeLocation)
        : parseLatLngObject(visit.placeLocation);

      if (placeLoc) {
        rawPoints.push({
          lat: placeLoc.lat,
          lng: placeLoc.lng,
          timestamp: segStart,
          activityType: "VISIT",
        });
      }
    }
  }

  return { rawPoints, segments, reportedDistanceMeters, formatDetected };
}

function parseLegacyTimelineObjects(items: unknown[]): {
  rawPoints: RawExtractedPoint[];
  segments: TimelineSegmentSummary[];
  reportedDistanceMeters: number;
  formatDetected: TimelineStats["formatDetected"];
} {
  const rawPoints: RawExtractedPoint[] = [];
  const segments: TimelineSegmentSummary[] = [];
  let reportedDistanceMeters = 0;

  for (const obj of items) {
    if (!isRecord(obj)) continue;

    if (isRecord(obj.activitySegment)) {
      const act = obj.activitySegment;
      const duration = isRecord(act.duration) ? act.duration : null;
      const segStart = duration ? parseTimestamp(duration.startTimestamp) : 0;
      const segEnd = duration ? parseTimestamp(duration.endTimestamp, segStart) : segStart;
      const activityType =
        typeof act.activityType === "string" ? act.activityType : "MOVING";

      const startCoords = parseLatLngObject(act.startLocation);
      const endCoords = parseLatLngObject(act.endLocation);

      let dist = 0;
      if (typeof act.distance === "number" && Number.isFinite(act.distance)) {
        dist = act.distance;
      } else if (startCoords && endCoords) {
        dist = haversineMeters(
          startCoords.lat,
          startCoords.lng,
          endCoords.lat,
          endCoords.lng
        );
      }
      reportedDistanceMeters += dist;

      if (startCoords) {
        rawPoints.push({
          lat: startCoords.lat,
          lng: startCoords.lng,
          timestamp: segStart,
          activityType,
        });
      }

      if (isRecord(act.waypointPath) && Array.isArray(act.waypointPath.waypoints)) {
        const wps = act.waypointPath.waypoints;
        wps.forEach((wp, idx) => {
          const coords = parseLatLngObject(wp);
          if (!coords) return;
          const ratio = wps.length > 1 ? idx / (wps.length - 1) : 0;
          rawPoints.push({
            lat: coords.lat,
            lng: coords.lng,
            timestamp: Math.round(segStart + (segEnd - segStart) * ratio),
            activityType,
          });
        });
      }

      if (
        isRecord(act.simplifiedRawPath) &&
        Array.isArray(act.simplifiedRawPath.points)
      ) {
        for (const p of act.simplifiedRawPath.points) {
          if (!isRecord(p)) continue;
          const coords = parseLatLngObject(p);
          if (!coords) continue;
          rawPoints.push({
            lat: coords.lat,
            lng: coords.lng,
            timestamp: parseTimestamp(p.timestamp, segStart),
            activityType,
          });
        }
      }

      if (endCoords) {
        rawPoints.push({
          lat: endCoords.lat,
          lng: endCoords.lng,
          timestamp: segEnd,
          activityType,
        });
      }

      if (startCoords && endCoords) {
        segments.push({
          startTime: segStart,
          endTime: segEnd,
          distanceMeters: dist,
          activityType,
          startLat: startCoords.lat,
          startLng: startCoords.lng,
          endLat: endCoords.lat,
          endLng: endCoords.lng,
        });
      }
    }

    if (isRecord(obj.placeVisit)) {
      const visit = obj.placeVisit;
      const duration = isRecord(visit.duration) ? visit.duration : null;
      const segStart = duration ? parseTimestamp(duration.startTimestamp) : 0;
      const coords = parseLatLngObject(visit.location);
      if (coords) {
        rawPoints.push({
          lat: coords.lat,
          lng: coords.lng,
          timestamp: segStart,
          activityType: "VISIT",
        });
      }
    }
  }

  return {
    rawPoints,
    segments,
    reportedDistanceMeters,
    formatDetected: "legacy-timeline-objects",
  };
}

function parseLegacyRecords(locations: unknown[]): {
  rawPoints: RawExtractedPoint[];
  segments: TimelineSegmentSummary[];
  reportedDistanceMeters: number;
  formatDetected: TimelineStats["formatDetected"];
} {
  const rawPoints: RawExtractedPoint[] = [];
  for (const loc of locations) {
    if (!isRecord(loc)) continue;
    const coords = parseLatLngObject(loc);
    if (!coords) continue;
    const ts = parseTimestamp(loc.timestamp ?? loc.timestampMs);
    rawPoints.push({
      lat: coords.lat,
      lng: coords.lng,
      timestamp: ts,
    });
  }
  return {
    rawPoints,
    segments: [],
    reportedDistanceMeters: 0,
    formatDetected: "legacy-records",
  };
}

export function buildParsedTimeline(
  rawPoints: RawExtractedPoint[],
  segments: TimelineSegmentSummary[],
  reportedDistanceMeters: number,
  formatDetected: TimelineStats["formatDetected"]
): ParsedTimeline {
  // Sort chronologically
  const sorted = [...rawPoints]
    .filter((p) => p.timestamp > 0)
    .sort((a, b) => a.timestamp - b.timestamp);

  if (sorted.length === 0) {
    throw new Error(
      "Tidak ditemukan koordinat lokasi yang valid di dalam file Timeline.json."
    );
  }

  // Deduplicate sequential points within < 15m
  const deduped: TimelinePoint[] = [];
  let haversineTotal = 0;
  let longestHopMeters = 0;
  let farthestFromStartMeters = 0;
  const firstPoint = sorted[0];
  const dayKeys = new Set<string>();
  const citiesSet = new Set<string>();

  for (const pt of sorted) {
    const dayKey = new Date(pt.timestamp).toISOString().slice(0, 10);
    dayKeys.add(dayKey);

    if (deduped.length === 0) {
      const city = findCityForCoordinate(pt.lat, pt.lng);
      if (city) citiesSet.add(city);
      deduped.push({
        lat: pt.lat,
        lng: pt.lng,
        timestamp: pt.timestamp,
        cumulativeDistanceMeters: 0,
        activityType: pt.activityType,
        city,
      });
      continue;
    }

    const prev = deduped[deduped.length - 1];
    const stepMeters = haversineMeters(prev.lat, prev.lng, pt.lat, pt.lng);
    if (stepMeters < DEDUP_THRESHOLD_METERS) {
      continue;
    }

    haversineTotal += stepMeters;
    if (stepMeters > longestHopMeters) {
      longestHopMeters = stepMeters;
    }

    const fromStart = haversineMeters(
      firstPoint.lat,
      firstPoint.lng,
      pt.lat,
      pt.lng
    );
    if (fromStart > farthestFromStartMeters) {
      farthestFromStartMeters = fromStart;
    }

    const city = findCityForCoordinate(pt.lat, pt.lng);
    if (city) citiesSet.add(city);

    deduped.push({
      lat: pt.lat,
      lng: pt.lng,
      timestamp: pt.timestamp,
      cumulativeDistanceMeters: haversineTotal,
      activityType: pt.activityType,
      city,
    });
  }

  // Use activity.distanceMeters if available and reasonable, otherwise Haversine
  const totalDistanceMeters =
    reportedDistanceMeters > 0 ? reportedDistanceMeters : haversineTotal;

  // Rescale cumulativeDistanceMeters proportionally if reportedDistanceMeters differs
  if (reportedDistanceMeters > 0 && haversineTotal > 0) {
    const ratio = reportedDistanceMeters / haversineTotal;
    for (const pt of deduped) {
      pt.cumulativeDistanceMeters = pt.cumulativeDistanceMeters * ratio;
    }
  }

  const startTime = deduped[0].timestamp;
  const endTime = deduped[deduped.length - 1].timestamp;

  return {
    points: deduped,
    segments,
    stats: {
      totalDistanceMeters,
      haversineDistanceMeters: haversineTotal,
      startTime,
      endTime,
      travelDays: dayKeys.size,
      longestHopMeters,
      farthestFromStartMeters,
      pointCount: deduped.length,
      rawPointCount: sorted.length,
      citiesVisited: Array.from(citiesSet),
      formatDetected,
    },
  };
}

export function parseTimelineJson(jsonText: string): ParsedTimeline {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("File bukan JSON yang valid. Pastikan Anda mengunggah Timeline.json.");
  }

  if (Array.isArray(parsed)) {
    const res = parseSemanticSegmentList(parsed, "on-device-2025");
    return buildParsedTimeline(
      res.rawPoints,
      res.segments,
      res.reportedDistanceMeters,
      res.formatDetected
    );
  }

  if (isRecord(parsed)) {
    if (Array.isArray(parsed.semanticSegments)) {
      const res = parseSemanticSegmentList(
        parsed.semanticSegments,
        "semantic-segments"
      );
      return buildParsedTimeline(
        res.rawPoints,
        res.segments,
        res.reportedDistanceMeters,
        res.formatDetected
      );
    }

    if (Array.isArray(parsed.timelineObjects)) {
      const res = parseLegacyTimelineObjects(parsed.timelineObjects);
      return buildParsedTimeline(
        res.rawPoints,
        res.segments,
        res.reportedDistanceMeters,
        res.formatDetected
      );
    }

    if (Array.isArray(parsed.locations)) {
      const res = parseLegacyRecords(parsed.locations);
      return buildParsedTimeline(
        res.rawPoints,
        res.segments,
        res.reportedDistanceMeters,
        res.formatDetected
      );
    }
  }

  throw new Error(
    "Format Timeline.json tidak dikenali. Mendukung format on-device 2025/2026 array, semanticSegments, dan legacy timelineObjects."
  );
}

export function filterTimelineByRange(
  timeline: ParsedTimeline,
  startMs: number,
  endMs: number
): ParsedTimeline {
  const filteredPoints = timeline.points.filter(
    (p) => p.timestamp >= startMs && p.timestamp <= endMs
  );

  if (filteredPoints.length === 0) {
    return timeline;
  }

  const filteredSegments = timeline.segments.filter(
    (s) => s.startTime >= startMs && s.endTime <= endMs
  );

  const reportedDist = filteredSegments.reduce(
    (acc, seg) => acc + seg.distanceMeters,
    0
  );

  const rawSubset: RawExtractedPoint[] = filteredPoints.map((p) => ({
    lat: p.lat,
    lng: p.lng,
    timestamp: p.timestamp,
    activityType: p.activityType,
  }));

  return buildParsedTimeline(
    rawSubset,
    filteredSegments,
    reportedDist,
    timeline.stats.formatDetected
  );
}

export function computeDatePreset(
  timeline: ParsedTimeline,
  preset: DatePresetId
): DateRangeFilter {
  const points = timeline.points;
  const minTs = points[0].timestamp;
  const maxTs = points[points.length - 1].timestamp;

  if (preset === "rekap-tahun-ini") {
    const latestYear = new Date(maxTs).getFullYear();
    const yearStart = new Date(latestYear, 0, 1).getTime();
    const yearEnd = new Date(latestYear, 11, 31, 23, 59, 59, 999).getTime();
    return {
      preset,
      startMs: Math.max(minTs, yearStart),
      endMs: Math.min(maxTs, yearEnd),
      label: `Rekap ${latestYear}`,
    };
  }

  if (preset === "bulan-terbaik") {
    const monthDistances = new Map<string, { dist: number; start: number; end: number }>();
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const d = new Date(curr.timestamp);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const step = haversineMeters(prev.lat, prev.lng, curr.lat, curr.lng);
      const entry = monthDistances.get(key) ?? {
        dist: 0,
        start: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
        end: new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999).getTime(),
      };
      entry.dist += step;
      monthDistances.set(key, entry);
    }

    let best = { dist: -1, start: minTs, end: maxTs };
    for (const val of monthDistances.values()) {
      if (val.dist > best.dist) best = val;
    }
    const label = new Date(best.start).toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric",
    });
    return {
      preset,
      startMs: Math.max(minTs, best.start),
      endMs: Math.min(maxTs, best.end),
      label: `Bulan Terbaik (${label})`,
    };
  }

  if (preset === "hari-terjauh") {
    const dayDistances = new Map<string, { dist: number; start: number; end: number }>();
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const d = new Date(curr.timestamp);
      const key = d.toISOString().slice(0, 10);
      const step = haversineMeters(prev.lat, prev.lng, curr.lat, curr.lng);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const dayEnd = dayStart + 86_399_999;
      const entry = dayDistances.get(key) ?? {
        dist: 0,
        start: dayStart,
        end: dayEnd,
      };
      entry.dist += step;
      dayDistances.set(key, entry);
    }

    let best = { dist: -1, start: minTs, end: maxTs };
    for (const val of dayDistances.values()) {
      if (val.dist > best.dist) best = val;
    }
    const label = new Date(best.start).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return {
      preset,
      startMs: Math.max(minTs, best.start),
      endMs: Math.min(maxTs, best.end),
      label: `Hari Terjauh (${label})`,
    };
  }

  return {
    preset: "custom",
    startMs: minTs,
    endMs: maxTs,
    label: "Custom Range",
  };
}
