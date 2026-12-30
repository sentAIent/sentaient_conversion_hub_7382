import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  speakNeuralVoice,
  stopNeuralVoice,
  clearNeuralVoiceCache,
} from '../src/services/neuralVoicePlayer.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

class FakeAudio {
  constructor(src) {
    this.src = src;
    this.volume = 1;
    this.paused = false;
    this.onplay = null;
    this.onended = null;
    this.onerror = null;
    FakeAudio.instances.push(this);
  }
  play() {
    this.onplay?.();
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}
FakeAudio.instances = [];

test('speakNeuralVoice calls /api/maya-speech, caches clips, falls back on 404, and never uses speechSynthesis', async () => {
  clearNeuralVoiceCache();
  FakeAudio.instances = [];
  const calls = [];
  let speechSynthCalled = false;
  const prevWindow = globalThis.window;
  globalThis.window = {
    speechSynthesis: {
      speak: () => { speechSynthCalled = true; },
      cancel: () => { speechSynthCalled = true; },
    },
  };

  try {
    const okFetch = async (url, opts) => {
      calls.push({ url: String(url), body: JSON.parse(opts.body) });
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          provider: 'gemini_tts',
          audioDataUri: 'data:audio/wav;base64,UklGRg==',
        }),
      };
    };

    let started = 0;
    let ended = 0;
    const res1 = await speakNeuralVoice('Welcome aboard SentAIent.', {
      voiceName: 'Kore',
      stylePrompt: 'Speak warmly.',
      volume: 0.75,
      onStart: () => { started += 1; },
      onEnd: () => { ended += 1; },
      fetchImpl: okFetch,
      AudioCtor: FakeAudio,
    });
    assert.equal(res1.ok, true);
    assert.equal(res1.cached, false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, '/api/maya-speech');
    assert.equal(calls[0].body.voiceName, 'Kore');
    assert.equal(calls[0].body.stylePrompt, 'Speak warmly.');
    assert.equal(FakeAudio.instances[0].volume, 0.75);
    assert.equal(started, 1);

    // Second call with identical text/voice/style hits in-memory cache (0 network calls)
    const res2 = await speakNeuralVoice('Welcome aboard SentAIent.', {
      voiceName: 'Kore',
      stylePrompt: 'Speak warmly.',
      volume: 0.5,
      fetchImpl: okFetch,
      AudioCtor: FakeAudio,
    });
    assert.equal(res2.ok, true);
    assert.equal(res2.cached, true);
    assert.equal(calls.length, 1, 'Cached clip must not refetch');
    assert.equal(FakeAudio.instances[1].volume, 0.5);

    // 404 on /api/maya-speech falls back to /.netlify/functions/maya-speech
    const fbCalls = [];
    const fallbackFetch = async (url) => {
      fbCalls.push(String(url));
      if (String(url) === '/api/maya-speech') {
        return { ok: false, status: 404, json: async () => ({}) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, audioDataUri: 'data:audio/wav;base64,UklGRg==' }),
      };
    };
    const res3 = await speakNeuralVoice('Engage shields.', {
      voiceName: 'Algenib',
      fetchImpl: fallbackFetch,
      AudioCtor: FakeAudio,
    });
    assert.equal(res3.ok, true);
    assert.deepEqual(fbCalls, ['/api/maya-speech', '/.netlify/functions/maya-speech']);

    // Network/API failure handles gracefully and never invokes window.speechSynthesis
    let gotError = false;
    const res4 = await speakNeuralVoice('Offline line.', {
      voiceName: 'Despina',
      fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }),
      onError: () => { gotError = true; },
      onEnd: () => { ended += 1; },
      AudioCtor: FakeAudio,
    });
    assert.equal(res4.ok, false);
    assert.equal(gotError, true);
    assert.equal(speechSynthCalled, false, 'Must NEVER fall back to robotic window.speechSynthesis');
    assert.ok(ended >= 1);

    stopNeuralVoice();
  } finally {
    globalThis.window = prevWindow;
  }
});

test('all 4 frontend voice widgets use neuralVoicePlayer with zero speechSynthesis references', () => {
  const widgetFiles = [
    'src/components/MayaExecutiveAvatar.jsx',
    'src/pages/interstellar/PvPArenaStaking.jsx',
    'src/pages/interstellar/GalacticArchaeologyCodex.jsx',
    'src/pages/interstellar/VoiceCopilotSystem.jsx',
  ];
  for (const rel of widgetFiles) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/speechSynthesis/i.test(src), false, `${rel} must not reference speechSynthesis`);
    assert.ok(src.includes('neuralVoicePlayer'), `${rel} must import neuralVoicePlayer`);
    assert.ok(src.includes('speakNeuralVoice'), `${rel} must call speakNeuralVoice`);
    assert.ok(src.includes('stopNeuralVoice'), `${rel} must clean up via stopNeuralVoice`);
  }
});

test('autopilot-translate.js uses gemini-3.8-flash-tts first and includes brand pronunciation rules', () => {
  const src = fs.readFileSync(path.join(ROOT, 'netlify/functions/autopilot-translate.js'), 'utf8');
  const idx38 = src.indexOf('gemini-3.8-flash-tts');
  const idx31 = src.indexOf('gemini-3.1-flash-tts-preview');
  const idx25 = src.indexOf('gemini-2.5-flash-preview-tts');
  assert.ok(idx38 > 0 && idx31 > idx38 && idx25 > idx31, 'TTS model chain must try 3.8 -> 3.1 -> 2.5');
  assert.ok(src.includes('sentaient.com/contangoquant'), 'Must include Contango Quant URL pronunciation rule');
  assert.ok(src.includes('sentient dot com, slash Contango Quant'), 'Must speak slash Contango Quant cleanly');
});
