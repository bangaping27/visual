import { CityEntry } from "./types";

export const CITIES_DATASET: CityEntry[] = [
  // Indonesia - Java & Bali
  { name: "Jakarta", country: "ID", lat: -6.2088, lng: 106.8456, radiusKm: 28 },
  { name: "Bogor", country: "ID", lat: -6.5971, lng: 106.806, radiusKm: 16 },
  { name: "Depok", country: "ID", lat: -6.4025, lng: 106.7942, radiusKm: 12 },
  { name: "Tangerang", country: "ID", lat: -6.1783, lng: 106.6319, radiusKm: 16 },
  { name: "Bekasi", country: "ID", lat: -6.2383, lng: 106.9756, radiusKm: 15 },
  { name: "Bandung", country: "ID", lat: -6.9175, lng: 107.6191, radiusKm: 22 },
  { name: "Cirebon", country: "ID", lat: -6.732, lng: 108.5523, radiusKm: 14 },
  { name: "Semarang", country: "ID", lat: -6.9667, lng: 110.4167, radiusKm: 18 },
  { name: "Yogyakarta", country: "ID", lat: -7.7956, lng: 110.3695, radiusKm: 18 },
  { name: "Solo", country: "ID", lat: -7.5755, lng: 110.8243, radiusKm: 15 },
  { name: "Magelang", country: "ID", lat: -7.4797, lng: 110.2177, radiusKm: 12 },
  { name: "Purwokerto", country: "ID", lat: -7.4243, lng: 109.2391, radiusKm: 13 },
  { name: "Surabaya", country: "ID", lat: -7.2575, lng: 112.7521, radiusKm: 24 },
  { name: "Malang", country: "ID", lat: -7.9666, lng: 112.6326, radiusKm: 18 },
  { name: "Batu", country: "ID", lat: -7.8671, lng: 112.5239, radiusKm: 10 },
  { name: "Banyuwangi", country: "ID", lat: -8.2192, lng: 114.3691, radiusKm: 16 },
  { name: "Denpasar", country: "ID", lat: -8.6705, lng: 115.2126, radiusKm: 18 },
  { name: "Ubud", country: "ID", lat: -8.5069, lng: 115.2625, radiusKm: 10 },
  { name: "Kuta", country: "ID", lat: -8.7233, lng: 115.1749, radiusKm: 8 },
  { name: "Canggu", country: "ID", lat: -8.6478, lng: 115.1385, radiusKm: 7 },
  // Indonesia - Sumatra, Kalimantan, Sulawesi, East
  { name: "Bandar Lampung", country: "ID", lat: -5.4292, lng: 105.261, radiusKm: 16 },
  { name: "Palembang", country: "ID", lat: -2.9761, lng: 104.7754, radiusKm: 20 },
  { name: "Padang", country: "ID", lat: -0.9471, lng: 100.4172, radiusKm: 16 },
  { name: "Pekanbaru", country: "ID", lat: 0.5071, lng: 101.4478, radiusKm: 18 },
  { name: "Medan", country: "ID", lat: 3.5952, lng: 98.6722, radiusKm: 22 },
  { name: "Batam", country: "ID", lat: 1.0456, lng: 104.0305, radiusKm: 18 },
  { name: "Pontianak", country: "ID", lat: -0.0263, lng: 109.3425, radiusKm: 16 },
  { name: "Banjarmasin", country: "ID", lat: -3.3186, lng: 114.5944, radiusKm: 16 },
  { name: "Balikpapan", country: "ID", lat: -1.2379, lng: 116.8529, radiusKm: 18 },
  { name: "Samarinda", country: "ID", lat: -0.5022, lng: 117.1536, radiusKm: 18 },
  { name: "Makassar", country: "ID", lat: -5.1477, lng: 119.4327, radiusKm: 20 },
  { name: "Manado", country: "ID", lat: 1.4748, lng: 124.8421, radiusKm: 16 },
  { name: "Mataram", country: "ID", lat: -8.5833, lng: 116.1167, radiusKm: 15 },
  { name: "Labuan Bajo", country: "ID", lat: -8.4964, lng: 119.8877, radiusKm: 14 },
  { name: "Kupang", country: "ID", lat: -10.1772, lng: 123.607, radiusKm: 16 },
  { name: "Jayapura", country: "ID", lat: -2.5916, lng: 140.669, radiusKm: 18 },
  // Southeast Asia & East Asia
  { name: "Singapore", country: "SG", lat: 1.3521, lng: 103.8198, radiusKm: 24 },
  { name: "Kuala Lumpur", country: "MY", lat: 3.139, lng: 101.6869, radiusKm: 25 },
  { name: "Penang", country: "MY", lat: 5.4164, lng: 100.3327, radiusKm: 16 },
  { name: "Johor Bahru", country: "MY", lat: 1.4927, lng: 103.7414, radiusKm: 18 },
  { name: "Bangkok", country: "TH", lat: 13.7563, lng: 100.5018, radiusKm: 30 },
  { name: "Chiang Mai", country: "TH", lat: 18.7883, lng: 98.9853, radiusKm: 18 },
  { name: "Phuket", country: "TH", lat: 7.8804, lng: 98.3923, radiusKm: 18 },
  { name: "Ho Chi Minh City", country: "VN", lat: 10.8231, lng: 106.6297, radiusKm: 25 },
  { name: "Hanoi", country: "VN", lat: 21.0278, lng: 105.8342, radiusKm: 25 },
  { name: "Manila", country: "PH", lat: 14.5995, lng: 120.9842, radiusKm: 24 },
  { name: "Tokyo", country: "JP", lat: 35.6762, lng: 139.6503, radiusKm: 35 },
  { name: "Yokohama", country: "JP", lat: 35.4437, lng: 139.638, radiusKm: 18 },
  { name: "Kyoto", country: "JP", lat: 35.0116, lng: 135.7681, radiusKm: 18 },
  { name: "Osaka", country: "JP", lat: 34.6937, lng: 135.5023, radiusKm: 22 },
  { name: "Sapporo", country: "JP", lat: 43.0618, lng: 141.3545, radiusKm: 22 },
  { name: "Fukuoka", country: "JP", lat: 33.5902, lng: 130.4017, radiusKm: 18 },
  { name: "Seoul", country: "KR", lat: 37.5665, lng: 126.978, radiusKm: 30 },
  { name: "Busan", country: "KR", lat: 35.1796, lng: 129.0756, radiusKm: 20 },
  { name: "Taipei", country: "TW", lat: 25.033, lng: 121.5654, radiusKm: 20 },
  { name: "Hong Kong", country: "HK", lat: 22.3193, lng: 114.1694, radiusKm: 22 },
  // Global Hubs
  { name: "Sydney", country: "AU", lat: -33.8688, lng: 151.2093, radiusKm: 30 },
  { name: "Melbourne", country: "AU", lat: -37.8136, lng: 144.9631, radiusKm: 28 },
  { name: "Dubai", country: "AE", lat: 25.2048, lng: 55.2708, radiusKm: 28 },
  { name: "Mecca", country: "SA", lat: 21.4225, lng: 39.8262, radiusKm: 20 },
  { name: "Medina", country: "SA", lat: 24.5247, lng: 39.5692, radiusKm: 20 },
  { name: "Istanbul", country: "TR", lat: 41.0082, lng: 28.9784, radiusKm: 32 },
  { name: "London", country: "GB", lat: 51.5072, lng: -0.1276, radiusKm: 32 },
  { name: "Paris", country: "FR", lat: 48.8566, lng: 2.3522, radiusKm: 26 },
  { name: "Amsterdam", country: "NL", lat: 52.3676, lng: 4.9041, radiusKm: 18 },
  { name: "Berlin", country: "DE", lat: 52.52, lng: 13.405, radiusKm: 26 },
  { name: "Rome", country: "IT", lat: 41.9028, lng: 12.4964, radiusKm: 24 },
  { name: "New York", country: "US", lat: 40.7128, lng: -74.006, radiusKm: 32 },
  { name: "San Francisco", country: "US", lat: 37.7749, lng: -122.4194, radiusKm: 22 },
  { name: "Los Angeles", country: "US", lat: 34.0522, lng: -118.2437, radiusKm: 35 },
];

const reverseGeocodeCache = new Map<string, string>();

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findCityForCoordinate(lat: number, lng: number): string | undefined {
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = reverseGeocodeCache.get(cacheKey);
  if (cached !== undefined) {
    return cached || undefined;
  }

  let bestCity: string | undefined;
  let bestDist = Infinity;

  for (const city of CITIES_DATASET) {
    const distKm = haversineMeters(lat, lng, city.lat, city.lng) / 1000;
    if (distKm <= city.radiusKm && distKm < bestDist) {
      bestDist = distKm;
      bestCity = city.name;
    }
  }

  reverseGeocodeCache.set(cacheKey, bestCity ?? "");
  return bestCity;
}
