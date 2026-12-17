export interface PronunciationRuleInput {
  term: string;
  spoken: string;
  enabled?: boolean;
}

export interface KnowledgeBasePronunciationEntry {
  content?: string;
  enabled?: boolean;
}

export const DEFAULT_PRONUNCIATION_RULES: PronunciationRuleInput[] = [
  { term: 'sentAIent.com', spoken: 'sentient dot com', enabled: true },
  { term: 'sentAIent.ai', spoken: 'sentient dot A I', enabled: true },
  { term: 'sent-AI-ent', spoken: 'sentient', enabled: true },
  { term: 'sent AI ent', spoken: 'sentient', enabled: true },
  { term: 'sentAIent', spoken: 'sentient', enabled: true },
  { term: 'Contango', spoken: 'con-tang-go', enabled: true },
  { term: 'MindWave', spoken: 'Mind Wave', enabled: true },
  { term: 'FantasyQuant', spoken: 'Fantasy Quant', enabled: true },
  { term: 'LegalEagle', spoken: 'Legal Eagle', enabled: true },
  { term: 'LightSpeed', spoken: 'Light Speed', enabled: true },
  { term: 'GAAP', spoken: 'gap', enabled: true },
  { term: 'SPHINX', spoken: 'Sphinx', enabled: true },
  { term: 'OSINT', spoken: 'oh-sint', enabled: true },
  { term: 'SIGINT', spoken: 'sig-int', enabled: true },
  { term: 'FIRMS', spoken: 'firms', enabled: true },
  { term: 'ADS-B', spoken: 'A D S B', enabled: true },
  { term: 'CAPEX', spoken: 'cap-ex', enabled: true },
  { term: 'EBITDA', spoken: 'ee-bit-dah', enabled: true },
  { term: 'SOC2', spoken: 'sock two', enabled: true },
  { term: 'HIPAA', spoken: 'hip-ah', enabled: true },
  { term: 'HIIT', spoken: 'hit', enabled: true },
  { term: 'VIX', spoken: 'vicks', enabled: true },
  { term: 'SaaS', spoken: 'sass', enabled: true },
];

const PRONUNCIATION_STORAGE_KEY = 'sentaient_maya_pronunciations_v1';
const KB_STORAGE_KEY = 'sentaient_maya_kb_v1';

function escapeRegExp(str: string): string {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractPronunciationsFromKnowledgeBase(
  kbEntries?: KnowledgeBasePronunciationEntry[] | null
): PronunciationRuleInput[] {
  if (!Array.isArray(kbEntries)) return [];
  const extracted: PronunciationRuleInput[] = [];
  const seen = new Set<string>();

  const addRule = (rawTerm?: string, rawSpoken?: string) => {
    const term = String(rawTerm || '').trim();
    const spoken = String(rawSpoken || '').trim().replace(/\s+/g, ' ');
    if (!term || !spoken || term.length > 48 || spoken.length > 64) return;
    if (term.toLowerCase() === spoken.toLowerCase()) return;
    const key = term.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    extracted.push({ term, spoken, enabled: true });
  };

  for (const entry of kbEntries) {
    if (!entry || entry.enabled === false || typeof entry.content !== 'string') continue;
    const content = entry.content;

    const parenPattern =
      /([A-Za-z0-9][A-Za-z0-9._-]{1,40})\s*\(\s*pronounced\s+["'“”]?([^"'“”),;]{2,60}?)["'“”]?\s*(?:[,;][^)]*)?\)/gi;
    let m: RegExpExecArray | null;
    while ((m = parenPattern.exec(content)) !== null) {
      addRule(m[1], m[2]);
    }

    const isPattern =
      /([A-Za-z0-9][A-Za-z0-9._-]{1,40})\s+is\s+pronounced\s+["'“”]?([A-Za-z0-9][A-Za-z0-9\s'-]{1,50}?)["'“”]?(?=[.,;!?\n]|$)/gi;
    while ((m = isPattern.exec(content)) !== null) {
      addRule(m[1], m[2]);
    }
  }

  return extracted;
}

export function loadStoredPronunciations(): {
  rules: PronunciationRuleInput[];
  knowledgeBase: KnowledgeBasePronunciationEntry[];
} {
  if (typeof window === 'undefined') {
    return { rules: [...DEFAULT_PRONUNCIATION_RULES], knowledgeBase: [] };
  }
  let rules: PronunciationRuleInput[] = [...DEFAULT_PRONUNCIATION_RULES];
  let knowledgeBase: KnowledgeBasePronunciationEntry[] = [];
  try {
    const rawRules = window.localStorage.getItem(PRONUNCIATION_STORAGE_KEY);
    if (rawRules) {
      const parsed = JSON.parse(rawRules);
      if (Array.isArray(parsed)) rules = parsed;
    }
  } catch {
    // ignore storage read error
  }
  try {
    const rawKb = window.localStorage.getItem(KB_STORAGE_KEY);
    if (rawKb) {
      const parsedKb = JSON.parse(rawKb);
      if (Array.isArray(parsedKb)) knowledgeBase = parsedKb;
    }
  } catch {
    // ignore storage read error
  }
  return { rules, knowledgeBase };
}

export function applyPronunciationRules(
  text: string,
  customRules?: PronunciationRuleInput[] | null,
  knowledgeBase?: KnowledgeBasePronunciationEntry[] | null
): string {
  let out = String(text || '');
  const mergedMap = new Map<string, PronunciationRuleInput>();

  for (const r of DEFAULT_PRONUNCIATION_RULES) {
    if (r?.term) mergedMap.set(r.term.toLowerCase(), r);
  }
  for (const kbRule of extractPronunciationsFromKnowledgeBase(knowledgeBase)) {
    mergedMap.set(kbRule.term.toLowerCase(), kbRule);
  }
  if (Array.isArray(customRules)) {
    for (const r of customRules) {
      if (!r || !r.term) continue;
      const key = String(r.term).trim().toLowerCase();
      if (!key) continue;
      if (r.enabled === false) {
        mergedMap.delete(key);
      } else {
        mergedMap.set(key, r);
      }
    }
  }

  const ordered = Array.from(mergedMap.values())
    .filter((r) => r && r.enabled !== false && String(r.term || '').trim() && String(r.spoken || '').trim())
    .sort((a, b) => String(b.term).length - String(a.term).length);

  for (const rule of ordered) {
    const term = String(rule.term).trim();
    const spoken = String(rule.spoken).trim();
    const pattern = new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(term)}(?![A-Za-z0-9])`, 'gi');
    out = out.replace(pattern, spoken);
  }

  return out;
}
