import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  CalendarClock,
  Check,
  Clock,
  Copy,
  Download,
  Edit3,
  Flame,
  History,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  HABIT_ACTION_TYPES,
  HABIT_CATEGORIES,
  HABIT_DAY_LABELS,
  HABIT_FREQUENCIES,
  HABIT_MONTH_LABELS,
  HABIT_TARGET_APPS,
  HABIT_TONES,
  MAYA_HABIT_TEMPLATES,
  createDefaultHabitDraft,
  deleteHabit,
  duplicateHabit,
  exportHabitsJson,
  formatHabitScheduleLabel,
  formatRelativeCountdown,
  importHabitsJson,
  installHabitTemplate,
  parseNaturalLanguageHabit,
  previewUpcomingRuns,
  snoozeHabit,
  syncHabitsWithCloud,
  toggleHabitEnabled,
  upsertHabit,
} from '../../services/mayaHabits';

const EXPRESSION_OPTIONS = ['happy', 'confident', 'empathetic', 'excited', 'thinking', 'neutral'];
const POSE_OPTIONS = ['confident', 'open', 'relaxed', 'thinking', 'wave', 'neutral'];

function getActionMeta(actionType) {
  return HABIT_ACTION_TYPES.find((a) => a.id === actionType) || HABIT_ACTION_TYPES[0];
}

function getActionBadgeClasses(color, isLightTheme) {
  if (isLightTheme) {
    const map = {
      cyan: 'bg-cyan-100 text-cyan-800 border-cyan-300',
      emerald: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      violet: 'bg-violet-100 text-violet-800 border-violet-300',
      amber: 'bg-amber-100 text-amber-800 border-amber-300',
      rose: 'bg-rose-100 text-rose-800 border-rose-300',
      sky: 'bg-sky-100 text-sky-800 border-sky-300',
    };
    return map[color] || map.cyan;
  }
  const map = {
    cyan: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
    emerald: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35',
    violet: 'bg-violet-500/15 text-violet-200 border-violet-400/35',
    amber: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
    rose: 'bg-rose-500/15 text-rose-200 border-rose-400/35',
    sky: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
  };
  return map[color] || map.cyan;
}

export default function MayaHabitsPanel({
  habitsState,
  onStateChange,
  onRunHabitNow,
  runningHabitId = null,
  connectedApps = [],
  onOpenConnections,
  initialDraft = null,
  onConsumeInitialDraft,
  userId = 'local_default',
  isLightTheme = false,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState(initialDraft ? 'create' : 'list'); // list | create | templates | log
  const [templateCategory, setTemplateCategory] = useState('all');
  const [draft, setDraft] = useState(() => (initialDraft ? createDefaultHabitDraft(initialDraft) : createDefaultHabitDraft()));
  const [editingHabitId, setEditingHabitId] = useState(null);

  React.useEffect(() => {
    if (!initialDraft) return;
    setEditingHabitId(null);
    setDraft(createDefaultHabitDraft(initialDraft));
    setActiveTab('create');
    onConsumeInitialDraft?.();
  }, [initialDraft, onConsumeInitialDraft]);
  const [nlInput, setNlInput] = useState('');
  const [nlParsedBanner, setNlParsedBanner] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const fileInputRef = useRef(null);

  const habits = Array.isArray(habitsState?.habits) ? habitsState.habits : [];
  const runHistory = Array.isArray(habitsState?.runHistory) ? habitsState.runHistory : [];

  const activeCount = habits.filter((h) => h.enabled).length;
  const totalRuns = habits.reduce((sum, h) => sum + (h.runCount || 0), 0);
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.streakCount || 0), 0);

  const nextRunSoonest = useMemo(() => {
    const enabled = habits
      .filter((h) => h.enabled && h.nextRunAt)
      .map((h) => ({ title: h.title, ts: new Date(h.nextRunAt).getTime(), iso: h.nextRunAt }))
      .filter((x) => !Number.isNaN(x.ts))
      .sort((a, b) => a.ts - b.ts);
    return enabled[0] || null;
  }, [habits]);

  const upcomingPreview = useMemo(() => previewUpcomingRuns(draft, 3), [draft]);

  const filteredTemplates = useMemo(
    () =>
      templateCategory === 'all'
        ? MAYA_HABIT_TEMPLATES
        : MAYA_HABIT_TEMPLATES.filter((t) => t.category === templateCategory),
    [templateCategory]
  );

  const showNotice = (msg) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg((prev) => (prev === msg ? '' : prev)), 3200);
  };

  const handleParseNl = () => {
    const text = nlInput.trim();
    if (!text) return;
    const parsed = parseNaturalLanguageHabit(text);
    setDraft((prev) => ({
      ...parsed,
      id: editingHabitId || parsed.id,
      webhookUrl: prev.webhookUrl || '',
    }));
    setNlParsedBanner(`Auto-filled: ${formatHabitScheduleLabel(parsed.schedule)} · ${getActionMeta(parsed.actionType).label}`);
  };

  const handleSaveDraft = (e) => {
    e?.preventDefault?.();
    if (!draft.title.trim()) {
      showNotice('Add a title for this habit first.');
      return;
    }
    const next = upsertHabit(habitsState, {
      ...draft,
      id: editingHabitId || draft.id,
      title: draft.title.trim(),
      prompt: draft.prompt.trim() || `Run my ${draft.title.trim()} check-in.`,
    });
    onStateChange?.(next);
    setEditingHabitId(null);
    setDraft(createDefaultHabitDraft());
    setNlInput('');
    setNlParsedBanner('');
    setActiveTab('list');
    showNotice(editingHabitId ? 'Habit updated.' : 'Habit scheduled!');
  };

  const handleStartEdit = (habit) => {
    setEditingHabitId(habit.id);
    setDraft(habit);
    setNlParsedBanner('');
    setActiveTab('create');
  };

  const handleToggleDay = (dayIdx) => {
    const current = Array.isArray(draft.schedule?.daysOfWeek) ? draft.schedule.daysOfWeek : [];
    const next = current.includes(dayIdx)
      ? current.filter((d) => d !== dayIdx)
      : [...current, dayIdx].sort((a, b) => a - b);
    setDraft({
      ...draft,
      schedule: { ...draft.schedule, daysOfWeek: next.length > 0 ? next : [dayIdx] },
    });
  };

  const handleToggleApp = (appId) => {
    const current = Array.isArray(draft.targetApps) ? draft.targetApps : [];
    const next = current.includes(appId)
      ? current.filter((a) => a !== appId)
      : [...current, appId];
    setDraft({ ...draft, targetApps: next });
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncHabitsWithCloud({ userId, state: habitsState });
      if (res.synced) {
        onStateChange?.(res.state);
        showNotice('Synced Habits with cloud.');
      } else {
        showNotice('Saved locally (cloud sync offline).');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleExport = () => {
    try {
      const json = exportHabitsJson(habitsState);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maya-habits-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice('Exported habits JSON.');
    } catch {
      showNotice('Export failed.');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const merged = importHabitsJson(habitsState, text);
      onStateChange?.(merged);
      showNotice('Imported habits!');
    } catch (err) {
      showNotice(err?.message || 'Invalid JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  const surfaceCls = isLightTheme ? 'bg-slate-50 text-slate-900' : 'bg-slate-950/90 text-slate-100';
  const cardCls = isLightTheme
    ? 'bg-white border-slate-200 text-slate-900'
    : 'bg-white/[0.04] border-white/10 text-slate-100';
  const inputCls = isLightTheme
    ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
    : 'bg-black/45 border-white/15 text-white placeholder:text-slate-500';
  const mutedCls = isLightTheme ? 'text-slate-500' : 'text-slate-400';

  return (
    <div
      data-testid="maya-habits-panel"
      className={`flex-1 min-h-0 flex flex-col overflow-hidden ${surfaceCls}`}
    >
      {/* Header */}
      <div
        className={`px-3.5 py-2.5 border-b shrink-0 ${
          isLightTheme ? 'border-slate-200 bg-white' : 'border-cyan-400/20 bg-black/40'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-violet-500 flex items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold leading-tight truncate flex items-center gap-1.5">
                <span>Maya Habits</span>
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-400/30">
                  Flow
                </span>
              </div>
              <p className={`text-[10px] truncate ${mutedCls}`}>
                Proactive rituals across every hour, day, month &amp; year
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              title="Sync Habits with cloud"
              className={`p-1.5 rounded-lg border cursor-pointer transition ${
                isLightTheme ? 'border-slate-200 hover:bg-slate-100 text-slate-600' : 'border-white/10 hover:bg-white/10 text-cyan-300'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleExport}
              title="Export Habits JSON"
              className={`p-1.5 rounded-lg border cursor-pointer transition ${
                isLightTheme ? 'border-slate-200 hover:bg-slate-100 text-slate-600' : 'border-white/10 hover:bg-white/10 text-slate-300'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Import Habits JSON"
              className={`p-1.5 rounded-lg border cursor-pointer transition ${
                isLightTheme ? 'border-slate-200 hover:bg-slate-100 text-slate-600' : 'border-white/10 hover:bg-white/10 text-slate-300'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportFile} />
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Habits panel"
                className={`p-1.5 rounded-lg cursor-pointer transition ${
                  isLightTheme ? 'hover:bg-slate-200 text-slate-600' : 'hover:bg-white/10 text-slate-300'
                }`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-3 gap-1.5 mt-2">
          <div className={`rounded-lg border px-2 py-1 ${cardCls}`}>
            <div className={`text-[9px] uppercase tracking-wider ${mutedCls}`}>Active</div>
            <div className="text-xs font-bold text-cyan-400">{activeCount}</div>
          </div>
          <div className={`rounded-lg border px-2 py-1 ${cardCls}`}>
            <div className={`text-[9px] uppercase tracking-wider ${mutedCls}`}>Streak</div>
            <div className="text-xs font-bold text-amber-400 flex items-center gap-0.5">
              <Flame className="w-3 h-3" /> {bestStreak}
            </div>
          </div>
          <div className={`rounded-lg border px-2 py-1 ${cardCls}`}>
            <div className={`text-[9px] uppercase tracking-wider ${mutedCls}`}>Next Run</div>
            <div className="text-[11px] font-semibold truncate">
              {nextRunSoonest ? formatRelativeCountdown(nextRunSoonest.iso) : `${totalRuns} runs`}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mt-2">
          {[
            { id: 'list', label: `My Habits (${habits.length})` },
            { id: 'create', label: editingHabitId ? 'Edit Habit' : '+ Create' },
            { id: 'templates', label: 'Flow Templates' },
            { id: 'log', label: `Log (${runHistory.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`habits-tab-${tab.id}`}
              onClick={() => {
                if (tab.id === 'create' && activeTab !== 'create' && !editingHabitId) {
                  setDraft(createDefaultHabitDraft());
                  setNlParsedBanner('');
                }
                setActiveTab(tab.id);
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                  : isLightTheme
                    ? 'text-slate-600 hover:bg-slate-200 border border-transparent'
                    : 'text-slate-300 hover:bg-white/10 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className="mt-1.5 text-[10px] px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
        {activeTab === 'list' && (
          <>
            {habits.length === 0 ? (
              <div className={`rounded-2xl border p-4 text-center space-y-2.5 ${cardCls}`}>
                <div className="text-2xl">✨</div>
                <div className="text-xs font-bold">Turn Maya into a proactive Flow partner</div>
                <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
                  Schedule hourly focus resets, weekday executive pulses, daily Autopilot scripts, monthly closes, or annual vision check-ins.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('templates')}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Browse 16 Templates
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHabitId(null);
                      setDraft(createDefaultHabitDraft());
                      setActiveTab('create');
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${cardCls}`}
                  >
                    + Create Custom
                  </button>
                </div>
              </div>
            ) : (
              habits.map((habit) => {
                const actionMeta = getActionMeta(habit.actionType);
                const isRunning = runningHabitId === habit.id;
                return (
                  <div
                    key={habit.id}
                    data-testid={`habit-card-${habit.id}`}
                    className={`rounded-xl border p-2.5 space-y-2 transition ${cardCls} ${!habit.enabled ? 'opacity-65' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex items-start gap-2">
                        <span className="text-base leading-none mt-0.5">{habit.icon || '✨'}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold leading-snug truncate">{habit.title}</div>
                          <div className="flex flex-wrap items-center gap-1 mt-0.5">
                            <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${getActionBadgeClasses(actionMeta.color, isLightTheme)}`}>
                              {actionMeta.badge}
                            </span>
                            <span className={`text-[10px] ${mutedCls}`}>
                              {formatHabitScheduleLabel(habit.schedule)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        title={habit.enabled ? 'Pause habit' : 'Enable habit'}
                        onClick={() => onStateChange?.(toggleHabitEnabled(habitsState, habit.id))}
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold border cursor-pointer shrink-0 ${
                          habit.enabled
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                            : 'bg-slate-500/20 text-slate-400 border-slate-500/40'
                        }`}
                      >
                        {habit.enabled ? 'ON' : 'OFF'}
                      </button>
                    </div>

                    <p className={`text-[11px] line-clamp-2 leading-relaxed ${mutedCls}`}>{habit.prompt}</p>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-cyan-400 font-medium">
                          <Clock className="w-3 h-3" />
                          {habit.enabled ? formatRelativeCountdown(habit.nextRunAt) : 'Paused'}
                        </span>
                        {habit.streakCount > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-amber-400 font-semibold">
                            <Flame className="w-3 h-3" /> {habit.streakCount}
                          </span>
                        )}
                        {habit.targetApps?.length > 0 && (
                          <span className={mutedCls}>{habit.targetApps.join(', ')}</span>
                        )}
                        {habit.connectedAppIds?.length > 0 && (
                          <span className="inline-flex flex-wrap gap-1">
                            {habit.connectedAppIds.map((cid) => (
                              <span
                                key={cid}
                                className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[9px] font-semibold"
                              >
                                {cid.replace(/_/g, ' ')}
                              </span>
                            ))}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-white/10">
                      <button
                        type="button"
                        data-testid={`habit-run-now-${habit.id}`}
                        disabled={isRunning}
                        onClick={() => onRunHabitNow?.(habit)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[10px] font-semibold cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        {isRunning ? 'Running…' : 'Run Now'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onStateChange?.(snoozeHabit(habitsState, habit.id, 30));
                          showNotice(`Snoozed "${habit.title}" 30m.`);
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] cursor-pointer ${cardCls}`}
                      >
                        <Pause className="w-3 h-3" /> 30m
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(habit)}
                        title="Edit"
                        className={`p-1 rounded-lg border cursor-pointer ${cardCls}`}
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onStateChange?.(duplicateHabit(habitsState, habit.id));
                          showNotice('Duplicated habit.');
                        }}
                        title="Duplicate"
                        className={`p-1 rounded-lg border cursor-pointer ${cardCls}`}
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onStateChange?.(deleteHabit(habitsState, habit.id));
                          showNotice('Deleted habit.');
                        }}
                        title="Delete"
                        className="p-1 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 cursor-pointer ml-auto"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {activeTab === 'create' && (
          <form onSubmit={handleSaveDraft} className="space-y-3">
            {/* Natural Language Flow Input */}
            <div className="rounded-xl border border-violet-400/35 bg-violet-500/10 p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-violet-200">
                <Wand2 className="w-3.5 h-3.5" />
                Describe your habit in plain English
              </div>
              <div className="flex gap-1.5">
                <input
                  data-testid="habits-nl-input"
                  value={nlInput}
                  onChange={(e) => setNlInput(e.target.value)}
                  placeholder="Every weekday at 8:30 AM give me an executive pulse on Contango and Liquid"
                  className={`flex-1 min-w-0 rounded-lg border px-2.5 py-1.5 text-[11px] ${inputCls}`}
                />
                <button
                  type="button"
                  data-testid="habits-nl-parse-btn"
                  onClick={handleParseNl}
                  className="px-2.5 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-white text-[11px] font-semibold cursor-pointer shrink-0 flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" /> Auto-Fill
                </button>
              </div>
              {nlParsedBanner && (
                <div className="text-[10px] text-emerald-300 flex items-center gap-1">
                  <Check className="w-3 h-3" /> {nlParsedBanner}
                </div>
              )}
            </div>

            <div className="grid grid-cols-[52px_1fr] gap-2">
              <input
                value={draft.icon}
                onChange={(e) => setDraft({ ...draft, icon: e.target.value })}
                className={`rounded-lg border px-2 py-1.5 text-center text-sm ${inputCls}`}
                aria-label="Habit icon"
              />
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Habit title (e.g. Morning Executive Pulse)"
                className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                required
              />
            </div>

            <div>
              <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>What should Maya do?</label>
              <textarea
                rows={3}
                value={draft.prompt}
                onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
                placeholder="Instructions for Maya when this habit triggers..."
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[11px] resize-none ${inputCls}`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Action Type</label>
                <select
                  value={draft.actionType}
                  onChange={(e) => setDraft({ ...draft, actionType: e.target.value })}
                  className={`w-full rounded-lg border px-2 py-1.5 text-[11px] ${inputCls}`}
                >
                  {HABIT_ACTION_TYPES.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Tone</label>
                <select
                  value={draft.tone}
                  onChange={(e) => setDraft({ ...draft, tone: e.target.value })}
                  className={`w-full rounded-lg border px-2 py-1.5 text-[11px] ${inputCls}`}
                >
                  {HABIT_TONES.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Recurrence */}
            <div className={`rounded-xl border p-2.5 space-y-2 ${cardCls}`}>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Frequency</label>
                  <select
                    data-testid="habits-frequency-select"
                    value={draft.schedule.frequency}
                    onChange={(e) =>
                      setDraft({ ...draft, schedule: { ...draft.schedule, frequency: e.target.value } })
                    }
                    className={`w-full rounded-lg border px-2 py-1.5 text-[11px] ${inputCls}`}
                  >
                    {HABIT_FREQUENCIES.map((f) => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </select>
                </div>

                {draft.schedule.frequency === 'once' && (
                  <div>
                    <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Run At</label>
                    <input
                      type="datetime-local"
                      value={draft.schedule.runAt ? draft.schedule.runAt.slice(0, 16) : ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: {
                            ...draft.schedule,
                            runAt: e.target.value ? new Date(e.target.value).toISOString() : '',
                          },
                        })
                      }
                      className={`w-full rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                    />
                  </div>
                )}

                {draft.schedule.frequency === 'interval' && (
                  <div>
                    <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Every (minutes)</label>
                    <input
                      type="number"
                      min={5}
                      max={10080}
                      value={draft.schedule.intervalMinutes}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: { ...draft.schedule, intervalMinutes: Number(e.target.value || 60) },
                        })
                      }
                      className={`w-full rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                    />
                  </div>
                )}

                {draft.schedule.frequency === 'hourly' && (
                  <div>
                    <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Minute of Hour</label>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={draft.schedule.minuteOfHour}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: { ...draft.schedule, minuteOfHour: Number(e.target.value || 0) },
                        })
                      }
                      className={`w-full rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                    />
                  </div>
                )}

                {['daily', 'weekly', 'monthly', 'annually'].includes(draft.schedule.frequency) && (
                  <div>
                    <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Time</label>
                    <input
                      type="time"
                      value={draft.schedule.timeOfDay}
                      onChange={(e) =>
                        setDraft({ ...draft, schedule: { ...draft.schedule, timeOfDay: e.target.value } })
                      }
                      className={`w-full rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                    />
                  </div>
                )}
              </div>

              {draft.schedule.frequency === 'daily' && (
                <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.schedule.weekdaysOnly)}
                    onChange={(e) =>
                      setDraft({ ...draft, schedule: { ...draft.schedule, weekdaysOnly: e.target.checked } })
                    }
                  />
                  Weekdays only (Mon–Fri)
                </label>
              )}

              {draft.schedule.frequency === 'weekly' && (
                <div className="flex flex-wrap gap-1">
                  {HABIT_DAY_LABELS.map((label, idx) => {
                    const active = draft.schedule.daysOfWeek?.includes(idx);
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => handleToggleDay(idx)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                          active
                            ? 'bg-cyan-500/25 border-cyan-400/50 text-cyan-200'
                            : 'border-white/15 text-slate-400 hover:bg-white/5'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}

              {draft.schedule.frequency === 'monthly' && (
                <div className="flex items-center gap-2 text-[11px]">
                  <span className={mutedCls}>Day:</span>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    disabled={draft.schedule.dayOfMonth === 'last'}
                    value={draft.schedule.dayOfMonth === 'last' ? 28 : draft.schedule.dayOfMonth}
                    onChange={(e) =>
                      setDraft({ ...draft, schedule: { ...draft.schedule, dayOfMonth: Number(e.target.value || 1) } })
                    }
                    className={`w-16 rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                  />
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.schedule.dayOfMonth === 'last'}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: { ...draft.schedule, dayOfMonth: e.target.checked ? 'last' : 1 },
                        })
                      }
                    />
                    Last day of month
                  </label>
                </div>
              )}

              {draft.schedule.frequency === 'annually' && (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={draft.schedule.monthOfYear}
                    onChange={(e) =>
                      setDraft({ ...draft, schedule: { ...draft.schedule, monthOfYear: Number(e.target.value || 1) } })
                    }
                    className={`rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                  >
                    {HABIT_MONTH_LABELS.map((m, i) => (
                      <option key={m} value={i + 1}>{m}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={draft.schedule.dayOfMonth === 'last' ? 28 : draft.schedule.dayOfMonth}
                    onChange={(e) =>
                      setDraft({ ...draft, schedule: { ...draft.schedule, dayOfMonth: Number(e.target.value || 1) } })
                    }
                    className={`rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                  />
                </div>
              )}

              {/* Quiet hours */}
              <div className="pt-1.5 border-t border-white/10 space-y-1.5">
                <label className="inline-flex items-center gap-1.5 text-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.schedule.quietHours?.enabled)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        schedule: {
                          ...draft.schedule,
                          quietHours: { ...draft.schedule.quietHours, enabled: e.target.checked },
                        },
                      })
                    }
                  />
                  Quiet Hours (defer overnight runs)
                </label>
                {draft.schedule.quietHours?.enabled && (
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <input
                      type="time"
                      value={draft.schedule.quietHours.start}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: {
                            ...draft.schedule,
                            quietHours: { ...draft.schedule.quietHours, start: e.target.value },
                          },
                        })
                      }
                      className={`rounded border px-1.5 py-0.5 ${inputCls}`}
                    />
                    <span className={mutedCls}>to</span>
                    <input
                      type="time"
                      value={draft.schedule.quietHours.end}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: {
                            ...draft.schedule,
                            quietHours: { ...draft.schedule.quietHours, end: e.target.value },
                          },
                        })
                      }
                      className={`rounded border px-1.5 py-0.5 ${inputCls}`}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Target Apps */}
            <div className="space-y-2">
              <div>
                <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>sentAIent Ecosystem Apps</label>
                <div className="flex flex-wrap gap-1">
                  {HABIT_TARGET_APPS.map((app) => {
                    const active = draft.targetApps?.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => handleToggleApp(app.id)}
                        className={`px-2 py-0.5 rounded-full text-[10px] border cursor-pointer ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 font-semibold'
                            : 'border-white/15 text-slate-400 hover:bg-white/5'
                        }`}
                      >
                        {app.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className={`text-[10px] font-semibold ${mutedCls}`}>Connected External Apps &amp; Institutions</label>
                  {onOpenConnections && (
                    <button
                      type="button"
                      onClick={onOpenConnections}
                      className="text-[10px] font-semibold text-emerald-300 hover:text-emerald-200 cursor-pointer"
                    >
                      Manage Apps →
                    </button>
                  )}
                </div>
                {connectedApps.length === 0 ? (
                  <div className={`text-[10px] rounded-lg border border-dashed px-2.5 py-1.5 ${cardCls} ${mutedCls}`}>
                    No external apps connected yet. Connect brokerages, banks, or calendars in <strong>Apps</strong> to pull live data into this habit.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {connectedApps.map((item) => {
                      const active = draft.connectedAppIds?.includes(item.appId);
                      return (
                        <button
                          key={item.appId}
                          type="button"
                          onClick={() => {
                            const cur = Array.isArray(draft.connectedAppIds) ? draft.connectedAppIds : [];
                            const next = cur.includes(item.appId) ? cur.filter((x) => x !== item.appId) : [...cur, item.appId];
                            setDraft({ ...draft, connectedAppIds: next });
                          }}
                          className={`px-2 py-0.5 rounded-full text-[10px] border cursor-pointer inline-flex items-center gap-1 ${
                            active
                              ? 'bg-cyan-500/25 border-cyan-400/55 text-cyan-100 font-semibold'
                              : 'border-white/15 text-slate-300 hover:bg-white/5'
                          }`}
                        >
                          <span>{item.spec?.icon || '🔌'}</span>
                          <span>{item.spec?.shortName || item.appId}</span>
                          <span className={`text-[8px] px-1 rounded ${item.mode === 'live' ? 'bg-emerald-500/30 text-emerald-200' : 'bg-amber-500/25 text-amber-200'}`}>
                            {item.mode}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Avatar Expression / Pose / Delivery */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Expression</label>
                <select
                  value={draft.expressionId}
                  onChange={(e) => setDraft({ ...draft, expressionId: e.target.value })}
                  className={`w-full rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                >
                  {EXPRESSION_OPTIONS.map((ex) => (
                    <option key={ex} value={ex}>{ex}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Body Pose</label>
                <select
                  value={draft.bodyPoseId}
                  onChange={(e) => setDraft({ ...draft, bodyPoseId: e.target.value })}
                  className={`w-full rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                >
                  {POSE_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.speakAloud)}
                  onChange={(e) => setDraft({ ...draft, speakAloud: e.target.checked })}
                />
                Speak aloud
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.notifyBrowser)}
                  onChange={(e) => setDraft({ ...draft, notifyBrowser: e.target.checked })}
                />
                <Bell className="w-3 h-3" /> Browser alert
              </label>
            </div>

            <div>
              <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Optional HTTPS Webhook URL</label>
              <input
                type="url"
                value={draft.webhookUrl || ''}
                onChange={(e) => setDraft({ ...draft, webhookUrl: e.target.value })}
                placeholder="https://hooks.example.com/maya-habit"
                className={`w-full rounded-lg border px-2.5 py-1 text-[11px] ${inputCls}`}
              />
            </div>

            {/* Next 3 Runs Preview */}
            <div
              data-testid="habits-next-runs-preview"
              className={`rounded-xl border p-2 space-y-1 ${cardCls}`}
            >
              <div className="text-[10px] font-semibold text-cyan-400">Next 3 Scheduled Runs</div>
              {upcomingPreview.length === 0 ? (
                <div className={`text-[10px] ${mutedCls}`}>No upcoming runs</div>
              ) : (
                upcomingPreview.map((iso) => (
                  <div key={iso} className="text-[10px] flex items-center justify-between gap-2">
                    <span>{new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                    <span className={mutedCls}>{formatRelativeCountdown(iso)}</span>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                data-testid="habits-save-btn"
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-xs font-bold cursor-pointer"
              >
                {editingHabitId ? 'Save Changes' : 'Schedule Habit'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingHabitId(null);
                  setActiveTab('list');
                }}
                className={`px-3 py-2 rounded-xl border text-xs cursor-pointer ${cardCls}`}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {activeTab === 'templates' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1">
              {HABIT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setTemplateCategory(cat.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border cursor-pointer ${
                    templateCategory === cat.id
                      ? 'bg-cyan-500/25 border-cyan-400/50 text-cyan-200'
                      : 'border-white/15 text-slate-400 hover:bg-white/5'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {filteredTemplates.map((tpl) => {
              const actionMeta = getActionMeta(tpl.actionType);
              return (
                <div key={tpl.id} className={`rounded-xl border p-2.5 space-y-1.5 ${cardCls}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="text-base leading-none">{tpl.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{tpl.title}</div>
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${getActionBadgeClasses(actionMeta.color, isLightTheme)}`}>
                            {actionMeta.badge}
                          </span>
                          <span className={`text-[10px] ${mutedCls}`}>{formatHabitScheduleLabel(tpl.schedule)}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`habit-install-${tpl.id}`}
                      onClick={() => {
                        const next = installHabitTemplate(habitsState, tpl.id);
                        onStateChange?.(next);
                        setActiveTab('list');
                        showNotice(`Installed "${tpl.title}"!`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200 text-[10px] font-semibold cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  </div>
                  <p className={`text-[10px] leading-relaxed ${mutedCls}`}>{tpl.description}</p>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'log' && (
          <div className="space-y-2">
            {runHistory.length === 0 ? (
              <div className={`rounded-xl border p-4 text-center text-[11px] ${cardCls} ${mutedCls}`}>
                <History className="w-5 h-5 mx-auto mb-1 opacity-60" />
                No habit runs yet. Hit <strong>Run Now</strong> on any habit to see Maya execute it live.
              </div>
            ) : (
              runHistory.map((entry) => (
                <div key={entry.id} className={`rounded-xl border p-2.5 space-y-1 ${cardCls}`}>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold truncate">{entry.habitTitle}</span>
                    <span
                      className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full border shrink-0 ${
                        entry.status === 'error'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      }`}
                    >
                      {entry.trigger} · {entry.status}
                    </span>
                  </div>
                  {entry.summary && <p className={`text-[10px] leading-relaxed line-clamp-3 ${mutedCls}`}>{entry.summary}</p>}
                  <div className={`text-[9px] ${mutedCls}`}>
                    {new Date(entry.ranAt).toLocaleString()}
                    {entry.appsContacted?.length > 0 ? ` · Apps: ${entry.appsContacted.join(', ')}` : ''}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
