/**
 * Word & Critical-Phoneme Alignment Engine for Letter-by-Letter Pronunciation Highlighting
 */

import { tokenizeForPronunciation } from './language-immersion';

export type PhonemeMatchStatus = 'matched' | 'missing_ending' | 'missed';

export interface AlignedWordToken {
  word: string;
  status: PhonemeMatchStatus;
  phonemeHint?: string;
}

export interface PhonemeAlignmentResult {
  tokens: AlignedWordToken[];
  overallScore: number;
  criticalPhonemesMissed: string[];
}

function detectCriticalEnding(word: string): string | undefined {
  const lower = word.toLowerCase();
  if (lower.includes('th')) return '/θ, ð/ (th)';
  if (lower.includes('sh')) return '/ʃ/ (sh)';
  if (lower.endsWith('ed')) return '-ed (/t, d/)';
  if (lower.endsWith('s') && lower.length > 2) return '-s (/s, z/)';
  if (lower.endsWith('t') || lower.endsWith('d') || lower.endsWith('k')) {
    return `final /${lower.slice(-1)}/`;
  }
  return undefined;
}

/**
 * Aligns target words with the learner's transcript and acoustic final-consonant release
 * to produce per-word matched / missing_ending / missed diagnostics.
 */
export function alignPhonemeTokens(
  targetPhrase: string,
  userTranscript: string,
  finalConsonantDetected = true
): PhonemeAlignmentResult {
  const targetTokens = tokenizeForPronunciation(targetPhrase);
  const userSet = new Set(tokenizeForPronunciation(userTranscript));
  const criticalPhonemesMissed: string[] = [];
  let points = 0;

  const tokens: AlignedWordToken[] = targetTokens.map((word) => {
    const stem = word.replace(/(ed|s)$/, '');
    const hint = detectCriticalEnding(word);

    if (userSet.has(word)) {
      if (!finalConsonantDetected && hint && (word.endsWith('s') || word.endsWith('ed'))) {
        criticalPhonemesMissed.push(hint);
        points += 0.65;
        return { word, status: 'missing_ending', phonemeHint: hint };
      }
      points += 1;
      return { word, status: 'matched' };
    }

    if (stem.length >= 3 && userSet.has(stem)) {
      const endingHint = hint || 'word ending';
      criticalPhonemesMissed.push(endingHint);
      points += 0.5;
      return { word, status: 'missing_ending', phonemeHint: endingHint };
    }

    if (hint) criticalPhonemesMissed.push(hint);
    return { word, status: 'missed', phonemeHint: hint };
  });

  const overallScore =
    targetTokens.length > 0 ? Math.round((points / targetTokens.length) * 100) : 0;

  return {
    tokens,
    overallScore,
    criticalPhonemesMissed: Array.from(new Set(criticalPhonemesMissed)),
  };
}
