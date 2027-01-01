import fs from 'fs';
import path from 'path';
import { PUBLISHER_ROOT, loadPublisherEnv } from './env.mjs';
import { loadBrandCatalog } from './rotation.mjs';
import { buildMayaHandoffUrl, buildTrackingUrl } from './utm.mjs';
import { loadRemoteJsonState, saveRemoteJsonState } from './library-publisher.mjs';
import {
  loadActiveVerifiedPromoForBrand,
  loadBrandAccountsMap,
  detectBrandFromText,
} from './comment-responder.mjs';

const REPLIED_DM_CACHE_PATH = path.join(PUBLISHER_ROOT, 'logs', 'replied_dm_messages.json');
const REMOTE_REPLIED_DM_OBJECT = 'replied-dm-messages.json';
const META_GRAPH_VERSION = 'v22.0';
const DM_WINDOW_MS = 23.5 * 60 * 60 * 1000;
const CLOCK_SKEW_MS = 60 * 1000;
const SPAM_RE = /http:\/\/|https:\/\/|whatsapp|crypto promo|dm for collab|follow back|telegram\.me|t\.me\//i;
const ESCALATION_RE =
  /\b(refund|chargeback|dispute|double charged|billing issue|cancel my|lawyer|attorney|legal threat|gdpr|data deletion request|soc\s?2|msa|custom sla|enterprise contract|speak to (?:a )?(?:human|founder|person|owner|ceo)|talk to (?:a )?(?:human|founder|person|owner|ceo)|real person)\b/i;
const PRICING_PURCHASE_RE =
  /\b(price|pricing|cost|how much|plan|plans|tier|tiers|subscribe|subscription|buy|purchase|checkout|discount|promo|coupon|code|trial|free tier|upgrade|pay)\b/i;
const ONBOARDING_SETUP_RE =
  /\b(setup|set up|connect|integrate|integration|onboard|onboarding|shopify|stripe|api key|webhook|how do i start|get started|getting started|install)\b/i;
const PRODUCT_QUESTION_RE =
  /\b(feature|features|demo|maya|avatar|how does it work|what does it do|compare|difference|versus|vs|walkthrough|tour)\b/i;

const AUTOPILOT_VERIFIED_PRICING =
  'Starter $49/mo (1 brand, 60 credits), Pro $149/mo (5 brands, 250 credits), Agency $399/mo (25 brands, 1,000 credits). Onboarding: https://sentaient.com/autopilot/planner?tab=onboarding';

export function classifyDmIntent(text = '') {
  const clean = String(text || '').trim();
  if (!clean || clean.length < 2) return 'ignore';
  if (SPAM_RE.test(clean)) return 'ignore';
  if (ESCALATION_RE.test(clean)) return 'escalation_required';
  if (PRICING_PURCHASE_RE.test(clean)) return 'pricing_purchase';
  if (ONBOARDING_SETUP_RE.test(clean)) return 'onboarding_setup';
  if (PRODUCT_QUESTION_RE.test(clean)) return 'product_question';
  return 'general_inquiry';
}

export function isWithinMetaDmWindow(createdTimeIso, nowMs = Date.now()) {
  if (!createdTimeIso) return false;
  const ts = new Date(createdTimeIso).getTime();
  if (!Number.isFinite(ts)) return false;
  const ageMs = nowMs - ts;
  return ageMs >= -CLOCK_SKEW_MS && ageMs <= DM_WINDOW_MS;
}

function formatPromoSentence(promo) {
  if (!promo?.code) return null;
  if (promo.percentOff) {
    return `Verified active offer: use code ${promo.code} for ${promo.percentOff}% off at checkout.`;
  }
  if (promo.amountOffCents) {
    const dollars = (promo.amountOffCents / 100).toFixed(2).replace(/\.00$/, '');
    return `Verified active offer: use code ${promo.code} for $${dollars} off at checkout.`;
  }
  return `Verified active offer: use code ${promo.code} at checkout.`;
}

function buildDeterministicDmReply({ brand, intent, webUrl, mayaUrl, promoLine }) {
  const isAutopilot = String(brand.id || '').toLowerCase() === 'autopilot';
  if (intent === 'escalation_required') {
    return [
      `Got your message — I'm flagging this directly to our founder so you get a personal follow-up right away.`,
      `While they jump in, you can also review ${brand.name} directly here: ${webUrl}`,
    ].join('\n');
  }
  if (intent === 'pricing_purchase') {
    const pricingLine = isAutopilot
      ? `Current AutoPilot plans: ${AUTOPILOT_VERIFIED_PRICING}`
      : `Explore current plans and launch ${brand.name} live in your browser: ${webUrl}`;
    return [
      pricingLine,
      ...(isAutopilot ? [`Direct link: ${webUrl}`] : []),
      ...(promoLine ? [promoLine] : []),
      `Want help picking the best tier? Chat live with me here: ${mayaUrl}`,
    ].join('\n');
  }
  if (intent === 'onboarding_setup') {
    const startUrl = isAutopilot
      ? 'https://sentaient.com/autopilot/planner?tab=onboarding'
      : webUrl;
    return [
      `You can get set up in a few minutes right in your browser (no download required): ${startUrl}`,
      isAutopilot ? `Direct workspace link: ${webUrl}` : null,
      `If you want a step-by-step walkthrough, chat live with me here: ${mayaUrl}`,
    ]
      .filter(Boolean)
      .join('\n');
  }
  if (intent === 'product_question') {
    return [
      `${brand.name} runs live right now in your browser (no App Store wait): ${webUrl}`,
      `Want a quick live walkthrough or feature breakdown? Chat with me here: ${mayaUrl}`,
    ].join('\n');
  }
  return [
    `Thanks for reaching out about ${brand.name}! You can launch it live in your browser here: ${webUrl}`,
    `Have questions on features or pricing? Chat live with me anytime: ${mayaUrl}`,
  ].join('\n');
}

export async function buildMayaDmReply({
  brand,
  incomingText = '',
  intent = 'general_inquiry',
  conversationHistory = [],
  activePromo = null,
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const activeBrand = brand || {
    id: 'sentaient',
    name: 'SentAIent',
    webUrl: 'https://sentaient.com',
    signupUrl: 'https://sentaient.com/register',
  };
  const promo = activePromo === null ? loadActiveVerifiedPromoForBrand(activeBrand.id) : activePromo;
  const promoLine = formatPromoSentence(promo);
  const webUrl = buildTrackingUrl(activeBrand.webUrl || 'https://sentaient.com', {
    platform: 'instagram_dm_thread',
    brandId: activeBrand.id,
    angle: `maya_dm_${intent}`,
  });
  const mayaUrl = buildMayaHandoffUrl({
    brand: activeBrand,
    hook: String(incomingText || activeBrand.name).slice(0, 60),
    platform: 'instagram_dm_thread',
    angle: `maya_dm_${intent}`,
  });

  // Never rely on an LLM for escalation safety
  if (intent === 'escalation_required') {
    return {
      replyText: buildDeterministicDmReply({ brand: activeBrand, intent, webUrl, mayaUrl, promoLine }),
      usedLlm: false,
      promoCode: promo?.code || null,
      handoffUrl: webUrl,
      mayaUrl,
      escalateToFounder: true,
    };
  }

  const geminiKey = String(env.GEMINI_API_KEY || '').trim();
  const llmDisabled = String(env.MAYA_DM_DISABLE_LLM || '').toLowerCase() === 'true';
  if (geminiKey && !llmDisabled && typeof fetchImpl === 'function') {
    const isAutopilot = String(activeBrand.id || '').toLowerCase() === 'autopilot';
    const historySnippet = (Array.isArray(conversationHistory) ? conversationHistory : [])
      .slice(-4)
      .map((m) => `${m.role === 'brand' ? 'Maya' : 'Prospect'}: ${String(m.text || '').slice(0, 200)}`)
      .join('\n');

    const systemPrompt = [
      `You are Maya, the autonomous AI sales & support concierge for ${activeBrand.name} (by SentAIent).`,
      `Write a concise, natural, warm Instagram DM reply (max 560 characters, plain text, no markdown).`,
      `MUST include this exact verified URL: ${webUrl}`,
      promoLine ? `You may include this verified promo exactly as written: ${promoLine}` : 'Do NOT invent or mention any discount code or promo.',
      isAutopilot
        ? `Only quote these verified AutoPilot plans: ${AUTOPILOT_VERIFIED_PRICING}`
        : `Do NOT invent specific prices, discounts, or App Store download dates — the app runs live in browser.`,
      `Keep it helpful and conversion-focused with one clear next step.`,
    ].join('\n');

    const userPrompt = [
      historySnippet ? `Recent thread:\n${historySnippet}` : null,
      `Latest prospect message: "${String(incomingText || '').slice(0, 500)}"`,
      `Classified intent: ${intent}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.45, maxOutputTokens: 240 },
          }),
        }
      );
      if (res?.ok) {
        const data = await res.json().catch(() => ({}));
        const rawText = String(
          data?.candidates?.[0]?.content?.parts?.map((p) => p?.text || '').join('') || ''
        ).trim();
        if (rawText && rawText.length >= 20 && rawText.includes(webUrl)) {
          return {
            replyText: rawText.slice(0, 600),
            usedLlm: true,
            promoCode: promo?.code || null,
            handoffUrl: webUrl,
            mayaUrl,
            escalateToFounder: false,
          };
        }
        if (rawText && rawText.length >= 20) {
          const appended = `${rawText}\n${webUrl}`.slice(0, 600);
          if (appended.includes(webUrl)) {
            return {
              replyText: appended,
              usedLlm: true,
              promoCode: promo?.code || null,
              handoffUrl: webUrl,
              mayaUrl,
              escalateToFounder: false,
            };
          }
        }
      }
    } catch {
      // Fall through cleanly to deterministic verified reply
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    replyText: buildDeterministicDmReply({ brand: activeBrand, intent, webUrl, mayaUrl, promoLine }),
    usedLlm: false,
    promoCode: promo?.code || null,
    handoffUrl: webUrl,
    mayaUrl,
    escalateToFounder: false,
  };
}

export async function notifyDmEscalationOrHotLead(event, env = process.env, fetchImpl = fetch) {
  const botToken = String(env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = String(env.TELEGRAM_CHAT_ID || '').trim();
  if (!botToken || !chatId || !event || event.dryRun) return false;
  if (event.intent !== 'escalation_required' && event.intent !== 'pricing_purchase') return false;

  const heading =
    event.intent === 'escalation_required'
      ? '🚨 MAYA DM ESCALATION — FOUNDER NEEDED'
      : '💰 MAYA DM HOT BUYER';
  const lines = [
    heading,
    `Brand: ${event.brandId || 'sentaient'}`,
    `Sender: ${event.senderUsername || event.senderId || 'unknown'}`,
    `Message: "${String(event.commentText || event.incomingText || '').slice(0, 220)}"`,
    event.promoCode ? `Promo Shared: ${event.promoCode}` : null,
    event.replySent ? 'Maya Replied: Yes' : 'Maya Replied: No',
    event.handoffUrl ? `Link: ${event.handoffUrl}` : null,
  ].filter(Boolean);

  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: lines.join('\n'), disable_web_page_preview: true }),
    });
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

function loadRepliedDmIdsLocal() {
  if (!fs.existsSync(REPLIED_DM_CACHE_PATH)) return new Set();
  try {
    const parsed = JSON.parse(fs.readFileSync(REPLIED_DM_CACHE_PATH, 'utf-8'));
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveRepliedDmIdsLocal(set) {
  try {
    fs.mkdirSync(path.dirname(REPLIED_DM_CACHE_PATH), { recursive: true });
    fs.writeFileSync(REPLIED_DM_CACHE_PATH, JSON.stringify(Array.from(set).slice(-2000), null, 2), 'utf-8');
  } catch {
    // Non-fatal local persist
  }
}

async function loadRepliedDmIdsSynced(env = process.env) {
  const local = loadRepliedDmIdsLocal();
  try {
    const remote = await loadRemoteJsonState(REMOTE_REPLIED_DM_OBJECT, env);
    if (Array.isArray(remote?.ids)) {
      for (const id of remote.ids) local.add(String(id));
    }
  } catch {
    // Non-fatal fallback
  }
  return local;
}

async function saveRepliedDmIdsSynced(set, env = process.env) {
  const ids = Array.from(set).slice(-2000);
  saveRepliedDmIdsLocal(set);
  try {
    await saveRemoteJsonState(REMOTE_REPLIED_DM_OBJECT, { updatedAt: new Date().toISOString(), ids }, env);
  } catch {
    // Non-fatal remote persist
  }
}

export async function runMayaDmInboxAgent({
  dryRun = false,
  limit = 10,
  env = process.env,
  fetchImpl = fetch,
  accountsOverride = null,
  repliedDmIdsOverride = null,
  now = new Date(),
} = {}) {
  const token = String(
    env.META_PAGE_ACCESS_TOKEN || env.FACEBOOK_PAGE_ACCESS_TOKEN || env.META_ACCESS_TOKEN || ''
  ).trim();
  if (!token || token.length < 8) {
    return {
      mode: 'maya_dm_inbox',
      status: dryRun ? 'dry_run_no_meta_token' : 'blocked_no_meta_token',
      scannedAccounts: 0,
      threadsScanned: 0,
      repliesSent: 0,
      escalations: 0,
      errors: [],
      actions: [],
    };
  }

  const catalog = loadBrandCatalog();
  const igAccounts = Array.isArray(accountsOverride) ? accountsOverride : loadBrandAccountsMap().igAccounts;
  const repliedIds = repliedDmIdsOverride instanceof Set ? repliedDmIdsOverride : await loadRepliedDmIdsSynced(env);
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();

  let threadsScanned = 0;
  let repliesSent = 0;
  let escalations = 0;
  const errors = [];
  const actions = [];

  for (const acct of igAccounts) {
    const igId = String(acct?.igId || '').trim();
    if (!igId) continue;
    const ownHandle = String(acct?.handle || '').toLowerCase().replace(/^@/, '');

    try {
      const convUrl = `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(igId)}/conversations?platform=instagram&fields=id,updated_time,participants,messages.limit(6){id,message,from,created_time}&limit=${Math.min(limit, 15)}&access_token=${encodeURIComponent(token)}`;
      const convRes = await fetchImpl(convUrl);
      if (!convRes?.ok) {
        errors.push(`IG ${igId} conversations HTTP ${convRes?.status || 0}`);
        continue;
      }
      const convData = await convRes.json().catch(() => ({}));
      const threads = Array.isArray(convData?.data) ? convData.data : [];

      for (const thread of threads) {
        threadsScanned += 1;
        const messages = Array.isArray(thread?.messages?.data) ? thread.messages.data : [];
        const newest = messages[0];
        if (!newest) continue;

        const messageId = String(newest.id || '').trim();
        const text = String(newest.message || '').trim();
        const senderId = String(newest?.from?.id || '').trim();
        const senderUsername = String(newest?.from?.username || '').trim();
        const senderNorm = senderUsername.toLowerCase().replace(/^@/, '');

        if (!messageId || !text || !senderId) continue;
        if (repliedIds.has(messageId)) continue;
        if (senderId === igId || (ownHandle && senderNorm === ownHandle)) continue;
        if (!isWithinMetaDmWindow(newest.created_time, nowMs)) continue;

        const intent = classifyDmIntent(text);
        if (intent === 'ignore') continue;

        const history = [...messages]
          .reverse()
          .map((m) => {
            const mFromId = String(m?.from?.id || '').trim();
            const mUser = String(m?.from?.username || '').toLowerCase().replace(/^@/, '');
            const isBrand = mFromId === igId || (ownHandle && mUser === ownHandle);
            return { role: isBrand ? 'brand' : 'prospect', text: String(m?.message || '').trim() };
          })
          .filter((m) => m.text);

        const threadText = history.map((h) => h.text).join(' ');
        const matchedBrand = detectBrandFromText(threadText, catalog.brands, acct.brandId || 'sentaient');

        const built = await buildMayaDmReply({
          brand: matchedBrand,
          incomingText: text,
          intent,
          conversationHistory: history,
          env,
          fetchImpl,
        });

        if (dryRun) {
          actions.push({
            platform: 'instagram_dm',
            accountId: igId,
            threadId: thread.id,
            commentId: messageId,
            senderId,
            senderUsername,
            brandId: matchedBrand.id,
            intent,
            incomingText: text,
            commentText: text,
            plannedReply: built.replyText,
            usedLlm: built.usedLlm,
            promoCode: built.promoCode,
            handoffUrl: built.handoffUrl,
            escalateToFounder: built.escalateToFounder,
            dryRun: true,
          });
          if (built.escalateToFounder) escalations += 1;
          continue;
        }

        let replySent = false;
        let replyError = null;
        try {
          const sendRes = await fetchImpl(
            `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(igId)}/messages?access_token=${encodeURIComponent(token)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                recipient: { id: senderId },
                message: { text: built.replyText },
              }),
            }
          );
          if (sendRes?.ok) {
            replySent = true;
            repliesSent += 1;
            repliedIds.add(messageId);
            if (built.escalateToFounder) escalations += 1;
          } else {
            replyError = `HTTP ${sendRes?.status || 0}`;
          }
        } catch (err) {
          replyError = err?.message || String(err);
        }

        actions.push({
          platform: 'instagram_dm',
          accountId: igId,
          threadId: thread.id,
          commentId: messageId,
          senderId,
          senderUsername,
          brandId: matchedBrand.id,
          intent,
          stage: 'dm_reply',
          incomingText: text,
          commentText: text,
          dmSent: true,
          replySent,
          usedLlm: built.usedLlm,
          promoCode: built.promoCode,
          handoffUrl: built.handoffUrl,
          escalateToFounder: built.escalateToFounder,
          ...(replyError && !replySent ? { replyError } : {}),
        });
      }
    } catch (err) {
      errors.push(`IG DM ${igId}: ${err?.message || err}`);
    }
  }

  if (!dryRun && !(repliedDmIdsOverride instanceof Set) && repliesSent > 0) {
    await saveRepliedDmIdsSynced(repliedIds, env);
  }

  return {
    mode: 'maya_dm_inbox',
    status: dryRun ? 'dry_run' : 'completed',
    scannedAccounts: igAccounts.length,
    threadsScanned,
    repliesSent,
    escalations,
    errors,
    actions,
  };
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
  runMayaDmInboxAgent({ dryRun })
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error('[MayaDmAgent] Error:', err?.message || err);
      process.exitCode = 1;
    });
}
