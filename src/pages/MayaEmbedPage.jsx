import React, { useEffect, useMemo, useState } from 'react';
import { PassportProvider } from '../context/PassportContext';
import AskMayaConcierge from '../components/ecosystem/AskMayaConcierge';
import {
  decodeEmbedConfig,
  getSpecializedRoleTemplate,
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
    };
  }

  const params = new URLSearchParams(window.location.search || '');
  const channelToken = String(params.get('channelToken') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const explicitParent = String(params.get('parentOrigin') || '');
  const refOrigin = extractReferrerOrigin();
  const parentOrigin = isOriginAllowed(explicitParent, []) ? explicitParent : refOrigin;

  const encoded = params.get('config');
  if (encoded && encoded.length <= 24000) {
    const decoded = decodeEmbedConfig(encoded);
    if (decoded) {
      return {
        // Query parameters cannot escalate privileges when an encoded config is provided
        config: decoded,
        channelToken,
        parentOrigin,
      };
    }
  }

  const roleId = params.get('role') || 'sales_concierge';
  const roleTpl = getSpecializedRoleTemplate(roleId);

  // Never allow URL params to grant privileged internal/admin/ecosystem modes to external embeds
  const sameOriginTop = typeof window !== 'undefined' && window.top === window.self;
  const allowInternalByQuery = sameOriginTop && params.get('internal') === '1';

  const directOverrides = {
    isExternalClient: !allowInternalByQuery,
    siteName: params.get('siteName') || undefined,
    specializedRole: roleId,
    roleTitle: params.get('roleTitle') || roleTpl.roleTitle,
    roleInstructions: params.get('roleInstructions') || roleTpl.instructions,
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
    welcomeGreeting: params.get('greeting') || roleTpl.defaultGreeting,
    language: params.get('lang') || 'en-US',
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
      // Explicitly locked to false unless top-level same-origin internal preview explicitly allows it
      adminIntegrations: allowInternalByQuery && params.has('adminIntegrations') ? params.get('adminIntegrations') === '1' : false,
      ecosystemOrchestrator: false,
      passportTierSwitcher: false,
    },
  };

  return {
    config: resolveWidgetConfig(directOverrides, { isExternalClient: directOverrides.isExternalClient }),
    channelToken,
    parentOrigin,
  };
}

export default function MayaEmbedPage() {
  const initialState = useMemo(() => parseEmbedConfigFromLocation(), []);
  const [siteConfig, setSiteConfig] = useState(() => initialState.config);
  const channelToken = initialState.channelToken;
  const parentOrigin = initialState.parentOrigin;

  const isFramed = typeof window !== 'undefined' && window.parent && window.parent !== window;
  const refOrigin = useMemo(() => extractReferrerOrigin(), []);
  const isOriginBlocked = useMemo(() => {
    const allowlist = siteConfig?.allowedOrigins;
    if (!Array.isArray(allowlist) || allowlist.length === 0) return false;
    const originToCheck = isFramed
      ? refOrigin || parentOrigin
      : refOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
    return !originToCheck || !isOriginAllowed(originToCheck, allowlist);
  }, [siteConfig?.allowedOrigins, isFramed, refOrigin, parentOrigin]);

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
        // Runtime postMessage cannot escalate privileges or strip origin lock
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
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isOriginBlocked, isFramed, parentOrigin, channelToken, siteConfig?.allowedOrigins, siteConfig?.features]);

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
    <PassportProvider>
      <div className="w-screen h-screen overflow-hidden bg-transparent">
        <AskMayaConcierge
          isOpen={true}
          embedded={true}
          siteConfig={siteConfig}
          parentOrigin={parentOrigin}
          channelToken={channelToken}
          onClose={() => {
            if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
              const target = parentOrigin || document.referrer || '';
              if (target && /^https?:\/\//i.test(target)) {
                try {
                  const targetOrigin = new URL(target).origin;
                  window.parent.postMessage({ type: 'maya:close', channelToken }, targetOrigin);
                } catch {}
              }
            }
          }}
        />
      </div>
    </PassportProvider>
  );
}
