import React, { useState, useEffect } from 'react';
import Icon from './AppIcon';
import { apiUrl } from '../config/api';

const CONNECTOR_STORAGE_KEY = 'maya_admin_connectors_v1';

export default function PyramidIntegrationsHub() {
  const [catalog, setCatalog] = useState({ domains: [], connectors: [], total_connectors: 0, configured_count: 0 });
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [selectedConnectorId, setSelectedConnectorId] = useState('plaid_banking');
  const [selectedOperation, setSelectedOperation] = useState('get_balances');
  const [paramsInput, setParamsInput] = useState({ to: '', subject: '', body: '', amount_dollars: '250', webhookUrl: '' });
  const [credsMap, setCredsMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CONNECTOR_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const [byokKey, setByokKey] = useState('');
  const [execResult, setExecResult] = useState(null);
  const [auditLog, setAuditLog] = useState([]);
  const [busy, setBusy] = useState(false);

  const loadCatalogAndAudit = async () => {
    try {
      const [catRes, audRes] = await Promise.all([
        fetch(apiUrl('/api/integrations/catalog')),
        fetch(apiUrl('/api/integrations/audit')),
      ]);
      if (catRes.ok) {
        const cData = await catRes.json();
        setCatalog(cData);
      }
      if (audRes.ok) {
        const aData = await audRes.json();
        setAuditLog(aData.audit_log || []);
      }
    } catch {
      // Offline fallback remains empty until backend responds
    }
  };

  useEffect(() => {
    loadCatalogAndAudit();
  }, []);

  const filteredConnectors = (catalog.connectors || []).filter(
    (c) => selectedDomain === 'all' || c.domain === selectedDomain
  );

  const activeSpec =
    (catalog.connectors || []).find((c) => c.id === selectedConnectorId) || filteredConnectors[0] || null;

  useEffect(() => {
    if (activeSpec && activeSpec.operations?.length > 0) {
      if (!activeSpec.operations.some((o) => o.id === selectedOperation)) {
        setSelectedOperation(activeSpec.operations[0].id);
      }
    }
  }, [activeSpec, selectedOperation]);

  const saveByokCredential = () => {
    if (!activeSpec || !byokKey.trim()) return;
    const updated = {
      ...credsMap,
      [activeSpec.id]: {
        ...(credsMap[activeSpec.id] || {}),
        apiKey: byokKey.trim(),
        accessToken: byokKey.trim(),
      },
    };
    setCredsMap(updated);
    try {
      localStorage.setItem(CONNECTOR_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }
    setByokKey('');
  };

  const runOperation = async (approved = false) => {
    if (!activeSpec) return;
    setBusy(true);
    try {
      const res = await fetch(apiUrl('/api/integrations/execute'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          connector_id: activeSpec.id,
          operation: selectedOperation,
          approved,
          credentials: credsMap[activeSpec.id] || {},
          params: {
            ...paramsInput,
            amount_dollars: Number(paramsInput.amount_dollars || 250),
          },
        }),
      });
      const data = await res.json();
      setExecResult(data);
      loadCatalogAndAudit();
    } catch (err) {
      setExecResult({ ok: false, error: err.message || 'Integrations backend unreachable.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="External Business API Hub" className="space-y-6">
      <div className="p-5 rounded-2xl border border-purple-500/30 bg-[#0b101d]/95 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Icon name="Plug" size={20} className="text-purple-400" />
              <span>External Enterprise API &amp; Operations Hub</span>
            </h2>
            <p className="text-xs text-slate-400">
              Unified connector matrix for Email, Calendars, Banks (Plaid/Mercury/Wise/Stripe), Accounting (QuickBooks/Xero), Taxes, Compliance (Vanta/Documenso), HR/Payroll (Gusto/Rippling/Deel), CRM, Ads &amp; Strategy.
            </p>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300">
            {catalog.configured_count}/{catalog.total_connectors} Connectors Ready
          </span>
        </div>

        {/* Domain Filters */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDomain('all')}
            className={`px-3 py-1 rounded-lg text-xs font-bold ${
              selectedDomain === 'all' ? 'bg-purple-600 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800'
            }`}
          >
            All Domains ({catalog.total_connectors})
          </button>
          {(catalog.domains || []).map((d) => (
            <button
              key={d.domain}
              type="button"
              onClick={() => setSelectedDomain(d.domain)}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                selectedDomain === d.domain
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {d.label} ({d.count})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Connector Grid */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
            {filteredConnectors.map((c) => {
              const hasLocal = Boolean(credsMap[c.id]?.apiKey || credsMap[c.id]?.accessToken);
              const isReady = c.configured || hasLocal;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedConnectorId(c.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    activeSpec?.id === c.id
                      ? 'border-purple-400 bg-purple-950/30'
                      : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                    <span className="text-cyan-400 uppercase">{c.domain_label}</span>
                    <span className={isReady ? 'text-emerald-400' : 'text-amber-400'}>
                      {isReady ? 'READY' : 'BYOK / ENV'}
                    </span>
                  </div>
                  <div className="font-bold text-xs text-white">{c.name}</div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{c.description}</p>
                </button>
              );
            })}
          </div>

          {/* Execution & Approval Runner */}
          <div className="lg:col-span-6 p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3.5 text-xs">
            {activeSpec ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div>
                    <h3 className="font-bold text-sm text-white">{activeSpec.name}</h3>
                    <span className="text-[11px] font-mono text-slate-400">
                      Owning App: {activeSpec.owning_app} • Route: {activeSpec.deep_link}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Operation</label>
                  <select
                    aria-label="Select Connector Operation"
                    value={selectedOperation}
                    onChange={(e) => setSelectedOperation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    {(activeSpec.operations || []).map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.label} [{op.risk}]
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Recipient / Target Email (if applicable)"
                    value={paramsInput.to}
                    onChange={(e) => setParamsInput((p) => ({ ...p, to: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="number"
                    placeholder="Amount $ USD"
                    value={paramsInput.amount_dollars}
                    onChange={(e) => setParamsInput((p) => ({ ...p, amount_dollars: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Title / Subject / Repo"
                    value={paramsInput.subject}
                    onChange={(e) => setParamsInput((p) => ({ ...p, subject: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white sm:col-span-2"
                  />
                  <textarea
                    rows={2}
                    placeholder="Details, message body, query, or payload notes..."
                    value={paramsInput.body}
                    onChange={(e) => setParamsInput((p) => ({ ...p, body: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white sm:col-span-2"
                  />
                  {activeSpec.id === 'webhook_automation' && (
                    <input
                      type="url"
                      placeholder="https://hooks.zapier.com/..."
                      value={paramsInput.webhookUrl}
                      onChange={(e) => setParamsInput((p) => ({ ...p, webhookUrl: e.target.value }))}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white sm:col-span-2"
                    />
                  )}
                </div>

                {/* Optional BYOK Token Storage */}
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder={`Save BYOK Token (${activeSpec.env_keys?.join(' / ') || 'Optional'})`}
                    value={byokKey}
                    onChange={(e) => setByokKey(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={saveByokCredential}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
                  >
                    Save Key
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runOperation(false)}
                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold"
                  >
                    {busy ? 'Executing...' : 'Run Operation'}
                  </button>
                  {execResult?.status === 'approval_required' && (
                    <button
                      type="button"
                      onClick={() => runOperation(true)}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                    >
                      Approve &amp; Execute Sensitive Action
                    </button>
                  )}
                </div>

                {execResult && (
                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-700 font-mono text-[11px] space-y-1">
                    <div className={execResult.ok ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      Status: {execResult.status || 'error'} — {execResult.summary || execResult.error}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-slate-400">Start Pyramid backend on port 8085 to load external API connectors.</p>
            )}
          </div>
        </div>

        {/* Execution Audit Log */}
        {auditLog.length > 0 && (
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <h3 className="text-xs font-bold text-slate-300 uppercase mb-2">Recent External API Audit Log</h3>
            <div className="max-h-36 overflow-y-auto space-y-1 text-[11px] font-mono">
              {auditLog.slice(0, 10).map((entry, idx) => (
                <div key={idx} className="flex justify-between gap-2 text-slate-400 border-b border-slate-800/50 pb-1">
                  <span>
                    <strong className="text-cyan-400">{entry.connector_id}:{entry.operation}</strong> ({entry.status})
                  </span>
                  <span className="truncate">{entry.summary}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
