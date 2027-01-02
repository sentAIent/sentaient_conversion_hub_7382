import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import AskMayaConcierge, { MayaLauncherButton } from './AskMayaConcierge';
import MiniSandboxDrawer from './MiniSandboxDrawer';
import {
  detectAppIdFromPathname,
  resolveFirstPartyAppConfig,
} from '../../services/sentaientAppPresets';
import { getSentaientAppSdkBinding } from '../../services/sentaientAppSdkBridge';
import { MAYA_OPEN_CONCIERGE_EVENT } from '../../services/mayaEngine';

const EXCLUDED_PREFIXES = [
  '/landing',
  '/demo3d',
  '/landing3d',
  '/maya',
  '/mi-amor',
  '/embed',
  '/clip',
  '/admin',
  '/analytics',
  '/account-deletion',
  '/privacy',
  '/tos',
  '/autopilot/studio',
  '/autopilot/privacy',
  '/autopilot/terms',
];

export default function GlobalMayaConciergeHost() {
  const location = useLocation();
  const [mayaOpen, setMayaOpen] = useState(false);
  const [pendingAppBriefing, setPendingAppBriefing] = useState(null);
  const [pendingPrompt, setPendingPrompt] = useState(null);
  const [sandboxApp, setSandboxApp] = useState(null);
  const path = (location?.pathname || '/').toLowerCase();

  React.useEffect(() => {
    const handleOpen = (rawDetail) => {
      const detail = rawDetail && typeof rawDetail === 'object' ? rawDetail : {};
      setMayaOpen(true);
      if (detail.prompt) {
        setPendingPrompt(String(detail.prompt));
      } else if (detail.appId) {
        setPendingAppBriefing(detail.appId);
      }
    };
    const onOpenEvent = (ev) => handleOpen(ev?.detail);
    window.addEventListener(MAYA_OPEN_CONCIERGE_EVENT, onOpenEvent);
    window._openMayaConcierge = handleOpen;
    return () => {
      window.removeEventListener(MAYA_OPEN_CONCIERGE_EVENT, onOpenEvent);
      if (window._openMayaConcierge === handleOpen) {
        delete window._openMayaConcierge;
      }
    };
  }, []);

  React.useEffect(() => {
    try {
      const params = new URLSearchParams(location?.search || '');
      const mayaApp = params.get('mayaApp');
      const shouldOpen = params.get('mayaOpen') === '1' || Boolean(mayaApp);
      if (shouldOpen) {
        setMayaOpen(true);
        if (mayaApp) setPendingAppBriefing(mayaApp);
        fetch('/.netlify/functions/analytics-ingest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'maya_handoff',
            payload: {
              appName: mayaApp || 'sentaient',
              mayaAvatar: params.get('mayaAvatar') || null,
              mayaTopic: params.get('mayaTopic') || null,
              utm_source: params.get('utm_source') || 'social',
              path: location?.pathname || '/',
            },
          }),
        }).catch(() => {});
      }
    } catch {
      // Non-blocking URL handoff check
    }
  }, [location?.pathname, location?.search]);

  const activeAppId = detectAppIdFromPathname(path);
  const firstPartyAppConfig = activeAppId !== 'sentaient' ? resolveFirstPartyAppConfig(activeAppId) : null;
  const sdkBinding = React.useMemo(
    () => getSentaientAppSdkBinding(activeAppId, path),
    [activeAppId, path]
  );

  const handleBridgeEvent = React.useCallback(
    (eventType, detail) => {
      if (eventType === 'maya:invoke-action' && detail?.actionName) {
        sdkBinding.executeAction(detail.actionName, detail.params || {}, {
          navigate: (dest) => {
            if (typeof window !== 'undefined') window.location.assign(dest);
          },
          openNewTab: (dest) => {
            if (typeof window !== 'undefined') window.open(dest, '_blank', 'noopener,noreferrer');
          },
          openPanel: (panel) => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('sentaient:maya-open-panel', { detail: { panel } }));
            }
          },
        });
      }
    },
    [sdkBinding]
  );

  if (path === '/' || EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return null;
  }

  return (
    <>
      <MayaLauncherButton
        isOpen={mayaOpen}
        onClick={() => setMayaOpen(true)}
        appId={activeAppId}
        launcherConfig={firstPartyAppConfig?.launcher || null}
      />
      <AskMayaConcierge
        isOpen={mayaOpen}
        onClose={() => setMayaOpen(false)}
        appId={activeAppId}
        siteConfig={firstPartyAppConfig}
        hostContext={sdkBinding.context}
        hostActions={sdkBinding.actions}
        onEmitBridgeEvent={handleBridgeEvent}
        pendingAppBriefing={pendingAppBriefing}
        onConsumedAppBriefing={() => setPendingAppBriefing(null)}
        pendingPrompt={pendingPrompt}
        onConsumedPrompt={() => setPendingPrompt(null)}
        onOpenSandbox={(id) => setSandboxApp(id)}
      />
      <MiniSandboxDrawer
        appNameOrId={sandboxApp}
        isOpen={Boolean(sandboxApp)}
        onClose={() => setSandboxApp(null)}
      />
    </>
  );
}
