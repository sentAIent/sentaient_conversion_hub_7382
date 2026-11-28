import { NextResponse } from 'next/server';

export interface EVPropItem {
  id: string;
  player: string;
  team: string;
  market: string;
  sportsbookLine: number;
  modelProjectedLine: number;
  edgePct: number; // e.g. +18.4%
  recommendedPick: 'OVER' | 'UNDER';
  confidenceScore: number; // 0 - 100
  kellyFraction: string; // e.g. "2.4% Bankroll"
  vegasDriftNote: string;
}

const EV_PROPS: EVPropItem[] = [
  {
    id: 'ev-1',
    player: 'AJ Barner',
    team: 'SEA',
    market: 'Receiving Yards',
    sportsbookLine: 24.5,
    modelProjectedLine: 38.2,
    edgePct: 22.4,
    recommendedPick: 'OVER',
    confidenceScore: 89,
    kellyFraction: '3.1% Bankroll',
    vegasDriftNote: 'Vegas lines have not adjusted to Barner running the 2nd most routes on the Seahawks (77.1%) and drawing 5 targets on MNF.'
  },
  {
    id: 'ev-2',
    player: 'Noah Fant',
    team: 'NO',
    market: 'Receiving Yards',
    sportsbookLine: 28.5,
    modelProjectedLine: 16.4,
    edgePct: 19.8,
    recommendedPick: 'UNDER',
    confidenceScore: 84,
    kellyFraction: '2.8% Bankroll',
    vegasDriftNote: 'Book is inflating line based on 3 early touchdowns; route share has collapsed to 39.4% behind Juwan Johnson.'
  },
  {
    id: 'ev-3',
    player: 'Sam Darnold',
    team: 'SEA',
    market: 'Passing Completions',
    sportsbookLine: 19.5,
    modelProjectedLine: 24.1,
    edgePct: 17.5,
    recommendedPick: 'OVER',
    confidenceScore: 86,
    kellyFraction: '2.5% Bankroll',
    vegasDriftNote: 'Arizona blitz rate (38%) triggers quick-release checkdown script; pass completions surge under heavy pressure.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    totalScannedMarkets: 240,
    positiveEVFound: EV_PROPS.length,
    props: EV_PROPS
  });
}
