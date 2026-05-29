import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useEffect, useState, useRef } from 'react';
import { useUserPrefsStore } from '../store/userPrefs';
import { usePlansStore } from '../store/plans';
import { useAIPlansStore } from '../store/aiPlans';
import { useWeather } from './useWeather';
import {
  fetchVenues, loadVenueCache, haversineKm,
  INSTANT_VENUE_TYPES, PRIORITY_VENUE_TYPES, SECONDARY_VENUE_TYPES,
} from '../services/overpass';
import { generateFromTemplate, PLAN_TEMPLATES } from '../services/planGenerator';
import { isKosherTagged } from '../services/venueInfo';
import { getSeedVenues, getSeedVenuesAlways } from '../data/seedVenues';
import { getCuratedNear } from '../data/curated';
import { CITIES } from '../data/cities';
import type { DatePlan, TimeOfDay, VenueType } from '../types';

const STREAMING_DELAY_MS = 30;
const FALLBACK_DISTANCE_FLEX = 2;
const MAX_FALLBACK_PLANS = 8;
const START_HOUR_BY_TIME: Record<string, number> = {
  morning: 10,
  afternoon: 14,
  evening: 18,
  night: 21,
  all: 18,
};

// Cities to use for "browse all Israel" mode — diverse regions, most interesting venues
const ALL_ISRAEL_CITY_IDS = [
  'tel-aviv', 'jerusalem', 'haifa', 'beer-sheva', 'eilat', 'netanya', 'tiberias',
  'gush-etzion', 'ariel', 'ma-ale-adumim',
] as const;

// ─── Smart time/season detection ──────────────────────────────────────────────
type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';
type Season = 'summer' | 'winter' | 'spring' | 'fall';

function getCurrentTimePeriod(): TimePeriod {
  const h = new Date().getHours();
  if (h >= 21 || h < 6) return 'night';
  if (h >= 17) return 'evening';
  if (h >= 12) return 'afternoon';
  return 'morning';
}

function getCurrentSeason(): Season {
  const m = new Date().getMonth() + 1;
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 12 || m <= 2) return 'winter';
  if (m >= 3 && m <= 5) return 'spring';
  return 'fall';
}

// Score templates by relevance to current time/season — higher = show first.
// Pass effectiveTimeOfDay so the user's selected time (not the wall clock) drives ordering.
function scoreTemplateForNow(
  template: import('../types').PlanTemplate,
  effectivePeriod?: TimePeriod
): number {
  const period = effectivePeriod ?? getCurrentTimePeriod();
  const season = getCurrentSeason();
  let score = 0;

  // Time relevance: exact match preferred
  if (template.timeTags.includes(period)) score += 10;
  else if (template.timeTags.includes('all')) score += 4;
  else if (period === 'night' && template.timeTags.includes('evening')) score += 2;
  else if (period === 'evening' && template.timeTags.includes('afternoon')) score += 2;

  // Night-specific: heavily deprioritize outdoor templates
  if (period === 'night') {
    const hasOutdoor = template.slots.some(s =>
      s.venueTypes.some(t => ['nature', 'walk', 'beach', 'park', 'garden'].includes(t))
    );
    if (hasOutdoor && !template.timeTags.includes('night')) score -= 8;
  }

  // Season: summer → beach first; winter → indoor first
  if (season === 'summer') {
    if (template.slots.some(s => s.venueTypes.includes('beach'))) score += 5;
    if (template.weatherTags.includes('not-hot')) score -= 3;
  }
  if (season === 'winter') {
    if (template.weatherTags.includes('rainy') || template.weatherTags.includes('any')) score += 3;
    if (template.slots.some(s => s.venueTypes.some(t => ['cinema', 'museum', 'gallery'].includes(t)))) score += 2;
  }
  if ((season === 'spring' || season === 'fall') && period !== 'night') {
    if (template.slots.some(s => s.venueTypes.some(t => ['nature', 'walk', 'viewpoint'].includes(t)))) score += 3;
  }

  return score;
}

const ALL_VENUE_TYPES: VenueType[] = [
  'restaurant', 'cafe', 'park', 'beach', 'museum', 'market',
  'bar', 'attraction', 'cinema', 'garden', 'viewpoint', 'gallery',
  'promenade', 'nightclub', 'dessert', 'ice_cream', 'bakery', 'nature', 'walk', 'shop',
];

function filterPlans(
  plans: DatePlan[],
  savedPlanIds: string[],
  skippedPlanIds: string[],
  budget: ReturnType<typeof useUserPrefsStore.getState>['budget'],
  moods: ReturnType<typeof useUserPrefsStore.getState>['moods'],
  timeOfDay: string,
  transport: ReturnType<typeof useUserPrefsStore.getState>['transport'],
  weather?: ReturnType<typeof useWeather>['data']
) {
  const savedPlanIdSet = new Set(savedPlanIds);
  const skippedPlanIdSet = new Set(skippedPlanIds);
  return plans.filter(plan => {
    if (savedPlanIdSet.has(plan.id)) return false;
    if (skippedPlanIdSet.has(plan.id)) return false;
    if (budget.length > 0 && !budget.includes(plan.budget)) return false;
    if (moods.length > 0 && !plan.mood.some(m => moods.includes(m))) return false;
    // Auto-detected time: map adjacent periods and always allow 'all'-tagged plans.
    const allowedTimes: string[] = ['all', timeOfDay];
    if (timeOfDay === 'morning') allowedTimes.push('afternoon');
    if (timeOfDay === 'night') allowedTimes.push('evening');
    if (timeOfDay !== 'all' && !plan.timeTags.some(t => allowedTimes.includes(t))) return false;
    if (transport !== 'any') {
      if (transport === 'walk' && plan.requiresCar) return false;
      if (transport === 'bus' && plan.totalDistanceKm > 20) return false;
    }
    if (weather) {
      if (weather.isRainy && plan.weatherTags.includes('sunny') && !plan.weatherTags.includes('any')) return false;
      if (weather.isHot && plan.weatherTags.includes('not-hot')) return false;
      if (weather.isCold && plan.weatherTags.includes('sunny') && !plan.weatherTags.includes('any')) return false;
    }
    return true;
  });
}

function planQuality(plan: DatePlan): number {
  if (plan.activities.length === 0) return 0;
  const total = plan.activities.reduce((sum, activity) => {
    const value = Number(activity.tags?.['date:quality'] ?? 3);
    return sum + (Number.isNaN(value) ? 3 : value);
  }, 0);
  return total / plan.activities.length;
}

function scorePlanForContext(
  plan: DatePlan,
  userLat: number,
  userLng: number,
  timeOfDay: string,
  transport: ReturnType<typeof useUserPrefsStore.getState>['transport'],
  weather?: ReturnType<typeof useWeather>['data']
) {
  const outdoorCount = plan.activities.filter((a) =>
    a.tags?.['date:outdoor'] === 'yes' ||
    ['park', 'beach', 'nature', 'walk', 'viewpoint', 'promenade', 'garden'].includes(a.type)
  ).length;
  const indoorCount = plan.activities.filter((a) =>
    a.tags?.['date:indoor'] === 'yes' ||
    ['museum', 'gallery', 'cinema', 'restaurant', 'cafe', 'bar', 'market', 'shop'].includes(a.type)
  ).length;

  let score = planQuality(plan) * 8;

  if (plan.timeTags.includes(timeOfDay as TimeOfDay)) score += 10;
  if (plan.timeTags.includes('all')) score += 3;
  if (plan.walkableWithinArea) score += 4;
  if (transport === 'walk' && !plan.requiresCar) score += 8;
  if (transport === 'car' && plan.driveToArea && plan.walkableWithinArea) score += 3;

  if (weather) {
    if (weather.isRainy) {
      score += indoorCount * 8;
      score -= outdoorCount * 10;
      if (plan.weatherTags.includes('rainy')) score += 10;
    } else if (weather.isHot) {
      score += indoorCount * 5;
      score += plan.activities.filter((a) => a.tags?.['date:hot_safe'] === 'yes').length * 4;
      score -= plan.activities.filter((a) => ['park', 'walk', 'nature', 'viewpoint'].includes(a.type)).length * 5;
      if (plan.activities.some((a) => a.type === 'beach')) score += 4;
    } else if (weather.isPerfectOutdoor) {
      score += outdoorCount * 4;
    }
  }

  const isWeekend = [5, 6].includes(new Date().getDay());
  const hasWater = plan.activities.some((a) => a.tags?.['date:water'] === 'yes');
  const hasCrowdWarning = plan.activities.some((a) => a.tags?.['date:crowd']);
  if (hasWater && weather?.isHot) score += 8;
  if (hasCrowdWarning && isWeekend) score -= 5;
  if (hasCrowdWarning && timeOfDay === 'afternoon') score -= 3;

  const typeSignature = plan.activities.map((a) => a.type).join('|');
  if (/restaurant\|restaurant|cafe\|cafe|bar\|bar/.test(typeSignature)) score -= 8;
  score -= Math.max(0, plan.totalDistanceKm - 8) * 0.35;

  // Strong proximity penalty: first venue far from user drags score down.
  // This ensures local venues beat distant high-quality ones in ranking.
  if (plan.activities.length > 0) {
    const firstDist = haversineKm(userLat, userLng, plan.activities[0].lat, plan.activities[0].lng);
    score -= firstDist * 2.5;
  }

  return score;
}

function rankPlansForContext(
  plans: DatePlan[],
  userLat: number,
  userLng: number,
  timeOfDay: string,
  transport: ReturnType<typeof useUserPrefsStore.getState>['transport'],
  weather?: ReturnType<typeof useWeather>['data']
) {
  return [...plans].sort((a, b) =>
    scorePlanForContext(b, userLat, userLng, timeOfDay, transport, weather) -
    scorePlanForContext(a, userLat, userLng, timeOfDay, transport, weather)
  );
}

function dedupePlans(plans: DatePlan[]) {
  const seen = new Set<string>();
  return plans.filter((plan) => {
    const signature = plan.activities.map((activity) => activity.id).sort().join('-');
    if (seen.has(signature)) return false;
    seen.add(signature);
    return true;
  });
}

/**
 * Given a lat/lng, find the nearest city name from the ALL_ISRAEL_CITY_IDS list.
 * Used to annotate plans with a city badge in "browse all Israel" mode.
 */
export function getNearestCityName(lat: number, lng: number): string {
  let best = CITIES['tel-aviv'].name;
  let bestDist = Infinity;
  for (const cityId of ALL_ISRAEL_CITY_IDS) {
    const city = CITIES[cityId];
    const d = Math.hypot(city.lat - lat, city.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      best = city.name;
    }
  }
  return best;
}

export function useDynamicPlans() {
  const lat = useUserPrefsStore(s => s.lat);
  const lng = useUserPrefsStore(s => s.lng);
  const transport = useUserPrefsStore(s => s.transport);
  const maxRadiusKm = useUserPrefsStore(s => s.maxRadiusKm);
  const budget = useUserPrefsStore(s => s.budget);
  const moods = useUserPrefsStore(s => s.moods);
  const timeOfDay = useUserPrefsStore(s => s.timeOfDay);
  const kosherOnly = useUserPrefsStore(s => s.kosherOnly);
  const dislikedVenueIds = useUserPrefsStore(s => s.dislikedVenueIds);
  const browseAllIsrael = useUserPrefsStore(s => s.browseAllIsrael);
  const savedPlanIds = usePlansStore(s => s.savedPlanIds);
  const skippedPlanIds = usePlansStore(s => s.skippedPlanIds);
  const blockedVenueIds = usePlansStore(s => s.blockedVenueIds);
  const { data: weather } = useWeather();
  const hiddenVenueIds = useMemo(() => new Set([...blockedVenueIds, ...dislikedVenueIds]), [blockedVenueIds, dislikedVenueIds]);

  // Tier 1 — INSTANT: food + common outdoor types. Capped at 5 km so the
  // Overpass query is small and returns in ~2-4 s even in a dense city.
  // Including parks/gardens/bars here means multi-slot templates can start
  // generating plans immediately without waiting for the wider tiers.
  const instantRadius = Math.min(maxRadiusKm, 5);
  const instantQuery = useQuery({
    queryKey: ['venues-instant', lat.toFixed(3), lng.toFixed(3), instantRadius],
    // On timeout/error, fall back to seeds so the query never rejects empty.
    queryFn: () =>
      fetchVenues(lat, lng, instantRadius, INSTANT_VENUE_TYPES).catch(
        () => getSeedVenuesAlways(lat, lng, instantRadius, INSTANT_VENUE_TYPES)
      ),
    // Seed data → plans appear in <100ms even on first ever visit
    initialData: () =>
      loadVenueCache(lat, lng, instantRadius, INSTANT_VENUE_TYPES) ??
      getSeedVenues(lat, lng, instantRadius, INSTANT_VENUE_TYPES) ??
      undefined,
    staleTime: 1000 * 60 * 20,
    retry: 1,
    retryDelay: 1500,
    enabled: !browseAllIsrael,
  });

  // Tier 2 — PRIORITY: outdoor + bars + market. Runs in parallel.
  const priorityQuery = useQuery({
    queryKey: ['venues-priority', lat.toFixed(3), lng.toFixed(3), maxRadiusKm],
    queryFn: () =>
      fetchVenues(lat, lng, maxRadiusKm, PRIORITY_VENUE_TYPES).catch(
        () => getSeedVenuesAlways(lat, lng, maxRadiusKm, PRIORITY_VENUE_TYPES)
      ),
    initialData: () =>
      loadVenueCache(lat, lng, maxRadiusKm, PRIORITY_VENUE_TYPES) ??
      getSeedVenues(lat, lng, maxRadiusKm, PRIORITY_VENUE_TYPES) ??
      undefined,
    staleTime: 1000 * 60 * 20,
    retry: 1,
    retryDelay: 1500,
    enabled: !browseAllIsrael,
  });

  // Tier 3 — SECONDARY: cultural + niche. Runs in parallel.
  const secondaryQuery = useQuery({
    queryKey: ['venues-secondary', lat.toFixed(3), lng.toFixed(3), maxRadiusKm],
    queryFn: () =>
      fetchVenues(lat, lng, maxRadiusKm, SECONDARY_VENUE_TYPES).catch(
        () => getSeedVenuesAlways(lat, lng, maxRadiusKm, SECONDARY_VENUE_TYPES)
      ),
    initialData: () =>
      loadVenueCache(lat, lng, maxRadiusKm, SECONDARY_VENUE_TYPES) ??
      getSeedVenues(lat, lng, maxRadiusKm, SECONDARY_VENUE_TYPES) ??
      undefined,
    staleTime: 1000 * 60 * 20,
    retry: 1,
    retryDelay: 1500,
    enabled: !browseAllIsrael,
  });

  const [streamedPlans, setStreamedPlans] = useState<DatePlan[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const runIdRef = useRef(0);

  // When the user hasn't manually picked a time-of-day, auto-detect from clock.
  const effectiveTimeOfDay = timeOfDay !== 'all' ? timeOfDay : getCurrentTimePeriod();
  const planStartHour = START_HOUR_BY_TIME[effectiveTimeOfDay] ?? 18;

  // ── Venues for single-city mode ───────────────────────────────────────────
  const singleCityVenues = useMemo(() => {
    if (browseAllIsrael) return [];
    const apiVenues = [
      ...(instantQuery.data ?? []),
      ...(priorityQuery.data ?? []),
      ...(secondaryQuery.data ?? []),
    ];

    // Always inject curated venues near the user so hand-picked springs,
    // wineries, viewpoints etc. are included even when Overpass returns results.
    // Use a minimum of 15 km for curated lookup so rural users (e.g. הר ברכה)
    // always get a meaningful curated venue pool even with a tight radius setting.
    const curatedNearby = getCuratedNear(lat, lng, Math.max(maxRadiusKm, 15));

    // If all API tiers returned nothing, fall back to the full seed set.
    // Otherwise merge Overpass results with curated venues.
    const combined = apiVenues.length > 0
      ? [...apiVenues, ...curatedNearby]
      : getSeedVenuesAlways(lat, lng, Math.max(maxRadiusKm, 20), ALL_VENUE_TYPES);

    const uniqueById = combined.filter((venue, index, arr) =>
      index === arr.findIndex((candidate) => candidate.id === venue.id)
    );
    const unblocked = hiddenVenueIds.size > 0
      ? uniqueById.filter(v => !hiddenVenueIds.has(String(v.id)))
      : uniqueById;
    const foodTypes: VenueType[] = ['restaurant', 'cafe', 'bar', 'bakery', 'dessert', 'ice_cream', 'market'];
    const result = kosherOnly
      ? unblocked.filter(v => !foodTypes.includes(v.type) || isKosherTagged(v.tags, v.name))
      : unblocked;

    // Respect the user's radius: sort by proximity and prefer venues within
    // maxRadiusKm. Only expand to the full set when there aren't enough nearby
    // venues (e.g. rural settlements with few local POIs).
    const sortedByProximity = [...result].sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    const withinRadius = sortedByProximity.filter(v => (v.distanceKm ?? 999) <= maxRadiusKm);
    return withinRadius.length >= 10 ? withinRadius : sortedByProximity;
  }, [browseAllIsrael, instantQuery.data, priorityQuery.data, secondaryQuery.data, hiddenVenueIds, kosherOnly, lat, lng, maxRadiusKm]);

  // ── Per-city venue buckets for "browse all Israel" mode ───────────────────
  const allIsraelCityBuckets = useMemo(() => {
    if (!browseAllIsrael) return [];
    return ALL_ISRAEL_CITY_IDS.map((cityId) => {
      const city = CITIES[cityId];
      const venues = getSeedVenuesAlways(city.lat, city.lng, city.radiusKm, ALL_VENUE_TYPES);
      const unblocked = hiddenVenueIds.size > 0
        ? venues.filter(v => !hiddenVenueIds.has(String(v.id)))
        : venues;
      const foodTypes: VenueType[] = ['restaurant', 'cafe', 'bar', 'bakery', 'dessert', 'ice_cream', 'market'];
      const filtered = kosherOnly
        ? unblocked.filter(v => !foodTypes.includes(v.type) || isKosherTagged(v.tags, v.name))
        : unblocked;
      return { cityId, cityName: city.name, lat: city.lat, lng: city.lng, venues: filtered };
    });
  }, [browseAllIsrael, hiddenVenueIds, kosherOnly]);

  const availableVenues = useMemo(
    () => browseAllIsrael
      ? allIsraelCityBuckets.flatMap(b => b.venues)
      : singleCityVenues,
    [browseAllIsrael, allIsraelCityBuckets, singleCityVenues]
  );

  // ── Streaming effect ──────────────────────────────────────────────────────
  useEffect(() => {
    if (browseAllIsrael) {
      // Generate plans from each city's seed venues and tag with city name
      if (allIsraelCityBuckets.length === 0) return;

      const runId = ++runIdRef.current;

      const runStream = async () => {
        try {
          setStreamedPlans([]);
          setIsStreaming(true);
          const accumulated: DatePlan[] = [];
          const sortedTemplates = [...PLAN_TEMPLATES].sort(
            (a, b) => scoreTemplateForNow(b, effectiveTimeOfDay as TimePeriod) - scoreTemplateForNow(a, effectiveTimeOfDay as TimePeriod)
          );

          for (const { cityName, lat: cLat, lng: cLng, venues } of allIsraelCityBuckets) {
            if (runId !== runIdRef.current) return;
            await new Promise<void>(resolve => setTimeout(resolve, STREAMING_DELAY_MS));
            if (runId !== runIdRef.current) return;

            for (const template of sortedTemplates) {
              if (runId !== runIdRef.current) return;
              const templatePlans = generateFromTemplate(venues, template, cLat, cLng, 2, {
                startHour: planStartHour,
                allowViewpointFirst: effectiveTimeOfDay === 'evening',
              });
              for (const plan of templatePlans) {
                // Inject city name into subtitle so user sees where this plan is
                const cityBadge = `📍 ${cityName}`;
                accumulated.push({
                  ...plan,
                  subtitleHe: plan.subtitleHe
                    ? `${cityBadge} · ${plan.subtitleHe}`
                    : cityBadge,
                });
              }
              if (templatePlans.length > 0) {
                setStreamedPlans(dedupePlans([...accumulated]));
              }
            }
          }
          if (runId === runIdRef.current) setIsStreaming(false);
        } catch (err) {
          console.error('[useDynamicPlans] browseAllIsrael stream error:', err);
          if (runId === runIdRef.current) setIsStreaming(false);
        }
      };

      runStream();
      return;
    }

    // Single-city mode
    if (singleCityVenues.length === 0) return;

    const runId = ++runIdRef.current;

    const runStream = async () => {
      if (runId !== runIdRef.current) return;
      setStreamedPlans([]);
      setIsStreaming(true);
      try {
        const accumulated: DatePlan[] = [];
        // Sort templates by time/season relevance so the best plans stream first.
        // Use effectiveTimeOfDay so the user's chosen time (not the wall clock) drives ordering.
        const sortedTemplates = [...PLAN_TEMPLATES].sort(
          (a, b) => scoreTemplateForNow(b, effectiveTimeOfDay as TimePeriod) - scoreTemplateForNow(a, effectiveTimeOfDay as TimePeriod)
        );
        for (const template of sortedTemplates) {
          if (runId !== runIdRef.current) return;
          await new Promise<void>(resolve => setTimeout(resolve, STREAMING_DELAY_MS));
          if (runId !== runIdRef.current) return;
          const templatePlans = generateFromTemplate(singleCityVenues, template, lat, lng, 2, {
            startHour: planStartHour,
            allowViewpointFirst: effectiveTimeOfDay === 'evening',
          });
          if (templatePlans.length > 0) {
            accumulated.push(...templatePlans);
            setStreamedPlans(dedupePlans([...accumulated]));
          }
        }
        if (runId === runIdRef.current) setIsStreaming(false);
      } catch (err) {
        console.error('[useDynamicPlans] single-city stream error:', err);
        if (runId === runIdRef.current) setIsStreaming(false);
      }
    };

    runStream();
  }, [browseAllIsrael, singleCityVenues, allIsraelCityBuckets, lat, lng, planStartHour, effectiveTimeOfDay]);

  const allPlans = streamedPlans;
  const savedPlanIdSet = useMemo(() => new Set(savedPlanIds), [savedPlanIds]);
  const skippedPlanIdSet = useMemo(() => new Set(skippedPlanIds), [skippedPlanIds]);

  const filtered = useMemo(() => (
    rankPlansForContext(
      filterPlans(allPlans, savedPlanIds, skippedPlanIds, budget, moods, effectiveTimeOfDay, transport, weather),
      lat,
      lng,
      effectiveTimeOfDay,
      transport,
      weather
    )
  ), [allPlans, savedPlanIds, skippedPlanIds, budget, moods, effectiveTimeOfDay, transport, weather, lat, lng]);

  const fallbackPlans = useMemo(() => {
    if (availableVenues.length === 0 || filtered.length > 0) return [];
    const quickPlans = PLAN_TEMPLATES.flatMap((template) =>
      generateFromTemplate(availableVenues, template, lat, lng, 1, {
        minActivities: 1,
        distanceFlex: FALLBACK_DISTANCE_FLEX,
        startHour: planStartHour,
        allowViewpointFirst: effectiveTimeOfDay === 'evening',
      })
    );
    return dedupePlans(quickPlans)
      .sort((a, b) => b.activities.length - a.activities.length || a.totalDistanceKm - b.totalDistanceKm)
      .slice(0, MAX_FALLBACK_PLANS);
  }, [availableVenues, filtered.length, lat, lng, planStartHour, effectiveTimeOfDay]);

  const filteredFallbackPlans = useMemo(() => (
    filterPlans(fallbackPlans, savedPlanIds, skippedPlanIds, budget, moods, effectiveTimeOfDay, transport, weather)
  ), [fallbackPlans, savedPlanIds, skippedPlanIds, budget, moods, effectiveTimeOfDay, transport, weather]);

  const relaxedFallbackPlans = useMemo(() => {
    if (filtered.length > 0 || filteredFallbackPlans.length > 0) return [];
    return fallbackPlans.filter(plan =>
      !savedPlanIdSet.has(plan.id) && !skippedPlanIdSet.has(plan.id)
    );
  }, [fallbackPlans, filtered.length, filteredFallbackPlans.length, savedPlanIdSet, skippedPlanIdSet]);

  const displayPlans =
    filtered.length > 0
      ? filtered
      : filteredFallbackPlans.length > 0
        ? filteredFallbackPlans
        : relaxedFallbackPlans;

  const hasAnyData = browseAllIsrael
    ? allIsraelCityBuckets.length > 0
    : !!(instantQuery.data || priorityQuery.data || secondaryQuery.data);
  const allFailed = !browseAllIsrael && instantQuery.isError && priorityQuery.isError && secondaryQuery.isError;
  const anyLoading = !browseAllIsrael && (instantQuery.isLoading || priorityQuery.isLoading || secondaryQuery.isLoading);
  // Keep isStreaming active while any query is still in-flight so the UI
  // never shows "not found" while PRIORITY/SECONDARY are still on their way.
  const anyFetching = !browseAllIsrael && (instantQuery.isFetching || priorityQuery.isFetching || secondaryQuery.isFetching);

  return {
    plans: displayPlans,
    allPlans,
    browseAllIsrael,
    isUsingFallback: filtered.length === 0 && (filteredFallbackPlans.length > 0 || relaxedFallbackPlans.length > 0),
    isUsingRelaxedFallback: filtered.length === 0 && filteredFallbackPlans.length === 0 && relaxedFallbackPlans.length > 0,
    isLoading: !hasAnyData && anyLoading,
    isStreaming: isStreaming || (hasAnyData && anyFetching),
    isError: allFailed && !hasAnyData,
    refetch: () => {
      if (!browseAllIsrael) {
        instantQuery.refetch();
        priorityQuery.refetch();
        secondaryQuery.refetch();
      }
    },
    venueCount: browseAllIsrael
      ? allIsraelCityBuckets.reduce((sum, b) => sum + b.venues.length, 0)
      : (instantQuery.data?.length ?? 0) + (priorityQuery.data?.length ?? 0) + (secondaryQuery.data?.length ?? 0),
  };
}

/**
 * Pre-warm venue cache for a specific lat/lng (e.g., when user hovers/taps a
 * city before confirming). Call with null to cancel. Fire-and-forget — the
 * queries land in the React Query cache so the main hook finds data instantly.
 */
export function usePrewarmVenues(lat: number | null, lng: number | null, radiusKm = 10) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (lat == null || lng == null) return;
    const instantRadius = Math.min(radiusKm, 5);
    // Prefetch all three tiers in parallel. Results land in cache.
    queryClient.prefetchQuery({
      queryKey: ['venues-instant', lat.toFixed(3), lng.toFixed(3), instantRadius],
      queryFn: () =>
        fetchVenues(lat, lng, instantRadius, INSTANT_VENUE_TYPES).catch(
          () => getSeedVenuesAlways(lat, lng, instantRadius, INSTANT_VENUE_TYPES)
        ),
      staleTime: 1000 * 60 * 20,
    });
    queryClient.prefetchQuery({
      queryKey: ['venues-priority', lat.toFixed(3), lng.toFixed(3), radiusKm],
      queryFn: () =>
        fetchVenues(lat, lng, radiusKm, PRIORITY_VENUE_TYPES).catch(
          () => getSeedVenuesAlways(lat, lng, radiusKm, PRIORITY_VENUE_TYPES)
        ),
      staleTime: 1000 * 60 * 20,
    });
    queryClient.prefetchQuery({
      queryKey: ['venues-secondary', lat.toFixed(3), lng.toFixed(3), radiusKm],
      queryFn: () =>
        fetchVenues(lat, lng, radiusKm, SECONDARY_VENUE_TYPES).catch(
          () => getSeedVenuesAlways(lat, lng, radiusKm, SECONDARY_VENUE_TYPES)
        ),
      staleTime: 1000 * 60 * 20,
    });
  }, [lat, lng, radiusKm, queryClient]);
}

function isValidPlan(plan: unknown): plan is DatePlan {
  if (!plan || typeof plan !== 'object') return false;
  const p = plan as Record<string, unknown>;
  return (
    typeof p.id === 'string' && p.id.length > 0 &&
    typeof p.titleHe === 'string' &&
    Array.isArray(p.activities) &&
    Array.isArray(p.mood) &&
    typeof p.totalDistanceKm === 'number' &&
    typeof p.totalDurationHours === 'number'
  );
}

export function useSavedDatePlans(): DatePlan[] {
  const savedPlanIds = usePlansStore((s) => s.savedPlanIds);
  const savedPlanSnapshots = usePlansStore((s) => s.savedPlanSnapshots);
  const rehydrateSavedPlan = usePlansStore((s) => s.rehydrateSavedPlan);
  const aiPlans = useAIPlansStore((s) => s.plans);
  const lat = useUserPrefsStore(s => s.lat);
  const lng = useUserPrefsStore(s => s.lng);
  const maxRadiusKm = useUserPrefsStore(s => s.maxRadiusKm);

  const venueQuery = useQuery({
    queryKey: ['venues', lat.toFixed(3), lng.toFixed(3), maxRadiusKm],
    queryFn: () => fetchVenues(lat, lng, maxRadiusKm, ALL_VENUE_TYPES),
    initialData: () => loadVenueCache(lat, lng, maxRadiusKm, ALL_VENUE_TYPES) ?? undefined,
    staleTime: 1000 * 60 * 20,
    retry: 2,
  });

  const generatedPlans = useMemo(() => {
    const venues =
      venueQuery.data ??
      getSeedVenuesAlways(lat, lng, Math.max(maxRadiusKm, 20), ALL_VENUE_TYPES);
    return PLAN_TEMPLATES.flatMap((template) =>
      generateFromTemplate(venues, template, lat, lng, 12)
    );
  }, [venueQuery.data, lat, lng, maxRadiusKm]);

  useEffect(() => {
    for (const id of savedPlanIds) {
      if (savedPlanSnapshots[id]) continue;
      const regenerated = generatedPlans.find((plan) => plan.id === id) ?? aiPlans[id];
      if (regenerated) {
        rehydrateSavedPlan(regenerated);
      }
    }
  }, [generatedPlans, savedPlanIds, savedPlanSnapshots, aiPlans, rehydrateSavedPlan]);

  return useMemo(() => {
    const savedPlanById = new Map<string, DatePlan>();

    for (const plan of generatedPlans) {
      if (savedPlanIds.includes(plan.id) && isValidPlan(plan)) {
        savedPlanById.set(plan.id, savedPlanSnapshots[plan.id] ?? plan);
      }
    }

    for (const plan of Object.values(aiPlans)) {
      if (savedPlanIds.includes(plan.id) && isValidPlan(plan)) {
        savedPlanById.set(plan.id, savedPlanSnapshots[plan.id] ?? plan);
      }
    }

    for (const [id, plan] of Object.entries(savedPlanSnapshots)) {
      if (savedPlanIds.includes(id) && isValidPlan(plan)) {
        savedPlanById.set(id, plan);
      }
    }

    return Array.from(savedPlanById.values());
  }, [generatedPlans, savedPlanIds, savedPlanSnapshots, aiPlans]);
}
