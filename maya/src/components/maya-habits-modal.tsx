"use client";

import React, { useMemo, useRef, useState } from "react";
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
} from "lucide-react";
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
  type HabitActionType,
  type HabitCategoryId,
  type HabitFrequency,
  type HabitTone,
  type MayaHabit,
  type MayaHabitsState,
} from "@/lib/maya-habits";

const EXPRESSION_OPTIONS = ["happy", "confident", "empathetic", "excited", "thinking", "neutral"];
const POSE_OPTIONS = ["confident", "open", "relaxed", "thinking", "wave", "neutral"];

function getActionMeta(actionType: HabitActionType) {
  return HABIT_ACTION_TYPES.find((a) => a.id === actionType) || HABIT_ACTION_TYPES[0];
}

function badgeClass(color: string) {
  const map: Record<string, string> = {
    cyan: "bg-cyan-500/15 text-cyan-200 border-cyan-400/35",
    emerald: "bg-emerald-500/15 text-emerald-200 border-emerald-400/35",
    violet: "bg-violet-500/15 text-violet-200 border-violet-400/35",
    amber: "bg-amber-500/15 text-amber-200 border-amber-400/35",
    rose: "bg-rose-500/15 text-rose-200 border-rose-400/35",
    sky: "bg-sky-500/15 text-sky-200 border-sky-400/35",
  };
  return map[color] || map.cyan;
}

interface MayaHabitsModalProps {
  isOpen: boolean;
  onClose: () => void;
  habitsState: MayaHabitsState;
  onStateChange: (next: MayaHabitsState) => void;
  onRunHabitNow: (habit: MayaHabit) => void;
  runningHabitId?: string | null;
  connectedApps?: Array<{ appId: string; mode: string; spec: { icon: string; shortName: string } }>;
  onOpenConnections?: () => void;
  initialDraft?: Partial<MayaHabit> | null;
  onConsumeInitialDraft?: () => void;
  userId?: string;
}

export default function MayaHabitsModal({
  isOpen,
  onClose,
  habitsState,
  onStateChange,
  onRunHabitNow,
  runningHabitId = null,
  connectedApps = [],
  onOpenConnections,
  initialDraft = null,
  onConsumeInitialDraft,
  userId = "local_default",
}: MayaHabitsModalProps) {
  const [activeTab, setActiveTab] = useState<"list" | "create" | "templates" | "log">(initialDraft ? "create" : "list");
  const [templateCategory, setTemplateCategory] = useState<HabitCategoryId>("all");
  const [draft, setDraft] = useState<MayaHabit>(() => (initialDraft ? createDefaultHabitDraft(initialDraft) : createDefaultHabitDraft()));
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);

  React.useEffect(() => {
    if (!initialDraft) return;
    setEditingHabitId(null);
    setDraft(createDefaultHabitDraft(initialDraft));
    setActiveTab("create");
    onConsumeInitialDraft?.();
  }, [initialDraft, onConsumeInitialDraft]);
  const [nlInput, setNlInput] = useState("");
  const [nlBanner, setNlBanner] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const habits = habitsState?.habits || [];
  const runHistory = habitsState?.runHistory || [];
  const activeCount = habits.filter((h) => h.enabled).length;
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.streakCount || 0), 0);

  const nextRunSoonest = useMemo(() => {
    return (
      habits
        .filter((h) => h.enabled && h.nextRunAt)
        .map((h) => ({ title: h.title, ts: new Date(h.nextRunAt || "").getTime(), iso: h.nextRunAt || "" }))
        .filter((x) => !Number.isNaN(x.ts))
        .sort((a, b) => a.ts - b.ts)[0] || null
    );
  }, [habits]);

  const upcomingPreview = useMemo(() => previewUpcomingRuns(draft, 3), [draft]);
  const filteredTemplates = useMemo(
    () =>
      templateCategory === "all"
        ? MAYA_HABIT_TEMPLATES
        : MAYA_HABIT_TEMPLATES.filter((t) => t.category === templateCategory),
    [templateCategory]
  );

  if (!isOpen) return null;

  const showNotice = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg((prev) => (prev === msg ? "" : prev)), 3200);
  };

  const handleParseNl = () => {
    if (!nlInput.trim()) return;
    const parsed = parseNaturalLanguageHabit(nlInput);
    setDraft((prev) => ({ ...parsed, id: editingHabitId || parsed.id, webhookUrl: prev.webhookUrl || "" }));
    setNlBanner(`Auto-filled: ${formatHabitScheduleLabel(parsed.schedule)} · ${getActionMeta(parsed.actionType).label}`);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      showNotice("Add a title for this habit first.");
      return;
    }
    const next = upsertHabit(habitsState, {
      ...draft,
      id: editingHabitId || draft.id,
      title: draft.title.trim(),
      prompt: draft.prompt.trim() || `Run my ${draft.title.trim()} check-in.`,
    });
    onStateChange(next);
    setEditingHabitId(null);
    setDraft(createDefaultHabitDraft());
    setNlInput("");
    setNlBanner("");
    setActiveTab("list");
    showNotice(editingHabitId ? "Habit updated." : "Habit scheduled!");
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncHabitsWithCloud({ userId, state: habitsState });
      if (res.synced) {
        onStateChange(res.state);
        showNotice("Synced Habits with cloud.");
      } else {
        showNotice("Saved locally (cloud sync offline).");
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleExport = () => {
    try {
      const blob = new Blob([exportHabitsJson(habitsState)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `maya-habits-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice("Exported habits JSON.");
    } catch {
      showNotice("Export failed.");
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onStateChange(importHabitsJson(habitsState, text));
      showNotice("Imported habits!");
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Invalid JSON file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleToggleDay = (dayIdx: number) => {
    const cur = draft.schedule.daysOfWeek || [];
    const next = cur.includes(dayIdx) ? cur.filter((d) => d !== dayIdx) : [...cur, dayIdx].sort((a, b) => a - b);
    setDraft({ ...draft, schedule: { ...draft.schedule, daysOfWeek: next.length > 0 ? next : [dayIdx] } });
  };

  const handleToggleApp = (appId: string) => {
    const cur = draft.targetApps || [];
    setDraft({ ...draft, targetApps: cur.includes(appId) ? cur.filter((a) => a !== appId) : [...cur, appId] });
  };

  return (
    <div
      data-testid="maya-studio-habits-modal"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] rounded-2xl border border-violet-400/35 bg-slate-950 text-slate-100 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-white/10 bg-black/40">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-500 flex items-center justify-center shrink-0">
                <CalendarClock className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <span>Maya Habits</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-400/35">
                    Muse Scheduler
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  Synced across Ask Maya &amp; Maya Studio via shared local &amp; cloud storage
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={handleSync} disabled={syncing} title="Cloud sync" className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-cyan-300 cursor-pointer">
                <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
              </button>
              <button type="button" onClick={handleExport} title="Export JSON" className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-slate-300 cursor-pointer">
                <Download className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => fileInputRef.current?.click()} title="Import JSON" className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-slate-300 cursor-pointer">
                <Upload className="w-4 h-4" />
              </button>
              <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImport} />
              <button type="button" onClick={onClose} aria-label="Close Habits modal" className="p-2 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Active</div>
              <div className="text-sm font-bold text-cyan-400">{activeCount}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Best Streak</div>
              <div className="text-sm font-bold text-amber-400 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" /> {bestStreak}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Next Run</div>
              <div className="text-xs font-semibold truncate">
                {nextRunSoonest ? formatRelativeCountdown(nextRunSoonest.iso) : "No upcoming"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 mt-3">
            {[
              { id: "list", label: `My Habits (${habits.length})` },
              { id: "create", label: editingHabitId ? "Edit Habit" : "+ Create" },
              { id: "templates", label: "Muse Templates (16)" },
              { id: "log", label: `Activity Log (${runHistory.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`studio-habits-tab-${t.id}`}
                onClick={() => {
                  if (t.id === "create" && activeTab !== "create" && !editingHabitId) {
                    setDraft(createDefaultHabitDraft());
                    setNlBanner("");
                  }
                  setActiveTab(t.id as "list" | "create" | "templates" | "log");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  activeTab === t.id
                    ? "bg-cyan-500/25 text-cyan-200 border border-cyan-400/45"
                    : "text-slate-300 hover:bg-white/10 border border-transparent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {statusMsg && (
            <div className="mt-2 text-xs px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
              {statusMsg}
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3">
          {activeTab === "list" && (
            <>
              {habits.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center space-y-3">
                  <div className="text-3xl">✨</div>
                  <div className="text-sm font-bold">No scheduled habits yet</div>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Add a Muse template or describe any hourly, daily, weekly, monthly, or annual routine in plain English.
                  </p>
                  <div className="flex justify-center gap-2 pt-1">
                    <button type="button" onClick={() => setActiveTab("templates")} className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-xs font-bold cursor-pointer">
                      Browse Muse Templates
                    </button>
                    <button type="button" onClick={() => setActiveTab("create")} className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold cursor-pointer">
                      + Create Custom
                    </button>
                  </div>
                </div>
              ) : (
                habits.map((habit) => {
                  const meta = getActionMeta(habit.actionType);
                  const isRunning = runningHabitId === habit.id;
                  return (
                    <div
                      key={habit.id}
                      data-testid={`studio-habit-card-${habit.id}`}
                      className={`rounded-xl border border-white/10 bg-white/[0.04] p-3.5 space-y-2 ${!habit.enabled ? "opacity-65" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="text-lg leading-none mt-0.5">{habit.icon}</span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">{habit.title}</div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badgeClass(meta.color)}`}>
                                {meta.badge}
                              </span>
                              <span className="text-[11px] text-slate-400">{formatHabitScheduleLabel(habit.schedule)}</span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onStateChange(toggleHabitEnabled(habitsState, habit.id))}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                            habit.enabled ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40" : "bg-slate-500/20 text-slate-400 border-slate-500/40"
                          }`}
                        >
                          {habit.enabled ? "ON" : "OFF"}
                        </button>
                      </div>
                      <p className="text-xs text-slate-300/90 line-clamp-2">{habit.prompt}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-cyan-400">
                          <Clock className="w-3.5 h-3.5" /> {habit.enabled ? formatRelativeCountdown(habit.nextRunAt) : "Paused"}
                        </span>
                        {habit.streakCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                            <Flame className="w-3.5 h-3.5" /> {habit.streakCount} streak
                          </span>
                        )}
                        {habit.targetApps.length > 0 && (
                          <span className="text-slate-400">Apps: {habit.targetApps.join(", ")}</span>
                        )}
                        {(habit.connectedAppIds?.length ?? 0) > 0 && (
                          <span className="inline-flex flex-wrap gap-1">
                            {(habit.connectedAppIds || []).map((cid) => (
                              <span key={cid} className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-semibold">
                                {cid.replace(/_/g, " ")}
                              </span>
                            ))}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() => onRunHabitNow(habit)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-200 text-xs font-semibold cursor-pointer"
                        >
                          <Play className="w-3 h-3" /> {isRunning ? "Running…" : "Run Now"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onStateChange(snoozeHabit(habitsState, habit.id, 30));
                            showNotice(`Snoozed "${habit.title}" 30m.`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 text-xs cursor-pointer"
                        >
                          <Pause className="w-3 h-3" /> 30m
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHabitId(habit.id);
                            setDraft(habit);
                            setActiveTab("create");
                          }}
                          className="p-1.5 rounded-lg border border-white/15 bg-white/5 cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onStateChange(duplicateHabit(habitsState, habit.id));
                            showNotice("Duplicated habit.");
                          }}
                          className="p-1.5 rounded-lg border border-white/15 bg-white/5 cursor-pointer"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onStateChange(deleteHabit(habitsState, habit.id));
                            showNotice("Deleted habit.");
                          }}
                          className="p-1.5 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 cursor-pointer ml-auto"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}

          {activeTab === "create" && (
            <form onSubmit={handleSave} className="space-y-3">
              <div className="rounded-xl border border-violet-400/35 bg-violet-500/10 p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-violet-200">
                  <Wand2 className="w-4 h-4" /> Describe your habit in plain English
                </div>
                <div className="flex gap-2">
                  <input
                    value={nlInput}
                    onChange={(e) => setNlInput(e.target.value)}
                    placeholder="Every weekday at 8:30 AM give me an executive pulse on Contango and Liquid"
                    className="flex-1 min-w-0 rounded-lg border border-white/15 bg-black/45 px-3 py-1.5 text-xs text-white"
                  />
                  <button type="button" onClick={handleParseNl} className="px-3 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1 shrink-0">
                    <Sparkles className="w-3.5 h-3.5" /> Auto-Fill
                  </button>
                </div>
                {nlBanner && <div className="text-[11px] text-emerald-300 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> {nlBanner}</div>}
              </div>

              <div className="grid grid-cols-[56px_1fr] gap-2">
                <input value={draft.icon} onChange={(e) => setDraft({ ...draft, icon: e.target.value })} className="rounded-lg border border-white/15 bg-black/45 px-2 py-2 text-center text-sm" />
                <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Habit title" className="rounded-lg border border-white/15 bg-black/45 px-3 py-2 text-xs text-white" required />
              </div>

              <textarea rows={3} value={draft.prompt} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} placeholder="What should Maya do when this runs?" className="w-full rounded-lg border border-white/15 bg-black/45 px-3 py-2 text-xs text-white resize-none" />

              <div className="grid grid-cols-2 gap-3">
                <select value={draft.actionType} onChange={(e) => setDraft({ ...draft, actionType: e.target.value as HabitActionType })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-2 text-xs text-white">
                  {HABIT_ACTION_TYPES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
                </select>
                <select value={draft.tone} onChange={(e) => setDraft({ ...draft, tone: e.target.value as HabitTone })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-2 text-xs text-white">
                  {HABIT_TONES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-3">
                  <select value={draft.schedule.frequency} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, frequency: e.target.value as HabitFrequency } })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white">
                    {HABIT_FREQUENCIES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </select>
                  {draft.schedule.frequency === "once" && (
                    <input type="datetime-local" value={draft.schedule.runAt ? draft.schedule.runAt.slice(0, 16) : ""} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, runAt: e.target.value ? new Date(e.target.value).toISOString() : "" } })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white" />
                  )}
                  {draft.schedule.frequency === "interval" && (
                    <input type="number" min={5} max={10080} value={draft.schedule.intervalMinutes} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, intervalMinutes: Number(e.target.value || 60) } })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white" />
                  )}
                  {draft.schedule.frequency === "hourly" && (
                    <input type="number" min={0} max={59} value={draft.schedule.minuteOfHour} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, minuteOfHour: Number(e.target.value || 0) } })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white" />
                  )}
                  {["daily", "weekly", "monthly", "annually"].includes(draft.schedule.frequency) && (
                    <input type="time" value={draft.schedule.timeOfDay} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, timeOfDay: e.target.value } })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white" />
                  )}
                </div>

                {draft.schedule.frequency === "daily" && (
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input type="checkbox" checked={draft.schedule.weekdaysOnly} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, weekdaysOnly: e.target.checked } })} />
                    Weekdays only (Mon–Fri)
                  </label>
                )}

                {draft.schedule.frequency === "weekly" && (
                  <div className="flex flex-wrap gap-1.5">
                    {HABIT_DAY_LABELS.map((l, idx) => (
                      <button key={l} type="button" onClick={() => handleToggleDay(idx)} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${draft.schedule.daysOfWeek.includes(idx) ? "bg-cyan-500/25 border-cyan-400/50 text-cyan-200" : "border-white/15 text-slate-400"}`}>{l}</button>
                    ))}
                  </div>
                )}

                {draft.schedule.frequency === "monthly" && (
                  <div className="flex items-center gap-2 text-xs">
                    <input type="number" min={1} max={31} disabled={draft.schedule.dayOfMonth === "last"} value={draft.schedule.dayOfMonth === "last" ? 28 : draft.schedule.dayOfMonth} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, dayOfMonth: Number(e.target.value || 1) } })} className="w-20 rounded-lg border border-white/15 bg-black/45 px-2 py-1 text-xs" />
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={draft.schedule.dayOfMonth === "last"} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, dayOfMonth: e.target.checked ? "last" : 1 } })} />
                      Last day of month
                    </label>
                  </div>
                )}

                {draft.schedule.frequency === "annually" && (
                  <div className="grid grid-cols-2 gap-2">
                    <select value={draft.schedule.monthOfYear} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, monthOfYear: Number(e.target.value || 1) } })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs">
                      {HABIT_MONTH_LABELS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                    </select>
                    <input type="number" min={1} max={31} value={draft.schedule.dayOfMonth === "last" ? 28 : draft.schedule.dayOfMonth} onChange={(e) => setDraft({ ...draft, schedule: { ...draft.schedule, dayOfMonth: Number(e.target.value || 1) } })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs" />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {HABIT_TARGET_APPS.map((app) => (
                    <button key={app.id} type="button" onClick={() => handleToggleApp(app.id)} className={`px-2.5 py-1 rounded-full text-[11px] border cursor-pointer ${draft.targetApps.includes(app.id) ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200 font-semibold" : "border-white/15 text-slate-400"}`}>
                      {app.label}
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-semibold">Connected External Apps &amp; Institutions</span>
                    {onOpenConnections && (
                      <button type="button" onClick={onOpenConnections} className="text-emerald-300 hover:text-emerald-200 font-semibold cursor-pointer">
                        Manage Apps →
                      </button>
                    )}
                  </div>
                  {connectedApps.length === 0 ? (
                    <div className="text-[11px] text-slate-400 rounded-lg border border-dashed border-white/15 px-3 py-2">
                      Connect brokerages, banks, or calendars in <strong>Apps</strong> to attach live/sandbox data to this habit.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {connectedApps.map((item) => {
                        const active = draft.connectedAppIds?.includes(item.appId);
                        return (
                          <button
                            key={item.appId}
                            type="button"
                            onClick={() => {
                              const cur = draft.connectedAppIds || [];
                              const next = cur.includes(item.appId) ? cur.filter((x) => x !== item.appId) : [...cur, item.appId];
                              setDraft({ ...draft, connectedAppIds: next });
                            }}
                            className={`px-2.5 py-1 rounded-full text-[11px] border cursor-pointer inline-flex items-center gap-1 ${active ? "bg-cyan-500/25 border-cyan-400/55 text-cyan-100 font-semibold" : "border-white/15 text-slate-300"}`}
                          >
                            <span>{item.spec.icon}</span>
                            <span>{item.spec.shortName}</span>
                            <span className={`text-[9px] px-1 rounded ${item.mode === "live" ? "bg-emerald-500/30 text-emerald-200" : "bg-amber-500/25 text-amber-200"}`}>{item.mode}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <select value={draft.expressionId} onChange={(e) => setDraft({ ...draft, expressionId: e.target.value })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs">
                  {EXPRESSION_OPTIONS.map((ex) => <option key={ex} value={ex}>Expression: {ex}</option>)}
                </select>
                <select value={draft.bodyPoseId} onChange={(e) => setDraft({ ...draft, bodyPoseId: e.target.value })} className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs">
                  {POSE_OPTIONS.map((p) => <option key={p} value={p}>Pose: {p}</option>)}
                </select>
              </div>

              <div className="flex items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={draft.speakAloud} onChange={(e) => setDraft({ ...draft, speakAloud: e.target.checked })} /> Speak aloud</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={draft.notifyBrowser} onChange={(e) => setDraft({ ...draft, notifyBrowser: e.target.checked })} /> <Bell className="w-3.5 h-3.5" /> Browser alert</label>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1">
                <div className="text-[11px] font-semibold text-cyan-400">Next 3 Scheduled Runs</div>
                {upcomingPreview.map((iso) => (
                  <div key={iso} className="text-[11px] flex items-center justify-between text-slate-300">
                    <span>{new Date(iso).toLocaleString()}</span>
                    <span className="text-slate-400">{formatRelativeCountdown(iso)}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-xs font-bold cursor-pointer">
                  {editingHabitId ? "Save Changes" : "Schedule Habit"}
                </button>
                <button type="button" onClick={() => { setEditingHabitId(null); setActiveTab("list"); }} className="px-4 py-2 rounded-xl border border-white/15 text-xs cursor-pointer">Cancel</button>
              </div>
            </form>
          )}

          {activeTab === "templates" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {HABIT_CATEGORIES.map((cat) => (
                  <button key={cat.id} type="button" onClick={() => setTemplateCategory(cat.id)} className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${templateCategory === cat.id ? "bg-cyan-500/25 border-cyan-400/50 text-cyan-200" : "border-white/15 text-slate-400"}`}>
                    {cat.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredTemplates.map((tpl) => {
                  const meta = getActionMeta(tpl.actionType);
                  return (
                    <div key={tpl.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="text-base">{tpl.icon}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{tpl.title}</div>
                            <div className="text-[10px] text-slate-400">{formatHabitScheduleLabel(tpl.schedule)}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onStateChange(installHabitTemplate(habitsState, tpl.id));
                            setActiveTab("list");
                            showNotice(`Installed "${tpl.title}"!`);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200 text-[10px] font-semibold cursor-pointer shrink-0"
                        >
                          <Plus className="w-3 h-3" /> Add
                        </button>
                      </div>
                      <span className={`self-start text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${badgeClass(meta.color)}`}>{meta.badge}</span>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{tpl.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "log" && (
            <div className="space-y-2">
              {runHistory.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-xs text-slate-400">
                  <History className="w-5 h-5 mx-auto mb-1 opacity-60" />
                  No habit runs yet.
                </div>
              ) : (
                runHistory.map((entry) => (
                  <div key={entry.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold truncate">{entry.habitTitle}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${entry.status === "error" ? "bg-rose-500/20 text-rose-300 border-rose-400/40" : "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"}`}>
                        {entry.trigger} · {entry.status}
                      </span>
                    </div>
                    {entry.summary && <p className="text-[11px] text-slate-300 line-clamp-3">{entry.summary}</p>}
                    <div className="text-[10px] text-slate-400">{new Date(entry.ranAt).toLocaleString()}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
