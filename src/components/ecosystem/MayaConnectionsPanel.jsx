import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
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
} from '../../services/mayaConnectedApps';

export default function MayaConnectionsPanel({
  connectionsState,
  onStateChange,
  onSendToChat,
  onCreateHabitForApp,
  userId = 'local_default',
  isLightTheme = false,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('directory'); // directory | connected | bundles | audit
  const [categoryId, setCategoryId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [managingAppId, setManagingAppId] = useState(null);
  const [draftMode, setDraftMode] = useState('sandbox');
  const [draftAccountLabel, setDraftAccountLabel] = useState('');
  const [draftCreds, setDraftCreds] = useState({});
  const [draftReadOnly, setDraftReadOnly] = useState(true);
  const [draftAllowHabits, setDraftAllowHabits] = useState(true);
  const [draftRequireApproval, setDraftRequireApproval] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [actionResult, setActionResult] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [syncing, setSyncing] = useState(false);

  const connectedList = useMemo(() => getConnectedAppsList(connectionsState), [connectionsState]);
  const connectedMap = connectionsState?.connections || {};
  const liveCount = connectedList.filter((c) => c.mode === 'live').length;
  const auditLog = Array.isArray(connectionsState?.auditLog) ? connectionsState.auditLog : [];

  const filteredCatalog = useMemo(
    () => getAppsByCategory(categoryId, searchQuery),
    [categoryId, searchQuery]
  );

  const managingSpec = managingAppId
    ? MAYA_CONNECTED_APP_CATALOG.find((a) => a.id === managingAppId) || null
    : null;
  const managingEntry = managingAppId ? connectedMap[managingAppId] || null : null;

  const showNotice = (msg) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg((p) => (p === msg ? '' : p)), 3200);
  };

  const openManage = (spec) => {
    const existing = connectedMap[spec.id];
    setManagingAppId(spec.id);
    setDraftMode(existing?.mode || 'sandbox');
    setDraftAccountLabel(existing?.accountLabel || '');
    setDraftCreds(existing?.credentials ? { ...existing.credentials } : {});
    setDraftReadOnly(existing?.readOnly ?? spec.defaultReadOnly);
    setDraftAllowHabits(existing?.allowInHabits ?? true);
    setDraftRequireApproval(existing?.requireWriteApproval ?? true);
    setActionResult(null);
  };

  const handleSaveConnect = () => {
    if (!managingSpec) return;
    const next = connectApp(connectionsState, managingSpec.id, {
      mode: draftMode,
      accountLabel: draftAccountLabel,
      credentials: draftMode === 'live' ? draftCreds : {},
      readOnly: draftReadOnly,
      allowInHabits: draftAllowHabits,
      requireWriteApproval: draftRequireApproval,
    });
    onStateChange?.(next);
    showNotice(`Connected ${managingSpec.shortName} (${draftMode === 'live' ? 'Live' : 'Sandbox Preview'}).`);
  };

  const handleTest = async () => {
    if (!managingSpec) return;
    setBusyAction('test');
    try {
      const res = await testAppConnection({
        appId: managingSpec.id,
        credentials: draftCreds,
        mode: draftMode,
      });
      setActionResult(res);
    } finally {
      setBusyAction('');
    }
  };

  const handleQuickRead = async () => {
    if (!managingSpec) return;
    setBusyAction('read');
    try {
      const readOp = managingSpec.operations.find((o) => o.riskLevel === 'read') || managingSpec.operations[0];
      const nextState = connectedMap[managingSpec.id]
        ? connectionsState
        : connectApp(connectionsState, managingSpec.id, {
            mode: draftMode,
            accountLabel: draftAccountLabel,
            credentials: draftMode === 'live' ? draftCreds : {},
            readOnly: draftReadOnly,
            allowInHabits: draftAllowHabits,
            requireWriteApproval: draftRequireApproval,
          });
      if (!connectedMap[managingSpec.id]) onStateChange?.(nextState);
      const res = await executeConnectedAppAction({
        appId: managingSpec.id,
        operation: readOp?.id,
        mode: draftMode,
        state: nextState,
      });
      setActionResult(res);
      onStateChange?.({
        ...nextState,
        auditLog: [
          {
            id: `act_${Date.now()}`,
            appId: managingSpec.id,
            appName: managingSpec.shortName,
            operation: readOp?.id || 'read',
            mode: res.mode || draftMode,
            status: res.status,
            summary: String(res.summary || '').slice(0, 260),
            timestamp: new Date().toISOString(),
          },
          ...(nextState.auditLog || []),
        ].slice(0, 60),
      });
    } finally {
      setBusyAction('');
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncConnectionsMetadataWithCloud({ userId, state: connectionsState });
      if (res.synced) {
        onStateChange?.(res.state);
        showNotice('Synced metadata (secrets kept local).');
      } else {
        showNotice('Saved locally (cloud sync offline).');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleExport = () => {
    try {
      const json = exportConnectedAppsSanitizedJson(connectionsState);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maya-connected-apps-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice('Exported sanitized JSON (secrets stripped).');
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
    <div data-testid="maya-connections-panel" className={`flex-1 min-h-0 flex flex-col overflow-hidden ${surfaceCls}`}>
      {/* Header */}
      <div className={`px-3.5 py-2.5 border-b shrink-0 ${isLightTheme ? 'border-slate-200 bg-white' : 'border-emerald-400/20 bg-black/40'}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shrink-0">
              <Plug className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold leading-tight truncate flex items-center gap-1.5">
                <span>Connected Apps</span>
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                  50 Apps
                </span>
              </div>
              <p className={`text-[10px] truncate ${mutedCls}`}>
                Brokerages, banks, calendars, inbox, docs &amp; health
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              title="Sync non-secret metadata"
              className={`p-1.5 rounded-lg border cursor-pointer transition ${isLightTheme ? 'border-slate-200 hover:bg-slate-100 text-slate-600' : 'border-white/10 hover:bg-white/10 text-emerald-300'}`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleExport}
              title="Export sanitized JSON (secrets stripped)"
              className={`p-1.5 rounded-lg border cursor-pointer transition ${isLightTheme ? 'border-slate-200 hover:bg-slate-100 text-slate-600' : 'border-white/10 hover:bg-white/10 text-slate-300'}`}
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Connected Apps"
                className={`p-1.5 rounded-lg cursor-pointer transition ${isLightTheme ? 'hover:bg-slate-200 text-slate-600' : 'hover:bg-white/10 text-slate-300'}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-3 gap-1.5 mt-2">
          <div className={`rounded-lg border px-2 py-1 ${cardCls}`}>
            <div className={`text-[9px] uppercase tracking-wider ${mutedCls}`}>Connected</div>
            <div className="text-xs font-bold text-emerald-400">{connectedList.length}</div>
          </div>
          <div className={`rounded-lg border px-2 py-1 ${cardCls}`}>
            <div className={`text-[9px] uppercase tracking-wider ${mutedCls}`}>Live API</div>
            <div className="text-xs font-bold text-cyan-400">{liveCount}</div>
          </div>
          <div className={`rounded-lg border px-2 py-1 ${cardCls}`}>
            <div className={`text-[9px] uppercase tracking-wider ${mutedCls}`}>Sandbox Ready</div>
            <div className="text-xs font-bold text-amber-400">{connectedList.length - liveCount}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mt-2 overflow-x-auto">
          {[
            { id: 'directory', label: `Directory (${MAYA_CONNECTED_APP_CATALOG.length})` },
            { id: 'connected', label: `Connected (${connectedList.length})` },
            { id: 'bundles', label: 'Flow Bundles' },
            { id: 'audit', label: `Audit (${auditLog.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`connections-tab-${tab.id}`}
              onClick={() => {
                setManagingAppId(null);
                setActiveTab(tab.id);
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/45'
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
        {managingSpec ? (
          <div data-testid={`connection-drawer-${managingSpec.id}`} className="space-y-2.5">
            <button
              type="button"
              onClick={() => setManagingAppId(null)}
              className={`text-[10px] font-semibold cursor-pointer ${mutedCls} hover:text-cyan-300`}
            >
              ← Back to {activeTab === 'connected' ? 'Connected Apps' : 'Directory'}
            </button>

            <div className={`rounded-xl border p-3 space-y-2.5 ${cardCls}`}>
              <div className="flex items-start gap-2.5">
                <span className="text-2xl leading-none">{managingSpec.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold leading-snug">{managingSpec.name}</div>
                  <div className={`text-[10px] mt-0.5 leading-relaxed ${mutedCls}`}>{managingSpec.description}</div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/10 uppercase tracking-wider font-semibold">
                      {managingSpec.connectionProtocol}
                    </span>
                    {managingSpec.liveApiSupported && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/35 font-semibold">
                        Live API Supported
                      </span>
                    )}
                    {managingSpec.liquidRoute && (
                      <a
                        href={managingSpec.liquidRoute}
                        className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 inline-flex items-center gap-0.5"
                      >
                        Open Liquid <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* 1-Click OAuth / Embedded Plaid Link */}
              {['oauth2'].includes(managingSpec.connectionProtocol) || ['slack', 'notion', 'github', 'hubspot'].includes(managingSpec.id) ? (
                <button
                  type="button"
                  data-testid="connection-oauth-btn"
                  disabled={Boolean(busyAction)}
                  onClick={async () => {
                    setBusyAction('oauth');
                    try {
                      const res = await fetch('/api/maya-oauth', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'start_oauth', provider: managingSpec.id }),
                      });
                      const json = await res.json().catch(() => ({}));
                      if (json?.mode === 'live_oauth' && json.authUrl) {
                        window.open(json.authUrl, 'maya_oauth', 'width=540,height=680');
                        setActionResult({ ok: true, summary: `Opened 1-click OAuth popup for ${managingSpec.name}.` });
                      } else {
                        setActionResult({
                          ok: true,
                          summary: json?.setupHint || `Add OAuth client keys for ${managingSpec.name} in Netlify env vars to enable 1-click popup sign-in, or use Sandbox Preview / BYOK token below.`,
                        });
                      }
                    } catch {
                      setActionResult({
                        ok: true,
                        summary: `OAuth endpoint is offline in static preview. Ready for 1-click PKCE OAuth once deployed with server env keys, or use Sandbox Preview now.`,
                      });
                    } finally {
                      setBusyAction('');
                    }
                  }}
                  className="w-full py-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Plug className="w-3.5 h-3.5" />
                  {busyAction === 'oauth' ? 'Preparing OAuth…' : `1-Click OAuth Connect (${managingSpec.shortName})`}
                </button>
              ) : null}

              {['plaid', 'brokerage_bridge'].includes(managingSpec.connectionProtocol) && (
                <button
                  type="button"
                  data-testid="connection-plaid-link-btn"
                  disabled={Boolean(busyAction)}
                  onClick={async () => {
                    setBusyAction('plaid');
                    try {
                      const res = await fetch('/api/maya-oauth', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          action: 'plaid_link_start',
                          userId,
                          products: managingSpec.category === 'investing' ? ['investments'] : ['auth', 'transactions'],
                        }),
                      });
                      const json = await res.json().catch(() => ({}));
                      if (json?.mode === 'live_plaid' && json.linkToken) {
                        setActionResult({ ok: true, summary: `Plaid Link token initialized for ${managingSpec.name}. Complete verification inside /liquid/banking.` });
                      } else {
                        setActionResult({
                          ok: true,
                          summary: json?.summary || `Add PLAID_CLIENT_ID & PLAID_SECRET to launch live Plaid Link, or click "Instant Sandbox Preview" / open /liquid/banking.`,
                        });
                      }
                    } catch {
                      setActionResult({
                        ok: true,
                        summary: `Plaid Link API is offline in static preview. Use Instant Sandbox Preview now or open /liquid/banking when deployed.`,
                      });
                    } finally {
                      setBusyAction('');
                    }
                  }}
                  className="w-full py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {busyAction === 'plaid' ? 'Initializing Plaid Link…' : `Launch Plaid Link (${managingSpec.shortName})`}
                </button>
              )}

              {/* Mode Switch */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="connection-mode-sandbox"
                  onClick={() => setDraftMode('sandbox')}
                  className={`py-1.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                    draftMode === 'sandbox'
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'border-white/15 text-slate-400'
                  }`}
                >
                  Instant Sandbox Preview
                </button>
                <button
                  type="button"
                  data-testid="connection-mode-live"
                  onClick={() => setDraftMode('live')}
                  className={`py-1.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                    draftMode === 'live'
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'border-white/15 text-slate-400'
                  }`}
                >
                  Live API / Plaid / OAuth
                </button>
              </div>

              <div>
                <label className={`block text-[10px] font-semibold mb-1 ${mutedCls}`}>Account Label</label>
                <input
                  value={draftAccountLabel}
                  onChange={(e) => setDraftAccountLabel(e.target.value)}
                  placeholder={`e.g. My ${managingSpec.shortName}`}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-[11px] ${inputCls}`}
                />
              </div>

              {draftMode === 'live' && (
                <div className="space-y-2 rounded-lg border border-white/10 bg-black/20 p-2.5">
                  <div className="text-[10px] text-emerald-300 flex items-center gap-1 font-semibold">
                    <Lock className="w-3 h-3" /> Credentials stay local-only (never exported or sent to chat)
                  </div>
                  {managingSpec.credentialFields
                    .filter((f) => f.key !== 'accountLabel')
                    .map((field) => (
                      <div key={field.key}>
                        <label className={`block text-[10px] mb-0.5 ${mutedCls}`}>{field.label}</label>
                        <input
                          type={field.secret ? 'password' : 'text'}
                          value={draftCreds[field.key] || ''}
                          onChange={(e) => setDraftCreds({ ...draftCreds, [field.key]: e.target.value })}
                          placeholder={field.placeholder}
                          className={`w-full rounded-lg border px-2 py-1 text-[11px] ${inputCls}`}
                        />
                      </div>
                    ))}
                </div>
              )}

              {/* Permissions */}
              <div className="space-y-1.5 pt-1 border-t border-white/10 text-[10px]">
                <div className="font-semibold flex items-center gap-1 text-cyan-300">
                  <ShieldCheck className="w-3.5 h-3.5" /> Safety &amp; Access Controls
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={draftReadOnly} onChange={(e) => setDraftReadOnly(e.target.checked)} />
                  <span>Read-only default (recommended for financial institutions)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={draftAllowHabits} onChange={(e) => setDraftAllowHabits(e.target.checked)} />
                  <span>Allow Maya Habits to pull briefings from this app</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={draftRequireApproval} onChange={(e) => setDraftRequireApproval(e.target.checked)} />
                  <span>Require my explicit approval before any write action</span>
                </label>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  data-testid="connection-save-btn"
                  onClick={handleSaveConnect}
                  className="py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> {managingEntry ? 'Save Updates' : 'Save & Connect'}
                </button>
                <button
                  type="button"
                  data-testid="connection-quick-read-btn"
                  disabled={Boolean(busyAction)}
                  onClick={handleQuickRead}
                  className="py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 text-[11px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1"
                >
                  <Play className="w-3 h-3" /> {busyAction === 'read' ? 'Reading…' : 'Run Quick Read'}
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={handleTest}
                  className={`py-1.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${cardCls}`}
                >
                  {busyAction === 'test' ? 'Testing…' : 'Test Connection'}
                </button>
                {onCreateHabitForApp && (
                  <button
                    type="button"
                    data-testid="connection-schedule-habit-btn"
                    onClick={() => onCreateHabitForApp(managingSpec)}
                    className="py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 text-[10px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1"
                  >
                    <CalendarClock className="w-3 h-3" /> + Schedule Habit
                  </button>
                )}
              </div>

              {actionResult && (
                <div
                  data-testid="connection-action-result"
                  className={`rounded-lg border p-2.5 text-[11px] space-y-1.5 ${
                    actionResult.ok ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-100' : 'bg-rose-500/10 border-rose-400/35 text-rose-200'
                  }`}
                >
                  <div className="leading-relaxed">{actionResult.summary}</div>
                  {onSendToChat && actionResult.summary && (
                    <button
                      type="button"
                      onClick={() => onSendToChat(`${managingSpec.icon} **${managingSpec.name}**\n${actionResult.summary}`)}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                    >
                      <Send className="w-3 h-3" /> Send to Maya Chat
                    </button>
                  )}
                </div>
              )}

              {managingEntry && (
                <button
                  type="button"
                  onClick={() => {
                    onStateChange?.(disconnectApp(connectionsState, managingSpec.id));
                    showNotice(`Disconnected ${managingSpec.shortName}.`);
                    setManagingAppId(null);
                  }}
                  className="w-full py-1.5 rounded-lg border border-rose-500/35 text-rose-300 hover:bg-rose-500/15 text-[10px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Disconnect {managingSpec.shortName}
                </button>
              )}
            </div>
          </div>
        ) : activeTab === 'directory' ? (
          <>
            <div className="relative">
              <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedCls}`} />
              <input
                data-testid="connections-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Schwab, Chase, Fidelity, Google Cal, Oura..."
                className={`w-full rounded-lg border pl-8 pr-2.5 py-1.5 text-[11px] ${inputCls}`}
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {CONNECTED_APP_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`connections-cat-${cat.id}`}
                  onClick={() => setCategoryId(cat.id)}
                  className={`px-2 py-1 rounded-full text-[10px] font-semibold border whitespace-nowrap cursor-pointer ${
                    categoryId === cat.id
                      ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                      : 'border-white/15 text-slate-400 hover:bg-white/5'
                  }`}
                >
                  {cat.icon} {cat.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              {filteredCatalog.map((spec) => {
                const conn = connectedMap[spec.id];
                return (
                  <div
                    key={spec.id}
                    data-testid={`connection-card-${spec.id}`}
                    className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 transition ${cardCls}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg leading-none shrink-0">{spec.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate flex items-center gap-1.5">
                          <span>{spec.name}</span>
                          {conn && (
                            <span
                              className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase ${
                                conn.mode === 'live'
                                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                                  : 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                              }`}
                            >
                              {conn.mode}
                            </span>
                          )}
                        </div>
                        <p className={`text-[10px] truncate ${mutedCls}`}>{spec.description}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`connection-open-${spec.id}`}
                      onClick={() => openManage(spec)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer shrink-0 ${
                        conn
                          ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                          : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
                      }`}
                    >
                      {conn ? 'Manage' : 'Connect'}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        ) : activeTab === 'connected' ? (
          <div className="space-y-2">
            {connectedList.length === 0 ? (
              <div className={`rounded-2xl border p-4 text-center space-y-2 ${cardCls}`}>
                <div className="text-2xl">🔌</div>
                <div className="text-xs font-bold">No apps connected yet</div>
                <p className={`text-[11px] ${mutedCls}`}>
                  Connect brokerages, banks, calendars, and health apps — or activate a 1-click Flow Bundle in Sandbox Preview.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('bundles')}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-[11px] font-bold cursor-pointer"
                >
                  Browse Flow Bundles
                </button>
              </div>
            ) : (
              connectedList.map((item) => (
                <div key={item.appId} className={`rounded-xl border p-2.5 space-y-1.5 ${cardCls}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base leading-none">{item.spec.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.spec.name}</div>
                        <div className={`text-[10px] ${mutedCls}`}>
                          {item.accountLabel} · {item.mode === 'live' ? 'Live' : 'Sandbox'} · {item.readOnly ? 'Read-Only' : 'Read/Write'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openManage(item.spec)}
                      className="px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[10px] font-semibold cursor-pointer"
                    >
                      Manage
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[10px]">
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.allowInHabits !== false}
                        onChange={(e) =>
                          onStateChange?.(updateAppPermissions(connectionsState, item.appId, { allowInHabits: e.target.checked }))
                        }
                      />
                      Use in Habits
                    </label>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : activeTab === 'bundles' ? (
          <div className="space-y-2">
            {MAYA_CONNECTION_BUNDLES.map((bundle) => (
              <div key={bundle.id} className={`rounded-xl border p-3 space-y-2 ${cardCls}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <span>{bundle.icon}</span>
                      <span>{bundle.title}</span>
                    </div>
                    <p className={`text-[10px] mt-0.5 leading-relaxed ${mutedCls}`}>{bundle.description}</p>
                  </div>
                  <button
                    type="button"
                    data-testid={`connection-bundle-${bundle.id}`}
                    onClick={() => {
                      const next = connectBundleSandbox(connectionsState, bundle.id);
                      onStateChange?.(next);
                      showNotice(`Activated "${bundle.title}" (Sandbox Preview)!`);
                      setActiveTab('connected');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-[10px] font-bold cursor-pointer shrink-0"
                  >
                    <Sparkles className="w-3 h-3" /> Activate
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {bundle.appIds.map((id) => {
                    const spec = MAYA_CONNECTED_APP_CATALOG.find((a) => a.id === id);
                    return (
                      <span key={id} className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/10 text-slate-200">
                        {spec?.icon} {spec?.shortName || id}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {auditLog.length === 0 ? (
              <div className={`rounded-xl border p-4 text-center text-[11px] ${cardCls} ${mutedCls}`}>
                <History className="w-5 h-5 mx-auto mb-1 opacity-60" />
                No connection events yet.
              </div>
            ) : (
              auditLog.map((entry) => (
                <div key={entry.id} className={`rounded-xl border p-2.5 space-y-1 ${cardCls}`}>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold truncate">{entry.appName} · {entry.operation}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/10 uppercase">{entry.mode}</span>
                  </div>
                  <p className={`text-[10px] leading-relaxed ${mutedCls}`}>{entry.summary}</p>
                  <div className={`text-[9px] ${mutedCls}`}>{new Date(entry.timestamp).toLocaleString()}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
