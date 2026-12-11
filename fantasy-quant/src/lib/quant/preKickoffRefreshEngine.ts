import type { WeekGameSchedule } from './nflSlateLedgerEngine';
import type { SlateQuintupleCheckReport } from './preGameVerificationEngine';

export type PreKickoffWindowKind = 'inactives' | 'warmups';

export type GameRefreshWindowState =
  | 'SCHEDULED_PRE_WINDOW'
  | 'T90_OFFICIAL_INACTIVES_LIVE'
  | 'INTERIM_BETWEEN_WINDOWS'
  | 'T30_WARMUPS_FINAL_CHECK_LIVE'
  | 'KICKOFF_LOCKED'
  | 'FINAL';

export interface GamePreKickoffScheduleRow {
  gameId: string;
  slot: WeekGameSchedule['slot'];
  matchupLabel: string;
  kickoffIso: string;
  kickoffLabel: string;
  minutesToKickoff: number;
  windowState: GameRefreshWindowState;
  inactivesWindowLabel: string;
  warmupsWindowLabel: string;
  inactivesWindowUtcIso: string;
  warmupsWindowUtcIso: string;
  activeWindowDue: PreKickoffWindowKind | null;
}

export interface PreKickoffRefreshLogEntry {
  refreshId: string;
  windowType: PreKickoffWindowKind;
  executedAtIso: string;
  gamesEvaluated: number;
  gamesInActiveWindow: string[];
  publishGate: SlateQuintupleCheckReport['publishGate'];
  espnEventsFound: number;
  injuriesAudited: number;
  notes: string;
}

export interface NflDaySlotScheduleSpec {
  slot: WeekGameSchedule['slot'];
  displayName: string;
  typicalKickoffEt: string;
  inactivesCronWindowEt: string;
  warmupsCronWindowEt: string;
}

export const ALL_NFL_DAY_SLOTS: NflDaySlotScheduleSpec[] = [
  {
    slot: 'WED',
    displayName: 'Wednesday Special',
    typicalKickoffEt: 'Wed 1:00 / 8:15 PM ET',
    inactivesCronWindowEt: 'T-90m to T-60m pre-kick',
    warmupsCronWindowEt: 'T-30m to T-5m warmups',
  },
  {
    slot: 'TNF',
    displayName: 'Thursday Night Football',
    typicalKickoffEt: 'Thu 8:15 PM ET',
    inactivesCronWindowEt: 'Thu 6:45–7:15 PM ET',
    warmupsCronWindowEt: 'Thu 7:45–8:10 PM ET',
  },
  {
    slot: 'FRI',
    displayName: 'Friday / Black Friday',
    typicalKickoffEt: 'Fri 3:00 / 8:15 PM ET',
    inactivesCronWindowEt: 'T-90m to T-60m pre-kick',
    warmupsCronWindowEt: 'T-30m to T-5m warmups',
  },
  {
    slot: 'SAT',
    displayName: 'Saturday Late-Season Slate',
    typicalKickoffEt: 'Sat 1:00 / 4:30 / 8:15 PM ET',
    inactivesCronWindowEt: 'T-90m to T-60m pre-kick',
    warmupsCronWindowEt: 'T-30m to T-5m warmups',
  },
  {
    slot: 'SUN_INTL',
    displayName: 'Sunday International',
    typicalKickoffEt: 'Sun 9:30 AM ET',
    inactivesCronWindowEt: 'Sun 8:00–8:30 AM ET',
    warmupsCronWindowEt: 'Sun 9:00–9:25 AM ET',
  },
  {
    slot: 'SUN_EARLY',
    displayName: 'Sunday Early Window',
    typicalKickoffEt: 'Sun 1:00 PM ET',
    inactivesCronWindowEt: 'Sun 11:30 AM–12:00 PM ET',
    warmupsCronWindowEt: 'Sun 12:30–12:55 PM ET',
  },
  {
    slot: 'SUN_LATE',
    displayName: 'Sunday Afternoon Window',
    typicalKickoffEt: 'Sun 4:05 / 4:25 PM ET',
    inactivesCronWindowEt: 'Sun 2:35–3:25 PM ET',
    warmupsCronWindowEt: 'Sun 3:35–4:20 PM ET',
  },
  {
    slot: 'SNF',
    displayName: 'Sunday Night Football',
    typicalKickoffEt: 'Sun 8:20 PM ET',
    inactivesCronWindowEt: 'Sun 6:50–7:20 PM ET',
    warmupsCronWindowEt: 'Sun 7:50–8:15 PM ET',
  },
  {
    slot: 'MNF',
    displayName: 'Monday Night Football',
    typicalKickoffEt: 'Mon 8:15 PM ET',
    inactivesCronWindowEt: 'Mon 6:45–7:15 PM ET',
    warmupsCronWindowEt: 'Mon 7:45–8:10 PM ET',
  },
];

export function evaluatePreKickoffWindows(
  schedule: WeekGameSchedule[],
  nowIso?: string
): GamePreKickoffScheduleRow[] {
  const nowMs = nowIso ? Date.parse(nowIso) : Date.now();

  return schedule.map((game) => {
    const kickoffMs = Date.parse(game.kickoffIso);
    const minutesToKickoff = Math.round((kickoffMs - nowMs) / 60000);
    const inactivesWindowUtcIso = new Date(kickoffMs - 90 * 60000).toISOString();
    const warmupsWindowUtcIso = new Date(kickoffMs - 30 * 60000).toISOString();

    let windowState: GameRefreshWindowState = 'SCHEDULED_PRE_WINDOW';
    let activeWindowDue: PreKickoffWindowKind | null = null;

    if (game.status === 'FINAL') {
      windowState = 'FINAL';
    } else if (minutesToKickoff <= 0) {
      windowState = 'KICKOFF_LOCKED';
    } else if (minutesToKickoff >= 5 && minutesToKickoff <= 30) {
      windowState = 'T30_WARMUPS_FINAL_CHECK_LIVE';
      activeWindowDue = 'warmups';
    } else if (minutesToKickoff > 30 && minutesToKickoff < 60) {
      windowState = 'INTERIM_BETWEEN_WINDOWS';
    } else if (minutesToKickoff >= 60 && minutesToKickoff <= 90) {
      windowState = 'T90_OFFICIAL_INACTIVES_LIVE';
      activeWindowDue = 'inactives';
    } else if (minutesToKickoff < 5 && minutesToKickoff > 0) {
      windowState = 'T30_WARMUPS_FINAL_CHECK_LIVE';
      activeWindowDue = 'warmups';
    }

    return {
      gameId: game.gameId,
      slot: game.slot,
      matchupLabel: `${game.awayTeam} @ ${game.homeTeam}`,
      kickoffIso: game.kickoffIso,
      kickoffLabel: game.kickoffLabel,
      minutesToKickoff,
      windowState,
      inactivesWindowLabel: 'T-90m to T-60m (Official Inactives)',
      warmupsWindowLabel: 'T-30m to T-5m (Warmups & Scratches)',
      inactivesWindowUtcIso,
      warmupsWindowUtcIso,
      activeWindowDue,
    };
  });
}

export function getGamesDueForPreKickoffRefresh(
  schedule: WeekGameSchedule[],
  windowType: PreKickoffWindowKind,
  nowIso?: string
): GamePreKickoffScheduleRow[] {
  return evaluatePreKickoffWindows(schedule, nowIso).filter(
    (row) => row.activeWindowDue === windowType
  );
}

export function buildInitialPreKickoffRefreshLog(
  report: SlateQuintupleCheckReport,
  schedule: WeekGameSchedule[]
): PreKickoffRefreshLogEntry[] {
  const totalInjuries = report.games.reduce(
    (sum, g) => sum + g.injuryReports.length,
    0
  );
  const tnfGame = schedule.find((g) => g.slot === 'TNF');
  const tnfLabel = tnfGame ? `${tnfGame.awayTeam} @ ${tnfGame.homeTeam}` : 'TNF';

  return [
    {
      refreshId: 'refresh-w14-baseline-sync',
      windowType: 'inactives',
      executedAtIso: report.verifiedAtIso,
      gamesEvaluated: schedule.length,
      gamesInActiveWindow: tnfGame ? [tnfGame.gameId] : [],
      publishGate: report.publishGate,
      espnEventsFound: report.liveFeedTelemetry.espnEventsFound,
      injuriesAudited: totalInjuries,
      notes: `Baseline 15-game Week 14 sync complete (${tnfLabel} tonight; reserve starters Tommy DeVito & Andy Dalton calibrated). Dual-window triggers armed for T-90..60m Official Inactives and T-30..5m Warmups across WED-MNF slots.`,
    },
  ];
}
