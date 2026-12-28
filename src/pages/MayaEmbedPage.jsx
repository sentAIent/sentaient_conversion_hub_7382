import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PassportProvider, usePassport } from '../context/PassportContext';
import AskMayaConcierge from '../components/ecosystem/AskMayaConcierge';
import {
  decodeEmbedConfig,
  getSentaientAppEmbedPreset,
  getSpecializedRoleTemplate,
  isFirstPartySentaientOrigin,
  resolveFirstPartyAppConfig,
  resolveWidgetConfig,
} from '../services/mayaWidgetConfig';
import { isOriginAllowed } from '../utils/securityGuard';

function extractReferrerOrigin() {
  if (typeof document === 'undefined' || !document.referrer) return '';
  try {
    return new URL(document.referrer).origin.toLowerCase();
  } catch {
    return '';
  }
}

function parseEmbedConfigFromLocation() {
  if (typeof window === 'undefined') {
    return {
      config: resolveWidgetConfig(null, { isExternalClient: true }),
      channelToken: '',
      parentOrigin: '',
      appId: null,
      isFirstPartyVerified: false,
    };
  }

  const params = new URLSearchParams(window.location.search || '');
  const channelToken = String(params.get('channelToken') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const explicitParent = String(params.get('parentOrigin') || '');
  const refOrigin = extractReferrerOrigin();
  const parentOrigin = isOriginAllowed(explicitParent, []) ? explicitParent : refOrigin;
  const isFramed = window.parent && window.parent !== window;
  const callerOrigin = isFramed
    ? refOrigin || parentOrigin || ''
    : window.location.origin;
  const queryEmbedSource = String(params.get('embedSource') || '').replace(/[^a-z_]/gi, '').slice(0, 32).toLowerCase();
  const hostPath = String(params.get('hostPath') || '/').slice(0, 200);

  const encoded = params.get('config');
  const decodedRaw = encoded && encoded.length <= 24000 ? decodeEmbedConfig(encoded) : null;

  const requestedAppId = String(params.get('app') || decodedRaw?.appId || '').trim().toLowerCase();
  const appPreset = getSentaientAppEmbedPreset(requestedAppId);
  const isFirstPartyVerified = Boolean(appPreset && callerOrigin && isFirstPartySentaientOrigin(callerOrigin));

  // If this is a verified first-party sentAIent app (origin + appId validated), resolve full first-party preset
  if (isFirstPartyVerified) {
    const queryOverrides = {};
    if (params.get('greeting')) queryOverrides.welcomeGreeting = params.get('greeting');
    if (params.get('color')) queryOverrides.brandPrimaryColor = params.get('color');
    if (params.get('lang')) queryOverrides.language = params.get('lang');
    if (params.has('lipSync')) queryOverrides.lipSyncEnabled = params.get('lipSync') !== '0';
    const mergedOverrides = {
      ...(decodedRaw && typeof decodedRaw === 'object' ? decodedRaw : {}),
      ...queryOverrides,
      features: {
        ...(appPreset.features || {}),
        ...(decodedRaw?.features && typeof decodedRaw.features === 'object' ? decodedRaw.features : {}),
        ...(params.has('languageLearning') ? { languageLearning: params.get('languageLearning') === '1' } : {}),
        // URL query params cannot grant admin tier switcher or strip security boundaries
        passportTierSwitcher: false,
      },
    };
    const fpConfig = resolveFirstPartyAppConfig(requestedAppId, mergedOverrides, { origin: callerOrigin });
    if (fpConfig) {
      return {
        config: resolveWidgetConfig(fpConfig, { isExternalClient: false }),
        channelToken,
        parentOrigin,
        appId: requestedAppId,
        isFirstPartyVerified: true,
        embedSource: queryEmbedSource || 'first_party_embed',
        hostPath,
      };
    }
  }

  // External client embed with explicit encoded config
  if (decodedRaw) {
    return {
      config: resolveWidgetConfig(decodedRaw, { isExternalClient: true }),
      channelToken,
      parentOrigin,
      appId: null,
      isFirstPartyVerified: false,
      embedSource: queryEmbedSource || (isFramed ? 'external_embed' : 'standalone_studio'),
      hostPath,
    };
  }

  const roleId = params.get('role') || 'sales_concierge';
  const roleTpl = getSpecializedRoleTemplate(roleId);
  const handoffApp = String(params.get('app') || '').trim();
  const handoffTopic = String(params.get('topic') || '').trim();
  const handoffFrom = String(params.get('from') || '').trim();

  const defaultContextualGreeting =
    handoffApp || handoffTopic
      ? `Welcome${handoffFrom ? ` from ${handoffFrom}` : ''}! I'm Maya — let me walk you through ${handoffApp || 'SentAIent'}${handoffTopic ? ` (${handoffTopic})` : ''} live right in your browser, and I can help you get a free account at sentaient.com/register.`
      : roleTpl.defaultGreeting;

  const extraInstructions =
    handoffApp || handoffTopic
      ? `\nVisitor social handoff context: app=${handoffApp || 'sentaient'}, topic="${handoffTopic || 'live web launch'}", source=${handoffFrom || 'social'}. Greet them directly about this app, show how it works immediately in the browser without waiting on App Store approvals, and guide them to register free at sentaient.com/register.`
      : '';

  // Never allow URL params to grant privileged internal/admin/ecosystem modes to external embeds
  const sameOriginTop = typeof window !== 'undefined' && window.top === window.self;
  const allowInternalByQuery = sameOriginTop && params.get('internal') === '1';

  const directOverrides = {
    isExternalClient: !allowInternalByQuery,
    siteName: params.get('siteName') || (handoffApp ? `SentAIent — ${handoffApp}` : undefined),
    specializedRole: roleId,
    roleTitle: params.get('roleTitle') || roleTpl.roleTitle,
    roleInstructions: (params.get('roleInstructions') || roleTpl.instructions) + extraInstructions,
    avatarUrl: params.get('avatar') || roleTpl.defaultAvatarUrl,
    framing: params.get('framing') || undefined,
    councilAvatars: params.get('councilAvatars')
      ? params
          .get('councilAvatars')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 4)
      : undefined,
    brandPrimaryColor: params.get('color') || undefined,
    welcomeGreeting: params.get('greeting') || defaultContextualGreeting,
    language: params.get('lang') || 'en-US',
    ...(params.has('lipSync') ? { lipSyncEnabled: params.get('lipSync') !== '0' } : {}),
    calendlyUrl: params.get('calendly') || '',
    allowedOrigins: params.get('allowedOrigins') || undefined,
    features: {
      ...(params.has('translation') ? { translation: params.get('translation') !== '0' } : {}),
      ...(params.has('languageLearning')
        ? { languageLearning: params.get('languageLearning') === '1' }
        : { languageLearning: Boolean(roleTpl.enableLanguageLearning) }),
      ...(params.has('voice') ? { voice: params.get('voice') !== '0' } : {}),
      ...(params.has('vision') ? { vision: params.get('vision') === '1' } : {}),
      ...(params.has('avatarPicker') ? { avatarPicker: params.get('avatarPicker') === '1' } : {}),
      ...(params.has('clipRecorder') ? { clipRecorder: params.get('clipRecorder') === '1' } : {}),
      ...(params.has('workflows') ? { workflows: params.get('workflows') === '1' } : {}),
      ...(params.has('fourVoiceCouncil') ? { fourVoiceCouncil: params.get('fourVoiceCouncil') === '1' } : {}),
      ...(params.has('expressionControls') ? { expressionControls: params.get('expressionControls') !== '0' } : {}),
      ...(params.has('personalityEvaluation') ? { personalityEvaluation: params.get('personalityEvaluation') === '1' } : {}),
      ...(params.has('livePhotorealistic') ? { livePhotorealistic: params.get('livePhotorealistic') === '1' } : {}),
      adminIntegrations: allowInternalByQuery && params.has('adminIntegrations') ? params.get('adminIntegrations') === '1' : false,
      ecosystemOrchestrator: false,
      passportTierSwitcher: false,
    },
  };

  return {
    config: resolveWidgetConfig(directOverrides, { isExternalClient: directOverrides.isExternalClient }),
    channelToken,
    parentOrigin,
    appId: null,
    isFirstPartyVerified: false,
    embedSource: queryEmbedSource || (isFramed ? 'external_embed' : 'standalone_studio'),
    hostPath,
  };
}

function EmbedBridgeInner({ initialState }) {
  const { signInPassport } = usePassport();
  const [siteConfig, setSiteConfig] = useState(() => initialState.config);
  const [hostContext, setHostContext] = useState(null);
  const [hostActions, setHostActions] = useState([]);
  const pendingActionResolversRef = useRef(new Map());

  const channelToken = initialState.channelToken;
  const parentOrigin = initialState.parentOrigin;
  const isFramed = typeof window !== 'undefined' && window.parent && window.parent !== window;
  const refOrigin = useMemo(() => extractReferrerOrigin(), []);

  const targetOriginForPost = useMemo(() => {
    const candidate = parentOrigin || refOrigin || '';
    if (candidate && /^https?:\/\//i.test(candidate)) {
      try {
        return new URL(candidate).origin;
      } catch {}
    }
    return '';
  }, [parentOrigin, refOrigin]);

  const isOriginBlocked = useMemo(() => {
    const allowlist = siteConfig?.allowedOrigins;
    if (!Array.isArray(allowlist) || allowlist.length === 0) return false;
    const originToCheck = isFramed
      ? refOrigin || parentOrigin
      : refOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
    return !originToCheck || !isOriginAllowed(originToCheck, allowlist);
  }, [siteConfig?.allowedOrigins, isFramed, refOrigin, parentOrigin]);

  const emitBridgeEvent = useCallback(
    (type, payload = {}) => {
      if (typeof window === 'undefined' || !isFramed || !targetOriginForPost) return;
      try {
        window.parent.postMessage(
          { type, channelToken, appId: initialState.appId, ...payload },
          targetOriginForPost
        );
      } catch {}
    },
    [isFramed, targetOriginForPost, channelToken, initialState.appId]
  );

  const invokeHostAction = useCallback(
    (name, params = {}) => {
      if (!isFramed || !targetOriginForPost) {
        return Promise.resolve({ ok: false, error: 'Not running inside a bridged host app.' });
      }
      const requestId = `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      return new Promise((resolve) => {
        const timer = window.setTimeout(() => {
          pendingActionResolversRef.current.delete(requestId);
          emitBridgeEvent('maya:action-executed', {
            name,
            ok: false,
            error: 'Host app action timed out.',
          });
          resolve({ ok: false, error: 'Host app action timed out.' });
        }, 8000);
        pendingActionResolversRef.current.set(requestId, (result) => {
          window.clearTimeout(timer);
          emitBridgeEvent('maya:action-executed', {
            name,
            ok: Boolean(result?.ok),
            error: result?.error || null,
          });
          resolve(result);
        });
        emitBridgeEvent('maya:invoke-action', { requestId, name, params });
      });
    },
    [isFramed, targetOriginForPost, emitBridgeEvent]
  );

  useEffect(() => {
    if (!isOriginBlocked) {
      emitBridgeEvent('maya:ready', { appId: initialState.appId });
    }
  }, [isOriginBlocked, emitBridgeEvent, initialState.appId]);

  useEffect(() => {
    const onMessage = (ev) => {
      if (isOriginBlocked) return;
      if (!ev || !ev.origin || ev.origin === 'null') return;
      if (isFramed && ev.source !== window.parent) return;

      const allowlist = siteConfig?.allowedOrigins;
      if (Array.isArray(allowlist) && allowlist.length > 0 && !isOriginAllowed(ev.origin, allowlist)) {
        return;
      }
      if (parentOrigin && ev.origin.toLowerCase() !== parentOrigin.toLowerCase()) {
        return;
      }

      const payload = ev.data;
      if (!payload || typeof payload !== 'object') return;
      if (channelToken && payload.channelToken !== channelToken) return;

      if (payload.type === 'maya:update-config' && payload.config && typeof payload.config === 'object') {
        const safePatch = { ...payload.config };
        delete safePatch.isExternalClient;
        delete safePatch.allowedOrigins;
        if (safePatch.features && typeof safePatch.features === 'object') {
          safePatch.features = {
            ...safePatch.features,
            adminIntegrations: siteConfig.features?.adminIntegrations ?? false,
            ecosystemOrchestrator: siteConfig.features?.ecosystemOrchestrator ?? false,
            passportTierSwitcher: siteConfig.features?.passportTierSwitcher ?? false,
          };
        }
        setSiteConfig((prev) =>
          resolveWidgetConfig(
            { ...prev, ...safePatch },
            { isExternalClient: prev.isExternalClient }
          )
        );
      } else if (payload.type === 'maya:context' && payload.context && typeof payload.context === 'object') {
        setHostContext(payload.context);
      } else if (payload.type === 'maya:register-actions' && Array.isArray(payload.actions)) {
        setHostActions(payload.actions.slice(0, 16));
      } else if (payload.type === 'maya:action-result' && payload.requestId) {
        const resolver = pendingActionResolversRef.current.get(payload.requestId);
        if (resolver) {
          pendingActionResolversRef.current.delete(payload.requestId);
          resolver({
            ok: Boolean(payload.ok),
            result: payload.result,
            error: payload.error,
          });
        }
      } else if (
        payload.type === 'maya:passport-sync' &&
        initialState.isFirstPartyVerified &&
        isFirstPartySentaientOrigin(ev.origin) &&
        payload.session?.email
      ) {
        signInPassport({
          email: String(payload.session.email),
          name: String(payload.session.name || ''),
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [
    isOriginBlocked,
    isFramed,
    parentOrigin,
    channelToken,
    siteConfig?.allowedOrigins,
    siteConfig?.features,
    initialState.isFirstPartyVerified,
    signInPassport,
  ]);

  if (isOriginBlocked) {
    return (
      <div
        data-testid="embed-origin-blocked"
        className="w-screen h-screen flex items-center justify-center bg-slate-950 text-white p-6"
      >
        <div className="max-w-md rounded-2xl border border-rose-500/40 bg-slate-900/90 p-5 text-center space-y-2 shadow-2xl">
          <div className="text-xs font-mono uppercase tracking-wider text-rose-400 font-bold">
            Domain Lock Active • Origin Blocked
          </div>
          <h2 className="text-base font-bold text-white">Unauthorized Embed Domain</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            This embedded Maya concierge is security-locked to authorized host domains and cannot be loaded from an unapproved origin.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen overflow-hidden bg-transparent">
      <AskMayaConcierge
        isOpen={true}
        embedded={true}
        siteConfig={siteConfig}
        appId={initialState.appId}
        hostContext={hostContext}
        hostActions={hostActions}
        onInvokeHostAction={invokeHostAction}
        onEmitBridgeEvent={emitBridgeEvent}
        parentOrigin={parentOrigin}
        channelToken={channelToken}
        analyticsContext={{
          embedSource:
            initialState.embedSource ||
            (initialState.isFirstPartyVerified
              ? 'first_party_embed'
              : isFramed
              ? 'external_embed'
              : 'standalone_studio'),
          hostOrigin:
            parentOrigin ||
            refOrigin ||
            (typeof window !== 'undefined' ? window.location.origin : ''),
          hostPath: initialState.hostPath || '/',
          appId: initialState.appId || (initialState.isFirstPartyVerified ? 'sentaient' : 'external'),
        }}
        onClose={() => emitBridgeEvent('maya:close')}
      />
    </div>
  );
}

export default function MayaEmbedPage() {
  const initialState = useMemo(() => parseEmbedConfigFromLocation(), []);
  return (
    <PassportProvider>
      <EmbedBridgeInner initialState={initialState} />
    </PassportProvider>
  );
}
