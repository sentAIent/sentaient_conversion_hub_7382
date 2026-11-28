import { NextResponse } from 'next/server';

export interface QbContainRecord {
  id: string;
  name: string;
  team: string;
  opponent: string;
  oppDefensiveScheme: string;
  scrambleRateExpected: number; // % of dropbacks resulting in scramble
  designedRunShare: number; // % of team rushing attempts
  containDisciplineScore: number; // 0-100 (higher = defense stays disciplined in rush lanes)
  wide9LaneVacancyFrequency: number; // % of pass rushes leaving massive B-gap or edge scramble alleys
  spyPresenceRate: number; // % of dropbacks opponent deploys a dedicated LB/safety spy
  projectedRushingYards: number;
  projectedRushingTouchdowns: number;
  anytimeTdProbPct: number;
  propOverUnderRushingLine: number;
  propEdgePct: number; // EV edge on sportsbooks
  scrambleAlleyVerdict: string;
  containBreakdown: {
    edgeContainLossRate: number; // % edge rushers run themselves out of the play
    interiorPocketPushEpa: number; // DT push flushing QB
    openFieldPursuitAngleVulnerability: number; // 0-100 score
  };
}

export interface QbContainResponse {
  slateWeek: number;
  highestScrambleCeilingQBs: QbContainRecord[];
  disciplinedMushRushDefenses: {
    team: string;
    containGrade: 'Elite Contain' | 'Disciplined' | 'Vulnerable' | 'Severe Contain Bleed';
    allowedQbScrambleYardsPerGame: number;
    spyAssignmentRate: number;
  }[];
}

export async function GET() {
  const data: QbContainResponse = {
    slateWeek: 10,
    highestScrambleCeilingQBs: [
      {
        id: 'qb-daniels',
        name: 'Jayden Daniels',
        team: 'WAS',
        opponent: 'PIT',
        oppDefensiveScheme: 'Aggressive T.J. Watt / Alex Highsmith Wide-9 Edge Rush',
        scrambleRateExpected: 18.5,
        designedRunShare: 24.0,
        containDisciplineScore: 54.0,
        wide9LaneVacancyFrequency: 42.5,
        spyPresenceRate: 22.0,
        projectedRushingYards: 58.4,
        projectedRushingTouchdowns: 0.55,
        anytimeTdProbPct: 44.0,
        propOverUnderRushingLine: 46.5,
        propEdgePct: +14.2,
        scrambleAlleyVerdict: 'High-Scramble Squeeze: Pittsburgh elite edge rushers routinely over-penetrate upfield, vacating massive B-gap escape avenues for Daniels 4.4 speed.',
        containBreakdown: {
          edgeContainLossRate: 31.5,
          interiorPocketPushEpa: +0.24,
          openFieldPursuitAngleVulnerability: 62.0,
        },
      },
      {
        id: 'qb-jackson',
        name: 'Lamar Jackson',
        team: 'BAL',
        opponent: 'CIN',
        oppDefensiveScheme: 'Light-Box Two-High Shell (Cover 4 / Cover 6)',
        scrambleRateExpected: 16.2,
        designedRunShare: 28.5,
        containDisciplineScore: 48.0,
        wide9LaneVacancyFrequency: 46.0,
        spyPresenceRate: 28.0,
        projectedRushingYards: 62.0,
        projectedRushingTouchdowns: 0.62,
        anytimeTdProbPct: 49.5,
        propOverUnderRushingLine: 51.5,
        propEdgePct: +16.8,
        scrambleAlleyVerdict: 'Demolition Lane: Cincinnati linebackers rank in the bottom-5 in open-space tackle efficiency. Lamar designed draws and perimeter pulls command a 20+ yard explosive ceiling.',
        containBreakdown: {
          edgeContainLossRate: 36.0,
          interiorPocketPushEpa: +0.18,
          openFieldPursuitAngleVulnerability: 78.5,
        },
      },
      {
        id: 'qb-allen',
        name: 'Josh Allen',
        team: 'BUF',
        opponent: 'IND',
        oppDefensiveScheme: 'Gus Bradley Zone Umbrella (Cover 3 Base)',
        scrambleRateExpected: 14.8,
        designedRunShare: 22.0,
        containDisciplineScore: 61.0,
        wide9LaneVacancyFrequency: 33.0,
        spyPresenceRate: 14.0,
        projectedRushingYards: 42.5,
        projectedRushingTouchdowns: 0.72,
        anytimeTdProbPct: 58.0,
        propOverUnderRushingLine: 34.5,
        propEdgePct: +18.5,
        scrambleAlleyVerdict: 'Red Zone Juggernaut: Gus Bradley Cover-3 deep dropbacks give Allen 10 yards of uncontested scramble cushion on 3rd & long, plus guaranteed goal-line plunge equity.',
        containBreakdown: {
          edgeContainLossRate: 24.0,
          interiorPocketPushEpa: +0.28,
          openFieldPursuitAngleVulnerability: 46.0,
        },
      },
      {
        id: 'qb-hurts',
        name: 'Jalen Hurts',
        team: 'PHI',
        opponent: 'DAL',
        oppDefensiveScheme: 'Depleted Dallas Defensive Front (Injured Edge Roster)',
        scrambleRateExpected: 13.5,
        designedRunShare: 26.0,
        containDisciplineScore: 42.0,
        wide9LaneVacancyFrequency: 51.0,
        spyPresenceRate: 18.0,
        projectedRushingYards: 48.0,
        projectedRushingTouchdowns: 0.85,
        anytimeTdProbPct: 64.0,
        propOverUnderRushingLine: 38.5,
        propEdgePct: +21.4,
        scrambleAlleyVerdict: 'Tush Push & Scramble Heaven: Dallas defensive tackles yield 4.8 yards before contact on QB scrambles; Hurts holds the highest anytime TD probability on the slate.',
        containBreakdown: {
          edgeContainLossRate: 39.0,
          interiorPocketPushEpa: +0.12,
          openFieldPursuitAngleVulnerability: 74.0,
        },
      },
      {
        id: 'qb-murray',
        name: 'Kyler Murray',
        team: 'ARI',
        opponent: 'NYJ',
        oppDefensiveScheme: 'Disciplined Jeff Ulbrich Mush-Rush (Cover 1 / Cover 3)',
        scrambleRateExpected: 11.2,
        designedRunShare: 16.5,
        containDisciplineScore: 78.0,
        wide9LaneVacancyFrequency: 21.0,
        spyPresenceRate: 41.0,
        projectedRushingYards: 29.5,
        projectedRushingTouchdowns: 0.28,
        anytimeTdProbPct: 24.0,
        propOverUnderRushingLine: 36.5,
        propEdgePct: -14.5,
        scrambleAlleyVerdict: 'Contain Trap (Under Alert): Jets maintain strict rush-lane discipline with C.J. Mosley or Quincy Williams assigned to mirror Murray scrambling escape paths.',
        containBreakdown: {
          edgeContainLossRate: 14.5,
          interiorPocketPushEpa: +0.44,
          openFieldPursuitAngleVulnerability: 28.0,
        },
      },
    ],
    disciplinedMushRushDefenses: [
      { team: 'NYJ', containGrade: 'Elite Contain', allowedQbScrambleYardsPerGame: 14.2, spyAssignmentRate: 41.0 },
      { team: 'KC', containGrade: 'Disciplined', allowedQbScrambleYardsPerGame: 18.5, spyAssignmentRate: 34.0 },
      { team: 'BAL', containGrade: 'Disciplined', allowedQbScrambleYardsPerGame: 21.0, spyAssignmentRate: 31.5 },
      { team: 'PIT', containGrade: 'Vulnerable', allowedQbScrambleYardsPerGame: 36.4, spyAssignmentRate: 22.0 },
      { team: 'CIN', containGrade: 'Severe Contain Bleed', allowedQbScrambleYardsPerGame: 44.8, spyAssignmentRate: 18.5 },
      { team: 'DAL', containGrade: 'Severe Contain Bleed', allowedQbScrambleYardsPerGame: 49.2, spyAssignmentRate: 15.0 },
    ],
  };

  return NextResponse.json(data);
}
