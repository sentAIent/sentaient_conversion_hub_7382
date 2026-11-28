import { NextResponse } from 'next/server';

export interface AffectedSkillPlayer {
  id: string;
  name: string;
  position: 'WR' | 'RB' | 'TE';
  baselineTargetShare: number;
  projectedTargetShareWithBackup: number;
  adotChange: number; // e.g. -42.5%
  catchableBallRateChange: number; // e.g. -12.4%
  projectedPprChange: number; // e.g. +3.8 pts or -6.2 pts
  impactTier: 'Safety Blanket Upgrade' | 'PPR Floor Boost' | 'Neutral Anchor' | 'Severe Deep-Ball Casualty';
  rationale: string;
}

export interface BackupCascadeScenario {
  id: string;
  team: string;
  starterQb: string;
  backupQb: string;
  injuryStatus: 'CONFIRMED STARTING' | 'GTD / HIGH PROBABILITY' | 'PRACTICE PROTOCOL' | 'POTENTIAL BENCHING';
  playbookShrinkagePct: number; // e.g. 42% of playbook eliminated
  adotContractionPct: number; // e.g. -38.5%
  screenAndCheckdownSpike: number; // e.g. +34.0%
  blitzSackRateDelta: number; // e.g. +4.8%
  targetDistributionFlow: {
    runningBacks: { baseline: number; projected: number };
    tightEnds: { baseline: number; projected: number };
    slotReceivers: { baseline: number; projected: number };
    perimeterBoundaryWRs: { baseline: number; projected: number };
  };
  affectedPlayers: AffectedSkillPlayer[];
  fantasyTakeaway: string;
}

export interface BackupCascadeResponse {
  slateWeek: number;
  activeScenarios: BackupCascadeScenario[];
  historicalBenchmark: {
    avgAdotDropWithBackup: number;
    avgRbTargetSpike: number;
    avgWrDeepTargetPlummet: number;
    teRedZoneRetentionRate: number;
  };
}

export async function GET() {
  const data: BackupCascadeResponse = {
    slateWeek: 10,
    historicalBenchmark: {
      avgAdotDropWithBackup: -34.8,
      avgRbTargetSpike: +28.4,
      avgWrDeepTargetPlummet: -52.6,
      teRedZoneRetentionRate: 88.2,
    },
    activeScenarios: [
      {
        id: 'cin-browning',
        team: 'CIN',
        starterQb: 'Joe Burrow',
        backupQb: 'Jake Browning',
        injuryStatus: 'PRACTICE PROTOCOL',
        playbookShrinkagePct: 36.0,
        adotContractionPct: -29.4,
        screenAndCheckdownSpike: +31.5,
        blitzSackRateDelta: +3.2,
        targetDistributionFlow: {
          runningBacks: { baseline: 18.2, projected: 26.5 },
          tightEnds: { baseline: 14.0, projected: 21.0 },
          slotReceivers: { baseline: 22.4, projected: 24.5 },
          perimeterBoundaryWRs: { baseline: 45.4, projected: 28.0 },
        },
        affectedPlayers: [
          {
            id: 'cin-chase',
            name: "Ja'Marr Chase",
            position: 'WR',
            baselineTargetShare: 29.5,
            projectedTargetShareWithBackup: 28.0,
            adotChange: -32.0,
            catchableBallRateChange: -11.5,
            projectedPprChange: -3.8,
            impactTier: 'PPR Floor Boost',
            rationale: 'Browning feeds Chase manufactured quick screens, but 40+ yard downfield shot attempts drop from 3.2 to 0.9 per game.',
          },
          {
            id: 'cin-moss',
            name: 'Zack Moss / Chase Brown',
            position: 'RB',
            baselineTargetShare: 16.5,
            projectedTargetShareWithBackup: 25.8,
            adotChange: -8.0,
            catchableBallRateChange: +4.2,
            projectedPprChange: +4.6,
            impactTier: 'Safety Blanket Upgrade',
            rationale: 'Heavy target funnel on 2nd and 3rd down checkdowns; checkdown frequency jumps from 11% to 22% under pressure.',
          },
          {
            id: 'cin-gesicki',
            name: 'Mike Gesicki',
            position: 'TE',
            baselineTargetShare: 12.0,
            projectedTargetShareWithBackup: 19.5,
            adotChange: -18.5,
            catchableBallRateChange: +2.1,
            projectedPprChange: +3.2,
            impactTier: 'Safety Blanket Upgrade',
            rationale: 'Middle-of-field seam and crosser safety valve. Browning relies on big-bodied targets when collapsing.',
          },
          {
            id: 'cin-higgins',
            name: 'Tee Higgins',
            position: 'WR',
            baselineTargetShare: 23.0,
            projectedTargetShareWithBackup: 17.5,
            adotChange: -28.0,
            catchableBallRateChange: -16.4,
            projectedPprChange: -5.4,
            impactTier: 'Severe Deep-Ball Casualty',
            rationale: 'Isolated boundary 50/50 balls dry up dramatically; backup cannot routinely make anticipation throws to the far hash.',
          },
        ],
        fantasyTakeaway: 'Upgrade Chase Brown / Zack Moss in PPR and DFS cash games; downgrade perimeter field-stretching WRs.',
      },
      {
        id: 'ind-flacco',
        team: 'IND',
        starterQb: 'Anthony Richardson',
        backupQb: 'Joe Flacco',
        injuryStatus: 'CONFIRMED STARTING',
        playbookShrinkagePct: 18.0,
        adotContractionPct: -14.2,
        screenAndCheckdownSpike: +18.0,
        blitzSackRateDelta: -2.4,
        targetDistributionFlow: {
          runningBacks: { baseline: 14.5, projected: 19.8 },
          tightEnds: { baseline: 12.0, projected: 16.5 },
          slotReceivers: { baseline: 24.5, projected: 31.2 },
          perimeterBoundaryWRs: { baseline: 49.0, projected: 32.5 },
        },
        affectedPlayers: [
          {
            id: 'ind-downs',
            name: 'Josh Downs',
            position: 'WR',
            baselineTargetShare: 21.0,
            projectedTargetShareWithBackup: 31.5,
            adotChange: -12.0,
            catchableBallRateChange: +14.8,
            projectedPprChange: +6.5,
            impactTier: 'Safety Blanket Upgrade',
            rationale: 'Smash target machine: Flacco gets the ball out in 2.21 seconds directly into Downs intermediate slot pockets.',
          },
          {
            id: 'ind-pittman',
            name: 'Michael Pittman Jr.',
            position: 'WR',
            baselineTargetShare: 24.5,
            projectedTargetShareWithBackup: 25.2,
            adotChange: -15.0,
            catchableBallRateChange: +11.2,
            projectedPprChange: +2.8,
            impactTier: 'PPR Floor Boost',
            rationale: 'High completion rate floor; passes are far more catchable than Richardson high-variance rockets.',
          },
          {
            id: 'ind-taylor',
            name: 'Jonathan Taylor',
            position: 'RB',
            baselineTargetShare: 11.2,
            projectedTargetShareWithBackup: 17.4,
            adotChange: -5.0,
            catchableBallRateChange: +8.0,
            projectedPprChange: +3.4,
            impactTier: 'Safety Blanket Upgrade',
            rationale: 'Without Richardson designed QB power runs stealing red-zone touchdowns, Taylor commands 85%+ goal-line touches.',
          },
          {
            id: 'ind-pierce',
            name: 'Alec Pierce',
            position: 'WR',
            baselineTargetShare: 16.8,
            projectedTargetShareWithBackup: 10.2,
            adotChange: -22.5,
            catchableBallRateChange: -8.0,
            projectedPprChange: -4.8,
            impactTier: 'Severe Deep-Ball Casualty',
            rationale: 'Pierce 18.4 aDOT deep clear-out routes lose their primary bomb-throwing trigger man.',
          },
        ],
        fantasyTakeaway: 'Josh Downs becomes an automatic top-18 PPR start; Jonathan Taylor captures elite uncontested goal-line volume.',
      },
      {
        id: 'dal-rush',
        team: 'DAL',
        starterQb: 'Dak Prescott',
        backupQb: 'Cooper Rush',
        injuryStatus: 'CONFIRMED STARTING',
        playbookShrinkagePct: 44.0,
        adotContractionPct: -38.2,
        screenAndCheckdownSpike: +41.0,
        blitzSackRateDelta: +5.1,
        targetDistributionFlow: {
          runningBacks: { baseline: 15.0, projected: 24.2 },
          tightEnds: { baseline: 21.0, projected: 28.5 },
          slotReceivers: { baseline: 26.0, projected: 27.5 },
          perimeterBoundaryWRs: { baseline: 38.0, projected: 19.8 },
        },
        affectedPlayers: [
          {
            id: 'dal-ferguson',
            name: 'Jake Ferguson',
            position: 'TE',
            baselineTargetShare: 18.5,
            projectedTargetShareWithBackup: 28.0,
            adotChange: -24.0,
            catchableBallRateChange: +6.2,
            projectedPprChange: +4.2,
            impactTier: 'Safety Blanket Upgrade',
            rationale: 'Direct safety blanket valve: Rush historical 1st read when pressure mounts is the tight end delay-leak.',
          },
          {
            id: 'dal-lamb',
            name: 'CeeDee Lamb',
            position: 'WR',
            baselineTargetShare: 31.0,
            projectedTargetShareWithBackup: 27.5,
            adotChange: -31.5,
            catchableBallRateChange: -12.0,
            projectedPprChange: -3.5,
            impactTier: 'PPR Floor Boost',
            rationale: 'Volume remains respectable via slot screens and slants, but ceiling is capped due to nonexistent boundary deep balls.',
          },
          {
            id: 'dal-tolbert',
            name: 'Jalen Tolbert',
            position: 'WR',
            baselineTargetShare: 15.2,
            projectedTargetShareWithBackup: 8.5,
            adotChange: -41.0,
            catchableBallRateChange: -22.0,
            projectedPprChange: -5.8,
            impactTier: 'Severe Deep-Ball Casualty',
            rationale: 'Perimeter WR2 becomes virtually unplayable as offense compresses within 7 yards of line of scrimmage.',
          },
          {
            id: 'dal-dowdle',
            name: 'Rico Dowdle',
            position: 'RB',
            baselineTargetShare: 12.0,
            projectedTargetShareWithBackup: 19.2,
            adotChange: -10.0,
            catchableBallRateChange: +5.5,
            projectedPprChange: +2.9,
            impactTier: 'Safety Blanket Upgrade',
            rationale: 'Checkdown funnel elevates floor in PPR leagues; expect 4-6 designed dump-offs.',
          },
        ],
        fantasyTakeaway: 'Lock Jake Ferguson into TE1 lineups; treat CeeDee Lamb as a volume-driven WR2 with suppressed touchdown variance.',
      },
      {
        id: 'no-haener',
        team: 'NO',
        starterQb: 'Derek Carr',
        backupQb: 'Jake Haener / Spencer Rattler',
        injuryStatus: 'GTD / HIGH PROBABILITY',
        playbookShrinkagePct: 38.5,
        adotContractionPct: -33.0,
        screenAndCheckdownSpike: +36.0,
        blitzSackRateDelta: +6.4,
        targetDistributionFlow: {
          runningBacks: { baseline: 24.0, projected: 35.0 },
          tightEnds: { baseline: 16.0, projected: 19.5 },
          slotReceivers: { baseline: 21.0, projected: 22.0 },
          perimeterBoundaryWRs: { baseline: 39.0, projected: 23.5 },
        },
        affectedPlayers: [
          {
            id: 'no-kamara',
            name: 'Alvin Kamara',
            position: 'RB',
            baselineTargetShare: 22.5,
            projectedTargetShareWithBackup: 33.2,
            adotChange: -6.0,
            catchableBallRateChange: +7.0,
            projectedPprChange: +5.8,
            impactTier: 'Safety Blanket Upgrade',
            rationale: 'Offensive engine revolves entirely around Kamara in the flat; target share approaches historic 35% peak levels.',
          },
          {
            id: 'no-olave',
            name: 'Chris Olave',
            position: 'WR',
            baselineTargetShare: 27.0,
            projectedTargetShareWithBackup: 20.5,
            adotChange: -36.0,
            catchableBallRateChange: -18.2,
            projectedPprChange: -5.1,
            impactTier: 'Severe Deep-Ball Casualty',
            rationale: 'Elite separation wasted if backup cannot stand in against edge pressure to execute 7-step drops.',
          },
        ],
        fantasyTakeaway: 'Alvin Kamara is the premier PPR cheat code; bench secondary perimeter wideouts.',
      },
    ],
  };

  return NextResponse.json(data);
}
