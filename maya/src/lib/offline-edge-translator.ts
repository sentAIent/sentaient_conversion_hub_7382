/**
 * Offline Edge Translation Fallback & Optional Local Transformers Pipeline
 * Provides zero-internet bilingual phrase lookups + lazy @xenova/transformers hook.
 */

const OFFLINE_PHRASEBOOK: Record<string, Record<string, string>> = {
  'en->vi': {
    hello: 'Xin chào',
    'thank you': 'Cảm ơn bạn',
    'how are you?': 'Bạn có khỏe không?',
    'could you share the update before friday?':
      'Bạn có thể gửi bản cập nhật trước thứ Sáu được không?',
  },
  'vi->en': {
    'xin chào': 'Hello',
    'cảm ơn': 'Thank you',
    'bạn có khỏe không?': 'How are you?',
  },
  'en->es': {
    hello: 'Hola',
    'thank you': 'Gracias',
  },
};

export function translateOfflineFallback(
  text: string,
  sourceLang: string,
  targetLang: string
): { translatedText: string; matchedPhrasebook: boolean } {
  const key = `${sourceLang}->${targetLang}`;
  const norm = (text || '').trim().toLowerCase();
  const hit = OFFLINE_PHRASEBOOK[key]?.[norm];
  if (hit) {
    return { translatedText: hit, matchedPhrasebook: true };
  }
  return {
    translatedText: `[${targetLang.toUpperCase()} Offline] ${text}`,
    matchedPhrasebook: false,
  };
}

export async function getOfflineEdgeCapabilities(): Promise<{
  webGpuAvailable: boolean;
  transformersReady: boolean;
}> {
  const webGpuAvailable =
    typeof navigator !== 'undefined' && 'gpu' in navigator;
  let transformersReady = false;
  try {
    const mod = await import('@xenova/transformers');
    transformersReady = Boolean(mod?.pipeline);
  } catch {
    transformersReady = false;
  }
  return { webGpuAvailable, transformersReady };
}
