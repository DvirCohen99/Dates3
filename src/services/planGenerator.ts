import type { DatePlan, OsmVenue, PlanTemplate, Activity, VenueType, SlotDef } from '../types';
import { haversineKm } from './overpass';
import { isOpenAt } from './venueInfo';

// ─── Plan Templates ────────────────────────────────────────────────────────────
export const PLAN_TEMPLATES: PlanTemplate[] = [
  {
    id: 'romantic-beach-evening',
    titleHe: 'ערב רומנטי ליד הים',
    descriptionHe: 'שקיעה, אוכל טוב ורגע קסום ליד הים',
    mood: ['romantic', 'chill'],
    weatherTags: ['sunny', 'any'],
    timeTags: ['evening', 'afternoon'],
    budget: 'mid',
    emoji: '🌅',
    gradient: 'from-orange-400 to-rose-500',
    slots: [
      { venueTypes: ['park', 'garden', 'promenade'], durationMinutes: 60, costMin: 0, costMax: 0, required: true, maxDistanceFromPrevKm: 5 },
      { venueTypes: ['restaurant', 'cafe'], durationMinutes: 90, costMin: 80, costMax: 200, required: true, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['beach', 'promenade', 'viewpoint'], durationMinutes: 60, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'winery-tour',
    titleHe: 'טיול יקבים ונוף',
    descriptionHe: 'יקב בוטיק, נוף הרים ואוכל מקומי',
    mood: ['romantic', 'foodie', 'cultural'],
    weatherTags: ['any', 'sunny'],
    timeTags: ['afternoon', 'evening'],
    budget: 'mid',
    emoji: '🍷',
    gradient: 'from-purple-500 to-red-600',
    slots: [
      { venueTypes: ['viewpoint', 'nature', 'park'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 10 },
      { venueTypes: ['bar'], durationMinutes: 75, costMin: 40, costMax: 140, required: true, maxDistanceFromPrevKm: 8 },
      { venueTypes: ['restaurant', 'cafe'], durationMinutes: 90, costMin: 60, costMax: 200, required: true, maxDistanceFromPrevKm: 10 },
    ],
  },
  {
    id: 'foodie-market',
    titleHe: 'סיור אוכל בשוק',
    descriptionHe: 'טעמים, ריחות ואווירה שוק ישראלי אמיתי',
    mood: ['foodie', 'cultural', 'adventure'],
    weatherTags: ['any'],
    timeTags: ['afternoon', 'evening', 'all'],
    budget: 'mid',
    emoji: '🛍️',
    gradient: 'from-amber-400 to-orange-500',
    slots: [
      { venueTypes: ['market'], durationMinutes: 60, costMin: 30, costMax: 100, required: true },
      { venueTypes: ['restaurant', 'cafe'], durationMinutes: 75, costMin: 60, costMax: 160, required: true, maxDistanceFromPrevKm: 2 },
      { venueTypes: ['cafe', 'dessert', 'ice_cream'], durationMinutes: 45, costMin: 20, costMax: 60, required: false, maxDistanceFromPrevKm: 2 },
    ],
  },
  {
    id: 'cultural-evening',
    titleHe: 'ערב תרבות ואמנות',
    descriptionHe: 'מוזיאון, גלריה וארוחת ערב מיוחדת',
    mood: ['cultural', 'romantic'],
    weatherTags: ['any', 'rainy'],
    timeTags: ['evening', 'afternoon'],
    budget: 'mid',
    emoji: '🎨',
    gradient: 'from-violet-500 to-purple-600',
    slots: [
      { venueTypes: ['museum', 'gallery'], durationMinutes: 90, costMin: 30, costMax: 80, required: true },
      { venueTypes: ['cafe'], durationMinutes: 45, costMin: 30, costMax: 70, required: false, maxDistanceFromPrevKm: 2 },
      { venueTypes: ['restaurant'], durationMinutes: 90, costMin: 80, costMax: 250, required: true, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'active-nature',
    titleHe: 'יום פעיל בטבע',
    descriptionHe: 'הליכה בטבע, נוף מרהיב ואחרי אוכל טעים',
    mood: ['active', 'adventure', 'chill'],
    weatherTags: ['sunny', 'not-hot', 'any'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🌿',
    gradient: 'from-green-400 to-emerald-600',
    slots: [
      { venueTypes: ['park', 'garden', 'nature', 'walk'], durationMinutes: 90, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['viewpoint', 'attraction'], durationMinutes: 45, costMin: 0, costMax: 30, required: false, maxDistanceFromPrevKm: 5 },
      { venueTypes: ['cafe', 'restaurant'], durationMinutes: 60, costMin: 30, costMax: 100, required: true, maxDistanceFromPrevKm: 5 },
    ],
  },
  {
    id: 'rainy-cozy',
    titleHe: 'יום גשום ונעים',
    descriptionHe: 'בית קפה, ספר טוב ואוכל חם בפנים',
    mood: ['chill', 'romantic'],
    weatherTags: ['rainy', 'cloudy'],
    timeTags: ['afternoon', 'evening', 'all'],
    budget: 'low',
    emoji: '☕',
    gradient: 'from-stone-400 to-amber-500',
    slots: [
      { venueTypes: ['cafe', 'bakery'], durationMinutes: 90, costMin: 30, costMax: 80, required: true },
      { venueTypes: ['museum', 'gallery', 'cinema'], durationMinutes: 100, costMin: 30, costMax: 80, required: false, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['restaurant'], durationMinutes: 90, costMin: 60, costMax: 150, required: true, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'fine-dining',
    titleHe: 'ערב יוקרתי',
    descriptionHe: 'חוויית מסעדה יוקרתית עם פתיחה מושלמת',
    mood: ['romantic', 'foodie'],
    weatherTags: ['any'],
    timeTags: ['evening', 'night'],
    budget: 'high',
    emoji: '🥂',
    gradient: 'from-yellow-500 to-amber-600',
    slots: [
      { venueTypes: ['viewpoint', 'promenade', 'park'], durationMinutes: 45, costMin: 0, costMax: 0, required: false },
      { venueTypes: ['bar'], durationMinutes: 60, costMin: 40, costMax: 120, required: false, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['restaurant'], durationMinutes: 120, costMin: 200, costMax: 500, required: true, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'night-out',
    titleHe: 'לילה בחוץ',
    descriptionHe: 'ארוחת ערב, בר וריקוד עד שעות הקטנות',
    mood: ['adventure', 'active', 'romantic'],
    weatherTags: ['any'],
    timeTags: ['night', 'evening'],
    budget: 'mid',
    emoji: '🎶',
    gradient: 'from-indigo-600 to-purple-700',
    slots: [
      { venueTypes: ['restaurant'], durationMinutes: 90, costMin: 80, costMax: 200, required: true },
      { venueTypes: ['bar', 'nightclub'], durationMinutes: 90, costMin: 50, costMax: 150, required: true, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['nightclub', 'bar'], durationMinutes: 120, costMin: 60, costMax: 180, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'beach-day',
    titleHe: 'יום שלם בחוף',
    descriptionHe: 'ים, שמש, ואוכל ישראלי קלאסי על החוף',
    mood: ['beach', 'chill', 'active'],
    weatherTags: ['sunny'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🏖️',
    gradient: 'from-cyan-400 to-blue-500',
    slots: [
      { venueTypes: ['beach'], durationMinutes: 120, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['cafe', 'restaurant', 'ice_cream'], durationMinutes: 60, costMin: 30, costMax: 100, required: true, maxDistanceFromPrevKm: 2 },
      { venueTypes: ['promenade', 'park', 'beach'], durationMinutes: 60, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'budget-walk',
    titleHe: 'סיור ברגל חינמי',
    descriptionHe: 'לגלות את העיר ברגל, קפה קטן ורגעים טובים',
    mood: ['chill', 'cultural', 'adventure'],
    weatherTags: ['sunny', 'cloudy', 'not-hot'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🚶',
    gradient: 'from-lime-400 to-green-500',
    slots: [
      { venueTypes: ['park', 'garden', 'promenade'], durationMinutes: 75, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['attraction', 'viewpoint'], durationMinutes: 45, costMin: 0, costMax: 20, required: false, maxDistanceFromPrevKm: 2 },
      { venueTypes: ['cafe', 'ice_cream', 'bakery'], durationMinutes: 45, costMin: 20, costMax: 60, required: true, maxDistanceFromPrevKm: 2 },
    ],
  },
  {
    id: 'foodie-tour',
    titleHe: 'סיור גסטרונומי',
    descriptionHe: 'מסעדה, קינוח ובר — לאוהבי האוכל האמיתיים',
    mood: ['foodie', 'romantic'],
    weatherTags: ['any'],
    timeTags: ['evening', 'afternoon'],
    budget: 'high',
    emoji: '🍽️',
    gradient: 'from-red-500 to-rose-600',
    slots: [
      { venueTypes: ['restaurant'], durationMinutes: 100, costMin: 120, costMax: 300, required: true },
      { venueTypes: ['dessert', 'ice_cream', 'bakery', 'cafe'], durationMinutes: 45, costMin: 30, costMax: 80, required: false, maxDistanceFromPrevKm: 2 },
      { venueTypes: ['bar'], durationMinutes: 60, costMin: 40, costMax: 120, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'adventure-explore',
    titleHe: 'יום הרפתקות',
    descriptionHe: 'גם מוזיאון, גם שוק, גם נקודת תצפית — יום גדוש',
    mood: ['adventure', 'cultural', 'active'],
    weatherTags: ['any', 'not-hot'],
    timeTags: ['afternoon', 'all'],
    budget: 'mid',
    emoji: '🗺️',
    gradient: 'from-teal-400 to-cyan-600',
    slots: [
      { venueTypes: ['museum', 'attraction'], durationMinutes: 90, costMin: 30, costMax: 80, required: true },
      { venueTypes: ['market', 'park'], durationMinutes: 60, costMin: 20, costMax: 60, required: false, maxDistanceFromPrevKm: 5 },
      { venueTypes: ['restaurant', 'cafe'], durationMinutes: 75, costMin: 60, costMax: 160, required: true, maxDistanceFromPrevKm: 5 },
      { venueTypes: ['viewpoint', 'promenade'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 5 },
    ],
  },
  {
    id: 'morning-date',
    titleHe: 'דייט בוקר מתוק',
    descriptionHe: 'ארוחת בוקר, שוק הבוקר ורגעים קסומים',
    mood: ['chill', 'foodie', 'romantic'],
    weatherTags: ['any', 'not-hot'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🥐',
    gradient: 'from-yellow-300 to-amber-400',
    slots: [
      { venueTypes: ['cafe', 'bakery'], durationMinutes: 75, costMin: 40, costMax: 100, required: true },
      { venueTypes: ['market', 'park', 'garden'], durationMinutes: 60, costMin: 0, costMax: 40, required: false, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['promenade', 'park', 'viewpoint'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 4 },
    ],
  },
  {
    id: 'romantic-viewpoint',
    titleHe: 'ערב רומנטי עם נוף',
    descriptionHe: 'נקודת תצפית מרהיבה, ארוחה ובר קסום',
    mood: ['romantic', 'chill'],
    weatherTags: ['any'],
    timeTags: ['evening', 'night'],
    budget: 'mid',
    emoji: '🔭',
    gradient: 'from-indigo-500 to-purple-600',
    slots: [
      { venueTypes: ['viewpoint'], durationMinutes: 60, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['restaurant'], durationMinutes: 90, costMin: 80, costMax: 200, required: true, maxDistanceFromPrevKm: 5 },
      { venueTypes: ['bar'], durationMinutes: 60, costMin: 40, costMax: 100, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'shopping-cafe',
    titleHe: 'קניות וקפה מפנקים',
    descriptionHe: 'סיור קניות, קפה ויחד גם קינוח',
    mood: ['chill', 'foodie'],
    weatherTags: ['any', 'rainy'],
    timeTags: ['afternoon', 'all'],
    budget: 'mid',
    emoji: '🛍️',
    gradient: 'from-pink-400 to-rose-500',
    slots: [
      { venueTypes: ['shop'], durationMinutes: 60, costMin: 0, costMax: 200, required: true },
      { venueTypes: ['cafe'], durationMinutes: 60, costMin: 25, costMax: 70, required: true, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['dessert', 'ice_cream'], durationMinutes: 45, costMin: 20, costMax: 60, required: false, maxDistanceFromPrevKm: 2 },
    ],
  },
  {
    id: 'museum-dinner',
    titleHe: 'תרבות וארוחה',
    descriptionHe: 'מוזיאון מרתק, הפסקת קפה ואחריו ארוחה מיוחדת',
    mood: ['cultural', 'romantic', 'foodie'],
    weatherTags: ['any', 'rainy'],
    timeTags: ['afternoon', 'evening'],
    budget: 'mid',
    emoji: '🏗️',
    gradient: 'from-violet-400 to-indigo-600',
    slots: [
      { venueTypes: ['museum', 'gallery'], durationMinutes: 90, costMin: 30, costMax: 80, required: true },
      { venueTypes: ['cafe'], durationMinutes: 45, costMin: 25, costMax: 60, required: false, maxDistanceFromPrevKm: 2 },
      { venueTypes: ['restaurant'], durationMinutes: 90, costMin: 80, costMax: 200, required: true, maxDistanceFromPrevKm: 4 },
    ],
  },
  {
    id: 'nature-picnic',
    titleHe: 'טיול טבע ופיקניק',
    descriptionHe: 'טיול בטבע, פארק ואחריו קפה מרענן',
    mood: ['active', 'chill', 'adventure'],
    weatherTags: ['sunny', 'not-hot', 'any'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🌿',
    gradient: 'from-green-400 to-teal-500',
    slots: [
      { venueTypes: ['nature', 'walk'], durationMinutes: 90, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['park', 'garden'], durationMinutes: 60, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 5 },
      { venueTypes: ['cafe'], durationMinutes: 60, costMin: 25, costMax: 70, required: true, maxDistanceFromPrevKm: 5 },
    ],
  },
  {
    id: 'cinema-dinner',
    titleHe: 'קולנוע וארוחה',
    descriptionHe: 'סרט מרגש ואחריו ארוחה טעימה',
    mood: ['chill', 'romantic', 'adventure'],
    weatherTags: ['any', 'rainy'],
    timeTags: ['evening', 'night'],
    budget: 'mid',
    emoji: '🎬',
    gradient: 'from-slate-600 to-gray-800',
    slots: [
      { venueTypes: ['cinema'], durationMinutes: 120, costMin: 45, costMax: 80, required: true },
      { venueTypes: ['restaurant'], durationMinutes: 90, costMin: 80, costMax: 200, required: true, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['dessert', 'cafe', 'ice_cream'], durationMinutes: 45, costMin: 20, costMax: 60, required: false, maxDistanceFromPrevKm: 2 },
    ],
  },
  {
    id: 'bar-night',
    titleHe: 'ערב ברים',
    descriptionHe: 'בר, עוד בר ואולי מועדון - ערב לא נשכח',
    mood: ['adventure', 'active', 'romantic'],
    weatherTags: ['any'],
    timeTags: ['night', 'evening'],
    budget: 'mid',
    emoji: '🍸',
    gradient: 'from-purple-600 to-pink-600',
    slots: [
      { venueTypes: ['bar'], durationMinutes: 75, costMin: 40, costMax: 120, required: true },
      { venueTypes: ['bar'], durationMinutes: 75, costMin: 40, costMax: 120, required: true, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['nightclub'], durationMinutes: 120, costMin: 60, costMax: 200, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'market-winery',
    titleHe: 'שוק ויין',
    descriptionHe: 'שוק תוסס, בר יין ונקודת תצפית מרהיבה',
    mood: ['foodie', 'cultural', 'romantic'],
    weatherTags: ['any'],
    timeTags: ['afternoon', 'evening'],
    budget: 'mid',
    emoji: '🍷',
    gradient: 'from-red-600 to-rose-700',
    slots: [
      { venueTypes: ['market'], durationMinutes: 60, costMin: 30, costMax: 100, required: true },
      { venueTypes: ['bar'], durationMinutes: 75, costMin: 40, costMax: 120, required: true, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['viewpoint', 'promenade'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 5 },
    ],
  },
  {
    id: 'beach-sunset',
    titleHe: 'חוף ושקיעה',
    descriptionHe: 'חוף ים, מסעדת פירות ים וטיילת ערב',
    mood: ['beach', 'romantic', 'chill'],
    weatherTags: ['sunny', 'any'],
    timeTags: ['afternoon', 'evening'],
    budget: 'mid',
    emoji: '🌅',
    gradient: 'from-orange-400 to-amber-500',
    slots: [
      { venueTypes: ['beach'], durationMinutes: 120, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['restaurant', 'cafe'], durationMinutes: 90, costMin: 60, costMax: 180, required: true, maxDistanceFromPrevKm: 2 },
      { venueTypes: ['promenade', 'beach'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 2 },
    ],
  },
  {
    id: 'park-picnic-cafe',
    titleHe: 'פארק ופנאי',
    descriptionHe: 'פארק ירוק, טבע מרענן וקפה טוב',
    mood: ['chill', 'active', 'romantic'],
    weatherTags: ['sunny', 'not-hot', 'any'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🌳',
    gradient: 'from-lime-400 to-emerald-500',
    slots: [
      { venueTypes: ['park', 'garden'], durationMinutes: 90, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['nature', 'walk'], durationMinutes: 60, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 4 },
      { venueTypes: ['cafe'], durationMinutes: 60, costMin: 25, costMax: 70, required: true, maxDistanceFromPrevKm: 5 },
    ],
  },
  {
    id: 'hilltop-coffee',
    titleHe: 'קפה בנוף ההרים',
    descriptionHe: 'קפה בעגלה אותנטית, נוף הרים מרהיב ואווירה יישובית',
    mood: ['chill', 'romantic', 'cultural'],
    weatherTags: ['any', 'sunny'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '☕',
    gradient: 'from-amber-400 to-orange-500',
    slots: [
      { venueTypes: ['viewpoint', 'nature'], durationMinutes: 45, costMin: 0, costMax: 0, required: false },
      { venueTypes: ['cafe'], durationMinutes: 75, costMin: 25, costMax: 80, required: true, maxDistanceFromPrevKm: 5 },
      { venueTypes: ['park', 'garden', 'walk'], durationMinutes: 60, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'night-snack',
    titleHe: 'ביס לילי',
    descriptionHe: 'שווארמה, פלאפל או המבורגר מושלם — ואחריו טיילת לילית',
    mood: ['adventure', 'foodie', 'chill'],
    weatherTags: ['any'],
    timeTags: ['night'],
    budget: 'low',
    emoji: '🌙',
    gradient: 'from-slate-700 to-gray-900',
    slots: [
      { venueTypes: ['restaurant', 'cafe'], durationMinutes: 60, costMin: 30, costMax: 80, required: true },
      { venueTypes: ['promenade', 'park', 'garden'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['bar'], durationMinutes: 60, costMin: 35, costMax: 100, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'night-indoor',
    titleHe: 'ערב בפנים',
    descriptionHe: 'קולנוע או בר, אוכל חם ואווירה לילית מושלמת',
    mood: ['romantic', 'chill', 'adventure'],
    weatherTags: ['any', 'rainy'],
    timeTags: ['night', 'evening'],
    budget: 'mid',
    emoji: '🌃',
    gradient: 'from-blue-900 to-indigo-900',
    slots: [
      { venueTypes: ['restaurant'], durationMinutes: 90, costMin: 70, costMax: 180, required: true },
      { venueTypes: ['cinema', 'nightclub', 'bar'], durationMinutes: 110, costMin: 40, costMax: 150, required: true, maxDistanceFromPrevKm: 4 },
      { venueTypes: ['bar', 'cafe'], durationMinutes: 45, costMin: 30, costMax: 80, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'sunset-viewpoint',
    titleHe: 'שקיעה במצפה',
    descriptionHe: 'נקודת תצפית בשקיעה, קפה חם ואווירה מושלמת',
    mood: ['romantic', 'chill', 'adventure'],
    weatherTags: ['sunny', 'any'],
    timeTags: ['evening'],
    budget: 'low',
    emoji: '🌇',
    gradient: 'from-orange-500 to-rose-600',
    slots: [
      { venueTypes: ['viewpoint'], durationMinutes: 60, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['cafe', 'restaurant'], durationMinutes: 75, costMin: 25, costMax: 120, required: true, maxDistanceFromPrevKm: 6 },
      { venueTypes: ['promenade', 'park'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 4 },
    ],
  },
  {
    id: 'spring-hike',
    titleHe: 'מעיין ותצפית',
    descriptionHe: 'מעיין, שביל טבע ונקודת תצפית — ישראל יפה',
    mood: ['active', 'adventure', 'chill'],
    weatherTags: ['sunny', 'not-hot', 'any'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '💧',
    gradient: 'from-teal-400 to-green-600',
    slots: [
      { venueTypes: ['nature', 'walk'], durationMinutes: 90, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['viewpoint', 'park'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 4 },
      { venueTypes: ['cafe', 'restaurant'], durationMinutes: 60, costMin: 25, costMax: 90, required: true, maxDistanceFromPrevKm: 8 },
    ],
  },
  {
    id: 'coffee-cart-stroll',
    titleHe: 'עגלת קפה וסיבוב',
    descriptionHe: 'קפה מקומי אותנטי, סיבוב ביישוב ונוף מרהיב',
    mood: ['chill', 'romantic', 'cultural'],
    weatherTags: ['any', 'sunny'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🛺',
    gradient: 'from-yellow-400 to-amber-500',
    slots: [
      { venueTypes: ['cafe'], durationMinutes: 60, costMin: 15, costMax: 60, required: true },
      { venueTypes: ['viewpoint', 'nature', 'promenade', 'park'], durationMinutes: 60, costMin: 0, costMax: 0, required: true, maxDistanceFromPrevKm: 6 },
      { venueTypes: ['nature', 'walk', 'garden'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 4 },
    ],
  },
  {
    id: 'ice-cream-stroll',
    titleHe: 'גלידה וסיבוב קליל',
    descriptionHe: 'פארק או טיילת, גלידה טובה והליכה נעימה בלי להסתבך',
    mood: ['chill', 'romantic', 'foodie'],
    weatherTags: ['sunny', 'any'],
    timeTags: ['afternoon', 'evening', 'all'],
    budget: 'low',
    emoji: '🍦',
    gradient: 'from-pink-400 to-rose-500',
    slots: [
      { venueTypes: ['park', 'promenade', 'garden', 'viewpoint'], durationMinutes: 60, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['ice_cream', 'dessert', 'cafe'], durationMinutes: 45, costMin: 15, costMax: 60, required: true, maxDistanceFromPrevKm: 3 },
      { venueTypes: ['walk', 'promenade', 'park', 'beach'], durationMinutes: 40, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'cinema-sweet-night',
    titleHe: 'קולנוע ומתוק',
    descriptionHe: 'סרט טוב, משהו קטן לפניו או אחריו, וערב בלי מאמץ מיותר',
    mood: ['chill', 'romantic', 'foodie'],
    weatherTags: ['any', 'rainy'],
    timeTags: ['afternoon', 'evening', 'night'],
    budget: 'low',
    emoji: '🎞️',
    gradient: 'from-slate-600 to-gray-800',
    slots: [
      { venueTypes: ['cafe', 'dessert', 'ice_cream'], durationMinutes: 45, costMin: 20, costMax: 60, required: false },
      { venueTypes: ['cinema'], durationMinutes: 120, costMin: 45, costMax: 80, required: true, maxDistanceFromPrevKm: 4 },
      { venueTypes: ['dessert', 'ice_cream', 'cafe'], durationMinutes: 45, costMin: 15, costMax: 50, required: true, maxDistanceFromPrevKm: 3 },
    ],
  },
  {
    id: 'attraction-cafe-loop',
    titleHe: 'אטרקציה וקפה',
    descriptionHe: 'אטרקציה מקומית, עצירה לקפה ואז סיבוב קצר באזור',
    mood: ['adventure', 'cultural', 'chill'],
    weatherTags: ['any', 'sunny'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🎡',
    gradient: 'from-teal-400 to-cyan-600',
    slots: [
      { venueTypes: ['attraction', 'museum', 'viewpoint'], durationMinutes: 75, costMin: 0, costMax: 50, required: true },
      { venueTypes: ['cafe', 'ice_cream', 'dessert'], durationMinutes: 50, costMin: 20, costMax: 70, required: true, maxDistanceFromPrevKm: 5 },
      { venueTypes: ['park', 'promenade', 'walk', 'garden'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 4 },
    ],
  },
  {
    id: 'summer-beach-night',
    titleHe: 'חוף לילי קסום',
    descriptionHe: 'חוף בלילה, אוכל על הים ואווירה קיצית מושלמת',
    mood: ['beach', 'romantic', 'adventure'],
    weatherTags: ['sunny', 'any'],
    timeTags: ['evening', 'night'],
    budget: 'mid',
    emoji: '🌊',
    gradient: 'from-cyan-500 to-blue-700',
    slots: [
      { venueTypes: ['beach', 'promenade'], durationMinutes: 60, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['restaurant', 'cafe'], durationMinutes: 90, costMin: 60, costMax: 180, required: true, maxDistanceFromPrevKm: 2 },
      { venueTypes: ['bar', 'beach'], durationMinutes: 60, costMin: 30, costMax: 100, required: false, maxDistanceFromPrevKm: 2 },
    ],
  },
  {
    id: 'nature-tour',
    titleHe: 'יום טיול בטבע',
    descriptionHe: 'מעיין, שביל טבע ותצפית — ישראל יפה מכל כיוון',
    mood: ['active', 'adventure', 'chill'],
    weatherTags: ['sunny', 'not-hot', 'any'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🥾',
    gradient: 'from-green-500 to-teal-600',
    slots: [
      { venueTypes: ['nature', 'walk'], durationMinutes: 90, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['viewpoint', 'park'], durationMinutes: 60, costMin: 0, costMax: 0, required: true, maxDistanceFromPrevKm: 15 },
      { venueTypes: ['attraction', 'nature', 'viewpoint'], durationMinutes: 60, costMin: 0, costMax: 30, required: false, maxDistanceFromPrevKm: 10 },
    ],
  },
  {
    id: 'viewpoints-tour',
    titleHe: 'סיור תצפיות',
    descriptionHe: 'שלוש נקודות נוף מרהיבות — שקיעה שלא תישכח',
    mood: ['romantic', 'chill', 'adventure'],
    weatherTags: ['sunny', 'any'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🔭',
    gradient: 'from-sky-400 to-blue-600',
    slots: [
      { venueTypes: ['viewpoint', 'nature'], durationMinutes: 60, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['viewpoint', 'attraction'], durationMinutes: 60, costMin: 0, costMax: 30, required: true, maxDistanceFromPrevKm: 15 },
      { venueTypes: ['nature', 'viewpoint', 'park'], durationMinutes: 45, costMin: 0, costMax: 0, required: false, maxDistanceFromPrevKm: 10 },
    ],
  },
  {
    id: 'archaeology-tour',
    titleHe: 'טיול אתרים היסטוריים',
    descriptionHe: 'אתר ארכאולוגי, תצפית ונוף ביבלי — מסע בזמן',
    mood: ['cultural', 'adventure', 'romantic'],
    weatherTags: ['any', 'sunny'],
    timeTags: ['afternoon', 'all'],
    budget: 'low',
    emoji: '🏛️',
    gradient: 'from-amber-500 to-stone-600',
    slots: [
      { venueTypes: ['attraction', 'museum'], durationMinutes: 90, costMin: 0, costMax: 40, required: true },
      { venueTypes: ['viewpoint', 'nature'], durationMinutes: 60, costMin: 0, costMax: 0, required: true, maxDistanceFromPrevKm: 15 },
      { venueTypes: ['attraction', 'nature', 'viewpoint'], durationMinutes: 45, costMin: 0, costMax: 20, required: false, maxDistanceFromPrevKm: 10 },
    ],
  },
  {
    id: 'winery-viewpoint',
    titleHe: 'יקב ונוף',
    descriptionHe: 'יקב בוטיק ותצפית — רומנטיקה בהרים ללא צורך במסעדה',
    mood: ['romantic', 'chill', 'cultural'],
    weatherTags: ['any', 'sunny'],
    timeTags: ['afternoon', 'all'],
    budget: 'mid',
    emoji: '🍷',
    gradient: 'from-purple-400 to-red-500',
    slots: [
      { venueTypes: ['viewpoint', 'nature', 'park'], durationMinutes: 45, costMin: 0, costMax: 0, required: false },
      { venueTypes: ['bar'], durationMinutes: 90, costMin: 40, costMax: 140, required: true, maxDistanceFromPrevKm: 20 },
      { venueTypes: ['viewpoint', 'nature'], durationMinutes: 60, costMin: 0, costMax: 0, required: true, maxDistanceFromPrevKm: 15 },
    ],
  },

  // ─── 2-venue templates (for rural areas / sparse venue pools) ──────────────
  {
    id: 'viewpoint-restaurant',
    titleHe: 'נוף ואוכל',
    descriptionHe: 'תצפית מרהיבה ואחריה ארוחה טובה',
    mood: ['romantic', 'chill'],
    weatherTags: ['any', 'sunny'],
    timeTags: ['afternoon', 'evening', 'all'],
    budget: 'mid',
    emoji: '🌄',
    gradient: 'from-sky-500 to-indigo-600',
    slots: [
      { venueTypes: ['viewpoint', 'nature', 'park'], durationMinutes: 60, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['restaurant', 'cafe', 'bar'], durationMinutes: 90, costMin: 40, costMax: 200, required: true, maxDistanceFromPrevKm: 20 },
    ],
  },
  {
    id: 'nature-cafe',
    titleHe: 'טבע וקפה',
    descriptionHe: 'סיבוב בטבע ואחריו קפה נעים',
    mood: ['chill', 'active', 'romantic'],
    weatherTags: ['sunny', 'not-hot', 'any'],
    timeTags: ['morning', 'afternoon', 'all'],
    budget: 'low',
    emoji: '🌿',
    gradient: 'from-green-400 to-teal-500',
    slots: [
      { venueTypes: ['nature', 'walk', 'park', 'viewpoint'], durationMinutes: 90, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['cafe', 'restaurant', 'bakery'], durationMinutes: 60, costMin: 20, costMax: 90, required: true, maxDistanceFromPrevKm: 20 },
    ],
  },
  {
    id: 'museum-restaurant',
    titleHe: 'מוזיאון ומסעדה',
    descriptionHe: 'תרבות ואחריה אוכל טוב',
    mood: ['cultural', 'romantic', 'foodie'],
    weatherTags: ['any', 'rainy'],
    timeTags: ['afternoon', 'evening'],
    budget: 'mid',
    emoji: '🏛️',
    gradient: 'from-violet-500 to-indigo-600',
    slots: [
      { venueTypes: ['museum', 'gallery', 'attraction'], durationMinutes: 90, costMin: 0, costMax: 80, required: true },
      { venueTypes: ['restaurant', 'cafe'], durationMinutes: 90, costMin: 60, costMax: 200, required: true, maxDistanceFromPrevKm: 10 },
    ],
  },
  {
    id: 'garden-cafe',
    titleHe: 'גן וקפה',
    descriptionHe: 'גינה ירוקה ואחריה קפה מפנק',
    mood: ['chill', 'romantic'],
    weatherTags: ['sunny', 'not-hot', 'any'],
    timeTags: ['morning', 'afternoon', 'all'],
    budget: 'low',
    emoji: '🌳',
    gradient: 'from-lime-400 to-green-500',
    slots: [
      { venueTypes: ['garden', 'park', 'promenade', 'nature'], durationMinutes: 75, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['cafe', 'bakery', 'dessert'], durationMinutes: 60, costMin: 20, costMax: 70, required: true, maxDistanceFromPrevKm: 10 },
    ],
  },
  {
    id: 'market-cafe',
    titleHe: 'שוק וקפה',
    descriptionHe: 'שוק תוסס ואחריו קפה מרענן',
    mood: ['foodie', 'cultural', 'adventure'],
    weatherTags: ['any'],
    timeTags: ['morning', 'afternoon', 'all'],
    budget: 'low',
    emoji: '🛒',
    gradient: 'from-amber-400 to-orange-500',
    slots: [
      { venueTypes: ['market'], durationMinutes: 60, costMin: 30, costMax: 100, required: true },
      { venueTypes: ['cafe', 'bakery', 'dessert', 'ice_cream'], durationMinutes: 50, costMin: 20, costMax: 70, required: true, maxDistanceFromPrevKm: 5 },
    ],
  },
  {
    id: 'spring-nature',
    titleHe: 'מעיין בטבע',
    descriptionHe: 'מעיין ומסלול טבע — הטבע הישראלי במיטבו',
    mood: ['active', 'adventure', 'romantic', 'chill'],
    weatherTags: ['sunny', 'not-hot', 'any'],
    timeTags: ['morning', 'afternoon', 'all'],
    budget: 'low',
    emoji: '💧',
    gradient: 'from-cyan-400 to-teal-600',
    slots: [
      { venueTypes: ['nature', 'walk'], durationMinutes: 90, costMin: 0, costMax: 0, required: true },
      { venueTypes: ['nature', 'viewpoint', 'park'], durationMinutes: 60, costMin: 0, costMax: 0, required: true, maxDistanceFromPrevKm: 15 },
    ],
  },
];

// ─── Adjacent-slot deduplication ──────────────────────────────────────────────
// Only block placing the exact same venue type twice in a row (e.g. two
// restaurants back-to-back). Different types — even within the same broad
// category — are fine: a cafe followed by a restaurant is a perfectly good date.
function wouldViolateAdjacentRule(prevType: VenueType | undefined, nextType: VenueType): boolean {
  if (!prevType) return false;
  return prevType === nextType;
}

// ─── Cost estimates per venue type (NIS) ─────────────────────────────────────
const VENUE_COSTS: Record<VenueType, [number, number]> = {
  restaurant: [80, 200], cafe: [25, 70], park: [0, 0], beach: [0, 0],
  museum: [30, 80], market: [30, 100], bar: [40, 120], attraction: [0, 60],
  walk: [0, 0], cinema: [45, 80], garden: [0, 0], viewpoint: [0, 0],
  gallery: [0, 50], promenade: [0, 0], nightclub: [60, 200], dessert: [20, 60],
  ice_cream: [15, 40], bakery: [20, 50], nature: [0, 0], playground: [0, 0],
  sports: [30, 100], shop: [0, 200],
};

function pickBestVenueForSlot(
  venues: OsmVenue[], slot: SlotDef,
  prevLat?: number, prevLng?: number,
  usedIds: Set<number> = new Set(),
  prevType?: VenueType,
  distanceFlex = 1,
  targetDate?: Date,
  attempt = 0,
  allowViewpointFirst = false
): OsmVenue | null {
  const isFirstSlot = prevType === undefined;
  const candidates = venues.filter(v =>
    slot.venueTypes.includes(v.type) &&
    !usedIds.has(v.id) &&
    !wouldViolateAdjacentRule(prevType, v.type)
  );
  if (!candidates.length) return null;

  const scored = candidates.map(v => {
    // Weight user proximity at 2× the inter-venue distance so the generator
    // strongly prefers venues close to the user's location.
    let score = (v.distanceKm ?? 0) * 2;
    if (prevLat !== undefined && prevLng !== undefined) {
      const d = haversineKm(prevLat, prevLng, v.lat, v.lng);
      if (slot.maxDistanceFromPrevKm && d > slot.maxDistanceFromPrevKm * distanceFlex) return { v, score: 999 };
      score += d;
    }
    if (targetDate && isOpenAt(v.tags.opening_hours, targetDate) === false) score += 120;
    if (isFirstSlot && v.type === 'viewpoint' && !allowViewpointFirst) score += 180;
    const quality = Number(v.tags['date:quality'] ?? 0);
    if (!Number.isNaN(quality)) score -= Math.min(1.8, quality * 0.35);
    if (v.tags['date:source'] === 'curated') score -= 0.5;
    if (v.type === 'cafe' && v.tags.amenity === 'food_cart' && slot.venueTypes.includes('cafe')) score -= 0.45;
    if (v.tags.wikidata || v.tags.image || v.tags.wikimedia_commons) score -= 0.2;
    if (v.tags['name:he']) score -= 0.2;
    if (v.tags['opening_hours']) score -= 0.1;
    return { v, score };
  });

  scored.sort((a, b) => a.score - b.score);
  const viable = scored.filter((item) => item.score < 100);
  if (!viable.length) return null;
  const diversityWindow = viable.slice(0, Math.min(5, viable.length));
  return diversityWindow[attempt % diversityWindow.length]?.v ?? viable[0].v;
}

function osmVenueToActivity(venue: OsmVenue, slot: SlotDef): Activity {
  const [costMin, costMax] = slot.costMin > 0
    ? [slot.costMin, slot.costMax]
    : VENUE_COSTS[venue.type];
  // Build address only from real address tags. Never fall back to description
  // (which is free-form marketing text, not an address). Also: street alone or
  // housenumber alone is misleading — require street+city or at least a city.
  const street = venue.tags['addr:street'] || '';
  const housenumber = venue.tags['addr:housenumber'] || '';
  const city =
    venue.tags['addr:city'] ||
    venue.tags['addr:town'] ||
    venue.tags['addr:village'] ||
    '';
  const streetPart = street && housenumber ? `${street} ${housenumber}` : street;
  const address = [streetPart, city].filter(Boolean).join(', ');
  return {
    id: `${venue.id}`,
    name: venue.tags['name:he'] || venue.name,
    type: venue.type,
    address,
    lat: venue.lat,
    lng: venue.lng,
    estimatedCostMin: costMin,
    estimatedCostMax: costMax,
    durationMinutes: slot.durationMinutes,
    osmId: venue.id,
    tags: venue.tags,
  };
}

// Deterministic plan ID: same venue combination always hashes to the same ID.
// This makes saved/skipped plans survive page reloads and stream restarts.
function makePlanId(templateId: string, activities: Activity[]): string {
  const raw = templateId + activities.map(a => a.osmId ?? a.id).join(',');
  let h = 0;
  for (let i = 0; i < raw.length; i++) h = Math.imul(31, h) + raw.charCodeAt(i);
  return `${templateId}-${(h >>> 0).toString(36)}`;
}

export function generatePlans(
  venues: OsmVenue[], templates: PlanTemplate[],
  userLat: number, userLng: number, maxPerTemplate = 8
): DatePlan[] {
  const plans: DatePlan[] = [];
  for (const template of templates) {
    plans.push(...generateFromTemplate(venues, template, userLat, userLng, maxPerTemplate));
  }
  return stableShuffleWithSeed(plans, new Date().toDateString());
}

export function generateFromTemplate(
  venues: OsmVenue[], template: PlanTemplate,
  userLat: number, userLng: number, maxPlans: number,
  options?: { minActivities?: number; distanceFlex?: number; startHour?: number; allowViewpointFirst?: boolean }
): DatePlan[] {
  const minActivities = options?.minActivities ?? 2;
  const distanceFlex = options?.distanceFlex ?? 1;
  const startHour = options?.startHour ?? 18;
  const allowViewpointFirst = options?.allowViewpointFirst ?? false;
  const plans: DatePlan[] = [];
  const globalUsed = new Set<number>();

  for (let attempt = 0; attempt < maxPlans * 3 && plans.length < maxPlans; attempt++) {
    const activities: Activity[] = [];
    const usedIds = new Set<number>(globalUsed);
    let prevLat: number | undefined = userLat;
    let prevLng: number | undefined = userLng;
    let prevType: VenueType | undefined = undefined;
    let valid = true;
    let elapsedMinutes = 0;

    for (const slot of template.slots) {
      const targetDate = new Date();
      targetDate.setHours(startHour, elapsedMinutes, 0, 0);
      const venue = pickBestVenueForSlot(venues, slot, prevLat, prevLng, usedIds, prevType, distanceFlex, targetDate, attempt + activities.length, allowViewpointFirst);
      if (!venue && slot.required) { valid = false; break; }
      if (!venue) continue;
      activities.push(osmVenueToActivity(venue, slot));
      usedIds.add(venue.id);
      prevLat = venue.lat;
      prevLng = venue.lng;
      prevType = venue.type;
      elapsedMinutes += slot.durationMinutes;
    }

    if (!valid || activities.length < minActivities) continue;

    const sig = activities.map(a => a.id).sort().join('-');
    if (plans.some(p => p.activities.map(a => a.id).sort().join('-') === sig)) continue;

    if (activities[0]) globalUsed.add(Number(activities[0].id));

    const firstActivity = activities[0];
    const cityName = firstActivity?.tags?.['addr:city'] ||
                     firstActivity?.tags?.['addr:town'] ||
                     firstActivity?.tags?.['addr:village'] || '';
    const dynamicTitle = cityName ? `${template.titleHe} ב${cityName}` : template.titleHe;

    const totalCostMin = activities.reduce((s, a) => s + a.estimatedCostMin, 0);
    const totalCostMax = activities.reduce((s, a) => s + a.estimatedCostMax, 0);
    const totalMins = activities.reduce((s, a) => s + a.durationMinutes, 0);
    const totalDistKm = calcRouteDistance(userLat, userLng, activities);
    const requiresCar = totalDistKm > 3;

    // Analyse transport pattern:
    // - driveToArea: first venue is far — user needs to drive there
    // - walkableWithinArea: venues are clustered — can walk once parked
    const firstVenueDist = haversineKm(userLat, userLng, activities[0].lat, activities[0].lng);
    const interDists = activities.slice(0, -1).map((a, i) =>
      haversineKm(a.lat, a.lng, activities[i + 1].lat, activities[i + 1].lng)
    );
    const maxInterDist = interDists.length > 0 ? Math.max(...interDists) : 0;
    const driveToArea = firstVenueDist > 1.5;
    const walkableWithinArea = maxInterDist <= 1.5;
    const transportSummary = driveToArea
      ? (walkableWithinArea ? '🚗 לאזור → 🚶 הליכה' : '🚗 נסיעה בין אתרים')
      : '🚶 הליכה מלאה';

    plans.push({
      id: makePlanId(template.id, activities),
      titleHe: dynamicTitle,
      descriptionHe: template.descriptionHe,
      mood: template.mood,
      budget: template.budget,
      totalDurationHours: Math.round(totalMins / 60 * 10) / 10,
      totalCostMin,
      totalCostMax,
      totalDistanceKm: Math.round(totalDistKm * 10) / 10,
      activities,
      weatherTags: template.weatherTags,
      timeTags: template.timeTags,
      emoji: template.emoji,
      gradient: template.gradient,
      requiresCar,
      driveToArea,
      walkableWithinArea,
      transportSummary,
    });
  }

  return plans;
}

function calcRouteDistance(startLat: number, startLng: number, activities: Activity[]): number {
  let total = 0;
  let prevLat = startLat;
  let prevLng = startLng;
  for (const a of activities) {
    total += haversineKm(prevLat, prevLng, a.lat, a.lng);
    prevLat = a.lat;
    prevLng = a.lng;
  }
  return total;
}

function stableShuffleWithSeed<T>(arr: T[], seed: string): T[] {
  let hash = 0;
  for (const c of seed) hash = (hash * 31 + c.charCodeAt(0)) & 0xffffffff;
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) & 0xffffffff;
    const j = Math.abs(hash) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
