export type Mood = 'romantic' | 'adventure' | 'chill' | 'foodie' | 'cultural' | 'active' | 'beach';
export type Budget = 'low' | 'mid' | 'high';
export type Transport = 'car' | 'bus' | 'walk' | 'any';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night' | 'all';
export type WeatherTag = 'any' | 'sunny' | 'cloudy' | 'rainy' | 'not-hot';
export type City =
  | 'tel-aviv'
  | 'jerusalem'
  | 'haifa'
  | 'beer-sheva'
  | 'raanana'
  | 'herzliya'
  | 'netanya'
  | 'eilat'
  | 'rishon-lezion'
  | 'petah-tikva'
  | 'holon'
  | 'rehovot'
  | 'ashdod'
  | 'ashkelon'
  | 'kfar-saba'
  | 'ramat-gan'
  | 'givatayim'
  | 'bnei-brak'
  | 'bat-yam'
  | 'nahariya'
  | 'tiberias'
  | 'nazareth'
  | 'modiin'
  // ── שומרון ויהודה ────────────────────────────────────────────────────────
  | 'ariel'
  | 'karnei-shomron'
  | 'alfei-menashe'
  | 'ma-ale-adumim'
  | 'gush-etzion'
  | 'efrat'
  | 'givat-zeev';

export type CityRegion = 'north' | 'center' | 'south' | 'jerusalem' | 'shomron';

export type VenueType =
  | 'restaurant' | 'cafe' | 'park' | 'beach' | 'museum' | 'market'
  | 'bar' | 'attraction' | 'walk' | 'cinema' | 'garden' | 'viewpoint'
  | 'gallery' | 'promenade' | 'nightclub' | 'dessert' | 'ice_cream'
  | 'bakery' | 'nature' | 'playground' | 'sports' | 'shop';

export interface OsmVenue {
  id: number;
  lat: number;
  lng: number;
  name: string;
  type: VenueType;
  tags: Record<string, string>;
  address?: string;
  distanceKm?: number;
  // Confidence in the venue's metadata, 0..1. Computed from presence of
  // name/address/parseable hours/contact/image tags. Lets the plan engine
  // filter out low-quality entries before they ever reach the user.
  dataQuality?: number;
}

export interface Activity {
  id: string;
  name: string;
  type: VenueType;
  address: string;
  lat: number;
  lng: number;
  estimatedCostMin: number;
  estimatedCostMax: number;
  durationMinutes: number;
  osmId?: number;
  tags?: Record<string, string>;
}

export interface DatePlan {
  id: string;
  titleHe: string;
  /** Short punchy one-liner shown below the title on swipe cards. */
  subtitleHe?: string;
  descriptionHe: string;
  mood: Mood[];
  budget: Budget;
  totalDurationHours: number;
  totalCostMin: number;
  totalCostMax: number;
  totalDistanceKm: number;
  activities: Activity[];
  weatherTags: WeatherTag[];
  timeTags: TimeOfDay[];
  emoji: string;
  gradient: string;
  requiresCar: boolean;
  /** True when the first venue is >1.5 km away — user drives to the area. */
  driveToArea: boolean;
  /** True when all inter-venue distances are ≤1.5 km — walkable once parked. */
  walkableWithinArea: boolean;
  /** Human-readable transport summary shown on the swipe card. */
  transportSummary: string;
}

export interface UserPrefs {
  city: City;
  lat: number;
  lng: number;
  useGps: boolean;
  locationName?: string;
  transport: Transport;
  budget: Budget[];
  moods: Mood[];
  timeOfDay: TimeOfDay;
  hasOnboarded: boolean;
  maxRadiusKm: number;
  locationConfirmed?: boolean;
  kosherOnly?: boolean;
}

export interface WeatherData {
  temperature: number;
  feelsLike?: number;
  weatherCode: number;
  description: string;
  isRainy: boolean;
  isSunny: boolean;
  isHot: boolean;
  isCold?: boolean;
  isPerfectOutdoor?: boolean;
  icon: string;
}

export interface PlanTemplate {
  id: string;
  titleHe: string;
  /** 3-4 alternative Hebrew title strings; one is picked randomly at generation time. */
  titleVariants?: string[];
  /** Short punchy one-liners for the swipe card; one is picked randomly. */
  subtitleVariants?: string[];
  descriptionHe: string;
  mood: Mood[];
  weatherTags: WeatherTag[];
  timeTags: TimeOfDay[];
  budget: Budget;
  emoji: string;
  gradient: string;
  slots: SlotDef[];
}

export interface SlotDef {
  venueTypes: VenueType[];
  durationMinutes: number;
  costMin: number;
  costMax: number;
  required: boolean;
  maxDistanceFromPrevKm?: number;
}
