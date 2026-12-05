/**
 * Enterprise Translation Memory (TM) & Tenant Glossary Store
 * Ensures consistent, approved translations for proprietary terms and recurring phrases.
 */

export interface TranslationMemoryEntry {
  id: string;
  tenantId: string;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  approved: boolean;
  updatedAt: string;
}

const TM_PREFIX = 'maya_tm_v1_';
const GLOSSARY_PREFIX = 'maya_glossary_v1_';
const tmFallback = new Map<string, TranslationMemoryEntry[]>();
const glossaryFallback = new Map<string, Record<string, string>>();

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function loadTranslationMemory(tenantId = 'default'): TranslationMemoryEntry[] {
  const key = `${TM_PREFIX}${tenantId}`;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {}
  }
  return [...(tmFallback.get(key) || [])];
}

export function clearTranslationMemory(tenantId = 'default'): void {
  const key = `${TM_PREFIX}${tenantId}`;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(key);
    } catch {}
  }
  tmFallback.delete(key);
}

export function saveTranslationMemory(params: {
  tenantId?: string;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  approved?: boolean;
}): TranslationMemoryEntry {
  const tenantId = params.tenantId || 'default';
  const key = `${TM_PREFIX}${tenantId}`;
  const existing = loadTranslationMemory(tenantId);
  const norm = normalize(params.sourceText);

  const entry: TranslationMemoryEntry = {
    id: `tm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    tenantId,
    sourceLang: params.sourceLang,
    targetLang: params.targetLang,
    sourceText: params.sourceText.trim(),
    translatedText: params.translatedText.trim(),
    approved: params.approved ?? true,
    updatedAt: new Date().toISOString(),
  };

  const filtered = existing.filter(
    (e) =>
      !(
        e.sourceLang === params.sourceLang &&
        e.targetLang === params.targetLang &&
        normalize(e.sourceText) === norm
      )
  );
  const next = [entry, ...filtered].slice(0, 500);

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
      return entry;
    } catch {}
  }
  tmFallback.set(key, next);
  return entry;
}

export function lookupTranslationMemory(
  sourceText: string,
  sourceLang: string,
  targetLang: string,
  tenantId = 'default'
): TranslationMemoryEntry | null {
  const norm = normalize(sourceText);
  return (
    loadTranslationMemory(tenantId).find(
      (e) =>
        e.approved &&
        e.sourceLang === sourceLang &&
        e.targetLang === targetLang &&
        normalize(e.sourceText) === norm
    ) || null
  );
}

export function upsertTenantGlossary(
  tenantId = 'default',
  terms: Record<string, string>
): Record<string, string> {
  const key = `${GLOSSARY_PREFIX}${tenantId}`;
  const merged = { ...getTenantGlossary(tenantId), ...terms };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(merged));
      return merged;
    } catch {}
  }
  glossaryFallback.set(key, merged);
  return merged;
}

export function getTenantGlossary(tenantId = 'default'): Record<string, string> {
  const key = `${GLOSSARY_PREFIX}${tenantId}`;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {}
  }
  return { ...(glossaryFallback.get(key) || {}) };
}
