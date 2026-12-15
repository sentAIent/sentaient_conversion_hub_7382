const DEFAULT_LEFT_WIDTH = 320;
const DEFAULT_RIGHT_WIDTH = 320;

/**
 * Pure collision-free layout solver for MindWave's floating Ask Maya button.
 * Keeps the launcher completely clear of sidebars (#leftPanel / #rightPanel),
 * bottom controls (#bottomControlBar / toggles / floating panels), and the top bar.
 */
export function computeMindWaveMayaLauncherPosition({
  viewportWidth = 1280,
  viewportHeight = 800,
  buttonWidth,
  buttonHeight = 58,
  leftPanelWidth = 0,
  rightPanelWidth = 0,
  topObstacleBottom = 0,
  bottomObstacles = [],
  sideObstacles = [],
} = {}) {
  const vw = Math.max(240, Number(viewportWidth) || 1280);
  const vh = Math.max(320, Number(viewportHeight) || 800);
  const btnW = Math.max(80, Number(buttonWidth) || (vw < 640 ? 140 : 196));
  const btnH = Math.max(36, Number(buttonHeight) || 58);
  const topBottom = Math.max(0, Number(topObstacleBottom) || 0);

  const edgeGap = vw < 640 ? 12 : 16;
  const obstacleGap = 14;
  const minEdge = 12;

  let safeLeft = edgeGap;
  let safeRight = vw - edgeGap;

  if (vw < 1024) {
    const rawRight = Math.max(0, Number(rightPanelWidth) || 0);
    const rawLeft = Math.max(0, Number(leftPanelWidth) || 0);
    if (rawRight > 0) {
      if (vw - rawRight >= btnW + 24) {
        safeRight = vw - rawRight - 12;
        safeLeft = 12;
      } else {
        return { right: 12, bottom: 16, visible: false };
      }
    } else if (rawLeft > 0) {
      if (vw - rawLeft >= btnW + 24) {
        safeLeft = rawLeft + 12;
        safeRight = vw - 12;
      } else {
        return { right: 12, bottom: 16, visible: false };
      }
    } else {
      safeLeft = 12;
      safeRight = vw - 12;
    }
  } else {
    const maxTotalPanels = Math.max(0, vw - 280);
    let leftW = Math.max(0, Number(leftPanelWidth) || 0);
    let rightW = Math.max(0, Number(rightPanelWidth) || 0);
    if (leftW + rightW > maxTotalPanels && leftW + rightW > 0) {
      const scale = maxTotalPanels / (leftW + rightW);
      leftW = Math.floor(leftW * scale);
      rightW = Math.floor(rightW * scale);
    }
    safeLeft = leftW + edgeGap;
    safeRight = vw - rightW - edgeGap;
  }

  const desiredRight = Math.max(minEdge, vw - safeRight);
  const maxRight = Math.max(minEdge, vw - safeLeft - btnW);
  const right = Math.max(minEdge, Math.min(desiredRight, maxRight));

  const btnRight = vw - right;
  const btnLeft = btnRight - btnW;

  let bottom = edgeGap;
  const allObstacles = [
    ...(Array.isArray(bottomObstacles) ? bottomObstacles : []),
    ...(Array.isArray(sideObstacles) ? sideObstacles : []),
  ]
    .filter((obs) => obs && typeof obs === 'object')
    .map((obs) => ({
      left: Number(obs.left),
      right: Number(obs.right),
      top: Number(obs.top),
      bottom: Number(obs.bottom),
    }))
    .filter(
      (o) =>
        [o.left, o.right, o.top, o.bottom].every(Number.isFinite) &&
        o.right > o.left &&
        o.bottom > o.top &&
        o.top < vh &&
        o.bottom > 0
    )
    .sort((a, b) => b.bottom - a.bottom || b.top - a.top);

  for (const obs of allObstacles) {
    const candidateBottomY = vh - bottom;
    const candidateTopY = candidateBottomY - btnH;
    const overlapsHoriz = obs.right > btnLeft - 8 && obs.left < btnRight + 8;
    const overlapsVert = candidateBottomY > obs.top - obstacleGap && candidateTopY < obs.bottom + obstacleGap;
    if (overlapsHoriz && overlapsVert) {
      bottom = Math.max(bottom, vh - obs.top + obstacleGap);
    }
  }

  const maxBottom = Math.max(minEdge, vh - topBottom - btnH - obstacleGap);
  bottom = Math.max(minEdge, Math.min(bottom, maxBottom));

  return {
    right: Math.round(right),
    bottom: Math.round(bottom),
    visible: true,
  };
}

function isElementRendered(el, win) {
  if (!el || !el.classList) return false;
  if (el.classList.contains('hidden') || el.classList.contains('idle-hidden')) return false;
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return false;
  if (win && typeof win.getComputedStyle === 'function') {
    const cs = win.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) <= 0.05) {
      return false;
    }
  }
  const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
  if (rect && (rect.width <= 0 || rect.height <= 0)) return false;
  return true;
}

function measureSidebarWidth(panel, closedClass, defaultWidth, viewportWidth, win) {
  if (!panel || !panel.classList) return 0;
  if (panel.classList.contains('idle-hidden') || panel.classList.contains('hidden')) {
    return 0;
  }
  if (win && typeof win.getComputedStyle === 'function') {
    const cs = win.getComputedStyle(panel);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) <= 0.05) {
      return 0;
    }
  }
  const inlineW = parseFloat(panel.style?.width);
  const declaredW = (Number.isFinite(inlineW) && inlineW > 0) ? inlineW : (panel.offsetWidth || defaultWidth);
  const rect = typeof panel.getBoundingClientRect === 'function' ? panel.getBoundingClientRect() : null;
  const visibleW = (rect && rect.width > 0)
    ? Math.max(0, Math.min(rect.right, viewportWidth) - Math.max(rect.left, 0))
    : 0;

  if (viewportWidth >= 1024) {
    // Desktop sidebars (:not(.idle-hidden)) are locked open in CSS; reserve full target width immediately even mid-slide
    return Math.max(visibleW, declaredW);
  }

  if (panel.classList.contains(closedClass)) {
    // Closed or closing mobile drawer (still catches translate-x-0 conflict if rect remains on-screen)
    return visibleW > 8 ? visibleW : 0;
  }

  return Math.max(visibleW, declaredW);
}

function toRectObj(el) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return null;
  const r = el.getBoundingClientRect();
  if (!r || r.width <= 0 || r.height <= 0) return null;
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
}

/**
 * Measures active MindWave DOM layout obstacles and returns the collision-free position.
 */
export function measureMindWaveLayoutObstacles(
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null,
  buttonEl = null
) {
  if (!doc || !win) {
    return { right: 16, bottom: 88, visible: true };
  }

  const viewportWidth = win.innerWidth || doc.documentElement?.clientWidth || 1280;
  const viewportHeight = win.innerHeight || doc.documentElement?.clientHeight || 800;

  const btnRect = buttonEl && typeof buttonEl.getBoundingClientRect === 'function'
    ? buttonEl.getBoundingClientRect()
    : null;
  const buttonWidth = (buttonEl?.offsetWidth > 0 ? buttonEl.offsetWidth : btnRect?.width) || (viewportWidth < 640 ? 140 : 196);
  const buttonHeight = (buttonEl?.offsetHeight > 0 ? buttonEl.offsetHeight : btnRect?.height) || 58;

  const leftPanel = doc.getElementById('leftPanel');
  const rightPanel = doc.getElementById('rightPanel');
  const leftPanelWidth = measureSidebarWidth(leftPanel, '-translate-x-full', DEFAULT_LEFT_WIDTH, viewportWidth, win);
  const rightPanelWidth = measureSidebarWidth(rightPanel, 'translate-x-full', DEFAULT_RIGHT_WIDTH, viewportWidth, win);

  let topObstacleBottom = 0;
  for (const id of ['topControlBar', 'hubBackLink', 'topMoreDropdown']) {
    const el = doc.getElementById(id);
    if (isElementRendered(el, win)) {
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > 0 && r.top < viewportHeight * 0.65) {
        topObstacleBottom = Math.max(topObstacleBottom, r.bottom);
      }
    }
  }

  const bottomObstacles = [];
  const bottomBar = doc.getElementById('bottomControlBar');
  if (bottomBar && isElementRendered(bottomBar, win)) {
    for (const toggleId of ['leftToggle', 'rightToggle']) {
      const toggleEl = doc.getElementById(toggleId);
      if (toggleEl && isElementRendered(toggleEl, win)) {
        const rect = toRectObj(toggleEl);
        if (rect) bottomObstacles.push(rect);
      }
    }

    const barChildren = Array.from(bottomBar.children || []);
    const centerWrapper = barChildren.find((child) => child.classList?.contains('flex-1'));
    if (centerWrapper) {
      for (const block of Array.from(centerWrapper.children || [])) {
        if (isElementRendered(block, win)) {
          const rect = toRectObj(block);
          if (rect) bottomObstacles.push(rect);
        }
      }
    }
  }

  const cookieBanner = doc.getElementById('cookieConsentBanner');
  if (cookieBanner && isElementRendered(cookieBanner, win)) {
    const rect = toRectObj(cookieBanner);
    if (rect) bottomObstacles.push(rect);
  }

  const unifiedDock = doc.getElementById('unifiedBottomDock');
  if (unifiedDock && isElementRendered(unifiedDock, win)) {
    const rect = toRectObj(unifiedDock);
    if (rect) bottomObstacles.push(rect);
  }

  const sideObstacles = [];
  const pomodoroOverlay = doc.getElementById('pomodoroOverlay');
  if (pomodoroOverlay && isElementRendered(pomodoroOverlay, win)) {
    const rect = toRectObj(pomodoroOverlay);
    if (rect) sideObstacles.push(rect);
  }

  return computeMindWaveMayaLauncherPosition({
    viewportWidth,
    viewportHeight,
    buttonWidth,
    buttonHeight,
    leftPanelWidth,
    rightPanelWidth,
    topObstacleBottom,
    bottomObstacles,
    sideObstacles,
  });
}
