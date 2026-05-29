import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserPrefsStore } from '../store/userPrefs';
import { usePlansStore } from '../store/plans';
import type { AppTheme } from '../store/userPrefs';
import { PrivacyPolicyScreen } from './PrivacyPolicyScreen';
import { CURATED_VENUES } from '../data/curated/index';
import { usePWAInstall } from '../hooks/usePWAInstall';

const _venueNameCache = new Map<string, string>(
  CURATED_VENUES.map((v) => [String(v.id), v.name]),
);

const AVATAR_EMOJIS = [
  '🧑', '👩', '👨', '🧔', '👸', '🤴', '🧝', '🦸',
  '🦊', '🐱', '🌸', '⭐', '🦋', '🐸', '🎭', '🦁',
  '🐻', '🐼', '🦄', '🌺', '🍀', '🌙', '☀️', '🎸',
];

function daysTogether(isoDate: string): number {
  const start = new Date(isoDate);
  const today = new Date();
  return Math.max(0, Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}

function getWeekNumber(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7) + d.getFullYear() * 100;
}

function computeStreak(timestamps: Record<string, number>): number {
  if (Object.keys(timestamps).length === 0) return 0;
  const weeks = Array.from(new Set(Object.values(timestamps).map(getWeekNumber))).sort((a, b) => b - a);
  const currentWeek = getWeekNumber(Date.now());
  let streak = 0;
  let expected = weeks[0] === currentWeek || weeks[0] === currentWeek - 1 ? weeks[0] : -1;
  if (expected === -1) return 0;
  for (const week of weeks) {
    if (week === expected) { streak++; expected--; }
    else if (week < expected) break;
  }
  return streak;
}


function EmojiPickerModal({
  title, current, onSelect, onClose,
}: {
  title: string; current: string; onSelect: (emoji: string) => void; onClose: () => void;
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        backgroundColor: 'rgba(0,0,0,0.45)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: '430px',
          backgroundColor: 'var(--dn-surface-container-lowest)',
          borderRadius: '36px 36px 0 0',
          padding: '24px 20px', paddingBottom: '36px',
          boxShadow: '0 -8px 40px rgba(112,35,54,0.12)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ flex: 1, fontSize: '16px', fontWeight: 700, color: 'var(--dn-on-surface)', fontFamily: 'var(--font-display)' }}>
            {title}
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--dn-on-surface-variant)', padding: '4px', fontSize: 20 }}
          >
            ✕
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '10px' }}>
          {AVATAR_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => { onSelect(emoji); onClose(); }}
              style={{
                fontSize: '28px', padding: '10px', borderRadius: '14px',
                border: `2px solid ${emoji === current ? 'var(--dn-primary)' : 'transparent'}`,
                backgroundColor: emoji === current ? 'rgba(142,58,77,0.15)' : 'var(--dn-surface-container)',
                cursor: 'pointer', lineHeight: 1, transition: 'all 0.15s',
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// Monochrome icon components
function HeartIcon({ filled }: { filled?: boolean }) {
  return (
    <span
      className="material-symbols-outlined"
      style={{ fontSize: 20, color: 'var(--dn-on-surface)', fontVariationSettings: filled ? "'FILL' 1" : "'FILL' 0" }}
    >
      favorite
    </span>
  );
}

function BlockIcon() {
  return (
    <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--dn-on-surface)' }}>
      block
    </span>
  );
}

function HomeIcon() {
  return (
    <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--dn-on-surface)' }}>
      home
    </span>
  );
}

function DeleteIcon() {
  return (
    <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--dn-on-surface-variant)' }}>
      delete
    </span>
  );
}

// Staggered section card animation
const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.35, ease: 'easeOut' as const, delay: i * 0.05 },
  }),
};

function getVenueName(id: string): string {
  const clean = id.replace(/^(node|way|relation)\//, '');
  return _venueNameCache.get(clean) ?? _venueNameCache.get(id) ?? `מקום #${clean.slice(-5)}`;
}

export function ProfileScreen() {
  const {
    userName, partnerName,
    avatarEmoji, partnerAvatarEmoji,
    relationshipStartDate, theme, notificationsEnabled,
    kosherOnly, shabbatOnly,
    homeLocationName, homeLat, homeLng, likedVenueIds, dislikedVenueIds, profilePhotos,
    setUserName, setPartnerName,
    setAvatarEmoji, setPartnerAvatarEmoji,
    setRelationshipStartDate, setTheme, setNotificationsEnabled,
    setKosherOnly, setShabbatOnly,
    setHomeLocation, removeLikedVenue, removeDislikedVenue, addProfilePhoto, removeProfilePhoto,
    resetOnboarding,
  } = useUserPrefsStore();

  const {
    savedPlanIds, skippedPlanIds, blockedVenueIds, completedDateIds,
    completedDateTimestamps,
    clearHistory, unblockVenue,
  } = usePlansStore();

  const { canInstall, triggerInstall } = usePWAInstall();
  const streak = useMemo(() => computeStreak(completedDateTimestamps ?? {}), [completedDateTimestamps]);

  const [avatarPickerFor, setAvatarPickerFor] = useState<'self' | 'partner' | null>(null);
  const [editingDate, setEditingDate] = useState(false);
  const [editingHome, setEditingHome] = useState(false);
  const [editingNames, setEditingNames] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [homeInput, setHomeInput] = useState(homeLocationName);
  const [userNameInput, setUserNameInput] = useState(userName);
  const [partnerNameInput, setPartnerNameInput] = useState(partnerName);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Carousel state for hero section
  const [carouselIdx, setCarouselIdx] = useState(0);
  const CAROUSEL_PHOTOS = [
    'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=600&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1516589091380-5d8e87df6999?w=600&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1474552226712-ac0f0961a954?w=600&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=600&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=600&q=80&auto=format&fit=crop',
  ] as const;
  useEffect(() => {
    const timer = setInterval(() => {
      setCarouselIdx((prev) => (prev + 1) % CAROUSEL_PHOTOS.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [CAROUSEL_PHOTOS.length]);

  const [galleryIdx, setGalleryIdx] = useState(0);
  const heroCaptions = [
    'הדייט המושלם מתחיל ברגע קטן',
    'כמה קל לצבור חוויות כשבוחרים נכון',
    'עוד ערב טוב שנכנס ללב',
    'זיכרונות יפים נבנים מהפשטות',
    'כל תמונה כאן היא סיפור של ביחד',
    'יש רגעים שפשוט לא שוכחים',
  ] as const;
  const galleryCaptions = [
    'ערב שנשאר בזיכרון',
    'רגע קטן של אושר גדול',
    'ביחד זה מרגיש מדויק',
    'עוד זיכרון יפה שלנו',
    'האור הכי יפה הוא אתם',
    'תמונה של לב פתוח',
    'כאן התחיל חיוך חדש',
    'הזמן עוצר כשכיף לנו',
  ] as const;
  const dislikedAllIds = useMemo(
    () => Array.from(new Set([...blockedVenueIds, ...dislikedVenueIds])),
    [blockedVenueIds, dislikedVenueIds]
  );

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);
  const safeGalleryIdx = Math.min(galleryIdx, Math.max(0, profilePhotos.length - 1));

  const saveHome = () => {
    const trimmed = homeInput.trim();
    if (trimmed) {
      const keepExistingCoords = trimmed === homeLocationName && homeLat != null && homeLng != null;
      setHomeLocation(trimmed, keepExistingCoords ? homeLat : null, keepExistingCoords ? homeLng : null);
      showToast(keepExistingCoords ? '✓ מיקום הבית נשמר' : '✓ שם הבית נשמר בלי נקודת מפה');
    }
    setEditingHome(false);
  };

  const saveNames = () => {
    setUserName(userNameInput.trim());
    setPartnerName(partnerNameInput.trim());
    setEditingNames(false);
    showToast('✓ השמות נשמרו');
  };

  const together = relationshipStartDate ? daysTogether(relationshipStartDate) : null;
  // untilAnniv removed — no longer shown in hero

  const handleShareCouple = async () => {
    const prefs = useUserPrefsStore.getState();
    const payload = {
      n1: prefs.userName,
      n2: prefs.partnerName,
      t: prefs.transport,
      b: prefs.budget,
      m: prefs.moods,
      k: prefs.kosherOnly,
    };
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    const shareUrl = `${window.location.origin}${window.location.pathname}?couple=${encoded}`;

    const n1 = prefs.userName || 'אנחנו';
    const n2 = prefs.partnerName;
    const nameStr = n2 ? `${n1} ו${n2}` : n1;
    const text = `💞 DateNight — ${nameStr} מזמינים אותך לתכנן דייט ביחד!\n\nהצטרפו לתכנון: ${shareUrl}`;

    try {
      if (navigator.share) {
        await navigator.share({ title: 'DateNight — תכנון דייט זוגי', text, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(text);
        showToast('✓ הקישור הועתק ללוח');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        showToast('✓ הקישור הועתק ללוח');
      } catch {
        showToast('לא ניתן לשתף — נסה ידנית');
      }
    }
  };

  const handlePhotosPicked = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const selected = Array.from(files).slice(0, 10);
    for (const file of selected) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
      if (dataUrl) addProfilePhoto(dataUrl);
    }
    showToast('✓ התמונות נשמרו בגלריה');
  };

  if (showPrivacyPolicy) {
    return <PrivacyPolicyScreen onBack={() => setShowPrivacyPolicy(false)} />;
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--dn-background)', overflow: 'hidden' }}>
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            style={{
              position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)',
              backgroundColor: 'var(--dn-surface-container-highest)', color: 'var(--dn-on-surface)',
              padding: '10px 20px', borderRadius: 999, fontSize: 14, fontWeight: 600,
              zIndex: 2000, boxShadow: '0 4px 20px rgba(112,35,54,0.15)',
              fontFamily: 'var(--font-body)', pointerEvents: 'none', whiteSpace: 'nowrap',
              border: '1px solid var(--dn-outline-variant)',
            }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Emoji picker */}
      {avatarPickerFor && (
        <EmojiPickerModal
          title={avatarPickerFor === 'self' ? "בחר/י אימוג'י" : "אימוג'י לפרטנר"}
          current={avatarPickerFor === 'self' ? avatarEmoji : partnerAvatarEmoji}
          onSelect={avatarPickerFor === 'self' ? setAvatarEmoji : setPartnerAvatarEmoji}
          onClose={() => setAvatarPickerFor(null)}
        />
      )}

      {/* Header */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 40,
        backgroundColor: 'var(--bg-glass)', backdropFilter: 'blur(16px)',
        boxShadow: '0 4px 30px rgba(216,75,97,0.08)',
        flexShrink: 0,
      }}>
        <div style={{
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          paddingLeft: 16, paddingRight: 16, height: 64,
        }}>
          <h1 style={{
            fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700,
            color: 'var(--dn-primary)', margin: 0, letterSpacing: '0.08em', textTransform: 'uppercase',
          }}>
            הפרופיל שלנו
          </h1>
        </div>
      </header>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 24 }}>
        <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 32 }}>

          {/* ── 0: Profile Hero Card ── */}
          <motion.section
            custom={0}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            style={{ borderRadius: 24, overflow: 'hidden', boxShadow: '0 8px 40px rgba(112,35,54,0.28)' }}
          >
            {/* Hero container */}
            <div style={{
              height: 280,
              background: 'linear-gradient(135deg, #4a1a2e 0%, #702336 40%, #8e3a4d 70%, #5a1528 100%)',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-end',
              overflow: 'hidden',
            }}>
              {/* Photo carousel — fills entire background */}
              <AnimatePresence mode="wait">
                <motion.img
                  key={carouselIdx}
                  src={CAROUSEL_PHOTOS[carouselIdx]}
                  alt=""
                  loading="lazy"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.55 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.9, ease: 'easeInOut' as const }}
                  style={{
                    position: 'absolute', inset: 0,
                    width: '100%', height: '100%',
                    objectFit: 'cover',
                    pointerEvents: 'none',
                  }}
                />
              </AnimatePresence>

              {/* Dark gradient overlay so text is legible */}
              <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to bottom, rgba(74,26,46,0.30) 0%, rgba(74,26,46,0.10) 40%, rgba(74,26,46,0.75) 100%)',
                pointerEvents: 'none',
              }} />

              {/* Carousel dot indicators */}
              <div style={{
                position: 'absolute', bottom: 88, left: '50%', transform: 'translateX(-50%)',
                display: 'flex', gap: 5, zIndex: 2,
              }}>
                {CAROUSEL_PHOTOS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCarouselIdx(i)}
                    style={{
                      width: i === carouselIdx ? 16 : 6,
                      height: 6,
                      borderRadius: 3,
                      background: i === carouselIdx ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.45)',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      transition: 'width 0.3s ease, background 0.3s ease',
                    }}
                  />
                ))}
              </div>

              {/* Bottom: caption + days counter */}
              <div style={{
                position: 'relative', zIndex: 2,
                width: '100%',
                padding: '0 20px 16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
              }}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`hero-caption-${carouselIdx}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    style={{
                      textAlign: 'center',
                      color: '#fff',
                      fontFamily: 'var(--font-display)',
                      fontSize: 19,
                      fontWeight: 700,
                      letterSpacing: '0.01em',
                      lineHeight: 1.35,
                      textShadow: '0 2px 12px rgba(0,0,0,0.45)',
                      maxWidth: 320,
                    }}
                  >
                    {heroCaptions[carouselIdx % heroCaptions.length]}
                  </motion.div>
                </AnimatePresence>

                {together !== null && (
                  <div style={{
                    display: 'inline-flex', alignItems: 'center',
                    background: 'rgba(255,255,255,0.18)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255,255,255,0.30)',
                    borderRadius: 999,
                    padding: '4px 12px',
                    fontSize: 12, fontWeight: 600,
                    color: '#fff',
                    fontFamily: 'var(--font-body)',
                    textShadow: '0 1px 3px rgba(0,0,0,0.4)',
                  }}>
                    יחד {together.toLocaleString('he-IL')} ימים
                  </div>
                )}
              </div>
            </div>
          </motion.section>

          {/* ── 1: Names ── */}
          <motion.section
            custom={1}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--dn-on-surface)' }}>people</span>
                <h3 style={{
                  fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600,
                  color: 'var(--dn-on-surface)', margin: 0, direction: 'rtl',
                }}>
                  השמות שלנו
                </h3>
              </div>
              {!editingNames && (
                <motion.button
                  whileTap={{ scale: 0.93 }}
                  onClick={() => { setUserNameInput(userName); setPartnerNameInput(partnerName); setEditingNames(true); }}
                  style={{
                    background: 'none', border: '1px solid var(--dn-outline-variant)', borderRadius: 99,
                    color: 'var(--dn-on-surface)', fontSize: 13, fontWeight: 600,
                    padding: '5px 14px', cursor: 'pointer', fontFamily: 'var(--font-body)',
                  }}
                >
                  ערוך
                </motion.button>
              )}
            </div>
            <div style={{
              padding: '16px',
              backgroundColor: 'var(--dn-surface-container-lowest)',
              borderRadius: 16, border: '1px solid var(--dn-outline-variant)',
              boxShadow: '0 4px 30px rgba(216,75,97,0.04)',
            }}>
              {editingNames ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--dn-on-surface-variant)', marginBottom: 4, fontFamily: 'var(--font-body)' }}>
                        השם שלי
                      </div>
                      <input
                        value={userNameInput}
                        onChange={(e) => setUserNameInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') saveNames(); if (e.key === 'Escape') setEditingNames(false); }}
                        placeholder="השם שלי"
                        dir="rtl"
                        style={{
                          width: '100%', background: 'var(--dn-surface-container)',
                          border: '1.5px solid var(--dn-primary)', borderRadius: 10,
                          color: 'var(--dn-on-surface)', fontSize: 14,
                          padding: '8px 10px', fontFamily: 'var(--font-body)', outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--dn-on-surface-variant)', marginBottom: 4, fontFamily: 'var(--font-body)' }}>
                        שם פרטנר/ית
                      </div>
                      <input
                        value={partnerNameInput}
                        onChange={(e) => setPartnerNameInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') saveNames(); if (e.key === 'Escape') setEditingNames(false); }}
                        placeholder="שם הפרטנר/ית"
                        dir="rtl"
                        style={{
                          width: '100%', background: 'var(--dn-surface-container)',
                          border: '1.5px solid var(--dn-primary)', borderRadius: 10,
                          color: 'var(--dn-on-surface)', fontSize: 14,
                          padding: '8px 10px', fontFamily: 'var(--font-body)', outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <motion.button
                      whileTap={{ scale: 0.93 }}
                      onClick={saveNames}
                      style={{
                        flex: 1, background: 'var(--dn-primary)', border: 'none', borderRadius: 10,
                        color: '#fff', fontSize: 13, fontWeight: 700,
                        padding: '9px', cursor: 'pointer', fontFamily: 'var(--font-body)',
                      }}
                    >
                      שמור
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.93 }}
                      onClick={() => setEditingNames(false)}
                      style={{
                        background: 'none', border: '1px solid var(--dn-outline-variant)', borderRadius: 10,
                        color: 'var(--dn-on-surface-variant)', fontSize: 13,
                        padding: '9px 16px', cursor: 'pointer', fontFamily: 'var(--font-body)',
                      }}
                    >
                      ביטול
                    </motion.button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 12 }}>
                  {/* My avatar + name */}
                  <button
                    onClick={() => setAvatarPickerFor('self')}
                    style={{
                      flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                      padding: '12px 8px', borderRadius: 12,
                      backgroundColor: 'var(--dn-surface-container)',
                      border: 'none', cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontSize: 32, lineHeight: 1 }}>{avatarEmoji}</span>
                    <span style={{
                      fontSize: 14, fontWeight: 600, color: 'var(--dn-on-surface)',
                      fontFamily: 'var(--font-body)', direction: 'rtl', textAlign: 'center',
                    }}>
                      {userName || 'אני'}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--dn-on-surface-variant)', fontFamily: 'var(--font-body)' }}>
                      שנה אימוג׳י
                    </span>
                  </button>
                  {/* Heart divider */}
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1", fontSize: 24, color: 'var(--dn-primary)' }}>favorite</span>
                  </div>
                  {/* Partner avatar + name */}
                  <button
                    onClick={() => setAvatarPickerFor('partner')}
                    style={{
                      flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                      padding: '12px 8px', borderRadius: 12,
                      backgroundColor: 'var(--dn-surface-container)',
                      border: 'none', cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontSize: 32, lineHeight: 1 }}>{partnerAvatarEmoji}</span>
                    <span style={{
                      fontSize: 14, fontWeight: 600, color: 'var(--dn-on-surface)',
                      fontFamily: 'var(--font-body)', direction: 'rtl', textAlign: 'center',
                    }}>
                      {partnerName || 'פרטנר/ית'}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--dn-on-surface-variant)', fontFamily: 'var(--font-body)' }}>
                      שנה אימוג׳י
                    </span>
                  </button>
                </div>
              )}
            </div>
          </motion.section>

          {/* ── 2: Activity Stats ── */}
          <motion.section
            custom={2}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <h3 style={{
              fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600,
              color: 'var(--dn-on-surface)', margin: 0, direction: 'rtl',
            }}>
              פעילות
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
              {[
                { count: savedPlanIds.length,     iconName: 'bookmark',    label: 'שמורים'  },
                { count: completedDateIds.length,  iconName: 'favorite',    label: 'הושלמו'  },
                { count: skippedPlanIds.length,    iconName: 'skip_next',   label: 'דולגו'   },
                { count: blockedVenueIds.length,   iconName: 'block',       label: 'חסומים'  },
              ].map(({ count, iconName, label }) => (
                <div key={label} style={{
                  backgroundColor: 'var(--dn-surface-container-lowest)',
                  borderRadius: 16, border: '1px solid var(--dn-outline-variant)',
                  padding: '12px 6px', textAlign: 'center',
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--dn-on-surface)', marginBottom: 4, display: 'block' }}>
                    {iconName}
                  </span>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--dn-on-surface)', fontFamily: 'var(--font-display)' }}>{count}</div>
                  <div style={{ fontSize: 11, color: 'var(--dn-on-surface-variant)', marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>
          </motion.section>

          {/* ── 2.5: Streak + Install ── */}
          <motion.section
            custom={2}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', gap: 12 }}
          >
            {/* Streak card */}
            <div style={{
              flex: 1, backgroundColor: 'var(--dn-surface-container-lowest)',
              borderRadius: 20, border: '1px solid var(--dn-outline-variant)',
              padding: '16px 14px', textAlign: 'center',
              boxShadow: streak > 0 ? '0 4px 20px rgba(112,35,54,0.14)' : 'none',
            }}>
              <div style={{ fontSize: 28, marginBottom: 2 }}>
                {streak >= 4 ? '🔥' : streak >= 2 ? '⚡' : '💫'}
              </div>
              <div style={{
                fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800,
                color: streak > 0 ? 'var(--dn-primary)' : 'var(--dn-on-surface-variant)',
                lineHeight: 1,
              }}>
                {streak}
              </div>
              <div style={{ fontSize: 11, color: 'var(--dn-on-surface-variant)', marginTop: 4, fontFamily: 'var(--font-body)' }}>
                שבועות רצוף
              </div>
            </div>

            {/* PWA install card or app badge */}
            {canInstall ? (
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={triggerInstall}
                style={{
                  flex: 2, backgroundColor: 'var(--dn-primary)',
                  borderRadius: 20, border: 'none',
                  padding: '16px 14px', textAlign: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 6px 24px rgba(112,35,54,0.28)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 24, color: '#fff' }}>add_to_home_screen</span>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700, color: '#fff' }}>
                  הוסף למסך הבית
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>
                  גישה מהירה מהטלפון
                </div>
              </motion.button>
            ) : (
              <div style={{
                flex: 2, backgroundColor: 'var(--dn-surface-container-lowest)',
                borderRadius: 20, border: '1px solid var(--dn-outline-variant)',
                padding: '16px 14px', textAlign: 'center',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
              }}>
                <div style={{ fontSize: 22 }}>🏆</div>
                <div style={{
                  fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800,
                  color: 'var(--dn-on-surface)',
                }}>
                  {completedDateIds.length}
                </div>
                <div style={{ fontSize: 11, color: 'var(--dn-on-surface-variant)', fontFamily: 'var(--font-body)' }}>
                  דייטים שנעשו
                </div>
              </div>
            )}
          </motion.section>

          {/* ── 3: Home Location ── */}
          <motion.section
            custom={3}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <HomeIcon />
              <h3 style={{
                fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600,
                color: 'var(--dn-on-surface)', margin: 0, direction: 'rtl',
              }}>
                בית
              </h3>
            </div>
            <div style={{
              padding: '16px', backgroundColor: 'var(--dn-surface-container-lowest)',
              borderRadius: 16, border: '1px solid var(--dn-outline-variant)',
              boxShadow: '0 4px 30px rgba(216,75,97,0.04)',
            }}>
              {editingHome ? (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    value={homeInput}
                    onChange={(e) => setHomeInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveHome(); if (e.key === 'Escape') setEditingHome(false); }}
                    autoFocus
                    placeholder="שם המיקום (למשל: תל אביב, רחוב הרצל 5)"
                    dir="rtl"
                    style={{
                      flex: 1, background: 'var(--dn-surface-container)',
                      border: '1.5px solid var(--dn-primary)', borderRadius: 10,
                      color: 'var(--dn-on-surface)', fontSize: 14,
                      padding: '8px 12px', fontFamily: 'var(--font-body)', outline: 'none',
                    }}
                  />
                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    onClick={saveHome}
                    style={{
                      background: 'var(--dn-primary)', border: 'none', borderRadius: 10,
                      color: '#fff', fontSize: 13, fontWeight: 700,
                      padding: '8px 14px', cursor: 'pointer', fontFamily: 'var(--font-body)',
                    }}
                  >
                    שמור
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    onClick={() => setEditingHome(false)}
                    style={{
                      background: 'none', border: '1px solid var(--dn-outline-variant)', borderRadius: 10,
                      color: 'var(--dn-on-surface-variant)', fontSize: 13,
                      padding: '8px 12px', cursor: 'pointer', fontFamily: 'var(--font-body)',
                    }}
                  >
                    ביטול
                  </motion.button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{
                    fontSize: 14, fontFamily: 'var(--font-body)', direction: 'rtl',
                    color: homeLocationName ? 'var(--dn-on-surface)' : 'var(--dn-on-surface-variant)',
                  }}>
                    {homeLocationName || 'לא הוגדר'}
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    onClick={() => { setHomeInput(homeLocationName); setEditingHome(true); }}
                    style={{
                      background: 'none', border: '1px solid var(--dn-outline-variant)', borderRadius: 99,
                      color: 'var(--dn-on-surface)', fontSize: 13, fontWeight: 600,
                      padding: '5px 14px', cursor: 'pointer', fontFamily: 'var(--font-body)',
                    }}
                  >
                    ערוך
                  </motion.button>
                </div>
              )}
            </div>
          </motion.section>

          {/* ── 3.5: Couples Share ── */}
          <motion.section
            custom={3}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleShareCouple}
              style={{
                width: '100%',
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '18px 20px',
                backgroundColor: 'var(--dn-primary)',
                borderRadius: 20,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 6px 24px rgba(112,35,54,0.32)',
                direction: 'rtl',
                textAlign: 'right',
              }}
            >
              <span style={{ fontSize: 32, flexShrink: 0 }}>💞</span>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700,
                  color: '#fff', marginBottom: 2,
                }}>
                  שתפ/י עם הפרטנר
                </div>
                <div style={{
                  fontFamily: 'var(--font-body)', fontSize: 12,
                  color: 'rgba(255,255,255,0.78)',
                }}>
                  שלח/י קישור כדי שיראה/תראה את ההעדפות שלנו
                </div>
              </div>
              <span className="material-symbols-outlined" style={{ fontSize: 22, color: 'rgba(255,255,255,0.8)', flexShrink: 0 }}>
                share
              </span>
            </motion.button>
          </motion.section>

          {/* ── 4: Liked Venues ── */}
          <motion.section
            custom={4}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <HeartIcon filled />
              <h3 style={{
                fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600,
                color: 'var(--dn-on-surface)', margin: 0, direction: 'rtl',
              }}>
                מקומות שאהבנו
              </h3>
            </div>
            <div style={{
              backgroundColor: 'var(--dn-surface-container-lowest)',
              borderRadius: 16, border: '1px solid var(--dn-outline-variant)',
              overflow: 'hidden', boxShadow: '0 4px 30px rgba(216,75,97,0.04)',
            }}>
              {likedVenueIds.length === 0 ? (
                <div style={{ padding: '20px 16px', textAlign: 'center', direction: 'rtl' }}>
                  <span style={{ fontSize: 14, color: 'var(--dn-on-surface-variant)', fontFamily: 'var(--font-body)' }}>
                    אין עדיין מקומות שאהבתם
                  </span>
                </div>
              ) : (
                likedVenueIds.map((id, idx) => (
                  <div
                    key={id}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px', direction: 'rtl',
                      borderBottom: idx < likedVenueIds.length - 1 ? '1px solid var(--dn-surface-container)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <HeartIcon filled />
                      <span style={{ fontSize: 14, color: 'var(--dn-on-surface)', fontFamily: 'var(--font-body)' }}>
                        {getVenueName(id)}
                      </span>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => { removeLikedVenue(id); showToast('הוסר מהמועדפים'); }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
                    >
                      <DeleteIcon />
                    </motion.button>
                  </div>
                ))
              )}
            </div>
          </motion.section>

          {/* ── 5: Disliked Venues ── */}
          <motion.section
            custom={5}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BlockIcon />
              <h3 style={{
                fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600,
                color: 'var(--dn-on-surface)', margin: 0, direction: 'rtl',
              }}>
                מקומות שלא אהבנו
              </h3>
            </div>
            <div style={{
              backgroundColor: 'var(--dn-surface-container-lowest)',
              borderRadius: 16, border: '1px solid var(--dn-outline-variant)',
              overflow: 'hidden', boxShadow: '0 4px 30px rgba(216,75,97,0.04)',
            }}>
              {dislikedAllIds.length === 0 ? (
                <div style={{ padding: '20px 16px', textAlign: 'center', direction: 'rtl' }}>
                  <span style={{ fontSize: 14, color: 'var(--dn-on-surface-variant)', fontFamily: 'var(--font-body)' }}>
                    אין מקומות חסומים
                  </span>
                </div>
              ) : (
                dislikedAllIds.map((id, idx) => (
                  <div
                    key={id}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px', direction: 'rtl',
                      borderBottom: idx < dislikedAllIds.length - 1 ? '1px solid var(--dn-surface-container)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <BlockIcon />
                      <span style={{ fontSize: 14, color: 'var(--dn-on-surface)', fontFamily: 'var(--font-body)' }}>
                        {getVenueName(id)}
                      </span>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => {
                        removeDislikedVenue(id);
                        unblockVenue(id);
                        showToast('הוסר מהחסומים');
                      }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
                    >
                      <DeleteIcon />
                    </motion.button>
                  </div>
                ))
              )}
            </div>
          </motion.section>

          {/* ── 6: Date Photos Gallery ── */}
          <motion.section
            custom={6}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <h3 style={{
              fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600,
              color: 'var(--dn-on-surface)', margin: 0, direction: 'rtl',
            }}>
              גלריית דייטים
            </h3>
            <div style={{
              background: 'linear-gradient(165deg, rgba(255,255,255,0.95) 0%, rgba(249,240,246,0.95) 100%)',
              borderRadius: 16,
              border: '1px solid rgba(142,58,77,0.18)',
              overflow: 'hidden',
              boxShadow: '0 12px 40px rgba(112,35,54,0.12)',
              direction: 'rtl',
            }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--dn-surface-container)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--dn-on-surface-variant)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>
                  {profilePhotos.length} תמונות
                </span>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    backgroundColor: 'var(--dn-primary)', border: 'none', borderRadius: 999,
                    color: '#fff', cursor: 'pointer', padding: '6px 12px',
                    fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700,
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--dn-on-primary)' }}>image</span>
                  הוסף מהגלריה
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    void handlePhotosPicked(e.target.files);
                    e.currentTarget.value = '';
                  }}
                />
              </div>

              {profilePhotos.length === 0 ? (
                <div style={{ padding: '28px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 13, color: 'var(--dn-on-surface-variant)', fontFamily: 'var(--font-body)' }}>
                    הוסיפו תמונות והן יישמרו מקומית במכשיר
                  </span>
                </div>
              ) : (
                <div style={{ padding: 12 }}>
                  <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', backgroundColor: 'var(--dn-surface-container)' }}>
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={`${safeGalleryIdx}-${profilePhotos[safeGalleryIdx]}`}
                        src={profilePhotos[safeGalleryIdx]}
                        alt={`Date memory ${safeGalleryIdx + 1}`}
                        initial={{ opacity: 0, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.38, ease: 'easeOut' }}
                        style={{ width: '100%', height: 260, objectFit: 'cover', display: 'block' }}
                      />
                    </AnimatePresence>
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(17,12,25,0.68) 0%, rgba(17,12,25,0.08) 45%, rgba(17,12,25,0.22) 100%)' }} />
                    <button
                      onClick={() => setGalleryIdx((prev) => (prev - 1 + profilePhotos.length) % profilePhotos.length)}
                      aria-label="תמונה קודמת"
                      style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', border: '1px solid rgba(255,255,255,0.4)', borderRadius: '50%', width: 44, height: 44, cursor: 'pointer', backgroundColor: 'rgba(0,0,0,0.28)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18 }}>chevron_left</span>
                    </button>
                    <button
                      onClick={() => setGalleryIdx((prev) => (prev + 1) % profilePhotos.length)}
                      aria-label="תמונה הבאה"
                      style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', border: '1px solid rgba(255,255,255,0.4)', borderRadius: '50%', width: 44, height: 44, cursor: 'pointer', backgroundColor: 'rgba(0,0,0,0.28)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18 }}>chevron_right</span>
                    </button>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`caption-${safeGalleryIdx}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                        style={{
                          position: 'absolute',
                          right: 12,
                          bottom: 12,
                          maxWidth: '78%',
                          color: '#fff',
                          fontFamily: 'var(--font-display)',
                          fontWeight: 700,
                          fontSize: 16,
                          lineHeight: 1.35,
                          textShadow: '0 2px 14px rgba(0,0,0,0.55)',
                          letterSpacing: '0.01em',
                        }}
                      >
                        {galleryCaptions[safeGalleryIdx % galleryCaptions.length]}
                      </motion.div>
                    </AnimatePresence>
                    <button
                      onClick={() => {
                        const current = profilePhotos[safeGalleryIdx];
                        removeProfilePhoto(current);
                        showToast('הוסר מהגלריה');
                      }}
                      style={{ position: 'absolute', top: 8, left: 8, border: '1px solid rgba(255,255,255,0.45)', borderRadius: 999, cursor: 'pointer', backgroundColor: 'rgba(0,0,0,0.32)', color: '#fff', padding: '4px 10px', fontSize: 12, fontFamily: 'var(--font-body)' }}
                    >
                      הסר
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 10 }}>
                    {profilePhotos.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setGalleryIdx(idx)}
                        style={{
                          width: idx === safeGalleryIdx ? 16 : 6,
                          height: 6,
                          borderRadius: 999,
                          border: 'none',
                          cursor: 'pointer',
                          backgroundColor: idx === safeGalleryIdx ? 'var(--dn-primary)' : 'var(--dn-outline-variant)',
                          transition: 'all 0.2s',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.section>

          {/* ── 7: Account Settings ── */}
          <motion.section
            custom={7}
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <h3 style={{
              fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600,
              color: 'var(--dn-on-surface)', margin: 0,
            }}>
              הגדרות
            </h3>
            <div style={{
              backgroundColor: 'var(--dn-surface-container-lowest)',
              borderRadius: 16, border: '1px solid var(--dn-surface-container)',
              overflow: 'hidden', boxShadow: '0 4px 30px rgba(216,75,97,0.04)',
            }}>
              {/* Theme selector */}
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--dn-surface-container)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <span className="material-symbols-outlined" style={{ color: 'var(--dn-on-surface)' }}>palette</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--dn-on-surface)', fontFamily: 'var(--font-body)' }}>
                    ערכת נושא
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  {([
                    { value: 'light' as AppTheme, icon: 'light_mode', label: 'בהיר' },
                    { value: 'dark'  as AppTheme, icon: 'dark_mode', label: 'כהה' },
                    { value: 'system' as AppTheme, icon: 'brightness_auto', label: 'אוטו' },
                  ]).map(({ value, icon, label }) => (
                    <button
                      key={value}
                      onClick={() => setTheme(value)}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                        padding: '10px 8px', borderRadius: 12, cursor: 'pointer',
                        border: `2px solid ${theme === value ? 'var(--dn-primary)' : 'var(--dn-outline-variant)'}`,
                        backgroundColor: theme === value ? 'rgba(112,35,54,0.08)' : 'var(--dn-surface-container)',
                        transition: 'all 0.15s',
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 20, color: theme === value ? 'var(--dn-primary)' : 'var(--dn-on-surface)' }}>{icon}</span>
                      <span style={{
                        fontSize: 12, fontWeight: theme === value ? 700 : 500,
                        color: theme === value ? 'var(--dn-primary)' : 'var(--dn-on-surface-variant)',
                        fontFamily: 'var(--font-body)',
                      }}>
                        {label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles: notifications, kosher, shabbat */}
              {[
                { icon: 'notifications', label: 'התראות', checked: notificationsEnabled, onChange: setNotificationsEnabled },
                { icon: 'dining',        label: 'כשר בלבד',   checked: kosherOnly,           onChange: setKosherOnly   },
                { icon: 'brightness_5',  label: 'פעיל בשבת',  checked: shabbatOnly,          onChange: setShabbatOnly  },
              ].map(({ icon, label, checked, onChange }) => (
                <div key={label} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '14px 16px', borderBottom: '1px solid var(--dn-surface-container)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className="material-symbols-outlined" style={{ color: 'var(--dn-on-surface)' }}>{icon}</span>
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--dn-on-surface)', fontFamily: 'var(--font-body)' }}>
                      {label}
                    </span>
                  </div>
                  <label className="toggle" aria-label={label}>
                    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
                    <span className="track" />
                    <span className="thumb" />
                  </label>
                </div>
              ))}

              {/* Relationship date */}
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--dn-surface-container)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <span className="material-symbols-outlined" style={{ color: 'var(--dn-on-surface)' }}>calendar_heart</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--dn-on-surface)', fontFamily: 'var(--font-body)' }}>
                    יומן האהבה
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => setEditingDate(!editingDate)}
                    style={{
                      paddingLeft: 14, paddingRight: 14, paddingTop: 7, paddingBottom: 7,
                      borderRadius: 999, backgroundColor: 'transparent',
                      border: '1px solid var(--dn-outline-variant)',
                      color: relationshipStartDate ? 'var(--dn-on-surface)' : 'var(--dn-on-surface-variant)',
                      fontSize: 13, fontWeight: 600,
                      fontFamily: 'var(--font-body)', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 6,
                    }}
                  >
                    {relationshipStartDate
                      ? new Date(relationshipStartDate).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' })
                      : '+ תאריך התחלה'}
                  </button>
                  {relationshipStartDate && (
                    <button
                      onClick={() => setRelationshipStartDate(null)}
                      style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', fontSize: 13 }}
                    >
                      מחק
                    </button>
                  )}
                </div>
                {editingDate && (
                  <input
                    type="date"
                    defaultValue={relationshipStartDate ?? ''}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => {
                      setRelationshipStartDate(e.target.value || null);
                      setEditingDate(false);
                      showToast('✓ תאריך נשמר');
                    }}
                    style={{
                      marginTop: 8,
                      backgroundColor: 'var(--dn-surface-container-lowest)',
                      color: 'var(--dn-on-surface)',
                      border: '1px solid var(--dn-outline-variant)',
                      borderRadius: 12, padding: '10px 14px',
                      fontSize: 14, fontFamily: 'var(--font-body)', cursor: 'pointer',
                      width: 'fit-content', display: 'block',
                    }}
                  />
                )}
              </div>

              {/* Clear history */}
              <button
                onClick={() => { clearHistory(); showToast('✓ ההיסטוריה נוקתה'); }}
                disabled={savedPlanIds.length === 0 && skippedPlanIds.length === 0}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '14px 16px', background: 'none', border: 'none', cursor: 'pointer',
                  borderBottom: '1px solid var(--dn-surface-container)',
                  opacity: savedPlanIds.length === 0 && skippedPlanIds.length === 0 ? 0.45 : 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#EF4444' }}>
                  <span className="material-symbols-outlined">delete</span>
                  <span style={{ fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-body)' }}>נקה היסטוריה</span>
                </div>
              </button>

              {/* Reset app — clears all history and returns to onboarding */}
              <button
                onClick={() => {
                  clearHistory();
                  resetOnboarding();
                }}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center',
                  padding: '14px 16px', background: 'none', border: 'none', cursor: 'pointer',
                  color: '#EF4444',
                  borderBottom: '1px solid var(--dn-surface-container)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="material-symbols-outlined">restart_alt</span>
                  <span style={{ fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-body)' }}>אפס את האפליקציה</span>
                </div>
              </button>

              {/* Privacy Policy */}
              <button
                onClick={() => setShowPrivacyPolicy(true)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '14px 16px', background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--dn-on-surface-variant)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="material-symbols-outlined" style={{ color: 'var(--dn-on-surface-variant)' }}>policy</span>
                  <span style={{ fontSize: 14, fontWeight: 500, fontFamily: 'var(--font-body)', color: 'var(--dn-on-surface-variant)' }}>
                    מדיניות פרטיות
                  </span>
                </div>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--dn-on-surface-variant)' }}>
                  chevron_left
                </span>
              </button>
            </div>
          </motion.section>

        </div>
      </div>
    </div>
  );
}
