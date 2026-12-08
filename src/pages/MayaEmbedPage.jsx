import React, { useEffect, useState } from 'react';
import { PassportProvider } from '../context/PassportContext';
import AskMayaConcierge from '../components/ecosystem/AskMayaConcierge';
import {
  decodeEmbedConfig,
  getSpecializedRoleTemplate,
  resolveWidgetConfig,
} from '../services/mayaWidgetConfig';

function parseEmbedConfigFromLocation() {
  if (typeof window === 'undefined') {
    return resolveWidgetConfig(null, { isExternalClient: true });
  }
  const params = new URLSearchParams(window.location.search || '');
  const encoded = params.get('config');
  if (encoded) {
    const decoded = decodeEmbedConfig(encoded);
    if (decoded) return decoded;
  }

  const roleId = params.get('role') || 'sales_concierge';
  const roleTpl = getSpecializedRoleTemplate(roleId);
  const directOverrides = {
    isExternalClient: params.get('internal') !== '1',
    siteName: params.get('siteName') || undefined,
    specializedRole: roleId,
    roleTitle: params.get('roleTitle') || roleTpl.roleTitle,
    roleInstructions: params.get('roleInstructions') || roleTpl.instructions,
    avatarUrl: params.get('avatar') || roleTpl.defaultAvatarUrl,
    brandPrimaryColor: params.get('color') || undefined,
    welcomeGreeting: params.get('greeting') || roleTpl.defaultGreeting,
    language: params.get('lang') || 'en-US',
    calendlyUrl: params.get('calendly') || '',
    features: {
      ...(params.has('translation') ? { translation: params.get('translation') !== '0' } : {}),
      ...(params.has('languageLearning')
        ? { languageLearning: params.get('languageLearning') === '1' }
        : { languageLearning: Boolean(roleTpl.enableLanguageLearning) }),
      ...(params.has('voice') ? { voice: params.get('voice') !== '0' } : {}),
      ...(params.has('vision') ? { vision: params.get('vision') === '1' } : {}),
      ...(params.has('avatarPicker') ? { avatarPicker: params.get('avatarPicker') === '1' } : {}),
    },
  };

  return resolveWidgetConfig(directOverrides, { isExternalClient: directOverrides.isExternalClient });
}

export default function MayaEmbedPage() {
  const [siteConfig, setSiteConfig] = useState(() => parseEmbedConfigFromLocation());

  useEffect(() => {
    const onMessage = (ev) => {
      const payload = ev?.data;
      if (!payload || typeof payload !== 'object') return;
      if (payload.type === 'maya:update-config' && payload.config) {
        setSiteConfig((prev) =>
          resolveWidgetConfig(
            { ...prev, ...payload.config },
            { isExternalClient: payload.config.isExternalClient ?? prev.isExternalClient }
          )
        );
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <PassportProvider>
      <div className="w-screen h-screen overflow-hidden bg-transparent">
        <AskMayaConcierge
          isOpen={true}
          embedded={true}
          siteConfig={siteConfig}
          onClose={() => {
            if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
              window.parent.postMessage({ type: 'maya:close' }, '*');
            }
          }}
        />
      </div>
    </PassportProvider>
  );
}
