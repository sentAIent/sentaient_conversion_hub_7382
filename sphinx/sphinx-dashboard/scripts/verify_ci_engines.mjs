import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../../..');
const compiledRoot = process.env.SPHINX_CI_COMPILED_DIR || '/tmp/sphinx_ci_tests';
const require = createRequire(import.meta.url);

// Minimal browser polyfills for Node
const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k),
  clear: () => memStorage.clear(),
};
if (!globalThis.window) {
  globalThis.window = {
    localStorage: globalThis.localStorage,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    location: { origin: 'https://sentaient.com', pathname: '/sphinx/', search: '', hash: '' },
  };
}
if (!globalThis.CustomEvent) {
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  };
}

// ── 1. Web Push RFC 8291 (aes128gcm) + RFC 8292 (VAPID ES256) tests ─────────
{
  const webPush = require(path.join(repoRoot, 'netlify/functions/lib/webPushSender.js'));
  const { publicKey, privateKey } = webPush.generateVapidKeyPair();
  const rawPub = webPush.fromBase64Url(publicKey);
  assert.equal(rawPub.length, 65, 'VAPID public key must be 65 bytes uncompressed');
  assert.equal(rawPub[0], 0x04, 'VAPID public key must start with 0x04');
  assert.equal(webPush.fromBase64Url(privateKey).length, 32, 'VAPID private key must be 32 bytes');

  const endpoint = 'https://fcm.googleapis.com/fcm/send/example-token-123';
  const authHeader = webPush.buildVapidAuthHeader(endpoint, 'mailto:ops@sentaient.com', publicKey, privateKey);
  assert.ok(authHeader.startsWith('vapid t='), 'Header must start with vapid t=');
  const jwtMatch = authHeader.match(/^vapid t=([^,]+), k=(.+)$/);
  assert.ok(jwtMatch, 'Authorization header format invalid');
  const [, jwt, keyEcho] = jwtMatch;
  assert.equal(keyEcho, publicKey);
  const [hB64, pB64, sB64] = jwt.split('.');
  const pubKeyObj = crypto.createPublicKey({
    key: {
      kty: 'EC',
      crv: 'P-256',
      x: webPush.toBase64Url(rawPub.subarray(1, 33)),
      y: webPush.toBase64Url(rawPub.subarray(33, 65)),
    },
    format: 'jwk',
  });
  const verified = crypto.verify(
    'sha256',
    Buffer.from(`${hB64}.${pB64}`),
    { key: pubKeyObj, dsaEncoding: 'ieee-p1363' },
    webPush.fromBase64Url(sB64)
  );
  assert.equal(verified, true, 'VAPID ES256 JWT signature must verify cleanly');
  const claims = JSON.parse(webPush.fromBase64Url(pB64).toString('utf8'));
  assert.equal(claims.aud, 'https://fcm.googleapis.com');
  assert.equal(claims.sub, 'mailto:ops@sentaient.com');

  // RFC 8291 encryption & independent client decryption round-trip
  const clientEcdh = crypto.createECDH('prime256v1');
  clientEcdh.generateKeys();
  const clientPub = clientEcdh.getPublicKey();
  const clientAuth = crypto.randomBytes(16);
  const originalPayload = JSON.stringify({
    title: 'SPHINX Alert',
    body: 'Flash flood warning active',
    severity: 'critical',
  });

  const encrypted = webPush.encryptWebPushPayload(
    originalPayload,
    webPush.toBase64Url(clientPub),
    webPush.toBase64Url(clientAuth)
  );
  assert.equal(encrypted.headers['Content-Encoding'], 'aes128gcm');

  const body = encrypted.body;
  const salt = body.subarray(0, 16);
  const rs = body.readUInt32BE(16);
  const idlen = body[20];
  assert.equal(rs, 4096);
  assert.equal(idlen, 65);
  const serverPub = body.subarray(21, 21 + idlen);
  const ctAndTag = body.subarray(21 + idlen);
  const ct = ctAndTag.subarray(0, ctAndTag.length - 16);
  const tag = ctAndTag.subarray(ctAndTag.length - 16);

  const sharedSecret = clientEcdh.computeSecret(serverPub);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0', 'utf8'), clientPub, serverPub]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', sharedSecret, clientAuth, keyInfo, 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0', 'utf8'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0', 'utf8'), 12));
  const decipher = crypto.createDecipheriv('aes-128-gcm', cek, nonce);
  decipher.setAuthTag(tag);
  const decryptedWithPad = Buffer.concat([decipher.update(ct), decipher.final()]);
  assert.equal(decryptedWithPad[decryptedWithPad.length - 1], 0x02);
  const decryptedJson = decryptedWithPad.subarray(0, decryptedWithPad.length - 1).toString('utf8');
  assert.equal(decryptedJson, originalPayload, 'Decrypted Web Push payload must match original verbatim');

  const sub = {
    endpoint,
    keys: {
      p256dh: webPush.toBase64Url(clientPub),
      auth: webPush.toBase64Url(clientAuth),
    },
  };
  const unconf = await webPush.sendWebPushNotification(sub, { title: 'Test' }, {});
  assert.equal(unconf.status, 'unconfigured');

  const delivered = await webPush.sendWebPushNotification(
    sub,
    { title: 'Live Push', body: 'Sector clear', severity: 'high' },
    { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: 'mailto:ops@sentaient.com' },
    async (url, init) => {
      assert.equal(url, endpoint);
      assert.equal(init.method, 'POST');
      assert.equal(init.headers['Content-Encoding'], 'aes128gcm');
      assert.ok(String(init.headers.Authorization).startsWith('vapid t='));
      return { ok: true, status: 201 };
    }
  );
  assert.equal(delivered.status, 'delivered', `Expected delivered, got ${JSON.stringify(delivered)}`);
  console.log('[PASS] Web Push RFC 8291/8292 crypto round-trip & sender verified');
}

// ── 2. Netlify alert-dispatch.js & monitor parity ───────────────────────────
{
  const alertDispatch = require(path.join(repoRoot, 'netlify/functions/alert-dispatch.js'));
  const providers = alertDispatch.getConfiguredProviders({
    VAPID_PUBLIC_KEY: 'pub_test_123',
    VAPID_PRIVATE_KEY: 'priv_test_456',
  });
  assert.equal(providers.webPush, true);
  assert.equal(providers.vapidPublicKey, 'pub_test_123');

  const noVapidRes = await alertDispatch.dispatchToServerChannels(
    { id: 't1', title: 'Test', description: 'Check', severity: 'high' },
    { web_push: { enabled: true, subscriptions: [] } },
    {}
  );
  assert.equal(noVapidRes.web_push.status, 'unconfigured');

  const { evaluateProfileInBackground } = require(
    path.join(repoRoot, 'netlify/functions/lib/alertMonitorEngine.js')
  );
  const { evaluateProfileInBackground: evaluateCore } = await import(
    pathToFileURL(path.join(repoRoot, 'sphinx/sphinx-core/lib/alertMonitor.mjs')).href
  );

  const nowUtc = new Date('2026-12-16T20:00:00Z');
  const profile = {
    backgroundMonitoringEnabled: true,
    timezone: 'America/Los_Angeles',
    homeLocation: { lat: 36.17, lon: -115.14 },
    monitorState: {},
    prefs: {
      enabled: true,
      channels: {
        web_push: {
          enabled: true,
          minSeverity: 'low',
          subscriptions: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'x', auth: 'y' } }],
        },
      },
      weatherBriefing: { enabled: true, scheduleMode: 'every_3h', notifyOnPrecipitation: true, tempUnit: 'F' },
      solar: { skinType: 'III', spectralBands: { nir: { enabled: true, intervalMinutes: 30, maxRepeats: 4 } } },
      rules: {
        uv_burn_risk: { enabled: true, minSeverity: 'low' },
        weather_update: { enabled: true, minSeverity: 'low' },
        flood_dam_risk: { enabled: true, minSeverity: 'low' },
        space_weather: { enabled: true, minSeverity: 'low' },
        optimal_sun_window: { enabled: true, minSeverity: 'low' },
        severe_weather: { enabled: true, minSeverity: 'low' },
        earthquake_seismic: { enabled: false },
        wildfire_vector: { enabled: false },
        natural_disaster: { enabled: false },
        aircraft_proximity: { enabled: false },
      },
    },
  };
  const mockFeeds = {
    weather: {
      current: { temperature_2m: 28, apparent_temperature: 29, precipitation: 0.5, weather_code: 95, wind_speed_10m: 22, wind_gusts_10m: 44, cloud_cover: 10, uv_index: 9.2 },
      daily: { temperature_2m_max: [30], temperature_2m_min: [18], precipitation_probability_max: [60] },
    },
    nws: { features: [{ id: 'f1', properties: { event: 'Flash Flood Warning', severity: 'Extreme', headline: 'Flood' } }] },
    spaceWeather: [['time_tag', 'Kp'], ['2026-12-16 20:00:00.000', '6.33']],
  };

  for (const [label, fn] of [['netlify', evaluateProfileInBackground], ['sphinx-core', evaluateCore]]) {
    const out = await fn(JSON.parse(JSON.stringify(profile)), {
      now: nowUtc,
      mockFeeds,
      dispatchFn: async (_alert, chs) => {
        assert.ok(chs.web_push, `${label} monitor must route alerts to web_push`);
        return { web_push: { status: 'delivered', provider: 'web_push' } };
      },
    });
    const cats = new Set(out.dispatchedRecords.map((r) => r.category));
    for (const expected of ['uv_burn_risk', 'weather_update', 'flood_dam_risk', 'space_weather', 'optimal_sun_window']) {
      assert.ok(cats.has(expected), `${label} expected ${expected}, got ${[...cats]}`);
    }
    assert.ok(out.dispatchedRecords.some((r) => String(r.title).includes('NIR')), `${label} expected NIR band alert`);
    console.log(`[PASS] ${label} background monitor routed all alerts + NIR band to web_push`);
  }
}

// ── 3. Compiled TypeScript Engines (SpaceWeather, OfflineMapPack, Spectral) ─
{
  const { SpaceWeatherEngine } = require(path.join(compiledRoot, 'lib/space/spaceWeatherEngine.js'));
  const quiet = SpaceWeatherEngine.parseLiveNoaaSwpcPayload(
    [['time_tag', 'Kp'], ['2026-12-16 20:00:00.000', '2.33']],
    { '0': { R: { Scale: 0 }, S: { Scale: 0 }, G: { Scale: 0 } } },
    { Flux: 142 },
    { WindSpeed: 415 }
  );
  assert.equal(quiet.source, 'noaa_swpc_live');
  assert.equal(quiet.stormLevel, 'G0_NOMINAL');
  assert.equal(quiet.solarFlux107Sfu, 142);

  const storm = SpaceWeatherEngine.parseLiveNoaaSwpcPayload(
    [['time_tag', 'Kp'], ['2026-12-16 21:00:00.000', '7.33']],
    { '0': { R: { Scale: 3 }, S: { Scale: 2 }, G: { Scale: 3 } } },
    { Flux: 215 },
    { WindSpeed: 740 }
  );
  assert.equal(storm.stormLevel, 'G3_STRONG');
  assert.equal(storm.gScale, 3);
  console.log('[PASS] SpaceWeatherEngine quiet + storm live NOAA SWPC parsing verified');

  const {
    OfflineMapPackEngine,
    lonLatToTileXY,
    enumerateBboxTiles,
    buildSectorPackForLocation,
  } = require(path.join(compiledRoot, 'lib/survival/offlineMapPackEngine.js'));

  OfflineMapPackEngine.resetForTests();
  assert.equal(OfflineMapPackEngine.getStats().cachedPacksCount, 0, 'No fake pre-cached packs allowed');

  const xy = lonLatToTileXY(-115.1398, 36.1699, 10);
  assert.ok(xy.x >= 0 && xy.x < 1024 && xy.y >= 0 && xy.y < 1024);

  const sector = buildSectorPackForLocation({
    id: 'test-vegas',
    name: 'Las Vegas Test',
    lat: 36.1699,
    lon: -115.1398,
    radiusKm: 20,
  });
  const tiles = enumerateBboxTiles(sector.bbox, 8, 11, 120);
  assert.ok(tiles.length > 0 && tiles.length <= 120);

  // Mock CacheStorage + fetch for deterministic offline pack download & purge test
  const cacheStores = new Map();
  globalThis.caches = {
    open: async (name) => {
      if (!cacheStores.has(name)) cacheStores.set(name, new Map());
      const store = cacheStores.get(name);
      return {
        put: async (k, v) => store.set(k, v),
        match: async (k) => store.get(k),
        delete: async (k) => store.delete(k),
      };
    },
  };
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({
    ok: true,
    clone: () => ({
      blob: async () => ({ size: String(url).includes('open-meteo') ? 2048 : 1024 }),
    }),
  });
  try {
    const dl = await OfflineMapPackEngine.cacheMapPack(sector);
    assert.equal(dl.ok, true);
    assert.equal(dl.weatherCached, true);
    assert.equal(dl.tileCount, tiles.length);
    assert.equal(dl.actualBytes, tiles.length * 1024 + 2048);
    assert.equal(OfflineMapPackEngine.isPackCached(sector.id), true);
    assert.equal(OfflineMapPackEngine.getStats([sector]).cachedPacksCount, 1);

    await OfflineMapPackEngine.deleteMapPack(sector.id);
    assert.equal(OfflineMapPackEngine.isPackCached(sector.id), false);
    assert.equal(OfflineMapPackEngine.getStats([sector]).cachedPacksCount, 0);
    console.log('[PASS] OfflineMapPackEngine real CacheStorage download + purge verified');
  } finally {
    globalThis.fetch = origFetch;
  }

  const { computeSpectralBandWindows, SPECTRAL_BAND_ORDER } = require(
    path.join(compiledRoot, 'lib/solar/sunExposureEngine.js')
  );
  assert.deepEqual(SPECTRAL_BAND_ORDER, ['nir', 'blue', 'uva', 'uvb']);
  const bands = computeSpectralBandWindows({ lat: 36.1699, lon: -115.1398, now: new Date('2026-06-21T19:30:00Z') });
  assert.equal(bands.uvb.status, 'open');
  console.log('[PASS] Spectral bands calculation verified');
}

console.log('ALL_SPHINX_CI_TESTS_PASSED');
