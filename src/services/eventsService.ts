// Events Service — fetches Israeli events from Ticketmaster API with local fallback

export interface IsraeliEvent {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  icon: string;
  date: Date;
  venue?: string;
  city?: string;
  price?: string;
  url?: string;
  source: 'ticketmaster' | 'local';
  imageUrl?: string;
}

// ─── Category → Unsplash image map ────────────────────────────────────────────

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  מוזיקה: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800&q=80&auto=format&fit=crop',
  אוכל:   'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80&auto=format&fit=crop',
  בחוץ:   'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80&auto=format&fit=crop',
  לילה:   'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=80&auto=format&fit=crop',
  תרבות:  'https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=800&q=80&auto=format&fit=crop',
  קולנוע: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80&auto=format&fit=crop',
  שוק:    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format&fit=crop',
};

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80&auto=format&fit=crop';

function getCategoryImage(category: string): string {
  return CATEGORY_IMAGE_MAP[category] ?? DEFAULT_IMAGE;
}

// ─── localStorage cache (8h = 28800000ms) ─────────────────────────────────────

const CACHE_KEY = 'events-cache';
const CACHE_TTL = 28800000; // 8 hours in ms

interface EventsCache {
  events: Array<Omit<IsraeliEvent, 'date'> & { date: string }>;
  ts: number;
}

function readCache(): IsraeliEvent[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed: EventsCache = JSON.parse(raw);
    if (Date.now() - parsed.ts > CACHE_TTL) return null;
    return parsed.events.map((e) => ({ ...e, date: new Date(e.date) }));
  } catch {
    return null;
  }
}

function writeCache(events: IsraeliEvent[]): void {
  try {
    const payload: EventsCache = {
      events: events.map((e) => ({ ...e, date: e.date.toISOString() })),
      ts: Date.now(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // storage full or unavailable — ignore
  }
}

// ─── Local event definitions ───────────────────────────────────────────────────

interface LocalEventDef {
  type: string;
  title: string;
  subtitle: string;
  icon: string;
  days: number[]; // 0=Sunday ... 6=Saturday
  timeStart: number;
  timeEnd: number;
  category: string;
  months?: number[]; // 1-based
}

const LOCAL_EVENT_DEFS: LocalEventDef[] = [
  // Cinema cheap day — Tuesday
  {
    type: 'deal',
    title: 'יום סרט זול',
    subtitle: 'ב-YES Planet, Cinema City ועוד — ₪29 כניסה',
    icon: '🎬',
    days: [2],
    timeStart: 0,
    timeEnd: 24,
    category: 'קולנוע',
  },
  // Friday Shabbat markets
  {
    type: 'market',
    title: 'שוק שישי',
    subtitle: 'שוקי ורנדי/פשפשים פתוחים — בדוק מה קרוב אלייך',
    icon: '🛍️',
    days: [5],
    timeStart: 8,
    timeEnd: 15,
    category: 'שוק',
  },
  // Weekend live music
  {
    type: 'nightlife',
    title: 'מוזיקה חיה',
    subtitle: 'בתי קפה ובמות רבות בתל אביב, ירושלים וחיפה',
    icon: '🎵',
    days: [4, 5, 6],
    timeStart: 20,
    timeEnd: 24,
    category: 'מוזיקה',
  },
  // Summer beach parties
  {
    type: 'seasonal',
    title: 'מסיבות חוף',
    subtitle: 'אירועים על קו החוף — כולל DJ ומזון',
    icon: '🌊',
    months: [6, 7, 8],
    days: [5, 6],
    timeStart: 17,
    timeEnd: 24,
    category: 'בחוץ',
  },
  // Hanukkah
  {
    type: 'holiday',
    title: 'אירועי חנוכה',
    subtitle: 'מדורות, סופגניות וחגיגות ברחבי הארץ',
    icon: '🕎',
    months: [12],
    days: [0, 1, 2, 3, 4, 5, 6],
    timeStart: 0,
    timeEnd: 24,
    category: 'חג',
  },
  // Tel Aviv nightlife Thursday/Friday
  {
    type: 'nightlife',
    title: 'Tel Aviv Night',
    subtitle: 'בסוף שבוע — מרכז תל אביב פתוח עד אור בוקר',
    icon: '🌃',
    days: [4, 5],
    timeStart: 21,
    timeEnd: 24,
    category: 'לילה',
  },
  // Weekend food festivals
  {
    type: 'activity',
    title: 'פסטיבל אוכל',
    subtitle: 'שווקי אוכל ואירועי שף — בדוק את לוח האירועים המקומי',
    icon: '🍽️',
    days: [5, 6],
    timeStart: 10,
    timeEnd: 18,
    category: 'אוכל',
  },
  // Saturday family activities
  {
    type: 'activity',
    title: 'יום שבת משפחתי',
    subtitle: 'גנים, מוזיאונים ואטרקציות פתוחות לכל המשפחה',
    icon: '🎪',
    days: [6],
    timeStart: 9,
    timeEnd: 17,
    category: 'משפחה',
  },
  // Comedy shows weekends
  {
    type: 'entertainment',
    title: 'סטנדאפ ועזבו אותנו',
    subtitle: 'מופעי קומדיה בכל הארץ — בדוק לפלאפון ותל אביב',
    icon: '🎤',
    days: [3, 4, 5],
    timeStart: 20,
    timeEnd: 24,
    category: 'בידור',
  },
  // Outdoor hiking weekends
  {
    type: 'outdoor',
    title: 'טיולים ובילוי בטבע',
    subtitle: 'מסלולי טיול מודרכים ברחבי הנגב, גליל וכרמל',
    icon: '🥾',
    days: [5, 6],
    timeStart: 6,
    timeEnd: 16,
    category: 'טבע',
  },
  // Farmer markets Sunday
  {
    type: 'market',
    title: "שוק אורגני יום א'",
    subtitle: 'שווקי חקלאים עם פירות, ירקות ומוצרים טבעיים',
    icon: '🥦',
    days: [0],
    timeStart: 8,
    timeEnd: 14,
    category: 'שוק',
  },
  // Rooftop events summer evenings
  {
    type: 'seasonal',
    title: 'אירועי גג',
    subtitle: 'בר גג ואירועים מסביב לגגות תל אביב וירושלים',
    icon: '🌆',
    months: [5, 6, 7, 8, 9],
    days: [3, 4, 5, 6],
    timeStart: 19,
    timeEnd: 24,
    category: 'לילה',
  },
  // Art exhibitions Thursdays
  {
    type: 'culture',
    title: 'לילות מוזיאון',
    subtitle: 'פתיחות מוזיאונים לילה אחד בשבוע — כניסה חופשית לפעמים',
    icon: '🎨',
    days: [4],
    timeStart: 17,
    timeEnd: 22,
    category: 'תרבות',
  },
];

function buildLocalEventDate(date: Date): Date {
  const d = new Date(date);
  d.setHours(20, 0, 0, 0);
  return d;
}

export function getLocalEvents(date: Date): IsraeliEvent[] {
  const dayOfWeek = date.getDay(); // 0=Sun
  const hour = date.getHours();
  const month = date.getMonth() + 1; // 1-based

  const matched = LOCAL_EVENT_DEFS.filter((def) => {
    const dayMatch = def.days.includes(dayOfWeek);
    if (!dayMatch) return false;
    const monthMatch = !def.months || def.months.includes(month);
    if (!monthMatch) return false;
    const timeMatch = hour >= def.timeStart || def.timeEnd === 24;
    return timeMatch;
  });

  // Always return at least 4 events — if filtered is too short, add all regardless of time
  let results = matched;
  if (results.length < 4) {
    const extras = LOCAL_EVENT_DEFS.filter(
      (def) => !results.includes(def) && def.days.includes(dayOfWeek)
    );
    results = [...results, ...extras];
  }
  if (results.length < 4) {
    const fallback = LOCAL_EVENT_DEFS.filter((def) => !results.includes(def));
    results = [...results, ...fallback];
  }

  return results.slice(0, 8).map((def, idx) => ({
    id: `local-${def.type}-${idx}`,
    title: def.title,
    subtitle: def.subtitle,
    category: def.category,
    icon: def.icon,
    date: buildLocalEventDate(date),
    source: 'local' as const,
    imageUrl: getCategoryImage(def.category),
  }));
}

export async function fetchEvents(date: Date): Promise<IsraeliEvent[]> {
  // Check cache first
  const cached = readCache();
  if (cached) return cached.slice(0, 15);

  const apiKey =
    (import.meta as unknown as { env: Record<string, string> }).env
      ?.VITE_TICKETMASTER_KEY ?? '';

  const localEvents = getLocalEvents(date);

  if (!apiKey) {
    const result = localEvents.slice(0, 15);
    writeCache(result);
    return result;
  }

  try {
    const startStr =
      date.toISOString().split('T')[0] + 'T00:00:00Z';
    const endDate = new Date(date.getTime() + 7 * 24 * 60 * 60 * 1000);
    const endStr =
      endDate.toISOString().split('T')[0] + 'T23:59:59Z';

    const url =
      `https://app.ticketmaster.com/discovery/v2/events.json` +
      `?apikey=${apiKey}` +
      `&countryCode=IL` +
      `&size=20` +
      `&sort=date,asc` +
      `&startDateTime=${startStr}` +
      `&endDateTime=${endStr}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json() as Record<string, unknown>;
    const rawEvents = (
      (data._embedded as Record<string, unknown>)?.events ?? []
    ) as Record<string, unknown>[];

    const tmEvents: IsraeliEvent[] = rawEvents.map((ev) => {
      const classifications = ev.classifications as Record<string, unknown>[] | undefined;
      const embedded = ev._embedded as Record<string, unknown> | undefined;
      const venues = embedded?.venues as Record<string, unknown>[] | undefined;
      const firstVenue = venues?.[0];
      const city = (firstVenue?.city as Record<string, unknown> | undefined)?.name as string | undefined;
      const dates = ev.dates as Record<string, unknown> | undefined;
      const dateStart = dates?.start as Record<string, unknown> | undefined;
      const priceRanges = ev.priceRanges as Record<string, unknown>[] | undefined;
      const minPrice = priceRanges?.[0]?.min as number | undefined;
      const category =
        (classifications?.[0]?.genre as Record<string, unknown> | undefined)?.name as string ?? 'כללי';

      return {
        id: ev.id as string,
        title: ev.name as string,
        subtitle:
          (classifications?.[0]?.segment as Record<string, unknown> | undefined)?.name as string ?? '',
        category,
        icon: '🎟️',
        date: new Date(
          (dateStart?.dateTime as string | undefined) ?? Date.now()
        ),
        venue: firstVenue?.name as string | undefined,
        city,
        price:
          priceRanges?.[0] && minPrice != null
            ? `₪${Math.round(minPrice)}+`
            : undefined,
        url: ev.url as string | undefined,
        source: 'ticketmaster' as const,
        imageUrl: getCategoryImage(category),
      };
    });

    const result = [...tmEvents, ...localEvents].slice(0, 15);
    writeCache(result);
    return result;
  } catch (e) {
    console.warn('[EventsService] Ticketmaster failed:', e);
    const result = localEvents.slice(0, 15);
    writeCache(result);
    return result;
  }
}
