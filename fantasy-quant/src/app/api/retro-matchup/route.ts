import { NextResponse } from 'next/server';

export interface HistoricRetroOpponent {
  id: string;
  opponentTitle: string;
  seasonYear: number;
  normalizedPprProjectedScore: number;
  historicHeadliner: string;
  roster: {
    slot: string;
    player: string;
    normalizedHistoricPpg: number;
    eraContext: string;
  }[];
  userMatchupOdds: {
    userWinProbabilityPct: number;
    projectedUserScore: number;
    projectedHistoricScore: number;
    keyMatchupAdvantage: string;
  };
}

const RETRO_OPPONENTS: HistoricRetroOpponent[] = [
  {
    id: 'retro-1',
    opponentTitle: '2007 New England Patriots (Undefeated 16-0 Peak)',
    seasonYear: 2007,
    normalizedPprProjectedScore: 138.4,
    historicHeadliner: 'Tom Brady (50 TDs) & Randy Moss (23 TDs)',
    roster: [
      { slot: 'QB', player: 'Tom Brady (2007)', normalizedHistoricPpg: 26.5, eraContext: '50 TD passes, 4,806 passing yards' },
      { slot: 'RB', player: 'Laurence Maroney (2007)', normalizedHistoricPpg: 10.4, eraContext: 'Early-down bruiser in explosive offense' },
      { slot: 'RB', player: 'Kevin Faulk (2007)', normalizedHistoricPpg: 11.2, eraContext: '47 receptions as 3rd-down pass catching weapon' },
      { slot: 'WR', player: 'Randy Moss (2007)', normalizedHistoricPpg: 24.2, eraContext: 'NFL record 23 receiving touchdowns' },
      { slot: 'WR', player: 'Wes Welker (2007)', normalizedHistoricPpg: 20.8, eraContext: '112 receptions in first season with Brady' },
      { slot: 'WR', player: 'Donté Stallworth (2007)', normalizedHistoricPpg: 9.4, eraContext: 'Deep field stretcher (15.5 YPC)' },
      { slot: 'TE', player: 'Benjamin Watson (2007)', normalizedHistoricPpg: 8.8, eraContext: '6 receiving touchdowns' },
      { slot: 'FLEX', player: 'Jabar Gaffney (2007)', normalizedHistoricPpg: 8.2, eraContext: '5 touchdown receptions' },
      { slot: 'DST', player: '2007 Patriots D/ST', normalizedHistoricPpg: 18.9, eraContext: 'Mike Vrabel, Rodney Harrison, Junior Seau' }
    ],
    userMatchupOdds: {
      userWinProbabilityPct: 46.8,
      projectedUserScore: 134.2,
      projectedHistoricScore: 138.4,
      keyMatchupAdvantage: 'Your 2026 backfield (Saquon Barkley + Kenneth Walker) holds a massive rushing advantage over 2007 Maroney/Faulk; game hinges on containing Brady-Moss deep bomb.'
    }
  },
  {
    id: 'retro-2',
    opponentTitle: '2019 Christian McCaffrey "Cheat Code" Squad',
    seasonYear: 2019,
    normalizedPprProjectedScore: 142.1,
    historicHeadliner: 'Christian McCaffrey (1,000 Rush / 1,000 Rec Peak)',
    roster: [
      { slot: 'QB', player: 'Lamar Jackson (2019 MVP)', normalizedHistoricPpg: 27.7, eraContext: '1,206 rushing yards, 36 passing touchdowns' },
      { slot: 'RB', player: 'Christian McCaffrey (2019)', normalizedHistoricPpg: 29.5, eraContext: '116 receptions, 2,392 scrimmage yards, 19 TDs' },
      { slot: 'RB', player: 'Aaron Jones (2019)', normalizedHistoricPpg: 19.8, eraContext: '19 total touchdowns' },
      { slot: 'WR', player: 'Michael Thomas (2019)', normalizedHistoricPpg: 23.4, eraContext: 'NFL record 149 single-season receptions' },
      { slot: 'WR', player: 'Chris Godwin (2019)', normalizedHistoricPpg: 19.6, eraContext: '86 catches, 1,333 yards, 9 TDs in Arians offense' },
      { slot: 'WR', player: 'DeVante Parker (2019)', normalizedHistoricPpg: 14.8, eraContext: '1,202 yards, 9 TDs with Ryan Fitzpatrick' },
      { slot: 'TE', player: 'Travis Kelce (2019)', normalizedHistoricPpg: 15.9, eraContext: '97 receptions, 1,229 yards' },
      { slot: 'FLEX', player: 'Austin Ekeler (2019)', normalizedHistoricPpg: 19.3, eraContext: '92 receptions, 993 receiving yards' },
      { slot: 'DST', player: '2019 Patriots D/ST', normalizedHistoricPpg: 14.2, eraContext: 'Historical boogeymen secondary (+25 takeaways)' }
    ],
    userMatchupOdds: {
      userWinProbabilityPct: 41.5,
      projectedUserScore: 135.0,
      projectedHistoricScore: 142.1,
      keyMatchupAdvantage: 'The single highest-scoring normalized PPR fantasy squad of the 21st century. Your path to victory requires a ceiling boom from your WRs.'
    }
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    engine: 'Cross-Era Normalized Fantasy Simulation Machine v3.0',
    opponents: RETRO_OPPONENTS
  });
}
