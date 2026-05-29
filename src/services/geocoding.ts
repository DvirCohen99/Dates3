const addressCache = new Map<string, string>();

export interface LocationResult {
  lat: number;
  lng: number;
  name: string;
  displayName: string;
}

const locationSearchCache = new Map<string, LocationResult[]>();

// Geographic bounding box covering Israel + West Bank + Gaza, extended slightly.
// Kept as a *hint* (not strict boundary) so Nominatim can still rank results well
// without excluding settlements that may be edge-cases for bounded=1.
const IL_VIEWBOX = '34.0,33.5,36.5,29.0';

// Hard coordinate filter: anything outside this range is discarded
const IL_LAT_MIN = 29.0, IL_LAT_MAX = 33.6;
const IL_LNG_MIN = 34.0, IL_LNG_MAX = 36.5;

export async function searchIsraeliLocations(query: string): Promise<LocationResult[]> {
  if (!query || query.trim().length < 2) return [];
  const key = query.trim().toLowerCase();
  if (locationSearchCache.has(key)) return locationSearchCache.get(key)!;

  try {
    // Use viewbox as preference hint (no bounded=1) so settlements aren't excluded.
    // namedetails=1 gives us he/en name variants for better name resolution.
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&viewbox=${IL_VIEWBOX}&format=json&accept-language=he&limit=15&addressdetails=1&namedetails=1`;
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'he', 'User-Agent': 'PerfectDatePlannerApp/1.0' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data: Array<{
      lat: string; lon: string;
      display_name: string;
      address?: Record<string, string>;
      namedetails?: Record<string, string>;
    }> = await res.json();

    // Filter to Israel/WB coordinates only
    const filtered = data.filter((item) => {
      const lat = parseFloat(item.lat);
      const lng = parseFloat(item.lon);
      return lat >= IL_LAT_MIN && lat <= IL_LAT_MAX && lng >= IL_LNG_MIN && lng <= IL_LNG_MAX;
    });

    return processNominatimResults(filtered, key);
  } catch {
    return [];
  }
}

function processNominatimResults(
  data: Array<{ lat: string; lon: string; display_name: string; address?: Record<string, string>; namedetails?: Record<string, string> }>,
  cacheKey: string
): LocationResult[] {
  const results: LocationResult[] = data.map((item) => {
    const a = item.address ?? {};
    const nd = item.namedetails ?? {};
    // Prefer Hebrew name from namedetails, then address fields
    const name =
      nd['name:he'] ||
      a.city || a.town || a.village || a.municipality ||
      a.suburb || a.neighbourhood || a.road ||
      nd['name'] ||
      item.display_name.split(',')[0];
    return {
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      name,
      displayName: item.display_name,
    };
  });
  locationSearchCache.set(cacheKey, results);
  return results;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  if (addressCache.has(key)) return addressCache.get(key)!;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=he&zoom=18`;
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'he', 'User-Agent': 'PerfectDatePlannerApp/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return '';
    const data = await res.json();
    const a = data?.address ?? {};

    const parts = [
      a.road || a.pedestrian || a.footway || a.path,
      a.house_number,
      a.suburb || a.quarter || a.neighbourhood,
      a.city || a.town || a.village || a.municipality,
    ].filter(Boolean);

    const cityFallback = a.city || a.town || a.village || a.municipality || '';
    const result = parts.length > 0 ? parts.join(' ') : cityFallback;
    addressCache.set(key, result);
    return result;
  } catch {
    return '';
  }
}

export function extractOsmAddress(tags: Record<string, string>): string {
  const street = tags['addr:street'] || tags['addr:place'] || '';
  const num = tags['addr:housenumber'] || '';
  const neighborhood = tags['addr:neighbourhood'] || tags['addr:suburb'] || '';
  const city = tags['addr:city'] || tags['addr:town'] || tags['addr:village'] || '';

  const parts = [street && num ? `${street} ${num}` : street, neighborhood, city].filter(Boolean);
  return parts.join(', ');
}

export async function getLocationName(lat: number, lng: number): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=he&zoom=12`;
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'he', 'User-Agent': 'PerfectDatePlannerApp/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return '';
    const data = await res.json();
    const a = data?.address ?? {};
    return a.city || a.town || a.village || a.municipality || data.display_name?.split(',')[0] || '';
  } catch {
    return '';
  }
}
