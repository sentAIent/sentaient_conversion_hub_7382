import { NextResponse } from 'next/server';

export interface TaxiCandidateRecord {
  id: string;
  name: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  team: string;
  nflExperienceYears: 1 | 2;
  currentRosterLocation: 'Taxi Squad' | 'Active Bench' | 'Waiver Wire';
  taxiShelterPreservationValue: number; // 0-100 score (higher = MUST keep sheltered on taxi)
  projectedBreakoutProbabilityYear2: number; // %
  activationOpportunityCost: number; // estimated loss of multi-year taxi shelter in fantasy points/draft equity
  emergencyFillInValuePpr: number; // projected points if activated for spot start this week
  poachRiskPct: number; // risk of opponent claiming/poaching player from taxi
  poachCompensationPickValue: string; // e.g. "2025 2nd Round Pick"
  recommendation: 'LOCK ON TAXI (Do Not Activate)' | 'PROMOTE TO ACTIVE ROSTER' | 'CUT / ROSTER CLOGGER' | 'TAXI STASH TARGET';
  actionableThesis: string;
}

export interface TaxiSquadOptimizerResponse {
  leagueFormat: 'Dynasty Superflex (12-Team, 4 Taxi Slots)';
  shelterRuleType: 'Locked Once Promoted (No Demotions)';
  poachingAllowed: boolean;
  activeCandidates: TaxiCandidateRecord[];
  rosterCloggerCutCandidates: {
    name: string;
    team: string;
    age: number;
    position: string;
    whyCut: string;
    recommendedTaxiReplacement: string;
  }[];
}

export async function GET() {
  const data: TaxiSquadOptimizerResponse = {
    leagueFormat: 'Dynasty Superflex (12-Team, 4 Taxi Slots)',
    shelterRuleType: 'Locked Once Promoted (No Demotions)',
    poachingAllowed: true,
    activeCandidates: [
      {
        id: 'tx-maye',
        name: 'Drake Maye',
        position: 'QB',
        team: 'NE',
        nflExperienceYears: 1,
        currentRosterLocation: 'Taxi Squad',
        taxiShelterPreservationValue: 96.0,
        projectedBreakoutProbabilityYear2: 78.5,
        activationOpportunityCost: 88.0,
        emergencyFillInValuePpr: 15.4,
        poachRiskPct: 82.0,
        poachCompensationPickValue: '2025 1st Round Pick',
        recommendation: 'PROMOTE TO ACTIVE ROSTER',
        actionableThesis: 'Maye starting job is secure and his weekly fantasy floor is too high to waste taxi protection. If poach rules allow rivals to claim him for a 1st, promote immediately to protect your QB1.',
      },
      {
        id: 'tx-vidal',
        name: 'Kimani Vidal',
        position: 'RB',
        team: 'LAC',
        nflExperienceYears: 1,
        currentRosterLocation: 'Taxi Squad',
        taxiShelterPreservationValue: 84.0,
        projectedBreakoutProbabilityYear2: 65.0,
        activationOpportunityCost: 72.0,
        emergencyFillInValuePpr: 6.8,
        poachRiskPct: 35.0,
        poachCompensationPickValue: '2025 3rd Round Pick',
        recommendation: 'LOCK ON TAXI (Do Not Activate)',
        actionableThesis: 'Do NOT burn 2 years of free taxi sheltering for a 6-point bye-week emergency fill-in. Stream a cheap waiver replacement and keep Vidal contingent CVI protected until Dobbins vacates touches.',
      },
      {
        id: 'tx-cowen',
        name: 'Malik Washington',
        position: 'WR',
        team: 'MIA',
        nflExperienceYears: 1,
        currentRosterLocation: 'Taxi Squad',
        taxiShelterPreservationValue: 71.0,
        projectedBreakoutProbabilityYear2: 48.0,
        activationOpportunityCost: 55.0,
        emergencyFillInValuePpr: 4.2,
        poachRiskPct: 15.0,
        poachCompensationPickValue: '2025 4th Round Pick',
        recommendation: 'LOCK ON TAXI (Do Not Activate)',
        actionableThesis: 'Ideal taxi stash: zero current stand-alone value, but high manufactured-touch burst profile in McDaniel offense for Year 2.',
      },
      {
        id: 'tx-burks',
        name: 'Treylon Burks',
        position: 'WR',
        team: 'TEN',
        nflExperienceYears: 2,
        currentRosterLocation: 'Active Bench',
        taxiShelterPreservationValue: 12.0,
        projectedBreakoutProbabilityYear2: 8.5,
        activationOpportunityCost: 10.0,
        emergencyFillInValuePpr: 2.1,
        poachRiskPct: 2.0,
        poachCompensationPickValue: 'None (Waiver Wire)',
        recommendation: 'CUT / ROSTER CLOGGER',
        actionableThesis: 'Severe roster clogger: consuming an active bench spot with sub-10% breakout probability. Cut immediately to open roster flexibility for high-upside backup RB handcuffs.',
      },
    ],
    rosterCloggerCutCandidates: [
      {
        name: 'Treylon Burks',
        team: 'TEN',
        age: 24,
        position: 'WR',
        whyCut: 'Has never surpassed 15% target share; multiple knee injuries; 4th in Titans WR hierarchy.',
        recommendedTaxiReplacement: 'Devaughn Vele (DEN) or Dylan Laube (LV)',
      },
      {
        name: 'Clyde Edwards-Helaire',
        team: 'KC',
        age: 25,
        position: 'RB',
        whyCut: 'Zero goal-line equity behind Kareem Hunt / Isiah Pacheco; inactive on game days.',
        recommendedTaxiReplacement: 'Isaac Guerendo (SF) or Rasheen Ali (BAL)',
      },
    ],
  };

  return NextResponse.json(data);
}
