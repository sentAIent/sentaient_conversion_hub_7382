"use client";

import React, { useEffect, useState } from "react";
import {
  SENTAIENT_ECOSYSTEM_APPS,
  hasInstitutionalOrAdminAccess,
  orchestrateEcosystemGoal,
  loadOrchestrationHistory,
  clearOrchestrationHistory,
  type SentAIentAppId,
  type EcosystemOrchestrationResult,
} from "@/lib/ecosystem-orchestrator";
import {
  getConnectorsForMode,
  getAdminConnector,
  loadAdminWorkspaceMode,
  saveAdminWorkspaceMode,
  loadConnectorConfigs,
  saveConnectorConfig,
  disconnectConnector,
  loadIntegrationAuditLog,
  clearIntegrationAuditLog,
  fetchServerIntegrationStatus,
  executeAdminIntegration,
  type AdminWorkspaceMode,
  type AdminConnectorId,
  type ConnectorCredentialEntry,
  type AdminIntegrationResult,
  type AdminIntegrationAuditEntry,
  type IntegrationCategory,
} from "@/lib/admin-integrations";
import type { MayaUserTier } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  X,
  Cpu,
  Layers,
  Play,
  ExternalLink,
  ShieldCheck,
  History,
  Trash2,
  Send,
  CheckCircle2,
  Lock,
  Sparkles,
  Loader2,
  Calendar,
  Mail,
  Landmark,
  Briefcase,
  User,
  Plug,
  Download,
} from "lucide-react";

export interface DigitalAdminDrawerProps {
  embedded?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  userTier?: MayaUserTier;
  onChangeTier?: (tier: MayaUserTier) => void;
  onDispatchToChat?: (summary: string) => void;
}

interface CompoundPlaybook {
  id: string;
  label: string;
  appIds: SentAIentAppId[];
  goal: string;
}

const COMPOUND_PLAYBOOKS: CompoundPlaybook[] = [
  {
    id: "real-estate-legal-tax",
    label: "Legal + Real Estate Deal Audit",
    appIds: ["sphinx", "legal", "liquid"],
    goal: "Evaluate a commercial multifamily property acquisition: run parcel & cap-rate comps, audit the purchase lease & indemnification clauses, and model GAAP Cap-Ex & tax impact.",
  },
  {
    id: "quant-tax-hedge",
    label: "Quant Market + Tax-Loss Hedge",
    appIds: ["contango", "liquid"],
    goal: "Analyze current VIX term structure & equity portfolio drawdown risk, then coordinate tax-loss harvesting and treasury rebalancing rules.",
  },
  {
    id: "fantasy-kelly-bankroll",
    label: "Fantasy Football EV + Kelly Bankroll",
    appIds: ["fantasy", "contango", "liquid"],
    goal: "Optimize weekly PPR fantasy football lineup & waiver wire EV picks, apply fractional-Kelly exposure sizing, and reconcile weekly DFS bankroll limits.",
  },
  {
    id: "compliant-marketing-launch",
    label: "Compliant Marketing Launch",
    appIds: ["autopilot", "legal", "maya"],
    goal: "Build an omnichannel growth campaign and SEO cluster using marketing best practices, verify advertising disclosures & compliance, and prepare Maya client onboarding outreach.",
  },
];

const QUICK_TIERS: { id: MayaUserTier; label: string }[] = [
  { id: "institutional", label: "Institutional" },
  { id: "admin", label: "Admin" },
  { id: "pro", label: "Pro" },
  { id: "free", label: "Free" },
];

export default function DigitalAdminDrawer({
  embedded = false,
  isOpen = false,
  onClose,
  userTier = "free",
  onChangeTier,
  onDispatchToChat,
}: DigitalAdminDrawerProps) {
  const [goal, setGoal] = useState("");
  const [selectedAppIds, setSelectedAppIds] = useState<SentAIentAppId[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [latestResult, setLatestResult] = useState<EcosystemOrchestrationResult | null>(null);
  const [history, setHistory] = useState<EcosystemOrchestrationResult[]>([]);
  const [adminTab, setAdminTab] = useState<"orchestrator" | "integrations">("orchestrator");
  const [workspaceMode, setWorkspaceMode] = useState<AdminWorkspaceMode>("business");
  const [connectorConfigs, setConnectorConfigs] = useState<Partial<Record<AdminConnectorId, ConnectorCredentialEntry>>>({});
  const [serverProviders, setServerProviders] = useState<Record<string, boolean>>({});
  const [editingConnectorId, setEditingConnectorId] = useState<AdminConnectorId | null>(null);
  const [selectedConnectorId, setSelectedConnectorId] = useState<AdminConnectorId>("liquid_banking");
  const [selectedOperation, setSelectedOperation] = useState<string>("create_plaid_link_token");
  const [actionParams, setActionParams] = useState({ to: "", subject: "", title: "", body: "", startIso: "", amount: "" });
  const [isExecutingIntegration, setIsExecutingIntegration] = useState(false);
  const [integrationResult, setIntegrationResult] = useState<AdminIntegrationResult | null>(null);
  const [integrationAudit, setIntegrationAudit] = useState<AdminIntegrationAuditEntry[]>([]);

  useEffect(() => {
    const stored = loadOrchestrationHistory();
    setHistory(stored);
    if (stored.length > 0 && !latestResult) {
      setLatestResult(stored[0]);
    }
    setWorkspaceMode(loadAdminWorkspaceMode());
    setConnectorConfigs(loadConnectorConfigs());
    setIntegrationAudit(loadIntegrationAuditLog());
    fetchServerIntegrationStatus().then((p) => setServerProviders(p)).catch(() => {});
  }, [isOpen, embedded]);

  if (!embedded && !isOpen) {
    return null;
  }

  const activeTier: MayaUserTier = userTier || "free";
  const unlocked = hasInstitutionalOrAdminAccess(activeTier);

  const toggleAppPin = (appId: SentAIentAppId) => {
    setSelectedAppIds((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]
    );
  };

  const runOrchestration = async (
    directiveText: string,
    overrideApps?: SentAIentAppId[]
  ) => {
    const cleanGoal = directiveText.trim();
    if (!cleanGoal) return;
    setIsRunning(true);
    try {
      const explicitIds =
        overrideApps && overrideApps.length > 0
          ? overrideApps
          : selectedAppIds.length > 0
          ? selectedAppIds
          : undefined;
      const result = await orchestrateEcosystemGoal({
        goal: cleanGoal,
        userTier: activeTier,
        explicitAppIds: explicitIds,
      });
      setLatestResult(result);
      setHistory(loadOrchestrationHistory());
    } finally {
      setIsRunning(false);
    }
  };

  const handlePlaybookClick = async (playbook: CompoundPlaybook) => {
    setGoal(playbook.goal);
    setSelectedAppIds(playbook.appIds);
    await runOrchestration(playbook.goal, playbook.appIds);
  };

  const handleClearHistory = () => {
    clearOrchestrationHistory();
    setHistory([]);
    setLatestResult(null);
  };

  const formatChatBriefing = (res: EcosystemOrchestrationResult) => {
    const stepLines = res.steps
      .map((s) => `${s.stepNumber}. [${s.appName}] ${s.action}: ${s.summary}`)
      .join("\n");
    return `Multi-App Orchestration Briefing (${res.appsUsed.join(" -> ")}):\nGoal: ${res.goal}\n${stepLines}\n\nSummary: ${res.cohesiveBriefing}`;
  };

  const modeConnectors = getConnectorsForMode(workspaceMode);
  const activeConnectorSpec = getAdminConnector(selectedConnectorId) || modeConnectors[0];

  const isConnectorServerActive = (id: AdminConnectorId): boolean => {
    if (id === "google_calendar") return Boolean(serverProviders.google_calendar);
    if (id === "microsoft_calendar" || id === "outlook_mail") return Boolean(serverProviders.microsoft_graph);
    if (id === "gmail") return Boolean(serverProviders.gmail);
    if (id === "transactional_email") return Boolean(serverProviders.resend || serverProviders.sendgrid);
    if (id === "liquid_banking") return Boolean(serverProviders.plaid);
    if (id === "stripe_billing") return Boolean(serverProviders.stripe);
    if (id === "slack") return Boolean(serverProviders.slack);
    if (id === "hubspot") return Boolean(serverProviders.hubspot);
    if (id === "notion") return Boolean(serverProviders.notion);
    if (id === "linear_jira") return Boolean(serverProviders.linear);
    return Boolean(serverProviders[id]);
  };

  const handleRunIntegration = async (approved = false) => {
    setIsExecutingIntegration(true);
    try {
      const res = await executeAdminIntegration({
        connectorId: selectedConnectorId,
        operation: selectedOperation,
        workspaceMode,
        approved,
        params: {
          to: actionParams.to || undefined,
          subject: actionParams.subject || undefined,
          title: actionParams.title || undefined,
          body: actionParams.body || undefined,
          startIso: actionParams.startIso || undefined,
          amount: actionParams.amount || undefined,
        },
      });
      setIntegrationResult(res);
      setIntegrationAudit(loadIntegrationAuditLog());
    } finally {
      setIsExecutingIntegration(false);
    }
  };

  const categoryMeta: Record<IntegrationCategory, { label: string }> = {
    calendar: { label: "Calendars & Scheduling" },
    email: { label: "Email & Executive Messaging" },
    banking_finance: { label: "Banks & Finance via Liquid" },
    business_software: { label: "Business Software & Webhooks" },
  };

  return (
    <div
      className={cn(
        "bg-slate-950/95 backdrop-blur-xl border border-cyan-500/30 rounded-2xl shadow-2xl text-slate-100 flex flex-col overflow-hidden",
        embedded
          ? "w-full mb-6"
          : "fixed right-4 top-20 bottom-24 w-[440px] max-w-[92vw] z-50"
      )}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyan-500/20 bg-gradient-to-r from-slate-900 via-cyan-950/30 to-slate-900 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white truncate flex items-center gap-1.5">
              <span>Maya Digital Admin</span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                14 Apps
              </span>
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              Institutional Multi-App Orchestrator & Executive Bridge
            </p>
          </div>
        </div>
        {!embedded && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close Digital Admin"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Top Hub Switcher */}
      <div className="px-4 py-2 border-b border-slate-800/80 bg-slate-900/60 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAdminTab("orchestrator")}
          className={cn(
            "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer",
            adminTab === "orchestrator"
              ? "bg-cyan-500 text-slate-950"
              : "bg-slate-800/70 text-slate-300 hover:bg-slate-800"
          )}
        >
          14-App Orchestrator
        </button>
        <button
          type="button"
          onClick={() => setAdminTab("integrations")}
          className={cn(
            "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer",
            adminTab === "integrations"
              ? "bg-emerald-500 text-slate-950"
              : "bg-slate-800/70 text-slate-300 hover:bg-slate-800"
          )}
        >
          <Plug className="w-3 h-3" />
          Connected Software &amp; Liquid Banking
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {adminTab === "integrations" ? (
          <div className="space-y-4">
            {/* Personal vs Business Admin Mode */}
            <div className="rounded-xl p-3 bg-slate-900/80 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                <div className="font-bold text-white">Personal &amp; Business Digital Admin Scope</div>
                <div className="text-[11px] text-slate-400">
                  Write &amp; financial actions require explicit approval before dispatch.
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setWorkspaceMode(saveAdminWorkspaceMode("personal"))}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer",
                    workspaceMode === "personal"
                      ? "bg-cyan-500 text-slate-950 border-cyan-300"
                      : "bg-slate-950 text-slate-300 border-slate-700"
                  )}
                >
                  <User className="w-3 h-3" /> Personal
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspaceMode(saveAdminWorkspaceMode("business"))}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer",
                    workspaceMode === "business"
                      ? "bg-emerald-500 text-slate-950 border-emerald-300"
                      : "bg-slate-950 text-slate-300 border-slate-700"
                  )}
                >
                  <Briefcase className="w-3 h-3" /> Business
                </button>
              </div>
            </div>

            {/* Connectors Grouped by Category */}
            {(["calendar", "email", "banking_finance", "business_software"] as IntegrationCategory[]).map((cat) => {
              const items = modeConnectors.filter((c) => c.category === cat);
              if (items.length === 0) return null;
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    {cat === "calendar" && <Calendar className="w-3.5 h-3.5 text-cyan-400" />}
                    {cat === "email" && <Mail className="w-3.5 h-3.5 text-indigo-400" />}
                    {cat === "banking_finance" && <Landmark className="w-3.5 h-3.5 text-emerald-400" />}
                    {cat === "business_software" && <Briefcase className="w-3.5 h-3.5 text-amber-400" />}
                    <span>{categoryMeta[cat].label}</span>
                  </div>
                  <div className={cn("grid gap-2", embedded ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1")}>
                    {items.map((conn) => {
                      const saved = connectorConfigs[conn.id];
                      const hasByok = Boolean(
                        saved && (saved.accessToken || saved.apiKey || saved.webhookUrl || saved.plaidAccessToken || saved.accountLabel)
                      );
                      const srvActive = isConnectorServerActive(conn.id);
                      const isEditing = editingConnectorId === conn.id;
                      return (
                        <div key={conn.id} className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">{conn.name}</div>
                              <div className="text-[10px] text-slate-400 line-clamp-2">{conn.description}</div>
                            </div>
                            <span
                              className={cn(
                                "text-[9px] font-mono px-1.5 py-0.5 rounded shrink-0 border",
                                srvActive || hasByok
                                  ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                                  : "bg-slate-800 border-slate-700 text-slate-400"
                              )}
                            >
                              {srvActive ? "SERVER LIVE" : hasByok ? "BYOK SAVED" : "READY"}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedConnectorId(conn.id);
                                setSelectedOperation(conn.operations[0]?.id || "list_events");
                              }}
                              className="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/30 text-cyan-200 text-[10px] font-semibold cursor-pointer"
                            >
                              Use Action
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingConnectorId(isEditing ? null : conn.id)}
                              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold cursor-pointer"
                            >
                              {isEditing ? "Hide Config" : "Connect / Config"}
                            </button>
                            {conn.liquidRoute && (
                              <a
                                href={conn.liquidRoute}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[10px] font-semibold inline-flex items-center gap-1"
                              >
                                Liquid <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                          {isEditing && (
                            <div className="pt-2 border-t border-slate-800 space-y-1.5">
                              {conn.credentialFields.map((field) => (
                                <input
                                  key={field.key}
                                  type={field.secret ? "password" : "text"}
                                  value={String((saved as any)?.[field.key] || "")}
                                  onChange={(e) =>
                                    setConnectorConfigs(
                                      saveConnectorConfig(conn.id, { [field.key]: e.target.value })
                                    )
                                  }
                                  placeholder={field.placeholder}
                                  aria-label={`${conn.name} ${field.label}`}
                                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[11px] text-white"
                                />
                              ))}
                              {hasByok && (
                                <button
                                  type="button"
                                  onClick={() => setConnectorConfigs(disconnectConnector(conn.id))}
                                  className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                                >
                                  Clear saved credentials
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Interactive Quick Admin Execution Console */}
            {activeConnectorSpec && (
              <div className="rounded-xl border border-cyan-500/30 bg-slate-900/90 p-3 space-y-2.5">
                <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                  Quick Executive Admin Console
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <select
                    value={selectedConnectorId}
                    onChange={(e) => {
                      const nextId = e.target.value as AdminConnectorId;
                      setSelectedConnectorId(nextId);
                      const spec = getAdminConnector(nextId);
                      if (spec?.operations[0]) setSelectedOperation(spec.operations[0].id);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    {modeConnectors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={selectedOperation}
                    onChange={(e) => setSelectedOperation(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    {activeConnectorSpec.operations.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.label} ({op.riskLevel})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input
                    type="text"
                    value={actionParams.to}
                    onChange={(e) => setActionParams((p) => ({ ...p, to: e.target.value }))}
                    placeholder="Recipient / Attendee Email (optional)"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    value={actionParams.title || actionParams.subject}
                    onChange={(e) => setActionParams((p) => ({ ...p, title: e.target.value, subject: e.target.value }))}
                    placeholder="Title / Subject"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="datetime-local"
                    value={actionParams.startIso}
                    onChange={(e) => setActionParams((p) => ({ ...p, startIso: e.target.value ? new Date(e.target.value).toISOString() : "" }))}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    value={actionParams.amount}
                    onChange={(e) => setActionParams((p) => ({ ...p, amount: e.target.value }))}
                    placeholder="Amount / Channel / Account (optional)"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  value={actionParams.body}
                  onChange={(e) => setActionParams((p) => ({ ...p, body: e.target.value }))}
                  placeholder="Message body, meeting notes, or financial memo..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                />
                <button
                  type="button"
                  disabled={isExecutingIntegration}
                  onClick={() => handleRunIntegration(false)}
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  {isExecutingIntegration ? "Running..." : "Run / Stage Admin Action"}
                </button>

                {integrationResult && (
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-300">
                        {integrationResult.connectorId} • {integrationResult.status.replace(/_/g, " ")}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Risk: {integrationResult.riskLevel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{integrationResult.summary}</p>
                    {integrationResult.data && (
                      <pre className="text-[10px] bg-black/40 border border-white/10 rounded p-2 text-slate-200 overflow-x-auto max-h-28">
                        {JSON.stringify(integrationResult.data, null, 2)}
                      </pre>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {integrationResult.status === "approval_required" && (
                        <button
                          type="button"
                          onClick={() => handleRunIntegration(true)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                        >
                          Approve &amp; Execute Now
                        </button>
                      )}
                      {integrationResult.artifacts?.icsContent && (
                        <button
                          type="button"
                          onClick={() => {
                            const blob = new Blob([integrationResult.artifacts!.icsContent!], { type: "text/calendar;charset=utf-8" });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = "maya-invite.ics";
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> Download .ICS
                        </button>
                      )}
                      {integrationResult.artifacts?.liquidUrl && (
                        <a
                          href={integrationResult.artifacts.liquidUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          Open in Liquid <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {onDispatchToChat && (
                        <button
                          type="button"
                          onClick={() => onDispatchToChat(`${integrationResult.connectorId} (${integrationResult.operation}): ${integrationResult.summary}`)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3 h-3" /> Send to Chat
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {integrationAudit.length > 0 && (
                  <div className="pt-2 border-t border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                      <span>Integration Audit Log ({integrationAudit.length})</span>
                      <button
                        type="button"
                        onClick={() => {
                          clearIntegrationAuditLog();
                          setIntegrationAudit([]);
                        }}
                        className="text-rose-400 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="max-h-24 overflow-y-auto space-y-1">
                      {integrationAudit.slice(0, 8).map((entry) => (
                        <div key={entry.auditId} className="text-[10px] px-2 py-1 rounded bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                          <span className="text-slate-300 truncate">{entry.connectorId}:{entry.operation} — {entry.summary}</span>
                          <span className="text-cyan-400 font-mono shrink-0">{entry.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
        {/* Access & Tier Status Banner */}
        <div
          className={cn(
            "rounded-xl p-3 border text-xs flex flex-col gap-2",
            unlocked
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
              : "bg-amber-500/10 border-amber-500/30 text-amber-200"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              {unlocked ? (
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>
                Tier: <strong className="uppercase">{activeTier}</strong> —{" "}
                {unlocked
                  ? "Multi-App Orchestration Unlocked"
                  : "Institutional or Admin Required"}
              </span>
            </div>
          </div>
          {onChangeTier && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 mr-1">
                Switch Tier:
              </span>
              {QUICK_TIERS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTier(t.id)}
                  className={cn(
                    "px-2 py-0.5 rounded text-[11px] font-bold border transition-colors cursor-pointer",
                    activeTier === t.id
                      ? "bg-cyan-500 text-slate-950 border-cyan-300"
                      : "bg-slate-900/80 text-slate-300 border-slate-700 hover:border-cyan-400/50"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Directive Composer */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Multi-App Goal Directive
            </label>
            {selectedAppIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedAppIds([])}
                className="text-[11px] text-slate-400 hover:text-cyan-300 underline cursor-pointer"
              >
                Clear Pins ({selectedAppIds.length})
              </button>
            )}
          </div>
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            rows={3}
            placeholder="Tell Maya what to accomplish across sentAIent apps (e.g., Audit a commercial lease in Legal Eagle, run cap-rate comps in Sphinx, and model GAAP cashflow in Liquid)..."
            className="w-full rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 focus:outline-none p-2.5 text-xs text-white placeholder:text-slate-500 resize-y"
          />
          <button
            type="button"
            disabled={isRunning || !goal.trim()}
            onClick={() => runOrchestration(goal)}
            className={cn(
              "w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer",
              isRunning || !goal.trim()
                ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                : "bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-cyan-500/20"
            )}
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Orchestrating Connected Apps...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Execute Across {selectedAppIds.length > 0 ? `${selectedAppIds.length} Pinned App(s)` : "Auto-Selected Apps"}
              </>
            )}
          </button>
        </div>

        {/* Compound Playbooks */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            One-Click Compound Playbooks
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {COMPOUND_PLAYBOOKS.map((pb) => (
              <button
                key={pb.id}
                type="button"
                disabled={isRunning}
                onClick={() => handlePlaybookClick(pb)}
                className="text-left p-2 rounded-xl bg-slate-900/70 hover:bg-slate-800/90 border border-slate-800 hover:border-cyan-400/40 transition-all cursor-pointer"
              >
                <div className="text-[11px] font-bold text-cyan-200 truncate">
                  {pb.label}
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  {pb.appIds.join(" -> ")}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 14-App Interactive Pin Grid */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              Connected sentAIent Apps (Click to Pin / Leave Empty for Auto-Route)
            </span>
          </div>
          <div className={cn("grid gap-1.5", embedded ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : "grid-cols-2")}>
            {SENTAIENT_ECOSYSTEM_APPS.map((app) => {
              const isPinned = selectedAppIds.includes(app.id);
              return (
                <div
                  key={app.id}
                  onClick={() => toggleAppPin(app.id)}
                  className={cn(
                    "p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-1",
                    isPinned
                      ? "bg-cyan-500/15 border-cyan-400 text-white"
                      : "bg-slate-900/60 border-slate-800 hover:border-slate-600 text-slate-300"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold truncate">{app.name}</span>
                    <a
                      href={app.appUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title={`Launch ${app.name}`}
                      className="text-slate-400 hover:text-cyan-300 shrink-0"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {app.category}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Execution Timeline */}
        {latestResult && (
          <div className="rounded-xl border border-cyan-500/30 bg-slate-900/80 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <CheckCircle2
                  className={cn(
                    "w-4 h-4 shrink-0",
                    latestResult.authorized ? "text-emerald-400" : "text-amber-400"
                  )}
                />
                <span>
                  {latestResult.authorized
                    ? `Cohesive Execution (${latestResult.appsUsed.join(" -> ")})`
                    : "Access Check"}
                </span>
              </div>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                {latestResult.source}
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              {latestResult.cohesiveBriefing}
            </p>

            {latestResult.steps.length > 0 && (
              <div className="space-y-1.5">
                {latestResult.steps.map((step) => (
                  <div
                    key={`${step.stepNumber}-${step.appId}`}
                    className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-cyan-300">
                        {step.stepNumber}. {step.appName} — {step.action}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono text-slate-500">
                          {step.latencyMs}ms
                        </span>
                        <a
                          href={step.appUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:text-cyan-200 inline-flex items-center gap-0.5 text-[10px] font-semibold"
                        >
                          Open <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                    <p className="text-slate-300 text-[11px]">{step.summary}</p>
                  </div>
                ))}
              </div>
            )}

            {latestResult.authorized && onDispatchToChat && (
              <button
                type="button"
                onClick={() => onDispatchToChat(formatChatBriefing(latestResult))}
                className="w-full py-1.5 px-3 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                Send Briefing to Maya Chat
              </button>
            )}
          </div>
        )}

        {/* Persistent Audit Log */}
        {history.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Orchestration Audit Log ({history.length})
              </span>
              <button
                type="button"
                onClick={handleClearHistory}
                className="text-[11px] text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
              {history.slice(0, 12).map((item) => (
                <button
                  key={item.orchestrationId}
                  type="button"
                  onClick={() => setLatestResult(item)}
                  className={cn(
                    "w-full text-left p-2 rounded-lg border text-[11px] transition-colors cursor-pointer",
                    latestResult?.orchestrationId === item.orchestrationId
                      ? "bg-cyan-500/15 border-cyan-400/50 text-white"
                      : "bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{item.goal}</span>
                    <span className="text-[10px] font-mono text-cyan-400 shrink-0">
                      {item.appsUsed.join("+")}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
