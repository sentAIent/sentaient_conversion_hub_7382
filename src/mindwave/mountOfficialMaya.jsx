import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PassportProvider } from '../context/PassportContext';
import AskMayaConcierge, { MayaLauncherButton } from '../components/ecosystem/AskMayaConcierge';
import { resolveFirstPartyAppConfig } from '../services/sentaientAppPresets';
import {
  loadLauncherMinimizedState,
  saveLauncherMinimizedState,
} from '../services/mayaLauncherConfig';
import { measureMindWaveLayoutObstacles } from './mayaLauncherLayout';
import './maya-mount.css';

export const OFFICIAL_MAYA_ROOT_ID = 'mindwave-official-maya-root';

const DEFAULT_MINDWAVE_CONTEXT = {
  route: '/mindwave',
  entityType: 'mindwave_session',
  entitySummary: 'MindWave Neuro-Acoustic Binaural Beats Studio',
};

const MINDWAVE_HOST_ACTIONS = [
  {
    name: 'apply_preset',
    description: 'Apply a MindWave binaural beat or wellness preset (delta, theta, alpha, beta, gamma, focus, sleep, calm).',
    riskLevel: 'write',
    parameters: {
      type: 'object',
      properties: {
        preset: { type: 'string', description: 'Preset identifier or intent goal' },
      },
    },
  },
  {
    name: 'set_frequencies',
    description: 'Set MindWave carrier frequency (baseHz) and binaural beat frequency (beatHz).',
    riskLevel: 'write',
    parameters: {
      type: 'object',
      properties: {
        beatHz: { type: 'number', description: 'Target binaural beat frequency in Hz' },
        baseHz: { type: 'number', description: 'Carrier base frequency in Hz' },
      },
    },
  },
  {
    name: 'toggle_audio',
    description: 'Play or pause the MindWave binaural beat audio engine.',
    riskLevel: 'write',
  },
];

export function isMindWaveComplianceReady() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.modalFlowManager?.isUnderageBlocked?.()) return false;
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('mindwave_underage_blocked') === 'true') {
      return false;
    }
    if (window.modalFlowManager?.isComplianceComplete?.()) return true;
    return typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('mindwave_compliant'));
  } catch {
    return false;
  }
}

function hasMindWaveAIConsent() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('mindwave_ai_consent_accepted') === 'true';
  } catch {
    return false;
  }
}

async function promptMindWaveAIConsent(onAccepted) {
  try {
    if (typeof window.openAIConsentModal === 'function') {
      window.openAIConsentModal(onAccepted);
      return;
    }
    const mod = await import('../../binaural-assets/js/ui/ai-consent-modal.js');
    if (typeof mod.openAIConsentModal === 'function') {
      mod.openAIConsentModal(onAccepted);
      return;
    }
  } catch (err) {
    console.warn('[OfficialMayaMount] Failed to open AI consent modal:', err);
  }
  onAccepted?.();
}

const eventSubscribers = new Map();

function emitConciergeEvent(eventName, payload) {
  const list = eventSubscribers.get(eventName);
  if (!list) return;
  for (const fn of list) {
    try {
      fn(payload);
    } catch {}
  }
}

export function MindWaveOfficialMayaHost() {
  const [complianceReady, setComplianceReady] = useState(() => isMindWaveComplianceReady());
  const [isOpen, setIsOpen] = useState(false);
  const [configOverrides, setConfigOverrides] = useState(null);
  const [hostContext, setHostContext] = useState(DEFAULT_MINDWAVE_CONTEXT);
  const [extraActions, setExtraActions] = useState([]);
  const [launcherPos, setLauncherPos] = useState({ right: 16, bottom: 88, visible: true });
  const [launcherMinimized, setLauncherMinimized] = useState(() =>
    loadLauncherMinimizedState('mindwave', 'expanded', true)
  );
  const launcherMinRef = useRef(launcherMinimized);
  launcherMinRef.current = launcherMinimized;

  const setMinimizedAndPersist = useCallback((nextMin) => {
    const val = Boolean(nextMin);
    setLauncherMinimized(val);
    saveLauncherMinimizedState('mindwave', val, true);
    emitConciergeEvent(val ? 'minimize' : 'expand', { appId: 'mindwave' });
  }, []);

  const launcherBtnRef = useRef(null);
  const customActionHandlerRef = useRef(null);
  const preDuckVolumeRef = useRef(null);
  const isDuckedRef = useRef(false);
  const isOpenRef = useRef(false);
  isOpenRef.current = isOpen;

  const siteConfig = useMemo(() => {
    const base = resolveFirstPartyAppConfig('mindwave');
    if (!base) return null;
    if (!configOverrides) return base;
    return {
      ...base,
      ...configOverrides,
      features: {
        ...base.features,
        ...(configOverrides.features && typeof configOverrides.features === 'object' ? configOverrides.features : {}),
      },
    };
  }, [configOverrides]);

  const combinedActions = useMemo(() => {
    if (!Array.isArray(extraActions) || extraActions.length === 0) return MINDWAVE_HOST_ACTIONS;
    const seen = new Set(MINDWAVE_HOST_ACTIONS.map((a) => a.name));
    const merged = [...MINDWAVE_HOST_ACTIONS];
    for (const act of extraActions) {
      if (act?.name && !seen.has(act.name)) {
        seen.add(act.name);
        merged.push(act);
      }
    }
    return merged;
  }, [extraActions]);

  const syncCompliance = useCallback(() => {
    const ready = isMindWaveComplianceReady();
    setComplianceReady(ready);
    return ready;
  }, []);

  const restoreDuckedVolume = useCallback(() => {
    if (!isDuckedRef.current) return;
    const prev = preDuckVolumeRef.current;
    isDuckedRef.current = false;
    preDuckVolumeRef.current = null;
    if (typeof prev === 'number' && Number.isFinite(prev) && typeof window.setMasterVolume === 'function') {
      window.setMasterVolume(prev);
    }
  }, []);

  const duckMasterVolume = useCallback(() => {
    if (isDuckedRef.current || typeof window.setMasterVolume !== 'function') return;
    const slider = typeof document !== 'undefined' ? document.getElementById('masterVolSlider') : null;
    const parsed = slider ? parseFloat(slider.value) : 0.5;
    const current = Number.isFinite(parsed) ? parsed : 0.5;
    preDuckVolumeRef.current = current;
    isDuckedRef.current = true;
    window.setMasterVolume(Math.max(0.05, current * 0.25));
  }, []);

  const openDirect = useCallback(() => {
    if (!isMindWaveComplianceReady()) return false;
    setComplianceReady(true);
    setIsOpen(true);
    emitConciergeEvent('open', { appId: 'mindwave' });
    return true;
  }, []);

  const requestOpenMaya = useCallback(() => {
    if (!isMindWaveComplianceReady()) return false;
    setComplianceReady(true);
    if (!hasMindWaveAIConsent()) {
      promptMindWaveAIConsent(() => {
        setIsOpen(true);
        emitConciergeEvent('open', { appId: 'mindwave' });
      });
      return false;
    }
    setIsOpen(true);
    emitConciergeEvent('open', { appId: 'mindwave' });
    return true;
  }, []);

  const handleClose = useCallback(() => {
    restoreDuckedVolume();
    setIsOpen(false);
    emitConciergeEvent('close', { appId: 'mindwave' });
    emitConciergeEvent('stage-visible', { visible: false, appId: 'mindwave' });
  }, [restoreDuckedVolume]);

  const toggleMaya = useCallback(() => {
    if (isOpenRef.current) {
      handleClose();
      return true;
    }
    return requestOpenMaya();
  }, [handleClose, requestOpenMaya]);

  useEffect(() => {
    if (syncCompliance()) return undefined;

    const onComplianceAccepted = () => {
      syncCompliance();
    };
    const onStorage = (ev) => {
      if (!ev || ev.key === 'mindwave_compliant' || ev.key === 'mindwave_underage_blocked') {
        syncCompliance();
      }
    };

    window.addEventListener('mindwave:compliance-accepted', onComplianceAccepted);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onComplianceAccepted);
    document.addEventListener('visibilitychange', onComplianceAccepted);

    let ticks = 0;
    const poll = window.setInterval(() => {
      ticks += 1;
      if (syncCompliance() || ticks >= 34) {
        window.clearInterval(poll);
      }
    }, 300);

    return () => {
      window.removeEventListener('mindwave:compliance-accepted', onComplianceAccepted);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onComplianceAccepted);
      document.removeEventListener('visibilitychange', onComplianceAccepted);
      window.clearInterval(poll);
    };
  }, [syncCompliance]);

  useEffect(() => {
    const api = {
      isOfficialReactMount: true,
      open: requestOpenMaya,
      openDirect,
      close: handleClose,
      toggle: toggleMaya,
      minimize: () => setMinimizedAndPersist(true),
      expand: () => setMinimizedAndPersist(false),
      setMinimized: (val) => setMinimizedAndPersist(Boolean(val)),
      isMinimized: () => Boolean(launcherMinRef.current),
      setPlacement: (patch) => {
        if (patch && typeof patch === 'object') {
          setConfigOverrides((prev) => ({
            ...(prev || {}),
            launcher: { ...(prev?.launcher || {}), ...patch },
          }));
        }
      },
      getPlacement: () => siteConfig?.launcher || null,
      syncCompliance,
      setContext: (ctx) => {
        if (ctx && typeof ctx === 'object') {
          setHostContext((prev) => ({ ...prev, ...ctx, updatedAt: new Date().toISOString() }));
        }
      },
      registerActions: (defs, handler) => {
        if (Array.isArray(defs)) setExtraActions(defs.slice(0, 16));
        if (typeof handler === 'function') customActionHandlerRef.current = handler;
      },
      nudge: (message, ctx) => {
        if (ctx && typeof ctx === 'object') {
          setHostContext((prev) => ({ ...prev, ...ctx, updatedAt: new Date().toISOString() }));
        }
        emitConciergeEvent('nudge', { message, context: ctx });
      },
      setPassportSession: () => {},
      on: (eventName, cb) => {
        if (!eventName || typeof cb !== 'function') return;
        const set = eventSubscribers.get(eventName) || new Set();
        set.add(cb);
        eventSubscribers.set(eventName, set);
      },
      off: (eventName, cb) => {
        const set = eventSubscribers.get(eventName);
        if (!set) return;
        set.delete(cb);
      },
      updateConfig: (nextCfg) => {
        if (nextCfg && typeof nextCfg === 'object') {
          setConfigOverrides((prev) => ({ ...(prev || {}), ...nextCfg }));
        }
      },
    };

    document.getElementById('sentaient-maya-embed-root')?.remove?.();
    document.getElementById('mindwave-maya-concierge-script')?.remove?.();

    window.__mindwaveOfficialMaya = api;
    window.MayaConcierge = api;
    window.dispatchEvent(new CustomEvent('mindwave:official-maya-ready'));
    emitConciergeEvent('ready', { appId: 'mindwave' });

    return () => {
      restoreDuckedVolume();
    };
  }, [handleClose, openDirect, requestOpenMaya, restoreDuckedVolume, setMinimizedAndPersist, siteConfig?.launcher, syncCompliance, toggleMaya]);

  useEffect(() => {
    if (!complianceReady || isOpen || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    let rafId = 0;
    let settleTimer = 0;

    const updatePositionNow = () => {
      const next = measureMindWaveLayoutObstacles(document, window, launcherBtnRef.current);
      setLauncherPos((prev) =>
        prev.right === next.right && prev.bottom === next.bottom && prev.visible === next.visible
          ? prev
          : next
      );
    };

    const scheduleSync = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updatePositionNow();
      });
    };

    const onLayoutTransition = () => {
      scheduleSync();
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(updatePositionNow, 520);
    };

    scheduleSync();
    const initTimer1 = window.setTimeout(updatePositionNow, 150);
    const initTimer2 = window.setTimeout(updatePositionNow, 550);

    window.addEventListener('resize', onLayoutTransition);
    window.addEventListener('mindwave:layout-change', onLayoutTransition);
    const vv = window.visualViewport;
    if (vv && typeof vv.addEventListener === 'function') {
      vv.addEventListener('resize', onLayoutTransition);
    }

    const transitionEls = [];
    for (const id of ['leftPanel', 'rightPanel', 'topControlBar', 'bottomControlBar']) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('transitionend', scheduleSync);
        transitionEls.push(el);
      }
    }

    let mutationObserver = null;
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(onLayoutTransition);
      for (const id of ['leftPanel', 'rightPanel', 'topHeader', 'cookieConsentBanner', 'pomodoroOverlay']) {
        const el = document.getElementById(id);
        if (el) mutationObserver.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
      }
      const bottomBar = document.getElementById('bottomControlBar');
      if (bottomBar) {
        mutationObserver.observe(bottomBar, {
          attributes: true,
          attributeFilter: ['class', 'style'],
          subtree: true,
        });
      }
    }

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleSync);
      for (const id of ['leftPanel', 'rightPanel', 'bottomControlBar', 'topHeader']) {
        const el = document.getElementById(id);
        if (el) resizeObserver.observe(el);
      }
      if (launcherBtnRef.current) {
        resizeObserver.observe(launcherBtnRef.current);
      }
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (settleTimer) window.clearTimeout(settleTimer);
      window.clearTimeout(initTimer1);
      window.clearTimeout(initTimer2);
      window.removeEventListener('resize', onLayoutTransition);
      window.removeEventListener('mindwave:layout-change', onLayoutTransition);
      if (vv && typeof vv.removeEventListener === 'function') {
        vv.removeEventListener('resize', onLayoutTransition);
      }
      for (const el of transitionEls) {
        el.removeEventListener('transitionend', scheduleSync);
      }
      if (mutationObserver) mutationObserver.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [complianceReady, isOpen]);

  const handleBridgeEvent = useCallback(
    (eventType, payload) => {
      if (eventType === 'maya:speaking-start') {
        duckMasterVolume();
        emitConciergeEvent('speaking-start', { appId: 'mindwave', ...(payload || {}) });
      } else if (eventType === 'maya:speaking-end') {
        restoreDuckedVolume();
        emitConciergeEvent('speaking-end', { appId: 'mindwave', ...(payload || {}) });
      } else if (eventType === 'maya:stage-visible') {
        emitConciergeEvent('stage-visible', { visible: Boolean(payload?.visible), appId: 'mindwave' });
      }
    },
    [duckMasterVolume, restoreDuckedVolume]
  );

  const handleInvokeHostAction = useCallback(async (name, params = {}) => {
    if (name === 'apply_preset') {
      const preset = String(params?.preset || 'focus').trim().toLowerCase();
      if (typeof window.applyPreset === 'function') {
        window.applyPreset(preset, null, true, true);
        return { ok: true, preset };
      }
      if (typeof window.applyAIIntent === 'function') {
        window.applyAIIntent(preset);
        return { ok: true, preset };
      }
      return { ok: false, error: 'Preset controller not initialized.' };
    }

    if (name === 'set_frequencies') {
      const beatHz = Number(params?.beatHz);
      const baseHz = Number(params?.baseHz);
      if (Number.isFinite(beatHz) && typeof window.setBeatFrequency === 'function') {
        window.setBeatFrequency(beatHz);
      }
      if (typeof window.updateFrequencies === 'function') {
        window.updateFrequencies(
          Number.isFinite(baseHz) ? baseHz : undefined,
          Number.isFinite(beatHz) ? beatHz : undefined
        );
      }
      return {
        ok: true,
        beatHz: Number.isFinite(beatHz) ? beatHz : undefined,
        baseHz: Number.isFinite(baseHz) ? baseHz : undefined,
      };
    }

    if (name === 'toggle_audio') {
      if (typeof window.handlePlayClick === 'function') {
        window.handlePlayClick();
        return { ok: true, toggled: true };
      }
      if (typeof window.togglePlay === 'function') {
        window.togglePlay();
        return { ok: true, toggled: true };
      }
      return { ok: false, error: 'Audio play toggle unavailable.' };
    }

    if (typeof customActionHandlerRef.current === 'function') {
      try {
        const result = await customActionHandlerRef.current(name, params);
        return { ok: true, result };
      } catch (err) {
        return { ok: false, error: err?.message || 'Action failed.' };
      }
    }

    return { ok: false, error: `Unknown host action: ${name}` };
  }, []);

  if (!complianceReady) {
    return null;
  }

  const analyticsContext = {
    embedSource: 'first_party_embed',
    appId: 'mindwave',
    hostOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com',
    hostPath: typeof window !== 'undefined' ? window.location.pathname : '/',
  };

  return (
    <>
      <MayaLauncherButton
        buttonRef={launcherBtnRef}
        isOpen={isOpen}
        onClick={requestOpenMaya}
        appId="mindwave"
        launcherConfig={siteConfig?.launcher || null}
        minimized={launcherMinimized}
        onMinimizedChange={setMinimizedAndPersist}
        analyticsContext={analyticsContext}
        disableAutoPosition={true}
        className="fixed max-w-[calc(100vw-24px)] z-[9990] pointer-events-auto mw-maya-launcher-dynamic"
        style={{
          right: `${launcherPos.right}px`,
          bottom: `${launcherPos.bottom}px`,
          ...(launcherPos.visible ? {} : { opacity: 0, pointerEvents: 'none' }),
        }}
      />
      <AskMayaConcierge
        isOpen={isOpen}
        onClose={handleClose}
        appId="mindwave"
        siteConfig={siteConfig}
        hostContext={hostContext}
        hostActions={combinedActions}
        onInvokeHostAction={handleInvokeHostAction}
        onEmitBridgeEvent={handleBridgeEvent}
        analyticsContext={analyticsContext}
      />
    </>
  );
}

export function mountOfficialMaya() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (window.__mindwaveOfficialMayaMounted) {
    return document.getElementById(OFFICIAL_MAYA_ROOT_ID);
  }
  window.__mindwaveOfficialMayaMounted = true;

  let container = document.getElementById(OFFICIAL_MAYA_ROOT_ID);
  if (!container) {
    container = document.createElement('div');
    container.id = OFFICIAL_MAYA_ROOT_ID;
    document.body.appendChild(container);
  }

  const root = createRoot(container);
  root.render(
    <PassportProvider>
      <MindWaveOfficialMayaHost />
    </PassportProvider>
  );
  return container;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountOfficialMaya(), { once: true });
  } else {
    mountOfficialMaya();
  }
}
