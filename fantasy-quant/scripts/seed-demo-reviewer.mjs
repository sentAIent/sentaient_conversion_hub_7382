import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

/**
 * App Store & Google Play Reviewer Demo Account Seeder (Guideline 2.1)
 * Idempotently provisions reviewer@fantasyquant.com in Supabase Auth + public.users
 * with Syndicate Max entitlement so store reviewers can inspect all features immediately.
 */

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);
const envLocalPath = path.join(rootDir, '.env.local');
if (fs.existsSync(envLocalPath)) {
  for (const line of fs.readFileSync(envLocalPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const demoEmail = process.env.DEMO_REVIEWER_EMAIL || 'reviewer@fantasyquant.com';
const demoPassword = process.env.DEMO_REVIEWER_PASSWORD || 'ReviewQuant2026!';

async function seedReviewer() {
  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  let user = listData.users.find((u) => u.email?.toLowerCase() === demoEmail.toLowerCase());

  if (!user) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: demoEmail,
      password: demoPassword,
      email_confirm: true,
      user_metadata: { full_name: 'App Store Reviewer', role: 'reviewer' },
    });
    if (createErr) throw createErr;
    user = created.user;
    console.log(`Created reviewer auth user: ${demoEmail} (${user.id})`);
  } else {
    await supabase.auth.admin.updateUserById(user.id, {
      password: demoPassword,
      email_confirm: true,
    });
    console.log(`Verified existing reviewer auth user: ${demoEmail} (${user.id})`);
  }

  const { error: upsertErr } = await supabase
    .from('users')
    .upsert({ id: user.id, email: demoEmail, subscription_tier: 'max' }, { onConflict: 'id' });

  if (upsertErr) {
    console.warn('Warning: public.users upsert skipped or schema differed:', upsertErr.message);
  } else {
    console.log('Seeded public.users Syndicate Max entitlement for reviewer.');
  }

  console.log('Demo reviewer seed complete.');
}

seedReviewer().catch((err) => {
  console.error('Demo reviewer seed failed:', err);
  process.exit(1);
});
