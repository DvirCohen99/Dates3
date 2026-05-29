import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ToastContext, type ToastMessage } from './ToastContext';

interface Toast extends ToastMessage {
  id: string;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const removeToast = useCallback((id: string) => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: ToastMessage) => {
      const id = Math.random().toString(36).slice(2);
      const duration = toast.duration ?? (toast.type === 'action' ? 3500 : 2200);

      setToasts((prev) => {
        const limited = prev.length >= 3 ? prev.slice(1) : prev;
        return [...limited, { ...toast, id }];
      });

      timers.current[id] = setTimeout(() => removeToast(id), duration);
    },
    [removeToast],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: 430,
          zIndex: 9999,
          pointerEvents: 'none',
          padding: '0 16px',
          paddingBottom: 'calc(76px + env(safe-area-inset-bottom) + 12px)',
          display: 'flex',
          flexDirection: 'column-reverse',
          gap: 8,
        }}
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ y: 40, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.92, transition: { duration: 0.18 } }}
              transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              style={{
                pointerEvents: 'auto',
                background: 'var(--dn-surface-container-lowest)',
                border: '1px solid var(--dn-outline-variant)',
                borderRadius: 20,
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                boxShadow: '0 8px 32px rgba(112,35,54,0.12)',
                color: 'var(--dn-on-surface)',
                fontFamily: 'var(--font-body)',
                fontSize: 13,
                fontWeight: 600,
                direction: 'rtl',
              }}
            >
              <span style={{ flex: 1 }}>{toast.message}</span>
              {toast.type === 'action' && toast.actionLabel && (
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    toast.onAction?.();
                    removeToast(toast.id);
                  }}
                  style={{
                    background: 'var(--dn-primary)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 12,
                    padding: '5px 14px',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'var(--font-body)',
                    flexShrink: 0,
                    boxShadow: '0 2px 8px rgba(112,35,54,0.3)',
                  }}
                >
                  {toast.actionLabel}
                </motion.button>
              )}
              <button
                onClick={() => removeToast(toast.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--dn-on-surface-variant)',
                  fontSize: 18,
                  cursor: 'pointer',
                  padding: 0,
                  lineHeight: 1,
                  flexShrink: 0,
                }}
              >
                ×
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
