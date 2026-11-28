import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface FieldZoneMetric {
  zoneId: string;
  depth: 'Short (0-9)' | 'Intermediate (10-19)' | 'Deep (20+)';
  lane: 'Left' | 'Middle' | 'Right';
  targetSharePct: number;
  epaPerTarget: number;
  defensiveCoverageLeakPct: number;
}

interface ReceiverShellProfile {
  playerId: string;
  name: string;
  team: string;
  opponent: string;
  primaryCoverageFaced: 'Cover 1 Man' | 'Cover 2 Zone' | 'Cover 3' | 'Quarters';
  zones: FieldZoneMetric[];
  tacticalSummary: string;
}

const PROFILES: Record<string, ReceiverShellProfile> = {
  pickens: {
    playerId: 'pickens',
    name: 'George Pickens',
    team: 'DAL',
    opponent: 'WAS',
    primaryCoverageFaced: 'Cover 1 Man',
    tacticalSummary: 'Pickens commands a massive 38% deep boundary target share vs Cover 1 single-high man, generating +0.64 EPA/target on vertical go/back-shoulder routes.',
    zones: [
      { zoneId: 'dl', depth: 'Deep (20+)', lane: 'Left', targetSharePct: 24.5, epaPerTarget: 0.64, defensiveCoverageLeakPct: 31.2 },
      { zoneId: 'dm', depth: 'Deep (20+)', lane: 'Middle', targetSharePct: 8.2, epaPerTarget: 0.42, defensiveCoverageLeakPct: 14.0 },
      { zoneId: 'dr', depth: 'Deep (20+)', lane: 'Right', targetSharePct: 14.1, epaPerTarget: 0.51, defensiveCoverageLeakPct: 22.4 },
      { zoneId: 'il', depth: 'Intermediate (10-19)', lane: 'Left', targetSharePct: 18.4, epaPerTarget: 0.38, defensiveCoverageLeakPct: 24.5 },
      { zoneId: 'im', depth: 'Intermediate (10-19)', lane: 'Middle', targetSharePct: 9.0, epaPerTarget: 0.29, defensiveCoverageLeakPct: 16.2 },
      { zoneId: 'ir', depth: 'Intermediate (10-19)', lane: 'Right', targetSharePct: 11.2, epaPerTarget: 0.33, defensiveCoverageLeakPct: 18.8 },
      { zoneId: 'sl', depth: 'Short (0-9)', lane: 'Left', targetSharePct: 6.4, epaPerTarget: 0.14, defensiveCoverageLeakPct: 9.5 },
      { zoneId: 'sm', depth: 'Short (0-9)', lane: 'Middle', targetSharePct: 4.1, epaPerTarget: 0.12, defensiveCoverageLeakPct: 8.0 },
      { zoneId: 'sr', depth: 'Short (0-9)', lane: 'Right', targetSharePct: 4.1, epaPerTarget: 0.11, defensiveCoverageLeakPct: 7.4 },
    ],
  },
  jsn: {
    playerId: 'jsn',
    name: 'Jaxon Smith-Njigba',
    team: 'SEA',
    opponent: 'ARI',
    primaryCoverageFaced: 'Cover 2 Zone',
    tacticalSummary: 'Against Arizona two-high Cover 2 shells, JSN destroys the intermediate middle void (26.2% target share) on option routes and deep digs from Sam Darnold.',
    zones: [
      { zoneId: 'dl', depth: 'Deep (20+)', lane: 'Left', targetSharePct: 6.0, epaPerTarget: 0.31, defensiveCoverageLeakPct: 12.1 },
      { zoneId: 'dm', depth: 'Deep (20+)', lane: 'Middle', targetSharePct: 11.4, epaPerTarget: 0.58, defensiveCoverageLeakPct: 28.4 },
      { zoneId: 'dr', depth: 'Deep (20+)', lane: 'Right', targetSharePct: 5.8, epaPerTarget: 0.27, defensiveCoverageLeakPct: 11.0 },
      { zoneId: 'il', depth: 'Intermediate (10-19)', lane: 'Left', targetSharePct: 12.5, epaPerTarget: 0.35, defensiveCoverageLeakPct: 18.0 },
      { zoneId: 'im', depth: 'Intermediate (10-19)', lane: 'Middle', targetSharePct: 26.2, epaPerTarget: 0.54, defensiveCoverageLeakPct: 33.8 },
      { zoneId: 'ir', depth: 'Intermediate (10-19)', lane: 'Right', targetSharePct: 13.1, epaPerTarget: 0.37, defensiveCoverageLeakPct: 19.2 },
      { zoneId: 'sl', depth: 'Short (0-9)', lane: 'Left', targetSharePct: 8.5, epaPerTarget: 0.21, defensiveCoverageLeakPct: 14.0 },
      { zoneId: 'sm', depth: 'Short (0-9)', lane: 'Middle', targetSharePct: 10.2, epaPerTarget: 0.25, defensiveCoverageLeakPct: 17.5 },
      { zoneId: 'sr', depth: 'Short (0-9)', lane: 'Right', targetSharePct: 6.3, epaPerTarget: 0.19, defensiveCoverageLeakPct: 12.8 },
    ],
  },
  stbrown: {
    playerId: 'stbrown',
    name: 'Amon-Ra St. Brown',
    team: 'DET',
    opponent: 'HOU',
    primaryCoverageFaced: 'Cover 3',
    tacticalSummary: 'St. Brown dominates short-to-intermediate hook/curl zones against Cover 3, converting 78% of slot targets into positive EPA.',
    zones: [
      { zoneId: 'dl', depth: 'Deep (20+)', lane: 'Left', targetSharePct: 5.2, epaPerTarget: 0.28, defensiveCoverageLeakPct: 11.0 },
      { zoneId: 'dm', depth: 'Deep (20+)', lane: 'Middle', targetSharePct: 9.8, epaPerTarget: 0.49, defensiveCoverageLeakPct: 21.0 },
      { zoneId: 'dr', depth: 'Deep (20+)', lane: 'Right', targetSharePct: 5.0, epaPerTarget: 0.26, defensiveCoverageLeakPct: 10.5 },
      { zoneId: 'il', depth: 'Intermediate (10-19)', lane: 'Left', targetSharePct: 14.0, epaPerTarget: 0.41, defensiveCoverageLeakPct: 22.0 },
      { zoneId: 'im', depth: 'Intermediate (10-19)', lane: 'Middle', targetSharePct: 23.4, epaPerTarget: 0.56, defensiveCoverageLeakPct: 30.2 },
      { zoneId: 'ir', depth: 'Intermediate (10-19)', lane: 'Right', targetSharePct: 13.6, epaPerTarget: 0.39, defensiveCoverageLeakPct: 21.4 },
      { zoneId: 'sl', depth: 'Short (0-9)', lane: 'Left', targetSharePct: 9.2, epaPerTarget: 0.24, defensiveCoverageLeakPct: 16.0 },
      { zoneId: 'sm', depth: 'Short (0-9)', lane: 'Middle', targetSharePct: 11.8, epaPerTarget: 0.31, defensiveCoverageLeakPct: 19.5 },
      { zoneId: 'sr', depth: 'Short (0-9)', lane: 'Right', targetSharePct: 8.0, epaPerTarget: 0.22, defensiveCoverageLeakPct: 15.1 },
    ],
  },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const player = (searchParams.get('player') || 'pickens').toLowerCase();
  const selected = PROFILES[player] || PROFILES.pickens;

  return NextResponse.json({
    availablePlayers: Object.values(PROFILES).map((p) => ({ id: p.playerId, name: p.name, team: p.team })),
    profile: selected,
  });
}
