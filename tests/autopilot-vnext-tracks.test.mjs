import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

import {
  classifyDmIntent,
  isWithinMetaDmWindow,
  buildMayaDmReply,
  notifyDmEscalationOrHotLead,
  runMayaDmInboxAgent,
} from '../autopilot/publisher/src/maya-dm-agent.mjs';
import {
  TENANT_PLAN_QUOTAS,
  isReservedInternalBrand,
  normalizeTenantUsage,
  checkTenantQuota,
  buildIsolatedTenantEnv,
  selectNextDueTenantSlot,
  buildTenantSlotCopy,
  runTenantPublishingCycle,
} from '../autopilot/publisher/src/tenant-publisher.mjs';
import {
  autoExpireStaleOffers,
  generatePricingRecommendations,
} from '../autopilot/publisher/src/pricing-advisor.mjs';
import {
  computeFunnelAttribution,
  computeDeepContentAnalytics,
} from '../autopilot/publisher/src/deep-analytics.mjs';
import { evaluateTrialReels } from '../autopilot/publisher/src/performance-eval.mjs';
import { buildDailyAnalyticsReport } from '../autopilot/publisher/src/daily-analytics-report.mjs';
import {
  DEFAULT_DEMO_DURATION_SEC,
  auditRecordedDemoVideo,
  computeLiveVideoTrimStartSec,
  shouldDismissModalButton,
} from '../autopilot/publisher/src/app-media-harvester.mjs';

const require = createRequire(import.meta.url);

// ---------- TRACK 1: Two-Way Maya DM Agent ----------
test('Track 1: classifyDmIntent classifies spam, escalations, pricing, onboarding, and product questions', () => {
  assert.equal(classifyDmIntent(''), 'ignore');
  assert.equal(classifyDmIntent('check out https://spam.example'), 'ignore');
  assert.equal(classifyDmIntent('dm for collab please'), 'ignore');
  assert.equal(classifyDmIntent('I need a refund for double charge'), 'escalation_required');
  assert.equal(classifyDmIntent('Can I speak to a human founder?'), 'escalation_required');
  assert.equal(classifyDmIntent('Do you have an enterprise custom SLA or SOC2?'), 'escalation_required');
  assert.equal(classifyDmIntent('How much does AutoPilot cost? Any promo code?'), 'pricing_purchase');
  assert.equal(classifyDmIntent('How do I connect Shopify and Stripe to get started?'), 'onboarding_setup');
  assert.equal(classifyDmIntent('Can you show me a demo of how Maya works?'), 'product_question');
  assert.equal(classifyDmIntent('Hey this looks really cool!'), 'general_inquiry');
});

test('Track 1: isWithinMetaDmWindow enforces strict 23.5h window compliance', () => {
  const now = Date.parse('2026-12-31T20:00:00Z');
  assert.equal(isWithinMetaDmWindow('2026-12-30T21:00:00Z', now), true); // 23h ago
  assert.equal(isWithinMetaDmWindow('2026-12-30T19:00:00Z', now), false); // 25h ago
  assert.equal(isWithinMetaDmWindow('2027-01-01T00:00:00Z', now), false); // far future
  assert.equal(isWithinMetaDmWindow('not-a-date', now), false);
});

test('Track 1: buildMayaDmReply injects verified promo, avoids fabricated discounts, uses LLM with fallback', async () => {
  const autopilotBrand = {
    id: 'autopilot',
    name: 'AutoPilot',
    webUrl: 'https://sentaient.com/autopilot',
    signupUrl: 'https://sentaient.com/register',
  };

  // No promo, deterministic pricing reply
  const det = await buildMayaDmReply({
    brand: autopilotBrand,
    incomingText: 'What are the pricing tiers?',
    intent: 'pricing_purchase',
    activePromo: null,
    env: {},
  });
  assert.equal(det.usedLlm, false);
  assert.equal(det.promoCode, null);
  assert.equal(det.escalateToFounder, false);
  assert.match(det.replyText, /\$49\/mo/);
  assert.match(det.replyText, /utm_source=instagram_dm_thread/);
  assert.doesNotMatch(det.replyText, /% off/i);

  // Verified promo injected
  const promoRes = await buildMayaDmReply({
    brand: autopilotBrand,
    incomingText: 'Any discount code?',
    intent: 'pricing_purchase',
    activePromo: { code: 'LAUNCH15', percentOff: 15 },
    env: {},
  });
  assert.equal(promoRes.promoCode, 'LAUNCH15');
  assert.match(promoRes.replyText, /LAUNCH15/);
  assert.match(promoRes.replyText, /15% off/);

  // Escalation never uses LLM
  let llmCalled = false;
  const esc = await buildMayaDmReply({
    brand: autopilotBrand,
    incomingText: 'I need a refund now',
    intent: 'escalation_required',
    env: { GEMINI_API_KEY: 'mock-gemini-key-test' },
    fetchImpl: async () => {
      llmCalled = true;
      return { ok: true, json: async () => ({}) };
    },
  });
  assert.equal(llmCalled, false);
  assert.equal(esc.escalateToFounder, true);
  assert.match(esc.replyText, /founder/i);

  // Gemini LLM success path
  const llmOk = await buildMayaDmReply({
    brand: autopilotBrand,
    incomingText: 'Tell me about features',
    intent: 'product_question',
    env: { GEMINI_API_KEY: 'mock-gemini-key-test' },
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'AutoPilot runs your social growth end-to-end with verified analytics.' }] } }],
      }),
    }),
  });
  assert.equal(llmOk.usedLlm, true);
  assert.match(llmOk.replyText, /utm_source=instagram_dm_thread/);

  // Gemini HTTP 500 cleanly falls back
  const llmFail = await buildMayaDmReply({
    brand: autopilotBrand,
    incomingText: 'Tell me about features',
    intent: 'product_question',
    env: { GEMINI_API_KEY: 'mock-gemini-key-test' },
    fetchImpl: async () => ({ ok: false, status: 500 }),
  });
  assert.equal(llmFail.usedLlm, false);
  assert.match(llmFail.replyText, /runs live right now in your browser/i);
});

test('Track 1: runMayaDmInboxAgent skips own/old/replied/spam threads and replies to valid threads', async () => {
  const now = new Date('2026-12-31T20:00:00Z');
  const sentPayloads = [];
  const mockFetch = async (url, opts) => {
    if (String(url).includes('/conversations')) {
      return {
        ok: true,
        json: async () => ({
          data: [
            {
              id: 't_valid_buyer',
              messages: {
                data: [
                  { id: 'm_buyer_1', message: 'How much is AutoPilot Pro?', from: { id: 'user_1', username: 'alice' }, created_time: '2026-12-31T19:00:00Z' },
                ],
              },
            },
            {
              id: 't_own',
              messages: {
                data: [
                  { id: 'm_own_1', message: 'Here is the link!', from: { id: 'ig_999', username: 'sentaient.ai' }, created_time: '2026-12-31T19:30:00Z' },
                ],
              },
            },
            {
              id: 't_old',
              messages: {
                data: [
                  { id: 'm_old_1', message: 'Pricing please', from: { id: 'user_2', username: 'bob' }, created_time: '2026-12-29T10:00:00Z' },
                ],
              },
            },
            {
              id: 't_replied',
              messages: {
                data: [
                  { id: 'm_done_1', message: 'Pricing please', from: { id: 'user_3', username: 'carol' }, created_time: '2026-12-31T19:10:00Z' },
                ],
              },
            },
            {
              id: 't_esc',
              messages: {
                data: [
                  { id: 'm_esc_1', message: 'Need to talk to the founder about a refund', from: { id: 'user_4', username: 'dave' }, created_time: '2026-12-31T19:20:00Z' },
                ],
              },
            },
          ],
        }),
      };
    }
    if (String(url).includes('/messages')) {
      sentPayloads.push(JSON.parse(opts.body));
      return { ok: true, json: async () => ({ message_id: 'out_1' }) };
    }
    return { ok: false, status: 404 };
  };

  const replied = new Set(['m_done_1']);
  const res = await runMayaDmInboxAgent({
    dryRun: false,
    env: { META_PAGE_ACCESS_TOKEN: 'meta_mock_val_123456', MAYA_DM_DISABLE_LLM: 'true' },
    fetchImpl: mockFetch,
    accountsOverride: [{ igId: 'ig_999', handle: 'sentaient.ai', brandId: 'sentaient' }],
    repliedDmIdsOverride: replied,
    now,
  });

  assert.equal(res.threadsScanned, 5);
  assert.equal(res.repliesSent, 2);
  assert.equal(res.escalations, 1);
  assert.equal(sentPayloads.length, 2);
  assert.equal(replied.has('m_buyer_1'), true);
  assert.equal(replied.has('m_esc_1'), true);

  // Telegram alerts for escalation & hot buyer
  const tgCalls = [];
  const tgFetch = async (u, o) => {
    tgCalls.push(JSON.parse(o.body));
    return { ok: true };
  };
  await notifyDmEscalationOrHotLead(
    { intent: 'escalation_required', brandId: 'autopilot', senderUsername: 'dave', commentText: 'refund please', replySent: true },
    { TELEGRAM_BOT_TOKEN: 'tg_mock_123', TELEGRAM_CHAT_ID: '42' },
    tgFetch
  );
  await notifyDmEscalationOrHotLead(
    { intent: 'pricing_purchase', brandId: 'autopilot', senderUsername: 'alice', commentText: 'price?', replySent: true },
    { TELEGRAM_BOT_TOKEN: 'tg_mock_123', TELEGRAM_CHAT_ID: '42' },
    tgFetch
  );
  assert.equal(tgCalls.length, 2);
  assert.match(tgCalls[0].text, /MAYA DM ESCALATION/);
  assert.match(tgCalls[1].text, /MAYA DM HOT BUYER/);
});

// ---------- TRACK 2: Multi-Tenant Metered Publisher ----------
test('Track 2: TENANT_PLAN_QUOTAS, month rollover, credit limits, daily cap, and cooldown work strictly', () => {
  const now = new Date('2026-12-31T20:00:00Z');
  assert.equal(TENANT_PLAN_QUOTAS.starter.monthlyCredits, 60);
  assert.equal(TENANT_PLAN_QUOTAS.agency.monthlyCredits, 1000);
  assert.equal(isReservedInternalBrand('sentaient'), true);
  assert.equal(isReservedInternalBrand('acme-coffee'), false);

  // Month rollover resets usage
  const rolled = normalizeTenantUsage({ monthKey: '2026-11', creditsUsed: 59, postsPublished: 59 }, now);
  assert.equal(rolled.monthKey, '2026-12');
  assert.equal(rolled.creditsUsed, 0);

  // Monthly credit limit exceeded
  const overMonthly = checkTenantQuota({
    workspace: { planTier: 'free', usage: { monthKey: '2026-12', creditsUsed: 9, dailyCounts: {} } },
    format: 'carousel', // cost 2
    now,
  });
  assert.equal(overMonthly.allowed, false);
  assert.equal(overMonthly.reason, 'monthly_credit_limit_reached');

  // Daily post limit exceeded
  const overDaily = checkTenantQuota({
    workspace: { planTier: 'free', usage: { monthKey: '2026-12', creditsUsed: 1, dailyCounts: { '2026-12-31': 1 } } },
    format: 'image_post',
    now,
  });
  assert.equal(overDaily.allowed, false);
  assert.equal(overDaily.reason, 'daily_post_limit_reached');

  // Cooldown active
  const inCooldown = checkTenantQuota({
    workspace: {
      planTier: 'pro',
      usage: { monthKey: '2026-12', creditsUsed: 2, dailyCounts: { '2026-12-31': 1 }, lastPublishedAt: '2026-12-31T19:40:00Z' },
    },
    format: 'image_post',
    now,
  });
  assert.equal(inCooldown.allowed, false);
  assert.equal(inCooldown.reason, 'tenant_cooldown_active');
});

test('Track 2: buildIsolatedTenantEnv NEVER inherits process.env secrets and forces alsoPostToDefault=false', () => {
  const prevMeta = process.env.META_PAGE_ACCESS_TOKEN;
  process.env.META_PAGE_ACCESS_TOKEN = 'host_secret_should_never_leak';
  try {
    const emptyIso = buildIsolatedTenantEnv({ id: 'acme', socialAccounts: { alsoPostToDefault: true } }, {});
    assert.equal(emptyIso.hasCredentials, false);
    assert.equal(emptyIso.env.META_PAGE_ACCESS_TOKEN, undefined);
    assert.equal(emptyIso.sanitizedSocialAccounts.alsoPostToDefault, false);

    const ownIso = buildIsolatedTenantEnv(
      { id: 'acme' },
      { metaAccessToken: 'tenant_own_meta_tok_123', instagramAccountIds: ['ig_acme_1'], linkedinAccessToken: 'tenant_li_tok_456', linkedinAuthorUrns: ['urn:li:organization:777'] }
    );
    assert.equal(ownIso.hasCredentials, true);
    assert.deepEqual(ownIso.readyPlatforms, ['instagram', 'linkedin']);
    assert.equal(ownIso.env.META_PAGE_ACCESS_TOKEN, 'tenant_own_meta_tok_123');
    assert.equal(ownIso.env.LINKEDIN_USE_PERSONAL, 'false');
    assert.equal(ownIso.sanitizedSocialAccounts.alsoPostToDefault, false);
  } finally {
    if (prevMeta === undefined) delete process.env.META_PAGE_ACCESS_TOKEN;
    else process.env.META_PAGE_ACCESS_TOKEN = prevMeta;
  }
});

test('Track 2: runTenantPublishingCycle isolates tenant errors, enforces IG link-free captions, and meters usage', async () => {
  const now = new Date('2026-12-31T20:00:00Z');
  const workspaces = [
    {
      tenantFile: 'tenant_good.json',
      workspace: {
        planTier: 'starter',
        brands: {
          acme: { id: 'acme', name: 'Acme Roasters', websiteUrl: 'https://acme.example', commentKeyword: 'BREW' },
        },
        socialAccounts: {
          acme: { metaAccessToken: 'acme_tok_123456', instagramAccountIds: ['ig_acme'] },
        },
        plans: [
          {
            brandId: 'acme',
            scheduleSlots: [
              { id: 's1', brandId: 'acme', title: 'Fresh Small Batch Roast', format: 'carousel', caption: 'Visit https://acme.example today', status: 'pending' },
            ],
          },
        ],
        usage: { monthKey: '2026-12', creditsUsed: 5, postsPublished: 3, dailyCounts: {} },
      },
    },
    {
      tenantFile: 'tenant_bad.json',
      workspace: {
        planTier: 'starter',
        brands: { broken: { id: 'broken', name: 'Broken Co' } },
        socialAccounts: { broken: { metaAccessToken: 'brk_tok_123456', instagramAccountIds: ['ig_brk'] } },
        plans: [{ brandId: 'broken', scheduleSlots: [{ id: 'b1', brandId: 'broken', title: 'Boom', status: 'pending' }] }],
      },
    },
  ];

  const copyCheck = buildTenantSlotCopy({ brand: workspaces[0].workspace.brands.acme, slot: workspaces[0].workspace.plans[0].scheduleSlots[0] });
  assert.doesNotMatch(copyCheck.instagramCaption, /https?:\/\//i);
  assert.match(copyCheck.instagramCaption, /BREW/);

  assert.ok(selectNextDueTenantSlot(workspaces[0].workspace, now));

  const res = await runTenantPublishingCycle({
    dryRun: false,
    workspacesOverride: workspaces,
    now,
    publishImpl: async ({ brand, isolatedEnv }) => {
      if (brand.id === 'broken') throw new Error('Simulated tenant failure');
      assert.equal(isolatedEnv.META_PAGE_ACCESS_TOKEN, 'acme_tok_123456');
      return [{ platform: 'instagram', success: true }];
    },
  });

  assert.equal(res.publishedCount, 1);
  assert.equal(res.errorCount, 1);
  const goodResult = res.results.find((r) => r.tenantFile === 'tenant_good.json');
  assert.equal(goodResult.status, 'published');
  assert.equal(goodResult.creditCost, 2);
  assert.equal(goodResult.creditsUsed, 7);
  assert.equal(goodResult.remainingCredits, 53);
  assert.equal(goodResult.workspace.plans[0].scheduleSlots[0].status, 'published');
});

test('Track 2: autopilot-planner.js preserves server-owned planTier/usage/publishLog on save_client_workspace', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SECRET_KEY;
  const prevSvcKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_URL = 'https://mock-sb.example';
  process.env.SUPABASE_SECRET_KEY = 'mock_service_key_for_test';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock_service_key_for_test';

  const origFetch = globalThis.fetch;
  let savedBody = null;
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('/auth/v1/user')) {
      return { ok: true, json: async () => ({ id: 'uid_test_1', email: 'client@example.com' }) };
    }
    if (String(url).includes('/tenants/')) {
      if ((opts?.method || 'GET') === 'GET') {
        return {
          ok: true,
          json: async () => ({
            ownerUid: 'uid_test_1',
            planTier: 'pro',
            usage: { monthKey: '2026-12', creditsUsed: 42, postsPublished: 20 },
            publishLog: [{ runId: 'r1' }],
            brands: {},
            plans: [],
            rules: [],
            socialAccounts: {},
          }),
        };
      }
      savedBody = JSON.parse(opts.body);
      return { ok: true, json: async () => ({}) };
    }
    return { ok: true, json: async () => ({}) };
  };

  try {
    const planner = require('../netlify/functions/autopilot-planner.js');
    const resp = await planner.handler({
      httpMethod: 'POST',
      headers: { Authorization: 'Bearer mock-jwt-token-1234567890' },
      body: JSON.stringify({
        action: 'save_client_workspace',
        planTier: 'agency', // attempt to tamper
        usage: { creditsUsed: 0 }, // attempt to reset credits
        brands: { mybrand: { id: 'mybrand', name: 'My Brand' } },
      }),
    });
    assert.equal(resp.statusCode, 200);
    assert.equal(savedBody.planTier, 'pro');
    assert.equal(savedBody.usage.creditsUsed, 42);
    assert.equal(savedBody.publishLog.length, 1);
  } finally {
    globalThis.fetch = origFetch;
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SECRET_KEY;
    else process.env.SUPABASE_SECRET_KEY = prevKey;
    if (prevSvcKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevSvcKey;
  }
});

// ---------- TRACK 3: Full-Funnel Attribution, Trial Reels & Pricing Advisor ----------
test('Track 3: computeFunnelAttribution and computeDeepContentAnalytics aggregate full funnel cleanly', () => {
  const commentEvents = [
    { platform: 'instagram', brandId: 'autopilot', intent: 'pricing_question', stage: 'comment', replySent: true, dmSent: true },
    { platform: 'linkedin', brandId: 'autopilot', intent: 'keyword_trigger', stage: 'comment', replySent: true, dmSent: false },
    { platform: 'instagram_dm', brandId: 'autopilot', intent: 'pricing_purchase', stage: 'dm_reply', replySent: true, escalated: false },
    { platform: 'instagram_dm', brandId: 'autopilot', intent: 'escalation_required', stage: 'dm_reply', replySent: true, escalated: true },
  ];
  const conversions = [
    { brandId: 'autopilot', revenueCents: 14900 },
  ];

  const funnel = computeFunnelAttribution({ commentEvents, conversions });
  assert.equal(funnel.commentsReplied, 2);
  assert.equal(funnel.dmsSent, 1);
  assert.equal(funnel.dmRepliesHandled, 2);
  assert.equal(funnel.dmEscalations, 1);
  assert.equal(funnel.linkedinReplies, 1);
  assert.equal(funnel.pricingInquiries, 2);
  assert.equal(funnel.checkouts, 1);
  assert.equal(funnel.revenueCents, 14900);
  assert.equal(funnel.commentToDmRate, 50);

  const deep = computeDeepContentAnalytics({ publishedEntries: [], conversions, commentEvents });
  assert.equal(deep.funnelAttribution.revenueCents, 14900);
});

test('Track 3: evaluateTrialReels classifies winner_graduate, testing, and underperformer_retire', () => {
  const now = new Date('2026-12-31T20:00:00Z');
  const res = evaluateTrialReels({
    now,
    publishedEntries: [
      { runId: 'std1', brandId: 'autopilot', postFormat: 'reel', isTrialReel: false, actualMetrics: { views: 100, engagementRate: 4 } },
      { runId: 'tr_win', brandId: 'autopilot', brandName: 'AutoPilot', title: 'Stop Posting Manually', postFormat: 'reel', isTrialReel: true, publishedAt: '2026-12-30T10:00:00Z', actualMetrics: { views: 160, engagementRate: 7.5 } },
      { runId: 'tr_old_low', brandId: 'sphinx', title: 'Old Low Test', postFormat: 'reel', isTrialReel: true, publishedAt: '2026-12-28T00:00:00Z', actualMetrics: { views: 8, engagementRate: 0.5 } },
      { runId: 'tr_new', brandId: 'maya', title: 'Fresh Test', postFormat: 'reel', isTrialReel: true, publishedAt: '2026-12-31T18:00:00Z', actualMetrics: { views: 10, engagementRate: 1 } },
    ],
  });

  assert.equal(res.standardBaselineViews, 100);
  assert.equal(res.winnersCount, 1);
  assert.equal(res.retiredCount, 1);
  assert.equal(res.testingCount, 1);
  assert.equal(res.sequelBlueprints[0].recommendedAction, 'graduate_to_main_feed_and_produce_sequel');
});

test('Track 3: autoExpireStaleOffers & generatePricingRecommendations produce immutable advice', () => {
  const now = new Date('2026-12-31T20:00:00Z');
  const inputOffers = [
    { code: 'EXPIRED10', active: true, expiresAt: '2026-12-20T00:00:00Z' },
    { code: 'SOON20', active: true, expiresAt: '2027-01-01T12:00:00Z' },
  ];
  const exp = autoExpireStaleOffers(inputOffers, now);
  assert.equal(inputOffers[0].active, true); // immutable!
  assert.equal(exp.offers[0].active, false);
  assert.deepEqual(exp.expiredCodes, ['EXPIRED10']);
  assert.deepEqual(exp.expiringSoonCodes, ['SOON20']);

  const recs = generatePricingRecommendations({
    now,
    offers: inputOffers,
    evalReport: { brandSummary: [{ brandId: 'autopilot', views: 800 }] },
    funnelAttribution: {
      pricingInquiries: 4,
      dmsSent: 3,
      byBrand: {
        autopilot: { pricingInquiries: 4, dmsSent: 3, checkouts: 0, dmToSaleRate: 0 },
        legaleagle: { pricingInquiries: 2, dmsSent: 5, checkouts: 3, dmToSaleRate: 60 },
      },
    },
  });
  assert.ok(recs.totalRecommendations >= 3);
  assert.ok(recs.recommendations.some((r) => r.type === 'stale_or_expiring_promo'));
  assert.ok(recs.recommendations.some((r) => r.type === 'high_intent_zero_checkout' && r.brandId === 'autopilot'));
  assert.ok(recs.recommendations.some((r) => r.type === 'winning_tier_upsell' && r.brandId === 'legaleagle'));

  const digest = buildDailyAnalyticsReport({
    now,
    evalReport: {
      totals: { views: 800, engagements: 40 },
      funnelAttribution: { commentsReplied: 5, dmsSent: 3, dmRepliesHandled: 2, dmEscalations: 1, checkouts: 1, dmToSaleRate: 20, revenueCents: 14900 },
      trialReelEvaluation: { totalTrialReels: 2, winnersCount: 1, testingCount: 1, retiredCount: 0, winners: [{ brandName: 'AutoPilot', winningTitle: 'Win Reel', views: 200, engagementRate: 8, sequelAngle: 'Part 2' }] },
      pricingRecommendations: recs,
    },
  });
  const tgJoined = digest.telegramChunks.join('\n');
  assert.match(tgJoined, /FUNNEL: COMMENTS/);
  assert.match(tgJoined, /TRIAL REELS & SEQUEL QUEUE/);
  assert.match(tgJoined, /PRICING & PROMO ADVISOR/);
  assert.match(digest.emailHtml, /Full-Funnel Attribution/);
  assert.match(digest.emailHtml, /Trial Reel Winners/);
  assert.match(digest.emailHtml, /Autonomous Pricing &amp; Promo Advisor/);
});

// ---------- TRACK 4: Sphinx & Maya Harvester Polish ----------
test('Track 4: shouldDismissModalButton and computeLiveVideoTrimStartSec handle checkmarks and trim math', () => {
  assert.equal(shouldDismissModalButton('✓ ACCEPT ALL'), true);
  assert.equal(shouldDismissModalButton('Skip for Now'), true);
  assert.equal(shouldDismissModalButton('Accept & Continue'), true);
  assert.equal(shouldDismissModalButton('ESSENTIAL ONLY'), true);
  assert.equal(shouldDismissModalButton('Close Sandbox'), false);
  assert.equal(shouldDismissModalButton('Accept', 'Close drawer'), false);

  assert.equal(computeLiveVideoTrimStartSec(0), 0.9);
  assert.equal(computeLiveVideoTrimStartSec(5000), 5.35);
  assert.equal(computeLiveVideoTrimStartSec(12400), 12.75);
  assert.ok(DEFAULT_DEMO_DURATION_SEC >= 15, `Expected multi-screen demo duration >= 15s, got ${DEFAULT_DEMO_DURATION_SEC}`);
});

test('Track 4: auditRecordedDemoVideo rejects static/frozen video when minMotionDelta is enforced', async () => {
  const { execFileSync } = await import('node:child_process');
  const ffmpegStatic = (await import('../autopilot/publisher/node_modules/ffmpeg-static/index.js')).default;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'static-qa-'));
  const staticMp4 = path.join(tmpDir, 'static.mp4');
  try {
    execFileSync(ffmpegStatic, [
      '-y', '-f', 'lavfi', '-i', 'color=c=0x1e3a5f:s=1080x1920:r=24:d=6',
      '-vf', 'drawbox=x=100:y=200:w=880:h=1520:color=white@0.8:t=fill',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', staticMp4,
    ], { stdio: 'ignore' });
    const qa = await auditRecordedDemoVideo({ videoPath: staticMp4, minDurationSec: 5.0, minBytes: 1000, minMotionDelta: 3.0 });
    assert.equal(qa.passed, false);
    assert.ok(qa.issues.some((i) => /static\/frozen/i.test(i)), `Expected static/frozen QA issue, got: ${JSON.stringify(qa.issues)}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
