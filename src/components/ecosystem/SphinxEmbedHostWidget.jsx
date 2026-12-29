import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize2,
  Minimize2,
  Minus,
  ShieldAlert,
  UnfoldVertical,
  X,
} from 'lucide-react';
import { createSphinxAnalyticsTracker } from '../../sphinx/embedAnalytics';

const COLLAPSE_STORAGE_KEY = 'sentaient_sphinx_launcher_collapsed';

function createChannelToken() {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `sx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Floating SPHINX Embed Host widget for sentAIent.com.
 * Mirrors MindWaveEmbedWidget's minimized / compact / fullscreen UX and logo collapse arrow,
 * ALWAYS loading /sphinx/embed/ (never raw /sphinx/) so there is zero duplicate Ask Maya button.
 */
export default function SphinxEmbedHostWidget({
  defaultMode = 'minimized',
  preset = 'all',
  position = 'bottom-right',
  bottomOffset = 148,
  analyticsContext = {},
  onLocalFeature,
}) {
  const [windowMode, setWindowMode] = useState(defaultMode);
  const [pillCollapsed, setPillCollapsed] = useState(() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(COLLAPSE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [iframeMounted, setIframeMounted] = useState(defaultMode !== 'minimized');
  const [activeTab, setActiveTab] = useState('alerts');
  const [locationLabel, setLocationLabel] = useState(null);
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight || 900 : 900
  );
  const [reportedContentHeight, setReportedContentHeight] = useState(0);

  const iframeRef = useRef(null);
  const channelTokenRef = useRef(null);
  if (!channelTokenRef.current) channelTokenRef.current = createChannelToken();
  const trackerRef = useRef(null);
  const impressionFiredRef = useRef(false);

  const dockEdge = position === 'bottom-left' ? 'left' : 'right';
  const sideStyle = dockEdge === 'right' ? { right: '16px' } : { left: '16px' };

  const embedSrc = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com';
    const path = typeof window !== 'undefined' ? window.location.pathname : '/';
    const params = new URLSearchParams();
    params.set('theme', 'dark');
    params.set('hostChrome', '1');
    params.set('embedSource', analyticsContext.embedSource || 'sentaient_site');
    params.set('hostOrigin', analyticsContext.hostOrigin || origin);
    params.set('hostPath', analyticsContext.hostPath || path);
    params.set('parentOrigin', origin);
    params.set('channelToken', channelTokenRef.current);
    if (preset && preset !== 'all') params.set('preset', preset);
    return `/sphinx/embed/?${params.toString()}`;
  }, [analyticsContext.embedSource, analyticsContext.hostOrigin, analyticsContext.hostPath, preset]);

  const postModeToIframe = useCallback((mode) => {
    if (!iframeRef.current?.contentWindow || typeof window === 'undefined') return;
    if (mode === 'minimized') return;
    try {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'sphinx:window-mode',
          channelToken: channelTokenRef.current,
          windowMode: mode,
        },
        window.location.origin
      );
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const updateViewport = () => {
      const nextH = window.visualViewport?.height || window.innerHeight || 900;
      setViewportHeight(Math.round(nextH));
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('resize', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('resize', updateViewport);
    };
  }, []);

  useEffect(() => {
    const tracker = createSphinxAnalyticsTracker({
      embedSource: analyticsContext.embedSource || 'sentaient_site',
      hostOrigin: analyticsContext.hostOrigin,
      hostPath: analyticsContext.hostPath,
      onLocalFeature,
      initialSnapshot: { windowMode, activeTab, locationLabel },
    });
    trackerRef.current = tracker;
    if (!impressionFiredRef.current) {
      impressionFiredRef.current = true;
      tracker.track('sphinx_embed_impression', { windowMode });
    }
    return () => {
      tracker.dispose();
      trackerRef.current = null;
    };
    // Intentionally initialize once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    trackerRef.current?.updateContext({
      embedSource: analyticsContext.embedSource || 'sentaient_site',
      hostOrigin: analyticsContext.hostOrigin,
      hostPath: analyticsContext.hostPath,
    });
  }, [analyticsContext.embedSource, analyticsContext.hostOrigin, analyticsContext.hostPath]);

  useEffect(() => {
    trackerRef.current?.updateSnapshot({ windowMode, activeTab, locationLabel });
    postModeToIframe(windowMode);
  }, [windowMode, activeTab, locationLabel, postModeToIframe]);

  const setCollapsedState = useCallback((nextVal) => {
    const next = Boolean(nextVal);
    setPillCollapsed(next);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? '1' : '0');
      }
    } catch {}
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('sentaient:exempt-sync'));
      });
    }
  }, []);

  const transitionMode = useCallback((nextMode) => {
    setWindowMode((prev) => {
      if (prev === nextMode) return prev;
      if (nextMode !== 'minimized') {
        setIframeMounted(true);
        trackerRef.current?.startOpenSession({ windowMode: nextMode });
      } else {
        trackerRef.current?.stopOpenSession({ windowMode: 'minimized' });
      }
      trackerRef.current?.track('sphinx_mode_changed', {
        fromMode: prev,
        toMode: nextMode,
        windowMode: nextMode,
      });
      return nextMode;
    });
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('sentaient:exempt-sync'));
      });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onMessage = (ev) => {
      if (ev.origin !== window.location.origin) return;
      const d = ev.data;
      if (!d || typeof d !== 'object') return;
      if (d.channelToken && d.channelToken !== channelTokenRef.current) return;

      const t = d.type;
      if (t === 'sphinx:ready') {
        trackerRef.current?.track('sphinx_embed_loaded', { preset: d.preset || preset });
        postModeToIframe(windowMode);
      } else if (t === 'sphinx:location-changed') {
        const label = d.label ? String(d.label) : null;
        if (label) setLocationLabel(label);
        trackerRef.current?.track('sphinx_location_updated', { label });
      } else if (t === 'sphinx:profile-saved') {
        const label = d.label ? String(d.label) : null;
        if (label) setLocationLabel(label);
        trackerRef.current?.track('sphinx_profile_saved', { label });
      } else if (t === 'sphinx:content-height') {
        const nextH = Number(d.preferredHeight);
        if (Number.isFinite(nextH) && nextH > 0) {
          setReportedContentHeight(Math.round(Math.min(1400, Math.max(360, nextH))));
        }
      } else if (
        t === 'sphinx:set-window-mode' &&
        (d.windowMode === 'compact' || d.windowMode === 'tall' || d.windowMode === 'fullscreen')
      ) {
        transitionMode(d.windowMode);
      } else if (t === 'sphinx:toggle-expand') {
        transitionMode(d.expanded ? 'fullscreen' : 'compact');
      } else if (t === 'sphinx:close') {
        transitionMode('minimized');
      } else if (t === 'sphinx:analytics-event' && d.event && typeof d.event === 'object') {
        const evName = String(d.event.eventName || '');
        if (d.event.tab) setActiveTab(String(d.event.tab));
        // Skip duplicating events already fired by host
        if (evName && evName !== 'embed_ready') {
          trackerRef.current?.track(evName, d.event);
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [preset, transitionMode, postModeToIframe, windowMode]);

  useEffect(() => {
    if (windowMode === 'minimized' || typeof window === 'undefined') return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') transitionMode('minimized');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [windowMode, transitionMode]);

  const isFullscreen = windowMode === 'fullscreen';
  const isTall = windowMode === 'tall';
  const isCompact = windowMode === 'compact';

  const chromeHeight = 44;
  const maxCompactHeight = Math.max(480, viewportHeight - 64);
  const desiredCompactHeight = reportedContentHeight ? reportedContentHeight + chromeHeight : 720;
  const compactHeightPx = Math.min(Math.max(desiredCompactHeight, 620), maxCompactHeight);

  return (
    <>
      {/* Minimized floating launcher (matches MindWave pill + collapse-to-logo arrow) */}
      {windowMode === 'minimized' && (
        <div
          data-testid="sphinx-launcher-root"
          data-tint-exempt="sphinx-embed"
          style={{
            position: 'fixed',
            bottom: `calc(${bottomOffset}px + env(safe-area-inset-bottom, 0px))`,
            ...sideStyle,
            zIndex: 92,
          }}
          className="flex items-center pointer-events-auto"
        >
          {pillCollapsed ? (
            <div className="relative inline-flex items-center">
              <button
                type="button"
                data-testid="sphinx-launcher-expand-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCollapsedState(false);
                }}
                aria-label="Expand Sphinx button"
                title="Expand Sphinx button"
                className="mr-1 w-6 h-6 rounded-full bg-slate-950/90 hover:bg-slate-900 border border-cyan-400/50 text-cyan-300 flex items-center justify-center shadow-lg cursor-pointer transition-all"
              >
                {dockEdge === 'right' ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => transitionMode('compact')}
                aria-label="Open Sphinx Threat Intelligence Window"
                title="Open Sphinx Threat Intelligence Window"
                className="group relative w-11 h-11 rounded-full border border-cyan-400/75 bg-slate-950/95 shadow-[0_10px_28px_rgba(6,182,212,0.32)] flex items-center justify-center overflow-hidden cursor-pointer hover:scale-105 transition-transform"
              >
                <img
                  src="/sphinx_logo_final.png"
                  alt="Sphinx"
                  className="w-7 h-7 object-contain"
                />
              </button>
            </div>
          ) : (
            <div
              style={{
                borderColor: 'rgba(34, 211, 238, 0.58)',
                background: 'linear-gradient(135deg, rgba(2, 6, 23, 0.94), rgba(6, 24, 38, 0.92))',
                boxShadow: '0 10px 30px rgba(6, 182, 212, 0.24), 0 4px 16px rgba(2, 6, 23, 0.58)',
                flexDirection: dockEdge === 'left' ? 'row-reverse' : 'row',
              }}
              className="group flex items-stretch overflow-hidden p-0 rounded-full border backdrop-blur-xl text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            >
              <button
                type="button"
                onClick={() => transitionMode('compact')}
                aria-label="Open Sphinx Threat Intelligence Window"
                title="Open Sphinx Threat Intelligence Window"
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 text-left cursor-pointer"
              >
                <div className="relative w-9 h-9 shrink-0 rounded-full overflow-hidden border border-cyan-400/75 bg-slate-950/95 flex items-center justify-center p-1">
                  <img
                    src="/sphinx_logo_final.png"
                    alt="Sphinx"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex flex-col leading-tight pr-0.5">
                  <span className="text-[11px] font-bold tracking-tight text-white flex items-center gap-1.5">
                    <span>Sphinx</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                  </span>
                  <span className="text-[9px] font-medium text-cyan-200/85 tracking-wide whitespace-nowrap">
                    Threat Intel • Security
                  </span>
                </div>
              </button>
              <button
                type="button"
                data-testid="sphinx-launcher-minimize-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCollapsedState(true);
                }}
                aria-label="Minimize Sphinx button to logo"
                title="Minimize Sphinx button to logo"
                className="px-2 flex items-center justify-center border-l border-cyan-400/25 text-cyan-200/70 hover:text-white hover:bg-cyan-500/15 transition-colors cursor-pointer"
              >
                {dockEdge === 'right' ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating Compact / Tall / Fullscreen Window (keeps iframe alive while mounted) */}
      {iframeMounted && (
        <div
          role="dialog"
          aria-label="Sphinx Threat Intelligence & Security"
          data-testid="sphinx-embed-window"
          data-window-mode={windowMode}
          data-tint-exempt="sphinx-embed"
          style={
            isFullscreen
              ? {
                  position: 'fixed',
                  inset: '16px',
                  zIndex: 200002,
                  display: 'flex',
                  transition: 'width 0.2s ease, height 0.2s ease, top 0.2s ease, bottom 0.2s ease',
                }
              : isTall
              ? {
                  position: 'fixed',
                  top: '12px',
                  bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
                  ...sideStyle,
                  width: 'min(480px, calc(100vw - 24px))',
                  height: 'calc(100dvh - 24px - env(safe-area-inset-bottom, 0px))',
                  zIndex: 200001,
                  display: 'flex',
                  transition: 'width 0.2s ease, height 0.2s ease, top 0.2s ease, bottom 0.2s ease',
                }
              : isCompact
              ? {
                  position: 'fixed',
                  bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
                  ...sideStyle,
                  width: 'min(440px, calc(100vw - 24px))',
                  height: `${compactHeightPx}px`,
                  maxHeight: 'calc(100dvh - 32px)',
                  zIndex: 200000,
                  display: 'flex',
                  transition: 'width 0.2s ease, height 0.2s ease, top 0.2s ease, bottom 0.2s ease',
                }
              : {
                  display: 'none',
                }
          }
          className="flex-col rounded-2xl overflow-hidden bg-[#040914] border border-cyan-400/55 shadow-[0_24px_64px_rgba(0,0,0,0.88),0_0_32px_rgba(6,182,212,0.22)]"
        >
          {/* Window Chrome */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 bg-gradient-to-r from-slate-950 via-[#07182a] to-slate-950 border-b border-cyan-400/30 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src="/sphinx_logo_final.png"
                alt="Sphinx"
                className="w-5 h-5 object-contain shrink-0"
              />
              <div className="flex flex-col leading-tight min-w-0">
                <span className="text-[11px] font-bold text-white truncate flex items-center gap-1.5">
                  <ShieldAlert className="w-3 h-3 text-cyan-400 shrink-0" />
                  Sphinx Security
                </span>
                <span className="text-[9px] text-cyan-200/80 font-mono truncate">
                  Threat Intel • Defense OS{locationLabel ? ` • ${locationLabel}` : ''}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <a
                href="/sphinx/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackerRef.current?.track('sphinx_open_full', { windowMode })}
                title="Open Full 3D SPHINX"
                className="p-1.5 rounded-lg text-cyan-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <div className="flex items-center gap-0.5 bg-white/5 border border-cyan-400/25 rounded-lg p-0.5">
                <button
                  type="button"
                  data-testid="sphinx-size-compact"
                  onClick={() => transitionMode('compact')}
                  aria-label="Compact auto-fit Sphinx window"
                  title="Compact (auto-fit)"
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    isCompact
                      ? 'bg-cyan-500/25 text-cyan-200 shadow-inner'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid="sphinx-size-tall"
                  onClick={() => transitionMode('tall')}
                  aria-label="Expand Sphinx window to full height"
                  title="Full height drawer"
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    isTall
                      ? 'bg-cyan-500/25 text-cyan-200 shadow-inner'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <UnfoldVertical className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid="sphinx-size-fullscreen"
                  onClick={() => transitionMode('fullscreen')}
                  aria-label="Expand Sphinx window fullscreen"
                  title="Fullscreen"
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    isFullscreen
                      ? 'bg-cyan-500/25 text-cyan-200 shadow-inner'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => transitionMode('minimized')}
                aria-label="Minimize Sphinx window"
                title="Minimize"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => transitionMode('minimized')}
                aria-label="Close Sphinx window"
                title="Close"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Dedicated /sphinx/embed/ Iframe (zero duplicate Ask Maya inside!) */}
          <iframe
            ref={iframeRef}
            src={embedSrc}
            title="Sphinx Threat Intelligence & Security"
            allow="geolocation; clipboard-write"
            className="flex-1 w-full border-0 bg-[#040914]"
          />
        </div>
      )}
    </>
  );
}
