import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PAGE_TINT_EVENT,
  loadSessionPageTint,
  loadUserPreferences,
} from '../services/userPreferences';
import {
  WIDGET_TINT_EVENT,
  WIDGET_TINT_STORAGE_KEY,
  loadWidgetTints,
  resetWidgetTint,
  resolveEffectiveSurfaceTint,
  updateWidgetSurfaceTint,
} from '../services/widgetTint';

function readCurrentPageTint() {
  try {
    const session = loadSessionPageTint();
    if (session?.enabled) return session;
    const prefs = loadUserPreferences();
    if (prefs?.pageTint?.enabled) return prefs.pageTint;
    return session || prefs?.pageTint || null;
  } catch {
    return null;
  }
}

export function useWidgetTint(widgetId) {
  const [allTints, setAllTints] = useState(() => loadWidgetTints());
  const [pageTint, setPageTint] = useState(() => readCurrentPageTint());

  useEffect(() => {
    const onWidgetTint = (ev) => {
      if (ev?.detail?.widgetTints) {
        setAllTints(ev.detail.widgetTints);
      } else {
        setAllTints(loadWidgetTints());
      }
    };
    const onPageTint = (ev) => {
      if (ev?.detail?.tint) {
        setPageTint(ev.detail.tint);
      } else {
        setPageTint(readCurrentPageTint());
      }
    };
    const onStorage = (ev) => {
      if (!ev || !ev.key || ev.key === WIDGET_TINT_STORAGE_KEY) {
        setAllTints(loadWidgetTints());
      }
      setPageTint(readCurrentPageTint());
    };

    window.addEventListener(WIDGET_TINT_EVENT, onWidgetTint);
    window.addEventListener(PAGE_TINT_EVENT, onPageTint);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(WIDGET_TINT_EVENT, onWidgetTint);
      window.removeEventListener(PAGE_TINT_EVENT, onPageTint);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const widgetTint = allTints[widgetId] || {
    button: { mode: 'off', color: '#60A9FF', rainbow: false, intensity: 0.55, blend: 'color' },
    window: { mode: 'off', color: '#60A9FF', rainbow: false, intensity: 0.55, blend: 'color' },
  };
  const buttonTint = widgetTint.button;
  const windowTint = widgetTint.window;

  const effectiveButtonTint = useMemo(
    () => resolveEffectiveSurfaceTint(buttonTint, pageTint),
    [buttonTint, pageTint]
  );
  const effectiveWindowTint = useMemo(
    () => resolveEffectiveSurfaceTint(windowTint, pageTint),
    [windowTint, pageTint]
  );

  const updateTint = useCallback(
    (surfaceOrBoth, patch) => updateWidgetSurfaceTint(widgetId, surfaceOrBoth, patch),
    [widgetId]
  );

  const resetTint = useCallback(() => resetWidgetTint(widgetId), [widgetId]);

  return {
    allTints,
    widgetTint,
    buttonTint,
    windowTint,
    effectiveButtonTint,
    effectiveWindowTint,
    pageTint,
    updateTint,
    resetTint,
  };
}

export default useWidgetTint;
