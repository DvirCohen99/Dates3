import { memo, useState, useCallback, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useDynamicPlans, getNearestCityName } from '../hooks/useDynamicPlans';
import { usePlansStore } from '../store/plans';
import { useUserPrefsStore } from '../store/userPrefs';
import { useToast } from '../components/Toast/ToastContext';
import { PlanDetailModal } from '../components/PlanDetailModal/PlanDetailModal';
import { ReelsScreen } from './ReelsScreen';
import { FiltersScreen } from './FiltersScreen';
import { useVenuePhotoWithFallback } from '../hooks/useVenuePhoto';
import { useGpsLocation } from '../hooks/useGpsLocation';
import { useLocationSearch } from '../hooks/useLocationSearch';
import { CITIES } from '../data/cities';
import type { DatePlan } from '../types';
import { Capacitor } from '@capacitor/core';
import { useShabbatTimes } from '../hooks/useShabbatTimes';

// TODO: npm install @capacitor/haptics
function triggerHapticMedium() {
  try {
    if (Capacitor.isNativePlatform()) {
      import('@capacitor/haptics').then(({ Haptics, ImpactStyle }) => {
        Haptics.impact({ style: ImpactStyle.Medium });
      }).catch(() => {/* haptics not installed */});
    }
  } catch {
    // web or haptics unavailable — silently ignore
  }
}

// ── Module-level persistence (survives tab switches, like AIChatScreen) ────────
let _savedView: 'home' | 'results' = 'home';
let _savedPlans: DatePlan[] = [];
let _savedSearchDate: 'tonight' | 'tomorrow' | 'custom' = 'tonight';
let _savedCustomDate: Date | null = null;
let _savedCustomHour: number | null = null;

const RADIUS_MAX: Record<string, number> = { car: 100, bus: 30, walk: 3, any: 100 };

const MOOD_LABEL: Record<string, string> = {
  romantic: 'רומנטי', adventure: 'הרפתקה', chill: 'ריל-אקס',
  foodie: 'גורמה', cultural: 'תרבות', active: 'פעיל', beach: 'חוף',
};
const BUDGET_COST: Record<string, string> = { low: '₪', mid: '₪₪', high: '₪₪₪' };

const GRADIENT_COLORS: Record<string, string> = {
  'from-orange-400 to-rose-500': 'linear-gradient(135deg,#fb923c,#f43f5e)',
  'from-purple-500 to-red-600': 'linear-gradient(135deg,#a855f7,#dc2626)',
  'from-amber-400 to-orange-500': 'linear-gradient(135deg,#fbbf24,#f97316)',
  'from-green-400 to-emerald-600': 'linear-gradient(135deg,#4ade80,#059669)',
  'from-pink-400 to-rose-500': 'linear-gradient(135deg,#f472b6,#f43f5e)',
  'from-red-500 to-rose-600': 'linear-gradient(135deg,#ef4444,#e11d48)',
  'from-cyan-400 to-blue-500': 'linear-gradient(135deg,#22d3ee,#3b82f6)',
  'from-violet-500 to-purple-600': 'linear-gradient(135deg,#8b5cf6,#9333ea)',
};

const HEBREW_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const DAY_HEADERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

function buildCalendarCells(month: Date): (number | null)[] {
  const year = month.getFullYear();
  const m = month.getMonth();
  const firstDayOffset = new Date(year, m, 1).getDay();
  const daysInMonth = new Date(year, m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstDayOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

// ── ResultCard ────────────────────────────────────────────────────────────────

function ResultCard({
  plan, onTap, onSave, isSaved, locationName, index = 0,
}: {
  plan: DatePlan; onTap: () => void; onSave: () => void;
  isSaved: boolean; locationName?: string; index?: number;
}) {
  const firstActivity = plan.activities[0];
  const { photo, handlePhotoError } = useVenuePhotoWithFallback(firstActivity ? {
    id: firstActivity.id, name: firstActivity.name,
    type: firstActivity.type, tags: firstActivity.tags,
  } : null);

  const accentGradient = GRADIENT_COLORS[plan.gradient] ?? 'linear-gradient(135deg,#702336,#8e3a4d)';
  const primaryMood = (plan.mood ?? [])[0];
  const moodLabel = primaryMood ? (MOOD_LABEL[primaryMood] ?? primaryMood) : null;

  const route = (plan.activities ?? []).map((a) => a.name).join(' ← ');
  const dist = (plan.totalDistanceKm ?? 0).toFixed(1);

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26, delay: index * 0.06 }}
      onClick={onTap}
      style={{
        position: 'relative',
        borderRadius: 24,
        overflow: 'hidden',
        cursor: 'pointer',
        height: 280,
        backgroundColor: 'var(--dn-surface-container-highest)',
        boxShadow: 'var(--shadow-sm)',
        flexShrink: 0,
        marginBottom: 16,
      }}
    >
      {/* Background */}
      <div style={{
        position: 'absolute', inset: 0,
        background: accentGradient,
        backgroundSize: 'cover', backgroundPosition: 'center',
        transition: 'transform 300ms ease',
      }}>
        {photo && (
          <img src={photo} alt="" loading="lazy" style={{
            width: '100%', height: '100%', objectFit: 'cover',
          }}
            onError={handlePhotoError}
          />
        )}
      </div>

      {/* Gradient overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.28) 50%, rgba(0,0,0,0.08) 100%)',
      }} />

      {/* Save button — top left in RTL (visually top right) */}
      <button
        onClick={(e) => { e.stopPropagation(); triggerHapticMedium(); onSave(); }}
        aria-label={isSaved ? 'הסר מהשמורים' : 'שמור דייט'}
        aria-pressed={isSaved}
        style={{
          position: 'absolute', top: 14, left: 14,
          width: 44, height: 44, borderRadius: '50%',
          background: isSaved ? 'var(--dn-primary)' : 'rgba(255,255,255,0.2)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.3)',
          color: '#fff', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.2s',
          zIndex: 10,
          boxShadow: isSaved ? '0 0 16px rgba(112,35,54,0.5)' : 'none',
        }}
      >
        <span className="material-symbols-outlined" style={{
          fontSize: 20,
          fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0",
        }}>favorite</span>
        <span className="sr-only">{isSaved ? 'הסר מהשמורים' : 'שמור דייט'}</span>
      </button>

      {/* Bottom content */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: '0 18px 18px',
        zIndex: 5,
      }}>
        {moodLabel && (
          <span style={{
            display: 'inline-block',
            backgroundColor: 'rgba(112,35,54,0.9)',
            color: '#fff',
            fontSize: 'var(--t-micro)', fontWeight: 700,
            padding: '3px 10px', borderRadius: 999,
            marginBottom: 8, fontFamily: 'var(--font-body)',
          }}>
            {moodLabel}
          </span>
        )}
        <h3 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--t-h3)', fontWeight: 700,
          color: '#fff', margin: '0 0 4px',
          lineHeight: 1.25, direction: 'rtl',
        }}>
          {plan.titleHe}
        </h3>
        <p style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--t-caption)', color: 'rgba(255,255,255,0.7)',
          margin: '0 0 8px', direction: 'rtl',
          lineHeight: 1.4,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {route}
        </p>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 14,
          color: 'rgba(255,255,255,0.85)',
          fontSize: 'var(--t-caption)', fontFamily: 'var(--font-body)', direction: 'rtl',
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>location_on</span>
            {dist} ק"מ
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>payments</span>
            {BUDGET_COST[plan.budget]}
          </span>
          {locationName && (
            <span style={{ color: 'rgba(255,255,255,0.6)' }}>{locationName}</span>
          )}
        </div>
      </div>
    </motion.article>
  );
}

function SkeletonResultCard() {
  return (
    <div style={{
      borderRadius: 24, overflow: 'hidden', height: 280,
      backgroundColor: 'var(--dn-surface-container)',
      marginBottom: 16, flexShrink: 0,
      animation: 'shimmer 1.5s infinite linear',
    }}>
      <div style={{ height: '100%', background: 'linear-gradient(135deg, var(--dn-surface-container-high), var(--dn-surface-container))' }} />
    </div>
  );
}

const HEART_RIPPLE_PATH = 'M50,75 C25,58 2,45 2,25 C2,11 12,2 25,2 C33,2 42,7 50,16 C58,7 67,2 75,2 C88,2 98,11 98,25 C98,45 75,58 50,75 Z';

const InlineTitleHeart = memo(function InlineTitleHeart() {
  return (
    <span className="inline-title-heart" aria-hidden="true">
      <span className="inline-title-heart__ripple">
        <svg viewBox="0 0 100 85" className="inline-title-heart__ripple-shape">
          <path d={HEART_RIPPLE_PATH} fill="none" stroke="var(--dn-primary)" strokeWidth="14" />
        </svg>
      </span>

      <span
        className="material-symbols-outlined inline-title-heart__icon"
        style={{ fontVariationSettings: "'FILL' 1" }}
      >favorite</span>
    </span>
  );
});

// ── MainFeedScreen ────────────────────────────────────────────────────────────

export function MainFeedScreen() {
  const [view, setView] = useState<'home' | 'results'>(_savedView);
  const [selectedDate, setSelectedDate] = useState<'tonight' | 'tomorrow' | 'custom'>(_savedSearchDate);
  const [showReels, setShowReels] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<DatePlan | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customDate, setCustomDate] = useState<Date | null>(_savedCustomDate);
  const [customHour, setCustomHour] = useState<number | null>(_savedCustomHour);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => { const d = new Date(); d.setDate(1); return d; });
  const [isSearching, setIsSearching] = useState(false);

  const transport = useUserPrefsStore((s) => s.transport);
  const budget = useUserPrefsStore((s) => s.budget);
  const maxRadiusKm = useUserPrefsStore((s) => s.maxRadiusKm);
  const setBudget = useUserPrefsStore((s) => s.setBudget);
  const setMaxRadius = useUserPrefsStore((s) => s.setMaxRadius);
  const [budgetChipOverride, setBudgetChipOverride] = useState<'free' | null>(null);

  const { plans: livePlans, allPlans, isLoading, isStreaming, isError, refetch, browseAllIsrael } = useDynamicPlans();
  const shabbat = useShabbatTimes();

  // Use live plans once they arrive; otherwise fall back to restored
  const plans = livePlans.length > 0 ? livePlans : _savedPlans;
  const selectedBudgetChip: 'any' | 'free' | 'low' | 'mid' | 'high' = useMemo(() => {
    if (budget.length === 0) return 'any';
    if (budget.length === 1) {
      if (budget[0] === 'low' && budgetChipOverride === 'free') return 'free';
      return budget[0] as 'low' | 'mid' | 'high';
    }
    return 'any';
  }, [budget, budgetChipOverride]);

  // Persist plans to module-level whenever they change
  useEffect(() => {
    if (livePlans.length > 0) {
      _savedPlans = livePlans;
    }
  }, [livePlans]);

  // Persist view
  useEffect(() => {
    _savedView = view;
  }, [view]);

  // Persist search params
  useEffect(() => { _savedSearchDate = selectedDate; }, [selectedDate]);
  useEffect(() => { _savedCustomDate = customDate; }, [customDate]);
  useEffect(() => { _savedCustomHour = customHour; }, [customHour]);
  const { savePlan, savedPlanIds, undoLastAction } = usePlansStore();
  const { locationName, city } = useUserPrefsStore();
  const { showToast } = useToast();

  // Derive display location label
  const displayLocationName = locationName
    || (city && CITIES[city] ? CITIES[city].name : '');

  const dateLabel = selectedDate === 'tonight' ? 'הערב'
    : selectedDate === 'tomorrow' ? 'מחר'
    : customDate
      ? `${customDate.getDate()}/${customDate.getMonth() + 1}${customHour !== null ? ` · ${customHour}:00` : ''}`
      : 'תאריך עתידי';

  const radiusMax = RADIUS_MAX[transport] ?? 100;

  const isAnyPickerOpen = showLocationPicker || showDatePicker;

  // Inline location picker — Nominatim autocomplete
  const { results: locationResults, isSearching: locationSearching } = useLocationSearch(locationSearch);

  const { requestGps } = useGpsLocation(
    (name) => {
      // GPS resolved in background — update location name silently
      if (name) useUserPrefsStore.getState().setLocationName(name);
    },
    () => {
      showToast({ type: 'info', message: 'לא הצלחנו לקבל את מיקומך. אנא בחר עיר ידנית.' });
    },
  );

  const handleUseCurrentLocation = () => {
    // Close picker immediately and set label — don't wait for GPS
    useUserPrefsStore.getState().setUseGps(true);
    useUserPrefsStore.getState().setLocationName('המיקום שלי');
    setShowLocationPicker(false);
    setLocationSearch('');
    // Trigger GPS in background to get actual coordinates
    requestGps();
  };

  const handleLocationSelect = (lat: number, lng: number, name: string) => {
    useUserPrefsStore.getState().setCustomLocation(lat, lng, name);
    setShowLocationPicker(false);
    setLocationSearch('');
  };

  const handleBrowseAll = () => {
    useUserPrefsStore.getState().setBrowseAllIsrael(true);
    setShowLocationPicker(false);
    setLocationSearch('');
  };

  const getPlanCityName = useCallback((plan: DatePlan): string | undefined => {
    if (!browseAllIsrael) return displayLocationName || undefined;
    const first = plan.activities[0];
    if (!first) return undefined;
    return getNearestCityName(first.lat, first.lng);
  }, [browseAllIsrael, displayLocationName]);

  const handleTonightNow = () => {
    setSelectedDate('tonight');
    _savedSearchDate = 'tonight';
    useUserPrefsStore.getState().setTimeOfDay('evening');
    setIsSearching(true);
    setTimeout(() => setIsSearching(false), 600);
    setView('results');
    refetch();
  };

  const handleSearch = () => {
    // Brief loading pulse on the button before transitioning.
    setIsSearching(true);
    setTimeout(() => setIsSearching(false), 600);

    // Sync date preference before navigating to results.
    // Budget/radius are synced live via home controls + advanced filters.
    const prefs = useUserPrefsStore.getState();
    if (selectedDate === 'tonight') {
      prefs.setTimeOfDay('evening');
    } else if (selectedDate === 'tomorrow') {
      prefs.setTimeOfDay('all');
    } else if (customHour !== null) {
      if (customHour < 12) prefs.setTimeOfDay('morning');
      else if (customHour < 17) prefs.setTimeOfDay('afternoon');
      else if (customHour < 22) prefs.setTimeOfDay('evening');
      else prefs.setTimeOfDay('night');
    } else {
      prefs.setTimeOfDay('all');
    }

    setView('results');
    // Trigger a fresh fetch with the newly applied filters.
    refetch();
  };

  if (showReels) {
    return <ReelsScreen plans={plans} onClose={() => setShowReels(false)} />;
  }

  return (
    <div style={{
      height: '100%', display: 'flex', flexDirection: 'column',
      backgroundColor: view === 'home' ? '#000' : 'var(--dn-background)',
      overflow: 'hidden', position: 'relative',
    }}>
      <AnimatePresence mode="wait" initial={false}>

        {/* ── HOME VIEW — cinematic landing ── */}
        {view === 'home' && (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              justifyContent: isAnyPickerOpen ? 'flex-start' : 'flex-end',
              alignItems: 'center',
              padding: '16px',
              overflowY: 'auto',
              paddingTop: isAnyPickerOpen ? '40px' : '16px',
              paddingBottom: isAnyPickerOpen ? '40px' : 'max(92px, calc(80px + env(safe-area-inset-bottom)))',
              boxSizing: 'border-box',
            }}
          >
            {/* Background photo */}
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(160deg, #1a0a10 0%, #3d1020 30%, #5a1a2e 55%, #2e0d1a 80%, #0d0508 100%)',
              zIndex: 0,
            }}>
              <img
                src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1400&h=1200&auto=format&fit=crop&q=90"
                alt=""
                loading="lazy"
                style={{
                  width: '100%', height: '100%', objectFit: 'cover', opacity: 0.78,
                  position: 'absolute', inset: 0,
                }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.opacity = '0';
                }}
              />
            </div>

            {/* Glassmorphic search container */}
            <motion.div
              key="glass-home"
              initial={{ opacity: 0, y: 48, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              style={{
              width: '100%',
              maxWidth: 430,
              backgroundColor: 'rgba(255,255,255,0.10)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: 24,
              padding: '24px 20px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: 24,
              position: 'relative',
              zIndex: 10,
              marginBottom: isAnyPickerOpen ? 0 : 10,
              maxHeight: isAnyPickerOpen ? 'none' : 'calc(100dvh - 124px)',
              overflowY: 'auto',
            }}>
              {/* Header text */}
              <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8, position: 'relative' }}>

                {/* Animated title — word by word, heart inline after last word */}
                <h1 style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 36, fontWeight: 700, lineHeight: 1.2,
                  letterSpacing: '-0.02em',
                  color: '#fff',
                  textShadow: '0 2px 12px rgba(0,0,0,0.3)',
                  margin: 0, direction: 'rtl',
                  display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
                  alignItems: 'center', gap: '0.25em',
                }}>
                  {['תכננו','משהו','בלתי','נשכח.'].map((word, i) => (
                    <motion.span
                      key={word}
                      initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{ delay: 0.15 + i * 0.13, duration: 0.5, ease: 'easeOut' }}
                    >
                      {word}
                    </motion.span>
                  ))}
                  <InlineTitleHeart />
                </h1>

                <motion.p
                  initial={{ opacity: 0, y: 14, clipPath: 'inset(0 100% 0 0)' }}
                  animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0% 0 0)' }}
                  transition={{ delay: 0.75, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 16, fontWeight: 500,
                    color: 'rgba(255,255,255,0.9)',
                    margin: 0, direction: 'rtl',
                  }}
                >
                  הדייט המושלם שלכם מתחיל כאן.
                </motion.p>

                {/* ── Quick-start chips ── */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1, duration: 0.4, ease: 'easeOut' }}
                  style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}
                >
                  <button
                    onClick={handleTonightNow}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      paddingLeft: 16, paddingRight: 16, paddingTop: 10, paddingBottom: 10,
                      borderRadius: 999,
                      backgroundColor: 'rgba(112,35,54,0.75)',
                      border: '1px solid rgba(255,255,255,0.35)',
                      backdropFilter: 'blur(8px)',
                      color: '#fff', cursor: 'pointer',
                      fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700,
                      boxShadow: '0 2px 12px rgba(112,35,54,0.4)',
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 17, fontVariationSettings: "'FILL' 1" }}>nights_stay</span>
                    הדייט הערב!
                  </button>
                </motion.div>

                {/* ── Shabbat / holiday banner ── */}
                {(shabbat.isShabbatNow || shabbat.isErevShabbat || (shabbat.shabbatLabel && !shabbat.isShabbatNow)) && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 1.1, duration: 0.35 }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      backgroundColor: shabbat.isShabbatNow
                        ? 'rgba(255,220,80,0.15)'
                        : 'rgba(255,255,255,0.08)',
                      border: `1px solid ${shabbat.isShabbatNow ? 'rgba(255,220,80,0.4)' : 'rgba(255,255,255,0.18)'}`,
                      borderRadius: 12, padding: '10px 14px',
                      direction: 'rtl',
                    }}
                  >
                    <span style={{ fontSize: 20, flexShrink: 0 }}>🕯️</span>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700,
                        color: shabbat.isShabbatNow ? 'rgba(255,220,80,0.95)' : '#fff',
                      }}>
                        {shabbat.isShabbatNow
                          ? 'שבת שלום! 🌟'
                          : shabbat.holidayName
                            ? `${shabbat.holidayName} — ${shabbat.shabbatLabel}`
                            : shabbat.shabbatLabel}
                      </div>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 2 }}>
                        {shabbat.isShabbatNow
                          ? 'מראים מקומות מתאימים לשבת בלבד'
                          : 'טיפ: בחרו "כשר ושבת" במסנן מתקדם'}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Form */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                {/* Location — inline picker */}
                <div>
                  <label style={{
                    display: 'block', fontSize: 13, fontWeight: 500,
                    color: 'rgba(255,255,255,0.8)', marginBottom: 6,
                    fontFamily: 'var(--font-body)', direction: 'rtl',
                  }}>מיקום</label>

                  <AnimatePresence mode="wait" initial={false}>
                  {showLocationPicker ? (
                    <motion.div
                      key="location-picker"
                      initial={{ opacity: 0, y: -10, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -10, height: 0 }}
                      transition={{
                        duration: 0.24,
                        ease: [0.32, 0.72, 0, 1],
                        opacity: { duration: 0.18 },
                      }}
                      style={{
                        overflow: 'hidden',
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.25)',
                        borderRadius: 14, padding: '12px',
                        display: 'flex', flexDirection: 'column', gap: 10,
                      }}>
                      {/* Picker header */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{
                          fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
                          color: 'rgba(255,255,255,0.8)', direction: 'rtl',
                        }}>בחר עיר</span>
                        <button
                          onClick={() => { setShowLocationPicker(false); setLocationSearch(''); }}
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer', padding: 2,
                            color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center',
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
                        </button>
                      </div>

                      {/* Search input */}
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 10, padding: '7px 12px',
                      }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 17, color: 'rgba(255,255,255,0.5)', flexShrink: 0 }}>search</span>
                        <input
                          type="text"
                          value={locationSearch}
                          onChange={(e) => setLocationSearch(e.target.value)}
                          placeholder="חפש עיר, ישוב, שכונה..."
                          dir="rtl"
                          autoFocus
                          aria-label="חיפוש מיקום"
                          style={{
                            flex: 1, background: 'none', border: 'none', outline: 'none',
                            fontFamily: 'var(--font-body)', fontSize: 14, color: '#fff',
                            direction: 'rtl',
                          }}
                        />
                        {locationSearch.length > 0 && (
                          <button
                            onClick={() => setLocationSearch('')}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'rgba(255,255,255,0.5)', fontSize: 14, lineHeight: 1 }}
                          >✕</button>
                        )}
                      </div>

                      {/* Autocomplete results */}
                      <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {locationSearching && locationSearch.trim().length >= 2 && (
                          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'center', padding: '8px 0', direction: 'rtl' }}>
                            מחפש...
                          </div>
                        )}
                        {!locationSearching && locationSearch.trim().length >= 2 && locationResults.length === 0 && (
                          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'center', padding: '8px 0', direction: 'rtl' }}>
                            לא נמצאו תוצאות
                          </div>
                        )}
                        {locationResults.map((result, i) => (
                          <button
                            key={i}
                            onMouseDown={() => handleLocationSelect(result.lat, result.lng, result.name)}
                            style={{
                              width: '100%', padding: '9px 10px', borderRadius: 8, border: 'none',
                              backgroundColor: 'rgba(255,255,255,0.08)',
                              color: '#fff', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', gap: 8,
                              fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
                              direction: 'rtl', textAlign: 'right',
                            }}
                          >
                            <span style={{ fontSize: 14, flexShrink: 0 }}>📍</span>
                            <div style={{ overflow: 'hidden' }}>
                              <div>{result.name}</div>
                              {result.displayName !== result.name && (
                                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {result.displayName.split(',').slice(1, 3).join(',')}
                                </div>
                              )}
                            </div>
                          </button>
                        ))}
                        {locationSearch.trim().length < 2 && (
                          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', textAlign: 'center', padding: '6px 0', direction: 'rtl' }}>
                            הקלד לפחות 2 תווים לחיפוש
                          </div>
                        )}
                      </div>

                      {/* GPS + Browse All */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 8 }}>
                        <button
                          onClick={handleUseCurrentLocation}
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            color: 'rgba(255,255,255,0.75)', fontSize: 13,
                            fontFamily: 'var(--font-body)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                            padding: '4px 0',
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 15 }}>my_location</span>
                          השתמש במיקום הנוכחי
                        </button>
                        <button
                          onClick={handleBrowseAll}
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            color: 'rgba(255,255,255,0.55)', fontSize: 13,
                            fontFamily: 'var(--font-body)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                            padding: '4px 0',
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 15 }}>travel_explore</span>
                          גלה מכל הארץ
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.button
                      key="location-trigger"
                      onClick={() => setShowLocationPicker(true)}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
                      style={{
                        width: '100%',
                        display: 'flex', alignItems: 'center',
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 12, padding: '10px 14px', gap: 10,
                        cursor: 'pointer', textAlign: 'right',
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#fff', flexShrink: 0 }}>location_on</span>
                      <span style={{
                        flex: 1, fontFamily: 'var(--font-body)', fontSize: 15,
                        color: displayLocationName ? '#fff' : 'rgba(255,255,255,0.5)',
                        direction: 'rtl', textAlign: 'right',
                      }}>
                        {displayLocationName || 'בחר מיקום'}
                      </span>
                      <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'rgba(255,255,255,0.6)', flexShrink: 0 }}>edit</span>
                    </motion.button>
                  )}
                  </AnimatePresence>
                </div>

                {/* Date selector */}
                <div>
                  <label style={{
                    display: 'block', fontSize: 13, fontWeight: 500,
                    color: 'rgba(255,255,255,0.8)', marginBottom: 6,
                    fontFamily: 'var(--font-body)', direction: 'rtl',
                  }}>תאריך</label>

                  <AnimatePresence mode="wait" initial={false}>
                  {showDatePicker ? (
                    <motion.div
                      key="date-picker"
                      initial={{ opacity: 0, y: -10, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -10, height: 0 }}
                      transition={{
                        duration: 0.24,
                        ease: [0.32, 0.72, 0, 1],
                        opacity: { duration: 0.18 },
                      }}
                      style={{
                        overflow: 'hidden',
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.25)',
                        borderRadius: 14, padding: '12px',
                        display: 'flex', flexDirection: 'column', gap: 10,
                      }}>
                      {/* Picker header */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{
                          fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
                          color: 'rgba(255,255,255,0.8)', direction: 'rtl',
                        }}>
                          מתי?
                        </span>
                        <button
                          onClick={() => setShowDatePicker(false)}
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            padding: 2, color: 'rgba(255,255,255,0.6)',
                            display: 'flex', alignItems: 'center',
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
                        </button>
                      </div>

                      {/* Date option pills */}
                      <div style={{ display: 'flex', gap: 8, direction: 'rtl' }}>
                        {([
                          { value: 'tonight', label: 'הערב' },
                          { value: 'tomorrow', label: 'מחר' },
                          { value: 'custom', label: 'תאריך עתידי' },
                        ] as const).map(({ value, label }) => (
                          <button
                            key={value}
                            onClick={() => {
                              setSelectedDate(value);
                              if (value !== 'custom') {
                                setCustomDate(null);
                                setCustomHour(null);
                              }
                            }}
                            style={{
                              flex: 1, padding: '9px 4px', borderRadius: 10, border: 'none',
                              backgroundColor: selectedDate === value ? 'rgba(112,35,54,0.85)' : 'rgba(255,255,255,0.1)',
                              color: '#fff', cursor: 'pointer',
                              fontFamily: 'var(--font-body)', fontSize: 13,
                              fontWeight: selectedDate === value ? 700 : 400,
                              transition: 'background-color 0.15s',
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      {/* Calendar — only when custom is selected */}
                      {selectedDate === 'custom' && (
                        <div>
                          {/* Month nav */}
                          <div style={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            marginBottom: 10, direction: 'ltr', paddingTop: 2,
                          }}>
                            <button
                              onClick={() => setCalendarMonth((m) => { const n = new Date(m); n.setMonth(n.getMonth() - 1); return n; })}
                              disabled={calendarMonth.getFullYear() === new Date().getFullYear() && calendarMonth.getMonth() === new Date().getMonth()}
                              style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                color: 'rgba(255,255,255,0.8)', fontSize: 20, padding: '0 6px',
                                opacity: (calendarMonth.getFullYear() === new Date().getFullYear() && calendarMonth.getMonth() === new Date().getMonth()) ? 0.25 : 0.8,
                              }}
                            >
                              ‹
                            </button>
                            <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: '#fff' }}>
                              {HEBREW_MONTHS[calendarMonth.getMonth()]} {calendarMonth.getFullYear()}
                            </span>
                            <button
                              onClick={() => setCalendarMonth((m) => { const n = new Date(m); n.setMonth(n.getMonth() + 1); return n; })}
                              style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                color: 'rgba(255,255,255,0.8)', fontSize: 20, padding: '0 6px', opacity: 0.8,
                              }}
                            >
                              ›
                            </button>
                          </div>

                          {/* Day headers */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 4, direction: 'rtl' }}>
                            {DAY_HEADERS.map((d) => (
                              <div key={d} style={{ textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: 600, padding: '2px 0' }}>
                                {d}
                              </div>
                            ))}
                          </div>

                          {/* Days grid */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, direction: 'rtl' }}>
                            {buildCalendarCells(calendarMonth).map((day, idx) => {
                              if (day === null) return <div key={`e-${idx}`} />;
                              const d = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day);
                              const todayDate = new Date(); todayDate.setHours(0, 0, 0, 0);
                              const isPast = d < todayDate;
                              const isSel = customDate !== null && d.toDateString() === customDate.toDateString();
                              const isToday = d.toDateString() === todayDate.toDateString();
                              return (
                                <button
                                  key={day}
                                  disabled={isPast}
                                  onClick={() => setCustomDate(d)}
                                  style={{
                                    aspectRatio: '1', borderRadius: 8, border: 'none',
                                    backgroundColor: isSel ? 'var(--dn-primary)' : isToday ? 'rgba(255,255,255,0.12)' : 'transparent',
                                    color: isPast ? 'rgba(255,255,255,0.18)' : '#fff',
                                    fontSize: 13, fontWeight: isSel ? 700 : 400,
                                    cursor: isPast ? 'default' : 'pointer',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    minHeight: 30, minWidth: 0,
                                    boxShadow: isSel ? '0 2px 8px rgba(112,35,54,0.5)' : 'none',
                                    transition: 'background-color 0.1s',
                                  }}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>

                          {/* Hour selection */}
                          {customDate && (
                            <div style={{ marginTop: 12 }}>
                              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', marginBottom: 6, fontWeight: 500 }}>
                                שעה
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, direction: 'rtl' }}>
                                <button
                                  onClick={() => setCustomHour(null)}
                                  style={{
                                    padding: '5px 12px', borderRadius: 8, border: 'none',
                                    backgroundColor: customHour === null ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)',
                                    color: '#fff', cursor: 'pointer',
                                    fontFamily: 'var(--font-body)', fontSize: 13,
                                    fontWeight: customHour === null ? 700 : 400,
                                    transition: 'background-color 0.15s',
                                  }}
                                >
                                  לא קריטי
                                </button>
                                {[8, 10, 12, 14, 17, 19, 20, 22].map((h) => (
                                  <button
                                    key={h}
                                    onClick={() => setCustomHour(customHour === h ? null : h)}
                                    style={{
                                      padding: '5px 10px', borderRadius: 8, border: 'none',
                                      backgroundColor: customHour === h ? 'var(--dn-primary)' : 'rgba(255,255,255,0.1)',
                                      color: '#fff', cursor: 'pointer',
                                      fontFamily: 'var(--font-body)', fontSize: 13,
                                      fontWeight: customHour === h ? 700 : 400,
                                      transition: 'background-color 0.15s',
                                    }}
                                  >
                                    {h}:00
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Confirm */}
                      {(selectedDate !== 'custom' || customDate !== null) && (
                        <button
                          onClick={() => setShowDatePicker(false)}
                          style={{
                            padding: '9px', borderRadius: 10, border: 'none',
                            backgroundColor: 'rgba(255,255,255,0.12)',
                            color: '#fff', cursor: 'pointer',
                            fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
                          }}
                        >
                          אישור
                        </button>
                      )}
                    </motion.div>
                  ) : (
                    <motion.button
                      key="date-trigger"
                      onClick={() => setShowDatePicker(true)}
                      aria-label={`בחר תאריך, כרגע: ${dateLabel}`}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center',
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 12, padding: '10px 14px', gap: 10,
                        cursor: 'pointer', textAlign: 'right',
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#fff', flexShrink: 0 }}>calendar_today</span>
                      <span style={{
                        flex: 1, fontFamily: 'var(--font-body)', fontSize: 15,
                        color: '#fff', direction: 'rtl', textAlign: 'right',
                      }}>
                        {dateLabel}
                      </span>
                      <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'rgba(255,255,255,0.6)', flexShrink: 0 }}>edit</span>
                    </motion.button>
                  )}
                  </AnimatePresence>
                </div>

                {/* Budget radio chips */}
                <div>
                  <label style={{
                    display: 'block', fontSize: 13, fontWeight: 500,
                    color: 'rgba(255,255,255,0.8)', marginBottom: 8,
                    fontFamily: 'var(--font-body)', direction: 'rtl',
                  }}>רדיוס חיפוש</label>
                  <div style={{
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    borderRadius: 12,
                    padding: '10px 12px',
                    marginBottom: 12,
                  }}>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      marginBottom: 8, direction: 'rtl',
                    }}>
                      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>טווח מקסימלי</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{Math.min(maxRadiusKm, radiusMax)} ק"מ</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={radiusMax}
                      step={transport === 'car' ? 5 : 1}
                      value={Math.min(maxRadiusKm, radiusMax)}
                      onChange={(e) => setMaxRadius(Number(e.target.value))}
                      style={{ width: '100%', accentColor: 'var(--dn-primary)', cursor: 'pointer', height: 6 }}
                    />
                  </div>

                  <label style={{
                    display: 'block', fontSize: 13, fontWeight: 500,
                    color: 'rgba(255,255,255,0.8)', marginBottom: 8,
                    fontFamily: 'var(--font-body)', direction: 'rtl',
                  }}>תקציב</label>
                  <div style={{
                    display: 'flex', flexWrap: 'wrap', gap: 8, direction: 'rtl',
                  }}>
                    {([
                      { value: 'any', label: 'לא משנה', ariaLabel: 'לא משנה תקציב' },
                      { value: 'free', label: 'חינם', ariaLabel: 'חינם' },
                      { value: 'low', label: '$', ariaLabel: 'תקציב נמוך' },
                      { value: 'mid', label: '$$', ariaLabel: 'תקציב בינוני' },
                      { value: 'high', label: '$$$', ariaLabel: 'תקציב גבוה' },
                    ] as const).map((option) => (
                      <button
                        key={option.value}
                        aria-label={option.ariaLabel}
                        onClick={() => {
                          if (option.value === 'any') {
                            setBudget([]);
                            setBudgetChipOverride(null);
                            return;
                          }
                          if (option.value === 'free') {
                            // "Free" is modeled as the lowest budget tier.
                            setBudget(['low']);
                            setBudgetChipOverride('free');
                            return;
                          }
                          setBudget([option.value]);
                          setBudgetChipOverride(null);
                        }}
                        style={{
                          minWidth: 48,
                          paddingLeft: 14, paddingRight: 14, paddingTop: 8, paddingBottom: 8,
                          borderRadius: 999, cursor: 'pointer',
                          fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 500,
                          transition: 'all 0.15s',
                          border: '1px solid rgba(255,255,255,0.3)',
                          backgroundColor: selectedBudgetChip === option.value ? 'var(--dn-primary)' : 'rgba(255,255,255,0.06)',
                          color: '#fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Advanced filters button */}
                <button
                  onClick={() => setShowFilters(true)}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'rgba(255,255,255,0.75)',
                    fontSize: 13, fontFamily: 'var(--font-body)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                    padding: '2px 0', alignSelf: 'center',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>tune</span>
                  מסנן מתקדם
                </button>

                {/* CTA button */}
                <motion.button
                  onClick={handleSearch}
                  whileTap={{ scale: 0.96 }}
                  animate={{ scale: isSearching ? 0.97 : 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  style={{
                    width: '100%', marginTop: 4,
                    backgroundColor: 'var(--dn-primary)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 12, paddingTop: 16, paddingBottom: 16,
                    paddingLeft: 24, paddingRight: 24,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700,
                    cursor: 'pointer', letterSpacing: '0.01em',
                    boxShadow: '0 4px 24px rgba(112,35,54,0.4)',
                    transition: 'background-color 0.2s',
                  }}
                >
                  {isSearching ? (
                    <motion.span
                      className="material-symbols-outlined"
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 0.7, ease: 'linear' }}
                      style={{ fontSize: 22, display: 'block' }}
                    >
                      progress_activity
                    </motion.span>
                  ) : (
                    <span className="material-symbols-outlined" style={{ fontSize: 22, fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                  )}
                  {isSearching ? 'מחפש...' : 'מצא דייט'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* ── RESULTS VIEW ── */}
        {view === 'results' && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              backgroundColor: 'var(--dn-background)',
            }}
          >
            {/* Results header */}
            <header style={{
              flexShrink: 0,
              paddingTop: 'env(safe-area-inset-top)',
              backgroundColor: 'var(--bg-glass)',
              backdropFilter: 'blur(16px)',
              borderBottom: '1px solid var(--dn-brand-separator)',
              boxShadow: '0 4px 30px rgba(216,75,97,0.06)',
            }}>
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                paddingLeft: 16, paddingRight: 16, paddingTop: 12, paddingBottom: 12, minHeight: 72,
              }}>
                {/* Back button */}
                <button
                  onClick={() => setView('home')}
                  aria-label="חזור לדף הבית"
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--dn-primary)', padding: 8, display: 'flex', alignItems: 'center', gap: 4,
                    fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
                    minWidth: 44, minHeight: 44,
                  }}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
                  <span className="sr-only">חזור לדף הבית</span>
                </button>

                <h1 style={{
                  fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700,
                  color: 'var(--dn-primary)', margin: 0,
                }}>
                  DateNight
                </h1>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    onClick={() => setShowFilters(true)}
                    aria-label="פתח מסננים"
                    style={{
                      display: 'flex', alignItems: 'center',
                      paddingLeft: 12, paddingRight: 12, paddingTop: 10, paddingBottom: 10,
                      borderRadius: 999, border: 'none',
                      backgroundColor: 'rgba(112,35,54,0.1)',
                      color: 'var(--dn-primary)',
                      cursor: 'pointer',
                      minHeight: 44,
                    }}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18 }}>tune</span>
                    <span className="sr-only">פתח מסננים</span>
                  </button>
                  {/* View as Reels */}
                  <button
                    onClick={() => setShowReels(true)}
                    disabled={plans.length === 0}
                    aria-label="צפייה כרילס"
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      paddingLeft: 14, paddingRight: 14, paddingTop: 10, paddingBottom: 10,
                      borderRadius: 999,
                      backgroundColor: 'rgba(112,35,54,0.1)',
                      border: 'none', cursor: plans.length === 0 ? 'default' : 'pointer',
                      color: 'var(--dn-primary)',
                      fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
                      opacity: plans.length === 0 ? 0.4 : 1,
                      transition: 'all 0.2s',
                      minHeight: 44,
                    }}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18 }}>movie</span>
                    צפייה כרילס
                  </button>
                </div>
              </div>
            </header>

            {/* Loading progress bar */}
            {(isLoading || isStreaming) && (
              <div style={{ height: 3, flexShrink: 0, backgroundColor: 'var(--dn-surface-container-high)', overflow: 'hidden' }}>
                <motion.div
                  animate={{ x: ['-100%', '250%'] }}
                  transition={{ repeat: Infinity, duration: 1.3, ease: 'easeInOut' }}
                  style={{
                    height: '100%', width: '45%',
                    background: 'var(--dn-primary)', borderRadius: 2,
                  }}
                />
              </div>
            )}

            {/* Results scroll area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px' }}>
              {/* Section title */}
              <div style={{ marginBottom: 20, direction: 'rtl' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <h2 style={{
                    fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700,
                    color: 'var(--dn-on-surface)', margin: 0,
                  }}>
                    דייטים שמצאנו
                  </h2>

                  <button
                    onClick={() => {
                      // Clear persisted state and go back to home for a fresh search
                      _savedView = 'home';
                      _savedPlans = [];
                      _savedSearchDate = 'tonight';
                      _savedCustomDate = null;
                      _savedCustomHour = null;
                      setBudgetChipOverride(null);
                      setView('home');
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      paddingLeft: 14, paddingRight: 14, paddingTop: 8, paddingBottom: 8,
                      borderRadius: 999,
                      border: '1px solid rgba(112,35,54,0.22)',
                      background: 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(248,241,239,0.95) 100%)',
                      color: 'var(--dn-primary)',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700,
                      whiteSpace: 'nowrap',
                      boxShadow: '0 6px 16px rgba(112,35,54,0.14)',
                      transition: 'all 0.2s',
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 17 }}>refresh</span>
                    חיפוש מחדש
                  </button>
                </div>
                <p style={{
                  fontFamily: 'var(--font-body)', fontSize: 14,
                  color: 'var(--dn-on-surface-variant)', margin: '4px 0 0',
                }}>
                  {isLoading && plans.length === 0
                    ? 'מחפש דייטים...'
                    : isStreaming
                    ? `${plans.length} דייטים · עוד בדרך...`
                    : `${plans.length} דייטים נמצאו`}
                </p>
              </div>

              {/* Skeleton loading */}
              {isLoading && plans.length === 0 && (
                <div>
                  {[0, 1, 2].map((i) => <SkeletonResultCard key={i} />)}
                </div>
              )}

              {/* Error */}
              {isError && (
                <div style={{ textAlign: 'center', paddingTop: 60 }}>
                  <p style={{ fontSize: 40, marginBottom: 12 }}>😔</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--dn-on-surface)', marginBottom: 8 }}>
                    לא הצלחנו לטעון מקומות
                  </p>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--dn-on-surface-variant)', marginBottom: 16 }}>
                    בדקו את חיבור האינטרנט ונסו שוב
                  </p>
                  <button onClick={refetch} className="btn-primary">נסה שוב</button>
                </div>
              )}

              {/* Filters produced no results — but plans exist */}
              {!isLoading && !isStreaming && !isError && plans.length === 0 && allPlans.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{ textAlign: 'center', paddingTop: 60, direction: 'rtl' }}
                >
                  <p style={{ fontSize: 40, marginBottom: 12 }}>🔍</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--dn-on-surface)', marginBottom: 8 }}>
                    אין תוצאות לפילטרים שבחרת
                  </p>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--dn-on-surface-variant)', marginBottom: 0 }}>
                    הפילטרים שבחרת לא הניבו תוצאות — נסה להרחיב את הסינון
                  </p>
                </motion.div>
              )}

              {/* No plans - polished empty state */}
              {!isLoading && !isStreaming && !isError && plans.length === 0 && allPlans.length === 0 && (
                <div style={{ textAlign: 'center', paddingTop: 60, paddingBottom: 40 }}>
                  <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--gradient-brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 32px rgba(112,35,54,0.28)', margin: '0 auto 24px' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 38, color: '#fff', fontVariationSettings: "'FILL' 1" }}>search_off</span>
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--t-h2)', fontWeight: 700, color: 'var(--dn-on-surface)', margin: '0 0 10px', direction: 'rtl' }}>
                    לא נמצאו דייטים
                  </h2>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--t-body-sm)', color: 'var(--dn-on-surface-variant)', margin: '0 0 8px', maxWidth: 260, lineHeight: 1.5, direction: 'rtl' }}>
                    נסה להגדיל את רדיוס החיפוש או לבחור מיקום אחר
                  </p>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--t-caption)', color: 'var(--dn-outline)', margin: '0 0 28px', direction: 'rtl' }}>
                    טיפ: גלה מכל הארץ מציג דייטים בכל ישראל
                  </p>
                  <button onClick={refetch} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, paddingLeft: 28, paddingRight: 28, paddingTop: 14, paddingBottom: 14, borderRadius: 'var(--r-pill)', background: 'var(--gradient-brand)', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-display)', fontSize: 'var(--t-body-sm)', fontWeight: 700, boxShadow: '0 4px 20px rgba(112,35,54,0.32)' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
                    נסה שוב
                  </button>
                </div>
              )}

              {/* Plan cards */}
              <AnimatePresence initial={false}>
                {plans.map((plan, i) => (
                  <ResultCard
                    key={plan.id}
                    plan={plan}
                    index={i}
                    isSaved={savedPlanIds.includes(plan.id)}
                    onTap={() => setSelectedPlan(plan)}
                    onSave={() => {
                      if (savedPlanIds.includes(plan.id)) {
                        usePlansStore.getState().unsavePlan(plan.id);
                        showToast({ type: 'action', message: 'הדייט הוסר', actionLabel: '↩ שחזר', onAction: () => undoLastAction() });
                      } else {
                        savePlan(plan);
                        showToast({ type: 'success', message: '❤ הדייט נשמר!' });
                      }
                    }}
                    locationName={getPlanCityName(plan)}
                  />
                ))}
              </AnimatePresence>

              {/* Streaming indicator */}
              {isStreaming && plans.length > 0 && (
                <motion.div
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ repeat: Infinity, duration: 1.4 }}
                  style={{
                    textAlign: 'center', padding: '8px 0 24px',
                    fontSize: 13, color: 'var(--dn-on-surface-variant)',
                    fontFamily: 'var(--font-body)',
                  }}
                >
                  ✨ מחפש עוד דייטים...
                </motion.div>
              )}

              {/* Streaming empty */}
              {isStreaming && plans.length === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 60, gap: 14 }}>
                  <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} style={{ fontSize: 36 }}>✨</motion.span>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--dn-on-surface)' }}>
                    בונה דייטים לפי המיקום שלך...
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {selectedPlan && (
        <PlanDetailModal plan={selectedPlan} onClose={() => setSelectedPlan(null)} />
      )}

      {/* Filters bottom sheet */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            key="filters-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 300,
              backgroundColor: 'rgba(0,0,0,0.52)',
              display: 'flex', alignItems: 'flex-end',
            }}
            onClick={() => setShowFilters(false)}
          >
            <motion.div
              key="filters-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              style={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                maxHeight: '92vh',
                borderRadius: '28px 28px 0 0',
                backgroundColor: 'var(--dn-background)',
                overflow: 'hidden',
                display: 'flex', flexDirection: 'column',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <FiltersScreen onApply={() => setShowFilters(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
