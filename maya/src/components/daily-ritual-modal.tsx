'use client';

import React, { useState } from 'react';
import { X, Sun, Moon, Sparkles, TrendingUp } from 'lucide-react';
import {
  GUIDED_JOURNAL_PROMPTS,
  computeMoodTrendSummary,
  loadDailyCheckIns,
  saveDailyCheckIn,
  type DailyCheckInEntry,
} from '@/lib/daily-rituals';

interface DailyRitualModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReflectWithMaya?: (summaryPrompt: string) => void;
}

const MOOD_OPTIONS: Array<{ score: 1 | 2 | 3 | 4 | 5; label: string; emoji: string }> = [
  { score: 1, label: 'Overwhelmed', emoji: '😔' },
  { score: 2, label: 'Low', emoji: '😕' },
  { score: 3, label: 'Steady', emoji: '😌' },
  { score: 4, label: 'Good', emoji: '🙂' },
  { score: 5, label: 'Thriving', emoji: '✨' },
];

export function DailyRitualModal({
  isOpen,
  onClose,
  onReflectWithMaya,
}: DailyRitualModalProps) {
  const [period, setPeriod] = useState<'morning' | 'evening'>('morning');
  const [moodScore, setMoodScore] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [promptIdx, setPromptIdx] = useState(0);
  const [journalText, setJournalText] = useState('');
  const [entries, setEntries] = useState<DailyCheckInEntry[]>(() => loadDailyCheckIns());

  if (!isOpen) return null;

  const summary = computeMoodTrendSummary(entries);
  const selectedMood = MOOD_OPTIONS.find((m) => m.score === moodScore) || MOOD_OPTIONS[3];

  const handleSave = () => {
    if (!journalText.trim()) return;
    const saved = saveDailyCheckIn({
      ritualPeriod: period,
      moodScore,
      moodLabel: selectedMood.label,
      prompt: GUIDED_JOURNAL_PROMPTS[promptIdx],
      journalText: journalText.trim(),
    });
    setEntries((prev) => [saved, ...prev]);
    setJournalText('');
    onReflectWithMaya?.(
      `[Daily ${period} check-in — Mood: ${selectedMood.label} (${moodScore}/5)] Prompt: "${GUIDED_JOURNAL_PROMPTS[promptIdx]}" Reflection: ${saved.journalText}`
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-cyan-500/30 text-white p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-cyan-300">
            <Sparkles className="w-5 h-5" />
            <span>Daily Check-In Ritual &amp; Mood Trends</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPeriod('morning')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              period === 'morning' ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40' : 'bg-slate-800 text-slate-400'
            }`}
          >
            <Sun className="w-3.5 h-3.5" /> Morning Intention
          </button>
          <button
            type="button"
            onClick={() => setPeriod('evening')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              period === 'evening' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/40' : 'bg-slate-800 text-slate-400'
            }`}
          >
            <Moon className="w-3.5 h-3.5" /> Evening Unwind
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs text-slate-300 font-medium">How are you feeling right now?</div>
          <div className="grid grid-cols-5 gap-1.5">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.score}
                type="button"
                onClick={() => setMoodScore(m.score)}
                className={`p-2 rounded-lg text-center border text-[11px] cursor-pointer ${
                  moodScore === m.score
                    ? 'bg-cyan-500/20 border-cyan-400 text-white font-bold'
                    : 'bg-slate-800/70 border-slate-700 text-slate-400'
                }`}
              >
                <div className="text-base">{m.emoji}</div>
                <div>{m.label}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-cyan-300 font-medium">Guided Reflection Prompt</span>
            <button
              type="button"
              onClick={() => setPromptIdx((i) => (i + 1) % GUIDED_JOURNAL_PROMPTS.length)}
              className="text-[11px] text-slate-400 hover:text-white underline cursor-pointer"
            >
              Next Prompt
            </button>
          </div>
          <p className="text-xs text-slate-200 bg-slate-950/70 border border-slate-800 rounded-lg p-2.5">
            {GUIDED_JOURNAL_PROMPTS[promptIdx]}
          </p>
          <textarea
            value={journalText}
            onChange={(e) => setJournalText(e.target.value)}
            rows={3}
            placeholder="Write a few honest lines..."
            className="w-full rounded-lg bg-slate-800/80 border border-slate-700 p-2.5 text-xs text-white"
          />
          <button
            type="button"
            onClick={handleSave}
            className="w-full py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Save Check-In &amp; Share with Maya
          </button>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" /> 7-Day Mood Trend
            </span>
            <span className="font-mono text-[11px] text-slate-300">
              Avg {summary.averageMood || '—'}/5 • {summary.streakDays}d streak ({summary.totalCheckIns} entries)
            </span>
          </div>
          <div className="flex items-end gap-1.5 h-10">
            {(summary.recentScores.length > 0 ? summary.recentScores : [3, 4, 4]).map((s, idx) => (
              <div
                key={idx}
                style={{ height: `${s * 20}%` }}
                className="flex-1 rounded-t bg-gradient-to-t from-cyan-600 to-emerald-400"
                title={`Mood ${s}/5`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
