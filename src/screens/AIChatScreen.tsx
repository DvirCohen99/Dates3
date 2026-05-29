import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GroqDateAdvisor } from "../services/groqService";
import type { StreamCallbacks } from "../services/groqService";
import { useUserPrefsStore } from "../store/userPrefs";
import { usePlansStore } from "../store/plans";
import { useAIPlansStore } from "../store/aiPlans";
import { PlanDetailModal } from "../components/PlanDetailModal/PlanDetailModal";
import { useVenuePhotoWithFallback } from "../hooks/useVenuePhoto";
import { CITIES } from "../data/cities";
import type { DatePlan, VenueType } from "../types";
import { Capacitor } from "@capacitor/core";

// TODO: npm install @capacitor/haptics
function triggerHapticMedium() {
  try {
    if (Capacitor.isNativePlatform()) {
      import("@capacitor/haptics").then(({ Haptics, ImpactStyle }) => {
        Haptics.impact({ style: ImpactStyle.Medium });
      }).catch(() => {/* haptics not installed */});
    }
  } catch {
    // web or haptics unavailable — silently ignore
  }
}

// --- Types ------------------------------------------------------------------

interface ChatMessage {
  id: string;
  role: "user" | "ai";
  text: string;
  timestamp: Date;
  plan?: DatePlan;
  distanceInfo?: string;
  isError?: boolean;
  originalUserText?: string;
}

interface StreamingState {
  id: string;
  text: string;
  isBuildingPlan: boolean;
  plan?: DatePlan;
  distanceInfo?: string;
  isError?: boolean;
  errorMsg?: string;
}

// --- Constants --------------------------------------------------------------

const QUICK_SUGGESTIONS = [
  "דייט רומנטי הלילה 🌹",
  "הרפתקה בטבע עם נוף 🏔️",
  "ערב גורמה מיוחד 🍷",
  "משהו שונה ומפתיע 🎭",
  "דייט ללא תקציב 💫",
  "ערב שקט ואינטימי ☕",
];

const THINKING_MSGS = [
  "מכין...",
  "חושב על המקומות המושלמים...",
  "בודק אפשרויות...",
  "בונה תכנית לפי הפרופיל שלכם...",
  "מוסיף נגיעות אחרונות...",
  "כמעט מוכן עם משהו מיוחד...",
];

const GRADIENT_COLORS: Record<string, string> = {
  "from-rose-400 to-pink-600": "linear-gradient(135deg,#fb7185,#db2777)",
  "from-orange-400 to-rose-500": "linear-gradient(135deg,#fb923c,#f43f5e)",
  "from-purple-500 to-red-600": "linear-gradient(135deg,#a855f7,#dc2626)",
  "from-violet-500 to-purple-600": "linear-gradient(135deg,#8b5cf6,#9333ea)",
  "from-green-400 to-emerald-600": "linear-gradient(135deg,#4ade80,#059669)",
  "from-amber-400 to-orange-500": "linear-gradient(135deg,#fbbf24,#f97316)",
  "from-cyan-400 to-blue-500": "linear-gradient(135deg,#22d3ee,#3b82f6)",
  "from-indigo-600 to-purple-700": "linear-gradient(135deg,#4f46e5,#7e22ce)",
  "from-teal-400 to-cyan-600": "linear-gradient(135deg,#2dd4bf,#0891b2)",
  "from-yellow-500 to-amber-600": "linear-gradient(135deg,#eab308,#d97706)",
};

const VENUE_EMOJI: Record<VenueType, string> = {
  restaurant: "🍽️", cafe: "☕", park: "🌿", beach: "🏖️", museum: "🏛️",
  market: "🛍️", bar: "🍸", attraction: "⭐", walk: "🚶", cinema: "🎬",
  garden: "🌸", viewpoint: "🔭", gallery: "🖼️", promenade: "🌊",
  nightclub: "🎶", dessert: "🍰", ice_cream: "🍦", bakery: "🥐",
  nature: "🏞️", playground: "🎠", sports: "⚽", shop: "🛍️",
};

const MOOD_LABELS: Record<string, string> = {
  romantic: "💕 רומנטי", adventure: "🏔️ הרפתקה", chill: "😌 ריל-אקס",
  foodie: "🍴 גורמה", cultural: "🎭 תרבות", active: "🏃 אקטיבי", beach: "🏖️ חוף",
};

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "ai",
  text: "שלום! אני הקונסיירז׳ הדיגיטלי שלכם לתכנון דייטים מושלמים בישראל 🌹\n\nאני מכיר מאות מקומות בכל רחבי הארץ — מסעדות, פארקים, מוזיאונים, חופים ובתי קפה נסתרים. ספרו לי: **מה מצב הרוח היום?** 😊\n\nתוכלו לבקש תכנית מלאה, לשאול על אזורים ספציפיים, או פשוט לשוחח ולראות מה עולה.",
  timestamp: new Date(),
};

// --- Singleton advisor ------------------------------------------------------

let advisorSingleton: GroqDateAdvisor | null = null;
function getAdvisor(): GroqDateAdvisor {
  if (!advisorSingleton) advisorSingleton = new GroqDateAdvisor();
  return advisorSingleton;
}

// --- Text formatter ---------------------------------------------------------

function formatMessageText(text: string): React.ReactNode {
  const paragraphs = text.split(/\n\n+/);
  return paragraphs.map((para, pi) => {
    const lines = para.split("\n");
    const nodes = lines.map((line, li) => {
      // Bullet lines
      if (line.match(/^[-•*]\s/)) {
        const content = line.replace(/^[-•*]\s/, "");
        const parts = content.split(/\*\*(.*?)\*\*/g);
        return (
          <div key={li} style={{ display: "flex", gap: 6, marginBottom: 2, direction: "rtl" }}>
            <span style={{ color: "var(--dn-primary)", fontWeight: 700, flexShrink: 0 }}>•</span>
            <span>{parts.map((p, i) => i % 2 === 1 ? <strong key={i}>{p}</strong> : p)}</span>
          </div>
        );
      }
      // Normal line with bold
      const parts = line.split(/\*\*(.*?)\*\*/g);
      const lineNode = (
        <span key={li}>
          {parts.map((p, i) => i % 2 === 1 ? <strong key={i}>{p}</strong> : p)}
        </span>
      );
      return li < lines.length - 1 ? [lineNode, <br key={`br-${li}`} />] : lineNode;
    });
    return (
      <p key={pi} style={{ margin: pi === 0 ? 0 : "8px 0 0", lineHeight: 1.65 }}>
        {nodes}
      </p>
    );
  });
}

// --- PlanBuildingCard shimmer ------------------------------------------------

function PlanBuildingCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      style={{
        marginTop: 10,
        borderRadius: 20,
        overflow: "hidden",
        border: "1px solid var(--dn-outline-variant)",
        boxShadow: "0 4px 20px rgba(112,35,54,0.1)",
      }}
    >
      {/* Shimmer header */}
      <div style={{
        height: 160,
        background: "linear-gradient(135deg,#702336,#8e3a4d)",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
      }}>
        <div className="ai-shimmer-overlay" />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          style={{ fontSize: 32, filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.3))" }}
        >
          ✨
        </motion.div>
        <span style={{
          color: "rgba(255,255,255,0.9)", fontSize: 13, fontWeight: 600,
          fontFamily: "var(--font-body)", textShadow: "0 1px 3px rgba(0,0,0,0.3)",
        }}>
          בונה תכנית דייט מושלמת...
        </span>
      </div>
      {/* Shimmer content lines */}
      <div style={{ padding: "12px 14px 14px", backgroundColor: "var(--dn-surface-container-lowest)" }}>
        {[80, 55, 40].map((w, i) => (
          <div key={i} className="ai-shimmer-line" style={{
            width: `${w}%`, height: 10, borderRadius: 6,
            marginBottom: i < 2 ? 8 : 0,
            backgroundColor: "var(--dn-surface-container)",
          }} />
        ))}
      </div>
    </motion.div>
  );
}

// --- InlinePlanCard ---------------------------------------------------------

function InlinePlanCard({
  plan, isSaved, onSave, onOpen,
}: {
  plan: DatePlan;
  isSaved: boolean;
  onSave: () => void;
  onOpen: () => void;
}) {
  const activities = plan.activities ?? [];
  const firstActivity = activities[0];
  const { photo, handlePhotoError } = useVenuePhotoWithFallback(
    firstActivity
      ? { id: firstActivity.id, name: firstActivity.name, type: firstActivity.type, tags: firstActivity.tags }
      : null,
  );
  const accentGradient = GRADIENT_COLORS[plan.gradient] ?? "linear-gradient(135deg,#702336,#8e3a4d)";
  const h = Math.floor(plan.totalDurationHours);
  const m = Math.round((plan.totalDurationHours - h) * 60);
  const dur = h > 0 ? `${h}ש׳${m > 0 ? ` ${m}ד׳` : ""}` : `${m}ד׳`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      style={{
        marginTop: 10,
        borderRadius: 20,
        overflow: "hidden",
        backgroundColor: "var(--dn-surface-container-lowest)",
        border: "1px solid var(--dn-outline-variant)",
        boxShadow: "0 6px 24px rgba(112,35,54,0.14)",
        cursor: "pointer",
        position: "relative",
      }}
      onClick={onOpen}
      whileHover={{ y: -2, boxShadow: "0 10px 32px rgba(112,35,54,0.2)" }}
      whileTap={{ scale: 0.98 }}
    >
      {/* Gradient header */}
      <div style={{
        height: 170,
        background: accentGradient,
        position: "relative",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}>
        {photo && (
          <img
            src={photo}
            alt=""
            loading="lazy"
            decoding="async"
            width={600}
            height={400}
            style={{
              position: "absolute", inset: 0,
              width: "100%", height: "100%",
              objectFit: "cover", opacity: 0.6,
              transition: "opacity 0.5s ease",
            }}
            onError={handlePhotoError}
          />
        )}
        {/* Multi-stop overlay for depth */}
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(to top, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.1) 50%, transparent 100%)",
        }} />
        <span style={{
          fontSize: 48, position: "relative", zIndex: 1,
          filter: "drop-shadow(0 3px 10px rgba(0,0,0,0.5))",
        }}>
          {plan.emoji}
        </span>

        {/* Save button */}
        <motion.button
          whileTap={{ scale: 0.82 }}
          onClick={(e) => { e.stopPropagation(); onSave(); }}
          aria-label={isSaved ? "הסר מהשמורים" : "שמור דייט"}
          aria-pressed={isSaved}
          style={{
            position: "absolute", top: 12, left: 12,
            width: 44, height: 44, borderRadius: "50%",
            background: isSaved ? "rgba(112,35,54,0.9)" : "rgba(0,0,0,0.4)",
            border: isSaved ? "1.5px solid rgba(255,255,255,0.55)" : "1px solid rgba(255,255,255,0.22)",
            backdropFilter: "blur(8px)",
            color: "#fff", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 3,
            transition: "all 0.2s",
          }}
        >
          <span
            className="material-symbols-outlined"
            aria-hidden="true"
            style={{ fontSize: 18, fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}
          >
            favorite
          </span>
          <span className="sr-only">{isSaved ? "הסר מהשמורים" : "שמור דייט"}</span>
        </motion.button>

        {/* AI badge */}
        <div style={{
          position: "absolute", top: 12, right: 12,
          background: "rgba(0,0,0,0.48)", backdropFilter: "blur(8px)",
          borderRadius: 99, padding: "3px 10px",
          fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.95)",
          zIndex: 3, display: "flex", alignItems: "center", gap: 4,
          border: "1px solid rgba(255,255,255,0.15)",
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 13, fontVariationSettings: "'FILL' 1" }}>
            auto_awesome
          </span>
          AI
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: "13px 14px 15px", direction: "rtl" }}>
        <h3 style={{
          fontSize: 15, fontWeight: 800,
          color: "var(--dn-on-surface)",
          margin: "0 0 3px",
          fontFamily: "var(--font-display)",
          lineHeight: 1.3,
        }}>
          {plan.titleHe}
        </h3>
        {plan.subtitleHe && (
          <p style={{ fontSize: 12, color: "var(--dn-on-surface-variant)", margin: "0 0 9px", lineHeight: 1.4 }}>
            {plan.subtitleHe}
          </p>
        )}

        {/* Stats row */}
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          fontSize: 12, color: "var(--dn-on-surface-variant)", marginBottom: 9,
        }}>
          <span>⏱️ {dur}</span>
          <span style={{ opacity: 0.35 }}>·</span>
          <span style={{ fontWeight: 700, color: "var(--dn-primary)" }}>
            {plan.totalCostMin === 0 && plan.totalCostMax === 0
              ? "💚 חינם"
              : `₪${plan.totalCostMin}–${plan.totalCostMax}`}
          </span>
        </div>

        {/* Venue emoji trail */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
          style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap", alignItems: "center" }}
        >
          {activities.map((a, idx) => (
            <React.Fragment key={a.id + idx}>
              {idx > 0 && <span style={{ opacity: 0.3, fontSize: 12 }}>→</span>}
              <motion.span
                variants={{ hidden: { opacity: 0, scale: 0.6 }, visible: { opacity: 1, scale: 1 } }}
                title={a.name}
                style={{ fontSize: 18 }}
              >
                {VENUE_EMOJI[a.type] ?? "📍"}
              </motion.span>
            </React.Fragment>
          ))}
        </motion.div>

        {/* Route names */}
        <div style={{ fontSize: 11, color: "var(--dn-on-surface-variant)", marginBottom: 9, lineHeight: 1.5 }}>
          {activities.map((a, i) => (
            <span key={a.id + "name"}>
              {i > 0 && <span style={{ opacity: 0.4 }}> → </span>}
              {a.name}
            </span>
          ))}
        </div>

        {/* Mood chips */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 9 }}>
          {(plan.mood ?? []).slice(0, 3).map((moodKey) => (
            <span key={moodKey} style={{
              backgroundColor: "rgba(112,35,54,0.07)",
              color: "var(--dn-primary)",
              borderRadius: 9999,
              border: "1px solid rgba(112,35,54,0.14)",
              padding: "3px 10px", fontSize: 11, fontWeight: 600,
            }}>
              {MOOD_LABELS[moodKey] ?? moodKey}
            </span>
          ))}
        </div>

        {/* Tap hint */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
          marginTop: 2,
          fontSize: 11, color: "var(--dn-on-surface-variant)", opacity: 0.45,
        }}>
          <span>הקש לפרטים מלאים</span>
          <span className="material-symbols-outlined" style={{ fontSize: 13 }}>expand_more</span>
        </div>
      </div>
    </motion.div>
  );
}

// --- Persistent message store (survives tab switches) ----------------------

let _savedMessages: ChatMessage[] = [WELCOME_MESSAGE];

// --- Main screen component --------------------------------------------------

export function AIChatScreen({ onBack }: { onBack?: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>(_savedMessages);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [thinkingIdx, setThinkingIdx] = useState(0);
  const [detailPlan, setDetailPlan] = useState<DatePlan | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [connectionWarning, setConnectionWarning] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastUserTextRef = useRef<string>("");

  // Streaming state (ref for mutation without stale closure, state for re-renders)
  const streamingRef = useRef<StreamingState | null>(null);
  const [streamingMsg, _setStreamingMsg] = useState<StreamingState | null>(null);
  const setStreamingMsg = useCallback((val: StreamingState | null) => {
    streamingRef.current = val;
    _setStreamingMsg(val);
  }, []);

  // User context
  const locationName = useUserPrefsStore((s) => s.locationName ?? (s.city ? CITIES[s.city]?.name : undefined));
  const lat = useUserPrefsStore((s) => s.lat);
  const lng = useUserPrefsStore((s) => s.lng);
  const budget = useUserPrefsStore((s) => s.budget);
  const moods = useUserPrefsStore((s) => s.moods);
  const transport = useUserPrefsStore((s) => s.transport);
  const kosherOnly = useUserPrefsStore((s) => s.kosherOnly);
  const userName = useUserPrefsStore((s) => s.userName);
  const partnerName = useUserPrefsStore((s) => s.partnerName);

  // Plan stores
  const savePlan = usePlansStore(s => s.savePlan);
  const unsavePlan = usePlansStore(s => s.unsavePlan);
  const isSaved = usePlansStore(s => s.isSaved);
  const { storePlan } = useAIPlansStore();

  // Cycling thinking message
  useEffect(() => {
    if (!isTyping) return;
    const interval = setInterval(() => {
      setThinkingIdx((prev) => (prev + 1) % THINKING_MSGS.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [isTyping]);

  // Cleanup savedFeedback timer on unmount
  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  // Test API connection on first render to surface connectivity issues early
  useEffect(() => {
    GroqDateAdvisor.testConnection().then((err) => {
      if (err) setConnectionWarning(err);
    });
  }, []);

  const isNearBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 160;
  }, []);

  const scrollToBottom = useCallback((force = false) => {
    if (!force && !isNearBottom()) return;
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current?.scrollHeight ?? 0,
        behavior: "smooth",
      });
    }, 80);
  }, [isNearBottom]);

  // Always scroll when a complete new message is added (user or AI)
  useEffect(() => {
    scrollToBottom(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);

  // During streaming: only scroll if user is already near bottom (don't fight scroll)
  useEffect(() => {
    if (streamingMsg) scrollToBottom(false);
  }, [streamingMsg, scrollToBottom]);

  // Wrap setMessages to also persist
  const setAndPersistMessages = useCallback(
    (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => {
      setMessages((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        _savedMessages = next;
        return next;
      });
    },
    [],
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isTyping) return;

      lastUserTextRef.current = trimmed;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        text: trimmed,
        timestamp: new Date(),
      };

      setAndPersistMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsTyping(true);
      setThinkingIdx(0);

      const streamId = `ai-${Date.now()}`;
      setStreamingMsg({ id: streamId, text: "", isBuildingPlan: false });

      const callbacks: StreamCallbacks = {
        onTextDelta: (delta) => {
          const curr = streamingRef.current;
          if (!curr) return;
          const next = { ...curr, text: curr.text + delta };
          setStreamingMsg(next);
        },
        onPlanBuilding: () => {
          const curr = streamingRef.current;
          if (!curr) return;
          setStreamingMsg({ ...curr, isBuildingPlan: true });
        },
        onPlanReady: (plan, distanceInfo) => {
          storePlan(plan);
          const curr = streamingRef.current;
          if (!curr) return;
          setStreamingMsg({ ...curr, isBuildingPlan: false, plan, distanceInfo });
        },
        onDone: () => {
          const curr = streamingRef.current;
          if (!curr) {
            // Race condition: streamingRef was already cleared (e.g. component
            // unmounted or cleared). Still ensure typing indicator is dismissed.
            setIsTyping(false);
            return;
          }
          if (curr.isError) {
            // Keep error as a permanent message so it doesn't disappear
            const errMsg: ChatMessage = {
              id: curr.id,
              role: "ai",
              text: curr.errorMsg ?? "אירעה שגיאה. נסה שוב.",
              timestamp: new Date(),
              isError: true,
            };
            setAndPersistMessages((m) => [...m, errMsg]);
          } else {
            const finalMsg: ChatMessage = {
              id: curr.id,
              role: "ai",
              text: curr.text,
              timestamp: new Date(),
              plan: curr.plan,
              distanceInfo: curr.distanceInfo,
            };
            setAndPersistMessages((m) => [...m, finalMsg]);
          }
          setStreamingMsg(null);
          setIsTyping(false);
        },
        onError: (errMsg) => {
          const curr = streamingRef.current;
          if (curr) {
            setStreamingMsg({ ...curr, isError: true, errorMsg: errMsg, isBuildingPlan: false });
          } else {
            // streamingRef was already cleared — add the error directly to the chat history
            const errorChatMsg: ChatMessage = {
              id: Date.now().toString(),
              role: "ai",
              text: errMsg,
              timestamp: new Date(),
              isError: true,
            };
            setAndPersistMessages((prev) => [...prev, errorChatMsg]);
            setIsTyping(false);
          }
        },
      };

      await getAdvisor().chatWithCallbacks(trimmed, {
        locationName: String(locationName),
        lat,
        lng,
        budget: budget.length > 0 ? budget : undefined,
        moods: moods.length > 0 ? moods : undefined,
        transport,
        kosherOnly,
        userName: userName || undefined,
        partnerName: partnerName || undefined,
      }, callbacks);
    },
    [isTyping, locationName, lat, lng, budget, moods, transport, kosherOnly, userName, partnerName, storePlan, setStreamingMsg, setAndPersistMessages],
  );

  // Retry last message
  const retryLast = useCallback(() => {
    if (!lastUserTextRef.current) return;
    setIsTyping(false);
    setStreamingMsg(null);
    setTimeout(() => sendMessage(lastUserTextRef.current), 100);
  }, [sendMessage, setStreamingMsg]);

  const handleSavePlan = useCallback(
    (plan: DatePlan) => {
      triggerHapticMedium();
      storePlan(plan);
      if (isSaved(plan.id)) {
        unsavePlan(plan.id);
      } else {
        savePlan(plan);
        if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
        setSavedFeedback("הדייט נשמר! 💕");
        feedbackTimerRef.current = setTimeout(() => setSavedFeedback(null), 2200);
      }
    },
    [savePlan, unsavePlan, isSaved, storePlan],
  );

  const handleClear = useCallback(() => {
    getAdvisor().clearHistory();
    _savedMessages = [WELCOME_MESSAGE];
    setMessages([WELCOME_MESSAGE]);
    setStreamingMsg(null);
    setIsTyping(false);
    setInput("");
  }, [setStreamingMsg]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const showChips = messages.length <= 1 && !streamingMsg;

  // Render a message row (shared between messages list and streaming msg)
  const renderMessageRow = (
    msg: ChatMessage | (StreamingState & { role: "ai"; timestamp: Date }),
    key: string,
  ) => {
    const isAI = msg.role === "ai";
    const isStream = "isBuildingPlan" in msg;
    const textContent = isStream ? (msg as StreamingState).text : (msg as ChatMessage).text;
    const planContent = isStream ? (msg as StreamingState).plan : (msg as ChatMessage).plan;
    const distContent = isStream ? (msg as StreamingState).distanceInfo : (msg as ChatMessage).distanceInfo;
    const isBuildingPlan = isStream && (msg as StreamingState).isBuildingPlan;
    const isError = isStream ? (msg as StreamingState).isError : (msg as ChatMessage).isError;
    const errorMsg = isStream ? (msg as StreamingState).errorMsg : undefined;

    return (
      <motion.div
        key={key}
        initial={{ opacity: 0, y: 14, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
        style={{
          display: "flex",
          flexDirection: isAI ? "row" : "row-reverse",
          alignItems: "flex-end",
          gap: 10,
          direction: "rtl",
        }}
      >
        {/* AI avatar */}
        {isAI && (
          <div style={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "linear-gradient(135deg,#702336,#8e3a4d)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            marginBottom: 2,
            boxShadow: isTyping && isStream
              ? "0 0 0 3px rgba(112,35,54,0.15), 0 2px 8px rgba(112,35,54,0.3)"
              : "0 2px 8px rgba(112,35,54,0.25)",
            transition: "box-shadow 0.4s ease",
          }}>
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 16, color: "#fff", fontVariationSettings: "'FILL' 1" }}
            >
              auto_awesome
            </span>
          </div>
        )}

        {/* Content column */}
        <div style={{
          maxWidth: isAI ? "84%" : "72%",
          display: "flex",
          flexDirection: "column",
          gap: 0,
        }}>
          {/* Error state */}
          {isError && (
            <div>
              <div style={{
                padding: "12px 16px",
                borderRadius: "20px 20px 4px 20px",
                backgroundColor: "rgba(186,26,26,0.06)",
                border: "1px solid rgba(186,26,26,0.2)",
                color: "var(--dn-error)",
                fontSize: 14,
                fontFamily: "var(--font-body)",
                direction: "rtl",
                lineHeight: 1.6,
              }}>
                {isStream ? (errorMsg ?? "לא הצלחתי להתחבר לשרת. ייתכן שיש בעיית אינטרנט.") : (textContent || "לא הצלחתי להתחבר לשרת. ייתכן שיש בעיית אינטרנט.")}
              </div>
              <motion.button
                whileTap={{ scale: 0.93 }}
                onClick={retryLast}
                style={{
                  marginTop: 8,
                  background: "none",
                  border: "1.5px solid var(--dn-primary)",
                  borderRadius: 99,
                  padding: "6px 16px",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--dn-primary)",
                  cursor: "pointer",
                  fontFamily: "var(--font-body)",
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 15 }}>refresh</span>
                נסו שוב
              </motion.button>
            </div>
          )}

          {/* Text bubble (only if has text and not error) */}
          {!isError && textContent && textContent.trim() && (
            <div style={{
              padding: isAI ? "12px 16px" : "11px 15px",
              borderRadius: isAI ? "20px 20px 4px 20px" : "20px 20px 20px 4px",
              backgroundColor: isAI ? "var(--dn-surface-container-lowest)" : undefined,
              background: isAI ? undefined : "linear-gradient(135deg,#702336,#8e3a4d)",
              color: isAI ? "var(--dn-on-surface)" : "#fff",
              boxShadow: isAI
                ? "0 2px 12px rgba(112,35,54,0.07), 0 1px 2px rgba(0,0,0,0.04)"
                : "0 4px 18px rgba(112,35,54,0.32)",
              border: isAI ? "1px solid var(--dn-outline-variant)" : "none",
              borderRight: isAI ? "3px solid var(--dn-primary)" : undefined,
            }}>
              <div style={{
                fontFamily: "var(--font-body)",
                fontSize: 14,
                lineHeight: 1.65,
                direction: "rtl",
              }}>
                {formatMessageText(textContent)}
                {/* Blinking cursor while streaming */}
                {isStream && !isBuildingPlan && !planContent && !isError && (
                  <span style={{
                    display: "inline-block",
                    width: 2,
                    height: 14,
                    backgroundColor: "var(--dn-primary)",
                    marginRight: 1,
                    animation: "ai-cursor-blink 0.8s step-end infinite",
                    verticalAlign: "text-bottom",
                    borderRadius: 1,
                  }} />
                )}
              </div>
            </div>
          )}

          {/* Building plan shimmer */}
          {isBuildingPlan && <PlanBuildingCard />}

          {/* Inline plan card */}
          {planContent && !isBuildingPlan && (
            <InlinePlanCard
              plan={planContent}
              isSaved={isSaved(planContent.id)}
              onSave={() => handleSavePlan(planContent)}
              onOpen={() => setDetailPlan(planContent)}
            />
          )}

          {/* Distance badge */}
          {distContent && planContent && !isBuildingPlan && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              style={{
                marginTop: 7,
                padding: "5px 12px",
                borderRadius: 99,
                backgroundColor: "rgba(112,35,54,0.06)",
                border: "1px solid rgba(112,35,54,0.12)",
                fontSize: 12,
                color: "var(--dn-on-surface-variant)",
                fontWeight: 600,
                display: "inline-flex",
                alignSelf: "flex-start",
                gap: 4,
              }}
            >
              {distContent}
            </motion.div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <>
      {/* Keyframe styles injected once */}
      <style>{`
        @keyframes ai-cursor-blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes ai-dot-bounce { 0%,100%{transform:translateY(0);opacity:0.4} 50%{transform:translateY(-5px);opacity:1} }
        @keyframes ai-shimmer { 0%{background-position:-300px 0} 100%{background-position:300px 0} }
        @keyframes ai-side-pulse { 0%,100%{box-shadow:-4px 0 20px rgba(112,35,54,0.2)} 50%{box-shadow:-4px 0 32px rgba(112,35,54,0.45)} }
        @keyframes ai-gradient-drift {
          0% {
            transform: translate3d(-2%, -1%, 0) scale(1);
            background-position: 0% 0%, 100% 0%, 50% 50%;
          }
          50% {
            transform: translate3d(2%, 1.5%, 0) scale(1.04);
            background-position: 18% 12%, 82% 24%, 48% 56%;
          }
          100% {
            transform: translate3d(-1%, 2%, 0) scale(1.02);
            background-position: 8% 18%, 92% 12%, 52% 44%;
          }
        }
        .ai-chat-gradient-drift {
          position: absolute;
          inset: -10%;
          pointer-events: none;
          z-index: 0;
          opacity: 0.72;
          background-image:
            radial-gradient(circle at 18% 22%, rgba(112,35,54,0.18) 0%, rgba(112,35,54,0) 38%),
            radial-gradient(circle at 78% 18%, rgba(142,58,77,0.14) 0%, rgba(142,58,77,0) 36%),
            linear-gradient(145deg, rgba(252,249,248,0) 0%, rgba(112,35,54,0.08) 45%, rgba(142,58,77,0.06) 100%);
          background-repeat: no-repeat;
          background-size: 62% 62%, 58% 58%, 100% 100%;
          will-change: transform, background-position;
          animation: ai-gradient-drift 18s ease-in-out infinite alternate;
        }
        .ai-shimmer-overlay {
          position:absolute;inset:0;
          background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.12) 50%,transparent 100%);
          background-size:300px 100%;
          animation:ai-shimmer 2s infinite linear;
        }
        .ai-shimmer-line {
          animation:ai-shimmer 1.6s infinite linear;
          background:linear-gradient(90deg,var(--dn-surface-container) 25%,var(--dn-surface-container-high) 50%,var(--dn-surface-container) 75%);
          background-size:300px 100%;
        }
      `}</style>

      <div style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "var(--dn-background)",
        position: "relative",
        overflow: "hidden",
        paddingBottom: "0",
      }}>
        <div className="ai-chat-gradient-drift" />

        {/* Animated background orbs — kept to 3 to avoid GPU overload on mobile */}
        <motion.div
          style={{
            position: 'absolute', width: 260, height: 260, borderRadius: '50%',
            background: 'rgba(112,35,54,0.28)', filter: 'blur(40px)',
            top: '-8%', right: '-10%', pointerEvents: 'none', zIndex: 0,
          }}
          animate={{ y: [0, -28, 0], x: [0, 14, 0], scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, repeatType: 'mirror', duration: 9, ease: 'easeInOut' }}
        />
        <motion.div
          style={{
            position: 'absolute', width: 190, height: 190, borderRadius: '50%',
            background: 'rgba(142,58,77,0.22)', filter: 'blur(35px)',
            top: '18%', left: '-8%', pointerEvents: 'none', zIndex: 0,
          }}
          animate={{ y: [0, 22, 0], x: [0, -12, 0], scale: [1, 1.08, 1] }}
          transition={{ repeat: Infinity, repeatType: 'mirror', duration: 11, ease: 'easeInOut' }}
        />
        <motion.div
          style={{
            position: 'absolute', width: 200, height: 200, borderRadius: '50%',
            background: 'rgba(112,35,54,0.20)', filter: 'blur(40px)',
            top: '60%', left: '10%', pointerEvents: 'none', zIndex: 0,
          }}
          animate={{ y: [0, 26, 0], x: [0, -16, 0], scale: [1, 1.06, 1] }}
          transition={{ repeat: Infinity, repeatType: 'mirror', duration: 12, ease: 'easeInOut' }}
        />

        {/* Header */}
        <div style={{
          padding: "18px 20px 14px",
          flexShrink: 0,
          background: "linear-gradient(180deg, var(--dn-surface-container-lowest) 0%, var(--dn-surface-container-low) 100%)",
          borderBottom: "1.5px solid",
          borderImage: "linear-gradient(90deg,transparent,var(--dn-outline-variant) 20%,var(--dn-outline-variant) 80%,transparent) 1",
          backdropFilter: "blur(16px)",
          zIndex: 10,
          position: "relative",
        }}>
          {/* Connection warning badge */}
          <AnimatePresence>
            {connectionWarning && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.25 }}
                onClick={() => setConnectionWarning(null)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 12px",
                  marginBottom: 10,
                  borderRadius: 10,
                  backgroundColor: "rgba(186,26,26,0.08)",
                  border: "1px solid rgba(186,26,26,0.2)",
                  cursor: "pointer",
                  direction: "rtl",
                }}
              >
                <span style={{ fontSize: 14, flexShrink: 0 }}>⚠️</span>
                <span style={{
                  fontSize: 12,
                  color: "var(--dn-error)",
                  fontFamily: "var(--font-body)",
                  fontWeight: 600,
                  flex: 1,
                  direction: "rtl",
                }}>
                  בעיית חיבור: {connectionWarning}
                </span>
                <span style={{
                  fontSize: 11,
                  color: "var(--dn-error)",
                  opacity: 0.6,
                  flexShrink: 0,
                }}>
                  ✕
                </span>
              </motion.div>
            )}
          </AnimatePresence>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {/* Right side (RTL start): AI Avatar + title + status */}
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{
                width: 46,
                height: 46,
                borderRadius: "50%",
                background: "linear-gradient(135deg,#702336,#8e3a4d)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                boxShadow: isTyping
                  ? "0 0 0 4px rgba(112,35,54,0.12), 0 4px 16px rgba(112,35,54,0.35)"
                  : "0 4px 14px rgba(112,35,54,0.28)",
                transition: "box-shadow 0.4s ease",
              }}>
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: 23, color: "#fff", fontVariationSettings: "'FILL' 1" }}
                >
                  auto_awesome
                </span>
              </div>
              <div>
                <h1 style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 17,
                  fontWeight: 800,
                  color: "var(--dn-primary)",
                  margin: 0,
                  direction: "rtl",
                }}>
                  קונסיירז׳ דייטים
                </h1>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={isTyping ? "thinking" : "ready"}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.25 }}
                      style={{ display: "flex", alignItems: "center", gap: 6 }}
                    >
                      <div style={{
                        width: 7, height: 7, borderRadius: "50%",
                        backgroundColor: isTyping ? "#f59e0b" : "#34D399",
                        transition: "background-color 0.3s",
                        boxShadow: isTyping ? "0 0 6px rgba(245,158,11,0.6)" : "0 0 6px rgba(52,211,153,0.5)",
                      }} />
                      <span style={{ fontSize: 12, color: "var(--dn-on-surface-variant)", fontFamily: "var(--font-body)" }}>
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={isTyping ? THINKING_MSGS[thinkingIdx] : "ready"}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.3 }}
                          >
                            {isTyping ? THINKING_MSGS[thinkingIdx] : "מופעל על ידי Groq AI"}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Left side — icon-only buttons: direction:ltr so back is leftmost, reset to its right */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, direction: "ltr", flexShrink: 0 }}>
              {onBack && (
                <motion.button
                  whileTap={{ scale: 0.88 }}
                  onClick={onBack}
                  aria-label="חזור"
                  style={{
                    width: 44, height: 44, borderRadius: "50%",
                    background: "var(--dn-surface-container)",
                    border: "1px solid var(--dn-outline-variant)",
                    color: "var(--dn-primary)",
                    cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 20 }}>arrow_forward</span>
                  <span className="sr-only">חזור</span>
                </motion.button>
              )}
              <motion.button
                whileTap={{ scale: 0.88 }}
                onClick={handleClear}
                aria-label="איפוס צ'אט"
                style={{
                  width: 44, height: 44, borderRadius: "50%",
                  background: "var(--dn-surface-container)",
                  border: "1px solid var(--dn-outline-variant)",
                  color: "var(--dn-on-surface-variant)",
                  cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18 }}>restart_alt</span>
                <span className="sr-only">איפוס צ'אט</span>
              </motion.button>
            </div>
          </div>
        </div>



        {/* Messages area */}
        <div
          ref={scrollRef}
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px 16px 12px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
            zIndex: 1,
            position: "relative",
          }}
        >
          <AnimatePresence initial={false}>
            {messages.map((msg) =>
              renderMessageRow(msg, msg.id),
            )}
          </AnimatePresence>

          {/* Live streaming message — only when there is text or a plan building */}
          {streamingMsg && !streamingMsg.isError && (streamingMsg.text || streamingMsg.isBuildingPlan) && renderMessageRow(
            { ...streamingMsg, role: "ai" as const, timestamp: new Date() },
            "streaming",
          )}

          {/* Error in streaming state */}
          {streamingMsg?.isError && renderMessageRow(
            { ...streamingMsg, role: "ai" as const, timestamp: new Date() },
            "streaming-error",
          )}

          {/* Thinking bubble (shown only when no streaming text yet) */}
          <AnimatePresence>
            {isTyping && streamingMsg && !streamingMsg.text && !streamingMsg.isBuildingPlan && !streamingMsg.isError && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                style={{ display: "flex", alignItems: "flex-end", gap: 10, direction: "rtl" }}
              >
                <div style={{
                  width: 32, height: 32, borderRadius: "50%",
                  background: "linear-gradient(135deg,#702336,#8e3a4d)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                  boxShadow: "0 0 0 3px rgba(112,35,54,0.14), 0 2px 8px rgba(112,35,54,0.28)",
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: "#fff", fontVariationSettings: "'FILL' 1" }}>
                    auto_awesome
                  </span>
                </div>
                <div style={{
                  padding: "11px 16px",
                  borderRadius: "20px 20px 4px 20px",
                  backgroundColor: "var(--dn-surface-container-lowest)",
                  border: "1px solid var(--dn-outline-variant)",
                  borderRight: "3px solid var(--dn-primary)",
                  display: "flex", alignItems: "center", gap: 8,
                  boxShadow: "0 2px 12px rgba(112,35,54,0.07)",
                  direction: "rtl",
                }}>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
                    style={{ fontSize: 14, lineHeight: 1, flexShrink: 0 }}
                  >
                    ✨
                  </motion.span>
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={thinkingIdx}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 6 }}
                      transition={{ duration: 0.22 }}
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        fontFamily: "var(--font-body)",
                        color: "var(--dn-on-surface-variant)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {THINKING_MSGS[thinkingIdx]}
                    </motion.span>
                  </AnimatePresence>
                  <div style={{ display: "flex", gap: 3, flexShrink: 0 }}>
                    {[0, 1, 2].map((i) => (
                      <div key={i} style={{
                        width: 5, height: 5, borderRadius: "50%",
                        backgroundColor: "var(--dn-primary)",
                        opacity: 0.55,
                        animation: `ai-dot-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                      }} />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Quick suggestion chips (hidden after first interaction) */}
        <AnimatePresence>
          {showChips && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="no-scrollbar"
              style={{
                flexShrink: 0,
                overflowX: "auto",
                display: "flex",
                gap: 8,
                padding: "8px 16px 6px",
                zIndex: 10,
                position: "relative",
              }}
            >
              {QUICK_SUGGESTIONS.map((s, i) => (
                <motion.button
                  key={s}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => sendMessage(s)}
                  disabled={isTyping}
                  style={{
                    flexShrink: 0,
                    background: "var(--dn-surface-container-lowest)",
                    border: "1.5px solid var(--dn-outline-variant)",
                    borderRadius: 999,
                    padding: "7px 14px",
                    fontSize: 13,
                    fontWeight: 500,
                    color: "var(--dn-primary)",
                    fontFamily: "var(--font-body)",
                    cursor: isTyping ? "default" : "pointer",
                    opacity: isTyping ? 0.4 : 1,
                    whiteSpace: "nowrap",
                    transition: "all 0.15s",
                    boxShadow: "0 1px 4px rgba(112,35,54,0.07)",
                  }}
                >
                  {s}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input area */}
        <div style={{
          flexShrink: 0,
          padding: "12px 16px",
          paddingBottom: "max(20px, env(safe-area-inset-bottom))",
          background: "var(--bg-glass)",
          backdropFilter: "blur(16px)",
          borderTop: "1px solid var(--dn-outline-variant)",
          zIndex: 10,
          position: "relative",
        }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            backgroundColor: "var(--dn-surface-container-lowest)",
            border: `1.5px solid ${inputFocused ? "var(--dn-primary)" : "var(--dn-outline-variant)"}`,
            borderRadius: 28,
            padding: "10px 8px 10px 18px",
            boxShadow: inputFocused
              ? "0 0 0 3px rgba(112,35,54,0.1), 0 2px 12px rgba(112,35,54,0.08)"
              : "0 2px 12px rgba(112,35,54,0.05)",
            transition: "all 0.2s ease",
          }}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder="ספרו לי על הדייט שאתם חולמים עליו..."
              dir="rtl"
              disabled={isTyping}
              maxLength={500}
              style={{
                flex: 1,
                background: "none",
                border: "none",
                outline: "none",
                fontFamily: "var(--font-body)",
                fontSize: 16,
                color: "var(--dn-on-surface)",
                direction: "rtl",
              }}
            />
            {/* Char counter when near limit */}
            {input.length > 350 && (
              <span style={{
                fontSize: 11, color: input.length > 470 ? "var(--dn-error)" : "var(--dn-on-surface-variant)",
                flexShrink: 0,
              }}>
                {500 - input.length}
              </span>
            )}
            <motion.button
              whileTap={{ scale: 0.86 }}
              animate={{ y: input.trim().length > 0 && !isTyping ? [0, -4, 0] : 0 }}
              transition={input.trim().length > 0 && !isTyping
                ? { repeat: Infinity, repeatType: 'loop', duration: 0.8, ease: 'easeInOut', repeatDelay: 1.2 }
                : { duration: 0.2 }}
              onClick={() => { sendMessage(input); inputRef.current?.focus(); }}
              disabled={!input.trim() || isTyping}
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: input.trim() && !isTyping
                  ? "linear-gradient(135deg,#702336,#8e3a4d)"
                  : "var(--dn-surface-container)",
                border: "none",
                color: input.trim() && !isTyping ? "#fff" : "var(--dn-outline)",
                cursor: input.trim() && !isTyping ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                transition: "all 0.2s",
                boxShadow: input.trim() && !isTyping ? "0 4px 14px rgba(112,35,54,0.32)" : "none",
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>arrow_upward</span>
            </motion.button>
          </div>
        </div>

        {/* Saved feedback toast */}
        <AnimatePresence>
          {savedFeedback && (
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.88 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              style={{
                position: "absolute",
                bottom: 96,
                left: "50%",
                transform: "translateX(-50%)",
                background: "linear-gradient(135deg,#702336,#8e3a4d)",
                color: "#fff",
                padding: "11px 24px",
                borderRadius: 99,
                fontSize: 14,
                fontWeight: 700,
                boxShadow: "0 8px 28px rgba(112,35,54,0.38)",
                zIndex: 100,
                whiteSpace: "nowrap",
                fontFamily: "var(--font-body)",
              }}
            >
              {savedFeedback}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Plan detail modal */}
        {detailPlan && (
          <PlanDetailModal plan={detailPlan} onClose={() => setDetailPlan(null)} />
        )}

      </div>
    </>
  );
}
