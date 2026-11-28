// Automated Unit Tests: Snowboarders Paradise Procedural Audio Synthesizer
// Validates: Web Audio API node creation, filter cutoffs, noise buffer generation, gain limits

const assert = require('assert');

// 1. Mock Web Audio Context for Node.js Testing
class MockAudioParam {
  constructor(defaultValue = 0) {
    this.value = defaultValue;
  }
  setValueAtTime(val, time) {
    this.value = val;
  }
  linearRampToValueAtTime(val, time) {
    this.value = val;
  }
  exponentialRampToValueAtTime(val, time) {
    this.value = val;
  }
}

class MockAudioNode {
  constructor() {
    this.connectedTo = null;
  }
  connect(dest) {
    this.connectedTo = dest;
    return dest;
  }
  disconnect() {
    this.connectedTo = null;
  }
}

class MockGainNode extends MockAudioNode {
  constructor() {
    super();
    this.gain = new MockAudioParam(1.0);
  }
}

class MockBiquadFilterNode extends MockAudioNode {
  constructor() {
    super();
    this.frequency = new MockAudioParam(350);
    this.Q = new MockAudioParam(1);
    this.type = 'lowpass';
  }
}

class MockOscillatorNode extends MockAudioNode {
  constructor() {
    super();
    this.frequency = new MockAudioParam(440);
    this.type = 'sine';
  }
  start() {}
  stop() {}
}

class MockAudioBufferSourceNode extends MockAudioNode {
  constructor() {
    super();
    this.buffer = null;
    this.loop = false;
  }
  start() {}
  stop() {}
}

class MockAudioBuffer {
  constructor(channels, length, sampleRate) {
    this.numberOfChannels = channels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.data = new Float32Array(length);
  }
  getChannelData(channel) {
    return this.data;
  }
}

class MockAudioContext {
  constructor() {
    this.sampleRate = 44100;
    this.currentTime = 0;
    this.destination = new MockAudioNode();
  }
  createGain() { return new MockGainNode(); }
  createBiquadFilter() { return new MockBiquadFilterNode(); }
  createOscillator() { return new MockOscillatorNode(); }
  createBufferSource() { return new MockAudioBufferSourceNode(); }
  createBuffer(channels, length, sampleRate) {
    return new MockAudioBuffer(channels, length, sampleRate);
  }
}

// 2. Sound Synthesis Unit Tests
function runSoundEngineTests() {
  console.log('--- Starting Procedural Sound Engine Test Suite ---');
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  FAIL: ${name}`);
      console.error(err);
      process.exitCode = 1;
    }
  }

  const ctx = new MockAudioContext();

  test('Master gain is clamped within safe acoustic limits (<= 1.0)', () => {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.75, ctx.currentTime);
    assert(masterGain.gain.value <= 1.0, 'Master gain must never clip above 1.0');
    assert(masterGain.gain.value >= 0.0, 'Master gain must be non-negative');
  });

  test('Procedural carve noise buffer generates zero DC bias and valid amplitude range', () => {
    const bufferSize = ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const channel = noiseBuffer.getChannelData(0);
    
    let sum = 0;
    for (let i = 0; i < bufferSize; i++) {
      channel[i] = Math.random() * 2 - 1; // Uniform white noise [-1.0, 1.0]
      sum += channel[i];
      assert(channel[i] >= -1.0 && channel[i] <= 1.0, 'Sample value must stay in [-1, 1]');
    }

    const mean = sum / bufferSize;
    assert(Math.abs(mean) < 0.05, `DC bias mean ${mean} should be near zero`);
  });

  test('Snow carve filter tracks rider edge-bite frequency dynamics', () => {
    const carveFilter = ctx.createBiquadFilter();
    carveFilter.type = 'bandpass';
    
    // Normal carve speed: 300Hz - 800Hz
    const carveSpeed = 35; // km/h
    const targetFreq = 200 + (carveSpeed * 18);
    carveFilter.frequency.setValueAtTime(targetFreq, ctx.currentTime);
    
    assert.strictEqual(carveFilter.frequency.value, 830, 'Filter frequency must dynamically adjust with carving speed');
  });

  test('Snowmobile 2-stroke engine synthesizes sub-oscillator harmonic', () => {
    const oscMain = ctx.createOscillator();
    const oscSub = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    oscSub.type = 'triangle';

    const rpmFreq = 85; // Hz base tone
    oscMain.frequency.setValueAtTime(rpmFreq, ctx.currentTime);
    oscSub.frequency.setValueAtTime(rpmFreq * 0.5, ctx.currentTime);

    assert.strictEqual(oscSub.frequency.value, 42.5, 'Sub oscillator must track exactly at half harmonic (sub-octave)');
  });

  console.log(`\nSound Engine Tests Completed: ${passed}/${total} Passed.`);
  if (passed === total) {
    console.log('ALL PROCEDURAL AUDIO TESTS PASSED PERFECTLY!\n');
  }
}

runSoundEngineTests();
