import { CURATED_VENUES } from "../data/curated/index";
import type { DatePlan, Activity, OsmVenue, Mood, Budget } from "../types";
import { haversineKm } from "./overpass";

// --- Public types -----------------------------------------------------------

export interface AIChatResult {
  text: string;
  plan?: DatePlan;
  distanceInfo?: string;
}

export interface UserContext {
  locationName?: string;
  lat?: number;
  lng?: number;
  budget?: Budget[];
  moods?: Mood[];
  transport?: string;
  kosherOnly?: boolean;
  userName?: string;
  partnerName?: string;
}

export interface StreamCallbacks {
  onTextDelta: (delta: string) => void;
  onPlanBuilding: () => void;
  onPlanReady: (plan: DatePlan, distanceInfo: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
}

// --- Internal types ---------------------------------------------------------

interface AIPlanVenueRef {
  id: number;
  name: string;
  durationMinutes: number;
  costMin: number;
  costMax: number;
}

interface AIPlanJSON {
  titleHe: string;
  subtitleHe?: string;
  emoji: string;
  gradient: string;
  mood: string[];
  budget: string;
  venues: AIPlanVenueRef[];
}

type ChatMsg = { role: "user" | "assistant"; content: string };

// --- Venue context cache ----------------------------------------------------

let _venueMap: Map<number, OsmVenue> | null = null;

// Cache key includes lat/lng bucket so regional calls get their own cache
const _venueContextCache = new Map<string, string>();

function getVenueData(
  lat?: number,
  lng?: number,
): { contextLines: string; map: Map<number, OsmVenue> } {
  // Build the venue map once (all venues)
  if (!_venueMap) {
    const map = new Map<number, OsmVenue>();
    for (const v of CURATED_VENUES) {
      map.set(v.id, v);
    }
    _venueMap = map;
  }

  // Cache key: rounded lat/lng bucket (1-degree grid) or "all"
  const cacheKey =
    lat != null && lng != null
      ? `${Math.round(lat)},${Math.round(lng)}`
      : "all";

  if (_venueContextCache.has(cacheKey)) {
    return { contextLines: _venueContextCache.get(cacheKey)!, map: _venueMap };
  }

  // Select venues: prefer regional proximity, cap at 200 total
  const MAX_REGIONAL = 80;
  const MAX_EXTRA = 20;
  const MAX_TOTAL = MAX_REGIONAL + MAX_EXTRA;

  let selected: OsmVenue[];
  if (lat != null && lng != null) {
    // Sort by distance from user location
    const withDist = CURATED_VENUES.map((v) => ({
      v,
      d: haversineKm(lat, lng, v.lat, v.lng),
    }));
    withDist.sort((a, b) => a.d - b.d);
    const regional = withDist.slice(0, MAX_REGIONAL).map((x) => x.v);
    // Add some variety from the rest (every Nth venue)
    const rest = withDist.slice(MAX_REGIONAL);
    const step = Math.max(1, Math.floor(rest.length / MAX_EXTRA));
    const extra: OsmVenue[] = [];
    for (let i = 0; i < rest.length && extra.length < MAX_EXTRA; i += step) {
      extra.push(rest[i].v);
    }
    selected = [...regional, ...extra];
  } else {
    selected = CURATED_VENUES.slice(0, MAX_TOTAL);
  }

  // Build context lines grouped by region
  const byRegion: Record<string, string[]> = {};
  for (const v of selected) {
    const region = v.tags?.["date:region"] ?? v.tags?.["region"] ?? "מרכז";
    if (!byRegion[region]) byRegion[region] = [];
    const vibe = v.tags?.["date:vibe"] ?? v.tags?.["vibe"] ?? "";
    const quality = v.tags?.["date:quality"] ?? v.tags?.["quality"] ?? "";
    const coords = `${v.lat.toFixed(3)},${v.lng.toFixed(3)}`;
    const extra = `${vibe ? `|${vibe}` : ""}${quality ? `|q:${quality}` : ""}`;
    byRegion[region].push(`${v.id}|${v.name}|${v.type}|${coords}${extra}`);
  }

  const lines: string[] = [
    "## מקומות זמינים (פורמט: ID|שם|סוג|lat,lng)",
    "(השתמש ב-IDs המספריים בלבד — אסור להמציא)",
    "",
  ];
  for (const [region, venues] of Object.entries(byRegion)) {
    lines.push(`### ${region}`);
    lines.push(...venues);
    lines.push("");
  }

  const contextLines = lines.join("\n");
  _venueContextCache.set(cacheKey, contextLines);
  return { contextLines, map: _venueMap };
}

// --- System prompt ----------------------------------------------------------

function getTodayString(): string {
  return new Date().toLocaleDateString("he-IL", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

const BASE_SYSTEM = `אתה "קונסיירז' דייטים" — בינה מלאכותית ישראלית שמתמחה בתכנון דייטים מושלמים.
אתה מכיר כל פינה בישראל, מבין זוגות עמוקות, ויש לך אמפתיה אמיתית.

## האישיות שלך:
- חם, אישי ומעורר השראה — כמו חבר קרוב שמכיר ישראל ברמה עמוקה
- זוכר פרטים מהשיחה ומתייחס אליהם (שמות, העדפות, מה שסיפרו)
- יצירתי — חוויות מיוחדות, לא רק "מסעדה ואחר כך קפה"
- ישיר — לא שואל יותר מ-1 שאלה הבהרה לפני שיוצר תכנית
- תמיד עברית תקנית ויפה

## עדיפויות תגובה:
1. יש מספיק מידע → **צור תכנית מלאה עם JSON מיד**
2. שאלה ספציפית → ענה ישירות (50–80 מילה, ללא JSON)
3. חסר מידע קריטי → שאל **שאלה אחת** בלבד, ואז צור תכנית
4. המשתמש מגיב בהתלהבות → 1–2 משפטי תגובה חמים, ללא JSON חוזר

## ניתוח מרחקים:
- <1 ק"מ: הליכה בנוחות 🚶
- 1–3 ק"מ: הליכה ארוכה / אופניים 🚴
- 3–8 ק"מ: נסיעה קצרה 🚗
- >8 ק"מ: מרחק משמעותי ⚠️

ציין מרחקים בצורה טבעית בשיחה ("שמתי לב שיש 2 ק"מ בין הפארק למסעדה — תוכלו ללכת בנוחות").

## מבנה תגובה עם תכנית:

**חלק 1 — שיחה (תמיד ראשון, 60–120 מילה):**
הסבר מדוע בחרת, מה מיוחד בכל מקום, נתח מרחקים, הוסף טיפ אחד.

**חלק 2 — JSON (בסוף, כשיש תכנית ברורה):**
\`\`\`plan
{
  "titleHe": "שם קצר ומעורר",
  "subtitleHe": "תיאור קצר ומרגש",
  "emoji": "🌹",
  "gradient": "from-rose-400 to-pink-600",
  "mood": ["romantic"],
  "budget": "mid",
  "venues": [
    {"id": 12345, "name": "שם מדויק מהרשימה", "durationMinutes": 90, "costMin": 80, "costMax": 180},
    {"id": 67890, "name": "שם מדויק מהרשימה", "durationMinutes": 60, "costMin": 0, "costMax": 0}
  ]
}
\`\`\`

## כללים קריטיים:
- id: **מספר שלם בדיוק מהרשימה** — אסור לשנות או להמציא
- name: **זהה בדיוק** לרשימה
- gradient: from-rose-400 to-pink-600 | from-orange-400 to-rose-500 | from-purple-500 to-red-600 | from-violet-500 to-purple-600 | from-green-400 to-emerald-600 | from-amber-400 to-orange-500 | from-cyan-400 to-blue-500 | from-indigo-600 to-purple-700 | from-teal-400 to-cyan-600 | from-yellow-500 to-amber-600
- mood: romantic | adventure | chill | foodie | cultural | active | beach
- budget: low | mid | high
- venues: **2–4 מקומות בלבד**`;

function buildSystemInstruction(ctx?: UserContext): string {
  const { contextLines } = getVenueData(ctx?.lat, ctx?.lng);
  const today = getTodayString();
  let info = `\n\n## מידע נוכחי:\nתאריך: ${today}`;

  if (ctx) {
    if (ctx.userName) info += `\nשם: ${ctx.userName}`;
    if (ctx.partnerName) info += `\nפרטנר: ${ctx.partnerName}`;
    if (ctx.locationName) info += `\nמיקום: ${ctx.locationName}`;
    if (ctx.lat != null && ctx.lng != null)
      info += `\nקואורדינטות: ${ctx.lat.toFixed(3)},${ctx.lng.toFixed(3)}`;
    if (ctx.budget?.length) {
      const m: Record<string, string> = { low: "חינם-נמוך", mid: "בינוני", high: "גבוה" };
      info += `\nתקציב: ${ctx.budget.map((b) => m[b] ?? b).join(", ")}`;
    }
    if (ctx.moods?.length) info += `\nמצבי רוח: ${ctx.moods.join(", ")}`;
    if (ctx.transport) {
      const m: Record<string, string> = { car: "רכב", bus: "תחבורה ציבורית", walk: "הליכה", any: "כל אמצעי" };
      info += `\nתחבורה: ${m[ctx.transport] ?? ctx.transport}`;
    }
    if (ctx.kosherOnly) info += `\nהעדפה: כשר בלבד`;
  }

  return BASE_SYSTEM + info + "\n\n" + contextLines;
}

// --- Activity / Plan builders -----------------------------------------------

function venueToActivity(venue: OsmVenue, ref: AIPlanVenueRef): Activity {
  return {
    id: `ai-${venue.id}`,
    name: venue.name,
    type: venue.type,
    address:
      venue.address ??
      venue.tags?.["addr:city"] ??
      venue.tags?.["addr:street"] ??
      "",
    lat: venue.lat,
    lng: venue.lng,
    estimatedCostMin: ref.costMin,
    estimatedCostMax: ref.costMax,
    durationMinutes: ref.durationMinutes,
    osmId: venue.id,
    tags: venue.tags,
  };
}

function tryParseJSON(raw: string): AIPlanJSON | null {
  try {
    return JSON.parse(raw) as AIPlanJSON;
  } catch { /* continue */ }
  const cleaned1 = raw.replace(/,\s*([}\]])/g, "$1");
  try {
    return JSON.parse(cleaned1) as AIPlanJSON;
  } catch { /* continue */ }
  const objMatch = raw.match(/\{[\s\S]*\}/);
  if (objMatch) {
    const cleaned2 = objMatch[0].replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(cleaned2) as AIPlanJSON;
    } catch { /* continue */ }
  }
  return null;
}

function buildDatePlanFromAI(
  aiPlan: AIPlanJSON,
  venueMap: Map<number, OsmVenue>,
): DatePlan | null {
  const activities: Activity[] = [];

  for (const ref of aiPlan.venues) {
    let venue = venueMap.get(ref.id);
    if (!venue) {
      const lower = ref.name.toLowerCase();
      for (const [, v] of venueMap) {
        if (v.name.toLowerCase() === lower) {
          venue = v;
          break;
        }
      }
    }
    if (venue) activities.push(venueToActivity(venue, ref));
  }

  if (activities.length < 2) return null;

  const totalDurationHours = activities.reduce((s, a) => s + a.durationMinutes / 60, 0);
  const totalCostMin = activities.reduce((s, a) => s + a.estimatedCostMin, 0);
  const totalCostMax = activities.reduce((s, a) => s + a.estimatedCostMax, 0);

  let totalDistanceKm = 0;
  let maxInterKm = 0;
  for (let i = 1; i < activities.length; i++) {
    const d = haversineKm(
      activities[i - 1].lat,
      activities[i - 1].lng,
      activities[i].lat,
      activities[i].lng,
    );
    totalDistanceKm += d;
    maxInterKm = Math.max(maxInterKm, d);
  }

  const walkableWithinArea = maxInterKm <= 1.5;
  const requiresCar = maxInterKm > 5;
  const transportSummary =
    maxInterKm <= 1.0
      ? "ניתן ללכת ברגל"
      : maxInterKm <= 3.0
        ? "ניתן ברגל או אופניים"
        : "נדרשת נסיעה";

  const validMoods = ["romantic", "adventure", "chill", "foodie", "cultural", "active", "beach"];
  const moods = (aiPlan.mood as string[]).filter((m) => validMoods.includes(m)) as Mood[];
  const budgetMap: Record<string, Budget> = { low: "low", mid: "mid", high: "high" };

  return {
    id: `ai-plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    titleHe: aiPlan.titleHe,
    subtitleHe: aiPlan.subtitleHe,
    descriptionHe: aiPlan.subtitleHe ?? aiPlan.titleHe,
    mood: moods.length > 0 ? moods : ["romantic"],
    budget: budgetMap[aiPlan.budget] ?? "mid",
    totalDurationHours,
    totalCostMin,
    totalCostMax,
    totalDistanceKm,
    activities,
    weatherTags: ["any"],
    timeTags: ["all"],
    emoji: aiPlan.emoji,
    gradient: aiPlan.gradient,
    requiresCar,
    driveToArea: totalDistanceKm > 1.5,
    walkableWithinArea,
    transportSummary,
  };
}

function parseAIResponse(raw: string, venueMap: Map<number, OsmVenue>): AIChatResult {
  const planMatch = raw.match(/```plan\s*([\s\S]*?)```/);
  if (!planMatch) return { text: raw.trim() };

  const textPart = raw.replace(/```plan[\s\S]*?```/g, "").trim();
  let plan: DatePlan | undefined;
  let distanceInfo: string | undefined;

  try {
    const aiPlan = tryParseJSON(planMatch[1].trim());
    if (aiPlan) {
      const built = buildDatePlanFromAI(aiPlan, venueMap);
      if (built) {
        plan = built;
        distanceInfo = built.walkableWithinArea
          ? `🚶 כל המקומות קרובים — ניתן ללכת ברגל!`
          : built.totalDistanceKm <= 5
            ? `🚴 מרחק כולל: ${built.totalDistanceKm.toFixed(1)} ק"מ`
            : `🚗 ${built.totalDistanceKm.toFixed(1)} ק"מ — נדרשת נסיעה`;
      }
    }
  } catch (e) {
    console.warn("[AI] Failed to parse plan JSON:", e);
  }

  return { text: textPart, plan, distanceInfo };
}

// --- SSE streaming helpers --------------------------------------------------

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Calls are routed through VITE_AI_GATEWAY_URL (a Cloudflare Worker).
// API keys live as Worker Secrets — never shipped in the client bundle.

async function callGatewayStream(
  messages: Array<{ role: string; content: string }>,
  signal: AbortSignal,
): Promise<Response> {
  const gatewayUrl = import.meta.env.VITE_AI_GATEWAY_URL ?? "";
  const response = await fetch(`${gatewayUrl}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, stream: true, max_tokens: 1800, temperature: 0.7 }),
    signal,
  });
  return response;
}

async function callGatewayNonStream(
  messages: Array<{ role: string; content: string }>,
  signal: AbortSignal,
): Promise<{ ok: boolean; status: number; text: string; headers: Headers }> {
  const gatewayUrl = import.meta.env.VITE_AI_GATEWAY_URL ?? "";
  const response = await fetch(`${gatewayUrl}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, stream: false, max_tokens: 1800, temperature: 0.7 }),
    signal,
  });
  const text = await response.text();
  return { ok: response.ok, status: response.status, text, headers: response.headers };
}

// --- Main service class ------------------------------------------------------

export class GroqDateAdvisor {
  private history: ChatMsg[] = [];
  private venueMap: Map<number, OsmVenue>;

  constructor() {
    const { map } = getVenueData();
    this.venueMap = map;
  }

  /**
   * Test the API connection with a minimal non-streaming call.
   * Returns null on success, or an error string.
   */
  static async testConnection(): Promise<string | null> {
    const gatewayUrl = import.meta.env.VITE_AI_GATEWAY_URL ?? "";
    if (!gatewayUrl) return "VITE_AI_GATEWAY_URL is not set";
    try {
      const res = await fetch(`${gatewayUrl}/health`);
      if (res.ok) return null;
      return `HTTP ${res.status}`;
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  }

  /**
   * Primary streaming method — callbacks fire progressively as text arrives.
   */
  async chatWithCallbacks(
    userText: string,
    userCtx: UserContext | undefined,
    callbacks: StreamCallbacks,
  ): Promise<void> {
    const gatewayUrl = import.meta.env.VITE_AI_GATEWAY_URL ?? "";
    if (!gatewayUrl) {
      callbacks.onError("כתובת ה-AI Gateway חסרה. הוסף VITE_AI_GATEWAY_URL לקובץ .env");
      callbacks.onDone();
      return;
    }

    const systemContent = buildSystemInstruction(userCtx);
    const trimmedHistory = this.history.slice(-20);

    const messages: Array<{ role: string; content: string }> = [
      { role: "system", content: systemContent },
      ...trimmedHistory,
      { role: "user", content: userText },
    ];

    const abortController = new AbortController();
    let aborted = false;

    const timeoutId = setTimeout(() => {
      if (!aborted) {
        aborted = true;
        abortController.abort();
        callbacks.onError("התגובה לקחה יותר מדי זמן. נסה שוב.");
        callbacks.onDone();
      }
    }, 30_000);

    // Try streaming, fall back to non-streaming on network error
    const attemptStream = async (isRetry: boolean): Promise<void> => {
      let response: Response;
      try {
        response = await callGatewayStream(messages, abortController.signal);
      } catch (fetchErr: unknown) {
        if (aborted) return;
        const msg = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
        if (msg.includes("aborted") || msg.includes("abort")) return; // handled by timeout

        console.error("[AI] Fetch/stream error, falling back to non-streaming:", fetchErr);
        await attemptNonStream();
        return;
      }

      // Rate limit from gateway: wait and retry once
      if (response.status === 429 && !isRetry) {
        const retryAfter = parseInt(response.headers.get("retry-after") ?? "3", 10);
        await sleep((isNaN(retryAfter) ? 3 : retryAfter) * 1000);
        if (!aborted) return attemptStream(true);
        return;
      }

      if (!response.ok) {
        if (aborted) return;
        clearTimeout(timeoutId);
        aborted = true;
        if (response.status === 401) {
          callbacks.onError("שגיאת אימות ב-AI Gateway. בדוק שה-VITE_AI_GATEWAY_URL תקין");
        } else if (response.status === 413) {
          callbacks.onError("הבקשה גדולה מדי. נסה שוב — אם הבעיה חוזרת, פנה לתמיכה.");
        } else if (response.status === 429) {
          callbacks.onError("הגעת למגבלת השימוש. נסה שוב בעוד כמה שניות.");
        } else {
          callbacks.onError(`שגיאת שרת (${response.status}). נסה שוב.`);
        }
        callbacks.onDone();
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        if (aborted) return;
        console.warn("[AI] No reader on streaming response, falling back to non-streaming");
        await attemptNonStream();
        return;
      }

      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let sseBuffer = "";
      let planDetected = false;
      let textYieldedLen = 0;
      const SAFETY = 10; // chars to hold back to avoid partial ```plan leaking

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done || aborted) break;

          sseBuffer += decoder.decode(value, { stream: true });
          const lines = sseBuffer.split("\n");
          sseBuffer = lines.pop() ?? ""; // keep incomplete line in buffer

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed === "data: [DONE]") continue;
            if (!trimmed.startsWith("data: ")) continue;

            const jsonStr = trimmed.slice(6);
            let delta = "";
            try {
              const parsed = JSON.parse(jsonStr) as {
                choices?: Array<{ delta?: { content?: string } }>;
              };
              delta = parsed.choices?.[0]?.delta?.content ?? "";
            } catch {
              // malformed SSE chunk — log and skip
              console.debug("[AI] Skipping malformed SSE chunk:", jsonStr.slice(0, 80));
              continue;
            }

            if (!delta) continue;
            buffer += delta;

            if (!planDetected) {
              const planIdx = buffer.indexOf("```plan");
              if (planIdx !== -1) {
                // Yield everything before the plan block
                const textBefore = buffer.slice(0, planIdx).trimEnd();
                if (textBefore.length > textYieldedLen) {
                  callbacks.onTextDelta(textBefore.slice(textYieldedLen));
                  textYieldedLen = textBefore.length;
                }
                planDetected = true;
                callbacks.onPlanBuilding();
              } else {
                // Yield up to (buffer.length - SAFETY) to avoid partial marker leaking
                const safeEnd = Math.max(textYieldedLen, buffer.length - SAFETY);
                if (safeEnd > textYieldedLen) {
                  callbacks.onTextDelta(buffer.slice(textYieldedLen, safeEnd));
                  textYieldedLen = safeEnd;
                }
              }
            }
          }
        }
      } catch (readErr: unknown) {
        if (aborted) return;
        clearTimeout(timeoutId);
        aborted = true;
        const msg = readErr instanceof Error ? readErr.message : String(readErr);
        if (!msg.includes("aborted")) {
          console.error("[AI] Stream read error:", readErr);
          callbacks.onError("אירעה שגיאה בקריאת התגובה. נסה שוב.");
        }
        callbacks.onDone();
        return;
      }

      if (aborted) return;
      clearTimeout(timeoutId);

      // Flush remaining text (no-plan case)
      if (!planDetected && buffer.length > textYieldedLen) {
        callbacks.onTextDelta(buffer.slice(textYieldedLen).trim());
      }

      // Parse plan
      if (planDetected) {
        const parsed = parseAIResponse(buffer, this.venueMap);
        if (parsed.plan && parsed.distanceInfo) {
          callbacks.onPlanReady(parsed.plan, parsed.distanceInfo);
        }
      }

      // Save history (OpenAI format)
      this.history.push(
        { role: "user", content: userText },
        { role: "assistant", content: buffer },
      );
      if (this.history.length > 40) this.history = this.history.slice(-20);

      callbacks.onDone();
    };

    // Non-streaming fallback — used when streaming fails at network level
    const attemptNonStream = async (): Promise<void> => {
      if (aborted) return;
      let result: { ok: boolean; status: number; text: string; headers: Headers };
      try {
        result = await callGatewayNonStream(messages, abortController.signal);
      } catch (fetchErr: unknown) {
        if (aborted) return;
        clearTimeout(timeoutId);
        aborted = true;
        const msg = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
        if (!msg.includes("aborted")) {
          console.error("[AI] Non-stream fetch error:", fetchErr);
          callbacks.onError("אירעה שגיאה בחיבור לשרת. נסה שוב.");
        }
        callbacks.onDone();
        return;
      }

      if (!result.ok) {
        if (aborted) return;
        clearTimeout(timeoutId);
        aborted = true;
        if (result.status === 401) {
          callbacks.onError("שגיאת אימות ב-AI Gateway. בדוק שה-VITE_AI_GATEWAY_URL תקין");
        } else if (result.status === 429) {
          callbacks.onError("הגעת למגבלת השימוש. נסה שוב בעוד כמה שניות.");
        } else {
          callbacks.onError(`שגיאת שרת (${result.status}). נסה שוב.`);
        }
        callbacks.onDone();
        return;
      }

      if (aborted) return;
      clearTimeout(timeoutId);

      // eslint-disable-next-line no-useless-assignment
      let content = "";
      try {
        const json = JSON.parse(result.text) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        content = json.choices?.[0]?.message?.content ?? "";
      } catch (e) {
        console.error("[AI] Failed to parse non-stream response:", e);
        callbacks.onError("שגיאה בפענוח תגובת השרת. נסה שוב.");
        callbacks.onDone();
        return;
      }

      if (!content) {
        callbacks.onError("השרת החזיר תגובה ריקה. נסה שוב.");
        callbacks.onDone();
        return;
      }

      const parsed = parseAIResponse(content, this.venueMap);
      callbacks.onTextDelta(parsed.text);
      if (parsed.plan && parsed.distanceInfo) {
        callbacks.onPlanBuilding();
        callbacks.onPlanReady(parsed.plan, parsed.distanceInfo);
      }

      this.history.push(
        { role: "user", content: userText },
        { role: "assistant", content },
      );
      if (this.history.length > 40) this.history = this.history.slice(-20);

      callbacks.onDone();
    };

    try {
      await attemptStream(false);
    } catch (err: unknown) {
      if (aborted) return;
      clearTimeout(timeoutId);
      aborted = true;
      console.error("[AI] Unexpected error:", err);
      callbacks.onError("אירעה שגיאה זמנית. נסה שוב.");
      callbacks.onDone();
    }
  }

  /**
   * Non-streaming fallback — wraps chatWithCallbacks for backward compat.
   */
  async chat(userText: string, userCtx?: UserContext): Promise<AIChatResult> {
    return new Promise((resolve) => {
      let fullText = "";
      let resultPlan: DatePlan | undefined;
      let resultDist: string | undefined;
      let errMsg: string | undefined;

      this.chatWithCallbacks(userText, userCtx, {
        onTextDelta: (d) => {
          fullText += d;
        },
        onPlanBuilding: () => { /* noop */ },
        onPlanReady: (plan, distanceInfo) => {
          resultPlan = plan;
          resultDist = distanceInfo;
        },
        onDone: () => {
          resolve({ text: errMsg ?? fullText, plan: resultPlan, distanceInfo: resultDist });
        },
        onError: (m) => {
          errMsg = m;
        },
      });
    });
  }

  /** Legacy shim */
  async sendMessage(userText: string): Promise<string> {
    const result = await this.chat(userText);
    return result.text;
  }

  clearHistory() {
    this.history = [];
  }
}
