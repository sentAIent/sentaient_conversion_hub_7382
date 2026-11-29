// src/lib/geofence/autonomousGeofenceEngine.ts
// SPHINX Tactical OS // Autonomous Geofence Sentinel & Multi-Vector Alert Engine
// Monitors circular perimeters and critical corridors against weather, cyber,
// outage, wildfire, and space-weather threats with Web Audio tactical chimes.

export type ThreatDomain = 'METEOROLOGICAL' | 'CYBER' | 'GRID_OUTAGE' | 'WILDFIRE' | 'SPACE_WEATHER';
export type GeofenceType = 'base_camp' | 'strategic_asset' | 'corridor' | 'cache_depot';
export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'ADVISORY';

export interface GeofenceAlert {
  id: string;
  geofenceId: string;
  domain: ThreatDomain;
  severity: AlertSeverity;
  headline: string;
  description: string;
  threatCoordinates: [number, number]; // [lon, lat]
  distanceMiles: number;
  timestamp: string;
  acknowledged: boolean;
}

export interface TacticalGeofence {
  id: string;
  name: string;
  type: GeofenceType;
  centerCoordinates: [number, number]; // [lon, lat]
  radiusMiles: number; // Discrete values: 1, 5, 15, 50
  monitoredDomains: ThreatDomain[];
  isArmed: boolean;
  soundAlertsEnabled: boolean;
  activeAlertsCount: number;
  lastChecked: string;
}

export const DISCRETE_RADIUS_OPTIONS = [1, 5, 15, 50] as const;

export const DEFAULT_GEOFENCES: TacticalGeofence[] = [
  {
    id: 'geo-main-ops',
    name: 'Primary Operations Base (HQ)',
    type: 'base_camp',
    centerCoordinates: [-122.3321, 47.6062], // Seattle Core
    radiusMiles: 15,
    monitoredDomains: ['METEOROLOGICAL', 'CYBER', 'GRID_OUTAGE', 'WILDFIRE'],
    isArmed: true,
    soundAlertsEnabled: true,
    activeAlertsCount: 2,
    lastChecked: '2026-11-22T08:00:00Z'
  },
  {
    id: 'geo-relay-ridge',
    name: 'Echo Ridge Repeater Mast',
    type: 'strategic_asset',
    centerCoordinates: [-105.2705, 40.0150], // Boulder Foothills
    radiusMiles: 5,
    monitoredDomains: ['WILDFIRE', 'SPACE_WEATHER', 'GRID_OUTAGE'],
    isArmed: true,
    soundAlertsEnabled: true,
    activeAlertsCount: 1,
    lastChecked: '2026-11-22T08:00:00Z'
  },
  {
    id: 'geo-evac-corridor',
    name: 'Interstate 90 Mountain Pass Staging',
    type: 'corridor',
    centerCoordinates: [-121.4168, 47.4243], // Snoqualmie Pass
    radiusMiles: 50,
    monitoredDomains: ['METEOROLOGICAL', 'WILDFIRE'],
    isArmed: false,
    soundAlertsEnabled: false,
    activeAlertsCount: 0,
    lastChecked: '2026-11-22T07:45:00Z'
  }
];

export const MOCK_PERIMETER_ALERTS: GeofenceAlert[] = [
  {
    id: 'alert-geo-101',
    geofenceId: 'geo-main-ops',
    domain: 'GRID_OUTAGE',
    severity: 'CRITICAL',
    headline: 'Substation Transformer Failure Inside Perimeter',
    description: 'Pacific Intertie Substation 230kV trip detected 4.2 miles from Base Camp HQ. 42,000 meters unpowered.',
    threatCoordinates: [-122.2850, 47.5800],
    distanceMiles: 4.2,
    timestamp: '2026-11-22T08:12:00Z',
    acknowledged: false
  },
  {
    id: 'alert-geo-102',
    geofenceId: 'geo-main-ops',
    domain: 'METEOROLOGICAL',
    severity: 'WARNING',
    headline: 'Severe Gale & Squall Ingress',
    description: 'Atmospheric squall front moving ENE at 48 knots. Sustained crosswinds exceed 55 mph.',
    threatCoordinates: [-122.4100, 47.6200],
    distanceMiles: 6.8,
    timestamp: '2026-11-22T08:05:00Z',
    acknowledged: false
  },
  {
    id: 'alert-geo-103',
    geofenceId: 'geo-relay-ridge',
    domain: 'WILDFIRE',
    severity: 'WARNING',
    headline: 'Thermal Anomaly Detected in Repeater Sector',
    description: 'VIIRS satellite detection: rapid thermal bloom 3.8 miles SW of repeater tower. 12 knot downslope wind.',
    threatCoordinates: [-105.3100, 39.9900],
    distanceMiles: 3.8,
    timestamp: '2026-11-22T07:58:00Z',
    acknowledged: true
  }
];

// Tactical Web Audio Chime Synthesizer
export class TacticalAudioSentinel {
  private static audioCtx: AudioContext | null = null;

  private static getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  public static playTacticalChime(severity: AlertSeverity = 'WARNING'): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = severity === 'CRITICAL' ? 'sawtooth' : 'sine';
      const baseFreq = severity === 'CRITICAL' ? 880 : 587.33; // A5 vs D5

      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.12);
      osc.frequency.setValueAtTime(baseFreq * 1.25, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.8, now + 0.32);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.48);
    } catch (e) {
      console.warn('Audio chime unavailable', e);
    }
  }
}

export class AutonomousGeofenceEngine {
  private static geofences: TacticalGeofence[] = [...DEFAULT_GEOFENCES];
  private static alerts: GeofenceAlert[] = [...MOCK_PERIMETER_ALERTS];

  public static getGeofences(): TacticalGeofence[] {
    return [...this.geofences];
  }

  public static getAlerts(): GeofenceAlert[] {
    return [...this.alerts];
  }

  public static toggleArmGeofence(id: string): boolean {
    const geo = this.geofences.find(g => g.id === id);
    if (!geo) return false;
    geo.isArmed = !geo.isArmed;
    return geo.isArmed;
  }

  public static setRadius(id: string, radiusMiles: number): void {
    const geo = this.geofences.find(g => g.id === id);
    if (geo) {
      geo.radiusMiles = radiusMiles;
    }
  }

  public static toggleDomain(id: string, domain: ThreatDomain): void {
    const geo = this.geofences.find(g => g.id === id);
    if (!geo) return;
    if (geo.monitoredDomains.includes(domain)) {
      geo.monitoredDomains = geo.monitoredDomains.filter(d => d !== domain);
    } else {
      geo.monitoredDomains.push(domain);
    }
  }

  public static toggleSound(id: string): boolean {
    const geo = this.geofences.find(g => g.id === id);
    if (!geo) return false;
    geo.soundAlertsEnabled = !geo.soundAlertsEnabled;
    return geo.soundAlertsEnabled;
  }

  public static acknowledgeAlert(alertId: string): void {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.acknowledged = true;
    }
  }

  public static testChime(severity: AlertSeverity = 'WARNING'): void {
    TacticalAudioSentinel.playTacticalChime(severity);
  }

  public static getActiveUnacknowledgedCount(): number {
    return this.alerts.filter(a => !a.acknowledged).length;
  }

  // Generate GeoJSON for MapLibre rendering (circle polygons & alert beacons)
  public static getGeofencesGeoJSON(): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    for (const geo of this.geofences) {
      if (!geo.isArmed) continue;

      // Approximate polygon circle
      const points = 36;
      const coords: [number, number][] = [];
      const km = geo.radiusMiles * 1.60934;
      const centerLon = geo.centerCoordinates[0];
      const centerLat = geo.centerCoordinates[1];

      for (let i = 0; i <= points; i++) {
        const angle = (i * 360) / points;
        const rad = (angle * Math.PI) / 180;
        const dLat = (km / 6371) * (180 / Math.PI);
        const dLon = ((km / 6371) * (180 / Math.PI)) / Math.cos((centerLat * Math.PI) / 180);
        coords.push([centerLon + dLon * Math.cos(rad), centerLat + dLat * Math.sin(rad)]);
      }

      features.push({
        type: 'Feature',
        properties: {
          id: geo.id,
          name: geo.name,
          radiusMiles: geo.radiusMiles,
          activeAlerts: geo.activeAlertsCount,
          type: geo.type
        },
        geometry: {
          type: 'Polygon',
          coordinates: [coords]
        }
      });
    }

    return {
      type: 'FeatureCollection',
      features
    };
  }
}
