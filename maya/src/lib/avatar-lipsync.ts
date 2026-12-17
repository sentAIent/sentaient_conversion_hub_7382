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
  lowMidEnergy: number;
  midEnergy: number;
  midHighEnergy: number;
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
  FF: 0.05,
  TH: 0.09,
  DD: 0.12,
  KK: 0.15,
  CH: 0.13,
  SS: 0.05,
  RR: 0.14,
  AA: 0.56,
  E: 0.38,
  I: 0.27,
  O: 0.46,
  U: 0.32,
};

const PHONEME_LEXICON: Record<string, VisemeCode[]> = {
  sentaient: ['SS', 'E', 'DD', 'CH', 'AA', 'DD', 'DD'],
  maya: ['PP', 'AA', 'I', 'AA'],
  icebreaker: ['AA', 'I', 'SS', 'PP', 'RR', 'E', 'KK', 'RR'],
  mindwave: ['PP', 'AA', 'I', 'DD', 'U', 'E', 'FF'],
  legaleagle: ['DD', 'I', 'KK', 'DD', 'I', 'KK', 'DD'],
  sphinx: ['SS', 'FF', 'I', 'KK', 'SS'],
  interstellar: ['I', 'DD', 'DD', 'RR', 'SS', 'DD', 'E', 'DD', 'RR'],
  ai: ['E', 'AA', 'I'],
  ios: ['AA', 'I', 'O', 'SS'],
  android: ['AA', 'DD', 'DD', 'RR', 'O', 'I', 'DD'],
  you: ['I', 'U'],
  your: ['I', 'O', 'RR'],
  one: ['U', 'AA', 'DD'],
  two: ['DD', 'U'],
  queue: ['KK', 'I', 'U'],
  phone: ['FF', 'O', 'DD'],
  people: ['PP', 'I', 'PP', 'DD'],
  voice: ['FF', 'O', 'I', 'SS'],
  live: ['DD', 'AA', 'I', 'FF'],
  through: ['TH', 'RR', 'U'],
  right: ['RR', 'AA', 'I', 'DD'],
  know: ['DD', 'O'],
  should: ['CH', 'U', 'DD'],
  would: ['U', 'U', 'DD'],
  could: ['KK', 'U', 'DD'],
  thought: ['TH', 'O', 'DD'],
  enough: ['I', 'DD', 'AA', 'FF'],
  straight: ['SS', 'DD', 'RR', 'E', 'DD'],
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
      tokens.push({ viseme: 'sil', relDur: 1.45, charIndex: i, isSilence: true });
      i += 1;
      continue;
    }

    // Check whole-word lexicon on word boundaries for irregular spellings & brand names
    if ((i === 0 || /[^a-z]/.test(lower[i - 1])) && /[a-z]/.test(ch)) {
      const restMatch = lower.slice(i).match(/^[a-z]+/);
      const wordStr = restMatch ? restMatch[0] : '';
      if (wordStr && PHONEME_LEXICON[wordStr]) {
        for (const lexV of PHONEME_LEXICON[wordStr]) {
          const isV = lexV === 'AA' || lexV === 'E' || lexV === 'I' || lexV === 'O' || lexV === 'U';
          tokens.push({ viseme: lexV, relDur: isV ? 1.3 : lexV === 'PP' ? 1.05 : 0.92, charIndex: i, isSilence: false });
        }
        i += wordStr.length;
        continue;
      }
      if (wordStr.startsWith('kn') || wordStr.startsWith('gn')) {
        tokens.push({ viseme: 'DD', relDur: 0.9, charIndex: i, isSilence: false });
        i += 2;
        continue;
      }
      if (wordStr.startsWith('wr')) {
        tokens.push({ viseme: 'RR', relDur: 0.95, charIndex: i, isSilence: false });
        i += 2;
        continue;
      }
    }

    const next4 = lower.slice(i, i + 4);
    if (next4 === 'tion' || next4 === 'sion') {
      tokens.push(
        { viseme: 'CH', relDur: 1.0, charIndex: i, isSilence: false },
        { viseme: 'AA', relDur: 1.1, charIndex: i + 2, isSilence: false },
        { viseme: 'DD', relDur: 0.9, charIndex: i + 3, isSilence: false }
      );
      i += 4;
      continue;
    }
    if (next3 === 'igh') {
      tokens.push(
        { viseme: 'AA', relDur: 1.1, charIndex: i, isSilence: false },
        { viseme: 'I', relDur: 1.1, charIndex: i + 1, isSilence: false }
      );
      i += 3;
      continue;
    }
    if (next3 === 'tch' || next3 === 'dge') {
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
      relDur = 1.05;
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

  // Raised-cosine coarticulation crossfade with crisp PP / silence closure guard
  const edge = 0.18;
  let neighbor: VisemeSegment | null = null;
  let neighborWeight = 0;
  let currWeight = 1;

  const isHardClose = (curr.viseme === 'PP' || curr.viseme === 'sil') && u >= 0.15 && u <= 0.85;
  if (!isHardClose) {
    if (u < edge && prev) {
      const blend = 0.5 * (1 - Math.cos((Math.PI * (edge - u)) / edge));
      neighbor = prev;
      neighborWeight = blend * 0.42;
      currWeight = 1 - neighborWeight;
    } else if (u > 1 - edge && next) {
      const blend = 0.5 * (1 - Math.cos((Math.PI * (u - (1 - edge))) / edge));
      neighbor = next;
      neighborWeight = blend * 0.42;
      currWeight = 1 - neighborWeight;
    }
  }

  if (
    curr.viseme === 'AA' ||
    curr.viseme === 'O' ||
    curr.viseme === 'E' ||
    curr.viseme === 'U' ||
    curr.viseme === 'I'
  ) {
    currWeight *= 0.72 + 0.28 * Math.sin(Math.PI * u);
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

  // Bilabials and word silences strictly close lips
  const closureFactor = clamp01(1 - out.PP * 1.4 - out.sil * 1.15);
  out.jawOpen = curr.viseme === 'PP' || curr.viseme === 'sil' ? 0 : clamp01(jawSum * closureFactor);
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
    lowMidEnergy: 0,
    midEnergy: 0,
    midHighEnergy: 0,
    highEnergy: 0,
    zcr: 0,
  };
}

/**
 * Builds a PCM speech-island aligned VisemeTimeline from a decoded Web AudioBuffer
 * so real pauses lock to `sil` and spoken phonemes map inside real voiced segments.
 */
export function buildAudioAlignedTimelineFromBuffer(
  rawText: string,
  audioBuffer?: AudioBuffer | null
): VisemeTimeline {
  const base = buildVisemeTimeline(rawText, audioBuffer?.duration);
  if (!audioBuffer || typeof audioBuffer.getChannelData !== 'function' || !base.segments.length) {
    return base;
  }

  try {
    const channel = audioBuffer.getChannelData(0);
    const sr = audioBuffer.sampleRate || 48000;
    const hop = Math.max(256, Math.round(sr * 0.015));
    const frameCount = Math.max(1, Math.ceil(channel.length / hop));
    const rmsList: number[] = [];
    let maxRms = 0;

    for (let f = 0; f < frameCount; f += 1) {
      const start = f * hop;
      const end = Math.min(channel.length, start + hop);
      let sumSq = 0;
      for (let i = start; i < end; i += 1) sumSq += channel[i] * channel[i];
      const rms = Math.sqrt(sumSq / Math.max(1, end - start));
      rmsList.push(rms);
      if (rms > maxRms) maxRms = rms;
    }

    const sorted = [...rmsList].sort((a, b) => a - b);
    const noiseFloor = sorted[Math.floor(sorted.length * 0.15)] || 0;
    const thresh = Math.max(0.012, noiseFloor * 2.4, maxRms * 0.08);
    const flags = rmsList.map((r) => r >= thresh);
    for (let f = 1; f < flags.length - 1; f += 1) {
      if (!flags[f] && flags[f - 1] && flags[f + 1]) flags[f] = true;
    }

    const islands: Array<{ startSec: number; endSec: number }> = [];
    let startF = -1;
    for (let f = 0; f <= flags.length; f += 1) {
      const on = f < flags.length ? flags[f] : false;
      if (on && startF === -1) startF = f;
      else if (!on && startF !== -1) {
        if (f - startF >= 3) {
          islands.push({
            startSec: (startF * hop) / sr,
            endSec: Math.min(audioBuffer.duration, (f * hop) / sr),
          });
        }
        startF = -1;
      }
    }

    if (islands.length === 0) return base;

    const speechSegs = base.segments.filter((s) => !s.isSilence);
    if (speechSegs.length === 0) return base;

    const totalSpeechSpan =
      speechSegs.reduce((acc, s) => acc + Math.max(0.02, s.endSec - s.startSec), 0) || 1;
    const totalIslandSec =
      islands.reduce((acc, isl) => acc + Math.max(0.03, isl.endSec - isl.startSec), 0) || 1;

    const aligned: VisemeSegment[] = [];
    let cursorSec = 0;
    let islandIdx = 0;
    let islandCursor = islands[0].startSec;

    const islandEnergies = islands.map((isl) => {
      const sF = Math.max(0, Math.floor((isl.startSec * sr) / hop));
      const eF = Math.min(rmsList.length, Math.ceil((isl.endSec * sr) / hop));
      let eSum = 0;
      for (let f = sF; f < eF; f += 1) eSum += rmsList[f];
      return Math.max(0.01, eSum);
    });
    const totalIslandEnergy = islandEnergies.reduce((acc, v) => acc + v, 0) || 1;
    const isVowelSeg = (v: VisemeCode) => v === 'AA' || v === 'O' || v === 'E' || v === 'U' || v === 'I';
    const segWeights = speechSegs.map((s) =>
      Math.max(0.02, (s.endSec - s.startSec) * (isVowelSeg(s.viseme) ? 1.18 : 0.9))
    );
    const totalSegWeight = segWeights.reduce((acc, w) => acc + w, 0) || 1;
    void totalIslandEnergy;
    void totalSpeechSpan;

    for (let sIdx = 0; sIdx < speechSegs.length; sIdx += 1) {
      const seg = speechSegs[sIdx];
      const targetLen = (segWeights[sIdx] / totalSegWeight) * totalIslandSec;
      while (islandIdx < islands.length - 1 && islandCursor >= islands[islandIdx].endSec - 0.005) {
        islandIdx += 1;
        islandCursor = Math.max(islandCursor, islands[islandIdx].startSec);
      }
      const isl = islands[islandIdx];
      if (islandCursor > cursorSec + 0.02) {
        aligned.push({
          viseme: 'sil',
          startSec: cursorSec,
          endSec: islandCursor,
          weight: 0,
          charIndex: seg.charIndex,
          isSilence: true,
        });
      }
      const sStart = islandCursor;
      const sEnd = Math.min(isl.endSec, sStart + targetLen);
      aligned.push({ ...seg, startSec: sStart, endSec: Math.max(sStart + 0.015, sEnd) });
      islandCursor = sEnd;
      cursorSec = sEnd;
    }

    if (cursorSec < audioBuffer.duration - 0.02) {
      aligned.push({
        viseme: 'sil',
        startSec: cursorSec,
        endSec: audioBuffer.duration,
        weight: 0,
        charIndex: base.segments.length,
        isSilence: true,
      });
    }

    return { durationSec: audioBuffer.duration, segments: aligned };
  } catch {
    return base;
  }
}

export interface CharAlignmentPayload {
  characters?: string[];
  character_start_times_seconds?: number[];
  character_end_times_seconds?: number[];
}

/**
 * Builds an exact millisecond-locked VisemeTimeline from per-character TTS timestamps
 * (e.g., ElevenLabs /with-timestamps alignment payload).
 */
export function buildVisemeTimelineFromCharAlignment(
  alignment?: CharAlignmentPayload | null
): VisemeTimeline | null {
  const chars = alignment?.characters;
  const starts = alignment?.character_start_times_seconds;
  const ends = alignment?.character_end_times_seconds;
  if (!Array.isArray(chars) || !Array.isArray(starts) || !Array.isArray(ends) || chars.length === 0) {
    return null;
  }
  const len = Math.min(chars.length, starts.length, ends.length);
  if (len <= 0) return null;

  const segments: VisemeSegment[] = [];
  let i = 0;
  while (i < len) {
    const ch = String(chars[i] || '').toLowerCase();
    const next1 = i + 1 < len ? String(chars[i + 1] || '').toLowerCase() : '';
    const next2 = ch + next1;
    const tStart = Math.max(0, Number(starts[i]) || 0);

    let viseme: VisemeCode = 'sil';
    let step = 1;
    let isSilence = false;

    if (!ch || /[\s.,!?;:—\-'"()[\]]/.test(ch)) {
      viseme = 'sil';
      isSilence = true;
    } else if (next2 === 'ch' || next2 === 'sh' || next2 === 'zh') {
      viseme = 'CH';
      step = 2;
    } else if (next2 === 'th') {
      viseme = 'TH';
      step = 2;
    } else if (next2 === 'ph') {
      viseme = 'FF';
      step = 2;
    } else if (next2 === 'ng' || next2 === 'ck' || next2 === 'qu') {
      viseme = 'KK';
      step = 2;
    } else if (next2 === 'oo' || next2 === 'ew') {
      viseme = 'U';
      step = 2;
    } else if (next2 === 'ou' || next2 === 'ow' || next2 === 'aw' || next2 === 'au') {
      viseme = 'O';
      step = 2;
    } else if (next2 === 'ee' || next2 === 'ea' || next2 === 'ie') {
      viseme = 'I';
      step = 2;
    } else if (next2 === 'ai' || next2 === 'ay' || next2 === 'ei' || next2 === 'ey') {
      viseme = 'E';
      step = 2;
    } else if (ch === 'p' || ch === 'b' || ch === 'm') {
      viseme = 'PP';
    } else if (ch === 'f' || ch === 'v') {
      viseme = 'FF';
    } else if (ch === 's' || ch === 'z' || ch === 'x') {
      viseme = 'SS';
    } else if (ch === 'j') {
      viseme = 'CH';
    } else if (ch === 'k' || ch === 'g' || ch === 'q' || ch === 'c') {
      viseme = 'KK';
    } else if (ch === 't' || ch === 'd' || ch === 'n' || ch === 'l') {
      viseme = 'DD';
    } else if (ch === 'r') {
      viseme = 'RR';
    } else if (ch === 'w' || ch === 'u') {
      viseme = 'U';
    } else if (ch === 'o') {
      viseme = 'O';
    } else if (ch === 'i' || ch === 'y') {
      viseme = 'I';
    } else if (ch === 'e') {
      viseme = 'E';
    } else if (ch === 'a') {
      viseme = 'AA';
    } else {
      isSilence = true;
    }

    const endIdx = Math.min(len - 1, i + step - 1);
    const tEnd = Math.max(tStart + 0.02, Number(ends[endIdx]) || tStart + 0.05);
    segments.push({
      viseme,
      startSec: tStart,
      endSec: tEnd,
      weight: isSilence ? 0 : 1,
      charIndex: i,
      isSilence,
    });
    i += step;
  }

  const lastEnd = segments.length ? segments[segments.length - 1].endSec : 0.2;
  return {
    durationSec: Math.max(0.2, lastEnd),
    segments,
  };
}

/**
 * Computes real-time RMS speech envelope, zero-crossing rate, and 5 spectral formant bands.
 * Fast attack + prompt release closes the avatar's mouth cleanly on every pause/silence.
 */
export function analyzeAudioLipSyncFrame(
  analyser: AnalyserNode | null | undefined,
  state: AcousticLipSyncState
): AcousticLipSyncState {
  if (!analyser) {
    state.envelope = lerp(state.envelope, 0, 0.35);
    state.lowEnergy = lerp(state.lowEnergy, 0, 0.35);
    state.lowMidEnergy = lerp(state.lowMidEnergy || 0, 0, 0.35);
    state.midEnergy = lerp(state.midEnergy, 0, 0.35);
    state.midHighEnergy = lerp(state.midHighEnergy || 0, 0, 0.35);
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

  if (rms === 0) {
    let fSumSq = 0;
    const lim = Math.min(fd.length, Math.ceil(6500 / hzPerBin));
    for (let i = 1; i < lim; i += 1) {
      const v = fd[i] / 255;
      fSumSq += v * v;
    }
    rms = Math.sqrt(fSumSq / Math.max(1, lim - 1)) * 0.42;
  }

  const gatedRms = rms < 0.025 ? 0 : (rms - 0.025) / 0.21;
  const targetEnv = clamp01(Math.pow(clamp01(gatedRms), 0.82));
  const envAlpha = targetEnv > state.envelope ? 0.55 : 0.45;
  state.envelope = lerp(state.envelope, targetEnv, envAlpha);
  state.zcr = zcr;

  const bandAvg = (minHz: number, maxHz: number) => {
    const start = Math.max(1, Math.floor(minHz / hzPerBin));
    const end = Math.min(fd.length - 1, Math.ceil(maxHz / hzPerBin));
    if (end <= start) return 0;
    let s = 0;
    for (let b = start; b <= end; b += 1) s += fd[b] / 255;
    return clamp01(s / (end - start + 1));
  };

  state.lowEnergy = lerp(state.lowEnergy, bandAvg(120, 480), 0.48);
  state.lowMidEnergy = lerp(state.lowMidEnergy || 0, bandAvg(480, 950), 0.48);
  state.midEnergy = lerp(state.midEnergy, bandAvg(950, 1750), 0.48);
  state.midHighEnergy = lerp(state.midHighEnergy || 0, bandAvg(1750, 2900), 0.48);
  state.highEnergy = lerp(state.highEnergy, bandAvg(2900, 6500), 0.48);

  return state;
}

function buildAcousticFormantVisemes(ac: AcousticLipSyncState): VisemeWeights {
  const out = createSilentVisemeWeights();
  const env = ac.envelope;
  if (env < 0.04) return out;

  const f1Low = ac.lowEnergy;
  const f1High = ac.lowMidEnergy ?? ac.midEnergy * 0.6;
  const f2 = ((ac.midEnergy || 0) + (ac.midHighEnergy ?? ac.midEnergy * 0.5)) * 0.5;
  const fric = ac.highEnergy;

  const bandSum = f1Low + f1High + f2 + fric + 1e-4;
  const sF1Low = f1Low / bandSum;
  const sF1High = f1High / bandSum;
  const sF2 = f2 / bandSum;
  const sFric = fric / bandSum;

  let primary: VisemeCode = 'AA';
  if (ac.zcr > 0.22 && sFric > 0.32) {
    primary = sFric > 0.44 ? 'SS' : 'FF';
  } else if (sF1High >= sF1Low && sF1High >= sF2 * 0.85) {
    primary = sF1High > 0.3 ? 'AA' : 'O';
  } else if (sF1Low >= sF2 && sF1Low >= sF1High) {
    primary = sF1Low > 0.36 ? 'U' : 'O';
  } else if (sF2 > 0.32) {
    primary = sF1Low > 0.22 ? 'E' : 'I';
  } else {
    primary = 'E';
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
  private audioContext: BaseAudioContext | null = null;
  private startAudioCtxSec = 0;

  startAudioClip(
    text: string,
    durationSec?: number,
    audioEl?: HTMLAudioElement | null,
    opts?: {
      audioBuffer?: AudioBuffer | null;
      audioContext?: BaseAudioContext | null;
      charAlignment?: CharAlignmentPayload | null;
    }
  ): void {
    const exactAligned = opts?.charAlignment ? buildVisemeTimelineFromCharAlignment(opts.charAlignment) : null;
    this.timeline = exactAligned
      ? exactAligned
      : opts?.audioBuffer
      ? buildAudioAlignedTimelineFromBuffer(text, opts.audioBuffer)
      : buildVisemeTimeline(text, durationSec);
    this.startPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.pausedAtPerfMs = null;
    this.pausedAccumMs = 0;
    this.mode = 'audio';
    this.audioEl = audioEl || null;
    this.audioContext = opts?.audioContext || null;
    this.startAudioCtxSec = this.audioContext ? this.audioContext.currentTime : 0;
  }

  startBrowserUtterance(text: string, rate: number = 1.0): void {
    const cleanLen = cleanTextForLipSync(text).length;
    const safeRate = Math.max(0.5, Math.min(2.0, rate || 1.0));
    const estDuration = Math.max(0.6, cleanLen / (11.5 * safeRate));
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
    this.audioContext = null;
    this.startAudioCtxSec = 0;
  }

  isTimelineOverrun(nowMs?: number): boolean {
    if (this.mode === 'idle' || !this.timeline) return false;
    const now = nowMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const refNow = this.pausedAtPerfMs ?? now;
    const elapsedSec =
      this.audioEl && Number.isFinite(this.audioEl.currentTime)
        ? Math.max(0, this.audioEl.currentTime)
        : this.audioContext && this.mode === 'audio'
        ? Math.max(0, this.audioContext.currentTime - this.startAudioCtxSec)
        : Math.max(0, (refNow - this.startPerfMs - this.pausedAccumMs) / 1000);
    return elapsedSec >= this.timeline.durationSec;
  }

  sample(nowMs?: number): VisemeWeights | null {
    if (this.mode === 'idle' || !this.timeline) return null;
    const now = nowMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const refNow = this.pausedAtPerfMs ?? now;
    let elapsedSec =
      this.audioContext && this.mode === 'audio'
        ? Math.max(0, this.audioContext.currentTime - this.startAudioCtxSec)
        : Math.max(0, (refNow - this.startPerfMs - this.pausedAccumMs) / 1000);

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
  const openAlpha = clamp01(dt * 24);
  const closeAlpha = clamp01(dt * 44);
  const snapZero = (v: number) => (v < 0.008 ? 0 : v);

  if (!isSpeaking) {
    const target = createSilentVisemeWeights();
    if (!prevWeights) return target;
    const out = createSilentVisemeWeights();
    const restAlpha = clamp01(dt * 34);
    for (const code of ALL_VISEME_CODES) {
      const next = lerp(prevWeights[code], target[code], restAlpha);
      out[code] = code === 'sil' ? (next > 0.992 ? 1 : next) : snapZero(next);
    }
    out.jawOpen = snapZero(lerp(prevWeights.jawOpen, 0, restAlpha));
    out.energy = snapZero(lerp(prevWeights.energy, 0, restAlpha));
    return out;
  }

  const timelineSample = controller ? controller.sample(nowMs) : null;
  const timelineOverrun =
    controller && typeof controller.isTimelineOverrun === 'function'
      ? controller.isTimelineOverrun(nowMs)
      : false;
  const formantSample = ac ? buildAcousticFormantVisemes(ac) : null;

  let target: VisemeWeights;
  if (analyser && ac) {
    if (ac.envelope < 0.03) {
      target = createSilentVisemeWeights();
    } else if (timelineSample) {
      // Gate exact phoneme visemes by real acoustic amplitude + smooth acoustic fallback only when timeline overruns
      const env = ac.envelope;
      const acousticWeight = timelineOverrun ? 0.85 : 0.18;
      const phoneWeight = 1 - acousticWeight;
      const out = createSilentVisemeWeights();
      const hardBilabial = timelineSample.PP > 0.45;
      const activePause = !timelineOverrun && timelineSample.sil > 0.42;

      if (hardBilabial || activePause) {
        out.sil = hardBilabial ? 0 : 1;
        out.PP = hardBilabial ? Math.min(1, timelineSample.PP * Math.max(0.65, env)) : 0;
        out.jawOpen = 0;
        out.energy = hardBilabial ? env * 0.6 : 0;
      } else {
        const taper =
          !timelineOverrun && timelineSample.sil > 0.25
            ? clamp01(1 - (timelineSample.sil - 0.25) * 3.5)
            : 1;
        out.sil = clamp01(1 - env * taper);
        for (const code of ALL_VISEME_CODES) {
          if (code === 'sil') continue;
          const phoneVal = timelineSample[code] * env;
          const acVal = formantSample ? formantSample[code] : 0;
          const isOpenVowel = code === 'AA' || code === 'E' || code === 'I' || code === 'O' || code === 'U';
          out[code] = clamp01((phoneVal * phoneWeight + acVal * acousticWeight) * (isOpenVowel ? taper : 1));
        }
        const ppSuppress = clamp01(1 - out.PP * 1.4);
        out.jawOpen = clamp01(
          (timelineSample.jawOpen * phoneWeight * env + (formantSample?.jawOpen ?? 0) * acousticWeight) *
            ppSuppress *
            taper
        );
        out.energy = env * taper;
      }
      target = out;
    } else {
      target = formantSample || createSilentVisemeWeights();
    }
  } else if (timelineSample) {
    // Browser WebSpeech fallback (no AnalyserNode): pure coarticulated phoneme timeline
    if (timelineOverrun) {
      target = createSilentVisemeWeights();
    } else {
      const mod = 0.86;
      const out = createSilentVisemeWeights();
      out.sil = timelineSample.sil;
      for (const code of ALL_VISEME_CODES) {
        if (code === 'sil') continue;
        out[code] = clamp01(timelineSample[code] * mod);
      }
      const isClosed = timelineSample.PP > 0.24 || timelineSample.sil > 0.42;
      out.jawOpen = isClosed ? 0 : clamp01(timelineSample.jawOpen * mod);
      out.energy = clamp01(timelineSample.energy * mod);
      target = out;
    }
  } else {
    target = createSilentVisemeWeights();
  }

  if (!prevWeights) return target;
  const smoothed = createSilentVisemeWeights();
  for (const code of ALL_VISEME_CODES) {
    const a = target[code] < prevWeights[code] ? closeAlpha : openAlpha;
    const v = lerp(prevWeights[code], target[code], a);
    smoothed[code] = code === 'sil' ? v : snapZero(v);
  }
  smoothed.jawOpen = snapZero(
    lerp(prevWeights.jawOpen, target.jawOpen, target.jawOpen < prevWeights.jawOpen ? closeAlpha : openAlpha)
  );
  smoothed.energy = snapZero(
    lerp(prevWeights.energy, target.energy, target.energy < prevWeights.energy ? closeAlpha : openAlpha)
  );
  return smoothed;
}
