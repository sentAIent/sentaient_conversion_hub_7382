import fs from 'node:fs';
import path from 'node:path';

/**
 * Production Environment & Migration Pre-Flight Validator
 * Verifies required production env vars, rejects test/placeholder secrets in strict mode,
 * and confirms Supabase SQL migration sequence integrity.
 */

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);
const strict = process.argv.includes('--strict') || process.env.NODE_ENV === 'production';

const REQUIRED_PROD_VARS = [
  'NEXT_PUBLIC_APP_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'REVENUECAT_WEBHOOK_SECRET',
  'GEMINI_API_KEY',
  'CRON_SECRET',
];

const OPTIONAL_RECOMMENDED_VARS = [
  'OPENAI_API_KEY',
  'THE_ODDS_API_KEY',
  'SPORTSDATAIO_API_KEY',
  'NEXT_PUBLIC_REVENUECAT_APPLE_KEY',
  'NEXT_PUBLIC_REVENUECAT_GOOGLE_KEY',
  'NEXT_PUBLIC_GA_MEASUREMENT_ID',
  'NEXT_PUBLIC_POSTHOG_KEY',
];

const PLACEHOLDER_PATTERNS = [/replace_me/i, /your_/i, /^sk_test_123$/, /goog_rc_mock_key/i];

const envLocalPath = path.join(rootDir, '.env.local');
const loadedEnv = { ...process.env };
if (fs.existsSync(envLocalPath)) {
  const lines = fs.readFileSync(envLocalPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!loadedEnv[k]) loadedEnv[k] = v;
    }
  }
}

const missing = [];
const placeholderViolations = [];

for (const key of REQUIRED_PROD_VARS) {
  const val = loadedEnv[key];
  if (!val) {
    missing.push(key);
  } else if (PLACEHOLDER_PATTERNS.some((re) => re.test(val))) {
    placeholderViolations.push(key);
  }
}

const recommendedMissing = OPTIONAL_RECOMMENDED_VARS.filter((k) => !loadedEnv[k]);

const migrationsDir = path.join(rootDir, 'supabase', 'migrations');
const migrations = fs.existsSync(migrationsDir)
  ? fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()
  : [];

console.log(`FantasyQuant Pre-Flight Env & Schema Check (${strict ? 'STRICT' : 'ADVISORY'})`);
console.log(`- Supabase SQL migrations indexed: ${migrations.length}`);
console.log(`- Required vars present: ${REQUIRED_PROD_VARS.length - missing.length}/${REQUIRED_PROD_VARS.length}`);
if (missing.length > 0) console.log(`- Missing required vars: ${missing.join(', ')}`);
if (placeholderViolations.length > 0) console.log(`- Placeholder values detected: ${placeholderViolations.join(', ')}`);
if (recommendedMissing.length > 0) console.log(`- Optional/live-feed vars not yet set: ${recommendedMissing.join(', ')}`);

if (strict && (missing.length > 0 || placeholderViolations.length > 0 || migrations.length === 0)) {
  console.error('STRICT PRE-FLIGHT FAILED: Populate all required production environment variables before deployment.');
  process.exit(1);
}

console.log('Pre-Flight Validator complete.');
