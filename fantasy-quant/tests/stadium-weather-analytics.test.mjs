import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);
const repoRoot = path.resolve(rootDir, '..');
const require = createRequire(import.meta.url);

function compileToDataUrl(source) {
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return `data:text/javascript;base64,${Buffer.from(js, 'utf8').toString('base64')}`;
}

async function loadModules() {
  const weatherUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/stadiumWeatherEngine.ts'), 'utf8')
  );
  const govUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8')
  );
  const compUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/adminComparisonLedgerEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const faUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/footballAnalyticsEngine.ts'), 'utf8')
  );
  const autoUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/autonomousWeeklyEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace('./stadiumWeatherEngine', weatherUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const effUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/effectiveMatchupEngine.ts'), 'utf8')
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace('./stadiumWeatherEngine', weatherUrl)
      .replace(/import type \{[^}]+\} from '\.\/autonomousWeeklyEngine';/s, '')
  );
  const verifyUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/preGameVerificationEngine.ts'), 'utf8')
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const dossierUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/playerMatchupDossierEngine.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/footballHistoricalEngine';/s, '')
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/week15MultiModelEngine';/s, '')
  );
  const mayaBrainUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/mayaQuantBrain.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/footballHistoricalEngine';/s, '')
      .replace("import type { QuantLedgerRuntimeState } from './quantLedgerStore';", '')
      .replace('./playerMatchupDossierEngine', dossierUrl)
  );
  const gameScriptUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/gameScriptEngine.ts'), 'utf8')
      .replace("from './stadiumWeatherEngine'", `from '${weatherUrl}'`)
  );
  const perspectivesUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/analyticalPerspectivesEngine.ts'), 'utf8')
  );
  const analyzerUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/maya/onDemandTargetAnalyzer.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '@\/lib\/quant\/footballAnalyticsEngine';/s, '')
      .replace(/import type \{[^}]+\} from '@\/lib\/quant\/quantLedgerStore';/s, '')
      .replace(/import type \{[^}]+\} from '@\/lib\/quant\/mayaQuantBrain';/s, '')
      .replace("from '@/lib/quant/autonomousWeeklyEngine'", `from '${autoUrl}'`)
      .replace("from '@/lib/quant/effectiveMatchupEngine'", `from '${effUrl}'`)
      .replace("from '@/lib/quant/adminComparisonLedgerEngine'", `from '${compUrl}'`)
      .replace("from '@/lib/quant/preGameVerificationEngine'", `from '${verifyUrl}'`)
      .replace("from '@/lib/quant/stadiumWeatherEngine'", `from '${weatherUrl}'`)
      .replace("from '@/lib/quant/gameScriptEngine'", `from '${gameScriptUrl}'`)
      .replace("from '@/lib/quant/analyticalPerspectivesEngine'", `from '${perspectivesUrl}'`)
  );
  const ratingUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/compliance/contentRatingEngine.ts'), 'utf8')
  );
  const netUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/maya/mayaSportsNetworkEngine.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '@\/lib\/quant\/footballAnalyticsEngine';/s, '')
      .replace(/import type \{[^}]+\} from '@\/lib\/quant\/quantLedgerStore';/s, '')
      .replace("from '@/lib/quant/autonomousWeeklyEngine'", `from '${autoUrl}'`)
      .replace("from '@/lib/quant/effectiveMatchupEngine'", `from '${effUrl}'`)
      .replace("from '@/lib/quant/mayaQuantBrain'", `from '${mayaBrainUrl}'`)
      .replace("from '@/lib/compliance/contentRatingEngine'", `from '${ratingUrl}'`)
      .replace("from './onDemandTargetAnalyzer'", `from '${analyzerUrl}'`)
  );

  return {
    weather: await import(weatherUrl),
    eff: await import(effUrl),
    fa: await import(faUrl),
    auto: await import(autoUrl),
    net: await import(netUrl),
  };
}

test('NFL_STADIUM_REGISTRY covers all 32 teams and Week 17 weather includes wind speed, gusts & direction for every outdoor game', async () => {
  const { weather } = await loadModules();
  const teams = Object.keys(weather.NFL_STADIUM_REGISTRY);
  assert.equal(teams.length, 32);
  for (const t of teams) {
    const m = weather.NFL_STADIUM_REGISTRY[t];
    assert.ok(m.lat >= 24 && m.lat <= 50, `Invalid lat for ${t}`);
    assert.ok(m.lon >= -125 && m.lon <= -70, `Invalid lon for ${t}`);
    assert.ok(m.fieldOrientationDeg >= 0 && m.fieldOrientationDeg < 180, `Invalid orientation for ${t}`);
  }

  const w17 = weather.getWeek17AllGamesWeather();
  assert.equal(w17.length, 16);
  const outdoor = w17.filter((w) => !w.isDome);
  const domes = w17.filter((w) => w.isDome);
  assert.equal(outdoor.length, 12);
  assert.equal(domes.length, 4);

  for (const o of outdoor) {
    assert.ok(o.windDirectionCompass && o.windDirectionCompass !== 'DOME', `Missing compass direction for ${o.homeTeam}`);
    assert.ok(Number.isFinite(o.windSpeedMph) && o.windSpeedMph > 0, `Invalid wind speed for ${o.homeTeam}`);
    assert.ok(o.windGustMph >= o.windSpeedMph, `Gusts < sustained for ${o.homeTeam}`);
    assert.ok(Number.isFinite(o.crossfieldWindMph));
    assert.notEqual(o.windRelativeToField, 'DOME');
    assert.ok(Number.isFinite(o.tempF));
  }
  for (const d of domes) {
    assert.equal(d.windSpeedMph, 0);
    assert.equal(d.severity, 'DOME');
  }
});

test('Weather physics depress passing & total and boost rushing in severe wind/rain while keeping domes neutral', async () => {
  const { weather } = await loadModules();

  const sfStorm = weather.getGameWeatherForecast('SF');
  assert.equal(sfStorm.severity, 'STORM_PRECIP');
  assert.ok(sfStorm.qbPassFactor < 0.96, `SF storm should trim qbPassFactor, got ${sfStorm.qbPassFactor}`);
  assert.ok(sfStorm.wrDeepFactor < 0.95);
  assert.ok(sfStorm.rbRushVolumeFactor > 1.0);
  assert.ok(sfStorm.gameTotalDeltaPts < 0);

  const severeXwind = weather.computeStadiumWeatherImpact({
    homeTeam: 'CLE',
    tempF: 30,
    windSpeedMph: 22,
    windGustMph: 31,
    windDirectionDeg: 310, // orthogonal to CLE 40° axis
    precipChancePct: 10,
    precipType: 'NONE',
    conditions: 'Severe crosswind',
    forecastSource: 'SEASONAL_BASELINE',
  });
  assert.equal(severeXwind.windRelativeToField, 'CROSSWIND');
  assert.equal(severeXwind.severity, 'SEVERE_WIND');
  assert.ok(severeXwind.crossfieldWindMph >= 20);
  assert.ok(severeXwind.qbPassFactor < 0.9);
  assert.ok(severeXwind.rbRushVolumeFactor > 1.04);

  const dalDome = weather.getGameWeatherForecast('DAL');
  assert.equal(dalDome.qbPassFactor, 1.0);
  assert.equal(dalDome.gameTotalDeltaPts, 0);
});

test('verifyAnalystChecklistGate blocks outdoor receipt missing wind direction compass', async () => {
  const { eff } = await loadModules();
  const blocked = eff.verifyAnalystChecklistGate({
    playerName: 'D\'Andre Swift',
    team: 'CHI',
    opponent: 'DET',
    week: 17,
    verifiedAtIso: '2026-12-30T20:00:00Z',
    playerHealthVerified: true,
    ownOlInjuriesChecked: true,
    ownTeammateCascadeChecked: true,
    oppFront7InjuriesChecked: true,
    oppSecondaryInjuriesChecked: true,
    gameScriptAndWeatherChecked: true,
    backupHotHandAndSnapShareChecked: true,
    weatherWindTelemetry: {
      isDome: false,
      tempF: 29,
      windSpeedMph: 12,
      windDirectionCompass: '',
    },
  });
  assert.equal(blocked.status, 'BLOCKED_INCOMPLETE_AUDIT');
  assert.ok(blocked.missingChecks.includes('missingOutdoorWindVector'));
});

test('On-demand GAME, PLAYER, and PLAYER_SET analyses include weather tables, wind chart, and avatar wind callouts', async () => {
  const { fa, net } = await loadModules();
  const footballPayload = fa.getFootballAnalyticsPayload();

  const sfGame = net.produceMayaSportsBroadcast({
    format: 'SIDELINE_COURTSIDE',
    analysisMode: 'GAME',
    gameId: '2026_17_PHI_SF',
    scoringFormat: 'PPR',
    analystIds: ['elena_rostova', 'devon_reed', 'maya_vance', 'viktor_kaine'],
    store: {},
    footballPayload,
    isAdmin: false,
  });
  assert.equal(sfGame.analysisReport.resolvedGame.weather.severity, 'STORM_PRECIP');
  assert.ok(sfGame.analysisReport.narrativeSections.some((s) => s.id === 'weather_aero'));
  assert.ok(sfGame.turns.some((t) => /SSE/i.test(t.text) && /16/.test(t.text)));

  const flexSet = net.produceMayaSportsBroadcast({
    format: 'STUDIO_PANEL',
    analysisMode: 'PLAYER_SET',
    playerNames: ['Rashee Rice', "D'Andre Swift", 'Chase Brown', 'Jonah Coleman'],
    scoringFormat: 'PPR',
    store: {},
    footballPayload,
    isAdmin: false,
  });
  assert.ok(flexSet.charts.some((c) => c.id === 'player_set_wind_vector_chart'));
  assert.ok(flexSet.tables[0].columns.some((col) => col.key === 'weather'));
});

test('Mirrored broadcast feeds and Maya prompt briefing expose all 12 outdoor weather & wind entries', () => {
  const feedPath = path.join(repoRoot, 'fantasy-quant/data/maya-sports-broadcast-feed.json');
  const feed = JSON.parse(fs.readFileSync(feedPath, 'utf8'));
  assert.ok(Array.isArray(feed.weatherWatchlist));
  assert.equal(feed.weatherWatchlist.length, 12);
  for (const w of feed.weatherWatchlist) {
    assert.ok(w.windDirectionCompass, `Missing compass for ${w.homeTeam}`);
    assert.ok(typeof w.windSpeedMph === 'number');
  }

  const { buildMayaSportsPromptBriefing } = require(
    path.join(repoRoot, 'netlify/functions/maya-sports-feed.js')
  );
  const briefing = buildMayaSportsPromptBriefing(feed);
  assert.ok(briefing.includes('Key Outdoor Weather & Wind Forecasts'));
  assert.ok(briefing.includes('SSE'));
  assert.ok(briefing.includes('WNW'));
});
