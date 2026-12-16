import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import ffmpegStatic from 'ffmpeg-static';

const execFileAsync = promisify(execFile);

export const ALL_VISEME_CODES = [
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

const VOWEL_JAW_OPEN = {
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

/**
 * Irregular English + SentAIent ecosystem phoneme-to-viseme lexicon so proper names,
 * silent letters, and non-phonetic spellings articulate accurately.
 */
export const PHONEME_LEXICON = {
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
  app: ['AA', 'PP'],
  apps: ['AA', 'PP', 'SS'],
  api: ['E', 'PP', 'I', 'AA', 'I'],
  you: ['I', 'U'],
  your: ['I', 'O', 'RR'],
  youre: ['I', 'U', 'RR'],
  one: ['U', 'AA', 'DD'],
  two: ['DD', 'U'],
  three: ['TH', 'RR', 'I'],
  four: ['FF', 'O', 'RR'],
  five: ['FF', 'AA', 'I', 'FF'],
  six: ['SS', 'I', 'KK', 'SS'],
  seven: ['SS', 'E', 'FF', 'E', 'DD'],
  eight: ['E', 'DD'],
  queue: ['KK', 'I', 'U'],
  phone: ['FF', 'O', 'DD'],
  people: ['PP', 'I', 'PP', 'DD'],
  voice: ['FF', 'O', 'I', 'SS'],
  live: ['DD', 'AA', 'I', 'FF'],
  browser: ['PP', 'RR', 'AA', 'U', 'SS', 'RR'],
  launch: ['DD', 'O', 'DD', 'CH'],
  build: ['PP', 'I', 'DD', 'DD'],
  world: ['U', 'RR', 'DD', 'DD'],
  free: ['FF', 'RR', 'I'],
  sign: ['SS', 'AA', 'I', 'DD'],
  signup: ['SS', 'AA', 'I', 'DD', 'AA', 'PP'],
  through: ['TH', 'RR', 'U'],
  right: ['RR', 'AA', 'I', 'DD'],
  know: ['DD', 'O'],
  should: ['CH', 'U', 'DD'],
  would: ['U', 'U', 'DD'],
  could: ['KK', 'U', 'DD'],
  thought: ['TH', 'O', 'DD'],
  enough: ['I', 'DD', 'AA', 'FF'],
  because: ['PP', 'I', 'KK', 'O', 'SS'],
  straight: ['SS', 'DD', 'RR', 'E', 'DD'],
  wait: ['U', 'E', 'DD'],
  zero: ['SS', 'I', 'RR', 'O'],
  now: ['DD', 'AA', 'U'],
  today: ['DD', 'U', 'DD', 'E'],
  create: ['KK', 'RR', 'I', 'E', 'DD'],
  account: ['AA', 'KK', 'AA', 'U', 'DD', 'DD'],
  video: ['FF', 'I', 'DD', 'I', 'O'],
  avatar: ['AA', 'FF', 'AA', 'DD', 'AA', 'RR'],
  use: ['I', 'U', 'SS'],
  users: ['I', 'U', 'SS', 'RR', 'SS'],
  mobile: ['PP', 'O', 'PP', 'AA', 'I', 'DD'],
  desktop: ['DD', 'E', 'SS', 'KK', 'DD', 'O', 'PP'],
  download: ['DD', 'AA', 'U', 'DD', 'DD', 'O', 'DD'],
  store: ['SS', 'DD', 'O', 'RR'],
  apple: ['AA', 'PP', 'DD'],
  google: ['KK', 'U', 'KK', 'DD'],
  review: ['RR', 'I', 'FF', 'I', 'U'],
  instant: ['I', 'DD', 'SS', 'DD', 'AA', 'DD', 'DD'],
  real: ['RR', 'I', 'DD'],
  connect: ['KK', 'AA', 'DD', 'E', 'KK', 'DD'],
  local: ['DD', 'O', 'KK', 'DD'],
  meet: ['PP', 'I', 'DD'],
  website: ['U', 'E', 'PP', 'SS', 'AA', 'I', 'DD'],
  web: ['U', 'E', 'PP'],
  the: ['TH', 'AA'],
  this: ['TH', 'I', 'SS'],
  that: ['TH', 'AA', 'DD'],
  with: ['U', 'I', 'TH'],
  have: ['KK', 'AA', 'FF'],
  never: ['DD', 'E', 'FF', 'RR'],
  turn: ['DD', 'RR', 'DD'],
  skip: ['SS', 'KK', 'I', 'PP'],
  here: ['KK', 'I', 'RR'],
  there: ['TH', 'E', 'RR'],
  where: ['U', 'E', 'RR'],
  what: ['U', 'AA', 'DD'],
  why: ['U', 'AA', 'I'],
};

function isVowelViseme(v) {
  return v === 'AA' || v === 'E' || v === 'I' || v === 'O' || v === 'U';
}

function wordToVisemeTokens(rawWord) {
  const clean = String(rawWord || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return [];

  if (PHONEME_LEXICON[clean]) {
    return PHONEME_LEXICON[clean].map((viseme) => ({
      viseme,
      relDur: isVowelViseme(viseme) ? 1.32 : viseme === 'PP' ? 1.05 : 0.92,
    }));
  }

  const out = [];
  let i = 0;
  while (i < clean.length) {
    const ch = clean[i];
    const next2 = clean.slice(i, i + 2);
    const next3 = clean.slice(i, i + 3);
    const next4 = clean.slice(i, i + 4);

    if (next4 === 'tion' || next4 === 'sion') {
      out.push({ viseme: 'CH', relDur: 1.0 }, { viseme: 'AA', relDur: 1.15 }, { viseme: 'DD', relDur: 0.9 });
      i += 4;
      continue;
    }
    if (next4 === 'ough') {
      out.push({ viseme: 'O', relDur: 1.35 });
      i += 4;
      continue;
    }
    if (next3 === 'igh') {
      out.push({ viseme: 'AA', relDur: 1.1 }, { viseme: 'I', relDur: 1.1 });
      i += 3;
      continue;
    }
    if (next3 === 'tch' || next3 === 'dge') {
      out.push({ viseme: 'CH', relDur: 1.0 });
      i += 3;
      continue;
    }
    if ((i === 0 && (next2 === 'kn' || next2 === 'gn'))) {
      out.push({ viseme: 'DD', relDur: 0.9 });
      i += 2;
      continue;
    }
    if (i === 0 && next2 === 'wr') {
      out.push({ viseme: 'RR', relDur: 0.95 });
      i += 2;
      continue;
    }
    if (next2 === 'wh') {
      out.push({ viseme: 'U', relDur: 1.0 });
      i += 2;
      continue;
    }
    if (next2 === 'ch' || next2 === 'sh' || next2 === 'zh') {
      out.push({ viseme: 'CH', relDur: 1.0 });
      i += 2;
      continue;
    }
    if (next2 === 'th') {
      out.push({ viseme: 'TH', relDur: 0.95 });
      i += 2;
      continue;
    }
    if (next2 === 'ph') {
      out.push({ viseme: 'FF', relDur: 0.95 });
      i += 2;
      continue;
    }
    if (next2 === 'ng' || next2 === 'ck' || next2 === 'qu') {
      out.push({ viseme: 'KK', relDur: 0.95 });
      if (next2 === 'qu') out.push({ viseme: 'U', relDur: 1.0 });
      i += 2;
      continue;
    }
    if (next2 === 'oo' || next2 === 'ew') {
      out.push({ viseme: 'U', relDur: 1.35 });
      i += 2;
      continue;
    }
    if (next2 === 'ou' || next2 === 'ow' || next2 === 'aw' || next2 === 'au') {
      out.push({ viseme: 'O', relDur: 1.35 });
      i += 2;
      continue;
    }
    if (next2 === 'ee' || next2 === 'ea' || next2 === 'ie') {
      out.push({ viseme: 'I', relDur: 1.3 });
      i += 2;
      continue;
    }
    if (next2 === 'ai' || next2 === 'ay' || next2 === 'ei' || next2 === 'ey') {
      out.push({ viseme: 'E', relDur: 1.3 });
      i += 2;
      continue;
    }
    if (next2 === 'ce' || next2 === 'ci') {
      out.push({ viseme: 'SS', relDur: 0.9 });
      i += 1;
      continue;
    }

    let viseme = 'DD';
    let relDur = 0.95;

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
      const nextChar = clean[i + 1];
      if (!nextChar && out.length >= 2) {
        i += 1;
        continue;
      }
      viseme = 'E';
      relDur = 1.25;
    } else if (ch === 'a') {
      viseme = 'AA';
      relDur = 1.35;
    } else if (ch >= '0' && ch <= '9') {
      viseme = ['O', 'U', 'U', 'I', 'O', 'AA', 'I', 'SS', 'E', 'DD'][Number(ch)];
      relDur = 1.4;
    }

    const last = out[out.length - 1];
    if (last && last.viseme === viseme) {
      last.relDur = Math.min(1.6, last.relDur + 0.32);
    } else {
      out.push({ viseme, relDur });
    }
    i += 1;
  }

  return out;
}

export function cleanTextForLipSync(rawText) {
  return String(rawText || '')
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/sentaient\.com\/register/gi, 'sentient dot com register')
    .replace(/sentaient\.com/gi, 'sentient dot com')
    .replace(/[*_#>`~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractWordVisemes(rawText) {
  const clean = cleanTextForLipSync(rawText);
  if (!clean) return [];

  const tokens = clean.split(/\s+/).filter(Boolean);
  const words = [];

  for (const tok of tokens) {
    const trailingPunct = /[.,!?;:]$/.test(tok) ? tok[tok.length - 1] : '';
    const visemes = wordToVisemeTokens(tok);
    if (visemes.length === 0) continue;

    const totalRel = visemes.reduce((s, v) => s + v.relDur, 0) || 1;
    let cursor = 0;
    const normalized = visemes.map((v) => {
      const startFrac = cursor / totalRel;
      cursor += v.relDur;
      const endFrac = cursor / totalRel;
      return { viseme: v.viseme, startFrac, endFrac, relDur: v.relDur };
    });

    words.push({
      word: tok,
      visemes: normalized,
      weight: totalRel,
      trailingPauseWeight: trailingPunct === '.' || trailingPunct === '!' || trailingPunct === '?' ? 3.2 : trailingPunct ? 1.8 : 0.4,
    });
  }

  return words;
}

/**
 * Decodes any WAV/MP3/M4A/AAC file into 16kHz mono Float32Array PCM using ffmpeg-static.
 */
export async function decodeAudioToMonoPcm16k(audioPath) {
  if (!audioPath || !fs.existsSync(audioPath)) return null;
  const { stdout } = await execFileAsync(
    ffmpegStatic,
    ['-v', 'error', '-i', audioPath, '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'],
    { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 }
  );
  if (!stdout || stdout.length < 32) return null;
  const sampleCount = Math.floor(stdout.length / 2);
  const pcm = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i += 1) {
    pcm[i] = stdout.readInt16LE(i * 2) / 32768;
  }
  return { pcmFloat32: pcm, sampleRate: 16000, durationSec: sampleCount / 16000 };
}

function goertzelEnergy(samples, start, len, freqHz, sampleRate) {
  if (len <= 0) return 0;
  const k = Math.round((len * freqHz) / sampleRate);
  const omega = (2 * Math.PI * k) / len;
  const cosine = Math.cos(omega);
  const coeff = 2 * cosine;
  let q0 = 0;
  let q1 = 0;
  let q2 = 0;
  const end = start + len;
  for (let i = start; i < end; i += 1) {
    // Hann window taper suppresses spectral leakage
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * (i - start)) / Math.max(1, len - 1)));
    q0 = coeff * q1 - q2 + samples[i] * w;
    q2 = q1;
    q1 = q0;
  }
  const magSq = Math.max(0, q1 * q1 + q2 * q2 - q1 * q2 * coeff);
  return Math.sqrt(magSq) / Math.max(1, len * 0.5);
}

/**
 * Analyzes mono PCM across 30fps windows for RMS, ZCR, adaptive VAD speech islands,
 * and 5 formant bands (F0, F1-low, F1-high, F2, fricative).
 */
export function analyzePcmFrames(pcmFloat32, sampleRate = 16000, fps = 30) {
  if (!pcmFloat32 || pcmFloat32.length === 0) {
    return { frames: [], speechIslands: [], maxRms: 0 };
  }

  const hopSamples = Math.max(120, Math.round(sampleRate / fps));
  const winSamples = Math.min(pcmFloat32.length, Math.max(hopSamples, 512));
  const frameCount = Math.max(1, Math.ceil(pcmFloat32.length / hopSamples));
  const rawFrames = [];
  const rmsValues = [];
  let maxRms = 0;

  for (let f = 0; f < frameCount; f += 1) {
    const center = Math.round((f + 0.5) * hopSamples);
    const start = Math.max(0, Math.min(pcmFloat32.length - winSamples, center - Math.floor(winSamples / 2)));
    const len = Math.min(winSamples, pcmFloat32.length - start);

    let sumSq = 0;
    let crossings = 0;
    let prev = pcmFloat32[start] || 0;
    for (let i = start; i < start + len; i += 1) {
      const s = pcmFloat32[i];
      sumSq += s * s;
      if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) crossings += 1;
      prev = s;
    }

    const rms = Math.sqrt(sumSq / Math.max(1, len));
    const zcr = crossings / Math.max(1, len);
    maxRms = Math.max(maxRms, rms);
    rmsValues.push(rms);

    let f0 = 0;
    let f1Low = 0;
    let f1High = 0;
    let f2 = 0;
    let fricative = 0;

    if (rms > 0.004) {
      f0 = goertzelEnergy(pcmFloat32, start, len, 175, sampleRate);
      f1Low =
        0.5 * goertzelEnergy(pcmFloat32, start, len, 380, sampleRate) +
        0.5 * goertzelEnergy(pcmFloat32, start, len, 500, sampleRate);
      f1High =
        0.5 * goertzelEnergy(pcmFloat32, start, len, 680, sampleRate) +
        0.5 * goertzelEnergy(pcmFloat32, start, len, 900, sampleRate);
      f2 =
        0.4 * goertzelEnergy(pcmFloat32, start, len, 1300, sampleRate) +
        0.35 * goertzelEnergy(pcmFloat32, start, len, 1850, sampleRate) +
        0.25 * goertzelEnergy(pcmFloat32, start, len, 2300, sampleRate);
      fricative =
        0.5 * goertzelEnergy(pcmFloat32, start, len, 3400, sampleRate) +
        0.5 * goertzelEnergy(pcmFloat32, start, len, 5000, sampleRate);
    }

    rawFrames.push({ frame: f, rms, zcr, f0, f1Low, f1High, f2, fricative });
  }

  const sortedRms = [...rmsValues].sort((a, b) => a - b);
  const noiseFloor = sortedRms[Math.floor(sortedRms.length * 0.15)] || 0;
  const vadThreshold = Math.max(0.012, noiseFloor * 2.5, maxRms * 0.075);

  const activeFlags = rawFrames.map((r) => r.rms >= vadThreshold);
  // Bridge tiny <=2-frame (<67ms) micro-gaps inside consonants/plosives
  const bridged = [...activeFlags];
  for (let f = 1; f < bridged.length - 1; f += 1) {
    if (!bridged[f] && bridged[f - 1] && (bridged[f + 1] || bridged[f + 2])) {
      bridged[f] = true;
    }
  }

  // Group into speech islands, discarding <2-frame (<67ms) clicks
  const speechIslands = [];
  let islandStart = -1;
  for (let f = 0; f <= bridged.length; f += 1) {
    const active = f < bridged.length ? bridged[f] : false;
    if (active && islandStart === -1) {
      islandStart = f;
    } else if (!active && islandStart !== -1) {
      const endFrame = f - 1;
      const len = endFrame - islandStart + 1;
      if (len >= 2) {
        let energySum = 0;
        for (let k = islandStart; k <= endFrame; k += 1) energySum += rawFrames[k].rms;
        speechIslands.push({
          startFrame: islandStart,
          endFrame,
          frameCount: len,
          energySum,
        });
      }
      islandStart = -1;
    }
  }

  const refScale = Math.max(0.04, sortedRms[Math.floor(sortedRms.length * 0.9)] || maxRms || 0.1);
  const frames = rawFrames.map((r, idx) => {
    const isVoiced = speechIslands.some((isl) => idx >= isl.startFrame && idx <= isl.endFrame);
    const normEnv = isVoiced ? Math.min(1, Math.max(0, (r.rms - vadThreshold * 0.6) / refScale)) : 0;
    return { ...r, isVoiced, normEnv };
  });

  return { frames, speechIslands, maxRms, vadThreshold };
}

function classifyFormantFrame(fr) {
  const out = createSilentVisemeWeights();
  const env = fr.normEnv;
  if (!fr.isVoiced || env < 0.04) return out;

  const bandSum = fr.f1Low + fr.f1High + fr.f2 + fr.fricative + 1e-6;
  const sF1Low = fr.f1Low / bandSum;
  const sF1High = fr.f1High / bandSum;
  const sF2 = fr.f2 / bandSum;
  const sFric = fr.fricative / bandSum;

  let primary = 'AA';
  if (fr.zcr > 0.22 && sFric > 0.34) {
    primary = sFric > 0.45 ? 'SS' : 'FF';
  } else if (sF1High >= sF1Low && sF1High >= sF2 * 0.85) {
    primary = sF1High > 0.32 ? 'AA' : 'O';
  } else if (sF1Low >= sF2 && sF1Low >= sF1High) {
    primary = sF1Low > 0.36 ? 'U' : 'O';
  } else if (sF2 > 0.35) {
    primary = sF1Low > 0.2 ? 'E' : 'I';
  } else {
    primary = 'E';
  }

  out.sil = 1 - env;
  out[primary] = env;
  out.jawOpen = Math.min(1, VOWEL_JAW_OPEN[primary] * env);
  out.energy = env;
  return out;
}

export function createSilentVisemeWeights() {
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
    emphasis: 0,
    blink: 0,
  };
}

function lerp(a, b, t) {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}

/**
 * Aligns spoken words strictly inside detected PCM speech islands and fuses
 * coarticulated phoneme visemes with 5-band acoustic formant classification.
 */
export function buildAudioAlignedVisemeFrames({
  text,
  pcmFloat32 = null,
  sampleRate = 16000,
  durationSec = 12,
  fps = 30,
}) {
  const words = extractWordVisemes(text);
  const analysis =
    pcmFloat32 && pcmFloat32.length > 0
      ? analyzePcmFrames(pcmFloat32, sampleRate, fps)
      : null;

  const totalFrames = analysis?.frames?.length || Math.max(1, Math.round(durationSec * fps));
  const resolvedDur = totalFrames / fps;
  const islands = analysis?.speechIslands || [];

  // Map every word sequentially across detected speech islands proportionally to island frame counts
  const wordSpans = [];
  if (words.length > 0) {
    const activeIslands =
      islands.length > 0
        ? islands
        : [{ startFrame: 0, endFrame: totalFrames - 1, frameCount: totalFrames, energySum: 1 }];

    const totalWordWeight = words.reduce((s, w) => s + w.weight, 0) || 1;
    const totalIslandFrames = activeIslands.reduce((s, isl) => s + isl.frameCount, 0) || 1;

    // Assign words proportionally across active speech frames, ignoring silence gaps completely
    let activeCursor = 0;
    const frameMap = [];
    for (const isl of activeIslands) {
      for (let f = isl.startFrame; f <= isl.endFrame; f += 1) {
        frameMap.push(f);
      }
    }

    for (let wi = 0; wi < words.length; wi += 1) {
      const w = words[wi];
      const spanLen = (w.weight / totalWordWeight) * totalIslandFrames;
      const startPos = activeCursor;
      const endPos = wi === words.length - 1 ? totalIslandFrames - 1e-4 : activeCursor + spanLen;
      activeCursor = endPos;

      const sIdx = Math.min(frameMap.length - 1, Math.max(0, Math.floor(startPos)));
      const eIdx = Math.min(frameMap.length - 1, Math.max(sIdx, Math.floor(endPos)));
      wordSpans.push({
        word: w,
        startFrame: frameMap[sIdx],
        endFrame: frameMap[eIdx],
        startActivePos: startPos,
        endActivePos: endPos,
        frameMap,
      });
    }
  }

  // Build reverse index from active frame -> { word, localFrac }
  const activeFrameLookup = new Map();
  if (wordSpans.length > 0 && wordSpans[0].frameMap) {
    const fMap = wordSpans[0].frameMap;
    for (let pos = 0; pos < fMap.length; pos += 1) {
      const span =
        wordSpans.find((sp) => pos >= Math.floor(sp.startActivePos) && pos <= Math.floor(sp.endActivePos)) ||
        wordSpans[wordSpans.length - 1];
      const frac = Math.min(
        0.999,
        Math.max(0, (pos + 0.5 - span.startActivePos) / Math.max(0.5, span.endActivePos - span.startActivePos))
      );
      activeFrameLookup.set(fMap[pos], { word: span.word, frac });
    }
  }

  const openAlpha = 0.58;
  const closeAlpha = 0.78;
  let prev = createSilentVisemeWeights();
  const frames = [];

  for (let f = 0; f < totalFrames; f += 1) {
    const timeSec = f / fps;
    const pcmFrame = analysis?.frames?.[f] || null;
    const isSilentPcm = pcmFrame ? !pcmFrame.isVoiced || pcmFrame.normEnv < 0.04 : false;

    const target = createSilentVisemeWeights();

    if (!isSilentPcm) {
      const mapped = activeFrameLookup.get(f);
      const formant = pcmFrame ? classifyFormantFrame(pcmFrame) : null;
      const env = pcmFrame ? Math.max(0.28, pcmFrame.normEnv) : 0.72;

      if (mapped) {
        const visList = mapped.word.visemes;
        const vIdx = visList.findIndex((v) => mapped.frac >= v.startFrac && mapped.frac <= v.endFrac);
        const currVis = visList[vIdx >= 0 ? vIdx : visList.length - 1];

        if (currVis.viseme === 'PP') {
          target.sil = 0;
          target.PP = Math.min(1, Math.max(0.68, env));
          target.jawOpen = 0;
          target.energy = env * 0.65;
        } else {
          target.sil = Math.max(0, 1 - env);
          target[currVis.viseme] = env * 0.72;
          if (formant) {
            for (const code of ALL_VISEME_CODES) {
              if (code === 'sil') continue;
              target[code] = Math.min(1, target[code] + formant[code] * 0.28);
            }
          }
          // Subtle natural coarticulation into neighboring phoneme
          const nextVis = vIdx >= 0 && vIdx < visList.length - 1 ? visList[vIdx + 1] : null;
          if (nextVis && mapped.frac > currVis.endFrac - 0.08 && nextVis.viseme !== 'PP') {
            target[nextVis.viseme] = Math.min(1, target[nextVis.viseme] + env * 0.18);
          }

          const rawJaw =
            VOWEL_JAW_OPEN[currVis.viseme] * env * 0.75 + (formant ? formant.jawOpen * 0.25 : 0);
          target.jawOpen = Math.min(1, rawJaw * Math.max(0, 1 - target.PP * 1.4));
          target.energy = env;
        }
      } else if (formant) {
        Object.assign(target, formant);
      }

      target.emphasis = pcmFrame && pcmFrame.normEnv > 0.74 ? (pcmFrame.normEnv - 0.74) / 0.26 : 0;
    }

    // Periodic natural blink (~every 3.1s, 0.15s duration)
    const blinkCycle = timeSec % 3.1;
    const blink = blinkCycle > 2.85 && blinkCycle < 3.0 ? Math.sin(((blinkCycle - 2.85) / 0.15) * Math.PI) : 0;
    target.blink = Math.round(blink * 1000) / 1000;

    const smoothed = createSilentVisemeWeights();
    for (const code of ALL_VISEME_CODES) {
      const a = target[code] < prev[code] ? closeAlpha : openAlpha;
      const v = lerp(prev[code], target[code], a);
      smoothed[code] = code === 'sil' ? Math.round(v * 1000) / 1000 : v < 0.008 ? 0 : Math.round(v * 1000) / 1000;
    }
    smoothed.jawOpen =
      lerp(prev.jawOpen, target.jawOpen, target.jawOpen < prev.jawOpen ? closeAlpha : openAlpha);
    smoothed.jawOpen = smoothed.jawOpen < 0.008 ? 0 : Math.round(smoothed.jawOpen * 1000) / 1000;
    smoothed.energy = lerp(prev.energy, target.energy, target.energy < prev.energy ? closeAlpha : openAlpha);
    smoothed.energy = smoothed.energy < 0.008 ? 0 : Math.round(smoothed.energy * 1000) / 1000;
    smoothed.emphasis = Math.round(lerp(prev.emphasis, target.emphasis, 0.35) * 1000) / 1000;
    smoothed.blink = target.blink;

    frames.push(smoothed);
    prev = smoothed;
  }

  return {
    fps,
    frameCount: frames.length,
    durationSec: resolvedDur,
    speechIslandsCount: islands.length,
    speechIslands: islands,
    frames,
  };
}

export async function generateLipSyncTrackForAudio({
  text,
  audioPath = null,
  durationSec = 12,
  fps = 30,
}) {
  let decoded = null;
  if (audioPath && fs.existsSync(audioPath)) {
    decoded = await decodeAudioToMonoPcm16k(audioPath).catch(() => null);
  }
  return buildAudioAlignedVisemeFrames({
    text,
    pcmFloat32: decoded?.pcmFloat32 || null,
    sampleRate: decoded?.sampleRate || 16000,
    durationSec: decoded?.durationSec || durationSec,
    fps,
  });
}
