import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserPrefsStore } from './store/userPrefs';
import { usePlansStore } from './store/plans';
import { ToastProvider } from './components/Toast/Toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useServiceWorkerUpdate } from './hooks/useServiceWorkerUpdate';
import { MainFeedScreen } from './screens/MainFeedScreen';
import { SavedPlansScreen } from './screens/SavedPlansScreen';
import { SplashScreen } from './screens/SplashScreen';
import { AIChatScreen } from './screens/AIChatScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { EventsScreen } from './screens/EventsScreen';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 1000 * 60 * 5 },
  },
});

type Tab = 'explore' | 'ai' | 'events' | 'saved' | 'profile';

const NAV_TABS: Array<{ id: Tab; labelHe: string; icon: string }> = [
  { id: 'explore', labelHe: 'גילוי',     icon: 'explore' },
  { id: 'ai',      labelHe: "קונסיירז'", icon: 'auto_awesome' },
  { id: 'events',  labelHe: 'אירועים',   icon: 'local_fire_department' },
  { id: 'saved',   labelHe: 'שמורים',    icon: 'favorite' },
  { id: 'profile', labelHe: 'פרופיל',    icon: 'person' },
];

const TAB_ORDER: Tab[] = ['explore', 'ai', 'events', 'saved', 'profile'];
const BOTTOM_NAV_BASE_HEIGHT = 64;
const BOTTOM_NAV_BOTTOM_OFFSET = 16;

function MainApp() {
  const [activeTab, setActiveTab] = useState<Tab>('explore');
  const [prevTab, setPrevTab] = useState<Tab>('explore');
  const [seenSavedCount, setSeenSavedCount] = useState(0);
  const savedCount = usePlansStore((s) => s.savedPlanIds.length);
  const { isOnline, offlineEpoch } = useOnlineStatus();
  const [dismissedOfflineEpoch, setDismissedOfflineEpoch] = useState<number | null>(null);
  const { updateReady, applyUpdate } = useServiceWorkerUpdate();

  const handleTabChange = (tab: Tab) => {
    if (tab === 'saved' || activeTab === 'saved') {
      setSeenSavedCount(savedCount);
    }
    setPrevTab(activeTab);
    setActiveTab(tab);
  };

  const direction = TAB_ORDER.indexOf(activeTab) > TAB_ORDER.indexOf(prevTab) ? 1 : -1;
  const isOfflineDismissed = !isOnline && dismissedOfflineEpoch === offlineEpoch;
  const unreadSavedCount = Math.max(0, savedCount - (activeTab === 'saved' ? savedCount : seenSavedCount));

  const screens: Record<Tab, React.ReactNode> = {
    explore: <ErrorBoundary><MainFeedScreen /></ErrorBoundary>,
    ai:      <ErrorBoundary><AIChatScreen onBack={() => handleTabChange(prevTab === 'ai' ? 'explore' : prevTab)} /></ErrorBoundary>,
    events:  <ErrorBoundary><EventsScreen /></ErrorBoundary>,
    saved:   <ErrorBoundary><SavedPlansScreen /></ErrorBoundary>,
    profile: <ErrorBoundary><ProfileScreen /></ErrorBoundary>,
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'stretch',
        width: '100%',
        height: '100%',
        backgroundColor: 'var(--dn-background)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '430px',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--dn-background)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Offline banner */}
        <AnimatePresence>
          {!isOnline && !isOfflineDismissed && (
            <motion.div
              key="offline-banner"
              initial={{ y: -48, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -48, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                zIndex: 200,
                backgroundColor: '#FBBF24',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 16px',
                direction: 'rtl',
                gap: 10,
              }}
            >
              <span style={{
                fontFamily: 'var(--font-body)',
                fontSize: 13,
                fontWeight: 600,
                color: '#1a1100',
                flex: 1,
              }}>
                אין חיבור לאינטרנט — מציג נתונים שמורים
              </span>
              <button
                onClick={() => setDismissedOfflineEpoch(offlineEpoch)}
                aria-label="סגור התראה"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 4,
                  color: '#1a1100',
                  display: 'flex',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* App update banner */}
        <AnimatePresence>
          {updateReady && (
            <motion.div
              key="update-banner"
              initial={{ y: -52, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -52, opacity: 0 }}
              transition={{ duration: 0.26, ease: [0.4, 0, 0.2, 1] }}
              style={{
                position: 'absolute',
                top: 0, left: 0, right: 0,
                zIndex: 201,
                backgroundColor: 'var(--dn-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 16px',
                direction: 'rtl',
                gap: 10,
              }}
            >
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: '#fff', flex: 1 }}>
                גרסה חדשה זמינה ✨
              </span>
              <button
                onClick={applyUpdate}
                style={{
                  background: '#fff', border: 'none', cursor: 'pointer',
                  padding: '5px 14px', borderRadius: 8,
                  color: 'var(--dn-primary)', fontFamily: 'var(--font-body)',
                  fontSize: 12, fontWeight: 700,
                }}
              >
                עדכן
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Screen content */}
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative', paddingBottom: activeTab === 'ai' ? '0' : `${BOTTOM_NAV_BASE_HEIGHT + BOTTOM_NAV_BOTTOM_OFFSET + 20}px` }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ x: direction * 32, opacity: 0, scale: 0.98 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              exit={{ x: -direction * 32, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: [0.4, 0, 0.2, 1] }}
              style={{ position: 'absolute', inset: 0 }}
            >
              {screens[activeTab]}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom navigation — floating pill (hidden on AI tab) */}
        {activeTab !== 'ai' && (<>
          {/* Bottom scrim — soft gradient behind the nav pill */}
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0,
            height: 110, pointerEvents: 'none', zIndex: 49,
            background: 'linear-gradient(to top, rgba(0,0,0,0.18) 0%, transparent 100%)',
          }} />
        <nav
          style={{
            position: 'absolute',
            bottom: BOTTOM_NAV_BOTTOM_OFFSET, left: 12, right: 12,
            minHeight: `${BOTTOM_NAV_BASE_HEIGHT}px`,
            display: 'flex', flexDirection: 'row',
            alignItems: 'center', justifyContent: 'space-around',
            paddingLeft: 12, paddingRight: 12,
            paddingTop: 8,
            paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
            backgroundColor: 'var(--dn-nav-glass-bg)',
            backdropFilter: 'blur(28px)',
            WebkitBackdropFilter: 'blur(28px)',
            border: '1px solid var(--dn-brand-separator)',
            borderRadius: 28,
            boxShadow: '0 -16px 32px rgba(0,0,0,0.13), 0 8px 32px rgba(142,58,77,0.18), 0 2px 8px rgba(0,0,0,0.10)',
            zIndex: 50,
            boxSizing: 'border-box',
          }}
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                aria-label={tab.labelHe}
                aria-current={isActive ? 'page' : undefined}
                style={{
                  display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center',
                  gap: 4, border: 'none',
                  backgroundColor: 'transparent',
                  color: isActive ? 'var(--dn-primary)' : 'var(--dn-on-surface-variant)',
                  cursor: 'pointer', width: 64,
                  position: 'relative', padding: '4px 0 2px',
                  fontWeight: isActive ? 700 : 400,
                  transition: 'color 200ms ease',
                  minWidth: 0,
                  alignSelf: 'stretch',
                  minHeight: 0,
                }}
              >
                <AnimatePresence>
                  {tab.id === 'saved' && unreadSavedCount > 0 && (
                    <motion.span
                      key="saved-badge"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{ type: 'spring', stiffness: 600, damping: 30 }}
                      style={{
                        position: 'absolute', top: 4, right: '16%',
                        minWidth: 16, height: 16, padding: '0 4px',
                        borderRadius: 9,
                        background: 'var(--dn-primary)',
                        color: '#fff',
                        fontSize: 9, fontWeight: 800,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        zIndex: 10, fontFamily: 'var(--font-body)',
                        pointerEvents: 'none',
                      }}
                    >
                      {unreadSavedCount > 99 ? '99+' : unreadSavedCount}
                    </motion.span>
                  )}
                </AnimatePresence>

                <motion.div
                  animate={{ scale: isActive ? 1.12 : 1 }}
                  transition={{ type: 'spring', stiffness: 600, damping: 30 }}
                  style={{
                    paddingLeft: 16, paddingRight: 16,
                    paddingTop: 4, paddingBottom: 4,
                    borderRadius: 999,
                    backgroundColor: isActive ? 'rgba(142,58,77,0.15)' : 'transparent',
                    transition: 'background-color 200ms ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1,
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{
                      fontSize: 24, display: 'block',
                      fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0",
                    }}
                  >
                    {tab.icon}
                  </span>
                </motion.div>

                <span style={{
                  fontSize: 11,
                  lineHeight: 1.1,
                  fontWeight: isActive ? 700 : 500,
                  fontFamily: 'var(--font-body)',
                  whiteSpace: 'nowrap',
                }}>
                  {tab.labelHe}
                </span>
              </button>
            );
          })}
        </nav>
        </>)}
      </div>
    </div>
  );
}

interface CouplePayload {
  n1?: string; n2?: string;
  t?: string; b?: string[];
  m?: string[]; k?: boolean;
}

function CoupleWelcomeBanner({ payload, onAccept, onDismiss }: {
  payload: CouplePayload;
  onAccept: () => void;
  onDismiss: () => void;
}) {
  const name = payload.n1 || payload.n2 || 'הפרטנר שלך';
  return (
    <motion.div
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -80, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      style={{
        position: 'fixed', top: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 430,
        backgroundColor: 'var(--dn-primary)',
        zIndex: 300, padding: '16px 20px',
        display: 'flex', flexDirection: 'column', gap: 10,
        direction: 'rtl',
        boxShadow: '0 8px 32px rgba(112,35,54,0.35)',
      }}
    >
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: '#fff' }}>
        💞 {name} שיתף/ה אתך את העדפות הדייט!
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={onAccept}
          style={{
            flex: 1, padding: '9px', borderRadius: 10, border: 'none',
            backgroundColor: '#fff', color: 'var(--dn-primary)',
            fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700, cursor: 'pointer',
          }}
        >
          טען העדפות
        </button>
        <button
          onClick={onDismiss}
          style={{
            padding: '9px 14px', borderRadius: 10,
            border: '1px solid rgba(255,255,255,0.4)',
            backgroundColor: 'transparent', color: '#fff',
            fontFamily: 'var(--font-body)', fontSize: 13, cursor: 'pointer',
          }}
        >
          דלג
        </button>
      </div>
    </motion.div>
  );
}

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [couplePayload, setCouplePayload] = useState<CouplePayload | null>(null);
  const theme = useUserPrefsStore((s) => s.theme);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('couple');
    if (!encoded) return;
    try {
      const decoded = decodeURIComponent(escape(atob(encoded)));
      const payload = JSON.parse(decoded) as CouplePayload;
      setCouplePayload(payload);
      // Clean the URL without reloading
      const clean = window.location.pathname;
      window.history.replaceState({}, '', clean);
    } catch {
      // Malformed link — silently ignore
    }
  }, []);

  const handleCoupleAccept = () => {
    if (!couplePayload) return;
    const store = useUserPrefsStore.getState();
    if (couplePayload.t && ['car','bus','walk','any'].includes(couplePayload.t)) {
      store.setTransport(couplePayload.t as import('./store/userPrefs').AppTheme extends never ? never : Parameters<typeof store.setTransport>[0]);
    }
    if (Array.isArray(couplePayload.b)) {
      store.setBudget(couplePayload.b as Parameters<typeof store.setBudget>[0]);
    }
    if (Array.isArray(couplePayload.m)) {
      store.setMoods(couplePayload.m as Parameters<typeof store.setMoods>[0]);
    }
    if (typeof couplePayload.k === 'boolean') {
      store.setKosherOnly(couplePayload.k);
    }
    setCouplePayload(null);
  };

  const handleSplashDone = () => {
    setShowSplash(false);
  };

  useEffect(() => {
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      document.documentElement.dataset.theme = mq.matches ? 'dark' : '';
      const handler = (e: MediaQueryListEvent) => {
        document.documentElement.dataset.theme = e.matches ? 'dark' : '';
      };
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    } else if (theme === 'dark') {
      document.documentElement.dataset.theme = 'dark';
    } else {
      document.documentElement.dataset.theme = '';
    }
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AnimatePresence>
          {!showSplash && couplePayload && (
            <CoupleWelcomeBanner
              key="couple-banner"
              payload={couplePayload}
              onAccept={handleCoupleAccept}
              onDismiss={() => setCouplePayload(null)}
            />
          )}
        </AnimatePresence>
        <AnimatePresence mode="wait">
          {showSplash ? (
            <motion.div key="splash" style={{ width: '100%', height: '100%' }}>
              <SplashScreen onDone={handleSplashDone} fast={true} />
            </motion.div>
          ) : (
            <motion.div
              key="app"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ width: '100%', height: '100%' }}
            >
              <MainApp />
            </motion.div>
          )}
        </AnimatePresence>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
