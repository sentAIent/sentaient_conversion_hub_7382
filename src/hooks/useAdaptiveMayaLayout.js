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

export const MAYA_VIEW_MODES = ['mini', 'standard', 'expanded'];

export function sanitizeMayaViewMode(mode, fallback = 'standard') {
  const clean = String(mode || '').trim().toLowerCase();
  return MAYA_VIEW_MODES.includes(clean) ? clean : fallback;
}

export function computeMayaLayoutMetrics({
  width,
  height,
  viewMode = null,
  expanded = false,
  hasActivePanel = false,
  customModalWidth = null,
  customStageWidth = null,
}) {
  const safeW = Math.max(280, Math.round(Number(width) || 1280));
  const safeH = Math.max(320, Math.round(Number(height) || 800));

  const resolvedViewMode = MAYA_VIEW_MODES.includes(viewMode)
    ? viewMode
    : expanded
      ? 'expanded'
      : 'standard';
  const isMini = resolvedViewMode === 'mini';
  const isExpanded = resolvedViewMode === 'expanded';

  const outerPadding = isMini ? 12 : safeW < 520 || safeH < 520 ? 6 : safeW < 900 ? 10 : 12;
  const availW = Math.max(260, safeW - outerPadding * 2);
  const availH = Math.max(300, safeH - outerPadding * 2);

  if (isMini) {
    const modalWidth = clamp(Math.min(410, safeW - 24), 280, availW);
    const modalHeight = clamp(Math.min(595, safeH - 36), 320, availH);
    const minModalWidth = Math.min(availW, 300);
    const stageWidth = modalWidth;
    const hideStageForTinyHeight = Boolean(hasActivePanel) && modalHeight < 360;
    const stageHeight = hideStageForTinyHeight
      ? 0
      : hasActivePanel
        ? clamp(Math.round(modalHeight * 0.24), 110, 155)
        : clamp(Math.round(modalHeight * 0.35), 145, 210);

    return {
      viewMode: 'mini',
      isMini: true,
      viewportWidth: safeW,
      viewportHeight: safeH,
      outerPadding,
      availW,
      availH,
      minModalWidth,
      useSplitLayout: false,
      modalWidth,
      modalHeight,
      stageWidth,
      stageHeight,
      contentWidth: modalWidth,
      hideStageForTinyHeight,
      compactHeader: true,
      compactComposer: true,
      singleColDrawer: true,
    };
  }

  const effectiveWidthHint = Number.isFinite(customModalWidth)
    ? Math.min(availW, Math.round(customModalWidth))
    : availW;
  const useSplitLayout =
    safeW >= 640 &&
    (isExpanded ||
      !Number.isFinite(customModalWidth) ||
      effectiveWidthHint >= 520);

  let defaultModalWidth;
  if (useSplitLayout) {
    const preferred = isExpanded
      ? Math.round(availW * 0.96)
      : Math.round(Math.min(860, Math.max(660, safeW * 0.58)));
    defaultModalWidth = Math.min(availW, Math.max(preferred, Math.min(availW, 620)));
  } else {
    defaultModalWidth = Math.min(availW, isExpanded ? 560 : 448);
  }

  const minModalWidth = useSplitLayout ? Math.min(availW, 540) : Math.min(availW, 340);
  const modalWidth = Number.isFinite(customModalWidth)
    ? clamp(Math.round(customModalWidth), minModalWidth, availW)
    : defaultModalWidth;

  const modalHeight = availH;

  let stageWidth;
  if (useSplitLayout) {
    const chatMinW = isExpanded ? 320 : 280;
    const maxStageW = Math.max(240, modalWidth - chatMinW);
    const ratio = isExpanded ? 0.56 : 0.52;
    const defaultStageW = clamp(Math.round(defaultModalWidth * ratio), 260, maxStageW);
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

  const hideStageForTinyHeight = !useSplitLayout && Boolean(hasActivePanel) && modalHeight < 340;

  let stageHeight;
  if (useSplitLayout) {
    stageHeight = Math.max(220, modalHeight - 54);
  } else if (hideStageForTinyHeight) {
    stageHeight = 0;
  } else if (hasActivePanel) {
    stageHeight = clamp(Math.round(modalHeight * 0.30), 130, 220);
  } else {
    const chatReserve = safeH < 700 ? 400 : 480;
    const desiredStageH = Math.max(
      Math.round(modalHeight * (isExpanded ? 0.44 : 0.40)),
      modalHeight - chatReserve
    );
    const maxStageH = Math.max(200, modalHeight - (safeH < 700 ? 380 : 450));
    stageHeight = clamp(desiredStageH, 160, maxStageH);
  }

  const contentWidth = useSplitLayout ? modalWidth - stageWidth : modalWidth;

  return {
    viewMode: resolvedViewMode,
    isMini: false,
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
  viewMode = null,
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
        viewMode,
        expanded,
        hasActivePanel,
        customModalWidth,
        customStageWidth,
      }),
    [viewport.width, viewport.height, viewMode, expanded, hasActivePanel, customModalWidth, customStageWidth]
  );
}
