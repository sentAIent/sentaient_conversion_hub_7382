/**
 * Tone-Contour Analyzer (Vietnamese 6 tones, Mandarin 4 tones) &
 * Script Mastery Drills (Russian Cyrillic, Mandarin Hanzi).
 */

export interface ToneContourSpec {
  id: string;
  language: 'vi' | 'zh';
  name: string;
  exampleWord: string;
  gloss: string;
  normalizedCurve: number[]; // 5 normalized pitch points 1 (lowest) .. 5 (highest)
  coachingTip: string;
}

export const TONE_CONTOURS: ToneContourSpec[] = [
  {
    id: 'vi-ngang',
    language: 'vi',
    name: 'Ngang (Level)',
    exampleWord: 'ma',
    gloss: 'ghost',
    normalizedCurve: [3, 3, 3, 3, 3],
    coachingTip: 'Keep a steady mid-level pitch without dipping.',
  },
  {
    id: 'vi-huyen',
    language: 'vi',
    name: 'Huyền (Low Falling)',
    exampleWord: 'mà',
    gloss: 'but / that',
    normalizedCurve: [2.5, 2.2, 2, 1.6, 1.3],
    coachingTip: 'Relax the throat and glide gently downward to a low pitch.',
  },
  {
    id: 'vi-sac',
    language: 'vi',
    name: 'Sắc (High Rising)',
    exampleWord: 'má',
    gloss: 'mother / cheek',
    normalizedCurve: [3, 3.3, 3.8, 4.4, 5],
    coachingTip: 'Start mid and rise briskly to the top of your range.',
  },
  {
    id: 'vi-hoi',
    language: 'vi',
    name: 'Hỏi (Dipping)',
    exampleWord: 'mả',
    gloss: 'tomb',
    normalizedCurve: [2.8, 2.0, 1.5, 2.2, 3.0],
    coachingTip: 'Dip down low in the middle, then rise slightly at the end (Southern) or stay low.',
  },
  {
    id: 'zh-t1',
    language: 'zh',
    name: 'Tone 1 (High Level)',
    exampleWord: 'mā (妈)',
    gloss: 'mother',
    normalizedCurve: [5, 5, 5, 5, 5],
    coachingTip: 'Hold a high, flat, sung pitch across the entire syllable.',
  },
  {
    id: 'zh-t2',
    language: 'zh',
    name: 'Tone 2 (Rising)',
    exampleWord: 'má (麻)',
    gloss: 'hemp',
    normalizedCurve: [3, 3.4, 3.9, 4.5, 5],
    coachingTip: 'Rise smoothly like asking "What?" in English.',
  },
  {
    id: 'zh-t3',
    language: 'zh',
    name: 'Tone 3 (Low Dip)',
    exampleWord: 'mǎ (马)',
    gloss: 'horse',
    normalizedCurve: [2, 1.4, 1, 1.8, 3.5],
    coachingTip: 'Drop low into creaky voice before rising.',
  },
  {
    id: 'zh-t4',
    language: 'zh',
    name: 'Tone 4 (Sharp Falling)',
    exampleWord: 'mà (骂)',
    gloss: 'scold',
    normalizedCurve: [5, 4.1, 3.1, 2.0, 1],
    coachingTip: 'Drop sharply and decisively from top to bottom.',
  },
];

export interface ScriptDrillItem {
  id: string;
  language: 'ru' | 'zh' | 'ja' | 'ko' | 'ar' | 'hi';
  glyph: string;
  transliteration: string;
  trapNote: string;
}

export const SCRIPT_DRILLS: ScriptDrillItem[] = [
  {
    id: 'ru-r',
    language: 'ru',
    glyph: 'Р / р',
    transliteration: 'r (rolled)',
    trapNote: 'Looks like English "P", but sounds like a rolled "r" (работа = rabota).',
  },
  {
    id: 'ru-n',
    language: 'ru',
    glyph: 'Н / н',
    transliteration: 'n',
    trapNote: 'Looks like English "H", but sounds like "n" (нет = nyet).',
  },
  {
    id: 'ru-v',
    language: 'ru',
    glyph: 'В / в',
    transliteration: 'v',
    trapNote: 'Looks like English "B", but sounds like "v" (вода = voda).',
  },
  {
    id: 'zh-hao',
    language: 'zh',
    glyph: '好',
    transliteration: 'hǎo (Tone 3)',
    trapNote: 'Combines 女 (woman) + 子 (child) = "good".',
  },
  {
    id: 'zh-xie',
    language: 'zh',
    glyph: '谢谢',
    transliteration: 'xièxie',
    trapNote: 'First syllable sharp Tone 4 falling, second neutral light tone.',
  },
  {
    id: 'ja-a',
    language: 'ja',
    glyph: 'あ / ア',
    transliteration: 'a',
    trapNote: 'Hiragana あ (native/grammar) vs Katakana ア (loanwords); clean open /a/ without diphthongs.',
  },
  {
    id: 'ko-han',
    language: 'ko',
    glyph: '한글',
    transliteration: 'han-geul',
    trapNote: 'Syllable blocks stack C+V+(C): ㅎ+ㅏ+ㄴ = 한, ㄱ+ㅡ+ㄹ = 글.',
  },
  {
    id: 'ar-ayn',
    language: 'ar',
    glyph: 'ع',
    transliteration: '‘ayn',
    trapNote: 'Voiced pharyngeal fricative from deep in the throat; changes word meaning completely from alif (أ).',
  },
  {
    id: 'hi-namaste',
    language: 'hi',
    glyph: 'नमस्ते',
    transliteration: 'na-mas-te',
    trapNote: 'Devanagari hangs from the top horizontal bar (shirorekha); स + त conjunct forms स्त.',
  },
];

/**
 * Compares a learner's measured pitch contour (Hz array) against a target normalized
 * tone contour (1..5 scale) using normalized shape correlation.
 */
export function scoreToneContourMatch(
  targetCurve: number[],
  measuredHz: number[]
): { accuracy: number; feedback: string } {
  const valid = measuredHz.filter((hz) => hz >= 70 && hz <= 450);
  if (valid.length < 2 || targetCurve.length < 2) {
    return {
      accuracy: 0,
      feedback: 'Hold the vowel slightly longer so pitch contour can be measured clearly.',
    };
  }

  const minHz = Math.min(...valid);
  const maxHz = Math.max(...valid);
  const hzSpan = maxHz - minHz;
  const targetMin = Math.min(...targetCurve);
  const targetSpan = Math.max(...targetCurve) - targetMin;

  // For flat tones (e.g. ngang / Mandarin Tone 1), reward low pitch variance
  if (targetSpan < 0.5) {
    const relVariance = hzSpan / Math.max(minHz, 1);
    const accuracy = Math.max(0, Math.min(100, Math.round(100 - relVariance * 180)));
    return {
      accuracy,
      feedback:
        accuracy >= 80
          ? 'Great steady pitch contour!'
          : 'Hold the pitch steadier without rising or falling.',
    };
  }

  // Resample measured Hz and project into the target tone's [targetMin, targetMax] range
  const safeHzSpan = Math.max(hzSpan, 12);
  let totalDiff = 0;
  for (let i = 0; i < targetCurve.length; i++) {
    const idx = Math.min(
      valid.length - 1,
      Math.round((i / (targetCurve.length - 1)) * (valid.length - 1))
    );
    const norm = targetMin + ((valid[idx] - minHz) / safeHzSpan) * targetSpan;
    totalDiff += Math.abs(norm - targetCurve[i]);
  }

  const avgDiff = totalDiff / targetCurve.length;
  const accuracy = Math.max(0, Math.min(100, Math.round(100 - (avgDiff / targetSpan) * 100)));
  const feedback =
    accuracy >= 80
      ? 'Great pitch contour match!'
      : 'Match the start-to-end pitch direction more distinctly.';

  return { accuracy, feedback };
}

/**
 * Estimates Goodness of Pronunciation (GOP) combining transcript word match,
 * final-consonant acoustic release, and optional pitch-contour stability.
 */
export function computePhonemeGopEstimate(params: {
  wordAccuracy: number; // 0..100
  finalConsonantDetected: boolean;
  toneContourAccuracy?: number; // 0..100
}): { gopScore: number; band: 'Native-Like' | 'Clear' | 'Needs Articulation' } {
  const consonantBonus = params.finalConsonantDetected ? 95 : 55;
  const toneComponent = params.toneContourAccuracy ?? params.wordAccuracy;
  const gopScore = Math.round(
    params.wordAccuracy * 0.55 + consonantBonus * 0.25 + toneComponent * 0.2
  );
  const band =
    gopScore >= 85 ? 'Native-Like' : gopScore >= 68 ? 'Clear' : 'Needs Articulation';
  return { gopScore, band };
}
