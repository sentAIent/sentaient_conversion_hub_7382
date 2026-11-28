// src/lib/drone/mavlinkGcsEngine.ts
// SPHINX Tactical OS // MAVLink UAV Ground Control Station (GCS) & Drone Autopilot
// MAVLink 2.0 Telemetry, Primary Flight Display (PFD) Math & Autonomous Route Standoff

export type MavlinkFlightMode = 'STABILIZE' | 'LOITER' | 'AUTO' | 'RTL' | 'GUIDED' | 'LAND';

export interface MavlinkDroneTelemetry {
  sysId: number;
  compId: number;
  callsign: string;
  flightMode: MavlinkFlightMode;
  isArmed: boolean;
  batteryPct: number;
  batteryVolts: number;
  pitchDeg: number;
  rollDeg: number;
  yawDeg: number;
  headingDeg: number;
  altitudeAglMeters: number;
  groundSpeedMps: number;
  climbRateMps: number;
  satellitesVisible: number;
  gpsFixType: '3D FIX' | 'RTK FLOAT' | 'RTK FIXED' | 'NO FIX';
  coordinates: [number, number]; // [lon, lat]
  linkQualityPct: number;
}

export interface MavlinkWaypoint {
  seq: number;
  command: 'WAYPOINT' | 'LOITER' | 'TAKEOFF' | 'RTL';
  coordinates: [number, number]; // [lon, lat]
  altMeters: number;
  speedMps: number;
  standoffMiles: number;
  description: string;
}

export class MavlinkGcsEngine {
  private static telemetry: MavlinkDroneTelemetry = {
    sysId: 1,
    compId: 1,
    callsign: 'TALON-UAV-1',
    flightMode: 'LOITER',
    isArmed: true,
    batteryPct: 82,
    batteryVolts: 22.8,
    pitchDeg: -3.5,
    rollDeg: 5.2,
    yawDeg: 142,
    headingDeg: 142,
    altitudeAglMeters: 120,
    groundSpeedMps: 14.5,
    climbRateMps: 0.2,
    satellitesVisible: 18,
    gpsFixType: 'RTK FIXED',
    coordinates: [-122.332, 47.606],
    linkQualityPct: 98
  };

  private static waypoints: MavlinkWaypoint[] = [
    {
      seq: 0,
      command: 'TAKEOFF',
      coordinates: [-122.332, 47.606],
      altMeters: 50,
      speedMps: 5,
      standoffMiles: 0,
      description: 'Home Launch Pad / RTK Baseline'
    },
    {
      seq: 1,
      command: 'WAYPOINT',
      coordinates: [-122.315, 47.625],
      altMeters: 120,
      speedMps: 15,
      standoffMiles: 5,
      description: 'North Recon Ingress (Clear of Wildfire Perimeter)'
    },
    {
      seq: 2,
      command: 'LOITER',
      coordinates: [-122.285, 47.650],
      altMeters: 150,
      speedMps: 12,
      standoffMiles: 10,
      description: 'Overwatch Point Alpha (Observation Orbit 120s)'
    },
    {
      seq: 3,
      command: 'WAYPOINT',
      coordinates: [-122.340, 47.660],
      altMeters: 120,
      speedMps: 16,
      standoffMiles: 8,
      description: 'Corridor Standoff Egress Waypoint'
    },
    {
      seq: 4,
      command: 'RTL',
      coordinates: [-122.332, 47.606],
      altMeters: 80,
      speedMps: 12,
      standoffMiles: 0,
      description: 'Autonomous Return-To-Launch & Autoland'
    }
  ];

  public static getTelemetry(): MavlinkDroneTelemetry {
    return { ...this.telemetry };
  }

  public static setFlightMode(mode: MavlinkFlightMode) {
    this.telemetry.flightMode = mode;
  }

  public static adjustAltitude(deltaMeters: number) {
    this.telemetry.altitudeAglMeters = Math.max(10, Math.min(500, this.telemetry.altitudeAglMeters + deltaMeters));
  }

  public static adjustSpeed(deltaMps: number) {
    this.telemetry.groundSpeedMps = Math.max(0, Math.min(30, this.telemetry.groundSpeedMps + deltaMps));
  }

  public static getWaypoints(): MavlinkWaypoint[] {
    return [...this.waypoints];
  }

  public static addWaypoint(wp: Omit<MavlinkWaypoint, 'seq'>) {
    this.waypoints.push({
      ...wp,
      seq: this.waypoints.length
    });
  }

  public static clearWaypoints() {
    this.waypoints = [this.waypoints[0]]; // Retain home
  }

  /**
   * Generates GeoJSON for the UAV location and planned flight corridor
   */
  public static getFlightPathGeoJSON(): GeoJSON.FeatureCollection {
    const lineCoords = this.waypoints.map(w => w.coordinates);
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: this.telemetry.coordinates
          },
          properties: {
            id: this.telemetry.callsign,
            heading: this.telemetry.headingDeg,
            alt: this.telemetry.altitudeAglMeters,
            speed: this.telemetry.groundSpeedMps,
            mode: this.telemetry.flightMode
          }
        },
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: lineCoords
          },
          properties: {
            id: 'uav-mission-path',
            totalWaypoints: this.waypoints.length
          }
        }
      ]
    };
  }
}
