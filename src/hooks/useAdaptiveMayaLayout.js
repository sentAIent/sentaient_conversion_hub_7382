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
  customModalWidth = null,
  customStageWidth = null,
}) {
  const safeW = Math.max(280, Math.round(Number(width) || 1280));
  const safeH = Math.max(320, Math.round(Number(height) || 800));

  const outerPadding = safeW < 520 || safeH < 520 ? 6 : safeW < 900 ? 10 : 12;
  const availW = Math.max(260, safeW - outerPadding * 2);
  const availH = Math.max(300, safeH - outerPadding * 2);

  const useSplitLayout =
    (Boolean(expanded) && safeW >= 820 && safeH >= 420) ||
    (safeW >= 720 && safeH < 600);

  let defaultModalWidth;
  if (useSplitLayout) {
    const preferred = expanded
      ? Math.round(Math.min(980, safeW * 0.78))
      : Math.round(Math.min(820, safeW * 0.84));
    defaultModalWidth = Math.min(availW, Math.max(preferred, Math.min(availW, 680)));
  } else {
    defaultModalWidth = Math.min(availW, expanded ? 560 : 448);
  }

  const minModalWidth = useSplitLayout ? Math.min(availW, 560) : Math.min(availW, 340);
  const modalWidth = Number.isFinite(customModalWidth)
    ? clamp(Math.round(customModalWidth), minModalWidth, availW)
    : defaultModalWidth;

  const modalHeight = availH;

  let stageWidth;
  if (useSplitLayout) {
    const maxStageW = Math.max(240, modalWidth - 280);
    const defaultStageW = clamp(Math.round(defaultModalWidth * 0.46), 260, 460);
    if (Number.isFinite(customStageWidth)) {
      stageWidth = clamp(Math.round(customStageWidth), 220, maxStageW);
    } else if (Number.isFinite(customModalWidth)) {
      stageWidth = clamp(defaultStageW + (modalWidth - defaultModalWidth), 220, maxStageW);
    } else {
      stageWidth = clamp(defaultStageW, 220, maxStageW);
    }
  } else {
    stageWidth = modalWidth;
  }

  const hideStageForTinyHeight = !useSplitLayout && Boolean(hasActivePanel) && modalHeight < 430;

  let stageHeight;
  if (useSplitLayout) {
    stageHeight = Math.max(220, modalHeight - 54);
  } else if (hideStageForTinyHeight) {
    stageHeight = 0;
  } else if (hasActivePanel) {
    stageHeight = clamp(Math.round(modalHeight * 0.28), 110, 260);
  } else {
    const chatReserve = safeH < 700 ? 360 : 420;
    const desiredStageH = Math.max(
      Math.round(modalHeight * (expanded ? 0.48 : 0.44)),
      modalHeight - chatReserve
    );
    const maxStageH = Math.max(240, modalHeight - (safeH < 700 ? 310 : 350));
    stageHeight = clamp(desiredStageH, 160, maxStageH);
  }

  const contentWidth = useSplitLayout ? modalWidth - stageWidth : modalWidth;

  return {
    viewportWidth: safeW,
    viewportHeight: safeH,
    outerPadding,
    availW,
    availH,
    minModalWidth,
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

export function useAdaptiveMayaLayout({
  expanded = false,
  hasActivePanel = false,
  customModalWidth = null,
  customStageWidth = null,
} = {}) {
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
        customModalWidth,
        customStageWidth,
      }),
    [viewport.width, viewport.height, expanded, hasActivePanel, customModalWidth, customStageWidth]
  );
}
