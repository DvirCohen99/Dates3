import { useState, useRef, useEffect } from 'react';
import { useUserPrefsStore } from '../store/userPrefs';
import type { Transport, Budget, Mood, TimeOfDay } from '../types';
import { useDynamicPlans } from '../hooks/useDynamicPlans';
import { useGpsLocation } from '../hooks/useGpsLocation';
import { useLocationSearch } from '../hooks/useLocationSearch';

interface FiltersScreenProps {
  onApply?: () => void;
}

const MOODS: Array<{ value: Mood; label: string; icon: string }> = [
  { value: 'romantic', label: 'רומנטי', icon: 'favorite' },
  { value: 'adventure', label: 'הרפתקה', icon: 'landscape' },
  { value: 'chill', label: 'ריל-אקס', icon: 'spa' },
  { value: 'foodie', label: 'גורמה', icon: 'restaurant' },
  { value: 'cultural', label: 'תרבות', icon: 'museum' },
  { value: 'active', label: 'אקטיבי', icon: 'directions_run' },
  { value: 'beach', label: 'חוף ים', icon: 'beach_access' },
];

const TRANSPORT_OPTIONS: Array<{ value: Transport; label: string; icon: string }> = [
  { value: 'car', label: 'רכב', icon: 'directions_car' },
  { value: 'bus', label: 'אוטובוס', icon: 'directions_bus' },
  { value: 'walk', label: 'רגלית', icon: 'directions_walk' },
  { value: 'any', label: 'כלשהו', icon: 'more_horiz' },
];

const BUDGET_OPTIONS: Array<{ value: Budget; label: string; desc: string }> = [
  { value: 'low', label: 'חסכוני', desc: '0–150 ₪' },
  { value: 'mid', label: 'בינוני', desc: '150–350 ₪' },
  { value: 'high', label: 'יוקרתי', desc: '350+ ₪' },
];

const TIME_OPTIONS: Array<{ value: TimeOfDay; label: string; icon: string }> = [
  { value: 'all', label: 'הכל', icon: 'access_time' },
  { value: 'morning', label: 'בוקר', icon: 'wb_sunny' },
  { value: 'afternoon', label: 'אחה"צ', icon: 'light_mode' },
  { value: 'evening', label: 'ערב', icon: 'wb_twilight' },
  { value: 'night', label: 'לילה', icon: 'nights_stay' },
];

const RADIUS_MAX: Record<string, number> = { car: 100, bus: 30, walk: 3, any: 100 };

export function FiltersScreen({ onApply }: FiltersScreenProps) {
  const {
    transport, budget, moods, timeOfDay, maxRadiusKm, kosherOnly, locationName,
    setCustomLocation, setTransport, setBudget, setMoods, setTimeOfDay, setMaxRadius, setKosherOnly,
  } = useUserPrefsStore();
  const { plans, isLoading } = useDynamicPlans();
  const planCount = plans.length;
  const [locationSearch, setLocationSearch] = useState('');
  const { results: locationResults, isSearching } = useLocationSearch(locationSearch);
  const { gpsLoading, requestGps } = useGpsLocation();

  const toggleMood = (mood: Mood) => {
    setMoods(moods.includes(mood) ? moods.filter((m) => m !== mood) : [...moods, mood]);
  };

  const toggleBudget = (b: Budget) => {
    setBudget(budget.includes(b) ? budget.filter((x) => x !== b) : [...budget, b]);
  };

  const activeFilterCount = [
    transport !== 'any' ? 1 : 0,
    budget.length > 0 ? 1 : 0,
    moods.length > 0 ? 1 : 0,
    timeOfDay !== 'all' ? 1 : 0,
    kosherOnly ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const resetAllFilters = () => {
    setTransport('any');
    setBudget([]);
    setMoods([]);
    setTimeOfDay('all');
    setKosherOnly(false);
  };

  const radiusMax = RADIUS_MAX[transport] ?? 100;

  const containerRef = useRef<HTMLDivElement>(null);

  // Focus trap: move focus into the sheet on mount, trap Tab/Shift+Tab within it
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const FOCUSABLE = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
      'a[href]',
    ].join(', ');

    // Move focus to the first focusable element inside the sheet
    const firstFocusable = container.querySelector<HTMLElement>(FOCUSABLE);
    firstFocusable?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const focusableEls = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusableEls.length === 0) return;
      const first = focusableEls[0];
      const last = focusableEls[focusableEls.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="סינון"
      style={{
        height: '100%', display: 'flex', flexDirection: 'column',
        backgroundColor: 'var(--dn-background)', overflow: 'hidden',
        fontFamily: 'var(--font-body)', direction: 'rtl',
      }}>
      {/* Drag handle */}
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 14, paddingBottom: 2, flexShrink: 0 }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: 'var(--dn-outline-variant)' }} />
      </div>

      {/* Header */}
      <div style={{ padding: '14px 24px 18px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{
              fontSize: 20, fontWeight: 800, color: 'var(--dn-on-surface)',
              fontFamily: 'var(--font-display)', margin: 0,
            }}>
              סינון
            </h1>
            {activeFilterCount > 0 && (
              <span style={{
                backgroundColor: 'var(--dn-primary)', color: '#fff',
                borderRadius: 999, padding: '2px 10px',
                fontSize: 12, fontWeight: 700,
              }}>
                {activeFilterCount}
              </span>
            )}
          </div>
          <button
            onClick={resetAllFilters}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--dn-on-surface-variant)',
              fontSize: 14, fontWeight: 500,
              fontFamily: 'var(--font-body)', padding: '4px 0',
            }}
          >
            אפס הכל
          </button>
        </div>
        <p style={{ fontSize: 13, color: 'var(--dn-on-surface-variant)', margin: '5px 0 0' }}>
          התאימו את הדייטים להעדפות שלכם
        </p>
      </div>

      {/* Scrollable content */}
      <div style={{
        flex: 1, overflowY: 'auto',
        padding: '4px 24px 110px',
        display: 'flex', flexDirection: 'column',
      }}>

        {/* ── Location ── */}
        <section style={{ paddingBottom: 28 }}>
          <span style={{
            fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
            textTransform: 'uppercase', color: 'var(--dn-on-surface-variant)',
            display: 'block', marginBottom: 14,
          }}>
            מיקום
          </span>
          {locationName && (
            <div style={{
              padding: '10px 14px', marginBottom: 10, borderRadius: 12,
              backgroundColor: 'rgba(112,35,54,0.06)',
              border: '1px solid rgba(112,35,54,0.15)',
              display: 'flex', alignItems: 'center', gap: 8,
              fontSize: 13, fontWeight: 600, color: 'var(--dn-primary)',
            }}>
              <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--dn-primary)', flexShrink: 0 }}>location_on</span>
              {locationName}
            </div>
          )}
          <button
            onClick={() => requestGps()}
            disabled={gpsLoading}
            style={{
              width: '100%', padding: '13px 16px', marginBottom: 10,
              borderRadius: 12, border: '1.5px solid var(--dn-outline-variant)',
              backgroundColor: 'transparent',
              color: 'var(--dn-on-surface)', fontSize: 14, fontWeight: 500,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10,
              fontFamily: 'var(--font-body)', minHeight: 50,
              boxSizing: 'border-box',
            }}
          >
            <span className="material-symbols-outlined" style={{
              fontSize: 19, color: 'var(--dn-on-surface-variant)', flexShrink: 0,
            }}>
              {gpsLoading ? 'sync' : 'my_location'}
            </span>
            {gpsLoading ? 'מאתר מיקום...' : 'השתמש במיקום הנוכחי'}
          </button>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            borderRadius: 12, border: '1.5px solid var(--dn-outline-variant)',
            padding: '10px 14px', backgroundColor: 'transparent', marginBottom: 6,
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 17, color: 'var(--dn-on-surface-variant)', flexShrink: 0 }}>search</span>
            <input
              type="text"
              placeholder="חפש כל מקום בישראל..."
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              dir="rtl"
              style={{
                flex: 1, background: 'none', border: 'none', outline: 'none',
                fontSize: 14, color: 'var(--dn-on-surface)',
                fontFamily: 'var(--font-body)',
              }}
            />
            {isSearching && (
              <span className="material-symbols-outlined" style={{ fontSize: 17, color: 'var(--dn-on-surface-variant)' }}>sync</span>
            )}
          </div>
          {locationResults.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
              {locationResults.map((result, i) => (
                <button
                  key={i}
                  onClick={() => { setCustomLocation(result.lat, result.lng, result.name); setLocationSearch(''); }}
                  style={{
                    padding: '11px 14px', borderRadius: 10,
                    border: '1px solid var(--dn-outline-variant)',
                    backgroundColor: 'transparent',
                    color: 'var(--dn-on-surface)',
                    cursor: 'pointer', textAlign: 'right',
                    fontFamily: 'var(--font-body)',
                    display: 'flex', alignItems: 'flex-start', gap: 8,
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 15, color: 'var(--dn-on-surface-variant)', flexShrink: 0, marginTop: 2 }}>location_on</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{result.name}</div>
                    {result.displayName !== result.name && (
                      <div style={{ fontSize: 11, color: 'var(--dn-on-surface-variant)', marginTop: 2 }}>
                        {result.displayName.split(',').slice(0, 3).join(',')}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
          {!isSearching && locationSearch.trim().length >= 2 && locationResults.length === 0 && (
            <div style={{ fontSize: 12, color: 'var(--dn-on-surface-variant)', textAlign: 'center', padding: '8px 0' }}>
              לא נמצאו תוצאות
            </div>
          )}
        </section>

        <div style={{ height: 1, backgroundColor: 'var(--dn-outline-variant)', marginBottom: 28 }} />

        {/* ── Transport ── */}
        <section style={{ paddingBottom: 28 }}>
          <span style={{
            fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
            textTransform: 'uppercase', color: 'var(--dn-on-surface-variant)',
            display: 'block', marginBottom: 14,
          }}>
            תחבורה
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {TRANSPORT_OPTIONS.map((opt) => {
              const isActive = transport === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setTransport(opt.value)}
                  aria-pressed={isActive}
                  style={{
                    padding: '18px 8px 14px', borderRadius: 14,
                    border: isActive ? '2px solid var(--dn-primary)' : '1.5px solid var(--dn-outline-variant)',
                    backgroundColor: isActive ? 'rgba(112,35,54,0.06)' : 'transparent',
                    cursor: 'pointer', display: 'flex', flexDirection: 'column',
                    alignItems: 'center', gap: 7, minHeight: 76,
                    transition: 'all 0.15s', fontFamily: 'var(--font-body)',
                  }}
                >
                  <span className="material-symbols-outlined" style={{
                    fontSize: 22,
                    color: isActive ? 'var(--dn-primary)' : 'var(--dn-on-surface-variant)',
                  }}>
                    {opt.icon}
                  </span>
                  <span style={{
                    fontSize: 13, fontWeight: isActive ? 700 : 500,
                    color: isActive ? 'var(--dn-primary)' : 'var(--dn-on-surface)',
                  }}>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          {transport !== 'any' && (
            <div style={{ marginTop: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--dn-on-surface)' }}>
                  רדיוס חיפוש
                </span>
                <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--dn-primary)' }}>
                  {maxRadiusKm} ק"מ
                </span>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--dn-on-surface-variant)', marginTop: 6 }}>
                <span>1 ק"מ</span>
                <span>{radiusMax} ק"מ</span>
              </div>
            </div>
          )}
          {transport === 'any' && (
            <p style={{ fontSize: 13, color: 'var(--dn-on-surface-variant)', textAlign: 'center', marginTop: 12, margin: '12px 0 0' }}>
              מציג תכניות בכל אמצעי תחבורה
            </p>
          )}
        </section>

        <div style={{ height: 1, backgroundColor: 'var(--dn-outline-variant)', marginBottom: 28 }} />

        {/* ── Budget ── */}
        <section style={{ paddingBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <span style={{
              fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
              textTransform: 'uppercase', color: 'var(--dn-on-surface-variant)',
            }}>
              תקציב
            </span>
            {budget.length > 0 && (
              <button
                onClick={() => setBudget([])}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: 12, color: 'var(--dn-on-surface-variant)',
                  fontFamily: 'var(--font-body)', padding: 0,
                }}
              >
                נקה
              </button>
            )}
          </div>
          <div style={{ marginBottom: 10 }}>
            <button
              onClick={() => setBudget(budget.length === 3 ? [] : ['low', 'mid', 'high'])}
              style={{
                padding: '8px 20px', borderRadius: 999,
                border: budget.length === 0 ? '2px solid var(--dn-primary)' : '1.5px solid var(--dn-outline-variant)',
                backgroundColor: budget.length === 0 ? 'rgba(112,35,54,0.06)' : 'transparent',
                color: budget.length === 0 ? 'var(--dn-primary)' : 'var(--dn-on-surface)',
                fontSize: 13, fontWeight: budget.length === 0 ? 700 : 500,
                cursor: 'pointer', fontFamily: 'var(--font-body)', transition: 'all 0.15s',
              }}
            >
              הכל
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {BUDGET_OPTIONS.map((opt) => {
              const isActive = budget.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  onClick={() => toggleBudget(opt.value)}
                  aria-pressed={isActive}
                  style={{
                    padding: '14px 16px', borderRadius: 14,
                    border: isActive ? '2px solid var(--dn-primary)' : '1.5px solid var(--dn-outline-variant)',
                    backgroundColor: isActive ? 'rgba(112,35,54,0.06)' : 'transparent',
                    display: 'flex', alignItems: 'center', gap: 14,
                    cursor: 'pointer', minHeight: 54, fontFamily: 'var(--font-body)',
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{
                    width: 20, height: 20, borderRadius: 5, flexShrink: 0,
                    border: `2px solid ${isActive ? 'var(--dn-primary)' : 'var(--dn-outline-variant)'}`,
                    backgroundColor: isActive ? 'var(--dn-primary)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s',
                  }}>
                    {isActive && (
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <div style={{ flex: 1, textAlign: 'right' }}>
                    <div style={{ fontSize: 15, fontWeight: isActive ? 700 : 500, color: isActive ? 'var(--dn-primary)' : 'var(--dn-on-surface)' }}>
                      {opt.label}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--dn-on-surface-variant)', marginTop: 2 }}>
                      {opt.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <div style={{ height: 1, backgroundColor: 'var(--dn-outline-variant)', marginBottom: 28 }} />

        {/* ── Kosher ── */}
        <section style={{ paddingBottom: 28 }}>
          <span style={{
            fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
            textTransform: 'uppercase', color: 'var(--dn-on-surface-variant)',
            display: 'block', marginBottom: 14,
          }}>
            כשרות
          </span>
          <button
            onClick={() => setKosherOnly(!kosherOnly)}
            aria-pressed={kosherOnly}
            style={{
              width: '100%', padding: '14px 16px', borderRadius: 14,
              border: kosherOnly ? '2px solid var(--dn-primary)' : '1.5px solid var(--dn-outline-variant)',
              backgroundColor: kosherOnly ? 'rgba(112,35,54,0.06)' : 'transparent',
              display: 'flex', alignItems: 'center', gap: 14,
              cursor: 'pointer', minHeight: 64, fontFamily: 'var(--font-body)',
              transition: 'all 0.15s',
            }}
          >
            <span className="material-symbols-outlined" style={{
              fontSize: 22, flexShrink: 0,
              color: kosherOnly ? 'var(--dn-primary)' : 'var(--dn-on-surface-variant)',
            }}>
              health_and_safety
            </span>
            <div style={{ flex: 1, textAlign: 'right' }}>
              <div style={{ fontSize: 15, fontWeight: kosherOnly ? 700 : 500, color: kosherOnly ? 'var(--dn-primary)' : 'var(--dn-on-surface)' }}>
                מסעדות כשרות בלבד
              </div>
              <div style={{ fontSize: 12, color: 'var(--dn-on-surface-variant)', marginTop: 2 }}>
                מבוסס על נתוני OpenStreetMap
              </div>
            </div>
            {/* Toggle */}
            <div style={{
              width: 46, height: 26, borderRadius: 13, flexShrink: 0,
              backgroundColor: kosherOnly ? 'var(--dn-primary)' : 'var(--dn-outline-variant)',
              position: 'relative', transition: 'background-color 0.2s',
            }}>
              <div style={{
                position: 'absolute', top: 3,
                left: kosherOnly ? 23 : 3,
                width: 20, height: 20, borderRadius: '50%',
                backgroundColor: '#fff',
                transition: 'left 0.2s',
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              }} />
            </div>
          </button>
        </section>

        <div style={{ height: 1, backgroundColor: 'var(--dn-outline-variant)', marginBottom: 28 }} />

        {/* ── Moods ── */}
        <section style={{ paddingBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <span style={{
              fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
              textTransform: 'uppercase', color: 'var(--dn-on-surface-variant)',
            }}>
              אווירה
            </span>
            {moods.length > 0 && (
              <button
                onClick={() => setMoods([])}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: 12, color: 'var(--dn-on-surface-variant)',
                  fontFamily: 'var(--font-body)', padding: 0,
                }}
              >
                הכל
              </button>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {MOODS.map((m) => {
              const isActive = moods.includes(m.value);
              return (
                <button
                  key={m.value}
                  onClick={() => toggleMood(m.value)}
                  aria-pressed={isActive}
                  style={{
                    padding: '9px 16px', borderRadius: 999,
                    border: isActive ? '2px solid var(--dn-primary)' : '1.5px solid var(--dn-outline-variant)',
                    backgroundColor: isActive ? 'rgba(112,35,54,0.06)' : 'transparent',
                    display: 'flex', alignItems: 'center', gap: 6,
                    cursor: 'pointer', minHeight: 42,
                    fontFamily: 'var(--font-body)', transition: 'all 0.15s',
                  }}
                >
                  <span className="material-symbols-outlined" style={{
                    fontSize: 16,
                    color: isActive ? 'var(--dn-primary)' : 'var(--dn-on-surface-variant)',
                  }}>
                    {m.icon}
                  </span>
                  <span style={{
                    fontSize: 13, fontWeight: isActive ? 700 : 500,
                    color: isActive ? 'var(--dn-primary)' : 'var(--dn-on-surface)',
                  }}>
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>
          {moods.length === 0 && (
            <p style={{ fontSize: 12, color: 'var(--dn-on-surface-variant)', marginTop: 8, margin: '8px 0 0' }}>
              מציג את כל האווירות
            </p>
          )}
        </section>

        <div style={{ height: 1, backgroundColor: 'var(--dn-outline-variant)', marginBottom: 28 }} />

        {/* ── Time of day ── */}
        <section>
          <span style={{
            fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
            textTransform: 'uppercase', color: 'var(--dn-on-surface-variant)',
            display: 'block', marginBottom: 14,
          }}>
            שעת הדייט
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {TIME_OPTIONS.map((opt) => {
              const isActive = timeOfDay === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setTimeOfDay(opt.value)}
                  aria-pressed={isActive}
                  style={{
                    flex: '1 1 calc(20% - 8px)', minWidth: 56,
                    padding: '13px 6px 11px', borderRadius: 14,
                    border: isActive ? '2px solid var(--dn-primary)' : '1.5px solid var(--dn-outline-variant)',
                    backgroundColor: isActive ? 'rgba(112,35,54,0.06)' : 'transparent',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                    cursor: 'pointer', minHeight: 66,
                    fontFamily: 'var(--font-body)', transition: 'all 0.15s',
                  }}
                >
                  <span className="material-symbols-outlined" style={{
                    fontSize: 20,
                    color: isActive ? 'var(--dn-primary)' : 'var(--dn-on-surface-variant)',
                  }}>
                    {opt.icon}
                  </span>
                  <span style={{
                    fontSize: 12, fontWeight: isActive ? 700 : 500,
                    color: isActive ? 'var(--dn-primary)' : 'var(--dn-on-surface)',
                  }}>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Apply button */}
      <div style={{
        flexShrink: 0, padding: '12px 24px 22px',
        backgroundColor: 'var(--dn-background)',
        borderTop: '1px solid var(--dn-outline-variant)',
      }}>
        <button
          onClick={onApply}
          style={{
            width: '100%', height: 56, borderRadius: 16, border: 'none',
            backgroundColor: 'var(--dn-primary)', color: '#fff',
            fontSize: 16, fontWeight: 700, cursor: 'pointer',
            fontFamily: 'var(--font-display)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            boxShadow: '0 4px 20px rgba(112,35,54,0.3)',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>check</span>
          החל סינון
          {!isLoading && planCount > 0 && (
            <span style={{
              background: 'rgba(255,255,255,0.22)', borderRadius: 999,
              padding: '2px 10px', fontSize: 13, fontWeight: 800,
            }}>
              {planCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
