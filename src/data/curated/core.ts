import type { OsmVenue, VenueType } from '../../types';

export type CuratedRegion =
  | 'north'
  | 'center'
  | 'jerusalem'
  | 'south'
  | 'shomron'
  | 'national';

export type CuratedVenueInput = {
  id: number;
  lat: number;
  lng: number;
  name: string;
  type: VenueType;
  city: string;
  region?: CuratedRegion;
  address?: string;
  en?: string;
  wikidata?: string;
  website?: string;
  phone?: string;
  image?: string;
  vibe: string;
  bestTime: string;
  why: string;
  tip: string;
  indoor?: boolean;
  outdoor?: boolean;
  rainy?: boolean;
  hot?: boolean;
  water?: boolean;
  crowd?: string;
  privacy?: string;
  quality?: number;
  price?: string;
  openingHours?: string;
  timeOfDay?: ('morning' | 'afternoon' | 'evening' | 'night')[];
  season?: ('spring' | 'summer' | 'fall' | 'winter')[];
  duration?: 'short' | 'medium' | 'long';
  noiseLevel?: 'quiet' | 'moderate' | 'lively';
  romantic?: 1 | 2 | 3 | 4 | 5;
  parking?: 'easy' | 'limited' | 'hard';
  reservation?: 'required' | 'recommended' | 'none';
  kosher?: boolean;
  kosherNote?: string;
  accessible?: boolean;
  free?: boolean;
  offroad?: boolean;
  coffeeCart?: boolean;
};

const SHOMRON_CITIES = [
  'שומרון', 'שילה', 'אריאל', 'קרני שומרון', 'אלפי מנשה', 'עפרה', 'בית אל',
  'תקוע', 'גוש עציון', 'אפרת', 'פסגות', 'מעלה אדומים', 'גבעת זאב', 'כפר עציון',
  'הרי יהודה', 'בית ח"ל', 'לבונה', 'עמק שילה',
];

const JERUSALEM_CITIES = [
  'ירושלים', 'מעלה אדומים', 'גוש עציון', 'אפרת', 'בית לחם', 'ים המלח',
  'מבשרת', 'אבו גוש', 'מוצא',
];

const NORTH_CITIES = [
  'חיפה', 'נהריה', 'עכו', 'צפת', 'טבריה', 'גליל', 'גולן', 'כרמל', 'עמק',
  'חולה', 'ראש הנקרה', 'זכרון', 'עמק יזרעאל', 'עפולה', 'נצרת', 'כרמיאל',
  'מטולה', 'דן', 'בית שאן', 'עמק החולה', 'חוף הכרמל', 'עמק חפר',
];

const SOUTH_CITIES = [
  'אילת', 'באר שבע', 'אשדוד', 'אשקלון', 'נגב', 'מצפה רמון', 'ערד', 'דימונה',
  'ירוחם', 'אופקים', 'שדרות', 'קרית גת', 'לקיה',
];

export function inferRegion(input: CuratedVenueInput): CuratedRegion {
  if (input.region) return input.region;
  const { city, id, lat, lng } = input;

  if (id <= -70000 || (id >= -53000 && id < -52000)) return 'shomron';
  if (SHOMRON_CITIES.some(c => city.includes(c))) return 'shomron';
  if (JERUSALEM_CITIES.some(c => city.includes(c))) return 'jerusalem';
  if (SOUTH_CITIES.some(c => city.includes(c))) return 'south';
  if (NORTH_CITIES.some(c => city.includes(c))) return 'north';

  if (lat >= 32.75 && lng >= 34.95 && lng <= 35.95) return 'north';
  if (lat < 31.45) return 'south';
  if (lat >= 31.65 && lat <= 31.9 && lng >= 35.05 && lng <= 35.45) return 'jerusalem';
  if (lat >= 31.9 && lng >= 35.15) return 'shomron';

  return 'center';
}

function inferTimeOfDay(input: CuratedVenueInput): string {
  if (input.timeOfDay?.length) return input.timeOfDay.join(',');
  const bt = (input.bestTime ?? '').toLowerCase();
  const times: string[] = [];
  if (bt.includes('בוקר') || bt.includes('זריח')) times.push('morning');
  if (bt.includes('צהריים') || bt.includes('אחה"צ') || bt.includes('אחר צהריים')) times.push('afternoon');
  if (bt.includes('שקיעה') || bt.includes('ערב') || bt.includes('ויב')) times.push('evening');
  if (bt.includes('לילה') || bt.includes('night')) times.push('night');
  if (times.length) return times.join(',');
  if (['bar', 'nightclub'].includes(input.type)) return 'evening,night';
  if (['cafe', 'bakery', 'dessert', 'ice_cream'].includes(input.type)) return 'morning,afternoon';
  if (['museum', 'gallery'].includes(input.type)) return 'morning,afternoon';
  if (['shop', 'sports'].includes(input.type)) return 'afternoon,evening';
  if (input.type === 'restaurant') return 'afternoon,evening';
  if (input.type === 'cinema') return 'evening,night';
  return 'morning,afternoon,evening';
}

function inferSeason(input: CuratedVenueInput): string {
  if (input.season?.length) return input.season.join(',');
  if (input.indoor && !input.outdoor) return 'spring,summer,fall,winter';
  const combined = ((input.bestTime ?? '') + ' ' + (input.why ?? '')).toLowerCase();
  const s: Set<string> = new Set();
  if (combined.includes('אביב') || combined.includes('spring')) s.add('spring');
  if (combined.includes('קיץ') || combined.includes('summer') || input.hot) s.add('summer');
  if (combined.includes('סתיו') || combined.includes('fall') || combined.includes('autumn')) s.add('fall');
  if (combined.includes('חורף') || combined.includes('winter') || combined.includes('גשם') || input.rainy) s.add('winter');
  if (s.size) return [...s].join(',');
  if (input.type === 'beach') return 'spring,summer,fall';
  if (['nature', 'walk', 'viewpoint', 'park', 'garden', 'promenade'].includes(input.type)) {
    return 'spring,fall,winter';
  }
  return 'spring,summer,fall,winter';
}

function inferDuration(input: CuratedVenueInput): string {
  if (input.duration) return input.duration;
  if (['museum', 'attraction', 'nature', 'beach', 'park'].includes(input.type)) return 'long';
  if (['shop', 'sports'].includes(input.type)) return 'medium';
  if (['garden', 'walk', 'promenade', 'market', 'gallery', 'bar', 'restaurant'].includes(input.type)) return 'medium';
  if (['cafe', 'bakery', 'dessert', 'ice_cream', 'viewpoint'].includes(input.type)) return 'short';
  return 'medium';
}

function inferNoise(input: CuratedVenueInput): string {
  if (input.noiseLevel) return input.noiseLevel;
  if (['nightclub', 'market'].includes(input.type)) return 'lively';
  if (input.type === 'sports') return 'lively';
  if (['bar', 'restaurant', 'promenade', 'attraction'].includes(input.type)) return 'moderate';
  if (['cafe', 'cinema', 'shop'].includes(input.type)) return 'moderate';
  if (['museum', 'gallery', 'garden', 'viewpoint', 'nature', 'walk'].includes(input.type)) return 'quiet';
  if (['park', 'beach'].includes(input.type)) return 'moderate';
  return 'moderate';
}

function inferRomantic(input: CuratedVenueInput): number {
  if (input.romantic) return input.romantic;
  if (['viewpoint', 'garden', 'beach'].includes(input.type)) return 5;
  if (['promenade', 'walk', 'nature'].includes(input.type)) return 4;
  if (['bar', 'restaurant', 'cafe', 'park', 'gallery'].includes(input.type)) return 3;
  if (['museum', 'market', 'cinema', 'attraction'].includes(input.type)) return 3;
  return 2;
}

function inferParking(input: CuratedVenueInput): string {
  if (input.parking) return input.parking;
  const city = input.city.toLowerCase();
  if (['תל אביב', 'ת"א', 'יפו', 'תל אביב-יפו'].some(c => city.includes(c.toLowerCase()))) return 'hard';
  if (city.includes('ירושלים')) return 'limited';
  if (city.includes('חיפה')) return 'limited';
  if (['nature', 'walk', 'viewpoint', 'park', 'garden'].includes(input.type)) return 'easy';
  return 'limited';
}

function defaultOpeningHours(input: CuratedVenueInput): string {
  if (input.openingHours) return input.openingHours;
  if (['park', 'beach', 'promenade', 'walk', 'viewpoint', 'playground'].includes(input.type)) return '24/7';
  if (['museum', 'gallery'].includes(input.type)) return 'Su-Th 10:00-18:00; Fr 10:00-14:00; Sa 10:00-17:00';
  if (input.type === 'cinema') return 'Su-Th 17:00-23:30; Fr 12:00-15:00; Sa 20:00-23:30';
  if (input.type === 'market') return 'Su-Th 10:00-22:00; Fr 09:00-15:00';
  if (input.type === 'shop') return 'Su-Th 09:30-22:00; Fr 09:00-15:00; Sa 20:30-23:00';
  if (input.type === 'sports') return 'Su-Th 10:00-23:00; Fr 10:00-17:00; Sa 10:00-23:00';
  if (['garden', 'nature', 'attraction'].includes(input.type)) return 'Su-Th 09:00-17:00; Fr 09:00-14:00; Sa 09:00-17:00';
  if (input.type === 'restaurant') return 'Su-Th 12:00-23:00; Fr 12:00-15:00; Sa 20:00-23:30';
  if (input.type === 'cafe') return 'Su-Th 08:00-22:00; Fr 08:00-15:00; Sa 20:00-23:00';
  if (input.type === 'bar' || input.type === 'nightclub') return 'Su-Th 18:00-01:00; Sa 20:00-02:00';
  return '';
}

export function venue(input: CuratedVenueInput): OsmVenue {
  const openingHours = defaultOpeningHours(input);
  const hoursAreInferred = !input.openingHours && !!openingHours;
  const region = inferRegion(input);
  const tags: Record<string, string> = {
    'name:he': input.name,
    name: input.en ?? input.name,
    'addr:city': input.city,
    'description:he': input.why,
    'date:vibe': input.vibe,
    'date:best_time': input.bestTime,
    'date:tip': input.tip,
    'date:quality': String(input.quality ?? 4),
    'date:source': 'curated',
    'date:region': region,
    'date:hours_note': 'שעות משוערות/מבוססות מקור פתוח - מומלץ לוודא לפני יציאה.',
    'date:time_of_day': inferTimeOfDay(input),
    'date:season': inferSeason(input),
    'date:duration': inferDuration(input),
    'date:noise': inferNoise(input),
    'date:romantic': String(inferRomantic(input)),
    'date:parking': inferParking(input),
  };

  if (input.wikidata) tags.wikidata = input.wikidata;
  if (input.website) tags.website = input.website;
  if (input.phone) tags.phone = input.phone;
  if (input.image) tags.image = input.image;
  if (input.price) tags.price_range = input.price;
  if (openingHours) {
    tags.opening_hours = openingHours;
    if (hoursAreInferred) tags['date:hours_inferred'] = 'yes';
  }
  if (input.indoor) tags['date:indoor'] = 'yes';
  if (input.outdoor) tags['date:outdoor'] = 'yes';
  if (input.rainy) tags['date:rainy'] = 'yes';
  if (input.hot) tags['date:hot_safe'] = 'yes';
  if (input.water) tags['date:water'] = 'yes';
  if (input.crowd) tags['date:crowd'] = input.crowd;
  if (input.privacy) tags['date:privacy'] = input.privacy;
  if (input.reservation) tags['date:reservation'] = input.reservation;
  if (input.kosher === true) tags['date:kosher'] = 'yes';
  else if (input.kosher === false) tags['date:kosher'] = 'no';
  if (input.kosherNote) tags['date:kosher_note'] = input.kosherNote;
  if (input.accessible) tags['date:accessible'] = 'yes';
  if (input.free) tags['date:free'] = 'yes';
  if (input.offroad) tags['date:offroad'] = 'yes';

  const typeTag: Partial<Record<VenueType, Record<string, string>>> = {
    restaurant: { amenity: 'restaurant' },
    cafe: { amenity: input.coffeeCart ? 'food_cart' : 'cafe' },
    park: { leisure: 'park' },
    beach: { natural: 'beach' },
    museum: { tourism: 'museum' },
    market: { amenity: 'marketplace' },
    bar: { amenity: 'bar' },
    attraction: { tourism: 'attraction' },
    walk: { route: 'hiking' },
    cinema: { amenity: 'cinema' },
    garden: { leisure: 'garden' },
    viewpoint: { tourism: 'viewpoint' },
    gallery: { tourism: 'gallery' },
    promenade: { highway: 'pedestrian' },
    nightclub: { amenity: 'nightclub' },
    dessert: { shop: 'confectionery' },
    ice_cream: { amenity: 'ice_cream' },
    bakery: { shop: 'bakery' },
    nature: { leisure: 'nature_reserve' },
    playground: { leisure: 'playground' },
    sports: { leisure: 'sports_centre' },
    shop: { shop: 'mall' },
  };

  Object.assign(tags, typeTag[input.type]);

  // Curated venues are hand-picked, so name+region are always reliable.
  // Score the rest of the metadata so the engine can compare them fairly
  // against live Overpass results.
  let dq = 0.30; // name (guaranteed for curated)
  if (input.address) dq += 0.20;
  if (input.openingHours) dq += 0.20; // only real hours, not inferred defaults
  if (input.phone || input.website) dq += 0.15;
  if (input.image) dq += 0.15;

  return {
    id: input.id,
    lat: input.lat,
    lng: input.lng,
    name: input.name,
    type: input.type,
    address: input.address,
    tags,
    dataQuality: Math.min(1, Math.round(dq * 100) / 100),
  };
}

export const FOOD_VENUE_TYPES: VenueType[] = [
  'restaurant', 'cafe', 'bar', 'bakery', 'dessert', 'ice_cream', 'market',
];

export const OUTDOOR_VENUE_TYPES: VenueType[] = [
  'viewpoint', 'walk', 'nature', 'park', 'beach', 'garden', 'promenade',
];

export const INDOOR_FUN_TYPES: VenueType[] = [
  'cinema', 'sports', 'shop', 'attraction', 'museum', 'gallery', 'nightclub',
];
