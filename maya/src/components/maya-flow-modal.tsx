"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Brain,
  Check,
  CheckCircle2,
  Download,
  Headphones,
  Inbox,
  Lock,
  Pause,
  Play,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  MEMORY_SILOS,
  addCommitment,
  buildTodayDigest,
  computeMissionPercent,
  deleteCommitment,
  deleteMemoryFact,
  deleteMission,
  deletePerson,
  deleteTrigger,
  dismissFeedItem,
  evaluateTriggerNow,
  exportSanitizedFlowJson,
  getPendingApprovalsCount,
  ingestInboundMessage,
  purgeExternalCache,
  resolveApproval,
  runRecipeExecution,
  setCommitmentStatus,
  toggleMasterKillSwitch,
  toggleMissionMilestone,
  toggleTrigger,
  updateApprovalDraft,
  updateMissionProgress,
  updatePrivacySettings,
  upsertMemoryFact,
  upsertMission,
  upsertPerson,
  type MayaFlowState,
  type MemorySilo,
  type FlowApprovalItem,
} from "@/lib/maya-flow-engine";
import { executeConnectedAppAction, type MayaConnectedAppsState } from "@/lib/maya-connected-apps";
import type { MayaHabitsState } from "@/lib/maya-habits";

const TABS = [
  { id: "today", label: "Today" },
  { id: "approvals", label: "Approvals" },
  { id: "automations", label: "Triggers & Recipes" },
  { id: "missions", label: "Missions" },
  { id: "memory", label: "Memory" },
  { id: "inbound", label: "Inbound" },
  { id: "privacy", label: "Privacy" },
] as const;

type FlowTabId = (typeof TABS)[number]["id"];

interface MayaFlowModalProps {
  isOpen: boolean;
  onClose: () => void;
  flowState: MayaFlowState;
  habitsState: MayaHabitsState;
  connectionsState: MayaConnectedAppsState;
  onStateChange: (next: MayaFlowState) => void;
  onSpeakBriefing?: (script: string) => void;
  onSendToChat?: (summary: string) => void;
}

export default function MayaFlowModal({
  isOpen,
  onClose,
  flowState,
  habitsState,
  connectionsState,
  onStateChange,
  onSpeakBriefing,
  onSendToChat,
}: MayaFlowModalProps) {
  const [activeTab, setActiveTab] = useState<FlowTabId>("today");
  const [siloFilter, setSiloFilter] = useState<MemorySilo | "all">("all");
  const [inboundSender, setInboundSender] = useState("");
  const [inboundSubject, setInboundSubject] = useState("");
  const [inboundBody, setInboundBody] = useState("");
  const [newCommitment, setNewCommitment] = useState("");
  const [newPersonName, setNewPersonName] = useState("");
  const [newPersonRole, setNewPersonRole] = useState("");
  const [newFactLabel, setNewFactLabel] = useState("");
  const [newFactValue, setNewFactValue] = useState("");
  const [newFactSilo, setNewFactSilo] = useState<MemorySilo>("personal");
  const [newMissionTitle, setNewMissionTitle] = useState("");
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");

  const digest = useMemo(
    () => buildTodayDigest({ habitsState, connectionsState, flowState }),
    [habitsState, connectionsState, flowState]
  );

  if (!isOpen) return null;

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((p) => (p === msg ? "" : p)), 3000);
  };

  const pendingCount = getPendingApprovalsCount(flowState);
  const paused = Boolean(flowState.privacy?.masterKillSwitch);
  const visibleFeed = (flowState.feedItems || []).filter((f) => !f.dismissed);
  const pendingApprovals = (flowState.approvals || []).filter((a) => a.status === "pending");
  const resolvedApprovals = (flowState.approvals || []).filter((a) => a.status !== "pending");
  const filterBySilo = <T extends { silo: MemorySilo }>(items: T[]) =>
    siloFilter === "all" ? items : items.filter((i) => i.silo === siloFilter);

  const handleApprove = async (item: FlowApprovalItem) => {
    setBusyId(item.id);
    try {
      const res = await executeConnectedAppAction({
        appId: item.appId,
        operation: item.operation,
        approved: true,
        params: { body: item.draftText },
        state: connectionsState,
      });
      onStateChange(resolveApproval(flowState, item.id, "approved", res?.summary || "Approved & executed."));
      showNotice(`Approved: ${item.title}`);
    } finally {
      setBusyId("");
    }
  };

  const handleRunRecipe = async (recipeId: string) => {
    setBusyId(recipeId);
    try {
      const res = await runRecipeExecution(flowState, recipeId, {
        connectionsState,
        executeAppFn: (args) =>
          executeConnectedAppAction({
            appId: args.appId,
            state: connectionsState,
          }),
      });
      onStateChange(res.state);
      showNotice("Recipe completed — check Feed & Approvals!");
    } finally {
      setBusyId("");
    }
  };

  const handleExport = () => {
    try {
      const blob = new Blob([exportSanitizedFlowJson(flowState)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `maya-flow-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice("Exported sanitized Flow JSON.");
    } catch {
      showNotice("Export failed.");
    }
  };

  return (
    <div
      data-testid="maya-studio-flow-modal"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] rounded-2xl border border-amber-400/35 bg-slate-950 text-slate-100 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-white/10 bg-black/40">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-rose-500 to-violet-500 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <span>Maya Flow Command Center</span>
                  <span
                    data-testid="studio-flow-status-pill"
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      paused ? "bg-rose-500/20 text-rose-300 border-rose-400/45" : "bg-emerald-500/20 text-emerald-300 border-emerald-400/45"
                    }`}
                  >
                    {paused ? "PAUSED" : "AUTONOMOUS ON"}
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 truncate">Synced with Ask Maya via shared local storage</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onSpeakBriefing?.(digest.audioScript)}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Headphones className="w-3.5 h-3.5" /> Play Briefing
              </button>
              <button type="button" onClick={onClose} aria-label="Close Flow modal" className="p-2 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-0.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`studio-flow-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === t.id ? "bg-amber-500/25 text-amber-200 border border-amber-400/45" : "text-slate-300 hover:bg-white/10 border border-transparent"
                }`}
              >
                <span>{t.label}</span>
                {t.id === "approvals" && pendingCount > 0 && (
                  <span className="px-1.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold">{pendingCount}</span>
                )}
              </button>
            ))}
          </div>

          {notice && <div className="mt-2 text-xs px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">{notice}</div>}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3">
          {activeTab === "today" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/15 via-rose-500/10 to-violet-500/15 p-4 space-y-2">
                <div className="text-sm font-bold">{digest.greeting} — Today Digest</div>
                <p className="text-xs text-slate-200 leading-relaxed">{digest.headline}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => onSpeakBriefing?.(digest.audioScript)} className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                    <Headphones className="w-3.5 h-3.5" /> Play Audio Commute Brief
                  </button>
                  {onSendToChat && (
                    <button type="button" onClick={() => onSendToChat(`✨ **Today Digest**\n${digest.headline}`)} className="px-3 py-1.5 rounded-lg border border-white/20 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                      <Send className="w-3.5 h-3.5" /> Send to Chat
                    </button>
                  )}
                </div>
              </div>
              {digest.anomalies.map((a) => (
                <div key={a.id} className={`rounded-xl border p-3 text-xs ${a.severity === "urgent" ? "bg-rose-500/15 border-rose-400/40 text-rose-100" : "bg-amber-500/10 border-amber-400/35 text-amber-100"}`}>
                  <div className="font-bold flex items-center gap-1.5"><ShieldAlert className="w-4 h-4" /> {a.title}</div>
                  <p className="text-[11px] opacity-90 mt-0.5">{a.summary}</p>
                </div>
              ))}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {digest.cards.map((c) => (
                  <div key={c.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                    <div className="text-xs font-bold">{c.title}</div>
                    <p className="text-[11px] text-slate-400 mt-1">{c.summary}</p>
                  </div>
                ))}
              </div>
              {visibleFeed.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Recent Flow Feed</div>
                  {visibleFeed.slice(0, 12).map((f) => (
                    <div key={f.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold">{f.title}</div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{f.summary}</p>
                      </div>
                      <button type="button" onClick={() => onStateChange(dismissFeedItem(flowState, f.id))} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "approvals" && (
            <div className="space-y-2.5">
              {pendingApprovals.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-xs text-slate-400">
                  <CheckCircle2 className="w-6 h-6 mx-auto mb-1 text-emerald-400" />
                  Zero pending actions.
                </div>
              ) : (
                pendingApprovals.map((item) => (
                  <div key={item.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold">{item.title}</div>
                        <div className="text-[10px] text-slate-400">{item.appName} · {item.riskLevel.replace("_", " ")} · {item.source}</div>
                      </div>
                    </div>
                    <textarea rows={2} value={item.draftText} onChange={(e) => onStateChange(updateApprovalDraft(flowState, item.id, e.target.value))} className="w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white" />
                    <div className="flex gap-2">
                      <button type="button" disabled={busyId === item.id} onClick={() => handleApprove(item)} className="flex-1 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer">{busyId === item.id ? "Executing…" : "Approve & Run"}</button>
                      <button type="button" onClick={() => { onStateChange(resolveApproval(flowState, item.id, "rejected", "Rejected by user.")); showNotice("Action rejected."); }} className="px-4 py-1.5 rounded-lg border border-rose-500/35 text-rose-300 text-xs font-semibold cursor-pointer">Reject</button>
                    </div>
                  </div>
                ))
              )}
              {resolvedApprovals.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <div className="text-[11px] font-bold uppercase text-slate-400">Resolved History</div>
                  {resolvedApprovals.slice(0, 8).map((r) => (
                    <div key={r.id} className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs flex justify-between gap-2">
                      <span className="truncate">{r.title}</span>
                      <span className={r.status === "approved" ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>{r.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "automations" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5"><Activity className="w-4 h-4" /> Event &amp; Threshold Triggers</div>
                {flowState.triggers.map((t) => (
                  <div key={t.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold">{t.name}</div>
                      <div className="text-[11px] text-slate-400">{t.appId.replace(/_/g, " ")} · {t.operator} {t.threshold}{t.unit} · Fired {t.fireCount || 0}×</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => { const res = evaluateTriggerNow(flowState, t.id); onStateChange(res.state); showNotice(res.fired ? `Fired "${t.name}"!` : "Below threshold."); }} className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"><Zap className="w-3 h-3" /> Simulate</button>
                      <button type="button" onClick={() => onStateChange(toggleTrigger(flowState, t.id))} className={`px-2 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${t.enabled ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40" : "text-slate-400 border-slate-500/40"}`}>{t.enabled ? "ON" : "OFF"}</button>
                      <button type="button" onClick={() => onStateChange(deleteTrigger(flowState, t.id))} className="p-1 text-rose-300 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> Multi-Step Recipes</div>
                {flowState.recipes.map((r) => (
                  <div key={r.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold">{r.icon} {r.name}</div>
                      <p className="text-[11px] text-slate-400">{r.description}</p>
                    </div>
                    <button type="button" disabled={busyId === r.id} onClick={() => handleRunRecipe(r.id)} className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 shrink-0"><Play className="w-3 h-3" /> Run</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "missions" && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input value={newMissionTitle} onChange={(e) => setNewMissionTitle(e.target.value)} placeholder="Add a long-term goal or mission..." className="flex-1 rounded-lg border border-white/15 bg-black/45 px-3 py-2 text-xs text-white" />
                <button type="button" onClick={() => { if (!newMissionTitle.trim()) return; onStateChange(upsertMission(flowState, { title: newMissionTitle.trim() })); setNewMissionTitle(""); }} className="px-3 py-2 rounded-lg bg-violet-500 text-white text-xs font-bold cursor-pointer"><Plus className="w-4 h-4" /></button>
              </div>
              {flowState.missions.map((m) => {
                const pct = computeMissionPercent(m);
                return (
                  <div key={m.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold">{m.icon} {m.title}</div>
                        <div className="text-[11px] text-slate-400">{m.currentValue} / {m.targetValue} {m.unit} · Target {m.targetDate}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-cyan-400">{pct}%</span>
                        <button type="button" onClick={() => onStateChange(deleteMission(flowState, m.id))} className="text-slate-400 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-cyan-400 to-violet-500" style={{ width: `${pct}%` }} /></div>
                    <div className="space-y-1">
                      {m.milestones.map((ms) => (
                        <label key={ms.id} className="flex items-center gap-2 text-xs cursor-pointer">
                          <input type="checkbox" checked={ms.done} onChange={() => onStateChange(toggleMissionMilestone(flowState, m.id, ms.id))} />
                          <span className={ms.done ? "line-through opacity-60" : ""}>{ms.title}</span>
                        </label>
                      ))}
                    </div>
                    <input type="number" defaultValue={m.currentValue} onBlur={(e) => onStateChange(updateMissionProgress(flowState, m.id, Number(e.target.value)))} className="w-24 rounded border border-white/15 bg-black/45 px-2 py-1 text-xs" />
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "memory" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(["all", ...MEMORY_SILOS] as const).map((s) => (
                  <button key={s} type="button" onClick={() => setSiloFilter(s)} className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer capitalize ${siloFilter === s ? "bg-violet-500/25 border-violet-400/50 text-violet-200" : "border-white/15 text-slate-400"}`}>{s.replace("_", " ")}</button>
                ))}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-2">
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5"><Target className="w-4 h-4" /> Open Commitments</div>
                <div className="flex gap-2">
                  <input value={newCommitment} onChange={(e) => setNewCommitment(e.target.value)} placeholder="Add commitment..." className="flex-1 rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs" />
                  <button type="button" onClick={() => { if (!newCommitment.trim()) return; onStateChange(addCommitment(flowState, { text: newCommitment, silo: siloFilter === "all" ? "work" : siloFilter })); setNewCommitment(""); }} className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer">Add</button>
                </div>
                {filterBySilo(flowState.memoryGraph.commitments).map((c) => (
                  <div key={c.id} className="flex justify-between gap-2 text-xs bg-black/25 rounded-lg px-2.5 py-1.5">
                    <button type="button" onClick={() => onStateChange(setCommitmentStatus(flowState, c.id, c.status === "done" ? "open" : "done"))} className={`text-left cursor-pointer ${c.status === "done" ? "line-through opacity-55" : ""}`}>{c.text} ({c.silo})</button>
                    <button type="button" onClick={() => onStateChange(deleteCommitment(flowState, c.id))} className="text-slate-400 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-2">
                <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5"><Brain className="w-4 h-4" /> People Directory</div>
                <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                  <input value={newPersonName} onChange={(e) => setNewPersonName(e.target.value)} placeholder="Name" className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs" />
                  <input value={newPersonRole} onChange={(e) => setNewPersonRole(e.target.value)} placeholder="Role" className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs" />
                  <button type="button" onClick={() => { if (!newPersonName.trim()) return; onStateChange(upsertPerson(flowState, { name: newPersonName, role: newPersonRole, silo: siloFilter === "all" ? "work" : siloFilter })); setNewPersonName(""); setNewPersonRole(""); }} className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer">Add</button>
                </div>
                {filterBySilo(flowState.memoryGraph.people).map((p) => (
                  <div key={p.id} className="flex justify-between gap-2 text-xs bg-black/25 rounded-lg px-2.5 py-1.5">
                    <span><strong>{p.name}</strong> {p.role ? `· ${p.role}` : ""} ({p.silo})</span>
                    <button type="button" onClick={() => onStateChange(deletePerson(flowState, p.id))} className="text-slate-400 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-2">
                <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5"><Lock className="w-4 h-4" /> Siloed Facts</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <input value={newFactLabel} onChange={(e) => setNewFactLabel(e.target.value)} placeholder="Label" className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs" />
                  <input value={newFactValue} onChange={(e) => setNewFactValue(e.target.value)} placeholder="Value" className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs" />
                  <select value={newFactSilo} onChange={(e) => setNewFactSilo(e.target.value as MemorySilo)} className="rounded-lg border border-white/15 bg-black/45 px-2 py-1.5 text-xs">
                    {MEMORY_SILOS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <button type="button" onClick={() => { if (!newFactLabel.trim() || !newFactValue.trim()) return; onStateChange(upsertMemoryFact(flowState, { label: newFactLabel, value: newFactValue, silo: newFactSilo })); setNewFactLabel(""); setNewFactValue(""); }} className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer">Save Fact</button>
                {filterBySilo(flowState.memoryGraph.facts).map((f) => (
                  <div key={f.id} className="flex justify-between gap-2 text-xs bg-black/25 rounded-lg px-2.5 py-1.5">
                    <span><strong>{f.label}:</strong> {f.value} ({f.silo})</span>
                    <button type="button" onClick={() => onStateChange(deleteMemoryFact(flowState, f.id))} className="text-slate-400 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "inbound" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-slate-300">
                <span className="font-bold text-cyan-300 inline-flex items-center gap-1"><Inbox className="w-4 h-4" /> Forward Anything to Maya</span> — Endpoint: <code>/api/maya-inbound</code>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!inboundBody.trim() && !inboundSubject.trim()) return;
                  const res = ingestInboundMessage(flowState, { channel: "email", sender: inboundSender || "Forwarded", subject: inboundSubject, body: inboundBody });
                  onStateChange(res.state);
                  setInboundSender("");
                  setInboundSubject("");
                  setInboundBody("");
                  showNotice(res.classified.summary);
                }}
                className="space-y-2"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input value={inboundSender} onChange={(e) => setInboundSender(e.target.value)} placeholder="Sender / Vendor" className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs" />
                  <input value={inboundSubject} onChange={(e) => setInboundSubject(e.target.value)} placeholder="Subject" className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs" />
                </div>
                <textarea rows={3} value={inboundBody} onChange={(e) => setInboundBody(e.target.value)} placeholder="Paste receipt, flight confirmation, NDA, or meeting note..." className="w-full rounded-lg border border-white/15 bg-black/45 px-3 py-2 text-xs text-white" />
                <button type="submit" className="w-full py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-xs font-bold cursor-pointer">Process &amp; File</button>
              </form>
              {flowState.inboundItems.map((item) => (
                <div key={item.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs space-y-1">
                  <div className="flex justify-between gap-2"><span className="font-bold">{item.subject || item.sender}</span><span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 text-[10px] capitalize">{item.category.replace("_", " ")}</span></div>
                  <p className="text-[11px] text-slate-400">{item.summary}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="space-y-3">
              <div className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${paused ? "bg-rose-500/15 border-rose-400/45" : "border-white/10 bg-white/[0.04]"}`}>
                <div>
                  <div className="text-sm font-bold flex items-center gap-1.5">{paused ? <Pause className="w-4 h-4 text-rose-400" /> : <ShieldCheck className="w-4 h-4 text-emerald-400" />} Master Kill Switch</div>
                  <p className="text-xs text-slate-400">Instantly halts all scheduled Habits and 24/7 server cron runs.</p>
                </div>
                <button type="button" onClick={() => onStateChange(toggleMasterKillSwitch(flowState))} className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${paused ? "bg-emerald-500 text-slate-950" : "bg-rose-500 text-white"}`}>{paused ? "Resume All" : "Pause All"}</button>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Cached snapshot retention</span>
                  <select value={flowState.privacy.retentionHours} onChange={(e) => onStateChange(updatePrivacySettings(flowState, { retentionHours: Number(e.target.value) }))} className="rounded border border-white/15 bg-black/45 px-2 py-1 text-xs">
                    <option value={0}>Zero Retention</option>
                    <option value={1}>1 Hour</option>
                    <option value={24}>24 Hours</option>
                    <option value={168}>7 Days</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={flowState.privacy.siloIsolation} onChange={(e) => onStateChange(updatePrivacySettings(flowState, { siloIsolation: e.target.checked }))} /> Strict silo isolation</label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={flowState.privacy.localOnlyFinancials} onChange={(e) => onStateChange(updatePrivacySettings(flowState, { localOnlyFinancials: e.target.checked }))} /> Keep financial credentials local-only</label>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-slate-300 flex items-center gap-2">
                <Check className="w-4 h-4 text-cyan-300" /> 24/7 Server Cron active: <code>maya-habits-cron</code> (<code>*/15 * * * *</code>)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => { onStateChange(purgeExternalCache(flowState)); showNotice("Purged external cache."); }} className="py-2 rounded-lg border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer">Purge External Cache</button>
                <button type="button" onClick={handleExport} className="py-2 rounded-lg border border-white/15 bg-white/5 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"><Download className="w-3.5 h-3.5" /> Export Sanitized JSON</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
