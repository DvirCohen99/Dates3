import type { City, CityRegion } from '../types';

export interface CityConfig {
  name: string;
  lat: number;
  lng: number;
  /** Suggested Overpass search radius for this city in km */
  radiusKm: number;
  region: CityRegion;
}

export const CITIES: Record<City, CityConfig> = {
  // ── Center ────────────────────────────────────────────────────────────────
  'tel-aviv':      { name: 'תל אביב',       lat: 32.0853, lng: 34.7818, radiusKm: 8,  region: 'center' },
  'herzliya':      { name: 'הרצליה',         lat: 32.1663, lng: 34.8437, radiusKm: 6,  region: 'center' },
  'netanya':       { name: 'נתניה',           lat: 32.3215, lng: 34.8532, radiusKm: 8,  region: 'center' },
  'raanana':       { name: 'רעננה',           lat: 32.1841, lng: 34.8708, radiusKm: 5,  region: 'center' },
  'kfar-saba':     { name: 'כפר סבא',         lat: 32.1782, lng: 34.9076, radiusKm: 5,  region: 'center' },
  'petah-tikva':   { name: 'פתח תקווה',       lat: 32.0871, lng: 34.8875, radiusKm: 6,  region: 'center' },
  'ramat-gan':     { name: 'רמת גן',           lat: 32.0780, lng: 34.8144, radiusKm: 5,  region: 'center' },
  'givatayim':     { name: 'גבעתיים',          lat: 32.0722, lng: 34.8100, radiusKm: 4,  region: 'center' },
  'bnei-brak':     { name: 'בני ברק',          lat: 32.0833, lng: 34.8333, radiusKm: 4,  region: 'center' },
  'holon':         { name: 'חולון',            lat: 32.0156, lng: 34.7875, radiusKm: 5,  region: 'center' },
  'bat-yam':       { name: 'בת ים',            lat: 32.0204, lng: 34.7508, radiusKm: 4,  region: 'center' },
  'rishon-lezion': { name: 'ראשון לציון',      lat: 31.9730, lng: 34.7925, radiusKm: 7,  region: 'center' },
  'rehovot':       { name: 'רחובות',           lat: 31.8928, lng: 34.8113, radiusKm: 6,  region: 'center' },
  'modiin':        { name: 'מודיעין',           lat: 31.8903, lng: 35.0104, radiusKm: 7,  region: 'center' },
  // ── Jerusalem ─────────────────────────────────────────────────────────────
  'jerusalem':     { name: 'ירושלים',          lat: 31.7683, lng: 35.2137, radiusKm: 8,  region: 'jerusalem' },  // ── Shomron & Judea ───────────────────────────────────────────────────────
  'ariel':         { name: 'אריאל',            lat: 32.1057, lng: 35.1720, radiusKm: 6,  region: 'shomron' },
  'karnei-shomron':{ name: 'קרני שומרון',       lat: 32.1718, lng: 35.1232, radiusKm: 5,  region: 'shomron' },
  'alfei-menashe': { name: 'אלפי מנשה',         lat: 32.1668, lng: 35.0304, radiusKm: 5,  region: 'shomron' },
  'ma-ale-adumim': { name: 'מעלה אדומים',       lat: 31.7764, lng: 35.2989, radiusKm: 5,  region: 'shomron' },
  'gush-etzion':   { name: 'גוש עציון',         lat: 31.6420, lng: 35.1097, radiusKm: 7,  region: 'shomron' },
  'efrat':         { name: 'אפרת',              lat: 31.6558, lng: 35.1486, radiusKm: 4,  region: 'shomron' },
  'givat-zeev':    { name: 'גבעת זאב',          lat: 31.8567, lng: 35.1760, radiusKm: 5,  region: 'shomron' },  // ── South ────────────────────────────────────────────────────────────────
  'beer-sheva':    { name: 'באר שבע',          lat: 31.2529, lng: 34.7915, radiusKm: 8,  region: 'south' },
  'ashdod':        { name: 'אשדוד',            lat: 31.8044, lng: 34.6553, radiusKm: 7,  region: 'south' },
  'ashkelon':      { name: 'אשקלון',           lat: 31.6688, lng: 34.5743, radiusKm: 7,  region: 'south' },
  'eilat':         { name: 'אילת',             lat: 29.5581, lng: 34.9482, radiusKm: 8,  region: 'south' },
  // ── North ────────────────────────────────────────────────────────────────
  'haifa':         { name: 'חיפה',             lat: 32.7940, lng: 34.9896, radiusKm: 8,  region: 'north' },
  'nahariya':      { name: 'נהריה',            lat: 33.0078, lng: 35.0976, radiusKm: 6,  region: 'north' },
  'tiberias':      { name: 'טבריה',            lat: 32.7922, lng: 35.5312, radiusKm: 6,  region: 'north' },
  'nazareth':      { name: 'נצרת',             lat: 32.6996, lng: 35.3035, radiusKm: 6,  region: 'north' },
};

export const REGION_LABEL: Record<CityRegion, string> = {
  north:      'צפון',
  center:     'מרכז',
  south:      'דרום',
  jerusalem:  'ירושלים',
  shomron:    'שומרון ויהודה',
};
