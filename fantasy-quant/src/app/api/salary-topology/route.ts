import { NextResponse } from 'next/server';

export interface SalaryTierEfficiency {
  tierName: string;
  salaryRange: string;
  sampleCount: number;
  avgProjectedPoints: number;
  marginalPointsPer1k: number; // e.g. 3.42 pts / $1k
  ceilingVolatilityIndex: number; // 0-100 score
  retailOwnershipDensity: number; // % of public rosters concentrated here
  quantRecommendation: 'High Efficiency Zone (Overweight)' | 'Convex Ceiling Sweet Spot' | 'Dead Zone (Fade)' | 'Punt Value Only';
}

export interface OptimalRosterTopology {
  archetypeName: string;
  platform: 'DraftKings' | 'FanDuel';
  winProbabilityBoostPct: number; // e.g. +14.6%
  recommendedSalaryAllocations: {
    qbPct: number;
    rbPct: number;
    wrPct: number;
    tePct: number;
    dstPct: number;
  };
  sampleConstructionBlueprint: {
    slot: string;
    targetTier: string;
    representativePlayer: string;
    rationale: string;
  }[];
  leverageExploitThesis: string;
}

export interface SalaryTopologyResponse {
  slateWeek: number;
  platform: 'DraftKings' | 'FanDuel';
  salaryCap: number;
  optimalTopology: OptimalRosterTopology;
  tierEfficiencies: SalaryTierEfficiency[];
  retailTraps: {
    bracket: string;
    whyAvoid: string;
    pivotAlternative: string;
  }[];
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const platform = (searchParams.get('platform') as 'DraftKings' | 'FanDuel') || 'DraftKings';

  const isDK = platform === 'DraftKings';
  const salaryCap = isDK ? 50000 : 60000;

  const data: SalaryTopologyResponse = {
    slateWeek: 10,
    platform,
    salaryCap,
    optimalTopology: {
      archetypeName: isDK ? 'Double-Anchor RB + Mid-Tier Slot Web' : 'Single Alpha QB-WR + Balanced Anchor RBs',
      platform,
      winProbabilityBoostPct: 15.8,
      recommendedSalaryAllocations: isDK
        ? { qbPct: 13.8, rbPct: 34.2, wrPct: 36.5, tePct: 9.5, dstPct: 6.0 }
        : { qbPct: 14.5, rbPct: 32.0, wrPct: 38.0, tePct: 10.0, dstPct: 5.5 },
      sampleConstructionBlueprint: [
        { slot: 'QB', targetTier: isDK ? '$6,200 - $6,800' : '$7,400 - $8,000', representativePlayer: 'Jared Goff / Brock Purdy', rationale: 'Captures 85% of Josh Allen / Lamar Jackson ceiling at $2k discount.' },
        { slot: 'RB1', targetTier: isDK ? '$8,200 - $8,800' : '$9,200 - $9,800', representativePlayer: 'Saquon Barkley / Christian McCaffrey', rationale: 'Essential 25+ touch bellcow floor with 80% goal-line share.' },
        { slot: 'RB2', targetTier: isDK ? '$7,000 - $7,600' : '$8,000 - $8,600', representativePlayer: 'Alvin Kamara / Jahmyr Gibbs', rationale: 'High target floor with massive dual-threat efficiency.' },
        { slot: 'WR1', targetTier: isDK ? '$6,800 - $7,400' : '$7,800 - $8,400', representativePlayer: 'DeVonta Smith / Deebo Samuel', rationale: 'Primary mismatch receiver facing high blitz/motion vulnerability.' },
        { slot: 'WR2', targetTier: isDK ? '$5,600 - $6,200' : '$6,400 - $7,000', representativePlayer: 'Josh Downs / Khalil Shakir', rationale: 'PPR target funnels priced in the high-efficiency convexity sweet spot.' },
        { slot: 'WR3', targetTier: isDK ? '$4,800 - $5,400' : '$5,800 - $6,200', representativePlayer: 'Jayden Reed / Tank Dell', rationale: 'Pre-snap motion speed threats with 1-play touchdown upside.' },
        { slot: 'TE', targetTier: isDK ? '$4,200 - $5,000' : '$5,200 - $6,000', representativePlayer: 'Jake Ferguson / George Kittle', rationale: 'Safety blanket bailout targets avoiding the over-owned Kelce chalk.' },
        { slot: 'FLEX', targetTier: isDK ? '$4,800 - $5,600' : '$5,800 - $6,400', representativePlayer: 'Chase Brown', rationale: 'Volume surge following backup QB distribution.' },
        { slot: 'DST', targetTier: isDK ? '$2,600 - $3,000' : '$3,800 - $4,200', representativePlayer: 'Eagles D/ST / Lions D/ST', rationale: 'High pressure fronts facing backup QBs pinned inside their 20.' },
      ],
      leverageExploitThesis: 'Public field is forcing 2 high-priced WRs ($8.5k+) and punting RB2/FLEX to sub-$4k unproven backups with severe 0-floor risk. Convex topology favors locking in guaranteed touch volume at RB while surfing the 3.8 pts/$1k efficiency curve in the $5k-$6.5k WR bracket.',
    },
    tierEfficiencies: isDK
      ? [
          { tierName: 'Super-Elite ($8.5k+)', salaryRange: '$8,500 - $9,500', sampleCount: 6, avgProjectedPoints: 22.8, marginalPointsPer1k: 2.54, ceilingVolatilityIndex: 82, retailOwnershipDensity: 36.4, quantRecommendation: 'Convex Ceiling Sweet Spot' },
          { tierName: 'Upper-Mid ($7.0k - $8.4k)', salaryRange: '$7,000 - $8,400', sampleCount: 18, avgProjectedPoints: 17.6, marginalPointsPer1k: 2.32, ceilingVolatilityIndex: 68, retailOwnershipDensity: 28.5, quantRecommendation: 'Dead Zone (Fade)' },
          { tierName: 'Convex Sweet Spot ($5.5k - $6.9k)', salaryRange: '$5,500 - $6,900', sampleCount: 42, avgProjectedPoints: 15.8, marginalPointsPer1k: 3.52, ceilingVolatilityIndex: 94, retailOwnershipDensity: 19.2, quantRecommendation: 'High Efficiency Zone (Overweight)' },
          { tierName: 'Punt Tier ($4.0k - $5.4k)', salaryRange: '$4,000 - $5,400', sampleCount: 54, avgProjectedPoints: 11.2, marginalPointsPer1k: 2.45, ceilingVolatilityIndex: 58, retailOwnershipDensity: 12.5, quantRecommendation: 'Punt Value Only' },
          { tierName: 'Sub-$4k Bargain Floor', salaryRange: '$3,000 - $3,900', sampleCount: 38, avgProjectedPoints: 5.4, marginalPointsPer1k: 1.54, ceilingVolatilityIndex: 28, retailOwnershipDensity: 3.4, quantRecommendation: 'Dead Zone (Fade)' },
        ]
      : [
          { tierName: 'Super-Elite ($9.0k+)', salaryRange: '$9,000 - $10,500', sampleCount: 6, avgProjectedPoints: 23.5, marginalPointsPer1k: 2.48, ceilingVolatilityIndex: 84, retailOwnershipDensity: 38.0, quantRecommendation: 'Convex Ceiling Sweet Spot' },
          { tierName: 'Upper-Mid ($7.8k - $8.9k)', salaryRange: '$7,800 - $8,900', sampleCount: 22, avgProjectedPoints: 18.2, marginalPointsPer1k: 2.22, ceilingVolatilityIndex: 66, retailOwnershipDensity: 27.0, quantRecommendation: 'Dead Zone (Fade)' },
          { tierName: 'Convex Sweet Spot ($6.2k - $7.7k)', salaryRange: '$6,200 - $7,700', sampleCount: 48, avgProjectedPoints: 16.4, marginalPointsPer1k: 3.48, ceilingVolatilityIndex: 91, retailOwnershipDensity: 20.5, quantRecommendation: 'High Efficiency Zone (Overweight)' },
          { tierName: 'Value Tier ($5.0k - $6.1k)', salaryRange: '$5,000 - $6,100', sampleCount: 50, avgProjectedPoints: 11.8, marginalPointsPer1k: 2.15, ceilingVolatilityIndex: 52, retailOwnershipDensity: 11.0, quantRecommendation: 'Punt Value Only' },
          { tierName: 'Sub-$5k Minimums', salaryRange: '$4,000 - $4,900', sampleCount: 30, avgProjectedPoints: 4.8, marginalPointsPer1k: 1.08, ceilingVolatilityIndex: 22, retailOwnershipDensity: 3.5, quantRecommendation: 'Dead Zone (Fade)' },
        ],
    retailTraps: [
      {
        bracket: isDK ? '$7,200 - $7,800 WR Dead Zone' : '$8,000 - $8,600 WR Dead Zone',
        whyAvoid: 'Retail players default to recognizable secondary WR names here, but they produce only 2.3 pts/$1k with high game-script volatility.',
        pivotAlternative: 'Drop to the $5.8k-$6.4k slot machines (Downs, Shakir, Reed) and use saved salary to upgrade RB2 to an elite 20-touch bellcow.',
      },
      {
        bracket: isDK ? 'Sub-$3,800 Punt RBs' : 'Sub-$4,800 Punt RBs',
        whyAvoid: 'Chasing backup RBs with ambiguous committee shares yields a 38% bust rate (under 6 fantasy points).',
        pivotAlternative: 'Pay for true touch security at RB and take your variance swings on high-aDOT deep WRs.',
      },
    ],
  };

  return NextResponse.json(data);
}
