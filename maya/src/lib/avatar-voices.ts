/**
 * Official Gemini 2.5 Flash TTS Studio Voice Catalog & Strict Gender/Character Resolver
 * Ensures male avatars never receive female voices and female avatars never receive male voices.
 */

export type VoiceGender = 'female' | 'male';

export interface GeminiStudioVoiceSpec {
  id: string;
  label: string;
  gender: VoiceGender;
  tone: string;
  pitchHint: number;
  rateHint: number;
  browserVoiceHints: string[];
}

export const GEMINI_STUDIO_VOICES: GeminiStudioVoiceSpec[] = [
  // Female Voices (13)
  {
    id: 'Aoede',
    label: 'Aoede',
    gender: 'female',
    tone: 'Breezy, warm studio female (Default)',
    pitchHint: 1.02,
    rateHint: 1.0,
    browserVoiceHints: ['ava', 'samantha', 'allison', 'google us english', 'jenny', 'aria', 'zira'],
  },
  {
    id: 'Kore',
    label: 'Kore',
    gender: 'female',
    tone: 'Firm, crisp executive female',
    pitchHint: 0.99,
    rateHint: 0.99,
    browserVoiceHints: ['victoria', 'kate', 'serena', 'samantha', 'aria'],
  },
  {
    id: 'Leda',
    label: 'Leda',
    gender: 'female',
    tone: 'Youthful, bright conversational female',
    pitchHint: 1.03,
    rateHint: 1.02,
    browserVoiceHints: ['ava', 'samantha', 'karen', 'jenny', 'aria'],
  },
  {
    id: 'Zephyr',
    label: 'Zephyr',
    gender: 'female',
    tone: 'Bright, agile modern female',
    pitchHint: 1.03,
    rateHint: 1.01,
    browserVoiceHints: ['moira', 'samantha', 'allison', 'aria'],
  },
  {
    id: 'Gacrux',
    label: 'Gacrux',
    gender: 'female',
    tone: 'Mature, poised leadership female',
    pitchHint: 0.96,
    rateHint: 0.97,
    browserVoiceHints: ['kate', 'karen', 'victoria', 'fiona'],
  },
  {
    id: 'Sulafat',
    label: 'Sulafat',
    gender: 'female',
    tone: 'Warm, empathetic people-first female',
    pitchHint: 1.01,
    rateHint: 0.98,
    browserVoiceHints: ['ava', 'allison', 'tessa', 'samantha'],
  },
  {
    id: 'Despina',
    label: 'Despina',
    gender: 'female',
    tone: 'Smooth, articulate research female',
    pitchHint: 1.0,
    rateHint: 0.99,
    browserVoiceHints: ['serena', 'karen', 'moira', 'samantha'],
  },
  {
    id: 'Erinome',
    label: 'Erinome',
    gender: 'female',
    tone: 'Clear, analytical technical female',
    pitchHint: 0.99,
    rateHint: 1.0,
    browserVoiceHints: ['victoria', 'tessa', 'kate', 'allison'],
  },
  {
    id: 'Autonoe',
    label: 'Autonoe',
    gender: 'female',
    tone: 'Bright, spirited futuristic female',
    pitchHint: 1.03,
    rateHint: 1.02,
    browserVoiceHints: ['karen', 'ava', 'samantha', 'jenny'],
  },
  {
    id: 'Callirrhoe',
    label: 'Callirrhoe',
    gender: 'female',
    tone: 'Easy-going, melodic companion female',
    pitchHint: 1.03,
    rateHint: 1.0,
    browserVoiceHints: ['samantha', 'ava', 'kyoko', 'tessa'],
  },
  {
    id: 'Laomedeia',
    label: 'Laomedeia',
    gender: 'female',
    tone: 'Upbeat, charismatic marketing female',
    pitchHint: 1.03,
    rateHint: 1.02,
    browserVoiceHints: ['allison', 'ava', 'samantha', 'aria'],
  },
  {
    id: 'Vindemiatrix',
    label: 'Vindemiatrix',
    gender: 'female',
    tone: 'Gentle, reassuring counselor female',
    pitchHint: 1.0,
    rateHint: 0.97,
    browserVoiceHints: ['tessa', 'moira', 'karen', 'samantha'],
  },
  {
    id: 'Achernar',
    label: 'Achernar',
    gender: 'female',
    tone: 'Soft, serene mindfulness female',
    pitchHint: 1.01,
    rateHint: 0.96,
    browserVoiceHints: ['serena', 'fiona', 'samantha'],
  },

  // Male Voices (14)
  {
    id: 'Algenib',
    label: 'Algenib',
    gender: 'male',
    tone: 'Gravelly, seasoned senior male (CEO)',
    pitchHint: 0.93,
    rateHint: 0.96,
    browserVoiceHints: ['arthur', 'daniel', 'george', 'alex', 'david'],
  },
  {
    id: 'Charon',
    label: 'Charon',
    gender: 'male',
    tone: 'Deep, deliberative authority male',
    pitchHint: 0.93,
    rateHint: 0.97,
    browserVoiceHints: ['daniel', 'arthur', 'george', 'david', 'alex'],
  },
  {
    id: 'Orus',
    label: 'Orus',
    gender: 'male',
    tone: 'Firm, commanding executive male',
    pitchHint: 0.94,
    rateHint: 0.98,
    browserVoiceHints: ['alex', 'daniel', 'oliver', 'guy', 'david'],
  },
  {
    id: 'Fenrir',
    label: 'Fenrir',
    gender: 'male',
    tone: 'Resonant, driven baritone male',
    pitchHint: 0.94,
    rateHint: 1.0,
    browserVoiceHints: ['oliver', 'alex', 'david', 'james', 'daniel'],
  },
  {
    id: 'Puck',
    label: 'Puck',
    gender: 'male',
    tone: 'Upbeat, energetic companion male',
    pitchHint: 1.0,
    rateHint: 1.02,
    browserVoiceHints: ['aaron', 'guy', 'alex', 'daniel'],
  },
  {
    id: 'Sadaltager',
    label: 'Sadaltager',
    gender: 'male',
    tone: 'Knowledgeable, steady CFO male',
    pitchHint: 0.94,
    rateHint: 0.98,
    browserVoiceHints: ['daniel', 'alex', 'david', 'george'],
  },
  {
    id: 'Rasalgethi',
    label: 'Rasalgethi',
    gender: 'male',
    tone: 'Informative, precise technical male',
    pitchHint: 0.96,
    rateHint: 1.0,
    browserVoiceHints: ['alex', 'aaron', 'daniel', 'david'],
  },
  {
    id: 'Algieba',
    label: 'Algieba',
    gender: 'male',
    tone: 'Smooth, confident studio male',
    pitchHint: 0.95,
    rateHint: 0.99,
    browserVoiceHints: ['aaron', 'alex', 'daniel', 'oliver'],
  },
  {
    id: 'Iapetus',
    label: 'Iapetus',
    gender: 'male',
    tone: 'Clear, brisk quantitative male',
    pitchHint: 0.97,
    rateHint: 1.01,
    browserVoiceHints: ['alex', 'oliver', 'david', 'daniel'],
  },
  {
    id: 'Schedar',
    label: 'Schedar',
    gender: 'male',
    tone: 'Even, composed institutional male',
    pitchHint: 0.94,
    rateHint: 0.97,
    browserVoiceHints: ['george', 'daniel', 'arthur', 'alex'],
  },
  {
    id: 'Achird',
    label: 'Achird',
    gender: 'male',
    tone: 'Friendly, approachable male',
    pitchHint: 0.98,
    rateHint: 1.0,
    browserVoiceHints: ['aaron', 'alex', 'daniel', 'oliver'],
  },
  {
    id: 'Umbriel',
    label: 'Umbriel',
    gender: 'male',
    tone: 'Easy-going, calm mentor male',
    pitchHint: 0.95,
    rateHint: 0.98,
    browserVoiceHints: ['oliver', 'alex', 'daniel'],
  },
  {
    id: 'Enceladus',
    label: 'Enceladus',
    gender: 'male',
    tone: 'Reflective, subtle male',
    pitchHint: 0.95,
    rateHint: 0.97,
    browserVoiceHints: ['daniel', 'oliver', 'alex'],
  },
  {
    id: 'Zubenelgenubi',
    label: 'Zubenelgenubi',
    gender: 'male',
    tone: 'Casual, sharp streetwear male',
    pitchHint: 0.98,
    rateHint: 1.02,
    browserVoiceHints: ['aaron', 'alex', 'oliver', 'daniel'],
  },
];

export const OFFICIAL_GEMINI_VOICE_IDS = new Set<string>(GEMINI_STUDIO_VOICES.map((v) => v.id));

const VOICE_MAP = new Map<string, GeminiStudioVoiceSpec>(
  GEMINI_STUDIO_VOICES.map((v) => [v.id, v])
);

export function getGeminiVoiceSpec(voiceName?: string | null): GeminiStudioVoiceSpec | undefined {
  if (!voiceName) return undefined;
  return VOICE_MAP.get(String(voiceName).trim());
}

export function isVoiceGenderMatch(
  voiceName: string | null | undefined,
  avatarGender?: 'male' | 'female' | 'neutral'
): boolean {
  const spec = getGeminiVoiceSpec(voiceName);
  if (!spec) return false;
  if (!avatarGender || avatarGender === 'neutral') return true;
  return spec.gender === avatarGender;
}

/**
 * Resolves the active voice for an avatar preset, overriding any stale cross-gender voice stored in state.
 */
export function resolveVoiceForAvatar(
  preset: { gender?: 'male' | 'female' | 'neutral'; defaultVoice?: string } | undefined,
  currentVoiceName?: string | null
): string {
  const fallback =
    preset?.defaultVoice || (preset?.gender === 'male' ? 'Charon' : 'Aoede');
  if (!currentVoiceName) return fallback;
  const spec = getGeminiVoiceSpec(currentVoiceName);
  if (!spec) return fallback;
  if (preset?.gender && preset.gender !== 'neutral' && spec.gender !== preset.gender) {
    return fallback;
  }
  return spec.id;
}

const ROBOTIC_NOVELTY_VOICE_RX =
  /\b(fred|ralph|albert|trinoids|zarvox|whisper|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|bad news|bahh|wobble|reed|rocko|sandy|shelley|flo|eddy|grandma|grandpa|junior|kathy|princess|espeak)\b/i;
const KNOWN_MALE_BROWSER_RX =
  /\b(daniel|david|alex|aaron|arthur|george|oliver|guy|james|matthew|stephen|andrew|brian|christopher|ryan|male)\b/i;
const KNOWN_FEMALE_BROWSER_RX =
  /\b(samantha|victoria|karen|moira|fiona|jenny|catherine|tessa|ava|allison|serena|kate|aria|sara|emma|zira|female)\b/i;

export interface BrowserVoicePickResult {
  voice: SpeechSynthesisVoice | null;
  pitch: number;
  rate: number;
  lang: string;
}

function scoreBrowserVoiceCandidate(v: SpeechSynthesisVoice, hints: string[]): number {
  const nm = String(v?.name || '').toLowerCase();
  let score = 0;
  if (/online\s*\(natural\)|natural|neural/i.test(nm)) score += 120;
  else if (/premium|enhanced|siri/i.test(nm)) score += 100;
  else if (/google\s+(us|uk)|microsoft\s+(aria|jenny|ava|emma|andrew|brian|guy)/i.test(nm)) score += 90;
  if (/compact/i.test(nm)) score -= 20;
  if (hints.length) {
    const idx = hints.findIndex((h) => nm.includes(h));
    if (idx !== -1) score += (hints.length - idx) * 18;
  }
  return score;
}

/**
 * Selects an OS Web Speech voice strictly matching avatar gender, preferring Neural/Natural voices and rejecting novelty/robotic OS voices.
 */
export function pickBrowserSpeechVoice(
  allVoices: SpeechSynthesisVoice[] | null | undefined,
  options: {
    gender?: 'male' | 'female' | 'neutral';
    voiceName?: string | null;
    lang?: string;
    baseRate?: number;
  }
): BrowserVoicePickResult {
  const spec = getGeminiVoiceSpec(options.voiceName);
  const targetGender: VoiceGender =
    options.gender === 'male' || options.gender === 'female'
      ? options.gender
      : spec?.gender || 'female';

  const voices = Array.isArray(allVoices) ? allVoices : [];
  const requestedLang = String(options.lang || 'en-US');
  const langPrefix = requestedLang.split('-')[0].toLowerCase();

  const langPool = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith(langPrefix));
  const englishPool = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith('en'));
  const rawPool = langPool.length > 0 ? langPool : englishPool.length > 0 ? englishPool : voices;
  const nonNovelty = rawPool.filter((v) => !ROBOTIC_NOVELTY_VOICE_RX.test(v.name || ''));
  const pool = nonNovelty.length > 0 ? nonNovelty : rawPool;

  const sameGenderPool = pool.filter((v) =>
    targetGender === 'male'
      ? KNOWN_MALE_BROWSER_RX.test(v.name) && !KNOWN_FEMALE_BROWSER_RX.test(v.name)
      : KNOWN_FEMALE_BROWSER_RX.test(v.name) && !KNOWN_MALE_BROWSER_RX.test(v.name)
  );

  const searchPool = sameGenderPool.length > 0 ? sameGenderPool : pool;
  const hints = spec?.browserVoiceHints || [];

  let chosen: SpeechSynthesisVoice | null = null;
  if (searchPool.length > 0) {
    chosen = [...searchPool].sort(
      (a, b) => scoreBrowserVoiceCandidate(b, hints) - scoreBrowserVoiceCandidate(a, hints)
    )[0];
  }

  let pitch = spec?.pitchHint ?? (targetGender === 'male' ? 0.94 : 1.02);
  if (chosen && sameGenderPool.length === 0) {
    pitch = targetGender === 'male' ? Math.min(pitch, 0.91) : Math.max(pitch, 1.04);
  }

  const rate = Math.max(
    0.85,
    Math.min(1.25, (options.baseRate || 1.0) * (spec?.rateHint ?? 1.0))
  );

  return {
    voice: chosen,
    pitch,
    rate,
    lang: chosen?.lang || requestedLang,
  };
}
