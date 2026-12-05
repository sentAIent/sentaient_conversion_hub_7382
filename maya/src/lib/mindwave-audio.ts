/**
 * Mindwave Web Audio API Engine
 * Procedural Binaural Beats & Synthesized Nature Soundscapes
 * Zero external asset dependencies — 100% real-time Web Audio API synthesis.
 */

export type BinauralPreset = 'alpha' | 'theta' | 'delta' | 'gamma' | 'off';
export type NaturePreset = 'rain' | 'waves' | 'wind' | 'pink_noise' | 'off';

class MindwaveAudioEngine {
  private ctx: AudioContext | null = null;
  
  // Binaural Beat Oscillators
  private leftOsc: OscillatorNode | null = null;
  private rightOsc: OscillatorNode | null = null;
  private leftGain: GainNode | null = null;
  private rightGain: GainNode | null = null;

  // Nature Sounds (Noise + LFO filters)
  private noiseNode: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;

  // Master Gain
  private masterGain: GainNode | null = null;

  private isInitialized = false;

  private initCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.3;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Set Master Volume (0.0 to 1.0)
   */
  public setMasterVolume(val: number) {
    this.initCtx();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, val)), this.ctx.currentTime, 0.05);
    }
  }

  /**
   * Start or Change Binaural Beat Preset
   */
  public setBinauralBeat(preset: BinauralPreset) {
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    // Stop current beat
    this.stopBinauralBeat();

    if (preset === 'off') return;

    let baseFreq = 200; // Hz
    let beatFreq = 10;  // Hz (Alpha default)

    switch (preset) {
      case 'alpha': // 10Hz Focus & Mental Clarity
        baseFreq = 200;
        beatFreq = 10;
        break;
      case 'theta': // 6Hz Deep Meditation & Creativity
        baseFreq = 150;
        beatFreq = 6;
        break;
      case 'delta': // 2Hz Restful Sleep & Healing
        baseFreq = 100;
 baseFreq = 100;
        beatFreq = 2;
        break;
      case 'gamma': // 40Hz Peak Cognition & Flow
        baseFreq = 300;
        beatFreq = 40;
        break;
    }

    // Left Channel Oscillator
    const pannerLeft = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (pannerLeft) pannerLeft.pan.value = -1.0;

    this.leftOsc = this.ctx.createOscillator();
    this.leftOsc.type = 'sine';
    this.leftOsc.frequency.value = baseFreq;

    this.leftGain = this.ctx.createGain();
    this.leftGain.gain.value = 0.15;

    this.leftOsc.connect(this.leftGain);
    if (pannerLeft) {
      this.leftGain.connect(pannerLeft);
      pannerLeft.connect(this.masterGain);
    } else {
      this.leftGain.connect(this.masterGain);
    }

    // Right Channel Oscillator (Base + Beat Freq)
    const pannerRight = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (pannerRight) pannerRight.pan.value = 1.0;

    this.rightOsc = this.ctx.createOscillator();
    this.rightOsc.type = 'sine';
    this.rightOsc.frequency.value = baseFreq + beatFreq;

    this.rightGain = this.ctx.createGain();
    this.rightGain.gain.value = 0.15;

    this.rightOsc.connect(this.rightGain);
    if (pannerRight) {
      this.rightGain.connect(pannerRight);
      pannerRight.connect(this.masterGain);
    } else {
      this.rightGain.connect(this.masterGain);
    }

    this.leftOsc.start();
    this.rightOsc.start();
  }

  public stopBinauralBeat() {
    if (this.leftOsc) {
      try { this.leftOsc.stop(); } catch (e) {}
      this.leftOsc.disconnect();
      this.leftOsc = null;
    }
    if (this.rightOsc) {
      try { this.rightOsc.stop(); } catch (e) {}
      this.rightOsc.disconnect();
      this.rightOsc = null;
    }
  }

  /**
   * Start or Change Nature Sound Generator
   */
  public setNatureSound(preset: NaturePreset) {
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    this.stopNatureSound();

    if (preset === 'off') return;

    // Generate 5 seconds of pink noise buffer
    const bufferSize = this.ctx.sampleRate * 5;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      output[i] *= 0.11; // Scale down
      b6 = white * 0.115926;
    }

    this.noiseNode = this.ctx.createBufferSource();
    this.noiseNode.buffer = noiseBuffer;
    this.noiseNode.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseGain = this.ctx.createGain();

    switch (preset) {
      case 'rain':
        this.noiseFilter.type = 'lowpass';
        this.noiseFilter.frequency.value = 1200;
        this.noiseGain.gain.value = 0.2;
        break;

      case 'waves': // Ocean Waves with LFO modulation
        this.noiseFilter.type = 'lowpass';
        this.noiseFilter.frequency.value = 400;
        this.noiseGain.gain.value = 0.25;

        // LFO for wave swelling (0.1 Hz = 10s wave cycle)
        this.lfoOsc = this.ctx.createOscillator();
        this.lfoOsc.type = 'sine';
        this.lfoOsc.frequency.value = 0.1;

        this.lfoGain = this.ctx.createGain();
        this.lfoGain.gain.value = 300; // Filter frequency sweep range

        this.lfoOsc.connect(this.lfoGain);
        this.lfoGain.connect(this.noiseFilter.frequency);
        this.lfoOsc.start();
        break;

      case 'wind': // Forest Breeze with bandpass sweep
        this.noiseFilter.type = 'bandpass';
        this.noiseFilter.frequency.value = 500;
        this.noiseFilter.Q.value = 3.0;
        this.noiseGain.gain.value = 0.3;

        this.lfoOsc = this.ctx.createOscillator();
        this.lfoOsc.type = 'sine';
        this.lfoOsc.frequency.value = 0.15;

        this.lfoGain = this.ctx.createGain();
        this.lfoGain.gain.value = 250;

        this.lfoOsc.connect(this.lfoGain);
        this.lfoGain.connect(this.noiseFilter.frequency);
        this.lfoOsc.start();
        break;

      case 'pink_noise':
        this.noiseFilter.type = 'lowpass';
        this.noiseFilter.frequency.value = 3000;
        this.noiseGain.gain.value = 0.15;
        break;
    }

    this.noiseNode.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.masterGain);

    this.noiseNode.start();
  }

  public stopNatureSound() {
    if (this.noiseNode) {
      try { this.noiseNode.stop(); } catch (e) {}
      this.noiseNode.disconnect();
      this.noiseNode = null;
    }
    if (this.lfoOsc) {
      try { this.lfoOsc.stop(); } catch (e) {}
      this.lfoOsc.disconnect();
      this.lfoOsc = null;
    }
  }

  /**
   * Stop All Soundscapes
   */
  public stopAll() {
    this.stopBinauralBeat();
    this.stopNatureSound();
  }
}

export const mindwaveEngine = new MindwaveAudioEngine();
