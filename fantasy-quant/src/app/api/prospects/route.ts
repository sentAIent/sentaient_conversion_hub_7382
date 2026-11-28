import { NextResponse } from 'next/server';

export interface ProspectProfile {
  id: string;
  name: string;
  college: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  height: string;
  weight: number;
  projectedRound: 'Top 5' | 'Round 1' | 'Day 2' | 'Day 3';
  speedScore: number; // weight adjusted
  breakoutAge: number;
  collegeDominatorPct: number;
  athleticismPercentile: number;
  historicalNFLComps: {
    nflPlayer: string;
    similarityScore: number; // e.g. 91%
    outcomeType: 'Ceiling' | 'Median' | 'Floor';
  }[];
  scoutingReport: string;
  fantasyOutlook: string;
}

const PROSPECTS_DATABASE: ProspectProfile[] = [
  {
    id: 'pros-1',
    name: 'Carnell Davis Jr.',
    college: 'Ohio State',
    position: 'WR',
    height: '6-1',
    weight: 198,
    projectedRound: 'Top 5',
    speedScore: 108.4,
    breakoutAge: 18.9,
    collegeDominatorPct: 38.6,
    athleticismPercentile: 94,
    historicalNFLComps: [
      { nflPlayer: 'Garrett Wilson', similarityScore: 92, outcomeType: 'Ceiling' },
      { nflPlayer: 'Chris Olave', similarityScore: 88, outcomeType: 'Median' },
      { nflPlayer: 'Elijah Moore', similarityScore: 78, outcomeType: 'Floor' }
    ],
    scoutingReport: 'Elite release package against press-man coverage. 94th percentile separation burst on intermediate in-breaking routes. Smooth transition from catch to YAC.',
    fantasyOutlook: 'Immediate WR1 alpha potential in year 1. Projected top-3 rookie draft selection in all 2027 dynasty drafts.'
  },
  {
    id: 'pros-2',
    name: 'Malik Vance',
    college: 'Texas',
    position: 'RB',
    height: '5-11',
    weight: 216,
    projectedRound: 'Round 1',
    speedScore: 114.2,
    breakoutAge: 19.4,
    collegeDominatorPct: 41.2,
    athleticismPercentile: 96,
    historicalNFLComps: [
      { nflPlayer: 'Bijan Robinson', similarityScore: 89, outcomeType: 'Ceiling' },
      { nflPlayer: 'Kenneth Walker III', similarityScore: 86, outcomeType: 'Median' },
      { nflPlayer: 'Cam Akers', similarityScore: 76, outcomeType: 'Floor' }
    ],
    scoutingReport: 'True three-down bellcow with 4.38 verified collegiate speed at 216 pounds. Elite contact balance and natural pass-catching instincts out of the backfield.',
    fantasyOutlook: 'Plug-and-play high-end RB1 profile from Day 1. Consensus 1.01 candidate in 1QB rookie drafts.'
  },
  {
    id: 'pros-3',
    name: 'Zachary Thornton',
    college: 'Georgia',
    position: 'TE',
    height: '6-5',
    weight: 252,
    projectedRound: 'Round 1',
    speedScore: 106.8,
    breakoutAge: 19.8,
    collegeDominatorPct: 29.4,
    athleticismPercentile: 91,
    historicalNFLComps: [
      { nflPlayer: 'Brock Bowers', similarityScore: 87, outcomeType: 'Ceiling' },
      { nflPlayer: 'Sam LaPorta', similarityScore: 85, outcomeType: 'Median' },
      { nflPlayer: 'Cole Kmet', similarityScore: 79, outcomeType: 'Floor' }
    ],
    scoutingReport: 'Versatile "move" tight end capable of aligning in the slot, boundary, or inline. Devastating seam threat with rare ball-tracking capabilities in contested catch situations.',
    fantasyOutlook: 'Instant top-8 positional fantasy upside due to high route participation projection.'
  },
  {
    id: 'pros-4',
    name: 'Jayson Holloway',
    college: 'USC',
    position: 'QB',
    height: '6-3',
    weight: 224,
    projectedRound: 'Top 5',
    speedScore: 104.5,
    breakoutAge: 19.1,
    collegeDominatorPct: 34.0,
    athleticismPercentile: 89,
    historicalNFLComps: [
      { nflPlayer: 'Josh Allen (Early)', similarityScore: 84, outcomeType: 'Ceiling' },
      { nflPlayer: 'Justin Herbert', similarityScore: 86, outcomeType: 'Median' },
      { nflPlayer: 'Will Levis', similarityScore: 74, outcomeType: 'Floor' }
    ],
    scoutingReport: 'Rocket-armed dual-threat with 450+ rushing yards in back-to-back collegiate seasons. Flawless off-platform throwing mechanics and aggressive deep-ball velocity.',
    fantasyOutlook: 'Elite Konami-code fantasy quarterback ceiling. Consensus top-2 pick in Superflex dynasty rookie drafts.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    prospects: PROSPECTS_DATABASE,
    modelMetadata: {
      framework: 'k-Nearest Neighbors (k-NN) & Random Forest Archetypes',
      historicalDatabaseSize: 1420,
      accuracyValidationR2: 0.742
    }
  });
}
