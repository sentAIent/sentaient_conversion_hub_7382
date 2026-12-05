/**
 * Timed Shadowing Rhythm & WPM Pace Evaluator
 */

export interface ShadowingRhythmResult {
  spokenWpm: number;
  targetMinWpm: number;
  targetMaxWpm: number;
  paceBand: 'Too Slow' | 'Natural Band 7.0+' | 'Too Fast';
  feedback: string;
}

export function evaluateShadowingRhythm(params: {
  spokenTranscript: string;
  elapsedMs: number;
}): ShadowingRhythmResult {
  const words = (params.spokenTranscript || '').trim().split(/\s+/).filter(Boolean);
  const minutes = Math.max(params.elapsedMs / 60_000, 0.05);
  const spokenWpm = Math.round(words.length / minutes);
  const targetMinWpm = 125;
  const targetMaxWpm = 170;

  let paceBand: ShadowingRhythmResult['paceBand'] = 'Natural Band 7.0+';
  let feedback = 'Natural conversational rhythm and steady phrasing pace!';

  if (spokenWpm < targetMinWpm) {
    paceBand = 'Too Slow';
    feedback = `Current pace is ${spokenWpm} WPM. Link phrases smoothly without pausing after every word (target ${targetMinWpm}–${targetMaxWpm} WPM).`;
  } else if (spokenWpm > targetMaxWpm) {
    paceBand = 'Too Fast';
    feedback = `Current pace is ${spokenWpm} WPM. Slow slightly to articulate final consonants clearly.`;
  }

  return {
    spokenWpm,
    targetMinWpm,
    targetMaxWpm,
    paceBand,
    feedback,
  };
}
