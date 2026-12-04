import { NextResponse } from 'next/server';
import { getGameDayStore } from '@/lib/gameday/liveEventStore';
import { requireAdminSession } from '@/lib/security/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const store = getGameDayStore();
  return NextResponse.json({ logs: store.eventLogs });
}

export async function POST(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const { eventType } = body;
    const store = getGameDayStore();
    const time = new Date().toLocaleTimeString();

    if (eventType === 'INACTIVES') {
      const existing = store.alerts.find((a) => a.id === 'ina-sim-1');
      if (!existing) {
        store.alerts.unshift({
          id: 'ina-sim-1',
          name: 'Kenneth Walker III',
          position: 'RB',
          team: 'SEA',
          gameTime: '1:00 PM EST (Breaking Inactive)',
          status: 'OUT',
          injury: 'Oblique Tightness (Warmup Scratch)',
          pivoted: false,
          cascadeImpact: {
            beneficiary: 'Zach Charbonnet',
            beneficiaryPos: 'RB',
            targetShareDelta: '+10.8%',
            snapShareDelta: '+54.0%',
            projectedPointsDelta: '+10.4 pts',
            newProjectedPoints: 16.9,
            recommendedAction: 'Immediate RB1 volume pivot in SEA @ ARI; smash Charbonnet Over 64.5 Rush Yds.',
          },
        });
      }
      const logEntry = {
        id: `sim-${Date.now()}`,
        time,
        title: 'Kenneth Walker III Scratched OUT (Simulated Cascade)',
        category: 'INACTIVES' as const,
        details: 'Live /api/inactives feed updated: Zach Charbonnet elevated (+54% snap share, +10.4 pts).',
      };
      store.eventLogs.unshift(logEntry);
      return NextResponse.json({ success: true, log: logEntry, logs: store.eventLogs });
    }

    if (eventType === 'ODDS_STEAM') {
      store.latestSteam = {
        id: `stm-${Date.now()}`,
        player: 'George Pickens (DAL)',
        market: 'Receiving Yards Over 72.5',
        consensusOdds: -108,
        deviggedFairOdds: -135,
        sharpEdgePct: 7.2,
        steamVelocityMph: 9.8,
        isRLM: true,
        kellyFractionPct: 2.8,
      };
      const logEntry = {
        id: `sim-${Date.now()}`,
        time,
        title: 'Institutional Sharp Steam Dispatched on George Pickens',
        category: 'ODDS_STEAM' as const,
        details: 'Live SSE /api/ws/live-feed updated: Fair odds shifted to -135 (+7.2% EV, RLM active).',
      };
      store.eventLogs.unshift(logEntry);
      return NextResponse.json({ success: true, log: logEntry, logs: store.eventLogs });
    }

    if (eventType === 'GAME_PACE') {
      store.gameState = {
        ...store.gameState,
        quarter: 4,
        timeRemaining: '01:54',
        downAndDistance: '1st & 10',
        fieldPosition: 'ARI 18',
        score: { sea: 27, ari: 24 },
        winProbability: { sea: 0.864, ari: 0.136 },
        driveExpectancyPoints: 5.42,
      };
      const logEntry = {
        id: `sim-${Date.now()}`,
        time,
        title: '4th Quarter 2-Minute Drill State Activated (SEA @ ARI)',
        category: 'GAME_PACE' as const,
        details: 'Live game state updated: Q4 01:54 at ARI 18, SEA win prob 86.4%, Drive Expectancy +5.42 pts.',
      };
      store.eventLogs.unshift(logEntry);
      return NextResponse.json({ success: true, log: logEntry, logs: store.eventLogs });
    }

    if (eventType === 'MLOPS_DRIFT') {
      const logEntry = {
        id: `sim-${Date.now()}`,
        time,
        title: 'Population Stability Index (PSI = 0.284) Drift Triggered',
        category: 'MLOPS_DRIFT' as const,
        details: 'Automated Bayesian shrinkage retraining executed via /api/mlops/auto-retrain.',
      };
      store.eventLogs.unshift(logEntry);
      return NextResponse.json({ success: true, log: logEntry, logs: store.eventLogs });
    }

    return NextResponse.json({ error: 'Unknown eventType' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Failed to dispatch simulated event' }, { status: 400 });
  }
}
