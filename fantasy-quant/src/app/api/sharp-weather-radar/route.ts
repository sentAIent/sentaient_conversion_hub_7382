import { NextResponse } from 'next/server';
import { getGameDayStore } from '@/lib/gameday/liveEventStore';

export const dynamic = 'force-dynamic';

export interface SharpWeatherAlert {
  id: string;
  matchup: string;
  kickoff: string;
  publicTicketPct: number;
  sharpMoneyPct: number;
  openingLine: string;
  currentLine: string;
  isReverseLineMovement: boolean;
  weather: {
    tempF: number;
    windMph: number;
    crosswindMph: number;
    isDome: boolean;
    impactNote: string;
  };
  injuryHeadline: string;
  quantEdgeVerdict: string;
}

export async function GET() {
  const store = getGameDayStore();
  const topInactive = store.alerts[0];

  const feed: SharpWeatherAlert[] = [
    {
      id: 'swr-1',
      matchup: 'Pittsburgh Steelers @ Cleveland Browns',
      kickoff: '1:00 PM EST',
      publicTicketPct: 74, // 74% public on Over
      sharpMoneyPct: 81, // 81% money on Under
      openingLine: 'Total 42.5',
      currentLine: 'Total 37.5',
      isReverseLineMovement: true,
      weather: {
        tempF: 34,
        windMph: 22.4,
        crosswindMph: 19.8,
        isDome: false,
        impactNote: 'Severe 19.8 mph crosswind off Lake Erie; deep passes >20 air yds lose 41% accuracy.',
      },
      injuryHeadline: 'CLE starting LT Questionable (Ankle) — elevates edge pressure rate +9.4%.',
      quantEdgeVerdict: 'SMASH UNDER 38.0 (-110) · Sharp RLM + Severe Crosswind Synergy (+8.1% EV)',
    },
    {
      id: 'swr-2',
      matchup: 'Dallas Cowboys @ Washington Commanders',
      kickoff: '1:00 PM EST',
      publicTicketPct: 31, // Only 31% tickets on Pickens Over
      sharpMoneyPct: 78, // 78% institutional money on Pickens Over
      openingLine: 'George Pickens Rec Yds 68.5',
      currentLine: 'George Pickens Rec Yds 72.5 (-128 Fair)',
      isReverseLineMovement: true,
      weather: {
        tempF: 56,
        windMph: 8.2,
        crosswindMph: 5.4,
        isDome: false,
        impactNote: 'Mild autumn air (56°F, 5.4 mph crosswind); clean boundary go-ball flight.',
      },
      injuryHeadline: 'WAS CB1 Limited (Hamstring) — Cover 1 boundary shadow vulnerable.',
      quantEdgeVerdict: 'GEORGE PICKENS OVER 71.5 REC YDS · Sharp Steam + CB Matchup (+6.4% EV)',
    },
    {
      id: 'swr-3',
      matchup: 'Seattle Seahawks @ Arizona Cardinals',
      kickoff: '4:05 PM EST',
      publicTicketPct: 68,
      sharpMoneyPct: 72,
      openingLine: 'SEA -1.5 / Total 47.5',
      currentLine: 'SEA -2.5 / Total 49.5',
      isReverseLineMovement: false,
      weather: {
        tempF: 72,
        windMph: 0.0,
        crosswindMph: 0.0,
        isDome: true,
        impactNote: 'State Farm Stadium retractable roof CLOSED (72°F, 0 mph wind). Fast track.',
      },
      injuryHeadline: topInactive
        ? `${topInactive.name} (${topInactive.team}) ${topInactive.status} — ${topInactive.cascadeImpact.beneficiary} absorbs volume.`
        : 'All SEA/ARI primary skill starters active.',
      quantEdgeVerdict: 'SAM DARNOLD + JSN DOME STACK · Zero Aerodynamic Drag (+5.8% EV)',
    },
  ];

  return NextResponse.json({
    updatedAt: new Date().toISOString(),
    alertsCount: feed.length,
    feed,
  });
}
