/**
 * SPHINX Tactical OS - Mission Black Box & 4D After-Action Review (AAR) Replay Engine
 *
 * Implements a synchronized multi-domain mission recorder and replay state machine:
 * - Time-indexed playback: T+00:00:00 to T+00:12:00 (720s operation timeline)
 * - VCR transport state machine: STOPPED, PLAYING, PAUSED
 * - Discrete playback speeds: 1x, 2x, 5x, 10x
 * - Pre-packaged tactical mission: "Operation Apex Watch" with chronological events
 * - Dynamic GeoJSON stream synchronizing historical vehicle trajectories and threat pins with MapLibre
 * - Strictly 100% Zero-Slider compliant.
 */

export type PlaybackStatus = 'STOPPED' | 'PLAYING' | 'PAUSED';
export type PlaybackSpeed = 1 | 2 | 5 | 10;

export interface MissionEvent {
  timestampSeconds: number;
  timecodeString: string;
  category: 'UAV' | 'ACOUSTIC' | 'EO_OPTICS' | 'BIOMETRIC' | 'BALLISTICS' | 'APRS' | 'EGRESS';
  title: string;
  description: string;
  coordinates: [number, number]; // [lon, lat]
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
}

export interface ReplayFrameState {
  currentSeconds: number;
  maxSeconds: number;
  status: PlaybackStatus;
  speed: PlaybackSpeed;
  activeEvent: MissionEvent | null;
  uavCoordinates: [number, number];
  squadCoordinates: [number, number];
}

const MISSION_DURATION_SECONDS = 720; // 12 minutes

const MISSION_EVENTS: MissionEvent[] = [
  {
    timestampSeconds: 45,
    timecodeString: '00:45',
    category: 'UAV',
    title: 'MAVLink UAV Launch & Climb',
    description: 'Autonomous recon drone reached 120m AGL cruise altitude along standoff corridor.',
    coordinates: [-122.3321, 47.6062],
    severity: 'INFO',
  },
  {
    timestampSeconds: 200,
    timecodeString: '03:20',
    category: 'ACOUSTIC',
    title: 'Acoustic Drone Comb Detected',
    description: 'Passive acoustic sensor array locked hostile FPV drone at 420 Hz fundamental (045° bearing).',
    coordinates: [-122.3285, 47.6085],
    severity: 'WARNING',
  },
  {
    timestampSeconds: 310,
    timecodeString: '05:10',
    category: 'EO_OPTICS',
    title: 'Thermal LWIR Vehicle Lock',
    description: 'Ironbow thermal optic locked technical vehicle heat signature at 420m standoff.',
    coordinates: [-122.3275, 47.6080],
    severity: 'WARNING',
  },
  {
    timestampSeconds: 400,
    timecodeString: '06:40',
    category: 'BIOMETRIC',
    title: 'Operator GHOST-3 Casualty Alert',
    description: 'BLE telemetry triggered RED immediate triage: HR 148 BPM, SpO2 88%, automated CoT broadcast.',
    coordinates: [-122.3278, 47.6052],
    severity: 'CRITICAL',
  },
  {
    timestampSeconds: 495,
    timecodeString: '08:15',
    category: 'BALLISTICS',
    title: 'Kinetic Standoff Neutralization',
    description: '.308 Win 175gr BTHP solution executed at 600m with 4.8 MIL elevation hold.',
    coordinates: [-122.3275, 47.6080],
    severity: 'INFO',
  },
  {
    timestampSeconds: 630,
    timecodeString: '10:30',
    category: 'APRS',
    title: 'APRS SAR Beacon Ingress',
    description: 'Emergency extraction helicopter SAR-DELTA-5 acquired via 144.390 MHz AX.25 link.',
    coordinates: [-122.3233, 47.6133],
    severity: 'INFO',
  },
  {
    timestampSeconds: 705,
    timecodeString: '11:45',
    category: 'EGRESS',
    title: 'Corridor Bravo Exfiltration',
    description: 'Squad cleared compound danger fan and completed exfiltration to rally point.',
    coordinates: [-122.3180, 47.6150],
    severity: 'INFO',
  },
];

class TacticalBlackBoxEngineClass {
  private currentSeconds: number = 200;
  private status: PlaybackStatus = 'PAUSED';
  private speed: PlaybackSpeed = 1;

  public getStatus(): PlaybackStatus {
    return this.status;
  }

  public getSpeed(): PlaybackSpeed {
    return this.speed;
  }

  public setSpeed(speed: PlaybackSpeed): void {
    this.speed = speed;
  }

  public getCurrentSeconds(): number {
    return this.currentSeconds;
  }

  public getMaxSeconds(): number {
    return MISSION_DURATION_SECONDS;
  }

  public getEvents(): MissionEvent[] {
    return [...MISSION_EVENTS];
  }

  public play(): void {
    this.status = 'PLAYING';
  }

  public pause(): void {
    this.status = 'PAUSED';
  }

  public togglePlayPause(): PlaybackStatus {
    this.status = this.status === 'PLAYING' ? 'PAUSED' : 'PLAYING';
    return this.status;
  }

  public reset(): void {
    this.currentSeconds = 0;
    this.status = 'STOPPED';
  }

  public stepSeconds(delta: number): number {
    this.currentSeconds = Math.max(0, Math.min(MISSION_DURATION_SECONDS, this.currentSeconds + delta));
    return this.currentSeconds;
  }

  public jumpToEvent(event: MissionEvent): number {
    this.currentSeconds = event.timestampSeconds;
    return this.currentSeconds;
  }

  /**
   * Advances the playback timer (called from UI interval or requestAnimationFrame)
   */
  public tick(deltaSeconds: number): ReplayFrameState {
    if (this.status === 'PLAYING') {
      this.currentSeconds += deltaSeconds * this.speed;
      if (this.currentSeconds >= MISSION_DURATION_SECONDS) {
        this.currentSeconds = MISSION_DURATION_SECONDS;
        this.status = 'PAUSED';
      }
    }
    return this.getFrameState();
  }

  /**
   * Computes the interpolated replay state for the current timestamp
   */
  public getFrameState(): ReplayFrameState {
    const fraction = this.currentSeconds / MISSION_DURATION_SECONDS;

    // Linear interpolation of UAV path
    const uavStart = [-122.3321, 47.6062];
    const uavEnd = [-122.3200, 47.6180];
    const uavCoords: [number, number] = [
      uavStart[0] + (uavEnd[0] - uavStart[0]) * fraction,
      uavStart[1] + (uavEnd[1] - uavStart[1]) * fraction,
    ];

    // Squad egress movement
    const squadStart = [-122.3321, 47.6062];
    const squadEnd = [-122.3180, 47.6150];
    const squadCoords: [number, number] = [
      squadStart[0] + (squadEnd[0] - squadStart[0]) * fraction,
      squadStart[1] + (squadEnd[1] - squadStart[1]) * fraction,
    ];

    // Find the most recent active event
    let activeEvent: MissionEvent | null = null;
    for (let i = MISSION_EVENTS.length - 1; i >= 0; i--) {
      if (this.currentSeconds >= MISSION_EVENTS[i].timestampSeconds) {
        activeEvent = MISSION_EVENTS[i];
        break;
      }
    }

    return {
      currentSeconds: this.currentSeconds,
      maxSeconds: MISSION_DURATION_SECONDS,
      status: this.status,
      speed: this.speed,
      activeEvent,
      uavCoordinates: uavCoords,
      squadCoordinates: squadCoords,
    };
  }

  /**
   * Generates GeoJSON FeatureCollection for MapLibre rendering
   */
  public getReplayGeoJSON(): GeoJSON.FeatureCollection {
    const frame = this.getFrameState();
    const features: GeoJSON.Feature[] = [];

    // 1. Current Replay UAV Position
    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: frame.uavCoordinates,
      },
      properties: {
        type: 'REPLAY_UAV_POSITION',
        label: 'REPLAY: Recon UAV-1',
        timecode: this.formatTimecode(this.currentSeconds),
      },
    });

    // 2. Current Replay Squad Position
    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: frame.squadCoordinates,
      },
      properties: {
        type: 'REPLAY_SQUAD_POSITION',
        label: 'REPLAY: Team Viper-1',
        timecode: this.formatTimecode(this.currentSeconds),
      },
    });

    // 3. Historical Event Pins (only those that have occurred by currentSeconds)
    MISSION_EVENTS.forEach((evt) => {
      if (this.currentSeconds >= evt.timestampSeconds) {
        features.push({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: evt.coordinates,
          },
          properties: {
            type: 'REPLAY_MISSION_EVENT',
            category: evt.category,
            title: evt.title,
            timecode: evt.timecodeString,
            severity: evt.severity,
          },
        });
      }
    });

    return {
      type: 'FeatureCollection',
      features,
    };
  }

  public formatTimecode(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `T+${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}

export const TacticalBlackBoxEngine = new TacticalBlackBoxEngineClass();
