import { loadPublisherEnv } from './env.mjs';
import {
  loadPublishLedgerSynced,
  markLibraryItemPublishedInSupabase,
  makeDedupeKey,
} from './library-publisher.mjs';
import { createClient } from '@supabase/supabase-js';

async function main() {
  loadPublisherEnv();
  const sbUrl =
    process.env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    'https://iutmwkcfbxtdxbsfnnio.supabase.co';
  const sbKey =
    process.env.AUTOPILOT_LIBRARY_SUPABASE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY;

  if (!sbUrl || !sbKey) {
    throw new Error('Missing Supabase credentials for backfill.');
  }

  const ledger = await loadPublishLedgerSynced();
  const entries = (ledger.entries || []).filter(
    (e) => !e.dryRun && (e.status === 'published' || e.status === 'partial')
  );
  console.log(`[Backfill] Found ${entries.length} published/partial ledger entries to sync into autopilot_content.`);

  const sb = createClient(sbUrl, sbKey);
  const { data: rows } = await sb
    .from('autopilot_content')
    .select('id,brand_name,title,status,details')
    .limit(5000);
  const byDedupe = new Map();
  const byId = new Map();
  for (const r of rows || []) {
    byId.set(r.id, r);
    if (r.brand_name && r.title) {
      byDedupe.set(makeDedupeKey(r.brand_name, r.title), r);
    }
  }

  let updated = 0;
  let inserted = 0;
  let failed = 0;

  for (const entry of entries) {
    const matchedById = entry.libraryId && byId.has(entry.libraryId) ? byId.get(entry.libraryId) : null;
    const matchedByKey =
      !matchedById && entry.brandName && entry.title
        ? byDedupe.get(makeDedupeKey(entry.brandName, entry.title))
        : null;
    const resolvedId = matchedById?.id || matchedByKey?.id || entry.libraryId;

    const res = await markLibraryItemPublishedInSupabase({
      libraryId: resolvedId,
      runId: entry.runId,
      status: entry.status,
      platforms: entry.platforms || [],
      liveUrls: entry.liveUrls || [],
      publishedAt: entry.publishedAt || new Date().toISOString(),
      visualArchetype: entry.visualArchetype || null,
      postFormat: entry.postFormat || null,
      qaScore: entry.qaScore ?? entry.libraryScore ?? 90,
      coverHeadline: entry.coverHeadline || entry.title || '',
      brandName: entry.brandName || 'SentAIent',
      title: entry.title || entry.coverHeadline || entry.runId,
      content: entry.coverHeadline || entry.title || '',
      contentOrigin: matchedById || matchedByKey ? 'library_archive' : (entry.contentOrigin || 'fresh_generated'),
      env: process.env,
    });

    if (res.ok) {
      if (res.mode === 'updated') updated += 1;
      else inserted += 1;
      console.log(`  [OK:${res.mode}] ${entry.brandName} — "${String(entry.title || '').slice(0, 60)}" -> ${res.id}`);
    } else {
      failed += 1;
      console.warn(`  [FAIL] ${entry.runId}: ${res.error}`);
    }
  }

  console.log(`[Backfill] Complete: updated=${updated}, inserted=${inserted}, failed=${failed}`);
}

main().catch((err) => {
  console.error('[Backfill] Fatal:', err?.message || err);
  process.exit(1);
});
