// Procedural Web Audio Synthesizer for Elevate (Zero external audio files!)
// Dynamic snow carve hiss, alpine wind rush, ollie pop, stomp thump, rail scrape,
// binding unstrap snap, punch/uppercut impact, hollow carbon snowboard smash & patrol siren.

export function createAudioEngine() {
  let ctx = null;
  let noiseBuf = null;
  let windGain = null;
  let windFilter = null;
  let carveGain = null;
  let carveFilter = null;
  let sirenOsc = null;
  let sirenGain = null;
  let bikeOsc = null;
  let bikeFilter = null;
  let bikeGain = null;
  let avalancheFilter = null;
  let avalancheGain = null;
  let unlocked = false;
  let musicEnabled = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (typeof window === 'undefined') return null;
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Continuous alpine wind bed
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 0.8;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    windSrc.connect(windFilter).connect(windGain).connect(ctx.destination);
    windSrc.start();

    // Continuous edge carve snow hiss
    const carveSrc = ctx.createBufferSource();
    carveSrc.buffer = noiseBuf;
    carveSrc.loop = true;
    carveFilter = ctx.createBiquadFilter();
    carveFilter.type = 'highpass';
    carveFilter.frequency.value = 1400;
    carveGain = ctx.createGain();
    carveGain.gain.value = 0.0;
    carveSrc.connect(carveFilter).connect(carveGain).connect(ctx.destination);
    carveSrc.start();

    // Ski patrol subtle distant siren (active at 2★+)
    sirenOsc = ctx.createOscillator();
    sirenOsc.type = 'triangle';
    sirenOsc.frequency.value = 620;
    sirenGain = ctx.createGain();
    sirenGain.gain.value = 0;
    sirenOsc.connect(sirenGain).connect(ctx.destination);
    sirenOsc.start();

    // Procedural 450cc 4-stroke snowbike engine synth (muted unless riding Snowbike!)
    bikeOsc = ctx.createOscillator();
    bikeOsc.type = 'sawtooth';
    bikeOsc.frequency.value = 58;
    bikeFilter = ctx.createBiquadFilter();
    bikeFilter.type = 'lowpass';
    bikeFilter.frequency.value = 260;
    bikeGain = ctx.createGain();
    bikeGain.gain.value = 0;
    bikeOsc.connect(bikeFilter).connect(bikeGain).connect(ctx.destination);
    bikeOsc.start();

    // Rolling Avalanche low-frequency powder rumble bed
    const avSrc = ctx.createBufferSource();
    avSrc.buffer = noiseBuf;
    avSrc.loop = true;
    avalancheFilter = ctx.createBiquadFilter();
    avalancheFilter.type = 'lowpass';
    avalancheFilter.frequency.value = 140;
    avalancheGain = ctx.createGain();
    avalancheGain.gain.value = 0;
    avSrc.connect(avalancheFilter).connect(avalancheGain).connect(ctx.destination);
    avSrc.start();

    unlocked = true;
    return ctx;
  }

  function burstTone(freqStart, freqEnd, dur, type = 'sine', gainVal = 0.18) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  function burstNoise(freq, dur, gainVal = 0.18) {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, now);
    const g = c.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(now);
    src.stop(now + dur);
  }

  function scheduleMusicBeat() {
    if (!musicEnabled) return;
    const c = ensure();
    if (!c) return;
    const step = musicStep % 16;
    musicStep++;
    // 118 BPM punchy freeride electronic beat (kick + hi-hat + sub-bass + atmospheric arp)
    if (step % 4 === 0) burstTone(125, 42, 0.19, 'sine', 0.16);
    if (step % 2 === 1) burstNoise(6800, 0.045, 0.032);
    const bassNotes = [55, 55, 65.4, 55, 49, 49, 61.7, 55];
    if (step % 2 === 0) burstTone(bassNotes[(step / 2) % bassNotes.length], bassNotes[(step / 2) % bassNotes.length] * 0.96, 0.22, 'triangle', 0.09);
    const arpNotes = [220, 261.6, 329.6, 392, 329.6, 261.6, 293.7, 220];
    if (step % 4 === 2) burstTone(arpNotes[(step / 2) % arpNotes.length], arpNotes[(step / 2) % arpNotes.length], 0.18, 'sawtooth', 0.028);
  }

  function toggleMusic() {
    musicEnabled = !musicEnabled;
    if (musicEnabled) {
      ensure();
      musicStep = 0;
      if (!musicTimer && typeof setInterval !== 'undefined') {
        musicTimer = setInterval(scheduleMusicBeat, 127); // ~118 BPM 16th notes
      }
    } else if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    return musicEnabled;
  }

  function playCrowdCheer() {
    burstNoise(1150, 0.72, 0.14);
    burstTone(330, 440, 0.35, 'triangle', 0.08);
    burstTone(494, 659, 0.42, 'triangle', 0.06);
  }

  return {
    unlock: ensure,
    toggleMusic,
    isMusicEnabled: () => musicEnabled,
    playCrowdCheer,
    update(speed, isAirborne, slashIntensity, wantedStars, elapsed, isSnowbike = false) {
      if (!unlocked || !ctx) return;
      const now = ctx.currentTime;
      const wLvl = Math.min(0.14, (speed / 46) * 0.12 + (isAirborne ? 0.03 : 0));
      windGain.gain.setTargetAtTime(wLvl, now, 0.08);
      windFilter.frequency.setTargetAtTime(240 + speed * 14, now, 0.1);

      const cLvl = isAirborne ? 0 : Math.min(0.16, slashIntensity * 0.09 + (speed > 8 ? 0.015 : 0));
      carveGain.gain.setTargetAtTime(cLvl, now, 0.06);
      carveFilter.frequency.setTargetAtTime(1100 + slashIntensity * 1400, now, 0.08);

      if (bikeGain && bikeOsc && bikeFilter) {
        if (isSnowbike) {
          const rpmFreq = 56 + Math.min(185, speed * 3.1);
          bikeOsc.frequency.setTargetAtTime(rpmFreq, now, 0.06);
          bikeFilter.frequency.setTargetAtTime(220 + speed * 12, now, 0.08);
          bikeGain.gain.setTargetAtTime(0.035 + Math.min(0.05, speed * 0.0012), now, 0.08);
        } else {
          bikeGain.gain.setTargetAtTime(0, now, 0.1);
        }
      }

      if (wantedStars >= 2) {
        const wail = 620 + Math.sin(elapsed * 4.5) * 190;
        sirenOsc.frequency.setTargetAtTime(wail, now, 0.05);
        sirenGain.gain.setTargetAtTime(0.02 + wantedStars * 0.006, now, 0.25);
      } else {
        sirenGain.gain.setTargetAtTime(0, now, 0.25);
      }
    },
    playPop: () => burstTone(160, 72, 0.13, 'triangle', 0.2),
    playStomp: (perfect = false) => {
      burstTone(110, 38, 0.18, 'sine', perfect ? 0.3 : 0.2);
      burstNoise(900, 0.14, 0.16);
      if (perfect) burstTone(520, 1040, 0.24, 'triangle', 0.12);
    },
    playUnstrap: (unstrapping) => burstTone(unstrapping ? 380 : 210, unstrapping ? 150 : 480, 0.12, 'square', 0.08),
    playPunch: (heavy = false) => {
      burstTone(heavy ? 140 : 185, 42, heavy ? 0.2 : 0.11, 'sine', heavy ? 0.34 : 0.22);
      burstNoise(heavy ? 520 : 1100, heavy ? 0.15 : 0.08, heavy ? 0.26 : 0.15);
    },
    playBoardSmash: () => {
      burstTone(240, 52, 0.24, 'sawtooth', 0.2);
      burstNoise(420, 0.22, 0.28);
    },
    playKO: () => {
      burstTone(180, 38, 0.38, 'sine', 0.36);
      burstTone(420, 260, 0.25, 'triangle', 0.1);
    },
    playKick: () => {
      burstTone(220, 55, 0.16, 'triangle', 0.3);
      burstNoise(880, 0.1, 0.22);
    },
    playWhoosh: () => {
      burstNoise(1350, 0.09, 0.12);
    },
    playSlam: () => {
      burstTone(95, 24, 0.42, 'sine', 0.42);
      burstNoise(340, 0.28, 0.34);
    },
    playCounter: () => {
      burstTone(880, 220, 0.24, 'triangle', 0.24);
      burstTone(110, 36, 0.28, 'sine', 0.34);
    },
    playDomino: () => {
      burstTone(360, 140, 0.11, 'square', 0.16);
      burstNoise(1600, 0.07, 0.14);
    },
    playPropSmash: () => {
      burstTone(210, 62, 0.16, 'square', 0.24);
      burstNoise(720, 0.18, 0.28);
    },
    updateAvalanche: (proximity01 = 0) => {
      if (!unlocked || !ctx || !avalancheGain || !avalancheFilter) return;
      const p = Math.max(0, Math.min(1, proximity01));
      const now = ctx.currentTime;
      avalancheGain.gain.setTargetAtTime(p * 0.24, now, 0.12);
      avalancheFilter.frequency.setTargetAtTime(95 + p * 185, now, 0.15);
    },
    playGrind: () => burstNoise(2600, 0.12, 0.1),
  };
}
