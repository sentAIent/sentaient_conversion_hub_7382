// exposureHistoryEngine.ts
// Personal 30/90-day Environmental Exposure History & Trend Analytics.
// Persists daily snapshots in localStorage (`sphinx_exposure_history_v1`),
// merges existing AQ (`sphinx_air_quality_daily_log_v1`) and SRM (`sphinx_srm_daily_log_v1`) logs,
// and optionally syncs to Supabase (`sphinx_exposure_snapshots`) when configured.

// optional Supabase sync (`sphinx_exposure_snapshots`) when configured.

export const EXPOSURE_HISTORY_STORAGE_KEY = 'sphinx_exposure_history_v1';
const AQ_LOG_KEY = 'sphinx_air_quality_daily_log_v1';
const SRM_LOG_KEY = 'sphinx_srm_daily_log_v1';
const MAX_DAYS_RETAINED = 120;

export interface ExposureSnapshot {
  dateIso: string; // YYYY-MM-DD
  locationLabel: string;
  lat: number | null;
  lon: number | null;
  overallScore: number | null;
  overallGrade: string | null;
  aqi: number | null;
  pm25: number | null;
  uvIndex: number | null;
  aod: number | null;
  radiationUSvHr: number | null;
  waterScore: number | null;
  pollenPeak: number | null;
  recordedAtIso: string;
  source: 'report_card' | 'manual' | 'merged_logs';
}

export type ExposureMetricKey = 'overallScore' | 'aqi' | 'pm25' | 'uvIndex' | 'aod' | 'radiationUSvHr' | 'pollenPeak';

export interface ExposureTrendStats {
  count: number;
  avg: number | null;
  min: number | null;
  max: number | null;
  latest: number | null;
  deltaFirstToLast: number | null;
  trend: 'improving' | 'worsening' | 'steady' | 'insufficient_data';
}

function toNullableNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function safeReadStorage(key: string): any[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeWriteStorage(key: string, items: ExposureSnapshot[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {}
}

export function mergeExposureSnapshots(
  primary: ExposureSnapshot[],
  aqLog: any[] = [],
  srmLog: any[] = []
): ExposureSnapshot[] {
  const byDate = new Map<string, ExposureSnapshot>();

  for (const row of primary) {
    if (!row || typeof row.dateIso !== 'string' || !row.dateIso) continue;
    byDate.set(row.dateIso, { ...row });
  }

  for (const aq of aqLog) {
    const dateIso = typeof aq?.dateIso === 'string' ? aq.dateIso : '';
    if (!dateIso) continue;
    const existing = byDate.get(dateIso);
    if (existing) {
      if (existing.aqi === null && toNullableNum(aq.usAqi) !== null) existing.aqi = toNullableNum(aq.usAqi);
      if (existing.pm25 === null && toNullableNum(aq.pm25) !== null) existing.pm25 = toNullableNum(aq.pm25);
    } else {
      byDate.set(dateIso, {
        dateIso,
        locationLabel: String(aq.locationName || 'Saved Location'),
        lat: null,
        lon: null,
        overallScore: null,
        overallGrade: null,
        aqi: toNullableNum(aq.usAqi),
        pm25: toNullableNum(aq.pm25),
        uvIndex: null,
        aod: null,
        radiationUSvHr: null,
        waterScore: null,
        pollenPeak: null,
        recordedAtIso: String(aq.recordedAtIso || `${dateIso}T12:00:00.000Z`),
        source: 'merged_logs',
      });
    }
  }

  for (const srm of srmLog) {
    const dateIso = typeof srm?.dateIso === 'string' ? srm.dateIso : '';
    if (!dateIso) continue;
    const existing = byDate.get(dateIso);
    if (existing) {
      if (existing.aod === null && toNullableNum(srm.avgAod) !== null) existing.aod = toNullableNum(srm.avgAod);
    } else {
      byDate.set(dateIso, {
        dateIso,
        locationLabel: String(srm.locationName || 'Saved Location'),
        lat: null,
        lon: null,
        overallScore: null,
        overallGrade: null,
        aqi: null,
        pm25: null,
        uvIndex: null,
        aod: toNullableNum(srm.avgAod),
        radiationUSvHr: null,
        waterScore: null,
        pollenPeak: null,
        recordedAtIso: String(srm.recordedAtIso || `${dateIso}T12:00:00.000Z`),
        source: 'merged_logs',
      });
    }
  }

  return Array.from(byDate.values())
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso))
    .slice(-MAX_DAYS_RETAINED);
}

export function loadExposureHistory(days = 30): ExposureSnapshot[] {
  const stored = safeReadStorage(EXPOSURE_HISTORY_STORAGE_KEY) as ExposureSnapshot[];
  const aqLog = safeReadStorage(AQ_LOG_KEY);
  const srmLog = safeReadStorage(SRM_LOG_KEY);
  const merged = mergeExposureSnapshots(stored, aqLog, srmLog);
  if (!days || days <= 0) return merged;
  const cutoffMs = Date.now() - days * 86_400_000;
  const cutoffIso = new Date(cutoffMs).toISOString().slice(0, 10);
  return merged.filter((entry) => entry.dateIso >= cutoffIso);
}

export function upsertSnapshotList(
  existing: ExposureSnapshot[],
  incoming: Partial<ExposureSnapshot> & { dateIso?: string; locationLabel?: string }
): ExposureSnapshot[] {
  const dateIso = incoming.dateIso || new Date().toISOString().slice(0, 10);
  const prev = existing.find((e) => e.dateIso === dateIso);
  const nextEntry: ExposureSnapshot = {
    dateIso,
    locationLabel: incoming.locationLabel || prev?.locationLabel || 'Current Location',
    lat: toNullableNum(incoming.lat) ?? prev?.lat ?? null,
    lon: toNullableNum(incoming.lon) ?? prev?.lon ?? null,
    overallScore: toNullableNum(incoming.overallScore) ?? prev?.overallScore ?? null,
    overallGrade: incoming.overallGrade ?? prev?.overallGrade ?? null,
    aqi: toNullableNum(incoming.aqi) ?? prev?.aqi ?? null,
    pm25: toNullableNum(incoming.pm25) ?? prev?.pm25 ?? null,
    uvIndex: toNullableNum(incoming.uvIndex) ?? prev?.uvIndex ?? null,
    aod: toNullableNum(incoming.aod) ?? prev?.aod ?? null,
    radiationUSvHr: toNullableNum(incoming.radiationUSvHr) ?? prev?.radiationUSvHr ?? null,
    waterScore: toNullableNum(incoming.waterScore) ?? prev?.waterScore ?? null,
    pollenPeak: toNullableNum(incoming.pollenPeak) ?? prev?.pollenPeak ?? null,
    recordedAtIso: incoming.recordedAtIso || new Date().toISOString(),
    source: incoming.source || prev?.source || 'manual',
  };
  const filtered = existing.filter((e) => e.dateIso !== dateIso);
  filtered.push(nextEntry);
  return filtered.sort((a, b) => a.dateIso.localeCompare(b.dateIso)).slice(-MAX_DAYS_RETAINED);
}

export async function recordExposureSnapshot(
  incoming: Partial<ExposureSnapshot> & { dateIso?: string; locationLabel?: string }
): Promise<ExposureSnapshot[]> {
  const stored = safeReadStorage(EXPOSURE_HISTORY_STORAGE_KEY) as ExposureSnapshot[];
  const next = upsertSnapshotList(stored, incoming);
  safeWriteStorage(EXPOSURE_HISTORY_STORAGE_KEY, next);

  // Best-effort cloud sync when Supabase is properly configured (lazy import keeps engine zero-dependency)
  try {
    const mod = await import('../supabaseClient');
    if (mod.isSupabaseConfigured()) {
      const saved = next[next.length - 1];
      await mod.supabase.from('sphinx_exposure_snapshots').upsert(
        {
          date_iso: saved.dateIso,
          location_label: saved.locationLabel,
          lat: saved.lat,
          lon: saved.lon,
          overall_score: saved.overallScore,
          overall_grade: saved.overallGrade,
          aqi: saved.aqi,
          pm25: saved.pm25,
          uv_index: saved.uvIndex,
          aod: saved.aod,
          radiation_usv_hr: saved.radiationUSvHr,
          water_score: saved.waterScore,
          pollen_peak: saved.pollenPeak,
          recorded_at_iso: saved.recordedAtIso,
        },
        { onConflict: 'date_iso' }
      );
    }
  } catch {
    // Offline / unauthenticated / missing table gracefully degrades to localStorage
  }

  return next;
}

export function computeExposureTrendStats(
  snapshots: ExposureSnapshot[],
  metric: ExposureMetricKey
): ExposureTrendStats {
  const points = snapshots
    .map((s) => toNullableNum(s[metric]))
    .filter((v): v is number => v !== null);

  if (points.length === 0) {
    return { count: 0, avg: null, min: null, max: null, latest: null, deltaFirstToLast: null, trend: 'insufficient_data' };
  }
  const avg = Number((points.reduce((a, b) => a + b, 0) / points.length).toFixed(2));
  const min = Number(Math.min(...points).toFixed(2));
  const max = Number(Math.max(...points).toFixed(2));
  const latest = Number(points[points.length - 1].toFixed(2));
  const deltaFirstToLast = points.length >= 2 ? Number((points[points.length - 1] - points[0]).toFixed(2)) : null;

  let trend: ExposureTrendStats['trend'] = 'insufficient_data';
  if (deltaFirstToLast !== null) {
    const higherIsBetter = metric === 'overallScore';
    const threshold = metric === 'aod' || metric === 'radiationUSvHr' ? 0.03 : 2;
    if (Math.abs(deltaFirstToLast) <= threshold) {
      trend = 'steady';
    } else if (higherIsBetter) {
      trend = deltaFirstToLast > 0 ? 'improving' : 'worsening';
    } else {
      trend = deltaFirstToLast < 0 ? 'improving' : 'worsening';
    }
  }

  return { count: points.length, avg, min, max, latest, deltaFirstToLast, trend };
}

function escapeCsvCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportExposureHistoryCsv(snapshots: ExposureSnapshot[]): string {
  const headers = [
    'dateIso',
    'locationLabel',
    'lat',
    'lon',
    'overallScore',
    'overallGrade',
    'aqi',
    'pm25',
    'uvIndex',
    'aod',
    'radiationUSvHr',
    'waterScore',
    'pollenPeak',
    'source',
    'recordedAtIso',
  ];
  const lines = [headers.join(',')];
  for (const s of snapshots) {
    lines.push(headers.map((h) => escapeCsvCell((s as any)[h])).join(','));
  }
  return lines.join('\n');
}

export function exportExposureHistoryJson(snapshots: ExposureSnapshot[]): string {
  return JSON.stringify(
    {
      exportedAtIso: new Date().toISOString(),
      count: snapshots.length,
      snapshots,
    },
    null,
    2
  );
}
