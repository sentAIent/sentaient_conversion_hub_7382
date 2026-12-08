import { useEffect, useMemo, useState } from 'react';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function readViewportDimensions() {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800 };
  }
  const vv = window.visualViewport;
  const width = Math.round(vv?.width || window.innerWidth || 1280);
  const height = Math.round(vv?.height || window.innerHeight || 800);
  return { width, height };
}

export function computeMayaLayoutMetrics({
  width,
  height,
  expanded = false,
  hasActivePanel = false,
}) {
  const safeW = Math.max(280, Math.round(Number(width) || 1280));
  const safeH = Math.max(320, Math.round(Number(height) || 800));

  const outerPadding = safeW < 520 || safeH < 520 ? 8 : safeW < 900 ? 14 : 20;
  const availW = Math.max(260, safeW - outerPadding * 2);
  const availH = Math.max(300, safeH - outerPadding * 2);

  const useSplitLayout =
    (Boolean(expanded) && safeW >= 820 && safeH >= 420) ||
    (safeW >= 720 && safeH < 600);

  let modalWidth;
  if (useSplitLayout) {
    const preferred = expanded
      ? Math.round(Math.min(980, safeW * 0.78))
      : Math.round(Math.min(820, safeW * 0.84));
    modalWidth = Math.min(availW, Math.max(preferred, Math.min(availW, 680)));
  } else {
    modalWidth = Math.min(availW, expanded ? 560 : 448);
  }

  const modalHeight = useSplitLayout
    ? Math.min(availH, Math.round(availH * (expanded ? 0.94 : 0.96)))
    : Math.min(availH, safeW < 640 ? availH : Math.round(availH * (expanded ? 0.94 : 0.92)));

  const stageWidth = useSplitLayout ? clamp(Math.round(modalWidth * 0.4), 230, 380) : modalWidth;
  const hideStageForTinyHeight = !useSplitLayout && Boolean(hasActivePanel) && modalHeight < 430;

  let stageHeight;
  if (useSplitLayout) {
    stageHeight = Math.max(220, modalHeight - 54);
  } else if (hideStageForTinyHeight) {
    stageHeight = 0;
  } else {
    const ratio = hasActivePanel ? 0.2 : expanded ? 0.34 : 0.27;
    const minH = hasActivePanel ? 92 : 112;
    const maxH = hasActivePanel ? 168 : expanded ? 280 : 216;
    stageHeight = clamp(Math.round(modalHeight * ratio), minH, maxH);
  }

  const contentWidth = useSplitLayout ? modalWidth - stageWidth : modalWidth;

  return {
    viewportWidth: safeW,
    viewportHeight: safeH,
    outerPadding,
    useSplitLayout,
    modalWidth,
    modalHeight,
    stageWidth,
    stageHeight,
    contentWidth,
    hideStageForTinyHeight,
    compactHeader: modalWidth < 400,
    compactComposer: contentWidth < 380,
    singleColDrawer: contentWidth < 350,
  };
}

export function useAdaptiveMayaLayout({ expanded = false, hasActivePanel = false } = {}) {
  const [viewport, setViewport] = useState(readViewportDimensions);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let rafId = null;

    const handleResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const next = readViewportDimensions();
        setViewport((prev) =>
          prev.width === next.width && prev.height === next.height ? prev : next
        );
      });
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });
    window.visualViewport?.addEventListener('resize', handleResize, { passive: true });

    // Sync immediately on mount in case SSR or initial measurement shifted
    handleResize();

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, []);

  return useMemo(
    () =>
      computeMayaLayoutMetrics({
        width: viewport.width,
        height: viewport.height,
        expanded,
        hasActivePanel,
      }),
    [viewport.width, viewport.height, expanded, hasActivePanel]
  );
}
