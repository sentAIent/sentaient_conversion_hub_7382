"use client";
import React, { useState, useEffect } from 'react';
import { Shield, Check, X } from 'lucide-react';

export const CookieBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname.includes('/embed')) return;
      const consent = localStorage.getItem('sphinx_cookie_consent');
      if (!consent) {
        setIsVisible(true);
      }
    }
  }, []);

  if (!isVisible) return null;

  const handleConsent = (mode: 'all' | 'essential') => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sphinx_cookie_consent', mode);
    }
    setIsVisible(false);
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 bg-[#090e1a]/95 border border-cyan-500/40 rounded-xl p-4 shadow-2xl backdrop-blur-md font-mono text-zinc-200">
      <div className="flex items-start gap-3">
        <Shield className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="space-y-2 text-xs">
          <p className="text-zinc-300 leading-relaxed">
            SPHINX Tactical OS uses local browser storage exclusively for offline vector tile caching and tactical interface preferences.
            We do not use advertising or third-party tracking cookies.
          </p>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleConsent('essential')}
              className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-[11px] font-semibold text-zinc-300 transition"
            >
              ESSENTIAL ONLY
            </button>
            <button
              type="button"
              onClick={() => handleConsent('all')}
              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-black font-bold rounded text-[11px] transition shadow-md shadow-cyan-950/50 flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" /> ACCEPT ALL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
