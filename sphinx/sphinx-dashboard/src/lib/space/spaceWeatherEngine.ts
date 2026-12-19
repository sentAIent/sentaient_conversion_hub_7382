// spaceWeatherEngine.ts
// Space Weather, Solar Storm (CME) & EMP Vulnerability Monitor
// Tracks NOAA SWPC planetary Kp-index, solar flare X-ray flux, coronal mass
// ejections, geomagnetically induced currents (GIC) on power grids, and GNSS/HF degradation.

export type GeomagneticStormLevel = 'G0_NOMINAL' | 'G1_MINOR' | 'G2_MODERATE' | 'G3_STRONG' | 'G4_SEVERE' | 'G5_EXTREME';
export type SolarFlareClass = 'A_CLASS' | 'B_CLASS' | 'C_CLASS' | 'M_CLASS' | 'X_CLASS';

export interface SpaceWeatherTelemetry {
  timestamp: number;
  source: 'noaa_swpc_live' | 'simulated_scenario' | 'fallback_offline';
  observedAtIso: string;
  kpIndex: number; // 0.0 - 9.0
  stormLevel: GeomagneticStormLevel;
  stormTitle: string;
  solarFlux107Sfu: number | null;
  rScale: number;
  rText: string;
  sScale: number;
  sText: string;
  gScale: number;
  gText: string;
  estimatedMufMhz: number;
  hfSummary: string;
  solarFlareClass: SolarFlareClass;
  xrayFluxWattsM2: number;
  solarWindSpeedKmS: number; // nominal ~350-450 km/s, CME > 800 km/s
  auroraVisibilityLatMin: number; // minimum latitude where aurora is visible
  hfBlackoutRisk: 'Nominal' | 'Minor Degrade' | 'Wide HF Absorption' | 'Complete Daylit Blackout';
  gnssDriftMeters: number; // positional error in GPS/GLONASS
  powerGridGicThreat: 'Negligible' | 'Voltage Fluctuations' | 'Substation Transformer Overheating Risk' | 'Widespread System Collapse (Carrington Class)';
  protectiveDirectives: string[];
}

const SCALE_LABELS = ['None', 'Minor', 'Moderate', 'Strong', 'Severe', 'Extreme'];

function formatScaleText(prefix: 'R' | 'S' | 'G', scale: number): string {
  const s = Math.max(0, Math.min(5, Math.round(scale || 0)));
  return `${prefix}${s} (${SCALE_LABELS[s] || 'None'})`;
}

function buildDerivedSpaceWeather(params: {
  kp: number;
  source: SpaceWeatherTelemetry['source'];
  observedAtIso?: string;
  solarFlux107Sfu?: number | null;
  solarWindSpeedKmS?: number | null;
  rScale?: number;
  sScale?: number;
  gScale?: number;
}): SpaceWeatherTelemetry {
  const kp = Math.max(0, Math.min(9, Number(params.kp) || 0));
  const kpRounded = Number(kp.toFixed(1));
  const derivedG = kp >= 9 ? 5 : kp >= 8 ? 4 : kp >= 7 ? 3 : kp >= 6 ? 2 : kp >= 5 ? 1 : 0;
  const gScale = Math.max(derivedG, Math.max(0, Math.min(5, Math.round(params.gScale ?? 0))));
  const rScale = Math.max(0, Math.min(5, Math.round(params.rScale ?? (kp >= 8 ? 3 : kp >= 7 ? 2 : kp >= 5 ? 1 : 0))));
  const sScale = Math.max(0, Math.min(5, Math.round(params.sScale ?? (kp >= 8 ? 2 : 0))));
  const flux =
    typeof params.solarFlux107Sfu === 'number' && Number.isFinite(params.solarFlux107Sfu)
      ? Math.round(params.solarFlux107Sfu)
      : null;

  let level: GeomagneticStormLevel = 'G0_NOMINAL';
  let title = 'G0: Geomagnetic Quiet (Nominal)';
  let solarSpeed =
    typeof params.solarWindSpeedKmS === 'number' && Number.isFinite(params.solarWindSpeedKmS)
      ? Math.round(params.solarWindSpeedKmS)
      : 410;
  let auroraMinLat = Math.max(25, Math.min(67, Math.round(67 - kp * 4.5)));
  let hfRisk: SpaceWeatherTelemetry['hfBlackoutRisk'] = 'Nominal';
  let gnssDrift = Number((0.6 + kp * 0.45).toFixed(1));
  let gicThreat: SpaceWeatherTelemetry['powerGridGicThreat'] = 'Negligible';
  let directives: string[] = [
    'Normal satellite GPS positioning and HF radio propagation.',
    'Electrical grid telemetry operates within standard thermal thresholds.',
    'Backcountry navigation using electronic GPS compass is highly reliable.',
  ];

  if (kp >= 9.0 || gScale >= 5) {
    level = 'G5_EXTREME';
    title = 'G5: Extreme Geomagnetic Superstorm (Carrington Class)';
    if (!params.solarWindSpeedKmS) solarSpeed = 980;
    auroraMinLat = 25;
    hfRisk = 'Complete Daylit Blackout';
    gnssDrift = 18.5;
    gicThreat = 'Widespread System Collapse (Carrington Class)';
    directives = [
      'DISCONNECT delicate radio transceivers and sensitive microelectronics from long wire antennas.',
      'Anticipate high-voltage electrical grid transformer tripping and rolling regional blackouts.',
      'GPS positional fixes may drift up to 20 meters; rely on analog topographic map and magnetic lensatic compass.',
      'HF radio communications (3-30 MHz) may be completely absorbed on the sunlit hemisphere.',
    ];
  } else if (kp >= 8.0 || gScale === 4) {
    level = 'G4_SEVERE';
    title = 'G4: Severe Geomagnetic Storm';
    if (!params.solarWindSpeedKmS) solarSpeed = 820;
    auroraMinLat = 35;
    hfRisk = 'Wide HF Absorption';
    gnssDrift = 11.4;
    gicThreat = 'Substation Transformer Overheating Risk';
    directives = [
      'Possible widespread voltage control problems and false protective relay trips on power grids.',
      'Multi-hour HF blackout and degraded low-frequency satellite locks likely.',
      'Aurora potentially visible down to mid-latitude US states.',
    ];
  } else if (kp >= 7.0 || gScale === 3) {
    level = 'G3_STRONG';
    title = 'G3: Strong Geomagnetic Storm';
    if (!params.solarWindSpeedKmS) solarSpeed = 680;
    auroraMinLat = 45;
    hfRisk = 'Wide HF Absorption';
    gnssDrift = 6.2;
    gicThreat = 'Substation Transformer Overheating Risk';
    directives = [
      'Power grid protective relays may experience false alarms and voltage irregularities.',
      'Intermittent satellite navigation lock loss; expect multipath errors under dense tree canopy.',
      'Low-frequency radio navigation (NDBs) and HF trans-continental communication degraded.',
    ];
  } else if (kp >= 6.0 || gScale === 2) {
    level = 'G2_MODERATE';
    title = 'G2: Moderate Geomagnetic Storm';
    if (!params.solarWindSpeedKmS) solarSpeed = 590;
    auroraMinLat = 50;
    hfRisk = 'Minor Degrade';
    gnssDrift = 3.8;
    gicThreat = 'Voltage Fluctuations';
    directives = [
      'High-latitude power systems may experience voltage alarms; transformer heating possible on long storms.',
      'HF radio fading at higher latitudes; verify NVIS and backup VHF frequencies.',
      'Aurora visible across northern US border tiers under dark skies.',
    ];
  } else if (kp >= 5.0 || gScale === 1) {
    level = 'G1_MINOR';
    title = 'G1: Minor Geomagnetic Storm';
    if (!params.solarWindSpeedKmS) solarSpeed = 520;
    auroraMinLat = 55;
    hfRisk = 'Minor Degrade';
    gnssDrift = 2.4;
    gicThreat = 'Voltage Fluctuations';
    directives = [
      'Weak power grid fluctuations may occur in high-latitude regions.',
      'Minor degradation of HF radio signal-to-noise ratio.',
      'Aurora may be visible across northern tier states.',
    ];
  }

  if (rScale >= 3 && hfRisk === 'Nominal') hfRisk = 'Wide HF Absorption';
  else if (rScale >= 1 && hfRisk === 'Nominal') hfRisk = 'Minor Degrade';

  const baseFlux = flux ?? 150;
  const estimatedMufMhz = Number(Math.max(12, Math.min(42, 14 + (baseFlux - 70) * 0.11 - gScale * 1.8)).toFixed(1));
  const hfSummary =
    rScale >= 3
      ? `R${rScale} daylit HF absorption alert across 3–30 MHz. MUF depressed near ~${estimatedMufMhz} MHz.`
      : gScale >= 2
        ? `G${gScale} storm increasing high-latitude auroral absorption; estimated MUF ~${estimatedMufMhz} MHz.`
        : `Ionospheric D-region absorption nominal (R${rScale}/G${gScale}). Estimated MUF ~${estimatedMufMhz} MHz${flux !== null ? ` at ${flux} sfu` : ''}.`;

  const flareClass: SolarFlareClass =
    rScale >= 4 ? 'X_CLASS' : rScale >= 2 || kp >= 7 ? 'M_CLASS' : flux && flux >= 130 ? 'C_CLASS' : 'B_CLASS';

  return {
    timestamp: Date.now(),
    source: params.source,
    observedAtIso: params.observedAtIso || new Date().toISOString(),
    kpIndex: kpRounded,
    stormLevel: level,
    stormTitle: title,
    solarFlux107Sfu: flux,
    rScale,
    rText: formatScaleText('R', rScale),
    sScale,
    sText: formatScaleText('S', sScale),
    gScale,
    gText: formatScaleText('G', gScale),
    estimatedMufMhz,
    hfSummary,
    solarFlareClass: flareClass,
    xrayFluxWattsM2: rScale >= 4 ? 1.4e-4 : kp >= 7 ? 4.2e-5 : 1.8e-6,
    solarWindSpeedKmS: solarSpeed,
    auroraVisibilityLatMin: auroraMinLat,
    hfBlackoutRisk: hfRisk,
    gnssDriftMeters: gnssDrift,
    powerGridGicThreat: gicThreat,
    protectiveDirectives: directives,
  };
}

export class SpaceWeatherEngine {
  private static cachedLive: SpaceWeatherTelemetry | null = null;
  private static cachedAtMs = 0;

  public static getCurrentTelemetry(overrideKp?: number): SpaceWeatherTelemetry {
    const kp = overrideKp != null ? overrideKp : 2.0;
    return buildDerivedSpaceWeather({
      kp,
      source: overrideKp != null ? 'simulated_scenario' : 'fallback_offline',
    });
  }

  public static parseLiveNoaaSwpcPayload(
    kpRows: any,
    scalesJson?: any,
    fluxJson?: any,
    windJson?: any
  ): SpaceWeatherTelemetry | null {
    let latestKp: number | null = null;
    let latestTime = '';
    if (Array.isArray(kpRows) && kpRows.length > 1) {
      for (let i = kpRows.length - 1; i >= 1; i--) {
        const row = kpRows[i];
        if (!row) continue;
        const rawKp = Array.isArray(row) ? Number(row[1]) : Number(row.kp_index ?? row.Kp);
        if (Number.isFinite(rawKp)) {
          latestKp = rawKp;
          latestTime = Array.isArray(row) ? String(row[0] || '') : String(row.time_tag || '');
          break;
        }
      }
    }
    if (latestKp === null) return null;

    const currentScale = scalesJson?.['0'] || scalesJson?.[0] || null;
    const gScale = Number(currentScale?.G?.Scale ?? 0) || 0;
    const rScale = Number(currentScale?.R?.Scale ?? 0) || 0;
    const sScale = Number(currentScale?.S?.Scale ?? 0) || 0;

    const rawFlux = Number(fluxJson?.Flux ?? fluxJson?.flux ?? fluxJson?.adjusted_flux);
    const solarFlux107Sfu = Number.isFinite(rawFlux) && rawFlux > 0 ? rawFlux : null;

    const rawWind = Number(windJson?.WindSpeed ?? windJson?.wind_speed);
    const solarWindSpeedKmS = Number.isFinite(rawWind) && rawWind > 0 ? rawWind : null;

    return buildDerivedSpaceWeather({
      kp: latestKp,
      source: 'noaa_swpc_live',
      observedAtIso: latestTime ? `${latestTime.replace(' ', 'T')}Z` : new Date().toISOString(),
      solarFlux107Sfu,
      solarWindSpeedKmS,
      rScale,
      sScale,
      gScale,
    });
  }

  public static async fetchLiveTelemetry(forceRefresh = false): Promise<SpaceWeatherTelemetry> {
    const now = Date.now();
    if (!forceRefresh && this.cachedLive && now - this.cachedAtMs < 5 * 60_000) {
      return this.cachedLive;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return this.cachedLive || this.getCurrentTelemetry();
    }

    try {
      const [kpRows, scalesJson, fluxJson, windJson] = await Promise.all([
        fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', {
          signal: AbortSignal.timeout(5000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch('https://services.swpc.noaa.gov/products/noaa-scales.json', {
          signal: AbortSignal.timeout(5000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch('https://services.swpc.noaa.gov/products/summary/10cm-flux.json', {
          signal: AbortSignal.timeout(5000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch('https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json', {
          signal: AbortSignal.timeout(5000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      const parsed = this.parseLiveNoaaSwpcPayload(kpRows, scalesJson, fluxJson, windJson);
      if (parsed) {
        this.cachedLive = parsed;
        this.cachedAtMs = now;
        return parsed;
      }
    } catch {}

    return this.cachedLive || this.getCurrentTelemetry();
  }
}
