import React, { useEffect, useMemo, useState } from 'react';
import AskMayaConcierge, { MayaLauncherButton } from './AskMayaConcierge';
import {
  detectAppIdFromPathname,
  resolveFirstPartyAppConfig,
} from '../../services/sentaientAppPresets';

/**
 * Reusable React Mount for sentAIent 14-App Embedded / Native Maya Co-Pilot.
 * Supports live host screen context, whitelisted host actions, GPU-Lite mode,
 * and MindWave/Elevate/Interstellar audio-ducking callbacks.
 */
export default function SentaientMayaEmbed({
  appId = null,
  context = null,
  actions = [],
  onAction = null,
  onSpeakingChange = null,
  onStageVisibilityChange = null,
  onOpenSandbox = null,
  defaultOpen = false,
  compact,
}) {
  const [isOpen, setIsOpen] = useState(Boolean(defaultOpen));

  const resolvedAppId = useMemo(() => {
    if (appId) return String(appId).toLowerCase();
    if (typeof window !== 'undefined') {
      return detectAppIdFromPathname(window.location.pathname);
    }
    return 'sentaient';
  }, [appId]);

  const siteConfig = useMemo(() => {
    const base = resolveFirstPartyAppConfig(resolvedAppId);
    if (!base) return null;
    if (typeof compact === 'boolean') {
      return { ...base, gpuFriendlyDefault: compact };
    }
    return base;
  }, [resolvedAppId, compact]);

  // Also register context/actions on window.MayaConcierge if script embed is mounted on this document
  useEffect(() => {
    if (typeof window === 'undefined' || !window.MayaConcierge) return;
    if (context) {
      window.MayaConcierge.setContext(context);
    }
    if (Array.isArray(actions) && actions.length > 0 && typeof onAction === 'function') {
      window.MayaConcierge.registerActions(actions, onAction);
    }
  }, [context, actions, onAction]);

  const handleBridgeEvent = (eventType, payload) => {
    if (eventType === 'maya:speaking-start') {
      onSpeakingChange?.(true, payload);
    } else if (eventType === 'maya:speaking-end') {
      onSpeakingChange?.(false, payload);
    } else if (eventType === 'maya:stage-visible') {
      onStageVisibilityChange?.(Boolean(payload?.visible), payload);
    }
  };

  const handleInvokeHostAction = async (name, params) => {
    if (typeof onAction !== 'function') {
      return { ok: false, error: 'No action handler wired on host component.' };
    }
    try {
      const result = await onAction(name, params || {});
      return { ok: true, result };
    } catch (err) {
      return { ok: false, error: err?.message || 'Action failed.' };
    }
  };

  return (
    <>
      <MayaLauncherButton isOpen={isOpen} onClick={() => setIsOpen(true)} />
      <AskMayaConcierge
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        appId={resolvedAppId}
        siteConfig={siteConfig}
        hostContext={context}
        hostActions={actions}
        onInvokeHostAction={handleInvokeHostAction}
        onEmitBridgeEvent={handleBridgeEvent}
        onOpenSandbox={onOpenSandbox}
      />
    </>
  );
}
