# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # start Vite dev server (localhost:5173)
npm run build        # TypeScript check + Vite production build → dist/
npm run lint         # ESLint over src/

# Android APK
npx cap sync android              # sync web build to Capacitor
cd android && ./gradlew assembleDebug   # produce app-debug.apk
```

No test suite currently exists.

## Architecture

**Stack**: React 18 + TypeScript + Vite, styled with Tailwind + CSS custom properties, deployed as a PWA and Android APK via Capacitor (`com.dateplanner.israel`).

**Design system — "Midnight Glam"**: All design tokens live in `src/index.css` as CSS variables (`--brand-rose`, `--bg-midnight`, `--gradient-brand`, `--r-*`, `--s-*`, `--t-*`, etc.). The app is always `direction: rtl` (Hebrew). Light theme is toggled via `[data-theme="light"]` on `<html>`. Utility classes: `.glass`, `.chip`, `.btn-primary`, `.shimmer`, `.app-glow-top/bottom`.

**App flow**: `SplashScreen` → `OnboardingScreen` (first launch) → `LocationStartScreen` → `MainApp` (4 tabs: swipe / saved / filters / settings). All routing is local state in `App.tsx` — no router library.

**Plan generation pipeline** (entirely client-side):
1. `useDynamicPlans` fetches OSM venues from Overpass API in 3 parallel tiers: instant (5 km radius, food + parks), priority (full radius, outdoor + bars), secondary (full radius, cultural/niche). Falls back to curated seed data if Overpass fails.
2. Venues are matched against `PLAN_TEMPLATES` in `planGenerator.ts` — each template has typed `SlotDef[]` that specify acceptable venue types, costs, and max inter-venue distances.
3. `generateFromTemplate` scores venues by proximity + quality tags, then assembles `DatePlan` objects with stable deterministic IDs (same venue set = same plan ID across reloads).
4. Plans are streamed progressively via a `useEffect` loop with 30 ms delays between templates, so the UI populates incrementally.
5. "Browse all Israel" mode uses `getSeedVenuesAlways()` per-city buckets rather than live Overpass.

**State**:
- `useUserPrefsStore` (Zustand, persisted `user-prefs-v3`): location, transport, budget, moods, profile, theme, kosher filter.
- `usePlansStore` (Zustand, persisted `plans-store`): saved/skipped/blocked/completed plan IDs.

**External APIs**:
- Overpass (OSM) — venue discovery; no key required.
- `VITE_FOURSQUARE_KEY` (optional) — venue ratings and photos; free tier, 950 req/day.
- Open-Meteo — weather (no key required, used by `useWeather`).
- Nominatim — reverse geocoding for GPS location names.

**Curated venue data**: `src/data/curated/` contains hand-picked Israeli venues per region (center, north, south, jerusalem, shomron, expansions). Merged with live Overpass results to guarantee non-empty results even offline.

**Plan ranking**: `scorePlanForContext` in `useDynamicPlans.ts` weights plans by OSM quality tags, weather compatibility, time-of-day, transport mode, proximity, and avoids crowd-warned venues on weekends.

**Venue photo resolution**: `useVenuePhoto` fetches from Foursquare Places if `VITE_FOURSQUARE_KEY` is set, falling back to Wikimedia Commons image tags from OSM data.
