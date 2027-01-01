// tapWaterEngine.ts
// Municipal Tap Water Quality, EPA SDWIS Violations, UCMR 5 PFAS & Lead/Copper Engine
// Backed by /api/water-intel (U.S. EPA Envirofacts SDWIS + EPA PFAS Analytic Tools).

import { getWaterIntelApiUrl } from '../apiConfig';

export interface TapWaterSystem {
  pwsid: string;
  pwsName: string;
  state: string;
  zipServed: string;
  populationServed: number | null;
  waterType: string;
  ucmrCycle: string;
  lat: number | null;
  lon: number | null;
  distanceKm: number | null;
  source: string;
  violationCount: number;
  healthViolationCount: number;
  pfasDetectionCount: number;
  pfasExceedanceCount: number;
  latestLeadMgL: number | null;
  latestCopperMgL: number | null;
  echoUrl: string;
}

export interface UcmrPfasDetection {
  pwsid: string;
  pwsName: string;
  state: string;
  zipServed: string;
  populationServed: number | null;
  facilityName: string;
  waterType: string;
  collectionDate: string;
  contaminant: string;
  casNumber: string;
  resultPpt: number;
  mrlPpt: number | null;
  mclPpt: number | null;
  hbwcPpt: number | null;
  exceedsMcl: boolean;
  exceedsHbwc: boolean;
  methodId: string;
  ucmrCycle: string;
  lat: number | null;
  lon: number | null;
  distanceKm: number | null;
}

export interface SdwisViolation {
  pwsid: string;
  violationId: string;
  violationCode: string;
  categoryCode: string;
  contaminantCode: string;
  isHealthBased: boolean;
  complianceStatus: string;
  beginDate: string;
  endDate: string;
  measure: number | null;
  unit: string;
  federalMcl: string;
  populationServed: number | null;
}

export interface LeadCopperSample {
  pwsid: string;
  sampleId: string;
  contaminantCode: string;
  label: string;
  valueMgL: number;
  unit: string;
  actionLevelMgL: number | null;
  exceedsActionLevel: boolean;
  samplingEndDate: string;
}

export interface PfasSuperfundSite {
  id: string;
  name: string;
  city: string;
  state: string;
  nplStatus: string;
  url: string;
  lat: number | null;
  lon: number | null;
  distanceKm: number | null;
}

export type TapWaterStatus = 'clean' | 'advisory' | 'exceedance' | 'violation' | 'no_data';

export interface TapWaterAssessment {
  score: number | null;
  grade: string;
  status: TapWaterStatus;
  summary: string;
  healthViolationCount: number;
  historicalHealthViolationCount?: number;
  pfasExceedanceCount: number;
  lcrExceedanceCount: number;
}

export interface TapWaterIntelligence {
  isLive: boolean;
  sourceLabel: string;
  observedAtIso: string;
  lat: number;
  lon: number;
  radiusKm: number;
  assessment: TapWaterAssessment;
  systems: TapWaterSystem[];
  pfasDetections: UcmrPfasDetection[];
  violations: SdwisViolation[];
  lcrSamples: LeadCopperSample[];
  superfundSites: PfasSuperfundSite[];
}

export const EPA_CONTAMINANT_CODES: Record<string, string> = {
  PB90: 'Lead (90th Percentile)',
  CU90: 'Copper (90th Percentile)',
  '1005': 'Arsenic',
  '1040': 'Nitrate',
  '1041': 'Nitrite',
  '1025': 'Fluoride',
  '1035': 'Mercury',
  '1015': 'Cadmium',
  '1020': 'Chromium',
  '2950': 'Total Trihalomethanes (TTHM)',
  '2456': 'Haloacetic Acids (HAA5)',
  '3014': 'E. coli',
  '3100': 'Total Coliform',
  '4006': 'Combined Uranium',
  '4010': 'Combined Radium (-226 & -228)',
  '4000': 'Gross Alpha',
  '5000': 'Lead & Copper Rule',
  '8000': 'Revised Total Coliform Rule',
  '0999': 'Chlorine / Disinfectant',
  '2063': 'Tetrachloroethylene (PCE)',
  '2984': 'Trichloroethylene (TCE)',
  '2987': 'Vinyl Chloride',
};

export function resolveEpaContaminantName(code: string): string {
  const c = String(code || '').trim().toUpperCase();
  return EPA_CONTAMINANT_CODES[c] || (c ? `EPA Code ${c}` : 'Unspecified Contaminant');
}

export function describeViolationCategory(code: string): string {
  const c = String(code || '').trim().toUpperCase();
  if (c === 'MCL') return 'Maximum Contaminant Level Exceedance';
  if (c === 'MRDL') return 'Disinfectant Level Exceedance';
  if (c === 'TT') return 'Treatment Technique Violation';
  if (c === 'MON') return 'Monitoring & Reporting';
  if (c === 'MR') return 'Monitoring & Reporting';
  if (c === 'RPT') return 'Reporting Failure';
  if (c === 'OTHER') return 'Public Notice / Other';
  return c || 'SDWIS Record';
}

export function buildTapWaterGeoJson(intel: TapWaterIntelligence | null): GeoJSON.FeatureCollection {
  if (!intel) return { type: 'FeatureCollection', features: [] };
  const features: GeoJSON.Feature[] = [];
  for (const s of intel.systems) {
    if (s.lat === null || s.lon === null) continue;
    const isBad = s.healthViolationCount > 0 || s.pfasExceedanceCount > 0;
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
      properties: {
        kind: 'utility',
        id: s.pwsid,
        name: s.pwsName,
        color: isBad ? '#ef4444' : s.pfasDetectionCount > 0 ? '#f59e0b' : '#06b6d4',
        info: `${s.pwsName} (${s.pwsid}) • ${s.pfasExceedanceCount} PFAS MCL+ • ${s.healthViolationCount} Health Viol.`,
        url: s.echoUrl,
      },
    });
  }
  for (const sf of intel.superfundSites) {
    if (sf.lat === null || sf.lon === null) continue;
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [sf.lon, sf.lat] },
      properties: {
        kind: 'pfas_superfund',
        id: sf.id,
        name: sf.name,
        color: '#dc2626',
        info: `PFAS Superfund: ${sf.name} (${sf.nplStatus || 'SEMS'})`,
        url: sf.url,
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

const waterCache = new Map<string, { ts: number; data: TapWaterIntelligence }>();
const CACHE_TTL_MS = 15 * 60 * 1000;

export async function fetchTapWaterIntelligence(
  lat: number,
  lon: number,
  opts: { radiusKm?: number; zip?: string; state?: string; city?: string; force?: boolean } = {}
): Promise<TapWaterIntelligence | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const radiusKm = opts.radiusKm || 40;
  const key = `${lat.toFixed(2)}:${lon.toFixed(2)}:${radiusKm}:${opts.zip || ''}:${opts.state || ''}:${opts.city || ''}`;
  if (!opts.force) {
    const cached = waterCache.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.data;
  }

  const params = new URLSearchParams({
    lat: lat.toFixed(4),
    lon: lon.toFixed(4),
    radiusKm: String(Math.round(radiusKm)),
  });
  if (opts.zip) params.set('zip', opts.zip);
  if (opts.state) params.set('state', opts.state);
  if (opts.city) params.set('city', opts.city);

  try {
    const res = await fetch(`${getWaterIntelApiUrl()}?${params.toString()}`, {
      signal: AbortSignal.timeout(14000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as TapWaterIntelligence;
    if (json && json.assessment) {
      waterCache.set(key, { ts: Date.now(), data: json });
      return json;
    }
    return null;
  } catch {
    return null;
  }
}
