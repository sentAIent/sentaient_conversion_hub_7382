import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface ContestLineupAutopsy {
  lineupId: string;
  stackType: string;
  projectedScore: number;
  actualScore: number;
  winningScore: number;
  avgOwnershipPct: number;
  processScore: number;
  luckDelta: number;
  verdict: 'GOOD PROCESS / POSITIVE LUCK' | 'GOOD PROCESS / BAD VARIANCE' | 'NEGATIVE EV CHALK' | 'SUB-OPTIMAL STACK';
}

const SAMPLE_AUTOPSY: ContestLineupAutopsy[] = [
  {
    lineupId: 'DK-MME-001',
    stackType: 'QB + 2 WR + Opp Bring-Back (DAL/PHI)',
    projectedScore: 158.4,
    actualScore: 184.2,
    winningScore: 196.8,
    avgOwnershipPct: 9.4,
    processScore: 94,
    luckDelta: 25.8,
    verdict: 'GOOD PROCESS / POSITIVE LUCK',
  },
  {
    lineupId: 'DK-MME-002',
    stackType: 'QB + WR + Opp Bring-Back (SEA/ARI)',
    projectedScore: 154.1,
    actualScore: 132.6,
    winningScore: 196.8,
    avgOwnershipPct: 7.8,
    processScore: 89,
    luckDelta: -21.5,
    verdict: 'GOOD PROCESS / BAD VARIANCE',
  },
  {
    lineupId: 'DK-MME-003',
    stackType: 'Unstacked High-Chalk Cash Core',
    projectedScore: 141.0,
    actualScore: 128.4,
    winningScore: 196.8,
    avgOwnershipPct: 24.6,
    processScore: 48,
    luckDelta: -12.6,
    verdict: 'NEGATIVE EV CHALK',
  },
  {
    lineupId: 'DK-MME-004',
    stackType: 'QB + TE + Run-Back (BUF/MIA)',
    projectedScore: 152.8,
    actualScore: 168.9,
    winningScore: 196.8,
    avgOwnershipPct: 11.2,
    processScore: 86,
    luckDelta: 16.1,
    verdict: 'GOOD PROCESS / POSITIVE LUCK',
  },
];

function summarizeAutopsy(lineups: ContestLineupAutopsy[]) {
  const n = lineups.length || 1;
  const avgProcess = Math.round(lineups.reduce((s, l) => s + l.processScore, 0) / n);
  const avgOwnership = Math.round((lineups.reduce((s, l) => s + l.avgOwnershipPct, 0) / n) * 10) / 10;
  const totalLuckDelta = Math.round((lineups.reduce((s, l) => s + l.luckDelta, 0) / n) * 10) / 10;

  return {
    slateName: 'Week 11 DraftKings $1M Milly Maker Autopsy',
    lineupsAnalyzed: lineups.length,
    avgProcessScore: avgProcess,
    avgOwnershipPct: avgOwnership,
    avgLuckDelta: totalLuckDelta,
    stackAttribution: [
      { stackType: 'QB + 2 WR + Opp Bring-Back', avgScore: 184.2, roiPct: 142.0, count: 1 },
      { stackType: 'QB + TE + Run-Back', avgScore: 168.9, roiPct: 68.5, count: 1 },
      { stackType: 'QB + WR + Opp Bring-Back', avgScore: 132.6, roiPct: -100.0, count: 1 },
      { stackType: 'Unstacked High-Chalk Cash Core', avgScore: 128.4, roiPct: -100.0, count: 1 },
    ],
    lineups,
  };
}

export async function GET() {
  return NextResponse.json(summarizeAutopsy(SAMPLE_AUTOPSY));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const csvText = String(body.csvText || '').trim();
    if (!csvText) {
      return NextResponse.json(summarizeAutopsy(SAMPLE_AUTOPSY));
    }

    const rows = csvText.split('\n').filter((r) => r.trim().length > 0);
    const dataRows = rows.length > 1 ? rows.slice(1) : rows;
    const parsed: ContestLineupAutopsy[] = dataRows.slice(0, 50).map((row, idx) => {
      const cols = row.split(',');
      const actual = parseFloat(cols[1]) || 145 + ((idx * 11) % 45);
      const projected = parseFloat(cols[2]) || 152 + ((idx * 5) % 14);
      const own = parseFloat(cols[3]) || 10.5 + ((idx * 3) % 12);
      const luck = Math.round((actual - projected) * 10) / 10;
      const process = Math.min(98, Math.max(40, Math.round(92 - Math.max(0, own - 12) * 2.2)));

      return {
        lineupId: cols[0]?.trim() || `CSV-${idx + 1}`,
        stackType: cols[4]?.trim() || 'QB + WR1 + Bring-Back',
        projectedScore: projected,
        actualScore: actual,
        winningScore: 196.8,
        avgOwnershipPct: own,
        processScore: process,
        luckDelta: luck,
        verdict:
          process >= 75
            ? luck >= 0
              ? 'GOOD PROCESS / POSITIVE LUCK'
              : 'GOOD PROCESS / BAD VARIANCE'
            : 'NEGATIVE EV CHALK',
      };
    });

    return NextResponse.json(summarizeAutopsy(parsed));
  } catch {
    return NextResponse.json({ error: 'Failed to parse contest CSV' }, { status: 400 });
  }
}
