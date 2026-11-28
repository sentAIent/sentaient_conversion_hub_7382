import { NextResponse } from 'next/server';
import { getGameDayStore } from '@/lib/gameday/liveEventStore';

/**
 * Sunday Kickoff 90-Minute Inactive Feed & Touch Cascade Engine
 *
 * Reads live inactives from the shared GameDayStore and persists 1-click pivots.
 */

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = getGameDayStore();

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    slate: 'Week 11 Sunday Main Slate',
    kickoffCountdownSeconds: 2520,
    activeAlertsCount: store.alerts.length,
    alerts: store.alerts,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, alertId } = body;
    const store = getGameDayStore();

    if (action === 'pivot' && alertId) {
      const target = store.alerts.find((a) => a.id === alertId);
      if (!target) {
        return NextResponse.json({ error: 'Alert not found' }, { status: 404 });
      }
      target.pivoted = true;
      return NextResponse.json({
        success: true,
        alertId,
        beneficiary: target.cascadeImpact.beneficiary,
        pivoted: true,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
