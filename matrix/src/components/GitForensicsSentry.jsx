import React, { useState, useEffect, useCallback } from 'react';
import Icon from './AppIcon';

const AGENT_GUARD_PROMPT = `MANDATORY MONOREPO GIT RULE:
1. NEVER run "git add -A", "git add .", or "git reset --soft origin/main" from the repository root. Doing so from an older checkout silently deletes sibling apps pushed by other AI agents.
2. Immediately before committing, ALWAYS run: git pull --rebase --autostash origin main
3. Stage ONLY your assigned app directory: git add <your-app-dir>/
4. Verify zero unintended deletions with: git diff --cached --name-status --diff-filter=D`;

export default function GitForensicsSentry({ onAfterRestore }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState('');
  const [banner, setBanner] = useState(null);
  const [depth, setDepth] = useState(18);
  const [copiedRule, setCopiedRule] = useState(false);

  const fetchForensics = useCallback(async (customDepth = depth) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/matrix/git-forensics?depth=${customDepth}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      setBanner({ type: 'error', text: `Git Forensics API error: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }, [depth]);

  useEffect(() => {
    fetchForensics(depth);
  }, [fetchForensics, depth]);

  const handleRestore = async ({ scopes = null, dryRun = false } = {}) => {
    const key = dryRun ? 'dryrun' : (scopes ? scopes.join(',') : 'all');
    setActionBusy(key);
    setBanner(null);
    try {
      const res = await fetch('/api/matrix/git-forensics/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scopes, dryRun, depth }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Restore failed');
      if (dryRun) {
        setBanner({
          type: 'info',
          text: `Dry-Run Verified: ${json.totalRestoredFiles} clobbered/reverted files across ${json.restoredScopes.length} app scopes ready for non-destructive git archive extraction.`,
        });
      } else {
        setData(json.postCheck || data);
        setBanner({
          type: 'success',
          text: `Surgically restored ${json.totalRestoredFiles} files across ${json.restoredScopes.length} scopes without overwriting newer commits.`,
        });
        if (onAfterRestore) onAfterRestore(json);
      }
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setActionBusy('');
    }
  };

  const handleInstallShield = async () => {
    setActionBusy('shield');
    setBanner(null);
    try {
      const res = await fetch('/api/matrix/git-forensics/install-shield', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Shield installation failed');
      if (json.postCheck) setData(json.postCheck);
      setBanner({
        type: 'success',
        text: `Installed Multi-Agent Collision Shield (${json.hookPath}${json.installedGitHook ? ' + live .git/hooks/pre-commit' : ''}) and ${json.protocolPath}.`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setActionBusy('');
    }
  };

  const copyAgentRule = () => {
    navigator.clipboard?.writeText(AGENT_GUARD_PROMPT);
    setCopiedRule(true);
    setTimeout(() => setCopiedRule(false), 2500);
  };

  const pendingTotal = data?.totalPendingFiles || 0;
  const restoredTotal = data?.totalRestoredFiles || 0;
  const checks = data?.engineeringChecks || [];
  const passedChecks = checks.filter((c) => c.passed).length;

  return (
    <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Icon name="Shield" size={18} />
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Autonomous Git Forensics, Collision Guard &amp; Self-Healing Engineering Agent
            </h2>
            <span
              className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                pendingTotal === 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}
            >
              {pendingTotal === 0 ? 'TREE INTEGRITY VERIFIED' : `${pendingTotal} CLOBBERED FILES PENDING`}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Detects stale-checkout multi-agent overwrites, silent sibling-app deletions, merge markers, credential leaks, and broken ES imports — and surgically heals trees from Git object history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Commit Scan Depth"
            value={depth}
            onChange={(e) => setDepth(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 font-mono"
          >
            <option value={12}>Last 12 commits</option>
            <option value={18}>Last 18 commits</option>
            <option value={30}>Last 30 commits</option>
            <option value={45}>Last 45 commits</option>
          </select>

          <button
            onClick={() => fetchForensics(depth)}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
          >
            <Icon name="RefreshCw" size={13} className={loading ? 'animate-spin text-cyan-400' : 'text-cyan-400'} />
            Re-Audit Git Tree
          </button>

          <button
            onClick={handleInstallShield}
            disabled={Boolean(actionBusy)}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <Icon name="Lock" size={13} />
            {actionBusy === 'shield' ? 'Installing...' : 'Enforce Pre-Commit Shield'}
          </button>

          <button
            onClick={copyAgentRule}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-cyan-300 flex items-center gap-1.5"
          >
            <Icon name="Copy" size={13} />
            {copiedRule ? 'Copied Agent Rule!' : 'Copy AI Coder Git Rule'}
          </button>
        </div>
      </div>

      {/* Status Banner */}
      {banner && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            banner.type === 'error'
              ? 'bg-rose-950/50 border-rose-500/40 text-rose-200'
              : banner.type === 'success'
              ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
              : 'bg-cyan-950/50 border-cyan-500/40 text-cyan-200'
          }`}
        >
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-mono uppercase">HEAD Commit</div>
          <div className="text-sm font-bold text-white font-mono mt-0.5">
            {data?.headCommit?.shortSha || '—'}
          </div>
          <div className="text-[11px] text-slate-400 truncate mt-0.5">
            {data?.headCommit?.subject || 'Scanning...'}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-mono uppercase">Historical Clobbers Caught</div>
          <div className="text-lg font-bold text-amber-300 font-mono mt-0.5">
            {data?.clobberEvents?.length ?? 0} commits
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Scanned last {data?.scannedCommits || depth} commits
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-mono uppercase">Surgically Healed Files</div>
          <div className="text-lg font-bold text-emerald-400 font-mono mt-0.5">
            {restoredTotal.toLocaleString()} files
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {pendingTotal === 0 ? '0 missing on workspace disk' : `${pendingTotal} still missing`}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-mono uppercase">Engineering Guardrails</div>
          <div className="text-lg font-bold text-cyan-300 font-mono mt-0.5">
            {passedChecks}/{checks.length || 6} Passing
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Hooks, secrets, conflicts &amp; imports
          </div>
        </div>
      </div>

      {/* 6-Pillar Autonomous Engineering Diagnostics */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 font-mono">
            1. Autonomous Engineering &amp; Repository Hygiene Checks
          </h3>
          {pendingTotal > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleRestore({ dryRun: true })}
                disabled={Boolean(actionBusy)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 border border-slate-700"
              >
                Dry-Run Preview
              </button>
              <button
                onClick={() => handleRestore({ dryRun: false })}
                disabled={Boolean(actionBusy)}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold text-white"
              >
                {actionBusy === 'all' ? 'Restoring...' : `Heal All ${pendingTotal} Clobbered Files`}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {checks.map((chk) => (
            <div
              key={chk.id}
              className={`p-3 rounded-xl border flex items-start justify-between gap-3 ${
                chk.passed
                  ? 'bg-slate-900/50 border-slate-800'
                  : 'bg-rose-950/25 border-rose-500/40'
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={chk.passed ? 'text-emerald-400 font-bold text-xs' : 'text-rose-400 font-bold text-xs'}>
                    {chk.passed ? '✓' : '✕'}
                  </span>
                  <span className="text-xs font-semibold text-slate-100">{chk.label}</span>
                </div>
                <p className="text-[11px] text-slate-400 pl-5 break-words">{chk.detail}</p>
              </div>
              {chk.remediable && (
                <button
                  onClick={() =>
                    chk.actionId === 'restore_clobbered_files'
                      ? handleRestore({ dryRun: false })
                      : handleInstallShield()
                  }
                  disabled={Boolean(actionBusy)}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-[11px] font-bold text-white"
                >
                  Auto-Fix
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Detected Stale-Tree Clobber Incidents & Per-Scope Recovery Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
            2. Detected Stale-Tree Overwrite Commits
          </h3>
          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {(data?.clobberEvents || []).length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">
                No cross-app clobber commits detected in the scanned window.
              </div>
            ) : (
              data.clobberEvents.map((ev) => (
                <div key={ev.commitSha} className="p-3.5 rounded-xl bg-slate-900/70 border border-amber-500/30 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-amber-300">
                      commit {ev.commitSha} (parent {ev.parentSha})
                    </span>
                    <span className="text-[11px] font-mono text-rose-300 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                      -{ev.totalDeletedFiles} del / {ev.totalRevertedFiles} rev
                    </span>
                  </div>
                  <div className="text-xs text-slate-200 font-medium break-words">{ev.subject}</div>
                  <div className="text-[11px] text-slate-400">
                    Collateral scopes:{' '}
                    <span className="text-slate-200 font-mono">
                      {ev.clobberedScopes.map((s) => `${s.scope} (-${s.deletedCount})`).join(', ')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="xl:col-span-7 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 font-mono">
            3. Per-App Scope Recovery &amp; Verification Ledger
          </h3>
          <div className="max-h-[340px] overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/40 divide-y divide-slate-800/80">
            {(data?.scopeRecoveryPlan || []).map((row) => (
              <div key={`${row.restoreFromSha}-${row.scope}`} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-slate-100">{row.scope}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                      app: {row.targetAppId}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      source {row.restoreFromSha} (clobbered by {row.clobberedBySha})
                    </span>
                  </div>
                  {row.samplePaths?.length > 0 && (
                    <div className="text-[11px] text-slate-400 font-mono truncate">
                      Missing: {row.samplePaths.slice(0, 3).join(', ')}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {row.pendingRestoreCount === 0 ? (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] font-semibold">
                      ✓ {row.alreadyRestoredCount} Restored
                    </span>
                  ) : (
                    <>
                      <span className="text-[11px] font-mono text-rose-300">
                        {row.pendingRestoreCount} pending
                      </span>
                      <button
                        onClick={() => handleRestore({ scopes: [row.scope], dryRun: false })}
                        disabled={Boolean(actionBusy)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px]"
                      >
                        Restore
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
