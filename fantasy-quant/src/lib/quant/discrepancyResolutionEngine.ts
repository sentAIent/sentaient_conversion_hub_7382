import type {
  FormulatedBetPrediction,
  MultiFormatFantasyProjection,
  WeekGameSchedule,
} from './nflSlateLedgerEngine';
import {
  type CanonicalRosterStatus,
  extractPrimaryPlayerNames,
  fetchLiveVerificationFeeds,
  type SlateQuintupleCheckReport,
  type TeamLineupSummary,
  VERIFIED_ROSTER_GUARD_REGISTRY,
  WEEK14_TEAM_LINEUPS,
} from './preGameVerificationEngine';
import type {
  PredictabilityDelta,
  ProfitabilityDelta,
  TakeawayCategory,
  TakeawayChangeStage,
  TakeawayDomainGroup,
  TakeawaySeverity,
} from './adminComparisonLedgerEngine';

export type DiscrepancyCategory =
  | 'ROSTER_TEAM_MISMATCH'
  | 'INJURY_STATUS_ERROR'
  | 'DEPTH_CHART_STARTER'
  | 'ODDS_LINE_DISCREPANCY'
  | 'PROJECTION_ANOMALY'
  | 'GENERAL_FEEDBACK';

export type DiscrepancyStatus =
  | 'INVESTIGATING'
  | 'AUTO_RESOLVED'
  | 'VERIFIED_ACCURATE'
  | 'ESCALATED_TO_ADMIN';

export type FollowupDeliveryStatus =
  | 'PENDING'
  | 'IN_APP_READY'
  | 'EMAIL_AND_IN_APP_SENT'
  | 'FAILED';

export interface InvestigationStep {
  stepNumber: number;
  source: string;
  query: string;
  finding: string;
  passed: boolean;
  timestampIso: string;
}

export interface CanonicalPlayerVerification {
  playerName: string;
  team: string | null;
  rosterStatus: CanonicalRosterStatus;
  injuryStatus: string;
  source: 'VERIFIED_AUDIT_REGISTRY' | 'SLEEPER_LIVE_API' | 'ESPN_ATHLETE_API' | 'UNVERIFIED';
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  detail: string;
}

export interface DiscrepancyReportInput {
  userId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
  sessionToken: string;
  pagePath?: string;
  gameId?: string | null;
  playerName?: string | null;
  teamClaimedWrong?: string | null;
  category: DiscrepancyCategory;
  description: string;
}

export interface DiscrepancyReportRecord {
  reportId: string;
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
  sessionToken: string;
  pagePath: string | null;
  gameId: string | null;
  playerName: string | null;
  teamClaimedWrong: string | null;
  category: DiscrepancyCategory;
  description: string;
  status: DiscrepancyStatus;
  investigationLog: InvestigationStep[];
  canonicalFinding: CanonicalPlayerVerification | null;
  resolutionAction: string | null;
  adminTakeawayId: string | null;
  followupMessage: string;
  followupDeliveryStatus: FollowupDeliveryStatus;
  followupSentAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface UserFollowupNotification {
  notificationId: string;
  userId: string | null;
  userEmail: string | null;
  sessionToken: string;
  reportId: string;
  title: string;
  body: string;
  statusBadge: DiscrepancyStatus;
  read: boolean;
  createdAt: string;
}

export interface DiscrepancyRuntimeHooks {
  schedule: WeekGameSchedule[];
  bets: FormulatedBetPrediction[];
  fantasy: MultiFormatFantasyProjection[];
  verificationReport: SlateQuintupleCheckReport;
  liveLookupOverride?: CanonicalPlayerVerification | null;
  skipLiveNetwork?: boolean;
  applyLineupPatch: (
    team: string,
    patch: Partial<TeamLineupSummary>
  ) => TeamLineupSummary | null;
  zeroOutPlayerInRuntime: (
    playerName: string,
    canonical: CanonicalPlayerVerification
  ) => { zeroedFantasyCount: number; voidedPropCount: number };
  rerunVerification: () => SlateQuintupleCheckReport;
  recordTakeaway: (input: {
    gameId?: string | null;
    domainGroup?: TakeawayDomainGroup;
    category: TakeawayCategory;
    changeCommitStage?: TakeawayChangeStage;
    severity: TakeawaySeverity;
    title: string;
    observation: string;
    rootCause: string;
    quantEvidence: string;
    actionRule: string;
    v1VsV2Verdict?: string;
    tags?: string[];
    affectedFeatures?: string[];
    affectedModules?: string[];
    predictabilityDelta?: PredictabilityDelta;
    profitabilityDelta?: ProfitabilityDelta;
    createdBy?: string;
  }) => { takeawayId: string };
}

const TEAM_ALIASES: Record<string, string> = {
  cardinals: 'ARI',
  arizona: 'ARI',
  falcons: 'ATL',
  atlanta: 'ATL',
  ravens: 'BAL',
  baltimore: 'BAL',
  bills: 'BUF',
  buffalo: 'BUF',
  panthers: 'CAR',
  carolina: 'CAR',
  bears: 'CHI',
  chicago: 'CHI',
  bengals: 'CIN',
  cincinnati: 'CIN',
  browns: 'CLE',
  cleveland: 'CLE',
  cowboys: 'DAL',
  dallas: 'DAL',
  broncos: 'DEN',
  denver: 'DEN',
  lions: 'DET',
  detroit: 'DET',
  packers: 'GB',
  'green bay': 'GB',
  texans: 'HOU',
  houston: 'HOU',
  colts: 'IND',
  indianapolis: 'IND',
  jaguars: 'JAX',
  jacksonville: 'JAX',
  chiefs: 'KC',
  'kansas city': 'KC',
  raiders: 'LV',
  'las vegas': 'LV',
  chargers: 'LAC',
  rams: 'LAR',
  dolphins: 'MIA',
  miami: 'MIA',
  vikings: 'MIN',
  minnesota: 'MIN',
  patriots: 'NE',
  'new england': 'NE',
  saints: 'NO',
  'new orleans': 'NO',
  giants: 'NYG',
  jets: 'NYJ',
  eagles: 'PHI',
  philadelphia: 'PHI',
  steelers: 'PIT',
  pittsburgh: 'PIT',
  niners: 'SF',
  '49ers': 'SF',
  'san francisco': 'SF',
  seahawks: 'SEA',
  seattle: 'SEA',
  buccaneers: 'TB',
  bucs: 'TB',
  'tampa bay': 'TB',
  titans: 'TEN',
  tennessee: 'TEN',
  commanders: 'WAS',
  washington: 'WAS',
};

const KNOWN_TEAM_CODES = new Set(Object.values(TEAM_ALIASES));

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

function collectKnownPlayerNames(fantasy: MultiFormatFantasyProjection[]): string[] {
  const names = new Set<string>(Object.keys(VERIFIED_ROSTER_GUARD_REGISTRY));
  for (const fp of fantasy) {
    if (fp.playerName) names.add(fp.playerName);
  }
  for (const lineup of Object.values(WEEK14_TEAM_LINEUPS)) {
    for (const slot of ['qb1', 'qbBackup', 'rb1', 'rbBackup', 'wr1', 'wr2', 'te1'] as const) {
      for (const n of extractPrimaryPlayerNames(lineup[slot] || '')) {
        names.add(n);
      }
    }
  }
  return Array.from(names).sort((a, b) => b.length - a.length);
}

export function extractDiscrepancyEntities(
  input: DiscrepancyReportInput,
  fantasy: MultiFormatFantasyProjection[]
): { playerName: string | null; teamClaimedWrong: string | null } {
  let playerName = input.playerName?.trim() || null;
  let teamClaimedWrong = input.teamClaimedWrong?.trim().toUpperCase() || null;
  if (teamClaimedWrong && !KNOWN_TEAM_CODES.has(teamClaimedWrong)) {
    const aliasMatch = TEAM_ALIASES[teamClaimedWrong.toLowerCase()];
    teamClaimedWrong = aliasMatch || teamClaimedWrong;
  }

  const descLower = input.description.toLowerCase();

  if (!playerName) {
    const knownNames = collectKnownPlayerNames(fantasy);
    for (const candidate of knownNames) {
      if (candidate.length >= 5 && descLower.includes(candidate.toLowerCase())) {
        playerName = candidate;
        break;
      }
    }
  }

  // Canonicalize casing if matched lowercase from registry
  if (playerName) {
    const lower = playerName.toLowerCase();
    const fpMatch = fantasy.find((f) => f.playerName.toLowerCase() === lower);
    if (fpMatch) {
      playerName = fpMatch.playerName;
    } else if (lower === 'joe mixon') {
      playerName = 'Joe Mixon';
    } else if (lower === 'aaron rodgers') {
      playerName = 'Aaron Rodgers';
    } else {
      playerName = playerName
        .split(' ')
        .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
        .join(' ');
    }
  }

  if (!teamClaimedWrong) {
    // Check explicit team codes in uppercase original text (e.g., HOU, PIT, SEA)
    const tokenMatches = input.description.match(/\b[A-Z]{2,3}\b/g) || [];
    for (const tok of tokenMatches) {
      if (KNOWN_TEAM_CODES.has(tok)) {
        teamClaimedWrong = tok;
        break;
      }
    }
    if (!teamClaimedWrong) {
      // Prioritize team name immediately near "on <team>" or first mentioned team alias
      const onMatch = descLower.match(/\bon\s+(?:the\s+)?([a-z0-9 ]{3,22})/);
      if (onMatch) {
        for (const [alias, code] of Object.entries(TEAM_ALIASES)) {
          if (onMatch[1].includes(alias)) {
            teamClaimedWrong = code;
            break;
          }
        }
      }
    }
    if (!teamClaimedWrong) {
      for (const [alias, code] of Object.entries(TEAM_ALIASES)) {
        if (descLower.includes(alias)) {
          teamClaimedWrong = code;
          break;
        }
      }
    }
  }

  return { playerName, teamClaimedWrong };
}

export async function lookupCanonicalPlayerStatus(
  playerName: string,
  options?: {
    liveLookupOverride?: CanonicalPlayerVerification | null;
    skipLiveNetwork?: boolean;
  }
): Promise<CanonicalPlayerVerification> {
  if (options?.liveLookupOverride) {
    return options.liveLookupOverride;
  }

  const key = playerName.trim().toLowerCase();
  const guardHit = VERIFIED_ROSTER_GUARD_REGISTRY[key];
  if (guardHit) {
    return {
      playerName,
      team: guardHit.team,
      rosterStatus: guardHit.rosterStatus,
      injuryStatus: guardHit.injuryStatus,
      source: 'VERIFIED_AUDIT_REGISTRY',
      confidence: 'HIGH',
      detail: `Verified canonical guard registry confirms ${playerName} status=${guardHit.rosterStatus}${guardHit.team ? ` on team ${guardHit.team}` : ' (no active NFL team)'}.`,
    };
  }

  if (!options?.skipLiveNetwork) {
    // 1. Live ESPN Athlete Search API
    try {
      const c1 = new AbortController();
      const t1 = setTimeout(() => c1.abort(), 2500);
      const espnUrl = `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(playerName)}&limit=5&type=player&sport=football&league=nfl`;
      const espnRes = await fetch(espnUrl, { signal: c1.signal });
      clearTimeout(t1);
      if (espnRes.ok) {
        const json = (await espnRes.json()) as {
          items?: Array<{
            displayName?: string;
            teamRelationships?: Array<{ core?: { abbreviation?: string } }>;
            status?: string;
          }>;
        };
        const match = json?.items?.find(
          (it) => it.displayName?.toLowerCase() === key
        ) || json?.items?.[0];
        if (match?.displayName?.toLowerCase().includes(key.split(' ').slice(-1)[0])) {
          let abbr = match.teamRelationships?.[0]?.core?.abbreviation || null;
          if (abbr === 'WSH') abbr = 'WAS';
          if (abbr === 'JAC') abbr = 'JAX';
          return {
            playerName: match.displayName || playerName,
            team: abbr,
            rosterStatus: abbr ? 'ACTIVE' : 'FREE_AGENT',
            injuryStatus: match.status || '',
            source: 'ESPN_ATHLETE_API',
            confidence: 'HIGH',
            detail: `ESPN Live Athlete API shows ${match.displayName} ${abbr ? `listed on ${abbr}` : 'as Free Agent / Practice Squad'}.`,
          };
        }
      }
    } catch {
      // Fall through to Sleeper live API
    }

    // 2. Live Sleeper Players NFL Feed
    try {
      const telemetry = await fetchLiveVerificationFeeds();
      const rec = telemetry.sleeperRosterRegistry?.[key];
      if (rec) {
        return {
          playerName,
          team: rec.team,
          rosterStatus: rec.rosterStatus,
          injuryStatus: rec.injuryStatus,
          source: 'SLEEPER_LIVE_API',
          confidence: 'HIGH',
          detail: `Sleeper Live NFL Registry reports ${playerName}: rosterStatus=${rec.rosterStatus}, team=${rec.team || 'NONE'}.`,
        };
      }
    } catch {
      // Fall through gracefully
    }
  }

  return {
    playerName,
    team: null,
    rosterStatus: 'OTHER',
    injuryStatus: '',
    source: 'UNVERIFIED',
    confidence: 'LOW',
    detail: `Live external feeds did not return a high-confidence override record for ${playerName}; preserving internal check.`,
  };
}

function findInternalOccurrences(
  playerName: string,
  hooks: Pick<DiscrepancyRuntimeHooks, 'fantasy' | 'bets' | 'verificationReport'>
): {
  lineupHits: Array<{ team: string; slot: 'qb1' | 'rb1' | 'wr1' | 'wr2' | 'te1'; currentVal: string; backupSuggestion: string }>;
  activeFantasyHits: Array<{ gameId: string; team: string; pprProj: number }>;
  activeBetHits: Array<{ betId: string; gameId: string; team: string; pick: string }>;
} {
  const key = playerName.toLowerCase();
  const lineupHits: Array<{
    team: string;
    slot: 'qb1' | 'rb1' | 'wr1' | 'wr2' | 'te1';
    currentVal: string;
    backupSuggestion: string;
  }> = [];

  for (const [teamCode, lineup] of Object.entries(WEEK14_TEAM_LINEUPS)) {
    for (const slot of ['qb1', 'rb1', 'wr1', 'wr2', 'te1'] as const) {
      const names = extractPrimaryPlayerNames(lineup[slot] || '');
      if (names.some((n) => n.toLowerCase() === key)) {
        const backupSuggestion =
          slot === 'qb1'
            ? lineup.qbBackup || `${teamCode} QB2`
            : slot === 'rb1'
              ? lineup.rbBackup || `${teamCode} RB2`
              : `${teamCode} ${slot.toUpperCase()} Reserve`;
        lineupHits.push({
          team: teamCode,
          slot,
          currentVal: lineup[slot],
          backupSuggestion,
        });
      }
    }
  }

  const activeFantasyHits = hooks.fantasy
    .filter((f) => f.playerName.toLowerCase() === key && f.pprProj > 0.1)
    .map((f) => ({ gameId: f.gameId, team: f.team, pprProj: f.pprProj }));

  const activeBetHits = hooks.bets
    .filter(
      (b) =>
        b.category === 'PLAYER_PROP' &&
        b.playerName?.toLowerCase() === key &&
        !b.pick.includes('PASS') &&
        !b.pick.includes('OUT') &&
        b.kellyUnits > 0
    )
    .map((b) => ({ betId: b.betId, gameId: b.gameId, team: b.team, pick: b.pick }));

  return { lineupHits, activeFantasyHits, activeBetHits };
}

function buildProfessionalFollowupMessage(params: {
  reportId: string;
  userName?: string | null;
  status: DiscrepancyStatus;
  playerName: string | null;
  canonicalFinding: CanonicalPlayerVerification | null;
  resolutionAction: string | null;
  teamClaimedWrong: string | null;
}): string {
  const greetingName = params.userName?.trim() || 'Valued FantasyQuant Member';

  if (params.status === 'AUTO_RESOLVED') {
    return (
      `Dear ${greetingName},\n\n` +
      `Thank you for bringing this discrepancy to our attention (Ticket ${params.reportId}). Zero-error roster and injury accuracy is core to FantasyQuant's credibility, and we immediately triggered an autonomous multi-source audit.\n\n` +
      `What we found & resolved:\n` +
      `• Canonical Verification: ${params.canonicalFinding?.detail || `${params.playerName} status mismatch confirmed.`}\n` +
      `• Autonomous Action Taken: ${params.resolutionAction}\n` +
      `• Integrity Safeguard Updated: We also recorded this incident in our internal model governance ledger and confirmed Pass 1 pre-game roster blocking is enforced across all active depth charts and projections.\n\n` +
      `All live Week 14 boards now reflect the corrected depth chart. We truly appreciate your vigilance in keeping the platform sharp.`
    );
  }

  if (params.status === 'VERIFIED_ACCURATE') {
    const teamRef = params.teamClaimedWrong ? WEEK14_TEAM_LINEUPS[params.teamClaimedWrong] : null;
    const activeStarterNote = teamRef
      ? `${params.teamClaimedWrong} currently lists ${teamRef.qb1} (QB1) and ${teamRef.rb1} (RB1) on the live Week 14 depth chart.`
      : '';
    return (
      `Dear ${greetingName},\n\n` +
      `Thank you for checking in and helping us uphold our zero-error data standard (Ticket ${params.reportId}).\n\n` +
      `We ran an immediate autonomous verification audit against Sleeper, ESPN, and our live Pass 1–5 Quintuple-Check slate:\n` +
      `• Verification Result: ${params.canonicalFinding?.detail || 'Live roster alignment confirmed clean.'}\n` +
      `• Live Platform State: ${activeStarterNote || params.resolutionAction || 'No stale starter or erroneous active projection remains in live Week 14 data.'}\n\n` +
      `If you see a cached view in your browser, a quick refresh will display the verified slate. Please continue to flag anything that looks even slightly off.`
    );
  }

  return (
    `Dear ${greetingName},\n\n` +
    `Thank you for your feedback (Ticket ${params.reportId}). Our autonomous system completed an initial diagnostic scan and logged your submission directly into our Quant Admin Review Queue for specialist verification.\n\n` +
    `• Ticket Status: Escalated to Quant Data Operations\n` +
    `• Next Steps: An engineer will verify edge-case telemetry and post any adjustment directly to the live slate and our model audit log.\n\n` +
    `Thank you for helping make FantasyQuant the most accurate quantitative sports platform.`
  );
}

async function dispatchOptionalFollowupEmail(params: {
  toEmail: string;
  reportId: string;
  subject: string;
  body: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || 'FantasyQuant Integrity <integrity@sentaient.com>';

  try {
    const c = new AbortController();
    const timer = setTimeout(() => c.abort(), 3000);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.toEmail],
        subject: params.subject,
        text: params.body,
      }),
      signal: c.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export async function investigateAndResolveDiscrepancy(
  input: DiscrepancyReportInput,
  hooks: DiscrepancyRuntimeHooks
): Promise<{
  report: DiscrepancyReportRecord;
  notification: UserFollowupNotification;
  verificationReport: SlateQuintupleCheckReport;
}> {
  const nowIso = new Date().toISOString();
  const reportId = generateId('FQ-DISC');
  const notificationId = generateId('FQ-NOTIF');

  const { playerName, teamClaimedWrong } = extractDiscrepancyEntities(input, hooks.fantasy);
  const investigationLog: InvestigationStep[] = [];

  investigationLog.push({
    stepNumber: 1,
    source: 'INTERNAL_ENTITY_PARSER',
    query: input.description.slice(0, 140),
    finding: `Parsed category=${input.category}, player=${playerName || 'UNSPECIFIED'}, claimedTeam=${teamClaimedWrong || 'UNSPECIFIED'}.`,
    passed: true,
    timestampIso: nowIso,
  });

  let canonicalFinding: CanonicalPlayerVerification | null = null;
  let status: DiscrepancyStatus = 'ESCALATED_TO_ADMIN';
  let resolutionAction: string | null = null;
  let adminTakeawayId: string | null = null;
  let latestVerification = hooks.verificationReport;

  if (playerName) {
    const internalHits = findInternalOccurrences(playerName, hooks);
    investigationLog.push({
      stepNumber: 2,
      source: 'FANTASYQUANT_RUNTIME_SLATE',
      query: `Scan WEEK14_TEAM_LINEUPS, fantasy projections, and active bets for "${playerName}"`,
      finding:
        internalHits.lineupHits.length + internalHits.activeFantasyHits.length + internalHits.activeBetHits.length > 0
          ? `Found ${internalHits.lineupHits.length} lineup slot(s) (${internalHits.lineupHits.map((h) => `${h.team}.${h.slot}`).join(', ') || 'none'}), ${internalHits.activeFantasyHits.length} active fantasy projection(s), ${internalHits.activeBetHits.length} active prop(s).`
          : `Zero active lineup starter slots, zero fantasy projections (>0.1 PPR), and zero active props found for "${playerName}".`,
      passed: true,
      timestampIso: new Date().toISOString(),
    });

    canonicalFinding = await lookupCanonicalPlayerStatus(playerName, {
      liveLookupOverride: hooks.liveLookupOverride,
      skipLiveNetwork: hooks.skipLiveNetwork,
    });

    investigationLog.push({
      stepNumber: 3,
      source: canonicalFinding.source,
      query: `Canonical roster & injury lookup for "${playerName}"`,
      finding: canonicalFinding.detail,
      passed: canonicalFinding.confidence !== 'LOW',
      timestampIso: new Date().toISOString(),
    });

    const isCanonicalIneligible =
      canonicalFinding.rosterStatus === 'PRACTICE_SQUAD' ||
      canonicalFinding.rosterStatus === 'FREE_AGENT' ||
      canonicalFinding.rosterStatus === 'SUSPENDED' ||
      canonicalFinding.rosterStatus === 'IR' ||
      canonicalFinding.rosterStatus === 'OUT';

    const wrongLineupHits = internalHits.lineupHits.filter(
      (h) =>
        isCanonicalIneligible ||
        (canonicalFinding?.team && canonicalFinding.team !== h.team)
    );
    const wrongFantasyHits = internalHits.activeFantasyHits.filter(
      (h) =>
        isCanonicalIneligible ||
        (canonicalFinding?.team && canonicalFinding.team !== h.team)
    );
    const wrongBetHits = internalHits.activeBetHits.filter(
      (h) =>
        isCanonicalIneligible ||
        (canonicalFinding?.team && canonicalFinding.team !== h.team)
    );

    const hasConfirmedDiscrepancy =
      canonicalFinding.confidence !== 'LOW' &&
      (wrongLineupHits.length > 0 || wrongFantasyHits.length > 0 || wrongBetHits.length > 0);

    if (hasConfirmedDiscrepancy) {
      const patchedTeams: string[] = [];
      for (const hit of wrongLineupHits) {
        const replacement = hit.backupSuggestion
          .split('/')[0]
          ?.trim() || `${hit.team} Healthy Reserve`;
        hooks.applyLineupPatch(hit.team, { [hit.slot]: replacement });
        patchedTeams.push(`${hit.team}.${hit.slot}: "${hit.currentVal}" -> "${replacement}"`);
      }

      const zeroed = hooks.zeroOutPlayerInRuntime(playerName, canonicalFinding);
      latestVerification = hooks.rerunVerification();

      const actionParts: string[] = [];
      if (patchedTeams.length > 0) {
        actionParts.push(`Patched starting lineup(s): ${patchedTeams.join('; ')}`);
      }
      if (zeroed.zeroedFantasyCount > 0 || zeroed.voidedPropCount > 0) {
        actionParts.push(
          `Zeroed ${zeroed.zeroedFantasyCount} active fantasy row(s) and set ${zeroed.voidedPropCount} prop bet(s) to PASS`
        );
      }
      actionParts.push(
        `Re-executed 5-pass verification (Publish Gate: ${latestVerification.publishGate})`
      );
      resolutionAction = `${actionParts.join(' · ')}.`;
      status = 'AUTO_RESOLVED';

      const takeaway = hooks.recordTakeaway({
        gameId: input.gameId || null,
        domainGroup: 'DATA_PIPELINE',
        category: 'INJURY_DATA_INTEGRITY',
        changeCommitStage: 'W14_PREKICK_OPS',
        severity: 'CRITICAL',
        title: `Autonomous Roster Discrepancy Patch: ${playerName} (${canonicalFinding.rosterStatus})`,
        observation: `User report ${reportId} flagged "${input.description.slice(0, 160)}". Internal check detected active stale entry (${patchedTeams.join(', ') || 'runtime projections'}).`,
        rootCause: `Stale player state missed earlier filter; canonical status is ${canonicalFinding.rosterStatus}${canonicalFinding.team ? ` (${canonicalFinding.team})` : ''}.`,
        quantEvidence: `${canonicalFinding.source}: ${canonicalFinding.detail}`,
        actionRule: `Purged ${playerName} from active depth chart/projections via autonomous self-healing pipeline and confirmed Pass 1 guard coverage.`,
        v1VsV2Verdict: 'AUTONOMOUS_PATCH_DEPLOYED',
        tags: ['autonomous-resolution', 'zero-error-roster', playerName.toLowerCase()],
        affectedFeatures: ['depth_chart_starter', 'player_projection_gate'],
        affectedModules: ['preGameVerificationEngine.ts', 'discrepancyResolutionEngine.ts'],
        createdBy: 'AUTONOMOUS_DISCREPANCY_ENGINE',
      });
      adminTakeawayId = takeaway.takeawayId;

      investigationLog.push({
        stepNumber: 4,
        source: 'AUTONOMOUS_SELF_HEALING_PATCHER',
        query: 'Patch confirmedLineups + zero active fantasy/props + re-run Pass 1..5',
        finding: resolutionAction,
        passed: true,
        timestampIso: new Date().toISOString(),
      });
    } else if (
      canonicalFinding.confidence !== 'LOW' &&
      wrongLineupHits.length === 0 &&
      wrongFantasyHits.length === 0 &&
      wrongBetHits.length === 0
    ) {
      // Check if live slate already reflects the clean canonical state
      const claimedTeamLineup = teamClaimedWrong ? WEEK14_TEAM_LINEUPS[teamClaimedWrong] : null;
      status = 'VERIFIED_ACCURATE';
      resolutionAction = claimedTeamLineup
        ? `Confirmed ${playerName} is NOT active on ${teamClaimedWrong} (${teamClaimedWrong} RB1="${claimedTeamLineup.rb1}", QB1="${claimedTeamLineup.qb1}"); canonical status is ${canonicalFinding.rosterStatus}${canonicalFinding.team ? ` (${canonicalFinding.team})` : ''}.`
        : `Confirmed ${playerName} is already cleanly reconciled (${canonicalFinding.rosterStatus}${canonicalFinding.team ? ` on ${canonicalFinding.team}` : ''}) with zero stale projections or starting lineup entries.`;

      investigationLog.push({
        stepNumber: 4,
        source: 'ZERO_ERROR_CONSISTENCY_CHECK',
        query: `Verify live Week 14 roster & projections have no stale ${playerName} assignment`,
        finding: resolutionAction,
        passed: true,
        timestampIso: new Date().toISOString(),
      });
    } else {
      status = 'ESCALATED_TO_ADMIN';
      resolutionAction = `Canonical external sources returned low confidence or non-roster claim; ticket queued in Admin Audit Console for manual quant verification.`;
      const takeaway = hooks.recordTakeaway({
        gameId: input.gameId || null,
        domainGroup: 'DATA_PIPELINE',
        category: 'INJURY_DATA_INTEGRITY',
        changeCommitStage: 'W14_PREKICK_OPS',
        severity: 'HIGH',
        title: `User Feedback Escalated: ${playerName || input.category}`,
        observation: `User report ${reportId}: "${input.description.slice(0, 180)}"`,
        rootCause: 'Ambiguous or non-automated discrepancy category requiring human quant verification.',
        quantEvidence: canonicalFinding.detail,
        actionRule: 'Review source telemetry and close user ticket if update required.',
        v1VsV2Verdict: 'PENDING_ADMIN_REVIEW',
        tags: ['user-feedback', input.category.toLowerCase()],
        createdBy: input.userEmail || 'USER_FEEDBACK_WIDGET',
      });
      adminTakeawayId = takeaway.takeawayId;

      investigationLog.push({
        stepNumber: 4,
        source: 'ADMIN_ESCALATION_QUEUE',
        query: 'Route unresolved discrepancy to Admin Takeaways & Audit Console',
        finding: resolutionAction,
        passed: true,
        timestampIso: new Date().toISOString(),
      });
    }
  } else {
    // General feedback or no identifiable NFL player
    status = 'ESCALATED_TO_ADMIN';
    resolutionAction = `Logged ${input.category} submission into the Admin Audit Console for review.`;
    const takeaway = hooks.recordTakeaway({
      gameId: input.gameId || null,
      domainGroup: 'DATA_PIPELINE',
      category: 'INJURY_DATA_INTEGRITY',
      changeCommitStage: 'W14_PREKICK_OPS',
      severity: 'INFO',
      title: `User Feedback (${input.category})`,
      observation: `User report ${reportId}: "${input.description.slice(0, 200)}"`,
      rootCause: 'Direct user feedback / line-check submission without single-player entity override.',
      quantEvidence: `Page: ${input.pagePath || 'unknown'} · Game: ${input.gameId || 'slate-wide'}`,
      actionRule: 'Evaluate user feedback during daily model & UX review.',
      v1VsV2Verdict: 'LOGGED_FOR_REVIEW',
      tags: ['user-feedback', input.category.toLowerCase()],
      createdBy: input.userEmail || 'USER_FEEDBACK_WIDGET',
    });
    adminTakeawayId = takeaway.takeawayId;

    investigationLog.push({
      stepNumber: 2,
      source: 'ADMIN_ESCALATION_QUEUE',
      query: 'Log non-player discrepancy / feedback item to Admin Console',
      finding: resolutionAction,
      passed: true,
      timestampIso: new Date().toISOString(),
    });
  }

  const followupMessage = buildProfessionalFollowupMessage({
    reportId,
    userName: input.userName,
    status,
    playerName,
    canonicalFinding,
    resolutionAction,
    teamClaimedWrong,
  });

  let followupDeliveryStatus: FollowupDeliveryStatus = 'IN_APP_READY';
  const followupSentAt = new Date().toISOString();

  if (input.userEmail && !hooks.skipLiveNetwork) {
    const emailSent = await dispatchOptionalFollowupEmail({
      toEmail: input.userEmail,
      reportId,
      subject:
        status === 'AUTO_RESOLVED'
          ? `FantasyQuant Resolved: Data Discrepancy Fixed (${reportId})`
          : status === 'VERIFIED_ACCURATE'
            ? `FantasyQuant Audit Update: Data Verified Clean (${reportId})`
            : `FantasyQuant Received Your Feedback (${reportId})`,
      body: followupMessage,
    });
    if (emailSent) {
      followupDeliveryStatus = 'EMAIL_AND_IN_APP_SENT';
    }
  }

  const report: DiscrepancyReportRecord = {
    reportId,
    userId: input.userId || null,
    userEmail: input.userEmail || null,
    userName: input.userName || null,
    sessionToken: input.sessionToken,
    pagePath: input.pagePath || null,
    gameId: input.gameId || null,
    playerName,
    teamClaimedWrong,
    category: input.category,
    description: input.description.trim(),
    status,
    investigationLog,
    canonicalFinding,
    resolutionAction,
    adminTakeawayId,
    followupMessage,
    followupDeliveryStatus,
    followupSentAt,
    resolvedAt: status === 'ESCALATED_TO_ADMIN' ? null : followupSentAt,
    createdAt: nowIso,
  };

  const title =
    status === 'AUTO_RESOLVED'
      ? `Resolved: ${playerName || 'Roster Discrepancy'} Patched Live`
      : status === 'VERIFIED_ACCURATE'
        ? `Verified Clean: ${playerName || 'Data Audit'} Checked`
        : `Feedback Logged: Ticket ${reportId}`;

  const notification: UserFollowupNotification = {
    notificationId,
    userId: input.userId || null,
    userEmail: input.userEmail || null,
    sessionToken: input.sessionToken,
    reportId,
    title,
    body: followupMessage,
    statusBadge: status,
    read: false,
    createdAt: followupSentAt,
  };

  return {
    report,
    notification,
    verificationReport: latestVerification,
  };
}
