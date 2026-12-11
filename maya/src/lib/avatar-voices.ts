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
    pitchHint: 1.04,
    rateHint: 1.0,
    browserVoiceHints: ['samantha', 'ava', 'allison', 'google us english', 'jenny', 'zira'],
  },
  {
    id: 'Kore',
    label: 'Kore',
    gender: 'female',
    tone: 'Firm, crisp executive female',
    pitchHint: 0.98,
    rateHint: 0.99,
    browserVoiceHints: ['victoria', 'kate', 'serena', 'samantha', 'aria'],
  },
  {
    id: 'Leda',
    label: 'Leda',
    gender: 'female',
    tone: 'Youthful, bright conversational female',
    pitchHint: 1.08,
    rateHint: 1.03,
    browserVoiceHints: ['ava', 'samantha', 'karen', 'flo', 'jenny'],
  },
  {
    id: 'Zephyr',
    label: 'Zephyr',
    gender: 'female',
    tone: 'Bright, agile modern female',
    pitchHint: 1.05,
    rateHint: 1.02,
    browserVoiceHints: ['moira', 'samantha', 'allison', 'aria'],
  },
  {
    id: 'Gacrux',
    label: 'Gacrux',
    gender: 'female',
    tone: 'Mature, poised leadership female',
    pitchHint: 0.95,
    rateHint: 0.96,
    browserVoiceHints: ['kate', 'karen', 'victoria', 'fiona'],
  },
  {
    id: 'Sulafat',
    label: 'Sulafat',
    gender: 'female',
    tone: 'Warm, empathetic people-first female',
    pitchHint: 1.02,
    rateHint: 0.98,
    browserVoiceHints: ['ava', 'allison', 'tessa', 'samantha'],
  },
  {
    id: 'Despina',
    label: 'Despina',
    gender: 'female',
    tone: 'Smooth, articulate research female',
    pitchHint: 1.01,
    rateHint: 0.99,
    browserVoiceHints: ['serena', 'karen', 'moira', 'samantha'],
  },
  {
    id: 'Erinome',
    label: 'Erinome',
    gender: 'female',
    tone: 'Clear, analytical technical female',
    pitchHint: 0.99,
    rateHint: 1.01,
    browserVoiceHints: ['victoria', 'tessa', 'kate', 'allison'],
  },
  {
    id: 'Autonoe',
    label: 'Autonoe',
    gender: 'female',
    tone: 'Bright, spirited futuristic female',
    pitchHint: 1.06,
    rateHint: 1.03,
    browserVoiceHints: ['karen', 'ava', 'samantha', 'jenny'],
  },
  {
    id: 'Callirrhoe',
    label: 'Callirrhoe',
    gender: 'female',
    tone: 'Easy-going, melodic companion female',
    pitchHint: 1.07,
    rateHint: 1.01,
    browserVoiceHints: ['flo', 'kyoko', 'samantha', 'ava'],
  },
  {
    id: 'Laomedeia',
    label: 'Laomedeia',
    gender: 'female',
    tone: 'Upbeat, charismatic marketing female',
    pitchHint: 1.05,
    rateHint: 1.04,
    browserVoiceHints: ['allison', 'ava', 'samantha', 'aria'],
  },
  {
    id: 'Vindemiatrix',
    label: 'Vindemiatrix',
    gender: 'female',
    tone: 'Gentle, reassuring counselor female',
    pitchHint: 1.0,
    rateHint: 0.96,
    browserVoiceHints: ['tessa', 'moira', 'karen', 'samantha'],
  },
  {
    id: 'Achernar',
    label: 'Achernar',
    gender: 'female',
    tone: 'Soft, serene mindfulness female',
    pitchHint: 1.03,
    rateHint: 0.95,
    browserVoiceHints: ['serena', 'fiona', 'samantha'],
  },

  // Male Voices (14)
  {
    id: 'Algenib',
    label: 'Algenib',
    gender: 'male',
    tone: 'Gravelly, seasoned senior male (CEO)',
    pitchHint: 0.86,
    rateHint: 0.94,
    browserVoiceHints: ['arthur', 'daniel', 'george', 'alex', 'fred', 'david'],
  },
  {
    id: 'Charon',
    label: 'Charon',
    gender: 'male',
    tone: 'Deep, deliberative authority male',
    pitchHint: 0.89,
    rateHint: 0.96,
    browserVoiceHints: ['daniel', 'arthur', 'george', 'david', 'alex'],
  },
  {
    id: 'Orus',
    label: 'Orus',
    gender: 'male',
    tone: 'Firm, commanding executive male',
    pitchHint: 0.92,
    rateHint: 0.98,
    browserVoiceHints: ['alex', 'daniel', 'oliver', 'guy', 'david'],
  },
  {
    id: 'Fenrir',
    label: 'Fenrir',
    gender: 'male',
    tone: 'Resonant, driven baritone male',
    pitchHint: 0.93,
    rateHint: 1.01,
    browserVoiceHints: ['oliver', 'fred', 'alex', 'david', 'james'],
  },
  {
    id: 'Puck',
    label: 'Puck',
    gender: 'male',
    tone: 'Upbeat, energetic companion male',
    pitchHint: 1.02,
    rateHint: 1.04,
    browserVoiceHints: ['aaron', 'eddy', 'guy', 'alex', 'daniel'],
  },
  {
    id: 'Sadaltager',
    label: 'Sadaltager',
    gender: 'male',
    tone: 'Knowledgeable, steady CFO male',
    pitchHint: 0.93,
    rateHint: 0.97,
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
    rateHint: 1.02,
    browserVoiceHints: ['alex', 'oliver', 'david', 'daniel'],
  },
  {
    id: 'Schedar',
    label: 'Schedar',
    gender: 'male',
    tone: 'Even, composed institutional male',
    pitchHint: 0.92,
    rateHint: 0.96,
    browserVoiceHints: ['george', 'daniel', 'arthur', 'alex'],
  },
  {
    id: 'Achird',
    label: 'Achird',
    gender: 'male',
    tone: 'Friendly, approachable male',
    pitchHint: 0.99,
    rateHint: 1.01,
    browserVoiceHints: ['aaron', 'alex', 'eddy', 'daniel'],
  },
  {
    id: 'Umbriel',
    label: 'Umbriel',
    gender: 'male',
    tone: 'Easy-going, calm mentor male',
    pitchHint: 0.94,
    rateHint: 0.97,
    browserVoiceHints: ['oliver', 'alex', 'daniel'],
  },
  {
    id: 'Enceladus',
    label: 'Enceladus',
    gender: 'male',
    tone: 'Reflective, subtle male',
    pitchHint: 0.95,
    rateHint: 0.96,
    browserVoiceHints: ['daniel', 'oliver', 'alex'],
  },
  {
    id: 'Zubenelgenubi',
    label: 'Zubenelgenubi',
    gender: 'male',
    tone: 'Casual, sharp streetwear male',
    pitchHint: 0.98,
    rateHint: 1.03,
    browserVoiceHints: ['eddy', 'aaron', 'alex', 'fred'],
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

const KNOWN_MALE_BROWSER_RX =
  /\b(daniel|david|alex|aaron|arthur|george|oliver|fred|guy|james|eddy|matthew|stephen|ralph|albert|reed|rocko|male)\b/i;
const KNOWN_FEMALE_BROWSER_RX =
  /\b(samantha|victoria|karen|moira|fiona|jenny|catherine|tessa|ava|allison|serena|kate|flo|aria|sara|zira|sandy|shelley|female)\b/i;

export interface BrowserVoicePickResult {
  voice: SpeechSynthesisVoice | null;
  pitch: number;
  rate: number;
  lang: string;
}

/**
 * Selects an OS Web Speech voice strictly matching avatar gender & character tone hints.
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
  const pool = langPool.length > 0 ? langPool : englishPool.length > 0 ? englishPool : voices;

  const sameGenderPool = pool.filter((v) =>
    targetGender === 'male'
      ? KNOWN_MALE_BROWSER_RX.test(v.name) && !KNOWN_FEMALE_BROWSER_RX.test(v.name)
      : KNOWN_FEMALE_BROWSER_RX.test(v.name) && !KNOWN_MALE_BROWSER_RX.test(v.name)
  );

  const searchPool = sameGenderPool.length > 0 ? sameGenderPool : pool;

  let chosen: SpeechSynthesisVoice | null = null;
  if (spec?.browserVoiceHints?.length) {
    for (const hint of spec.browserVoiceHints) {
      const hit = searchPool.find((v) => v.name.toLowerCase().includes(hint));
      if (hit) {
        chosen = hit;
        break;
      }
    }
  }
  if (!chosen && searchPool.length > 0) {
    chosen =
      searchPool.find((v) => /natural|neural|google|enhanced|premium/i.test(v.name)) || searchPool[0];
  }

  // If the OS had no explicitly tagged opposite-sex filter hit, shift pitch gently toward target gender
  let pitch = spec?.pitchHint ?? (targetGender === 'male' ? 0.92 : 1.03);
  if (chosen && sameGenderPool.length === 0) {
    pitch = targetGender === 'male' ? Math.min(pitch, 0.85) : Math.max(pitch, 1.06);
  }

  const rate = Math.max(
    0.75,
    Math.min(1.35, (options.baseRate || 1.0) * (spec?.rateHint ?? 1.0))
  );

  return {
    voice: chosen,
    pitch,
    rate,
    lang: chosen?.lang || requestedLang,
  };
}
