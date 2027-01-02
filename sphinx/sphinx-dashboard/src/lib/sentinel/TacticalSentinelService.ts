"use client";

export type SentinelThreatType =
  // Solar & Photobiology
  | 'optimal_sun_window'
  | 'circadian_sunrise_sunset'
  | 'uv_burn_risk'
  | 'space_weather'
  // Hazards, Weather & Disasters
  | 'wildfire_vector'
  | 'fire_spread_risk'
  | 'earthquake_seismic'
  | 'natural_disaster'
  | 'lightning_strike'
  | 'weather_update'
  | 'air_quality'
  | 'weather_modification'
  | 'tap_water_quality'
  | 'fda_recall_allergen'
  | 'severe_weather'
  | 'flood_dam_risk'
  | 'cbrn_hazard'
  | 'toxic_chemical_site'
  // Airspace, Drones & Maritime
  | 'aircraft_proximity'
  | 'aircraft_loiter'
  | 'drone_proximity'
  | 'drone_dock_activity'
  | 'aviation_facility'
  | 'maritime_ais'
  // Security, Crime & Surveillance
  | 'crime_hotspot'
  | 'alpr_camera'
  | 'geofence_breach'
  | 'acoustic_event'
  | 'cyber_attack'
  | 'road_closure'
  | 'community_report'
  // Critical Infrastructure & Defense
  | 'grid_outage'
  | 'power_infrastructure'
  | 'cell_tower_signal'
  | 'subsea_datacenter'
  | 'military_defense_asset'
  // Terrain, Emergency & Survival
  | 'emergency_medical'
  | 'water_spring_foraging'
  | 'outdoor_recreation'
  | 'atlas_obscura'
  | 'system_tactical';

export interface SentinelAlert {
  id: string;
  type: SentinelThreatType;
  title: string;
  description: string;
  distanceMeters: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: number;
  actionText?: string;
  targetCoords?: { lat: number; lng: number };
  reminderCount?: number;
  snoozedUntil?: number;
}

class TacticalSentinelEngine {
  private audioCtx: AudioContext | null = null;
  private isMuted: boolean = false;
  private speechAvailable: boolean = false;
  private lastAlertTimes: Record<string, number> = {};
  private activeAlerts: SentinelAlert[] = [];
  private listeners: Array<(alerts: SentinelAlert[]) => void> = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.speechAvailable = 'speechSynthesis' in window;
    }
  }

  private initAudio() {
    if (!this.audioCtx && typeof window !== 'undefined') {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public subscribe(cb: (alerts: SentinelAlert[]) => void): () => void {
    this.listeners.push(cb);
    cb(this.activeAlerts);
    return () => {
      this.listeners = this.listeners.filter(l => l !== cb);
    };
  }

  private notify() {
    this.listeners.forEach(cb => cb([...this.activeAlerts]));
  }

  public clearAlert(id: string) {
    this.activeAlerts = this.activeAlerts.filter(a => a.id !== id);
    this.notify();
  }

  public clearAllAlerts() {
    this.activeAlerts = [];
    this.notify();
  }

  /**
   * Cyber-tactical Audio Synthesis using native Web Audio API oscillators
   */
  public playTacticalSound(type: 'caution' | 'warning' | 'critical' | 'ping') {
    if (this.isMuted) return;
    try {
      this.initAudio();
      if (!this.audioCtx) return;

      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      if (type === 'ping') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1760, now + 0.15);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === 'caution') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554.37, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.28);
      } else if (type === 'warning') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.linearRampToValueAtTime(640, now + 0.3);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (type === 'critical') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(700, now);
        osc.frequency.linearRampToValueAtTime(950, now + 0.15);
        osc.frequency.linearRampToValueAtTime(700, now + 0.3);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
      }
    } catch (e) {
      // Audio autoplay policy fallback
    }
  }

  private normalizeSpeechPhrase(phrase: string): string {
    return String(phrase || '')
      .replace(/\bSPHINX\b/g, 'Sphinx')
      .replace(/\bOSINT\b/gi, 'oh-sint')
      .replace(/\bSIGINT\b/gi, 'sig-int')
      .replace(/\bFIRMS\b/g, 'firms')
      .replace(/\bALPR\b/g, 'A L P R')
      .replace(/\bADS-B\b/gi, 'A D S B')
      .trim();
  }

  private pickNaturalVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices?.() || [];
    if (!voices.length) return null;
    const roboticNoveltyRx =
      /\b(fred|ralph|albert|trinoids|zarvox|whisper|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|pipe\s*organ|superstar|bad news|bahh|wobble|reed|rocko|sandy|shelley|flo|eddy|grandma|grandpa|junior|kathy|princess|espeak|eloquence|compact)\b/i;
    const english = voices.filter((v) => /^en/i.test(v.lang || ''));
    const pool = (english.length ? english : voices).filter((v) => !roboticNoveltyRx.test(v.name || ''));
    const candidates = pool.length ? pool : english.length ? english : voices;
    return [...candidates].sort((a, b) => {
      const score = (name: string) => {
        const nm = String(name || '').toLowerCase();
        if (/online\s*\(natural\)|natural|neural/i.test(nm)) return 100;
        if (/premium|enhanced|siri/i.test(nm)) return 85;
        if (/google/i.test(nm)) return 75;
        if (/\b(samantha|daniel|ava|allison|aria|guy|jenny)\b/i.test(nm)) return 65;
        return 10;
      };
      return score(b.name) - score(a.name);
    })[0] || null;
  }

  /**
   * Tactical Voice Advisory using Speech Synthesis
   */
  public speakAdvisory(phrase: string) {
    if (this.isMuted || !this.speechAvailable || typeof window === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(this.normalizeSpeechPhrase(phrase));
      const voice = this.pickNaturalVoice();
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || 'en-US';
      }
      utterance.rate = 1.02;
      utterance.pitch = 0.98;
      utterance.volume = 0.85;
      window.speechSynthesis.speak(utterance);
    } catch (e) {}
  }

  /**
   * Dispatches a prioritized tactical alert with rate limiting and audio cue
   */
  public triggerAlert(
    alert: Omit<SentinelAlert, 'timestamp'>,
    options?: { suppressSpeech?: boolean; bypassCooldown?: boolean }
  ) {
    const key = `${alert.type}-${alert.id}`;
    const now = Date.now();
    if (!options?.bypassCooldown && this.lastAlertTimes[key] && now - this.lastAlertTimes[key] < 30000) {
      return;
    }
    this.lastAlertTimes[key] = now;

    const fullAlert: SentinelAlert = { ...alert, timestamp: now };
    this.activeAlerts = [fullAlert, ...this.activeAlerts.filter(a => a.id !== alert.id)].slice(0, 5);
    this.notify();

    if (alert.severity === 'critical') {
      this.playTacticalSound('critical');
      if (!options?.suppressSpeech) {
        this.speakAdvisory(`Perimeter Alert. ${alert.title}. ${alert.description}`);
      }
    } else if (alert.severity === 'high') {
      this.playTacticalSound('warning');
      if (!options?.suppressSpeech) {
        this.speakAdvisory(`Caution. ${alert.title}. Distance: ${Math.round(alert.distanceMeters)} meters.`);
      }
    } else {
      this.playTacticalSound('caution');
    }
  }

  /**
   * Computes distance in meters between two lat/lng coordinates (Haversine formula)
   */
  public static calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}

export const tacticalSentinel = new TacticalSentinelEngine();
