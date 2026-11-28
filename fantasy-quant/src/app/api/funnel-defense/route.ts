import { NextResponse } from 'next/server';

export interface DefenseFunnel {
  id: string;
  defenseTeam: string;
  defensiveCoordinator: string;
  opponentTeam: string;
  funnelType: 'EXTREME PASS FUNNEL' | 'RUN FUNNEL' | 'SLOT/INTERMEDIATE FUNNEL' | 'BALANCED SHELL';
  runDefenseEPA: number; // e.g. -0.14 (elite run stuffing)
  passDefenseEPA: number; // e.g. +0.18 (leaky secondary)
  funnelRatioScore: number; // e.g. +84 Pass Funnel Score (0-100)
  
  archetypeMatchupGrades: {
    archetype: 'Boundary X-Receiver' | 'Slot Receiver' | 'Field-Stretching Deep Threat' | 'Satellite Pass-Catching RB';
    matchupGrade: 'SMASH UPGRADE (A+)' | 'FAVORABLE (B+)' | 'NEUTRAL (C)' | 'FADE / LOCKDOWN (F)';
    projectedTargetMultiplier: string; // e.g. "+24% Target Projection"
    targetPlayer: string;
  }[];

  schemeExploitNote: string;
}

const FUNNEL_DATA: DefenseFunnel[] = [
  {
    id: 'funnel-1',
    defenseTeam: 'DET',
    defensiveCoordinator: 'Aaron Glenn',
    opponentTeam: 'HOU',
    funnelType: 'EXTREME PASS FUNNEL',
    runDefenseEPA: -0.16,
    passDefenseEPA: +0.12,
    funnelRatioScore: 88,
    archetypeMatchupGrades: [
      {
        archetype: 'Boundary X-Receiver',
        matchupGrade: 'SMASH UPGRADE (A+)',
        projectedTargetMultiplier: '+26% Target Share',
        targetPlayer: 'Nico Collins (Heavy perimeter targets vs single-man coverage)'
      },
      {
        archetype: 'Slot Receiver',
        matchupGrade: 'FAVORABLE (B+)',
        projectedTargetMultiplier: '+15% Target Share',
        targetPlayer: 'Tank Dell (Inside crossing routes)'
      },
      {
        archetype: 'Satellite Pass-Catching RB',
        matchupGrade: 'NEUTRAL (C)',
        projectedTargetMultiplier: 'Baseline Target Share',
        targetPlayer: 'Joe Mixon (Lions interior run defense is a brick wall; pass volume required)'
      }
    ],
    schemeExploitNote: 'Lions front seven allows just 3.3 YPC (top 3 in NFL), forcing opposing offenses to abandon the run. Opponents average 41.2 pass attempts per game against Detroit.'
  },
  {
    id: 'funnel-2',
    defenseTeam: 'ARI',
    defensiveCoordinator: 'Nick Rallis',
    opponentTeam: 'SEA',
    funnelType: 'SLOT/INTERMEDIATE FUNNEL',
    runDefenseEPA: +0.06,
    passDefenseEPA: +0.10,
    funnelRatioScore: 74,
    archetypeMatchupGrades: [
      {
        archetype: 'Slot Receiver',
        matchupGrade: 'SMASH UPGRADE (A+)',
        projectedTargetMultiplier: '+32% Target Volume',
        targetPlayer: 'Jaxon Smith-Njigba & AJ Barner (Seahawks primary middle-of-field targets)'
      },
      {
        archetype: 'Field-Stretching Deep Threat',
        matchupGrade: 'NEUTRAL (C)',
        projectedTargetMultiplier: '-8% Deep Target Rate',
        targetPlayer: 'Tory Horton / DK Metcalf'
      }
    ],
    schemeExploitNote: 'Cardinals deploy heavy Cover-3 zone with soft underneath cushions. Seam and slot crossers receive high target density from Sam Darnold.'
  },
  {
    id: 'funnel-3',
    defenseTeam: 'CLE',
    defensiveCoordinator: 'Jim Schwartz',
    opponentTeam: 'PIT',
    funnelType: 'RUN FUNNEL',
    runDefenseEPA: +0.04,
    passDefenseEPA: -0.18,
    funnelRatioScore: 22,
    archetypeMatchupGrades: [
      {
        archetype: 'Boundary X-Receiver',
        matchupGrade: 'FADE / LOCKDOWN (F)',
        projectedTargetMultiplier: '-28% Deep Target Efficiency',
        targetPlayer: 'Roman Wilson / Mike Williams (Stymied by Denzel Ward & Martin Emerson Jr.)'
      },
      {
        archetype: 'Satellite Pass-Catching RB',
        matchupGrade: 'SMASH UPGRADE (A+)',
        projectedTargetMultiplier: '+35% Screen/Checkdown Share',
        targetPlayer: 'Jaylen Warren & Pat Freiermuth (Safety valves vs aggressive blitz pressure)'
      }
    ],
    schemeExploitNote: 'Schwartz aggressive wide-9 front creates elite pressure while cornerbacks lock down boundary receivers. Rushing volume and RB checkdowns are the only viable attack angle.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Defensive Funnel & Archetype Exploit Matrix v3.2',
    funnels: FUNNEL_DATA
  });
}
