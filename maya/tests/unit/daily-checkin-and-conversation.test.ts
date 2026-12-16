import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { DAILY_CHECKIN_MOOD_OPTIONS } from '@/lib/daily-rituals';
import {
  generateNaturalCompanionFallback,
  parseDailyCheckInMessage,
} from '@/lib/companion-fallback';
import {
  clearMemories,
  recallRelevantMemories,
  saveMemory,
} from '@/lib/companion-memory';
import { getAiResponse } from '@/app/actions';

describe('Daily Check-In Ritual (Phenomenal) & Natural Topic Switching', () => {
  const userId = 'daily-checkin-test-user';

  beforeEach(() => {
    clearMemories(userId);
    vi.restoreAllMocks();
  });

  it('uses Phenomenal instead of Thriving in Daily Check-In options and modal', () => {
    const scoreFive = DAILY_CHECKIN_MOOD_OPTIONS.find((m) => m.score === 5);
    expect(scoreFive?.label).toBe('Phenomenal');
    expect(DAILY_CHECKIN_MOOD_OPTIONS.some((m) => m.label.toLowerCase() === 'thriving')).toBe(false);

    const modalSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/daily-ritual-modal.tsx'),
      'utf8'
    );
    expect(modalSource).toContain('DAILY_CHECKIN_MOOD_OPTIONS');
    expect(modalSource).not.toContain('Thriving');
  });

  it('analyzes intent and concrete details on self-explanatory check-in goals without asking for clarity', () => {
    const checkInText =
      'Daily morning check-in — Feeling Phenomenal (5/5). For "What is one thing you want to feel proud of by tonight?": Finish my afternoon run and call my mom.';
    const parsed = parseDailyCheckInMessage(checkInText);
    expect(parsed).toMatchObject({
      period: 'morning',
      moodLabel: 'Phenomenal',
      moodScore: 5,
      reflection: 'Finish my afternoon run and call my mom.',
    });

    const reply = generateNaturalCompanionFallback(checkInText, [], 'all');
    const lower = reply.toLowerCase();

    expect(reply).toContain('Phenomenal');
    expect(lower).toContain('run');
    expect(lower).toContain('mom');

    // Never asks for clarification or falls into robotic drafting templates
    expect(lower).not.toContain('clarify');
    expect(lower).not.toContain('ambiguity');
    expect(lower).not.toContain('core objective');
    expect(lower).not.toContain('give me the exact draft');
    expect(lower).not.toContain('option 1: professional & direct');
  });

  it('pivots cleanly to separate follow-up topics without looping back to earlier check-in goals', () => {
    const checkInHistory = [
      {
        role: 'user',
        content:
          'Daily morning check-in — Feeling Phenomenal (5/5). For "What is one thing you want to feel proud of by tonight?": Finish my afternoon run and call my mom.',
      },
      {
        role: 'assistant',
        content: 'Love that energy going into your morning!',
      },
    ];

    const reply = generateNaturalCompanionFallback(
      "By the way, I'm trying a new espresso roast this afternoon",
      checkInHistory,
      'all'
    );
    const lower = reply.toLowerCase();

    expect(lower).toContain('espresso roast');
    expect(lower).not.toContain('afternoon run');
    expect(lower).not.toContain('mom');
    expect(lower).not.toContain("today's goal");
    expect(lower).not.toContain('core objective');
    expect(lower).not.toContain('clarify');
  });

  it('does not recall unrelated saved check-in goal or mood memories on a separate topic', () => {
    saveMemory({
      userId,
      category: 'goal',
      content: 'My goal is to finish my afternoon run and call my mom',
      importance: 5,
      tags: ['goal'],
    });
    saveMemory({
      userId,
      category: 'mood',
      content: "I'm feeling Phenomenal today",
      importance: 4,
      tags: ['emotion'],
    });
    saveMemory({
      userId,
      category: 'fact',
      content: 'My name is Alex',
      importance: 5,
      tags: ['identity'],
    });

    const recalled = recallRelevantMemories('Trying a new espresso roast this afternoon', userId, 5);
    const joined = recalled.map((m) => m.content.toLowerCase()).join(' | ');
    expect(joined).not.toContain('afternoon run');
    expect(joined).not.toContain('phenomenal');
  });

  it('falls through from static /api/chat 404 to /api/maya-agent and returns the live agent reply', async () => {
    const calls: string[] = [];
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async (url: RequestInfo | URL) => {
      const target = String(url);
      calls.push(target);
      if (target.endsWith('/api/chat')) {
        return new Response('Not found', { status: 404 });
      }
      if (target.endsWith('/api/maya-agent')) {
        return new Response(
          JSON.stringify({
            ok: true,
            reply: 'Sounds amazing — enjoy that espresso roast this afternoon!',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('Unexpected', { status: 500 });
    }) as typeof fetch;

    try {
      const res = await getAiResponse(
        [],
        "I'm trying a new espresso roast this afternoon",
        'gemini',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        userId
      );
      expect(calls).toEqual(['/api/chat', '/api/maya-agent']);
      expect(res).toContain('espresso roast');
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
