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
  const verifyUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/preGameVerificationEngine.ts'), 'utf8')
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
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
    mayaBrain: await import(mayaBrainUrl),
    net: await import(netUrl),
  };
}

test('MAYA_SPORTS_ANALYSTS defines 12 distinct personas across 6 archetypes (2 options each) with SentAIent mappings', async () => {
  const { net, mayaBrain } = await loadModules();
  assert.equal(mayaBrain.MAYA_QUANT_AVATARS.length, 4, 'Legacy popup MAYA_QUANT_AVATARS must stay at 4');
  assert.equal(net.MAYA_SPORTS_ANALYSTS.length, 12);
  const ids = new Set(net.MAYA_SPORTS_ANALYSTS.map((a) => a.id));
  assert.equal(ids.size, 12);

  const catalog = net.buildMayaSportsNetworkCatalog();
  assert.equal(catalog.archetypes.length, 6);
  for (const group of catalog.archetypes) {
    assert.ok(group.analysts.length >= 2, `Archetype ${group.archetype} must offer >= 2 analysts`);
  }
  for (const a of net.MAYA_SPORTS_ANALYSTS) {
    assert.ok(a.sentaientAvatarPreset.startsWith('/avatars/'));
    assert.ok(a.voiceProfile.mayaTtsVoice.length > 0);
    assert.ok(a.wardrobePreset.length > 0);
    assert.ok(a.catchphrases.length >= 2);
  }
});

test('All 6 broadcast formats produce multi-speaker scripts, Week 17 visuals, Markdown articles & Maya handoffs', async () => {
  const { net, fa } = await loadModules();
  const footballPayload = fa.getFootballAnalyticsPayload();
  const formats = [
    'PODCAST',
    'STUDIO_PANEL',
    'PLAY_BY_PLAY_BOOTH',
    'SIDELINE_COURTSIDE',
    'SPORTS_PUBLICATION',
    'CLIP_STUDIO_HANDOFF',
  ];

  for (const format of formats) {
    const prod = net.produceMayaSportsBroadcast({
      format,
      banterHeat: 'SPICY_DEBATE',
      store: {},
      footballPayload,
      isAdmin: false,
    });
    assert.equal(prod.format, format);
    assert.ok(prod.turns.length >= 3, `${format} must generate multi-speaker turns`);
    assert.ok(prod.charts.length >= 2, `${format} must attach data charts`);
    assert.ok(prod.tables.length >= 2, `${format} must attach data tables`);
    assert.ok(prod.publicationArticle.markdownExport.includes('# '), `${format} must produce Markdown export`);
    assert.ok(prod.mayaEcosystemHandoff.shotList.length >= 3, `${format} must produce Maya shot list`);
    assert.ok(prod.mayaEcosystemHandoff.studioUrl.includes('sentaient.com/maya'));

    // Strict Supreme Admin redaction check
    const serialized = JSON.stringify(prod);
    for (const forbidden of ['brierSum', 'v5.1.0', 'PASS (', 'Admin audit gate']) {
      assert.ok(!serialized.includes(forbidden), `${format} non-admin payload leaked ${forbidden}`);
    }
  }
});

test('Custom cast swapping dynamically updates speakers, booth style & rivalry clash turns', async () => {
  const { net, fa } = await loadModules();
  const footballPayload = fa.getFootballAnalyticsPayload();

  const p1 = net.produceMayaSportsBroadcast({
    format: 'STUDIO_PANEL',
    analystIds: ['darius_knox', 'maya_vance', 'vinnie_deluca'],
    banterHeat: 'PLAYOFF_HYPE',
    store: {},
    footballPayload,
    isAdmin: false,
  });
  const p2 = net.produceMayaSportsBroadcast({
    format: 'PLAY_BY_PLAY_BOOTH',
    analystIds: ['harlan_brooks', 'troy_calloway', 'graham_mercer'],
    banterHeat: 'CALM_EDITORIAL',
    store: {},
    footballPayload,
    isAdmin: false,
  });

  assert.deepEqual(
    p1.cast.map((c) => c.id),
    ['darius_knox', 'maya_vance', 'vinnie_deluca']
  );
  assert.deepEqual(
    p2.cast.map((c) => c.id),
    ['harlan_brooks', 'troy_calloway', 'graham_mercer']
  );
  assert.ok(p1.disagreementScore > p2.disagreementScore, 'Rivalrous hype cast should score higher clash than calm editorial cast');
});

test('SentAIent Maya root preset & neural TTS bridge expose Sports Broadcast Network voices', () => {
  const presetJs = fs.readFileSync(
    path.join(repoRoot, 'netlify/functions/_maya-app-presets.js'),
    'utf8'
  );
  const clientPresetJs = fs.readFileSync(
    path.join(repoRoot, 'src/services/sentaientAppPresets.js'),
    'utf8'
  );
  assert.ok(presetJs.includes('broadcastStudio: true'));
  assert.ok(presetJs.includes("sportsNetworkRoute: '/maya-network'"));
  assert.ok(clientPresetJs.includes('broadcastStudio: true'));
  assert.ok(clientPresetJs.includes("sportsNetworkRoute: '/maya-network'"));

  const ttsJs = fs.readFileSync(
    path.join(repoRoot, 'netlify/functions/maya-tts.js'),
    'utf8'
  );
  for (const voiceId of ['tank', 'troy', 'vinnie', 'harlan', 'devon', 'viktor', 'sienna', 'camille', 'graham']) {
    assert.ok(ttsJs.includes(`${voiceId}:`), `maya-tts.js must map voice alias ${voiceId}`);
  }
});
