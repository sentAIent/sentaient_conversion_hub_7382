import fs from 'fs';
import os from 'os';
import path from 'path';
import sharp from 'sharp';
import { loadPublisherEnv } from './env.mjs';
import { stripLinksForPlatform, appendAutopilotCaptionDisclosure } from './platform-growth-rules.mjs';
import {
  publishDirectInstagram,
  publishDirectFacebook,
  publishDirectLinkedIn,
} from './direct-publishers.mjs';

export const TENANT_PLAN_QUOTAS = {
  free: {
    monthlyCredits: 10,
    maxBrands: 1,
    maxPostsPerDay: 1,
    platforms: ['instagram', 'linkedin', 'facebook'],
  },
  starter: {
    monthlyCredits: 60,
    maxBrands: 1,
    maxPostsPerDay: 2,
    platforms: ['instagram', 'linkedin', 'facebook'],
  },
  pro: {
    monthlyCredits: 250,
    maxBrands: 5,
    maxPostsPerDay: 6,
    platforms: ['instagram', 'linkedin', 'facebook'],
  },
  agency: {
    monthlyCredits: 1000,
    maxBrands: 25,
    maxPostsPerDay: 15,
    platforms: ['instagram', 'linkedin', 'facebook'],
  },
};

export const CREDIT_COST_BY_FORMAT = {
  image_post: 1,
  editorial_poster: 1,
  carousel: 2,
  reel: 3,
};

export const RESERVED_INTERNAL_BRAND_SLUGS = new Set([
  'sentaient',
  'icebreaker',
  'mindwave',
  'autopilot',
  'maya',
  'sphinx',
  'interstellar',
  'legaleagle',
  'elevate',
  'contangoquant',
  'fantasyquant',
  'lightspeed',
  'matrix',
  'liquid',
  'pyramid',
  'miamor',
]);

export function isReservedInternalBrand(slug = '') {
  const norm = String(slug || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!norm) return false;
  return RESERVED_INTERNAL_BRAND_SLUGS.has(norm);
}

export function normalizeTenantUsage(usage = {}, now = new Date()) {
  const monthKey = (now instanceof Date ? now : new Date(now)).toISOString().slice(0, 7);
  const dayKey = (now instanceof Date ? now : new Date(now)).toISOString().slice(0, 10);
  const sameMonth = usage && usage.monthKey === monthKey;
  const dailyCounts = sameMonth && usage?.dailyCounts && typeof usage.dailyCounts === 'object'
    ? { ...usage.dailyCounts }
    : {};
  if (!Number.isFinite(Number(dailyCounts[dayKey]))) dailyCounts[dayKey] = 0;

  return {
    monthKey,
    dayKey,
    creditsUsed: sameMonth ? Math.max(0, Number(usage?.creditsUsed || 0)) : 0,
    postsPublished: sameMonth ? Math.max(0, Number(usage?.postsPublished || 0)) : 0,
    dailyCounts,
    lastPublishedAt: usage?.lastPublishedAt || null,
  };
}

export function checkTenantQuota({
  workspace = {},
  format = 'editorial_poster',
  now = new Date(),
  cooldownMinutes = 45,
} = {}) {
  const planTier = String(workspace?.planTier || 'starter').toLowerCase();
  const quota = TENANT_PLAN_QUOTAS[planTier] || TENANT_PLAN_QUOTAS.starter;
  const usage = normalizeTenantUsage(workspace?.usage || {}, now);
  const normFmt = String(format || 'editorial_poster').toLowerCase();
  const creditCost = CREDIT_COST_BY_FORMAT[normFmt] ?? 1;
  const remainingCredits = Math.max(0, quota.monthlyCredits - usage.creditsUsed);

  if (usage.creditsUsed + creditCost > quota.monthlyCredits) {
    return {
      allowed: false,
      reason: 'monthly_credit_limit_reached',
      planTier,
      quota,
      usage,
      creditCost,
      remainingCredits,
    };
  }

  const todayCount = Number(usage.dailyCounts[usage.dayKey] || 0);
  if (todayCount >= quota.maxPostsPerDay) {
    return {
      allowed: false,
      reason: 'daily_post_limit_reached',
      planTier,
      quota,
      usage,
      creditCost,
      remainingCredits,
    };
  }

  if (usage.lastPublishedAt && cooldownMinutes > 0) {
    const lastMs = new Date(usage.lastPublishedAt).getTime();
    const nowMs = (now instanceof Date ? now : new Date(now)).getTime();
    if (Number.isFinite(lastMs) && nowMs - lastMs < cooldownMinutes * 60 * 1000) {
      return {
        allowed: false,
        reason: 'tenant_cooldown_active',
        planTier,
        quota,
        usage,
        creditCost,
        remainingCredits,
      };
    }
  }

  return {
    allowed: true,
    reason: 'ok',
    planTier,
    quota,
    usage,
    creditCost,
    remainingCredits,
  };
}

/**
 * STRICT TENANT ISOLATION: constructs a clean env object containing ONLY
 * credentials explicitly owned by this external client brand.
 * NEVER reads or inherits any secret from process.env.
 */
export function buildIsolatedTenantEnv(brand = {}, socialAccount = {}) {
  const src = {
    ...(brand?.socialAccounts && typeof brand.socialAccounts === 'object' ? brand.socialAccounts : {}),
    ...(socialAccount && typeof socialAccount === 'object' ? socialAccount : {}),
  };

  const isolatedEnv = {
    AUTOPILOT_TENANT_ISOLATED: 'true',
    LINKEDIN_USE_PERSONAL: 'false',
    LINKEDIN_POST_BOTH: 'false',
    LINKEDIN_PAUSE_PERSONAL: 'true',
  };

  const metaToken = String(src.metaAccessToken || src.metaPageAccessToken || '').trim();
  const igToken = String(src.instagramAccessToken || metaToken).trim();
  const igIds = Array.isArray(src.instagramAccountIds)
    ? src.instagramAccountIds.map((x) => String(x || '').trim()).filter(Boolean)
    : src.instagramAccountId
    ? [String(src.instagramAccountId).trim()].filter(Boolean)
    : [];
  const fbIds = Array.isArray(src.facebookPageIds)
    ? src.facebookPageIds.map((x) => String(x || '').trim()).filter(Boolean)
    : src.facebookPageId
    ? [String(src.facebookPageId).trim()].filter(Boolean)
    : [];
  const liToken = String(src.linkedinAccessToken || src.linkedinOrgAccessToken || '').trim();
  const liUrns = Array.isArray(src.linkedinAuthorUrns)
    ? src.linkedinAuthorUrns.map((x) => String(x || '').trim()).filter(Boolean)
    : src.linkedinAuthorUrn
    ? [String(src.linkedinAuthorUrn).trim()].filter(Boolean)
    : [];

  const readyPlatforms = [];

  if (igToken && igIds.length > 0) {
    isolatedEnv.INSTAGRAM_ACCESS_TOKEN = igToken;
    isolatedEnv.META_PAGE_ACCESS_TOKEN = metaToken || igToken;
    isolatedEnv.INSTAGRAM_ACCOUNT_ID = igIds.join(',');
    readyPlatforms.push('instagram');
  }
  if (metaToken && fbIds.length > 0) {
    isolatedEnv.META_PAGE_ACCESS_TOKEN = metaToken;
    isolatedEnv.FACEBOOK_PAGE_ID = fbIds[0];
    readyPlatforms.push('facebook');
  }
  if (liToken && liUrns.length > 0) {
    isolatedEnv.LINKEDIN_ORG_ACCESS_TOKEN = liToken;
    isolatedEnv.LINKEDIN_ACCESS_TOKEN = liToken;
    isolatedEnv.LINKEDIN_AUTHOR_URN = liUrns[0];
    readyPlatforms.push('linkedin');
  }

  return {
    env: isolatedEnv,
    readyPlatforms,
    hasCredentials: readyPlatforms.length > 0,
    sanitizedSocialAccounts: {
      instagramAccountIds: igIds,
      facebookPageIds: fbIds,
      linkedinAuthorUrns: liUrns,
      handles: Array.isArray(src.handles) ? src.handles : [],
      alsoPostToDefault: false,
    },
  };
}

export function selectNextDueTenantSlot(workspace = {}, now = new Date()) {
  const plans = Array.isArray(workspace?.plans) ? workspace.plans : [];
  const brands = workspace?.brands && typeof workspace.brands === 'object' ? workspace.brands : {};
  const nowMs = (now instanceof Date ? now : new Date(now)).getTime();
  const lookaheadMs = 15 * 60 * 1000;

  for (let pi = 0; pi < plans.length; pi += 1) {
    const plan = plans[pi];
    const slots = Array.isArray(plan?.scheduleSlots) ? plan.scheduleSlots : [];
    for (let si = 0; si < slots.length; si += 1) {
      const slot = slots[si];
      if (!slot || slot.status === 'published') continue;
      const brandId = String(slot.brandId || plan.brandId || '').trim().toLowerCase();
      if (!brandId || isReservedInternalBrand(brandId)) continue;
      const brand = brands[brandId];
      if (!brand) continue;

      if (slot.scheduledAt) {
        const schedMs = new Date(slot.scheduledAt).getTime();
        if (Number.isFinite(schedMs) && schedMs - nowMs > lookaheadMs) continue;
      }

      return { planIndex: pi, slotIndex: si, plan, slot, brandId, brand };
    }
  }
  return null;
}

export function buildTenantSlotCopy({ brand = {}, slot = {} } = {}) {
  const brandName = String(brand.name || brand.id || 'Brand').trim();
  const headline = String(slot.title || slot.headline || slot.topic || brand.tagline || brandName).trim();
  const body = String(slot.caption || slot.body || slot.summary || brand.tagline || '').trim();
  const rawUrl = String(brand.websiteUrl || brand.webUrl || '').trim();
  const keyword = String(brand.commentKeyword || 'START').trim().toUpperCase();
  const rawTags = Array.isArray(slot.hashtags) && slot.hashtags.length > 0
    ? slot.hashtags
    : [`#${brandName.replace(/[^a-z0-9]/gi, '')}`, '#AutoPilot'];
  const hashtagLine = rawTags.slice(0, 6).join(' ');

  const rawCaption = [headline, body, rawUrl ? `Learn more: ${rawUrl}` : null, hashtagLine]
    .filter(Boolean)
    .join('\n\n');

  const igCaptionBase = stripLinksForPlatform(rawCaption, {
    platform: 'instagram',
    brandName,
    brandId: brand.id || 'client',
  });
  const instagramCaption = appendAutopilotCaptionDisclosure(
    `${igCaptionBase}\n\nComment "${keyword}" for the direct link.`,
    'instagram'
  );
  const linkedinPost = appendAutopilotCaptionDisclosure(rawCaption, 'linkedin');
  const facebookPost = appendAutopilotCaptionDisclosure(rawCaption, 'facebook');

  return {
    hook: headline,
    shortPost: headline,
    instagramCaption,
    linkedinPost,
    facebookPost,
    primaryWebUrl: rawUrl,
  };
}

function escapeXml(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function renderTenantCardPng({ brand = {}, headline = '', subtitle = '', outPath }) {
  const accent = /^#[0-9a-f]{6}$/i.test(String(brand.accentHex || '')) ? brand.accentHex : '#22D3EE';
  const safeBrand = escapeXml(String(brand.name || brand.id || 'Brand').toUpperCase().slice(0, 32));
  const words = String(headline || brand.tagline || brand.name || '').trim().split(/\s+/).slice(0, 12);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > 22 && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  const titleLines = lines.slice(0, 4);
  const safeSub = escapeXml(String(subtitle || brand.tagline || '').slice(0, 90));

  const svg = `
    <svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#07111f"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#bg)"/>
      <circle cx="900" cy="240" r="320" fill="${accent}" opacity="0.14"/>
      <rect x="84" y="96" width="120" height="8" rx="4" fill="${accent}"/>
      <text x="84" y="168" font-family="Arial,Helvetica,sans-serif" font-size="34" font-weight="700" fill="${accent}" letter-spacing="4">${safeBrand}</text>
      ${titleLines
        .map(
          (line, idx) =>
            `<text x="84" y="${430 + idx * 96}" font-family="Arial,Helvetica,sans-serif" font-size="78" font-weight="800" fill="#f8fafc">${escapeXml(line)}</text>`
        )
        .join('\n')}
      <text x="84" y="${460 + titleLines.length * 96}" font-family="Arial,Helvetica,sans-serif" font-size="34" fill="#cbd5e1">${safeSub}</text>
      <text x="84" y="1268" font-family="Arial,Helvetica,sans-serif" font-size="24" fill="#64748b">Built with AutoPilot by SentAIent</text>
    </svg>
  `.trim();

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await sharp(Buffer.from(svg)).png().toFile(outPath);
  return outPath;
}

function getSupabaseCreds(env = process.env) {
  const url = String(
    env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || env.AUTOPILOT_LIBRARY_SUPABASE_URL || ''
  )
    .trim()
    .replace(/\/+$/, '');
  const key = String(
    env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.AUTOPILOT_LIBRARY_SUPABASE_KEY || ''
  ).trim();
  return { url, key, enabled: Boolean(url && key) };
}

export async function listRemoteTenantWorkspaces({ env = process.env, fetchImpl = fetch } = {}) {
  const sb = getSupabaseCreds(env);
  if (!sb.enabled) return [];

  const listRes = await fetchImpl(`${sb.url}/storage/v1/object/list/autopilot-secrets`, {
    method: 'POST',
    headers: {
      apikey: sb.key,
      Authorization: `Bearer ${sb.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prefix: 'tenants/', limit: 200 }),
  }).catch(() => null);

  if (!listRes?.ok) return [];
  const entries = await listRes.json().catch(() => []);
  const files = (Array.isArray(entries) ? entries : [])
    .map((e) => String(e?.name || '').trim())
    .filter((name) => name.endsWith('.json'));

  const out = [];
  for (const name of files) {
    const getRes = await fetchImpl(`${sb.url}/storage/v1/object/autopilot-secrets/tenants/${encodeURIComponent(name)}`, {
      headers: { apikey: sb.key, Authorization: `Bearer ${sb.key}` },
    }).catch(() => null);
    if (!getRes?.ok) continue;
    const workspace = await getRes.json().catch(() => null);
    if (workspace && typeof workspace === 'object') {
      out.push({ tenantFile: name, workspace });
    }
  }
  return out;
}

export async function saveRemoteTenantWorkspace({
  tenantFile,
  workspace,
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const sb = getSupabaseCreds(env);
  if (!sb.enabled || !tenantFile || !workspace) return false;

  const res = await fetchImpl(`${sb.url}/storage/v1/object/autopilot-secrets/tenants/${encodeURIComponent(tenantFile)}`, {
    method: 'POST',
    headers: {
      apikey: sb.key,
      Authorization: `Bearer ${sb.key}`,
      'Content-Type': 'application/json',
      'x-upsert': 'true',
    },
    body: JSON.stringify(workspace, null, 2),
  }).catch(() => null);
  return Boolean(res?.ok);
}

async function defaultTenantPublish({ platforms, brand, copy, cardPath, isolatedEnv, runId }) {
  const results = [];
  for (const plat of platforms) {
    if (plat === 'instagram') {
      results.push(await publishDirectInstagram({ brand, copy, media: { cardPath }, runId, env: isolatedEnv }));
    } else if (plat === 'facebook') {
      results.push(await publishDirectFacebook({ brand, copy, media: { cardPath }, env: isolatedEnv }));
    } else if (plat === 'linkedin') {
      results.push(await publishDirectLinkedIn({ brand, copy, media: { cardPath }, env: isolatedEnv }));
    }
  }
  return results;
}

export async function runTenantPublishingCycle({
  dryRun = false,
  maxTenants = 20,
  env = process.env,
  fetchImpl = fetch,
  workspacesOverride = null,
  publishImpl = null,
  now = new Date(),
} = {}) {
  const nowObj = now instanceof Date ? now : new Date(now);
  const nowIso = nowObj.toISOString();
  const tenants = Array.isArray(workspacesOverride)
    ? workspacesOverride.slice(0, maxTenants)
    : (await listRemoteTenantWorkspaces({ env, fetchImpl })).slice(0, maxTenants);

  const summary = {
    mode: 'multi_tenant_publisher',
    status: dryRun ? 'dry_run' : 'completed',
    tenantsScanned: tenants.length,
    publishedCount: 0,
    skippedCount: 0,
    errorCount: 0,
    results: [],
  };

  for (const item of tenants) {
    const tenantFile = String(item?.tenantFile || 'unknown.json');
    try {
      const workspace = JSON.parse(JSON.stringify(item?.workspace || {}));
      const due = selectNextDueTenantSlot(workspace, nowObj);
      if (!due) {
        summary.skippedCount += 1;
        summary.results.push({ tenantFile, status: 'skipped', reason: 'no_due_slot' });
        continue;
      }

      if (isReservedInternalBrand(due.brandId)) {
        summary.skippedCount += 1;
        summary.results.push({ tenantFile, brandId: due.brandId, status: 'skipped', reason: 'reserved_internal_brand' });
        continue;
      }

      const format = String(due.slot.format || 'editorial_poster').toLowerCase();
      const quotaCheck = checkTenantQuota({ workspace, format, now: nowObj });
      if (!quotaCheck.allowed) {
        summary.skippedCount += 1;
        summary.results.push({
          tenantFile,
          brandId: due.brandId,
          status: 'skipped',
          reason: quotaCheck.reason,
          planTier: quotaCheck.planTier,
          remainingCredits: quotaCheck.remainingCredits,
        });
        continue;
      }

      const socialAcct = workspace.socialAccounts?.[due.brandId] || due.brand.socialAccounts || {};
      const iso = buildIsolatedTenantEnv(due.brand, socialAcct);
      const allowedPlatforms = iso.readyPlatforms.filter((p) => quotaCheck.quota.platforms.includes(p));

      if (!iso.hasCredentials || allowedPlatforms.length === 0) {
        summary.skippedCount += 1;
        summary.results.push({ tenantFile, brandId: due.brandId, status: 'skipped', reason: 'no_tenant_social_credentials' });
        continue;
      }

      const copy = buildTenantSlotCopy({ brand: due.brand, slot: due.slot });
      const isolatedBrand = {
        ...due.brand,
        socialAccounts: iso.sanitizedSocialAccounts,
      };

      if (dryRun) {
        summary.results.push({
          tenantFile,
          brandId: due.brandId,
          status: 'dry_run_ready',
          platforms: allowedPlatforms,
          creditCost: quotaCheck.creditCost,
          headline: copy.hook,
        });
        continue;
      }

      const runId = `tenant_${due.brandId}_${Date.now()}`;
      const tmpCardPath = path.join(os.tmpdir(), 'tenant_cards', `${runId}.png`);
      let cardPath = null;
      if (!publishImpl) {
        cardPath = await renderTenantCardPng({
          brand: due.brand,
          headline: copy.hook,
          subtitle: due.slot.caption || due.brand.tagline || '',
          outPath: tmpCardPath,
        });
      }

      const publisher = typeof publishImpl === 'function' ? publishImpl : defaultTenantPublish;
      const pubResults = await publisher({
        platforms: allowedPlatforms,
        brand: isolatedBrand,
        copy,
        cardPath,
        isolatedEnv: iso.env,
        runId,
      });

      if (cardPath && fs.existsSync(cardPath)) {
        try { fs.unlinkSync(cardPath); } catch {}
      }

      const anyOk = Array.isArray(pubResults) && pubResults.some((r) => r && r.success);
      if (!anyOk) {
        summary.errorCount += 1;
        summary.results.push({
          tenantFile,
          brandId: due.brandId,
          status: 'publish_failed',
          platforms: allowedPlatforms,
          errors: (Array.isArray(pubResults) ? pubResults : []).map((r) => r?.error).filter(Boolean),
        });
        continue;
      }

      // Update slot, metered usage, and tenant publishLog
      const targetSlot = workspace.plans[due.planIndex].scheduleSlots[due.slotIndex];
      targetSlot.status = 'published';
      targetSlot.publishedAt = nowIso;

      const nextUsage = normalizeTenantUsage(workspace.usage || {}, nowObj);
      nextUsage.creditsUsed += quotaCheck.creditCost;
      nextUsage.postsPublished += 1;
      nextUsage.dailyCounts[nextUsage.dayKey] = Number(nextUsage.dailyCounts[nextUsage.dayKey] || 0) + 1;
      nextUsage.lastPublishedAt = nowIso;
      workspace.usage = {
        monthKey: nextUsage.monthKey,
        creditsUsed: nextUsage.creditsUsed,
        postsPublished: nextUsage.postsPublished,
        dailyCounts: nextUsage.dailyCounts,
        lastPublishedAt: nextUsage.lastPublishedAt,
      };

      const logArr = Array.isArray(workspace.publishLog) ? workspace.publishLog : [];
      logArr.push({
        runId,
        brandId: due.brandId,
        headline: copy.hook,
        format,
        creditCost: quotaCheck.creditCost,
        platforms: allowedPlatforms,
        publishedAt: nowIso,
      });
      workspace.publishLog = logArr.slice(-100);
      workspace.updatedAt = nowIso;

      if (!Array.isArray(workspacesOverride)) {
        await saveRemoteTenantWorkspace({ tenantFile, workspace, env, fetchImpl });
      }

      summary.publishedCount += 1;
      summary.results.push({
        tenantFile,
        brandId: due.brandId,
        status: 'published',
        platforms: allowedPlatforms,
        creditCost: quotaCheck.creditCost,
        creditsUsed: workspace.usage.creditsUsed,
        remainingCredits: Math.max(0, quotaCheck.quota.monthlyCredits - workspace.usage.creditsUsed),
        workspace,
      });
    } catch (err) {
      summary.errorCount += 1;
      summary.results.push({
        tenantFile,
        status: 'error',
        error: err?.message || String(err),
      });
    }
  }

  return summary;
}

const isDirectRun = (() => {
  try {
    if (!process.argv[1]) return false;
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(new URL(import.meta.url));
  } catch {
    return false;
  }
})();

if (isDirectRun) {
  loadPublisherEnv();
  const dryRun = process.argv.includes('--dry-run');
  runTenantPublishingCycle({ dryRun })
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error('[TenantPublisher] Error:', err?.message || err);
      process.exitCode = 1;
    });
}
