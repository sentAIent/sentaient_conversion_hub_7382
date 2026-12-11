import type { Message } from './types';

export interface PublishedChannelRecord {
  channel: string;
  publishedAt: string;
  goal?: string;
}

export interface StoredConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
  pinned?: boolean;
  summary?: string;
  avatarName?: string;
  avatarUrl?: string;
  personaId?: string;
  publishedChannels?: PublishedChannelRecord[];
}

export interface MessageSearchResult {
  conversationId: string;
  conversationTitle: string;
  messageIndex: number;
  message: Message;
  matchSnippet: string;
  timestamp?: string;
}

const STORAGE_KEY = 'maya_saved_conversations_v2';
const ACTIVE_CONV_ID_KEY = 'maya_active_conversation_id';
export const CONVERSATION_HISTORY_ENABLED_KEY = 'maya_conversation_history_enabled_v1';
export const CONVERSATION_HISTORY_EVENT = 'maya-history-setting-change';

// In-memory fallback for SSR and test runners
let memoryConversations: StoredConversation[] = [];
let memoryActiveId: string | null = null;
let memoryHistoryEnabled = true;

function hasLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Returns whether automatic conversation history saving is enabled (default: true).
 */
export function isConversationHistoryEnabled(): boolean {
  if (!hasLocalStorage()) {
    return memoryHistoryEnabled;
  }
  try {
    const raw = localStorage.getItem(CONVERSATION_HISTORY_ENABLED_KEY);
    if (raw === 'false') return false;
    if (raw === 'true') return true;
    return true;
  } catch {
    return memoryHistoryEnabled;
  }
}

/**
 * Enables or disables automatic conversation history persistence.
 */
export function setConversationHistoryEnabled(enabled: boolean): boolean {
  const next = Boolean(enabled);
  memoryHistoryEnabled = next;
  if (hasLocalStorage()) {
    try {
      localStorage.setItem(CONVERSATION_HISTORY_ENABLED_KEY, next ? 'true' : 'false');
      window.dispatchEvent(new CustomEvent(CONVERSATION_HISTORY_EVENT, { detail: { enabled: next } }));
    } catch (e) {
      console.warn('Failed to persist conversation history toggle:', e);
    }
  }
  return next;
}

/**
 * Generates an articulate, clean title from the initial user prompt.
 */
export function createAutoTitle(firstUserMessage: string): string {
  if (!firstUserMessage || !firstUserMessage.trim()) {
    return 'New Conversation';
  }
  
  let cleaned = firstUserMessage.trim();
  const prefixRegex = /^(?:hey|hi|hello|kai|maya|can you|could you|please|i want to|i need to|how to|how do i|help me)\s+/i;
  while (prefixRegex.test(cleaned)) {
    cleaned = cleaned.replace(prefixRegex, '').trim();
  }
  
  // Capitalize first letter
  if (cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  
  // Truncate to maximum 42 characters at word boundary
  if (cleaned.length > 42) {
    const truncated = cleaned.slice(0, 42);
    const lastSpace = truncated.lastIndexOf(' ');
    cleaned = (lastSpace > 18 ? truncated.slice(0, lastSpace) : truncated) + '...';
  }
  
  return cleaned || 'Conversation';
}

/**
 * Retrieves all stored conversations sorted by pinned first, then most recently updated.
 */
export function getStoredConversations(): StoredConversation[] {
  if (!hasLocalStorage()) {
    return [...memoryConversations].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
    });
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    
    return parsed.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
    });
  } catch (e) {
    console.warn('Failed to load conversations from localStorage:', e);
    return [];
  }
}

/**
 * Retrieves a single conversation by ID.
 */
export function getStoredConversation(id: string): StoredConversation | null {
  const all = getStoredConversations();
  return all.find(c => c.id === id) || null;
}

/**
 * Saves or updates a conversation unless history recording is disabled (unless options.force is true).
 */
export function saveStoredConversation(
  conv: StoredConversation,
  options?: { force?: boolean }
): StoredConversation {
  const updated: StoredConversation = {
    ...conv,
    updatedAt: new Date().toISOString(),
  };

  if (!options?.force && !isConversationHistoryEnabled()) {
    return updated;
  }

  if (!hasLocalStorage()) {
    const index = memoryConversations.findIndex(c => c.id === conv.id);
    if (index >= 0) {
      memoryConversations[index] = updated;
    } else {
      memoryConversations.unshift(updated);
    }
    return updated;
  }

  try {
    const all = getStoredConversations();
    const index = all.findIndex(c => c.id === conv.id);

    if (index >= 0) {
      all[index] = updated;
    } else {
      all.unshift(updated);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    return updated;
  } catch (e) {
    console.warn('Failed to save conversation to localStorage:', e);
    return conv;
  }
}

/**
 * Deletes a conversation by ID.
 */
export function deleteStoredConversation(id: string): void {
  if (!hasLocalStorage()) {
    memoryConversations = memoryConversations.filter(c => c.id !== id);
    if (memoryActiveId === id) {
      memoryActiveId = memoryConversations.length > 0 ? memoryConversations[0].id : null;
    }
    return;
  }

  try {
    const all = getStoredConversations();
    const filtered = all.filter(c => c.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    
    const activeId = getActiveConversationId();
    if (activeId === id) {
      if (filtered.length > 0) {
        setActiveConversationId(filtered[0].id);
      } else {
        localStorage.removeItem(ACTIVE_CONV_ID_KEY);
      }
    }
  } catch (e) {
    console.warn('Failed to delete conversation:', e);
  }
}

/**
 * Clears all conversations from storage.
 */
export function clearAllStoredConversations(): void {
  memoryConversations = [];
  memoryActiveId = null;

  if (!hasLocalStorage()) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(ACTIVE_CONV_ID_KEY);
  } catch (e) {
    console.warn('Failed to clear conversations:', e);
  }
}

/**
 * Toggles the pinned status of a conversation.
 */
export function togglePinConversation(id: string): boolean {
  const conv = getStoredConversation(id);
  if (!conv) return false;
  conv.pinned = !conv.pinned;
  saveStoredConversation(conv);
  return conv.pinned;
}

/**
 * Updates the title of an existing conversation.
 */
export function updateConversationTitle(id: string, newTitle: string): void {
  const conv = getStoredConversation(id);
  if (!conv) return;
  conv.title = newTitle.trim() || conv.title;
  saveStoredConversation(conv);
}

/**
 * Creates a brand new empty conversation and stores it when history is enabled.
 */
export function createNewConversation(
  title?: string,
  options?: { force?: boolean }
): StoredConversation {
  const id = `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const conv: StoredConversation = {
    id,
    title: title || 'New Conversation',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
  if (options?.force || isConversationHistoryEnabled()) {
    saveStoredConversation(conv, options);
    setActiveConversationId(id);
  }
  return conv;
}

/**
 * Records a channel publish event onto an already-stored conversation.
 */
export function recordConversationPublishedChannel(
  id: string,
  channel: string,
  goal?: string
): StoredConversation | null {
  const existing = getStoredConversation(id);
  if (!existing) return null;
  const nextHistory = [
    ...(Array.isArray(existing.publishedChannels) ? existing.publishedChannels : []),
    { channel, publishedAt: new Date().toISOString(), goal },
  ];
  return saveStoredConversation(
    {
      ...existing,
      publishedChannels: nextHistory,
    },
    { force: true }
  );
}

/**
 * Gets the active conversation ID.
 */
export function getActiveConversationId(): string | null {
  if (!hasLocalStorage()) return memoryActiveId;
  return localStorage.getItem(ACTIVE_CONV_ID_KEY);
}

/**
 * Sets the active conversation ID.
 */
export function setActiveConversationId(id: string): void {
  if (!hasLocalStorage()) {
    memoryActiveId = id;
    return;
  }
  localStorage.setItem(ACTIVE_CONV_ID_KEY, id);
}

/**
 * Searches across ALL historical messages in all conversations.
 * Returns matches with context snippet and index.
 */
export function searchAllMessages(query: string): MessageSearchResult[] {
  if (!query || !query.trim()) return [];
  const term = query.toLowerCase().trim();
  const all = getStoredConversations();
  const results: MessageSearchResult[] = [];

  for (const conv of all) {
    conv.messages.forEach((msg, idx) => {
      const content = msg.content || '';
      const lower = content.toLowerCase();
      if (lower.includes(term)) {
        const matchPos = lower.indexOf(term);
        const start = Math.max(0, matchPos - 45);
        const end = Math.min(content.length, matchPos + term.length + 55);
        const prefix = start > 0 ? '...' : '';
        const suffix = end < content.length ? '...' : '';
        const snippet = `${prefix}${content.slice(start, end).trim()}${suffix}`;

        results.push({
          conversationId: conv.id,
          conversationTitle: conv.title,
          messageIndex: idx,
          message: msg,
          matchSnippet: snippet,
          timestamp: msg.timestamp || conv.updatedAt,
        });
      }
    });
  }

  return results;
}

/**
 * Exports a conversation to Markdown, JSON, or plain text.
 */
export function exportConversation(conv: StoredConversation, format: 'markdown' | 'json' | 'text' = 'markdown'): string {
  if (format === 'json') {
    return JSON.stringify(conv, null, 2);
  }

  if (format === 'text') {
    return conv.messages
      .map(m => `[${m.role.toUpperCase()}] (${m.timestamp ? new Date(m.timestamp).toLocaleTimeString() : ''}):\n${m.content}\n`)
      .join('\n---\n\n');
  }

  // Markdown format
  const header = `# ${conv.title}\n*Created: ${new Date(conv.createdAt).toLocaleString()} | Total Messages: ${conv.messages.length}*\n\n---\n\n`;
  const body = conv.messages
    .map(m => {
      const author = m.role === 'user' ? '👤 **You**' : '🤖 **Kai / Maya**';
      const time = m.timestamp ? ` *(${new Date(m.timestamp).toLocaleTimeString()})*` : '';
      return `### ${author}${time}\n\n${m.content}\n`;
    })
    .join('\n\n---\n\n');

  return header + body;
}
