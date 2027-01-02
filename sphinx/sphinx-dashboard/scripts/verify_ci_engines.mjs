import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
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
    monitorState: {
      gaugeBaselines: {
        '09419700': { gageHeightFt: 3.0, dischargeCfs: 150, updatedAtMs: nowUtc.getTime() - 3600_000 },
      },
    },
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
        air_quality: { enabled: true, minSeverity: 'low' },
        cbrn_hazard: { enabled: true, minSeverity: 'low' },
        cyber_attack: { enabled: true, minSeverity: 'low' },
        grid_outage: { enabled: true, minSeverity: 'low', radiusKm: 250 },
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
    airQuality: {
      current: {
        us_aqi: 142,
        pm2_5: 52.3,
        pm10: 88.1,
        ozone: 112.4,
        dust: 18.0,
      },
    },
    safecast: [
      { id: 1, latitude: 36.18, longitude: -115.15, value: 0.85, unit: 'uSv/h', captured_at: '2026-12-16T19:50:00Z' },
    ],
    usgsHydro: {
      value: {
        timeSeries: [
          {
            sourceInfo: { siteCode: [{ value: '09419700' }], siteName: 'Las Vegas Wash', geoLocation: { geogLocation: { latitude: 36.1, longitude: -114.9 } } },
            variable: { variableCode: [{ value: '00065' }] },
            values: [{ value: [{ value: '7.5', dateTime: '2026-12-16T19:55:00Z' }] }],
          },
          {
            sourceInfo: { siteCode: [{ value: '09419700' }], siteName: 'Las Vegas Wash', geoLocation: { geogLocation: { latitude: 36.1, longitude: -114.9 } } },
            variable: { variableCode: [{ value: '00060' }] },
            values: [{ value: [{ value: '950', dateTime: '2026-12-16T19:55:00Z' }] }],
          },
        ],
      },
    },
    cisaKev: {
      vulnerabilities: [
        {
          cveID: 'CVE-2026-9999',
          vendorProject: 'Acme',
          product: 'RouterOS',
          vulnerabilityName: 'Remote Code Execution',
          dateAdded: '2026-12-15',
          knownRansomwareCampaignUse: 'Known',
          requiredAction: 'Apply vendor patch immediately.',
        },
      ],
    },
    odinOutages: {
      results: [
        {
          fips: '32003',
          county: 'Clark',
          state: 'Nevada',
          utility: 'NV Energy',
          metersaffected: 4200,
          geo_point_2d: { lat: 36.17, lon: -115.14 },
        },
      ],
    },
    iodaOutages: {
      data: [
        {
          entity: { code: 'US', name: 'United States' },
          datasource: 'bgp',
          level: 'critical',
          time: Math.floor(nowUtc.getTime() / 1000) - 600,
        },
      ],
    },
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
    for (const expected of ['uv_burn_risk', 'weather_update', 'air_quality', 'cbrn_hazard', 'cyber_attack', 'grid_outage', 'flood_dam_risk', 'space_weather', 'optimal_sun_window']) {
      assert.ok(cats.has(expected), `${label} expected ${expected}, got ${[...cats]}`);
    }
    const wxBrief = out.dispatchedRecords.find((r) => r.category === 'weather_update' && String(r.title).includes('Weather Update'));
    assert.ok(wxBrief && String(wxBrief.description).includes('US AQI 142') && String(wxBrief.description).includes('PM2.5 52.3'), `${label} weather briefing should include US AQI 142 and PM2.5 52.3`);
    assert.ok(out.dispatchedRecords.some((r) => String(r.title).includes('Rapid Stream Rise')), `${label} expected rapid stream rise alert from USGS baseline`);
    assert.ok(out.dispatchedRecords.some((r) => String(r.title).includes('CVE-2026-9999')), `${label} expected CISA KEV alert`);
    assert.ok(out.dispatchedRecords.some((r) => String(r.title).includes('Clark, Nevada')), `${label} expected ODIN power outage alert`);
    assert.ok(out.dispatchedRecords.some((r) => String(r.title).includes('Internet Outage (US)')), `${label} expected IODA internet outage alert`);
    assert.ok(out.dispatchedRecords.some((r) => String(r.title).includes('NIR')), `${label} expected NIR band alert`);
    console.log(`[PASS] ${label} background monitor routed all alerts (incl. pm2_5 fix, cbrn_hazard, USGS flood rise, CISA KEV, ODIN/IODA) to web_push`);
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

  const {
    parseOpenMeteoAirQualityPayload,
    classifyUsAqi,
    identifyDominantPollutant,
    recordDailyAirQualitySnapshot,
    getDailyAirQualityLog,
  } = require(path.join(compiledRoot, 'lib/intelligence/airQualityEngine.js'));

  assert.equal(classifyUsAqi(35).label, 'Good');
  assert.equal(classifyUsAqi(142).label, 'Unhealthy for Sensitive Groups');
  assert.equal(classifyUsAqi(240).label, 'Very Unhealthy');
  assert.equal(
    identifyDominantPollutant({ pm25: 55, pm10: 60, ozone: 70, nitrogenDioxide: 20, sulphurDioxide: 5, carbonMonoxide: 300 }),
    'PM2.5'
  );
  const parsedAq = parseOpenMeteoAirQualityPayload(
    {
      current: {
        time: '2026-12-21T14:00',
        us_aqi: 142,
        european_aqi: 68,
        pm2_5: 52.3,
        pm10: 88.1,
        ozone: 112.4,
        nitrogen_dioxide: 24.5,
        sulphur_dioxide: 4.1,
        carbon_monoxide: 380,
        dust: 18.0,
        aerosol_optical_depth: 0.34,
        grass_pollen: 2.5,
      },
      hourly: {
        time: ['2026-12-21T14:00', '2026-12-21T15:00', '2026-12-22T12:00'],
        us_aqi: [142, 136, 84],
        pm2_5: [52.3, 49.0, 22.1],
        pm10: [88.1, 80.2, 41.0],
        ozone: [112.4, 118.0, 90.0],
        dust: [18.0, 15.0, 8.0],
      },
    },
    36.17,
    -115.14,
    'Las Vegas, NV'
  );
  assert.ok(parsedAq);
  assert.equal(parsedAq.current.usAqi, 142);
  assert.equal(parsedAq.current.dominantPollutant, 'PM2.5');
  assert.equal(parsedAq.dailyForecast.length, 2);
  assert.equal(parsedAq.dailyForecast[0].peakUsAqi, 142);
  assert.equal(parsedAq.dailyForecast[1].peakUsAqi, 84);
  const log = recordDailyAirQualitySnapshot(parsedAq);
  assert.ok(log.length >= 1 && getDailyAirQualityLog()[0].usAqi === 142);
  console.log('[PASS] AirQualityEngine parsing, EPA classification, forecast & daily log verified');

  const {
    parseOpenMeteoRadiationPayload,
    parseNasaPowerClimatologyPayload,
    findNearestSolarObservatories,
    estimateSolarPvYield,
    classifyAod,
    assessContrailPersistence,
    recordDailySrmSnapshot,
    getDailySrmLog,
    OFFICIAL_SRM_PORTALS,
  } = require(path.join(compiledRoot, 'lib/intelligence/solarRadiationEngine.js'));

  assert.equal(classifyAod(0.08).label, 'Clear Column');
  assert.equal(classifyAod(0.45).label, 'Elevated Aerosols');
  assert.equal(assessContrailPersistence(-52, 78).level, 'favorable');
  assert.equal(assessContrailPersistence(-30, 30).level, 'unlikely');
  assert.ok(OFFICIAL_SRM_PORTALS.some((p) => p.url === 'https://www.epa.gov/geoengineering'));

  const parsedSrm = parseOpenMeteoRadiationPayload(
    {
      current: { time: '2026-12-21T12:00' },
      hourly: {
        time: ['2026-12-21T12:00', '2026-12-21T13:00', '2026-12-22T12:00'],
        shortwave_radiation: [520, 480, 600],
        direct_radiation: [390, 350, 450],
        diffuse_radiation: [130, 130, 150],
        direct_normal_irradiance: [640, 610, 700],
        terrestrial_radiation: [740, 700, 760],
        uv_index: [4.2, 3.8, 5.1],
        uv_index_clear_sky: [5.4, 5.0, 5.6],
        cloud_cover_low: [10, 12, 0],
        cloud_cover_mid: [15, 20, 5],
        cloud_cover_high: [45, 50, 10],
        temperature_250hPa: [-52.4, -51.8, -48.0],
        relative_humidity_250hPa: [76, 72, 40],
      },
    },
    {
      current: { aerosol_optical_depth: 0.22, dust: 14.5 },
      hourly: {
        time: ['2026-12-21T12:00', '2026-12-21T13:00', '2026-12-22T12:00'],
        aerosol_optical_depth: [0.22, 0.26, 0.12],
      },
    },
    36.17,
    -115.14,
    'Las Vegas, NV',
    {
      f107Json: [{ flux: 148.5 }],
      xrayJson: [{ energy: '0.1-0.8nm', flux: 2.3e-6 }],
    }
  );
  assert.ok(parsedSrm);
  assert.equal(parsedSrm.current.shortwaveWm2, 520);
  assert.equal(parsedSrm.current.clearnessIndexKt, 0.7);
  assert.equal(parsedSrm.current.diffuseFractionPct, 25);
  assert.equal(parsedSrm.current.expectedClearSkyWm2, 555);
  assert.equal(parsedSrm.current.attenuationWm2, 35);
  assert.equal(parsedSrm.current.attenuationPct, 6);
  assert.equal(parsedSrm.current.uvIndex, 4.2);
  assert.equal(parsedSrm.current.uvClearSky, 5.4);
  assert.equal(parsedSrm.current.solarFlux107Sfu, 148.5);
  assert.equal(parsedSrm.current.goesXrayClass, 'C2.3');
  assert.equal(parsedSrm.current.aerosolOpticalDepth, 0.22);
  assert.equal(parsedSrm.current.contrailLevel, 'favorable');
  assert.equal(parsedSrm.dailyForecast.length, 2);
  assert.equal(parsedSrm.dailyForecast[0].dailyInsolationKwhM2, 1);
  assert.equal(parsedSrm.dailyForecast[1].dailyInsolationKwhM2, 0.6);
  const srmLog = recordDailySrmSnapshot(parsedSrm);
  assert.ok(srmLog.length >= 1 && getDailySrmLog()[0].peakShortwaveWm2 === 600);
  console.log('[PASS] SolarRadiationEngine (SRM) Space→Surface parity, attenuation, 5-day forecast & daily log verified');

  const {
    parseNwsObservationPayload,
    computeNwsBarometricTrend,
    parseNwsNexradStationPayload,
    parseKc2gIonosondePayload,
    classifyXrayFlux,
    findNearestNexradStationId,
  } = require(path.join(compiledRoot, 'lib/intelligence/stationTelemetryEngine.js'));

  const obs = parseNwsObservationPayload(
    {
      geometry: { coordinates: [-115.1634, 36.084] },
      properties: { stationIdentifier: 'KLAS', name: 'Las Vegas, Harry Reid Intl' },
    },
    {
      properties: {
        timestamp: '2026-12-21T22:56:00Z',
        elevation: { value: 664 },
        temperature: { value: 16.7, unitCode: 'wmoUnit:degC' },
        dewpoint: { value: -2.2, unitCode: 'wmoUnit:degC' },
        relativeHumidity: { value: 27 },
        windDirection: { value: 210 },
        windSpeed: { value: 18.52, unitCode: 'wmoUnit:km_h-1' },
        windGust: { value: 29.63, unitCode: 'wmoUnit:km_h-1' },
        barometricPressure: { value: 101850, unitCode: 'wmoUnit:Pa' },
        visibility: { value: 16093, unitCode: 'wmoUnit:m' },
        textDescription: 'Mostly Clear',
        cloudLayers: [{ amount: 'FEW', base: { value: 4570 } }],
        rawMessage: 'KLAS 212256Z 21010G16KT 10SM FEW150 17/M02 A3008',
      },
    },
    36.1699,
    -115.1398
  );
  assert.ok(obs);
  assert.equal(obs.stationId, 'KLAS');
  assert.equal(obs.windSpeedKt, 10);
  assert.equal(obs.windGustKt, 16);
  assert.equal(obs.barometricPressureHpa, 1018.5);
  assert.equal(obs.visibilityKm, 16.1);

  const nexrad = parseNwsNexradStationPayload({
    geometry: { coordinates: [-114.8103, 35.7011] },
    properties: {
      id: 'KESX',
      name: 'Las Vegas / Nelson',
      stationType: 'WSR-88D',
      elevation: { value: 1484 },
      rda: {
        properties: {
          status: 'OPERATE',
          mode: 'Clear Air',
          volumeCoveragePattern: 'VCP35',
          operabilityStatus: 'On-Line',
          superResolutionStatus: 'Enabled',
        },
      },
      latency: { current: { value: 14 }, levelTwoLastReceivedTime: '2026-12-21T22:55:00Z' },
    },
  });
  assert.ok(nexrad);
  assert.equal(nexrad.stationId, 'KESX');
  assert.equal(nexrad.rdaStatus, 'OPERATE');
  assert.equal(nexrad.vcp, 'VCP35');
  assert.equal(nexrad.latencySec, 14);

  const sounders = parseKc2gIonosondePayload(
    [
      {
        station: { code: 'GA762', name: 'Gakona', latitude: 62.38, longitude: -145.14 },
        time: '2026-12-21T22:45:00Z',
        fof2: 5.25,
        mufd: 16.8,
        hmf2: 265,
        md: 3.2,
        cs: 88,
      },
      {
        station: { code: 'PA836', name: 'Point Arguello', latitude: 34.58, longitude: -120.57 },
        time: '2026-12-21T22:45:00Z',
        fof2: 7.1,
        mufd: 21.4,
        hmf2: 255,
        md: 3.01,
        cs: 92,
      },
    ],
    36.17,
    -115.14
  );
  assert.equal(sounders.length, 2);
  assert.equal(sounders[0].stationCode, 'PA836'); // nearest to Las Vegas
  assert.equal(sounders[0].foF2Mhz, 7.1);
  assert.equal(classifyXrayFlux(1.4e-5), 'M1.4');
  assert.equal(
    findNearestNexradStationId(36.17, -115.14, [
      { id: 'KATX', lat: 48.19, lon: -122.49 },
      { id: 'KESX', lat: 35.7, lon: -114.81 },
    ]),
    'KESX'
  );
  const baroTrend = computeNwsBarometricTrend('KLAS', {
    features: [
      { properties: { timestamp: '2026-12-21T22:00:00Z', seaLevelPressure: { value: 101000, unitCode: 'wmoUnit:Pa' } } },
      { properties: { timestamp: '2026-12-21T19:00:00Z', seaLevelPressure: { value: 101300, unitCode: 'wmoUnit:Pa' } } },
      { properties: { timestamp: '2026-12-20T22:00:00Z', seaLevelPressure: { value: 101800, unitCode: 'wmoUnit:Pa' } } },
    ],
  });
  assert.equal(baroTrend.delta3hHpa, -3);
  assert.equal(baroTrend.delta24hHpa, -8);
  assert.equal(baroTrend.trend3h, 'falling_rapidly');
  console.log('[PASS] StationTelemetryEngine (NWS ASOS + 24h Baro Trend, NEXRAD WSR-88D, KC2G Ionosondes) verified');

  const {
    normalizeRadiationToUSvHr,
    parseSafecastMeasurementsPayload,
    parseVerticalAtmosphericPayload,
    parseJetStreamBatchPayload,
    parseNoaaOvationAuroraPayload,
    parseSensorCommunityPayload,
    parseUsgsWaterServicesPayload,
  } = require(path.join(compiledRoot, 'lib/intelligence/environmentalTelemetryEngine.js'));

  assert.equal(normalizeRadiationToUSvHr(334, 'cpm'), 1);
  assert.equal(normalizeRadiationToUSvHr(250, 'nSv/h'), 0.25);
  const rad = parseSafecastMeasurementsPayload(
    [
      { id: 1, latitude: 36.17, longitude: -115.14, value: 35, unit: 'cpm', captured_at: '2026-12-21T22:00:00Z', device_id: 100 },
      { id: 2, latitude: 36.2, longitude: -115.1, value: 0.62, unit: 'uSv/h', captured_at: '2026-12-21T21:55:00Z', device_id: 101 },
    ],
    36.17,
    -115.14
  );
  assert.equal(rad.isLive, true);
  assert.equal(rad.readings.length, 2);
  assert.equal(rad.statusLevel, 'high');
  assert.equal(rad.maxUSvHr, 0.62);

  const prof = parseVerticalAtmosphericPayload(
    {
      current: { time: '2026-12-21T12:00' },
      hourly: {
        time: ['2026-12-21T12:00'],
        temperature_1000hPa: [10], relative_humidity_1000hPa: [40], wind_speed_1000hPa: [8], wind_direction_1000hPa: [180], geopotential_height_1000hPa: [120],
        temperature_850hPa: [12], relative_humidity_850hPa: [35], wind_speed_850hPa: [18], wind_direction_850hPa: [220], geopotential_height_850hPa: [1500],
        temperature_700hPa: [2], relative_humidity_700hPa: [45], wind_speed_700hPa: [30], wind_direction_700hPa: [240], geopotential_height_700hPa: [3100],
        temperature_500hPa: [-15], relative_humidity_500hPa: [50], wind_speed_500hPa: [55], wind_direction_500hPa: [255], geopotential_height_500hPa: [5650],
        temperature_300hPa: [-42], relative_humidity_300hPa: [65], wind_speed_300hPa: [95], wind_direction_300hPa: [265], geopotential_height_300hPa: [9300],
        temperature_250hPa: [-51], relative_humidity_250hPa: [70], wind_speed_250hPa: [125], wind_direction_250hPa: [270], geopotential_height_250hPa: [10500],
        temperature_100hPa: [-65], relative_humidity_100hPa: [20], wind_speed_100hPa: [40], wind_direction_100hPa: [260], geopotential_height_100hPa: [16200],
        freezing_level_height: [3200],
        cape: [420],
        lifted_index: [-1.5],
      },
    },
    36.17,
    -115.14
  );
  assert.ok(prof && prof.levels.length === 7);
  assert.equal(prof.hasLowLevelInversion, true); // 850 hPa (12°C) > 1000 hPa (10°C)
  assert.equal(prof.capeJkg, 420);

  const jets = parseJetStreamBatchPayload(
    [
      {
        current: { time: '2026-12-21T12:00' },
        hourly: {
          time: ['2026-12-21T12:00'],
          wind_speed_250hPa: [148],
          wind_direction_250hPa: [265],
          temperature_250hPa: [-54.2],
          relative_humidity_250hPa: [62],
        },
      },
    ],
    [{ sectorId: 's1', sectorName: 'PNW', boundingLatLon: [47.5, -125], flightLevel: 'FL340', averageCoreKnots: 135, atmosphericImpact: 'Test' }]
  );
  assert.equal(jets[0].isLive, true);
  assert.equal(jets[0].liveWind250Kt, 148);

  const aurora = parseNoaaOvationAuroraPayload(
    {
      'Observation Time': '2026-12-21T22:00:00Z',
      'Forecast Time': '2026-12-21T22:30:00Z',
      coordinates: [[245, 36, 4], [245, 65, 72], [245, 58, 28]],
    },
    36.17,
    -115.14
  );
  assert.equal(aurora.isLive, true);
  assert.equal(aurora.localAuroraProbPct, 4);
  assert.equal(aurora.maxGlobalProbPct, 72);
  assert.equal(aurora.northPeakLat, 58);

  const pm = parseSensorCommunityPayload(
    [
      {
        sensor: { id: 9001 },
        timestamp: '2026-12-21 22:00:00',
        location: { id: 1, latitude: '36.171', longitude: '-115.141', indoor: 0 },
        sensordatavalues: [{ value_type: 'P1', value: '24.5' }, { value_type: 'P2', value: '9.2' }],
      },
    ],
    36.17,
    -115.14
  );
  assert.equal(pm.isLive, true);
  assert.equal(pm.monitors[0].pm25UgM3, 9.2);
  assert.equal(pm.monitors[0].pm10UgM3, 24.5);

  const usgs = parseUsgsWaterServicesPayload(
    {
      value: {
        timeSeries: [
          {
            sourceInfo: { siteCode: [{ value: '09419700' }], siteName: 'Las Vegas Wash', geoLocation: { geogLocation: { latitude: 36.1, longitude: -114.9 } } },
            variable: { variableCode: [{ value: '00065' }] },
            values: [{ value: [{ value: '4.12', dateTime: '2026-12-21T22:00:00Z' }] }],
          },
          {
            sourceInfo: { siteCode: [{ value: '09419700' }], siteName: 'Las Vegas Wash', geoLocation: { geogLocation: { latitude: 36.1, longitude: -114.9 } } },
            variable: { variableCode: [{ value: '00060' }] },
            values: [{ value: [{ value: '285', dateTime: '2026-12-21T22:00:00Z' }] }],
          },
          {
            sourceInfo: { siteCode: [{ value: '09419999' }], siteName: 'Sentinel Test', geoLocation: { geogLocation: { latitude: 36.2, longitude: -115.0 } } },
            variable: { variableCode: [{ value: '00065' }] },
            values: [{ value: [{ value: '-999999', dateTime: '2026-12-21T22:00:00Z' }] }],
          },
        ],
      },
    },
    36.17,
    -115.14
  );
  assert.equal(usgs.gauges.length, 1);
  assert.equal(usgs.gauges[0].gageHeightFt, 4.12);
  assert.equal(usgs.gauges[0].dischargeCfs, 285);
  console.log('[PASS] EnvironmentalTelemetryEngine (Safecast, Vertical Sounding, Jet Stream, OVATION, Sensor.Community, USGS) verified');

  const {
    parseCisaKevPayload,
    parseOrnlOdinOutagesPayload,
    parseIodaOutageAlertsPayload,
  } = require(path.join(compiledRoot, 'lib/intelligence/cyberGridTelemetryEngine.js'));

  const refNowMs = Date.parse('2026-12-22T12:00:00Z');
  const kev = parseCisaKevPayload(
    {
      catalogVersion: '2026.12.22',
      dateReleased: '2026-12-22T10:00:00Z',
      vulnerabilities: [
        {
          cveID: 'CVE-2026-1111',
          vendorProject: 'VendorA',
          product: 'FirewallX',
          vulnerabilityName: 'Auth Bypass',
          dateAdded: '2026-12-21',
          shortDescription: 'Active exploit',
          requiredAction: 'Patch immediately',
          dueDate: '2027-01-11',
          knownRansomwareCampaignUse: 'Known',
        },
        {
          cveID: 'CVE-2025-0001',
          vendorProject: 'VendorB',
          product: 'OldApp',
          vulnerabilityName: 'Old Flaw',
          dateAdded: '2025-01-01',
          knownRansomwareCampaignUse: 'Unknown',
        },
      ],
    },
    refNowMs
  );
  assert.equal(kev.isLive, true);
  assert.equal(kev.totalCount, 2);
  assert.equal(kev.recent72hCount, 1);
  assert.equal(kev.advisories[0].cveID, 'CVE-2026-1111');
  assert.equal(kev.advisories[0].ransomwareKnown, true);

  const odin = parseOrnlOdinOutagesPayload(
    {
      results: [
        { fips: '32003', county: 'Clark', state: 'Nevada', utility: 'NV Energy', metersaffected: 3200, geo_point_2d: { lat: 36.17, lon: -115.14 } },
        { fips: '32005', county: 'Small', state: 'Nevada', metersaffected: 120 },
      ],
    },
    36.17,
    -115.14
  );
  assert.equal(odin.length, 1);
  assert.equal(odin[0].customersOut, 3200);
  assert.equal(odin[0].level, 'high');

  const ioda = parseIodaOutageAlertsPayload({
    data: [
      { entity: { code: 'US', name: 'United States' }, datasource: 'bgp', level: 'critical', time: 1797940000 },
      { entity: { code: 'ZZ', name: 'Quiet' }, datasource: 'ping-slash24', level: 'normal', condition: 'normal', time: 1797940000 },
    ],
  });
  assert.equal(ioda.length, 1);
  assert.equal(ioda[0].source, 'IODA');
  assert.equal(ioda[0].level, 'critical');
  console.log('[PASS] CyberGridTelemetryEngine (CISA KEV, ORNL ODIN, IODA v2) verified');

  // Solar Radiation Phase 2 tests (NASA POWER climatology, pyranometers, PV yield, dimming)
  const clim = parseNasaPowerClimatologyPayload(
    {
      properties: {
        header: { start: '1991', end: '2020' },
        parameter: {
          ALLSKY_SFC_SW_DWN: { JAN: 2.8, DEC: 2.5, ANN: 5.1 },
          CLRSKY_SFC_SW_DWN: { JAN: 3.5, DEC: 3.2, ANN: 6.0 },
        },
      },
    },
    1.5,
    new Date('2026-12-15T12:00:00Z')
  );
  assert.ok(clim && clim.isLive);
  assert.equal(clim.currentMonthKey, 'DEC');
  assert.equal(clim.normalDailyKwhM2, 2.5);
  assert.equal(clim.todayAnomalyPct, -40);
  assert.ok(clim.anomalyLabel.includes('Severe Dimming'));

  const obsList = findNearestSolarObservatories(36.17, -115.14, 2);
  assert.equal(obsList.length, 2);
  assert.equal(obsList[0].id, 'DRA'); // Desert Rock NV SURFRAD

  const pv = estimateSolarPvYield({
    arrayWatts: 400,
    lat: 36.17,
    dailyForecast: [{ dateIso: '2026-12-23', dayLabel: 'Today', peakShortwaveWm2: 550, dailyInsolationKwhM2: 3.0, avgAttenuationPct: 10, peakUv: 3, peakUvClearSky: 3.5, avgAod: 0.1, maxCloudHighPct: 5 }],
  });
  assert.equal(pv.optimalTiltDeg, 31);
  assert.equal(pv.todayWh, 936);

  const dimTest = parseOpenMeteoRadiationPayload(
    {
      current: { time: '2026-12-21T12:00' },
      hourly: {
        time: ['2026-12-21T12:00'],
        shortwave_radiation: [320],
        direct_radiation: [180],
        diffuse_radiation: [140],
        direct_normal_irradiance: [300],
        terrestrial_radiation: [740],
        cloud_cover_low: [5],
        cloud_cover_mid: [5],
        cloud_cover_high: [5],
        total_column_integrated_water_vapour: [18.4],
      },
    },
    { current: { aerosol_optical_depth: 0.72, dust: 45 }, hourly: { time: ['2026-12-21T12:00'], aerosol_optical_depth: [0.72] } },
    36.17,
    -115.14,
    'Las Vegas'
  );
  assert.equal(dimTest.current.solarDimmingAlert, true);
  assert.equal(dimTest.current.precipitableWaterMm, 18.4);
  assert.ok(dimTest.current.aerosolAttenuationPct > 25);
  console.log('[PASS] SolarRadiationEngine Phase 2 (NASA POWER, SURFRAD/BSRN, PV yield, dimming breakdown) verified');

  // Netlify soil-intel.js proxy parser tests
  const soilProxy = require(path.join(repoRoot, 'netlify/functions/soil-intel.js'));
  const sgProxyParsed = soilProxy.parseSoilGridsJson({
    properties: {
      layers: [
        { name: 'phh2o', depths: [{ label: '0-5cm', values: { mean: 52 } }] },
        { name: 'sand', depths: [{ label: '0-5cm', values: { mean: 680 } }] },
        { name: 'clay', depths: [{ label: '0-5cm', values: { mean: 120 } }] },
        { name: 'silt', depths: [{ label: '0-5cm', values: { mean: 200 } }] },
        { name: 'soc', depths: [{ label: '0-5cm', values: { mean: 80 } }] },
        { name: 'cec', depths: [{ label: '0-5cm', values: { mean: 85 } }] },
        { name: 'bdod', depths: [{ label: '0-5cm', values: { mean: 145 } }] },
        { name: 'nitrogen', depths: [{ label: '0-5cm', values: { mean: 120 } }] },
      ],
    },
  });
  assert.ok(sgProxyParsed && sgProxyParsed[0].phH2O === 5.2 && sgProxyParsed[0].sandPct === 68);
  const epaParsed = soilProxy.parseEpaFrsFacilities(
    { Results: { FRSFacility: [{ RegistryId: '110000123456', FacilityName: 'Test Smelter', Latitude83: 36.1, Longitude83: -115.1, CityName: 'Las Vegas', StateAbbr: 'NV' }] } },
    'SEMS'
  );
  assert.equal(epaParsed.length, 1);
  assert.equal(epaParsed[0].program, 'SEMS');
  const wqpParsed = soilProxy.parseWqpCsvSamples(
    'ActivityStartDate,ActivityMediaName,MonitoringLocationIdentifier,CharacteristicName,ResultMeasureValue,ResultMeasure/MeasureUnitCode,OrganizationFormalName\n2026-10-01,Soil,LOC-1,Lead,42.5,mg/kg,USGS\n',
    10
  );
  assert.equal(wqpParsed.length, 1);
  assert.equal(wqpParsed[0].characteristic, 'Lead');
  assert.equal(wqpParsed[0].value, 42.5);
  console.log('[PASS] Netlify soil-intel.js proxy parsers (SoilGrids, EPA FRS, WQP CSV) verified');

  // SoilContaminationEngine tests
  const {
    GLOBAL_HISTORICAL_SOIL_SITES,
    parseSoilGridsResponse,
    parseOpenMeteoSoilPhysicsPayload,
    computeSoilContaminantMobility,
  } = require(path.join(compiledRoot, 'lib/intelligence/soilContaminationEngine.js'));
  const regions = new Set(GLOBAL_HISTORICAL_SOIL_SITES.map((s) => s.region));
  for (const r of ['NORTH_AMERICA', 'EUROPE', 'ASIA', 'AFRICA', 'SOUTH_AMERICA', 'OCEANIA', 'ARCTIC_EURASIA']) {
    assert.ok(regions.has(r), `Expected global soil registry to cover region ${r}`);
  }
  const chem = parseSoilGridsResponse(sgProxyParsed);
  const phys = parseOpenMeteoSoilPhysicsPayload(
    {
      current: { time: '2026-12-23T12:00' },
      hourly: {
        time: ['2026-12-23T12:00'],
        soil_temperature_0cm: [12],
        soil_temperature_6cm: [11],
        soil_temperature_18cm: [10],
        soil_temperature_54cm: [9],
        soil_moisture_0_to_1cm: [0.39],
        soil_moisture_1_to_3cm: [0.38],
        soil_moisture_3_to_9cm: [0.36],
        soil_moisture_9_to_27cm: [0.32],
        soil_moisture_27_to_81cm: [0.28],
        precipitation: [18.5],
      },
    },
    {
      daily: { time: ['2026-12-20', '2026-12-21'], precipitation_sum: [5.0, 12.0] },
      hourly: { soil_moisture_0_to_7cm: [0.25, 0.35], soil_temperature_0_to_7cm: [10, 12] },
    }
  );
  assert.ok(phys && phys.precip24hMm === 18.5 && phys.archive30d?.totalPrecipMm === 17);
  const mob = computeSoilContaminantMobility({ chemistry: chem, physics: phys, nearestSiteKm: 8.5 });
  assert.equal(mob.heavyMetalMobility, 'severe'); // pH 5.2 + low CEC + high sand
  assert.equal(mob.pfasSolventLeachingRisk, 'severe'); // high sand + low SOC + moist
  assert.equal(mob.activeRunoffMobilization, true);
  console.log('[PASS] SoilContaminationEngine (7-region registry, SoilGrids, 4-depth/30d physics, mobility scoring) verified');

  // Embeddable SPHINX config & snippet generator tests
  const {
    parseSphinxEmbedParams,
    buildSphinxEmbedUrl,
    buildSphinxFullLaunchUrl,
    generateSphinxEmbedSnippets,
    computeEmbedLayout,
  } = require(path.join(compiledRoot, 'lib/embed/sphinxEmbedConfig.js'));

  const parsedEmbed = parseSphinxEmbedParams(
    '?lat=36.17&lon=-115.14&label=Las%20Vegas&preset=homebuyer&mode=compact&color=%2310b981&position=bottom-left&siteName=HomeCheck'
  );
  assert.equal(parsedEmbed.lat, 36.17);
  assert.equal(parsedEmbed.lon, -115.14);
  assert.equal(parsedEmbed.preset, 'homebuyer');
  assert.equal(parsedEmbed.mode, 'compact');
  assert.equal(parsedEmbed.accentColor, '#10b981');
  assert.equal(parsedEmbed.position, 'bottom-left');
  assert.equal(parsedEmbed.siteName, 'HomeCheck');

  // Invalid coords & invalid preset sanitize safely without defaulting to Kansas
  const badEmbed = parseSphinxEmbedParams('?lat=999&lon=abc&preset=bogus&color=red');
  assert.equal(badEmbed.lat, null);
  assert.equal(badEmbed.lon, null);
  assert.equal(badEmbed.preset, 'all');
  assert.equal(badEmbed.accentColor, '#06b6d4');

  const embedUrl = buildSphinxEmbedUrl({ lat: 36.17, lon: -115.14, preset: 'solar', label: 'Vegas' }, 'https://sentaient.com');
  assert.ok(embedUrl.startsWith('https://sentaient.com/embed/sphinx?'));
  assert.ok(embedUrl.includes('preset=solar'));

  const fullUrl = buildSphinxFullLaunchUrl({ lat: 36.17, lon: -115.14, label: 'Home', saveHome: true, openAlerts: true });
  assert.ok(fullUrl.includes('saveHome=1') && fullUrl.includes('openAlerts=1'));

  const snips = generateSphinxEmbedSnippets({ preset: 'weather', mode: 'map', lat: 36.17, lon: -115.14 });
  assert.ok(snips.scriptSnippet.includes('sphinx-embed.js') && snips.scriptSnippet.includes('data-sphinx-preset="weather"'));
  assert.ok(snips.iframeSnippet.includes('/embed/sphinx?') && snips.iframeSnippet.includes('allow="geolocation"'));

  // Dynamic 3-size embed layout calculations (compact / tall / fullscreen)
  const tallFit = computeEmbedLayout({
    containerHeight: 900,
    fixedChromeHeight: 170,
    tabContentHeight: 320,
    hostWindowMode: 'tall',
  });
  assert.equal(tallFit.hasOverflow, false);
  assert.ok(tallFit.mapHeight >= 210 && tallFit.mapHeight <= 360, `Expected tall mapHeight in 210..360, got ${tallFit.mapHeight}`);

  const compactFit = computeEmbedLayout({
    containerHeight: 720,
    fixedChromeHeight: 170,
    tabContentHeight: 300,
    hostWindowMode: 'compact',
  });
  assert.equal(compactFit.hasOverflow, false);
  assert.equal(compactFit.mapHeight, 226);

  const shortOverflow = computeEmbedLayout({
    containerHeight: 480,
    fixedChromeHeight: 170,
    tabContentHeight: 350,
    hostWindowMode: 'compact',
  });
  assert.equal(shortOverflow.hasOverflow, true);
  assert.ok(shortOverflow.mapHeight >= 150, `Expected short mapHeight >= 150, got ${shortOverflow.mapHeight}`);

  // Full Map / Full Data / Custom drag split modes across all 3 window sizes (compact, tall, fullscreen)
  for (const wMode of ['compact', 'tall', 'fullscreen']) {
    const mapFull = computeEmbedLayout({
      containerHeight: 800,
      fixedChromeHeight: 200,
      tabContentHeight: 320,
      hostWindowMode: wMode,
      paneMode: 'map_full',
    });
    assert.equal(mapFull.mapHeight, 600, `${wMode} map_full must fill full available height`);
    assert.equal(mapFull.bodyHeight, 0);
    assert.equal(mapFull.hasOverflow, false);
    assert.equal(mapFull.effectivePaneMode, 'map_full');

    const dataFull = computeEmbedLayout({
      containerHeight: 800,
      fixedChromeHeight: 200,
      tabContentHeight: 320,
      hostWindowMode: wMode,
      paneMode: 'data_full',
    });
    assert.equal(dataFull.mapHeight, 0, `${wMode} data_full must collapse map to 0`);
    assert.equal(dataFull.bodyHeight, 600);
    assert.equal(dataFull.hasOverflow, false);
    assert.equal(dataFull.effectivePaneMode, 'data_full');
  }

  const customHigh = computeEmbedLayout({
    containerHeight: 800,
    fixedChromeHeight: 200,
    tabContentHeight: 320,
    hostWindowMode: 'tall',
    paneMode: 'custom',
    manualSplitRatio: 0.7,
  });
  assert.equal(customHigh.mapHeight, 420);
  assert.equal(customHigh.bodyHeight, 180);
  assert.equal(customHigh.hasOverflow, true);

  const customLow = computeEmbedLayout({
    containerHeight: 800,
    fixedChromeHeight: 200,
    tabContentHeight: 320,
    hostWindowMode: 'compact',
    paneMode: 'custom',
    manualSplitRatio: 0.25,
  });
  assert.equal(customLow.mapHeight, 150);
  assert.equal(customLow.bodyHeight, 450);
  assert.equal(customLow.hasOverflow, false);
  console.log('[PASS] SphinxEmbedConfig (params, sanitizer, URLs, snippets, dynamic 3-size layout + drag/full modes) verified');

  // Embedded Chatbot Analytics Engine tests (window.sphinx / window.sphinxAnalytics + MayaConcierge bridge)
  const sentPayloads = [];
  const fakeListeners = {};
  const fakeWindow = {
    location: { hostname: 'sentaient.com', pathname: '/sphinx', search: '' },
    addEventListener: () => {},
    MayaConcierge: {
      on: (name, cb) => {
        fakeListeners[name] = fakeListeners[name] || [];
        fakeListeners[name].push(cb);
      },
      off: () => {},
    },
  };
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  globalThis.window = fakeWindow;
  globalThis.document = { visibilityState: 'visible', addEventListener: () => {} };

  const { sphinxChatbotAnalytics } = require(path.join(compiledRoot, 'lib/analytics/sphinxChatbotAnalytics.js'));
  sphinxChatbotAnalytics.reset();
  sphinxChatbotAnalytics.init({
    appId: 'sphinx',
    endpoint: '/api/analytics',
    transport: (url, body, useBeacon) => {
      sentPayloads.push({ url, body, useBeacon });
    },
  });

  // Verify global window.sphinx & window.sphinxAnalytics objects
  assert.ok(fakeWindow.sphinx && typeof fakeWindow.sphinx.trackQuery === 'function');
  assert.ok(fakeWindow.sphinx.analytics && typeof fakeWindow.sphinx.analytics.getSnapshot === 'function');
  assert.ok(fakeWindow.sphinxAnalytics === fakeWindow.sphinx.analytics);

  // Track lifecycle & metrics across SPHINX bots
  sphinxChatbotAnalytics.trackOpen('maya_3d_copilot', { city: 'Las Vegas' });
  sphinxChatbotAnalytics.trackQuery('maya_3d_copilot', {
    query: 'Contact user@example.com about solar storm',
    deepResearch: true,
    inputMethod: 'voice',
  });
  sphinxChatbotAnalytics.trackTurnCompleted('maya_3d_copilot', {
    latencyMs: 420,
    sourcesCount: 2,
    actionsCount: 1,
    actionTypes: ['FLY_TO'],
    voiceSpoken: true,
    deepResearch: true,
  });
  sphinxChatbotAnalytics.trackTurnCompleted('maya_3d_copilot', {
    latencyMs: 580,
    sourcesCount: 1,
    actionsCount: 0,
    voiceSpoken: false,
  });
  sphinxChatbotAnalytics.trackActionExecuted('maya_3d_copilot', { actionType: 'FLY_TO', ok: true });
  sphinxChatbotAnalytics.trackVoiceEvent('maya_3d_copilot', 'tts_start', { voice: 'maya' });
  sphinxChatbotAnalytics.trackVoiceEvent('maya_3d_copilot', 'tts_end', { voice: 'maya' });
  sphinxChatbotAnalytics.trackPromptSelected('sphinx_tactical_ai', { label: 'Active hazards', query: 'Active hazards' });
  sphinxChatbotAnalytics.trackError('sphinx_tactical_ai', { type: 'ai_timeout', message: 'Timeout after 8s', stage: 'query' });
  sphinxChatbotAnalytics.trackEmbedEvent('embed_profile_saved', { label: 'Home' });
  sphinxChatbotAnalytics.trackClose('maya_3d_copilot');

  // Attach MayaConcierge bridge and emit synthetic events
  assert.equal(sphinxChatbotAnalytics.attachMayaConciergeBridge(fakeWindow), true);
  assert.equal(sphinxChatbotAnalytics.attachMayaConciergeBridge(fakeWindow), true); // idempotent
  (fakeListeners.open || []).forEach((fn) => fn({ appId: 'sphinx' }));
  (fakeListeners.query || []).forEach((fn) => fn({ query: 'Check wildfire perimeter', workflowMode: 'concierge' }));
  (fakeListeners['turn-completed'] || []).forEach((fn) => fn({ latencyMs: 300, mode: 'gemini', modelUsed: 'gemini-3-flash', actionsCount: 1, success: true }));
  (fakeListeners['speaking-start'] || []).forEach((fn) => fn({ appId: 'sphinx' }));
  (fakeListeners['speaking-end'] || []).forEach((fn) => fn({ appId: 'sphinx' }));
  (fakeListeners['action-executed'] || []).forEach((fn) => fn({ actionName: 'fly_to', ok: true }));
  (fakeListeners.error || []).forEach((fn) => fn({ type: 'bridge_err', message: 'Bridge hiccup' }));
  (fakeListeners.close || []).forEach((fn) => fn({ appId: 'sphinx' }));

  const botSnap = sphinxChatbotAnalytics.getSnapshot();
  assert.equal(botSnap.totals.opens, 2);
  assert.equal(botSnap.totals.queries, 2);
  assert.equal(botSnap.totals.deepResearchQueries, 1);
  assert.equal(botSnap.totals.completedTurns, 3);
  assert.equal(botSnap.totals.avgLatencyMs, Math.round((420 + 580 + 300) / 3));
  assert.equal(botSnap.totals.actionsExecuted, 2);
  assert.equal(botSnap.totals.ttsSpokenCount, 2);
  assert.equal(botSnap.totals.quickPromptClicks, 1);
  assert.equal(botSnap.totals.errors, 2);
  assert.ok(botSnap.bots.maya_3d_copilot.recentTopics[0].includes('[redacted-email]'));
  assert.equal(botSnap.bots.maya_concierge_embed.queries, 1);
  assert.equal(botSnap.bots.maya_concierge_embed.completedTurns, 1);
  assert.equal(botSnap.bots.maya_concierge_embed.actionsExecuted, 1);
  assert.ok(botSnap.recentEvents.some((e) => e.eventName === 'embed_profile_saved'));
  assert.ok(sentPayloads.length >= 12);
  assert.ok(sentPayloads.every((p) => p.url === '/api/analytics' && p.body && p.body.payload && p.body.payload.appId === 'sphinx'));
  assert.ok(sentPayloads.some((p) => p.body.type === 'intent_event' && p.body.payload.eventName === 'maya_turn_completed'));
  assert.ok(sentPayloads.some((p) => p.body.type === 'error_incident' && p.body.payload.botId === 'sphinx_tactical_ai'));

  // Verify localStorage persistence parity keys
  assert.ok(globalThis.localStorage.getItem('sphinx_chatbot_analytics_v1'));
  assert.ok(globalThis.localStorage.getItem('sentaient_analytics_feature_usage'));
  const parsedFeatures = JSON.parse(globalThis.localStorage.getItem('sentaient_analytics_feature_usage'));
  assert.ok(parsedFeatures['sphinx::maya_query'] && parsedFeatures['sphinx::maya_query'].count === 2);
  assert.ok(parsedFeatures['sphinx::maya_turn_completed'] && parsedFeatures['sphinx::maya_turn_completed'].count === 3);

  globalThis.window = prevWindow;
  globalThis.document = prevDocument;
  console.log('[PASS] SphinxChatbotAnalytics (window.sphinx, PII sanitization, latency avg, MayaConcierge bridge, storage & /api/analytics parity) verified');

  // GeocodingEngine tests (zero US assumption, timezone-first inference, intl postal formats, dedup, radar maxzoom=7)
  const {
    inferUserCountry,
    detectPostalQuery,
    rankAndDeduplicateSuggestions,
    searchLocationsComprehensive,
  } = require(path.join(compiledRoot, 'lib/geo/geocodingEngine.js'));

  assert.equal(inferUserCountry({ languages: ['en'], timeZone: 'UTC' }), null, 'Must never default to US when indeterminate');
  assert.equal(inferUserCountry({ languages: ['en-US'], timeZone: 'Europe/Berlin' }), 'DE', 'Timezone must beat en-US browser UI');
  assert.equal(inferUserCountry({ languages: ['en-US'], timeZone: 'Asia/Tokyo' }), 'JP');
  assert.equal(inferUserCountry({ languages: ['en-US'], timeZone: 'America/Sao_Paulo' }), 'BR');
  assert.equal(inferUserCountry({ languages: ['en-GB'], timeZone: 'UTC' }), 'GB');
  assert.equal(inferUserCountry({ languages: ['en-US'], timeZone: 'America/Los_Angeles' }), 'US');

  // Ambiguous numeric postal codes must NEVER force US
  const pDe = detectPostalQuery('10115', 'DE');
  assert.deepEqual(pDe.zippopotamCountries, ['DE']);
  assert.equal(pDe.nominatimCountry, 'DE');
  const pGlobal = detectPostalQuery('89501', null);
  assert.deepEqual(pGlobal.zippopotamCountries, []);
  assert.equal(pGlobal.nominatimCountry, null);

  // Format-specific international postal codes override inferredCountry
  assert.equal(detectPostalQuery('SW1A 1AA', 'US').nominatimCountry, 'GB');
  assert.equal(detectPostalQuery('M5V 3L9', 'DE').nominatimCountry, 'CA');
  assert.equal(detectPostalQuery('100-0001', null).nominatimCountry, 'JP');
  assert.equal(detectPostalQuery('01310-100', null).nominatimCountry, 'BR');
  assert.equal(detectPostalQuery('1012 JS', null).nominatimCountry, 'NL');
  assert.equal(detectPostalQuery('00-001', null).nominatimCountry, 'PL');

  // Partial / prefix postal detection
  const pPrefix3 = detectPostalQuery('895', 'US');
  assert.equal(pPrefix3.isPostal, true);
  assert.equal(pPrefix3.isPostalPrefix, true);
  const pUkOut = detectPostalQuery('SW1A', 'US');
  assert.equal(pUkOut.isPostal, true);
  assert.equal(pUkOut.isPostalPrefix, true);
  assert.equal(pUkOut.nominatimCountry, 'GB');
  const pCaFsa = detectPostalQuery('M5V', 'DE');
  assert.equal(pCaFsa.isPostal, true);
  assert.equal(pCaFsa.isPostalPrefix, true);
  assert.equal(pCaFsa.nominatimCountry, 'CA');

  // Entity-aware deduplication must keep distinct nearby ZIPs & POIs while collapsing true duplicates
  const dedupInput = [
    { id: 'zip-1', name: 'Reno, NV 89501', context: 'Reno, Nevada, United States', lat: 39.5261, lon: -119.8127, city: 'Reno', state: 'Nevada', country: 'United States', countryCode: 'US', postcode: '89501', category: 'postal', icon: '📮', source: 'zippopotam' },
    { id: 'arc-1', name: 'Reno, NV 89501', context: 'Reno, Nevada, United States', lat: 39.5265, lon: -119.8130, city: 'Reno', state: 'Nevada', country: 'United States', countryCode: 'US', postcode: '89501', category: 'postal', icon: '📮', source: 'arcgis' },
    { id: 'nom-1', name: 'Reno, Nevada 89501', context: 'Washoe County, Nevada, United States', lat: 39.5270, lon: -119.8132, city: 'Reno', state: 'Nevada', country: 'United States', countryCode: 'US', postcode: '89501', category: 'postal', icon: '📮', source: 'nominatim' },
    { id: 'zip-2', name: 'Reno, NV 89502', context: 'Reno, Nevada, United States', lat: 39.5130, lon: -119.7980, city: 'Reno', state: 'Nevada', country: 'United States', countryCode: 'US', postcode: '89502', category: 'postal', icon: '📮', source: 'arcgis' },
    { id: 'poi-1', name: 'Downtown Reno', context: 'Reno, Nevada, United States, 89501', lat: 39.5320, lon: -119.8190, city: 'Reno', state: 'Nevada', country: 'United States', countryCode: 'US', postcode: '89501', category: 'location', icon: '📍', source: 'photon' },
  ];
  const deduped = rankAndDeduplicateSuggestions(dedupInput, '89501', { inferredCountry: 'US', limit: 20 });
  assert.equal(deduped.length, 3, `Expected 3 distinct items (89501, 89502, Downtown Reno), got ${deduped.length}`);
  assert.equal(deduped.filter((r) => r.category === 'postal' && r.postcode === '89501').length, 1, 'Duplicate 89501 postal hits must collapse to 1');
  assert.ok(deduped.some((r) => r.postcode === '89502'), 'Distinct nearby ZIP 89502 (~1.8 km away) must NOT be collapsed');
  assert.ok(deduped.some((r) => r.name === 'Downtown Reno'), 'Distinct nearby POI (~1.2 km away) must NOT be collapsed');

  const mockGeoFetch = async (url) => {
    const okJson = (obj) => ({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => obj,
    });
    if (url.includes('api.zippopotam.us/de/10115')) {
      return okJson({
        'post code': '10115',
        country: 'Germany',
        places: [{ 'place name': 'Berlin', state: 'Berlin', 'state abbreviation': 'BE', latitude: '52.532', longitude: '13.384' }],
      });
    }
    if (url.includes('api.zippopotam.us/us/89501')) {
      return okJson({
        'post code': '89501',
        country: 'United States',
        places: [{ 'place name': 'Reno', state: 'Nevada', 'state abbreviation': 'NV', latitude: '39.5261', longitude: '-119.8127' }],
      });
    }
    if (url.includes('nominatim.openstreetmap.org') && url.includes('q=10115')) {
      return okJson([
        { place_id: 10, lat: '40.71', lon: '-74.00', address: { city: 'New York', state: 'New York', country: 'United States', country_code: 'us', postcode: '10115' } },
      ]);
    }
    if (url.includes('nominatim.openstreetmap.org') && url.includes('q=89501')) {
      return okJson([
        { place_id: 1, lat: '39.527', lon: '-119.813', address: { city: 'Reno', state: 'Nevada', county: 'Washoe County', country: 'United States', country_code: 'us', postcode: '89501' } },
        { place_id: 2, lat: '51.05', lon: '13.73', address: { city: 'Dresden', state: 'Saxony', country: 'Germany', country_code: 'de', postcode: '89501' } },
        { place_id: 3, lat: '20.67', lon: '-103.35', address: { city: 'Guadalajara', state: 'Jalisco', country: 'Mexico', country_code: 'mx', postcode: '89501' } },
      ]);
    }
    if (url.includes('geocoding-api.open-meteo.com')) {
      return okJson({
        results: [
          { id: 9, name: 'Paris Suburb', admin1: 'Ile-de-France', country: 'France', country_code: 'FR', latitude: 48.85, longitude: 2.35, postcodes: ['89501'], population: 50000 },
        ],
      });
    }
    if (url.includes('photon.komoot.io')) {
      return okJson({ features: [] });
    }
    return { ok: false, headers: { get: () => 'text/plain' }, json: async () => null };
  };

  // German user searching 10115 gets Berlin (DE) #1 over New York (US)
  const deResults = await searchLocationsComprehensive('10115', {
    inferredCountry: 'DE',
    limit: 20,
    fetchFn: mockGeoFetch,
  });
  assert.equal(deResults[0].countryCode, 'DE');
  assert.ok(deResults[0].name.includes('Berlin'));
  assert.ok(deResults.some((r) => r.countryCode === 'US'), 'Expected US match still included globally');

  // US user searching 89501 gets Reno (US) #1 over DE/MX/FR
  const geoResults = await searchLocationsComprehensive('89501', {
    inferredCountry: 'US',
    limit: 20,
    fetchFn: mockGeoFetch,
  });
  assert.ok(geoResults.length >= 4, `Expected >=4 results, got ${geoResults.length}`);
  assert.equal(geoResults[0].countryCode, 'US');
  assert.ok(geoResults[0].name.includes('Reno') && geoResults[0].name.includes('89501'));
  const usRenoCount = geoResults.filter((r) => r.countryCode === 'US' && r.name.includes('Reno')).length;
  assert.equal(usRenoCount, 1, `Expected 1 deduplicated Reno US hit, got ${usRenoCount}`);
  const countries = new Set(geoResults.map((r) => r.countryCode));
  assert.ok(countries.has('DE') && countries.has('MX') && countries.has('FR'), 'Expected global results DE, MX, FR');

  // Proxy integration test: skips direct fallback when /api/geocode returns >= 4 hits
  const fallbackCalled = [];
  const proxyFetch = async (url) => {
    if (url.startsWith('/api/geocode?')) {
      return {
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({
          ok: true,
          results: [
            { id: 'a1', name: 'Reno, NV 89501', context: 'Nevada, United States', lat: 39.526, lon: -119.813, countryCode: 'US', postcode: '89501', category: 'postal', icon: '📮', source: 'arcgis' },
            { id: 'a2', name: 'Reno, NV 89502', context: 'Nevada, United States', lat: 39.513, lon: -119.798, countryCode: 'US', postcode: '89502', category: 'postal', icon: '📮', source: 'arcgis' },
            { id: 'a3', name: '8950, Heuvelland', context: 'Belgium', lat: 50.77, lon: 2.83, countryCode: 'BE', postcode: '8950', category: 'postal', icon: '📮', source: 'arcgis' },
            { id: 'a4', name: '8950, Stainach-Pürgg', context: 'Austria', lat: 47.53, lon: 14.10, countryCode: 'AT', postcode: '8950', category: 'postal', icon: '📮', source: 'arcgis' },
          ],
        }),
      };
    }
    fallbackCalled.push(url);
    return { ok: false, headers: { get: () => 'text/plain' }, json: async () => null };
  };
  const proxyRes = await searchLocationsComprehensive('8950', {
    inferredCountry: 'US',
    limit: 20,
    proxyUrl: '/api/geocode',
    fetchFn: proxyFetch,
  });
  assert.equal(proxyRes.length, 4);
  assert.equal(proxyRes[0].countryCode, 'US');
  assert.equal(fallbackCalled.length, 0, 'Must skip direct fallback when proxy returns >= 4 hits');

  // Verify netlify/functions/geocode.js helper exports
  const geocodeFn = require(path.join(repoRoot, 'netlify/functions/geocode.js'));
  assert.equal(geocodeFn.iso2ToIso3('US'), 'USA');
  assert.equal(geocodeFn.iso3ToIso2('DEU'), 'DE');
  const zUs = geocodeFn.selectZippopotamCountries('89501', 'US');
  assert.equal(zUs.countries[0], 'US');
  assert.ok(zUs.countries.length >= 6, 'Expected multi-country 5-digit zippopotam fan-out');
  const zNull = geocodeFn.selectZippopotamCountries('10115', null);
  assert.ok(zNull.countries.length >= 6 && zNull.countries.includes('DE') && zNull.countries.includes('US'));

  // Verify tileZoomGuard prevents RainViewer "Zoom Level Not Supported", NASA GIBS HTTP 400, and Esri Dark Gray placeholders
  const {
    guardTileRequestUrl,
    RAINVIEWER_RADAR_MAX_ZOOM,
    RAINVIEWER_SATELLITE_MAX_ZOOM,
    TRANSPARENT_TILE_DATA_URL,
  } = require(path.join(compiledRoot, 'lib/maps/tileZoomGuard.js'));

  assert.equal(RAINVIEWER_RADAR_MAX_ZOOM, 7);
  assert.equal(RAINVIEWER_SATELLITE_MAX_ZOOM, 5);
  assert.equal(
    guardTileRequestUrl('https://tilecache.rainviewer.com/v2/radar/abc/256/7/21/48/2/1_1.png'),
    'https://tilecache.rainviewer.com/v2/radar/abc/256/7/21/48/2/1_1.png'
  );
  assert.equal(
    guardTileRequestUrl('https://tilecache.rainviewer.com/v2/radar/abc/512/7/21/48/2/1_1.png'),
    'https://tilecache.rainviewer.com/v2/radar/abc/512/7/21/48/2/1_1.png'
  );
  assert.equal(
    guardTileRequestUrl('https://tilecache.rainviewer.com/v2/radar/abc/512/8/42/97/2/1_1.png'),
    TRANSPARENT_TILE_DATA_URL
  );
  assert.equal(
    guardTileRequestUrl('https://tilecache.rainviewer.com/v2/radar/abc/256/12/675/1555/2/1_1.png'),
    TRANSPARENT_TILE_DATA_URL
  );
  assert.equal(
    guardTileRequestUrl('https://tilecache.rainviewer.com/v2/satellite/abc/512/5/5/12/0/1_1.png'),
    'https://tilecache.rainviewer.com/v2/satellite/abc/512/5/5/12/0/1_1.png'
  );
  assert.equal(
    guardTileRequestUrl('https://tilecache.rainviewer.com/v2/satellite/abc/512/6/10/24/0/1_1.png'),
    TRANSPARENT_TILE_DATA_URL
  );
  assert.equal(
    guardTileRequestUrl('https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/2026-12-25/GoogleMapsCompatible_Level9/9/194/85.jpg'),
    'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/2026-12-25/GoogleMapsCompatible_Level9/9/194/85.jpg'
  );
  assert.equal(
    guardTileRequestUrl('https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/2026-12-25/GoogleMapsCompatible_Level9/10/389/171.jpg'),
    TRANSPARENT_TILE_DATA_URL
  );
  assert.equal(
    guardTileRequestUrl('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/16/24899/10956'),
    'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/16/24899/10956'
  );
  assert.equal(
    guardTileRequestUrl('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/17/49798/21912'),
    TRANSPARENT_TILE_DATA_URL
  );

  // Verify RainViewer radar/clouds sources in SphinxEmbedWidget & SphinxMap use tileSize={512}, maxzoom constants, and guardTileRequestUrl
  const embedSrcText = fs.readFileSync(path.join(repoRoot, 'sphinx/sphinx-dashboard/src/components/SphinxEmbedWidget.tsx'), 'utf8');
  assert.ok(
    embedSrcText.includes('id="embed-rain-source"') &&
      embedSrcText.includes('tileSize={512}') &&
      embedSrcText.includes('maxzoom={RAINVIEWER_RADAR_MAX_ZOOM}') &&
      embedSrcText.includes('guardTileRequestUrl'),
    'embed-rain-source must use tileSize={512}, RAINVIEWER_RADAR_MAX_ZOOM, and guardTileRequestUrl'
  );
  const mapSrcText = fs.readFileSync(path.join(repoRoot, 'sphinx/sphinx-dashboard/src/components/SphinxMap.tsx'), 'utf8');
  assert.ok(
    mapSrcText.includes('id="weather-radar"') &&
      mapSrcText.includes('tileSize={512}') &&
      mapSrcText.includes('maxzoom={RAINVIEWER_RADAR_MAX_ZOOM}') &&
      mapSrcText.includes('guardTileRequestUrl'),
    'weather-radar must use tileSize={512}, RAINVIEWER_RADAR_MAX_ZOOM, and guardTileRequestUrl'
  );
  assert.ok(
    mapSrcText.includes('id="weather-clouds"') && mapSrcText.includes('maxzoom={RAINVIEWER_SATELLITE_MAX_ZOOM}'),
    'weather-clouds must declare maxzoom={RAINVIEWER_SATELLITE_MAX_ZOOM}'
  );
  const swText = fs.readFileSync(path.join(repoRoot, 'sphinx/sphinx-dashboard/public/sw.js'), 'utf8');
  assert.ok(
    swText.includes('sphinx-grid-down-v5') && swText.includes('rainviewer.com') && swText.includes('noaa-weather-modification.json'),
    'sw.js must be bumped to sphinx-grid-down-v5, precache NOAA registry, and bypass rainviewer.com'
  );

  // Verify zero direct photon.komoot.io/api/ bypasses outside geocodingEngine.ts
  for (const relPath of [
    'sphinx/sphinx-dashboard/src/components/DirectionsPanel.tsx',
    'sphinx/sphinx-dashboard/src/components/CityCrimePanel.tsx',
    'sphinx/sphinx-dashboard/src/components/SphinxMap.tsx',
    'sphinx/sphinx-dashboard/src/lib/maya/mayaJarvisEngine.ts',
    'sphinx/sphinx-dashboard/src/lib/intelligence/historicalWeatherEngine.ts',
    'sphinx/sphinx-dashboard/src/components/GeocodingSearch.tsx',
  ]) {
    const content = fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
    assert.ok(!content.includes('photon.komoot.io/api/'), `${relPath} must route forward geocoding through geocodingEngine.ts`);
  }
  console.log('[PASS] GeocodingEngine (zero US assumption, entity-aware dedup, prefix postal, /api/geocode proxy, radar maxzoom=7, unified app-wide routing) verified');
}

// ── NOAA Weather Modification Registry & Alerts Tests ────────────────────────
{
  const wmJsonPath = path.join(repoRoot, 'netlify/functions/data/noaa-weather-modification.json');
  const wmPublicPath = path.join(repoRoot, 'sphinx/sphinx-dashboard/public/data/noaa-weather-modification.json');
  assert.ok(fs.existsSync(wmJsonPath) && fs.existsSync(wmPublicPath), 'Both NOAA weather mod JSON copies must exist');
  const wmDataset = JSON.parse(fs.readFileSync(wmJsonPath, 'utf8'));
  assert.ok(wmDataset.records.length >= 1250, `Expected >=1250 NOAA records, got ${wmDataset.records.length}`);
  assert.ok(wmDataset.stats.minYear <= 1999 && wmDataset.stats.maxYear >= 2026, 'Expected NOAA year range 1999..2026');
  const badUrl = wmDataset.records.find(
    (r) => r.noaaUrl && !/^https:\/\/library\.(?:oarcloud\.)?noaa\.gov/i.test(r.noaaUrl)
  );
  assert.ok(!badUrl, `Unexpected non-HTTPS NOAA URL: ${badUrl?.noaaUrl}`);

  const {
    filterWeatherModRecords,
    computeCrossFilteredFacets,
    computeEntityLeaderboards,
    buildPlainEnglishSummary,
    summarizeNearbyWeatherMod,
    buildWeatherModGeoJson,
    exportWeatherModCsv,
    encodeWeatherModUrlParams,
    decodeWeatherModUrlParams,
    US_STATE_WEATHER_MOD_LEGISLATION,
    linkAgentToChemicalInfo,
  } = require(path.join(compiledRoot, 'lib/intelligence/weatherModificationEngine.js'));

  const refNow = new Date('2026-12-30T20:00:00Z');
  const silverRows = filterWeatherModRecords(wmDataset.records, { q: 'silver iodide' }, refNow);
  assert.ok(silverRows.length > 100, `Expected >100 silver iodide records, got ${silverRows.length}`);
  assert.ok(linkAgentToChemicalInfo('Silver Iodide')?.chemicalProfileId === 'silver_iodide');

  const facets = computeCrossFilteredFacets(wmDataset.records, { states: ['UT'] }, refNow);
  assert.ok((facets.stateCounts.CA || 0) > 200, 'Cross-filter state counts should ignore active state filter');
  assert.ok((facets.yearCounts[2025] || 0) > 0, 'Annual chart counts should include 2025');

  const boards = computeEntityLeaderboards(wmDataset.records);
  assert.ok(boards.topContractors.length > 0 && boards.topAgents.length > 0, 'Leaderboards should be populated');

  const summaryStr = buildPlainEnglishSummary(silverRows[0]);
  assert.ok(summaryStr.length > 20 && summaryStr.includes(silverRows[0].stateName), 'Plain-English summary should include state name');

  const slcNearby = summarizeNearbyWeatherMod(wmDataset.records, 40.7608, -111.891, 160, refNow);
  assert.ok(slcNearby.activeNearbyCount > 0, 'Expected active Utah cloud-seeding filings near Salt Lake City');
  assert.equal(US_STATE_WEATHER_MOD_LEGISLATION.TN.status, 'ban_enacted');
  assert.equal(US_STATE_WEATHER_MOD_LEGISLATION.FL.status, 'ban_enacted');
  assert.equal(US_STATE_WEATHER_MOD_LEGISLATION.ME.status, 'bills_failed');

  const geoJson = buildWeatherModGeoJson(wmDataset.records, refNow);
  assert.ok(geoJson.features.length > 20, 'GeoJSON should cluster basin target zones');

  const csvOut = exportWeatherModCsv(silverRows.slice(0, 5));
  assert.ok(csvOut.startsWith('NOAA Number,Project Title,State,') && csvOut.split('\n').length === 6);

  const enc = encodeWeatherModUrlParams({ q: 'silver iodide', states: ['UT', 'CO'], yearFrom: 2020, activeOnly: true });
  const dec = decodeWeatherModUrlParams(enc);
  assert.equal(dec.q, 'silver iodide');
  assert.deepEqual(dec.states, ['UT', 'CO']);
  assert.equal(dec.yearFrom, 2020);
  assert.equal(dec.activeOnly, true);

  // Netlify API endpoint handler tests
  const wmApi = require(path.join(repoRoot, 'netlify/functions/weather-modification.js'));
  const apiAll = await wmApi.handler({ httpMethod: 'GET', queryStringParameters: { q: 'silver iodide', limit: '10' } });
  assert.equal(apiAll.statusCode, 200);
  const apiAllJson = JSON.parse(apiAll.body);
  assert.ok(apiAllJson.totalMatched > 100 && apiAllJson.records.length === 10);

  const apiNearby = await wmApi.handler({ httpMethod: 'GET', queryStringParameters: { mode: 'nearby', lat: '40.7608', lon: '-111.8910', radiusKm: '160' } });
  assert.equal(apiNearby.statusCode, 200);
  const apiNearbyJson = JSON.parse(apiNearby.body);
  assert.ok(apiNearbyJson.activeNearbyCount > 0);

  const apiCsv = await wmApi.handler({ httpMethod: 'GET', queryStringParameters: { q: 'silver iodide', limit: '3', format: 'csv' } });
  assert.equal(apiCsv.statusCode, 200);
  assert.ok(apiCsv.headers['Content-Type'].includes('text/csv') && apiCsv.body.startsWith('NOAA Number,'));

  // Background alert monitors trigger 'weather_modification'
  const wmMockProfile = {
    profileId: 'wm-test-prof',
    backgroundMonitoringEnabled: true,
    homeLocation: { lat: 40.7608, lon: -111.891 },
    timezone: 'America/Denver',
    prefs: {
      enabled: true,
      channels: { web_push: { enabled: true, endpoint: 'https://example.test/push', keys: { p256dh: 'x', auth: 'y' } } },
      rules: { weather_modification: { enabled: true, minSeverity: 'low', radiusKm: 160 } },
    },
    monitorState: {},
  };
  const wmMockRec = [
    {
      id: 'noaa-test-ut-1',
      noaaNumber: '2027UTSC-1',
      title: 'Six Creeks Utah',
      stateCode: 'UT',
      lat: 40.66,
      lon: -111.72,
      startDateIso: '2026-10-01',
      endDateIso: '2027-05-31',
      rawDateRange: '10/01/2026-05/31/2027',
      documentType: 'Initial or interim report',
      agents: ['Silver Iodide'],
    },
  ];
  const { evaluateProfileInBackground } = require(path.join(repoRoot, 'netlify/functions/lib/alertMonitorEngine.js'));
  const { evaluateProfileInBackground: evaluateCore } = await import(
    pathToFileURL(path.join(repoRoot, 'sphinx/sphinx-core/lib/alertMonitor.mjs')).href
  );
  for (const [label, fn] of [['netlify', evaluateProfileInBackground], ['sphinx-core', evaluateCore]]) {
    const out = await fn(JSON.parse(JSON.stringify(wmMockProfile)), {
      now: refNow,
      mockFeeds: { weatherModRecords: wmMockRec },
      dispatchFn: async () => ({ web_push: { status: 'delivered', provider: 'web_push' } }),
    });
    assert.ok(
      out.dispatchedRecords.some((r) => r.category === 'weather_modification'),
      `${label} monitor should trigger weather_modification alert`
    );
  }
  console.log('[PASS] NOAA Weather Modification Registry (1,298 filings, Form 17-4 agents, legislation, API, GeoJSON, CSV, alerts) verified');
}

// ── EPA Tap Water/PFAS, Cloud-Seeding Flight Radar, Report Card & Alerts ─────
{
  const waterApi = require(path.join(repoRoot, 'netlify/functions/water-intel.js'));
  const ucmr = waterApi.parseUcmr5Features(
    [
      {
        attributes: {
          F_PWS_ID: 'UTAH18027',
          PWS_Name: 'JORDAN VALLEY WCD',
          State: 'UT',
          Population_Served: 99335,
          Contaminant: 'PFOA',
          CAS_Number: '335-67-1',
          Analytical_Result_Value__ng_L_: 6.2,
          Minimum_Reporting_Level__ng_L_: 4.0,
          Collection_Date: '09/15/2024',
          Latitude: 40.66,
          Longitude: -111.95,
        },
      },
      {
        attributes: {
          F_PWS_ID: 'UTAH18027',
          PWS_Name: 'JORDAN VALLEY WCD',
          Contaminant: 'PFHxS',
          Analytical_Result_Value__ng_L_: 5.0,
          Latitude: 40.66,
          Longitude: -111.95,
        },
      },
    ],
    40.76,
    -111.89
  );
  assert.equal(ucmr.length, 2);
  assert.equal(ucmr[0].contaminant, 'PFOA');
  assert.equal(ucmr[0].exceedsMcl, true, 'PFOA 6.2 ppt must exceed EPA 2024 MCL of 4.0 ppt');
  assert.equal(ucmr[1].exceedsMcl, false, 'PFHxS 5.0 ppt is below 10.0 ppt MCL');

  const viol = waterApi.parseSdwisViolations(
    [
      { pwsid: 'UTAH18027', violation_id: 'V1', violation_code: '01', violation_category_code: 'MCL', contaminant_code: '1005', is_health_based_ind: 'Y', compliance_status_code: 'O' },
    ],
    'UTAH18027'
  );
  assert.equal(viol[0].isHealthBased, true);
  const lcr = waterApi.parseSdwisLcrSamples(
    [{ pwsid: 'UTAH18027', sample_id: 'S1', contaminant_code: 'PB90', sample_measure: 0.018, unit_of_measure: 'mg/L' }],
    'UTAH18027'
  );
  assert.equal(lcr[0].exceedsActionLevel, true, 'Lead 0.018 mg/L exceeds 0.015 mg/L AL');
  const assessment = waterApi.evaluateTapWaterSafety({ systems: [{ pwsid: 'UTAH18027' }], pfasDetections: ucmr, violations: viol, lcrSamples: lcr });
  assert.equal(assessment.status, 'violation');
  assert.equal(assessment.pfasExceedanceCount, 1);
  assert.equal(assessment.lcrExceedanceCount, 1);

  const { resolveEpaContaminantName, buildTapWaterGeoJson } = require(path.join(compiledRoot, 'lib/intelligence/tapWaterEngine.js'));
  assert.equal(resolveEpaContaminantName('1005'), 'Arsenic');
  const wGeo = buildTapWaterGeoJson({
    isLive: true,
    sourceLabel: 'EPA',
    observedAtIso: '2026-12-31T00:00:00Z',
    lat: 40.76,
    lon: -111.89,
    radiusKm: 40,
    assessment,
    systems: [{ pwsid: 'UTAH18027', pwsName: 'JVWCD', state: 'UT', zipServed: '84101', populationServed: 99335, waterType: 'SW', ucmrCycle: 'UCMR 5', lat: 40.66, lon: -111.95, distanceKm: 12, source: 'EPA UCMR 5', violationCount: 1, healthViolationCount: 1, pfasDetectionCount: 2, pfasExceedanceCount: 1, latestLeadMgL: 0.018, latestCopperMgL: 0.2, echoUrl: 'https://echo.epa.gov/' }],
    pfasDetections: ucmr,
    violations: viol,
    lcrSamples: lcr,
    superfundSites: [],
  });
  assert.equal(wGeo.features.length, 1);

  // Cloud-Seeding Flight Radar Correlation
  const { correlateCloudSeedingFlights, buildCloudSeedingFlightGeoJson } = require(path.join(compiledRoot, 'lib/intelligence/cloudSeedingFlightEngine.js'));
  const activeZones = [
    {
      id: 'ut-zone-1',
      noaaNumber: '2027UTSC-1',
      title: 'Six Creeks Utah',
      lat: 40.66,
      lon: -111.72,
      radiusKm: 50,
      startDateIso: '2026-10-01',
      endDateIso: '2027-05-31',
      documentType: 'Initial or interim report',
    },
  ];
  const matches = correlateCloudSeedingFlights(
    [
      { geometry: { coordinates: [-111.72, 40.66] }, properties: { icao24: 'a1', callsign: 'N304WM', altitudeFt: 14500, speedKt: 165, heading: 90 } },
      { geometry: { coordinates: [-111.70, 40.65] }, properties: { icao24: 'a2', callsign: 'DAL1234', altitudeFt: 15000, speedKt: 210, heading: 270 } },
      { geometry: { coordinates: [-111.75, 40.68] }, properties: { icao24: 'a3', callsign: 'N999ZZ', altitudeFt: 12000, speedKt: 140, heading: 180, isLoitering: true } },
    ],
    activeZones,
    { now: new Date('2026-12-31T00:00:00Z'), radarActive: true }
  );
  assert.equal(matches.length, 2, 'Commercial airline DAL1234 must be excluded');
  assert.equal(matches[0].kind, 'confirmed_operator_in_zone');
  assert.equal(matches[1].kind, 'unidentified_zone_orbit');
  assert.equal(buildCloudSeedingFlightGeoJson(matches).features.length, 2);

  // Environmental Report Card (partial-feed re-weighting, zero fake scores)
  const { computeEnvironmentalReportCard, buildReportCardShareUrl } = require(path.join(compiledRoot, 'lib/intelligence/environmentalReportCardEngine.js'));
  const card = computeEnvironmentalReportCard({
    locationLabel: 'Salt Lake City, UT',
    lat: 40.7608,
    lon: -111.891,
    airQuality: { current: { usAqi: 42, categoryLabel: 'Good', dominantPollutant: 'PM2.5', pm25: 9.1, pm10: 18, ozone: 55 } },
    tapWater: { systems: [{ pwsid: 'UTAH18027' }], assessment: { score: 88, grade: 'A-', status: 'advisory', summary: 'No active violations', healthViolationCount: 0, pfasExceedanceCount: 0, lcrExceedanceCount: 0 } },
    nwsAlertCount: 0,
    nearbyQuakeCount: 0,
    weatherMod: { activeNearbyCount: 2, totalNearby: 12, radiusKm: 160, stateLegislation: null },
  });
  assert.equal(card.coverageCount, 3, 'Only 3 supplied live pillars should be scored');
  assert.equal(card.pillars.find((p) => p.id === 'soil').score, null, 'Missing pillar must stay null (never fabricated)');
  assert.ok(card.overallScore >= 85 && card.overallGrade.startsWith('A'));
  assert.ok(buildReportCardShareUrl({ lat: 40.7608, lon: -111.891, label: 'SLC' }).includes('report=1'));

  // Background monitors emit tap_water_quality alert on health violation
  const { evaluateProfileInBackground } = require(path.join(repoRoot, 'netlify/functions/lib/alertMonitorEngine.js'));
  const { evaluateProfileInBackground: evaluateCore } = await import(
    pathToFileURL(path.join(repoRoot, 'sphinx/sphinx-core/lib/alertMonitor.mjs')).href
  );
  const waterProfile = {
    profileId: 'water-test-prof',
    backgroundMonitoringEnabled: true,
    homeLocation: { lat: 40.7608, lon: -111.891 },
    timezone: 'America/Denver',
    prefs: {
      enabled: true,
      channels: { web_push: { enabled: true, endpoint: 'https://example.test/push', keys: { p256dh: 'x', auth: 'y' } } },
      rules: { tap_water_quality: { enabled: true, minSeverity: 'low', radiusKm: 40 } },
    },
    monitorState: {},
  };
  for (const [label, fn] of [['netlify', evaluateProfileInBackground], ['sphinx-core', evaluateCore]]) {
    const out = await fn(JSON.parse(JSON.stringify(waterProfile)), {
      now: new Date('2026-12-31T00:00:00Z'),
      mockFeeds: { tapWaterIntel: { systems: [{ pwsid: 'UTAH18027' }], assessment } },
      dispatchFn: async () => ({ web_push: { status: 'delivered', provider: 'web_push' } }),
    });
    assert.ok(out.dispatchedRecords.some((r) => r.category === 'tap_water_quality'), `${label} monitor must emit tap_water_quality alert`);
  }
  console.log('[PASS] EPA Tap Water/PFAS, Cloud-Seeding Flight Radar, Environmental Report Card & tap_water_quality alerts verified');
}

// ── 20. EPA RadNet + Safecast Proxy, 24h Tap Water Persistence, Compare Mode, FDA Recalls/Pollen & Exposure History ──
{
  // (a) radiation-intel.js parsing & fusion
  const radIntel = require(path.join(repoRoot, 'netlify/functions/radiation-intel.js'));
  const nearest = radIntel.findNearestRadNetStation(40.7608, -111.891, 450);
  assert.ok(nearest && nearest.state === 'UT' && nearest.city === 'SALT LAKE CITY', 'Expected Salt Lake City RadNet station');
  const csvSample = [
    'LOCATION_NAME,SAMPLE COLLECTION TIME,DOSE EQUIVALENT RATE (nSv/h),GAMMA COUNT RATE R02 (CPM),GAMMA COUNT RATE R03 (CPM),STATUS',
    'SALT LAKE CITY,12/30/2026 10:00:00,115,180,140,APPROVED',
    'SALT LAKE CITY,12/30/2026 11:00:00,122,190,145,APPROVED',
  ].join('\n');
  const parsedRadNet = radIntel.parseRadNetCsvTail(csvSample, nearest, 10);
  assert.ok(parsedRadNet && parsedRadNet.doseRateNSvHr === 122 && parsedRadNet.microSvPerHr === 0.122);
  const sfRow = radIntel.normalizeSafecastRow({ id: 99, latitude: 40.77, longitude: -111.9, value: 33.4, unit: 'cpm', captured_at: '2026-12-30T11:00:00Z' }, 40.7608, -111.891);
  assert.ok(sfRow && Math.abs(sfRow.microSvPerHr - 0.1) < 0.005);
  const unified = radIntel.buildUnifiedRadiationPayload({ safecastReadings: [sfRow], radnetStation: parsedRadNet });
  assert.equal(unified.isLive, true);
  assert.ok(unified.sourceLabel.includes('U.S. EPA RadNet') && unified.sourceLabel.includes('Safecast'));
  assert.equal(unified.readings[0].source, 'EPA RadNet');

  // (b) 24h lastTapWaterCheckedAt preservation in pruneMonitorState
  const { pruneMonitorState: pruneNetlify } = require(path.join(repoRoot, 'netlify/functions/lib/alertMonitorEngine.js'));
  const { pruneMonitorState: pruneCore } = await import(pathToFileURL(path.join(repoRoot, 'sphinx/sphinx-core/lib/alertProfileStore.mjs')).href);
  const tsSample = Date.UTC(2026, 11, 30, 12, 0, 0);
  assert.equal(pruneNetlify({ lastTapWaterCheckedAt: tsSample }, 'UTC', tsSample + 1000).lastTapWaterCheckedAt, tsSample);
  assert.equal(pruneCore({ lastTapWaterCheckedAt: tsSample }, 'UTC', tsSample + 1000).lastTapWaterCheckedAt, tsSample);

  // (c) Compare Two Locations Report Card + RadNet citation
  const {
    computeEnvironmentalReportCard,
    compareEnvironmentalReportCards,
    buildReportCardCompareUrl,
  } = require(path.join(compiledRoot, 'lib/intelligence/environmentalReportCardEngine.js'));
  const cardA = computeEnvironmentalReportCard({
    locationLabel: 'Salt Lake City, UT',
    lat: 40.7608,
    lon: -111.891,
    airQuality: { current: { usAqi: 85, categoryLabel: 'Moderate', dominantPollutant: 'PM2.5', pm25: 25, pm10: 40, ozone: 60 } },
    radiation: { isLive: true, maxUSvHr: 0.122, statusLevel: 'background', readings: [sfRow], radnetStation: parsedRadNet },
  });
  const cardB = computeEnvironmentalReportCard({
    locationLabel: 'Denver, CO',
    lat: 39.7392,
    lon: -104.9903,
    airQuality: { current: { usAqi: 38, categoryLabel: 'Good', dominantPollutant: 'PM2.5', pm25: 8, pm10: 14, ozone: 48 } },
    radiation: { isLive: true, maxUSvHr: 0.14, statusLevel: 'background', readings: [] },
  });
  assert.ok(cardA.pillars.find((p) => p.id === 'radiation').sourceLabel.includes('EPA RadNet'));
  const cmp = compareEnvironmentalReportCards(cardA, cardB, 'https://sentaient.com');
  assert.equal(cmp.winner, 'B');
  assert.ok(cmp.overallDelta < 0);
  const cmpUrl = buildReportCardCompareUrl({ lat: 40.76, lon: -111.89, label: 'SLC' }, { lat: 39.74, lon: -104.99, label: 'DEN' });
  assert.ok(cmpUrl.includes('compare=1') && cmpUrl.includes('lat2=39.7400'));

  // (d) openFDA recalls parser & hazard tagger + pollen parser
  const recallsIntel = require(path.join(repoRoot, 'netlify/functions/recalls-intel.js'));
  assert.ok(recallsIntel.classifyHazardTags('Potential contamination with Lead and Listeria').includes('Heavy Metals'));
  assert.ok(recallsIntel.classifyHazardTags('Potential contamination with Lead and Listeria').includes('Pathogen'));
  const parsedRecalls = recallsIntel.parseOpenFdaRecalls({
    results: [{
      recall_number: 'F-0001-2026',
      classification: 'Class I',
      status: 'Ongoing',
      recalling_firm: 'Test Foods LLC',
      product_description: 'Spring Water 1L',
      reason_for_recall: 'Elevated lead detected in bottled water',
      distribution_pattern: 'Nationwide',
      report_date: '20261228',
    }],
  }, 'food');
  assert.equal(parsedRecalls.length, 1);
  assert.equal(parsedRecalls[0].isNationwide, true);
  assert.equal(parsedRecalls[0].reportDate, '2026-12-28');

  const { parseOpenMeteoPollenPayload, classifyPollenLevel } = require(path.join(compiledRoot, 'lib/intelligence/recallsPollenEngine.js'));
  assert.equal(classifyPollenLevel(0).level, 'none');
  assert.equal(classifyPollenLevel(80).level, 'high');
  const pol = parseOpenMeteoPollenPayload({
    current: { grass_pollen: 12.5, birch_pollen: 65, ragweed_pollen: 0, alder_pollen: 0, mugwort_pollen: 0, olive_pollen: 0 },
    hourly: {
      time: ['2026-12-30T10:00', '2026-12-30T14:00', '2026-12-31T12:00'],
      grass_pollen: [12.5, 22, 10],
      birch_pollen: [65, 92, 40],
      ragweed_pollen: [0, 0, 0],
      alder_pollen: [0, 0, 0],
      mugwort_pollen: [0, 0, 0],
      olive_pollen: [0, 0, 0],
    },
  }, 40.76, -111.89);
  assert.ok(pol && pol.isLive && pol.dominantSpecies === 'Birch' && pol.overallPeak === 92 && pol.dailyPeaks.length === 2);

  // (e) Exposure history merge, trend stats, CSV & JSON export
  const {
    mergeExposureSnapshots,
    upsertSnapshotList,
    computeExposureTrendStats,
    exportExposureHistoryCsv,
    exportExposureHistoryJson,
  } = require(path.join(compiledRoot, 'lib/intelligence/exposureHistoryEngine.js'));
  let snaps = upsertSnapshotList([], { dateIso: '2026-12-01', locationLabel: 'SLC', aqi: 90, overallScore: 62 });
  snaps = upsertSnapshotList(snaps, { dateIso: '2026-12-15', locationLabel: 'SLC', aqi: 55, overallScore: 78 });
  const merged = mergeExposureSnapshots(
    snaps,
    [{ dateIso: '2026-12-10', locationName: 'SLC', usAqi: 72, pm25: 20.4 }],
    [{ dateIso: '2026-12-10', locationName: 'SLC', avgAod: 0.21 }]
  );
  assert.equal(merged.length, 3);
  assert.equal(merged.find((m) => m.dateIso === '2026-12-10').aqi, 72);
  assert.equal(merged.find((m) => m.dateIso === '2026-12-10').aod, 0.21);
  const aqiStats = computeExposureTrendStats(merged, 'aqi');
  assert.equal(aqiStats.trend, 'improving');
  const scoreStats = computeExposureTrendStats(merged, 'overallScore');
  assert.equal(scoreStats.trend, 'improving');
  assert.ok(exportExposureHistoryCsv(merged).includes('dateIso,locationLabel'));
  assert.equal(JSON.parse(exportExposureHistoryJson(merged)).count, 3);

  console.log('[PASS] EPA RadNet proxy, 24h tap water persistence, Compare Mode, FDA recalls/pollen & Exposure History verified');
}

console.log('ALL_SPHINX_CI_TESTS_PASSED');
