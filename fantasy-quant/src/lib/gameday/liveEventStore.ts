/**
 * Shared Server-Side Game Day Event & Simulation Store
 * 
 * Connects the Game Day Simulator, Inactive War Room, and Live SSE Feed
 * so admin triggers and 1-click lineup pivots propagate across routes.
 */

export interface LiveInactiveAlert {
  id: string;
  name: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  team: string;
  gameTime: string;
  status: 'OUT' | 'DOUBTFUL' | 'QUESTIONABLE' | 'ACTIVE';
  injury: string;
  pivoted?: boolean;
  cascadeImpact: {
    beneficiary: string;
    beneficiaryPos: string;
    targetShareDelta: string;
    snapShareDelta: string;
    projectedPointsDelta: string;
    newProjectedPoints: number;
    recommendedAction: string;
  };
}

export interface LiveGameState {
  gameId: string;
  matchup: string;
  score: { sea: number; ari: number };
  quarter: number;
  timeRemaining: string;
  downAndDistance: string;
  fieldPosition: string;
  possession: string;
  winProbability: { sea: number; ari: number };
  driveExpectancyPoints: number;
}

export interface LiveSteamTick {
  id: string;
  player: string;
  market: string;
  consensusOdds: number;
  deviggedFairOdds: number;
  sharpEdgePct: number;
  steamVelocityMph: number;
  isRLM: boolean;
  kellyFractionPct: number;
}

interface GameDayStore {
  alerts: LiveInactiveAlert[];
  gameState: LiveGameState;
  latestSteam: LiveSteamTick;
  eventLogs: {
    id: string;
    time: string;
    title: string;
    category: 'INACTIVES' | 'ODDS_STEAM' | 'GAME_PACE' | 'MLOPS_DRIFT';
    details: string;
  }[];
}

const globalForGameDay = globalThis as unknown as { __fqGameDayStore?: GameDayStore };

if (!globalForGameDay.__fqGameDayStore) {
  globalForGameDay.__fqGameDayStore = {
    alerts: [
      {
        id: 'ina-1',
        name: 'Christian McCaffrey',
        position: 'RB',
        team: 'SF',
        gameTime: '1:00 PM EST (Kickoff in 42m)',
        status: 'OUT',
        injury: 'Calf Strain',
        pivoted: false,
        cascadeImpact: {
          beneficiary: 'Jordan Mason',
          beneficiaryPos: 'RB',
          targetShareDelta: '+12.4%',
          snapShareDelta: '+58.0%',
          projectedPointsDelta: '+11.8 pts',
          newProjectedPoints: 17.6,
          recommendedAction: 'Immediate Smash Play in DFS ($5,200 DK) & Must-Start in all season-long formats.',
        },
      },
      {
        id: 'ina-2',
        name: 'Nico Collins',
        position: 'WR',
        team: 'HOU',
        gameTime: '1:00 PM EST (Kickoff in 42m)',
        status: 'OUT',
        injury: 'Hamstring',
        pivoted: false,
        cascadeImpact: {
          beneficiary: 'Tank Dell',
          beneficiaryPos: 'WR',
          targetShareDelta: '+8.6%',
          snapShareDelta: '+22.0%',
          projectedPointsDelta: '+5.4 pts',
          newProjectedPoints: 16.2,
          recommendedAction: 'Elevate Tank Dell to WR1 target funnel; upgrade Dalton Schultz in redzone packages.',
        },
      },
      {
        id: 'ina-3',
        name: 'Tee Higgins',
        position: 'WR',
        team: 'CIN',
        gameTime: '4:25 PM EST (Kickoff in 3h 48m)',
        status: 'QUESTIONABLE',
        injury: 'Quad Contusion (Game-Time Decision)',
        pivoted: false,
        cascadeImpact: {
          beneficiary: "Ja'Marr Chase & Andrei Iosivas",
          beneficiaryPos: 'WR',
          targetShareDelta: '+6.5%',
          snapShareDelta: '+18.0%',
          projectedPointsDelta: '+3.8 pts',
          newProjectedPoints: 22.4,
          recommendedAction: 'Prepare late-swap backup pivot for 4:25 PM slate. Lock in Andrei Iosivas if Higgins sits.',
        },
      },
    ],
    gameState: {
      gameId: 'sea-ari-2026',
      matchup: 'Seattle Seahawks @ Arizona Cardinals',
      score: { sea: 24, ari: 20 },
      quarter: 3,
      timeRemaining: '06:14',
      downAndDistance: '3rd & 2',
      fieldPosition: 'ARI 22',
      possession: 'SEA',
      winProbability: { sea: 0.724, ari: 0.276 },
      driveExpectancyPoints: 4.85,
    },
    latestSteam: {
      id: 'stm-init',
      player: 'George Pickens (DAL)',
      market: 'Receiving Yards Over 72.5',
      consensusOdds: -110,
      deviggedFairOdds: -128,
      sharpEdgePct: 6.4,
      steamVelocityMph: 9.2,
      isRLM: true,
      kellyFractionPct: 2.4,
    },
    eventLogs: [
      {
        id: 'log-1',
        time: '11:30:00 EST',
        title: 'Initial Slate Setup Complete',
        category: 'GAME_PACE',
        details: 'Week 11 Sunday Main Slate initialized. 12 games active.',
      },
    ],
  };
}

export function getGameDayStore(): GameDayStore {
  return globalForGameDay.__fqGameDayStore!;
}
