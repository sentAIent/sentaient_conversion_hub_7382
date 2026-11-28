import { NextResponse } from 'next/server';
import { getGameDayStore } from '@/lib/gameday/liveEventStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = getGameDayStore();
  const topInactive = store.alerts[0];
  const steam = store.latestSteam;
  const game = store.gameState;

  const chapters = [
    {
      id: 'ch-1',
      timestamp: '00:00',
      title: '90-Minute Kickoff Inactives Cascade',
      urgency: 'HIGH',
      actionLabel: 'Open Inactive War Room',
      actionHref: '/inactive-war-room',
      script: topInactive
        ? `Breaking inactive alert: ${topInactive.name} (${topInactive.team} ${topInactive.position}) is ${topInactive.status} with ${topInactive.injury}. Our cascade model routes ${topInactive.cascadeImpact.snapShareDelta} snap share to ${topInactive.cascadeImpact.beneficiary}, projecting ${topInactive.cascadeImpact.newProjectedPoints} fantasy points (${topInactive.cascadeImpact.projectedPointsDelta}). Execute your 1-click pivot immediately.`
        : 'All primary synced starters are currently active ahead of the 1:00 PM EST kickoff lock.',
    },
    {
      id: 'ch-2',
      timestamp: '00:28',
      title: 'Sharp Money & RLM Market Alert',
      urgency: 'MEDIUM',
      actionLabel: 'Open Live Odds Terminal',
      actionHref: '/live-odds-terminal',
      script: `Market velocity update: ${steam.player} ${steam.market} just triggered a Reverse Line Movement alert at ${steam.steamVelocityMph} mph. Devigged fair value sits at ${steam.deviggedFairOdds}, giving you a +${steam.sharpEdgePct}% edge. Suggested Quarter-Kelly allocation is ${steam.kellyFractionPct}% of bankroll.`,
    },
    {
      id: 'ch-3',
      timestamp: '00:54',
      title: 'Live Game Pace & DFS Stack Leverage',
      urgency: 'INFO',
      actionLabel: 'Open 1-Click DFS Dispatcher',
      actionHref: '/integrations',
      script: `In ${game.matchup}, live drive expectancy is +${game.driveExpectancyPoints} points in Quarter ${game.quarter} with ${game.timeRemaining} remaining. Keep your correlated QB plus WR1 DraftKings and Underdog slips locked in before slate lock.`,
    },
  ];

  const fullTranscript = chapters.map((c) => `${c.title}. ${c.script}`).join(' ');

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    slate: 'Week 11 Sunday 11:35 AM Executive Brief',
    estimatedDurationSec: 78,
    chapters,
    fullTranscript,
  });
}
