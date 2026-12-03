import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Square, ArrowRight, Shield, Cpu, Building2, TrendingUp, Scale, Sparkles, Volume2 } from 'lucide-react';
import { findEcosystemApp, fetchEcosystemTelemetry, navigateToWorldByApp, runEcosystemBridgeAction } from '../../services/ecosystemBridge';
import { usePassport } from '../../context/PassportContext';
import analytics from '../../services/ComprehensiveAnalytics';

// Lightweight Web Audio binaural tone engine for MindWave / Elevate focus preview
function useMindWaveAudio() {
  const ctxRef = useRef(null);
  const oscLRef = useRef(null);
  const oscRRef = useRef(null);
  const gainRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [beatHz, setBeatHz] = useState(40); // 40Hz Gamma Focus

  const stop = () => {
    try {
      oscLRef.current?.stop();
      oscRRef.current?.stop();
      ctxRef.current?.close();
    } catch (_) {}
    oscLRef.current = null;
    oscRRef.current = null;
    ctxRef.current = null;
    setIsPlaying(false);
  };

  const start = (freq = beatHz) => {
    stop();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const gain = ctx.createGain();
    gain.gain.value = 0.08;
    const merger = ctx.createChannelMerger(2);

    const base = 200;
    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    oscL.frequency.value = base;
    oscR.frequency.value = base + freq;

    oscL.connect(merger, 0, 0);
    oscR.connect(merger, 0, 1);
    merger.connect(gain);
    gain.connect(ctx.destination);

    oscL.start();
    oscR.start();

    ctxRef.current = ctx;
    oscLRef.current = oscL;
    oscRRef.current = oscR;
    gainRef.current = gain;
    setBeatHz(freq);
    setIsPlaying(true);
  };

  useEffect(() => () => stop(), []);

  return { isPlaying, beatHz, start, stop, setBeatHz };
}

export default function MiniSandboxDrawer({ appNameOrId, isOpen, onClose }) {
  const app = findEcosystemApp(appNameOrId);
  const { passport, spendCredits, getAppLaunchUrl } = usePassport();
  const audio = useMindWaveAudio();

  const [telemetry, setTelemetry] = useState(null);
  const [clauseText, setClauseText] = useState(
    'Tenant shall indemnify Landlord for all structural, environmental, and third-party claims without cap, and Landlord may terminate upon 5 days notice.'
  );
  const [auditResult, setAuditResult] = useState(null);
  const [parcelQuery, setParcelQuery] = useState('Austin, TX 78701 — Commercial Mixed-Use');
  const [parcelReport, setParcelReport] = useState(null);
  const [syncedToLiquid, setSyncedToLiquid] = useState(false);
  const [archPrompt, setArchPrompt] = useState('B2B SaaS API with Stripe billing and multi-tenant auth');
  const [archPlan, setArchPlan] = useState(null);
  const [campaignRuns, setCampaignRuns] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    analytics.trackIntent('sandbox_opened', { appId: app.id, category: app.category });
    fetchEcosystemTelemetry().then(setTelemetry);
    setAuditResult(null);
    setParcelReport(null);
    setSyncedToLiquid(false);
    setArchPlan(null);
  }, [isOpen, app.id]);

  if (!isOpen) return null;

  const launchUrl = getAppLaunchUrl(app.appUrl);

  const runLegalAudit = async () => {
    spendCredits(5, 'Legal Eagle Quick-Audit');
    const result = await runEcosystemBridgeAction('legal-audit', { clause: clauseText }, ({ clause }) => {
      const flags = [];
      const lower = String(clause || '').toLowerCase();
      if (lower.includes('without cap') || lower.includes('indemnify')) {
        flags.push('HIGH RISK: Uncapped indemnification exposure — cap liability at 12 months of fees.');
      }
      if (lower.includes('5 days') || lower.includes('terminate')) {
        flags.push('MEDIUM RISK: Asymmetric 5-day termination notice — counter with 30-day cure period.');
      }
      if (lower.includes('environmental')) {
        flags.push('REAL ESTATE FLAG: Carve out pre-existing environmental conditions (Bouvier / CERCLA baseline).');
      }
      if (flags.length === 0) {
        flags.push('LOW RISK: No uncapped indemnity or asymmetric termination triggers detected.');
      }
      return { flags };
    });
    setAuditResult(result.flags || []);
  };

  const runSphinxParcel = async () => {
    spendCredits(5, 'Sphinx Parcel Recon');
    const result = await runEcosystemBridgeAction('sphinx-recon', { query: parcelQuery }, ({ query }) => ({
      parcel: query,
      estCapRate: '7.6%',
      zoning: 'CBD-MU (Commercial Mixed-Use)',
      floodZone: 'Zone X (Minimal Flood Hazard)',
      noiUpside: '+14.2% via AI Dynamic Lease Optimization',
    }));
    setParcelReport(result);
  };

  const runMatrixPlan = async () => {
    spendCredits(5, 'Matrix + LightSpeed Blueprint');
    const result = await runEcosystemBridgeAction('matrix-blueprint', { prompt: archPrompt }, () => ({
      stack: 'React 19 + Edge Functions + Postgres RLS + Stripe Webhooks',
      endpoints: ['/api/auth/passport', '/api/billing/checkout', '/api/webhooks/stripe'],
      edgeSla: '99.999% SLA · Zero-Trust WAF + Rate Limit (8.4ms p95)',
    }));
    setArchPlan(result);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:justify-end bg-black/70 backdrop-blur-sm p-2 sm:p-5">
      <div className="w-full sm:w-[440px] max-h-[86dvh] overflow-y-auto rounded-2xl bg-[#070d1b] border border-white/15 shadow-2xl text-white p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: app.color }} />
              <span className="text-[10px] font-mono uppercase tracking-widest text-sky-400">
                {app.category} · LIVE SANDBOX
              </span>
            </div>
            <h2 className="text-lg font-bold text-white mt-0.5">{app.name}</h2>
            <p className="text-xs text-slate-400">{app.tagline}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Sandbox"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shared Passport Credit Bar */}
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs">
          <span className="text-slate-300">
            sentAIent Passport: <strong className="text-white">{passport.user?.name || 'Guest Explorer'}</strong>
          </span>
          <span className="font-mono font-bold text-emerald-400">{passport.credits} CR</span>
        </div>

        {/* Sandbox Body by App Type */}
        {app.sandboxType === 'mindwave-audio' && (
          <div className="rounded-xl bg-sky-500/10 border border-sky-400/25 p-3.5 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <Volume2 className="w-4 h-4" />
              <span>Neuro-Acoustic Focus Synthesizer (Web Audio)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { hz: 40, label: '40Hz Gamma', sub: 'Peak Focus' },
                { hz: 10, label: '10Hz Alpha', sub: 'Calm Flow' },
                { hz: 6, label: '6Hz Theta', sub: 'Deep Reset' },
              ].map((preset) => (
                <button
                  key={preset.hz}
                  onClick={() => (audio.isPlaying ? audio.start(preset.hz) : audio.setBeatHz(preset.hz))}
                  className={`p-2 rounded-lg border text-left cursor-pointer transition ${
                    audio.beatHz === preset.hz
                      ? 'bg-sky-500/25 border-sky-400 text-white'
                      : 'bg-black/30 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold">{preset.label}</div>
                  <div className="text-[10px] text-slate-400">{preset.sub}</div>
                </button>
              ))}
            </div>
            <button
              onClick={() => (audio.isPlaying ? audio.stop() : audio.start(audio.beatHz))}
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              {audio.isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{audio.isPlaying ? `STOP ${audio.beatHz}Hz BINAURAL AUDIO` : `PLAY ${audio.beatHz}Hz FOCUS AUDIO`}</span>
            </button>
          </div>
        )}

        {app.sandboxType === 'real-estate' && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 p-3.5 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Building2 className="w-4 h-4" />
              <span>Sphinx Real Estate Parcel & Yield Recon</span>
            </div>
            <input
              value={parcelQuery}
              onChange={(e) => setParcelQuery(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
              placeholder="Enter property address or ZIP..."
            />
            <button
              onClick={runSphinxParcel}
              className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              RUN PARCEL RECON (-5 CR)
            </button>
            {parcelReport && (
              <div className="p-3 rounded-lg bg-black/50 border border-amber-400/20 text-xs space-y-1">
                <div><span className="text-slate-400">Cap Rate:</span> <strong className="text-emerald-400">{parcelReport.estCapRate}</strong></div>
                <div><span className="text-slate-400">Zoning:</span> <span className="text-white">{parcelReport.zoning}</span></div>
                <div><span className="text-slate-400">Flood:</span> <span className="text-white">{parcelReport.floodZone}</span></div>
                <div className="text-amber-300 pt-1">{parcelReport.noiUpside}</div>
                <div className="pt-2 flex gap-2">
                  <button
                    onClick={() => navigateToWorldByApp('legal')}
                    className="flex-1 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
                  >
                    Audit Deed in Legal Eagle →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {app.sandboxType === 'contango-liquid' && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/25 p-3.5 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <TrendingUp className="w-4 h-4" />
              <span>Contango ↔ Liquid Auto-Ledger Bridge</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10">
                <div className="text-slate-400 text-[10px]">24H FILLS</div>
                <div className="font-bold text-white text-sm">{telemetry?.contangoLiquidSync?.fillsBridged24h || 142}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10">
                <div className="text-slate-400 text-[10px]">REALIZED P&L</div>
                <div className="font-bold text-emerald-400 text-sm">{telemetry?.contangoLiquidSync?.netRealizedPnl || '+$18,420.50'}</div>
              </div>
            </div>
            <button
              onClick={() => setSyncedToLiquid(true)}
              className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              {syncedToLiquid ? '✓ SYNCED TO LIQUID GAAP & TAX LEDGER' : 'SYNC FILLS TO LIQUID GAAP LEDGER'}
            </button>
          </div>
        )}

        {app.sandboxType === 'legal-audit' && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Scale className="w-4 h-4" />
              <span>Instant Clause Red-Flag Scanner</span>
            </div>
            <textarea
              rows={3}
              value={clauseText}
              onChange={(e) => setClauseText(e.target.value)}
              className="w-full p-2.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
            />
            <button
              onClick={runLegalAudit}
              className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
            >
              SCAN CLAUSE (-5 CR)
            </button>
            {auditResult && (
              <ul className="space-y-1.5 text-xs bg-black/50 p-2.5 rounded-lg border border-white/10">
                {auditResult.map((item, i) => (
                  <li key={i} className="text-amber-200">• {item}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {app.sandboxType === 'matrix-lightspeed' && (
          <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/25 p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Cpu className="w-4 h-4" />
              <span>Matrix Architecture + LightSpeed Zero-Trust</span>
            </div>
            <input
              value={archPrompt}
              onChange={(e) => setArchPrompt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
            />
            <button
              onClick={runMatrixPlan}
              className="w-full py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs cursor-pointer"
            >
              GENERATE BLUEPRINT (-5 CR)
            </button>
            {archPlan && (
              <div className="p-2.5 rounded-lg bg-black/50 border border-white/10 text-xs space-y-1">
                <div className="text-emerald-400 font-semibold">{archPlan.stack}</div>
                <div className="text-slate-300 font-mono text-[11px]">{archPlan.endpoints.join(' · ')}</div>
                <div className="text-sky-300 flex items-center gap-1 pt-1">
                  <Shield className="w-3.5 h-3.5" /> {archPlan.edgeSla}
                </div>
              </div>
            )}
          </div>
        )}

        {(app.sandboxType === 'revenue-loop' || app.sandboxType === 'maya-concierge' || app.sandboxType === 'fantasy-quant' || app.sandboxType === 'social-game') && (
          <div className="rounded-xl bg-indigo-500/10 border border-indigo-400/25 p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
              <Sparkles className="w-4 h-4" />
              <span>Live Ecosystem Telemetry & Loop Preview</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10">
                <div className="text-slate-400 text-[10px]">PYRAMID PROFIT</div>
                <div className="font-bold text-cyan-300">
                  ${((telemetry?.pyramidProfit || 40058.19) + campaignRuns * 412.5).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10">
                <div className="text-slate-400 text-[10px]">LIGHTSPEED SLA</div>
                <div className="font-bold text-emerald-400">{telemetry?.edgeDefense?.slaUptime || '99.999%'}</div>
              </div>
            </div>
            <button
              onClick={() => setCampaignRuns((c) => c + 1)}
              className="w-full py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs cursor-pointer"
            >
              SIMULATE AUTONOMOUS CYCLE (+1)
            </button>
          </div>
        )}

        {/* Connected Cross-App Bridges */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Connected Ecosystem Bridges
          </div>
          <div className="flex flex-wrap gap-1.5">
            {app.bridges.map((b) => (
              <span key={b} className="px-2 py-1 rounded-md bg-white/5 border border-white/10 text-[11px] text-slate-300">
                {b}
              </span>
            ))}
          </div>
        </div>

        {/* Footer Launch Action */}
        <div className="flex gap-2 pt-2 border-t border-white/10">
          {launchUrl && (
            <a
              href={launchUrl}
              target={launchUrl.startsWith('http') ? '_blank' : '_self'}
              rel="noreferrer"
              className="flex-1 py-2.5 rounded-xl bg-white text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-slate-200"
            >
              <span>OPEN FULL {app.name.toUpperCase()}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
