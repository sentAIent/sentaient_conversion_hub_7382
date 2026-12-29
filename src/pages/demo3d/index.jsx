import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { LayoutGrid, KeyRound } from 'lucide-react';
import Header from '../../components/ui/Header';
import Scene3D from './components/Scene3D';
import { goToStation } from './navigation/WaypointNavigator';
import { useAutoTour } from './navigation/useAutoTour';
import FeedbackModal from '../../components/analytics/FeedbackModal';
import AskMayaConcierge, { MayaLauncherButton, PassportModal } from '../../components/ecosystem/AskMayaConcierge';
import EcosystemDirectoryModal from '../../components/ecosystem/EcosystemDirectoryModal';
import MiniSandboxDrawer from '../../components/ecosystem/MiniSandboxDrawer';
import { usePassport } from '../../context/PassportContext';
import { MAYA_EXPLAIN_APP_EVENT } from '../../services/mayaEngine';
import { navigateToWorldByApp, controlUniverseTour } from '../../services/ecosystemBridge';
import {
  EXCLUSIVE_WIDGET_OPEN_EVENT,
  WORLD_ENTERED_EVENT,
  emitExclusiveWidgetOpen,
  resolveWorldWidgetAction,
} from '../../services/worldWidgetCoordinator';

const ReturnToHubButton = () => {
  const [visible, setVisible] = useState(false);
  const tour = useAutoTour();

  useEffect(() => {
    let lastVisible = false;
    const check = () => {
      if (document.hidden) return;
      const p = (window._isTransitActive && window._warpProgress !== undefined)
        ? window._warpProgress 
        : (window._worldPauseLockProgress !== undefined && window._worldPauseLockProgress !== null)
          ? window._worldPauseLockProgress
          : (window._currentProgress || 0);
      const nextVisible = p > 0.015;
      if (nextVisible !== lastVisible) {
        lastVisible = nextVisible;
        setVisible(nextVisible);
      }
    };
    check();
    const id = window.setInterval(check, 120);
    return () => window.clearInterval(id);
  }, []);

  const handleBack = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    tour.stopTour();
    if (window.clearActiveWorldPause) window.clearActiveWorldPause();
    ['icebreakerCaveLocked', 'icebreakerThawLocked', 'icebreakerTextLocked', 'mindwaveLocked', 'interstellarLocked', 'autopilotLocked', 'contangoLocked', 'swarmLocked', 'orbitalLocked'].forEach(k => { 
      window[k] = false; 
    });
    
    if (window.directTeleportTo) {
      window.directTeleportTo(0, 1350);
    } else if (window._goToStation) {
      window._goToStation(0, 1350);
    } else {
      goToStation(0, 1350);
    }
  };

  return (
    <div 
      className="fixed top-[48px] sm:top-[58px] lg:top-3 left-1/2 -translate-x-1/2 z-[10000000] pointer-events-none transition-all duration-300 flex flex-nowrap items-center justify-center gap-1.5 sm:gap-2.5 max-w-[96vw]"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate(-50%, 0)' : 'translate(-50%, -10px)',
        pointerEvents: visible ? 'auto' : 'none'
      }}
    >
      <button 
        onClick={handleBack}
        aria-label="Return to Home Hub"
        className="group flex items-center gap-1 sm:gap-2 px-2.5 py-1 sm:px-4 sm:py-1.5 bg-black/85 hover:bg-black/95 border border-emerald-500/60 hover:border-emerald-400 text-emerald-400 hover:text-emerald-300 rounded-full font-mono text-[10px] sm:text-xs tracking-wider backdrop-blur-md shadow-lg shadow-emerald-950/60 hover:shadow-emerald-500/25 transition-all duration-200 cursor-pointer active:scale-95 whitespace-nowrap"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
        <span className="transition-transform duration-200 group-hover:-translate-x-1 text-xs leading-none">←</span>
        <span className="sm:hidden">HUB</span>
        <span className="hidden sm:inline">RETURN TO HUB</span>
      </button>

      {tour.isActive && (
        <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 px-2.5 py-1 sm:px-3.5 sm:py-1.5 bg-black/90 border border-sky-500/60 rounded-full font-mono text-[10px] sm:text-xs tracking-wider backdrop-blur-md shadow-lg shadow-sky-950/70 text-sky-300 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse hidden sm:inline-block"></span>
          <span>{tour.currentStationIndex}/16</span>
          <span className="text-white/60">{tour.isPaused ? '(PAUSED)' : `(${tour.remainingSeconds}s)`}</span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              tour.stopTour();
            }}
            aria-label="Exit Auto Tour"
            title="Exit Auto Tour and remain in this world"
            className="ml-1 px-2 py-0.5 rounded-full bg-rose-500/20 hover:bg-rose-500/40 border border-rose-400/50 text-rose-200 hover:text-white text-[9px] sm:text-[10px] font-bold tracking-wider transition-colors cursor-pointer whitespace-nowrap"
          >
            ✕ EXIT TOUR
          </button>
        </div>
      )}
    </div>
  );
};

const Demo3DHome = () => {
  const { passport } = usePassport();
  const [mayaOpen, setMayaOpen] = useState(false);
  const [mayaViewMode, setMayaViewMode] = useState('mini');
  const [pendingAppBriefing, setPendingAppBriefing] = useState(null);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [sandboxApp, setSandboxApp] = useState(null);
  const mayaAutoExpandedRef = useRef(false);

  const openMayaManually = () => {
    mayaAutoExpandedRef.current = false;
    setMayaViewMode((window._currentProgress || 0) > 0.015 ? 'mini' : 'standard');
    emitExclusiveWidgetOpen('maya');
    setMayaOpen(true);
  };

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    window._openEcosystemSandbox = (worldName) => {
      if (worldName && String(worldName).toLowerCase() !== 'cloveh2o') {
        setSandboxApp(worldName);
      }
    };
    window._openEcosystemDirectory = () => setDirectoryOpen(true);
    window._openMayaConcierge = openMayaManually;
    window._openPassportModal = () => setPassportOpen(true);

    const onWorldEntered = (ev) => {
      const action = resolveWorldWidgetAction(
        'maya',
        ev?.detail?.worldId || null,
        mayaAutoExpandedRef.current
      );
      if (action === 'expand') {
        mayaAutoExpandedRef.current = true;
        setMayaViewMode('mini');
        emitExclusiveWidgetOpen('maya');
        setMayaOpen(true);
      } else if (action === 'collapse') {
        mayaAutoExpandedRef.current = false;
        setMayaOpen(false);
      }
    };
    const onExclusiveOpen = (ev) => {
      if (ev?.detail?.source && ev.detail.source !== 'maya') {
        mayaAutoExpandedRef.current = false;
        setMayaOpen(false);
      }
    };

    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setDirectoryOpen((prev) => !prev);
      }
    };
    const onExplainApp = (ev) => {
      const appId = ev?.detail?.appId;
      if (!appId) return;
      setPendingAppBriefing(appId);
      if (ev?.detail?.openModal !== false) {
        openMayaManually();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(MAYA_EXPLAIN_APP_EVENT, onExplainApp);
    window.addEventListener(WORLD_ENTERED_EVENT, onWorldEntered);
    window.addEventListener(EXCLUSIVE_WIDGET_OPEN_EVENT, onExclusiveOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(MAYA_EXPLAIN_APP_EVENT, onExplainApp);
      window.removeEventListener(WORLD_ENTERED_EVENT, onWorldEntered);
      window.removeEventListener(EXCLUSIVE_WIDGET_OPEN_EVENT, onExclusiveOpen);
      delete window._openEcosystemSandbox;
      delete window._openEcosystemDirectory;
      delete window._openMayaConcierge;
      delete window._openPassportModal;
    };
  }, []);

  useEffect(() => {
    let pendingWorld = null;
    let pendingTour = null;
    try {
      const params = new URLSearchParams(window.location.search);
      pendingWorld = params.get('world') || window.sessionStorage?.getItem('sentaient_pending_world');
      pendingTour = params.get('tour') || window.sessionStorage?.getItem('sentaient_pending_tour');
      window.sessionStorage?.removeItem('sentaient_pending_world');
      window.sessionStorage?.removeItem('sentaient_pending_tour');
      if (params.has('world') || params.has('tour')) {
        params.delete('world');
        params.delete('tour');
        const nextQs = params.toString();
        const nextUrl = window.location.pathname + (nextQs ? `?${nextQs}` : '') + window.location.hash;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore storage / history restrictions
    }

    if (!pendingWorld && !pendingTour) return undefined;

    let attempts = 0;
    const poll = window.setInterval(() => {
      attempts += 1;
      if (typeof window.directTeleportTo === 'function') {
        window.clearInterval(poll);
        if (pendingWorld) {
          navigateToWorldByApp(pendingWorld);
        } else if (pendingTour) {
          controlUniverseTour('start', pendingTour !== 'start' ? pendingTour : null);
        }
      } else if (attempts >= 25) {
        window.clearInterval(poll);
      }
    }, 150);

    return () => window.clearInterval(poll);
  }, []);

  return (
    <div className="fixed inset-0 w-full h-[100dvh] min-h-[100dvh] bg-gradient-to-b from-[#0a0a1a] to-[#020205] font-sans text-white overflow-hidden">
      <Helmet>
        <title>sentAIent | Quantum Wormhole Experience</title>
        <meta
          name="description"
          content="Explore our portfolio of autonomous marketing, legal analysis, wellness, and interactive entertainment platforms in a scroll-driven wormhole journey."
        />
        <meta name="theme-color" content="#0a0a1a" />
      </Helmet>

      {/* Return to Hub Button - Fixed Top-Center in Header Bar */}
      <ReturnToHubButton />

      {/* Header stays on top */}
      <div className="absolute top-0 left-0 w-full z-50">
        <Header />
      </div>

      {/* Full screen 3D Canvas */}
      <div className="absolute inset-0 w-full h-full z-0">
        <Scene3D />
      </div>

      {/* Ecosystem Command Dock: Stacked vertically in top-left corner */}
      <div className="fixed top-2.5 left-2.5 sm:top-4 sm:left-4 z-[75] flex flex-col items-start gap-1.5 sm:gap-2">
        <button
          onClick={() => setDirectoryOpen(true)}
          className="group inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-gradient-to-r from-sky-500/25 via-slate-900/90 to-slate-950/90 hover:from-sky-500/35 hover:to-slate-900/95 border border-sky-400/55 hover:border-sky-300/85 text-sky-100 text-[11px] font-semibold tracking-tight backdrop-blur-md shadow-[0_4px_18px_rgba(14,165,233,0.22)] hover:-translate-y-0.5 transition-all cursor-pointer"
          title="Explore all 14+ sentAIent apps (⌘K)"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-sky-300 group-hover:scale-110 transition-transform" />
          <span>Explore Apps</span>
          <span className="px-1.5 py-0.2 rounded-full bg-sky-400/20 text-sky-200 text-[9px] font-mono font-bold">
            14+
          </span>
        </button>

        <button
          onClick={() => setPassportOpen(true)}
          className="group inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-gradient-to-r from-emerald-500/25 via-emerald-950/90 to-slate-950/90 hover:from-emerald-500/35 hover:to-emerald-900/95 border border-emerald-400/55 hover:border-emerald-300/85 text-emerald-100 text-[11px] font-semibold tracking-tight backdrop-blur-md shadow-[0_4px_18px_rgba(16,185,129,0.24)] hover:-translate-y-0.5 transition-all cursor-pointer"
          title="sentAIent Universal Passport & Shared Credits"
        >
          <KeyRound className="w-3.5 h-3.5 text-emerald-300 group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline">Passport</span>
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-400/20 text-emerald-200 text-[9px] font-mono font-bold">
            {passport.credits} CR
          </span>
        </button>

        <FeedbackModal
          currentApp="sentAIent's App Ecosystem"
          enableAutoPrompt={false}
          compact
          triggerClassName="relative inline-flex items-center"
          buttonClassName="group inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-gradient-to-r from-cyan-500/25 via-slate-900/90 to-slate-950/90 hover:from-cyan-500/35 hover:to-slate-900/95 border border-cyan-400/55 hover:border-cyan-300/85 text-cyan-100 text-[11px] font-semibold tracking-tight backdrop-blur-md shadow-[0_4px_18px_rgba(34,211,238,0.22)] hover:-translate-y-0.5 transition-all cursor-pointer active:scale-95"
        />
      </div>

      {/* Bottom-Right Maya Concierge Launcher */}
      <MayaLauncherButton
        isOpen={mayaOpen}
        onClick={openMayaManually}
        appId="sentaient"
        analyticsContext={{
          embedSource: 'sentaient_site',
          appId: 'sentaient',
          hostOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com',
          hostPath: '/',
        }}
      />

      {/* Ecosystem Overlays */}
      <AskMayaConcierge
        isOpen={mayaOpen}
        viewMode={mayaViewMode}
        onViewModeChange={setMayaViewMode}
        onClose={() => {
          mayaAutoExpandedRef.current = false;
          setMayaOpen(false);
        }}
        appId="sentaient"
        analyticsContext={{
          embedSource: 'sentaient_site',
          appId: 'sentaient',
          hostOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com',
          hostPath: '/',
        }}
        onOpenSandbox={(appId) => setSandboxApp(appId)}
        onOpenDirectory={() => setDirectoryOpen(true)}
        onOpenPassport={() => setPassportOpen(true)}
        pendingAppBriefing={pendingAppBriefing}
        onConsumedAppBriefing={() => setPendingAppBriefing(null)}
      />
      <EcosystemDirectoryModal
        isOpen={directoryOpen}
        onClose={() => setDirectoryOpen(false)}
        onOpenSandbox={(appId) => setSandboxApp(appId)}
      />
      <MiniSandboxDrawer
        appNameOrId={sandboxApp}
        isOpen={Boolean(sandboxApp)}
        onClose={() => setSandboxApp(null)}
      />
      <PassportModal
        isOpen={passportOpen}
        onClose={() => setPassportOpen(false)}
      />
    </div>
  );
};

export default Demo3DHome;
