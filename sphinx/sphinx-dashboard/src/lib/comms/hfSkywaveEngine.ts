/**
 * Tactical High-Frequency (HF) Skywave & NVIS Ionospheric Propagation Predictor
 * SPHINX Tactical OS - Beyond-Line-of-Sight (BLOS) Communications Subsystem
 *
 * Implements ionospheric critical frequency (foF2), Maximum Usable Frequency (MUF),
 * Optimum Working Frequency (OWF), and skip-zone geometry for tactical HF and NVIS links.
 */

export type HfBand = '80M_3_5MHZ' | '60M_5_3MHZ' | '40M_7_1MHZ' | '20M_14_1MHZ';
export type SolarCondition = 'QUIET' | 'MODERATE' | 'DISTURBED_STORM';
export type AntennaType = 'NVIS_DIPOLE' | 'INVERTED_VEE' | 'VERTICAL_WHIP';

export interface HfBandConfig {
  id: HfBand;
  name: string;
  freqMhz: number;
  wavelengthM: number;
  tacticalRole: string;
  typicalTakeoffDeg: number;
}

export const HF_BAND_CONFIGS: Record<HfBand, HfBandConfig> = {
  '80M_3_5MHZ': {
    id: '80M_3_5MHZ',
    name: '80 Meters (3.5 MHz)',
    freqMhz: 3.5,
    wavelengthM: 80,
    tacticalRole: 'Nighttime NVIS / Deep Mountain Valleys',
    typicalTakeoffDeg: 85
  },
  '60M_5_3MHZ': {
    id: '60M_5_3MHZ',
    name: '60 Meters (5.3 MHz)',
    freqMhz: 5.35,
    wavelengthM: 60,
    tacticalRole: 'Tactical Interop / Day-Night Transition',
    typicalTakeoffDeg: 80
  },
  '40M_7_1MHZ': {
    id: '40M_7_1MHZ',
    name: '40 Meters (7.1 MHz)',
    freqMhz: 7.1,
    wavelengthM: 40,
    tacticalRole: 'Daytime Regional NVIS / 0-400km Standoff',
    typicalTakeoffDeg: 75
  },
  '20M_14_1MHZ': {
    id: '20M_14_1MHZ',
    name: '20 Meters (14.1 MHz)',
    freqMhz: 14.15,
    wavelengthM: 20,
    tacticalRole: 'Continental / Intercontinental BLOS Skywave',
    typicalTakeoffDeg: 25
  }
};

export interface HfPropagationResult {
  band: HfBandConfig;
  solarCondition: SolarCondition;
  antenna: AntennaType;
  txPowerWatts: number;
  foF2Mhz: number;
  mufMhz: number;
  owfMhz: number;
  lufMhz: number;
  groundWaveRadiusKm: number;
  skipZoneInnerKm: number;
  skipZoneOuterKm: number;
  nvisReliabilityPct: number;
  snrEstimateDb: number;
  linkStatus: 'EXCELLENT_NVIS' | 'MARGINAL_SKIP' | 'BLIND_ZONE' | 'ABSORPTION_FAIL';
}

export class HfSkywaveEngineClass {
  public calculatePropagation(params: {
    bandId: HfBand;
    solarCondition: SolarCondition;
    antenna: AntennaType;
    txPowerWatts: number;
  }): HfPropagationResult {
    const band = HF_BAND_CONFIGS[params.bandId];

    // Solar weather parameters
    const solarParams = {
      QUIET: { sfi: 75, kp: 1, baseFoF2: 4.8 },
      MODERATE: { sfi: 125, kp: 3, baseFoF2: 7.2 },
      DISTURBED_STORM: { sfi: 210, kp: 6, baseFoF2: 9.8 }
    }[params.solarCondition];

    const foF2 = solarParams.baseFoF2;

    // Antenna takeoff elevation angle (degrees)
    const takeoffAngle = {
      NVIS_DIPOLE: 85, // Direct vertical incidence
      INVERTED_VEE: 60, // Moderate elevation
      VERTICAL_WHIP: 20  // Low angle, high skip
    }[params.antenna];

    // Secant law for oblique incidence: MUF = foF2 * sec(incident angle)
    // Incident angle approx 90 - takeoffAngle/2
    const incidentRad = ((90 - takeoffAngle / 2) * Math.PI) / 180;
    const secPhi = 1 / Math.max(0.2, Math.cos(incidentRad));
    const muf = Math.round(foF2 * secPhi * 10) / 10;
    const owf = Math.round(muf * 0.85 * 10) / 10;
    const luf = Math.round((2.0 + solarParams.kp * 0.3) * 10) / 10;

    // Ground wave coverage (heavily attenuated by ground conductivity)
    const groundWaveKm = Math.round((35 * Math.sqrt(params.txPowerWatts / 20)) / Math.sqrt(band.freqMhz / 5));

    // Skip zone calculation
    let skipInnerKm = groundWaveKm;
    let skipOuterKm = groundWaveKm;

    if (params.antenna === 'VERTICAL_WHIP' || band.freqMhz > owf) {
      // Large skip zone (dead band where neither ground wave nor skywave reaches)
      skipOuterKm = Math.round(groundWaveKm + 250 * (band.freqMhz / Math.max(1, owf)));
    } else {
      // NVIS mode: Virtually zero skip zone, immediate 0-400km umbrella
      skipOuterKm = groundWaveKm + 20;
    }

    // Link evaluation
    let linkStatus: HfPropagationResult['linkStatus'] = 'EXCELLENT_NVIS';
    let reliability = 95;

    if (band.freqMhz < luf) {
      linkStatus = 'ABSORPTION_FAIL';
      reliability = 25;
    } else if (band.freqMhz > muf) {
      linkStatus = 'BLIND_ZONE';
      reliability = 15;
    } else if (band.freqMhz > owf) {
      linkStatus = 'MARGINAL_SKIP';
      reliability = 65;
    } else if (params.antenna === 'NVIS_DIPOLE') {
      linkStatus = 'EXCELLENT_NVIS';
      reliability = 98;
    }

    // Power adjustment on SNR
    const snr = Math.round(18 + 10 * Math.log10(params.txPowerWatts / 10) - (band.freqMhz < luf ? 20 : 0));

    return {
      band,
      solarCondition: params.solarCondition,
      antenna: params.antenna,
      txPowerWatts: params.txPowerWatts,
      foF2Mhz: foF2,
      mufMhz: muf,
      owfMhz: owf,
      lufMhz: luf,
      groundWaveRadiusKm: groundWaveKm,
      skipZoneInnerKm: skipInnerKm,
      skipZoneOuterKm: skipOuterKm,
      nvisReliabilityPct: reliability,
      snrEstimateDb: snr,
      linkStatus
    };
  }

  public getPropagationGeoJSON(origin: [number, number], result: HfPropagationResult): GeoJSON.FeatureCollection {
    const [lon, lat] = origin;
    const kmToDegLat = 1 / 111.0;
    const kmToDegLon = 1 / (111.0 * Math.cos((lat * Math.PI) / 180));

    const generateCircle = (radiusKm: number, steps = 32): [number, number][] => {
      const coords: [number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const rad = (i * 2 * Math.PI) / steps;
        coords.push([
          lon + radiusKm * Math.sin(rad) * kmToDegLon,
          lat + radiusKm * Math.cos(rad) * kmToDegLat
        ]);
      }
      return coords;
    };

    const features: GeoJSON.Feature[] = [];

    // 1. Skywave 1-Hop Footprint (300-800km)
    const skywaveRadiusKm = result.skipZoneOuterKm + 450;
    features.push({
      type: 'Feature',
      properties: {
        type: 'SKYWAVE_FOOTPRINT',
        color: '#3b82f6',
        label: `1-Hop Skywave Footprint (${skywaveRadiusKm} km)`
      },
      geometry: {
        type: 'Polygon',
        coordinates: [generateCircle(skywaveRadiusKm)]
      }
    });

    // 2. Skip Zone Dead Band Ring (if significant)
    if (result.skipZoneOuterKm > result.skipZoneInnerKm + 30) {
      features.push({
        type: 'Feature',
        properties: {
          type: 'SKIP_ZONE_DEADBAND',
          color: '#f97316',
          label: `Skip Zone Dead Band (${result.skipZoneInnerKm}-${result.skipZoneOuterKm} km)`
        },
        geometry: {
          type: 'Polygon',
          coordinates: [generateCircle(result.skipZoneOuterKm)]
        }
      });
    }

    // 3. Ground-Wave Direct Coverage Circle
    features.push({
      type: 'Feature',
      properties: {
        type: 'GROUND_WAVE',
        color: '#10b981',
        label: `Ground-Wave Line of Sight (${result.groundWaveRadiusKm} km)`
      },
      geometry: {
        type: 'Polygon',
        coordinates: [generateCircle(result.groundWaveRadiusKm)]
      }
    });

    // 4. Transmitter Base Point
    features.push({
      type: 'Feature',
      properties: {
        type: 'HF_TX_STATION',
        color: '#60a5fa',
        label: `HF TX NODE: ${result.band.name} (${result.txPowerWatts}W ${result.antenna})`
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

export const hfSkywaveEngine = new HfSkywaveEngineClass();
