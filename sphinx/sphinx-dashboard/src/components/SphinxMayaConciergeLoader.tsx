"use client";

import { useEffect } from 'react';
import { sphinxChatbotAnalytics } from '../lib/analytics/sphinxChatbotAnalytics';

/**
 * Ensures SPHINX never mounts a duplicate external `/maya-concierge.js` floating widget
 * alongside SPHINX's built-in Ask Maya (`MayaJarvisHud`), mirroring MindWave's
 * `mountOfficialMaya.jsx` pattern, and initializes `window.sphinx` / `window.sphinxAnalytics`.
 */
export function SphinxMayaConciergeLoader() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const pathname = (window.location.pathname || '').toLowerCase();
    const isEmbedRoute = pathname.includes('/embed');

    document.getElementById('sentaient-maya-embed-root')?.remove?.();
    document.getElementById('sphinx-maya-concierge-script')?.remove?.();
    document.querySelectorAll('script[src*="/maya-concierge.js"]').forEach((node) => {
      node.remove();
    });

    sphinxChatbotAnalytics.init({ appId: isEmbedRoute ? 'sphinx_embed' : 'sphinx' });
  }, []);

  return null;
}

export default SphinxMayaConciergeLoader;
