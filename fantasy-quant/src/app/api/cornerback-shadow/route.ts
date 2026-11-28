import { NextResponse } from 'next/server';

export interface CornerbackShadowMatchup {
  id: string;
  game: string;
  cornerbackName: string;
  cornerbackTeam: string;
  primaryTargetWR1: string;
  offensiveTeam: string;
  shadowTravelProbabilityPct: number; // e.g. 84.0%
  catchRateAllowedPct: number; // e.g. 48.2%
  yardsPerTargetAllowed: number; // e.g. 4.9 yds
  slotEscapeFeasibility: {
    slotEscapeRatePct: number; // e.g. 62.0% of snaps in slot
    slotTargetMultiplier: string; // "+34% Target Share when in slot"
    slotCornerVulnerability: string;
  };
  funnelBeneficiaryReceivers: {
    receiverName: string;
    role: string;
    projectedTargetBoostPct: string;
  }[];
  tacticalVerdict: string;
}

const SHADOW_DATA: CornerbackShadowMatchup[] = [
  {
    id: 'shadow-1',
    game: 'PIT @ CLE',
    cornerbackName: 'Denzel Ward',
    cornerbackTeam: 'CLE',
    primaryTargetWR1: 'Roman Wilson / Mike Williams',
    offensiveTeam: 'PIT',
    shadowTravelProbabilityPct: 82.5,
    catchRateAllowedPct: 49.0,
    yardsPerTargetAllowed: 5.1,
    slotEscapeFeasibility: {
      slotEscapeRatePct: 48.0,
      slotTargetMultiplier: '+31% Target Rate in Slot',
      slotCornerVulnerability: 'Browns nickel corner Greg Newsome II allows 71% catch rate in slot.'
    },
    funnelBeneficiaryReceivers: [
      {
        receiverName: 'Pat Freiermuth',
        role: 'TE1 (Middle Seams)',
        projectedTargetBoostPct: '+24% Target Volume'
      },
      {
        receiverName: 'Jaylen Warren',
        role: 'RB (Screen & Checkdown)',
        projectedTargetBoostPct: '+28% Target Volume'
      }
    ],
    tacticalVerdict: 'Denzel Ward locks down boundary perimeter go-balls. Offensive coordinator Arthur Smith must shift wideouts into the slot or funnel volume directly to Freiermuth and Warren.'
  },
  {
    id: 'shadow-2',
    game: 'DET @ HOU',
    cornerbackName: 'Derek Stingley Jr.',
    cornerbackTeam: 'HOU',
    primaryTargetWR1: 'Amon-Ra St. Brown / Jameson Williams',
    offensiveTeam: 'DET',
    shadowTravelProbabilityPct: 42.0, // Texans prefer boundary sides
    catchRateAllowedPct: 52.4,
    yardsPerTargetAllowed: 5.8,
    slotEscapeFeasibility: {
      slotEscapeRatePct: 78.5,
      slotTargetMultiplier: '+38% Target Volume',
      slotCornerVulnerability: 'Stingley does not travel into the slot. Amon-Ra St. Brown completely evades shadow coverage.'
    },
    funnelBeneficiaryReceivers: [
      {
        receiverName: 'Amon-Ra St. Brown',
        role: 'Slot Alpha (Free Releases)',
        projectedTargetBoostPct: '+35% Target Share'
      },
      {
        receiverName: 'Sam LaPorta',
        role: 'TE (Intermediate Crossers)',
        projectedTargetBoostPct: '+18% Target Share'
      }
    ],
    tacticalVerdict: 'Because Stingley remains on the outside perimeter, Ben Johnson will feast with St. Brown working from the slot with zero shadow resistance.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Cornerback Shadow & Slot-Escape Isolation Matrix v3.1',
    matchupsTracked: SHADOW_DATA.length,
    matchups: SHADOW_DATA
  });
}
