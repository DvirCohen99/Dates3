import type { OsmVenue, VenueType } from '../types';
import { extractOsmAddress } from './geocoding';

// ─── Overpass mirrors ─────────────────────────────────────────────────────────
// Race all four in parallel via Promise.any — use the first that answers.
// Cancels the losers immediately. Single-mirror outage is invisible.
const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

// ─── localStorage venue cache ─────────────────────────────────────────────────
// Persists fetched venues across page reloads (30-min TTL).
// On a cache hit, fetchVenues returns synchronously → plans appear in <1s.
const CACHE_VERSION = 'v3';
const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_AUTO_EXPAND_RADIUS_KM = 60;
const MIN_VENUES_BEFORE_STOP = 6;
const SEARCH_RADIUS_EXPANSION_STEPS = [1.8, 3, 5];

interface VenueCache {
  data: OsmVenue[];
  ts: number;
}

function venueCacheKey(lat: number, lng: number, radiusKm: number, types: VenueType[]) {
  // toFixed(1) gives ~11 km grid cells — GPS drift within a city always hits the same bucket.
  return `ov-${CACHE_VERSION}-${lat.toFixed(1)}-${lng.toFixed(1)}-${radiusKm}-${[...types].sort().join(',')}`;
}

export function loadVenueCache(
  lat: number, lng: number, radiusKm: number, types: VenueType[]
): OsmVenue[] | null {
  try {
    const raw = localStorage.getItem(venueCacheKey(lat, lng, radiusKm, types));
    if (!raw) return null;
    const c: VenueCache = JSON.parse(raw);
    if (Date.now() - c.ts > CACHE_TTL_MS) return null;
    return c.data;
  } catch { return null; }
}

function saveVenueCache(
  lat: number, lng: number, radiusKm: number, types: VenueType[], data: OsmVenue[]
) {
  if (data.length === 0) return;
  try {
    const cache: VenueCache = { data, ts: Date.now() };
    localStorage.setItem(venueCacheKey(lat, lng, radiusKm, types), JSON.stringify(cache));
  } catch { /* localStorage full — ignore */ }
}

// ─── Venue tier lists ─────────────────────────────────────────────────────────
// Tier 1 — INSTANT: food + the most common outdoor types so that multi-slot
// templates (e.g. park → cafe, bar → restaurant) can be satisfied immediately
// even before the wider priority/secondary queries return.
// Added viewpoint/nature/promenade so rural areas (e.g. hill-top settlements)
// can show a plan the moment Overpass returns their first few venues.
export const INSTANT_VENUE_TYPES: VenueType[] = [
  'restaurant', 'cafe', 'bar', 'bakery', 'park', 'garden',
  'viewpoint', 'nature', 'promenade', 'beach', 'ice_cream', 'cinema',
];

// Tier 2 — PRIORITY: outdoor + bars + market. Runs in parallel.
export const PRIORITY_VENUE_TYPES: VenueType[] = [
  'bar', 'park', 'beach', 'garden', 'promenade', 'viewpoint', 'market',
  'attraction', 'nature', 'walk',
];

// Tier 3 — SECONDARY: cultural + niche. Runs in parallel.
export const SECONDARY_VENUE_TYPES: VenueType[] = [
  'museum', 'gallery', 'attraction', 'cinema', 'nightclub',
  'dessert', 'ice_cream', 'bakery', 'nature', 'walk', 'shop',
];

// ─── OSM tag → venue type mapping ────────────────────────────────────────────
// Includes tags common in West Bank settlements: food carts, wineries, farm shops.
const TAG_TO_TYPE: Array<[Record<string, string>, VenueType]> = [
  [{ amenity: 'restaurant' }, 'restaurant'],
  [{ amenity: 'cafe' }, 'cafe'],
  [{ amenity: 'fast_food' }, 'restaurant'],
  [{ amenity: 'food_cart' }, 'cafe'],
  [{ amenity: 'coffee_shop' }, 'cafe'],
  [{ amenity: 'bar' }, 'bar'],
  [{ amenity: 'pub' }, 'bar'],
  [{ amenity: 'winery' }, 'bar'],
  [{ amenity: 'nightclub' }, 'nightclub'],
  [{ amenity: 'cinema' }, 'cinema'],
  [{ amenity: 'marketplace' }, 'market'],
  [{ amenity: 'ice_cream' }, 'ice_cream'],
  [{ amenity: 'bbq' }, 'nature'],
  [{ shop: 'bakery' }, 'bakery'],
  [{ shop: 'pastry' }, 'dessert'],
  [{ shop: 'confectionery' }, 'dessert'],
  [{ shop: 'ice_cream' }, 'ice_cream'],
  [{ shop: 'mall' }, 'shop'],
  [{ shop: 'clothes' }, 'shop'],
  [{ shop: 'gift' }, 'shop'],
  [{ shop: 'jewelry' }, 'shop'],
  [{ shop: 'variety_store' }, 'shop'],
  [{ shop: 'coffee' }, 'cafe'],
  [{ shop: 'wine' }, 'bar'],
  [{ shop: 'deli' }, 'restaurant'],
  [{ shop: 'farm' }, 'market'],
  [{ tourism: 'museum' }, 'museum'],
  [{ tourism: 'gallery' }, 'gallery'],
  [{ tourism: 'attraction' }, 'attraction'],
  [{ tourism: 'viewpoint' }, 'viewpoint'],
  [{ tourism: 'artwork' }, 'attraction'],
  [{ tourism: 'camp_site' }, 'nature'],
  [{ tourism: 'picnic_site' }, 'nature'],
  [{ tourism: 'wine_cellar' }, 'bar'],
  [{ tourism: 'guest_house' }, 'attraction'],
  [{ craft: 'winery' }, 'bar'],
  [{ craft: 'brewery' }, 'bar'],
  [{ leisure: 'park' }, 'park'],
  [{ leisure: 'garden' }, 'garden'],
  [{ leisure: 'beach_resort' }, 'beach'],
  [{ leisure: 'playground' }, 'playground'],
  [{ leisure: 'sports_centre' }, 'sports'],
  [{ leisure: 'nature_reserve' }, 'nature'],
  [{ leisure: 'promenade' }, 'promenade'],
  [{ natural: 'beach' }, 'beach'],
  [{ natural: 'spring' }, 'nature'],
  [{ natural: 'waterfall' }, 'nature'],
  [{ natural: 'water' }, 'nature'],
  [{ natural: 'wetland' }, 'nature'],
  [{ waterway: 'riverbank' }, 'nature'],
  [{ highway: 'pedestrian' }, 'promenade'],
  [{ route: 'hiking' }, 'walk'],
];

export function classifyOsmTags(tags: Record<string, string>): VenueType | null {
  for (const [tagSet, type] of TAG_TO_TYPE) {
    if (Object.entries(tagSet).every(([k, v]) => tags[k] === v)) return type;
  }
  return null;
}

function buildQuery(lat: number, lng: number, radiusM: number, types: VenueType[]): string {
  const tagSets: string[] = [];
  const seen = new Set<string>();
  for (const [tagSet, type] of TAG_TO_TYPE) {
    if (!types.includes(type)) continue;
    const [key, val] = Object.entries(tagSet)[0];
    const sig = `${key}=${val}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    tagSets.push(`  node["${key}"="${val}"]["name"](around:${radiusM},${lat},${lng});`);
    tagSets.push(`  way["${key}"="${val}"]["name"](around:${radiusM},${lat},${lng});`);
  }
  return `[out:json][timeout:30];\n(\n${tagSets.join('\n')}\n);\nout center;`;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const WALKING_DISTANCE_THRESHOLD_KM = 0.7;

// ─── Mirror racing ────────────────────────────────────────────────────────────
// Hard 5-second wall-clock limit: if no mirror responds within 5 s, reject so
// the caller can fall back to seed venues immediately rather than hanging.
const OVERPASS_HARD_TIMEOUT_MS = 5000;
// Per-mirror TCP/read timeout — slightly looser than the wall clock so the
// hard timeout is always the binding constraint.
const OVERPASS_MIRROR_TIMEOUT_MS = 6000;

async function fetchOverpass(query: string): Promise<{ elements: unknown[] }> {
  const body = `data=${encodeURIComponent(query)}`;
  const controllers = OVERPASS_MIRRORS.map(() => new AbortController());

  const tryMirror = async (url: string, ctrl: AbortController): Promise<{ elements: unknown[] }> => {
    const tid = setTimeout(() => ctrl.abort(), OVERPASS_MIRROR_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: 'POST', body,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: ctrl.signal,
      });
      clearTimeout(tid);
      if (!res.ok) throw new Error(`mirror ${res.status}`);
      const data = await res.json();
      if (!data || !Array.isArray(data.elements)) throw new Error('bad response');
      return data;
    } finally { clearTimeout(tid); }
  };

  // Hard wall-clock timeout races against all mirrors. Whichever resolves first
  // wins. If the hard timeout fires first, we throw so the caller falls back.
  const hardTimeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Overpass hard timeout')), OVERPASS_HARD_TIMEOUT_MS)
  );

  try {
    const winner = await Promise.race([
      Promise.any(OVERPASS_MIRRORS.map((url, i) => tryMirror(url, controllers[i]))),
      hardTimeout,
    ]);
    controllers.forEach(c => { try { c.abort(); } catch { /* ignore */ } });
    return winner;
  } catch {
    controllers.forEach(c => { try { c.abort(); } catch { /* ignore */ } });
    throw new Error('All Overpass mirrors unavailable or timed out');
  }
}

// ─── Main export ──────────────────────────────────────────────────────────────
type OsmElement = {
  id: number;
  lat?: number; lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

export async function fetchVenues(
  lat: number, lng: number, radiusKm: number, types: VenueType[]
): Promise<OsmVenue[]> {
  const radiiToTry = buildExpandedRadii(radiusKm);
  const originalRadiusCache = loadVenueCache(lat, lng, radiusKm, types) ?? [];
  const venuesById = new Map<number, OsmVenue>(originalRadiusCache.map((venue) => [venue.id, venue]));

  if (originalRadiusCache.length >= MIN_VENUES_BEFORE_STOP) {
    return sortVenues(originalRadiusCache);
  }

  for (const currentRadiusKm of radiiToTry) {
    if (currentRadiusKm === radiusKm && originalRadiusCache.length > 0) continue;

    const cachedForRadius = currentRadiusKm === radiusKm
      ? originalRadiusCache
      : loadVenueCache(lat, lng, currentRadiusKm, types);
    const venuesForRadius = cachedForRadius ?? await fetchVenuesForRadius(lat, lng, currentRadiusKm, types);

    if (!cachedForRadius) saveVenueCache(lat, lng, currentRadiusKm, types, venuesForRadius);

    for (const venue of venuesForRadius) venuesById.set(venue.id, venue);

    if (venuesById.size >= MIN_VENUES_BEFORE_STOP) break;
  }

  return sortVenues([...venuesById.values()]);
}

function buildExpandedRadii(radiusKm: number): number[] {
  const radii = [Math.max(1, radiusKm)];
  for (const candidate of [
    ...SEARCH_RADIUS_EXPANSION_STEPS.map((multiplier) => radiusKm * multiplier),
    MAX_AUTO_EXPAND_RADIUS_KM,
  ]) {
    const rounded = Math.min(MAX_AUTO_EXPAND_RADIUS_KM, Math.max(1, Math.round(candidate)));
    if (!radii.includes(rounded)) radii.push(rounded);
  }
  return radii;
}

function mapElementToVenue(el: OsmElement, baseLat: number, baseLng: number): OsmVenue | null {
  const tags: Record<string, string> = el.tags ?? {};
  const name = tags['name:he'] || tags.name || tags['name:en'];
  if (!name) return null;
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (!lat || !lng) return null;
  const type = classifyOsmTags(tags);
  if (!type) return null;

  const address = extractOsmAddress(tags);
  return {
    id: el.id,
    lat,
    lng,
    name,
    type,
    tags,
    address,
    distanceKm: haversineKm(baseLat, baseLng, lat, lng),
    dataQuality: computeDataQuality(tags, name, address),
  };
}

// 0..1 confidence score based on metadata completeness. The plan engine can
// filter low-quality venues; UI can hide signals (hours, rating) for thin data.
// Weights: name (0.30) — required, so always contributes. Address (0.20).
// Parseable opening hours (0.20). Phone or website (0.15). Image (0.15).
function computeDataQuality(
  tags: Record<string, string>,
  name: string,
  address: string,
): number {
  let q = 0;
  if (name) q += 0.30;
  if (address) q += 0.20;
  const oh = tags['opening_hours'];
  if (oh && /\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|24\/7)\b/.test(oh)) q += 0.20;
  if (tags['phone'] || tags['contact:phone'] || tags['website'] || tags['contact:website']) {
    q += 0.15;
  }
  if (tags['wikimedia_commons'] || tags['image'] || tags['date:photo']) q += 0.15;
  return Math.min(1, Math.round(q * 100) / 100);
}

async function fetchVenuesForRadius(
  lat: number, lng: number, radiusKm: number, types: VenueType[]
): Promise<OsmVenue[]> {
  const radiusM = Math.round(radiusKm * 1000);
  const data = await fetchOverpass(buildQuery(lat, lng, radiusM, types));
  const venues: OsmVenue[] = [];

  for (const el of (data.elements ?? []) as OsmElement[]) {
    const venue = mapElementToVenue(el, lat, lng);
    if (!venue) continue;
    venues.push(venue);
  }

  return sortVenues(venues);
}

function sortVenues(venues: OsmVenue[]): OsmVenue[] {
  return [...venues].sort((a, b) => {
    const heA = a.tags['name:he'] ? -0.2 : 0;
    const heB = b.tags['name:he'] ? -0.2 : 0;
    return (a.distanceKm! + heA) - (b.distanceKm! + heB);
  });
}
