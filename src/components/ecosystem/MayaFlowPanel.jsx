import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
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
} from '../../services/mayaFlowEngine';
import { executeConnectedAppAction } from '../../services/mayaConnectedApps';

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'approvals', label: 'Approvals' },
  { id: 'automations', label: 'Triggers & Recipes' },
  { id: 'missions', label: 'Missions' },
  { id: 'memory', label: 'Memory' },
  { id: 'inbound', label: 'Inbound' },
  { id: 'privacy', label: 'Privacy' },
];

export default function MayaFlowPanel({
  flowState,
  habitsState,
  connectionsState,
  onStateChange,
  onSpeakBriefing,
  onSendToChat,
  onApproveAndExecute,
  isLightTheme = false,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('today');
  const [siloFilter, setSiloFilter] = useState('all');
  const [inboundSender, setInboundSender] = useState('');
  const [inboundSubject, setInboundSubject] = useState('');
  const [inboundBody, setInboundBody] = useState('');
  const [newCommitment, setNewCommitment] = useState('');
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonRole, setNewPersonRole] = useState('');
  const [newFactLabel, setNewFactLabel] = useState('');
  const [newFactValue, setNewFactValue] = useState('');
  const [newFactSilo, setNewFactSilo] = useState('personal');
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');

  const showNotice = (msg) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((p) => (p === msg ? '' : p)), 3000);
  };

  const pendingCount = getPendingApprovalsCount(flowState);
  const paused = Boolean(flowState?.privacy?.masterKillSwitch);
  const digest = useMemo(
    () => buildTodayDigest({ habitsState, connectionsState, flowState }),
    [habitsState, connectionsState, flowState]
  );

  const visibleFeed = (flowState?.feedItems || []).filter((f) => !f.dismissed);
  const pendingApprovals = (flowState?.approvals || []).filter((a) => a.status === 'pending');
  const resolvedApprovals = (flowState?.approvals || []).filter((a) => a.status !== 'pending');

  const filterBySilo = (items) =>
    siloFilter === 'all' ? items : items.filter((i) => i.silo === siloFilter);

  const handleApprove = async (item) => {
    setBusyId(item.id);
    try {
      let summary = `Approved & executed ${item.appName}:${item.operation}.`;
      if (onApproveAndExecute) {
        const res = await onApproveAndExecute(item);
        if (res?.summary) summary = res.summary;
      } else {
        const res = await executeConnectedAppAction({
          appId: item.appId,
          operation: item.operation,
          approved: true,
          params: { body: item.draftText },
          state: connectionsState,
        });
        if (res?.summary) summary = res.summary;
      }
      onStateChange?.(resolveApproval(flowState, item.id, 'approved', summary));
      showNotice(`Approved: ${item.title}`);
    } finally {
      setBusyId('');
    }
  };

  const handleRunRecipe = async (recipeId) => {
    setBusyId(recipeId);
    try {
      const res = await runRecipeExecution(flowState, recipeId, {
        connectionsState,
        executeAppFn: executeConnectedAppAction,
      });
      onStateChange?.(res.state);
      showNotice('Recipe completed — review Feed & Approvals!');
    } finally {
      setBusyId('');
    }
  };

  const handleInboundSubmit = (e) => {
    e?.preventDefault?.();
    if (!inboundBody.trim() && !inboundSubject.trim()) return;
    const res = ingestInboundMessage(flowState, {
      channel: 'email',
      sender: inboundSender.trim() || 'Forwarded',
      subject: inboundSubject.trim(),
      body: inboundBody.trim(),
    });
    onStateChange?.(res.state);
    setInboundSender('');
    setInboundSubject('');
    setInboundBody('');
    showNotice(res.classified.summary);
  };

  const handleExport = () => {
    try {
      const blob = new Blob([exportSanitizedFlowJson(flowState)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maya-flow-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice('Exported sanitized Flow JSON (private_local excluded).');
    } catch {
      showNotice('Export failed.');
    }
  };

  const surfaceCls = isLightTheme ? 'bg-slate-50 text-slate-900' : 'bg-slate-950/95 text-slate-100';
  const cardCls = isLightTheme
    ? 'bg-white border-slate-200 text-slate-900'
    : 'bg-white/[0.04] border-white/10 text-slate-100';
  const inputCls = isLightTheme
    ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
    : 'bg-black/45 border-white/15 text-white placeholder:text-slate-500';
  const mutedCls = isLightTheme ? 'text-slate-500' : 'text-slate-400';

  return (
    <div data-testid="maya-flow-panel" className={`flex-1 min-h-0 flex flex-col overflow-hidden ${surfaceCls}`}>
      {/* Header */}
      <div className={`px-3.5 py-2.5 border-b shrink-0 ${isLightTheme ? 'border-slate-200 bg-white' : 'border-amber-400/20 bg-black/40'}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 via-rose-500 to-violet-500 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold leading-tight truncate flex items-center gap-1.5">
                <span>Maya Flow</span>
                <span
                  data-testid="flow-status-pill"
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${
                    paused
                      ? 'bg-rose-500/20 text-rose-300 border-rose-400/45'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45'
                  }`}
                >
                  {paused ? 'PAUSED' : 'ON'}
                </span>
              </div>
              <p className={`text-[10px] truncate ${mutedCls}`}>Chief-of-Staff Feed, Approvals, Recipes &amp; Privacy</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="flow-play-briefing-btn"
              onClick={() => onSpeakBriefing?.(digest.audioScript)}
              title="Play Morning Audio Briefing"
              className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[10px] font-semibold cursor-pointer inline-flex items-center gap-1"
            >
              <Headphones className="w-3 h-3" /> Play
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Flow panel"
                className={`p-1.5 rounded-lg cursor-pointer ${isLightTheme ? 'hover:bg-slate-200 text-slate-600' : 'hover:bg-white/10 text-slate-300'}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Tabs */}
        <div className="flex items-center gap-1 mt-2 overflow-x-auto pb-0.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`flow-tab-${t.id}`}
              onClick={() => setActiveTab(t.id)}
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer inline-flex items-center gap-1 transition ${
                activeTab === t.id
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/45'
                  : isLightTheme
                    ? 'text-slate-600 hover:bg-slate-200 border border-transparent'
                    : 'text-slate-300 hover:bg-white/10 border border-transparent'
              }`}
            >
              <span>{t.label}</span>
              {t.id === 'approvals' && pendingCount > 0 && (
                <span className="px-1 rounded-full bg-amber-400 text-slate-950 text-[8px] font-bold">{pendingCount}</span>
              )}
            </button>
          ))}
        </div>

        {notice && (
          <div className="mt-1.5 text-[10px] px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
            {notice}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
        {activeTab === 'today' && (
          <div className="space-y-2.5">
            <div className="rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/15 via-rose-500/10 to-violet-500/15 p-3 space-y-1.5">
              <div className="text-xs font-bold">{digest.greeting} — Today Digest</div>
              <p className="text-[11px] leading-relaxed text-slate-200">{digest.headline}</p>
              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onSpeakBriefing?.(digest.audioScript)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Headphones className="w-3 h-3" /> Play Audio Commute Brief
                </button>
                {onSendToChat && (
                  <button
                    type="button"
                    onClick={() => onSendToChat(`✨ **Today Digest**\n${digest.headline}`)}
                    className="px-2 py-1 rounded-lg border border-white/20 text-[10px] font-semibold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Share in Chat
                  </button>
                )}
              </div>
            </div>

            {digest.anomalies.map((a) => (
              <div
                key={a.id}
                className={`rounded-xl border p-2.5 text-[11px] space-y-0.5 ${
                  a.severity === 'urgent' ? 'bg-rose-500/15 border-rose-400/40 text-rose-100' : 'bg-amber-500/10 border-amber-400/35 text-amber-100'
                }`}
              >
                <div className="font-bold flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> {a.title}
                </div>
                <p className="text-[10px] opacity-90">{a.summary}</p>
              </div>
            ))}

            {digest.cards.map((c) => (
              <div key={c.id} className={`rounded-xl border p-2.5 ${cardCls}`}>
                <div className="text-xs font-bold">{c.title}</div>
                <p className={`text-[10px] mt-0.5 ${mutedCls}`}>{c.summary}</p>
              </div>
            ))}

            {visibleFeed.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Recent Flow Feed</div>
                {visibleFeed.slice(0, 12).map((f) => (
                  <div key={f.id} className={`rounded-xl border p-2.5 space-y-1 ${cardCls}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[11px] font-bold">{f.title}</div>
                      <button
                        type="button"
                        onClick={() => onStateChange?.(dismissFeedItem(flowState, f.id))}
                        className="text-slate-400 hover:text-white cursor-pointer"
                        title="Dismiss"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <p className={`text-[10px] leading-relaxed ${mutedCls}`}>{f.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'approvals' && (
          <div data-testid="flow-approvals-list" className="space-y-2">
            {pendingApprovals.length === 0 ? (
              <div className={`rounded-xl border p-4 text-center text-[11px] ${cardCls} ${mutedCls}`}>
                <CheckCircle2 className="w-5 h-5 mx-auto mb-1 text-emerald-400" />
                Zero pending actions. Write &amp; financial steps staged by Triggers, Recipes, or Inbound appear here.
              </div>
            ) : (
              pendingApprovals.map((item) => (
                <div key={item.id} className={`rounded-xl border p-2.5 space-y-2 ${cardCls}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold">{item.title}</div>
                      <div className="flex items-center gap-1 mt-0.5 text-[9px]">
                        <span className="px-1.5 py-0.5 rounded-full bg-white/10 font-semibold">{item.appName}</span>
                        <span className={`px-1.5 py-0.5 rounded-full font-bold uppercase ${item.riskLevel === 'financial_sensitive' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-200'}`}>
                          {item.riskLevel.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                    <span className={`text-[9px] ${mutedCls}`}>{item.source}</span>
                  </div>
                  <textarea
                    rows={2}
                    value={item.draftText}
                    onChange={(e) => onStateChange?.(updateApprovalDraft(flowState, item.id, e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1 text-[10px] resize-none ${inputCls}`}
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      data-testid={`flow-approve-${item.id}`}
                      disabled={busyId === item.id}
                      onClick={() => handleApprove(item)}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-bold cursor-pointer"
                    >
                      {busyId === item.id ? 'Executing…' : 'Approve & Run'}
                    </button>
                    <button
                      type="button"
                      data-testid={`flow-reject-${item.id}`}
                      onClick={() => {
                        onStateChange?.(resolveApproval(flowState, item.id, 'rejected', 'Rejected by user.'));
                        showNotice('Action rejected.');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-rose-500/35 text-rose-300 text-[10px] font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}

            {resolvedApprovals.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <div className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Resolved History</div>
                {resolvedApprovals.slice(0, 8).map((r) => (
                  <div key={r.id} className={`rounded-lg border px-2.5 py-1.5 text-[10px] ${cardCls}`}>
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold truncate">{r.title}</span>
                      <span className={r.status === 'approved' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>{r.status}</span>
                    </div>
                    {r.executionSummary && <div className={`text-[9px] mt-0.5 truncate ${mutedCls}`}>{r.executionSummary}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'automations' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold flex items-center gap-1 text-amber-300">
                <Activity className="w-3.5 h-3.5" /> Event &amp; Threshold Triggers
              </div>
              {(flowState?.triggers || []).map((t) => (
                <div key={t.id} className={`rounded-xl border p-2.5 space-y-1.5 ${cardCls} ${!t.enabled ? 'opacity-60' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{t.name}</div>
                      <div className={`text-[10px] ${mutedCls}`}>
                        {t.appId.replace(/_/g, ' ')} · {t.operator} {t.threshold}{t.unit} · Fired {t.fireCount || 0}×
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStateChange?.(toggleTrigger(flowState, t.id))}
                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold border cursor-pointer ${t.enabled ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' : 'text-slate-400 border-slate-500/40'}`}
                    >
                      {t.enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      data-testid={`flow-simulate-trigger-${t.id}`}
                      onClick={() => {
                        const res = evaluateTriggerNow(flowState, t.id);
                        onStateChange?.(res.state);
                        showNotice(res.fired ? `Fired "${t.name}"! Check Feed & Approvals.` : 'Below threshold.');
                      }}
                      className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Zap className="w-3 h-3" /> Simulate Trigger
                    </button>
                    <button
                      type="button"
                      onClick={() => onStateChange?.(deleteTrigger(flowState, t.id))}
                      className="p-1 rounded-lg border border-white/10 text-rose-300 ml-auto cursor-pointer"
                      title="Delete trigger"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 pt-1 border-t border-white/10">
              <div className="text-[11px] font-bold flex items-center gap-1 text-cyan-300">
                <Sparkles className="w-3.5 h-3.5" /> Multi-Step Recipes (Read → Reason → Act)
              </div>
              {(flowState?.recipes || []).map((r) => (
                <div key={r.id} className={`rounded-xl border p-2.5 space-y-1.5 ${cardCls}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold">{r.icon} {r.name}</div>
                      <p className={`text-[10px] mt-0.5 ${mutedCls}`}>{r.description}</p>
                    </div>
                    <button
                      type="button"
                      data-testid={`flow-run-recipe-${r.id}`}
                      disabled={busyId === r.id}
                      onClick={() => handleRunRecipe(r.id)}
                      className="px-2 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-semibold cursor-pointer inline-flex items-center gap-1 shrink-0"
                    >
                      <Play className="w-3 h-3" /> {busyId === r.id ? 'Running…' : 'Run Recipe'}
                    </button>
                  </div>
                  <div className={`text-[9px] ${mutedCls}`}>
                    {r.steps.length} steps · Ran {r.runCount || 0}×
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'missions' && (
          <div className="space-y-2.5">
            <div className="flex gap-1.5">
              <input
                value={newMissionTitle}
                onChange={(e) => setNewMissionTitle(e.target.value)}
                placeholder="Add a long-term goal or mission..."
                className={`flex-1 min-w-0 rounded-lg border px-2.5 py-1.5 text-[11px] ${inputCls}`}
              />
              <button
                type="button"
                onClick={() => {
                  if (!newMissionTitle.trim()) return;
                  onStateChange?.(upsertMission(flowState, { title: newMissionTitle.trim() }));
                  setNewMissionTitle('');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-violet-500 text-white text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {(flowState?.missions || []).map((m) => {
              const pct = computeMissionPercent(m);
              return (
                <div key={m.id} className={`rounded-xl border p-2.5 space-y-2 ${cardCls}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold flex items-center gap-1">
                        <span>{m.icon}</span>
                        <span className="truncate">{m.title}</span>
                      </div>
                      <div className={`text-[10px] ${mutedCls}`}>
                        {m.currentValue} / {m.targetValue} {m.unit} · Target {m.targetDate}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span data-testid={`flow-mission-pct-${m.id}`} className="text-xs font-bold text-cyan-400">{pct}%</span>
                      <button type="button" onClick={() => onStateChange?.(deleteMission(flowState, m.id))} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="space-y-1">
                    {(m.milestones || []).map((ms) => (
                      <label key={ms.id} className="flex items-center gap-2 text-[10px] cursor-pointer">
                        <input
                          type="checkbox"
                          data-testid={`flow-milestone-${m.id}-${ms.id}`}
                          checked={Boolean(ms.done)}
                          onChange={() => onStateChange?.(toggleMissionMilestone(flowState, m.id, ms.id))}
                        />
                        <span className={ms.done ? 'line-through opacity-60' : ''}>{ms.title}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 pt-1 border-t border-white/10 text-[10px]">
                    <span className={mutedCls}>Update {m.unit}:</span>
                    <input
                      type="number"
                      defaultValue={m.currentValue}
                      onBlur={(e) => onStateChange?.(updateMissionProgress(flowState, m.id, Number(e.target.value)))}
                      className={`w-20 rounded border px-1.5 py-0.5 text-[10px] ${inputCls}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'memory' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1">
              {['all', ...MEMORY_SILOS].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSiloFilter(s)}
                  className={`px-2 py-0.5 rounded-full text-[9px] font-semibold border cursor-pointer capitalize ${siloFilter === s ? 'bg-violet-500/25 border-violet-400/50 text-violet-200' : 'border-white/15 text-slate-400'}`}
                >
                  {s.replace('_', ' ')}
                </button>
              ))}
            </div>

            <div className={`rounded-xl border p-2.5 space-y-1.5 ${cardCls}`}>
              <div className="text-[11px] font-bold flex items-center gap-1 text-amber-300">
                <Target className="w-3.5 h-3.5" /> Open Commitments &amp; Loops
              </div>
              <div className="flex gap-1.5">
                <input
                  value={newCommitment}
                  onChange={(e) => setNewCommitment(e.target.value)}
                  placeholder="Add commitment (auto-captured from chat too)"
                  className={`flex-1 min-w-0 rounded-lg border px-2 py-1 text-[10px] ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newCommitment.trim()) return;
                    onStateChange?.(addCommitment(flowState, { text: newCommitment, silo: siloFilter === 'all' ? 'work' : siloFilter }));
                    setNewCommitment('');
                  }}
                  className="px-2 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>
              {filterBySilo(flowState?.memoryGraph?.commitments || []).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 text-[10px] bg-black/20 rounded-lg px-2 py-1">
                  <button
                    type="button"
                    onClick={() => onStateChange?.(setCommitmentStatus(flowState, c.id, c.status === 'done' ? 'open' : 'done'))}
                    className={`flex-1 text-left cursor-pointer ${c.status === 'done' ? 'line-through opacity-55' : ''}`}
                  >
                    {c.text} <span className={`text-[9px] ${mutedCls}`}>({c.silo})</span>
                  </button>
                  <button type="button" onClick={() => onStateChange?.(deleteCommitment(flowState, c.id))} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <div className={`rounded-xl border p-2.5 space-y-1.5 ${cardCls}`}>
              <div className="text-[11px] font-bold flex items-center gap-1 text-cyan-300">
                <Brain className="w-3.5 h-3.5" /> People Directory
              </div>
              <div className="grid grid-cols-[1fr_1fr_auto] gap-1">
                <input value={newPersonName} onChange={(e) => setNewPersonName(e.target.value)} placeholder="Name" className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`} />
                <input value={newPersonRole} onChange={(e) => setNewPersonRole(e.target.value)} placeholder="Role" className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`} />
                <button
                  type="button"
                  onClick={() => {
                    if (!newPersonName.trim()) return;
                    onStateChange?.(upsertPerson(flowState, { name: newPersonName, role: newPersonRole, silo: siloFilter === 'all' ? 'work' : siloFilter }));
                    setNewPersonName('');
                    setNewPersonRole('');
                  }}
                  className="px-2 py-1 rounded-lg bg-cyan-500 text-slate-950 text-[10px] font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>
              {filterBySilo(flowState?.memoryGraph?.people || []).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 text-[10px] bg-black/20 rounded-lg px-2 py-1">
                  <span className="truncate"><strong>{p.name}</strong> {p.role ? `· ${p.role}` : ''} <span className={mutedCls}>({p.silo})</span></span>
                  <button type="button" onClick={() => onStateChange?.(deletePerson(flowState, p.id))} className="text-slate-400 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>

            <div className={`rounded-xl border p-2.5 space-y-1.5 ${cardCls}`}>
              <div className="text-[11px] font-bold flex items-center gap-1 text-emerald-300">
                <Lock className="w-3.5 h-3.5" /> Siloed Facts (private_local stays off LLM)
              </div>
              <div className="grid grid-cols-2 gap-1">
                <input value={newFactLabel} onChange={(e) => setNewFactLabel(e.target.value)} placeholder="Label" className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`} />
                <select value={newFactSilo} onChange={(e) => setNewFactSilo(e.target.value)} className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`}>
                  {MEMORY_SILOS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex gap-1">
                <input value={newFactValue} onChange={(e) => setNewFactValue(e.target.value)} placeholder="Fact value" className={`flex-1 rounded-lg border px-2 py-1 text-[10px] ${inputCls}`} />
                <button
                  type="button"
                  onClick={() => {
                    if (!newFactLabel.trim() || !newFactValue.trim()) return;
                    onStateChange?.(upsertMemoryFact(flowState, { label: newFactLabel, value: newFactValue, silo: newFactSilo }));
                    setNewFactLabel('');
                    setNewFactValue('');
                  }}
                  className="px-2 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold cursor-pointer"
                >
                  Save
                </button>
              </div>
              {filterBySilo(flowState?.memoryGraph?.facts || []).map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-2 text-[10px] bg-black/20 rounded-lg px-2 py-1">
                  <span className="truncate"><strong>{f.label}:</strong> {f.value} <span className={mutedCls}>({f.silo})</span></span>
                  <button type="button" onClick={() => onStateChange?.(deleteMemoryFact(flowState, f.id))} className="text-slate-400 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'inbound' && (
          <div className="space-y-2.5">
            <div className={`rounded-xl border p-2.5 text-[10px] space-y-1 ${cardCls}`}>
              <div className="font-bold flex items-center gap-1 text-cyan-300">
                <Inbox className="w-3.5 h-3.5" /> Forward Anything to Maya
              </div>
              <p className={mutedCls}>
                POST webhook endpoint: <code className="text-emerald-300">/api/maya-inbound</code> — or paste any receipt, flight confirmation, NDA, or note below to auto-classify &amp; queue.
              </p>
            </div>
            <form onSubmit={handleInboundSubmit} className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <input value={inboundSender} onChange={(e) => setInboundSender(e.target.value)} placeholder="Sender / Vendor" className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`} />
                <input value={inboundSubject} onChange={(e) => setInboundSubject(e.target.value)} placeholder="Subject" className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`} />
              </div>
              <textarea
                data-testid="flow-inbound-body"
                rows={3}
                value={inboundBody}
                onChange={(e) => setInboundBody(e.target.value)}
                placeholder="Paste receipt, flight confirmation, NDA, or meeting note..."
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[11px] resize-none ${inputCls}`}
              />
              <button
                type="submit"
                data-testid="flow-inbound-submit"
                className="w-full py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-xs font-bold cursor-pointer"
              >
                Process &amp; File
              </button>
            </form>

            <div className="space-y-1.5">
              {(flowState?.inboundItems || []).map((item) => (
                <div key={item.id} className={`rounded-xl border p-2.5 space-y-1 ${cardCls}`}>
                  <div className="flex justify-between gap-2 text-[11px]">
                    <span className="font-bold truncate">{item.subject || item.sender}</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 text-[9px] font-semibold capitalize">{item.category.replace('_', ' ')}</span>
                  </div>
                  <p className={`text-[10px] ${mutedCls}`}>{item.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="space-y-2.5">
            <div className={`rounded-xl border p-3 space-y-2 ${paused ? 'bg-rose-500/15 border-rose-400/45' : cardCls}`}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    {paused ? <Pause className="w-4 h-4 text-rose-400" /> : <ShieldCheck className="w-4 h-4 text-emerald-400" />}
                    Master Kill Switch
                  </div>
                  <p className={`text-[10px] ${mutedCls}`}>
                    Instantly halts all scheduled Habits, browser loops, and 24/7 server cron runs.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="flow-kill-switch-toggle"
                  onClick={() => onStateChange?.(toggleMasterKillSwitch(flowState))}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer shrink-0 ${paused ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'}`}
                >
                  {paused ? 'Resume All' : 'Pause All'}
                </button>
              </div>
            </div>

            <div className={`rounded-xl border p-3 space-y-2 text-[11px] ${cardCls}`}>
              <div className="font-bold">Retention &amp; Isolation</div>
              <div className="flex items-center justify-between">
                <span className={mutedCls}>Cached snapshot retention</span>
                <select
                  value={flowState?.privacy?.retentionHours ?? 24}
                  onChange={(e) => onStateChange?.(updatePrivacySettings(flowState, { retentionHours: Number(e.target.value) }))}
                  className={`rounded border px-2 py-1 text-[10px] ${inputCls}`}
                >
                  <option value={0}>Zero Retention</option>
                  <option value={1}>1 Hour</option>
                  <option value={24}>24 Hours</option>
                  <option value={168}>7 Days</option>
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-[10px]">
                <input
                  type="checkbox"
                  checked={flowState?.privacy?.siloIsolation !== false}
                  onChange={(e) => onStateChange?.(updatePrivacySettings(flowState, { siloIsolation: e.target.checked }))}
                />
                Strict memory silo isolation (Work / Personal / Mi Amor / private_local)
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[10px]">
                <input
                  type="checkbox"
                  checked={flowState?.privacy?.localOnlyFinancials !== false}
                  onChange={(e) => onStateChange?.(updatePrivacySettings(flowState, { localOnlyFinancials: e.target.checked }))}
                />
                Keep raw financial credentials strictly local-only
              </label>
            </div>

            <div className={`rounded-xl border p-3 text-[10px] space-y-1 ${cardCls}`}>
              <div className="font-bold text-cyan-300 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> 24/7 Server Cron Schedule</div>
              <p className={mutedCls}>
                Configured in Netlify Functions (<code>maya-habits-cron</code> · <code>*/15 * * * *</code>). Respects Master Kill Switch even when your browser is closed.
              </p>
              {flowState?.privacy?.lastPurgedAt && (
                <p className="text-emerald-300">Last cache purge: {new Date(flowState.privacy.lastPurgedAt).toLocaleString()}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="flow-purge-cache-btn"
                onClick={() => {
                  onStateChange?.(purgeExternalCache(flowState));
                  showNotice('Purged external feed & inbound cache.');
                }}
                className="py-2 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/15 text-[10px] font-bold cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Purge Cache
              </button>
              <button
                type="button"
                onClick={handleExport}
                className={`py-2 rounded-lg border text-[10px] font-bold cursor-pointer inline-flex items-center justify-center gap-1 ${cardCls}`}
              >
                <Download className="w-3.5 h-3.5" /> Export Sanitized
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
