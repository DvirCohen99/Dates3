import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSavedDatePlans } from '../hooks/useDynamicPlans';
import { usePlansStore } from '../store/plans';
import { useAIPlansStore } from '../store/aiPlans';
import { useUserPrefsStore } from '../store/userPrefs';
import { PlanDetailModal } from '../components/PlanDetailModal/PlanDetailModal';
import { ReelsScreen } from './ReelsScreen';
import { useVenuePhotoWithFallback } from '../hooks/useVenuePhoto';
import type { DatePlan } from '../types';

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

const MOOD_LABEL: Record<string, string> = {
  romantic: 'רומנטי', adventure: 'הרפתקה', chill: 'ריל-אקס',
  foodie: 'גורמה', cultural: 'תרבות', active: 'פעיל', beach: 'חוף',
};

const FILTER_CHIPS: Array<{ id: string; label: string; mood?: string }> = [
  { id: 'all',       label: 'הכל' },
  { id: 'foodie',    label: 'אוכל',    mood: 'foodie' },
  { id: 'romantic',  label: 'רומנטי',  mood: 'romantic' },
  { id: 'adventure', label: 'הרפתקה', mood: 'adventure' },
  { id: 'chill',     label: 'רגוע',    mood: 'chill' },
];

let _savedActiveFilter: string = 'all';
let _savedShowReels = false;

// ── DateMemoryModal ────────────────────────────────────────────────────────────

function DateMemoryModal({
  plan,
  onConfirm,
  onSkip,
}: {
  plan: DatePlan;
  onConfirm: (photo: string | null) => void;
  onSkip: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('read error'));
      reader.readAsDataURL(file);
    });
    setPhotoDataUrl(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0,
        backgroundColor: 'rgba(0,0,0,0.55)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        zIndex: 500,
      }}
      onClick={onSkip}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 430,
          backgroundColor: 'var(--dn-surface-container-lowest)',
          borderRadius: '32px 32px 0 0',
          padding: '28px 24px',
          paddingBottom: 'calc(36px + env(safe-area-inset-bottom))',
          boxShadow: '0 -8px 40px rgba(112,35,54,0.18)',
          display: 'flex', flexDirection: 'column', gap: 20,
          direction: 'rtl',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 44, marginBottom: 8 }}>🎉</div>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 21, fontWeight: 800,
            color: 'var(--dn-on-surface)', lineHeight: 1.3,
          }}>
            הדייט הושלם!
          </div>
          <div style={{
            fontFamily: 'var(--font-body)', fontSize: 14,
            color: 'var(--dn-on-surface-variant)', marginTop: 4,
          }}>
            {plan.titleHe}
          </div>
        </div>

        {/* Photo picker */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        {photoDataUrl ? (
          <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', height: 180 }}>
            <img src={photoDataUrl} alt="תמונת הדייט" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <button
              onClick={() => setPhotoDataUrl(null)}
              style={{
                position: 'absolute', top: 8, left: 8,
                background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: 99,
                color: '#fff', width: 28, height: 28, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
            </button>
          </div>
        ) : (
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              width: '100%', padding: '20px 16px',
              backgroundColor: 'var(--dn-surface-container)',
              border: '2px dashed var(--dn-outline-variant)',
              borderRadius: 16, cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 32, color: 'var(--dn-primary)' }}>add_a_photo</span>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--dn-on-surface-variant)', textAlign: 'center' }}>
              <div style={{ fontWeight: 600, color: 'var(--dn-on-surface)' }}>הוסיפו תמונה מהדייט</div>
              <div style={{ fontSize: 12, marginTop: 2 }}>תישמר בגלריה שלכם בפרופיל</div>
            </div>
          </button>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => onConfirm(photoDataUrl)}
            style={{
              width: '100%', padding: '15px',
              backgroundColor: 'var(--dn-primary)',
              border: 'none', borderRadius: 14, cursor: 'pointer',
              fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: '#fff',
              boxShadow: '0 4px 20px rgba(112,35,54,0.32)',
            }}
          >
            {photoDataUrl ? 'שמור תמונה וסמן כהושלם ✓' : 'סמן כהושלם ✓'}
          </motion.button>
          <button
            onClick={onSkip}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-body)', fontSize: 13,
              color: 'var(--dn-on-surface-variant)', padding: '6px',
            }}
          >
            דלג על זה
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
const HEARTBEAT_TIMES = [0, 0.08, 0.17, 0.3, 0.4, 1];
const HEARTBEAT_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface SavedCardProps {
  plan: DatePlan;
  isFeatured?: boolean;
  isCompleted?: boolean;
  isSaved: boolean;
  shouldHint?: boolean;
  onTap: () => void;
  onUnsave: () => void;
  onComplete?: () => void;
  onUnmark?: () => void;
  locationName?: string;
}

function SavedCard({ plan, isFeatured, isCompleted, isSaved: _isSaved, shouldHint = false, onTap, onUnsave, onComplete, onUnmark, locationName: _locationName }: SavedCardProps) {
  const activities = plan.activities ?? [];
  const firstActivity = activities[0];
  const { photo, handlePhotoError } = useVenuePhotoWithFallback(firstActivity ? {
    id: firstActivity.id, name: firstActivity.name,
    type: firstActivity.type, tags: firstActivity.tags,
  } : null);

  const accentGradient = GRADIENT_COLORS[plan.gradient] ?? 'linear-gradient(135deg,#702336,#8e3a4d)';
  const primaryMood = (plan.mood ?? [])[0];
  const moodLabel = primaryMood ? (MOOD_LABEL[primaryMood] ?? primaryMood) : null;
  const route = activities.map((a) => a.name).join(' ← ');
  const dist = (plan.totalDistanceKm ?? 0).toFixed(1);
  const costLabel = plan.budget === 'low' ? '₪' : plan.budget === 'mid' ? '₪₪' : '₪₪₪';

  return (
    <motion.article
      animate={shouldHint
        ? { y: [0, -5, 0, -3, 0, 0], scale: [1, 1.026, 1, 1.016, 1, 1] }
        : { y: 0, scale: 1 }}
      transition={shouldHint
        ? {
            y: { duration: 4, ease: 'easeInOut', repeat: Infinity, times: HEARTBEAT_TIMES },
            scale: { duration: 4, ease: 'easeInOut', repeat: Infinity, times: HEARTBEAT_TIMES },
          }
        : { duration: 0.3, ease: HEARTBEAT_EASE }}
      onClick={onTap}
      style={{
        position: 'relative',
        borderRadius: 24, overflow: 'hidden',
        cursor: 'pointer',
        height: isFeatured ? 320 : 280,
        backgroundColor: 'var(--dn-surface-container-highest)',
        boxShadow: '0 4px 12px rgba(216,75,97,0.08)',
        transition: 'box-shadow 0.3s, transform 0.3s',
        opacity: isCompleted ? 0.7 : 1,
      }}
    >
      {/* Background */}
      <div style={{
        position: 'absolute', inset: 0,
        background: accentGradient,
        backgroundSize: 'cover', backgroundPosition: 'center',
      }}>
        {photo && (
          <img
            src={photo}
            alt=""
            loading="lazy"
            decoding="async"
            width={600}
            height={400}
            onError={handlePhotoError}
            style={{
              position: 'absolute', inset: 0,
              width: '100%', height: '100%', objectFit: 'cover',
            }}
          />
        )}
      </div>

      {/* Gradient overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        background: isFeatured
          ? 'linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.28) 50%, transparent 100%)'
          : 'linear-gradient(to top, rgba(0,0,0,0.80) 0%, rgba(0,0,0,0.18) 55%, transparent 100%)',
      }} />

      {/* Save / unsave button — top left (RTL = top right visually) */}
      <button
        onClick={(e) => { e.stopPropagation(); onUnsave(); }}
        style={{
          position: 'absolute', top: 14, left: 14, zIndex: 10,
          width: 44, height: 44, borderRadius: '50%',
          background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.3)',
          color: '#fff', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'background 0.2s',
        }}
      >
        <span className="material-symbols-outlined" style={{
          fontSize: 18, fontVariationSettings: "'FILL' 1", color: '#ef4444',
        }}>favorite</span>
      </button>

      {/* Completed badge */}
      {isCompleted && (
        <div style={{
          position: 'absolute', top: 14, right: 14, zIndex: 10,
          width: 28, height: 28, borderRadius: '50%',
          background: 'rgba(34,197,94,0.9)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, color: '#fff', fontWeight: 800,
        }}>
          ✓
        </div>
      )}

      {/* Bottom content */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: isFeatured ? '0 20px 20px' : '0 16px 16px',
        zIndex: 5,
      }}>
        {moodLabel && (
          <span style={{
            display: 'inline-block',
            backgroundColor: 'rgba(112,35,54,0.9)',
            color: '#fff', fontSize: 11, fontWeight: 700,
            padding: '3px 10px', borderRadius: 999,
            marginBottom: 8, fontFamily: 'var(--font-body)',
            backdropFilter: 'blur(4px)',
          }}>
            {moodLabel}
          </span>
        )}
        <h3 style={{
          fontFamily: 'var(--font-display)',
          fontSize: isFeatured ? 20 : 17,
          fontWeight: 700, color: '#fff',
          margin: '0 0 3px', lineHeight: 1.25, direction: 'rtl',
        }}>
          {plan.titleHe}
        </h3>
        <p style={{
          fontFamily: 'var(--font-body)',
          fontSize: 11, color: 'rgba(255,255,255,0.7)',
          margin: '0 0 6px', direction: 'rtl',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {route}
        </p>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          color: 'rgba(255,255,255,0.85)',
          fontSize: 12, fontFamily: 'var(--font-body)', direction: 'rtl',
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>location_on</span>
            {dist} ק"מ
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>payments</span>
            {costLabel}
          </span>
        </div>

        {/* Action buttons */}
        {!isCompleted && onComplete && (
          <button
            onClick={(e) => { e.stopPropagation(); onComplete(); }}
            style={{
              marginTop: 10,
              background: 'rgba(255,255,255,0.15)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: '#fff', borderRadius: 999,
              padding: '4px 14px', fontSize: 12, fontWeight: 600,
              fontFamily: 'var(--font-body)', cursor: 'pointer',
            }}
          >
            ✓ סיימנו!
          </button>
        )}
        {isCompleted && onUnmark && (
          <button
            onClick={(e) => { e.stopPropagation(); onUnmark(); }}
            style={{
              marginTop: 10,
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: 'rgba(255,255,255,0.7)', borderRadius: 999,
              padding: '4px 14px', fontSize: 12, fontWeight: 600,
              fontFamily: 'var(--font-body)', cursor: 'pointer',
            }}
          >
            ↩ שחזר
          </button>
        )}
      </div>
    </motion.article>
  );
}

export function SavedPlansScreen() {
  const dynamicSavedPlans = useSavedDatePlans();
  const savedPlanIds = usePlansStore(s => s.savedPlanIds);
  const unsavePlan = usePlansStore(s => s.unsavePlan);
  const markDateCompleted = usePlansStore(s => s.markDateCompleted);
  const unmarkDateCompleted = usePlansStore(s => s.unmarkDateCompleted);
  const completedDateIds = usePlansStore(s => s.completedDateIds);
  const addProfilePhoto = useUserPrefsStore(s => s.addProfilePhoto);
  const aiStorePlansRecord = useAIPlansStore((s) => s.plans);
  const aiStorePlans = useMemo(() => Object.values(aiStorePlansRecord), [aiStorePlansRecord]);
  const locationName = useUserPrefsStore(s => s.locationName);
  const [selectedPlan, setSelectedPlan] = useState<DatePlan | null>(null);
  const [showReels, setShowReels] = useState(_savedShowReels);
  const [memoryPlan, setMemoryPlan] = useState<DatePlan | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>(_savedActiveFilter);
  const [savedInteractionTick, setSavedInteractionTick] = useState(0);
  const [hintReady, setHintReady] = useState(false);
  const lastSavedInteractionRef = useRef(0);

  useEffect(() => { _savedShowReels = showReels; }, [showReels]);
  useEffect(() => { _savedActiveFilter = activeFilter; }, [activeFilter]);

  const registerSavedInteraction = useCallback(() => {
    const now = Date.now();
    if (now - lastSavedInteractionRef.current < 250) return;
    lastSavedInteractionRef.current = now;
    setHintReady(false);
    setSavedInteractionTick((tick) => tick + 1);
  }, []);

  // Merge AI-generated plans that are saved into the saved plans list
  const savedAiPlans = useMemo(
    () => aiStorePlans.filter((p) => savedPlanIds.includes(p.id)),
    [aiStorePlans, savedPlanIds],
  );
  const savedPlans = useMemo(() => {
    const dynamicIds = new Set(dynamicSavedPlans.map((p) => p.id));
    const uniqueAi = savedAiPlans.filter((p) => !dynamicIds.has(p.id));
    return [...dynamicSavedPlans, ...uniqueAi];
  }, [dynamicSavedPlans, savedAiPlans]);

  const filteredPlans = useMemo(() => {
    if (activeFilter === 'all') return savedPlans;
    const chip = FILTER_CHIPS.find((c) => c.id === activeFilter);
    if (!chip?.mood) return savedPlans;
    return savedPlans.filter((p) => (p.mood ?? []).includes(chip.mood! as import('../types').Mood));
  }, [savedPlans, activeFilter]);

  const activePlans = filteredPlans.filter((p) => !completedDateIds.includes(p.id));
  const completedPlans = filteredPlans.filter((p) => completedDateIds.includes(p.id));

  const shouldHintFirstCard = hintReady && filteredPlans.length > 0 && selectedPlan === null && !showReels;

  useEffect(() => {
    if (filteredPlans.length === 0 || selectedPlan !== null || showReels) return undefined;

    const timeoutId = window.setTimeout(() => {
      setHintReady(true);
    }, 2000);

    return () => window.clearTimeout(timeoutId);
  }, [filteredPlans.length, selectedPlan, showReels, savedInteractionTick]);

  if (showReels) {
    return <ReelsScreen plans={savedPlans} onClose={() => setShowReels(false)} />;
  }

  return (
    <div style={{
      height: '100%', display: 'flex', flexDirection: 'column',
      backgroundColor: 'var(--dn-background)', overflow: 'hidden',
    }}>
      {/* Header — matches stitch 08 exactly */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 40,
        paddingTop: 'env(safe-area-inset-top)',
        backgroundColor: 'var(--dn-background)',
        borderBottom: '1px solid var(--dn-brand-separator)',
        flexShrink: 0,
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          paddingLeft: 16, paddingRight: 16, paddingTop: 10, paddingBottom: 10, minHeight: 72,
        }}>
          <button style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--dn-primary)', padding: 8, borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            visibility: 'hidden',
          }}>
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>

          <h1 style={{
            fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700,
            color: 'var(--dn-primary)', margin: 0, letterSpacing: '-0.01em',
          }}>
            DateNight
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              onClick={() => setShowReels(true)}
              disabled={savedPlans.length === 0}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                paddingLeft: 12, paddingRight: 12, paddingTop: 6, paddingBottom: 6,
                borderRadius: 999, border: 'none',
                backgroundColor: 'rgba(112,35,54,0.1)',
                color: 'var(--dn-primary)',
                fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600,
                cursor: savedPlans.length === 0 ? 'default' : 'pointer',
                opacity: savedPlans.length === 0 ? 0.45 : 1,
                transition: 'all 0.2s',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>movie</span>
              צפייה כרילס
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable content */}
      <div
        onPointerDown={registerSavedInteraction}
        onTouchStart={registerSavedInteraction}
        style={{ flex: 1, overflowY: 'auto', paddingBottom: 24 }}
      >
        <div style={{ padding: '0 16px' }}>

          {/* Section title */}
          <div style={{ marginTop: 20, marginBottom: 16, direction: 'rtl' }}>
            <h2 style={{
              fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700,
              color: 'var(--dn-on-surface)', margin: '0 0 4px',
            }}>
              דייטים שמורים
            </h2>
            <p style={{
              fontFamily: 'var(--font-body)', fontSize: 14,
              color: 'var(--dn-on-surface-variant)', margin: 0,
            }}>
              האוסף הנבחר של חוויות רומנטיות.
            </p>
          </div>

          {/* Filter chips */}
          <div style={{
            display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 12, marginBottom: 4,
            direction: 'rtl',
          }} className="no-scrollbar">
            {FILTER_CHIPS.map((chip) => (
              <button
                key={chip.id}
                onClick={() => {
                  registerSavedInteraction();
                  setActiveFilter(chip.id);
                }}
                style={{
                  flexShrink: 0,
                  paddingLeft: 16, paddingRight: 16, paddingTop: 8, paddingBottom: 8,
                  borderRadius: 999, border: 'none', cursor: 'pointer',
                  fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
                  transition: 'all 0.2s',
                  backgroundColor: activeFilter === chip.id
                    ? 'var(--dn-secondary-container)'
                    : 'var(--dn-surface-container-high)',
                  color: activeFilter === chip.id
                    ? 'var(--dn-on-surface)'
                    : 'var(--dn-on-surface-variant)',
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Empty state - polished DateNight Rose design */}
          {savedPlans.length === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingTop: 80, paddingBottom: 40, gap: 0, textAlign: 'center' }}>
              <motion.div
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                style={{ width: 88, height: 88, borderRadius: '50%', background: 'var(--gradient-brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 36px rgba(112,35,54,0.3)', marginBottom: 28 }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 44, color: '#fff', fontVariationSettings: "'FILL' 1" }}>favorite</span>
              </motion.div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--t-h2)', fontWeight: 700, color: 'var(--dn-on-surface)', margin: '0 0 12px', direction: 'rtl' }}>
                עדיין אין לכם דייטים שמורים
              </h2>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--t-body-sm)', color: 'var(--dn-on-surface-variant)', maxWidth: 270, direction: 'rtl', lineHeight: 1.5, margin: '0 0 8px' }}>
                שמרו דייטים שאתם אוהבים ותמצאו אותם כאן מוכנים
              </p>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--t-caption)', color: 'var(--dn-outline)', direction: 'rtl', lineHeight: 1.4, margin: 0 }}>
                טיפ: לחצו על לב בכרטיס דייט כדי לשמור אותו
              </p>
            </div>
          )}

          {/* Cards — stitch 08 bento grid (single column on mobile) */}
          {filteredPlans.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <AnimatePresence mode="popLayout">
                {activePlans.map((plan, idx) => (
                  <motion.div
                    key={plan.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25 }}
                  >
                    <SavedCard
                      plan={plan}
                      isFeatured={idx === 0}
                      isSaved
                      shouldHint={idx === 0 && shouldHintFirstCard}
                      locationName={locationName || undefined}
                      onTap={() => {
                        registerSavedInteraction();
                        setSelectedPlan(plan);
                      }}
                      onUnsave={() => {
                        registerSavedInteraction();
                        unsavePlan(plan.id);
                      }}
                      onComplete={() => {
                        registerSavedInteraction();
                        setMemoryPlan(plan);
                      }}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Completed section */}
              {completedPlans.length > 0 && (
                <>
                  <div style={{
                    fontSize: 11, fontWeight: 800, letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'var(--dn-primary)',
                    fontFamily: 'var(--font-body)', direction: 'rtl',
                    marginTop: 8,
                  }}>
                    דייטים שעשינו ✓
                  </div>
                  <AnimatePresence mode="popLayout">
                    {completedPlans.map((plan, idx) => (
                      <motion.div
                        key={plan.id}
                        layout
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.25 }}
                      >
                        <SavedCard
                          plan={plan}
                          isCompleted
                          isSaved
                          shouldHint={activePlans.length === 0 && idx === 0 && shouldHintFirstCard}
                          locationName={locationName || undefined}
                          onTap={() => {
                            registerSavedInteraction();
                            setSelectedPlan(plan);
                          }}
                          onUnsave={() => {
                            registerSavedInteraction();
                            unsavePlan(plan.id);
                          }}
                          onUnmark={() => {
                            registerSavedInteraction();
                            unmarkDateCompleted(plan.id);
                          }}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </>
              )}
            </div>
          )}

          {/* No filter match */}
          {savedPlans.length > 0 && filteredPlans.length === 0 && (
            <div style={{ textAlign: 'center', paddingTop: 40, direction: 'rtl' }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--gradient-brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', boxShadow: '0 6px 20px rgba(112,35,54,0.22)' }}>
                <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 30, color: '#fff', fontVariationSettings: "'FILL' 1" }}>filter_alt_off</span>
              </div>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--dn-on-surface)', marginBottom: 8 }}>
                אין דייטים בקטגוריה הזו
              </p>
              <button
                onClick={() => setActiveFilter('all')}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--dn-primary)', fontFamily: 'var(--font-body)',
                  fontSize: 14, fontWeight: 600,
                }}
              >
                הצג הכל
              </button>
            </div>
          )}

        </div>
      </div>

      <AnimatePresence>
        {selectedPlan && (
          <PlanDetailModal plan={selectedPlan} onClose={() => setSelectedPlan(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {memoryPlan && (
          <DateMemoryModal
            plan={memoryPlan}
            onConfirm={(photo) => {
              if (photo) addProfilePhoto(photo);
              markDateCompleted(memoryPlan.id);
              setMemoryPlan(null);
            }}
            onSkip={() => {
              markDateCompleted(memoryPlan.id);
              setMemoryPlan(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
