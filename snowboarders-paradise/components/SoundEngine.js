// Procedural Web Audio API Sound Engine for Snowboarder's Paradise
// 100% Native synthesis - Zero external audio file downloads or network latency

class AlpineSoundEngine {
  constructor() {
    this.ctx = null;
    this.isInitialized = false;

    // Continuous sound nodes
    this.carveGain = null;
    this.carveFilter = null;
    this.carveSource = null;

    this.windGain = null;
    this.windFilter = null;
    this.windSource = null;

    this.iceGain = null;
    this.iceFilter = null;
    this.iceSource = null;

    // Additional nodes for Rail Grind, Boost, Avalanche & Drone
    this.grindGain = null;
    this.grindFilter = null;
    this.grindSource = null;

    this.boostGain = null;
    this.boostFilter = null;
    this.boostSource = null;

    this.avalancheGain = null;
    this.avalancheFilter = null;
    this.avalancheSource = null;

    this.droneGain = null;
    this.droneOsc = null;

    // Snowmobile 2-stroke engine nodes
    this.snowmobileGain = null;
    this.snowmobileOsc = null;
    this.snowmobileSubOsc = null;
    this.snowmobileFilter = null;

    this.masterGain = null;
  }

  init() {
    if (this.isInitialized) return;
    try {
      const AudioContext = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
      if (!AudioContext) return;
      this.ctx = new AudioContext();

      // Master output
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.75, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // 1. CARVE NOISE GENERATOR (Filtered White Noise for Snow Edge Bite)
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      this.carveSource = this.ctx.createBufferSource();
      this.carveSource.buffer = noiseBuffer;
      this.carveSource.loop = true;

      this.carveFilter = this.ctx.createBiquadFilter();
      this.carveFilter.type = 'bandpass';
      this.carveFilter.frequency.setValueAtTime(450, this.ctx.currentTime);
      this.carveFilter.Q.setValueAtTime(2.2, this.ctx.currentTime);

      this.carveGain = this.ctx.createGain();
      this.carveGain.gain.setValueAtTime(0.0, this.ctx.currentTime);

      this.carveSource.connect(this.carveFilter);
      this.carveFilter.connect(this.carveGain);
      this.carveGain.connect(this.masterGain);
      this.carveSource.start(0);

      // 2. WIND ROAR GENERATOR (Lowpass Pink/Brown Noise)
      const windBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const windOut = windBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.0990460;
        b1 = 0.96300 * b1 + white * 0.1606500;
        b2 = 0.57000 * b2 + white * 0.5626000;
        windOut[i] = (b0 + b1 + b2) * 0.18;
      }

      this.windSource = this.ctx.createBufferSource();
      this.windSource.buffer = windBuffer;
      this.windSource.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'lowpass';
      this.windFilter.frequency.setValueAtTime(180, this.ctx.currentTime);

      this.windGain = this.ctx.createGain();
      this.windGain.gain.setValueAtTime(0.05, this.ctx.currentTime);

      this.windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      this.windSource.start(0);

      // 3. ICE BRAKING CHATTER (High-frequency crunchy edge scrape)
      this.iceSource = this.ctx.createBufferSource();
      this.iceSource.buffer = noiseBuffer;
      this.iceSource.loop = true;

      this.iceFilter = this.ctx.createBiquadFilter();
      this.iceFilter.type = 'highpass';
      this.iceFilter.frequency.setValueAtTime(1400, this.ctx.currentTime);

      this.iceGain = this.ctx.createGain();
      this.iceGain.gain.setValueAtTime(0.0, this.ctx.currentTime);

      this.iceSource.connect(this.iceFilter);
      this.iceFilter.connect(this.iceGain);
      this.iceGain.connect(this.masterGain);
      this.iceSource.start(0);

      // 4. RAIL & LOG GRIND NOISE (Metallic/Wood high-frequency scrape)
      this.grindSource = this.ctx.createBufferSource();
      this.grindSource.buffer = noiseBuffer;
      this.grindSource.loop = true;
      this.grindFilter = this.ctx.createBiquadFilter();
      this.grindFilter.type = 'bandpass';
      this.grindFilter.frequency.setValueAtTime(1850, this.ctx.currentTime);
      this.grindFilter.Q.setValueAtTime(3.5, this.ctx.currentTime);
      this.grindGain = this.ctx.createGain();
      this.grindGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.grindSource.connect(this.grindFilter);
      this.grindFilter.connect(this.grindGain);
      this.grindGain.connect(this.masterGain);
      this.grindSource.start(0);

      // 5. TURBO BOOST JET WHOOSH (Resonant high-speed air stream)
      this.boostSource = this.ctx.createBufferSource();
      this.boostSource.buffer = windBuffer;
      this.boostSource.loop = true;
      this.boostFilter = this.ctx.createBiquadFilter();
      this.boostFilter.type = 'bandpass';
      this.boostFilter.frequency.setValueAtTime(950, this.ctx.currentTime);
      this.boostFilter.Q.setValueAtTime(2.0, this.ctx.currentTime);
      this.boostGain = this.ctx.createGain();
      this.boostGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.boostSource.connect(this.boostFilter);
      this.boostFilter.connect(this.boostGain);
      this.boostGain.connect(this.masterGain);
      this.boostSource.start(0);

      // 6. AVALANCHE SUB-BASS RUMBLE (Low rumble noise)
      this.avalancheSource = this.ctx.createBufferSource();
      this.avalancheSource.buffer = windBuffer;
      this.avalancheSource.loop = true;
      this.avalancheFilter = this.ctx.createBiquadFilter();
      this.avalancheFilter.type = 'lowpass';
      this.avalancheFilter.frequency.setValueAtTime(90, this.ctx.currentTime);
      this.avalancheGain = this.ctx.createGain();
      this.avalancheGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.avalancheSource.connect(this.avalancheFilter);
      this.avalancheFilter.connect(this.avalancheGain);
      this.avalancheGain.connect(this.masterGain);
      this.avalancheSource.start(0);

      // 7. DRONE MOTOR HUM (PWM oscillator for escort drone)
      this.droneOsc = this.ctx.createOscillator();
      this.droneOsc.type = 'sawtooth';
      this.droneOsc.frequency.setValueAtTime(320, this.ctx.currentTime);
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.droneOsc.connect(this.droneGain);
      this.droneGain.connect(this.masterGain);
      this.droneOsc.start(0);

      // 8. SNOWMOBILE 2-STROKE ENGINE (Dual Sawtooth + Triangle modulated by throttle)
      this.snowmobileOsc = this.ctx.createOscillator();
      this.snowmobileOsc.type = 'sawtooth';
      this.snowmobileOsc.frequency.setValueAtTime(65, this.ctx.currentTime);
      this.snowmobileSubOsc = this.ctx.createOscillator();
      this.snowmobileSubOsc.type = 'triangle';
      this.snowmobileSubOsc.frequency.setValueAtTime(32.5, this.ctx.currentTime);
      this.snowmobileFilter = this.ctx.createBiquadFilter();
      this.snowmobileFilter.type = 'lowpass';
      this.snowmobileFilter.frequency.setValueAtTime(260, this.ctx.currentTime);
      this.snowmobileGain = this.ctx.createGain();
      this.snowmobileGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.snowmobileOsc.connect(this.snowmobileFilter);
      this.snowmobileSubOsc.connect(this.snowmobileFilter);
      this.snowmobileFilter.connect(this.snowmobileGain);
      this.snowmobileGain.connect(this.masterGain);
      this.snowmobileOsc.start(0);
      this.snowmobileSubOsc.start(0);

      this.isInitialized = true;
    } catch (e) {
      console.warn('AudioContext not allowed or supported yet', e);
    }
  }

  ensureContext() {
    if (!this.isInitialized) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Called every frame from useFrame with current player state
  updateContinuous({ 
    speed = 0, 
    isAirborne = false, 
    isBraking = false, 
    carveRoll = 0, 
    isGrinding = false, 
    isBoosting = false, 
    avalancheDist = null, 
    droneActive = false,
    timeScale = 1.0 
  }) {
    if (!this.isInitialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Wind Volume & Frequency scales directly with speed
    const normalizedSpeed = Math.min(1.0, speed / 80);
    const targetWindGain = isAirborne ? 0.35 + normalizedSpeed * 0.35 : 0.05 + normalizedSpeed * 0.55;
    const targetWindFreq = (160 + normalizedSpeed * 950) * Math.min(1.0, timeScale);
    this.windGain.gain.setTargetAtTime(targetWindGain, now, 0.08);
    this.windFilter.frequency.setTargetAtTime(targetWindFreq, now, 0.08);

    // 2. Carving Sound: louder when on snow, scales with speed and edge angle
    if (!isAirborne && !isGrinding && speed > 5) {
      const edgeIntensity = Math.abs(carveRoll) / 0.24; // 0 to 1
      const targetCarveGain = Math.min(0.7, (speed / 60) * 0.35 + edgeIntensity * 0.35);
      const targetCarveFreq = (380 + edgeIntensity * 450 + normalizedSpeed * 200) * timeScale;
      this.carveGain.gain.setTargetAtTime(targetCarveGain, now, 0.05);
      this.carveFilter.frequency.setTargetAtTime(targetCarveFreq, now, 0.05);
    } else {
      this.carveGain.gain.setTargetAtTime(0.0, now, 0.05);
    }

    // 3. Ice Braking Chatter (Hockey Stop S Key)
    if (!isAirborne && !isGrinding && isBraking && speed > 8) {
      const targetIceGain = Math.min(0.65, speed / 40);
      this.iceGain.gain.setTargetAtTime(targetIceGain, now, 0.04);
    } else {
      this.iceGain.gain.setTargetAtTime(0.0, now, 0.06);
    }

    // 4. Rail & Log Grinding Continuous Scrape
    if (this.grindGain && this.grindFilter) {
      if (isGrinding) {
        const targetGrindGain = Math.min(0.85, 0.35 + (speed / 50) * 0.45);
        const targetGrindFreq = 1600 + (speed / 50) * 800;
        this.grindGain.gain.setTargetAtTime(targetGrindGain, now, 0.03);
        this.grindFilter.frequency.setTargetAtTime(targetGrindFreq, now, 0.03);
      } else {
        this.grindGain.gain.setTargetAtTime(0.0, now, 0.04);
      }
    }

    // 5. Turbo Boost Jet Whoosh
    if (this.boostGain && this.boostFilter) {
      if (isBoosting) {
        this.boostGain.gain.setTargetAtTime(0.75, now, 0.06);
        this.boostFilter.frequency.setTargetAtTime(1400, now, 0.08);
      } else {
        this.boostGain.gain.setTargetAtTime(0.0, now, 0.08);
      }
    }

    // 6. Avalanche Sub-Bass Rumble
    if (this.avalancheGain && this.avalancheFilter) {
      if (avalancheDist !== null && avalancheDist < 350) {
        const proximity = Math.max(0, 1.0 - (avalancheDist / 350));
        const targetAvGain = Math.min(0.9, proximity * 0.85);
        const targetAvFreq = 65 + proximity * 120;
        this.avalancheGain.gain.setTargetAtTime(targetAvGain, now, 0.08);
        this.avalancheFilter.frequency.setTargetAtTime(targetAvFreq, now, 0.08);
      } else {
        this.avalancheGain.gain.setTargetAtTime(0.0, now, 0.12);
      }
    }

    // 7. Drone Motor Hum
    if (this.droneGain && this.droneOsc) {
      if (droneActive) {
        this.droneGain.gain.setTargetAtTime(0.18, now, 0.1);
        const targetDroneFreq = 280 + Math.sin(now * 8) * 15;
        this.droneOsc.frequency.setTargetAtTime(targetDroneFreq, now, 0.05);
      } else {
        this.droneGain.gain.setTargetAtTime(0.0, now, 0.1);
      }
    }

    // 8. Airtime & Bullet-Time Master Modulation
    let targetMaster = isAirborne ? 0.6 : 0.85;
    if (timeScale < 0.8) {
      targetMaster *= 0.7; // Dampened bullet time atmosphere
    }
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.1);
  }

  // ONE-SHOT PROCEDURAL SOUND EFFECTS

  // Heavy Snow Stomp upon landing
  playStomp(intensity = 1.0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Sub-bass thump
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);

    oscGain.gain.setValueAtTime(Math.min(1.0, 0.6 * intensity), now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);

    // Snow crunch burst
    const dur = 0.28;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const out = buf.getChannelData(0);
    for (let i = 0; i < out.length; i++) {
      out[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.08));
    }
    const crunch = this.ctx.createBufferSource();
    crunch.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);

    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(0.7 * intensity, now);
    cGain.gain.exponentialRampToValueAtTime(0.01, now + dur);

    crunch.connect(filter);
    filter.connect(cGain);
    cGain.connect(this.masterGain);
    crunch.start(now);
  }

  // Perfect Stomp Harmonic Chime & Sub-bass Punch
  playPerfectLanding() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      gain.gain.setValueAtTime(0.35 / (idx + 1), now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.5);
    });
  }

  // Edge Catch Harsh Skid SFX
  playEdgeCatch() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.4;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const out = buf.getChannelData(0);
    for (let i = 0; i < out.length; i++) {
      out[i] = (Math.random() * 2 - 1) * Math.sin(i * 0.3) * Math.exp(-i / (this.ctx.sampleRate * 0.15));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(4.0, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  // Spring Pop on jumping
  playPop() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.12);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Melee Punch Hit
  playPunch(comboIndex = 0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = comboIndex === 3 ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(140 + comboIndex * 25, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.18);

    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  // Snowball Throw Whoosh
  playSnowballThrow() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.16);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  // Snowball Hit Splat & Chime
  playSnowballHit() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Splat
    const dur = 0.2;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const out = buf.getChannelData(0);
    for (let i = 0; i < out.length; i++) {
      out[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.05));
    }
    const splat = this.ctx.createBufferSource();
    splat.buffer = buf;
    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.7, now);
    sGain.gain.exponentialRampToValueAtTime(0.01, now + dur);
    splat.connect(sGain);
    sGain.connect(this.masterGain);
    splat.start(now);

    // Score Chime
    const osc = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1320, now + 0.08);

    cGain.gain.setValueAtTime(0.35, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(cGain);
    cGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // Giant Slab Avalanche Fracture Crack
  playAvalancheCrack() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Sub-bass fracture boom
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.85);
    oGain.gain.setValueAtTime(0.9, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc.connect(oGain);
    oGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.3);

    // Crack noise snap
    const dur = 0.6;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const out = buf.getChannelData(0);
    for (let i = 0; i < out.length; i++) {
      out[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.12));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const nFilter = this.ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(320, now);
    nFilter.Q.setValueAtTime(1.5, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.85, now);
    nGain.gain.exponentialRampToValueAtTime(0.01, now + dur);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  // Slalom Speed Gate Passing Chime
  playGateChime() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1174, now); // D6
    osc.frequency.setValueAtTime(1760, now + 0.06); // A6
    gGain.gain.setValueAtTime(0.4, now);
    gGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gGain);
    gGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  // Rail Mount Clack
  playGrindLand() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // Rail Pop Dismount
  playGrindDismount() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.1);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  // Ski Pole Weapon Melee Swipe
  playSkiPoleSwipe() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.18);
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  // Remote Rider Passing Carve Whoosh with 3D Distance Attenuation & Stereo Pan
  playRemoteCarvePass(distance = 5, pan = 0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0, Math.min(1, 1 - distance / 25));
    if (atten <= 0.02) return;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(450, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + 0.25);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.6);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25 * atten, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(240, now + 0.25);
    osc.frequency.linearRampToValueAtTime(90, now + 0.65);

    osc.connect(filter);
    filter.connect(gain);

    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      gain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      gain.connect(this.masterGain);
    }

    osc.start(now);
    osc.stop(now + 0.7);
  }

  // Camera Snapshot Shutter Click (Replay Photo Mode)
  playCameraShutter() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.05);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Skier Beatdown Smackdown Thud
  playSmackdownHit() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Skier Snow Burial Muffled Woosh & Snow Poof
  playSnowBurial() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.35);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);
    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  // Gear Loot Pickup Crystalline Chime
  playLootPickup() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [1318.5, 1760.0, 2637.0].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      gain.gain.setValueAtTime(0.35, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.3);
    });
  }

  // Rare 18K Solid Gold Chain Snatch Jackpot Shimmer
  playGoldChainPickup() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // 5-harmonic luxury golden chime cascade (C6, E6, G6, B6, E7)
    [1046.5, 1318.5, 1567.9, 1975.5, 2637.0].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.035);
      gain.gain.setValueAtTime(0.42, now + idx * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.42);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.035);
      osc.stop(now + idx * 0.035 + 0.45);
    });
  }

  // Sterling Silver Chain Snatch Metallic Clink
  playSilverChainPickup() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [1318.5, 1661.2, 2217.4].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      gain.gain.setValueAtTime(0.38, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.3);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.32);
    });
  }

  // Procedural Binaural Frequency Synthesis (Alpha 10Hz, Beta 20Hz, Gamma 35Hz, Theta 6Hz)
  startBinauralBeats(preset = 'ALPHA', volume = 0.22) {
    this.ensureContext();
    if (!this.ctx) return;
    this.stopBinauralBeats();

    const presets = {
      ALPHA: { carrier: 210, diff: 10 },
      BETA: { carrier: 200, diff: 20 },
      GAMMA: { carrier: 195, diff: 35 },
      THETA: { carrier: 216, diff: 6 },
    };
    const cfg = presets[preset] || presets.ALPHA;

    this.binauralGain = this.ctx.createGain();
    this.binauralGain.gain.setValueAtTime(volume, this.ctx.currentTime);

    // Left Ear Carrier
    this.binauralLeftOsc = this.ctx.createOscillator();
    this.binauralLeftOsc.type = 'sine';
    this.binauralLeftOsc.frequency.setValueAtTime(cfg.carrier, this.ctx.currentTime);

    // Right Ear Carrier + Delta
    this.binauralRightOsc = this.ctx.createOscillator();
    this.binauralRightOsc.type = 'sine';
    this.binauralRightOsc.frequency.setValueAtTime(cfg.carrier + cfg.diff, this.ctx.currentTime);

    if (this.ctx.createStereoPanner) {
      const panL = this.ctx.createStereoPanner();
      panL.pan.setValueAtTime(-1, this.ctx.currentTime);
      this.binauralLeftOsc.connect(panL);
      panL.connect(this.binauralGain);

      const panR = this.ctx.createStereoPanner();
      panR.pan.setValueAtTime(1, this.ctx.currentTime);
      this.binauralRightOsc.connect(panR);
      panR.connect(this.binauralGain);
    } else {
      this.binauralLeftOsc.connect(this.binauralGain);
      this.binauralRightOsc.connect(this.binauralGain);
    }

    this.binauralGain.connect(this.masterGain);
    this.binauralLeftOsc.start();
    this.binauralRightOsc.start();
    this.activeBinauralPreset = preset;
  }

  stopBinauralBeats() {
    if (this.binauralLeftOsc) {
      try { this.binauralLeftOsc.stop(); this.binauralLeftOsc.disconnect(); } catch (_) {}
      this.binauralLeftOsc = null;
    }
    if (this.binauralRightOsc) {
      try { this.binauralRightOsc.stop(); this.binauralRightOsc.disconnect(); } catch (_) {}
      this.binauralRightOsc = null;
    }
    if (this.binauralGain) {
      try { this.binauralGain.disconnect(); } catch (_) {}
      this.binauralGain = null;
    }
    this.activeBinauralPreset = null;
  }

  isBinauralActive() {
    return !!this.activeBinauralPreset;
  }

  toggleBinauralBeats(preset = 'ALPHA') {
    if (this.isBinauralActive()) {
      this.stopBinauralBeats();
      return false;
    } else {
      this.startBinauralBeats(preset);
      return true;
    }
  }

  // Continuous Snowmobile 2-Stroke Engine Update
  updateSnowmobileEngine({ speed = 0, isMounted = false, isBoosting = false }) {
    this.ensureContext();
    if (!this.ctx || !this.snowmobileGain) return;
    const now = this.ctx.currentTime;
    if (!isMounted) {
      this.snowmobileGain.gain.setTargetAtTime(0.0, now, 0.1);
      return;
    }
    const targetFreq = 58 + Math.min(speed, 140) * 1.8 + (isBoosting ? 45 : 0);
    this.snowmobileOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.snowmobileSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.08);
    this.snowmobileFilter.frequency.setTargetAtTime(220 + targetFreq * 2.6, now, 0.08);
    const targetVol = isMounted ? 0.35 + (speed / 140) * 0.28 : 0.0;
    this.snowmobileGain.gain.setTargetAtTime(targetVol, now, 0.08);
  }

  // Avalanche Control Howitzer Mortar Explosion Boom
  playMortarExplosion() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Sub-bass shockwave oscillator (48Hz dropping to 14Hz)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(48, now);
    subOsc.frequency.exponentialRampToValueAtTime(14, now + 0.8);
    subGain.gain.setValueAtTime(0.9, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + 1.25);

    // Blast wave noise punch
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.6);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.15));
    }
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(60, now + 0.6);
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.8, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noiseSrc.start(now);
  }

  // Wooden Ski Boundary Fence Shatter Splinter Crunch
  playFenceShatter() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [420, 280, 160].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.025);
      osc.frequency.exponentialRampToValueAtTime(50, now + idx * 0.025 + 0.14);
      gain.gain.setValueAtTime(0.5, now + idx * 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.025 + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.025);
      osc.stop(now + idx * 0.025 + 0.18);
    });
  }

  // Backcountry Pawn Shop Mechanical Cash Register Bell
  playCashRegister() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Mechanical drawer slide
    const slideOsc = this.ctx.createOscillator();
    const slideGain = this.ctx.createGain();
    slideOsc.type = 'sine';
    slideOsc.frequency.setValueAtTime(520, now);
    slideOsc.frequency.setValueAtTime(680, now + 0.06);
    slideGain.gain.setValueAtTime(0.3, now);
    slideGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    slideOsc.connect(slideGain);
    slideGain.connect(this.masterGain);
    slideOsc.start(now);
    slideOsc.stop(now + 0.13);

    // High brass bell ring (C7 2093Hz + E7 2637Hz)
    [2093.0, 2637.0].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.08 + idx * 0.02);
      gain.gain.setValueAtTime(0.4, now + 0.08 + idx * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08 + idx * 0.02 + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + 0.08 + idx * 0.02);
      osc.stop(now + 0.08 + idx * 0.02 + 0.48);
    });
  }

  // SSX Tricky Overdrive Activation Powerup Surge
  playOverdriveSurge() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.4);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  // Gondola Pneumatic Door Slide & Mechanical Latch
  playGondolaEnter() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Air release hiss
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.08));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.value = 3.0;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    // Mechanical latch clack
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.22);
    oscGain.gain.setValueAtTime(0.35, now + 0.12);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now + 0.12);
    osc.stop(now + 0.26);
  }

  // Gondola Roller Sheave Clatter (Crossing pylon tower wheels)
  playGondolaTowerPass() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // 4 rhythmic metal wheel clatters
    [0.0, 0.08, 0.15, 0.22].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(320 + idx * 30, now + offset);
      osc.frequency.exponentialRampToValueAtTime(160, now + offset + 0.04);
      gain.gain.setValueAtTime(0.25, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.05);
    });
  }

  // Continuous Gondola Steel Cable Resonant Drone & Wind Draft
  updateGondolaCableAudio({ isRiding, speed = 6 }) {
    this.ensureContext();
    if (!this.ctx) return;
    if (isRiding) {
      if (!this.gondolaOsc) {
        this.gondolaOsc = this.ctx.createOscillator();
        this.gondolaGain = this.ctx.createGain();
        this.gondolaFilter = this.ctx.createBiquadFilter();
        this.gondolaOsc.type = 'sawtooth';
        this.gondolaOsc.frequency.setValueAtTime(82, this.ctx.currentTime);
        this.gondolaFilter.type = 'lowpass';
        this.gondolaFilter.frequency.setValueAtTime(350, this.ctx.currentTime);
        this.gondolaGain.gain.setValueAtTime(0.01, this.ctx.currentTime);
        this.gondolaOsc.connect(this.gondolaFilter);
        this.gondolaFilter.connect(this.gondolaGain);
        this.gondolaGain.connect(this.masterGain);
        this.gondolaOsc.start();
      }
      const now = this.ctx.currentTime;
      const targetGain = 0.18;
      this.gondolaGain.gain.setTargetAtTime(targetGain, now, 0.1);
      this.gondolaOsc.frequency.setTargetAtTime(75 + speed * 3, now, 0.1);
    } else if (this.gondolaGain) {
      this.gondolaGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.1);
    }
  }

  // Ski Patrol Siren (Two-Tone Police Wail)
  playPatrolSiren() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(650, now);
    osc.frequency.linearRampToValueAtTime(920, now + 0.35);
    osc.frequency.linearRampToValueAtTime(650, now + 0.7);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.05);
    gain.gain.setValueAtTime(0.25, now + 0.6);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.75);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  updatePatrolSirenLoop(active = false, volume = 0.2) {
    this.ensureContext();
    if (!this.ctx) return;
    if (active) {
      if (!this.sirenLoopOsc) {
        this.sirenLoopOsc = this.ctx.createOscillator();
        this.sirenLfo = this.ctx.createOscillator();
        this.sirenLfoGain = this.ctx.createGain();
        this.sirenGain = this.ctx.createGain();

        this.sirenLoopOsc.type = 'sawtooth';
        this.sirenLoopOsc.frequency.setValueAtTime(750, this.ctx.currentTime);

        this.sirenLfo.type = 'sine';
        this.sirenLfo.frequency.setValueAtTime(1.5, this.ctx.currentTime);
        this.sirenLfoGain.gain.setValueAtTime(220, this.ctx.currentTime);

        this.sirenLfo.connect(this.sirenLoopOsc.frequency);
        this.sirenGain.gain.setValueAtTime(0.001, this.ctx.currentTime);

        this.sirenLoopOsc.connect(this.sirenGain);
        this.sirenGain.connect(this.masterGain);

        this.sirenLoopOsc.start();
        this.sirenLfo.start();
      }
      this.sirenGain.gain.setTargetAtTime(Math.min(volume, 0.3), this.ctx.currentTime, 0.1);
    } else if (this.sirenGain) {
      this.sirenGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.1);
    }
  }

  // Superpipe / Base Village Stadium Crowd Cheering
  playCrowdCheer(duration = 2.5) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.linearRampToValueAtTime(1400, now + duration * 0.4);
    filter.frequency.exponentialRampToValueAtTime(600, now + duration);
    filter.Q.setValueAtTime(2.5, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.3);
    gain.gain.setValueAtTime(0.28, now + duration * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    for (let w = 0; w < 3; w++) {
      const whistleOsc = this.ctx.createOscillator();
      const whistleGain = this.ctx.createGain();
      const wStart = now + 0.1 + w * 0.35 + Math.random() * 0.1;
      whistleOsc.type = 'sine';
      whistleOsc.frequency.setValueAtTime(1800 + Math.random() * 500, wStart);
      whistleOsc.frequency.exponentialRampToValueAtTime(2600 + Math.random() * 400, wStart + 0.4);
      whistleGain.gain.setValueAtTime(0.001, wStart);
      whistleGain.gain.linearRampToValueAtTime(0.08, wStart + 0.05);
      whistleGain.gain.exponentialRampToValueAtTime(0.001, wStart + 0.45);
      whistleOsc.connect(whistleGain);
      whistleGain.connect(this.masterGain);
      whistleOsc.start(wStart);
      whistleOsc.stop(wStart + 0.5);
    }

    noise.start(now);
    noise.stop(now + duration);
  }

  // Yeti Monster Sub-Bass Roar & Boulders
  playYetiRoar() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(75, now);
    osc1.frequency.exponentialRampToValueAtTime(42, now + 1.2);
    osc2.frequency.setValueAtTime(80, now);
    osc2.frequency.exponentialRampToValueAtTime(38, now + 1.2);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.linearRampToValueAtTime(550, now + 0.25);
    filter.frequency.exponentialRampToValueAtTime(120, now + 1.2);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.45, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.35);
    osc2.stop(now + 1.35);
  }

  playBoulderImpact() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(25, now + 0.45);
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Base Village DJ Turntables: 4 Procedural Generative Styles
  startDJTrack(style = 'SYNTHWAVE') {
    this.stopDJTrack();
    this.ensureContext();
    if (!this.ctx) return;
    this.activeDJStyle = style;
    this.djPlaying = true;
    let step = 0;
    const bpm = style === 'LOFI' ? 84 : style === 'SYNTHWAVE' ? 116 : style === 'DNB' ? 172 : 128;
    const stepInterval = (60 / bpm) / 4;

    this.djTimer = setInterval(() => {
      if (!this.djPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (step % 4 === 0 || (style === 'DNB' && (step === 0 || step === 10))) {
        const kOsc = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kOsc.frequency.setValueAtTime(style === 'TECHNO' ? 140 : 110, now);
        kOsc.frequency.exponentialRampToValueAtTime(32, now + 0.12);
        kGain.gain.setValueAtTime(0.35, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        kOsc.connect(kGain);
        kGain.connect(this.masterGain);
        kOsc.start(now);
        kOsc.stop(now + 0.15);
      }
      if (step % 2 === 1 || style === 'DNB' || style === 'TECHNO') {
        const hOsc = this.ctx.createOscillator();
        const hFilter = this.ctx.createBiquadFilter();
        const hGain = this.ctx.createGain();
        hOsc.type = 'sawtooth';
        hOsc.frequency.setValueAtTime(4500 + Math.random() * 1500, now);
        hFilter.type = 'highpass';
        hFilter.frequency.setValueAtTime(6000, now);
        hGain.gain.setValueAtTime(step % 4 === 2 ? 0.09 : 0.04, now);
        hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
        hOsc.connect(hFilter);
        hFilter.connect(hGain);
        hGain.connect(this.masterGain);
        hOsc.start(now);
        hOsc.stop(now + 0.06);
      }
      if (step % 4 === 0) {
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        const notes = style === 'SYNTHWAVE' ? [55, 65.4, 73.4, 49] : style === 'LOFI' ? [65.4, 77.8, 87.3, 58.3] : [43.6, 49, 58.2, 38.9];
        const pitch = notes[Math.floor(step / 4) % notes.length];
        bOsc.type = style === 'SYNTHWAVE' ? 'sawtooth' : 'triangle';
        bOsc.frequency.setValueAtTime(pitch, now);
        bGain.gain.setValueAtTime(0.2, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + stepInterval * 3.5);
        bOsc.connect(bGain);
        bGain.connect(this.masterGain);
        bOsc.start(now);
        bOsc.stop(now + stepInterval * 3.8);
      }
      step = (step + 1) % 16;
    }, stepInterval * 1000);
  }

  stopDJTrack() {
    this.djPlaying = false;
    if (this.djTimer) {
      clearInterval(this.djTimer);
      this.djTimer = null;
    }
    this.activeDJStyle = null;
  }

  // Gamepad Vibration Haptics Trigger
  triggerHaptic(intensity = 'medium', duration = 120) {
    if (typeof navigator !== 'undefined' && navigator.getGamepads) {
      try {
        const pads = navigator.getGamepads();
        for (let i = 0; i < pads.length; i++) {
          const pad = pads[i];
          if (pad && pad.vibrationActuator && pad.vibrationActuator.playEffect) {
            const strong = intensity === 'heavy' ? 0.9 : intensity === 'medium' ? 0.5 : 0.2;
            const weak = intensity === 'heavy' ? 0.7 : intensity === 'medium' ? 0.4 : 0.15;
            pad.vibrationActuator.playEffect('dual-rumble', {
              startDelay: 0,
              duration: duration,
              weakMagnitude: weak,
              strongMagnitude: strong
            }).catch(() => {});
          }
        }
      } catch (_) {}
    }
  }

  // Alpine Rescue Dog Bark (Synthesized based on breed pitch)
  playDogBark(breed = 'saint_bernard') {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    const isHeavy = breed === 'bullmastiff' || breed === 'cane_corso' || breed === 'saint_bernard';
    const isMediumHeavy = breed === 'bernese' || breed === 'german_shepherd' || breed === 'akita';
    const isAthletic = breed === 'golden_retriever' || breed === 'doberman';
    const baseFreq = isHeavy ? 140 : isMediumHeavy ? 185 : isAthletic ? 240 : 310;
    const dropFreq = isHeavy ? 65 : isMediumHeavy ? 90 : isAthletic ? 120 : 160;

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(dropFreq, now + 0.18);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isHeavy ? 550 : isMediumHeavy ? 750 : isAthletic ? 1050 : 1400, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.18);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Snow Digging Pawing Sound
  playDogDig() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.14);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(450, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(now);
    noise.stop(now + 0.14);
  }

  // Alpine Marmot Piercing Warning Whistle
  playMarmotWhistle() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(3100, now);
    osc.frequency.linearRampToValueAtTime(3400, now + 0.12);
    osc.frequency.linearRampToValueAtTime(2950, now + 0.35);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.03);
    gain.gain.setValueAtTime(0.25, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.42);
  }

  // Soaring Golden Eagle Screech
  playEagleScreech() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1900, now);
    osc.frequency.linearRampToValueAtTime(2900, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.6);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(3.0, now);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.7);
  }

  // Olympic K-185 Ski Jump Launch Table Pop
  playSkiJumpLaunch() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.25);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  // Wingsuit High-Velocity Wind Rush Loop
  updateWingsuitAudio(active = false, speed = 120) {
    this.ensureContext();
    if (!this.ctx) return;
    if (active) {
      if (!this.wingsuitNoise) {
        const bufferSize = this.ctx.sampleRate * 2;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        this.wingsuitNoise = this.ctx.createBufferSource();
        this.wingsuitNoise.buffer = noiseBuffer;
        this.wingsuitNoise.loop = true;

        this.wingsuitFilter = this.ctx.createBiquadFilter();
        this.wingsuitFilter.type = 'bandpass';
        this.wingsuitFilter.frequency.setValueAtTime(600, this.ctx.currentTime);
        this.wingsuitFilter.Q.setValueAtTime(1.2, this.ctx.currentTime);

        this.wingsuitGain = this.ctx.createGain();
        this.wingsuitGain.gain.setValueAtTime(0.001, this.ctx.currentTime);

        this.wingsuitNoise.connect(this.wingsuitFilter);
        this.wingsuitFilter.connect(this.wingsuitGain);
        this.wingsuitGain.connect(this.masterGain);
        this.wingsuitNoise.start();
      }
      const targetGain = Math.min(0.35, 0.1 + (speed / 180) * 0.25);
      const targetFreq = 400 + (speed / 180) * 1200;
      this.wingsuitGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.1);
      this.wingsuitFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
    } else if (this.wingsuitGain) {
      this.wingsuitGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
    }
  }

  // Snowcat PistenBully Twin-Diesel & Hydraulic Plow Audio
  updateSnowcatDieselAudio(speed = 0, isMounted = false, isPlowing = false) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (isMounted) {
      if (!this.snowcatOsc) {
        this.snowcatOsc = this.ctx.createOscillator();
        this.snowcatOsc.type = 'sawtooth';
        this.snowcatSubOsc = this.ctx.createOscillator();
        this.snowcatSubOsc.type = 'triangle';

        this.snowcatFilter = this.ctx.createBiquadFilter();
        this.snowcatFilter.type = 'lowpass';
        this.snowcatFilter.frequency.setValueAtTime(280, now);

        this.snowcatGain = this.ctx.createGain();
        this.snowcatGain.gain.setValueAtTime(0.001, now);

        this.snowcatOsc.connect(this.snowcatFilter);
        this.snowcatSubOsc.connect(this.snowcatFilter);
        this.snowcatFilter.connect(this.snowcatGain);
        this.snowcatGain.connect(this.masterGain);

        this.snowcatOsc.start();
        this.snowcatSubOsc.start();
      }
      const normSpeed = Math.min(1.0, Math.max(0, speed / 55));
      const targetFreq = 42 + normSpeed * 48 + (isPlowing ? 12 : 0);
      const targetGain = Math.min(0.42, 0.2 + normSpeed * 0.2 + (isPlowing ? 0.08 : 0));
      this.snowcatOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.snowcatSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.08);
      this.snowcatFilter.frequency.setTargetAtTime(220 + normSpeed * 320, now, 0.1);
      this.snowcatGain.gain.setTargetAtTime(targetGain, now, 0.1);
    } else if (this.snowcatGain) {
      this.snowcatGain.gain.setTargetAtTime(0.0001, now, 0.15);
    }
  }

  // Corduroy Groomed Track High-Speed Carving Tone
  playCorduroyCarve() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.14);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(3.5, now);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  // BCA Digital Avalanche Transceiver Acoustic Pulse
  playBeaconBeep(dist = 25) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const freq = Math.min(2200, 950 + Math.max(0, 35 - dist) * 36);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  // Category 5 Whiteout Blizzard Howling Storm Audio
  updateBlizzardAudio(active = false, intensity = 0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (active && intensity > 0.05) {
      if (!this.blizzardSource) {
        const bufferSize = this.ctx.sampleRate * 2;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        this.blizzardSource = this.ctx.createBufferSource();
        this.blizzardSource.buffer = noiseBuffer;
        this.blizzardSource.loop = true;

        this.blizzardFilter = this.ctx.createBiquadFilter();
        this.blizzardFilter.type = 'bandpass';
        this.blizzardFilter.frequency.setValueAtTime(320, now);
        this.blizzardFilter.Q.setValueAtTime(4.0, now);

        this.blizzardGain = this.ctx.createGain();
        this.blizzardGain.gain.setValueAtTime(0.001, now);

        this.blizzardSource.connect(this.blizzardFilter);
        this.blizzardFilter.connect(this.blizzardGain);
        this.blizzardGain.connect(this.masterGain);
        this.blizzardSource.start();
      }
      const targetGain = Math.min(0.48, intensity * 0.45);
      const targetFreq = 260 + intensity * 620 + Math.sin(now * 1.5) * 120;
      this.blizzardGain.gain.setTargetAtTime(targetGain, now, 0.12);
      this.blizzardFilter.frequency.setTargetAtTime(targetFreq, now, 0.12);
    } else if (this.blizzardGain) {
      this.blizzardGain.gain.setTargetAtTime(0.0001, now, 0.2);
    }
  }

  // Squeegee Goggle Frost Wipe SFX
  playGoggleWipe() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(2400, now);
    osc.frequency.exponentialRampToValueAtTime(750, now + 0.07);
    osc.frequency.setValueAtTime(1600, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.15);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  // Eurocopter B3 Turbomeca Turbine & Cyclic Rotor Audio
  updateHelicopterTurbineAudio(collective = 0, airspeed = 0, active = false) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (active) {
      if (!this.heliTurbineOsc) {
        this.heliTurbineOsc = this.ctx.createOscillator();
        this.heliTurbineOsc.type = 'triangle';

        this.heliRotorOsc = this.ctx.createOscillator();
        this.heliRotorOsc.type = 'sawtooth';

        this.heliFilter = this.ctx.createBiquadFilter();
        this.heliFilter.type = 'bandpass';
        this.heliFilter.frequency.setValueAtTime(950, now);
        this.heliFilter.Q.setValueAtTime(3.0, now);

        this.heliRotorFilter = this.ctx.createBiquadFilter();
        this.heliRotorFilter.type = 'lowpass';
        this.heliRotorFilter.frequency.setValueAtTime(140, now);

        this.heliTurbineGain = this.ctx.createGain();
        this.heliTurbineGain.gain.setValueAtTime(0.001, now);

        this.heliRotorGain = this.ctx.createGain();
        this.heliRotorGain.gain.setValueAtTime(0.001, now);

        this.heliTurbineOsc.connect(this.heliFilter);
        this.heliFilter.connect(this.heliTurbineGain);
        this.heliTurbineGain.connect(this.masterGain);

        this.heliRotorOsc.connect(this.heliRotorFilter);
        this.heliRotorFilter.connect(this.heliRotorGain);
        this.heliRotorGain.connect(this.masterGain);

        this.heliTurbineOsc.start();
        this.heliRotorOsc.start();
      }
      const tFreq = 920 + collective * 340 + (airspeed / 160) * 180;
      const rFreq = 16.5 + collective * 6.5; // ~20Hz 4-blade rotor chop
      this.heliTurbineOsc.frequency.setTargetAtTime(tFreq, now, 0.1);
      this.heliRotorOsc.frequency.setTargetAtTime(rFreq, now, 0.08);

      const tGain = Math.min(0.28, 0.12 + collective * 0.14);
      const rGain = Math.min(0.40, 0.18 + collective * 0.20);
      this.heliTurbineGain.gain.setTargetAtTime(tGain, now, 0.1);
      this.heliRotorGain.gain.setTargetAtTime(rGain, now, 0.1);
    } else if (this.heliTurbineGain) {
      this.heliTurbineGain.gain.setTargetAtTime(0.0001, now, 0.2);
      this.heliRotorGain.gain.setTargetAtTime(0.0001, now, 0.2);
    }
  }

  // Tandem High-Five Leather Slap + Chime
  playHighFive() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Slap transient
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.06);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);

    // Chime
    const chime = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(523.25, now + 0.04); // C5
    chime.frequency.setValueAtTime(659.25, now + 0.09); // E5
    chime.frequency.setValueAtTime(783.99, now + 0.14); // G5
    cGain.gain.setValueAtTime(0.001, now);
    cGain.gain.setValueAtTime(0.28, now + 0.04);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    chime.connect(cGain);
    cGain.connect(this.masterGain);
    chime.start(now + 0.04);
    chime.stop(now + 0.48);
  }

  // Flat-Ground Buttery Snow Swish
  playButterSlide() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.12);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, now);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Interactive Eurorack Modular Synthesizer Insert Controls
  ensureModularRack() {
    this.ensureContext();
    if (!this.ctx || this.modularFilter) return;
    try {
      this.modularFilter = this.ctx.createBiquadFilter();
      this.modularFilter.type = 'lowpass';
      this.modularFilter.frequency.setValueAtTime(18000, this.ctx.currentTime);
      this.modularFilter.Q.setValueAtTime(1.0, this.ctx.currentTime);

      this.modularDelay = this.ctx.createDelay(2.0);
      this.modularDelay.delayTime.setValueAtTime(0.28, this.ctx.currentTime);

      this.modularDelayFeedback = this.ctx.createGain();
      this.modularDelayFeedback.gain.setValueAtTime(0.35, this.ctx.currentTime);

      this.modularDelayGain = this.ctx.createGain();
      this.modularDelayGain.gain.setValueAtTime(0.0, this.ctx.currentTime);

      this.modularDelay.connect(this.modularDelayFeedback);
      this.modularDelayFeedback.connect(this.modularDelay);
      this.modularDelay.connect(this.modularDelayGain);
      this.modularDelayGain.connect(this.ctx.destination);

      // Re-route master gain through modular filter
      this.masterGain.disconnect();
      this.masterGain.connect(this.modularFilter);
      this.modularFilter.connect(this.ctx.destination);
      this.modularFilter.connect(this.modularDelay);
    } catch (e) {
      console.warn("Modular rack setup notice:", e);
    }
  }

  setModularFilter(cutoff = 18000, resonance = 1.0) {
    this.ensureModularRack();
    if (!this.modularFilter || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.modularFilter.frequency.setTargetAtTime(Math.max(100, Math.min(20000, cutoff)), now, 0.05);
    this.modularFilter.Q.setTargetAtTime(Math.max(0.1, Math.min(18.0, resonance)), now, 0.05);
  }

  setModularDelay(delayTime = 0.28, feedback = 0.35, wet = 0.2) {
    this.ensureModularRack();
    if (!this.modularDelay || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.modularDelay.delayTime.setTargetAtTime(Math.max(0.05, Math.min(1.2, delayTime)), now, 0.05);
    this.modularDelayFeedback.gain.setTargetAtTime(Math.max(0, Math.min(0.85, feedback)), now, 0.05);
    this.modularDelayGain.gain.setTargetAtTime(Math.max(0, Math.min(0.7, wet)), now, 0.05);
  }

  triggerModular808Bass(freq = 55, decay = 0.4) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.8, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.06);

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + decay);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + decay + 0.05);
  }

  // Alpine Yurt Hearth Fire Crackle & Amber Embers
  playHearthFire() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const popOsc = this.ctx.createOscillator();
      const popGain = this.ctx.createGain();
      popOsc.type = 'triangle';
      popOsc.frequency.setValueAtTime(250 + Math.random() * 600, now + i * 0.08);
      popGain.gain.setValueAtTime(0.12, now + i * 0.08);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.04);
      popOsc.connect(popGain);
      popGain.connect(this.masterGain);
      popOsc.start(now + i * 0.08);
      popOsc.stop(now + i * 0.08 + 0.05);
    }
  }

  // Hot Wax Board Tuning Bench Scrape & Buff
  playWaxScrape() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(650, now + 0.22);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.Q.setValueAtTime(4.0, now);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Dynamite Satchel Sizzling Fuse Sparkler
  playDynamiteFuse(active = true) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (active) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1800 + Math.random() * 800, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  }

  // Avalanche Dynamite Sub-Bass Detonation & Mountain Echo
  playAvalancheExplosion() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Sub-bass thump
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    subGain.gain.setValueAtTime(0.7, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.95);

    // Blast noise concussion
    const bufferSize = this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(60, now + 0.8);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.65, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  // Base Village Pneumatic Avalauncher Nitrogen Gas Thump
  playAvalauncherThump() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Pond Skimming High-Pressure Hydroplane Hiss & Water Splash
  updatePondSkimAudio(speed = 0, isSkimming = false) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (isSkimming) {
      if (!this.pondSkimNoise) {
        const bufferSize = this.ctx.sampleRate;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const out = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) out[i] = Math.random() * 2 - 1;
        this.pondSkimNoise = this.ctx.createBufferSource();
        this.pondSkimNoise.buffer = noiseBuffer;
        this.pondSkimNoise.loop = true;

        this.pondSkimFilter = this.ctx.createBiquadFilter();
        this.pondSkimFilter.type = 'bandpass';
        this.pondSkimFilter.frequency.setValueAtTime(1600, now);
        this.pondSkimFilter.Q.setValueAtTime(2.5, now);

        this.pondSkimGain = this.ctx.createGain();
        this.pondSkimGain.gain.setValueAtTime(0.001, now);

        this.pondSkimNoise.connect(this.pondSkimFilter);
        this.pondSkimFilter.connect(this.pondSkimGain);
        this.pondSkimGain.connect(this.masterGain);
        this.pondSkimNoise.start();
      }
      const targetGain = Math.min(0.4, 0.15 + (speed / 80) * 0.25);
      this.pondSkimGain.gain.setTargetAtTime(targetGain, now, 0.05);
      this.pondSkimFilter.frequency.setTargetAtTime(1400 + (speed / 80) * 1200, now, 0.05);
    } else if (this.pondSkimGain) {
      this.pondSkimGain.gain.setTargetAtTime(0.0001, now, 0.1);
    }
  }

  // Alpine Sailplane Silent Laminar Wind & Variometer Acoustic Beeps
  updateGliderAudio(airspeed = 0, variometerClimb = 0, active = false) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (active) {
      // Quiet laminar wind
      if (!this.gliderWind) {
        const bufferSize = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const out = buf.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) out[i] = Math.random() * 2 - 1;
        this.gliderWind = this.ctx.createBufferSource();
        this.gliderWind.buffer = buf;
        this.gliderWind.loop = true;

        this.gliderFilter = this.ctx.createBiquadFilter();
        this.gliderFilter.type = 'lowpass';
        this.gliderFilter.frequency.setValueAtTime(260, now);

        this.gliderGain = this.ctx.createGain();
        this.gliderGain.gain.setValueAtTime(0.001, now);

        this.gliderWind.connect(this.gliderFilter);
        this.gliderFilter.connect(this.gliderGain);
        this.gliderGain.connect(this.masterGain);
        this.gliderWind.start();
      }
      const gGain = Math.min(0.18, 0.04 + (airspeed / 140) * 0.14);
      this.gliderGain.gain.setTargetAtTime(gGain, now, 0.1);

      // Variometer Thermal Climb Tone
      if (variometerClimb > 0.5) {
        const vFreq = Math.min(1600, 750 + variometerClimb * 120);
        const vOsc = this.ctx.createOscillator();
        const vGain = this.ctx.createGain();
        vOsc.type = 'sine';
        vOsc.frequency.setValueAtTime(vFreq, now);
        vGain.gain.setValueAtTime(0.12, now);
        vGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        vOsc.connect(vGain);
        vGain.connect(this.masterGain);
        vOsc.start(now);
        vOsc.stop(now + 0.09);
      }
    } else if (this.gliderGain) {
      this.gliderGain.gain.setTargetAtTime(0.0001, now, 0.2);
    }
  }

  // Finish-Line Photo Finish SLR Camera Shutter
  playPhotoFinishShutter() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Curtain 1
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(650, now);
    gain1.gain.setValueAtTime(0.28, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(now);
    osc1.stop(now + 0.05);

    // Curtain 2
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(320, now + 0.06);
    gain2.gain.setValueAtTime(0.3, now + 0.06);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(now + 0.06);
    osc2.stop(now + 0.14);
  }

  // Cliffside Portaledge Carabiner Gate Snap
  playCarabinerSnap() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(2400, now);
    osc1.frequency.exponentialRampToValueAtTime(1100, now + 0.025);
    gain1.gain.setValueAtTime(0.4, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(now);
    osc1.stop(now + 0.07);

    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(3200, now + 0.01);
    gain2.gain.setValueAtTime(0.2, now + 0.01);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(now + 0.01);
    osc2.stop(now + 0.1);
  }

  // Bivouac Jetboil Micro-Stove Hiss & Roar
  playJetboilStove(duration = 2.0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * 0.15;
    }
    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.2);
    gain.gain.setValueAtTime(0.18, now + duration - 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    whiteNoise.start(now);
    whiteNoise.stop(now + duration);
  }

  // Speedwing Aerodynamic Sail Whistle & Flutter
  updateSpeedwingAudio(speedKmh, isFlying, gForce = 1.0) {
    this.ensureContext();
    if (!this.ctx) return;
    if (!this.speedwingGain) {
      this.speedwingOsc = this.ctx.createOscillator();
      this.speedwingOsc.type = 'sawtooth';
      this.speedwingFilter = this.ctx.createBiquadFilter();
      this.speedwingFilter.type = 'bandpass';
      this.speedwingFilter.Q.setValueAtTime(4.0, this.ctx.currentTime);
      this.speedwingGain = this.ctx.createGain();
      this.speedwingGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.speedwingOsc.connect(this.speedwingFilter);
      this.speedwingFilter.connect(this.speedwingGain);
      this.speedwingGain.connect(this.masterGain);
      this.speedwingOsc.start();
    }
    const now = this.ctx.currentTime;
    if (!isFlying || speedKmh < 10) {
      this.speedwingGain.gain.setTargetAtTime(0.0001, now, 0.15);
      return;
    }
    const targetFreq = 220 + Math.min(speedKmh, 160) * 4.5 + (gForce - 1.0) * 120;
    const targetVol = Math.min(0.28, (speedKmh / 140) * 0.25);
    this.speedwingFilter.frequency.setTargetAtTime(targetFreq, now, 0.05);
    this.speedwingGain.gain.setTargetAtTime(targetVol, now, 0.05);
  }

  // Glacial Ice-Axe Strike & Pick Shatter
  playIceAxeStrike() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2800, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.05);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);

    // Crunch noise
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.06);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1800, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.35, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  // Deep Glacial Crevasse Chasm Creak
  playIceCrevasseCreak() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.6);
    osc.frequency.exponentialRampToValueAtTime(45, now + 1.2);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.35);
  }

  // Canine Rescue Whistle Chirp
  playDogWhistle() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3200, now);
    osc.frequency.exponentialRampToValueAtTime(4600, now + 0.12);
    osc.frequency.setValueAtTime(3800, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(5100, now + 0.32);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  // Decades Time Warp Era Chord
  playDecadeTheme(eraKey) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = eraKey === '1970s' ? [196.0, 246.94, 293.66, 392.0] // G Major warm strum
      : eraKey === '1980s' ? [220.0, 277.18, 329.63, 440.0, 554.37] // A Major synth brass
      : eraKey === '1990s' ? [146.83, 220.0, 293.66] // D Power chord grit
      : [65.41, 130.81, 196.0, 261.63]; // 2020s Sub-bass punch

    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = eraKey === '1980s' ? 'sawtooth' : eraKey === '1990s' ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.035);
      gain.gain.setValueAtTime(0.12, now + idx * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.035);
      osc.stop(now + 1.0);
    });
  }

  // Alpine Phosphorus Torch Flame Roar & Ember Crackle
  playTorchRoar(duration = 1.5) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * 0.18;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, now);
    filter.frequency.linearRampToValueAtTime(750, now + duration * 0.5);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + duration);
  }

  // 12-Gauge Magnesium Parachute Flare Gun Launch & Chute Burst
  playFlareGunLaunch() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Launch cartridge pop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.12);
    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);

    // Rising whistling sizzle
    const sizzleOsc = this.ctx.createOscillator();
    const sizzleGain = this.ctx.createGain();
    sizzleOsc.type = 'sine';
    sizzleOsc.frequency.setValueAtTime(600, now + 0.05);
    sizzleOsc.frequency.exponentialRampToValueAtTime(2200, now + 0.8);
    sizzleGain.gain.setValueAtTime(0.18, now + 0.05);
    sizzleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    sizzleOsc.connect(sizzleGain);
    sizzleGain.connect(this.masterGain);
    sizzleOsc.start(now + 0.05);
    sizzleOsc.stop(now + 0.9);

    // Chute burst pop
    const chuteOsc = this.ctx.createOscillator();
    const chuteGain = this.ctx.createGain();
    chuteOsc.type = 'triangle';
    chuteOsc.frequency.setValueAtTime(380, now + 0.85);
    chuteGain.gain.setValueAtTime(0.3, now + 0.85);
    chuteGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    chuteOsc.connect(chuteGain);
    chuteGain.connect(this.masterGain);
    chuteOsc.start(now + 0.85);
    chuteOsc.stop(now + 1.15);
  }

  // Helicopter Heavy-Lift Sling Cable Tension & Strain
  playSlingCableStrain() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.linearRampToValueAtTime(165, now + 0.4);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.9);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now);
    filter.Q.setValueAtTime(3.5, now);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.0);
  }

  // Telephoto SLR Camera Autofocus Beep & Mirror Slap
  playSLRCameraClick() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Autofocus confirmation high beep
    const beep = this.ctx.createOscillator();
    const beepGain = this.ctx.createGain();
    beep.type = 'sine';
    beep.frequency.setValueAtTime(1760, now);
    beepGain.gain.setValueAtTime(0.12, now);
    beepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    beep.connect(beepGain);
    beepGain.connect(this.masterGain);
    beep.start(now);
    beep.stop(now + 0.06);

    // Mechanical focal-plane mirror slap
    const slap = this.ctx.createOscillator();
    const slapGain = this.ctx.createGain();
    slap.type = 'triangle';
    slap.frequency.setValueAtTime(420, now + 0.08);
    slap.frequency.exponentialRampToValueAtTime(110, now + 0.16);
    slapGain.gain.setValueAtTime(0.4, now + 0.08);
    slapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    slap.connect(slapGain);
    slapGain.connect(this.masterGain);
    slap.start(now + 0.08);
    slap.stop(now + 0.19);
  }

  // 457 kHz Digital Avalanche Transceiver Proximity Pulse
  updateBeaconAudio(distMeters, isSearching) {
    this.ensureContext();
    if (!this.ctx || !isSearching || distMeters > 50) return;
    const now = this.ctx.currentTime;
    // Clamp and calculate beep frequency & period
    const clampedDist = Math.max(0.3, Math.min(distMeters, 40));
    const beepPitch = 457 + (40 - clampedDist) * 22; // 457Hz to ~1300Hz
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(beepPitch, now);
    const vol = Math.min(0.35, 0.05 + (1 - clampedDist / 40) * 0.3);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // Carbon Avalanche Probe Strike (Snow vs Buried Object Hit)
  playProbeStrike(isHit = false) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isHit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isHit ? 280 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(isHit ? 80 : 180, now + 0.06);
    gain.gain.setValueAtTime(isHit ? 0.45 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // Avalanche Aluminum Shovel Scrape in Debris
  playSnowShovelScrape() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.18);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(2.0, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  // Avalanche Compressed Nitrogen Airbag Detonation & Inflation Roar
  playAirbagDetonation() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Puncture mechanical pop
    const popOsc = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    popOsc.type = 'triangle';
    popOsc.frequency.setValueAtTime(180, now);
    popOsc.frequency.exponentialRampToValueAtTime(30, now + 0.08);
    popGain.gain.setValueAtTime(0.7, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    popOsc.connect(popGain);
    popGain.connect(this.masterGain);
    popOsc.start(now);
    popOsc.stop(now + 0.11);

    // Compressed nitrogen gas rush (2700 PSI expansion)
    const duration = 1.4;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.22;
    const rushNoise = this.ctx.createBufferSource();
    rushNoise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, now + 0.05);
    filter.frequency.linearRampToValueAtTime(1400, now + 0.3);
    filter.frequency.exponentialRampToValueAtTime(250, now + duration);
    const rushGain = this.ctx.createGain();
    rushGain.gain.setValueAtTime(0.01, now + 0.05);
    rushGain.gain.linearRampToValueAtTime(0.4, now + 0.2);
    rushGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    rushNoise.connect(filter);
    filter.connect(rushGain);
    rushGain.connect(this.masterGain);
    rushNoise.start(now + 0.05);
  }

  // Mohair Climbing Skin Uphill Glide
  playSkinningGlide() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const duration = 0.45;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.12;
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.Q.setValueAtTime(1.5, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  // Tactical VHF Aviation / Ski Patrol RF Squelch
  playVHFSquelch() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Squelch static burst
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.08);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1400, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    // Roger high beep tone
    const osc = this.ctx.createOscillator();
    const beepGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now + 0.08);
    beepGain.gain.setValueAtTime(0.08, now + 0.08);
    beepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(beepGain);
    beepGain.connect(this.masterGain);
    osc.start(now + 0.08);
    osc.stop(now + 0.15);
  }

  // Subterranean Ice Cathedral Crystalline Reverb
  setCavernReverb(enabled) {
    this.ensureContext();
    if (!this.ctx) return;
    if (!this.cavernConvolver) {
      this.cavernConvolver = this.ctx.createConvolver();
      // Generate synthetic 4.8s crystalline ice cavern impulse response
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * 4.8);
      const impulse = this.ctx.createBuffer(2, length, rate);
      const left = impulse.getChannelData(0);
      const right = impulse.getChannelData(1);
      for (let i = 0; i < length; i++) {
        const decay = Math.exp(-i / (rate * 1.4));
        left[i] = (Math.random() * 2 - 1) * decay * 0.45;
        right[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
      this.cavernConvolver.buffer = impulse;
      this.cavernWetGain = this.ctx.createGain();
      this.cavernWetGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.masterGain.connect(this.cavernConvolver);
      this.cavernConvolver.connect(this.cavernWetGain);
      this.cavernWetGain.connect(this.ctx.destination);
    }
    const targetGain = enabled ? 0.38 : 0.0;
    this.cavernWetGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.2);
  }

  // Icebreaker LIVE Stream Community Cheer Swell
  playStreamHypeCheer() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Synthesised crowd cheer swell
    const freqs = [330, 440, 554, 660, 880];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      gain.gain.setValueAtTime(0.06, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + 1.3);
    });
  }

  // Aerial Sky Tramway Metallic Cable Rumble & Sheave Vibration
  playTramCableRumble(intensity = 1.0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 1.4;
    // Low sub rumble oscillator
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.linearRampToValueAtTime(68, now + dur * 0.5);
    osc.frequency.linearRampToValueAtTime(52, now + dur);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.25 * intensity, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);

    // Cable sheave clatter noise
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.4));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(280, now);
    filter.Q.setValueAtTime(3.0, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.12 * intensity, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  // Aerial Tram Departure Two-Tone Horn Chime
  playTramDepartureHorn() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Low tone then high tone alpine chime (F4 -> C5)
    [
      { f: 349.23, time: now, dur: 0.45 },
      { f: 523.25, time: now + 0.38, dur: 0.85 }
    ].forEach(({ f, time, dur }) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, time);
      gain.gain.setValueAtTime(0.01, time);
      gain.gain.linearRampToValueAtTime(0.35, time + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  }

  // Hot Wax Iron Sizzle & Liquid Hydrocarbon Glide
  playWaxIronSizzle() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.85;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.35));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.linearRampToValueAtTime(1600, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  // Steel Diamond Stone Edge Filing Scrape
  playEdgeFileScrape() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.45;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * (0.8 + 0.2 * Math.sin(i * 0.02));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + dur);
    filter.Q.setValueAtTime(4.0, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  // Banked Slalom Icy Berm Edge Chatter Vibration
  playBermChatter() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.35;
    // Metallic resonant frequency pulse
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.linearRampToValueAtTime(540, now + dur * 0.5);
    osc.frequency.linearRampToValueAtTime(380, now + dur);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  // Helicopter One-Skid Ridge Downwash Wind Roar
  playHeliRidgeWash() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 1.8;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.8));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.linearRampToValueAtTime(580, now + 0.6);
    filter.frequency.linearRampToValueAtTime(240, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  // Soft Powder Snow Pillow Compression Thud
  playPillowBounce() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.22);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  // Freeride World Tour Official 3-Tone Start Gate Countdown
  playFWTStartBeeps() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // 3 short low beeps followed by 1 high start tone
    [
      { f: 880, time: now, dur: 0.1 },
      { f: 880, time: now + 0.5, dur: 0.1 },
      { f: 880, time: now + 1.0, dur: 0.1 },
      { f: 1760, time: now + 1.5, dur: 0.4 }
    ].forEach(({ f, time, dur }) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, time);
      gain.gain.setValueAtTime(0.25, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  }

  // Alpine Dog Companion Wolf Howl Chorus
  playDogHowl() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 2.2;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(460, now + 0.6);
    osc.frequency.linearRampToValueAtTime(420, now + 1.4);
    osc.frequency.linearRampToValueAtTime(260, now + dur);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  // Geothermal Onsen Mineral Soak Bubbles
  playOnsenSoak() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0.0, 0.12, 0.25, 0.42, 0.6].forEach((t, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320 + Math.random() * 200, now + t);
      osc.frequency.exponentialRampToValueAtTime(650 + Math.random() * 300, now + t + 0.08);
      gain.gain.setValueAtTime(0.08, now + t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.09);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + t);
      osc.stop(now + t + 0.1);
    });
  }

  // Barrel Sauna Volcanic Rock Water Hiss
  playSaunaSteam() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.9);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.35));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.Q.value = 1.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  // Stadium Air Horn Dual-Tone Blast
  playAirHorn() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.65;
    [277.18, 329.63].forEach(freq => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.setValueAtTime(0.2, now + dur - 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  // 3:1 Z-Pulley Progress Capture Ratchet & Haul Line Strain
  playPulleyHaul() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Mechanical cam ratchet click
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(450, now + 0.04);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);

    // Static rope strain groan
    const ropeOsc = this.ctx.createOscillator();
    const ropeGain = this.ctx.createGain();
    ropeOsc.type = 'sawtooth';
    ropeOsc.frequency.setValueAtTime(95, now);
    ropeOsc.frequency.linearRampToValueAtTime(140, now + 0.18);
    ropeGain.gain.setValueAtTime(0.12, now);
    ropeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    ropeOsc.connect(ropeGain);
    ropeGain.connect(this.masterGain);
    ropeOsc.start(now);
    ropeOsc.stop(now + 0.25);
  }

  // Tyrolean High-Line Traverse Pulley Cable Whine
  playTyroleanZip() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 1.2;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(750, now);
    osc.frequency.linearRampToValueAtTime(1250, now + 0.4);
    osc.frequency.linearRampToValueAtTime(900, now + dur);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  // Mountain Guide Cash Register Payout
  playCashPayout() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Register bell ring
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1975.5, now); // B6
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.75);

    // Coin clink
    const coin = this.ctx.createOscillator();
    const coinGain = this.ctx.createGain();
    coin.type = 'triangle';
    coin.frequency.setValueAtTime(2637, now + 0.08); // E7
    coinGain.gain.setValueAtTime(0.22, now + 0.08);
    coinGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    coin.connect(coinGain);
    coinGain.connect(this.masterGain);
    coin.start(now + 0.08);
    coin.stop(now + 0.6);
  }

  // Air Ambulance Medevac Electric Winch Motor Hum
  playMedevacWinch() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 1.4;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.linearRampToValueAtTime(380, now + 0.3);
    osc.frequency.linearRampToValueAtTime(360, now + dur);
    gain.gain.setValueAtTime(0.02, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  // Autonomous FPV Cinema Drone Brushless Rotors
  playDroneRotors() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 1.0;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.linearRampToValueAtTime(580, now + 0.4);
    osc.frequency.linearRampToValueAtTime(490, now + dur);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  // Twin Otter Turboprop Ski-Plane Takeoff Spool-up & Ski Glide
  playSkiPlaneTakeoff() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 2.2;
    // Twin turboprop spool whine
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(110, now);
    osc1.frequency.exponentialRampToValueAtTime(340, now + 1.8);
    osc2.frequency.setValueAtTime(112, now);
    osc2.frequency.exponentialRampToValueAtTime(344, now + 1.8);
    gain.gain.setValueAtTime(0.02, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);

    // Ski friction on snow crust
    const bufferSize = Math.floor(this.ctx.sampleRate * 1.5);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.8));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.Q.value = 2.0;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(now);
  }

  // Ski-Plane Touchdown Ski Impact & Reverse Thrust
  playSkiPlaneLanding() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Ski thump on hardpack snow
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.25);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.35);

    // Reverse prop thrust roar
    const noiseBuf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 1.2), this.ctx.sampleRate);
    const nData = noiseBuf.getChannelData(0);
    for (let i = 0; i < nData.length; i++) nData[i] = Math.random() * 2 - 1;
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = noiseBuf;
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'lowpass';
    nFilt.frequency.setValueAtTime(800, now + 0.1);
    nFilt.frequency.linearRampToValueAtTime(1400, now + 0.4);
    nFilt.frequency.exponentialRampToValueAtTime(300, now + 1.2);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.01, now + 0.1);
    nGain.gain.linearRampToValueAtTime(0.28, now + 0.35);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(this.masterGain);
    nSrc.start(now + 0.1);
  }

  // Alpine Railway Brass Conductor Whistle (Two-tone high-low call)
  playTrainConductorWhistle() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // First high note (1046 Hz = C6)
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1046.5, now);
    gain1.gain.setValueAtTime(0.24, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(now);
    osc1.stop(now + 0.45);

    // Second resonant note (880 Hz = A5)
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.35);
    gain2.gain.setValueAtTime(0.26, now + 0.35);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(now + 0.35);
    osc2.stop(now + 1.15);
  }

  // Cogwheel Mountain Railway Toothed Rack Rail Mesh & Traction Hum
  playRackRailHum() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 1.2;
    // 50Hz electric traction motor drone
    const motor = this.ctx.createOscillator();
    const motorGain = this.ctx.createGain();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(68, now);
    motor.frequency.linearRampToValueAtTime(85, now + 0.5);
    motor.frequency.linearRampToValueAtTime(72, now + dur);
    motorGain.gain.setValueAtTime(0.02, now);
    motorGain.gain.linearRampToValueAtTime(0.18, now + 0.2);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    motor.connect(motorGain);
    motorGain.connect(this.masterGain);
    motor.start(now);
    motor.stop(now + dur + 0.05);

    // Rhythmic cog gear teeth clatter
    [0.0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.96].forEach((t) => {
      const clack = this.ctx.createOscillator();
      const clackGain = this.ctx.createGain();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(320, now + t);
      clack.frequency.exponentialRampToValueAtTime(140, now + t + 0.04);
      clackGain.gain.setValueAtTime(0.15, now + t);
      clackGain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.05);
      clack.connect(clackGain);
      clackGain.connect(this.masterGain);
      clack.start(now + t);
      clack.stop(now + t + 0.06);
    });
  }

  // Global Passport Ink Rubber Stamp Thud
  playPassportStamp() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Rubber stamp impact thud
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.14);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);

    // Paper page crisp rustle
    const pBuf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.15), this.ctx.sampleRate);
    const pData = pBuf.getChannelData(0);
    for (let i = 0; i < pData.length; i++) pData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.04));
    const pSrc = this.ctx.createBufferSource();
    pSrc.buffer = pBuf;
    const pFilt = this.ctx.createBiquadFilter();
    pFilt.type = 'highpass';
    pFilt.frequency.setValueAtTime(3200, now + 0.04);
    const pGain = this.ctx.createGain();
    pGain.gain.setValueAtTime(0.18, now + 0.04);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    pSrc.connect(pFilt);
    pFilt.connect(pGain);
    pGain.connect(this.masterGain);
    pSrc.start(now + 0.04);
  }

  // Universal Transit Fast-Forward / Skip Optical Flash Whoosh-Snap
  playTransitSkipFlash() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Low whoosh sweep
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.18);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);

    // Crystalline shutter snap
    const snap = this.ctx.createOscillator();
    const snapGain = this.ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(2400, now + 0.08);
    snap.frequency.exponentialRampToValueAtTime(600, now + 0.14);
    snapGain.gain.setValueAtTime(0.28, now + 0.08);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    snap.connect(snapGain);
    snapGain.connect(this.masterGain);
    snap.start(now + 0.08);
    snap.stop(now + 0.22);
  }

  // Carbon-Fiber Board Flex Rebound Pop
  playBoardFlexPop() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Steel Edge Carve Hardpack Bite & Friction
  playEdgeCarveBite(intensity = 1.0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.35;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.1));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(4.0, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  // Backcountry Snow Saw Blade Friction Stroke
  playSnowSawCut() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.28;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1.0 - i / bufSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2600, now);
    filter.frequency.linearRampToValueAtTime(1800, now + dur);
    filter.Q.setValueAtTime(5.0, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  // Aluminum Shovel Plunge & Snow Ejection
  playPitShovelDig() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Metal scrape
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.15);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
    // Heavy snowpack thud
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(120, now);
    thud.frequency.exponentialRampToValueAtTime(40, now + 0.16);
    thudGain.gain.setValueAtTime(0.3, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.24);
  }

  // Snowpack Column Fracture Propagation ("Whumpf")
  playColumnFracture() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  // Alpine K-9 Skijoring Command Whistle
  playSkijoringWhistle(long = false) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = long ? 0.45 : 0.18;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2800, now);
    osc.frequency.linearRampToValueAtTime(3200, now + dur * 0.5);
    osc.frequency.linearRampToValueAtTime(2900, now + dur);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  // K-9 Sprint Panting & Soft Snow Paw Impacts
  playDogPantSprint() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Soft breath noise
    const dur = 0.14;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(850, now);
    filter.Q.setValueAtTime(1.8, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  // Skijoring Towline Carabiner Clink & Bungee Stretch
  playHarnessClink() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(3400, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.08);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  // Timber Mallet Hammer Strike on Cedar Framing
  playHammerTimber() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Wood impact
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.12);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Cordless Drill / Brushless Impact Driver Ratchet
  playCordlessDrill() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const motor = this.ctx.createOscillator();
    const mGain = this.ctx.createGain();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(420, now);
    motor.frequency.linearRampToValueAtTime(680, now + 0.2);
    motor.frequency.linearRampToValueAtTime(540, now + 0.35);
    mGain.gain.setValueAtTime(0.18, now);
    mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    motor.connect(mGain);
    mGain.connect(this.masterGain);
    motor.start(now);
    motor.stop(now + 0.4);

    // Rapid ratchet clicks
    [0.05, 0.1, 0.15, 0.2, 0.25, 0.3].forEach((t) => {
      const click = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(1800, now + t);
      click.frequency.exponentialRampToValueAtTime(400, now + t + 0.02);
      cGain.gain.setValueAtTime(0.15, now + t);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.03);
      click.connect(cGain);
      cGain.connect(this.masterGain);
      click.start(now + t);
      click.stop(now + t + 0.04);
    });
  }

  // Wooden Drop-in Platform Stomp Resonance
  playFeatureDropStomp() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.25);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  // Fireworks Mortar Tube Launch Thump & Whistle
  playFireworkMortarLaunch() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Launch thump
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.15);
    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);

    // Whistling tail
    const wOsc = this.ctx.createOscillator();
    const wGain = this.ctx.createGain();
    wOsc.type = 'sine';
    wOsc.frequency.setValueAtTime(600, now + 0.08);
    wOsc.frequency.exponentialRampToValueAtTime(2200, now + 0.65);
    wGain.gain.setValueAtTime(0.12, now + 0.08);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    wOsc.connect(wGain);
    wGain.connect(this.masterGain);
    wOsc.start(now + 0.08);
    wOsc.stop(now + 0.75);
  }

  // Fireworks Aerial Burst Report & Valley Reverberation
  playFireworkBurstReport() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Concussive pop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.35);
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.9);

    // Crackle sparkles
    const dur = 0.6;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() > 0.94 ? (Math.random() * 2 - 1) : 0) * Math.exp(-i / (this.ctx.sampleRate * 0.25));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1600, now + 0.1);
    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(0.3, now + 0.1);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(cGain);
    cGain.connect(this.masterGain);
    src.start(now + 0.1);
  }

  // Drone Swarm Polyphonic Harmonic Chime
  playDroneSwarmChime() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.12, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 1.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 1.3);
    });
  }

  // 3L GORE-TEX Jacket Zipper Glide
  playZipperPull() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.32;
    const teeth = 24;
    for (let i = 0; i < teeth; i++) {
      const t = now + (i / teeth) * dur;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2400 + (i % 2) * 400, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.015);
    }
  }

  // Neodymium Magnetic Goggle Lens Snap Lock
  playGoggleMagneticSnap() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1900, now);
    osc.frequency.exponentialRampToValueAtTime(450, now + 0.06);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // FLIR Forward-Looking Infrared Thermal Optics Toggle Chirp
  playFLIRToggle(active = true) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const startFreq = active ? 850 : 2200;
    const endFreq = active ? 2200 : 750;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.08);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // High-Alpine Helicopter Rescue Winch Electric Motor & Cable Drone
  playWinchMotor(isLowering = true) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isLowering ? 180 : 240, now);
    osc.frequency.linearRampToValueAtTime(isLowering ? 165 : 260, now + 0.18);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  // Weatherproof Military Ammo Can / Geocache Dual Latch Snap
  playGeocacheOpen() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Dual metal latch snaps
    [0, 0.07].forEach((delay, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400 + idx * 300, now + delay);
      osc.frequency.exponentialRampToValueAtTime(320, now + delay + 0.04);
      gain.gain.setValueAtTime(0.28, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.06);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + delay);
      osc.stop(now + delay + 0.07);
    });
  }

  // GPS Wrist Altimeter & Geocache Proximity Radar Beep
  playRadarPulse(proximity = 0.5) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const freq = 1200 + Math.min(1.0, proximity) * 1600; // 1200Hz - 2800Hz based on distance
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // Backcountry Refuge Cast-Iron Wood Stove Fireplace Crackle
  playFireplaceCrackling() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Granular pop burst
    for (let i = 0; i < 4; i++) {
      const t = now + Math.random() * 0.15;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400 + Math.random() * 800, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.03);
    }
  }

  // Deep Mountain Loose Snow Sluff Cascade Rumble
  playSluffCascade(intensity = 1.0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.45;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.linearRampToValueAtTime(42, now + dur);
    gain.gain.setValueAtTime(0.18 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // Glacier Cogwheel Train Chug & Rail Rattle
  playTrainChug(speed = 1.0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.linearRampToValueAtTime(35, now + 0.08);
    gain.gain.setValueAtTime(0.12 * Math.min(1.0, speed), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // Mountain Railway Two-Tone Electric Horn
  playTrainHorn() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [320, 480].forEach(freq => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  // De Havilland Bush Floatplane Radial Engine Throttle
  playBushPlaneEngine(rpm = 1.0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    const baseFreq = 75 + rpm * 80;
    osc.frequency.setValueAtTime(baseFreq, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  // Pneumatic Avalauncher Compressed Gas Discharge
  playAvalauncherFire() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.22);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Avalauncher Concussive Mortar Detonation & Echo
  playMortarDetonation() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(25, now + 0.9);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.25);
  }

  // Primus Micro Canister Stove Gas Flame Hiss
  playStoveHiss() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1850, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  // Aluminum Avalanche Shovel Cutting Snow
  playSnowShovel() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(450, now);
    osc.frequency.linearRampToValueAtTime(180, now + 0.15);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // Flurry of Ptarmigans Bursting from Snowbank
  playPtarmiganBurst() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(700 + i * 150, t);
      osc.frequency.linearRampToValueAtTime(300, t + 0.1);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }

  // Rare Alpine Snow Leopard Territorial Call
  playLeopardRoar() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(80, now + 0.6);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  // Mountaineering Kernmantle Rope Rappel Friction
  playRappelFriction() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Dense Valley Cloud Inversion Wind Hiss
  playInversionWindHiss() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  // Weather Radar Pulse Sweep
  playRadarSweep() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.linearRampToValueAtTime(1850, now + 0.12);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Heavy Mountain Utility Snowmobile 2-Cylinder Engine
  playHeavySledEngine(rpm = 1.0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80 + rpm * 90, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // High-Capacity 5,000 lb Recovery Winch Electric Motor
  playWinchMotorRescue() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(340, now + 0.2);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Olympic Stadium Fanfare & Crowd Roar
  playCrowdCheerFanfare() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  // Judge Score Panel Official Confirmation Gavel
  playJudgeGavel() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Synchronized Tandem Trick Landing "SYNCHRO STOMP" Chime
  playSynchroStompChime() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [880, 1100, 1320, 1760].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  // Wake Slipstream Drafting Whoosh Acceleration
  playDraftingWhoosh() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(450, now + 0.35);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  // High-Frequency RFID Turnstile Confirmation Beep
  playRFIDBeep() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2400, now);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // Traction Foil Kite Aerodynamic Wind Flutter
  playKiteWindGust() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(85, now);
    osc.frequency.linearRampToValueAtTime(160, now + 0.25);
    osc.frequency.linearRampToValueAtTime(70, now + 0.5);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  // Frozen Glacial Tarn Ice Acoustic Stress Creak
  playIceCreak() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.18);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  // VHF Alpine Emergency Dispatch Radio Squelch
  playRadioSquelch() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.linearRampToValueAtTime(420, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // Swiss Air Rescue (REGA) Emergency Dual-Tone Siren
  playEmergencySiren() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 554.37].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.18;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  // Simmering Alpine Fondue Pot Cheese Bubble
  playFondueBubble() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280 + Math.random() * 200, t);
      osc.frequency.exponentialRampToValueAtTime(650, t + 0.04);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  // Fountain Pen Scratch on Leather Guestbook
  playGuestbookPen() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(950, now);
    osc.frequency.linearRampToValueAtTime(1400, now + 0.07);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // Television Broadcast Live Feed On-Air Tone
  playBroadcastBeep() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Explosive Glacial Sérac Ice Fracture & Crack
  playIceFracture() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(850, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.25);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  // Multi-Ton Tumbling Glacial Ice Boulders
  playIceBoulderTumble() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.12;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(65 + Math.random() * 45, t);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.2);
    }
  }

  // 8m Speed-Riding Canopy High-Velocity Dive Wind Rush
  playSpeedWingDive() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(520, now + 0.45);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  // 1990s Analog Cassette Snowphone Voice Broadcast Tape Hiss
  playSnowphoneHiss() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  // Precision CNC Splitboard Binding Puck Click
  playBindingClick() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1800, now);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // Mohair Climbing Skin Adhesive Rip
  playSkinRip() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.22);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  // Carbon Ski Touring Pole Rhythm Plant in Hard Snow
  playSkiPoleStep() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(750, now);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  // Magnesium Night Torch Flare Hiss & Sputter
  playTorchFlareHiss() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  // Tibetan Wire Suspension Bridge Wood & Cable Creak
  playBridgeCreak() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(260, now + 0.15);
    osc.frequency.linearRampToValueAtTime(95, now + 0.35);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  // High-Alpine Pinnacle Ceremonial Bronze Bell
  playSummitBell() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [520, 1040, 1560].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.2 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.85);
    });
  }

  // Aviation Pilot Radio Comms Squelch & Voice Chirp
  playPilotRadioComms() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(850, now);
    osc.frequency.linearRampToValueAtTime(1150, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // Heli-Ski Turbine Spool Down Pitch Descent
  playHeliSpoolDown() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.8);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  // Wind-Packed Glacial Snow Bridge Structural Crack
  playSnowBridgeCrack() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(450 - i * 90, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + 0.12);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  // Diamond Stone & Ceramic Edge File Rasp
  playEdgeFileRasp() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.linearRampToValueAtTime(900, now + 0.18);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  // Hot Wax Ironing Hiss on P-Tex Base
  playWaxIronHiss() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1600, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  // Plexi Scraper Peeling Wax Shavings
  playScraperShave() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(580, now + 0.15);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Pro Shred Jump Train Whistle
  playRefWhistle() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2600, now);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // High-Velocity Tyrolean Zipline Harmonic Cable Whine
  playZiplineWhine() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.6);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  // Dual-Bearing Steel Pulley High-RPM Hum
  playPulleySpin() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.linearRampToValueAtTime(1100, now + 0.3);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  // Quick-Release Carabiner Clamp Snap
  playCarabinerUnclamp() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2800, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.04);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Geothermal Mineral Hot Spring Bubbling
  playHotSpringBubble() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.08;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320 + Math.random() * 240, t);
      osc.frequency.exponentialRampToValueAtTime(580 + Math.random() * 200, t + 0.06);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  // Pressurized Geothermal Steam Vent Hiss
  playSteamVent() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.4);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.15;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.Q.setValueAtTime(1.8, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.4);
  }

  // Resonant Japanese Onsen Bronze Temple Chime
  playOnsenBell() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [432, 864, 1296];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.18 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.8);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.9);
    });
  }

  // Sub-Glacial Ice Cavern Multi-Tap Reverb Carve
  playIceCaveEchoCarve() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.25);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Echoing Cavern Water Drop
  playCaveDripReverb() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(2100, now + 0.02);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // High-Frequency Icicle Fracture & Shatter
  playIcicleShatter() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(3600, now);
    osc.frequency.exponentialRampToValueAtTime(950, now + 0.12);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // Meteorological Balloon Canister Gas Fill
  playBalloonFill() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(280, now + 0.5);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  // Stratospheric Radiosonde FSK Digital Telemetry
  playRadiosondeTelemetry() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.07, 0.14, 0.21].forEach((delay, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + delay;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i % 2 === 0 ? 1900 : 2300, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.06);
    });
  }

  // Sub-Bass High-Altitude Jetstream Roar
  playWindAloftRoar() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.linearRampToValueAtTime(55, now + 0.8);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  // FPV Quadcopter Brushless Motor Scream
  playDroneMotorScream(pitchMod = 1.0) {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(850 * pitchMod, now);
    osc.frequency.linearRampToValueAtTime(1150 * pitchMod, now + 0.2);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // FPV Quadcopter Close-Proximity Prop-Wash
  playDronePropWash() {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.15);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

export const soundEngine = new AlpineSoundEngine();
export const SoundEngine = soundEngine;
