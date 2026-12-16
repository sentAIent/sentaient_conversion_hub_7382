'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FlaskConical,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import type {
  InjurySeverity,
  InjurySide,
  InjuryStatusOverride,
  QuintupleCheckGameReport,
  SlateQuintupleCheckReport,
} from '@/lib/quant/preGameVerificationEngine';
import {
  ALL_NFL_DAY_SLOTS,
  type GamePreKickoffScheduleRow,
  type PreKickoffRefreshLogEntry,
  type PreKickoffWindowKind,
} from '@/lib/quant/preKickoffRefreshEngine';
import { getDefensiveSystemProfile } from '@/lib/quant/adminComparisonLedgerEngine';

interface PreGameVerificationPanelProps {
  initialReport: SlateQuintupleCheckReport;
  initialSelectedGameId?: string;
  preKickoffWindows?: GamePreKickoffScheduleRow[];
  preKickoffRefreshLogs?: PreKickoffRefreshLogEntry[];
}

const GATE_BADGE_STYLES: Record<SlateQuintupleCheckReport['publishGate'], string> = {
  APPROVED_TO_PUBLISH: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  APPROVED_WITH_MONITORING: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  BLOCKED: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
};

const GAME_STATUS_STYLES: Record<QuintupleCheckGameReport['overallStatus'], string> = {
  VERIFIED_READY: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  WARNING_MONITOR: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  BLOCKED_HOLD: 'border-rose-500/50 bg-rose-500/20 text-rose-300',
};

const PASS_STATUS_ICON = {
  PASS: <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />,
  WARN: <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />,
  FAIL: <XCircle className="h-4 w-4 text-rose-400 shrink-0" />,
};

export function PreGameVerificationPanel({
  initialReport,
  initialSelectedGameId,
  preKickoffWindows,
  preKickoffRefreshLogs,
}: PreGameVerificationPanelProps) {
  const [report, setReport] = useState<SlateQuintupleCheckReport>(initialReport);
  const [windowRows, setWindowRows] = useState<GamePreKickoffScheduleRow[]>(
    preKickoffWindows || []
  );
  const [refreshLogs, setRefreshLogs] = useState<PreKickoffRefreshLogEntry[]>(
    preKickoffRefreshLogs || []
  );
  const [selectedGameId, setSelectedGameId] = useState<string>(
    initialSelectedGameId || initialReport.games[0]?.gameId || ''
  );
  const [runningLiveCheck, setRunningLiveCheck] = useState(false);
  const [runningWindowKind, setRunningWindowKind] =
    useState<PreKickoffWindowKind | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simPlayerName, setSimPlayerName] = useState('');
  const [simTeam, setSimTeam] = useState('');
  const [simSide, setSimSide] = useState<InjurySide>('OFFENSE');
  const [simPosition, setSimPosition] = useState('WR');
  const [simStatus, setSimStatus] = useState<InjurySeverity>('OUT');
  const [simReconcile, setSimReconcile] = useState(true);
  const [simMessage, setSimMessage] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedGameId) {
      setSelectedGameId(initialSelectedGameId);
    }
  }, [initialSelectedGameId]);

  const activeGame = useMemo<QuintupleCheckGameReport | null>(() => {
    return (
      report.games.find((g) => g.gameId === selectedGameId) || report.games[0] || null
    );
  }, [report, selectedGameId]);

  const selectablePlayers = useMemo(() => {
    if (!activeGame) return [];
    const { away, home } = activeGame.confirmedLineups;
    return [
      { name: away.qb1, team: away.team, side: 'OFFENSE' as const, pos: 'QB' },
      { name: away.rb1, team: away.team, side: 'OFFENSE' as const, pos: 'RB' },
      { name: away.wr1, team: away.team, side: 'OFFENSE' as const, pos: 'WR' },
      { name: away.te1, team: away.team, side: 'OFFENSE' as const, pos: 'TE' },
      { name: `${away.team} LT1`, team: away.team, side: 'OFFENSE' as const, pos: 'LT' },
      { name: `${away.team} CB1`, team: away.team, side: 'DEFENSE' as const, pos: 'CB1' },
      { name: home.qb1, team: home.team, side: 'OFFENSE' as const, pos: 'QB' },
      { name: home.rb1, team: home.team, side: 'OFFENSE' as const, pos: 'RB' },
      { name: home.wr1, team: home.team, side: 'OFFENSE' as const, pos: 'WR' },
      { name: home.te1, team: home.team, side: 'OFFENSE' as const, pos: 'TE' },
      { name: `${home.team} LT1`, team: home.team, side: 'OFFENSE' as const, pos: 'LT' },
      { name: `${home.team} CB1`, team: home.team, side: 'DEFENSE' as const, pos: 'CB1' },
    ];
  }, [activeGame]);

  useEffect(() => {
    if (selectablePlayers.length > 0) {
      const first = selectablePlayers[2] || selectablePlayers[0];
      setSimPlayerName(first.name);
      setSimTeam(first.team);
      setSimSide(first.side);
      setSimPosition(first.pos);
    }
  }, [selectablePlayers]);

  async function handleRerunLiveCheck(windowType?: PreKickoffWindowKind) {
    setRunningLiveCheck(true);
    setRunningWindowKind(windowType || null);
    setSimMessage(null);
    try {
      const res = await fetch('/api/quant-ledger/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          liveSync: true,
          dryRun: true,
          reconcileOutPlayers: true,
          windowType,
        }),
      });
      const json = await res.json();
      if (json?.verificationReport) {
        setReport(json.verificationReport as SlateQuintupleCheckReport);
        if (Array.isArray(json.preKickoffWindows)) {
          setWindowRows(json.preKickoffWindows as GamePreKickoffScheduleRow[]);
        }
        if (Array.isArray(json.preKickoffRefreshLogs)) {
          setRefreshLogs(json.preKickoffRefreshLogs as PreKickoffRefreshLogEntry[]);
        }
        const windowLabel =
          windowType === 'inactives'
            ? 'T-90m Official Inactives Window'
            : windowType === 'warmups'
              ? 'T-30m Warmups Final Check'
              : '5-Pass Live Verification';
        setSimMessage(
          `${windowLabel} complete (${json.verificationReport.totalPassesPassed}/${json.verificationReport.totalPassesExecuted} passes passed · ESPN=${json.liveFeedTelemetry?.espnScoreboardChecked ? 'Online' : 'Offline Fallback'}, Sleeper=${json.liveFeedTelemetry?.sleeperPlayersChecked ? 'Online' : 'Canonical'}).`
        );
      }
    } catch (err) {
      setSimMessage(err instanceof Error ? err.message : 'Unable to execute 5-pass check');
    } finally {
      setRunningLiveCheck(false);
      setRunningWindowKind(null);
    }
  }

  async function handleRunCascadeSimulation() {
    if (!activeGame || !simPlayerName) return;
    setSimulating(true);
    setSimMessage(null);
    try {
      const override: InjuryStatusOverride = {
        gameId: activeGame.gameId,
        playerName: simPlayerName,
        team: simTeam,
        side: simSide,
        position: simPosition,
        status: simStatus,
        injury: 'Simulated Pre-Game Status Check',
      };
      const res = await fetch('/api/quant-ledger/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          liveSync: false,
          dryRun: true,
          reconcileOutPlayers: simReconcile,
          overrides: [override],
        }),
      });
      const json = await res.json();
      if (json?.verificationReport) {
        const nextReport = json.verificationReport as SlateQuintupleCheckReport;
        setReport(nextReport);
        const updatedGame = nextReport.games.find((g) => g.gameId === activeGame.gameId);
        setSimMessage(
          `Simulated ${simPlayerName} (${simTeam} ${simSide} ${simPosition} -> ${simStatus}, Reconcile=${simReconcile ? 'ON' : 'OFF'}): Game gate = ${updatedGame?.overallStatus} (${updatedGame?.passesPassed}/5 passes). Slate gate = ${nextReport.publishGate}.`
        );
      }
    } catch (err) {
      setSimMessage(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setSimulating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Slate-Wide Quintuple-Check Gate Summary */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-mono font-bold ${GATE_BADGE_STYLES[report.publishGate]}`}
              >
                {report.publishGate === 'BLOCKED' ? (
                  <ShieldAlert size={14} />
                ) : (
                  <ShieldCheck size={14} />
                )}
                SLATE PUBLISH GATE: {report.publishGate}
              </span>
              <QuantTooltip termKey="quintuple_check_gate" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Mandatory 5-Pass Pre-Game Data, Lineup &amp; Off/Def Injury Cascade Audit
            </h2>
            <p className="text-xs text-slate-400">
              Every Week {report.week} game undergoes 5 sequential verification gates before predictions formulate or publish ({report.totalPassesPassed}/{report.totalPassesExecuted} passes clean).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleRerunLiveCheck('inactives')}
              disabled={runningLiveCheck}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-mono font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-60 transition-colors"
            >
              <Clock size={13} />
              {runningWindowKind === 'inactives'
                ? 'Syncing T-90m Inactives...'
                : 'Run T-90m Official Inactives Check'}
            </button>
            <button
              type="button"
              onClick={() => handleRerunLiveCheck('warmups')}
              disabled={runningLiveCheck}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-mono font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-60 transition-colors"
            >
              <Activity size={13} />
              {runningWindowKind === 'warmups'
                ? 'Checking T-20m Warmups...'
                : 'Run T-20m Warmups Final Check'}
            </button>
            <button
              type="button"
              onClick={() => handleRerunLiveCheck()}
              disabled={runningLiveCheck}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-mono font-bold text-white hover:bg-cyan-500 disabled:opacity-60 transition-colors"
            >
              <RefreshCw size={13} className={runningLiveCheck ? 'animate-spin' : ''} />
              {runningLiveCheck && !runningWindowKind
                ? 'Running 5-Pass Audit...'
                : 'Re-Run Live 5-Pass Check'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Passes Cleared</div>
            <div className="mt-1 text-lg font-black text-emerald-400 font-mono">
              {report.totalPassesPassed}/{report.totalPassesExecuted}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Games Ready / Mon / Hold</div>
            <div className="mt-1 text-lg font-black text-white font-mono">
              {report.verifiedReadyCount} / {report.warningMonitorCount} /{' '}
              <span className={report.blockedHoldCount > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                {report.blockedHoldCount}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Offensive Injuries</div>
            <div className="mt-1 text-lg font-black text-amber-300 font-mono">
              {report.totalOffensiveInjuriesAudited} Audited
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Defensive Injuries</div>
            <div className="mt-1 text-lg font-black text-purple-300 font-mono">
              {report.totalDefensiveInjuriesAudited} Audited
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Player Cascades</div>
            <div className="mt-1 text-lg font-black text-cyan-300 font-mono">
              {report.totalPlayerCascadesComputed} Priced
            </div>
          </div>
        </div>

        {report.blockingReasons.length > 0 && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200 space-y-1">
            <div className="font-bold uppercase tracking-wider text-rose-300">
              Publish Gate Hold Blockers ({report.blockingReasons.length})
            </div>
            {report.blockingReasons.map((reason, idx) => (
              <div key={idx}>• {reason}</div>
            ))}
          </div>
        )}

        {simMessage && (
          <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/30 px-3.5 py-2.5 text-xs font-mono text-indigo-200">
            {simMessage}
          </div>
        )}
      </section>

      {/* Dual-Window Pre-Kickoff Automation Schedule (WED through MNF) */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Clock className="h-4 w-4 text-amber-400" />
            Automated Dual-Window Pre-Kickoff Refresh Coverage (T-90..60m Inactives &amp; T-30..5m Warmups)
          </div>
          <span className="text-[11px] font-mono text-emerald-300">
            All 9 NFL Windows Armed (WED · TNF · FRI · SAT · SUN INTL/1PM/4PM · SNF · MNF)
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2 text-[10px] font-mono">
          {ALL_NFL_DAY_SLOTS.map((spec) => (
            <div
              key={spec.slot}
              className="rounded-lg border border-slate-800 bg-slate-950/80 p-2 space-y-0.5"
            >
              <div className="font-bold text-cyan-300">{spec.slot}</div>
              <div className="text-slate-300 truncate">{spec.typicalKickoffEt}</div>
              <div className="text-amber-300/90 truncate">{spec.inactivesCronWindowEt}</div>
              <div className="text-emerald-300/90 truncate">{spec.warmupsCronWindowEt}</div>
            </div>
          ))}
        </div>
        {refreshLogs.length > 0 && (
          <div className="rounded-lg border border-slate-800/90 bg-slate-950/65 px-3 py-2 text-[11px] font-mono text-slate-300">
            <span className="text-emerald-400 font-bold">Latest Window Log:</span>{' '}
            {refreshLogs[0].notes} ({refreshLogs[0].injuriesAudited} injuries · Gate:{' '}
            {refreshLogs[0].publishGate})
          </div>
        )}
      </section>

      {/* Game Selector Grid (All Week 14 Games) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
        {report.games.map((g) => {
          const active = activeGame?.gameId === g.gameId;
          const winRow = windowRows.find((w) => w.gameId === g.gameId);
          return (
            <button
              key={g.gameId}
              type="button"
              onClick={() => setSelectedGameId(g.gameId)}
              className={`rounded-xl border p-2.5 text-left font-mono transition ${
                active
                  ? 'border-cyan-500 bg-cyan-950/40 shadow-md'
                  : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="font-bold text-white">{g.matchupLabel}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold border ${GAME_STATUS_STYLES[g.overallStatus]}`}
                >
                  {g.passesPassed}/5
                </span>
              </div>
              <div className="mt-1 text-[10px] text-slate-400">
                {g.injuryReports.length} inj · {g.playerImpactLedger.length} cascades
                {winRow ? ` · ${winRow.slot}` : ''}
              </div>
            </button>
          );
        })}
      </section>

      {activeGame && (
        <div className="space-y-6">
          {/* Selected Game Header & 5-Pass Cards */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-white">{activeGame.matchupLabel}</h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-bold ${GAME_STATUS_STYLES[activeGame.overallStatus]}`}
                  >
                    {activeGame.overallStatus} ({activeGame.passesPassed}/5 ·{' '}
                    {activeGame.verificationScorePct}%)
                  </span>
                </div>
                <p className="text-xs font-mono text-slate-400 mt-1">
                  {activeGame.kickoffLabel} · {activeGame.gameLevelNetAdjustment.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent('fq:open-feedback', {
                      detail: {
                        category: 'ROSTER_TEAM_MISMATCH',
                        gameId: activeGame.gameId,
                        playerName: simPlayerName,
                        teamClaimedWrong: simTeam,
                      },
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-mono font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <ShieldAlert size={13} /> Flag Discrepancy
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
              {activeGame.passes.map((pass) => (
                <div
                  key={pass.passId}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-white">{pass.label}</span>
                    {PASS_STATUS_ICON[pass.status]}
                  </div>
                  <div className="font-mono text-[10px] text-cyan-300">
                    Checks: {pass.checksPassed}/{pass.checksTotal} ({pass.status})
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-300">
                    {pass.findings.slice(0, 2).map((f, idx) => (
                      <li key={idx}>• {f}</li>
                    ))}
                  </ul>
                  {pass.discrepancies.length > 0 && (
                    <div className="rounded bg-rose-950/50 p-1.5 text-[10px] text-rose-300">
                      {pass.discrepancies[0]}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Confirmed Starting Lineups (Away vs Home Offense + Defense) */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {[activeGame.confirmedLineups.away, activeGame.confirmedLineups.home].map((lineup) => (
              <div
                key={lineup.team}
                className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-bold text-white text-sm">
                    <Users className="h-4 w-4 text-cyan-400" /> {lineup.team} Confirmed Lineup &amp; Trenches
                  </span>
                  <span className="font-mono text-[11px] text-emerald-300">
                    OL {lineup.olHealthPct}% ({lineup.olStartersHealthy}/5) · DEF {lineup.defHealthPct}%
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                  <div className="rounded-lg bg-slate-950 p-2">
                    <span className="text-slate-500">QB1:</span>{' '}
                    <span className="text-white">{lineup.qb1}</span>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2">
                    <span className="text-slate-500">RB1:</span>{' '}
                    <span className="text-white">{lineup.rb1}</span>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2">
                    <span className="text-slate-500">TE1:</span>{' '}
                    <span className="text-white">{lineup.te1}</span>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2">
                    <span className="text-slate-500">WR1:</span>{' '}
                    <span className="text-white">{lineup.wr1}</span>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2 sm:col-span-2">
                    <span className="text-slate-500">WR2:</span>{' '}
                    <span className="text-white">{lineup.wr2}</span>
                  </div>
                </div>
                <div className="space-y-1 text-[11px] text-slate-300">
                  {(() => {
                    const dc = getDefensiveSystemProfile(lineup.team);
                    return (
                      <div className="text-[10px] font-mono text-purple-300">
                        DC: {dc.dcName} · #{dc.nflRank} EPA ({dc.defEpaPerPlay.toFixed(3)}) · {dc.blitzRatePct}% Blitz · {Math.round(dc.schemeInjuryDampener * 100)}% Inj Pass-Through
                      </div>
                    );
                  })()}
                  <div className="text-[10px] font-mono text-cyan-300/90">
                    Reserves Armed: QB2 {lineup.qbBackup || 'Backup QB'} · RB2{' '}
                    {lineup.rbBackup || 'Backup RB'} · OL Swing{' '}
                    {lineup.olSwingReserve || 'Swing OL'}
                  </div>
                  <div>
                    <span className="text-amber-300 font-semibold">O-Line Audit:</span>{' '}
                    {lineup.olKeyAbsenceNote}
                  </div>
                  <div>
                    <span className="text-purple-300 font-semibold">Defense Core:</span>{' '}
                    {lineup.defKeyAbsenceNote}
                  </div>
                </div>
              </div>
            ))}
          </section>

          {/* Offensive & Defensive Injury Cascade Matrix */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <Activity className="h-4 w-4 text-amber-400" />
                Offensive &amp; Defensive Injury Reports &amp; Multi-Order Cascade Impact
              </h3>
              <div className="flex items-center gap-3 text-xs">
                <QuantTooltip termKey="teammate_injury_cascade" />
                <QuantTooltip termKey="defensive_injury_exploitation" />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                    <th className="py-2 pr-3">Side</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Practice / Play%</th>
                    <th className="py-2">Downstream Teammate / Opponent / Game Effects</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {activeGame.injuryReports.map((inj) => (
                    <tr key={inj.injuryId}>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            inj.side === 'OFFENSE'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-purple-500/15 text-purple-300'
                          }`}
                        >
                          {inj.side}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-sans font-bold text-white">{inj.playerName}</div>
                        <div className="text-[10px] text-slate-400">
                          {inj.team} {inj.position} · {inj.injury}
                        </div>
                        {inj.reserveReplacement && (
                          <div className="text-[10px] text-emerald-300/90">
                            Next-Man-Up Reserve: {inj.reserveReplacement}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            inj.status === 'OUT' || inj.status === 'IR'
                              ? 'bg-rose-500/20 text-rose-300'
                              : inj.status === 'QUESTIONABLE' || inj.status === 'DOUBTFUL'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {inj.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300">
                        <div>{inj.practiceLog}</div>
                        <div className="text-[10px] text-cyan-300">{inj.expectedPlayProbPct}% play</div>
                      </td>
                      <td className="py-2.5 font-sans text-[11px] text-slate-300 space-y-1">
                        {inj.affectedEntities.length === 0 ? (
                          <span className="text-slate-500">Full availability expected — zero cascade haircut.</span>
                        ) : (
                          inj.affectedEntities.slice(0, 3).map((imp, idx) => (
                            <div key={idx} className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                                {imp.targetName}
                              </span>
                              {imp.fantasyPprDelta !== 0 && (
                                <span
                                  className={`font-mono text-[10px] font-bold ${
                                    imp.fantasyPprDelta > 0 ? 'text-emerald-400' : 'text-rose-400'
                                  }`}
                                >
                                  {imp.fantasyPprDelta > 0 ? '+' : ''}
                                  {imp.fantasyPprDelta} PPR
                                </span>
                              )}
                              {imp.olYbcDelta !== 0 && (
                                <span className="font-mono text-[10px] text-amber-300">
                                  {imp.olYbcDelta > 0 ? '+' : ''}
                                  {imp.olYbcDelta} OL YBC
                                </span>
                              )}
                              <span className="text-slate-400">— {imp.rationale}</span>
                            </div>
                          ))
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Per-Player Net Impact Ledger + Interactive Late-Scratch Cascade Simulator */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
              <h3 className="text-sm font-bold text-white">
                Net Player Performance Delta Ledger ({activeGame.matchupLabel})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                      <th className="py-2 pr-2">Player</th>
                      <th className="py-2 pr-2 text-right">Net PPR Δ</th>
                      <th className="py-2 pr-2 text-right">Prop Unit Δ</th>
                      <th className="py-2 pr-2 text-right">OL YBC / PBWR</th>
                      <th className="py-2">Trigger Injuries</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {activeGame.playerImpactLedger.map((row) => (
                      <tr key={`${row.team}-${row.playerName}`}>
                        <td className="py-2 pr-2 font-sans font-semibold text-white">
                          {row.playerName}{' '}
                          <span className="text-[10px] font-mono text-slate-400">
                            ({row.team} {row.position})
                          </span>
                        </td>
                        <td
                          className={`py-2 pr-2 text-right font-bold ${
                            row.netFantasyPprDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {row.netFantasyPprDelta > 0 ? `+${row.netFantasyPprDelta}` : row.netFantasyPprDelta}
                        </td>
                        <td className="py-2 pr-2 text-right text-cyan-300">
                          {row.netPropUnitDelta > 0 ? `+${row.netPropUnitDelta}` : row.netPropUnitDelta}
                        </td>
                        <td className="py-2 pr-2 text-right text-amber-300">
                          {row.olYbcDelta !== 0 ? `${row.olYbcDelta} YBC` : ''}{' '}
                          {row.pbwrDeltaPct !== 0 ? `${row.pbwrDeltaPct}% PBWR` : ''}
                          {row.olYbcDelta === 0 && row.pbwrDeltaPct === 0 ? '—' : ''}
                        </td>
                        <td className="py-2 font-sans text-[11px] text-slate-400">
                          {row.triggerInjuries.join(', ')}
                        </td>
                      </tr>
                    ))}
                    {activeGame.playerImpactLedger.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-500">
                          No material injury cascade shifts flagged for {activeGame.matchupLabel}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Interactive Late-Scratch & Teammate/Defense Cascade Simulator */}
            <section className="lg:col-span-5 rounded-2xl border border-indigo-500/35 bg-indigo-950/15 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-indigo-300">
                <FlaskConical className="h-4 w-4" />
                Pre-Game Late-Scratch &amp; Gate Simulator
              </div>
              <p className="text-xs text-slate-300">
                Test any offensive skill player, OL lineman, or defensive starter scratch to preview teammate/opponent cascade math and verify the hard publish gate.
              </p>

              <div className="space-y-2.5 text-xs font-mono">
                <div>
                  <label className="mb-1 block text-[10px] uppercase text-slate-400">
                    Target Player ({activeGame.matchupLabel})
                  </label>
                  <select
                    value={`${simTeam}:${simPlayerName}`}
                    onChange={(e) => {
                      const picked = selectablePlayers.find(
                        (p) => `${p.team}:${p.name}` === e.target.value
                      );
                      if (picked) {
                        setSimPlayerName(picked.name);
                        setSimTeam(picked.team);
                        setSimSide(picked.side);
                        setSimPosition(picked.pos);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  >
                    {selectablePlayers.map((p) => (
                      <option key={`${p.team}:${p.name}`} value={`${p.team}:${p.name}`}>
                        {p.team} · {p.side} · {p.pos} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[10px] uppercase text-slate-400">
                      Simulated Status
                    </label>
                    <select
                      value={simStatus}
                      onChange={(e) => setSimStatus(e.target.value as InjurySeverity)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    >
                      <option value="OUT">OUT (Full Scratch)</option>
                      <option value="DOUBTFUL">DOUBTFUL (18%)</option>
                      <option value="QUESTIONABLE">QUESTIONABLE (62%)</option>
                      <option value="ACTIVE">ACTIVE (100%)</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-[11px] text-slate-200 w-full cursor-pointer">
                      <input
                        type="checkbox"
                        checked={simReconcile}
                        onChange={(e) => setSimReconcile(e.target.checked)}
                        className="accent-indigo-500"
                      />
                      Auto-Reconcile Cascade
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRunCascadeSimulation}
                  disabled={simulating}
                  className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-60 transition-colors"
                >
                  {simulating
                    ? 'Simulating 5-Pass Re-Check...'
                    : 'Simulate 5-Pass Re-Check (Dry-Run)'}
                </button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
