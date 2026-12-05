/**
 * Photo-to-Essay OCR + Animated Stroke-Order Guides for Non-Latin Scripts
 */

import { getAiResponse } from '@/app/actions';

export interface StrokeOrderGuide {
  char: string;
  lang: 'ja' | 'ko' | 'zh';
  reading: string;
  meaning: string;
  strokes: Array<{ path: string; stepLabel: string }>;
}

export const STROKE_ORDER_GUIDES: StrokeOrderGuide[] = [
  {
    char: '日',
    lang: 'ja',
    reading: 'nichi / hi',
    meaning: 'day, sun',
    strokes: [
      { path: 'M 25 20 L 25 80', stepLabel: '1. Left vertical down' },
      { path: 'M 25 20 L 75 20 L 75 80', stepLabel: '2. Top horizontal → right vertical' },
      { path: 'M 25 50 L 75 50', stepLabel: '3. Middle horizontal' },
      { path: 'M 25 80 L 75 80', stepLabel: '4. Close bottom horizontal' },
    ],
  },
  {
    char: '学',
    lang: 'zh',
    reading: 'xué',
    meaning: 'study, learn',
    strokes: [
      { path: 'M 30 16 L 35 28', stepLabel: '1. Left dot' },
      { path: 'M 50 14 L 52 28', stepLabel: '2. Center dot' },
      { path: 'M 70 16 L 64 28', stepLabel: '3. Right flick' },
      { path: 'M 20 34 L 80 34 L 76 46', stepLabel: '4–5. Roof cover' },
      { path: 'M 34 50 L 66 50 L 50 64 L 50 86', stepLabel: '6–7. Child hook' },
      { path: 'M 22 68 L 78 68', stepLabel: '8. Final horizontal cross' },
    ],
  },
  {
    char: '한',
    lang: 'ko',
    reading: 'han',
    meaning: 'Korean / one',
    strokes: [
      { path: 'M 25 22 L 25 28', stepLabel: '1. Top dot (ㅎ)' },
      { path: 'M 14 34 L 38 34', stepLabel: '2. Horizontal bar (ㅎ)' },
      { path: 'M 26 48 m -10 0 a 10 10 0 1 0 20 0 a 10 10 0 1 0 -20 0', stepLabel: '3. Circle (ㅎ)' },
      { path: 'M 52 18 L 52 60 M 52 38 L 66 38', stepLabel: '4–5. Vowel ㅏ' },
      { path: 'M 24 68 L 24 84 L 64 84', stepLabel: '6. Final ㄴ' },
    ],
  },
];

/**
 * Extracts handwritten IELTS essay text from an uploaded photo using multimodal AI vision,
 * falling back gracefully to a helpful prompt when offline.
 */
export async function extractEssayFromImageDataUrl(
  imageDataUrl: string
): Promise<{ text: string; mode: 'ai-ocr' | 'offline-fallback' }> {
  try {
    const reply = await getAiResponse(
      [],
      'Transcribe the handwritten essay in this image verbatim as clean paragraphs. Return ONLY the transcribed essay text.',
      'gemini-2.5-flash',
      undefined,
      undefined,
      undefined,
      undefined,
      imageDataUrl
    );
    if (reply && !reply.toLowerCase().includes('unable to reach')) {
      return { text: reply.trim(), mode: 'ai-ocr' };
    }
  } catch {
    // offline / static-export fallback
  }
  return {
    text: 'Although online AI OCR requires a live API connection, you can paste or type your handwritten draft here for instant 4-criteria Band scoring and PEEL structural analysis.',
    mode: 'offline-fallback',
  };
}
