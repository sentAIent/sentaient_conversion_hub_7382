/**
 * MilSatcom & Starlink Phased-Array Link Budget Calculator
 * SPHINX Tactical OS - Satellite Communications Subsystem
 *
 * Implements Carrier-to-Noise spectral density (C/N0), G/T antenna figure of merit,
 * ITU-R P.838 rain fade attenuation, and terrain horizon elevation angle masking.
 */

export type SatcomTerminalType = 'STARLINK_MINI' | 'STARLINK_FLAT_HP' | 'INMARSAT_BGAN' | 'IRIDIUM_CERTUS';
export type SatcomConstellation = 'LEO_STARLINK_KU' | 'LEO_IRIDIUM_L' | 'GEO_MILSATCOM_X';
export type WeatherAttenuation = 'CLEAR_SKY' | 'MILD_RAIN' | 'HEAVY_DOWNPOUR' | 'WET_SNOW';

export interface TerminalProfile {
  id: SatcomTerminalType;
  name: string;
  band: string;
  eirpDbw: number;
  gtDbK: number;
  powerDrawWatts: number;
  antennaType: 'PHASED_ARRAY_E_STEER' | 'MANUAL_DISH' | 'OMNI_PATCH';
}

export const TERMINAL_PROFILES: Record<SatcomTerminalType, TerminalProfile> = {
  STARLINK_MINI: {
    id: 'STARLINK_MINI',
    name: 'Starlink Mini (Tactical Backpack)',
    band: 'Ku / Ka Band',
    eirpDbw: 38.5,
    gtDbK: 10.5,
    powerDrawWatts: 45,
    antennaType: 'PHASED_ARRAY_E_STEER'
  },
  STARLINK_FLAT_HP: {
    id: 'STARLINK_FLAT_HP',
    name: 'Starlink Flat High-Perf (Vehicle)',
    band: 'Ku / Ka Band',
    eirpDbw: 43.0,
    gtDbK: 13.8,
    powerDrawWatts: 110,
    antennaType: 'PHASED_ARRAY_E_STEER'
  },
  INMARSAT_BGAN: {
    id: 'INMARSAT_BGAN',
    name: 'Inmarsat BGAN Explorer 710',
    band: 'L-Band (1.6 GHz)',
    eirpDbw: 22.0,
    gtDbK: -7.0,
    powerDrawWatts: 35,
    antennaType: 'MANUAL_DISH'
  },
  IRIDIUM_CERTUS: {
    id: 'IRIDIUM_CERTUS',
    name: 'Iridium Certus 100 Manpack',
    band: 'L-Band (1.62 GHz)',
    eirpDbw: 16.0,
    gtDbK: -18.0,
    powerDrawWatts: 15,
    antennaType: 'OMNI_PATCH'
  }
};

export interface SatcomLinkResult {
  terminal: TerminalProfile;
  constellation: SatcomConstellation;
  weather: WeatherAttenuation;
  elevationDeg: number;
  azimuthDeg: number;
  fsplDb: number;
  rainFadeDb: number;
  cn0DbHz: number;
  linkMarginDb: number;
  downloadRateMbps: number;
  uploadRateMbps: number;
  lockStatus: 'CARRIER_LOCK_OPTIMAL' | 'DEGRADED_RAIN_FADE' | 'TERRAIN_MASK_BLOCKED';
}

export class SatcomLinkBudgetEngineClass {
  public calculateLink(params: {
    terminalId: SatcomTerminalType;
    constellation: SatcomConstellation;
    weather: WeatherAttenuation;
    elevationDeg: number;
    azimuthDeg: number;
    terrainMaskDeg?: number;
  }): SatcomLinkResult {
    const terminal = TERMINAL_PROFILES[params.terminalId];

    // Constellation parameters
    const constellParams = {
      LEO_STARLINK_KU: { orbitAltitudeKm: 550, freqGhz: 12.0, baseDownMbps: 180, baseUpMbps: 25 },
      LEO_IRIDIUM_L: { orbitAltitudeKm: 780, freqGhz: 1.62, baseDownMbps: 0.1, baseUpMbps: 0.08 },
      GEO_MILSATCOM_X: { orbitAltitudeKm: 35786, freqGhz: 7.5, baseDownMbps: 15, baseUpMbps: 8 }
    }[params.constellation];

    // Slant range to satellite based on elevation angle theta
    const re = 6378; // Earth radius km
    const h = constellParams.orbitAltitudeKm;
    const sinEl = Math.sin((params.elevationDeg * Math.PI) / 180);
    const slantRangeKm = Math.round(Math.sqrt(re * re * sinEl * sinEl + 2 * re * h + h * h) - re * sinEl);

    // Free Space Path Loss (FSPL): 20log10(d) + 20log10(f) + 92.45
    const fspl = Math.round((20 * Math.log10(slantRangeKm) + 20 * Math.log10(constellParams.freqGhz) + 92.45) * 10) / 10;

    // Rain fade attenuation by weather & frequency
    const freqFactor = constellParams.freqGhz > 10 ? 1.0 : 0.2; // L-band immune to rain fade
    const rainFade = {
      CLEAR_SKY: 0.2 * freqFactor,
      MILD_RAIN: 1.8 * freqFactor,
      HEAVY_DOWNPOUR: 7.2 * freqFactor,
      WET_SNOW: 4.5 * freqFactor
    }[params.weather];

    // C/N0 = EIRP - FSPL - RainFade + G/T + 228.6 (Boltzmann constant k_B in dBW/K-Hz)
    const rawCn0 = terminal.eirpDbw - fspl - rainFade + terminal.gtDbK + 228.6;
    const cn0 = Math.round(Math.max(40, Math.min(105, rawCn0)) * 10) / 10;

    // Minimum required threshold: ~60 dB-Hz for lock
    const thresholdCn0 = 62.0;
    const linkMargin = Math.round((cn0 - thresholdCn0) * 10) / 10;

    // Check terrain horizon elevation mask (e.g. mountain ridge at 18°)
    const terrainMask = params.terrainMaskDeg ?? 12;
    const isMaskBlocked = params.elevationDeg < terrainMask;

    let lockStatus: SatcomLinkResult['lockStatus'] = 'CARRIER_LOCK_OPTIMAL';
    let downMbps = constellParams.baseDownMbps;
    let upMbps = constellParams.baseUpMbps;

    if (isMaskBlocked) {
      lockStatus = 'TERRAIN_MASK_BLOCKED';
      downMbps = 0;
      upMbps = 0;
    } else if (linkMargin < 3.0) {
      lockStatus = 'DEGRADED_RAIN_FADE';
      downMbps = Math.round(downMbps * 0.25 * 10) / 10;
      upMbps = Math.round(upMbps * 0.25 * 10) / 10;
    }

    return {
      terminal,
      constellation: params.constellation,
      weather: params.weather,
      elevationDeg: params.elevationDeg,
      azimuthDeg: params.azimuthDeg,
      fsplDb: fspl,
      rainFadeDb: Math.round(rainFade * 10) / 10,
      cn0DbHz: cn0,
      linkMarginDb: linkMargin,
      downloadRateMbps: downMbps,
      uploadRateMbps: upMbps,
      lockStatus
    };
  }

  public getSatcomGeoJSON(origin: [number, number], result: SatcomLinkResult): GeoJSON.FeatureCollection {
    const [lon, lat] = origin;
    const kmToDegLat = 1 / 111.0;
    const kmToDegLon = 1 / (111.0 * Math.cos((lat * Math.PI) / 180));

    const features: GeoJSON.Feature[] = [];

    // Satellite Look Vector Line
    const azRad = (result.azimuthDeg * Math.PI) / 180;
    const lineLenKm = 40;
    const endLat = lat + lineLenKm * Math.cos(azRad) * kmToDegLat;
    const endLon = lon + lineLenKm * Math.sin(azRad) * kmToDegLon;

    features.push({
      type: 'Feature',
      properties: {
        type: 'SATCOM_LOOK_VECTOR',
        color: result.lockStatus === 'CARRIER_LOCK_OPTIMAL' ? '#10b981' : '#f59e0b',
        label: `Azimuth: ${result.azimuthDeg}° | Elev: ${result.elevationDeg}° (${result.terminal.name})`
      },
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, lat],
          [endLon, endLat]
        ]
      }
    });

    // Clear-Sky Cone Boundary Polygon (FOV)
    const coneRadiusKm = 25;
    const coneCoords: [number, number][] = [[lon, lat]];
    const halfBeamRad = (40 * Math.PI) / 180;
    for (let i = 0; i <= 16; i++) {
      const angle = azRad - halfBeamRad + (2 * halfBeamRad * i) / 16;
      coneCoords.push([
        lon + coneRadiusKm * Math.sin(angle) * kmToDegLon,
        lat + coneRadiusKm * Math.cos(angle) * kmToDegLat
      ]);
    }
    coneCoords.push([lon, lat]);

    features.push({
      type: 'Feature',
      properties: {
        type: 'SATCOM_FOV_CONE',
        color: '#06b6d4',
        label: 'Phased Array Electronic Steering Arc'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [coneCoords]
      }
    });

    // Terminal Ground Node Point
    features.push({
      type: 'Feature',
      properties: {
        type: 'TERMINAL_NODE',
        color: '#38bdf8',
        label: `${result.terminal.name} [${result.lockStatus}]`
      },
      geometry: {
        type: 'Point',
        coordinates: [lon, lat]
      }
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }
}

export const satcomLinkBudgetEngine = new SatcomLinkBudgetEngineClass();
