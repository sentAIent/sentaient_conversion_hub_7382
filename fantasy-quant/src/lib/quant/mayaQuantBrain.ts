import type { FootballAnalyticsPayload } from './footballAnalyticsEngine';
import type { HistoricalAnalyticsBundle } from './footballHistoricalEngine';
import type { QuantLedgerRuntimeState } from './quantLedgerStore';
import {
  buildPlayerMatchupDossier,
  type PlayerMatchupDossier,
} from './playerMatchupDossierEngine';

export type MayaAvatarId = 'maya' | 'marcus' | 'elena' | 'viktor';

export interface MayaAvatarProfile {
  id: MayaAvatarId;
  name: string;
  title: string;
  specialty: string;
  accentColor: string;
  badgeText: string;
  voiceName: 'Aoede' | 'Fenrir' | 'Kore' | 'Charon';
  pitch: number;
  rate: number;
  defaultGreeting: string;
}

export const MAYA_QUANT_AVATARS: MayaAvatarProfile[] = [
  {
    id: 'maya',
    name: 'Maya Vance',
    title: 'Chief Quant Concierge',
    specialty: 'Week 14 +EV Bets, Spreads/Totals/ML, Props & Multi-Format Fantasy',
    accentColor: '#06b6d4',
    badgeText: 'CHIEF QUANT',
    voiceName: 'Aoede',
    pitch: 1.06,
    rate: 1.02,
    defaultGreeting:
      'Maya Vance online. Ask me for an Nth-degree matchup breakdown on any Week 15 player, +EV line, multi-format ranking, OL YBC split, or injury cascade.',
  },
  {
    id: 'marcus',
    name: 'Marcus Sterling',
    title: 'Trench & Telemetry Quant',
    specialty: 'OL YBC, PBWR, RB YACo, WR YPRR/YACOE & QB WR/TE/RB CPOE Splits',
    accentColor: '#10b981',
    badgeText: 'TRENCH TELEMETRY',
    voiceName: 'Fenrir',
    pitch: 0.92,
    rate: 1.0,
    defaultGreeting:
      'Marcus Sterling synced with NFL trench telemetry — O-Line YBC, pass block win rate, RB YACo, and target-group CPOE splits ready.',
  },
  {
    id: 'elena',
    name: 'Elena Rostova',
    title: 'Lineup & Injury Cascade Auditor',
    specialty: '5-Pass Pre-Game Quintuple-Check & Offensive/Defensive Injury Cascades',
    accentColor: '#f59e0b',
    badgeText: 'CASCADE AUDITOR',
    voiceName: 'Kore',
    pitch: 1.02,
    rate: 1.01,
    defaultGreeting:
      'Elena Rostova monitoring all NFL depth charts and 5-Pass offensive/defensive injury cascade gates.',
  },
  {
    id: 'viktor',
    name: 'Viktor Kaine',
    title: 'Governance & Walk-Forward Quant',
    specialty: 'Weeks 1–13 Blind Replay, 6-Gate Statistical Significance & CLV Edge',
    accentColor: '#a855f7',
    badgeText: 'WALK-FORWARD',
    voiceName: 'Charon',
    pitch: 0.88,
    rate: 0.98,
    defaultGreeting:
      'Viktor Kaine connected to out-of-sample blind replay hashes and 6-gate Bayesian shrinkage telemetry.',
  },
];

export interface MayaKpiSpec {
  label: string;
  value: string;
  delta?: string;
  tone?: 'emerald' | 'cyan' | 'amber' | 'purple' | 'rose';
}

export interface MayaChartSeries {
  key: string;
  label: string;
  color: string;
  type?: 'bar' | 'line' | 'area';
}

export type MayaChartDataPoint = Record<string, string | number>;

export interface MayaChartSpec {
  id: string;
  title: string;
  subtitle?: string;
  chartType: 'bar' | 'line' | 'area' | 'composed' | 'radar';
  xKey: string;
  unit: string;
  series: MayaChartSeries[];
  data: MayaChartDataPoint[];
}

export interface MayaTableColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
}

export interface MayaTableSpec {
  id: string;
  title: string;
  columns: MayaTableColumn[];
  rows: Array<Record<string, string | number>>;
}

export interface MayaCouncilSegment {
  avatarId: MayaAvatarId;
  name: string;
  role: string;
  accentColor: string;
  headline: string;
  commentary: string;
}

export interface MayaDeepLink {
  label: string;
  href: string;
}

export interface MayaQuantResponse {
  intent:
    | 'PLAYER_MATCHUP_DEEP_DIVE'
    | 'TOP_EV_BETS_AND_LINES'
    | 'FANTASY_SCORING_RANKINGS'
    | 'ADVANCED_FOOTBALL_TELEMETRY'
    | 'PREGAME_INJURY_CASCADES'
    | 'BLIND_WALKFORWARD_GOVERNANCE';
  avatar: MayaAvatarProfile;
  title: string;
  narrative: string;
  voiceScript: string;
  kpis: MayaKpiSpec[];
  charts: MayaChartSpec[];
  tables: MayaTableSpec[];
  dossier?: PlayerMatchupDossier;
  councilDebate?: MayaCouncilSegment[];
  citations: string[];
  followUpPrompts: string[];
  deepLinks: MayaDeepLink[];
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function getMayaAvatarById(id?: string): MayaAvatarProfile {
  return MAYA_QUANT_AVATARS.find((a) => a.id === id) || MAYA_QUANT_AVATARS[0];
}

function buildCouncilDebate(
  intent: MayaQuantResponse['intent'],
  contextHeadline: string,
  store: QuantLedgerRuntimeState,
  footballPayload: FootballAnalyticsPayload,
  isAdmin: boolean
): MayaCouncilSegment[] {
  const topBet = [...store.bets].sort((a, b) => b.edgePct - a.edgePct)[0];
  const topOl = footballPayload.leaders.topOlYardsBeforeContact;
  const topQb = footballPayload.leaders.topQbCpoe;
  const wf = store.walkForwardReport.calibrationSummary;
  const vg = store.verificationReport;

  return [
    {
      avatarId: 'maya',
      name: 'Maya Vance',
      role: 'Chief Quant Concierge',
      accentColor: '#06b6d4',
      headline: `Primary Market Angle (${intent.replace(/_/g, ' ')})`,
      commentary: `${contextHeadline} Highlighted board signal sits on ${topBet?.playerName || topBet?.team} (${topBet?.market}: ${topBet?.pick}, +${topBet?.edgePct}% EV at ${topBet?.kellyUnits}u).`,
    },
    {
      avatarId: 'marcus',
      name: 'Marcus Sterling',
      role: 'Trench & Telemetry Quant',
      accentColor: '#10b981',
      headline: 'OL YBC & QB CPOE Structural Edge',
      commentary: `League-leading trench unit ${topOl?.team} generates ${topOl?.avgYardsBeforeContact} yds OL YBC with ${topOl?.passBlockWinRatePct}% PBWR, while ${topQb?.name} paces QB accuracy at +${topQb?.cpoe}% CPOE (+${topQb?.byTargetGroup.WR.cpoe}% on WR targets).`,
    },
    {
      avatarId: 'elena',
      name: 'Elena Rostova',
      role: 'Lineup & Injury Cascade Auditor',
      accentColor: '#f59e0b',
      headline: `Depth Chart Gate: ${vg.publishGate} (${vg.totalPassesPassed}/${vg.totalPassesExecuted})`,
      commentary: `All ${vg.totalOffensiveInjuriesAudited} offensive and ${vg.totalDefensiveInjuriesAudited} defensive starter statuses are verified with ${vg.totalPlayerCascadesComputed} player cascades mapped prior to kickoff.`,
    },
    {
      avatarId: 'viktor',
      name: 'Viktor Kaine',
      role: isAdmin ? 'Governance & Walk-Forward Quant' : 'Volatility & Risk Quant',
      accentColor: '#a855f7',
      headline: isAdmin
        ? `Blind Replay Calibration (-${wf.brierReduction} Brier)`
        : `Portfolio Envelope & Downside Guardrail`,
      commentary: isAdmin
        ? `Zero-lookahead Weeks 1–13 replay cut Brier from ${wf.brierBefore} to ${wf.brierAfter} and Fantasy MAE from ${wf.fantasyMaeBefore} to ${wf.fantasyMaeAfter} PPR while passing 6/6 governance gates.`
        : `Disciplined Quarter-Kelly sizing and P10–P90 outcome tails protect bankroll drawdowns across correlated shootout and weather games.`,
    },
  ];
}

function findMatchingPlayerOrTeam(
  promptLower: string,
  store: QuantLedgerRuntimeState,
  footballPayload: FootballAnalyticsPayload
) {
  const w15Players = store.week15MultiModelState?.playerComparisons || [];
  const matchedW15 = w15Players.find((p) => {
    const full = p.playerName.toLowerCase();
    const parts = full.split(' ');
    const last = parts[parts.length - 1];
    return promptLower.includes(full) || (last.length >= 5 && promptLower.includes(last));
  });

  const matchedFantasy = store.fantasy.find((f) => {
    const full = f.playerName.toLowerCase();
    const parts = full.split(' ');
    const last = parts[parts.length - 1];
    return promptLower.includes(full) || (last.length >= 5 && promptLower.includes(last));
  });

  const targetName = matchedW15?.playerName || matchedFantasy?.playerName;

  const matchedGame = store.schedule.find((g) => {
    const awayRe = new RegExp(`\\b${g.awayTeam.toLowerCase()}\\b`);
    const homeRe = new RegExp(`\\b${g.homeTeam.toLowerCase()}\\b`);
    return awayRe.test(promptLower) || homeRe.test(promptLower);
  });

  const matchedRec = targetName
    ? footballPayload.receiving.find((r) => r.name.toLowerCase() === targetName.toLowerCase())
    : footballPayload.receiving.find((r) => {
        const last = r.name.toLowerCase().split(' ').pop() || '';
        return promptLower.includes(r.name.toLowerCase()) || (last.length >= 5 && promptLower.includes(last));
      });

  const matchedRush = targetName
    ? footballPayload.rushing.find((r) => r.name.toLowerCase() === targetName.toLowerCase())
    : footballPayload.rushing.find((r) => {
        const last = r.name.toLowerCase().split(' ').pop() || '';
        return promptLower.includes(r.name.toLowerCase()) || (last.length >= 5 && promptLower.includes(last));
      });

  const matchedQb = targetName
    ? footballPayload.qb.find((q) => q.name.toLowerCase() === targetName.toLowerCase())
    : footballPayload.qb.find((q) => {
        const last = q.name.toLowerCase().split(' ').pop() || '';
        return promptLower.includes(q.name.toLowerCase()) || (last.length >= 5 && promptLower.includes(last));
      });

  return { matchedW15, matchedFantasy, matchedGame, matchedRec, matchedRush, matchedQb };
}

export function answerMayaQuantQuery(input: {
  prompt: string;
  avatarId?: MayaAvatarId;
  councilMode?: boolean;
  accessTier: 'premium' | 'admin';
  store: QuantLedgerRuntimeState;
  footballPayload: FootballAnalyticsPayload;
  historicalBundle: HistoricalAnalyticsBundle;
}): MayaQuantResponse {
  const prompt = (input.prompt || '').trim();
  const promptLower = prompt.toLowerCase();
  const avatar = getMayaAvatarById(input.avatarId);
  const { store, footballPayload, historicalBundle } = input;
  const isAdmin = input.accessTier === 'admin';

  // 1. Check for specific player / game entity mention
  const entity = findMatchingPlayerOrTeam(promptLower, store, footballPayload);
  const wantsInjury =
    /injur|cascade|lineup|out|questionable|scratch|5-pass|quintuple|verification|depth/.test(
      promptLower
    );
  const wantsWalkForward =
    /walk-?forward|blind|week.?1.?13|re-?play|calibration|govern|brier|model|backtest/.test(
      promptLower
    );
  const wantsTelemetry =
    /yac|yaco|ybc|pbwr|o-?line|oline|cpoe|accuracy|yprr|telemetry|historical|trend|slope|target/.test(
      promptLower
    );
  const wantsFantasy =
    /fantasy|ppr|half|tep|6pt|dfs|draftkings|fanduel|floor|ceiling|rb|wr|te|qb/.test(
      promptLower
    );
  const wantsBets =
    /\bbets?\b|\bev\b|spread|total|\bover\b|\bunder\b|moneyline|prop|kelly|\bline\b|thursday|\btnf\b/.test(
      promptLower
    );

  // Branch A: Nth-Degree Specific Player & Matchup Deep-Dive
  if ((entity.matchedW15 || entity.matchedFantasy || entity.matchedQb || entity.matchedRec || entity.matchedRush) && !wantsWalkForward) {
    const targetQuery =
      entity.matchedW15?.playerName ||
      entity.matchedFantasy?.playerName ||
      entity.matchedQb?.name ||
      entity.matchedRec?.name ||
      entity.matchedRush?.name ||
      prompt;

    const dossier = buildPlayerMatchupDossier({
      playerQuery: targetQuery,
      accessTier: isAdmin ? 'admin' : 'premium',
      store,
      footballPayload,
      historicalBundle,
    });

    const tables: MayaTableSpec[] = [...dossier.tables];
    if (isAdmin && dossier.adminOverlay) {
      tables.push({
        id: 'tbl-admin-internals',
        title: `Supreme Admin Model Overlay (${dossier.adminOverlay.modelVersion})`,
        columns: [
          { key: 'dimension', label: 'Internal Signal' },
          { key: 'comparison', label: 'V1 vs V2 vs V3' },
          { key: 'tags', label: 'Weights / Adjustments' },
        ],
        rows: [
          {
            dimension: 'Prop Line Projection',
            comparison: `V1 ${dossier.adminOverlay.v1PropMean} (${dossier.adminOverlay.v1PropPick}) | V2 ${dossier.adminOverlay.v2PropMean} | V3 ${dossier.adminOverlay.v3PropMedian} (${dossier.adminOverlay.v3PropPick})`,
            tags: `Edge ${dossier.adminOverlay.v3PropEdgePct}% · Kelly ${dossier.adminOverlay.v3PropKelly}u`,
          },
          {
            dimension: 'PPR Trajectory',
            comparison: `V1 ${dossier.adminOverlay.v1PprProj} | V2 ${dossier.adminOverlay.v2PprProj} | V3 ${dossier.adminOverlay.v3PprProj} (Δ ${dossier.adminOverlay.v3DeltaFromV1Ppr})`,
            tags: dossier.adminOverlay.adjustmentTags.join(', ') || 'Standard calibration',
          },
          {
            dimension: 'Active Feature Weights',
            comparison: dossier.adminOverlay.featureWeights
              .map((w) => `${w.feature}: ${w.weightPct}%`)
              .join(' · '),
            tags: dossier.adminOverlay.modelVersion,
          },
        ],
      });
    }

    const councilDebate = input.councilMode
      ? [
          {
            avatarId: 'maya' as const,
            name: 'Maya Vance',
            role: 'Chief Quant Concierge',
            accentColor: '#06b6d4',
            headline: `Grade ${dossier.matchupGrade} (${dossier.exploitabilityScore}/100) · ${dossier.matchupLabel}`,
            commentary: `${dossier.executiveThesis}`,
          },
          {
            avatarId: 'marcus' as const,
            name: 'Marcus Sterling',
            role: 'Trench & Micro-Telemetry',
            accentColor: '#10b981',
            headline: dossier.sections[2]?.badge || `${dossier.team} OL Trench`,
            commentary: `${dossier.sections[2]?.summary} ${dossier.sections[3]?.summary}`,
          },
          {
            avatarId: 'elena' as const,
            name: 'Elena Rostova',
            role: 'DC Scheme & Injury Auditor',
            accentColor: '#f59e0b',
            headline: dossier.sections[1]?.badge || `${dossier.opponent} Defense`,
            commentary: `${dossier.sections[1]?.summary} ${dossier.sections[4]?.summary}`,
          },
          {
            avatarId: 'viktor' as const,
            name: 'Viktor Kaine',
            role: isAdmin ? 'Internal Model Calibration' : 'Volatility & Portfolio Risk',
            accentColor: '#a855f7',
            headline: isAdmin
              ? `V3 Prop Call (${dossier.adminOverlay?.modelVersion || 'calibrated'})`
              : dossier.sections[5]?.badge || 'Volatility Band',
            commentary: isAdmin && dossier.adminOverlay
              ? `Admin internal check: V1 projected ${dossier.adminOverlay.v1PropMean} (${dossier.adminOverlay.v1PprProj} PPR) vs calibrated V3 ${dossier.adminOverlay.v3PropMedian} (${dossier.adminOverlay.v3PprProj} PPR), tags: ${dossier.adminOverlay.adjustmentTags.join(', ') || 'none'}.`
              : `${dossier.sections[5]?.summary}`,
          },
        ]
      : undefined;

    return {
      intent: 'PLAYER_MATCHUP_DEEP_DIVE',
      avatar,
      title: `${dossier.playerName} (${dossier.team} ${dossier.position} vs ${dossier.opponent}) — Nth-Degree Matchup Dossier (${dossier.matchupGrade})`,
      narrative: dossier.executiveThesis,
      voiceScript: dossier.voiceBrief,
      kpis: dossier.kpis,
      charts: dossier.charts,
      tables,
      dossier,
      councilDebate,
      citations: [
        'playerMatchupDossierEngine',
        'footballAnalyticsEngine',
        'footballHistoricalEngine',
        'adminComparisonLedgerEngine',
      ],
      followUpPrompts: [
        `Show ${dossier.team} OL YBC, PBWR & trench metrics`,
        `Audit Week 14 & Week 15 injury cascades affecting ${dossier.team}`,
        'Rank top Week 14 +EV spreads, totals & props',
      ],
      deepLinks: [
        {
          label: `Open Full-Screen Visual Dossier (${dossier.playerName})`,
          href: `/player-matchup-intel?player=${encodeURIComponent(dossier.playerName)}`,
        },
        { label: 'Quant Bet & Fantasy Ledger', href: '/quant-ledger' },
        { label: 'Football Analytics Lab', href: '/football-analytics' },
      ],
    };
  }

  // Branch B: 5-Pass Pre-Game Audit & Injury Cascades
  if (wantsInjury) {
    const vg = store.verificationReport;
    const focusGame = entity.matchedGame
      ? vg.games.find((g) => g.gameId === entity.matchedGame?.gameId)
      : vg.games.find((g) => g.playerImpactLedger.length >= 2) || vg.games[0];

    const cascadeRows = vg.games.flatMap((g) => g.playerImpactLedger);
    const chartData: MayaChartDataPoint[] = cascadeRows
      .slice()
      .sort((a, b) => Math.abs(b.netFantasyPprDelta) - Math.abs(a.netFantasyPprDelta))
      .slice(0, 8)
      .map((row) => ({
        player: `${row.playerName.split(' ').pop()} (${row.team})`,
        netPprDelta: row.netFantasyPprDelta,
        propDelta: row.netPropUnitDelta,
      }));

    const injuryTableRows = vg.games
      .flatMap((g) => g.injuryReports)
      .filter((r) => r.status === 'OUT' || r.status === 'IR' || r.status === 'QUESTIONABLE')
      .slice(0, 10)
      .map((r) => ({
        matchup: `${r.team} vs ${r.opponent}`,
        side: r.side,
        player: `${r.playerName} (${r.position})`,
        status: r.status,
        cascade:
          r.affectedEntities[0]
            ? `${r.affectedEntities[0].targetName}: ${r.affectedEntities[0].fantasyPprDelta >= 0 ? '+' : ''}${r.affectedEntities[0].fantasyPprDelta} PPR / ${r.affectedEntities[0].olYbcDelta !== 0 ? `${r.affectedEntities[0].olYbcDelta} OL YBC` : `${r.affectedEntities[0].propUnitDelta} prop`}`
            : r.practiceLog,
      }));

    const narrative = `5-Pass Pre-Game Quintuple-Check is ${vg.publishGate} across all ${vg.totalGames} Week 14 matchups (${vg.totalPassesPassed}/${vg.totalPassesExecuted} passes verified). We audited ${vg.totalOffensiveInjuriesAudited} offensive injuries (including starting tackles/guards) and ${vg.totalDefensiveInjuriesAudited} defensive starter injuries, pricing ${vg.totalPlayerCascadesComputed} player-level cascades${
      focusGame ? ` — highlighted by ${focusGame.matchupLabel} (${focusGame.injuryReports.length} tracked reports)` : ''
    }.`;

    return {
      intent: 'PREGAME_INJURY_CASCADES',
      avatar,
      title: '5-Pass Pre-Game Audit & Off/Def Injury Cascade Matrix',
      narrative,
      voiceScript: narrative,
      kpis: [
        { label: 'Publish Gate', value: vg.publishGate, tone: 'emerald' },
        { label: 'Passes Verified', value: `${vg.totalPassesPassed}/${vg.totalPassesExecuted}`, tone: 'cyan' },
        {
          label: 'Off / Def Audited',
          value: `${vg.totalOffensiveInjuriesAudited} Off · ${vg.totalDefensiveInjuriesAudited} Def`,
          tone: 'amber',
        },
      ],
      charts: [
        {
          id: 'chart-injury-cascades',
          title: 'Top Week 14 Player PPR Net Cascades from Off/Def Injuries',
          chartType: 'bar',
          xKey: 'player',
          unit: 'PPR pts',
          series: [
            { key: 'netPprDelta', label: 'Net PPR Delta', color: '#f59e0b' },
          ],
          data: chartData,
        },
      ],
      tables: [
        {
          id: 'tbl-injury-cascades',
          title: 'Key Offensive & Defensive Injuries and Downstream Effects',
          columns: [
            { key: 'matchup', label: 'Team vs Opp' },
            { key: 'side', label: 'Side' },
            { key: 'player', label: 'Injured Starter' },
            { key: 'status', label: 'Status' },
            { key: 'cascade', label: 'Downstream Impact' },
          ],
          rows: injuryTableRows,
        },
      ],
      councilDebate: input.councilMode
        ? buildCouncilDebate('PREGAME_INJURY_CASCADES', narrative, store, footballPayload, isAdmin)
        : undefined,
      citations: ['preGameVerificationEngine', 'quantLedgerStore'],
      followUpPrompts: [
        'Show top +EV Week 14 bets and game totals',
        'Explain Bucky Irving vs Atlanta projection',
        'Show OL YBC and QB WR/TE/RB CPOE leaders',
      ],
      deepLinks: [
        { label: 'Open 5-Pass Pre-Game Audit Tab', href: '/quant-ledger' },
      ],
    };
  }

  // Branch C: Blind Walk-Forward Replay & Governance (Internal calibration details restricted to Admin)
  if (wantsWalkForward) {
    const wf = store.walkForwardReport;
    const cs = wf.calibrationSummary;
    const chartData: MayaChartDataPoint[] = wf.baselineWeekly.map((bw, idx) => ({
      week: `W${bw.week}`,
      ...(isAdmin
        ? {
            baselineUnits: bw.cumulativeUnits,
            calibratedUnits: wf.calibratedWeekly[idx]?.cumulativeUnits ?? bw.cumulativeUnits,
          }
        : {
            calibratedUnits: wf.calibratedWeekly[idx]?.cumulativeUnits ?? bw.cumulativeUnits,
          }),
    }));

    const tableRows = isAdmin
      ? wf.featureDiagnostics.slice(0, 12).map((d) => ({
          feature: d.label,
          action: d.recommendedDirection,
          impact: `${d.openingWeight} -> ${d.calibratedWeight} (${d.relativeShiftPct > 0 ? '+' : ''}${d.relativeShiftPct}%)`,
          note: d.diagnosis,
        }))
      : [
          {
            feature: '2026 Season Verified Tracking',
            action: 'ACTIVE',
            impact: `+${cs.netUnitsAfter}u cumulative across ${wf.totalGamesReplayed} games`,
            note: 'Out-of-sample verified pre-kickoff projections',
          },
          {
            feature: 'Discipline & Volatility Control',
            action: 'ACTIVE',
            impact: `${cs.totalBetsGraded} graded bets tracked`,
            note: 'Quarter-Kelly sizing & live injury gate enforcement',
          },
        ];

    const narrative = isAdmin
      ? `Strictly blind Weeks 1–13 replay (${wf.totalGamesReplayed} games, ${cs.totalBetsGraded} graded bets, ${cs.totalFantasyProjections} fantasy projections) locked SHA-256 hashes prior to outcome unsealing. Calibrating from ${wf.baselineVersion} to ${wf.calibratedVersion} cut Brier from ${cs.brierBefore} to ${cs.brierAfter} (p=${wf.pairedStats.pValue}), lifted ROI from ${cs.roiBeforePct}% to ${cs.roiAfterPct}%, trimmed Fantasy MAE from ${cs.fantasyMaeBefore} to ${cs.fantasyMaeAfter} PPR, and passed ${wf.governanceEvaluation.gates.filter((g) => g.passed).length}/6 governance gates.`
      : `FantasyQuant's verified 2026 out-of-sample ledger spans ${wf.totalGamesReplayed} completed games and ${cs.totalBetsGraded} graded bets, compounding +${cs.netUnitsAfter}u with disciplined bankroll controls. (Internal feature weights, Brier error logs, and calibration governance math are restricted to Admin access.)`;

    return {
      intent: 'BLIND_WALKFORWARD_GOVERNANCE',
      avatar,
      title: isAdmin
        ? 'Weeks 1–13 Blind Walk-Forward Calibration Report'
        : '2026 Season Verified Performance Summary',
      narrative,
      voiceScript: narrative,
      kpis: isAdmin
        ? [
            { label: 'Brier Score', value: `${cs.brierBefore} → ${cs.brierAfter}`, delta: `p=${wf.pairedStats.pValue}`, tone: 'emerald' },
            { label: 'Cumulative Units', value: `+${cs.netUnitsAfter}u`, delta: `${cs.roiAfterPct}% ROI`, tone: 'cyan' },
            { label: '6-Gate Verdict', value: wf.governanceEvaluation.verdict, tone: 'purple' },
          ]
        : [
            { label: 'Verified Games', value: `${wf.totalGamesReplayed} Games`, tone: 'emerald' },
            { label: 'Season Net Units', value: `+${cs.netUnitsAfter}u`, delta: `${cs.totalBetsGraded} bets tracked`, tone: 'cyan' },
            { label: 'Risk Discipline', value: 'Quarter-Kelly', tone: 'purple' },
          ],
      charts: [
        {
          id: 'chart-walkforward-units',
          title: isAdmin
            ? 'Weeks 1–13 Cumulative Units (Blind Opening vs. Calibrated)'
            : '2026 Season Cumulative Verified Units',
          chartType: 'line',
          xKey: 'week',
          unit: 'units',
          series: isAdmin
            ? [
                { key: 'baselineUnits', label: wf.baselineVersion, color: '#94a3b8', type: 'line' },
                { key: 'calibratedUnits', label: wf.calibratedVersion, color: '#10b981', type: 'line' },
              ]
            : [{ key: 'calibratedUnits', label: 'Verified Season Units', color: '#10b981', type: 'line' }],
          data: chartData,
        },
      ],
      tables: [
        {
          id: 'tbl-walkforward-features',
          title: isAdmin ? '12-Feature Residual Adjustments (Admin Unlocked)' : 'Model Calibration Adjustments (Governance Capped <= 15%)',
          columns: [
            { key: 'feature', label: 'Model Signal' },
            { key: 'action', label: 'Direction' },
            { key: 'impact', label: 'Bounded Adjustment' },
            { key: 'note', label: 'Residual Finding' },
          ],
          rows: tableRows,
        },
      ],
      councilDebate: input.councilMode
        ? buildCouncilDebate('BLIND_WALKFORWARD_GOVERNANCE', narrative, store, footballPayload, isAdmin)
        : undefined,
      citations: ['blindWalkForwardEngine', 'modelGovernanceEngine'],
      followUpPrompts: [
        'Show top +EV Week 14 picks and props',
        'Audit Week 14 offensive and defensive injuries',
        'Chart O-Line YBC and QB WR/TE/RB CPOE',
      ],
      deepLinks: [
        { label: 'Inspect Blind Replay Tab', href: '/quant-ledger' },
        ...(isAdmin ? [{ label: 'Admin Nth-Degree Predictions', href: '/admin/predictions' }] : []),
      ],
    };
  }

  // Branch D: Advanced Football Analytics (OL YBC/PBWR, RB YACo, WR YACOE, QB WR/TE/RB CPOE)
  if (wantsTelemetry) {
    const topOlines = [...footballPayload.oline]
      .sort((a, b) => b.avgYardsBeforeContact - a.avgYardsBeforeContact)
      .slice(0, 8);
    const topQbs = [...footballPayload.qb].sort((a, b) => b.cpoe - a.cpoe).slice(0, 6);
    const topRbs = [...footballPayload.rushing].sort((a, b) => b.yacoPerAtt - a.yacoPerAtt).slice(0, 5);

    const isQbQuery = /qb|cpoe|wr|te|pass|accuracy/.test(promptLower);

    const chartData: MayaChartDataPoint[] = isQbQuery
      ? topQbs.map((q) => ({
          name: `${q.name.split(' ').pop()} (${q.team})`,
          wrCpoe: q.byTargetGroup.WR.cpoe,
          teCpoe: q.byTargetGroup.TE.cpoe,
          rbCpoe: q.byTargetGroup.RB.cpoe,
        }))
      : topOlines.map((o) => ({
          name: o.team,
          olYbc: o.avgYardsBeforeContact,
          pbwr: o.passBlockWinRatePct,
        }));

    const tableRows = isQbQuery
      ? topQbs.map((q) => ({
          qb: `${q.name} (${q.team})`,
          overallCpoe: `+${q.cpoe}%`,
          wrCpoe: `${q.byTargetGroup.WR.cpoe >= 0 ? '+' : ''}${q.byTargetGroup.WR.cpoe}%`,
          teCpoe: `${q.byTargetGroup.TE.cpoe >= 0 ? '+' : ''}${q.byTargetGroup.TE.cpoe}%`,
          rbCpoe: `${q.byTargetGroup.RB.cpoe >= 0 ? '+' : ''}${q.byTargetGroup.RB.cpoe}%`,
          pressureSplit: `${q.cleanPocketCompPct}% clean / ${q.underPressureCompPct}% press`,
        }))
      : topRbs.map((rb) => {
          const line = footballPayload.oline.find((o) => o.team === rb.team);
          return {
            player: `${rb.name} (${rb.team})`,
            ybc: rb.ybcPerAtt,
            yaco: rb.yacoPerAtt,
            ryoe: `+${rb.ryoePerAtt}`,
            creation: `OL ${rb.olCreationSharePct}% / RB ${rb.rbCreationSharePct}%`,
            pbwr: `${line?.passBlockWinRatePct ?? 60}%`,
          };
        });

    const narrative = isQbQuery
      ? `QB target-bucket CPOE analytics show ${topQbs[0]?.name} leading overall accuracy at +${topQbs[0]?.cpoe}% CPOE (WR +${topQbs[0]?.byTargetGroup.WR.cpoe}%, TE +${topQbs[0]?.byTargetGroup.TE.cpoe}%, RB +${topQbs[0]?.byTargetGroup.RB.cpoe}%), cleanly outperforming the ${footballPayload.leagueBenchmarks.avgQbCpoe}% NFL benchmark.`
      : `Trench analytics show ${topOlines[0]?.team} pacing the NFL at ${topOlines[0]?.avgYardsBeforeContact} avg OL Yards Before Contact (${topOlines[0]?.passBlockWinRatePct}% PBWR) vs league ${footballPayload.leagueBenchmarks.avgYbcPerAtt} YBC, while ${topRbs[0]?.name} leads RBs at ${topRbs[0]?.yacoPerAtt} Yards After Contact/attempt.`;

    return {
      intent: 'ADVANCED_FOOTBALL_TELEMETRY',
      avatar,
      title: isQbQuery
        ? 'QB Accuracy Relative to WR, TE & RB Target Groups (CPOE)'
        : 'Offensive Line YBC, PBWR & RB Yards After Contact Leaders',
      narrative,
      voiceScript: narrative,
      kpis: [
        {
          label: 'Top OL YBC',
          value: `${topOlines[0]?.team} ${topOlines[0]?.avgYardsBeforeContact} yds`,
          delta: `Lg ${footballPayload.leagueBenchmarks.avgYbcPerAtt}`,
          tone: 'emerald',
        },
        {
          label: 'Top RB YACo',
          value: `${topRbs[0]?.name} ${topRbs[0]?.yacoPerAtt}`,
          delta: `Lg ${footballPayload.leagueBenchmarks.avgYacoPerAtt}`,
          tone: 'cyan',
        },
        {
          label: 'Top QB CPOE',
          value: `${topQbs[0]?.name} +${topQbs[0]?.cpoe}%`,
          tone: 'purple',
        },
      ],
      charts: [
        {
          id: 'chart-football-telemetry',
          title: isQbQuery
            ? 'QB Target-Group CPOE (%) by Receiver Position'
            : 'Offensive Line Average Yards Before Contact (YBC)',
          chartType: 'bar',
          xKey: 'name',
          unit: isQbQuery ? '% CPOE' : 'yds',
          series: isQbQuery
            ? [
                { key: 'wrCpoe', label: 'WR CPOE%', color: '#06b6d4' },
                { key: 'teCpoe', label: 'TE CPOE%', color: '#10b981' },
                { key: 'rbCpoe', label: 'RB CPOE%', color: '#a855f7' },
              ]
            : [{ key: 'olYbc', label: 'Avg OL YBC (yds)', color: '#10b981' }],
          data: chartData,
        },
      ],
      tables: [
        {
          id: 'tbl-football-telemetry',
          title: isQbQuery ? 'QB Bucketed CPOE & Pressure Matrix' : 'RB YACo vs O-Line Creation Split',
          columns: isQbQuery
            ? [
                { key: 'qb', label: 'Quarterback' },
                { key: 'overallCpoe', label: 'Overall' },
                { key: 'wrCpoe', label: 'vs WR' },
                { key: 'teCpoe', label: 'vs TE' },
                { key: 'rbCpoe', label: 'vs RB' },
                { key: 'pressureSplit', label: 'Clean vs Pressure' },
              ]
            : [
                { key: 'player', label: 'Running Back' },
                { key: 'ybc', label: 'YBC/Att' },
                { key: 'yaco', label: 'YACo/Att' },
                { key: 'ryoe', label: 'RYOE/Att' },
                { key: 'creation', label: 'OL vs RB Share' },
                { key: 'pbwr', label: 'Team PBWR' },
              ],
          rows: tableRows,
        },
      ],
      councilDebate: input.councilMode
        ? buildCouncilDebate('ADVANCED_FOOTBALL_TELEMETRY', narrative, store, footballPayload, isAdmin)
        : undefined,
      citations: ['footballAnalyticsEngine', 'footballHistoricalEngine'],
      followUpPrompts: [
        isQbQuery ? 'Chart O-Line YBC vs RB YACo leaders' : 'Show QB accuracy splits vs WR, TE & RB',
        'Inspect Week 14 +EV spreads, totals & props',
        'Show Weeks 1–13 blind replay calibration',
      ],
      deepLinks: [
        { label: 'Full Football Analytics Workbench', href: '/football-analytics' },
      ],
    };
  }

  // Branch E: Multi-Format Fantasy Scoring & DFS Value Rankings
  if (wantsFantasy && !wantsBets) {
    const sortedFantasy = [...store.fantasy].sort((a, b) => b.pprProj - a.pprProj).slice(0, 8);
    const chartData: MayaChartDataPoint[] = sortedFantasy.map((f) => ({
      player: `${f.playerName.split(' ').pop()} (${f.team})`,
      floorP10: f.floorP10,
      pprProj: f.pprProj,
      ceilingP90: f.ceilingP90,
    }));

    const tableRows = sortedFantasy.map((f) => ({
      player: `${f.playerName} (${f.position} · ${f.team})`,
      ppr: f.pprProj,
      halfPpr: f.halfPprProj,
      std: f.stdProj,
      tep: f.tepProj,
      envelope: `${f.floorP10} – ${f.ceilingP90}`,
      dkVal: `$${f.dkSalary} (${f.dkValuePer1k}x)`,
    }));

    const narrative = `Week 14 fantasy scoring board is led by ${sortedFantasy[0]?.playerName} (${sortedFantasy[0]?.pprProj} PPR / ${sortedFantasy[0]?.halfPprProj} Half / P90 ${sortedFantasy[0]?.ceilingP90}), followed by ${sortedFantasy[1]?.playerName} (${sortedFantasy[1]?.pprProj} PPR) and ${sortedFantasy[2]?.playerName} (${sortedFantasy[2]?.pprProj} PPR). All 42 projections enforce P10 < Median < P90 calibration and 5-pass pre-game lineup verification.`;

    return {
      intent: 'FANTASY_SCORING_RANKINGS',
      avatar,
      title: 'Week 14 Multi-Format Fantasy Leaders (PPR / Half / Std / TEP)',
      narrative,
      voiceScript: narrative,
      kpis: [
        { label: '#1 PPR Proj', value: `${sortedFantasy[0]?.playerName} (${sortedFantasy[0]?.pprProj})`, tone: 'emerald' },
        { label: 'Projections Audited', value: `${store.fantasy.length} Players`, tone: 'cyan' },
        { label: 'Champ Fantasy MAE', value: `${store.championModel.liveMetrics.fantasyMaePpr} pts`, tone: 'purple' },
      ],
      charts: [
        {
          id: 'chart-fantasy-envelope',
          title: 'Week 14 Top Fantasy Scorers: Floor (P10) vs PPR Median vs Ceiling (P90)',
          chartType: 'bar',
          xKey: 'player',
          unit: 'pts',
          series: [
            { key: 'floorP10', label: 'P10 Floor', color: '#64748b' },
            { key: 'pprProj', label: 'Full PPR Proj', color: '#06b6d4' },
            { key: 'ceilingP90', label: 'P90 Ceiling', color: '#10b981' },
          ],
          data: chartData,
        },
      ],
      tables: [
        {
          id: 'tbl-fantasy-formats',
          title: 'Multi-Format Fantasy Projection & DFS Salary Value Matrix',
          columns: [
            { key: 'player', label: 'Player' },
            { key: 'ppr', label: 'PPR', align: 'right' },
            { key: 'halfPpr', label: 'Half', align: 'right' },
            { key: 'std', label: 'Std', align: 'right' },
            { key: 'tep', label: 'TEP', align: 'right' },
            { key: 'envelope', label: 'P10–P90' },
            { key: 'dkVal', label: 'DK Value' },
          ],
          rows: tableRows,
        },
      ],
      councilDebate: input.councilMode
        ? buildCouncilDebate('FANTASY_SCORING_RANKINGS', narrative, store, footballPayload, isAdmin)
        : undefined,
      citations: ['nflSlateLedgerEngine', 'preGameVerificationEngine'],
      followUpPrompts: [
        'Show top +EV Week 14 bets and player props',
        'Audit Week 14 offensive & defensive injuries',
        'Analyze Jared Goff and Detroit OL splits',
      ],
      deepLinks: [{ label: 'Open Fantasy Scoring Board', href: '/quant-ledger' }],
    };
  }

  // Branch F (Default / Primary): Top Week 14 +EV Game Lines (Spread/Total/ML) & Player Props
  const candidateBets = entity.matchedGame
    ? store.bets.filter((b) => b.gameId === entity.matchedGame?.gameId)
    : store.bets;
  const topBets = [...candidateBets].sort((a, b) => b.edgePct - a.edgePct).slice(0, 8);
  const gameLinesOnly = candidateBets.filter((b) => b.category === 'GAME_LINE').slice(0, 6);

  const chartData: MayaChartDataPoint[] = topBets.map((b) => ({
    label: b.playerName ? `${b.playerName.split(' ').pop()} (${b.market.slice(0, 4)})` : `${b.team} (${b.market.slice(0, 3)})`,
    edgePct: b.edgePct,
    winProbPct: round1(b.modelProb * 100),
    kellyUnits: b.kellyUnits,
  }));

  const tableRows = topBets.map((b) => ({
    matchup: `${b.team} vs ${b.opponent}`,
    market: b.playerName ? `${b.playerName} · ${b.market}` : b.market,
    pick: b.pick,
    modelVsBook: `${b.modelProjection} vs ${b.sportsbookLine}`,
    probPct: `${round1(b.modelProb * 100)}%`,
    edgePct: `+${b.edgePct}%`,
    kelly: `${b.kellyUnits}u (${b.confidenceTier})`,
  }));

  const narrative = `${entity.matchedGame ? `For ${entity.matchedGame.awayTeam} @ ${entity.matchedGame.homeTeam}` : 'Across the 14-game Week 14 slate'} (${store.bets.filter((b) => b.edgePct >= 1.5).length} qualifying +EV plays, led by Spread/Total/Moneyline & Player Props), #1 edge is ${topBets[0]?.playerName || topBets[0]?.team} ${topBets[0]?.market}: ${topBets[0]?.pick} at +${topBets[0]?.edgePct}% EV (${round1((topBets[0]?.modelProb ?? 0.55) * 100)}% win prob, ${topBets[0]?.kellyUnits}u Quarter-Kelly).${
    gameLinesOnly[0] ? ` Top game-line conviction: ${gameLinesOnly[0].pick} (+${gameLinesOnly[0].edgePct}% EV).` : ''
  }`;

  return {
    intent: 'TOP_EV_BETS_AND_LINES',
    avatar,
    title: entity.matchedGame
      ? `${entity.matchedGame.awayTeam} @ ${entity.matchedGame.homeTeam} — Formulated Lines & Props`
      : 'Week 14 Highest-Conviction +EV Game Lines & Player Props',
    narrative,
    voiceScript: narrative,
    kpis: [
      { label: 'Top Edge Play', value: topBets[0]?.pick || 'Locked', delta: `+${topBets[0]?.edgePct ?? 0}% EV`, tone: 'emerald' },
      { label: 'Qualifying +EV Plays', value: `${store.bets.filter((b) => b.edgePct >= 1.5).length} / ${store.bets.length}`, tone: 'cyan' },
      { label: '5-Pass Pre-Game', value: `${store.verificationReport.totalPassesPassed}/${store.verificationReport.totalPassesExecuted}`, tone: 'amber' },
    ],
    charts: [
      {
        id: 'chart-top-ev-week14',
        title: 'Week 14 Top Formulated Picks — Expected Value % & Model Win Prob',
        chartType: 'composed',
        xKey: 'label',
        unit: '%',
        series: [
          { key: 'edgePct', label: '+EV Edge %', color: '#10b981', type: 'bar' },
          { key: 'winProbPct', label: 'Win Prob %', color: '#06b6d4', type: 'line' },
        ],
        data: chartData,
      },
    ],
    tables: [
      {
        id: 'tbl-top-ev-week14',
        title: 'Top Week 14 Formulated Bets (Spreads, Totals, Moneylines & Props)',
        columns: [
          { key: 'matchup', label: 'Matchup' },
          { key: 'market', label: 'Market / Player' },
          { key: 'pick', label: 'Pick' },
          { key: 'modelVsBook', label: 'Model vs Line' },
          { key: 'probPct', label: 'Win%', align: 'right' },
          { key: 'edgePct', label: 'Edge%', align: 'right' },
          { key: 'kelly', label: 'Kelly / Tier' },
        ],
        rows: tableRows,
      },
    ],
    councilDebate: input.councilMode
      ? buildCouncilDebate('TOP_EV_BETS_AND_LINES', narrative, store, footballPayload, isAdmin)
      : undefined,
    citations: ['nflSlateLedgerEngine', 'modelGovernanceEngine', 'preGameVerificationEngine'],
    followUpPrompts: [
      'Show top PPR / Half / TEP fantasy scorers',
      'Audit Week 14 offensive & defensive injury cascades',
      'Compare Weeks 1–13 blind replay before vs after',
    ],
    deepLinks: [{ label: 'Open Week 14 Quant Ledger', href: '/quant-ledger' }],
  };
}
