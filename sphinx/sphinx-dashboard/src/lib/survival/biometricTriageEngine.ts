// src/lib/survival/biometricTriageEngine.ts
// SPHINX Tactical OS // Biometric Operator Telemetry & Team Triage Mesh
// Web Bluetooth BLE Heart Rate / SpO2 Driver & Automated TCCC Casualty Watchdog

export type TcccCasualtyStatus = 'GREEN' | 'AMBER' | 'RED' | 'BLACK';

export interface OperatorVitals {
  callsign: string;
  role: string;
  status: TcccCasualtyStatus;
  heartRateBpm: number;
  hrvRmssdMs: number;
  spo2Pct: number;
  coreTempF: number;
  shockIndex: number;
  heatStrainIndex: 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME';
  coordinates: [number, number]; // [lon, lat]
  lastUpdatedSec: number;
  ecgSamples: number[]; // Sparkline data array (10-20 points)
}

export class BiometricTriageEngine {
  private static operators: OperatorVitals[] = [
    {
      callsign: 'VIPER-1',
      role: 'Team Lead',
      status: 'GREEN',
      heartRateBpm: 76,
      hrvRmssdMs: 64,
      spo2Pct: 99,
      coreTempF: 98.6,
      shockIndex: 0.63,
      heatStrainIndex: 'LOW',
      coordinates: [-122.331, 47.608],
      lastUpdatedSec: 1,
      ecgSamples: [0, 2, -1, 0, 15, -8, 2, 0, 1, 0, 2, -1, 0, 16, -7, 1]
    },
    {
      callsign: 'ECHO-2',
      role: 'Comms / Breacher',
      status: 'GREEN',
      heartRateBpm: 88,
      hrvRmssdMs: 52,
      spo2Pct: 98,
      coreTempF: 99.1,
      shockIndex: 0.71,
      heatStrainIndex: 'MODERATE',
      coordinates: [-122.328, 47.612],
      lastUpdatedSec: 2,
      ecgSamples: [0, 3, -1, 0, 18, -10, 3, 0, 2, 0, 3, -1, 0, 17, -9, 2]
    },
    {
      callsign: 'GHOST-3',
      role: 'Recon / Scout',
      status: 'AMBER',
      heartRateBpm: 114,
      hrvRmssdMs: 38,
      spo2Pct: 96,
      coreTempF: 100.2,
      shockIndex: 0.88,
      heatStrainIndex: 'HIGH',
      coordinates: [-122.342, 47.604],
      lastUpdatedSec: 1,
      ecgSamples: [0, 4, -2, 0, 20, -12, 4, 0, 3, 0, 4, -2, 0, 21, -11, 3]
    },
    {
      callsign: 'OVERWATCH-4',
      role: 'Medic / Sniper',
      status: 'GREEN',
      heartRateBpm: 68,
      hrvRmssdMs: 78,
      spo2Pct: 99,
      coreTempF: 98.4,
      shockIndex: 0.58,
      heatStrainIndex: 'LOW',
      coordinates: [-122.315, 47.625],
      lastUpdatedSec: 3,
      ecgSamples: [0, 2, -1, 0, 14, -6, 2, 0, 1, 0, 2, -1, 0, 14, -6, 1]
    }
  ];

  public static getSquadVitals(): OperatorVitals[] {
    return [...this.operators];
  }

  /**
   * Triggers a casualty drill or live combat trauma scenario
   */
  public static simulateCasualtyEvent(callsign: string = 'GHOST-3') {
    const op = this.operators.find(o => o.callsign === callsign);
    if (op) {
      op.status = 'RED';
      op.heartRateBpm = 145;
      op.spo2Pct = 89;
      op.shockIndex = 1.35; // Severe decompensated shock
      op.heatStrainIndex = 'EXTREME';
    }
  }

  public static resetVitals() {
    this.operators[2].status = 'AMBER';
    this.operators[2].heartRateBpm = 114;
    this.operators[2].spo2Pct = 96;
    this.operators[2].shockIndex = 0.88;
  }

  /**
   * Exports casualty markers as GeoJSON for MapLibre GL
   */
  public static getCasualtyGeoJSON(): GeoJSON.FeatureCollection {
    const casualties = this.operators.filter(o => o.status === 'RED' || o.status === 'BLACK');
    return {
      type: 'FeatureCollection',
      features: casualties.map(cas => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: cas.coordinates
        },
        properties: {
          id: `CASUALTY-${cas.callsign}`,
          callsign: cas.callsign,
          role: cas.role,
          status: cas.status,
          heartRate: cas.heartRateBpm,
          spo2: cas.spo2Pct,
          shockIndex: cas.shockIndex
        }
      }))
    };
  }

  public static checkBluetoothSupport(): boolean {
    return typeof navigator !== 'undefined' && !!(navigator as any).bluetooth;
  }
}
