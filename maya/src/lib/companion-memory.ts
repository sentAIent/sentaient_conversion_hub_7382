export type MemoryCategory =
  | 'fact'
  | 'preference'
  | 'goal'
  | 'relationship'
  | 'mood';

export interface CompanionMemoryItem {
  id: string;
  userId: string;
  category: MemoryCategory;
  content: string;
  importance: number; // 1..5
  tags: string[];
  createdAt: string;
  updatedAt: string;
  lastRecalledAt?: string;
}

const STORAGE_PREFIX = 'maya_companion_memory_v1_';
const memoryFallbackStore = new Map<string, CompanionMemoryItem[]>();

function getStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId || 'local-demo-user'}`;
}

function createMemoryId(): string {
  return `mem_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function loadMemories(userId = 'local-demo-user'): CompanionMemoryItem[] {
  const key = getStorageKey(userId);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [...(memoryFallbackStore.get(key) || [])];
}

export function deleteMemoryById(id: string, userId = 'local-demo-user'): CompanionMemoryItem[] {
  const next = loadMemories(userId).filter((m) => m.id !== id);
  persistMemories(userId, next);
  return next;
}

export async function wipeAllMemoriesLocalAndCloud(
  userId = 'local-demo-user',
  supabaseDeleteFn?: () => Promise<void>
): Promise<void> {
  persistMemories(userId, []);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(getStorageKey(userId));
    } catch {}
  }
  if (supabaseDeleteFn) {
    try {
      await supabaseDeleteFn();
    } catch {}
  }
}

function persistMemories(userId: string, items: CompanionMemoryItem[]): void {
  const key = getStorageKey(userId);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(items));
      return;
    } catch {
      // Fallback to in-memory store if storage quota is full
    }
  }
  memoryFallbackStore.set(key, items);
}

/**
 * Saves or updates a companion memory item, deduplicating normalized content.
 */
export function saveMemory(
  input: Omit<CompanionMemoryItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): CompanionMemoryItem {
  const userId = input.userId || 'local-demo-user';
  const existing = loadMemories(userId);
  const now = new Date().toISOString();
  const normalized = normalizeText(input.content);
  const clampedImportance = Math.max(1, Math.min(5, Math.round(input.importance || 3)));

  const matchIdx = existing.findIndex(
    (m) => m.id === input.id || normalizeText(m.content) === normalized
  );

  if (matchIdx >= 0) {
    const updated: CompanionMemoryItem = {
      ...existing[matchIdx],
      category: input.category,
      content: input.content.trim(),
      importance: Math.max(existing[matchIdx].importance, clampedImportance),
      tags: Array.from(new Set([...existing[matchIdx].tags, ...(input.tags || [])])),
      updatedAt: now,
    };
    const next = existing.map((m, idx) => (idx === matchIdx ? updated : m));
    persistMemories(userId, next);
    return updated;
  }

  const created: CompanionMemoryItem = {
    id: input.id || createMemoryId(),
    userId,
    category: input.category,
    content: input.content.trim(),
    importance: clampedImportance,
    tags: Array.from(new Set(input.tags || [])),
    createdAt: now,
    updatedAt: now,
  };
  persistMemories(userId, [created, ...existing].slice(0, 250));
  return created;
}

export function deleteMemory(memoryId: string, userId = 'local-demo-user'): boolean {
  const existing = loadMemories(userId);
  const next = existing.filter((m) => m.id !== memoryId);
  if (next.length === existing.length) return false;
  persistMemories(userId, next);
  return true;
}

export function clearMemories(userId = 'local-demo-user'): void {
  persistMemories(userId, []);
}

/**
 * Ranks and returns the top memories relevant to the current user query.
 */
const MEMORY_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'has', 'had',
  'are', 'was', 'were', 'been', 'will', 'would', 'could', 'should', 'can',
  'not', 'but', 'what', 'when', 'where', 'which', 'how', 'why', 'who',
  'just', 'very', 'some', 'more', 'most', 'only', 'also', 'even', 'new',
  'today', 'tonight', 'tomorrow', 'yesterday', 'morning', 'afternoon', 'evening',
  'day', 'time', 'way', 'thing', 'things', 'goal', 'feeling', 'trying',
]);

export function recallRelevantMemories(
  query: string,
  userId = 'local-demo-user',
  limit = 6
): CompanionMemoryItem[] {
  const items = loadMemories(userId);
  if (!items.length) return [];

  const queryTokens = new Set(
    normalizeText(query)
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length > 2 && !MEMORY_STOP_WORDS.has(t))
  );
  const nowMs = Date.now();

  const scored = items
    .map((item) => {
      const contentTokens = normalizeText(item.content).split(/[^a-z0-9]+/);
      let overlap = 0;
      for (const token of contentTokens) {
        if (queryTokens.has(token)) overlap += 1;
      }
      for (const tag of item.tags) {
        if (queryTokens.has(tag.toLowerCase())) overlap += 1.5;
      }

      const ageDays = Math.max(0, (nowMs - new Date(item.updatedAt).getTime()) / 86_400_000);
      const recencyBoost = 1 / (1 + ageDays * 0.15);
      const score = overlap * 3 + item.importance * 0.8 + recencyBoost;
      return { item, score, overlap };
    })
    .filter(({ item, overlap }) => {
      if (queryTokens.size === 0) return true;
      if (overlap > 0) return true;
      return item.category !== 'goal' && item.category !== 'mood' && item.importance >= 4;
    });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * Extracts high-signal personal preferences, facts, goals, and mood cues from a user turn.
 */
export function extractMemoriesFromTurn(
  userText: string,
  userId = 'local-demo-user'
): CompanionMemoryItem[] {
  const text = (userText || '').trim();
  if (text.length < 6) return [];

  const patterns: Array<{ regex: RegExp; category: MemoryCategory; importance: number; tag: string }> = [
    { regex: /\b(?:my name is|call me)\s+([A-Z][a-zA-Z'-]{1,30})/i, category: 'fact', importance: 5, tag: 'identity' },
    { regex: /\bi(?:'m| am) (?:working at|at|with)\s+([^.,;!?\n]{2,50})/i, category: 'fact', importance: 4, tag: 'work' },
    { regex: /\bi (?:prefer|like|love|hate|dislike)\s+([^.,;!?\n]{3,70})/i, category: 'preference', importance: 4, tag: 'preference' },
    { regex: /\bmy goal is(?:\s+to)?\s+([^.,;!?\n]{4,90})/i, category: 'goal', importance: 5, tag: 'goal' },
    { regex: /\bi(?:'m| am) feeling\s+([^.,;!?\n]{3,50})/i, category: 'mood', importance: 3, tag: 'emotion' },
  ];

  const saved: CompanionMemoryItem[] = [];
  for (const rule of patterns) {
    const match = text.match(rule.regex);
    if (match?.[0]) {
      saved.push(
        saveMemory({
          userId,
          category: rule.category,
          content: match[0].trim(),
          importance: rule.importance,
          tags: [rule.tag],
        })
      );
    }
  }
  return saved;
}
