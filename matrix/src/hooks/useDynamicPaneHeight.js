import { useState, useEffect, useCallback } from 'react';

/**
 * Dynamically computes a split-pane container's exact available height from its
 * live viewport Y-offset on initial load and across runtime window/header resizes.
 * Returns `{}` below `breakpoint` so narrower screens stack naturally.
 */
export function useDynamicPaneHeight(
  ref,
  { breakpoint = 1280, minHeight = 380, bottomGap = 24 } = {},
  deps = []
) {
  const [paneHeight, setPaneHeight] = useState(null);

  const measure = useCallback(() => {
    if (typeof window === 'undefined' || !ref?.current) return;
    if (window.innerWidth < breakpoint) {
      setPaneHeight((prev) => (prev === null ? prev : null));
      return;
    }
    const rect = ref.current.getBoundingClientRect();
    const effectiveTop = rect.top > window.innerHeight * 0.45 ? 240 : Math.max(0, rect.top);
    const available = Math.max(minHeight, Math.floor(window.innerHeight - effectiveTop - bottomGap));
    setPaneHeight((prev) => (prev === available ? prev : available));
  }, [ref, breakpoint, minHeight, bottomGap]);

  useEffect(() => {
    let rafId = null;
    const scheduleMeasure = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        measure();
      });
    };

    measure();
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('orientationchange', scheduleMeasure);

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleMeasure);
      if (document.documentElement) ro.observe(document.documentElement);
      if (ref?.current?.parentElement) ro.observe(ref.current.parentElement);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('orientationchange', scheduleMeasure);
      if (ro) ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, ...deps]);

  return paneHeight ? { height: `${paneHeight}px` } : {};
}
