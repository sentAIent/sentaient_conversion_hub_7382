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
  launcher = null,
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
    const mergedLauncher =
      launcher && typeof launcher === 'object'
        ? { ...(base.launcher || {}), ...launcher }
        : base.launcher;
    return {
      ...base,
      ...(typeof compact === 'boolean' ? { gpuFriendlyDefault: compact } : {}),
      ...(mergedLauncher ? { launcher: mergedLauncher } : {}),
    };
  }, [resolvedAppId, compact, launcher]);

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

  const analyticsContext = {
    embedSource: 'first_party_embed',
    appId: resolvedAppId,
    hostOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com',
    hostPath: typeof window !== 'undefined' ? window.location.pathname : '/',
  };

  return (
    <>
      <MayaLauncherButton
        isOpen={isOpen}
        onClick={() => setIsOpen(true)}
        appId={resolvedAppId}
        launcherConfig={siteConfig?.launcher || null}
        analyticsContext={analyticsContext}
      />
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
        analyticsContext={analyticsContext}
      />
    </>
  );
}
