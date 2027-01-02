"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  Download,
  ExternalLink,
  History,
  Lock,
  Play,
  Plug,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  CONNECTED_APP_CATEGORIES,
  MAYA_CONNECTED_APP_CATALOG,
  MAYA_CONNECTION_BUNDLES,
  connectApp,
  connectBundleSandbox,
  disconnectApp,
  executeConnectedAppAction,
  exportConnectedAppsSanitizedJson,
  getAppsByCategory,
  getConnectedAppsList,
  syncConnectionsMetadataWithCloud,
  testAppConnection,
  updateAppPermissions,
  type ConnectedAppCategoryId,
  type ConnectedAppSpec,
  type MayaConnectedAppsState,
} from "@/lib/maya-connected-apps";

interface MayaConnectionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  connectionsState: MayaConnectedAppsState;
  onStateChange: (next: MayaConnectedAppsState) => void;
  onSendToChat?: (summary: string) => void;
  onCreateHabitForApp?: (spec: ConnectedAppSpec) => void;
  userId?: string;
}

export default function MayaConnectionsModal({
  isOpen,
  onClose,
  connectionsState,
  onStateChange,
  onSendToChat,
  onCreateHabitForApp,
  userId = "local_default",
}: MayaConnectionsModalProps) {
  const [activeTab, setActiveTab] = useState<"directory" | "connected" | "bundles" | "audit">("directory");
  const [categoryId, setCategoryId] = useState<ConnectedAppCategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [managingAppId, setManagingAppId] = useState<string | null>(null);
  const [draftMode, setDraftMode] = useState<"live" | "sandbox">("sandbox");
  const [draftAccountLabel, setDraftAccountLabel] = useState("");
  const [draftCreds, setDraftCreds] = useState<Record<string, string>>({});
  const [draftReadOnly, setDraftReadOnly] = useState(true);
  const [draftAllowHabits, setDraftAllowHabits] = useState(true);
  const [draftRequireApproval, setDraftRequireApproval] = useState(true);
  const [busyAction, setBusyAction] = useState("");
  const [actionResult, setActionResult] = useState<{ ok: boolean; summary: string } | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [syncing, setSyncing] = useState(false);

  const connectedList = useMemo(() => getConnectedAppsList(connectionsState), [connectionsState]);
  const connectedMap = connectionsState?.connections || {};
  const liveCount = connectedList.filter((c) => c.mode === "live").length;
  const auditLog = connectionsState?.auditLog || [];
  const filteredCatalog = useMemo(() => getAppsByCategory(categoryId, searchQuery), [categoryId, searchQuery]);
  const managingSpec = managingAppId ? MAYA_CONNECTED_APP_CATALOG.find((a) => a.id === managingAppId) || null : null;
  const managingEntry = managingAppId ? connectedMap[managingAppId] || null : null;

  if (!isOpen) return null;

  const showNotice = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg((p) => (p === msg ? "" : p)), 3200);
  };

  const openManage = (spec: ConnectedAppSpec) => {
    const existing = connectedMap[spec.id];
    setManagingAppId(spec.id);
    setDraftMode(existing?.mode || "sandbox");
    setDraftAccountLabel(existing?.accountLabel || "");
    setDraftCreds(existing?.credentials ? { ...existing.credentials } : {});
    setDraftReadOnly(existing?.readOnly ?? spec.defaultReadOnly);
    setDraftAllowHabits(existing?.allowInHabits ?? true);
    setDraftRequireApproval(existing?.requireWriteApproval ?? true);
    setActionResult(null);
  };

  const handleSave = () => {
    if (!managingSpec) return;
    const next = connectApp(connectionsState, managingSpec.id, {
      mode: draftMode,
      accountLabel: draftAccountLabel,
      credentials: draftMode === "live" ? draftCreds : {},
      readOnly: draftReadOnly,
      allowInHabits: draftAllowHabits,
      requireWriteApproval: draftRequireApproval,
    });
    onStateChange(next);
    showNotice(`Connected ${managingSpec.shortName} (${draftMode === "live" ? "Live" : "Sandbox Preview"}).`);
  };

  const handleTest = async () => {
    if (!managingSpec) return;
    setBusyAction("test");
    try {
      const res = await testAppConnection({ appId: managingSpec.id, credentials: draftCreds, mode: draftMode });
      setActionResult({ ok: res.ok, summary: res.summary });
    } finally {
      setBusyAction("");
    }
  };

  const handleQuickRead = async () => {
    if (!managingSpec) return;
    setBusyAction("read");
    try {
      const readOp = managingSpec.operations.find((o) => o.riskLevel === "read") || managingSpec.operations[0];
      const nextState = connectedMap[managingSpec.id]
        ? connectionsState
        : connectApp(connectionsState, managingSpec.id, {
            mode: draftMode,
            accountLabel: draftAccountLabel,
            credentials: draftMode === "live" ? draftCreds : {},
            readOnly: draftReadOnly,
            allowInHabits: draftAllowHabits,
            requireWriteApproval: draftRequireApproval,
          });
      if (!connectedMap[managingSpec.id]) onStateChange(nextState);
      const res = await executeConnectedAppAction({
        appId: managingSpec.id,
        operation: readOp?.id,
        mode: draftMode,
        state: nextState,
      });
      setActionResult({ ok: res.ok, summary: res.summary });
    } finally {
      setBusyAction("");
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncConnectionsMetadataWithCloud({ userId, state: connectionsState });
      if (res.synced) {
        onStateChange(res.state);
        showNotice("Synced non-secret metadata.");
      } else {
        showNotice("Saved locally (cloud sync offline).");
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleExport = () => {
    try {
      const blob = new Blob([exportConnectedAppsSanitizedJson(connectionsState)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `maya-connected-apps-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice("Exported sanitized JSON (secrets stripped).");
    } catch {
      showNotice("Export failed.");
    }
  };

  return (
    <div
      data-testid="maya-studio-connections-modal"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] rounded-2xl border border-emerald-400/35 bg-slate-950 text-slate-100 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-white/10 bg-black/40">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shrink-0">
                <Plug className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <span>Connected Apps &amp; Institutions</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                    50 Apps
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  Brokerages, banks, calendars, inbox, drive &amp; health — synced with Ask Maya
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={handleSync} disabled={syncing} title="Cloud sync metadata" className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-emerald-300 cursor-pointer">
                <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
              </button>
              <button type="button" onClick={handleExport} title="Export sanitized JSON" className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-slate-300 cursor-pointer">
                <Download className="w-4 h-4" />
              </button>
              <button type="button" onClick={onClose} aria-label="Close Connected Apps modal" className="p-2 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Connected</div>
              <div className="text-sm font-bold text-emerald-400">{connectedList.length}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Live API</div>
              <div className="text-sm font-bold text-cyan-400">{liveCount}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Sandbox Ready</div>
              <div className="text-sm font-bold text-amber-400">{connectedList.length - liveCount}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 mt-3">
            {[
              { id: "directory", label: `Directory (${MAYA_CONNECTED_APP_CATALOG.length})` },
              { id: "connected", label: `Connected (${connectedList.length})` },
              { id: "bundles", label: "Flow Bundles (4)" },
              { id: "audit", label: `Audit Log (${auditLog.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`studio-connections-tab-${t.id}`}
                onClick={() => {
                  setManagingAppId(null);
                  setActiveTab(t.id as "directory" | "connected" | "bundles" | "audit");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  activeTab === t.id
                    ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/45"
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
          {managingSpec ? (
            <div className="space-y-3">
              <button type="button" onClick={() => setManagingAppId(null)} className="text-xs text-slate-400 hover:text-cyan-300 cursor-pointer">
                ← Back
              </button>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="text-3xl leading-none">{managingSpec.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold">{managingSpec.name}</div>
                    <p className="text-xs text-slate-400 mt-0.5">{managingSpec.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 uppercase font-semibold">{managingSpec.connectionProtocol}</span>
                      {managingSpec.liveApiSupported && <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/35">Live API</span>}
                      {managingSpec.liquidRoute && (
                        <a href={managingSpec.liquidRoute} className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 inline-flex items-center gap-1">
                          Open Liquid <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {managingSpec.connectionProtocol === "oauth2" || ["slack", "notion", "github", "hubspot"].includes(managingSpec.id) ? (
                  <button
                    type="button"
                    data-testid="studio-connection-oauth-btn"
                    disabled={Boolean(busyAction)}
                    onClick={async () => {
                      setBusyAction("oauth");
                      try {
                        const res = await fetch("/api/maya-oauth", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "start_oauth", provider: managingSpec.id }),
                        });
                        const json = await res.json().catch(() => ({}));
                        if (json?.mode === "live_oauth" && json.authUrl) {
                          window.open(json.authUrl, "maya_oauth", "width=540,height=680");
                          setActionResult({ ok: true, summary: `Opened 1-click OAuth popup for ${managingSpec.name}.` });
                        } else {
                          setActionResult({ ok: true, summary: json?.setupHint || `Configure OAuth env vars for ${managingSpec.name}, or use Sandbox Preview / BYOK token below.` });
                        }
                      } catch {
                        setActionResult({ ok: true, summary: "OAuth endpoint offline in static preview. Ready for 1-click PKCE OAuth when deployed." });
                      } finally {
                        setBusyAction("");
                      }
                    }}
                    className="w-full py-2 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Plug className="w-3.5 h-3.5" />
                    {busyAction === "oauth" ? "Preparing OAuth…" : `1-Click OAuth Connect (${managingSpec.shortName})`}
                  </button>
                ) : null}

                {["plaid", "brokerage_bridge"].includes(managingSpec.connectionProtocol) && (
                  <button
                    type="button"
                    data-testid="studio-connection-plaid-link-btn"
                    disabled={Boolean(busyAction)}
                    onClick={async () => {
                      setBusyAction("plaid");
                      try {
                        const res = await fetch("/api/maya-oauth", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "plaid_link_start", userId, products: managingSpec.category === "investing" ? ["investments"] : ["auth", "transactions"] }),
                        });
                        const json = await res.json().catch(() => ({}));
                        setActionResult({ ok: true, summary: json?.summary || (json?.mode === "live_plaid" ? `Plaid Link initialized for ${managingSpec.name}.` : "Add PLAID_CLIENT_ID & PLAID_SECRET to launch live Plaid Link, or use Sandbox Preview.") });
                      } catch {
                        setActionResult({ ok: true, summary: "Plaid Link endpoint offline in static preview. Use Sandbox Preview now or open /liquid/banking when deployed." });
                      } finally {
                        setBusyAction("");
                      }
                    }}
                    className="w-full py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {busyAction === "plaid" ? "Initializing Plaid Link…" : `Launch Plaid Link (${managingSpec.shortName})`}
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setDraftMode("sandbox")} className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${draftMode === "sandbox" ? "bg-amber-500/20 border-amber-400/50 text-amber-200" : "border-white/15 text-slate-400"}`}>
                    Instant Sandbox Preview
                  </button>
                  <button type="button" onClick={() => setDraftMode("live")} className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${draftMode === "live" ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200" : "border-white/15 text-slate-400"}`}>
                    Live API / Plaid / OAuth
                  </button>
                </div>

                <input value={draftAccountLabel} onChange={(e) => setDraftAccountLabel(e.target.value)} placeholder={`Account label (e.g. My ${managingSpec.shortName})`} className="w-full rounded-lg border border-white/15 bg-black/45 px-3 py-2 text-xs text-white" />

                {draftMode === "live" && (
                  <div className="space-y-2 rounded-lg border border-white/10 bg-black/25 p-3">
                    <div className="text-[11px] text-emerald-300 flex items-center gap-1.5 font-semibold">
                      <Lock className="w-3.5 h-3.5" /> Credentials stay local-only (never exported or sent to chat)
                    </div>
                    {managingSpec.credentialFields.filter((f) => f.key !== "accountLabel").map((field) => (
                      <div key={field.key}>
                        <label className="block text-[11px] text-slate-400 mb-0.5">{field.label}</label>
                        <input
                          type={field.secret ? "password" : "text"}
                          value={draftCreds[field.key] || ""}
                          onChange={(e) => setDraftCreds({ ...draftCreds, [field.key]: e.target.value })}
                          placeholder={field.placeholder}
                          className="w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5 pt-2 border-t border-white/10 text-xs">
                  <div className="font-semibold text-cyan-300 flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Safety Controls</div>
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={draftReadOnly} onChange={(e) => setDraftReadOnly(e.target.checked)} /> Read-only default</label>
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={draftAllowHabits} onChange={(e) => setDraftAllowHabits(e.target.checked)} /> Allow Maya Habits to use this app</label>
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={draftRequireApproval} onChange={(e) => setDraftRequireApproval(e.target.checked)} /> Require explicit approval before writes</label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button type="button" onClick={handleSave} className="py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1">
                    <Check className="w-3.5 h-3.5" /> {managingEntry ? "Save" : "Connect"}
                  </button>
                  <button type="button" disabled={Boolean(busyAction)} onClick={handleQuickRead} className="py-2 rounded-lg bg-cyan-500/20 border border-cyan-400/45 text-cyan-200 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1">
                    <Play className="w-3 h-3" /> {busyAction === "read" ? "Reading…" : "Quick Read"}
                  </button>
                  <button type="button" disabled={Boolean(busyAction)} onClick={handleTest} className="py-2 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold cursor-pointer">
                    {busyAction === "test" ? "Testing…" : "Test"}
                  </button>
                  {onCreateHabitForApp && (
                    <button type="button" onClick={() => onCreateHabitForApp(managingSpec)} className="py-2 rounded-lg bg-violet-500/20 border border-violet-400/40 text-violet-200 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1">
                      <CalendarClock className="w-3.5 h-3.5" /> Habit
                    </button>
                  )}
                </div>

                {actionResult && (
                  <div className={`rounded-lg border p-3 text-xs space-y-1.5 ${actionResult.ok ? "bg-emerald-500/10 border-emerald-400/35 text-emerald-100" : "bg-rose-500/10 border-rose-400/35 text-rose-200"}`}>
                    <div>{actionResult.summary}</div>
                    {onSendToChat && (
                      <button type="button" onClick={() => onSendToChat(`${managingSpec.icon} **${managingSpec.name}**\n${actionResult.summary}`)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 cursor-pointer">
                        <Send className="w-3 h-3" /> Send to Maya Chat
                      </button>
                    )}
                  </div>
                )}

                {managingEntry && (
                  <button
                    type="button"
                    onClick={() => {
                      onStateChange(disconnectApp(connectionsState, managingSpec.id));
                      showNotice(`Disconnected ${managingSpec.shortName}.`);
                      setManagingAppId(null);
                    }}
                    className="w-full py-2 rounded-lg border border-rose-500/35 text-rose-300 hover:bg-rose-500/15 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Disconnect {managingSpec.shortName}
                  </button>
                )}
              </div>
            </div>
          ) : activeTab === "directory" ? (
            <>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Schwab, Fidelity, Chase, Amex, Google Calendar, Oura..."
                  className="w-full rounded-lg border border-white/15 bg-black/45 pl-9 pr-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CONNECTED_APP_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${categoryId === cat.id ? "bg-emerald-500/25 border-emerald-400/50 text-emerald-200" : "border-white/15 text-slate-400"}`}
                  >
                    {cat.icon} {cat.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredCatalog.map((spec) => {
                  const conn = connectedMap[spec.id];
                  return (
                    <div key={spec.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl leading-none">{spec.icon}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate flex items-center gap-1.5">
                            <span>{spec.name}</span>
                            {conn && <span className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase ${conn.mode === "live" ? "bg-emerald-500/25 text-emerald-300" : "bg-amber-500/20 text-amber-200"}`}>{conn.mode}</span>}
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">{spec.description}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openManage(spec)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer shrink-0 ${conn ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-200" : "bg-white/5 hover:bg-white/10 border-white/15 text-slate-200"}`}
                      >
                        {conn ? "Manage" : "Connect"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : activeTab === "connected" ? (
            <div className="space-y-2.5">
              {connectedList.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center space-y-2">
                  <div className="text-3xl">🔌</div>
                  <div className="text-sm font-bold">No apps connected yet</div>
                  <button type="button" onClick={() => setActiveTab("bundles")} className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-xs font-bold cursor-pointer">
                    Browse Flow Bundles
                  </button>
                </div>
              ) : (
                connectedList.map((item) => (
                  <div
                    key={item.appId}
                    data-testid={`studio-connected-card-${item.appId}`}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl">{item.spec.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.spec.name}</div>
                        <div className="text-[11px] text-slate-400">{item.accountLabel} · {item.mode === "live" ? "Live" : "Sandbox"} · {item.readOnly ? "Read-Only" : "Read/Write"}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer text-slate-300">
                        <input type="checkbox" checked={item.allowInHabits !== false} onChange={(e) => onStateChange(updateAppPermissions(connectionsState, item.appId, { allowInHabits: e.target.checked }))} />
                        Habits
                      </label>
                      <button type="button" onClick={() => openManage(item.spec)} className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[11px] font-semibold cursor-pointer">
                        Manage
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : activeTab === "bundles" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MAYA_CONNECTION_BUNDLES.map((b) => (
                <div key={b.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold">{b.icon} {b.title}</div>
                    <button
                      type="button"
                      onClick={() => {
                        onStateChange(connectBundleSandbox(connectionsState, b.id));
                        showNotice(`Activated "${b.title}" (Sandbox Preview)!`);
                        setActiveTab("connected");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-[10px] font-bold cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-3 h-3" /> Activate
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{b.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {b.appIds.map((id) => {
                      const spec = MAYA_CONNECTED_APP_CATALOG.find((a) => a.id === id);
                      return <span key={id} className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/10">{spec?.icon} {spec?.shortName || id}</span>;
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {auditLog.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-xs text-slate-400">
                  <History className="w-5 h-5 mx-auto mb-1 opacity-60" /> No connection events yet.
                </div>
              ) : (
                auditLog.map((e) => (
                  <div key={e.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold">{e.appName} · {e.operation}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 uppercase">{e.mode}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">{e.summary}</p>
                    <div className="text-[10px] text-slate-500">{new Date(e.timestamp).toLocaleString()}</div>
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
