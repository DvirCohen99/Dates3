import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { fetchEvents, type IsraeliEvent } from '../services/eventsService';

// ─── Shimmer card ───────────────────────────────────────────────────────────

function ShimmerCard() {
  return (
    <div
      style={{
        borderRadius: 24,
        overflow: 'hidden',
        marginBottom: 16,
        flexShrink: 0,
      }}
    >
      <div
        className="shimmer"
        style={{ height: 260, width: '100%', borderRadius: 0 }}
      />
      <div
        style={{
          padding: '12px 16px 14px',
          backgroundColor: 'var(--dn-surface-container)',
          display: 'flex',
          gap: 8,
          alignItems: 'center',
        }}
      >
        <div className="shimmer" style={{ height: 13, width: '55%', borderRadius: 6 }} />
        <div className="shimmer" style={{ height: 13, width: '20%', borderRadius: 6, marginRight: 'auto' }} />
      </div>
    </div>
  );
}

// ─── Glassmorphism pill style ────────────────────────────────────────────────

const glassPill: React.CSSProperties = {
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  backgroundColor: 'rgba(0,0,0,0.38)',
  border: '1px solid rgba(255,255,255,0.18)',
  borderRadius: 999,
  padding: '4px 10px',
  fontSize: 11,
  fontWeight: 700,
  color: '#fff',
  letterSpacing: '0.03em',
  lineHeight: 1.4,
  whiteSpace: 'nowrap' as const,
};

// ─── Event card ─────────────────────────────────────────────────────────────

interface EventCardProps {
  event: IsraeliEvent;
  index: number;
}

function EventCard({ event, index }: EventCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const dateStr = event.date.toLocaleDateString('he-IL', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
  });

  const imgSrc =
    event.imageUrl ??
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80&auto=format&fit=crop';

  return (
    <motion.div
      key={event.id}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08, ease: [0.25, 0.46, 0.45, 0.94] }}
      style={{
        borderRadius: 24,
        overflow: 'hidden',
        marginBottom: 16,
        boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
        cursor: 'pointer',
      }}
      onClick={() => setExpanded((v) => !v)}
    >
      {/* ── Image part ──────────────────────────────────────────────── */}
      <div style={{
        position: 'relative',
        height: 260,
        background: 'var(--gradient-brand)',
      }}>
        {!imgFailed && (
          <img
            src={imgSrc}
            alt={event.title}
            loading="lazy"
            decoding="async"
            width={600}
            height={400}
            onError={() => setImgFailed(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        )}
        {imgFailed && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 56, color: 'rgba(255,255,255,0.78)', fontVariationSettings: "'FILL' 1" }}
            >
              event
            </span>
          </div>
        )}

        {/* Gradient overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(to bottom, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.18) 40%, rgba(0,0,0,0.72) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Category pill — top right (RTL so visually top-right = right edge) */}
        <div
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            fontFamily: 'var(--font-body)',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            ...glassPill,
          }}
        >
          <span>{event.icon}</span>
          <span>{event.category}</span>
        </div>

        {/* Date chip — top left */}
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            fontFamily: 'var(--font-body)',
            ...glassPill,
          }}
        >
          {dateStr}
        </div>

        {/* Title area — bottom */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            left: 0,
            padding: '32px 16px 16px',
            direction: 'rtl',
          }}
        >
          <h3
            style={{
              color: '#fff',
              fontSize: 20,
              fontWeight: 800,
              margin: '0 0 4px',
              lineHeight: 1.3,
              fontFamily: 'var(--font-display)',
              textShadow: '0 1px 6px rgba(0,0,0,0.4)',
            }}
          >
            {event.title}
          </h3>
          {event.subtitle && (
            <p
              style={{
                color: 'rgba(255,255,255,0.82)',
                fontSize: 13,
                margin: 0,
                lineHeight: 1.45,
                fontFamily: 'var(--font-body)',
                textShadow: '0 1px 4px rgba(0,0,0,0.35)',
              }}
            >
              {event.subtitle}
            </p>
          )}
        </div>

        {/* Expand hint — bottom right corner */}
        <motion.div
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{ duration: 0.25 }}
          style={{
            position: 'absolute',
            bottom: 14,
            left: 14,
            ...glassPill,
            padding: '4px 8px',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 11 }}>
            {expanded ? 'סגור' : 'פרטים'}
          </span>
          <span
            className="material-symbols-outlined"
            style={{ fontSize: 14, lineHeight: 1 }}
          >
            expand_more
          </span>
        </motion.div>
      </div>

      {/* ── Expandable details ───────────────────────────────────────── */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div
              style={{
                backgroundColor: 'var(--dn-surface-container)',
                padding: '14px 16px 16px',
                direction: 'rtl',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {/* Venue + city */}
              {(event.venue || event.city) && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    color: 'var(--dn-on-surface-variant)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 13,
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                    location_on
                  </span>
                  <span>{event.venue ?? event.city}</span>
                  {event.venue && event.city && (
                    <span style={{ opacity: 0.5 }}>· {event.city}</span>
                  )}
                </div>
              )}

              {/* Price */}
              {event.price && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    color: 'var(--dn-on-surface-variant)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 13,
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                    payments
                  </span>
                  <span>{event.price}</span>
                </div>
              )}

              {/* Link button */}
              {event.url ? (
                <a
                  href={event.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    alignSelf: 'flex-start',
                    paddingLeft: 18,
                    paddingRight: 18,
                    paddingTop: 8,
                    paddingBottom: 8,
                    borderRadius: 999,
                    background:
                      'linear-gradient(135deg, var(--dn-primary) 0%, #c0537a 100%)',
                    color: '#fff',
                    fontFamily: 'var(--font-body)',
                    fontSize: 13,
                    fontWeight: 700,
                    textDecoration: 'none',
                    boxShadow: '0 3px 12px rgba(112,35,54,0.35)',
                  }}
                >
                  → פרטים
                </a>
              ) : (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    alignSelf: 'flex-start',
                    paddingLeft: 18,
                    paddingRight: 18,
                    paddingTop: 8,
                    paddingBottom: 8,
                    borderRadius: 999,
                    border: '1.5px solid rgba(var(--dn-primary-rgb, 112,35,54),0.4)',
                    color: 'var(--dn-primary)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  אין קישור זמין
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export function EventsScreen() {
  const {
    data: events,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['events'],
    queryFn: () => fetchEvents(new Date()),
    staleTime: 1000 * 60 * 480, // 8 hours — cache handled in service too
    retry: 1,
  });

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--dn-background)',
        overflow: 'hidden',
        direction: 'rtl',
      }}
    >
      {/* ── Sticky header ─────────────────────────────────────────────── */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: 'var(--dn-background)',
          flexShrink: 0,
          padding: '20px 20px 16px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {/* Decorative rose glow behind title */}
        <div
          style={{
            position: 'absolute',
            top: -20,
            right: -20,
            width: 180,
            height: 120,
            background:
              'radial-gradient(ellipse at top right, rgba(192,83,122,0.18), transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ position: 'relative' }}>
          {/* Main luxury title */}
          <h1
            style={{
              fontFamily: "var(--font-editorial)",
              fontSize: 36,
              fontWeight: 700,
              margin: '0 0 4px',
              letterSpacing: '-0.01em',
              lineHeight: 1.1,
              background:
                'linear-gradient(135deg, #e8b4c0 0%, #d4789a 40%, #c0537a 70%, #e8c8a0 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            אירועים
          </h1>

          {/* Hebrew tagline */}
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 13,
              color: 'var(--dn-on-surface-variant)',
              margin: 0,
              opacity: 0.7,
              letterSpacing: '0.01em',
            }}
          >
            אירועים מרגשים קורים עכשיו בישראל
          </p>
        </div>
      </header>

      {/* ── Scrollable content ────────────────────────────────────────── */}
      <div
        style={{ flex: 1, overflowY: 'auto', paddingBottom: 32 }}
      >
        <div style={{ padding: '20px 16px 0' }}>

          {/* Loading shimmer */}
          {isLoading && (
            <div>
              {Array.from({ length: 3 }).map((_, i) => (
                <ShimmerCard key={i} />
              ))}
            </div>
          )}

          {/* Error state */}
          {isError && !isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                paddingTop: 60,
                gap: 14,
                textAlign: 'center',
                direction: 'rtl',
              }}
            >
              <span style={{ fontSize: 52 }}>😕</span>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 18,
                  fontWeight: 700,
                  color: 'var(--dn-on-surface)',
                  margin: 0,
                }}
              >
                לא הצלחנו לטעון אירועים
              </h2>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 13,
                  color: 'var(--dn-on-surface-variant)',
                  margin: 0,
                  maxWidth: 260,
                  lineHeight: 1.5,
                }}
              >
                בדוק את החיבור לאינטרנט ונסה שוב
              </p>
              <button
                onClick={() => refetch()}
                style={{
                  paddingLeft: 24,
                  paddingRight: 24,
                  paddingTop: 10,
                  paddingBottom: 10,
                  borderRadius: 999,
                  border: 'none',
                  backgroundColor: 'var(--dn-primary)',
                  color: '#fff',
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                נסה שוב
              </button>
            </motion.div>
          )}

          {/* Events list */}
          {!isLoading && !isError && events?.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                paddingTop: 60,
                gap: 14,
                textAlign: 'center',
                direction: 'rtl',
              }}
            >
              <span style={{ fontSize: 52 }}>🗓️</span>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 18,
                  fontWeight: 700,
                  color: 'var(--dn-on-surface)',
                  margin: 0,
                }}
              >
                אין כרגע אירועים להצגה
              </h2>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 13,
                  color: 'var(--dn-on-surface-variant)',
                  margin: 0,
                  maxWidth: 280,
                  lineHeight: 1.5,
                }}
              >
                נחפש שוב מאוחר יותר או אפשר לרענן עכשיו כדי לבדוק אם עלו אירועים חדשים.
              </p>
              <button
                onClick={() => refetch()}
                style={{
                  paddingLeft: 24,
                  paddingRight: 24,
                  paddingTop: 10,
                  paddingBottom: 10,
                  borderRadius: 999,
                  border: 'none',
                  backgroundColor: 'var(--dn-primary)',
                  color: '#fff',
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                רענן אירועים
              </button>
            </motion.div>
          )}

          {!isLoading && !isError && events && (
            <div>
              {events.map((event, idx) => (
                <EventCard key={event.id} event={event} index={idx} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
