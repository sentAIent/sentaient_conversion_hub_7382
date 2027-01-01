import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const plannerMod = require('../netlify/functions/autopilot-planner.js');

test('validatePublicHttpsUrl blocks SSRF targets and upgrades valid public domains to https', () => {
  const { validatePublicHttpsUrl } = plannerMod._test;
  const blocked = [
    'http://localhost:3000',
    'http://127.0.0.1/admin',
    'http://169.254.169.254/latest/meta-data',
    'http://10.0.0.1/secret',
    'http://192.168.1.50/router',
    'http://172.16.0.10/internal',
    'https://user:pass@example.com',
    'ftp://example.com/file',
    'http://service.internal/health',
  ];
  for (const url of blocked) {
    const res = validatePublicHttpsUrl(url);
    assert.equal(res.ok, false, `Expected SSRF block for ${url}`);
  }

  const ok = validatePublicHttpsUrl('acme-growth.io/pricing');
  assert.equal(ok.ok, true);
  assert.equal(ok.url, 'https://acme-growth.io/pricing');
});

test('extractBrandSignalsFromHtml and buildStarterOnboardingAssets produce clean brand DNA, 14-slot calendar, and 3 SKUs', () => {
  const { extractBrandSignalsFromHtml, buildStarterOnboardingAssets } = plannerMod._test;
  const html = `
    <html>
      <head>
        <title>Acme Pulse | Autonomous Revenue Ops</title>
        <meta name="description" content="Cut manual pipeline ops by 80% with automated forecasting." />
        <meta name="theme-color" content="#10b981" />
        <link rel="icon" href="/favicon.png" />
      </head>
      <body>
        <h1>Close Deals Twice As Fast</h1>
        <h2>Live deal risk alerts</h2>
        <h2>Instant CRM hygiene checks</h2>
        <p>Plans start at $49/mo and scale to $149/month.</p>
      </body>
    </html>
  `;
  const signals = extractBrandSignalsFromHtml(html, 'https://acmepulse.io');
  assert.equal(signals.name, 'Acme Pulse');
  assert.equal(signals.themeColor, '#10b981');
  assert.equal(signals.logoUrl, 'https://acmepulse.io/favicon.png');
  assert.equal(signals.h1, 'Close Deals Twice As Fast');
  assert.ok(signals.priceHints.some((p) => p.includes('$49')));

  const { starterCalendarSlots, starterSkus } = buildStarterOnboardingAssets({
    id: 'acme-pulse',
    name: 'Acme Pulse',
    plainEnglishHooks: ['Stop losing deals silently', 'Live risk alerts in seconds', 'Automate CRM cleanup'],
  });
  assert.equal(starterCalendarSlots.length, 14);
  assert.equal(starterSkus.length, 3);
  assert.equal(starterSkus[0].price, 49);
  assert.equal(starterSkus[1].price, 149);
  assert.equal(starterSkus[2].price, 399);
});

test('autopilot-planner import_brand_dna_from_url handler rejects SSRF URLs with HTTP 400', async () => {
  const res = await plannerMod.handler({
    httpMethod: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      action: 'import_brand_dna_from_url',
      url: 'http://169.254.169.254/latest/meta-data',
    }),
  });
  assert.equal(res.statusCode, 400);
  const data = JSON.parse(res.body);
  assert.equal(data.ok, false);
  assert.match(data.error, /private|blocked|local/i);
});
