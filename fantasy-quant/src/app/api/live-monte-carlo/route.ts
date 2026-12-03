import { NextResponse } from 'next/server';
import {
  MonteCarloGameInput,
  runPlayByPlayMonteCarlo,
} from '@/lib/quant/monteCarloEngine';

export const dynamic = 'force-dynamic';

const BASE_GAMES: MonteCarloGameInput[] = [
  {
    gameId: 'sim-sea-ari',
    matchup: 'Seattle Seahawks (21) @ Arizona Cardinals (17)',
    quarter: 3,
    timeRemaining: '08:42',
    downAndDistance: '2nd & 4',
    fieldPosition: 'ARI 34',
    scoreHome: 17,
    scoreAway: 21,
    possessionTeam: 'SEA',
    homeTeam: 'ARI',
    awayTeam: 'SEA',
    remainingDrivesHome: 4.2,
    remainingDrivesAway: 4.8,
    homeWinPriorPct: 31.2,
    baseTotalPoints: 51.4,
    players: [
      {
        playerId: 'sim-darnold',
        name: 'Sam Darnold',
        team: 'SEA',
        position: 'QB',
        currentFantasyPoints: 14.6,
        meanRogPoints: 8.8,
        stdRogPoints: 3.4,
      },
      {
        playerId: 'sim-barner',
        name: 'AJ Barner',
        team: 'SEA',
        position: 'TE',
        currentFantasyPoints: 6.8,
        meanRogPoints: 5.4,
        stdRogPoints: 3.2,
      },
      {
        playerId: 'sim-walker',
        name: 'Kenneth Walker III',
        team: 'SEA',
        position: 'RB',
        currentFantasyPoints: 11.2,
        meanRogPoints: 9.6,
        stdRogPoints: 4.6,
      },
    ],
  },
  {
    gameId: 'sim-dal-phi',
    matchup: 'Dallas Cowboys (14) @ Philadelphia Eagles (24)',
    quarter: 3,
    timeRemaining: '04:15',
    downAndDistance: '1st & 10',
    fieldPosition: 'DAL 28',
    scoreHome: 24,
    scoreAway: 14,
    possessionTeam: 'DAL',
    homeTeam: 'PHI',
    awayTeam: 'DAL',
    remainingDrivesHome: 3.8,
    remainingDrivesAway: 4.5,
    homeWinPriorPct: 81.4,
    baseTotalPoints: 48.0,
    players: [
      {
        playerId: 'sim-pickens',
        name: 'George Pickens',
        team: 'DAL',
        position: 'WR',
        currentFantasyPoints: 9.4,
        meanRogPoints: 8.9,
        stdRogPoints: 4.4,
      },
      {
        playerId: 'sim-prescott',
        name: 'Dak Prescott',
        team: 'DAL',
        position: 'QB',
        currentFantasyPoints: 12.8,
        meanRogPoints: 11.2,
        stdRogPoints: 4.3,
      },
      {
        playerId: 'sim-barkley',
        name: 'Saquon Barkley',
        team: 'PHI',
        position: 'RB',
        currentFantasyPoints: 18.2,
        meanRogPoints: 7.4,
        stdRogPoints: 4.1,
      },
    ],
  },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const seed = Number(searchParams.get('seed')) || 20261202;
  const iterations = Math.min(25000, Math.max(1000, Number(searchParams.get('iterations')) || 10000));

  const activeLiveSimulations = BASE_GAMES.map((g, idx) =>
    runPlayByPlayMonteCarlo(g, iterations, seed + idx * 17)
  );

  return NextResponse.json({
    success: true,
    engine: 'In-Game 10,000-Iteration Live Monte Carlo Simulator v5.0 (Box-Muller Correlated Engine)',
    iterationResolution: iterations,
    clockDriftAdjustmentMs: 85,
    activeLiveSimulations,
    timestamp: new Date().toISOString(),
  });
}

const NEXT_PLAY_EVENTS = [
  { label: 'Explosive +24 Yd Pass to Red Zone', fieldDelta: 'OPP 11', down: '1st & 10', clockTick: '07:19', scoreDelta: 0, rogBoost: 2.1 },
  { label: 'Pass Interference +18 Yd Gain', fieldDelta: 'OPP 22', down: '1st & 10', clockTick: '06:48', scoreDelta: 0, rogBoost: 1.4 },
  { label: '3rd-Down Sack (-8 Yds) -> Punt Unit', fieldDelta: 'OWN 39', down: '4th & 14', clockTick: '05:54', scoreDelta: 0, rogBoost: -0.9 },
  { label: '2-Min Tempo Touchdown Drive (+7)', fieldDelta: 'OWN 25', down: '1st & 10', clockTick: '04:32', scoreDelta: 7, rogBoost: 3.4 },
];

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const gameId = String(body.gameId || BASE_GAMES[0].gameId);
  const seed = Number(body.seed) || Math.floor(Date.now() % 1_000_000);
  const iterations = Math.min(25000, Math.max(1000, Number(body.iterations) || 10000));

  const base = BASE_GAMES.find((g) => g.gameId === gameId) || BASE_GAMES[0];
  const playScenario = NEXT_PLAY_EVENTS[Math.abs(seed) % NEXT_PLAY_EVENTS.length];

  const updatedGame: MonteCarloGameInput = {
    ...base,
    timeRemaining: playScenario.clockTick,
    downAndDistance: playScenario.down,
    fieldPosition: playScenario.fieldDelta,
    scoreAway: base.scoreAway + playScenario.scoreDelta,
    remainingDrivesHome: Math.max(1.2, +(base.remainingDrivesHome - 0.3).toFixed(1)),
    remainingDrivesAway: Math.max(1.2, +(base.remainingDrivesAway - 0.3).toFixed(1)),
    players: base.players.map((p) => ({
      ...p,
      currentFantasyPoints: +(p.currentFantasyPoints + Math.max(0, playScenario.rogBoost * 0.7)).toFixed(1),
      meanRogPoints: Math.max(2.0, +(p.meanRogPoints + playScenario.rogBoost * 0.3).toFixed(1)),
    })),
  };

  const sim = runPlayByPlayMonteCarlo(updatedGame, iterations, seed, playScenario.label);

  return NextResponse.json({
    success: true,
    simulation: sim,
    timestamp: new Date().toISOString(),
  });
}
