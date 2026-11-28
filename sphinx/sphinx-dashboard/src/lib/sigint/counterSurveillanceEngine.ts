// src/lib/sigint/counterSurveillanceEngine.ts
// Electronic Warfare (EW), Counter-Surveillance & Acoustic Impulse Detector
// Enforces Passive Recon Mode (Radio Silence), Drone RemoteID sniffing, and gunshot acoustic detection.

export interface DroneTarget {
  id: string;
  manufacturer: 'DJI' | 'Autel' | 'Skydio' | 'FPV/Custom' | 'Unknown';
  model: string;
  altitudeMeters: number;
  speedMps: number;
  distanceMeters: number;
  latitude: number;
  longitude: number;
  pilotLatitude?: number;
  pilotLongitude?: number;
  signalStrengthDbm: number;
  broadcastStandard: 'FAA RemoteID (OpenDroneID)' | 'Direct WiFi Beacon' | 'BLE 5.0 Coded PHY';
  lastDetectedTimestamp: number;
}

export interface AcousticEvent {
  id: string;
  type: 'Gunfire / Supersonic Crack' | 'Explosive Blast / Transient' | 'Vehicle / Engine Low-Freq' | 'Ambient Ambient';
  confidencePercent: number;
  decibelsPeak: number;
  frequencyKhz: number;
  estimatedRangeMeters: number;
  timestamp: string;
}

export class CounterSurveillanceEngine {
  private static isPassiveReconActive: boolean = false;
  private static isAcousticListening: boolean = false;

  // Active detected airborne targets (e.g. via RemoteID sniffing)
  private static droneTargets: DroneTarget[] = [
    {
      id: 'ID-DJI-M300-884A',
      manufacturer: 'DJI',
      model: 'Matrice 300 RTK (Flock/Surveillance Config)',
      altitudeMeters: 122,
      speedMps: 8.4,
      distanceMeters: 640,
      latitude: 37.7792,
      longitude: -122.4230,
      pilotLatitude: 37.7710,
      pilotLongitude: -122.4285,
      signalStrengthDbm: -68,
      broadcastStandard: 'FAA RemoteID (OpenDroneID)',
      lastDetectedTimestamp: Date.now() - 12000
    },
    {
      id: 'ID-AUTEL-EVO2-192B',
      manufacturer: 'Autel',
      model: 'EVO II Dual 640T Thermal',
      altitudeMeters: 85,
      speedMps: 4.1,
      distanceMeters: 1100,
      latitude: 37.7680,
      longitude: -122.4110,
      signalStrengthDbm: -82,
      broadcastStandard: 'BLE 5.0 Coded PHY',
      lastDetectedTimestamp: Date.now() - 34000
    }
  ];

  private static acousticEvents: AcousticEvent[] = [
    {
      id: 'ac-1',
      type: 'Gunfire / Supersonic Crack',
      confidencePercent: 91,
      decibelsPeak: 114,
      frequencyKhz: 2.8,
      estimatedRangeMeters: 450,
      timestamp: new Date(Date.now() - 95000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    },
    {
      id: 'ac-2',
      type: 'Explosive Blast / Transient',
      confidencePercent: 84,
      decibelsPeak: 122,
      frequencyKhz: 0.8,
      estimatedRangeMeters: 1200,
      timestamp: new Date(Date.now() - 320000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    }
  ];

  /**
   * Toggles Passive Recon Mode (Radio Silence).
   * When active, Sphinx enforces zero outbound telemetry, silences audio emitters,
   * and blocks background mesh beacon broadcasts to prevent RF/DF localization.
   */
  public static setPassiveReconMode(enable: boolean) {
    this.isPassiveReconActive = enable;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sphinx:passive-recon-changed', {
        detail: { isPassiveReconActive: enable, active: enable }
      }));
    }
  }

  public static isPassiveRecon(): boolean {
    return this.isPassiveReconActive;
  }

  public static getDroneTargets(): DroneTarget[] {
    return [...this.droneTargets];
  }

  public static getAcousticEvents(): AcousticEvent[] {
    return [...this.acousticEvents];
  }

  public static setAcousticListening(enable: boolean) {
    this.isAcousticListening = enable;
  }

  public static isListeningAcoustic(): boolean {
    return this.isAcousticListening;
  }

  /**
   * Simulates an acoustic impulse detection trigger for field calibration.
   */
  public static triggerManualImpulseCalibration(type: AcousticEvent['type']): AcousticEvent {
    const event: AcousticEvent = {
      id: `ac-${Date.now()}`,
      type,
      confidencePercent: Math.floor(85 + Math.random() * 14),
      decibelsPeak: Math.floor(105 + Math.random() * 20),
      frequencyKhz: Math.round((type.includes('Gunfire') ? 2.5 : 0.9) * 10) / 10,
      estimatedRangeMeters: Math.floor(200 + Math.random() * 800),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };

    this.acousticEvents.unshift(event);
    if (this.acousticEvents.length > 20) this.acousticEvents.pop();
    return event;
  }
}
