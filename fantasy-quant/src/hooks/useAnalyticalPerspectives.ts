'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_ANALYTICAL_PERSPECTIVES,
  getActivePerspectiveIds,
  getDisabledPerspectiveIds,
  isSoloPerspective,
  normalizePerspectivesConfig,
  soloPerspective,
  summarizePerspectivesLabel,
  togglePerspective,
  type AnalyticalPerspectiveId,
  type AnalyticalPerspectivesConfig,
} from '@/lib/quant/analyticalPerspectivesEngine';

const STORAGE_KEY = 'fq_analytical_perspectives_v1';
const SYNC_EVENT = 'fq:perspectives-changed';

export function useAnalyticalPerspectives() {
  const [config, setConfig] = useState<AnalyticalPerspectivesConfig>({
    ...DEFAULT_ANALYTICAL_PERSPECTIVES,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setConfig(normalizePerspectivesConfig(JSON.parse(raw) as Partial<AnalyticalPerspectivesConfig>));
      }
    } catch {
      // Ignore storage access errors
    }

    const onSync = (ev: Event) => {
      const detail = (ev as CustomEvent<AnalyticalPerspectivesConfig>).detail;
      if (detail) {
        setConfig(normalizePerspectivesConfig(detail));
      }
    };
    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, []);

  const persist = useCallback((next: AnalyticalPerspectivesConfig) => {
    const normalized = normalizePerspectivesConfig(next);
    setConfig(normalized);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      } catch {
        // Ignore quota errors
      }
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: normalized }));
    }
  }, []);

  const toggle = useCallback(
    (id: AnalyticalPerspectiveId) => {
      persist(togglePerspective(config, id));
    },
    [config, persist]
  );

  const solo = useCallback(
    (id: AnalyticalPerspectiveId) => {
      persist(soloPerspective(id));
    },
    [persist]
  );

  const applyPreset = useCallback(
    (presetConfig: AnalyticalPerspectivesConfig) => {
      persist({ ...presetConfig });
    },
    [persist]
  );

  const resetAll = useCallback(() => {
    persist({ ...DEFAULT_ANALYTICAL_PERSPECTIVES });
  }, [persist]);

  const activeIds = useMemo(() => getActivePerspectiveIds(config), [config]);
  const disabledIds = useMemo(() => getDisabledPerspectiveIds(config), [config]);
  const soloId = useMemo(() => isSoloPerspective(config), [config]);
  const summaryLabel = useMemo(() => summarizePerspectivesLabel(config), [config]);

  return {
    config,
    activeIds,
    disabledIds,
    soloId,
    summaryLabel,
    toggle,
    solo,
    applyPreset,
    resetAll,
  };
}
