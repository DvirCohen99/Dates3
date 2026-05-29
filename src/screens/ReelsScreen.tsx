import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePlansStore } from '../store/plans';
import { useVenuePhotoWithFallback } from '../hooks/useVenuePhoto';
import type { DatePlan, VenueType, Activity } from '../types';

const VENUE_EMOJI: Partial<Record<VenueType, string>> = {
  restaurant: '🍽️', cafe: '☕', park: '🌿', beach: '🏖️', museum: '🏛️',
  market: '🛍️', bar: '🍸', attraction: '⭐', walk: '🚶', cinema: '🎬',
  garden: '🌸', viewpoint: '🔭', gallery: '🖼️', promenade: '🌊',
  nightclub: '🎶', dessert: '🍰', ice_cream: '🍦', bakery: '🥐',
  nature: '🏞️',
};

const BUDGET_LABEL: Record<string, string> = {
  low: 'חינמי', mid: '₪₪', high: '₪₪₪',
};

const ActivityCard = memo(function ActivityCard({ activity, isLast }: { activity: Activity; isLast: boolean }) {
  const { photo, handlePhotoError } = useVenuePhotoWithFallback({
    id: activity.id,
    name: activity.name,
    type: activity.type,
    tags: activity.tags,
  });

  return (
    <div style={{
      flexShrink: 0,
      position: 'relative',
      borderRadius: 16,
      overflow: 'hidden',
      minWidth: 120,
      height: 158,
      border: '1px solid rgba(255,255,255,0.22)',
    }}>
      {photo ? (
        <img
          src={photo}
          alt=""
          loading="lazy"
          decoding="async"
          width={240}
          height={316}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={handlePhotoError}
        />
      ) : (
        <div style={{
          width: '100%', height: '100%',
          background: 'linear-gradient(135deg, rgba(112,35,54,0.7), rgba(26,8,16,0.9))',
        }} />
      )}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.18) 55%, transparent 100%)',
      }} />
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: '8px 10px', direction: 'rtl',
      }}>
        <div style={{ fontSize: 15, marginBottom: 3 }}>{VENUE_EMOJI[activity.type] ?? '📍'}</div>
        <div style={{
          fontSize: 11, fontWeight: 700, color: '#fff',
          lineHeight: 1.3, fontFamily: 'var(--font-body)',
        }}>
          {activity.name}
        </div>
        <div style={{
          fontSize: 10, color: 'rgba(255,255,255,0.65)',
          marginTop: 2, fontFamily: 'var(--font-body)',
        }}>
          {activity.durationMinutes}ד'
        </div>
      </div>
      {!isLast && (
        <div style={{
          position: 'absolute',
          left: -12, top: '50%',
          transform: 'translateY(-50%)',
          color: 'rgba(255,255,255,0.75)',
          fontSize: 16, zIndex: 5,
          textShadow: '0 1px 4px rgba(0,0,0,0.6)',
          pointerEvents: 'none',
        }}>
          ←
        </div>
      )}
    </div>
  );
});

interface ReelSlideProps {
  plan: DatePlan;
  isSaved: boolean;
  isActive: boolean;
}

const ReelSlide = memo(function ReelSlide({ plan, isSaved, isActive }: ReelSlideProps) {
  const savePlan = usePlansStore(s => s.savePlan);
  const unsavePlan = usePlansStore(s => s.unsavePlan);
  const onSave = useCallback(() => {
    if (isSaved) {
      unsavePlan(plan.id);
    } else {
      savePlan(plan);
    }
  }, [isSaved, plan, savePlan, unsavePlan]);
  const firstActivity = plan.activities[0];
  const { photo, handlePhotoError } = useVenuePhotoWithFallback(firstActivity ? {
    id: firstActivity.id,
    name: firstActivity.name,
    type: firstActivity.type,
    tags: firstActivity.tags,
  } : null);

  const h = Math.floor(plan.totalDurationHours);
  const m = Math.round((plan.totalDurationHours - h) * 60);
  const dur = h > 0 ? `${h}ש'${m > 0 ? ` ${m}ד'` : ''}` : `${m}ד'`;

  return (
    <div className="reel-slide" style={{ backgroundColor: '#000' }}>
      {/* Full-screen background */}
      <motion.div
        animate={isActive
          ? { scale: [1.0, 1.05, 1.02, 1.07, 1.0], x: [0, -12, 6, -8, 0], y: [0, -10, 4, -6, 0] }
          : { scale: 1.0, x: 0, y: 0 }}
        transition={isActive
          ? { duration: 22, ease: 'easeInOut', repeat: Infinity, repeatType: 'loop', times: [0, 0.25, 0.5, 0.75, 1] }
          : { duration: 0.6, ease: 'easeOut' }}
        style={{
        position: 'absolute',
        inset: 0,
        background: plan.gradient
          ? 'linear-gradient(135deg, #702336, #1a0810)'
          : 'linear-gradient(160deg, #1a0810, #0d0408)',
          willChange: 'transform',
        }}>
        {photo && (
          <img
            src={photo}
            alt=""
            loading="lazy"
            decoding="async"
            style={{
              width: '100%', height: '100%',
              objectFit: 'cover',
              opacity: 0.7,
            }}
            onError={handlePhotoError}
          />
        )}
        {/* Bottom gradient overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.45) 45%, rgba(0,0,0,0.12) 75%, transparent 100%)',
        }} />
        {/* Top gradient for safe area */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0,
          height: 120,
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, transparent 100%)',
        }} />
      </motion.div>

      {/* Save button (top right) */}
      <div style={{
        position: 'absolute',
        top: 52,
        left: 16,
        zIndex: 20,
      }}>
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={onSave}
          style={{
            width: 44, height: 44,
            borderRadius: '50%',
            background: isSaved ? 'var(--dn-primary)' : 'rgba(255,255,255,0.2)',
            backdropFilter: 'blur(8px)',
            border: isSaved ? 'none' : '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            fontSize: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: isSaved ? '0 0 18px rgba(112,35,54,0.5)' : 'none',
            transition: 'all 0.2s ease',
          }}
        >
          {isSaved ? '♥' : '♡'}
        </motion.button>
      </div>

      {/* Emoji badge */}
      <div style={{
        position: 'absolute',
        top: 52,
        right: 16,
        zIndex: 20,
        fontSize: 28,
        textShadow: '0 2px 8px rgba(0,0,0,0.4)',
      }}>
        {plan.emoji}
      </div>

      {/* Bottom content overlay */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: '0 20px 32px',
        zIndex: 10,
      }}>
        {/* Mood/budget tags */}
        <div style={{
          display: 'flex',
          gap: 8,
          flexWrap: 'wrap',
          marginBottom: 12,
          direction: 'rtl',
        }}>
          {plan.mood.slice(0, 2).map((m) => (
            <span key={m} style={{
              background: 'rgba(255,255,255,0.18)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: 999,
              padding: '4px 12px',
              fontSize: 12,
              fontWeight: 600,
              color: '#fff',
              fontFamily: 'var(--font-body)',
            }}>
              {m === 'romantic' ? '💕 רומנטי'
                : m === 'adventure' ? '⚡ הרפתקה'
                : m === 'chill' ? '😌 ריל-אקס'
                : m === 'foodie' ? '🍴 גורמה'
                : m === 'cultural' ? '🎭 תרבות'
                : m === 'active' ? '🏃 פעיל'
                : '🏖️ חוף'}
            </span>
          ))}
          <span style={{
            background: 'rgba(255,255,255,0.18)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.25)',
            borderRadius: 999,
            padding: '4px 12px',
            fontSize: 12,
            fontWeight: 600,
            color: '#fff',
            fontFamily: 'var(--font-body)',
          }}>
            {BUDGET_LABEL[plan.budget]}
          </span>
        </div>

        {/* Title */}
        <h2 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 28,
          fontWeight: 700,
          color: '#fff',
          textShadow: '0 2px 12px rgba(0,0,0,0.5)',
          marginBottom: 8,
          lineHeight: 1.2,
          direction: 'rtl',
        }}>
          {plan.titleHe}
        </h2>

        {/* Meta info */}
        <div style={{
          display: 'flex',
          gap: 16,
          marginBottom: 16,
          color: 'rgba(255,255,255,0.8)',
          fontSize: 13,
          direction: 'rtl',
        }}>
          <span>⏱️ {dur}</span>
          <span>💰 {plan.totalCostMin}–{plan.totalCostMax}₪</span>
          <span>📍 {plan.totalDistanceKm.toFixed(1)} ק"מ</span>
        </div>

        {/* Stage cards — horizontal scroll */}
        <div style={{
          overflowX: 'auto',
          display: 'flex',
          gap: 10,
          paddingBottom: 4,
          direction: 'rtl',
        }}
          className="no-scrollbar"
        >
          {plan.activities.map((activity, idx) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              isLast={idx === plan.activities.length - 1}
            />
          ))}
        </div>
      </div>

      {/* Scroll hint on first slide */}
      <div style={{
        position: 'absolute',
        bottom: 180,
        right: '50%',
        transform: 'translateX(50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
        opacity: 0.6,
        pointerEvents: 'none',
      }}>
      </div>
    </div>
  );
});

interface ReelsScreenProps {
  plans: DatePlan[];
  onClose: () => void;
}

export function ReelsScreen({ plans, onClose }: ReelsScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const savedPlanIds = usePlansStore(s => s.savedPlanIds);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateActiveIndex = () => {
      const nextIndex = Math.round(container.scrollTop / Math.max(container.clientHeight, 1));
      setActiveIndex((current) => (current === nextIndex ? current : nextIndex));
    };

    updateActiveIndex();
    container.addEventListener('scroll', updateActiveIndex, { passive: true });
    window.addEventListener('resize', updateActiveIndex);

    return () => {
      container.removeEventListener('scroll', updateActiveIndex);
      window.removeEventListener('resize', updateActiveIndex);
    };
  }, []);

  if (plans.length === 0) {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#000',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 500,
        gap: 16,
      }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%',
          background: 'var(--gradient-brand)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 10px 30px rgba(112,35,54,0.4)',
        }}>
          <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 38, color: '#fff', fontVariationSettings: "'FILL' 1" }}>movie</span>
        </div>
        <p style={{ color: '#fff', fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, margin: 0, direction: 'rtl' }}>אין דייטים להצגה</p>
        <p style={{ color: 'rgba(255,255,255,0.62)', fontFamily: 'var(--font-body)', fontSize: 13, margin: 0, direction: 'rtl' }}>חזור/חזרי לגלישה לבחירת דייט</p>
        <button onClick={onClose} className="btn-primary">חזור</button>
      </div>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: '100%' }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 500,
          backgroundColor: '#000',
        }}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 52,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 600,
            background: 'rgba(255,255,255,0.2)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: 999,
            padding: '8px 20px',
            color: '#fff',
            fontSize: 13,
            fontWeight: 600,
            fontFamily: 'var(--font-body)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
          סגור
        </button>

        {/* Scroll container */}
        <div
          ref={containerRef}
          className="reels-container"
          style={{ height: '100%' }}
        >
          {plans.map((plan, index) => (
            <ReelSlide
              key={plan.id}
              plan={plan}
              isActive={index === activeIndex}
              isSaved={savedPlanIds.includes(plan.id)}
            />
          ))}

          {/* End card */}
          <div className="reel-slide" style={{
            backgroundColor: '#0a0408',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 20,
          }}>
            <div style={{
              width: 92, height: 92, borderRadius: '50%',
              background: 'var(--gradient-brand)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 12px 36px rgba(112,35,54,0.45)',
            }}>
              <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 46, color: '#fff', fontVariationSettings: "'FILL' 1" }}>favorite</span>
            </div>
            <h2 style={{ color: '#fff', fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, margin: 0, direction: 'rtl' }}>
              זה הכל
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.62)', fontFamily: 'var(--font-body)', fontSize: 14, margin: 0, direction: 'rtl', textAlign: 'center', maxWidth: 240 }}>
              ראית/ראיתי את כל הדייטים — נסה/י סינון אחר או חזור/חזרי לגלישה
            </p>
            <button onClick={onClose} className="btn-primary">
              חזור לגלישה
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
