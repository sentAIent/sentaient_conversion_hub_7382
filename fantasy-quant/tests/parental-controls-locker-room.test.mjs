import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import ts from 'typescript';

const FQ_ROOT = path.resolve(new URL('..', import.meta.url).pathname);

function compileToDataUrl(source) {
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return `data:text/javascript;base64,${Buffer.from(js, 'utf8').toString('base64')}`;
}

async function loadRatingEngine() {
  const url = compileToDataUrl(
    fs.readFileSync(path.join(FQ_ROOT, 'src/lib/compliance/contentRatingEngine.ts'), 'utf8')
  );
  return import(url);
}

async function loadBroadcastStack() {
  const govUrl = compileToDataUrl(
    fs.readFileSync(path.join(FQ_ROOT, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8')
  );
  const compUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(FQ_ROOT, 'src/lib/quant/adminComparisonLedgerEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const faUrl = compileToDataUrl(
    fs.readFileSync(path.join(FQ_ROOT, 'src/lib/quant/footballAnalyticsEngine.ts'), 'utf8')
  );
  const weatherUrl = compileToDataUrl(
    fs.readFileSync(path.join(FQ_ROOT, 'src/lib/quant/stadiumWeatherEngine.ts'), 'utf8')
  );
  const autoUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(FQ_ROOT, 'src/lib/quant/autonomousWeeklyEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace('./stadiumWeatherEngine', weatherUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const effUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(FQ_ROOT, 'src/lib/quant/effectiveMatchupEngine.ts'), 'utf8')
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace('./stadiumWeatherEngine', weatherUrl)
      .replace(/import type \{[^}]+\} from '\.\/autonomousWeeklyEngine';/s, '')
  );
  const dossierUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(FQ_ROOT, 'src/lib/quant/playerMatchupDossierEngine.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/footballHistoricalEngine';/s, '')
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/week15MultiModelEngine';/s, '')
  );
  const mayaBrainUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(FQ_ROOT, 'src/lib/quant/mayaQuantBrain.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/footballHistoricalEngine';/s, '')
      .replace("import type { QuantLedgerRuntimeState } from './quantLedgerStore';", '')
      .replace('./playerMatchupDossierEngine', dossierUrl)
  );
  const verifyUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(FQ_ROOT, 'src/lib/quant/preGameVerificationEngine.ts'), 'utf8')
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const gameScriptUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(FQ_ROOT, 'src/lib/quant/gameScriptEngine.ts'), 'utf8')
      .replace("from './stadiumWeatherEngine'", `from '${weatherUrl}'`)
  );
  const perspectivesUrl = compileToDataUrl(
    fs.readFileSync(path.join(FQ_ROOT, 'src/lib/quant/analyticalPerspectivesEngine.ts'), 'utf8')
  );
  const ratingUrl = compileToDataUrl(
    fs.readFileSync(path.join(FQ_ROOT, 'src/lib/compliance/contentRatingEngine.ts'), 'utf8')
  );
  const analyzerUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(FQ_ROOT, 'src/lib/maya/onDemandTargetAnalyzer.ts'), 'utf8')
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
  const netUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(FQ_ROOT, 'src/lib/maya/mayaSportsNetworkEngine.ts'), 'utf8')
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
    net: await import(netUrl),
  };
}

test('Default state is Family Safe (ALL_AGES) and blocks Locker Room Mode until 18+ DOB verified', async () => {
  const engine = await loadRatingEngine();
  const s0 = engine.DEFAULT_PARENTAL_CONTROLS_STATE;
  assert.equal(s0.ratingTier, 'ALL_AGES');
  assert.equal(s0.lockerRoomModeEnabled, false);
  assert.equal(s0.ageVerifiedAdult, false);
  assert.equal(s0.parentalLockEnabled, false);
  assert.equal(engine.isLockerRoomAllowed(s0), false);

  // Attempting to enable without verification is blocked
  const blocked = engine.setLockerRoomMode(s0, true);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'AGE_VERIFICATION_REQUIRED');

  // Underage DOB (16 years old) is rejected
  const ref = new Date('2026-12-31T12:00:00Z');
  const minor = engine.verifyAdultBirthDate(s0, '2010-06-15', true, ref);
  assert.equal(minor.ok, false);
  assert.equal(minor.code, 'UNDERAGE_BLOCKED');
  assert.equal(minor.state.ageVerifiedAdult, false);

  // Impossible calendar date is rejected
  const badDate = engine.verifyAdultBirthDate(s0, '2000-02-30', true, ref);
  assert.equal(badDate.ok, false);
  assert.equal(badDate.code, 'INVALID_DOB');

  // Missing attestation checkbox is rejected
  const noAttest = engine.verifyAdultBirthDate(s0, '1990-05-01', false, ref);
  assert.equal(noAttest.ok, false);
  assert.equal(noAttest.code, 'ATTESTATION_REQUIRED');

  // Valid 18+ adult succeeds and can enable Locker Room Mode
  const adult = engine.verifyAdultBirthDate(s0, '2000-01-01', true, ref);
  assert.equal(adult.ok, true);
  assert.equal(adult.state.ageVerifiedAdult, true);

  const enabled = engine.setLockerRoomMode(adult.state, true);
  assert.equal(enabled.ok, true);
  assert.equal(engine.isLockerRoomAllowed(enabled.state), true);
  assert.equal(enabled.state.ratingTier, 'ADULT_18_LOCKER_ROOM');
});

test('Guardian PIN lock forces Locker Room Mode OFF, blocks bypasses, and unlocks only on exact PIN', async () => {
  const engine = await loadRatingEngine();
  const ref = new Date('2026-12-31T12:00:00Z');
  const adult = engine.verifyAdultBirthDate(engine.DEFAULT_PARENTAL_CONTROLS_STATE, '1988-03-12', true, ref);
  const lrOn = engine.setLockerRoomMode(adult.state, true).state;
  assert.equal(engine.isLockerRoomAllowed(lrOn), true);

  const salt = engine.generatePinSalt();
  const hash = await engine.hashParentalPin('2468', salt);
  const locked = engine.enableParentalLock(lrOn, hash, salt, 'ALL_AGES');
  assert.equal(locked.parentalLockEnabled, true);
  assert.equal(locked.lockerRoomModeEnabled, false);
  assert.equal(locked.ratingTier, 'ALL_AGES');
  assert.equal(engine.isLockerRoomAllowed(locked), false);
  assert.notEqual(locked.parentalPinHash, '2468', 'PIN must never be stored in plaintext');

  // Trying to re-enable Locker Room Mode or upgrade tier while locked fails
  assert.equal(engine.setLockerRoomMode(locked, true).code, 'PARENTAL_LOCK_ACTIVE');
  assert.equal(engine.setContentRatingTier(locked, 'TEEN_13').code, 'TIER_BLOCKED_BY_LOCK');

  // Wrong PIN fails
  const wrongHash = await engine.hashParentalPin('9999', salt);
  const badUnlock = engine.unlockParentalLock(locked, wrongHash);
  assert.equal(badUnlock.ok, false);
  assert.equal(badUnlock.code, 'INVALID_PIN');
  assert.equal(badUnlock.state.parentalLockEnabled, true);

  // Correct PIN unlocks cleanly while keeping Locker Room Mode OFF until explicitly toggled
  const goodUnlock = engine.unlockParentalLock(locked, hash);
  assert.equal(goodUnlock.ok, true);
  assert.equal(goodUnlock.state.parentalLockEnabled, false);
  assert.equal(goodUnlock.state.lockerRoomModeEnabled, false);
});

test('sanitizeBroadcastCopy and produceMayaSportsBroadcast filter adult slang unless Locker Room Mode is ON', async () => {
  const engine = await loadRatingEngine();
  const raw = 'He is out there slanging pissmissiles and UNHINGED FOOTBALL SLANG!';
  const clean = engine.sanitizeBroadcastCopy(raw, false);
  assert.ok(!/piss\s*missile/i.test(clean), 'Clean copy must remove pissmissile slang');
  assert.ok(clean.includes('launching absolute laser beams'));
  assert.equal(engine.sanitizeBroadcastCopy(raw, true), raw);

  const { fa, net } = await loadBroadcastStack();
  const footballPayload = fa.getFootballAnalyticsPayload();

  const safeProd = net.produceMayaSportsBroadcast({
    format: 'STUDIO_PANEL',
    analystIds: ['maya_vance', 'troy_calloway', 'darius_knox'],
    store: {},
    footballPayload,
    isAdmin: false,
  });
  assert.equal(safeProd.lockerRoomMode, false);
  assert.equal(safeProd.contentRating, 'ALL_AGES');
  assert.ok(!/piss\s*missile/i.test(JSON.stringify(safeProd.turns)), 'Default broadcast turns must be age-appropriate');

  const adultProd = net.produceMayaSportsBroadcast({
    format: 'STUDIO_PANEL',
    analystIds: ['maya_vance', 'troy_calloway', 'darius_knox'],
    lockerRoomMode: true,
    store: {},
    footballPayload,
    isAdmin: false,
  });
  assert.equal(adultProd.lockerRoomMode, true);
  assert.equal(adultProd.contentRating, 'ADULT_18_LOCKER_ROOM');
  assert.ok(/piss\s*missile/i.test(JSON.stringify(adultProd.turns)), 'Locker Room Mode broadcast must unlock adult slang');

  // Verify default catalog also sanitizes Troy Calloway's catchphrases
  const safeCatalog = net.buildMayaSportsNetworkCatalog();
  const safeTroy = safeCatalog.analysts.find((a) => a.id === 'troy_calloway');
  assert.ok(!/piss\s*missile/i.test(safeTroy.catchphrases.join(' ')), 'Default catalog must sanitize adult catchphrases');
});

test('API route, chapters JSON, React player, and standalone HTML enforce Locker Room Mode gating and auto-skip', () => {
  const apiTxt = fs.readFileSync(
    path.join(FQ_ROOT, 'src/app/api/maya/sports-network/route.ts'),
    'utf8'
  );
  assert.ok(
    apiTxt.includes('body.lockerRoomMode === true') &&
      apiTxt.includes('body.adultAgeVerified === true') &&
      apiTxt.includes('body.parentalLockEnabled !== true'),
    'API route must gate Locker Room Mode on adult age verification and disabled parental lock'
  );

  const idx = JSON.parse(
    fs.readFileSync(
      path.join(FQ_ROOT, 'public/downloads/fantasyquant-week17-championship-chapters.json'),
      'utf8'
    )
  );
  const troyTurn = idx.turns.find((t) => t.speakerId === 'troy_calloway');
  assert.equal(troyTurn.lockerRoomOnly, true, 'Troy Calloway slang turn must be flagged lockerRoomOnly');
  assert.ok(!/piss\s*missile/i.test(troyTurn.cleanText || ''), 'cleanText must sanitize adult slang');

  const html = fs.readFileSync(
    path.join(FQ_ROOT, 'public/downloads/fantasyquant-week17-interactive.html'),
    'utf8'
  );
  assert.ok(html.includes('openPcBtn') && html.includes('applyAutoSkip') && html.includes('lockPinBtn'));
});
