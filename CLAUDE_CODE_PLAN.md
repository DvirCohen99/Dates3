# תוכנית הנדסית ל-Claude Code — DateNight Israel

> **מסמך זה נכתב עבור Claude Code.** הוא מפרט מדויק של מה לבנות, באיזה סדר, ולמה.
> כל משימה כוללת קבצים מדויקים, קריטריוני קבלה (acceptance criteria), ובדיקות.
> נכתב על בסיס אודיט מלא של הקוד הקיים (גרסת Dates3, 21,585 שורות).

---

## 0. הקשר אסטרטגי (קרא לפני שאתה מתחיל)

**המוצר:** אפליקציית תכנון דייטים לזוגות בישראל. עברית מלאה (RTL), client-side PWA + Android (Capacitor, `com.dateplanner.israel`). עיצוב "Midnight Glam".

**המטרה העסקית:** להפוך את זה לאפליקציית הדייטים הכי טובה בישראל — מוצר שמנכ"ל ירצה לרכוש. כלומר: יציבה, מאובטחת, מובדלת תחרותית, וללא חסמי השקה.

**אילוץ קריטי:** אפס תקציב כרגע. כל שירות חיצוני חייב להיות **free tier אמיתי** (לא trial credits). אין Google Play account עדיין ($25 חסרים).

**מה כבר עובד וטוב — אל תיגע אלא אם המשימה דורשת:**
- מנוע יצירת תוכניות client-side (Overpass/OSM + curated venues + `planGenerator.ts`).
- זיהוי כשרות חזק (`venueInfo.ts` — tags + regex עברי `כשר|למהדרין|בדצ|בד"ץ`).
- 42 ערים, 12 אזורים curated (כולל פריפריה, צפון, דרום, ירושלים, שומרון).
- AI concierge שמרכיב itineraries רב-שלביים (`groqService.ts`).
- loading/error/empty states אמיתיים ברוב המסכים. `FiltersScreen` מצוין (focus trap, aria).

---

## עדיפות 1 — חסם השקה קריטי: שכבת AI מאובטחת שלעולם לא נגמרת

### 1.1 הבעיה
`src/services/groqService.ts` קורא ישירות ל-`https://api.groq.com` עם `VITE_GROQ_KEY` ב-header (שורות ~389, 414, 451). **המפתח נכלל ב-bundle ונחשף לכל משתמש שיפתח DevTools.** ההערה בשורה 380 ("server-side proxy") שקרית — אין proxy. זה חוסם פרסום ציבורי ופותח דלת לחיובים/ניצול מכסה.

### 1.2 הפתרון הארכיטקטוני — Cloudflare Worker כ-AI Gateway
בנה Cloudflare Worker יחיד שמשמש כ-router מאובטח בין מספר ספקי LLM חינמיים. האפליקציה תקרא ל-URL **אחד** של ה-Worker; המפתחות חיים כ-Worker Secrets (לא ב-bundle, לא ב-git).

**מדוע Cloudflare Workers (החלטת ה-CTO):** free tier של 100K בקשות/יום ללא כרטיס אשראי, רץ על edge (latency נמוך בישראל), תומך streaming מצוין.

**ספקים נבחרים — רק free tier יציב, תואם-OpenAI לניתוב קל:**

| סדר | ספק | מודל מומלץ | מכסה חינמית | תפקיד |
|---|---|---|---|---|
| 1 | **Cerebras** | `llama-3.3-70b` | 14,400 req/day, מהיר מאוד | ראשי |
| 2 | **Groq** | `llama-3.3-70b-versatile` | 1,000 req/day (70B), 14,400 (8B) | משני (כבר מחובר) |
| 3 | **Google AI Studio** | `gemini-2.5-flash` | 250K tokens/min | איכות גבוהה / נפילה |
| 4 | **OpenRouter** | `:free` models | 50 req/day (1000 עם topup $10) | רשת ביטחון רחבה |

> אל תוסיף ספקים מעבר ל-4 האלה כרגע. כל ספק = חשבון לתחזק. trial-credit providers (Fireworks, Nebius וכו') נדחים — הם נגמרים תוך יום.

### 1.3 מבנה ה-Worker (קובץ חדש: `worker/src/index.ts`)

צור תיקייה `worker/` בשורש הפרויקט עם פרויקט Wrangler נפרד:

```
worker/
  ├── src/index.ts        # ה-router הראשי
  ├── src/providers.ts    # הגדרות ספקים + מיפוי request/response
  ├── wrangler.toml       # הגדרת Cloudflare
  └── package.json
```

**דרישות פונקציונליות ל-`index.ts`:**

1. **Endpoint יחיד** `POST /chat` שמקבל את אותו payload שה-frontend שולח היום (`{ messages, stream }`).
2. **CORS** — אפשר origin של ה-PWA + `capacitor://localhost` + `http://localhost:5173` (dev).
3. **Routing + Fallback chain:** נסה ספק 1. אם מחזיר `429` (rate limit), `401/403`, `5xx`, או timeout (>15s) — עבור אוטומטית לספק הבא. רשום בלוג איזה ספק ענה (header `X-AI-Provider` בתשובה).
4. **Streaming passthrough** — כש-`stream:true`, החזר את ה-SSE stream של הספק כמו שהוא (ה-frontend כבר יודע לפרסר SSE בפורמט OpenAI). נרמל פורמטים לא-OpenAI (Gemini) לפורמט OpenAI-compatible chunks.
5. **Secrets:** `CEREBRAS_KEY`, `GROQ_KEY`, `GOOGLE_AI_KEY`, `OPENROUTER_KEY` — דרך `wrangler secret put`, לעולם לא בקוד.
6. **Rate-limit הגנה עצמית:** ספירה בסיסית ב-Cloudflare KV או Durable Object למניעת abuse (אופציונלי לשלב ראשון, חובה לפני פרסום רחב).

**`providers.ts`** — לכל ספק: `baseUrl`, `model`, `transformRequest(openaiPayload)`, `transformResponseChunk(chunk)`. Cerebras/Groq/OpenRouter תואמי-OpenAI (transform = identity כמעט). Gemini דורש מיפוי מלא.

### 1.4 שינויים ב-Frontend (`src/services/groqService.ts`)

1. החלף את כל 4 הקריאות ל-`https://api.groq.com/...` בקריאה אחת ל-`import.meta.env.VITE_AI_GATEWAY_URL` (ה-Worker URL).
2. **מחק כל שימוש ב-`VITE_GROQ_KEY` מה-frontend.** הסר את ההערה השקרית בשורה 380.
3. שנה את שם הקובץ הלוגי (לא חובה לשנות שם קובץ) — אבל עדכן את `testConnection()` לקרוא ל-`/health` endpoint של ה-Worker.
4. עדכן `.env.example`: הסר `VITE_GROQ_KEY`, הוסף `VITE_AI_GATEWAY_URL=https://your-worker.workers.dev`.
5. שמור על אותו interface `StreamCallbacks` — אסור לשבור את `AIChatScreen.tsx`.

**קריטריוני קבלה לעדיפות 1:**
- [ ] `grep -r "api.groq.com" src/` מחזיר אפס תוצאות.
- [ ] `grep -r "VITE_GROQ_KEY" src/` מחזיר אפס תוצאות.
- [ ] בנייה (`npm run build`) עוברת, ה-bundle לא מכיל אף API key (בדוק `grep -r "gsk_\|AIza" dist/`).
- [ ] ה-chat עובד מקצה לקצה דרך ה-Worker עם streaming.
- [ ] כשמכסת ספק 1 נגמרת, fallback אוטומטי לספק 2 פועל (בדוק עם key לא תקין מכוון).

---

## עדיפות 2 — חסמי השקה: באגים מתים ונתונים שגויים

> אלה תיקונים קטנים אבל הם גורמים לאפליקציה להיראות שבורה. חובה לפני פרסום.

### 2.1 `src/screens/ProfileScreen.tsx`
- **באג נתונים (קריטי):** הפונקציה `shortVenueId` (שורות ~123-128) מחזירה "מקום אהוב" קבוע לכל id ארוך מ-8 תווים. כך כל מקום אהוב/לא-אהוב מציג אותה תווית. **תקן:** מצא את שם המקום האמיתי דרך ה-venue map (כמו ב-`groqService`) במקום label גנרי.
- **כפתור logout (שורה ~1135):** מציג toast "בקרוב" — או חבר אותו (איפוס state דרך `resetOnboarding` + ניקוי stores) או הסר אותו לחלוטין לפני פרסום.
- כפתורי header `back` + `more_vert` (שורות ~296, 305) הם `visibility:hidden` — הסר מה-DOM.

### 2.2 `src/screens/SavedPlansScreen.tsx`
- כפתור favorite ללא `onClick` (שורה ~357) + placeholder מוסתר (שורה ~322) — הסר או חבר.
- כפתור unsave 36×36px (שורות ~124-128) — הגדל ל-44×44px מינימום (touch target).

### 2.3 `src/screens/EventsScreen.tsx`
- כותרת "Actualité" (צרפתית, שורה ~430) באפליקציה עברית — שנה ל-"אירועים" או "מה קורה עכשיו".

### 2.4 `src/components/PlanDetailModal/PlanDetailModal.tsx`
- כפתורי close/heart 38×38px (שורות ~189, 207) — הגדל ל-44×44px.

**קריטריון קבלה:** אין כפתור באפליקציה שלא עושה כלום או מציג "בקרוב". כל touch target ≥44px.

---

## עדיפות 3 — Dark Mode: צבעים hardcoded ששוברים את הערכת נושא

Dark theme הוא first-class (`[data-theme="dark"]` ב-`index.css`), אבל מסכים מרובים מקודדים צבעי surface בהיר ישירות, מה שיוצר טקסט בהיר על רקע בהיר ב-dark mode.

**קבצים + מיקומים לתיקון (החלף ב-`var(--dn-*)` tokens):**
- `MainFeedScreen.tsx` שורה ~1076: `rgba(252,249,248,0.9)` → token surface.
- `AIChatScreen.tsx` שורה ~948 (header), ~1272 (input): `rgba(252,249,248,...)` + `linear-gradient(135deg,#702336,#8e3a4d)` → tokens.
- `ProfileScreen.tsx` שורה ~288 (header), ~869 (`#d7b8ff` off-palette).

**שיטה:** עבור על כל הקבצים, חפש `rgba(252,249,248` ו-hex hardcoded, מפה כל אחד ל-token קיים ב-`index.css`. אם token חסר — צור אותו. בדוק ידנית את שני המצבים (light/dark) בכל מסך.

**קריטריון קבלה:** החלפת theme ל-dark לא יוצרת אף אזור עם ניגודיות שבורה. `grep -rn "rgba(252" src/` מחזיר אפס (או רק במקומות שבאמת light-only מכוון).

---

## עדיפות 4 — בידול תחרותי (מה שהופך את זה ל"הכי טובה בישראל")

> אלה הפיצ'רים שמנכ"ל ישלם עליהם. בנה אחרי שעדיפויות 1-3 יציבות.

### 4.1 Couples Swipe משותף (engagement כפול)
שני בני הזוג מחליקים בנפרד; האפליקציה מציפה **התאמות הדדיות** (שניהם אהבו את אותה תוכנית).
- **מימוש ללא backend:** קוד הזמנה / share link שמקודד את ה-prefs + saved IDs (base64 ב-URL). בן הזוג פותח, מחליק, וה-app משווה מקומית. (כשיהיה backend — שדרג ל-realtime.)
- מסך חדש: `screens/CouplesMatchScreen.tsx`. הוסף tab או entry מ-`SavedPlansScreen`.

### 4.2 מודעות שבת/חג חכמה (הבידול הישראלי הייחודי)
כבר יש זיהוי כשרות + flag שבת. סגור את הלולאה:
- חשב זמני כניסת/יציאת שבת (ספרייה: `@hebcal/core` — חינמית, client-side, אין API).
- ב-itinerary, סמן venues שייסגרו לפני שבת או נפתחים במוצ"ש. התאם תזמון אוטומטית.
- הוסף toggle "תכנן למוצ"ש" שמזיז את שעת ההתחלה.
- קבצים: `hooks/useShabbatTimes.ts` (חדש), שילוב ב-`planGenerator.ts` ו-`ActivityTimeline.tsx`.

### 4.3 כפתור "הערב" + לכידת זיכרון (סגירת לולאת plan→do→remember)
- כפתור יחיד שבונה תוכנית מוכנה מ-location+weather+time נוכחיים (כל הנתונים כבר זמינים ב-hooks).
- אחרי דייט: prompt לתמונה/הערה שנשמרת ל-`profilePhotos` (כבר קיים ב-store, מוגבל ל-30).
- קבצים: כפתור ב-`MainFeedScreen.tsx`, modal לכידה חדש.

---

## עדיפות 5 — הכנות פרסום שלא עולות כסף (לעשות במקביל)

1. **אירוח מדיניות פרטיות ב-URL ציבורי:** המר את `PrivacyPolicyScreen.tsx` ל-HTML סטטי, פרסם ב-**GitHub Pages** (חינם). Google Play דורש URL ציבורי — לא מספיק מסך באפליקציה.
2. **Release AAB חתום:** צור keystore (`keytool`), הגדר signing ב-`android/app/build.gradle`, בנה `./gradlew bundleRelease`. שמור keystore + סיסמאות במקום בטוח (לא ב-git!). Google Play דורש `.aab`, לא APK.
3. **versionCode/versionName:** כרגע `versionCode 1, versionName "1.0"`. תקין לראשון.
4. **Store listing בעברית:** מוכן בקובץ נפרד (ראה `STORE_LISTING_HE.md` אם נוצר). למלא כשיהיה חשבון Play.

---

## סדר ביצוע מומלץ ל-Claude Code

1. **עדיפות 1** (AI Gateway) — חסם פרסום + מימוש החזון של "AI שלעולם לא נגמר". התחל כאן.
2. **עדיפות 2** (באגים מתים) — מהיר, מסיר רושם "שבור".
3. **עדיפות 3** (dark mode) — מקיף אבל מכני.
4. **עדיפות 5** (הכנות פרסום) — במקביל, לא חוסם פיתוח.
5. **עדיפות 4** (בידול) — אחרי שהבסיס יציב. כל פיצ'ר בנפרד עם בדיקה.

## כללי עבודה ל-Claude Code
- אחרי כל עדיפות: `npm run build` + `npm run lint` חייבים לעבור נקי.
- אל תשבור את ה-interfaces הקיימים (`StreamCallbacks`, stores, types).
- כל מפתח/secret → Worker secret או `.env.local` (gitignored). **לעולם לא ב-git, לעולם לא ב-bundle.**
- שמור על RTL ועברית בכל טקסט חדש.
- בדוק כל שינוי UI בשני המצבים: light + dark.
