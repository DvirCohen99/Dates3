import type { Activity } from '../types';

// Hebrew cuisine label map
const CUISINE_LABEL_MAP: Record<string, string> = {
  italian: 'איטלקית', mediterranean: 'ים-תיכונית', asian: 'אסייתית',
  sushi: 'סושי', japanese: 'יפנית', pizza: 'פיצה',
  middle_eastern: 'מזרח תיכוני', hummus: 'חומוס', seafood: 'פירות ים',
  french: 'צרפתית', american: 'אמריקאית', greek: 'יוונית',
  turkish: 'טורקית', kebab: 'קבב', falafel: 'פלאפל', coffee: 'קפה',
};

export type KosherStatus = 'yes' | 'no' | 'unknown';

/** Curated + OSM kosher status for filtering and badges */
export function getKosherStatus(tags: Record<string, string>, name?: string): KosherStatus {
  if (!tags) return 'unknown';
  if (tags['date:kosher'] === 'yes') return 'yes';
  if (tags['date:kosher'] === 'no') return 'no';

  const isStandardKosher =
    tags['diet:kosher'] === 'yes' ||
    tags.kosher === 'yes' ||
    tags.kosher === 'supervised' ||
    tags.kosher === 'strictly';
  if (isStandardKosher) return 'yes';
  if (tags['diet:kosher'] === 'no' || tags.kosher === 'no') return 'no';

  const kosherRegex = /כשר|למהדרין|בדצ|בד"ץ/;
  if (name && kosherRegex.test(name)) return 'yes';

  const nameToTest = tags['name'] || tags['name:he'] || tags['name:en'] || '';
  if (nameToTest && kosherRegex.test(nameToTest)) return 'yes';

  for (const value of Object.values(tags)) {
    if (typeof value === 'string' && kosherRegex.test(value)) return 'yes';
  }

  return 'unknown';
}

/** Returns true if venue is kosher-certified (for "כשר בלבד" filter) */
export function isKosherTagged(tags: Record<string, string>, name?: string): boolean {
  return getKosherStatus(tags, name) === 'yes';
}


export interface VenueLinks {
  website?: string;
  instagram?: string;
  phone?: string;
  wazeUrl: string;
  googleMapsUrl: string;
  bookingUrl?: string;
  priceRange?: string;
}

export interface OpeningStatus {
  isOpen: boolean | null;
  label: string;
  nextChange?: string;
}

const DAY_TOKENS = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'];

function timeToMinutes(value: string): number | null {
  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m) || h > 24 || m > 59) return null;
  return h * 60 + m;
}

function dayTokenMatches(expr: string | undefined, targetDay: number): boolean {
  if (!expr) return true;
  const targetToken = DAY_TOKENS[targetDay];

  return expr.split(',').some((part) => {
    const trimmed = part.trim().toLowerCase();
    if (!trimmed) return false;

    const range = trimmed.match(/^(su|mo|tu|we|th|fr|sa)-(su|mo|tu|we|th|fr|sa)$/);
    if (range) {
      const start = DAY_TOKENS.indexOf(range[1]);
      const end = DAY_TOKENS.indexOf(range[2]);
      if (start <= end) return targetDay >= start && targetDay <= end;
      return targetDay >= start || targetDay <= end;
    }

    return trimmed === targetToken;
  });
}

export function isOpenAt(openingHours: string | undefined, date: Date): boolean | null {
  if (!openingHours) return null;

  const normalized = openingHours.trim().toLowerCase();
  if (!normalized) return null;
  if (normalized === '24/7') return true;
  if (normalized === 'closed') return false;

  const targetDay = date.getDay();
  const previousDay = (targetDay + 6) % 7;
  const targetMinutes = date.getHours() * 60 + date.getMinutes();
  let parsedAnyRule = false;

  for (const rawRule of openingHours.split(';')) {
    const rule = rawRule.trim().toLowerCase();
    if (!rule) continue;

    const match = rule.match(/^(?:(su|mo|tu|we|th|fr|sa(?:-(?:su|mo|tu|we|th|fr|sa))?(?:\s*,\s*(?:su|mo|tu|we|th|fr|sa)(?:-(?:su|mo|tu|we|th|fr|sa))?)*)\s+)?(\d{1,2}:\d{2})-(\d{1,2}:\d{2})$/);
    if (!match) continue;

    parsedAnyRule = true;
    const dayExpr = match[1];
    const openMin = timeToMinutes(match[2]);
    const closeMin = timeToMinutes(match[3]);
    if (openMin === null || closeMin === null) continue;

    const overnight = closeMin <= openMin;
    const matchesToday = dayTokenMatches(dayExpr, targetDay);
    const matchesPreviousOvernight = overnight && targetMinutes < closeMin && dayTokenMatches(dayExpr, previousDay);

    if (!matchesToday && !matchesPreviousOvernight) continue;

    if (overnight) {
      if (targetMinutes >= openMin || targetMinutes < closeMin) return true;
    } else if (targetMinutes >= openMin && targetMinutes < closeMin) {
      return true;
    }
  }

  return parsedAnyRule ? false : null;
}

function extractPriceRange(tags: Record<string, string>): string | undefined {
  const raw = tags['price_range'] || tags['pricing'] || tags['fee:price'] || '';
  if (raw) return raw;
  const starsRaw = tags['stars'];
  if (starsRaw) {
    const count = parseInt(starsRaw, 10);
    if (!Number.isNaN(count) && count > 0) return '⭐'.repeat(Math.min(5, count));
  }
  return undefined;
}

export function extractVenueLinks(
  tags: Record<string, string>,
  name: string,
  address: string,
  lat?: number,
  lng?: number
): VenueLinks {
  const website =
    tags.website ||
    tags['contact:website'] ||
    tags['contact:url'] ||
    tags.url ||
    tags['booking'] ||
    undefined;

  const instagram =
    tags['contact:instagram'] ||
    tags['instagram'] ||
    undefined;

  const phone =
    tags.phone ||
    tags['contact:phone'] ||
    tags['contact:mobile'] ||
    undefined;

  const wazeUrl = lat && lng
    ? `https://waze.com/ul?ll=${lat},${lng}&navigate=yes&zoom=17`
    : `https://waze.com/ul?q=${encodeURIComponent(address || name)}&navigate=yes`;

  const googleMapsUrl = lat && lng
    ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || name)}`;

  const bookingUrl =
    tags.booking ||
    tags['reservation'] ||
    tags['contact:reservation'] ||
    undefined;

  const priceRange = extractPriceRange(tags);

  return { website, instagram, phone, wazeUrl, googleMapsUrl, bookingUrl, priceRange };
}

export function getVenueDescription(activity: Activity): { short: string; long: string } {
  const tags = activity.tags ?? {};
  const type = activity.type;
  const name = activity.name;

  const descHe = tags['description:he'] || tags['note:he'] || '';
  const cuisineHe = CUISINE_LABEL_MAP[(tags['cuisine'] || '').toLowerCase()] || '';

  // Detect if it's a winery/wine venue
  const isWinery = tags['craft'] === 'winery' || tags['amenity'] === 'winery' ||
                   tags['tourism'] === 'wine_cellar' || tags['shop'] === 'wine';
  const isCoffeCart = tags['amenity'] === 'food_cart' || tags['amenity'] === 'coffee_shop';

  const shortByType: Record<string, string> = {
    restaurant: cuisineHe ? `מסעדה עם מנות ${cuisineHe}` : 'מסעדה מומלצת',
    cafe: isCoffeCart ? 'עגלת קפה אותנטית' : 'בית קפה נעים',
    bar: isWinery ? 'יקב עם יינות מקומיים' : 'בר עם אווירה ייחודית',
    park: 'פארק ציבורי נהדר לטיול', garden: 'גינה ציבורית נהדרת לטיול',
    beach: 'חוף ים', museum: 'מוזיאון מרתק', gallery: 'גלריה לאמנות',
    attraction: 'אטרקציה מומלצת', market: 'שוק עם מגוון טעמים',
    viewpoint: 'נקודת תצפית עם נוף מרהיב', promenade: 'טיילת מהנה לסיבוב',
    nature: 'אתר טבע נפלא', walk: 'מסלול הליכה נעים', cinema: 'בית קולנוע',
    nightclub: 'מועדון לילה', dessert: 'מקום מיוחד לקינוחים',
    ice_cream: 'גלידרייה מעולה', bakery: 'מאפייה טרייה', shop: 'חנות שווה ביקור',
    playground: 'גן שעשועים', sports: 'מתקן ספורט',
  };

  const short = descHe || shortByType[type] || name;

  const longByType: Record<string, string> = {
    restaurant: `${name} ${cuisineHe ? `מגישה מנות ${cuisineHe} מעולות.` : 'מציעה חוויית סעודה מיוחדת.'} מקום אידאלי לדייט אינטימי.`,
    cafe: isCoffeCart
      ? `${name} — עגלת קפה אותנטית עם קפה טרי ואווירה יומיומית. חווייה מקומית אמיתית.`
      : `${name} הוא בית קפה אווירתי עם קפה מיוחד ומאפים טריים. מושלם לשעת פנאי נעימה.`,
    bar: isWinery
      ? `${name} — יקב בוטיק עם יינות מקומיים מהאזור. טעימות, סיפורים על הכרם וחוויית יין בלתי נשכחת.`
      : `${name} - בר עם אווירה ייחודית, קוקטיילים יצירתיים ומוזיקה טובה. בחירה מצוינת לצאת.`,
    park: `${name} הוא פארק ירוק ומרווח, מושלם לטיול רגוע ביחד. מקום נהדר לבלות זמן איכות.`,
    garden: `${name} - גינה יפה ורגועה עם צמחייה עשירה. מתאים לטיול אחה"צ נוח.`,
    beach: `${name} - חוף ים עם חול זהב ומים צלולים. מושלם לשקיעה רומנטית ביחד.`,
    museum: `${name} מציע תערוכות מרתקות ועשייה תרבותית מעניינת. חווייה מועשרת לזוגות סקרנים.`,
    gallery: `${name} - גלריה לאמנות עם תערוכות מגוונות. מקום להתרשם ולהתעורר.`,
    attraction: `${name} - אטרקציה פופולרית ומומלצת לביקור. מקום ייחודי שלא כדאי לפספס.`,
    viewpoint: `${name} - נקודת תצפית עם פנורמה מרהיבה. נוף עוצר נשימה שמושלם לתמונה ביחד.`,
    promenade: `${name} - טיילת ציבורית עם אווירה נעימה. מקום מושלם לסיבוב ערב.`,
    nature: `${name} - אתר טבע עם נוף מדהים. חווייה מרעננת הרחק מהעיר.`,
    market: `${name} - שוק עם מבחר גדול של טעמים, ריחות ואטמוספרה. חווייה חושנית ייחודית.`,
    nightclub: `${name} - מועדון לילה עם מוזיקה חיה ואווירת מסיבה. מושלם לרקוד כל הלילה.`,
    dessert: `${name} - קינוחים ומתוקים עם טעמים מיוחדים. הסוף המושלם לכל דייט.`,
    ice_cream: `${name} - גלידה עם טעמים מגוונים וחדשניים. קינוח קליל ומהנה.`,
    bakery: `${name} - מאפייה עם לחמים ומאפים טריים. ריח של אפייה טרייה שאי אפשר לעמוד בפניו.`,
    cinema: `${name} - בית קולנוע עם מגוון סרטים. ערב קולנוע מושלם.`,
    shop: `${name} - חנות עם מגוון פריטים מעניינים. קניות ביחד - תמיד כיף!`,
    walk: `${name} - מסלול הליכה נעים. לחקור את האזור ביחד.`,
    playground: `${name} - גן שעשועים. כיפי ומהנה!`,
    sports: `${name} - מתקן ספורט. לפרק אנרגיה ביחד.`,
  };

  const long = descHe || longByType[type] || `${name} - ${short}`;
  return { short, long };
}

// Simple opening hours parser (handles most common OSM patterns)
export function parseOpeningHours(oh: string | undefined): OpeningStatus {
  if (!oh) return { isOpen: null, label: '' };

  const ohLower = oh.toLowerCase().trim();

  if (ohLower === '24/7') return { isOpen: true, label: '24/7' };
  if (ohLower === 'closed') return { isOpen: false, label: 'סגור' };

  try {
    const now = new Date();
    const dayNames = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'];
    const currentDay = dayNames[now.getDay()];
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const rules = oh.split(';').map((r) => r.trim());

    for (const rule of rules) {
      const match = rule.match(
        /^(mo|tu|we|th|fr|sa|su)(?:-(mo|tu|we|th|fr|sa|su))?(?:,\s*(mo|tu|we|th|fr|sa|su)(?:-(mo|tu|we|th|fr|sa|su))?)?\s+(\d{2}:\d{2})-(\d{2}:\d{2})$/i
      );
      if (!match) continue;

      const dayStart = match[1].toLowerCase();
      const dayEnd = (match[2] || match[1]).toLowerCase();
      const openTime = match[5];
      const closeTime = match[6];

      const startIdx = dayNames.indexOf(dayStart);
      const endIdx = dayNames.indexOf(dayEnd);
      const curIdx = dayNames.indexOf(currentDay);

      let inDayRange = false;
      if (startIdx <= endIdx) {
        inDayRange = curIdx >= startIdx && curIdx <= endIdx;
      } else {
        inDayRange = curIdx >= startIdx || curIdx <= endIdx;
      }

      if (inDayRange) {
        const [oh2, om] = openTime.split(':').map(Number);
        const [ch2, cm] = closeTime.split(':').map(Number);
        const openMin = oh2 * 60 + om;
        const closeMin = ch2 * 60 + cm;

        const isOpen = currentMinutes >= openMin && currentMinutes < closeMin;
        return {
          isOpen,
          label: isOpen ? `פתוח עד ${closeTime}` : `נפתח ב-${openTime}`,
        };
      }
    }

    return { isOpen: null, label: '' };
  } catch {
    return { isOpen: null, label: '' };
  }
}

// Format phone for display and tel: link
export function formatPhone(phone: string | undefined): string {
  if (!phone) return '';
  return phone.replace(/^\+972/, '0').replace(/\s+/g, '-');
}
