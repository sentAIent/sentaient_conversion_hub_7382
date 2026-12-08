import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Info,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { SENTAIENT_NOTIFY_EVENT } from '../../utils/notify';

const TONE_STYLES = {
  info: {
    Icon: Info,
    accent: '#60A9FF',
    border: 'rgba(96, 169, 255, 0.45)',
    glow: '0 18px 45px rgba(0, 0, 0, 0.78), 0 0 28px rgba(96, 169, 255, 0.22)',
    badgeBg: 'rgba(96, 169, 255, 0.16)',
    badgeBorder: 'rgba(96, 169, 255, 0.4)',
  },
  success: {
    Icon: CheckCircle2,
    accent: '#34D399',
    border: 'rgba(52, 211, 153, 0.45)',
    glow: '0 18px 45px rgba(0, 0, 0, 0.78), 0 0 28px rgba(52, 211, 153, 0.22)',
    badgeBg: 'rgba(52, 211, 153, 0.16)',
    badgeBorder: 'rgba(52, 211, 153, 0.4)',
  },
  warning: {
    Icon: AlertTriangle,
    accent: '#F59E0B',
    border: 'rgba(245, 158, 11, 0.45)',
    glow: '0 18px 45px rgba(0, 0, 0, 0.78), 0 0 28px rgba(245, 158, 11, 0.22)',
    badgeBg: 'rgba(245, 158, 11, 0.16)',
    badgeBorder: 'rgba(245, 158, 11, 0.4)',
  },
  error: {
    Icon: AlertCircle,
    accent: '#FB7185',
    border: 'rgba(251, 113, 133, 0.5)',
    glow: '0 18px 45px rgba(0, 0, 0, 0.78), 0 0 28px rgba(251, 113, 133, 0.24)',
    badgeBg: 'rgba(251, 113, 133, 0.16)',
    badgeBorder: 'rgba(251, 113, 133, 0.45)',
  },
  maya: {
    Icon: Sparkles,
    accent: '#D8B4FE',
    border: 'rgba(216, 180, 254, 0.5)',
    glow: '0 18px 45px rgba(0, 0, 0, 0.78), 0 0 28px rgba(216, 180, 254, 0.26)',
    badgeBg: 'rgba(216, 180, 254, 0.16)',
    badgeBorder: 'rgba(216, 180, 254, 0.45)',
  },
};

export default function GlobalToastHost() {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  useEffect(() => {
    const dismiss = (id) => {
      const existingTimer = timersRef.current.get(id);
      if (existingTimer) {
        clearTimeout(existingTimer);
        timersRef.current.delete(id);
      }
      setToasts((prev) => prev.filter((item) => item.id !== id));
    };

    const handleNotify = (ev) => {
      const detail = ev?.detail;
      if (!detail || (!detail.title && !detail.message)) return;

      setToasts((prev) => {
        const deduped = prev.filter(
          (t) =>
            !(
              t.title === detail.title &&
              t.message === detail.message &&
              t.tone === detail.tone
            )
        );
        const dropped = deduped.slice(0, Math.max(0, deduped.length - 3));
        dropped.forEach((d) => {
          const timer = timersRef.current.get(d.id);
          if (timer) {
            clearTimeout(timer);
            timersRef.current.delete(d.id);
          }
        });
        return [...deduped.slice(-3), detail];
      });

      if (detail.duration > 0) {
        const timer = setTimeout(() => dismiss(detail.id), detail.duration);
        timersRef.current.set(detail.id, timer);
      }
    };

    window.addEventListener(SENTAIENT_NOTIFY_EVENT, handleNotify);
    return () => {
      window.removeEventListener(SENTAIENT_NOTIFY_EVENT, handleNotify);
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  const dismissToast = (id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  if (typeof document === 'undefined' || toasts.length === 0) return null;

  return createPortal(
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed top-4 right-4 z-[10000001] flex flex-col gap-2.5 w-[min(23rem,calc(100vw-2rem))] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const style = TONE_STYLES[toast.tone] || TONE_STYLES.info;
          const ToneIcon = style.Icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              role={toast.tone === 'error' ? 'alert' : 'status'}
              style={{
                background:
                  'linear-gradient(145deg, rgba(12, 22, 48, 0.95) 0%, rgba(7, 14, 32, 0.96) 55%, rgba(4, 8, 20, 0.98) 100%)',
                borderColor: style.border,
                boxShadow: `${style.glow}, inset 0 1px 0 rgba(255, 255, 255, 0.16)`,
              }}
              className="pointer-events-auto relative overflow-hidden rounded-2xl border backdrop-blur-2xl px-3.5 py-3 text-white"
            >
              <div
                className="pointer-events-none absolute top-0 left-4 right-4 h-px opacity-80"
                style={{
                  background: `linear-gradient(90deg, transparent, ${style.accent}, transparent)`,
                }}
              />
              <div className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border mt-0.5"
                  style={{
                    backgroundColor: style.badgeBg,
                    borderColor: style.badgeBorder,
                    color: style.accent,
                  }}
                >
                  <ToneIcon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  {toast.title && (
                    <div className="text-xs font-bold tracking-tight text-white leading-snug">
                      {toast.title}
                    </div>
                  )}
                  {toast.message && (
                    <div className="text-[11.5px] text-slate-300 leading-relaxed mt-0.5 break-words">
                      {toast.message}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {toast.duration > 0 && (
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{
                    duration: toast.duration / 1000,
                    ease: 'linear',
                  }}
                  style={{
                    backgroundColor: style.accent,
                    transformOrigin: 'left',
                  }}
                  className="absolute bottom-0 left-0 right-0 h-[2px] opacity-75"
                />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>,
    document.body
  );
}
