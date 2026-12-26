import { getMindWavePresetById } from './embedPresets.js';

function clamp(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function fillNoiseBuffer(buffer, type = 'pink') {
  const channels = buffer.numberOfChannels || 1;
  const length = buffer.length || 0;
  for (let ch = 0; ch < channels; ch += 1) {
    const data = buffer.getChannelData(ch);
    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = clamp(lastOut * 3.5, -1, 1);
      }
    } else if (type === 'crackle') {
      for (let i = 0; i < length; i += 1) {
        const r = Math.random();
        data[i] = r > 0.9975 ? (Math.random() * 2 - 1) * 0.85 : 0;
      }
    } else {
      // Paul Kellet pink noise approximation
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08, -1, 1);
        b6 = white * 0.115926;
      }
    }
  }
}

export class MindWaveEmbedAudioEngine {
  constructor(options = {}) {
    this._AudioContextCtor =
      options.AudioContextCtor ||
      (typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null);
    this._onExternalStop = typeof options.onExternalStop === 'function' ? options.onExternalStop : null;
    this._disableBroadcast = Boolean(options.disableBroadcast);

    this.ctx = null;
    this.compressor = null;
    this.masterGain = null;
    this.beatsGain = null;
    this.atmosGain = null;

    this.carrierNodes = [];
    this.activeSoundscapes = new Map();
    this.noiseBuffers = new Map();

    const defaultPreset = getMindWavePresetById(options.presetId || 'deep-focus');
    this.baseHz = Number(options.baseHz ?? defaultPreset.baseHz);
    this.beatHz = Number(options.beatHz ?? defaultPreset.beatHz);
    this.audioMode = options.audioMode || defaultPreset.audioMode || 'binaural';
    this.masterVolume = clamp(options.masterVolume ?? 0.72, 0, 1);
    this.beatsVolume = clamp(options.beatsVolume ?? defaultPreset.beatsVolume ?? 0.4, 0, 1);
    this.atmosVolume = clamp(options.atmosVolume ?? defaultPreset.atmosVolume ?? 0.55, 0, 1);
    this.enabledSoundscapes = new Set(Array.isArray(options.soundscapes) ? options.soundscapes : defaultPreset.soundscapes);

    this.isPlaying = false;
    this.startedAt = 0;

    this._channel = null;
    if (!this._disableBroadcast && typeof BroadcastChannel !== 'undefined') {
      try {
        this._channel = new BroadcastChannel('mindwave_audio_sync');
        if (typeof this._channel.unref === 'function') this._channel.unref();
        this._channel.onmessage = (event) => {
          if (event?.data?.type === 'audio-started' && this.isPlaying) {
            this.stop();
            this._onExternalStop?.();
          }
        };
      } catch {
        this._channel = null;
      }
    }
  }

  _ensureContext() {
    if (!this._AudioContextCtor) return null;
    if (!this.ctx) {
      this.ctx = new this._AudioContextCtor();

      this.compressor = this.ctx.createDynamicsCompressor();
      if (this.compressor.threshold) this.compressor.threshold.value = -16;
      if (this.compressor.knee) this.compressor.knee.value = 18;
      if (this.compressor.ratio) this.compressor.ratio.value = 4;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      this.beatsGain = this.ctx.createGain();
      this.beatsGain.gain.value = this.beatsVolume;

      this.atmosGain = this.ctx.createGain();
      this.atmosGain.gain.value = this.atmosVolume;

      this.beatsGain.connect(this.masterGain);
      this.atmosGain.connect(this.masterGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }

    if (typeof this.ctx.resume === 'function' && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _getNoiseBuffer(type) {
    if (!this.ctx) return null;
    if (this.noiseBuffers.has(type)) return this.noiseBuffers.get(type);
    const sampleRate = this.ctx.sampleRate || 44100;
    const durationSec = type === 'crackle' ? 4 : 3;
    const buffer = this.ctx.createBuffer(2, sampleRate * durationSec, sampleRate);
    fillNoiseBuffer(buffer, type);
    this.noiseBuffers.set(type, buffer);
    return buffer;
  }

  _stopCarrierNodes() {
    for (const node of this.carrierNodes) {
      try {
        if (typeof node.stop === 'function') node.stop();
      } catch {}
      try {
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch {}
    }
    this.carrierNodes = [];
  }

  _buildCarrierNodes() {
    this._stopCarrierNodes();
    if (!this.ctx || !this.beatsGain) return;

    const now = this.ctx.currentTime || 0;
    const base = clamp(this.baseHz, 40, 1200);
    const beat = clamp(this.beatHz, 0.5, 60);

    if (this.audioMode === 'binaural') {
      const merger = this.ctx.createChannelMerger(2);
      const oscL = this.ctx.createOscillator();
      const oscR = this.ctx.createOscillator();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.setValueAtTime(base, now);
      oscR.frequency.setValueAtTime(base + beat, now);

      const carrierTrim = this.ctx.createGain();
      carrierTrim.gain.value = 0.68;

      const harmonicOsc = this.ctx.createOscillator();
      harmonicOsc.type = 'sine';
      harmonicOsc.frequency.setValueAtTime(base * 2, now);
      const harmonicTrim = this.ctx.createGain();
      harmonicTrim.gain.value = 0.08;

      oscL.connect(merger, 0, 0);
      oscR.connect(merger, 0, 1);
      merger.connect(carrierTrim);
      carrierTrim.connect(this.beatsGain);

      harmonicOsc.connect(harmonicTrim);
      harmonicTrim.connect(this.beatsGain);

      oscL.start();
      oscR.start();
      harmonicOsc.start();

      this.carrierNodes.push(oscL, oscR, merger, carrierTrim, harmonicOsc, harmonicTrim);
    } else if (this.audioMode === 'isochronic') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);

      const pulseGain = this.ctx.createGain();
      pulseGain.gain.value = 0.52;

      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(beat, now);

      const lfoDepth = this.ctx.createGain();
      lfoDepth.gain.value = 0.38;

      const trim = this.ctx.createGain();
      trim.gain.value = 0.62;

      lfo.connect(lfoDepth);
      lfoDepth.connect(pulseGain.gain);

      osc.connect(pulseGain);
      pulseGain.connect(trim);
      trim.connect(this.beatsGain);

      osc.start();
      lfo.start();

      this.carrierNodes.push(osc, lfo, lfoDepth, pulseGain, trim);
    } else {
      // Pure Mono harmonic chord (base + fifth + octave)
      const ratios = [
        { mult: 1, gain: 0.45 },
        { mult: 1.5, gain: 0.14 },
        { mult: 2, gain: 0.08 },
      ];
      for (const spec of ratios) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * spec.mult, now);
        const trim = this.ctx.createGain();
        trim.gain.value = spec.gain;
        osc.connect(trim);
        trim.connect(this.beatsGain);
        osc.start();
        this.carrierNodes.push(osc, trim);
      }
    }
  }

  _startSoundscapeNode(id) {
    if (!this.ctx || !this.atmosGain || this.activeSoundscapes.has(id)) return;
    const now = this.ctx.currentTime || 0;
    const channelGain = this.ctx.createGain();
    channelGain.gain.setValueAtTime(0, now);
    if (typeof channelGain.gain.setTargetAtTime === 'function') {
      channelGain.gain.setTargetAtTime(1, now, 0.18);
    } else {
      channelGain.gain.value = 1;
    }
    channelGain.connect(this.atmosGain);

    const nodes = [channelGain];
    const timers = [];

    if (id === 'rain') {
      const src = this.ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer('pink');
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;

      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.09;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 260;

      const trim = this.ctx.createGain();
      trim.gain.value = 0.55;

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      src.connect(filter);
      filter.connect(trim);
      trim.connect(channelGain);

      src.start();
      lfo.start();
      nodes.push(src, filter, lfo, lfoGain, trim);
    } else if (id === 'ocean') {
      const src = this.ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer('brown');
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;

      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.11;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 260;

      const trim = this.ctx.createGain();
      trim.gain.value = 0.65;

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      src.connect(filter);
      filter.connect(trim);
      trim.connect(channelGain);

      src.start();
      lfo.start();
      nodes.push(src, filter, lfo, lfoGain, trim);
    } else if (id === 'wind') {
      const src = this.ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer('pink');
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 520;
      if (filter.Q) filter.Q.value = 3.2;

      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.16;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 220;

      const trim = this.ctx.createGain();
      trim.gain.value = 0.55;

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      src.connect(filter);
      filter.connect(trim);
      trim.connect(channelGain);

      src.start();
      lfo.start();
      nodes.push(src, filter, lfo, lfoGain, trim);
    } else if (id === 'fireplace') {
      const rumbleSrc = this.ctx.createBufferSource();
      rumbleSrc.buffer = this._getNoiseBuffer('brown');
      rumbleSrc.loop = true;
      const lowFilter = this.ctx.createBiquadFilter();
      lowFilter.type = 'lowpass';
      lowFilter.frequency.value = 180;
      const rumbleTrim = this.ctx.createGain();
      rumbleTrim.gain.value = 0.55;

      const crackleSrc = this.ctx.createBufferSource();
      crackleSrc.buffer = this._getNoiseBuffer('crackle');
      crackleSrc.loop = true;
      const hiFilter = this.ctx.createBiquadFilter();
      hiFilter.type = 'highpass';
      hiFilter.frequency.value = 2200;
      const crackleTrim = this.ctx.createGain();
      crackleTrim.gain.value = 0.3;

      rumbleSrc.connect(lowFilter);
      lowFilter.connect(rumbleTrim);
      rumbleTrim.connect(channelGain);

      crackleSrc.connect(hiFilter);
      hiFilter.connect(crackleTrim);
      crackleTrim.connect(channelGain);

      rumbleSrc.start();
      crackleSrc.start();
      nodes.push(rumbleSrc, lowFilter, rumbleTrim, crackleSrc, hiFilter, crackleTrim);
    } else if (id === 'bells') {
      const ringBell = () => {
        if (!this.ctx || !this.isPlaying || !this.activeSoundscapes.has('bells')) return;
        const t = this.ctx.currentTime || 0;
        const bellNotes = [432, 540, 648, 864];
        const fundamental = bellNotes[Math.floor(Math.random() * bellNotes.length)];
        const carrier = this.ctx.createOscillator();
        carrier.type = 'sine';
        carrier.frequency.setValueAtTime(fundamental, t);

        const overtone = this.ctx.createOscillator();
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(fundamental * 2.01, t);

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        if (typeof env.gain.exponentialRampToValueAtTime === 'function') {
          env.gain.exponentialRampToValueAtTime(0.24, t + 0.03);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
        } else {
          env.gain.value = 0.2;
        }

        const overtoneTrim = this.ctx.createGain();
        overtoneTrim.gain.value = 0.28;

        carrier.connect(env);
        overtone.connect(overtoneTrim);
        overtoneTrim.connect(env);
        env.connect(channelGain);

        carrier.start(t);
        overtone.start(t);
        try {
          carrier.stop(t + 3.3);
          overtone.stop(t + 3.3);
        } catch {}
      };
      ringBell();
      const timer = setInterval(ringBell, 4200);
      if (typeof timer.unref === 'function') timer.unref();
      timers.push(timer);
    } else {
      // 'pink' default
      const src = this.ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer('pink');
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;

      const trim = this.ctx.createGain();
      trim.gain.value = 0.45;

      src.connect(filter);
      filter.connect(trim);
      trim.connect(channelGain);
      src.start();
      nodes.push(src, filter, trim);
    }

    this.activeSoundscapes.set(id, { nodes, timers, channelGain });
  }

  _stopSoundscapeNode(id) {
    const entry = this.activeSoundscapes.get(id);
    if (!entry) return;
    this.activeSoundscapes.delete(id);
    for (const timer of entry.timers) {
      clearInterval(timer);
    }
    for (const node of entry.nodes) {
      try {
        if (typeof node.stop === 'function') node.stop();
      } catch {}
      try {
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch {}
    }
  }

  _syncSoundscapes() {
    if (!this.isPlaying || !this.ctx) return;
    for (const existingId of Array.from(this.activeSoundscapes.keys())) {
      if (!this.enabledSoundscapes.has(existingId)) {
        this._stopSoundscapeNode(existingId);
      }
    }
    for (const id of this.enabledSoundscapes) {
      if (!this.activeSoundscapes.has(id)) {
        this._startSoundscapeNode(id);
      }
    }
  }

  start() {
    const ctx = this._ensureContext();
    if (!ctx) {
      this.isPlaying = false;
      return false;
    }

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.startedAt = Date.now();
      this._buildCarrierNodes();
      this._syncSoundscapes();
      if (this._channel) {
        try {
          this._channel.postMessage({ type: 'audio-started', source: 'mindwave-embed' });
        } catch {}
      }
    }

    const now = ctx.currentTime || 0;
    if (this.masterGain?.gain) {
      if (typeof this.masterGain.gain.cancelScheduledValues === 'function') {
        this.masterGain.gain.cancelScheduledValues(now);
      }
      if (typeof this.masterGain.gain.setTargetAtTime === 'function') {
        this.masterGain.gain.setTargetAtTime(this.masterVolume, now, 0.12);
      } else {
        this.masterGain.gain.value = this.masterVolume;
      }
    }
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.ctx && this.masterGain?.gain) {
      const now = this.ctx.currentTime || 0;
      if (typeof this.masterGain.gain.cancelScheduledValues === 'function') {
        this.masterGain.gain.cancelScheduledValues(now);
      }
      if (typeof this.masterGain.gain.setTargetAtTime === 'function') {
        this.masterGain.gain.setTargetAtTime(0, now, 0.05);
      } else {
        this.masterGain.gain.value = 0;
      }
    }
    this._stopCarrierNodes();
    for (const id of Array.from(this.activeSoundscapes.keys())) {
      this._stopSoundscapeNode(id);
    }
  }

  setPreset(presetInput) {
    const preset = typeof presetInput === 'string' ? getMindWavePresetById(presetInput) : presetInput;
    if (!preset) return;
    this.baseHz = clamp(preset.baseHz ?? this.baseHz, 40, 1200);
    this.beatHz = clamp(preset.beatHz ?? this.beatHz, 0.5, 60);
    if (preset.audioMode && ['binaural', 'isochronic', 'mono'].includes(preset.audioMode)) {
      this.audioMode = preset.audioMode;
    }
    if (Number.isFinite(preset.beatsVolume)) this.setBeatsVolume(preset.beatsVolume);
    if (Number.isFinite(preset.atmosVolume)) this.setAtmosVolume(preset.atmosVolume);
    if (Array.isArray(preset.soundscapes)) {
      this.enabledSoundscapes = new Set(preset.soundscapes);
    }
    if (this.isPlaying) {
      this._buildCarrierNodes();
      this._syncSoundscapes();
    }
  }

  setFrequencies(baseHz, beatHz) {
    if (Number.isFinite(Number(baseHz))) this.baseHz = clamp(baseHz, 40, 1200);
    if (Number.isFinite(Number(beatHz))) this.beatHz = clamp(beatHz, 0.5, 60);
    if (this.isPlaying && this.ctx) {
      this._buildCarrierNodes();
    }
  }

  setAudioMode(mode) {
    if (!['binaural', 'isochronic', 'mono'].includes(mode)) return;
    this.audioMode = mode;
    if (this.isPlaying && this.ctx) {
      this._buildCarrierNodes();
    }
  }

  toggleSoundscape(id, forceState) {
    const shouldEnable = typeof forceState === 'boolean' ? forceState : !this.enabledSoundscapes.has(id);
    if (shouldEnable) {
      this.enabledSoundscapes.add(id);
    } else {
      this.enabledSoundscapes.delete(id);
    }
    if (this.isPlaying) {
      this._syncSoundscapes();
    }
    return shouldEnable;
  }

  setSoundscapes(ids) {
    this.enabledSoundscapes = new Set(Array.isArray(ids) ? ids : []);
    if (this.isPlaying) {
      this._syncSoundscapes();
    }
  }

  setMasterVolume(vol) {
    this.masterVolume = clamp(vol, 0, 1);
    if (this.ctx && this.masterGain?.gain && this.isPlaying) {
      const now = this.ctx.currentTime || 0;
      if (typeof this.masterGain.gain.setTargetAtTime === 'function') {
        this.masterGain.gain.setTargetAtTime(this.masterVolume, now, 0.05);
      } else {
        this.masterGain.gain.value = this.masterVolume;
      }
    }
  }

  setBeatsVolume(vol) {
    this.beatsVolume = clamp(vol, 0, 1);
    if (this.ctx && this.beatsGain?.gain) {
      const now = this.ctx.currentTime || 0;
      if (typeof this.beatsGain.gain.setTargetAtTime === 'function') {
        this.beatsGain.gain.setTargetAtTime(this.beatsVolume, now, 0.05);
      } else {
        this.beatsGain.gain.value = this.beatsVolume;
      }
    }
  }

  setAtmosVolume(vol) {
    this.atmosVolume = clamp(vol, 0, 1);
    if (this.ctx && this.atmosGain?.gain) {
      const now = this.ctx.currentTime || 0;
      if (typeof this.atmosGain.gain.setTargetAtTime === 'function') {
        this.atmosGain.gain.setTargetAtTime(this.atmosVolume, now, 0.05);
      } else {
        this.atmosGain.gain.value = this.atmosVolume;
      }
    }
  }

  getLevel(nowMs = Date.now()) {
    if (!this.isPlaying) return 0;
    const elapsedSec = Math.max(0, (nowMs - this.startedAt) / 1000);
    // Keep visual beat modulation comfortable (cap strobe feel around 6 Hz)
    const visualHz = Math.min(Math.max(this.beatHz, 0.5), 6);
    const wave = 0.5 + 0.5 * Math.sin(elapsedSec * visualHz * Math.PI * 2);
    return clamp(wave * Math.max(0.2, this.masterVolume), 0, 1);
  }

  dispose() {
    this.stop();
    if (this._channel) {
      try {
        this._channel.close();
      } catch {}
      this._channel = null;
    }
    this.noiseBuffers.clear();
    if (this.ctx && typeof this.ctx.close === 'function') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.compressor = null;
    this.masterGain = null;
    this.beatsGain = null;
    this.atmosGain = null;
  }
}
