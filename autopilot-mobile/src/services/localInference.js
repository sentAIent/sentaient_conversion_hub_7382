/**
 * On-Device Local Inference Fallback Engine
 * Provides offline headline scoring and hook optimization when disconnected.
 */

export class LocalInference {
  scoreHookLocally(headline) {
    if (!headline || typeof headline !== 'string') return 0;
    let score = 50;

    const powerWords = ['autonomous', 'secret', 'growth', 'scale', 'proven', 'system', 'revenue'];
    const words = headline.toLowerCase().split(/\s+/);

    for (const w of words) {
      if (powerWords.includes(w)) score += 8;
    }

    if (words.length >= 6 && words.length <= 12) score += 10;
    if (headline.includes('?')) score += 5;

    return Math.min(100, score);
  }
}

export const localInference = new LocalInference();
