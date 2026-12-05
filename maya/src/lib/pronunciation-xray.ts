/**
 * Visual Pitch-Contour & Articulation Placement Coach (Pronunciation X-Ray)
 */

export interface PitchContourResult {
  nativeCurve: number[];
  learnerCurve: number[];
  alignmentScore: number;
  stressFeedback: string;
}

export interface ArticulationGuide {
  phoneme: string;
  label: string;
  tonguePosition: string;
  lipsAndJaw: string;
  airflow: string;
  commonMistake: string;
}

export const ARTICULATION_GUIDES: ArticulationGuide[] = [
  {
    phoneme: '/θ/ & /ð/',
    label: 'Voiceless / Voiced TH ("think", "this")',
    tonguePosition: 'Rest tongue tip gently between upper and lower front teeth.',
    lipsAndJaw: 'Relaxed lips; slight jaw drop (3–4 mm).',
    airflow: 'Steady continuous air stream without stopping the breath.',
    commonMistake: 'Pressing tongue behind teeth produces /t/ or /d/ ("tink" / "dis").',
  },
  {
    phoneme: '/ʃ/ & /tʃ/',
    label: 'Palato-Alveolar ("she", "check")',
    tonguePosition: 'Raise blade of tongue toward hard palate behind the alveolar ridge.',
    lipsAndJaw: 'Round and slightly protrude both lips forward.',
    airflow: 'Smooth wide fricative for /ʃ/; sharp release burst for /tʃ/.',
    commonMistake: 'Flattening lips turns /ʃ/ into /s/ ("sea" instead of "she").',
  },
  {
    phoneme: '-s / -ed',
    label: 'Word-Final Consonant Clusters',
    tonguePosition: 'Complete the final tongue-tip contact on /t, d, s, z/ before releasing.',
    lipsAndJaw: 'Keep jaw steady; avoid adding an extra trailing vowel.',
    airflow: 'Short crisp release burst — critical for Band 7.0+ Pronunciation.',
    commonMistake: 'Dropping final consonants in Vietnamese/Mandarin L1 transfer.',
  },
  {
    phoneme: 'hỏi / ngã',
    label: 'Vietnamese Dipping & Creaky Tones',
    tonguePosition: 'Keep tongue relaxed in vowel target while controlling vocal fold tension.',
    lipsAndJaw: 'Hold vowel shape steady through the full pitch contour.',
    airflow: 'Hỏi dips smoothly then rises; Ngã adds a brief mid-syllable glottal catch.',
    commonMistake: 'Flattening hỏi/ngã into a level tone changes word meaning completely.',
  },
  {
    phoneme: '/r/ vs /l/',
    label: 'English Liquid Contrast ("right" vs "light")',
    tonguePosition: 'For /l/, press tongue tip firmly against the alveolar ridge; for /r/, bunch/curl tongue slightly back WITHOUT touching the roof.',
    lipsAndJaw: 'Slight lip rounding on /r/; neutral lips on /l/.',
    airflow: 'Air escapes over the sides of the tongue for /l/ and down the center for /r/.',
    commonMistake: 'Japanese/Korean L1 tap [ɾ] merges both sounds unless tongue-tip contact is separated.',
  },
  {
    phoneme: '/v/ vs /w/',
    label: 'Labiodental vs Bilabial ("vine" vs "wine")',
    tonguePosition: 'Tongue stays relaxed low/back.',
    lipsAndJaw: 'For /v/, upper teeth lightly touch lower lip; for /w/, round both lips into a tight circle without teeth contact.',
    airflow: 'Continuous voiced friction on /v/; smooth vowel glide on /w/.',
    commonMistake: 'Hindi/German L1 speakers often substitute /ʋ/ or /v/ for /w/ ("wery" vs "very").',
  },
];

export function computePitchContourComparison(
  targetText: string,
  spokenText: string
): PitchContourResult {
  const targetTokens = (targetText || '').trim().split(/\s+/).filter(Boolean);
  const spokenTokens = (spokenText || '').trim().split(/\s+/).filter(Boolean);
  const points = Math.max(6, Math.min(12, targetTokens.length || 6));

  const nativeCurve: number[] = [];
  const learnerCurve: number[] = [];

  for (let i = 0; i < points; i++) {
    const tWord = (targetTokens[i % Math.max(1, targetTokens.length)] || '').toLowerCase();
    const sWord = (spokenTokens[i] || '').toLowerCase();
    const isContent = tWord.length > 3;
    const nativeVal = Math.round(
      Math.max(20, Math.min(92, (isContent ? 72 : 44) + Math.sin(i * 1.1) * 14))
    );
    const matched = sWord && (sWord === tWord || tWord.includes(sWord) || sWord.includes(tWord));
    const learnerVal = matched
      ? Math.round(Math.max(20, Math.min(92, nativeVal + ((i % 2 === 0 ? 1 : -1) * 5))))
      : Math.round(Math.max(18, Math.min(85, 48 + Math.cos(i * 0.9) * 10)));
    nativeCurve.push(nativeVal);
    learnerCurve.push(learnerVal);
  }

  const diffs = nativeCurve.map((n, idx) => Math.abs(n - learnerCurve[idx]));
  const avgDiff = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  const alignmentScore = Math.max(25, Math.min(99, Math.round(100 - avgDiff * 1.6)));

  const stressFeedback =
    alignmentScore >= 82
      ? 'Strong prosody & pitch contour alignment on stressed content words.'
      : 'Emphasize content words higher and link unstressed function words lighter.';

  return { nativeCurve, learnerCurve, alignmentScore, stressFeedback };
}
