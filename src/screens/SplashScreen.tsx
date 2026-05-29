import { useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';

interface SplashScreenProps {
  onDone: () => void;
  fast?: boolean;
}

const PARTICLE_COUNT = 24;

function createParticles() {
  return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 2 + Math.random() * 4,
    delay: Math.random() * 3,
    duration: 3 + Math.random() * 4,
  }));
}

export function SplashScreen({ onDone, fast = true }: SplashScreenProps) {
  const duration = fast ? 1000 : 2800;
  const particles = useMemo(() => createParticles(), []);

  useEffect(() => {
    const t = setTimeout(onDone, duration);
    return () => clearTimeout(t);
  }, [onDone, duration]);

  return (
    <motion.div
      onClick={onDone}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        cursor: 'pointer',
        userSelect: 'none',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0a0408',
      }}
    >
      {/* Cinematic background — dark romantic */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(160deg, #1a0810 0%, #0d0408 40%, #1a0c0a 70%, #0a0408 100%)',
          animation: 'ken-burns 14s ease-out forwards',
        }}
      />

      {/* Deep wine-rose radial glow */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(112,35,54,0.35) 0%, rgba(142,58,77,0.12) 45%, transparent 75%)',
        pointerEvents: 'none',
      }} />

      {/* Dark overlay for drama */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(0,0,0,0.45)',
        pointerEvents: 'none',
      }} />

      {/* Floating particles */}
      {particles.map((p) => {
        // Every other particle starts immediately (no delay) so the screen isn't empty at first.
        const immediateStart = p.id % 2 === 0;
        const effectiveDelay = immediateStart ? 0 : p.delay;
        return (
          <div
            key={p.id}
            style={{
              position: 'absolute',
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              borderRadius: '50%',
              backgroundColor: '#ffb2be',
              // animation-fill-mode: backwards keeps opacity: 0 during the delay
              // but for immediate-start particles we jump straight in.
              animation: `float-particle ${p.duration}s ease-in-out ${effectiveDelay}s infinite`,
              animationFillMode: immediateStart ? 'none' : 'backwards',
            }}
          />
        );
      })}

      {/* Main content */}
      <div style={{
        position: 'relative',
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 20,
      }}>
        {/* Brand name */}
        <motion.h1
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{
            fontFamily: "'Heebo', sans-serif",
            fontSize: 52,
            fontWeight: 700,
            color: '#ffffff',
            letterSpacing: '-0.02em',
            lineHeight: 1,
            textShadow: '0 4px 32px rgba(112,35,54,0.6)',
            direction: 'ltr',
          }}
        >
          DateNight
        </motion.h1>

        {/* Tagline with shimmer */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.7 }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ width: 28, height: 1, background: 'rgba(255,178,190,0.4)' }} />
          <span style={{
            fontFamily: "'Heebo', sans-serif",
            fontSize: 15,
            fontWeight: 400,
            color: 'rgba(255,178,190,0.85)',
            letterSpacing: '0.06em',
          }}>
            תכנן את הרגע המושלם
          </span>
          <div style={{ width: 28, height: 1, background: 'rgba(255,178,190,0.4)' }} />
        </motion.div>
      </div>

      {/* Pulse dots at bottom */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.5 }}
        style={{
          position: 'absolute',
          bottom: 80,
          display: 'flex',
          gap: 8,
          alignItems: 'center',
        }}
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: '#702336',
              opacity: 0.4,
              animation: `fade-in-up 1.2s ease-in-out ${i * 0.2}s infinite alternate`,
            }}
          />
        ))}
      </motion.div>
    </motion.div>
  );
}
