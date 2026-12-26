import { useEffect } from 'react';

/**
 * Tracks active modal overlays on window so GlobalPageTint suppresses hub logo
 * cutouts behind any open popup window, matching AskMayaConcierge behavior.
 */
export const MODAL_BACKDROP_CLASS = 'bg-[#02050d]/[0.92] backdrop-blur-2xl';

export function useModalOverlaySync(isOpen) {
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const prevCount = Number(window.__sentaientOpenModalCount) || 0;
    window.__sentaientOpenModalCount = prevCount + 1;
    window.dispatchEvent(new Event('sentaient:exempt-sync'));
    return () => {
      const current = Number(window.__sentaientOpenModalCount) || 0;
      window.__sentaientOpenModalCount = Math.max(0, current - 1);
      window.dispatchEvent(new Event('sentaient:exempt-sync'));
    };
  }, [isOpen]);
}
