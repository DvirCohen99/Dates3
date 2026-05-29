// Foursquare Places API v3 — ratings + photos enrichment
// Free tier: 950 calls/day, no credit card required.
//
// SECURITY WARNING: This key is exposed in the client bundle (it's a Vite VITE_ variable).
// Anyone can read it from the compiled JS. Foursquare free-tier keys have low quotas
// so leakage risk is minimal, but never put paid/high-quota keys here.
// Set VITE_FOURSQUARE_KEY in your .env file (see .env.example).
// If no key is set, Foursquare enrichment is silently disabled.

const FSQ_KEY: string =
  ((import.meta as unknown as { env: { VITE_FOURSQUARE_KEY?: string } }).env
    ?.VITE_FOURSQUARE_KEY) || '';

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const CACHE_PREFIX = 'fsq-v1-';

interface FsqCacheEntry {
  rating?: number;
  photoUrl?: string;
  ts: number;
}

function readCache(osmId: string): FsqCacheEntry | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + osmId);
    if (!raw) return null;
    const entry: FsqCacheEntry = JSON.parse(raw);
    if (Date.now() - entry.ts > CACHE_TTL_MS) return null;
    return entry;
  } catch { return null; }
}

function writeCache(osmId: string, data: Omit<FsqCacheEntry, 'ts'>) {
  try {
    localStorage.setItem(CACHE_PREFIX + osmId, JSON.stringify({ ...data, ts: Date.now() }));
  } catch { /* localStorage full — ignore */ }
}

export interface FsqEnrichment {
  rating?: number;     // 0–10 scale
  photoUrl?: string;   // high-res direct image URL
}

interface FsqPlace {
  fsq_id?: string;
  name?: string;
  rating?: number;
  stats?: { total_ratings?: number };
  photos?: Array<{ prefix: string; suffix: string }>;
}

/**
 * Enriches a venue with Foursquare rating and photo.
 * Returns empty object immediately if no API key configured.
 * Caches results for 7 days — won't burn through daily quota on revisits.
 */
export async function fetchFsqEnrichment(
  osmId: string,
  name: string,
  lat: number,
  lng: number,
): Promise<FsqEnrichment> {

  // No key configured — skip enrichment entirely
  if (!FSQ_KEY) return {};

  const cached = readCache(osmId);
  if (cached) return { rating: cached.rating, photoUrl: cached.photoUrl };

  try {
    const url = new URL('https://api.foursquare.com/v3/places/search');
    url.searchParams.set('query', name);
    url.searchParams.set('ll', `${lat},${lng}`);
    url.searchParams.set('radius', '300');
    url.searchParams.set('limit', '5');
    url.searchParams.set('fields', 'fsq_id,name,rating,stats,photos');

    const res = await fetch(url.toString(), {
      headers: { Authorization: FSQ_KEY },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      writeCache(osmId, {});
      return {};
    }

    const data = await res.json();
    const results: FsqPlace[] = Array.isArray(data?.results) ? data.results : [];

    // Pick the best name-matching result rather than blindly taking the first.
    // Loose match: normalized substring either direction. Prevents showing
    // ratings/photos for a different business that happens to be nearby.
    const normalize = (s: string) =>
      (s || '').toLowerCase().replace(/[״"'`’]/g, '').replace(/\s+/g, ' ').trim();
    const qNorm = normalize(name);
    const place = results.find(p => {
      const pNorm = normalize(p?.name || '');
      if (!pNorm || !qNorm) return false;
      return pNorm.includes(qNorm) || qNorm.includes(pNorm);
    });

    if (!place) {
      writeCache(osmId, {});
      return {};
    }

    // Only trust rating when Foursquare reports at least 5 ratings.
    // Below that, a single happy/angry user can skew the score wildly.
    const totalRatings: number =
      typeof place.stats?.total_ratings === 'number' ? place.stats.total_ratings : 0;
    const rating: number | undefined =
      typeof place.rating === 'number' && totalRatings >= 5
        ? Math.round(place.rating * 10) / 10
        : undefined;

    const photo = place.photos?.[0];
    const photoUrl: string | undefined = photo
      ? `${photo.prefix}original${photo.suffix}`
      : undefined;

    const result = { rating, photoUrl };
    writeCache(osmId, result);
    return result;
  } catch {
    // Network error or timeout — cache empty so we don't retry on every render
    writeCache(osmId, {});
    return {};
  }
}

/** Returns filled stars string, e.g. "★★★★☆ 8.4" for a score of 8.4/10 */
export function formatFsqRating(score: number): { stars: string; label: string } {
  const out5 = score / 2;
  const full = Math.floor(out5);
  const half = out5 - full >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  const stars = '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
  return { stars, label: score.toFixed(1) };
}
