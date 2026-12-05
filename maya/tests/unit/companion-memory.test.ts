import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearMemories,
  deleteMemory,
  extractMemoriesFromTurn,
  loadMemories,
  recallRelevantMemories,
  saveMemory,
} from '@/lib/companion-memory';

describe('Companion Memory System', () => {
  const userId = 'test-companion-user';

  beforeEach(() => {
    clearMemories(userId);
  });

  it('saves, deduplicates, and deletes memories cleanly', () => {
    const first = saveMemory({
      userId,
      category: 'preference',
      content: 'I prefer concise executive summaries',
      importance: 4,
      tags: ['style'],
    });
    const duplicate = saveMemory({
      userId,
      category: 'preference',
      content: 'i prefer concise executive summaries',
      importance: 5,
      tags: ['tone'],
    });

    expect(duplicate.id).toBe(first.id);
    expect(duplicate.importance).toBe(5);
    expect(loadMemories(userId)).toHaveLength(1);

    expect(deleteMemory(first.id, userId)).toBe(true);
    expect(loadMemories(userId)).toHaveLength(0);
  });

  it('ranks relevant memories above unrelated ones', () => {
    saveMemory({
      userId,
      category: 'fact',
      content: 'My favorite coffee is Ethiopian pour-over',
      importance: 3,
      tags: ['coffee'],
    });
    saveMemory({
      userId,
      category: 'goal',
      content: 'My goal is to launch the iOS and Android apps on Capacitor',
      importance: 5,
      tags: ['mobile', 'launch'],
    });

    const recalled = recallRelevantMemories('How should we launch on iOS and Android?', userId, 2);
    expect(recalled[0].category).toBe('goal');
    expect(recalled[0].content).toContain('iOS and Android');
  });

  it('extracts identity, goal, and preference facts from a user turn', () => {
    const extracted = extractMemoriesFromTurn(
      'My name is Alex. My goal is to close 10 enterprise pilot deals this quarter.',
      userId
    );
    expect(extracted.length).toBeGreaterThanOrEqual(2);
    expect(extracted.some((m) => m.category === 'fact')).toBe(true);
    expect(extracted.some((m) => m.category === 'goal')).toBe(true);
  });
});
