import { motion, AnimatePresence } from 'framer-motion';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { usePlansStore } from '../../store/plans';
import { ActivityTimeline } from '../ActivityTimeline/ActivityTimeline';
import type { DatePlan } from '../../types';
import { useVenuePhotoWithFallback } from '../../hooks/useVenuePhoto';
import { useUserPrefsStore } from '../../store/userPrefs';
import { haversineKm, WALKING_DISTANCE_THRESHOLD_KM } from '../../services/overpass';

const MapView = lazy(() => import('../MapView/MapView').then((m) => ({ default: m.MapView })));

interface PlanDetailModalProps {
  plan: DatePlan;
  onClose: () => void;
}

const WEATHER_LABELS: Record<string, string> = {
  any: '🌤️ כל מזג',
  sunny: '☀️ שמשי',
  cloudy: '⛅ מעונן',
  rainy: '🌧️ גשום',
  'not-hot': '🌬️ נוח',
};

const MOOD_LABELS_HE: Record<string, string> = {
  romantic: '💕 רומנטי',
  adventure: '🏔️ הרפתקה',
  chill: '😌 ריל-אקס',
  foodie: '🍴 גורמה',
  cultural: '🎭 תרבות',
  active: '🏃 אקטיבי',
  beach: '🏖️ חוף ים',
};

const TIME_START: Record<string, number> = {
  morning: 10,
  afternoon: 14,
  evening: 18,
  night: 20,
  all: 18,
};

export function PlanDetailModal({ plan, onClose }: PlanDetailModalProps) {
  const isSaved = usePlansStore(s => s.isSaved);
  const savePlan = usePlansStore(s => s.savePlan);
  const unsavePlan = usePlansStore(s => s.unsavePlan);
  const saved = isSaved(plan.id);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [shareSuccess, setShareSuccess] = useState(false);
  const timeOfDay = useUserPrefsStore((s) => s.timeOfDay);
  const transport = useUserPrefsStore((s) => s.transport);
  const startHour = TIME_START[timeOfDay] ?? 18;

  const activities = plan.activities ?? [];

  const totalTravelMinutes = (() => {
    let total = 0;
    for (let i = 0; i < activities.length - 1; i++) {
      const a = activities[i];
      const b = activities[i + 1];
      const dist = haversineKm(a.lat, a.lng, b.lat, b.lng);
      const isWalking = transport === 'walk' || dist < WALKING_DISTANCE_THRESHOLD_KM;
      const speedKmh = isWalking ? 5 : 30;
      total += Math.max(1, Math.round((dist / speedKmh) * 60));
    }
    return total;
  })();

  const hasValidCoords = activities.some((a) => a.lat !== 0 && a.lng !== 0);

  const firstActivity = activities[0];
  const { photo: heroPhoto, handlePhotoError } = useVenuePhotoWithFallback(firstActivity ? {
    id: firstActivity.id,
    name: firstActivity.name,
    type: firstActivity.type,
    tags: firstActivity.tags,
  } : null);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const handleShare = async () => {
    const text = `${plan.emoji} ${plan.titleHe}\n${plan.descriptionHe}\n💰 ₪${plan.totalCostMin}–${plan.totalCostMax} · ⏱ ${plan.totalDurationHours} שעות\n📍 ${activities.map((a) => a.name).join(' → ')}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: plan.titleHe, text });
        setShareSuccess(true);
        setTimeout(() => setShareSuccess(false), 2000);
      } else {
        await navigator.clipboard.writeText(text);
        setShareSuccess(true);
        setTimeout(() => setShareSuccess(false), 2000);
      }
    } catch {
      // user cancelled share
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        key="overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={`פרטי דייט: ${plan.titleHe}`}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
      >
        <motion.div
          key="modal"
          initial={{ y: '100%', opacity: 0.6 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 40 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: '430px',
            maxHeight: '92vh',
            backgroundColor: 'var(--dn-surface-container-lowest)',
            borderRadius: '36px 36px 0 0',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 12px 40px rgba(112,35,54,0.15)',
          }}
        >
          {/* Drag handle */}
          <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 4px', flexShrink: 0 }}>
            <div style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: 'var(--dn-outline)' }} />
          </div>

          {/* Hero photo */}
          <div
            className={`bg-gradient-to-br ${plan.gradient}`}
            style={{
              height: 220,
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-end',
              flexShrink: 0,
              overflow: 'hidden',
            }}
          >
            {heroPhoto && (
              <motion.img
                src={heroPhoto}
                alt=""
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 0.7, scale: 1 }}
                transition={{ duration: 0.5 }}
                onError={handlePhotoError}
                style={{
                  position: 'absolute', inset: 0,
                  width: '100%', height: '100%',
                  objectFit: 'cover',
                }}
              />
            )}
            <div
              style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.2) 55%, rgba(0,0,0,0) 80%)',
              }}
            />
            {/* Close button */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              aria-label="סגור"
              style={{
                position: 'absolute', top: 12, left: 14,
                width: 44, height: 44, borderRadius: '50%',
                backgroundColor: 'rgba(0,0,0,0.4)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff', fontSize: 16, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backdropFilter: 'blur(8px)', zIndex: 2,
              }}
            >
              ✕
            </motion.button>

            {/* Heart save/unsave button — top-left, right of close */}
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={() => (saved ? unsavePlan(plan.id) : savePlan(plan))}
              aria-label={saved ? 'הסר מהשמורים' : 'שמור לדייטים שלי'}
              style={{
                position: 'absolute', top: 12, left: 60,
                width: 44, height: 44, borderRadius: '50%',
                backgroundColor: saved ? 'rgba(112,35,54,0.85)' : 'rgba(0,0,0,0.4)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff', fontSize: 16, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backdropFilter: 'blur(8px)', zIndex: 2,
                transition: 'background-color 0.25s',
              }}
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: 19, fontVariationSettings: saved ? "'FILL' 1" : "'FILL' 0", color: '#fff' }}
              >
                favorite
              </span>
            </motion.button>

            {/* Share button — pill style, top-right */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleShare}
              aria-label="שתף דייט"
              style={{
                position: 'absolute', top: 12, right: 14,
                borderRadius: 20, padding: '6px 14px',
                backgroundColor: shareSuccess ? 'rgba(52,211,153,0.85)' : 'rgba(112,35,54,0.85)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 5,
                backdropFilter: 'blur(8px)', zIndex: 2,
                transition: 'background-color 0.3s',
                fontFamily: 'var(--font-body)',
              }}
            >
              {shareSuccess ? (
                <>
                  <span className="material-symbols-outlined" style={{ fontSize: 15 }}>check</span>
                  הועתק
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                  </svg>
                  שתף
                </>
              )}
            </motion.button>

            {/* Title area */}
            <div style={{ position: 'relative', zIndex: 2, padding: '0 20px 20px', width: '100%' }}>
              <div style={{ fontSize: 48, marginBottom: 6, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))' }}>
                {plan.emoji}
              </div>
              <h2 style={{
                color: '#fff', fontSize: 24, fontWeight: 800,
                fontFamily: 'var(--font-display)',
                textShadow: '0 2px 10px rgba(0,0,0,0.6)',
                marginBottom: 8, lineHeight: 1.2,
              }}>
                {plan.titleHe}
              </h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <div style={{
                  background: 'rgba(255,255,255,0.18)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  borderRadius: 9999, padding: '4px 12px',
                  color: '#fff', fontSize: 13, fontWeight: 600,
                }}>
                  📍 {plan.totalDistanceKm} ק"מ
                </div>
                <div style={{
                  background: 'rgba(255,255,255,0.18)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  borderRadius: 9999, padding: '4px 12px',
                  color: '#fff', fontSize: 13, fontWeight: 600,
                }}>
                  ⏱ {plan.totalDurationHours} שעות
                </div>
              </div>
            </div>
          </div>

          {/* Scrollable content */}
          <div
            ref={scrollRef}
            style={{
              flex: 1, overflowY: 'auto',
              padding: '16px 16px 0',
              display: 'flex', flexDirection: 'column', gap: 18,
            }}
          >
            {/* Stats row */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 8,
            }}>
              {[
                { label: 'עלות', value: `₪${plan.totalCostMin}–${plan.totalCostMax}`, icon: 'payments' },
                { label: 'משך', value: `${plan.totalDurationHours} שע'`, icon: 'schedule' },
                { label: 'מזג', value: plan.weatherTags.includes('any') ? 'כל מזג' : (WEATHER_LABELS[plan.weatherTags[0]] ?? 'כל מזג'), icon: 'wb_sunny' },
                { label: 'נסיעה', value: `${totalTravelMinutes} דק'`, icon: 'directions_car' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  style={{
                    backgroundColor: 'var(--dn-surface-container)',
                    borderRadius: 12,
                    padding: '10px 6px',
                    textAlign: 'center',
                    border: '1px solid var(--dn-outline-variant)',
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: 18, color: 'var(--dn-primary)', display: 'block', marginBottom: 4 }}
                  >
                    {stat.icon}
                  </span>
                  <div style={{ fontSize: 11, color: 'var(--dn-on-surface-variant)', marginBottom: 2 }}>
                    {stat.label}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--dn-on-surface)' }}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Mood chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(plan.mood ?? []).map((m) => (
                <span key={m} className="chip">{MOOD_LABELS_HE[m] ?? m}</span>
              ))}
            </div>

            {/* Description */}
            <p style={{ fontSize: 14, color: 'var(--dn-on-surface-variant)', lineHeight: 1.6 }}>
              {plan.descriptionHe}
            </p>

            {/* Activity Timeline */}
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--dn-on-surface)', marginBottom: 14, fontFamily: 'var(--font-display)' }}>
                📋 מסלול הדייט
              </h3>
              <ActivityTimeline activities={activities} startHour={startHour} />
            </div>

            {/* Map */}
            {hasValidCoords && (
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--dn-on-surface)', marginBottom: 12, fontFamily: 'var(--font-display)' }}>
                  🗺️ מפה
                </h3>
                <Suspense
                  fallback={
                    <div
                      className="shimmer"
                      style={{
                        height: 200, borderRadius: 12,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'var(--dn-on-surface-variant)', fontSize: 14,
                      }}
                    >
                      טוען מפה...
                    </div>
                  }
                >
                  <MapView activities={activities} />
                </Suspense>
              </div>
            )}

            <div style={{ height: 8 }} />
          </div>

        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
