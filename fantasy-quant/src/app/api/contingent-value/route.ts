import { NextResponse } from 'next/server';

export interface ContingentValueAsset {
  id: string;
  backupPlayer: string;
  starterPlayer: string;
  team: string;
  position: 'RB';
  rosterPct: number;
  starterFragilityScore: number; // 0 - 100 (100 = critical soft-tissue fragility)
  workhorseInheritancePct: number; // e.g. 84% probability of true bellcow touches
  standalonePPG: number; // e.g. 3.4
  contingentPPG: number; // e.g. 17.2 if starter misses time
  contingentUpsideDeltaPPG: number; // +13.8 PPG
  cviTierRating: 'LEAGUE-WINNING ELITE STASH' | 'HIGH-VALUE HANDCUFF' | 'COMMITTEE CASUALTY';
  contingentAnalysis: string;
}

const CVI_DATA: ContingentValueAsset[] = [
  {
    id: 'cvi-1',
    backupPlayer: 'Isaac Guerendo',
    starterPlayer: 'Christian McCaffrey (Achilles tendinitis history)',
    team: 'SF',
    position: 'RB',
    rosterPct: 22.4,
    starterFragilityScore: 82,
    workhorseInheritancePct: 86.0,
    standalonePPG: 3.8,
    contingentPPG: 17.6,
    contingentUpsideDeltaPPG: 13.8,
    cviTierRating: 'LEAGUE-WINNING ELITE STASH',
    contingentAnalysis: 'In Shanahan outside-zone scheme, the lead back inherits an automatic 80%+ touch share. Guerendo possesses 4.33 speed with 221 lbs size; if McCaffrey is rested, Guerendo is an immediate top-8 weekly RB.'
  },
  {
    id: 'cvi-2',
    backupPlayer: 'Jaylen Warren',
    starterPlayer: 'Najee Harris',
    team: 'PIT',
    position: 'RB',
    rosterPct: 68.0,
    starterFragilityScore: 42,
    workhorseInheritancePct: 91.0,
    standalonePPG: 8.6,
    contingentPPG: 18.2,
    contingentUpsideDeltaPPG: 9.6,
    cviTierRating: 'LEAGUE-WINNING ELITE STASH',
    contingentAnalysis: 'Already commands third-down and 2-minute drill pass work. An injury to Harris would hand Warren 18+ touches per game behind Pittsburgh improving offensive line.'
  },
  {
    id: 'cvi-3',
    backupPlayer: 'Blake Corum',
    starterPlayer: 'Kyren Williams',
    team: 'LAR',
    position: 'RB',
    rosterPct: 31.0,
    starterFragilityScore: 64,
    workhorseInheritancePct: 88.0,
    standalonePPG: 2.4,
    contingentPPG: 15.4,
    contingentUpsideDeltaPPG: 13.0,
    cviTierRating: 'HIGH-VALUE HANDCUFF',
    contingentAnalysis: 'Sean McVay famously utilizes single-back workhorses. Williams is sustaining an unsustainable 85% snap load; Corum is the pure plug-and-play goal-line heir.'
  },
  {
    id: 'cvi-4',
    backupPlayer: 'Keaton Mitchell',
    starterPlayer: 'J.K. Dobbins / Gus Edwards',
    team: 'LAC',
    position: 'RB',
    rosterPct: 24.6,
    starterFragilityScore: 78,
    workhorseInheritancePct: 58.0,
    standalonePPG: 4.1,
    contingentPPG: 13.8,
    contingentUpsideDeltaPPG: 9.7,
    cviTierRating: 'HIGH-VALUE HANDCUFF',
    contingentAnalysis: 'World-class 4.37 burst. While unlikely to inherit between-the-tackles short-yardage duty, contingent explosive play rate offers immense weekly tournament ceiling.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Contingent Value Index & Handcuff Mortality Model v3.4',
    totalStashesTracked: CVI_DATA.length,
    stashes: CVI_DATA
  });
}
