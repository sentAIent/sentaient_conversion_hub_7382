import { loadPublisherEnv } from './env.mjs';
import { isValidSecret } from './direct-publishers.mjs';
import { parseBrandAccountsJson, parseIdList } from './account-routing.mjs';

const META_GRAPH_VERSION = 'v21.0';

loadPublisherEnv();

const token =
  (isValidSecret(process.env.META_PAGE_ACCESS_TOKEN) && process.env.META_PAGE_ACCESS_TOKEN.trim()) ||
  (isValidSecret(process.env.FACEBOOK_PAGE_ACCESS_TOKEN) && process.env.FACEBOOK_PAGE_ACCESS_TOKEN.trim()) ||
  (isValidSecret(process.env.META_ACCESS_TOKEN) && process.env.META_ACCESS_TOKEN.trim()) ||
  null;

if (!token) {
  console.error('Missing META_PAGE_ACCESS_TOKEN in environment or autopilot/publisher/.env');
  process.exit(1);
}

const url =
  `https://graph.facebook.com/${META_GRAPH_VERSION}/me/accounts` +
  `?fields=id,name,instagram_business_account{id,username,name}&limit=100` +
  `&access_token=${encodeURIComponent(token)}`;

const res = await fetch(url);
const data = await res.json().catch(() => null);

if (!res.ok || data?.error) {
  console.error(`Meta Graph API HTTP ${res.status}: ${data?.error?.message || JSON.stringify(data || {})}`);
  process.exit(1);
}

const pages = Array.isArray(data?.data) ? data.data : [];
console.log('=== SENTAIENT AUTOPILOT — META ACCOUNTS DISCOVERY ===');
console.log(`Found ${pages.length} accessible Facebook Page(s):\n`);

const exampleEnvLines = [];
const exampleJson = {};

for (const page of pages) {
  const ig = page.instagram_business_account || null;
  const brandSlug = String(page.name || page.id)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const jsonKey = String(page.name || page.id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');

  console.log(`- Facebook Page: ${page.name} (FACEBOOK_PAGE_ID=${page.id})`);
  if (ig?.id) {
    console.log(`  Linked IG:     @${ig.username || ig.name || 'unknown'} (INSTAGRAM_ACCOUNT_ID=${ig.id})`);
  } else {
    console.log('  Linked IG:     (none visible to this token)');
  }

  exampleEnvLines.push(`FACEBOOK_PAGE_ID_${brandSlug}=${page.id}`);
  if (ig?.id) exampleEnvLines.push(`INSTAGRAM_ACCOUNT_ID_${brandSlug}=${ig.id}`);

  exampleJson[jsonKey] = {
    facebookPageIds: [page.id],
    ...(ig?.id ? { instagramAccountIds: [ig.id] } : {}),
    alsoPostToDefault: false,
  };
}

// List all Instagram Business accounts assigned directly to the System User
try {
  const assignedRes = await fetch(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/me/assigned_instagram_accounts?fields=id,username,name&limit=100&access_token=${encodeURIComponent(token)}`
  );
  const assignedData = await assignedRes.json().catch(() => null);
  const assignedIgs = Array.isArray(assignedData?.data) ? assignedData.data : [];
  if (assignedIgs.length > 0) {
    console.log(`\n--- All Assigned Instagram Business Accounts (${assignedIgs.length}) ---`);
    for (const ig of assignedIgs) {
      console.log(`- ✅ ${ig.id} -> @${ig.username || ig.name || 'unknown'}${ig.name ? ` (${ig.name})` : ''}`);
    }
  }
} catch {
  // Optional endpoint depending on token type
}

// Also verify every configured Instagram Business Account ID directly
const configuredIgIds = new Set([
  ...parseIdList(process.env.INSTAGRAM_ALWAYS_PUBLISH_IDS || process.env.AUTOPILOT_INSTAGRAM_GLOBAL_IDS || ''),
  ...parseIdList(process.env.INSTAGRAM_ACCOUNT_ID || process.env.IG_USER_ID || ''),
]);
for (const [k, v] of Object.entries(process.env)) {
  if (/^INSTAGRAM_ACCOUNT_ID_[A-Z0-9_]+$/.test(k)) {
    for (const id of parseIdList(v)) configuredIgIds.add(id);
  }
}
const jsonAccounts = parseBrandAccountsJson(process.env.AUTOPILOT_BRAND_ACCOUNTS_JSON);
for (const entry of Object.values(jsonAccounts)) {
  for (const id of parseIdList(entry?.instagramAccountIds || entry?.instagramAccountId || '')) {
    configuredIgIds.add(id);
  }
}

if (configuredIgIds.size > 0) {
  console.log('\n--- Configured Instagram Business Account Verification ---');
  for (const igId of configuredIgIds) {
    try {
      const igRes = await fetch(
        `https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}?fields=id,username,name&access_token=${encodeURIComponent(token)}`
      );
      const igData = await igRes.json().catch(() => null);
      if (igRes.ok && igData?.id) {
        console.log(`- ✅ ${igId} -> @${igData.username || igData.name || 'unknown'} (${igData.name || 'no name'})`);
      } else {
        console.log(`- ⚠️ ${igId} -> ${igData?.error?.message || `HTTP ${igRes.status}`}`);
      }
    } catch (err) {
      console.log(`- ⚠️ ${igId} -> ${err?.message || String(err)}`);
    }
  }
}

if (pages.length > 0) {
  console.log('\n--- Copy-Paste Per-Brand .env / GitHub Secrets Examples ---');
  for (const line of exampleEnvLines) console.log(line);

  console.log('\n--- Copy-Paste AUTOPILOT_BRAND_ACCOUNTS_JSON Example ---');
  console.log(`AUTOPILOT_BRAND_ACCOUNTS_JSON='${JSON.stringify(exampleJson)}'`);
}
