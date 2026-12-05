/**
 * Vocal Coach & Filler-Word Telemetry Engine
 * Real-time speech analysis tracking words-per-minute (WPM), filler words,
 * monotone vs dynamic inflection, and cadence stability.
 */

export interface FillerOccurrence {
  word: string;
  count: number;
  positions: number[]; // indices in words array
}

export interface VocalTelemetry {
  wpm: number;
  totalWords: number;
  durationSeconds: number;
  fillerWordCount: number;
  fillerPercentage: number;
  topFillers: FillerOccurrence[];
  paceStatus: 'slow' | 'ideal' | 'fast';
  toneDynamicScore: number; // 0 - 100
  overallClarityScore: number; // 0 - 100
  coachingFeedback: string;
}

const COMMON_FILLER_WORDS = new Set([
  'um',
  'uh',
  'er',
  'ah',
  'like',
  'basically',
  'actually',
  'literally',
  'honestly',
  'so',
  'right',
  'you know',
  'sort of',
  'kind of',
]);

/**
 * Analyzes speech transcript and duration to produce comprehensive vocal metrics
 */
export function analyzeSpeechTelemetry(
  transcript: string,
  durationSeconds: number,
  audioRmsValues: number[] = []
): VocalTelemetry {
  const safeDuration = Math.max(1, durationSeconds);
  const clean = transcript.toLowerCase().replace(/[^a-z0-9'\s]/g, ' ');
  const words = clean.split(/\s+/).filter(Boolean);
  const totalWords = words.length;

  // Words Per Minute
  const wpm = Math.round((totalWords / safeDuration) * 60);

  // Filler words counting
  const fillerMap = new Map<string, number>();
  const positionsMap = new Map<string, number[]>();
  let fillerCount = 0;

  for (let i = 0; i < words.length; i++) {
    const single = words[i];
    const twoWord = i < words.length - 1 ? `${words[i]} ${words[i + 1]}` : '';

    if (COMMON_FILLER_WORDS.has(twoWord)) {
      fillerMap.set(twoWord, (fillerMap.get(twoWord) || 0) + 1);
      const arr = positionsMap.get(twoWord) || [];
      arr.push(i);
      positionsMap.set(twoWord, arr);
      fillerCount++;
      i++; // skip next word
      continue;
    }

    if (COMMON_FILLER_WORDS.has(single)) {
      fillerMap.set(single, (fillerMap.get(single) || 0) + 1);
      const arr = positionsMap.get(single) || [];
      arr.push(i);
      positionsMap.set(single, arr);
      fillerCount++;
    }
  }

  const topFillers: FillerOccurrence[] = Array.from(fillerMap.entries())
    .map(([word, count]) => ({ word, count, positions: positionsMap.get(word) || [] }))
    .sort((a, b) => b.count - a.count);

  const fillerPercentage = totalWords > 0 ? Math.round((fillerCount / totalWords) * 100) : 0;

  // Pace status
  let paceStatus: 'slow' | 'ideal' | 'fast' = 'ideal';
  if (wpm < 115) paceStatus = 'slow';
  else if (wpm > 170) paceStatus = 'fast';

  // Tone dynamic score from RMS variation if available
  let toneDynamicScore = 75;
  if (audioRmsValues.length > 5) {
    const avg = audioRmsValues.reduce((a, b) => a + b, 0) / audioRmsValues.length;
    const variance =
      audioRmsValues.reduce((acc, v) => acc + Math.pow(v - avg, 2), 0) / audioRmsValues.length;
    const stdDev = Math.sqrt(variance);
    // Dynamic score scaled from stdDev
    toneDynamicScore = Math.min(100, Math.max(30, Math.round(stdDev * 350 + 50)));
  }

  // Overall Clarity Score (0 - 100)
  const pacePenalty = paceStatus === 'ideal' ? 0 : Math.min(25, Math.abs(wpm - 140) * 0.4);
  const fillerPenalty = Math.min(40, fillerPercentage * 4);
  const overallClarityScore = Math.max(10, Math.round(100 - pacePenalty - fillerPenalty));

  // Actionable coaching feedback
  let coachingFeedback = 'Excellent pacing and crisp vocal projection!';
  if (fillerPercentage > 12) {
    coachingFeedback = `High filler density (${fillerPercentage}%). Replace "${topFillers[0]?.word || 'fillers'}" with intentional silent pauses.`;
  } else if (paceStatus === 'fast') {
    coachingFeedback = `Pace is rapid (${wpm} WPM). Decelerate slightly on key insights so your audience absorbs the punchline.`;
  } else if (paceStatus === 'slow' && totalWords > 10) {
    coachingFeedback = `Pace is measured (${wpm} WPM). Inject energetic rhythm to keep stakeholder engagement high.`;
  } else if (toneDynamicScore < 55) {
    coachingFeedback = 'Pitch variation is relatively flat. Use vocal inflection to emphasize critical metrics.';
  }

  return {
    wpm,
    totalWords,
    durationSeconds: Math.round(safeDuration),
    fillerWordCount: fillerCount,
    fillerPercentage,
    topFillers,
    paceStatus,
    toneDynamicScore,
    overallClarityScore,
    coachingFeedback,
  };
}
