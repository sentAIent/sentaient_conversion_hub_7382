import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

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
  const weatherUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/stadiumWeatherEngine.ts'), 'utf8')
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
      .replace("from '@/lib/quant/stadiumWeatherEngine'", `from '${weatherUrl}'`)
      .replace("from '@/lib/quant/gameScriptEngine'", `from '${gameScriptUrl}'`)
      .replace("from '@/lib/quant/analyticalPerspectivesEngine'", `from '${perspectivesUrl}'`)
      .replace("from '@/lib/quant/adminComparisonLedgerEngine'", `from '${compUrl}'`)
      .replace("from '@/lib/quant/preGameVerificationEngine'", `from '${verifyUrl}'`)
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
      .replace("from '@/lib/quant/stadiumWeatherEngine'", `from '${weatherUrl}'`)
      .replace("from '@/lib/quant/mayaQuantBrain'", `from '${mayaBrainUrl}'`)
      .replace("from '@/lib/compliance/contentRatingEngine'", `from '${ratingUrl}'`)
      .replace("from './onDemandTargetAnalyzer'", `from '${analyzerUrl}'`)
  );

  return {
    fa: await import(faUrl),
    analyzer: await import(analyzerUrl),
    net: await import(netUrl),
  };
}

test('buildOnDemandTargetDirectory exposes all 16 Week 17 games and >=100 unique NFL players', async () => {
  const { analyzer } = await loadModules();
  const dir = analyzer.buildOnDemandTargetDirectory();
  assert.equal(dir.games.length, 16);
  assert.ok(dir.players.length >= 100, `Expected >=100 players, got ${dir.players.length}`);
  assert.ok(dir.quickSets.length >= 4);
  const uniqueNames = new Set(dir.players.map((p) => p.playerName));
  assert.equal(uniqueNames.size, dir.players.length);
  assert.ok(uniqueNames.has('Brevyn Spann-Ford'));
  assert.ok(uniqueNames.has('Rashee Rice'));
  assert.ok(uniqueNames.has('Blake Corum'));
  assert.ok(uniqueNames.has('Jameis Winston'));
});

test('PLAYER_SET analysis ranks Rashee Rice #1 in PPR and boosts Brevyn Spann-Ford in TEP with talking avatars, text, tables, and charts', async () => {
  const { fa, net } = await loadModules();
  const footballPayload = fa.getFootballAnalyticsPayload();

  const pprProd = net.produceMayaSportsBroadcast({
    format: 'STUDIO_PANEL',
    analysisMode: 'PLAYER_SET',
    playerNames: ['Rashee Rice', 'Brevyn Spann-Ford', 'Chase Brown', 'Jonah Coleman'],
    scoringFormat: 'PPR',
    analystIds: ['camille_hart', 'darius_knox', 'maya_vance', 'viktor_kaine'],
    store: {},
    footballPayload,
    isAdmin: false,
  });

  const rep = pprProd.analysisReport;
  assert.ok(rep);
  assert.equal(rep.mode, 'PLAYER_SET');
  assert.equal(rep.analyzedPlayers.length, 4);
  assert.equal(rep.analyzedPlayers[0].playerName, 'Rashee Rice');
  assert.equal(rep.analyzedPlayers[0].selectedFormatScore, 15.4);
  assert.ok(rep.narrativeSections.length >= 2);
  assert.ok(pprProd.charts.length >= 3);
  assert.ok(pprProd.tables.length >= 2);
  assert.ok(pprProd.turns.some((t) => t.text.includes('Rashee Rice')));
  assert.ok(!JSON.stringify(pprProd).includes('/admin'));

  const tepProd = net.produceMayaSportsBroadcast({
    format: 'PODCAST',
    analysisMode: 'PLAYER_SET',
    playerNames: ['Brevyn Spann-Ford', 'Jonah Coleman'],
    scoringFormat: 'TEP',
    store: {},
    footballPayload,
    isAdmin: false,
  });
  const spannTep = tepProd.analysisReport.analyzedPlayers.find((p) => p.playerName === 'Brevyn Spann-Ford');
  assert.equal(spannTep.selectedFormatScore, 14.0);
});

test('GAME analysis resolves NYG @ DAL with implied totals, DC schemes, both teams starters, and game-specific avatars', async () => {
  const { fa, net } = await loadModules();
  const prod = net.produceMayaSportsBroadcast({
    format: 'PLAY_BY_PLAY_BOOTH',
    analysisMode: 'GAME',
    gameId: '2026_17_NYG_DAL',
    scoringFormat: 'PPR',
    store: {},
    footballPayload: fa.getFootballAnalyticsPayload(),
    isAdmin: false,
  });

  const rep = prod.analysisReport;
  assert.equal(rep.mode, 'GAME');
  assert.ok(rep.resolvedGame);
  assert.equal(rep.resolvedGame.awayTeam, 'NYG');
  assert.equal(rep.resolvedGame.homeTeam, 'DAL');
  assert.ok(rep.resolvedGame.awayStarters.length >= 4);
  assert.ok(rep.resolvedGame.homeStarters.length >= 4);
  assert.equal(prod.tables.length, 3);
  assert.equal(prod.charts.length, 2);
  assert.ok(prod.turns.some((t) => t.text.includes('NYG @ DAL')));
});

test('PLAYER analysis returns 5-axis radar chart for Blake Corum and handles custom unlisted players gracefully', async () => {
  const { fa, net } = await loadModules();
  const footballPayload = fa.getFootballAnalyticsPayload();

  const corumProd = net.produceMayaSportsBroadcast({
    format: 'STUDIO_PANEL',
    analysisMode: 'PLAYER',
    playerNames: ['Blake Corum'],
    scoringFormat: 'PPR',
    store: {},
    footballPayload,
    isAdmin: false,
  });
  assert.equal(corumProd.analysisReport.mode, 'PLAYER');
  assert.equal(corumProd.analysisReport.analyzedPlayers[0].playerName, 'Blake Corum');
  assert.equal(corumProd.analysisReport.analyzedPlayers[0].seasonOppRank, 5);
  assert.equal(corumProd.analysisReport.analyzedPlayers[0].effectiveOppRank, 23);
  assert.equal(corumProd.charts[0].chartType, 'radar');
  assert.ok(corumProd.turns.some((t) => t.text.includes('Blake Corum')));

  const customProd = net.produceMayaSportsBroadcast({
    format: 'PODCAST',
    analysisMode: 'PLAYER',
    playerNames: ['Mystery Sleeper RB'],
    scoringFormat: 'PPR',
    store: {},
    footballPayload,
    isAdmin: false,
  });
  assert.equal(customProd.analysisReport.analyzedPlayers[0].isCustomFallback, true);
  assert.ok(customProd.turns.length >= 4);
  assert.ok(customProd.tables.length >= 2);
  assert.ok(customProd.charts.length >= 2);
});
