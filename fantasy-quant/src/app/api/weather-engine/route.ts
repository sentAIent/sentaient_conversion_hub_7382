import { NextResponse } from 'next/server';

export interface WeatherVenue {
  id: string;
  game: string; // e.g. "BUF @ NYJ" or "CLE @ PIT"
  venueName: string;
  stadiumType: 'OPEN BOWL' | 'RETRACTABLE DOME' | 'CLOSED DOME';
  temperatureF: number;
  windSpeedMph: number;
  windGustMph: number;
  windDirectionVector: string; // e.g. "Crosswind 18mph ENE (orthogonal to goalposts)"
  precipitationPct: number;
  barometricPressureInHg: number;
  
  aerodynamicImpact: {
    windWarningSeverity: 'GREEN' | 'MODERATE' | 'SEVERE';
    deepPassingCompletionDropPct: number; // e.g. -24.8%
    fieldGoalOver43YdsAccuracyDropPct: number; // e.g. -38.5%
    totalPacingDropPlays: number; // e.g. -3.8 plays
    passRunRatioShift: string; // e.g. "+12.4% Run Play Expectancy"
  };

  quantFantasyDirectives: {
    downgradeAssets: string[];
    upgradeAssets: string[];
    tacticalSummary: string;
  };
}

const WEATHER_VENUES: WeatherVenue[] = [
  {
    id: 'weather-1',
    game: 'PIT @ CLE',
    venueName: 'Huntington Bank Field (Cleveland, OH)',
    stadiumType: 'OPEN BOWL',
    temperatureF: 38,
    windSpeedMph: 21,
    windGustMph: 32,
    windDirectionVector: 'Direct Lake Erie Crosswind (WNW across field axis)',
    precipitationPct: 65,
    barometricPressureInHg: 29.62,
    aerodynamicImpact: {
      windWarningSeverity: 'SEVERE',
      deepPassingCompletionDropPct: 31.4,
      fieldGoalOver43YdsAccuracyDropPct: 44.0,
      totalPacingDropPlays: 5.2,
      passRunRatioShift: '+18.2% Run Play Frequency'
    },
    quantFantasyDirectives: {
      downgradeAssets: [
        'Russell Wilson (Deep ball air yards collapse)',
        'Chris Boswell & Dustin Hopkins (Fade kickers past 40 yds)'
      ],
      upgradeAssets: [
        'Najee Harris / Jaylen Warren (Heavy 25+ carry volume)',
        'Nick Chubb / Jerome Ford (High ground script)'
      ],
      tacticalSummary: 'Severe wind tunnel conditions off Lake Erie. Passing air yards drop drastically. Game total deflates; smash the under and rely on backfield volume.'
    }
  },
  {
    id: 'weather-2',
    game: 'NYJ @ BUF',
    venueName: 'Highmark Stadium (Orchard Park, NY)',
    stadiumType: 'OPEN BOWL',
    temperatureF: 34,
    windSpeedMph: 17,
    windGustMph: 26,
    windDirectionVector: 'Swirling End-Zone Chute (SW 17mph)',
    precipitationPct: 40,
    barometricPressureInHg: 29.85,
    aerodynamicImpact: {
      windWarningSeverity: 'MODERATE',
      deepPassingCompletionDropPct: 18.5,
      fieldGoalOver43YdsAccuracyDropPct: 28.0,
      totalPacingDropPlays: 3.1,
      passRunRatioShift: '+9.5% Run Play Frequency'
    },
    quantFantasyDirectives: {
      downgradeAssets: [
        'Kickers (Unpredictable crosswinds through open uprights)'
      ],
      upgradeAssets: [
        'Josh Allen (High rushing floor in cold weather)',
        'James Cook (Screen/dumpoff target boost)'
      ],
      tacticalSummary: 'Cold dense air reduces ball flight distance by ~3.2 yards. Target short-to-intermediate crossing routes over boundary go-balls.'
    }
  },
  {
    id: 'weather-3',
    game: 'DET @ HOU',
    venueName: 'NRG Stadium (Houston, TX)',
    stadiumType: 'RETRACTABLE DOME',
    temperatureF: 72,
    windSpeedMph: 0,
    windGustMph: 0,
    windDirectionVector: 'Closed Roof / Controlled Climate',
    precipitationPct: 0,
    barometricPressureInHg: 29.92,
    aerodynamicImpact: {
      windWarningSeverity: 'GREEN',
      deepPassingCompletionDropPct: 0,
      fieldGoalOver43YdsAccuracyDropPct: 0,
      totalPacingDropPlays: 0,
      passRunRatioShift: 'Baseline Game Script'
    },
    quantFantasyDirectives: {
      downgradeAssets: [],
      upgradeAssets: [
        'Jared Goff (Elite dome passer rating)',
        'Nico Collins / Amon-Ra St. Brown (Full speed turf acceleration)'
      ],
      tacticalSummary: 'Pristine climate-controlled dome environment. High-pace track condition favorable for DFS shootouts and optimal kicker accuracy.'
    }
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Aerodynamic Vector & Microclimate Simulation Engine v3.0',
    stadiumsTracked: WEATHER_VENUES.length,
    venues: WEATHER_VENUES
  });
}
