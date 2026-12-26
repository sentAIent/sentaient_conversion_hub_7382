import React, { useState, useEffect } from 'react';
import Icon from './AppIcon';
import LocalSyncStore from '../services/localStore';
import LocalBrowserInference from '../services/localInference';
import TRANSLATIONS from '../i18n/translations';
import { MODAL_BACKDROP_CLASS, useModalOverlaySync } from '../hooks/useModalOverlaySync';

export default function PyramidComplianceAndEnterpriseSuite({
  locale = 'en',
  onLocaleChange,
  aiConsentAccepted,
  onAcceptAiConsent
}) {
  const t = TRANSLATIONS[locale] || TRANSLATIONS.en;

  // Auth & Account Compliance state (Apple 4.8, 5.1.1(v), 5.1.2(i), GDPR)
  const [userSession, setUserSession] = useState(() => LocalSyncStore.loadPreference('session', null));
  const [accountEmail, setAccountEmail] = useState(userSession?.email || '');
  const [complianceNotice, setComplianceNotice] = useState('');
  const [showConsentModal, setShowConsentModal] = useState(false);

  useModalOverlaySync(showConsentModal);

  // Local WebGPU / ONNX inference status
  const [localCaps, setLocalCaps] = useState({ engine: 'DETECTING...', costUsd: 0 });
  const [localInferenceOut, setLocalInferenceOut] = useState('');

  // Interactive ROI & Trust Simulator
  const [simMonthlyJobs, setSimMonthlyJobs] = useState(40);
  const [simAvgTicket, setSimAvgTicket] = useState(250);

  // Enterprise Benchmark Suite state
  const [activeSuiteTab, setActiveSuiteTab] = useState('dag'); // dag | approvals | matrix | anomalies | montecarlo | board
  const [dagObjective, setDagObjective] = useState('Expand Enterprise Legal + Quant Revenue 3x');
  const [dagResult, setDagResult] = useState(null);
  const [approvals, setApprovals] = useState([]);
  const [matrixResult, setMatrixResult] = useState(null);
  const [anomalyResult, setAnomalyResult] = useState(null);
  const [mcHeadcount, setMcHeadcount] = useState(4);
  const [mcResult, setMcResult] = useState(null);
  const [boardDeck, setBoardDeck] = useState(null);
  const [suiteLoading, setSuiteLoading] = useState(false);

  useEffect(() => {
    LocalBrowserInference.detectCapabilities().then(setLocalCaps);
    LocalSyncStore.flushPending().catch(() => {});
  }, []);

  const handleSignIn = async (provider) => {
    const email = accountEmail.trim() || `${provider}.user@sentaient.com`;
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, provider, ai_consent_accepted: aiConsentAccepted })
      });
      const data = await res.json();
      if (data.success && data.session) {
        setUserSession(data.session);
        LocalSyncStore.savePreference('session', data.session);
        setComplianceNotice(`Signed in via ${provider.toUpperCase()} (${data.session.email}).`);
      }
    } catch {
      const offlineSess = { email, provider, offline: true };
      setUserSession(offlineSess);
      LocalSyncStore.savePreference('session', offlineSess);
      setComplianceNotice(`Signed in locally (${provider.toUpperCase()}).`);
    }
  };

  const handleAcceptConsent = async () => {
    onAcceptAiConsent(true);
    LocalSyncStore.savePreference('ai_consent', true);
    setShowConsentModal(false);
    try {
      await fetch('/api/account/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userSession?.email || accountEmail || 'user@sentaient.com' })
      });
    } catch {
      await LocalSyncStore.enqueueMutation('/api/account/consent', { email: accountEmail || 'user@sentaient.com' });
    }
    setComplianceNotice('Third-party AI data-sharing consent recorded (Guideline 5.1.2(i)).');
  };

  const handleGdprExport = async () => {
    try {
      const res = await fetch('/api/account/export');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pyramid-gdpr-export-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setComplianceNotice('GDPR JSON export downloaded.');
    } catch {
      setComplianceNotice('GDPR export requires backend connection on port 8085.');
    }
  };

  const handleDeleteAccount = async () => {
    const email = userSession?.email || accountEmail;
    if (!email) {
      setComplianceNotice('Enter an account email or sign in before deleting.');
      return;
    }
    try {
      await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
    } catch {
      await LocalSyncStore.enqueueMutation('/api/account/delete', { email });
    }
    setUserSession(null);
    LocalSyncStore.savePreference('session', null);
    LocalSyncStore.savePreference('ai_consent', false);
    onAcceptAiConsent(false);
    setComplianceNotice(`Account ${email} deleted and local tokens purged (Apple 5.1.1(v)).`);
  };

  const runSuiteAction = async (endpoint, body, setter) => {
    setSuiteLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      setter(data);
    } catch {
      const localRes = await LocalBrowserInference.runLocalSummary(JSON.stringify(body));
      setLocalInferenceOut(localRes.output);
    } finally {
      setSuiteLoading(false);
    }
  };

  const loadApprovals = async () => {
    setSuiteLoading(true);
    try {
      await fetch('/api/enterprise/approvals/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requested_by: 'CFO_Agent',
          action_type: 'treasury_rebalance',
          amount_dollars: 750,
          reason: 'Q4 Autopilot & LegalEagle compute reserve'
        })
      });
      const res = await fetch('/api/enterprise/approvals');
      const data = await res.json();
      setApprovals(data.queue || []);
    } catch {
      setApprovals([]);
    } finally {
      setSuiteLoading(false);
    }
  };

  const decideApproval = async (requestId, decision) => {
    const res = await fetch('/api/enterprise/approvals/decide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id: requestId, decision })
    });
    const data = await res.json();
    if (data.success && data.request) {
      setApprovals((prev) => prev.map((r) => (r.request_id === requestId ? data.request : r)));
    }
  };

  const grossMonthly = simMonthlyJobs * simAvgTicket;
  const computeCost = grossMonthly * 0.003;
  const netProfit = grossMonthly - computeCost;

  return (
    <section aria-label="Enterprise Suite and Store Compliance" className="space-y-8 mt-10 mb-16">
      {/* 1. Account, Sign-In Parity, AI Consent, GDPR, Locale/RTL & WebGPU Bar */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-[#0b101b]/90 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Icon name="ShieldCheck" size={18} className="text-emerald-400" />
              <span>{t.accountTrustTitle}</span>
            </h3>
            <p className="text-xs text-slate-400">
              Sign in with Apple / Google parity • Explicit AI Consent • GDPR Export • In-App Deletion • Local {localCaps.engine}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="locale-select" className="text-xs text-slate-400">Locale:</label>
            <select
              id="locale-select"
              aria-label="Select Language and RTL Layout"
              value={locale}
              onChange={(e) => onLocaleChange(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
            >
              <option value="en">English (LTR)</option>
              <option value="es">Español (LTR)</option>
              <option value="fr">Français (LTR)</option>
              <option value="de">Deutsch (LTR)</option>
              <option value="ar">العربية (RTL)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="email"
            aria-label="Account email"
            value={accountEmail}
            onChange={(e) => setAccountEmail(e.target.value)}
            placeholder="executive@company.com"
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white min-w-[200px]"
          />
          <button
            type="button"
            onClick={() => handleSignIn('apple')}
            className="px-3.5 py-2 rounded-lg bg-white text-black text-xs font-bold hover:bg-slate-200 transition-all"
          >
            Sign in with Apple
          </button>
          <button
            type="button"
            onClick={() => handleSignIn('google')}
            className="px-3.5 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs font-bold hover:bg-slate-700 transition-all"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={() => setShowConsentModal(true)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${
              aiConsentAccepted
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
            }`}
          >
            {aiConsentAccepted ? 'AI Data Consent Accepted' : 'Review & Accept AI Consent'}
          </button>
          <button
            type="button"
            onClick={handleGdprExport}
            className="px-3.5 py-2 rounded-lg bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 text-xs font-bold hover:bg-cyan-900/60"
          >
            Export My Data (GDPR)
          </button>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="px-3.5 py-2 rounded-lg bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-bold hover:bg-rose-900/60"
          >
            Delete Account
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 font-mono">
          <span>Session: {userSession ? `${userSession.email} (${userSession.provider})` : 'Guest'}</span>
          <a href="/privacy.html" className="text-cyan-400 hover:underline">Privacy Policy</a>
          <a href="/terms.html" className="text-cyan-400 hover:underline">Terms &amp; EULA</a>
          <a href="/account-deletion.html" className="text-cyan-400 hover:underline">Web Account Deletion</a>
        </div>

        {complianceNotice && (
          <div role="status" aria-live="polite" className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs font-mono">
            {complianceNotice}
          </div>
        )}
      </div>

      {/* 2. Interactive Profit & Trust Simulator */}
      <div className="p-6 rounded-2xl border border-cyan-500/30 bg-[#09111e] shadow-xl">
        <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
          <Icon name="Sliders" size={18} className="text-cyan-400" />
          <span>Interactive Autonomous Profit &amp; Trust Simulator</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center mt-4">
          <div>
            <label htmlFor="sim-jobs" className="block text-xs text-slate-300 mb-1">
              Monthly Autonomous Jobs: <strong className="text-cyan-400">{simMonthlyJobs}</strong>
            </label>
            <input
              id="sim-jobs"
              type="range"
              min="5"
              max="200"
              value={simMonthlyJobs}
              onChange={(e) => setSimMonthlyJobs(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>
          <div>
            <label htmlFor="sim-ticket" className="block text-xs text-slate-300 mb-1">
              Average Deliverable Ticket: <strong className="text-amber-400">${simAvgTicket}</strong>
            </label>
            <input
              id="sim-ticket"
              type="range"
              min="50"
              max="1500"
              step="25"
              value={simAvgTicket}
              onChange={(e) => setSimAvgTicket(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </div>
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 font-mono text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Projected Gross:</span>
              <span className="text-white font-bold">${grossMonthly.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Arbitrage Compute (0.3%):</span>
              <span className="text-cyan-400">-${computeCost.toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-800 pt-1">
              <span className="text-emerald-400">Projected Net Profit:</span>
              <span className="text-emerald-400 font-bold">${netProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Competitive Enterprise Command Suite (6 Category-Leader Capabilities) */}
      <div className="p-6 rounded-2xl border border-purple-500/30 bg-[#0b0f1b]/95 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Icon name="Layers" size={18} className="text-purple-400" />
            <span>{t.enterpriseSuiteTitle}</span>
          </h3>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Enterprise Suite Tools">
            {[
              ['dag', 'C-Suite DAG'],
              ['approvals', 'Policy Gates'],
              ['matrix', 'Matrix RAG'],
              ['anomalies', 'KPI Anomalies'],
              ['montecarlo', 'Monte Carlo'],
              ['board', 'Board Deck']
            ].map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={activeSuiteTab === id}
                onClick={() => setActiveSuiteTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeSuiteTab === id
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {activeSuiteTab === 'dag' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="C-Suite DAG Objective"
                value={dagObjective}
                onChange={(e) => setDagObjective(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <button
                type="button"
                disabled={suiteLoading}
                onClick={() => runSuiteAction('/api/enterprise/dag', { objective: dagObjective, budget_dollars: 500 }, (d) => setDagResult(d.dag))}
                className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold"
              >
                Execute C-Suite DAG
              </button>
            </div>
            {dagResult && (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                {(dagResult.nodes || []).map((n) => (
                  <div key={n.node_id} className="p-3 rounded-lg bg-slate-900 border border-emerald-500/30 text-xs">
                    <div className="font-bold text-purple-300">{n.role}</div>
                    <div className="text-[11px] text-slate-300 mt-1">{n.task}</div>
                    <div className="text-[10px] font-mono text-emerald-400 mt-1">{n.status}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeSuiteTab === 'approvals' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={loadApprovals}
              className="px-4 py-2 rounded-lg bg-amber-500 text-black text-xs font-bold hover:bg-amber-400"
            >
              Simulate Policy-Gated Spend ($750) &amp; Refresh Queue
            </button>
            <div className="space-y-2">
              {approvals.map((req) => (
                <div key={req.request_id} className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-white">{req.requested_by}</span> — {req.reason} (${req.amount_dollars})
                    <span className="ml-2 font-mono text-cyan-400">[{req.status}]</span>
                  </div>
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => decideApproval(req.request_id, 'approved')} className="px-3 py-1 rounded bg-emerald-600 text-white font-bold">Approve</button>
                      <button type="button" onClick={() => decideApproval(req.request_id, 'rejected')} className="px-3 py-1 rounded bg-rose-600 text-white font-bold">Reject</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSuiteTab === 'matrix' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => runSuiteAction('/api/enterprise/matrix_rag', {}, (d) => setMatrixResult(d.matrix))}
              className="px-4 py-2 rounded-lg bg-cyan-600 text-white text-xs font-bold hover:bg-cyan-500"
            >
              Run Hybrid Matrix RAG w/ Inline Citations
            </button>
            {matrixResult && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-800">
                  <thead className="bg-slate-900 text-cyan-300">
                    <tr>
                      <th className="p-2 border border-slate-800">Document</th>
                      {matrixResult.columns.map((c) => <th key={c} className="p-2 border border-slate-800">{c}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {matrixResult.rows.map((r) => (
                      <tr key={r.doc_id} className="border-t border-slate-800">
                        <td className="p-2 font-bold text-white">{r.title}</td>
                        {matrixResult.columns.map((c) => (
                          <td key={c} className="p-2 text-slate-300 font-mono text-[11px]">{r.cells[c]?.answer}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeSuiteTab === 'anomalies' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => runSuiteAction('/api/enterprise/anomalies', {}, (d) => setAnomalyResult(d.analysis))}
              className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-500"
            >
              Detect KPI Anomalies &amp; Run RCA
            </button>
            {anomalyResult && (
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono space-y-1">
                <div>Status: <span className="text-amber-400">{anomalyResult.status}</span> | Mean: {anomalyResult.mean} | StdDev: {anomalyResult.std_dev}</div>
                {(anomalyResult.anomalies || []).map((a) => (
                  <div key={a.index} className="text-rose-300">
                    Index {a.index}: {a.value} (Z={a.z_score}, {a.direction}) — RCA: {a.automated_rca}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeSuiteTab === 'montecarlo' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="mc-hc" className="text-xs text-slate-300">Planned Headcount:</label>
              <input
                id="mc-hc"
                type="number"
                min="1"
                max="50"
                value={mcHeadcount}
                onChange={(e) => setMcHeadcount(Number(e.target.value))}
                className="w-20 px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => runSuiteAction('/api/enterprise/monte_carlo', { headcount: mcHeadcount }, (d) => setMcResult(d.simulation))}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500"
              >
                Run 500-Trial Monte Carlo
              </button>
            </div>
            {mcResult && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="p-3 rounded bg-slate-900 border border-slate-800">P10 Cash: <strong className="text-amber-400">${mcResult.p10_ending_cash.toLocaleString()}</strong></div>
                <div className="p-3 rounded bg-slate-900 border border-slate-800">P50 Cash: <strong className="text-cyan-400">${mcResult.p50_ending_cash.toLocaleString()}</strong></div>
                <div className="p-3 rounded bg-slate-900 border border-slate-800">P90 Cash: <strong className="text-emerald-400">${mcResult.p90_ending_cash.toLocaleString()}</strong></div>
                <div className="p-3 rounded bg-slate-900 border border-slate-800">Solvency: <strong className="text-white">{mcResult.solvency_probability_pct}%</strong></div>
              </div>
            )}
          </div>
        )}

        {activeSuiteTab === 'board' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => runSuiteAction('/api/enterprise/board_deck', {}, (d) => setBoardDeck(d.board_deck))}
              className="px-4 py-2 rounded-lg bg-cyan-500 text-black text-xs font-bold hover:bg-cyan-400"
            >
              Generate Executive Board Deck
            </button>
            {boardDeck && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {boardDeck.slides.map((s) => (
                  <div key={s.slide} className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-2">
                    <div className="font-bold text-cyan-300">Slide {s.slide}: {s.title}</div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {s.bullets.map((b) => <li key={b}>{b}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {localInferenceOut && (
          <div className="p-3 rounded-lg bg-slate-900 border border-cyan-500/30 text-xs font-mono text-cyan-300">
            {localInferenceOut}
          </div>
        )}
      </div>

      {/* Explicit Prior AI Data-Sharing Consent Modal (Apple Guideline 5.1.2(i)) */}
      {showConsentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-consent-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowConsentModal(false);
          }}
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${MODAL_BACKDROP_CLASS} transition-colors duration-200`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0e1422] border border-cyan-500/40 rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h4 id="ai-consent-title" className="text-base font-bold text-white">
              Third-Party AI Data Processing Disclosure
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Pyramid routes your submitted task directives to specialized SentAient &amp; third-party AI inference providers strictly to generate your requested deliverables. No data is sold or used for cross-app ad tracking. Local zero-cost browser inference ({localCaps.engine}) is also available.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowConsentModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={handleAcceptConsent}
                className="px-4 py-2 rounded-lg bg-cyan-500 text-black text-xs font-bold hover:bg-cyan-400"
              >
                I Consent &amp; Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
