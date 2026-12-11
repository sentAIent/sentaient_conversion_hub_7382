/**
 * Dual-Signal Coarticulated 3D Avatar Lip-Sync Engine (Maya Studio)
 * - Combines Grapheme-to-Viseme Phoneme Timeline with Real-Time RMS + 3-Band Spectral Formants
 * - Enforces mutual exclusion (at most 2 neighboring visemes active at once, sum <= 1.0)
 * - Explicitly closes lips on bilabials (PP: p/b/m -> jawOpen = 0) and silences between words
 */

export type VisemeCode =
  | 'sil'
  | 'PP'
  | 'FF'
  | 'TH'
  | 'DD'
  | 'KK'
  | 'CH'
  | 'SS'
  | 'RR'
  | 'AA'
  | 'E'
  | 'I'
  | 'O'
  | 'U';

export interface VisemeWeights {
  sil: number;
  PP: number;
  FF: number;
  TH: number;
  DD: number;
  KK: number;
  CH: number;
  SS: number;
  RR: number;
  AA: number;
  E: number;
  I: number;
  O: number;
  U: number;
  jawOpen: number;
  energy: number;
}

export interface VisemeSegment {
  viseme: VisemeCode;
  startSec: number;
  endSec: number;
  weight: number;
  charIndex: number;
  isSilence: boolean;
}

export interface VisemeTimeline {
  durationSec: number;
  segments: VisemeSegment[];
}

export interface AcousticLipSyncState {
  freqData: Uint8Array<ArrayBuffer> | null;
  timeData: Float32Array<ArrayBuffer> | null;
  byteTimeData: Uint8Array<ArrayBuffer> | null;
  envelope: number;
  lowEnergy: number;
  midEnergy: number;
  highEnergy: number;
  zcr: number;
}

export const ALL_VISEME_CODES: readonly VisemeCode[] = [
  'sil',
  'PP',
  'FF',
  'TH',
  'DD',
  'KK',
  'CH',
  'SS',
  'RR',
  'AA',
  'E',
  'I',
  'O',
  'U',
];

const VOWEL_JAW_OPEN: Record<VisemeCode, number> = {
  sil: 0,
  PP: 0,
  FF: 0.08,
  TH: 0.14,
  DD: 0.18,
  KK: 0.24,
  CH: 0.22,
  SS: 0.08,
  RR: 0.22,
  AA: 0.88,
  E: 0.62,
  I: 0.42,
  O: 0.72,
  U: 0.48,
};

export function createSilentVisemeWeights(): VisemeWeights {
  return {
    sil: 1,
    PP: 0,
    FF: 0,
    TH: 0,
    DD: 0,
    KK: 0,
    CH: 0,
    SS: 0,
    RR: 0,
    AA: 0,
    E: 0,
    I: 0,
    O: 0,
    U: 0,
    jawOpen: 0,
    energy: 0,
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

export function cleanTextForLipSync(rawText: string): string {
  return String(rawText || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[*_#>~]/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildVisemeTimeline(rawText: string, durationSec?: number): VisemeTimeline {
  const clean = cleanTextForLipSync(rawText);
  if (!clean) {
    return { durationSec: Math.max(0.2, durationSec || 0.2), segments: [] };
  }

  const tokens: Array<{ viseme: VisemeCode; relDur: number; charIndex: number; isSilence: boolean }> = [];
  const lower = clean.toLowerCase();

  let i = 0;
  while (i < lower.length) {
    const ch = lower[i];
    const next2 = lower.slice(i, i + 2);
    const next3 = lower.slice(i, i + 3);

    if (ch === '.' || ch === '!' || ch === '?') {
      tokens.push({ viseme: 'sil', relDur: 3.4, charIndex: i, isSilence: true });
      i += 1;
      continue;
    }
    if (ch === ',' || ch === ';' || ch === ':' || ch === '—' || ch === '-') {
      tokens.push({ viseme: 'sil', relDur: 2.0, charIndex: i, isSilence: true });
      i += 1;
      continue;
    }
    if (ch === ' ') {
      tokens.push({ viseme: 'sil', relDur: 0.45, charIndex: i, isSilence: true });
      i += 1;
      continue;
    }

    if (next3 === 'tch') {
      tokens.push({ viseme: 'CH', relDur: 1.0, charIndex: i, isSilence: false });
      i += 3;
      continue;
    }
    if (next2 === 'ch' || next2 === 'sh' || next2 === 'zh') {
      tokens.push({ viseme: 'CH', relDur: 1.0, charIndex: i, isSilence: false });
      i += 2;
      continue;
    }
    if (next2 === 'th') {
      tokens.push({ viseme: 'TH', relDur: 0.95, charIndex: i, isSilence: false });
      i += 2;
      continue;
    }
    if (next2 === 'ph') {
      tokens.push({ viseme: 'FF', relDur: 0.95, charIndex: i, isSilence: false });
      i += 2;
      continue;
    }
    if (next2 === 'ng' || next2 === 'ck' || next2 === 'qu') {
      tokens.push({ viseme: 'KK', relDur: 0.95, charIndex: i, isSilence: false });
      i += 2;
      continue;
    }
    if (next2 === 'oo' || next2 === 'ew') {
      tokens.push({ viseme: 'U', relDur: 1.35, charIndex: i, isSilence: false });
      i += 2;
      continue;
    }
    if (next2 === 'ou' || next2 === 'ow' || next2 === 'aw' || next2 === 'au') {
      tokens.push({ viseme: 'O', relDur: 1.35, charIndex: i, isSilence: false });
      i += 2;
      continue;
    }
    if (next2 === 'ee' || next2 === 'ea' || next2 === 'ie') {
      tokens.push({ viseme: 'I', relDur: 1.3, charIndex: i, isSilence: false });
      i += 2;
      continue;
    }
    if (next2 === 'ai' || next2 === 'ay' || next2 === 'ei' || next2 === 'ey') {
      tokens.push({ viseme: 'E', relDur: 1.3, charIndex: i, isSilence: false });
      i += 2;
      continue;
    }
    if (next2 === 'ce' || next2 === 'ci') {
      tokens.push({ viseme: 'SS', relDur: 0.9, charIndex: i, isSilence: false });
      i += 1;
      continue;
    }

    let viseme: VisemeCode = 'sil';
    let relDur = 1.0;

    if (ch === 'p' || ch === 'b' || ch === 'm') {
      viseme = 'PP';
      relDur = 0.85;
    } else if (ch === 'f' || ch === 'v') {
      viseme = 'FF';
      relDur = 0.9;
    } else if (ch === 's' || ch === 'z' || ch === 'x') {
      viseme = 'SS';
      relDur = 0.95;
    } else if (ch === 'j') {
      viseme = 'CH';
      relDur = 0.95;
    } else if (ch === 'k' || ch === 'g' || ch === 'q' || ch === 'c') {
      viseme = 'KK';
      relDur = 0.9;
    } else if (ch === 't' || ch === 'd' || ch === 'n' || ch === 'l') {
      viseme = 'DD';
      relDur = 0.85;
    } else if (ch === 'r') {
      viseme = 'RR';
      relDur = 0.95;
    } else if (ch === 'w' || ch === 'u') {
      viseme = 'U';
      relDur = 1.25;
    } else if (ch === 'o') {
      viseme = 'O';
      relDur = 1.3;
    } else if (ch === 'i' || ch === 'y') {
      viseme = 'I';
      relDur = 1.2;
    } else if (ch === 'e') {
      // Silent trailing 'e' after consonant
      const nextChar = lower[i + 1];
      const isWordEnd = !nextChar || /[^a-z]/.test(nextChar);
      const prevVis = tokens[tokens.length - 1]?.viseme;
      if (isWordEnd && prevVis && prevVis !== 'sil' && tokens.length >= 2) {
        i += 1;
        continue;
      }
      viseme = 'E';
      relDur = 1.25;
    } else if (ch === 'a') {
      viseme = 'AA';
      relDur = 1.35;
    } else if (ch >= '0' && ch <= '9') {
      viseme = ['O', 'U', 'U', 'I', 'O', 'AA', 'I', 'SS', 'E', 'DD'][Number(ch)] as VisemeCode;
      relDur = 1.4;
    } else {
      i += 1;
      continue;
    }

    // Collapse identical back-to-back non-silence phonemes (double letters like "tt", "pp")
    const last = tokens[tokens.length - 1];
    if (last && !last.isSilence && last.viseme === viseme) {
      last.relDur = Math.min(1.6, last.relDur + 0.35);
    } else {
      tokens.push({ viseme, relDur, charIndex: i, isSilence: false });
    }
    i += 1;
  }

  const totalRel = tokens.reduce((acc, tk) => acc + tk.relDur, 0) || 1;
  const resolvedDuration =
    Number.isFinite(durationSec) && (durationSec as number) > 0
      ? (durationSec as number)
      : Math.max(0.6, clean.length / 14.5);

  let cursor = 0;
  const segments: VisemeSegment[] = tokens.map((tk) => {
    const span = (tk.relDur / totalRel) * resolvedDuration;
    const seg: VisemeSegment = {
      viseme: tk.viseme,
      startSec: cursor,
      endSec: cursor + span,
      weight: tk.isSilence ? 0 : 1,
      charIndex: tk.charIndex,
      isSilence: tk.isSilence,
    };
    cursor += span;
    return seg;
  });

  return { durationSec: resolvedDuration, segments };
}

function binarySearchSegment(segments: VisemeSegment[], elapsedSec: number): number {
  let lo = 0;
  let hi = segments.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const s = segments[mid];
    if (elapsedSec < s.startSec) {
      hi = mid - 1;
    } else if (elapsedSec >= s.endSec) {
      lo = mid + 1;
    } else {
      return mid;
    }
  }
  return Math.max(0, Math.min(segments.length - 1, lo));
}

export function sampleVisemeTimeline(timeline: VisemeTimeline, elapsedSec: number): VisemeWeights {
  const out = createSilentVisemeWeights();
  const segs = timeline.segments;
  if (!segs.length || elapsedSec < 0 || elapsedSec >= timeline.durationSec) {
    return out;
  }

  const idx = binarySearchSegment(segs, elapsedSec);
  const curr = segs[idx];
  const prev = idx > 0 ? segs[idx - 1] : null;
  const next = idx < segs.length - 1 ? segs[idx + 1] : null;

  const span = Math.max(0.015, curr.endSec - curr.startSec);
  const u = clamp01((elapsedSec - curr.startSec) / span);

  // Raised-cosine coarticulation crossfade: at most 2 active visemes at any instant
  const edge = 0.28;
  let neighbor: VisemeSegment | null = null;
  let neighborWeight = 0;
  let currWeight = 1;

  if (u < edge && prev) {
    const blend = 0.5 * (1 - Math.cos((Math.PI * (edge - u)) / edge));
    neighbor = prev;
    neighborWeight = blend * 0.45;
    currWeight = 1 - neighborWeight;
  } else if (u > 1 - edge && next) {
    const blend = 0.5 * (1 - Math.cos((Math.PI * (u - (1 - edge))) / edge));
    neighbor = next;
    neighborWeight = blend * 0.45;
    currWeight = 1 - neighborWeight;
  }

  out.sil = 0;
  out[curr.viseme] += currWeight;
  if (neighbor) {
    out[neighbor.viseme] += neighborWeight;
  }

  // Re-normalize non-silence weights strictly <= 1.0 and compute jawOpen
  let activeSum = 0;
  let jawSum = 0;
  for (const code of ALL_VISEME_CODES) {
    if (code === 'sil') continue;
    activeSum += out[code];
    jawSum += out[code] * VOWEL_JAW_OPEN[code];
  }
  if (activeSum > 1) {
    const scale = 1 / activeSum;
    for (const code of ALL_VISEME_CODES) {
      if (code !== 'sil') out[code] *= scale;
    }
    jawSum *= scale;
    activeSum = 1;
  }

  // Bilabials strictly close lips (suppress jaw opening proportionally)
  const closureFactor = clamp01(1 - out.PP * 1.15 - out.sil * 0.95);
  out.jawOpen = clamp01(jawSum * closureFactor);
  out.energy = clamp01(activeSum * (1 - out.sil * 0.95));
  return out;
}

export function createAcousticLipSyncState(): AcousticLipSyncState {
  return {
    freqData: null,
    timeData: null,
    byteTimeData: null,
    envelope: 0,
    lowEnergy: 0,
    midEnergy: 0,
    highEnergy: 0,
    zcr: 0,
  };
}

/**
 * Computes real-time RMS speech envelope, zero-crossing rate, and 3 spectral formant bands.
 * Fast attack + prompt release closes the avatar's mouth cleanly on every pause/silence.
 */
export function analyzeAudioLipSyncFrame(
  analyser: AnalyserNode | null | undefined,
  state: AcousticLipSyncState
): AcousticLipSyncState {
  if (!analyser) {
    state.envelope = lerp(state.envelope, 0, 0.35);
    state.lowEnergy = lerp(state.lowEnergy, 0, 0.35);
    state.midEnergy = lerp(state.midEnergy, 0, 0.35);
    state.highEnergy = lerp(state.highEnergy, 0, 0.35);
    state.zcr = 0;
    return state;
  }

  const binCount = analyser.frequencyBinCount || 256;
  if (!state.freqData || state.freqData.length !== binCount) {
    state.freqData = new Uint8Array(binCount);
  }
  const fftLen = analyser.fftSize || binCount * 2;

  let rms = 0;
  let zcr = 0;

  if (typeof analyser.getFloatTimeDomainData === 'function') {
    if (!state.timeData || state.timeData.length !== fftLen) {
      state.timeData = new Float32Array(fftLen);
    }
    analyser.getFloatTimeDomainData(state.timeData);
    const td = state.timeData;
    let sumSq = 0;
    let crossings = 0;
    let prev = td[0] || 0;
    for (let i = 0; i < td.length; i += 1) {
      const s = td[i];
      sumSq += s * s;
      if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) {
        crossings += 1;
      }
      prev = s;
    }
    rms = Math.sqrt(sumSq / Math.max(1, td.length));
    zcr = crossings / Math.max(1, td.length);
  }

  analyser.getByteFrequencyData(state.freqData);
  const fd = state.freqData;
  const sampleRate = analyser.context?.sampleRate || 48000;
  const hzPerBin = sampleRate / Math.max(2, fftLen);

  // If getFloatTimeDomainData wasn't populated/mocked, fall back to frequency energy RMS
  if (rms === 0) {
    let fSumSq = 0;
    const lim = Math.min(fd.length, Math.ceil(6500 / hzPerBin));
    for (let i = 1; i < lim; i += 1) {
      const v = fd[i] / 255;
      fSumSq += v * v;
    }
    rms = Math.sqrt(fSumSq / Math.max(1, lim - 1)) * 0.42;
  }

  // Noise gate + soft compression -> clean [0, 1] envelope
  const gatedRms = rms < 0.012 ? 0 : (rms - 0.012) / 0.14;
  const targetEnv = clamp01(Math.pow(clamp01(gatedRms), 0.72));
  const envAlpha = targetEnv > state.envelope ? 0.58 : 0.28;
  state.envelope = lerp(state.envelope, targetEnv, envAlpha);
  state.zcr = zcr;

  // 3-band spectral energy normalized by band bin count
  const bandAvg = (minHz: number, maxHz: number) => {
    const start = Math.max(1, Math.floor(minHz / hzPerBin));
    const end = Math.min(fd.length - 1, Math.ceil(maxHz / hzPerBin));
    if (end <= start) return 0;
    let s = 0;
    for (let b = start; b <= end; b += 1) s += fd[b] / 255;
    return clamp01(s / (end - start + 1));
  };

  state.lowEnergy = lerp(state.lowEnergy, bandAvg(120, 650), 0.45);
  state.midEnergy = lerp(state.midEnergy, bandAvg(650, 2100), 0.45);
  state.highEnergy = lerp(state.highEnergy, bandAvg(2100, 6500), 0.45);

  return state;
}

function buildAcousticFormantVisemes(ac: AcousticLipSyncState): VisemeWeights {
  const out = createSilentVisemeWeights();
  const env = ac.envelope;
  if (env < 0.04) return out;

  const bandSum = ac.lowEnergy + ac.midEnergy + ac.highEnergy + 1e-4;
  const lowShare = ac.lowEnergy / bandSum;
  const midShare = ac.midEnergy / bandSum;
  const highShare = ac.highEnergy / bandSum;

  let primary: VisemeCode = 'AA';
  if (ac.zcr > 0.24 && highShare > 0.34) {
    primary = 'SS';
  } else if (midShare >= lowShare && midShare >= highShare) {
    primary = midShare > 0.48 ? 'AA' : 'E';
  } else if (lowShare >= midShare && lowShare >= highShare) {
    primary = lowShare > 0.5 ? 'O' : 'U';
  } else {
    primary = 'I';
  }

  out.sil = 1 - env;
  out[primary] = env;
  out.jawOpen = clamp01(VOWEL_JAW_OPEN[primary] * env);
  out.energy = env;
  return out;
}

export class LipSyncController {
  private timeline: VisemeTimeline | null = null;
  private startPerfMs = 0;
  private pausedAtPerfMs: number | null = null;
  private pausedAccumMs = 0;
  private mode: 'idle' | 'audio' | 'browser' = 'idle';
  private audioEl: HTMLAudioElement | null = null;

  startAudioClip(text: string, durationSec?: number, audioEl?: HTMLAudioElement | null): void {
    this.timeline = buildVisemeTimeline(text, durationSec);
    this.startPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.pausedAtPerfMs = null;
    this.pausedAccumMs = 0;
    this.mode = 'audio';
    this.audioEl = audioEl || null;
  }

  startBrowserUtterance(text: string, rate: number = 1.0): void {
    const cleanLen = cleanTextForLipSync(text).length;
    const safeRate = Math.max(0.5, Math.min(2.0, rate || 1.0));
    const estDuration = Math.max(0.6, cleanLen / (14.5 * safeRate));
    this.timeline = buildVisemeTimeline(text, estDuration);
    this.startPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.pausedAtPerfMs = null;
    this.pausedAccumMs = 0;
    this.mode = 'browser';
    this.audioEl = null;
  }

  notifyBrowserBoundary(charIndex: number): void {
    if (this.mode !== 'browser' || !this.timeline || !this.timeline.segments.length) return;
    if (!Number.isFinite(charIndex) || charIndex < 0) return;

    const match = this.timeline.segments.find((s) => !s.isSilence && s.charIndex >= charIndex);
    if (!match) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.startPerfMs = now - match.startSec * 1000;
    this.pausedAccumMs = 0;
    this.pausedAtPerfMs = null;
  }

  pause(): void {
    if (this.mode === 'idle' || this.pausedAtPerfMs !== null) return;
    this.pausedAtPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  resume(): void {
    if (this.mode === 'idle' || this.pausedAtPerfMs === null) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.pausedAccumMs += Math.max(0, now - this.pausedAtPerfMs);
    this.pausedAtPerfMs = null;
  }

  stop(): void {
    this.timeline = null;
    this.mode = 'idle';
    this.pausedAtPerfMs = null;
    this.pausedAccumMs = 0;
    this.audioEl = null;
  }

  sample(nowMs?: number): VisemeWeights | null {
    if (this.mode === 'idle' || !this.timeline) return null;
    const now = nowMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const refNow = this.pausedAtPerfMs ?? now;
    let elapsedSec = Math.max(0, (refNow - this.startPerfMs - this.pausedAccumMs) / 1000);

    if (this.audioEl && Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0) {
      if (Math.abs(this.audioEl.duration - this.timeline.durationSec) > 0.25) {
        const scale = this.audioEl.duration / Math.max(0.1, this.timeline.durationSec);
        this.timeline.durationSec = this.audioEl.duration;
        for (const s of this.timeline.segments) {
          s.startSec *= scale;
          s.endSec *= scale;
        }
      }
      elapsedSec = Math.max(0, this.audioEl.currentTime);
    }

    return sampleVisemeTimeline(this.timeline, elapsedSec);
  }
}

export const sharedLipSyncController = new LipSyncController();

export interface EvaluateLipSyncParams {
  isSpeaking: boolean;
  analyser?: AnalyserNode | null;
  acousticState?: AcousticLipSyncState | null;
  controller?: LipSyncController | null;
  nowMs?: number;
  prevWeights?: VisemeWeights | null;
  dt?: number;
}

/**
 * Unified per-frame evaluator used in R3F `useFrame` across Maya Studio & SentAIent widget.
 * Combines real acoustic RMS + spectral formants with phoneme timeline and never flaps blindly.
 */
export function evaluateLipSyncFrame({
  isSpeaking,
  analyser = null,
  acousticState = null,
  controller = sharedLipSyncController,
  nowMs,
  prevWeights = null,
  dt = 0.016,
}: EvaluateLipSyncParams): VisemeWeights {
  const ac = acousticState ? analyzeAudioLipSyncFrame(analyser, acousticState) : null;
  const smoothAlpha = clamp01(dt * 26);

  if (!isSpeaking) {
    const target = createSilentVisemeWeights();
    if (!prevWeights) return target;
    const out = createSilentVisemeWeights();
    for (const code of ALL_VISEME_CODES) {
      out[code] = lerp(prevWeights[code], target[code], clamp01(dt * 18));
    }
    out.jawOpen = lerp(prevWeights.jawOpen, 0, clamp01(dt * 20));
    out.energy = lerp(prevWeights.energy, 0, clamp01(dt * 20));
    return out;
  }

  const timelineSample = controller ? controller.sample(nowMs) : null;
  const formantSample = ac ? buildAcousticFormantVisemes(ac) : null;

  let target: VisemeWeights;
  if (analyser && ac) {
    if (ac.envelope < 0.03) {
      target = createSilentVisemeWeights();
    } else if (timelineSample) {
      // Gate exact phoneme visemes by real acoustic amplitude + smooth acoustic fallback when timeline overruns
      const env = ac.envelope;
      const acousticWeight = lerp(0.22, 0.85, clamp01((timelineSample.sil - 0.5) * 2));
      const phoneWeight = 1 - acousticWeight;
      const out = createSilentVisemeWeights();
      out.sil = clamp01(1 - env);
      for (const code of ALL_VISEME_CODES) {
        if (code === 'sil') continue;
        const phoneVal = timelineSample[code] * env;
        const acVal = formantSample ? formantSample[code] : 0;
        out[code] = clamp01(phoneVal * phoneWeight + acVal * acousticWeight);
      }
      const ppSuppress = clamp01(1 - out.PP * 1.2);
      out.jawOpen = clamp01(
        (timelineSample.jawOpen * phoneWeight + (formantSample?.jawOpen ?? 0) * acousticWeight) *
          env *
          ppSuppress
      );
      out.energy = env;
      target = out;
    } else {
      target = formantSample || createSilentVisemeWeights();
    }
  } else if (timelineSample) {
    // Browser WebSpeech fallback (no AnalyserNode): pure coarticulated phoneme timeline (zero Math.random!)
    const mod = 0.85;
    const out = createSilentVisemeWeights();
    out.sil = timelineSample.sil;
    for (const code of ALL_VISEME_CODES) {
      if (code === 'sil') continue;
      out[code] = timelineSample[code] * mod;
    }
    out.jawOpen = timelineSample.jawOpen * mod;
    out.energy = timelineSample.energy * mod;
    target = out;
  } else {
    target = createSilentVisemeWeights();
  }

  if (!prevWeights) return target;
  const smoothed = createSilentVisemeWeights();
  for (const code of ALL_VISEME_CODES) {
    smoothed[code] = lerp(prevWeights[code], target[code], smoothAlpha);
  }
  smoothed.jawOpen = lerp(prevWeights.jawOpen, target.jawOpen, smoothAlpha);
  smoothed.energy = lerp(prevWeights.energy, target.energy, smoothAlpha);
  return smoothed;
}
