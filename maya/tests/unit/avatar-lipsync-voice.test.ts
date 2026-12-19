import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  AVATAR_PRESET_OPTIONS,
  getAvatarPresetById,
  getProfessionalAvatarPresets,
} from '@/lib/avatar-presets';
import {
  GEMINI_STUDIO_VOICES,
  getGeminiVoiceSpec,
  isVoiceGenderMatch,
  pickBrowserSpeechVoice,
  resolveVoiceForAvatar,
} from '@/lib/avatar-voices';
import {
  ALL_VISEME_CODES,
  LipSyncController,
  analyzeAudioLipSyncFrame,
  buildVisemeTimeline,
  cleanTextForLipSync,
  createAcousticLipSyncState,
  createSilentVisemeWeights,
  evaluateLipSyncFrame,
  sampleVisemeTimeline,
  type VisemeCode,
} from '@/lib/avatar-lipsync';
import {
  applyFacialExpressionToGlbMesh,
  applyFacialExpressionToVrm,
} from '@/lib/avatar-expressions';
import { PANEL_SCENARIOS } from '@/lib/multi-avatar-panel';
import { ROLEPLAY_SCENARIOS } from '@/lib/roleplay-engine';
import { IMMERSION_LANGUAGES } from '@/lib/language-immersion';

async function loadRealGlb(relPath: string): Promise<THREE.Object3D> {
  const g = globalThis as Record<string, any>;
  if (!g.self) g.self = g;
  if (!g.createImageBitmap) g.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
  if (!g.Image) {
    g.Image = class {
      height = 0;
      onload?: () => void;
      set src(_v: string) {
        setTimeout(() => {
          this.height = 1;
          this.onload?.();
        }, 0);
      }
    };
  }
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const absPath = path.resolve(process.cwd(), relPath);
  const buf = fs.readFileSync(absPath);
  const ab = Uint8Array.from(buf).buffer;
  const gltf = await new Promise<any>((resolve, reject) => loader.parse(ab, '', resolve, reject));
  return gltf.scene;
}

function makeFakeAnalyser(
  rmsAmplitude: number,
  options: {
    freqFill?: number[];
    skipTimeDomain?: boolean;
    zeroCrossingsPerStep?: boolean;
    lowBand?: number;
    midBand?: number;
    highBand?: number;
  } = {}
): AnalyserNode {
  const fftSize = 512;
  const binCount = fftSize / 2;
  const sampleRate = 48000;
  const hzPerBin = sampleRate / fftSize; // 93.75 Hz/bin

  return {
    fftSize,
    frequencyBinCount: binCount,
    context: { sampleRate } as BaseAudioContext,
    getFloatTimeDomainData(arr: Float32Array) {
      if (options.skipTimeDomain) {
        arr.fill(0);
        return;
      }
      if (options.zeroCrossingsPerStep) {
        for (let i = 0; i < arr.length; i += 1) {
          arr[i] = i % 2 === 0 ? rmsAmplitude : -rmsAmplitude;
        }
        return;
      }
      for (let i = 0; i < arr.length; i += 1) {
        arr[i] = rmsAmplitude * Math.sin(i * 0.25);
      }
    },
    getByteFrequencyData(arr: Uint8Array) {
      arr.fill(0);
      if (options.freqFill?.length) {
        for (let i = 0; i < Math.min(arr.length, options.freqFill.length); i += 1) {
          arr[i] = options.freqFill[i];
        }
        return;
      }
      if (
        options.lowBand !== undefined ||
        options.midBand !== undefined ||
        options.highBand !== undefined
      ) {
        for (let b = 1; b < arr.length; b += 1) {
          const hz = b * hzPerBin;
          if (hz >= 120 && hz < 650 && options.lowBand !== undefined) arr[b] = options.lowBand;
          else if (hz >= 650 && hz < 2100 && options.midBand !== undefined) arr[b] = options.midBand;
          else if (hz >= 2100 && hz <= 6500 && options.highBand !== undefined)
            arr[b] = options.highBand;
        }
        return;
      }
      if (rmsAmplitude > 0) {
        for (let i = 6; i < 24; i += 1) arr[i] = 175;
      }
    },
  } as unknown as AnalyserNode;
}

function cloneMeshesForComparison(root: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  root.traverse((o: any) => {
    if (o.isMesh && o.morphTargetDictionary && o.morphTargetInfluences) {
      meshes.push(o);
    }
  });
  return meshes;
}

function resetMeshMorphs(meshes: THREE.Mesh[]): void {
  for (const m of meshes) {
    if (m.morphTargetInfluences) {
      m.morphTargetInfluences.fill(0);
    }
  }
}

describe('Voice Matching, Gender Alignment & Dual-Signal Coarticulated Lip-Sync', () => {
  const origFetch = globalThis.fetch;
  const origGeminiKey = process.env.GEMINI_API_KEY;
  const origGoogleGenaiKey = process.env.GOOGLE_GENAI_API_KEY;
  const origGoogleKey = process.env.GOOGLE_API_KEY;
  const origViteGeminiKeyOuter = process.env.VITE_GEMINI_API_KEY;

  beforeAll(async () => {
    await MeshoptDecoder.ready;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
    if (origGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = origGeminiKey;
    if (origGoogleGenaiKey === undefined) delete process.env.GOOGLE_GENAI_API_KEY;
    else process.env.GOOGLE_GENAI_API_KEY = origGoogleGenaiKey;
    if (origGoogleKey === undefined) delete process.env.GOOGLE_API_KEY;
    else process.env.GOOGLE_API_KEY = origGoogleKey;
    if (origViteGeminiKeyOuter === undefined) delete process.env.VITE_GEMINI_API_KEY;
    else process.env.VITE_GEMINI_API_KEY = origViteGeminiKeyOuter;
  });

  it('assigns valid gender-matched Gemini voices and distinct voiceStylePrompts across all 24 avatars and 10 unique executive voices', () => {
    expect(GEMINI_STUDIO_VOICES.length).toBeGreaterThanOrEqual(27);

    for (const preset of AVATAR_PRESET_OPTIONS) {
      const voiceSpec = getGeminiVoiceSpec(preset.defaultVoice);
      expect(voiceSpec, `Unknown defaultVoice on ${preset.name}`).toBeDefined();
      expect(
        isVoiceGenderMatch(preset.defaultVoice, preset.gender),
        `Gender mismatch on ${preset.name}: avatar=${preset.gender}, voice=${preset.defaultVoice} (${voiceSpec?.gender})`
      ).toBe(true);
      expect(Boolean(preset.voiceStylePrompt && preset.voiceStylePrompt.length > 15)).toBe(true);
    }

    // Specific critical checks: females never get male Algenib; CEO Richard Thorne gets male Algenib
    expect(getGeminiVoiceSpec(getAvatarPresetById('/avatars/enterprise/business-female-02.glb')?.defaultVoice)?.gender).toBe('female');
    expect(getGeminiVoiceSpec(getAvatarPresetById('/avatars/vrm1-sample.vrm')?.defaultVoice)?.gender).toBe('female');
    expect(getGeminiVoiceSpec(getAvatarPresetById('/avatars/avatar-sample-a.vrm')?.defaultVoice)?.gender).toBe('female');
    expect(getAvatarPresetById('/avatars/enterprise/business-male-ceo.glb')?.defaultVoice).toBe('Algenib');
    expect(getGeminiVoiceSpec('Algenib')?.gender).toBe('male');

    // Every human enterprise executive has a distinct unique voice
    const humanExecs = getProfessionalAvatarPresets().filter(
      (p) => p.rigType === 'rocketbox' || p.rigType === 'valid'
    );
    expect(humanExecs).toHaveLength(10);
    const execVoices = humanExecs.map((p) => p.defaultVoice);
    expect(new Set(execVoices).size).toBe(10);
  });

  it('overrides stale cross-gender voices and picks matching browser SpeechSynthesis voices', () => {
    const elena = getAvatarPresetById('/avatars/enterprise/business-female-02.glb');
    const ceo = getAvatarPresetById('/avatars/enterprise/business-male-ceo.glb');

    expect(resolveVoiceForAvatar(elena, 'Algenib')).toBe('Erinome');
    expect(resolveVoiceForAvatar(ceo, 'Aoede')).toBe('Algenib');
    expect(resolveVoiceForAvatar(elena, 'Kore')).toBe('Kore');

    const mockOsVoices = [
      { name: 'Samantha', lang: 'en-US' },
      { name: 'Victoria', lang: 'en-US' },
      { name: 'Daniel', lang: 'en-GB' },
      { name: 'Arthur', lang: 'en-GB' },
    ] as unknown as SpeechSynthesisVoice[];

    const malePick = pickBrowserSpeechVoice(mockOsVoices, {
      gender: 'male',
      voiceName: 'Algenib',
      lang: 'en-US',
    });
    expect(malePick.voice?.name).toMatch(/Arthur|Daniel/);
    expect(malePick.pitch).toBeLessThan(0.95);

    const femalePick = pickBrowserSpeechVoice(mockOsVoices, {
      gender: 'female',
      voiceName: 'Erinome',
      lang: 'en-US',
    });
    expect(femalePick.voice?.name).toMatch(/Victoria|Samantha/);
    expect(femalePick.pitch).toBeGreaterThanOrEqual(0.95);

    const roboticVsNaturalVoices = [
      { name: 'Fred', lang: 'en-US' },
      { name: 'Ralph', lang: 'en-US' },
      { name: 'Albert', lang: 'en-US' },
      { name: 'Flo', lang: 'en-US' },
      { name: 'Reed', lang: 'en-US' },
      { name: 'Alex', lang: 'en-US' },
      { name: 'Google US English', lang: 'en-US' },
      { name: 'Microsoft Guy Online (Natural) - English (United States)', lang: 'en-US' },
      { name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US' },
    ] as unknown as SpeechSynthesisVoice[];

    const naturalMalePick = pickBrowserSpeechVoice(roboticVsNaturalVoices, {
      gender: 'male',
      voiceName: 'Charon',
      lang: 'en-US',
    });
    expect(naturalMalePick.voice?.name).toMatch(/Natural|Neural|Google/);
    expect(naturalMalePick.voice?.name).not.toMatch(/Fred|Ralph|Albert|Reed/i);

    const naturalFemalePick = pickBrowserSpeechVoice(roboticVsNaturalVoices, {
      gender: 'female',
      voiceName: 'Aoede',
      lang: 'en-US',
    });
    expect(naturalFemalePick.voice?.name).toMatch(/Natural|Neural|Aria|Google/);
    expect(naturalFemalePick.voice?.name).not.toMatch(/Flo/i);
  });

  it('maintains 1:1 parity across Maya Studio, sentAIent Website Engine, Panel/Roleplay Scenarios, and Language Immersion', async () => {
    const webEngine = await import('../../../src/services/mayaEngine.js');
    const webLipSync = await import('../../../src/services/mayaLipSync.js');

    // 1. All 24 presets match across Maya Studio and Website Widget
    expect(webEngine.MAYA_AVATAR_PRESETS).toHaveLength(AVATAR_PRESET_OPTIONS.length);
    for (const mayaPreset of AVATAR_PRESET_OPTIONS) {
      const webPreset = webEngine.MAYA_AVATAR_PRESETS.find((p: any) => p.id === mayaPreset.id);
      expect(webPreset, `Missing website preset for ${mayaPreset.id}`).toBeDefined();
      expect(webPreset!.gender).toBe(mayaPreset.gender);
      expect(webPreset!.defaultVoice).toBe(mayaPreset.defaultVoice);
      expect(webPreset!.voiceStylePrompt).toBe(mayaPreset.voiceStylePrompt);
    }

    // 2. All 27 voices match across GEMINI_STUDIO_VOICES and MAYA_VOICES (13 female, 14 male)
    expect(webEngine.MAYA_VOICES).toHaveLength(GEMINI_STUDIO_VOICES.length);
    expect(GEMINI_STUDIO_VOICES.filter((v) => v.gender === 'female')).toHaveLength(13);
    expect(GEMINI_STUDIO_VOICES.filter((v) => v.gender === 'male')).toHaveLength(14);
    for (const v of GEMINI_STUDIO_VOICES) {
      const wv = webEngine.MAYA_VOICES.find((x: any) => x.id === v.id);
      expect(wv, `Missing website MAYA_VOICES entry ${v.id}`).toBeDefined();
      expect(wv!.gender).toBe(v.gender);
      expect(webEngine.resolveVoiceForAvatar({ gender: v.gender, defaultVoice: v.id }, 'Algenib')).toBe(
        resolveVoiceForAvatar({ gender: v.gender, defaultVoice: v.id }, 'Algenib')
      );
    }

    // 3. Multi-avatar panel judges and roleplay opponents match their avatar preset gender
    for (const panel of PANEL_SCENARIOS) {
      for (const judge of panel.judges) {
        const preset = getAvatarPresetById(judge.avatarId);
        expect(preset, `Panel judge avatar missing preset: ${judge.avatarId}`).toBeDefined();
        expect(
          isVoiceGenderMatch(judge.voiceName, preset?.gender),
          `Panel judge ${judge.name} (${judge.avatarId}) has mismatched voice ${judge.voiceName}`
        ).toBe(true);
      }
    }
    for (const sc of ROLEPLAY_SCENARIOS) {
      const preset = getAvatarPresetById(sc.opponentPersona.avatarId);
      expect(preset, `Roleplay opponent missing preset: ${sc.opponentPersona.avatarId}`).toBeDefined();
      expect(
        isVoiceGenderMatch(sc.opponentPersona.voiceName, preset?.gender),
        `Roleplay opponent ${sc.opponentPersona.name} has mismatched voice ${sc.opponentPersona.voiceName}`
      ).toBe(true);
    }

    // 4. Language lists never hardcode male gravelly Algenib as generic default
    for (const lang of IMMERSION_LANGUAGES) {
      expect(lang.recommendedVoice).not.toBe('Algenib');
      expect(getGeminiVoiceSpec(lang.recommendedVoice)).toBeDefined();
    }
    for (const lang of webEngine.SUPPORTED_LANGUAGES) {
      expect(lang.recommendedVoice).not.toBe('Algenib');
      expect(getGeminiVoiceSpec(lang.recommendedVoice)).toBeDefined();
    }

    // 5. Cross-app lip-sync parity across dense timestamps
    const sampleText = '```ts\nconst x = 1;\n```\nPop **bold** [Strategy](https://sentaient.com) 2026!';
    expect(webLipSync.cleanTextForLipSync(sampleText)).toBe(cleanTextForLipSync(sampleText));
    const tsTl = buildVisemeTimeline(sampleText, 3.0);
    const jsTl = webLipSync.buildVisemeTimeline(sampleText, 3.0);
    expect(jsTl.durationSec).toBe(tsTl.durationSec);
    expect(jsTl.segments.length).toBe(tsTl.segments.length);
    for (let k = 0; k <= 30; k += 1) {
      const t = (k / 30) * 3.0;
      const a = sampleVisemeTimeline(tsTl, t);
      const b = webLipSync.sampleVisemeTimeline(jsTl, t);
      for (const code of ALL_VISEME_CODES) {
        expect(b[code]).toBeCloseTo(a[code], 5);
      }
      expect(b.jawOpen).toBeCloseTo(a.jawOpen, 5);
      expect(b.energy).toBeCloseTo(a.energy, 5);
    }
  });

  it('builds mutually-exclusive coarticulated viseme timelines with bilabial closure and silence pauses', () => {
    const tl = buildVisemeTimeline('Mama buys pop. Strategy matters!', 2.4);
    expect(tl.durationSec).toBe(2.4);
    expect(tl.segments.some((s) => s.viseme === 'PP')).toBe(true);
    expect(tl.segments.some((s) => s.viseme === 'AA')).toBe(true);
    expect(tl.segments.some((s) => s.viseme === 'SS')).toBe(true);
    expect(tl.segments.some((s) => s.isSilence)).toBe(true);

    const firstPp = tl.segments.find((s) => s.viseme === 'PP')!;
    const ppSample = sampleVisemeTimeline(tl, (firstPp.startSec + firstPp.endSec) / 2);
    expect(ppSample.PP).toBeGreaterThan(0.5);
    expect(ppSample.jawOpen).toBeLessThan(0.15);

    const periodPause = tl.segments.find((s) => s.isSilence && s.endSec - s.startSec > 0.1)!;
    const pauseSample = sampleVisemeTimeline(tl, (periodPause.startSec + periodPause.endSec) / 2);
    expect(pauseSample.jawOpen).toBeLessThan(0.1);
  });

  it('produces all 14 visemes cleanly and obeys coarticulation & jaw invariants across 500 dense stress samples', () => {
    const cleaned = cleanTextForLipSync(
      'Check ```code block``` and `inline` plus [Liquid](https://sentaient.com/liquid) https://example.com **now**!'
    );
    expect(cleaned).toBe('Check and inline plus Liquid now!');

    const complexPhrase =
      'Batch photography shapes every voice: 0123456789!Think through sharp quick checks, smooth blue skies, warm autumn mornings, and yellow snow.';
    const tl = buildVisemeTimeline(complexPhrase, 6.0);
    const seen = new Set<VisemeCode>(tl.segments.map((s) => s.viseme));
    for (const code of ALL_VISEME_CODES) {
      expect(seen.has(code), `Expected viseme ${code} in complex utterance`).toBe(true);
    }

    // 500 dense timeline samples verifying bounded finite outputs, <=2 non-sil visemes, sum <= 1, and PP/sil jaw suppression
    for (let i = 0; i < 500; i += 1) {
      const t = (i / 500) * 6.0;
      const s = sampleVisemeTimeline(tl, t);
      let nonSilCount = 0;
      let nonSilSum = 0;
      for (const code of ALL_VISEME_CODES) {
        expect(Number.isFinite(s[code])).toBe(true);
        expect(s[code]).toBeGreaterThanOrEqual(0);
        expect(s[code]).toBeLessThanOrEqual(1.0001);
        if (code !== 'sil' && s[code] > 0.001) {
          nonSilCount += 1;
          nonSilSum += s[code];
        }
      }
      expect(nonSilCount).toBeLessThanOrEqual(2);
      expect(nonSilSum).toBeLessThanOrEqual(1.0001);
      expect(s.jawOpen).toBeGreaterThanOrEqual(0);
      expect(s.jawOpen).toBeLessThanOrEqual(1);
      if (s.PP > 0.7) expect(s.jawOpen).toBeLessThan(0.15);
      if (s.sil > 0.8) expect(s.jawOpen).toBeLessThan(0.1);
    }
  });

  it('gates phoneme visemes on real acoustic RMS, classifies spectral formants, survives timeline overruns, and handles controller lifecycle', () => {
    const ctrl = new LipSyncController();
    ctrl.startAudioClip('All options open up cleanly.', 2.0);
    const acState = createAcousticLipSyncState();

    // Active speech RMS opens gate and produces energy
    const loudAnalyser = makeFakeAnalyser(0.14);
    let weights = evaluateLipSyncFrame({
      isSpeaking: true,
      analyser: loudAnalyser,
      acousticState: acState,
      controller: ctrl,
      nowMs: (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 150,
      dt: 0.03,
    });
    expect(weights.energy).toBeGreaterThan(0.22);

    // Silence RMS shuts mouth promptly even while isSpeaking flag is true
    const silentAnalyser = makeFakeAnalyser(0.0);
    for (let i = 0; i < 12; i += 1) {
      weights = evaluateLipSyncFrame({
        isSpeaking: true,
        analyser: silentAnalyser,
        acousticState: acState,
        controller: ctrl,
        prevWeights: weights,
        dt: 0.033,
      });
    }
    expect(weights.energy).toBeLessThan(0.05);
    expect(weights.jawOpen).toBeLessThan(0.05);

    // Timeline overrun resilience: past timeline.durationSec while real audio is still speaking loudly
    const overrunCtrl = new LipSyncController();
    overrunCtrl.startAudioClip('Short', 0.4);
    const midVowelAnalyser = makeFakeAnalyser(0.15, { lowBand: 20, midBand: 240, highBand: 20 });
    const overrunState = createAcousticLipSyncState();
    let overrunWeights = createSilentVisemeWeights();
    const overrunNow = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 1200;
    for (let i = 0; i < 6; i += 1) {
      overrunWeights = evaluateLipSyncFrame({
        isSpeaking: true,
        analyser: midVowelAnalyser,
        acousticState: overrunState,
        controller: overrunCtrl,
        nowMs: overrunNow + i * 20,
        prevWeights: overrunWeights,
        dt: 0.03,
      });
    }
    expect(overrunWeights.energy).toBeGreaterThan(0.45);
    expect(overrunWeights.jawOpen).toBeGreaterThan(0.16);
    expect(overrunWeights.jawOpen).toBeLessThan(0.5);

    // 3-band spectral formant classification: low -> O/U, mid -> AA/E, high+ZCR -> SS, high+lowZCR -> I
    const testFormant = (opts: Parameters<typeof makeFakeAnalyser>[1], expected: VisemeCode[]) => {
      const c = new LipSyncController(); // idle -> pure formant path
      const st = createAcousticLipSyncState();
      const an = makeFakeAnalyser(0.16, opts);
      let res = createSilentVisemeWeights();
      for (let i = 0; i < 6; i += 1) {
        res = evaluateLipSyncFrame({ isSpeaking: true, analyser: an, acousticState: st, controller: c, prevWeights: res, dt: 0.03 });
      }
      const peak = expected.some((v) => res[v] > 0.35);
      expect(peak, `Expected one of ${expected.join('/')} to exceed 0.35, got ${JSON.stringify(res)}`).toBe(true);
    };
    testFormant({ lowBand: 240, midBand: 15, highBand: 15 }, ['O', 'U']);
    testFormant({ lowBand: 15, midBand: 240, highBand: 15 }, ['AA', 'E']);
    testFormant({ lowBand: 10, midBand: 20, highBand: 240, zeroCrossingsPerStep: true }, ['SS']);
    testFormant({ lowBand: 10, midBand: 20, highBand: 240, zeroCrossingsPerStep: false }, ['I', 'E']);

    // Frequency-only RMS fallback when time-domain buffer is zeros
    const freqOnlySt = createAcousticLipSyncState();
    const freqOnlyAn = makeFakeAnalyser(0, { skipTimeDomain: true, midBand: 220 });
    for (let i = 0; i < 5; i += 1) {
      analyzeAudioLipSyncFrame(freqOnlyAn, freqOnlySt);
    }
    expect(freqOnlySt.envelope).toBeGreaterThan(0.2);

    // LipSyncController HTMLAudioElement dynamic duration rescale & paused freeze
    const mockAudio = {
      duration: Number.NaN,
      currentTime: 0.5,
      paused: false,
    };
    const audioCtrl = new LipSyncController();
    audioCtrl.startAudioClip(
      'Pop options open loudly across teams today!',
      1.0,
      mockAudio as unknown as HTMLAudioElement
    );
    mockAudio.duration = 4.0;
    const atHalfSec = audioCtrl.sample(0);
    expect(atHalfSec).not.toBeNull();
    // Pause at 1.2s -> elapsed should lock at currentTime = 1.2s regardless of wall-clock nowMs
    mockAudio.paused = true;
    mockAudio.currentTime = 1.2;
    const p1 = audioCtrl.sample(1000)!;
    const p2 = audioCtrl.sample(9000)!;
    for (const code of ALL_VISEME_CODES) {
      expect(p2[code]).toBe(p1[code]);
    }

    // Browser utterance + boundary jump sync + timer pause/resume/stop + decay to zero
    const brCtrl = new LipSyncController();
    const brText = 'Alpha beta gamma delta epsilon!';
    brCtrl.startBrowserUtterance(brText, 1.0);
    brCtrl.notifyBrowserBoundary(brText.indexOf('delta'));
    const brSample = brCtrl.sample()!;
    expect(brSample).not.toBeNull();
    brCtrl.pause();
    const paused1 = brCtrl.sample(Date.now() + 2000)!;
    const paused2 = brCtrl.sample(Date.now() + 5000)!;
    expect(paused2.jawOpen).toBe(paused1.jawOpen);
    brCtrl.resume();
    brCtrl.stop();
    expect(brCtrl.sample()).toBeNull();

    let decay = weights;
    decay.jawOpen = 0.7;
    decay.AA = 0.7;
    for (let i = 0; i < 15; i += 1) {
      decay = evaluateLipSyncFrame({ isSpeaking: false, prevWeights: decay, dt: 0.033 });
    }
    expect(decay.jawOpen).toBeLessThan(0.02);
    expect(decay.AA).toBeLessThan(0.02);
  });

  it('drives native non-clipping visemes identically across Maya & Website engines on ALL 12 real GLBs and VRM', async () => {
    const webControls = await import('../../../src/services/mayaAvatarControls.js');

    const ppLip = { ...createSilentVisemeWeights(), sil: 0, PP: 0.92, jawOpen: 0, energy: 0.85 };
    const aaLip = { ...createSilentVisemeWeights(), sil: 0, AA: 0.95, jawOpen: 0.88, energy: 0.9 };
    const ffLip = { ...createSilentVisemeWeights(), sil: 0, FF: 0.9, jawOpen: 0.1, energy: 0.75 };
    const ssLip = { ...createSilentVisemeWeights(), sil: 0, SS: 0.9, jawOpen: 0.1, energy: 0.75 };
    const silLip = createSilentVisemeWeights();

    // 1. All 7 Rocketbox Enterprise GLBs
    const rocketboxPaths = [
      'public/avatars/enterprise/business-male-ceo.glb',
      'public/avatars/enterprise/business-male-01.glb',
      'public/avatars/enterprise/business-male-02.glb',
      'public/avatars/enterprise/business-female-03.glb',
      'public/avatars/enterprise/business-male-04.glb',
      'public/avatars/enterprise/business-female-04.glb',
      'public/avatars/enterprise/business-male-06.glb',
    ];
    for (const rel of rocketboxPaths) {
      const root = await loadRealGlb(rel);
      const meshes = cloneMeshesForComparison(root);
      const head = meshes.find((m) => m.morphTargetDictionary?.AA_VI_01_PP !== undefined)!;
      expect(head, `Missing Rocketbox viseme mesh in ${rel}`).toBeTruthy();

      applyFacialExpressionToGlbMesh(head, 'neutral', { isSpeaking: true, talkValue: 0.85, lipSync: ppLip, blinkVal: 0, lerpAlpha: 1 });
      const mayaPpInfluences = [...head.morphTargetInfluences!];
      expect(head.morphTargetInfluences![head.morphTargetDictionary!.AA_VI_01_PP]).toBeGreaterThan(0.5);
      expect(head.morphTargetInfluences![head.morphTargetDictionary!.AK_25_JawOpen]).toBe(0);

      resetMeshMorphs([head]);
      webControls.applyFacialExpressionToGlbMesh(head, 'neutral', { isSpeaking: true, talkValue: 0.85, lipSync: ppLip, blinkVal: 0, lerpAlpha: 1 });
      expect(head.morphTargetInfluences!).toEqual(mayaPpInfluences);

      applyFacialExpressionToGlbMesh(head, 'neutral', { isSpeaking: true, talkValue: 0.9, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
      expect(head.morphTargetInfluences![head.morphTargetDictionary!.AA_VI_10_aa]).toBeGreaterThan(0.35);
      expect(head.morphTargetInfluences![head.morphTargetDictionary!.AA_VI_10_aa]).toBeLessThanOrEqual(0.65);
      expect(head.morphTargetInfluences![head.morphTargetDictionary!.AK_25_JawOpen]).toBeLessThanOrEqual(0.25);

      applyFacialExpressionToGlbMesh(head, 'surprised', { isSpeaking: false, talkValue: 0, lipSync: silLip, blinkVal: 0, lerpAlpha: 1 });
      expect(head.morphTargetInfluences![head.morphTargetDictionary!.AA_VI_00_Sil]).toBe(0);
      expect(head.morphTargetInfluences![head.morphTargetDictionary!.AA_VI_10_aa]).toBe(0);

      applyFacialExpressionToGlbMesh(head, 'neutral', { isSpeaking: false, talkValue: 0, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
      expect(head.morphTargetInfluences![head.morphTargetDictionary!.AA_VI_10_aa]).toBe(0);
      expect(head.morphTargetInfluences![head.morphTargetDictionary!.AK_25_JawOpen]).toBe(0);
    }

    // 2. All 3 VALID Enterprise GLBs (Victoria, Elena, Nadia) including h_TeethDown lockstep & FF/SS consonants
    for (const rel of [
      'public/avatars/enterprise/business-female-01.glb',
      'public/avatars/enterprise/business-female-02.glb',
      'public/avatars/enterprise/business-female-05.glb',
    ]) {
      const root = await loadRealGlb(rel);
      const headMesh = root.getObjectByName('H_DDS_HighRes') as THREE.Mesh;
      const teethMesh = root.getObjectByName('h_TeethDown') as THREE.Mesh;
      expect(headMesh, `Missing H_DDS_HighRes in ${rel}`).toBeTruthy();
      expect(teethMesh, `Missing h_TeethDown in ${rel}`).toBeTruthy();

      for (const m of [headMesh, teethMesh]) {
        applyFacialExpressionToGlbMesh(m, 'neutral', { isSpeaking: true, talkValue: 0.85, lipSync: ppLip, blinkVal: 0, lerpAlpha: 1 });
      }
      const mayaValidHead = [...headMesh.morphTargetInfluences!];
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.MPB_Up_h']]).toBeGreaterThan(0.5);
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.MouthOpen_h']]).toBe(0);

      resetMeshMorphs([headMesh]);
      webControls.applyFacialExpressionToGlbMesh(headMesh, 'neutral', { isSpeaking: true, talkValue: 0.85, lipSync: ppLip, blinkVal: 0, lerpAlpha: 1 });
      expect(headMesh.morphTargetInfluences!).toEqual(mayaValidHead);

      for (const m of [headMesh, teethMesh]) {
        applyFacialExpressionToGlbMesh(m, 'neutral', { isSpeaking: true, talkValue: 0.9, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
      }
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.AE_AA_h']]).toBeGreaterThan(0.32);
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.AE_AA_h']]).toBeLessThanOrEqual(0.58);
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.MouthOpen_h']]).toBeLessThanOrEqual(0.18);
      const teethAaKey = teethMesh.morphTargetDictionary!['t_AE_AA_h'] !== undefined ? 't_AE_AA_h' : 'h_teeth.t_AE_AA_h';
      expect(teethMesh.morphTargetInfluences![teethMesh.morphTargetDictionary![teethAaKey]]).toBeGreaterThan(0.32);
      expect(teethMesh.morphTargetInfluences![teethMesh.morphTargetDictionary![teethAaKey]]).toBeLessThanOrEqual(0.58);

      applyFacialExpressionToGlbMesh(headMesh, 'neutral', { isSpeaking: true, talkValue: 0.75, lipSync: ffLip, blinkVal: 0, lerpAlpha: 1 });
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.FV_h']]).toBeGreaterThan(0.45);
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.MouthOpen_h']]).toBeLessThanOrEqual(0.05);

      applyFacialExpressionToGlbMesh(headMesh, 'neutral', { isSpeaking: true, talkValue: 0.75, lipSync: ssLip, blinkVal: 0, lerpAlpha: 1 });
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.S_h']]).toBeGreaterThan(0.45);
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.MouthOpen_h']]).toBeLessThanOrEqual(0.05);

      applyFacialExpressionToGlbMesh(headMesh, 'neutral', { isSpeaking: false, talkValue: 0, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.AE_AA_h']]).toBe(0);
      expect(headMesh.morphTargetInfluences![headMesh.morphTargetDictionary!['h_expressions.MouthOpen_h']]).toBe(0);
    }

    // 3. ARKit Realistic Male (realistic-male.glb)
    const arkitRoot = await loadRealGlb('public/avatars/realistic-male.glb');
    const arkitMesh = cloneMeshesForComparison(arkitRoot).find((m) => m.morphTargetDictionary?.viseme_aa !== undefined)!;
    expect(arkitMesh).toBeTruthy();
    applyFacialExpressionToGlbMesh(arkitMesh, 'neutral', { isSpeaking: true, talkValue: 0.85, lipSync: ppLip, blinkVal: 0, lerpAlpha: 1 });
    expect(arkitMesh.morphTargetInfluences![arkitMesh.morphTargetDictionary!.viseme_PP]).toBeGreaterThan(0.5);
    expect(arkitMesh.morphTargetInfluences![arkitMesh.morphTargetDictionary!.jawOpen]).toBe(0);
    applyFacialExpressionToGlbMesh(arkitMesh, 'neutral', { isSpeaking: true, talkValue: 0.9, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
    expect(arkitMesh.morphTargetInfluences![arkitMesh.morphTargetDictionary!.viseme_aa]).toBeGreaterThan(0.35);
    expect(arkitMesh.morphTargetInfluences![arkitMesh.morphTargetDictionary!.viseme_aa]).toBeLessThanOrEqual(0.48);
    expect(arkitMesh.morphTargetInfluences![arkitMesh.morphTargetDictionary!.jawOpen]).toBeLessThanOrEqual(0.1);
    if (arkitMesh.morphTargetDictionary!.mouthOpen !== undefined) {
      expect(arkitMesh.morphTargetInfluences![arkitMesh.morphTargetDictionary!.mouthOpen]).toBe(0);
    }
    applyFacialExpressionToGlbMesh(arkitMesh, 'happy', { isSpeaking: false, talkValue: 0, lipSync: silLip, blinkVal: 0, lerpAlpha: 1 });
    expect(arkitMesh.morphTargetInfluences![arkitMesh.morphTargetDictionary!.viseme_sil]).toBe(0);

    // 4. Expressive Robot (robot-expressive.glb)
    const robotRoot = await loadRealGlb('public/avatars/robot-expressive.glb');
    const robotMesh = cloneMeshesForComparison(robotRoot).find((m) => m.morphTargetDictionary?.Surprised !== undefined)!;
    expect(robotMesh).toBeTruthy();
    applyFacialExpressionToGlbMesh(robotMesh, 'neutral', { isSpeaking: true, talkValue: 0.9, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
    expect(robotMesh.morphTargetInfluences![robotMesh.morphTargetDictionary!.Surprised]).toBeGreaterThan(0.5);
    applyFacialExpressionToGlbMesh(robotMesh, 'angry', { isSpeaking: false, talkValue: 0, lipSync: silLip, blinkVal: 0, lerpAlpha: 1 });
    expect(robotMesh.morphTargetInfluences![robotMesh.morphTargetDictionary!.Angry]).toBeGreaterThan(0.5);

    // 5. VRM expressionManager parity (Maya + Website)
    const makeMockVrm = () => {
      const store: Record<string, number> = { happy: 0, surprised: 0, relaxed: 0, sad: 0, angry: 0, aa: 0, ih: 0, ou: 0, oh: 0, ee: 0, blink: 0 };
      return {
        store,
        vrm: {
          expressionManager: {
            expressionMap: { aa: {}, ih: {}, ou: {}, oh: {}, ee: {}, blink: {} },
            getValue: (k: string) => store[k] ?? 0,
            setValue: (k: string, v: number) => {
              store[k] = v;
            },
          },
        },
      };
    };
    const mVrm = makeMockVrm();
    const wVrm = makeMockVrm();
    applyFacialExpressionToVrm(mVrm.vrm, 'neutral', { isSpeaking: true, talkValue: 0.9, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
    webControls.applyFacialExpressionToVrm(wVrm.vrm, 'neutral', { isSpeaking: true, talkValue: 0.9, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
    expect(mVrm.store.aa).toBeGreaterThan(0.35);
    expect(mVrm.store.aa).toBeLessThanOrEqual(0.5);
    expect(wVrm.store.aa).toBeCloseTo(mVrm.store.aa, 5);
    applyFacialExpressionToVrm(mVrm.vrm, 'neutral', { isSpeaking: true, talkValue: 0.85, lipSync: ppLip, blinkVal: 0, lerpAlpha: 1 });
    expect(mVrm.store.aa).toBe(0);
    applyFacialExpressionToVrm(mVrm.vrm, 'neutral', { isSpeaking: false, talkValue: 0, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
    expect(mVrm.store.aa).toBe(0);
  });

  it('validates netlify/functions/maya-speech.js HTTP contract, 27 Gemini voices, voiceStylePrompt, pronunciations, and PCM->WAV wrapping', async () => {
    const req = createRequire(import.meta.url);
    const speechFn = req(path.resolve(process.cwd(), '../netlify/functions/maya-speech.js'));

    // HTTP method checks & bad JSON / missing text
    const optRes = await speechFn.handler({ httpMethod: 'OPTIONS' });
    expect(optRes.statusCode).toBe(200);
    const getRes = await speechFn.handler({ httpMethod: 'GET' });
    expect(getRes.statusCode).toBe(405);

    process.env.GEMINI_API_KEY = '';
    delete process.env.GOOGLE_GENAI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    const origViteGeminiKey = process.env.VITE_GEMINI_API_KEY;
    const origNextPublicGeminiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    const origGoogleAiApiKey = process.env.GOOGLE_AI_API_KEY;
    const origGeminiShortKey = process.env.GEMINI_KEY;
    const origViteOpenAiKey = process.env.VITE_OPENAI_API_KEY;
    const origNextPublicOpenAiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    const origElevenKey = process.env.ELEVENLABS_API_KEY;
    const origViteElevenKey = process.env.VITE_ELEVENLABS_API_KEY;
    const origNextPublicElevenKey = process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY;
    delete process.env.VITE_GEMINI_API_KEY;
    delete process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    delete process.env.GOOGLE_AI_API_KEY;
    delete process.env.GEMINI_KEY;
    const origOpenAiKey = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.VITE_OPENAI_API_KEY;
    delete process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    delete process.env.ELEVENLABS_API_KEY;
    delete process.env.VITE_ELEVENLABS_API_KEY;
    delete process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY;
    const missingKeyRes = await speechFn.handler({ httpMethod: 'POST', body: JSON.stringify({ text: 'Hello' }) });
    expect(missingKeyRes.statusCode).toBe(200);
    expect(JSON.parse(missingKeyRes.body).mode).toBe('missing_key');

    // OpenAI HD TTS fallback when GEMINI_API_KEY is absent (also via VITE_OPENAI_API_KEY)
    process.env.VITE_OPENAI_API_KEY = 'sk-test-openai-key';
    globalThis.fetch = (async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => Uint8Array.from([0x49, 0x44, 0x33, 0x03]).buffer,
    })) as unknown as typeof fetch;
    const openAiRes = await speechFn.handler({
      httpMethod: 'POST',
      body: JSON.stringify({ text: 'Natural fallback audio', voiceName: 'Kore' }),
    });
    expect(openAiRes.statusCode).toBe(200);
    const openAiJson = JSON.parse(openAiRes.body);
    expect(openAiJson.ok).toBe(true);
    expect(openAiJson.provider).toBe('openai');
    expect(openAiJson.audioDataUri).toContain('data:audio/mpeg;base64,');
    if (origOpenAiKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = origOpenAiKey;
    if (origViteOpenAiKey === undefined) delete process.env.VITE_OPENAI_API_KEY;
    else process.env.VITE_OPENAI_API_KEY = origViteOpenAiKey;
    if (origNextPublicOpenAiKey === undefined) delete process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    else process.env.NEXT_PUBLIC_OPENAI_API_KEY = origNextPublicOpenAiKey;
    if (origElevenKey === undefined) delete process.env.ELEVENLABS_API_KEY;
    else process.env.ELEVENLABS_API_KEY = origElevenKey;
    if (origViteElevenKey === undefined) delete process.env.VITE_ELEVENLABS_API_KEY;
    else process.env.VITE_ELEVENLABS_API_KEY = origViteElevenKey;
    if (origNextPublicElevenKey === undefined) delete process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY;
    else process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY = origNextPublicElevenKey;
    if (origNextPublicGeminiKey === undefined) delete process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    else process.env.NEXT_PUBLIC_GEMINI_API_KEY = origNextPublicGeminiKey;
    if (origGoogleAiApiKey === undefined) delete process.env.GOOGLE_AI_API_KEY;
    else process.env.GOOGLE_AI_API_KEY = origGoogleAiApiKey;
    if (origGeminiShortKey === undefined) delete process.env.GEMINI_KEY;
    else process.env.GEMINI_KEY = origGeminiShortKey;

    process.env.VITE_GEMINI_API_KEY = 'test-vite-gemini-key-123';
    const badJsonRes = await speechFn.handler({ httpMethod: 'POST', body: '{bad' });
    expect(badJsonRes.statusCode).toBe(400);
    const emptyTextRes = await speechFn.handler({ httpMethod: 'POST', body: JSON.stringify({ text: '   ' }) });
    expect(emptyTextRes.statusCode).toBe(400);

    // Verify all 27 official voices pass through, unknown voice falls back to Aoede, voiceStylePrompt sanitized, pronunciations applied, PCM wrapped in RIFF WAV
    let lastPayload: any = null;
    const pcmBytes = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]);
    globalThis.fetch = (async (_url: string, init: any) => {
      lastPayload = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: 'audio/L16;rate=24000',
                      data: pcmBytes.toString('base64'),
                    },
                  },
                ],
              },
            },
          ],
        }),
      } as unknown as Response;
    }) as typeof fetch;

    for (const v of GEMINI_STUDIO_VOICES) {
      const res = await speechFn.handler({
        httpMethod: 'POST',
        body: JSON.stringify({
          text: 'Visit sentAIent.com for SPHINX OSINT, CAPEX, EBITDA, and GAAP analytics.',
          voiceName: v.id,
          voiceStylePrompt: 'Line1\nLine2 ' + 'x'.repeat(250),
        }),
      });
      expect(res.statusCode).toBe(200);
      const parsed = JSON.parse(res.body);
      expect(parsed.ok).toBe(true);
      expect(parsed.voiceName).toBe(v.id);
      expect(lastPayload.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName).toBe(v.id);
      expect(parsed.spokenApplied).toContain('sentient dot com');
      expect(parsed.spokenApplied).toContain('Sphinx');
      expect(parsed.spokenApplied).not.toContain('SPHINX');
      expect(parsed.spokenApplied).toContain('oh sint');
      expect(parsed.spokenApplied).toContain('cap ex');
      expect(parsed.spokenApplied).toContain('ee bit dah');
      expect(parsed.spokenApplied).toContain('gap');

      const promptText: string = lastPayload.contents[0].parts[0].text;
      const firstLine = promptText.split('\n\n')[0];
      expect(firstLine).not.toContain('\n');
      expect(firstLine.startsWith('Line1 Line2 ')).toBe(true);
      expect(firstLine.length).toBeLessThanOrEqual(310);

      // Verify 44-byte RIFF/WAVE header wrapping around PCM payload
      const wavBuf = Buffer.from(parsed.audioDataUri.split(',')[1], 'base64');
      expect(wavBuf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(wavBuf.subarray(8, 12).toString('ascii')).toBe('WAVE');
      expect(wavBuf.subarray(12, 16).toString('ascii')).toBe('fmt ');
      expect(wavBuf.readUInt32LE(24)).toBe(24000);
      expect(wavBuf.subarray(36, 40).toString('ascii')).toBe('data');
      expect(wavBuf.length).toBe(44 + pcmBytes.length);
    }

    // Unknown voice falls back to Aoede & existing RIFF WAV header passes through untouched
    const preRiff = Buffer.concat([Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt ', 'binary'), Buffer.alloc(32)]);
    globalThis.fetch = (async (_url: string, init: any) => {
      lastPayload = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: preRiff.toString('base64') } }] } }],
        }),
      } as unknown as Response;
    }) as typeof fetch;

    const unknownRes = await speechFn.handler({
      httpMethod: 'POST',
      body: JSON.stringify({ text: 'Fallback test', voiceName: 'NotARealVoice' }),
    });
    expect(JSON.parse(unknownRes.body).voiceName).toBe('Aoede');
    const passthroughWav = Buffer.from(JSON.parse(unknownRes.body).audioDataUri.split(',')[1], 'base64');
    expect(passthroughWav.length).toBe(preRiff.length);

    // Upstream 500 -> 502 retryable: true
    globalThis.fetch = (async () => ({
      ok: false,
      status: 500,
      json: async () => ({ error: { message: 'Upstream overloaded' } }),
    })) as unknown as typeof fetch;
    const errRes = await speechFn.handler({
      httpMethod: 'POST',
      body: JSON.stringify({ text: 'Error test', voiceName: 'Aoede' }),
    });
    expect(errRes.statusCode).toBe(502);
    expect(JSON.parse(errRes.body).retryable).toBe(true);
  });

  it('persists lipSyncEnabled modality toggle (default true -> false -> true) and closes mouth on VALID, Rocketbox & VRM when disabled', async () => {
    const mayaEngine = await import('../../../src/services/mayaEngine.js');
    const storageMap = new Map<string, string>();
    const memStorage = {
      getItem: (k: string) => (storageMap.has(k) ? storageMap.get(k)! : null),
      setItem: (k: string, v: string) => {
        storageMap.set(k, String(v));
      },
      removeItem: (k: string) => {
        storageMap.delete(k);
      },
      clear: () => {
        storageMap.clear();
      },
      get length() {
        return storageMap.size;
      },
      key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
    };
    const prevWindow = (globalThis as Record<string, unknown>).window;
    try {
      (globalThis as Record<string, unknown>).window = { localStorage: memStorage };
      expect(mayaEngine.DEFAULT_MODALITY_SETTINGS.lipSyncEnabled).toBe(true);
      expect(mayaEngine.loadModalitySettings().lipSyncEnabled).toBe(true);

      const disabled = mayaEngine.saveModalitySettings({ lipSyncEnabled: false });
      expect(disabled.lipSyncEnabled).toBe(false);
      expect(mayaEngine.loadModalitySettings().lipSyncEnabled).toBe(false);

      const enabled = mayaEngine.saveModalitySettings({ lipSyncEnabled: true });
      expect(enabled.lipSyncEnabled).toBe(true);
      expect(mayaEngine.loadModalitySettings().lipSyncEnabled).toBe(true);
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }

    const aaLip = { ...createSilentVisemeWeights(), sil: 0, AA: 0.95, jawOpen: 0.85, energy: 0.9 };

    const silentLip = createSilentVisemeWeights();

    // 1. VALID Enterprise rig closes immediately when lipSyncEnabled turns false
    const validRoot = await loadRealGlb('public/avatars/enterprise/business-female-01.glb');
    const validHead = validRoot.getObjectByName('H_DDS_HighRes') as THREE.Mesh;
    applyFacialExpressionToGlbMesh(validHead, 'neutral', { isSpeaking: true, talkValue: 0.9, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
    expect(validHead.morphTargetInfluences![validHead.morphTargetDictionary!['h_expressions.AE_AA_h']]).toBeGreaterThan(0.32);

    applyFacialExpressionToGlbMesh(validHead, 'neutral', { isSpeaking: false, talkValue: 0, lipSync: silentLip, blinkVal: 0, lerpAlpha: 1 });
    expect(validHead.morphTargetInfluences![validHead.morphTargetDictionary!['h_expressions.AE_AA_h']]).toBe(0);
    expect(validHead.morphTargetInfluences![validHead.morphTargetDictionary!['h_expressions.MouthOpen_h']]).toBe(0);

    // 2. Rocketbox Enterprise rig closes immediately when lipSyncEnabled turns false
    const rbRoot = await loadRealGlb('public/avatars/enterprise/business-male-ceo.glb');
    const rbHead = cloneMeshesForComparison(rbRoot).find((m) => m.morphTargetDictionary?.AA_VI_10_aa !== undefined)!;
    applyFacialExpressionToGlbMesh(rbHead, 'neutral', { isSpeaking: true, talkValue: 0.9, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
    expect(rbHead.morphTargetInfluences![rbHead.morphTargetDictionary!.AA_VI_10_aa]).toBeGreaterThan(0.35);

    applyFacialExpressionToGlbMesh(rbHead, 'neutral', { isSpeaking: false, talkValue: 0, lipSync: silentLip, blinkVal: 0, lerpAlpha: 1 });
    expect(rbHead.morphTargetInfluences![rbHead.morphTargetDictionary!.AA_VI_10_aa]).toBe(0);
    expect(rbHead.morphTargetInfluences![rbHead.morphTargetDictionary!.AK_25_JawOpen]).toBe(0);

    // 3. VRM expressionManager closes immediately when lipSyncEnabled turns false
    const vrmStore: Record<string, number> = { happy: 0, surprised: 0, relaxed: 0, sad: 0, angry: 0, aa: 0, ih: 0, ou: 0, oh: 0, ee: 0, blink: 0 };
    const mockVrm = {
      expressionManager: {
        expressionMap: { aa: {}, ih: {}, ou: {}, oh: {}, ee: {}, blink: {} },
        getValue: (k: string) => vrmStore[k] ?? 0,
        setValue: (k: string, val: number) => {
          vrmStore[k] = val;
        },
      },
    };
    applyFacialExpressionToVrm(mockVrm, 'neutral', { isSpeaking: true, talkValue: 0.9, lipSync: aaLip, blinkVal: 0, lerpAlpha: 1 });
    expect(vrmStore.aa).toBeGreaterThan(0.35);

    applyFacialExpressionToVrm(mockVrm, 'neutral', { isSpeaking: false, talkValue: 0, lipSync: silentLip, blinkVal: 0, lerpAlpha: 1 });
    expect(vrmStore.aa).toBe(0);
    expect(vrmStore.oh).toBe(0);
  });

  it('persists lipSyncIntensity setting with balanced default and invalid-value normalization', async () => {
    const mayaEngine = await import('../../../src/services/mayaEngine.js');
    expect(mayaEngine.DEFAULT_MODALITY_SETTINGS.lipSyncIntensity).toBe('balanced');

    const storageMap = new Map<string, string>();
    const prevWindow = (globalThis as any).window;
    const prevStorage = (globalThis as any).localStorage;
    const mockStorage = {
      getItem: (k: string) => (storageMap.has(k) ? storageMap.get(k)! : null),
      setItem: (k: string, v: string) => {
        storageMap.set(k, String(v));
      },
      removeItem: (k: string) => {
        storageMap.delete(k);
      },
      clear: () => storageMap.clear(),
    };
    (globalThis as any).localStorage = mockStorage;
    if (!prevWindow) {
      (globalThis as any).window = { localStorage: mockStorage };
    } else if (!prevWindow.localStorage) {
      prevWindow.localStorage = mockStorage;
    }

    try {
      expect(mayaEngine.loadModalitySettings().lipSyncIntensity).toBe('balanced');

      mayaEngine.saveModalitySettings({ lipSyncIntensity: 'subtle' });
      expect(mayaEngine.loadModalitySettings().lipSyncIntensity).toBe('subtle');

      mayaEngine.saveModalitySettings({ lipSyncIntensity: 'expressive' });
      expect(mayaEngine.loadModalitySettings().lipSyncIntensity).toBe('expressive');

      mayaEngine.saveModalitySettings({ lipSyncIntensity: 'extreme-invalid' as any });
      expect(mayaEngine.loadModalitySettings().lipSyncIntensity).toBe('balanced');
    } finally {
      if (prevWindow === undefined) delete (globalThis as any).window;
      if (prevStorage === undefined) delete (globalThis as any).localStorage;
      else (globalThis as any).localStorage = prevStorage;
    }
  });

  it('scales VALID, Rocketbox, and VRM lip-sync amplitudes monotonically across subtle < balanced < expressive within safe caps', async () => {
    const studioExpr = await import('../../src/lib/avatar-expressions');
    const webControls = await import('../../../src/services/mayaAvatarControls.js');

    expect(studioExpr.LIP_SYNC_INTENSITY_SCALES).toEqual({
      subtle: 0.65,
      balanced: 1.0,
      expressive: 1.25,
    });
    expect(webControls.LIP_SYNC_INTENSITY_SCALES).toEqual(studioExpr.LIP_SYNC_INTENSITY_SCALES);

    const aaLip = {
      sil: 0,
      PP: 0,
      FF: 0,
      TH: 0,
      DD: 0,
      KK: 0,
      CH: 0,
      SS: 0,
      RR: 0,
      AA: 0.88,
      E: 0.05,
      I: 0.05,
      O: 0.05,
      U: 0.02,
      jawOpen: 0.62,
      energy: 0.9,
    };

    const makeMesh = (dict: Record<string, number>) => ({
      morphTargetDictionary: dict,
      morphTargetInfluences: new Array(Object.keys(dict).length).fill(0),
    });

    const runIntensitySweep = (
      applyFn: typeof studioExpr.applyFacialExpressionToGlbMesh,
      dict: Record<string, number>,
      key: string,
    ) => {
      const levels = ['subtle', 'balanced', 'expressive'] as const;
      return levels.map((lipSyncIntensity) => {
        const mesh = makeMesh(dict);
        applyFn(mesh as any, 'neutral', {
          isSpeaking: true,
          talkValue: 0.9,
          lipSync: aaLip,
          blinkVal: 0,
          lerpAlpha: 1,
          lipSyncIntensity,
        });
        return mesh.morphTargetInfluences[dict[key]];
      });
    };

    // 1. VALID rig (h_expressions.AE_AA_h)
    const validDict = { 'h_expressions.AE_AA_h': 0 };
    const [validSubtle, validBalanced, validExpressive] = runIntensitySweep(
      studioExpr.applyFacialExpressionToGlbMesh,
      validDict,
      'h_expressions.AE_AA_h',
    );
    const [webValidSubtle, webValidBalanced, webValidExpressive] = runIntensitySweep(
      webControls.applyFacialExpressionToGlbMesh as any,
      validDict,
      'h_expressions.AE_AA_h',
    );
    expect(validSubtle).toBeGreaterThan(0);
    expect(validSubtle).toBeLessThan(validBalanced);
    expect(validBalanced).toBeLessThan(validExpressive);
    expect(validExpressive).toBeLessThan(0.75);
    expect(webValidSubtle).toBeCloseTo(validSubtle, 5);
    expect(webValidBalanced).toBeCloseTo(validBalanced, 5);
    expect(webValidExpressive).toBeCloseTo(validExpressive, 5);

    // 2. Rocketbox rig (AA_VI_10_aa)
    const rbDict = { AA_VI_10_aa: 0 };
    const [rbSubtle, rbBalanced, rbExpressive] = runIntensitySweep(
      studioExpr.applyFacialExpressionToGlbMesh,
      rbDict,
      'AA_VI_10_aa',
    );
    const [webRbSubtle, webRbBalanced, webRbExpressive] = runIntensitySweep(
      webControls.applyFacialExpressionToGlbMesh as any,
      rbDict,
      'AA_VI_10_aa',
    );
    expect(rbSubtle).toBeGreaterThan(0);
    expect(rbSubtle).toBeLessThan(rbBalanced);
    expect(rbBalanced).toBeLessThan(rbExpressive);
    expect(rbExpressive).toBeLessThan(0.75);
    expect(webRbSubtle).toBeCloseTo(rbSubtle, 5);
    expect(webRbBalanced).toBeCloseTo(rbBalanced, 5);
    expect(webRbExpressive).toBeCloseTo(rbExpressive, 5);

    // 3. VRM rig (aa)
    const vrmLevels = (['subtle', 'balanced', 'expressive'] as const).map((lipSyncIntensity) => {
      const mStore: Record<string, number> = { aa: 0, ih: 0, ou: 0, oh: 0, ee: 0, blink: 0 };
      const wStore: Record<string, number> = { aa: 0, ih: 0, ou: 0, oh: 0, ee: 0, blink: 0 };
      const makeVrm = (store: Record<string, number>) => ({
        expressionManager: {
          expressionMap: { aa: {}, ih: {}, ou: {}, oh: {}, ee: {}, blink: {} },
          getValue: (k: string) => store[k] ?? 0,
          setValue: (k: string, val: number) => {
            store[k] = val;
          },
        },
      });
      studioExpr.applyFacialExpressionToVrm(makeVrm(mStore), 'neutral', {
        isSpeaking: true,
        talkValue: 0.9,
        lipSync: aaLip,
        blinkVal: 0,
        lerpAlpha: 1,
        lipSyncIntensity,
      });
      webControls.applyFacialExpressionToVrm(makeVrm(wStore), 'neutral', {
        isSpeaking: true,
        talkValue: 0.9,
        lipSync: aaLip,
        blinkVal: 0,
        lerpAlpha: 1,
        lipSyncIntensity,
      });
      expect(wStore.aa).toBeCloseTo(mStore.aa, 5);
      return mStore.aa;
    });
    expect(vrmLevels[0]).toBeGreaterThan(0);
    expect(vrmLevels[0]).toBeLessThan(vrmLevels[1]);
    expect(vrmLevels[1]).toBeLessThan(vrmLevels[2]);
    expect(vrmLevels[2]).toBeLessThan(0.75);
  });

  it('normalizes SPHINX and ecosystem acronyms into natural spoken forms in both mayaEngine.js and maya/src/lib/pronunciation.ts', async () => {
    const mayaEngine = await import('../../../src/services/mayaEngine.js');
    const studioPron = await import('../../src/lib/pronunciation');
    const sample = 'SPHINX Tactical OS online with OSINT, FIRMS, CAPEX, EBITDA, and GAAP.';

    for (const fn of [
      (text: string) => mayaEngine.applyPronunciationRules(text, mayaEngine.DEFAULT_PRONUNCIATIONS, []),
      (text: string) => studioPron.applyPronunciationRules(text, studioPron.DEFAULT_PRONUNCIATION_RULES, []),
    ]) {
      const spoken = fn(sample);
      expect(spoken).toContain('Sphinx');
      expect(spoken).not.toContain('SPHINX');
      expect(spoken).toContain('oh-sint');
      expect(spoken).toContain('firms');
      expect(spoken).toContain('cap-ex');
      expect(spoken).toContain('ee-bit-dah');
      expect(spoken).toContain('gap');
    }
  });
});
