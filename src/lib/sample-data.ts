import { parseTimelineJson } from "./parser";
import { ParsedTimeline } from "./types";

interface Waypoint {
  lat: number;
  lng: number;
  city: string;
  date: string;
  activity: string;
}

const SAMPLE_WAYPOINTS: Waypoint[] = [
  { lat: -6.2088, lng: 106.8456, city: "Jakarta", date: "2026-03-02T07:30:00+07:00", activity: "IN_PASSENGER_VEHICLE" },
  { lat: -6.3700, lng: 106.8300, city: "Depok", date: "2026-03-02T08:15:00+07:00", activity: "IN_PASSENGER_VEHICLE" },
  { lat: -6.5971, lng: 106.8060, city: "Bogor", date: "2026-03-02T09:10:00+07:00", activity: "IN_PASSENGER_VEHICLE" },
  { lat: -6.7120, lng: 107.0120, city: "Puncak", date: "2026-03-02T10:30:00+07:00", activity: "IN_PASSENGER_VEHICLE" },
  { lat: -6.9175, lng: 107.6191, city: "Bandung", date: "2026-03-03T13:00:00+07:00", activity: "IN_TRAIN" },
  { lat: -6.8200, lng: 108.1500, city: "Sumedang", date: "2026-03-04T09:20:00+07:00", activity: "IN_TRAIN" },
  { lat: -6.7320, lng: 108.5523, city: "Cirebon", date: "2026-03-04T11:15:00+07:00", activity: "IN_TRAIN" },
  { lat: -7.4243, lng: 109.2391, city: "Purwokerto", date: "2026-03-04T13:45:00+07:00", activity: "IN_TRAIN" },
  { lat: -7.7956, lng: 110.3695, city: "Yogyakarta", date: "2026-03-05T16:30:00+07:00", activity: "IN_TRAIN" },
  { lat: -7.5755, lng: 110.8243, city: "Solo", date: "2026-03-07T10:00:00+07:00", activity: "IN_PASSENGER_VEHICLE" },
  { lat: -7.2575, lng: 112.7521, city: "Surabaya", date: "2026-03-08T15:30:00+07:00", activity: "IN_PASSENGER_VEHICLE" },
  { lat: -7.9666, lng: 112.6326, city: "Malang", date: "2026-03-10T09:40:00+07:00", activity: "IN_PASSENGER_VEHICLE" },
  { lat: -8.2192, lng: 114.3691, city: "Banyuwangi", date: "2026-03-12T14:20:00+07:00", activity: "IN_FERRY" },
  { lat: -8.5069, lng: 115.2625, city: "Ubud", date: "2026-03-14T11:00:00+08:00", activity: "IN_PASSENGER_VEHICLE" },
  { lat: -8.6705, lng: 115.2126, city: "Denpasar", date: "2026-03-16T17:45:00+08:00", activity: "FLYING" },
];

export function generateSampleTimelineJson(): string {
  const segments: Array<Record<string, unknown>> = [];

  for (let i = 0; i < SAMPLE_WAYPOINTS.length - 1; i++) {
    const a = SAMPLE_WAYPOINTS[i];
    const b = SAMPLE_WAYPOINTS[i + 1];
    const tA = Date.parse(a.date);
    const tB = Date.parse(b.date);

    const pathPoints: Array<{ point: string; time: string }> = [];
    const steps = 12;
    for (let s = 0; s <= steps; s++) {
      const ratio = s / steps;
      // Subtle organic curve
      const curve = Math.sin(ratio * Math.PI) * 0.04;
      const lat = a.lat + (b.lat - a.lat) * ratio + curve;
      const lng = a.lng + (b.lng - a.lng) * ratio - curve * 0.5;
      const ts = new Date(Math.round(tA + (tB - tA) * ratio)).toISOString();
      pathPoints.push({
        point: `geo:${lat.toFixed(5)},${lng.toFixed(5)}`,
        time: ts,
      });
    }

    segments.push({
      startTime: a.date,
      endTime: b.date,
      timelinePath: pathPoints,
      activity: {
        start: `geo:${a.lat},${a.lng}`,
        end: `geo:${b.lat},${b.lng}`,
        topCandidate: {
          type: a.activity,
          probability: 0.94,
        },
      },
    });
  }

  return JSON.stringify(segments);
}

export function getSampleParsedTimeline(): ParsedTimeline {
  return parseTimelineJson(generateSampleTimelineJson());
}
