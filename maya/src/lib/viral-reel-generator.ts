/**
 * 1-Click Viral Reel & TikTok Generator Engine (9:16 Vertical Video)
 * Transforms conversational wisdom, debate clashes, or scripts into
 * viral vertical video reels with kinetic karaoke typography, dynamic punch-in zooms,
 * and social-media-ready metadata.
 */

export interface ReelWordCue {
  word: string;
  startSec: number;
  endSec: number;
  highlightColor?: string;
  isPunchline?: boolean;
}

export interface ViralReelScript {
  id: string;
  title: string;
  durationSec: number;
  aspectRatio: '9:16' | '1:1' | '16:9';
  wordCues: ReelWordCue[];
  soundtrackMood: 'cyber_lofi' | 'epic_cinematic' | 'minimal_pulse' | 'none';
  cameraZoomStyle: 'punch_in_on_key' | 'smooth_dolly' | 'static_studio';
  captionsStyle: 'yellow_karaoke' | 'cyber_glow' | 'minimal_white';
}

/**
 * Parses conversational dialogue into word-by-word kinetic typography cues with estimated timestamps
 */
export function generateKineticWordCues(text: string, estimatedWpm = 145): ReelWordCue[] {
  const cleanWords = text.trim().split(/\s+/).filter(Boolean);
  const secondsPerWord = 60 / estimatedWpm;

  return cleanWords.map((word, idx) => {
    const isPunctuation = /[.!?]$/.test(word);
    const isPunchline =
      word.length > 7 ||
      /\b(never|always|everything|impossible|future|money|secret|transform)\b/i.test(word);

    const startSec = Math.round(idx * secondsPerWord * 100) / 100;
    const endSec = Math.round((idx + 1) * secondsPerWord * 100) / 100 + (isPunctuation ? 0.15 : 0);

    return {
      word,
      startSec,
      endSec,
      highlightColor: isPunchline ? '#ffd700' : '#ffffff',
      isPunchline,
    };
  });
}

/**
 * Creates a ready-to-render viral reel project from a dialogue snippet
 */
export function createViralReelProject(
  dialogueText: string,
  title = 'Viral Reel Clip',
  aspectRatio: '9:16' | '1:1' | '16:9' = '9:16'
): ViralReelScript {
  const cues = generateKineticWordCues(dialogueText);
  const durationSec = cues.length > 0 ? cues[cues.length - 1].endSec : 15;

  return {
    id: `reel-${Date.now()}`,
    title,
    durationSec: Math.ceil(durationSec),
    aspectRatio,
    wordCues: cues,
    soundtrackMood: 'cyber_lofi',
    cameraZoomStyle: 'punch_in_on_key',
    captionsStyle: 'yellow_karaoke',
  };
}
