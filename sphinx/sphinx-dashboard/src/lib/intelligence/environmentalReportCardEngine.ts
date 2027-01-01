// environmentalReportCardEngine.ts
// Unified 6-Pillar Environmental Report Card (A+ to F) for Any Global or U.S. Location.
// Transparent weighted scoring using strictly live telemetry — missing feeds are marked
// "Data Unavailable" and dynamically re-weighted rather than fabricated.

import type { AirQualityTelemetry } from './airQualityEngine';
import type { TapWaterIntelligence } from './tapWaterEngine';
import type { GlobalSoilIntelligence } from './soilContaminationEngine';
import type { SafecastRadiationTelemetry } from './environmentalTelemetryEngine';
import type { SolarRadiationTelemetry } from './solarRadiationEngine';
import type { WeatherModProximitySummary } from './weatherModificationEngine';

export interface ReportCardPillar {
  id: 'air' | 'water' | 'soil' | 'radiation' | 'solar' | 'hazards';
  label: string;
  weightPct: number;
  score: number | null;
  grade: string;
  status: 'good' | 'moderate' | 'poor' | 'unavailable';
  headline: string;
  details: string;
  sourceLabel: string;
}

export interface EnvironmentalReportCard {
  locationLabel: string;
  lat: number;
  lon: number;
  generatedAtIso: string;
  overallScore: number | null;
  overallGrade: string;
  overallStatus: 'excellent' | 'good' | 'fair' | 'poor' | 'critical' | 'unavailable';
  coverageCount: number;
  totalPillars: number;
  pillars: ReportCardPillar[];
  recommendations: string[];
  shareUrl: string;
}

export interface ReportCardInputs {
  locationLabel: string;
  lat: number;
  lon: number;
  airQuality?: AirQualityTelemetry | null;
  tapWater?: TapWaterIntelligence | null;
  soilIntel?: GlobalSoilIntelligence | null;
  radiation?: SafecastRadiationTelemetry | null;
  solar?: SolarRadiationTelemetry | null;
  weatherMod?: WeatherModProximitySummary | null;
  nwsAlertCount?: number | null;
  nearbyQuakeCount?: number | null;
  spaceWeatherKp?: number | null;
  hostOrigin?: string;
}

export function scoreToLetterGrade(score: number | null): string {
  if (score === null || !Number.isFinite(score)) return 'N/A';
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'A-';
  if (score >= 80) return 'B+';
  if (score >= 75) return 'B';
  if (score >= 70) return 'B-';
  if (score >= 65) return 'C+';
  if (score >= 60) return 'C';
  if (score >= 55) return 'C-';
  if (score >= 45) return 'D';
  return 'F';
}

function statusFromScore(score: number | null): ReportCardPillar['status'] {
  if (score === null) return 'unavailable';
  if (score >= 80) return 'good';
  if (score >= 60) return 'moderate';
  return 'poor';
}

function clampScore(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function buildReportCardShareUrl(
  opts: { lat: number; lon: number; label: string },
  hostOrigin = 'https://sentaient.com'
): string {
  const base = String(hostOrigin || 'https://sentaient.com').replace(/\/+$/, '');
  const p = new URLSearchParams({
    report: '1',
    lat: opts.lat.toFixed(4),
    lon: opts.lon.toFixed(4),
    label: (opts.label || '').trim().slice(0, 80),
  });
  return `${base}/sphinx/?${p.toString()}`;
}

export function computeEnvironmentalReportCard(inputs: ReportCardInputs): EnvironmentalReportCard {
  const recommendations: string[] = [];

  // 1. Air Quality (20%)
  let airPillar: ReportCardPillar;
  if (inputs.airQuality?.current) {
    const aq = inputs.airQuality.current;
    const aqi = Number(aq.usAqi);
    const s = clampScore(
      aqi <= 50
        ? 100 - aqi * 0.2
        : aqi <= 100
          ? 90 - (aqi - 50) * 0.4
          : aqi <= 150
            ? 70 - (aqi - 100) * 0.5
            : aqi <= 200
              ? 45 - (aqi - 150) * 0.5
              : Math.max(0, 20 - (aqi - 200) * 0.2)
    );
    if (aqi > 100) recommendations.push(`Air Quality is US AQI ${Math.round(aqi)} (${aq.dominantPollutant}): run indoor HEPA filtration and limit prolonged outdoor exertion.`);
    airPillar = {
      id: 'air',
      label: 'Air Quality & Particulates',
      weightPct: 20,
      score: s,
      grade: scoreToLetterGrade(s),
      status: statusFromScore(s),
      headline: `US AQI ${Math.round(aqi)} — ${aq.categoryLabel}`,
      details: `PM2.5 ${aq.pm25.toFixed(1)} µg/m³ • PM10 ${aq.pm10.toFixed(1)} µg/m³ • O₃ ${aq.ozone.toFixed(1)} µg/m³`,
      sourceLabel: 'Copernicus CAMS / Open-Meteo Air Quality',
    };
  } else {
    airPillar = {
      id: 'air',
      label: 'Air Quality & Particulates',
      weightPct: 20,
      score: null,
      grade: 'N/A',
      status: 'unavailable',
      headline: 'Data Unavailable',
      details: 'Live air-quality telemetry did not respond for this location.',
      sourceLabel: 'Copernicus CAMS / Open-Meteo',
    };
  }

  // 2. Tap Water & PFAS (20%)
  let waterPillar: ReportCardPillar;
  if (inputs.tapWater?.assessment && inputs.tapWater.assessment.score !== null) {
    const a = inputs.tapWater.assessment;
    if (a.healthViolationCount > 0) recommendations.push(`Active EPA SDWIS health-based drinking water violation(s): verify utility CCR notice and use certified RO/carbon filtration.`);
    if (a.pfasExceedanceCount > 0) recommendations.push(`${a.pfasExceedanceCount} UCMR 5 PFAS result(s) exceed EPA 2024 MCLs: consider NSF/ANSI 53 or 58 PFAS-rated filtration.`);
    waterPillar = {
      id: 'water',
      label: 'Tap Water & PFAS Compliance',
      weightPct: 20,
      score: a.score,
      grade: scoreToLetterGrade(a.score),
      status: statusFromScore(a.score),
      headline: `${inputs.tapWater.systems.length} utility system(s) • ${a.status.toUpperCase()}`,
      details: a.summary,
      sourceLabel: 'U.S. EPA SDWIS & PFAS Analytic Tools (UCMR 5)',
    };
  } else {
    waterPillar = {
      id: 'water',
      label: 'Tap Water & PFAS Compliance',
      weightPct: 20,
      score: null,
      grade: 'N/A',
      status: 'unavailable',
      headline: 'Data Unavailable',
      details: 'No U.S. EPA SDWIS / UCMR 5 records available (outside U.S. or no utility match).',
      sourceLabel: 'U.S. EPA SDWIS / UCMR 5',
    };
  }

  // 3. Soil & EPA Contamination (15%)
  let soilPillar: ReportCardPillar;
  if (inputs.soilIntel?.mobility) {
    const m = inputs.soilIntel.mobility;
    let s = 92;
    const riskPenalty: Record<string, number> = { low: 0, moderate: 10, high: 22, severe: 35 };
    s -= riskPenalty[m.heavyMetalMobility] || 0;
    s -= Math.round((riskPenalty[m.pfasSolventLeachingRisk] || 0) * 0.6);
    if (m.activeRunoffMobilization) s -= 12;
    const epaCount = inputs.soilIntel.epaFacilities?.length || 0;
    s -= Math.min(20, epaCount * 2);
    s = clampScore(s);
    if (m.activeRunoffMobilization) recommendations.push('Active soil runoff mobilization detected: avoid untreated surface runoff near industrial/legacy sites.');
    soilPillar = {
      id: 'soil',
      label: 'Soil & Industrial Proximity',
      weightPct: 15,
      score: s,
      grade: scoreToLetterGrade(s),
      status: statusFromScore(s),
      headline: `${m.soilTextureClass} • ${epaCount} EPA site(s) nearby`,
      details: `Metal mobility: ${m.heavyMetalMobility.toUpperCase()} • PFAS leaching: ${m.pfasSolventLeachingRisk.toUpperCase()}`,
      sourceLabel: 'ISRIC SoilGrids v2.0 + U.S. EPA FRS',
    };
  } else {
    soilPillar = {
      id: 'soil',
      label: 'Soil & Industrial Proximity',
      weightPct: 15,
      score: null,
      grade: 'N/A',
      status: 'unavailable',
      headline: 'Data Unavailable',
      details: 'Soil chemistry and EPA site telemetry unavailable.',
      sourceLabel: 'ISRIC SoilGrids + EPA FRS',
    };
  }

  // 4. Radiation & Space Weather (15%)
  let radPillar: ReportCardPillar;
  const hasRad = Boolean(inputs.radiation?.isLive && inputs.radiation.maxUSvHr !== null && inputs.radiation.maxUSvHr !== undefined);
  const hasKp = typeof inputs.spaceWeatherKp === 'number' && Number.isFinite(inputs.spaceWeatherKp);
  if (hasRad || hasKp) {
    let s = 96;
    const details: string[] = [];
    if (hasRad) {
      const uSv = Number(inputs.radiation!.maxUSvHr);
      if (uSv > 0.5) {
        s -= 35;
        recommendations.push(`Elevated Safecast ambient gamma (${uSv.toFixed(2)} µSv/h): cross-check nearby sensors and EPA RadNet.`);
      } else if (uSv > 0.25) s -= 15;
      details.push(`Peak ambient gamma ${uSv.toFixed(3)} µSv/h (${inputs.radiation!.readings.length} sensors)`);
    }
    if (hasKp) {
      const kp = inputs.spaceWeatherKp!;
      if (kp >= 7) s -= 22;
      else if (kp >= 5) s -= 10;
      details.push(`NOAA SWPC Kp ${kp.toFixed(1)}`);
    }
    s = clampScore(s);
    radPillar = {
      id: 'radiation',
      label: 'Radiation & Space Weather',
      weightPct: 15,
      score: s,
      grade: scoreToLetterGrade(s),
      status: statusFromScore(s),
      headline: hasRad ? `${inputs.radiation!.statusLevel.toUpperCase()} ambient gamma` : `Kp ${inputs.spaceWeatherKp!.toFixed(1)} geomagnetic`,
      details: details.join(' • '),
      sourceLabel: 'Safecast Gamma Network + NOAA SWPC',
    };
  } else {
    radPillar = {
      id: 'radiation',
      label: 'Radiation & Space Weather',
      weightPct: 15,
      score: null,
      grade: 'N/A',
      status: 'unavailable',
      headline: 'Data Unavailable',
      details: 'No live Safecast sensors or NOAA SWPC reading returned.',
      sourceLabel: 'Safecast + NOAA SWPC',
    };
  }

  // 5. Solar & UV Exposure (15%)
  let solarPillar: ReportCardPillar;
  if (inputs.solar?.current) {
    const c = inputs.solar.current;
    let s = 94;
    if (c.uvIndex !== null && c.uvIndex >= 11) s -= 25;
    else if (c.uvIndex !== null && c.uvIndex >= 8) s -= 15;
    else if (c.uvIndex !== null && c.uvIndex >= 6) s -= 8;
    if (c.solarDimmingAlert) s -= 18;
    if (c.aerosolOpticalDepth !== null && c.aerosolOpticalDepth >= 0.45) s -= 10;
    s = clampScore(s);
    if (c.uvIndex !== null && c.uvIndex >= 8) recommendations.push(`Very high UV Index (${c.uvIndex.toFixed(1)}): limit midday bare-skin exposure and protect eyes.`);
    solarPillar = {
      id: 'solar',
      label: 'Solar, UV & Aerosol Column',
      weightPct: 15,
      score: s,
      grade: scoreToLetterGrade(s),
      status: statusFromScore(s),
      headline: `${c.shortwaveWm2} W/m² • UV ${c.uvIndex?.toFixed(1) ?? '—'}`,
      details: `AOD ${c.aerosolOpticalDepth?.toFixed(2) ?? '—'} (${c.aodLabel}) • Contrails: ${c.contrailLevel}`,
      sourceLabel: 'Open-Meteo Radiation + CAMS AOD',
    };
  } else {
    solarPillar = {
      id: 'solar',
      label: 'Solar, UV & Aerosol Column',
      weightPct: 15,
      score: null,
      grade: 'N/A',
      status: 'unavailable',
      headline: 'Data Unavailable',
      details: 'Live solar irradiance and AOD telemetry unavailable.',
      sourceLabel: 'Open-Meteo + CAMS',
    };
  }

  // 6. Hazards & Weather Modification (15%)
  let hazardPillar: ReportCardPillar;
  const hasHaz =
    inputs.weatherMod !== null && inputs.weatherMod !== undefined ||
    typeof inputs.nwsAlertCount === 'number' ||
    typeof inputs.nearbyQuakeCount === 'number';
  if (hasHaz) {
    let s = 96;
    const nws = inputs.nwsAlertCount || 0;
    const eq = inputs.nearbyQuakeCount || 0;
    const wmActive = inputs.weatherMod?.activeNearbyCount || 0;
    s -= Math.min(40, nws * 15);
    s -= Math.min(25, eq * 6);
    s -= Math.min(18, wmActive * 3);
    s = clampScore(s);
    if (nws > 0) recommendations.push(`${nws} active NWS alert(s) in effect — review local emergency instructions.`);
    if (wmActive > 0) recommendations.push(`${wmActive} active NOAA-filed cloud-seeding program(s) operate within ${Math.round((inputs.weatherMod?.radiusKm || 160) * 0.621)} mi.`);
    hazardPillar = {
      id: 'hazards',
      label: 'Hazards & Weather Modification',
      weightPct: 15,
      score: s,
      grade: scoreToLetterGrade(s),
      status: statusFromScore(s),
      headline: `${nws} NWS • ${eq} quakes • ${wmActive} active NOAA seeding`,
      details: inputs.weatherMod?.stateLegislation?.status === 'ban_enacted'
        ? `${inputs.weatherMod.stateLegislation.name}: state weather-mod ban enacted.`
        : `${inputs.weatherMod?.totalNearby ?? 0} historical NOAA filings within ${Math.round((inputs.weatherMod?.radiusKm || 160) * 0.621)} mi.`,
      sourceLabel: 'NOAA NWS + USGS + NOAA 15 U.S.C. § 330 Registry',
    };
  } else {
    hazardPillar = {
      id: 'hazards',
      label: 'Hazards & Weather Modification',
      weightPct: 15,
      score: null,
      grade: 'N/A',
      status: 'unavailable',
      headline: 'Data Unavailable',
      details: 'Hazard and NOAA weather-modification feeds unavailable.',
      sourceLabel: 'NWS + USGS + NOAA',
    };
  }

  const pillars = [airPillar, waterPillar, soilPillar, radPillar, solarPillar, hazardPillar];
  const scored = pillars.filter((p) => p.score !== null);
  let overallScore: number | null = null;
  if (scored.length > 0) {
    const totalWeight = scored.reduce((sum, p) => sum + p.weightPct, 0);
    overallScore = clampScore(
      scored.reduce((sum, p) => sum + (p.score as number) * (p.weightPct / totalWeight), 0)
    );
  }

  const overallStatus: EnvironmentalReportCard['overallStatus'] =
    overallScore === null
      ? 'unavailable'
      : overallScore >= 88
        ? 'excellent'
        : overallScore >= 75
          ? 'good'
          : overallScore >= 60
            ? 'fair'
            : overallScore >= 45
              ? 'poor'
              : 'critical';

  if (recommendations.length === 0 && overallScore !== null && overallScore >= 80) {
    recommendations.push('Overall environmental indicators are favorable. Enable 24/7 SPHINX alerts to stay notified of sudden shifts.');
  }

  return {
    locationLabel: inputs.locationLabel || `${inputs.lat.toFixed(3)}°, ${inputs.lon.toFixed(3)}°`,
    lat: inputs.lat,
    lon: inputs.lon,
    generatedAtIso: new Date().toISOString(),
    overallScore,
    overallGrade: scoreToLetterGrade(overallScore),
    overallStatus,
    coverageCount: scored.length,
    totalPillars: pillars.length,
    pillars,
    recommendations,
    shareUrl: buildReportCardShareUrl(
      { lat: inputs.lat, lon: inputs.lon, label: inputs.locationLabel || '' },
      inputs.hostOrigin || 'https://sentaient.com'
    ),
  };
}
