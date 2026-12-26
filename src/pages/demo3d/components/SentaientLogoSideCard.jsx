import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, ExternalLink, Compass } from 'lucide-react';

export const SENTAIENT_LOGO_CARD_EVENT = 'sentaient:world-logo-card';
export const SENTAIENT_LOGO_CARD_CLOSED_EVENT = 'sentaient:world-logo-card-closed';

function isLightHexColor(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}

/**
 * Sticky left-side detail card shown in SentAIent World when hovering any logo.
 * Stays open until the user hovers another logo, clicks X, presses Escape, or leaves SentAIent World.
 */
export default function SentaientLogoSideCard() {
  const [activeWorld, setActiveWorld] = useState(null);

  const handleClose = useCallback(() => {
    setActiveWorld(null);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SENTAIENT_LOGO_CARD_CLOSED_EVENT));
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onCardEvent = (ev) => {
      const world = ev?.detail?.world || null;
      setActiveWorld(world);
    };
    window.addEventListener(SENTAIENT_LOGO_CARD_EVENT, onCardEvent);
    return () => {
      window.removeEventListener(SENTAIENT_LOGO_CARD_EVENT, onCardEvent);
    };
  }, []);

  useEffect(() => {
    if (!activeWorld || typeof window === 'undefined') return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeWorld, handleClose]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const rafId = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('sentaient:exempt-sync'));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activeWorld]);

  const handleVisitWorld = (worldName) => {
    if (typeof window === 'undefined' || !worldName) return;
    handleClose();
    const lower = String(worldName).toLowerCase();
    const stations = window.STATIONS;
    if (Array.isArray(stations)) {
      const idx = stations.findIndex(
        (s) =>
          String(s?.name || '').toLowerCase() === lower ||
          String(s?.id || '').toLowerCase() === lower.replace(/\s+/g, '')
      );
      if (idx !== -1) {
        if (typeof window.directTeleportTo === 'function') {
          window.directTeleportTo(idx);
        } else if (typeof window._goToStation === 'function') {
          window._goToStation(idx, 1350);
        }
      }
    }
  };

  if (!activeWorld || typeof document === 'undefined') return null;

  const accent = activeWorld.color || '#60A9FF';
  const appUrl = activeWorld.appUrl || null;
  const isExternal = Boolean(appUrl && appUrl.startsWith('http'));
  const isLightBtn = isLightHexColor(accent);

  return createPortal(
    <aside
      role="dialog"
      aria-label={`${activeWorld.name} details`}
      className="fixed left-3 sm:left-5 top-1/2 -translate-y-1/2 z-[115] w-[296px] sm:w-[324px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-180px)] overflow-y-auto bg-[#040915]/[0.94] backdrop-blur-2xl rounded-2xl p-4 sm:p-5 text-white shadow-2xl pointer-events-auto transition-all duration-200"
      style={{
        border: `1.5px solid ${accent}88`,
        boxShadow: `0 22px 58px rgba(0, 0, 0, 0.92), 0 0 34px ${accent}38`,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header: Exempt Logo + X Close */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center min-h-[36px] min-w-0">
          {activeWorld.logoUrl ? (
            <img
              src={activeWorld.logoUrl}
              alt={activeWorld.name}
              data-tint-exempt="sentaient-side-card-logo"
              className="h-9 max-w-[140px] object-contain"
            />
          ) : (
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: accent, boxShadow: `0 0 10px ${accent}` }}
            />
          )}
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close card"
          className="shrink-0 p-1.5 rounded-full text-slate-400 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* App Title */}
      <div
        className="text-xs font-extrabold uppercase tracking-[0.14em] mb-1.5"
        style={{ color: accent, textShadow: `0 0 12px ${accent}88` }}
      >
        {activeWorld.name}
      </div>

      {/* Summary */}
      {activeWorld.summary && (
        <h3 className="text-[15px] font-bold text-white leading-snug mb-2">
          {activeWorld.summary}
        </h3>
      )}

      {/* Description */}
      {activeWorld.description && (
        <p className="text-[13px] text-slate-300 leading-relaxed mb-4">
          {activeWorld.description}
        </p>
      )}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
        {appUrl ? (
          <a
            href={appUrl}
            target={isExternal ? '_blank' : '_self'}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider border border-white/25 transition-transform hover:-translate-y-0.5 cursor-pointer"
            style={{
              background: `linear-gradient(135deg, ${accent}ee, ${accent}99)`,
              color: isLightBtn ? '#050a18' : '#ffffff',
              boxShadow: `0 4px 16px ${accent}44`,
            }}
          >
            <span>Enter App</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        ) : (
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10.5px] font-extrabold uppercase tracking-wider text-sky-100"
            style={{
              background: `linear-gradient(135deg, ${accent}30, ${accent}14)`,
              border: `1px solid ${accent}77`,
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
            />
            <span>Coming Soon</span>
          </span>
        )}

        {activeWorld.name !== 'Sentaient' && (
          <button
            type="button"
            onClick={() => handleVisitWorld(activeWorld.name)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-semibold text-slate-200 hover:text-white bg-white/5 hover:bg-white/12 border border-white/15 transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-cyan-300" />
            <span>Visit World</span>
          </button>
        )}
      </div>
    </aside>,
    document.body
  );
}
