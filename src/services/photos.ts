import type { VenueType } from '../types';

// High-quality landscape Unsplash photos per venue type (permanent CDN URLs, no API key)
// All are landscape-oriented venue shots — no portraits/faces.
// Each type gets multiple variants so different places don't all collapse to the same image.
const TYPE_PHOTOS: Record<VenueType, string[]> = {
  beach: [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1493558103817-58b2924bce98?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  restaurant: [
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  cafe: [
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  park: [
    'https://images.unsplash.com/photo-1496372412473-e8548ffd82bc?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  museum: [
    'https://images.unsplash.com/photo-1566127444979-b3d2b654e3d7?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  market: [
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  bar: [
    'https://images.unsplash.com/photo-1559329007-40df8a9345d8?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  attraction: [
    'https://images.unsplash.com/photo-1520809227329-2b7cf8e60a8b?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  walk: [
    'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  cinema: [
    'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  garden: [
    'https://images.unsplash.com/photo-1585320806297-9794b3e4aaae?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  viewpoint: [
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  gallery: [
    'https://images.unsplash.com/photo-1536924940846-227afb31e2a5?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  promenade: [
    'https://images.unsplash.com/photo-1533619239233-6280475a633a?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1499092346589-b9b6be3e94b2?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  nightclub: [
    'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  dessert: [
    'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  ice_cream: [
    'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  bakery: [
    'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  nature: [
    'https://images.unsplash.com/photo-1448375240586-882707db888b?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1500534314209-a26db0f5b2de?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  playground: [
    'https://images.unsplash.com/photo-1575783970733-1aaedde1db74?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  sports: [
    'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&h=600&auto=format&fit=crop&q=85',
  ],
  shop: [
    'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=900&h=600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900&h=600&auto=format&fit=crop&q=85',
  ],
};

const WATERFALLBACK_PHOTOS = [
  'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=900&h=600&auto=format&fit=crop&q=85',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&h=600&auto=format&fit=crop&q=85',
  'https://images.unsplash.com/photo-1439066615861-d1af74d74000?w=900&h=600&auto=format&fit=crop&q=85',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=900&h=600&auto=format&fit=crop&q=85',
];

const URBAN_OUTDOOR_PHOTOS = [
  'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=900&h=600&auto=format&fit=crop&q=85',
  'https://images.unsplash.com/photo-1499092346589-b9b6be3e94b2?w=900&h=600&auto=format&fit=crop&q=85',
  'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?w=900&h=600&auto=format&fit=crop&q=85',
];

const WATER_KEYWORDS = /אגם|lake|pond|water|marina|נחל|river|stream|spring|מעיין|כנרת|ים|חוף/i;
const URBAN_OUTDOOR_KEYWORDS = /טיילת|promenade|boulevard|שדרה|כיכר|market|שוק|יפו|עיר עתיקה|old city|port|נמל/i;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function pickPhoto(photos: string[], seed: string): string {
  return photos[hashString(seed) % photos.length];
}

function getFallbackPhotoPool(venue: VenueForPhoto): string[] {
  const tags = venue.tags ?? {};
  const searchableText = [
    venue.name,
    venue.type,
    ...Object.values(tags),
  ].join(' ');

  if (
    (venue.type === 'park' || venue.type === 'nature' || venue.type === 'walk' || venue.type === 'viewpoint' || venue.type === 'promenade') &&
    WATER_KEYWORDS.test(searchableText)
  ) {
    return WATERFALLBACK_PHOTOS;
  }

  if (
    (venue.type === 'walk' || venue.type === 'promenade' || venue.type === 'viewpoint' || venue.type === 'attraction') &&
    URBAN_OUTDOOR_KEYWORDS.test(searchableText)
  ) {
    return URBAN_OUTDOOR_PHOTOS;
  }

  return TYPE_PHOTOS[venue.type] ?? TYPE_PHOTOS.walk;
}

// No API key needed — static CDN fallbacks cover all venue types

const photoCache = new Map<string, string>();

async function fetchWikidataPhoto(qid: string): Promise<string | null> {
  try {
    const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=claims&format=json&origin=*`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = await res.json();
    const entity = data?.entities?.[qid];
    const p18 = entity?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    if (!p18) return null;
    const filename = encodeURIComponent(p18.replace(/ /g, '_'));
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${filename}?width=900`;
  } catch {
    return null;
  }
}

async function fetchWikipediaPhoto(name: string): Promise<string | null> {
  for (const lang of ['he', 'en']) {
    try {
      const title = encodeURIComponent(name);
      const url = `https://${lang}.wikipedia.org/w/api.php?action=query&titles=${title}&prop=pageimages&pithumbsize=900&format=json&origin=*`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) continue;
      const data = await res.json();
      const pages = data?.query?.pages;
      const page = pages && (Object.values(pages)[0] as Record<string, unknown>);
      const thumb = page?.thumbnail as { source?: string; width?: number; height?: number } | undefined;
      if (!thumb?.source) continue;
      // Skip portrait images (height > width = portrait = likely a person photo)
      if (thumb.width && thumb.height && thumb.height > thumb.width * 1.2) continue;
      return thumb.source;
    } catch {
      // try next lang
    }
  }
  return null;
}

// Unsplash API search disabled — static TYPE_PHOTOS CDN fallback is sufficient
// and avoids exposing any API key in client-side code.
async function fetchUnsplashPhoto(): Promise<string | null> {
  return null;
}

export interface VenueForPhoto {
  id: string | number;
  name: string;
  type: VenueType;
  tags?: Record<string, string>;
}

export async function getVenuePhoto(venue: VenueForPhoto): Promise<string> {
  const cacheKey = String(venue.id);
  if (photoCache.has(cacheKey)) return photoCache.get(cacheKey)!;

  const tags = venue.tags ?? {};

  // Tier 0: direct OSM image tag
  if (tags.image && tags.image.startsWith('http')) {
    photoCache.set(cacheKey, tags.image);
    return tags.image;
  }

  // Tier 1: wikimedia_commons tag
  if (tags.wikimedia_commons) {
    const file = encodeURIComponent(
      tags.wikimedia_commons.replace('File:', '').replace(/ /g, '_')
    );
    const url = `https://commons.wikimedia.org/wiki/Special:FilePath/${file}?width=900`;
    photoCache.set(cacheKey, url);
    return url;
  }

  // Tier 2: Wikidata QID → P18 image
  if (tags.wikidata) {
    const photo = await fetchWikidataPhoto(tags.wikidata);
    if (photo) {
      photoCache.set(cacheKey, photo);
      return photo;
    }
  }

  // Tier 3: Wikipedia page image (landscape only)
  if (venue.name && venue.name.length > 2) {
    const photo = await fetchWikipediaPhoto(venue.name);
    if (photo) {
      photoCache.set(cacheKey, photo);
      return photo;
    }
  }

  // Tier 4: Unsplash API search — disabled (stub returns null)
  const unsplashPhoto = await fetchUnsplashPhoto();
  if (unsplashPhoto) {
    photoCache.set(cacheKey, unsplashPhoto);
    return unsplashPhoto;
  }

  // Tier 5: curated venue-aware fallback
  const fallback = getFallbackPhotoForVenue(venue);
  photoCache.set(cacheKey, fallback);
  return fallback;
}

export function getFallbackPhotoForVenue(venue: VenueForPhoto | null | undefined): string {
  if (!venue) return getTypePhoto('park', 'default');
  return pickPhoto(getFallbackPhotoPool(venue), `${venue.type}:${venue.id}:${venue.name}`);
}

export function getTypePhoto(type: VenueType, seed: string = type): string {
  const photos = TYPE_PHOTOS[type] ?? TYPE_PHOTOS.walk;
  return pickPhoto(photos, `${type}:${seed}`);
}
