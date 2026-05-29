import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserPrefsStore } from '../store/userPrefs';
import type { City } from '../types';

interface OnboardingScreenProps {
  onDone: () => void;
}

// Real heartbeat (slowed for emotional warmth): lub at 8%, dub at 17%, then long diastole.
// Matches the rhythm used by the result/saved cards across the app.
const HEARTBEAT_TIMES = [0, 0.08, 0.17, 0.3, 0.4, 1];
const HEARTBEAT_DURATION = 4;

const PARTICLE_COUNT = 22;
const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: 2 + Math.random() * 3,
  delay: Math.random() * 4,
  duration: 5 + Math.random() * 5,
}));

const CITY_OPTIONS: { id: City; name: string }[] = [
  { id: 'tel-aviv',      name: 'תל אביב'       },
  { id: 'jerusalem',     name: 'ירושלים'        },
  { id: 'haifa',         name: 'חיפה'           },
  { id: 'herzliya',      name: 'הרצליה'         },
  { id: 'netanya',       name: 'נתניה'          },
  { id: 'raanana',       name: 'רעננה'          },
  { id: 'ramat-gan',     name: 'רמת גן'         },
  { id: 'rishon-lezion', name: 'ראשון לציון'    },
  { id: 'rehovot',       name: 'רחובות'         },
  { id: 'modiin',        name: 'מודיעין'        },
  { id: 'beer-sheva',    name: 'באר שבע'        },
  { id: 'ashdod',        name: 'אשדוד'          },
  { id: 'ashkelon',      name: 'אשקלון'         },
  { id: 'eilat',         name: 'אילת'           },
  { id: 'tiberias',      name: 'טבריה'          },
  { id: 'nahariya',      name: 'נהריה'          },
  { id: 'nazareth',      name: 'נצרת'           },
];

const FEATURES = [
  { icon: 'auto_awesome',          text: 'קונסיירז׳ AI שמתאים דייטים לטעם שלכם' },
  { icon: 'explore',               text: 'מאות מקומות מרחבי ישראל' },
  { icon: 'favorite',              text: 'שמרו תוכניות וצרו זיכרונות משותפים' },
  { icon: 'local_fire_department', text: 'אירועים ומה שחם עכשיו בסביבה' },
];

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 48 : -48, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const } },
  exit:   (dir: number) => ({ x: dir > 0 ? -48 : 48, opacity: 0, transition: { duration: 0.28, ease: [0.4, 0, 1, 1] as const } }),
};

interface HeroIconProps { icon: string }

function HeroIcon({ icon }: HeroIconProps) {
  return (
    <div style={{ position: 'relative', width: 112, height: 112, marginBottom: 4 }}>
      {/* Outer ripple — synced to heartbeat */}
      <motion.div
        animate={{
          scale: [0.85, 1.0, 0.92, 1.05, 1.18, 1.18],
          opacity: [0, 0.35, 0.18, 0.28, 0, 0],
        }}
        transition={{
          duration: HEARTBEAT_DURATION,
          ease: 'easeOut',
          repeat: Infinity,
          times: HEARTBEAT_TIMES,
        }}
        style={{
          position: 'absolute', inset: 0,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,178,190,0.45) 0%, rgba(255,178,190,0) 70%)',
          pointerEvents: 'none',
        }}
      />
      {/* Inner solid circle — beats */}
      <motion.div
        animate={{ scale: [1, 1.07, 0.99, 1.05, 1, 1] }}
        transition={{
          duration: HEARTBEAT_DURATION,
          ease: 'easeInOut',
          repeat: Infinity,
          times: HEARTBEAT_TIMES,
        }}
        style={{
          position: 'absolute', inset: 12,
          borderRadius: '50%',
          background: 'var(--gradient-brand)',
          boxShadow: '0 14px 40px rgba(112,35,54,0.45), inset 0 0 24px rgba(255,255,255,0.10)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <span
          className="material-symbols-outlined"
          style={{
            fontSize: 44,
            color: '#fff',
            fontVariationSettings: "'FILL' 1",
            filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.3))',
          }}
        >
          {icon}
        </span>
      </motion.div>
    </div>
  );
}

export function OnboardingScreen({ onDone }: OnboardingScreenProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [userNameInput, setUserNameInput] = useState('');
  const [partnerNameInput, setPartnerNameInput] = useState('');
  const [selectedCity, setSelectedCity] = useState<City>('tel-aviv');

  const { setUserName, setPartnerName, setCity, completeOnboarding } = useUserPrefsStore();

  const totalSteps = 3;

  const goNext = () => { setDirection(1); setStep((s) => s + 1); };
  const goBack = () => { setDirection(-1); setStep((s) => s - 1); };

  const persist = () => {
    if (userNameInput.trim())    setUserName(userNameInput.trim());
    if (partnerNameInput.trim()) setPartnerName(partnerNameInput.trim());
    setCity(selectedCity);
    completeOnboarding();
    onDone();
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9000,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        overflow: 'hidden',
        backgroundColor: '#0a0408',
        direction: 'rtl',
      }}
    >
      {/* Background gradients */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(160deg, #1a0810 0%, #0d0408 40%, #1a0c0a 70%, #0a0408 100%)',
      }} />
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(112,35,54,0.38) 0%, rgba(142,58,77,0.12) 50%, transparent 75%)',
        pointerEvents: 'none',
      }} />

      {/* Floating particles */}
      {particles.map((p) => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.x}%`, top: `${p.y}%`,
            width: p.size, height: p.size,
            borderRadius: '50%',
            backgroundColor: '#ffb2be',
            opacity: 0,
            animation: `float-particle ${p.duration}s ease-in-out ${p.delay}s infinite`,
            pointerEvents: 'none',
          }}
        />
      ))}

      {/* Content container */}
      <div
        style={{
          position: 'relative', zIndex: 10,
          width: '100%', maxWidth: 430, height: '100%',
          display: 'flex', flexDirection: 'column',
        }}
      >
        {/* Top bar: progress + skip */}
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 22px',
            paddingTop: 'calc(14px + env(safe-area-inset-top))',
          }}
        >
          <div style={{ display: 'flex', gap: 7 }}>
            {Array.from({ length: totalSteps }).map((_, i) => (
              <motion.div
                key={i}
                animate={{
                  width: i === step ? 26 : 7,
                  backgroundColor: i === step ? '#ffb2be' : 'rgba(255,178,190,0.25)',
                }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                style={{ height: 5, borderRadius: 99 }}
              />
            ))}
          </div>

          <button
            onClick={persist}
            style={{
              background: 'none', border: 'none',
              color: 'rgba(255,178,190,0.65)',
              fontSize: 14, fontWeight: 600,
              fontFamily: 'var(--font-body)',
              cursor: 'pointer',
              padding: '6px 10px',
              borderRadius: 999,
            }}
          >
            דלג
          </button>
        </div>

        {/* Brand */}
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
          paddingTop: 8, paddingBottom: 4,
        }}>
          <span style={{
            fontFamily: 'var(--font-display)',
            fontSize: 30, fontWeight: 800,
            color: '#ffffff',
            letterSpacing: '-0.02em',
            textShadow: '0 4px 24px rgba(112,35,54,0.55)',
            direction: 'ltr',
          }}>
            DateNight
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 22, height: 1, background: 'rgba(255,178,190,0.32)' }} />
            <span style={{
              fontFamily: 'var(--font-body)',
              fontSize: 12, fontWeight: 600,
              color: 'rgba(255,178,190,0.72)',
              letterSpacing: '0.08em',
            }}>
              ברוכים הבאים
            </span>
            <div style={{ width: 22, height: 1, background: 'rgba(255,178,190,0.32)' }} />
          </div>
        </div>

        {/* Step content */}
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              style={{
                position: 'absolute', inset: 0,
                padding: '0 24px',
                display: 'flex', flexDirection: 'column',
                overflowY: 'auto',
              }}
            >
              {/* ── Step 0: Names ── */}
              {step === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 28, paddingTop: 18, paddingBottom: 24 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14 }}>
                    <HeroIcon icon="favorite" />
                    <h2 style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 28, fontWeight: 800,
                      color: '#ffffff', margin: 0,
                      textShadow: '0 2px 16px rgba(0,0,0,0.4)',
                      letterSpacing: '-0.01em',
                    }}>
                      בואו נכיר
                    </h2>
                    <p style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 15.5,
                      color: 'rgba(255,178,190,0.78)',
                      margin: 0, lineHeight: 1.55,
                      maxWidth: 320,
                    }}>
                      ספרו לנו את השמות — נשתמש בהם כדי להתאים אישית את החוויה.
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                    <FieldInput
                      label="השם שלי"
                      value={userNameInput}
                      onChange={setUserNameInput}
                      placeholder="למשל: דנה"
                      icon="person"
                    />
                    <FieldInput
                      label="שם הפרטנר/ית שלי"
                      value={partnerNameInput}
                      onChange={setPartnerNameInput}
                      placeholder="למשל: יוסי"
                      icon="favorite"
                    />
                    <p style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 12.5,
                      color: 'rgba(255,178,190,0.55)',
                      margin: '4px 0 0', textAlign: 'center',
                    }}>
                      הכל אופציונלי — אפשר להוסיף מאוחר יותר בהגדרות.
                    </p>
                  </div>
                </div>
              )}

              {/* ── Step 1: City ── */}
              {step === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 22, paddingTop: 18, paddingBottom: 24 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14 }}>
                    <HeroIcon icon="location_on" />
                    <h2 style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 28, fontWeight: 800,
                      color: '#ffffff', margin: 0,
                      textShadow: '0 2px 16px rgba(0,0,0,0.4)',
                      letterSpacing: '-0.01em',
                    }}>
                      איפה אתם?
                    </h2>
                    <p style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 15.5,
                      color: 'rgba(255,178,190,0.78)',
                      margin: 0, lineHeight: 1.55,
                      maxWidth: 320,
                    }}>
                      בחרו עיר מגורים — נשלוף מקומות נהדרים בסביבה.
                    </p>
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 9,
                    maxHeight: 'calc(100vh - 420px)',
                    minHeight: 200,
                    overflowY: 'auto',
                    paddingBottom: 6,
                  }}>
                    {CITY_OPTIONS.map(({ id, name }) => {
                      const active = selectedCity === id;
                      return (
                        <motion.button
                          key={id}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => setSelectedCity(id)}
                          style={{
                            padding: '13px 6px',
                            borderRadius: 14,
                            border: `1.5px solid ${active ? 'rgba(255,178,190,0.8)' : 'rgba(255,178,190,0.18)'}`,
                            background: active
                              ? 'linear-gradient(135deg, rgba(112,35,54,0.65) 0%, rgba(142,58,77,0.5) 100%)'
                              : 'rgba(255,255,255,0.045)',
                            color: active ? '#ffd9de' : 'rgba(255,255,255,0.78)',
                            fontSize: 13.5,
                            fontWeight: active ? 700 : 500,
                            fontFamily: 'var(--font-body)',
                            cursor: 'pointer',
                            transition: 'background 0.15s, color 0.15s, border-color 0.15s',
                            textAlign: 'center',
                            boxShadow: active ? '0 4px 16px rgba(112,35,54,0.35)' : 'none',
                          }}
                        >
                          {name}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Step 2: Features ── */}
              {step === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingTop: 18, paddingBottom: 24 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14 }}>
                    <HeroIcon icon="auto_awesome" />
                    <h2 style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 28, fontWeight: 800,
                      color: '#ffffff', margin: 0,
                      textShadow: '0 2px 16px rgba(0,0,0,0.4)',
                      letterSpacing: '-0.01em',
                    }}>
                      הכל מוכן
                    </h2>
                    <p style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 15.5,
                      color: 'rgba(255,178,190,0.78)',
                      margin: 0, lineHeight: 1.55,
                      maxWidth: 320,
                    }}>
                      הנה מה שמחכה לכם ב-DateNight.
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {FEATURES.map(({ icon, text }, i) => (
                      <motion.div
                        key={icon}
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.09, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 14,
                          padding: '14px 16px',
                          borderRadius: 16,
                          backgroundColor: 'rgba(255,255,255,0.055)',
                          border: '1px solid rgba(255,178,190,0.16)',
                          backdropFilter: 'blur(8px)',
                        }}
                      >
                        <div style={{
                          width: 38, height: 38, borderRadius: '50%',
                          background: 'rgba(112,35,54,0.45)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0,
                          border: '1px solid rgba(255,178,190,0.25)',
                        }}>
                          <span className="material-symbols-outlined" style={{
                            fontSize: 22, color: '#ffd9de',
                            fontVariationSettings: "'FILL' 1",
                          }}>
                            {icon}
                          </span>
                        </div>
                        <span style={{
                          fontFamily: 'var(--font-body)',
                          fontSize: 14.5, fontWeight: 500,
                          color: 'rgba(255,255,255,0.92)',
                          lineHeight: 1.4,
                        }}>
                          {text}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom actions */}
        <div style={{
          padding: '16px 22px',
          paddingBottom: 'calc(26px + env(safe-area-inset-bottom))',
          display: 'flex', flexDirection: 'column', gap: 10,
          background: 'linear-gradient(to top, rgba(10,4,8,0.95) 30%, rgba(10,4,8,0) 100%)',
        }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={step < totalSteps - 1 ? goNext : persist}
            style={{
              width: '100%',
              padding: '17px',
              borderRadius: 18,
              background: 'var(--gradient-brand)',
              border: 'none',
              color: '#ffffff',
              fontSize: 17, fontWeight: 700,
              fontFamily: 'var(--font-body)',
              cursor: 'pointer',
              boxShadow: '0 10px 32px rgba(112,35,54,0.5), inset 0 1px 0 rgba(255,255,255,0.15)',
              letterSpacing: '0.02em',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            {step < totalSteps - 1 ? 'המשך' : 'בואו נתחיל!'}
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
              {step < totalSteps - 1 ? 'arrow_back' : 'favorite'}
            </span>
          </motion.button>

          {step > 0 && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={goBack}
              style={{
                width: '100%',
                padding: '11px',
                borderRadius: 18,
                background: 'transparent',
                border: '1px solid rgba(255,178,190,0.22)',
                color: 'rgba(255,178,190,0.7)',
                fontSize: 14.5, fontWeight: 600,
                fontFamily: 'var(--font-body)',
                cursor: 'pointer',
              }}
            >
              חזור
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}

interface FieldInputProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  icon: string;
}

function FieldInput({ label, value, onChange, placeholder, icon }: FieldInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{
        fontFamily: 'var(--font-body)',
        fontSize: 13, fontWeight: 700,
        color: 'rgba(255,178,190,0.85)',
        letterSpacing: '0.02em',
        paddingInlineStart: 4,
      }}>
        {label}
      </label>
      <div style={{ position: 'relative' }}>
        <span
          className="material-symbols-outlined"
          style={{
            position: 'absolute',
            insetInlineStart: 16,
            top: '50%', transform: 'translateY(-50%)',
            fontSize: 20,
            color: focused ? '#ffb2be' : 'rgba(255,178,190,0.5)',
            fontVariationSettings: "'FILL' 1",
            pointerEvents: 'none',
            transition: 'color 0.2s',
          }}
        >
          {icon}
        </span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          dir="rtl"
          style={{
            width: '100%',
            padding: '17px 18px',
            paddingInlineStart: 48,
            borderRadius: 16,
            border: `1.5px solid ${focused ? 'rgba(255,178,190,0.7)' : 'rgba(255,178,190,0.22)'}`,
            backgroundColor: focused ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.055)',
            color: '#ffffff',
            fontSize: 17,
            fontWeight: 500,
            fontFamily: 'var(--font-body)',
            outline: 'none',
            boxSizing: 'border-box',
            transition: 'border-color 0.2s, background-color 0.2s, box-shadow 0.2s',
            boxShadow: focused ? '0 0 0 4px rgba(255,178,190,0.10)' : 'none',
          }}
        />
      </div>
    </div>
  );
}
