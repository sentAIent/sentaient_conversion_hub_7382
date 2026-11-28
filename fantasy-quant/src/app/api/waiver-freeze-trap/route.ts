import { NextResponse } from 'next/server';

export interface WaiverLockRuleStrategy {
  waiverLockPeriodHours: 24 | 48 | 72;
  waiverRuleDescription: string;
  exactDropDeadlineForSundayLock: string;
  clearingTimeTimestamp: string;
  sundayKickoffLockStatus: '100% UNPLAYABLE FOR RIVALS (CLEARS AFTER KICKOFF)';
  strategicAdvantage: string;
}

export interface FAABBluffCandidate {
  id: string;
  playerName: string;
  team: string;
  position: string;
  rivalManagerTarget: string;
  rivalRemainingFaab: number;
  bluffSuggestedBid: number; // e.g. $1-$3 public chatter bid
  projectedRivalPanicOverbid: string; // "$24 - $30 burned"
  strategicObjective: string;
}

const WAIVER_RULES: WaiverLockRuleStrategy[] = [
  {
    waiverLockPeriodHours: 24,
    waiverRuleDescription: '1-Day (24-Hour) Fast Waiver Rule',
    exactDropDeadlineForSundayLock: 'Saturday by 12:59 PM EST',
    clearingTimeTimestamp: 'Sunday 1:00 PM EST (Kickoff)',
    sundayKickoffLockStatus: '100% UNPLAYABLE FOR RIVALS (CLEARS AFTER KICKOFF)',
    strategicAdvantage: 'Dropping between 1:00 PM and 11:59 PM on Saturday guarantees the player clears waivers after 1:00 PM Sunday kickoff, freezing them until Tuesday night.'
  },
  {
    waiverLockPeriodHours: 48,
    waiverRuleDescription: '2-Day (48-Hour) Standard Rule (Sleeper & ESPN Default)',
    exactDropDeadlineForSundayLock: 'Friday by 12:59 PM EST',
    clearingTimeTimestamp: 'Sunday 1:00 PM EST (Kickoff)',
    sundayKickoffLockStatus: '100% UNPLAYABLE FOR RIVALS (CLEARS AFTER KICKOFF)',
    strategicAdvantage: 'In standard 48-hour leagues, dropping Friday afternoon prevents any rival from claiming them for Sunday games; the player stays locked until the next weekly cycle.'
  },
  {
    waiverLockPeriodHours: 72,
    waiverRuleDescription: '3-Day (72-Hour) Conservative League Rule',
    exactDropDeadlineForSundayLock: 'Thursday by 12:59 PM EST',
    clearingTimeTimestamp: 'Sunday 1:00 PM EST (Kickoff)',
    sundayKickoffLockStatus: '100% UNPLAYABLE FOR RIVALS (CLEARS AFTER KICKOFF)',
    strategicAdvantage: 'Dropping by Thursday noon pushes the 72-hour waiver expiration past the Sunday morning slate.'
  }
];

const BLUFF_CANDIDATES: FAABBluffCandidate[] = [
  {
    id: 'bluff-1',
    playerName: 'Noah Fant',
    team: 'NO',
    position: 'TE',
    rivalManagerTarget: 'Apex Predator (Desperate for TE stream)',
    rivalRemainingFaab: 42,
    bluffSuggestedBid: 2,
    projectedRivalPanicOverbid: '$18 - $22 FAAB Burned',
    strategicObjective: 'Leak interest in league chat and submit a minimal $2 decoy bid. Desperate rival will overbid $20+ on a demoted player, draining half their playoff FAAB.'
  },
  {
    id: 'bluff-2',
    playerName: 'Demarcus Robinson',
    team: 'LAR',
    position: 'WR',
    rivalManagerTarget: 'Touchdown Syndicate (WR injury crisis)',
    rivalRemainingFaab: 55,
    bluffSuggestedBid: 3,
    projectedRivalPanicOverbid: '$24 - $28 FAAB Burned',
    strategicObjective: 'Bait rival into spending 45% of remaining budget on a WR3 whose target share is collapsing behind Kupp and Nacua.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Waiver Freeze Timing & FAAB Bluff Deception Engine v3.1',
    waiverLockSchedules: WAIVER_RULES,
    bluffCandidates: BLUFF_CANDIDATES
  });
}
