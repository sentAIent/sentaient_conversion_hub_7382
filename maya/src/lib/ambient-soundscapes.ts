/**
 * Procedural Spatial Ambient Soundscape Generator
 * Generates continuous soothing backgrounds (Cyberpunk Rain, Zen Stream, Deep Space Drone)
 * using the Web Audio API with zero external audio assets or network downloads
 */

export type AmbientSoundscapeId = 'off' | 'rain' | 'zen' | 'space';

export interface AmbientSoundscapeOption {
  id: AmbientSoundscapeId;
  label: string;
  icon: string;
  description: string;
}

export const AMBIENT_SOUNDSCAPES: AmbientSoundscapeOption[] = [
  { id: 'off', label: 'Mute Ambience', icon: '🔇', description: 'Silence background ambience.' },
  { id: 'rain', label: 'Neon Cyber Rain', icon: '🌧️', description: 'Gentle raindrops tapping on panoramic cyber glass.' },
  { id: 'zen', label: 'Zen Bamboo Stream', icon: '🎍', description: 'Peaceful natural water stream with harmonic drops.' },
  { id: 'space', label: 'Deep Space Drone', icon: '🌌', description: 'Warm cosmic resonance and celestial calming hum.' },
];

class SoundscapeManager {
  private ctx: AudioContext | null = null;
  private currentMode: AmbientSoundscapeId = 'off';
  private gainNode: GainNode | null = null;
  private noiseNode: AudioNode | null = null;
  private intervalId: any = null;

  private initContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setSoundscape(mode: AmbientSoundscapeId, volume = 0.35) {
    this.stop();
    this.currentMode = mode;
    if (mode === 'off') return;

    this.initContext();
    if (!this.ctx) return;

    const masterGain = this.ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume), this.ctx.currentTime + 1.5);
    masterGain.connect(this.ctx.destination);
    this.gainNode = masterGain;

    if (mode === 'rain') {
      this.startRain(masterGain);
    } else if (mode === 'zen') {
      this.startZenStream(masterGain);
    } else if (mode === 'space') {
      this.startDeepSpace(masterGain);
    }
  }

  private startRain(destination: AudioNode) {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // Filter to simulate soft raindrops on glass
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, this.ctx.currentTime);
    filter.Q.setValueAtTime(1.2, this.ctx.currentTime);

    whiteNoise.connect(filter);
    filter.connect(destination);
    whiteNoise.start();
    this.noiseNode = whiteNoise;
  }

  private startZenStream(destination: AudioNode) {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // Pink-noise approximation for flowing water stream
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      output[i] = (b0 + b1 + b2) * 0.25;
    }

    const pinkNoise = this.ctx.createBufferSource();
    pinkNoise.buffer = noiseBuffer;
    pinkNoise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, this.ctx.currentTime);
    filter.Q.setValueAtTime(0.8, this.ctx.currentTime);

    pinkNoise.connect(filter);
    filter.connect(destination);
    pinkNoise.start();
    this.noiseNode = pinkNoise;
  }

  private startDeepSpace(destination: AudioNode) {
    if (!this.ctx) return;
    // Deep 55Hz warm resonant drone
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(55, this.ctx.currentTime); // A1 note

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(110, this.ctx.currentTime); // A2 harmonic

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.4, this.ctx.currentTime);

    osc1.connect(oscGain);
    osc2.connect(oscGain);
    oscGain.connect(destination);

    osc1.start();
    osc2.start();
    this.noiseNode = osc1;
  }

  public stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.gainNode && this.ctx) {
      try {
        this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, this.ctx.currentTime);
        this.gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.5);
      } catch {}
    }
    setTimeout(() => {
      try {
        if (this.noiseNode && (this.noiseNode as any).stop) {
          (this.noiseNode as any).stop();
        }
      } catch {}
      this.noiseNode = null;
      this.gainNode = null;
    }, 500);
    this.currentMode = 'off';
  }

  public getCurrentMode(): AmbientSoundscapeId {
    return this.currentMode;
  }
}

export const ambientSoundscapes = new SoundscapeManager();
