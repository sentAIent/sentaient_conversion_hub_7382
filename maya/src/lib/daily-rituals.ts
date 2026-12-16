/**
 * Proactive Daily Check-In Rituals, Guided Journaling & Mood Trends (Rosebud / Finch parity)
 */

export interface DailyCheckInEntry {
  id: string;
  dateIso: string;
  ritualPeriod: 'morning' | 'evening';
  moodScore: 1 | 2 | 3 | 4 | 5;
  moodLabel: string;
  prompt: string;
  journalText: string;
  gratitudeNote?: string;
}

export interface MoodTrendSummary {
  totalCheckIns: number;
  averageMood: number;
  streakDays: number;
  recentScores: number[];
}

export const DAILY_CHECKIN_MOOD_OPTIONS: Array<{ score: 1 | 2 | 3 | 4 | 5; label: string; emoji: string }> = [
  { score: 1, label: 'Overwhelmed', emoji: '😔' },
  { score: 2, label: 'Low', emoji: '😕' },
  { score: 3, label: 'Steady', emoji: '😌' },
  { score: 4, label: 'Good', emoji: '🙂' },
  { score: 5, label: 'Phenomenal', emoji: '✨' },
];

export const GUIDED_JOURNAL_PROMPTS = [
  'What is one thing you want to feel proud of by tonight?',
  'What drained your energy today, and what restored it?',
  'If you spoke kindly to yourself like a close friend, what would you say right now?',
  'What small win or moment of gratitude stood out today?',
];

const RITUAL_STORAGE_KEY = 'maya_daily_rituals_v1';

export function loadDailyCheckIns(): DailyCheckInEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(RITUAL_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDailyCheckIn(
  input: Omit<DailyCheckInEntry, 'id' | 'dateIso'>
): DailyCheckInEntry {
  const entry: DailyCheckInEntry = {
    ...input,
    id: `ritual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dateIso: new Date().toISOString(),
  };
  const next = [entry, ...loadDailyCheckIns()].slice(0, 90);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(RITUAL_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return entry;
}

export function computeMoodTrendSummary(entries = loadDailyCheckIns()): MoodTrendSummary {
  if (entries.length === 0) {
    return { totalCheckIns: 0, averageMood: 0, streakDays: 0, recentScores: [] };
  }
  const recent = entries.slice(0, 7);
  const avg = Number(
    (recent.reduce((sum, e) => sum + e.moodScore, 0) / recent.length).toFixed(1)
  );
  const uniqueDays = new Set(entries.map((e) => e.dateIso.slice(0, 10)));
  return {
    totalCheckIns: entries.length,
    averageMood: avg,
    streakDays: uniqueDays.size,
    recentScores: recent.map((e) => e.moodScore).reverse(),
  };
}
