import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PassportProvider } from '../context/PassportContext';
import AskMayaConcierge, { MayaLauncherButton } from '../components/ecosystem/AskMayaConcierge';
import { resolveFirstPartyAppConfig } from '../services/sentaientAppPresets';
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

    window.__mindwaveOfficialMaya = api;
    window.MayaConcierge = api;
    emitConciergeEvent('ready', { appId: 'mindwave' });

    return () => {
      restoreDuckedVolume();
    };
  }, [handleClose, openDirect, requestOpenMaya, restoreDuckedVolume, syncCompliance, toggleMaya]);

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

  return (
    <>
      <MayaLauncherButton
        isOpen={isOpen}
        onClick={requestOpenMaya}
        className="fixed bottom-[88px] right-4 sm:bottom-24 sm:right-6 max-w-[calc(100vw-24px)] z-[9990] pointer-events-auto"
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
