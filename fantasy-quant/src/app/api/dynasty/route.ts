import { NextResponse } from 'next/server';

export interface DynastyAsset {
  id: string;
  name: string;
  position: 'QB' | 'RB' | 'WR' | 'TE' | 'PICK';
  team: string;
  age: number;
  baseValue: number; // 0 - 9999
  contenderValue: number;
  rebuilderValue: number;
  threeYearTrajectory: number[]; // relative % 100, 85, 60
  ageCurveNote: string;
}

const DYNASTY_DATABASE: DynastyAsset[] = [
  {
    id: 'd-barner-aj',
    name: 'AJ Barner',
    position: 'TE',
    team: 'SEA',
    age: 23,
    baseValue: 4250,
    contenderValue: 4400,
    rebuilderValue: 4600,
    threeYearTrajectory: [100, 125, 140],
    ageCurveNote: 'Ascending Age-23 TE entering prime TE window (ages 24–29). Strong multi-year value appreciation.'
  },
  {
    id: 'd-wilson-roman',
    name: 'Roman Wilson',
    position: 'WR',
    team: 'PIT',
    age: 24,
    baseValue: 3800,
    contenderValue: 3500,
    rebuilderValue: 4200,
    threeYearTrajectory: [100, 130, 145],
    ageCurveNote: 'Age-24 vertical slot receiver with 4+ years of athletic prime remaining.'
  },
  {
    id: 'd-mitchell-keaton',
    name: 'Keaton Mitchell',
    position: 'RB',
    team: 'BAL',
    age: 24,
    baseValue: 3400,
    contenderValue: 3600,
    rebuilderValue: 3100,
    threeYearTrajectory: [100, 110, 80],
    ageCurveNote: 'High burst (8.4 YPC) running back entering peak athletic years; shelf-life capped at age 27.'
  },
  {
    id: 'd-watkins-jordan',
    name: 'Jordan Watkins',
    position: 'WR',
    team: 'SF',
    age: 23,
    baseValue: 2800,
    contenderValue: 2600,
    rebuilderValue: 3100,
    threeYearTrajectory: [100, 115, 120],
    ageCurveNote: 'Youth flyer in Shanahan system; long-term value tied to wide receiver depth chart movement.'
  },
  {
    id: 'd-teslaa-isaac',
    name: 'Isaac TeSlaa',
    position: 'WR',
    team: 'DET',
    age: 24,
    baseValue: 2600,
    contenderValue: 2500,
    rebuilderValue: 2800,
    threeYearTrajectory: [100, 110, 115],
    ageCurveNote: 'Situational role player in high-scoring offense with specialized red-zone packages.'
  },
  {
    id: 'd-fant-noah',
    name: 'Noah Fant',
    position: 'TE',
    team: 'NO',
    age: 29,
    baseValue: 2100,
    contenderValue: 2400,
    rebuilderValue: 1200,
    threeYearTrajectory: [100, 70, 45],
    ageCurveNote: 'Entering steep age-29 decline phase for non-elite tight ends. Rebuilders should liquidate immediately.'
  },
  {
    id: 'd-horton-tory',
    name: 'Tory Horton',
    position: 'WR',
    team: 'SEA',
    age: 23,
    baseValue: 2200,
    contenderValue: 1800,
    rebuilderValue: 2700,
    threeYearTrajectory: [100, 135, 160],
    ageCurveNote: 'Year-2 dynasty taxi stash with special teams floor and upside if veterans depart.'
  },
  {
    id: 'd-pick-2027-1-early',
    name: '2027 1st (Early)',
    position: 'PICK',
    team: 'DRAFT',
    age: 0,
    baseValue: 6800,
    contenderValue: 5900,
    rebuilderValue: 7800,
    threeYearTrajectory: [100, 130, 150],
    ageCurveNote: 'Liquid blue-chip currency. Appreciates steadily until draft week.'
  },
  {
    id: 'd-pick-2027-1-mid',
    name: '2027 1st (Mid)',
    position: 'PICK',
    team: 'DRAFT',
    age: 0,
    baseValue: 5200,
    contenderValue: 4800,
    rebuilderValue: 5800,
    threeYearTrajectory: [100, 120, 135],
    ageCurveNote: 'Universal cornerstone currency for rebuilding dynasties.'
  },
  {
    id: 'd-pick-2027-2nd',
    name: '2027 2nd (Any)',
    position: 'PICK',
    team: 'DRAFT',
    age: 0,
    baseValue: 2900,
    contenderValue: 2600,
    rebuilderValue: 3300,
    threeYearTrajectory: [100, 115, 125],
    ageCurveNote: 'Ideal bridge asset to sweeten trade proposals.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    assets: DYNASTY_DATABASE,
    ageCurves: {
      QB: { peakStart: 25, peakEnd: 33, annualDeclinePostPeak: 6.5 },
      RB: { peakStart: 22, peakEnd: 26, annualDeclinePostPeak: 22.0 },
      WR: { peakStart: 23, peakEnd: 29, annualDeclinePostPeak: 12.5 },
      TE: { peakStart: 25, peakEnd: 30, annualDeclinePostPeak: 14.0 }
    }
  });
}
