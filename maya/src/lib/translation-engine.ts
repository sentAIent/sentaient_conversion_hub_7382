/**
 * High-Precision Translation & Automatic Direct Messaging (DM) Translation Engine
 * Supports bidirectional translation and automatic per-user DM localization across
 * en, vi, zh, es, it, de, ru, fr, ja, pt, ar, ko, hi.
 */

export type TranslationRegister = 'casual' | 'formal' | 'business';
import { getTenantGlossary, lookupTranslationMemory } from './translation-memory';
import { translateOfflineFallback } from './offline-edge-translator';

export interface TranslationResult {
  translatedText: string;
  originalText: string;
  sourceLang: string;
  targetLang: string;
  register: TranslationRegister;
  skipped?: boolean;
  cached?: boolean;
  literalNotes?: string;
  confidence: number;
}

export interface DirectMessageInput {
  messageId: string;
  senderId: string;
  senderLang?: string;
  recipientLang: string;
  text: string;
  register?: TranslationRegister;
  glossary?: Record<string, string>;
}

const dmTranslationCache = new Map<string, TranslationResult>();

const VIETNAMESE_CHARS_RE = /[ăâđêôơưĂÂĐÊÔƠƯảãạắằẳẵặấầẩẫậẻẽẹếềểễệỉĩịỏõọốồổỗộớờởỡợủũụứừửữựỷỹỵ]/;
const CYRILLIC_RE = /[\u0400-\u04FF]/;
const KANA_RE = /[\u3040-\u30FF]/;
const CJK_RE = /[\u4E00-\u9FFF]/;
const HANGUL_RE = /[\uAC00-\uD7AF]/;
const ARABIC_RE = /[\u0600-\u06FF]/;
const DEVANAGARI_RE = /[\u0900-\u097F]/;

/**
 * Detects language code from Unicode script, diacritics, and function-word markers.
 */
export function detectMessageLanguage(text: string): string {
  const value = (text || '').trim();
  if (!value) return 'en';

  if (KANA_RE.test(value)) return 'ja';
  if (CJK_RE.test(value)) return 'zh';
  if (CYRILLIC_RE.test(value)) return 'ru';
  if (HANGUL_RE.test(value)) return 'ko';
  if (ARABIC_RE.test(value)) return 'ar';
  if (DEVANAGARI_RE.test(value)) return 'hi';
  if (VIETNAMESE_CHARS_RE.test(value)) return 'vi';

  const lower = ` ${value.toLowerCase()} `;
  if (/[¿¡ñ]|\b(hola|gracias|buenos|estoy|por favor|cómo|trabajas)\b/.test(lower)) return 'es';
  if (/[äöüß]|\b(danke|bitte|morgen|ich|wir|nicht|und|auch)\b/.test(lower)) return 'de';
  if (/\b(ciao|grazie|buongiorno|posso|per favore|sono|questa)\b/.test(lower)) return 'it';
  if (/\b(bonjour|merci|avec|vous|pourquoi|s'il vous plaît)\b/.test(lower)) return 'fr';

  return 'en';
}

export function clearTranslationCache(): void {
  dmTranslationCache.clear();
}

function applyGlossary(text: string, glossary?: Record<string, string>): string {
  if (!glossary) return text;
  let output = text;
  for (const [term, replacement] of Object.entries(glossary)) {
    if (term && replacement) {
      output = output.replace(new RegExp(`\\b${term}\\b`, 'gi'), replacement);
    }
  }
  return output;
}

/**
 * Translates a single direct message for the recipient's preferred language,
 * caching results per (messageId, recipientLang, register) and skipping when identical.
 */
export async function translateDirectMessage(
  input: DirectMessageInput
): Promise<TranslationResult> {
  const register: TranslationRegister = input.register || 'casual';
  const sourceLang =
    input.senderLang && input.senderLang !== 'auto'
      ? input.senderLang.split('-')[0].toLowerCase()
      : detectMessageLanguage(input.text);
  const targetLang = (input.recipientLang || 'en').split('-')[0].toLowerCase();

  if (!input.text.trim() || sourceLang === targetLang) {
    return {
      translatedText: input.text,
      originalText: input.text,
      sourceLang,
      targetLang,
      register,
      skipped: true,
      confidence: 1,
    };
  }

  const cacheKey = `${input.messageId}:${targetLang}:${register}`;
  const existing = dmTranslationCache.get(cacheKey);
  if (existing) {
    return { ...existing, cached: true };
  }

  const tmHit = lookupTranslationMemory(input.text, sourceLang, targetLang);
  const mergedGlossary = { ...getTenantGlossary(), ...(input.glossary || {}) };
  if (tmHit) {
    const tmResult: TranslationResult = {
      translatedText: applyGlossary(tmHit.translatedText, mergedGlossary),
      originalText: input.text,
      sourceLang,
      targetLang,
      register,
      cached: true,
      literalNotes: 'Matched approved Enterprise Translation Memory.',
      confidence: 1,
    };
    dmTranslationCache.set(cacheKey, tmResult);
    return tmResult;
  }

  try {
    const base = typeof window !== 'undefined' ? process.env.NEXT_PUBLIC_API_URL || '' : '';
    const res = await fetch(`${base}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: input.text,
        sourceLang,
        targetLang,
        register,
        glossary: mergedGlossary,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const result: TranslationResult = {
        translatedText: applyGlossary(String(data.translatedText || input.text), input.glossary),
        originalText: input.text,
        sourceLang: String(data.detectedSourceLang || sourceLang),
        targetLang,
        register,
        literalNotes: data.literalNotes,
        confidence: typeof data.confidence === 'number' ? data.confidence : 0.94,
      };
      dmTranslationCache.set(cacheKey, result);
      return result;
    }
  } catch {
    // Graceful fallback when running purely static/offline
  }

  const offline = translateOfflineFallback(
    applyGlossary(input.text, mergedGlossary),
    sourceLang,
    targetLang
  );
  const fallback: TranslationResult = {
    translatedText: offline.translatedText,
    originalText: input.text,
    sourceLang,
    targetLang,
    register,
    literalNotes: offline.matchedPhrasebook
      ? 'Matched offline bilingual phrasebook.'
      : 'Offline fallback translation (connect API server for full neural translation).',
    confidence: offline.matchedPhrasebook ? 0.85 : 0.4,
  };
  return fallback;
}

/**
 * Automatically translates an entire direct-message thread into the viewer's language.
 */
export async function translateDmThread(
  messages: Array<Omit<DirectMessageInput, 'recipientLang'>>,
  viewerLang: string,
  register: TranslationRegister = 'casual'
): Promise<Array<Omit<DirectMessageInput, 'recipientLang'> & { translation: TranslationResult }>> {
  return Promise.all(
    messages.map(async (msg) => ({
      ...msg,
      translation: await translateDirectMessage({
        ...msg,
        recipientLang: viewerLang,
        register,
      }),
    }))
  );
}
