/**
 * Mirror of maya/src/lib/conversation-store.ts for sentAIent Website Widget & Client Embeds.
 * Persists visitor conversation threads locally by default, with an explicit opt-out toggle.
 */

export const WIDGET_CONVERSATIONS_STORAGE_KEY = 'sentaient_maya_conversations_v1';
export const WIDGET_ACTIVE_CONV_ID_KEY = 'sentaient_maya_active_conv_v1';
export const WIDGET_HISTORY_ENABLED_KEY = 'sentaient_maya_history_enabled_v1';
export const WIDGET_HISTORY_EVENT = 'sentaient-maya-history-setting-change';

let memoryWidgetConversations = [];
let memoryWidgetActiveId = null;
let memoryWidgetHistoryEnabled = true;

function hasStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function isWidgetConversationHistoryEnabled() {
  if (!hasStorage()) return memoryWidgetHistoryEnabled;
  try {
    const raw = window.localStorage.getItem(WIDGET_HISTORY_ENABLED_KEY);
    if (raw === 'false') return false;
    if (raw === 'true') return true;
    return true;
  } catch {
    return memoryWidgetHistoryEnabled;
  }
}

export function setWidgetConversationHistoryEnabled(enabled) {
  const next = Boolean(enabled);
  memoryWidgetHistoryEnabled = next;
  if (hasStorage()) {
    try {
      window.localStorage.setItem(WIDGET_HISTORY_ENABLED_KEY, next ? 'true' : 'false');
      window.dispatchEvent(new CustomEvent(WIDGET_HISTORY_EVENT, { detail: { enabled: next } }));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function createWidgetAutoTitle(firstUserMessage) {
  if (!firstUserMessage || !String(firstUserMessage).trim()) {
    return 'New Conversation';
  }
  let cleaned = String(firstUserMessage).trim();
  const prefixRegex = /^(?:hey|hi|hello|kai|maya|can you|could you|please|i want to|i need to|how to|how do i|help me)\s+/i;
  while (prefixRegex.test(cleaned)) {
    cleaned = cleaned.replace(prefixRegex, '').trim();
  }
  if (cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  if (cleaned.length > 42) {
    const truncated = cleaned.slice(0, 42);
    const lastSpace = truncated.lastIndexOf(' ');
    cleaned = (lastSpace > 18 ? truncated.slice(0, lastSpace) : truncated) + '...';
  }
  return cleaned || 'Conversation';
}

function sortWidgetConversations(list) {
  return [...list].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
  });
}

export function getWidgetConversations() {
  if (!hasStorage()) {
    return sortWidgetConversations(memoryWidgetConversations);
  }
  try {
    const raw = window.localStorage.getItem(WIDGET_CONVERSATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortWidgetConversations(parsed);
  } catch {
    return [];
  }
}

export function getWidgetConversation(id) {
  return getWidgetConversations().find((c) => c.id === id) || null;
}

export function saveWidgetConversation(conv, options = {}) {
  const updated = {
    ...conv,
    updatedAt: new Date().toISOString(),
  };

  if (!options?.force && !isWidgetConversationHistoryEnabled()) {
    return updated;
  }

  if (!hasStorage()) {
    const idx = memoryWidgetConversations.findIndex((c) => c.id === conv.id);
    if (idx >= 0) {
      memoryWidgetConversations[idx] = updated;
    } else {
      memoryWidgetConversations.unshift(updated);
    }
    return updated;
  }

  try {
    const all = getWidgetConversations();
    const idx = all.findIndex((c) => c.id === conv.id);
    if (idx >= 0) {
      all[idx] = updated;
    } else {
      all.unshift(updated);
    }
    window.localStorage.setItem(WIDGET_CONVERSATIONS_STORAGE_KEY, JSON.stringify(all));
    return updated;
  } catch {
    return updated;
  }
}

export function deleteWidgetConversation(id) {
  if (!hasStorage()) {
    memoryWidgetConversations = memoryWidgetConversations.filter((c) => c.id !== id);
    if (memoryWidgetActiveId === id) {
      memoryWidgetActiveId = memoryWidgetConversations.length > 0 ? memoryWidgetConversations[0].id : null;
    }
    return;
  }
  try {
    const filtered = getWidgetConversations().filter((c) => c.id !== id);
    window.localStorage.setItem(WIDGET_CONVERSATIONS_STORAGE_KEY, JSON.stringify(filtered));
    if (getActiveWidgetConversationId() === id) {
      if (filtered.length > 0) {
        setActiveWidgetConversationId(filtered[0].id);
      } else {
        window.localStorage.removeItem(WIDGET_ACTIVE_CONV_ID_KEY);
      }
    }
  } catch {
    // ignore
  }
}

export function clearAllWidgetConversations() {
  memoryWidgetConversations = [];
  memoryWidgetActiveId = null;
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(WIDGET_CONVERSATIONS_STORAGE_KEY);
    window.localStorage.removeItem(WIDGET_ACTIVE_CONV_ID_KEY);
  } catch {
    // ignore
  }
}

export function togglePinWidgetConversation(id) {
  const conv = getWidgetConversation(id);
  if (!conv) return false;
  conv.pinned = !conv.pinned;
  saveWidgetConversation(conv, { force: true });
  return Boolean(conv.pinned);
}

export function updateWidgetConversationTitle(id, newTitle) {
  const conv = getWidgetConversation(id);
  if (!conv) return;
  conv.title = String(newTitle || '').trim() || conv.title;
  saveWidgetConversation(conv, { force: true });
}

export function createNewWidgetConversation(title = 'New Conversation', options = {}) {
  const id = `wconv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const conv = {
    id,
    title: title || 'New Conversation',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
  if (options?.force || isWidgetConversationHistoryEnabled()) {
    saveWidgetConversation(conv, options);
    setActiveWidgetConversationId(id);
  }
  return conv;
}

export function getActiveWidgetConversationId() {
  if (!hasStorage()) return memoryWidgetActiveId;
  return window.localStorage.getItem(WIDGET_ACTIVE_CONV_ID_KEY);
}

export function setActiveWidgetConversationId(id) {
  if (!hasStorage()) {
    memoryWidgetActiveId = id;
    return;
  }
  window.localStorage.setItem(WIDGET_ACTIVE_CONV_ID_KEY, id);
}

export function searchWidgetMessages(query) {
  if (!query || !String(query).trim()) return [];
  const term = String(query).toLowerCase().trim();
  const all = getWidgetConversations();
  const results = [];

  for (const conv of all) {
    (conv.messages || []).forEach((msg, idx) => {
      const content = msg.content || '';
      const lower = content.toLowerCase();
      if (lower.includes(term)) {
        const matchPos = lower.indexOf(term);
        const start = Math.max(0, matchPos - 45);
        const end = Math.min(content.length, matchPos + term.length + 55);
        const prefix = start > 0 ? '...' : '';
        const suffix = end < content.length ? '...' : '';
        results.push({
          conversationId: conv.id,
          conversationTitle: conv.title,
          messageIndex: idx,
          message: msg,
          matchSnippet: `${prefix}${content.slice(start, end).trim()}${suffix}`,
          timestamp: msg.timestamp || conv.updatedAt,
        });
      }
    });
  }
  return results;
}

export function recordWidgetPublishedChannel(id, channel, goal) {
  const existing = getWidgetConversation(id);
  if (!existing) return null;
  const nextHistory = [
    ...(Array.isArray(existing.publishedChannels) ? existing.publishedChannels : []),
    { channel, publishedAt: new Date().toISOString(), goal },
  ];
  return saveWidgetConversation(
    {
      ...existing,
      publishedChannels: nextHistory,
    },
    { force: true }
  );
}
