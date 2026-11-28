import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext({ addToast: () => {} });

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', durationMs = 4500) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, durationMs);
  }, []);

  const colorMap = {
    success: { bg: 'rgba(16, 185, 129, 0.16)', border: '#10b981', text: '#34d399', icon: '✓' },
    error: { bg: 'rgba(239, 68, 68, 0.16)', border: '#ef4444', text: '#f87171', icon: '✕' },
    warning: { bg: 'rgba(245, 158, 11, 0.16)', border: '#f59e0b', text: '#fbbf24', icon: '⚠' },
    info: { bg: 'rgba(56, 189, 248, 0.16)', border: '#38bdf8', text: '#7dd3fc', icon: 'ℹ' },
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        maxWidth: '380px',
        pointerEvents: 'none'
      }}>
        {toasts.map((t) => {
          const style = colorMap[t.type] || colorMap.info;
          return (
            <div
              key={t.id}
              style={{
                background: '#0f172a',
                border: `1px solid ${style.border}`,
                borderLeft: `4px solid ${style.border}`,
                color: '#f8fafc',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '600',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                pointerEvents: 'auto'
              }}
            >
              <span style={{ color: style.text, fontWeight: '800' }}>{style.icon}</span>
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
