import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadPublisherEnv } from './env.mjs';
import { isValidSecret } from './direct-publishers.mjs';
import { parseBrandAccountsJson, parseIdList } from './account-routing.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const SYNC_OUTPUT_PATH = path.join(REPO_ROOT, 'public', 'data', 'autopilot-meta-discovery.json');
const SHOULD_SYNC = process.argv.includes('--sync');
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

const discoveredPages = [];
const igById = new Map();

for (const page of pages) {
  const ig = page.instagram_business_account || null;
  const brandSlug = String(page.name || page.id)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const jsonKey = String(page.name || page.id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');

  discoveredPages.push({
    id: String(page.id),
    name: String(page.name || page.id),
    linkedInstagramId: ig?.id ? String(ig.id) : null,
    linkedInstagramUsername: ig?.username ? String(ig.username) : null,
  });

  if (ig?.id) {
    igById.set(String(ig.id), {
      id: String(ig.id),
      username: ig.username ? String(ig.username) : null,
      name: ig.name ? String(ig.name) : null,
      source: 'page_link',
      verified: true,
    });
  }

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
      const id = String(ig.id);
      const existing = igById.get(id);
      igById.set(id, {
        id,
        username: ig.username ? String(ig.username) : (existing?.username || null),
        name: ig.name ? String(ig.name) : (existing?.name || null),
        source: existing ? `${existing.source}+assigned` : 'assigned',
        verified: true,
      });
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
        const id = String(igData.id);
        const existing = igById.get(id);
        igById.set(id, {
          id,
          username: igData.username ? String(igData.username) : (existing?.username || null),
          name: igData.name ? String(igData.name) : (existing?.name || null),
          source: existing?.source || 'configured',
          verified: true,
        });
        console.log(`- ✅ ${igId} -> @${igData.username || igData.name || 'unknown'} (${igData.name || 'no name'})`);
      } else {
        console.log(`- ⚠️ ${igId} -> ${igData?.error?.message || `HTTP ${igRes.status}`}`);
      }
    } catch (err) {
      console.log(`- ⚠️ ${igId} -> ${err?.message || String(err)}`);
    }
  }
}

// Merge tracked config/brand-accounts.json handles so --sync captures all assigned accounts
try {
  const trackedCfgPath = path.join(REPO_ROOT, 'autopilot', 'publisher', 'config', 'brand-accounts.json');
  if (fs.existsSync(trackedCfgPath)) {
    const trackedCfg = JSON.parse(fs.readFileSync(trackedCfgPath, 'utf-8'));
    for (const [brandKey, entry] of Object.entries(trackedCfg?.brands || {})) {
      const ids = Array.isArray(entry?.instagramAccountIds) ? entry.instagramAccountIds : [];
      const handles = Array.isArray(entry?.handles) ? entry.handles : [];
      ids.forEach((rawId, idx) => {
        const id = String(rawId || '').trim();
        if (!id) return;
        const handle = handles[idx] ? String(handles[idx]).replace(/^@/, '') : null;
        if (!igById.has(id)) {
          igById.set(id, {
            id,
            username: handle,
            name: null,
            source: `brand_config:${brandKey}`,
            verified: false,
          });
        } else if (!igById.get(id).username && handle) {
          igById.set(id, { ...igById.get(id), username: handle });
        }
      });
    }
  }
} catch {
  // Non-fatal merge
}

if (SHOULD_SYNC) {
  const instagramAccounts = [...igById.values()].sort((a, b) =>
    String(a.username || a.id).localeCompare(String(b.username || b.id))
  );
  const snapshot = {
    generatedAt: new Date().toISOString(),
    graphVersion: META_GRAPH_VERSION,
    pages: discoveredPages,
    instagramAccounts,
  };
  fs.mkdirSync(path.dirname(SYNC_OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(SYNC_OUTPUT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf-8');
  console.log(`\n✅ Synced discovery snapshot -> ${path.relative(REPO_ROOT, SYNC_OUTPUT_PATH)}`);
  console.log(`   (${discoveredPages.length} Facebook Page(s), ${instagramAccounts.length} Instagram Business account(s))`);
}

if (pages.length > 0) {
  console.log('\n--- Copy-Paste Per-Brand .env / GitHub Secrets Examples ---');
  for (const line of exampleEnvLines) console.log(line);

  console.log('\n--- Copy-Paste AUTOPILOT_BRAND_ACCOUNTS_JSON Example ---');
  console.log(`AUTOPILOT_BRAND_ACCOUNTS_JSON='${JSON.stringify(exampleJson)}'`);
}
