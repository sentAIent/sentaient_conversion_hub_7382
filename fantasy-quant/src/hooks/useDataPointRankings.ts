'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyAllMode,
  applyCategoryMode,
  applyScopeMode,
  createDefaultRankingState,
  DATA_POINT_RANK_CATALOG,
  getNextCycledMode,
  type RankingCategoryId,
  type RankingDisplayMode,
  type RankScopeSummary,
  summarizeMetricModes,
} from '@/lib/quant/dataPointRankingEngine';

const STORAGE_KEY = 'fq_datapoint_ranking_prefs_v1';
const SYNC_EVENT = 'fq:ranking-prefs-updated';

export interface DataPointRankingsApi {
  modeByMetricId: Record<string, RankingDisplayMode>;
  getMetricMode: (metricId: string) => RankingDisplayMode;
  setMetricMode: (metricId: string, mode: RankingDisplayMode) => void;
  cycleMetricMode: (metricId: string) => void;
  setCategoryMode: (category: RankingCategoryId, mode: RankingDisplayMode) => void;
  setDisplayedMode: (displayedIds: string[], mode: RankingDisplayMode) => void;
  setAllMode: (mode: RankingDisplayMode) => void;
  getCategorySummary: (category: RankingCategoryId) => RankScopeSummary;
  getDisplayedSummary: (displayedIds: string[]) => RankScopeSummary;
  getAllSummary: () => RankScopeSummary;
  activeCount: number;
  totalCount: number;
  resetAll: () => void;
}

function sanitizeStoredModes(
  raw: unknown
): Record<string, RankingDisplayMode> {
  const base = createDefaultRankingState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(base)) {
    const val = obj[key];
    if (
      val === 'off' ||
      val === 'absolute' ||
      val === 'percentile' ||
      val === 'both'
    ) {
      base[key] = val;
    }
  }
  return base;
}

export function useDataPointRankings(): DataPointRankingsApi {
  const [modeByMetricId, setModeByMetricId] = useState<
    Record<string, RankingDisplayMode>
  >(createDefaultRankingState);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setModeByMetricId(sanitizeStoredModes(JSON.parse(saved)));
      }
    } catch {
      // Ignore storage errors
    }

    function onSync(ev: Event) {
      const detail = (ev as CustomEvent<Record<string, RankingDisplayMode>>).detail;
      if (detail) {
        setModeByMetricId(detail);
      }
    }
    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, []);

  const persist = useCallback((next: Record<string, RankingDisplayMode>) => {
    setModeByMetricId(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota restrictions
      }
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
    }
  }, []);

  const getMetricMode = useCallback(
    (metricId: string): RankingDisplayMode => modeByMetricId[metricId] || 'off',
    [modeByMetricId]
  );

  const setMetricMode = useCallback(
    (metricId: string, mode: RankingDisplayMode) => {
      persist(applyScopeMode(modeByMetricId, [metricId], mode));
    },
    [modeByMetricId, persist]
  );

  const cycleMetricMode = useCallback(
    (metricId: string) => {
      const current = modeByMetricId[metricId] || 'off';
      persist(applyScopeMode(modeByMetricId, [metricId], getNextCycledMode(current)));
    },
    [modeByMetricId, persist]
  );

  const setCategoryMode = useCallback(
    (category: RankingCategoryId, mode: RankingDisplayMode) => {
      persist(applyCategoryMode(modeByMetricId, category, mode));
    },
    [modeByMetricId, persist]
  );

  const setDisplayedMode = useCallback(
    (displayedIds: string[], mode: RankingDisplayMode) => {
      persist(applyScopeMode(modeByMetricId, displayedIds, mode));
    },
    [modeByMetricId, persist]
  );

  const setAllMode = useCallback(
    (mode: RankingDisplayMode) => {
      persist(applyAllMode(modeByMetricId, mode));
    },
    [modeByMetricId, persist]
  );

  const getCategorySummary = useCallback(
    (category: RankingCategoryId): RankScopeSummary => {
      const ids = DATA_POINT_RANK_CATALOG.filter(
        (m) => m.category === category
      ).map((m) => m.id);
      return summarizeMetricModes(modeByMetricId, ids);
    },
    [modeByMetricId]
  );

  const getDisplayedSummary = useCallback(
    (displayedIds: string[]): RankScopeSummary =>
      summarizeMetricModes(modeByMetricId, displayedIds),
    [modeByMetricId]
  );

  const allIds = useMemo(
    () => DATA_POINT_RANK_CATALOG.map((m) => m.id),
    []
  );

  const getAllSummary = useCallback(
    (): RankScopeSummary => summarizeMetricModes(modeByMetricId, allIds),
    [modeByMetricId, allIds]
  );

  const activeCount = useMemo(
    () =>
      allIds.filter((id) => (modeByMetricId[id] || 'off') !== 'off').length,
    [allIds, modeByMetricId]
  );

  const resetAll = useCallback(() => {
    persist(createDefaultRankingState());
  }, [persist]);

  return {
    modeByMetricId,
    getMetricMode,
    setMetricMode,
    cycleMetricMode,
    setCategoryMode,
    setDisplayedMode,
    setAllMode,
    getCategorySummary,
    getDisplayedSummary,
    getAllSummary,
    activeCount,
    totalCount: DATA_POINT_RANK_CATALOG.length,
    resetAll,
  };
}
