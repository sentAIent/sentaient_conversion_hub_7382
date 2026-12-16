'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  COMPARISON_COLUMN_CATALOG,
  COMPARISON_PRESETS,
  type ComparisonDomain,
  type ComparisonPresetId,
  type ComparisonViewMode,
} from '@/lib/quant/liveModelComparisonEngine';

const STORAGE_KEY = 'fq_live_comparison_prefs_v1';
const SYNC_EVENT = 'fq:comparison-prefs-updated';

export type AutoRefreshIntervalSec = 0 | 15 | 30 | 60;

export interface LiveComparisonPrefsState {
  viewMode: ComparisonViewMode;
  preset: ComparisonPresetId | 'custom';
  autoRefreshSec: AutoRefreshIntervalSec;
  visibleColumnsByDomain: Record<ComparisonDomain, string[]>;
}

export interface LiveComparisonPrefsApi extends LiveComparisonPrefsState {
  isColumnVisible: (domain: ComparisonDomain, columnId: string) => boolean;
  toggleColumn: (domain: ComparisonDomain, columnId: string) => void;
  setDomainColumns: (domain: ComparisonDomain, columnIds: string[]) => void;
  applyPreset: (presetId: ComparisonPresetId) => void;
  setViewMode: (mode: ComparisonViewMode) => void;
  setAutoRefreshSec: (sec: AutoRefreshIntervalSec) => void;
  resetAll: () => void;
}

function createDefaultPrefs(): LiveComparisonPrefsState {
  return {
    viewMode: COMPARISON_PRESETS.model_vs_live.viewMode,
    preset: 'model_vs_live',
    autoRefreshSec: 30,
    visibleColumnsByDomain: {
      game_bets: [...COMPARISON_PRESETS.model_vs_live.columnsByDomain.game_bets],
      player_props: [...COMPARISON_PRESETS.model_vs_live.columnsByDomain.player_props],
      fantasy_projections: [
        ...COMPARISON_PRESETS.model_vs_live.columnsByDomain.fantasy_projections,
      ],
      football_stats: [...COMPARISON_PRESETS.model_vs_live.columnsByDomain.football_stats],
    },
  };
}

function sanitizeDomainColumns(domain: ComparisonDomain, cols: unknown): string[] {
  const validIds = new Set(COMPARISON_COLUMN_CATALOG[domain].map((c) => c.id));
  if (!Array.isArray(cols)) {
    return [...COMPARISON_PRESETS.model_vs_live.columnsByDomain[domain]];
  }
  const filtered = cols.filter((c): c is string => typeof c === 'string' && validIds.has(c));
  return filtered.length > 0
    ? filtered
    : [...COMPARISON_PRESETS.model_vs_live.columnsByDomain[domain]];
}

export function useLiveComparisonPreferences(): LiveComparisonPrefsApi {
  const [prefs, setPrefs] = useState<LiveComparisonPrefsState>(createDefaultPrefs);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LiveComparisonPrefsState>;
        const defaults = createDefaultPrefs();
        setPrefs({
          viewMode: parsed.viewMode || defaults.viewMode,
          preset: parsed.preset || defaults.preset,
          autoRefreshSec:
            parsed.autoRefreshSec === 0 ||
            parsed.autoRefreshSec === 15 ||
            parsed.autoRefreshSec === 30 ||
            parsed.autoRefreshSec === 60
              ? parsed.autoRefreshSec
              : 30,
          visibleColumnsByDomain: {
            game_bets: sanitizeDomainColumns(
              'game_bets',
              parsed.visibleColumnsByDomain?.game_bets
            ),
            player_props: sanitizeDomainColumns(
              'player_props',
              parsed.visibleColumnsByDomain?.player_props
            ),
            fantasy_projections: sanitizeDomainColumns(
              'fantasy_projections',
              parsed.visibleColumnsByDomain?.fantasy_projections
            ),
            football_stats: sanitizeDomainColumns(
              'football_stats',
              parsed.visibleColumnsByDomain?.football_stats
            ),
          },
        });
      }
    } catch {
      // Fall back to default prefs cleanly
    }

    function onSync(ev: Event) {
      const detail = (ev as CustomEvent<LiveComparisonPrefsState>).detail;
      if (detail) {
        setPrefs(detail);
      }
    }
    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, []);

  const persist = useCallback((next: LiveComparisonPrefsState) => {
    setPrefs(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
    }
  }, []);

  const isColumnVisible = useCallback(
    (domain: ComparisonDomain, columnId: string) => {
      const list = prefs.visibleColumnsByDomain[domain] || [];
      return list.includes(columnId);
    },
    [prefs.visibleColumnsByDomain]
  );

  const toggleColumn = useCallback(
    (domain: ComparisonDomain, columnId: string) => {
      const current = prefs.visibleColumnsByDomain[domain] || [];
      const exists = current.includes(columnId);
      const nextList = exists
        ? current.length > 1
          ? current.filter((c) => c !== columnId)
          : current
        : [...current, columnId];

      persist({
        ...prefs,
        preset: 'custom',
        visibleColumnsByDomain: {
          ...prefs.visibleColumnsByDomain,
          [domain]: nextList,
        },
      });
    },
    [persist, prefs]
  );

  const setDomainColumns = useCallback(
    (domain: ComparisonDomain, columnIds: string[]) => {
      const safe = sanitizeDomainColumns(domain, columnIds);
      persist({
        ...prefs,
        preset: 'custom',
        visibleColumnsByDomain: {
          ...prefs.visibleColumnsByDomain,
          [domain]: safe,
        },
      });
    },
    [persist, prefs]
  );

  const applyPreset = useCallback(
    (presetId: ComparisonPresetId) => {
      const target = COMPARISON_PRESETS[presetId];
      persist({
        ...prefs,
        viewMode: target.viewMode,
        preset: presetId,
        visibleColumnsByDomain: {
          game_bets: [...target.columnsByDomain.game_bets],
          player_props: [...target.columnsByDomain.player_props],
          fantasy_projections: [...target.columnsByDomain.fantasy_projections],
          football_stats: [...target.columnsByDomain.football_stats],
        },
      });
    },
    [persist, prefs]
  );

  const setViewMode = useCallback(
    (mode: ComparisonViewMode) => {
      persist({
        ...prefs,
        viewMode: mode,
      });
    },
    [persist, prefs]
  );

  const setAutoRefreshSec = useCallback(
    (sec: AutoRefreshIntervalSec) => {
      persist({
        ...prefs,
        autoRefreshSec: sec,
      });
    },
    [persist, prefs]
  );

  const resetAll = useCallback(() => {
    persist(createDefaultPrefs());
  }, [persist]);

  return {
    ...prefs,
    isColumnVisible,
    toggleColumn,
    setDomainColumns,
    applyPreset,
    setViewMode,
    setAutoRefreshSec,
    resetAll,
  };
}
