import fs from 'fs';
import path from 'path';
import { PUBLISHER_ROOT, REPO_ROOT } from './env.mjs';

export const DEFAULT_RULES_CONFIG_PATH = path.join(PUBLISHER_ROOT, 'config', 'content-rules.json');
export const DEFAULT_PRICING_OFFERS_PATH = path.join(PUBLISHER_ROOT, 'data', 'pricing-offers.json');
export const DEFAULT_PUBLIC_RULES_CONFIG_PATH = path.join(
  REPO_ROOT,
  'public',
  'data',
  'autopilot-rules-config.json'
);

export function loadRulesConfig(configPath = DEFAULT_RULES_CONFIG_PATH) {
  if (!fs.existsSync(configPath)) {
    return {
      version: '1.0.0',
      updatedAt: new Date().toISOString(),
      variableDefinitions: [],
      rules: [],
      suggestionTemplates: [],
      brandProfiles: {},
    };
  }
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

export function saveRulesConfig(
  config,
  configPath = DEFAULT_RULES_CONFIG_PATH,
  publicPath = DEFAULT_PUBLIC_RULES_CONFIG_PATH
) {
  const next = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(next, null, 2), 'utf-8');
  if (publicPath) {
    fs.mkdirSync(path.dirname(publicPath), { recursive: true });
    fs.writeFileSync(publicPath, JSON.stringify(next, null, 2), 'utf-8');
  }
  return next;
}

export function evaluateSingleCondition(condition, context = {}) {
  const rawLeft = context[condition?.variable];
  const left = rawLeft === undefined || rawLeft === null ? '' : String(rawLeft).toLowerCase();
  const op = String(condition?.operator || 'eq').toLowerCase();
  const rightRaw = condition?.value;

  const list = Array.isArray(rightRaw)
    ? rightRaw.map((v) => String(v).toLowerCase())
    : String(rightRaw || '')
        .split(',')
        .map((v) => v.trim().toLowerCase())
        .filter(Boolean);
  const scalar = String(Array.isArray(rightRaw) ? rightRaw[0] || '' : rightRaw || '').toLowerCase();

  switch (op) {
    case 'eq':
      return left === scalar;
    case 'neq':
      return left !== scalar;
    case 'in':
      return list.includes(left);
    case 'not_in':
      return !list.includes(left);
    case 'contains':
      return left.includes(scalar);
    default:
      return false;
  }
}

export function matchesConditions(conditions = [], context = {}) {
  if (!Array.isArray(conditions) || conditions.length === 0) {
    return { matched: true, matchedConditions: [] };
  }
  const matchedConditions = [];
  for (const cond of conditions) {
    if (!evaluateSingleCondition(cond, context)) {
      return { matched: false, matchedConditions: [] };
    }
    matchedConditions.push(cond);
  }
  return { matched: true, matchedConditions };
}

function resolveCurrentTimeWindow(now = new Date()) {
  const dow = now.getUTCDay();
  if (dow === 0 || dow === 6) return 'weekend';
  const hr = now.getUTCHours();
  if (hr < 12) return 'morning';
  if (hr < 18) return 'afternoon';
  return 'evening';
}

function resolveActiveOfferTier(brandProfile) {
  const offers = Array.isArray(brandProfile?.verifiedOffers) ? brandProfile.verifiedOffers : [];
  const active = offers.filter((o) => {
    if (!o?.active) return false;
    const nowMs = Date.now();
    if (o.startsAt && new Date(o.startsAt).getTime() > nowMs) return false;
    if (o.endsAt && new Date(o.endsAt).getTime() < nowMs) return false;
    return true;
  });
  return active[0]?.type || 'none';
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Evaluates all enabled governance rules + Brand Profile guardrails against a campaign
 * context & draft copy, applying safe auto-fixes and flagging required approvals.
 */
export function mergeStripeVerifiedOffers(rulesConfig, offersDoc = null, nowMs = Date.now()) {
  const base = rulesConfig && typeof rulesConfig === 'object' ? { ...rulesConfig } : {};
  let doc = offersDoc;
  if (!doc && fs.existsSync(DEFAULT_PRICING_OFFERS_PATH)) {
    try {
      doc = JSON.parse(fs.readFileSync(DEFAULT_PRICING_OFFERS_PATH, 'utf-8'));
    } catch {
      doc = null;
    }
  }
  const offers = Array.isArray(doc?.offers) ? doc.offers : [];
  const activeStripeOffers = offers.filter((o) => {
    if (!o || o.active === false) return false;
    const startsMs = o.startsAt ? new Date(o.startsAt).getTime() : null;
    const endsMs = o.endsAt ? new Date(o.endsAt).getTime() : null;
    if (startsMs && Number.isFinite(startsMs) && nowMs < startsMs) return false;
    if (endsMs && Number.isFinite(endsMs) && nowMs >= endsMs) return false;
    return true;
  });
  return {
    ...base,
    stripeVerifiedOffers: activeStripeOffers,
  };
}

export function evaluateContentRules({
  config = null,
  context = {},
  draft = null,
  now = new Date(),
  stripeOffersDoc = null,
} = {}) {
  const loaded = mergeStripeVerifiedOffers(config || loadRulesConfig(), stripeOffersDoc, now.getTime());
  const brandId = String(context.brand || 'sentaient').toLowerCase();
  const brandProfile = loaded.brandProfiles?.[brandId] || null;

  const fullContext = {
    brand: brandId,
    platform: context.platform || 'linkedin',
    format: context.format || 'vertical_avatar_reel',
    offer_available: context.offer_available || resolveActiveOfferTier(brandProfile),
    risk_tier: context.risk_tier || brandProfile?.riskTier || 'low',
    store_mode: context.store_mode || 'web_only_pending',
    language: context.language || 'en',
    time_window: context.time_window || resolveCurrentTimeWindow(now),
    audience_segment: context.audience_segment || brandProfile?.audienceSegment || 'b2b_executive',
    client_type: context.client_type || brandProfile?.clientType || 'internal',
    performance_signal: context.performance_signal || 'baseline',
    content_source: context.content_source || 'ai_generated',
  };

  const rules = [...(loaded.rules || [])]
    .filter((r) => r && r.enabled !== false)
    .sort((a, b) => Number(b.priority || 0) - Number(a.priority || 0));

  const matchedRules = [];
  const promptDirectives = [];
  const visualOverrides = {};
  const requiredDisclaimers = [];
  const forbiddenTerms = new Set((brandProfile?.forbiddenClaims || []).map((t) => String(t).toLowerCase()));
  const autoReplacements = {};
  let requiresApproval = brandProfile?.approvalPolicy?.approvalMode === 'always';
  const approvalReasons = requiresApproval ? [`Brand approval policy is set to '${brandProfile.approvalPolicy.approvalMode}'`] : [];

  for (const rule of rules) {
    const res = matchesConditions(rule.conditions, fullContext);
    if (!res.matched) continue;

    matchedRules.push({
      id: rule.id,
      name: rule.name,
      category: rule.category,
      severity: rule.severity,
    });

    const act = rule.actions || {};
    if (act.promptInstruction) promptDirectives.push(`[${rule.name}] ${act.promptInstruction}`);
    if (act.visualOverride) Object.assign(visualOverrides, act.visualOverride);
    if (act.requiredDisclaimer && !requiredDisclaimers.includes(act.requiredDisclaimer)) {
      requiredDisclaimers.push(act.requiredDisclaimer);
    }
    for (const term of act.forbiddenTerms || []) {
      if (term) forbiddenTerms.add(String(term).toLowerCase());
    }
    for (const [k, v] of Object.entries(act.autoReplace || {})) {
      autoReplacements[k] = v;
    }
    if (act.escalateApproval) {
      requiresApproval = true;
      approvalReasons.push(`${rule.name} (${rule.severity})`);
    }
  }

  const sanitizedDraft = draft ? { ...draft } : null;
  const violations = [];
  const autoFixes = [];

  if (sanitizedDraft) {
    const textFields = ['hook', 'subline', 'voiceoverScript', 'videoCaption', 'linkedinPost', 'shortPost', 'xPost', 'redditPost'];

    for (const field of textFields) {
      if (typeof sanitizedDraft[field] !== 'string' || !sanitizedDraft[field]) continue;
      let val = sanitizedDraft[field];

      for (const [bad, replacement] of Object.entries(autoReplacements)) {
        const rx = new RegExp(`\\b${escapeRegExp(bad)}\\b`, 'gi');
        if (rx.test(val)) {
          val = val.replace(rx, replacement);
          autoFixes.push({ field, replaced: bad, with: replacement });
        }
      }

      for (const term of forbiddenTerms) {
        if (!term) continue;
        const rx = new RegExp(escapeRegExp(term), 'i');
        if (rx.test(val)) {
          violations.push({
            field,
            term,
            severity: 'high',
            message: `Unverified or forbidden phrase "${term}" detected in ${field}.`,
          });
          requiresApproval = true;
          approvalReasons.push(`Forbidden term "${term}" detected in ${field}`);
        }
      }

      sanitizedDraft[field] = val.replace(/\s{2,}/g, ' ').trim();
    }

    if (requiredDisclaimers.length > 0) {
      const disclaimerBlock = requiredDisclaimers.join(' ');
      for (const captionField of ['linkedinPost', 'videoCaption', 'shortPost']) {
        if (
          typeof sanitizedDraft[captionField] === 'string' &&
          sanitizedDraft[captionField] &&
          !requiredDisclaimers.every((d) => sanitizedDraft[captionField].toLowerCase().includes(d.toLowerCase()))
        ) {
          sanitizedDraft[captionField] = `${sanitizedDraft[captionField].trim()}\n\n${disclaimerBlock}`;
          autoFixes.push({ field: captionField, addedDisclaimer: disclaimerBlock });
        }
      }
    }
  }

  return {
    context: fullContext,
    brandProfile,
    matchedRules,
    promptDirectives,
    visualOverrides,
    requiredDisclaimers,
    forbiddenTerms: Array.from(forbiddenTerms),
    dataFacts: brandProfile?.approvedFacts || [],
    verifiedOffers: [
      ...(brandProfile?.verifiedOffers || []).filter((o) => o?.active),
      ...(loaded.stripeVerifiedOffers || []).filter((o) => {
        if (!o?.active) return false;
        const keys = Array.isArray(o.appliesToSkuKeys) ? o.appliesToSkuKeys : [];
        if (keys.length === 0) return true;
        return keys.some((k) => String(k).toLowerCase().includes(brandId));
      }),
    ],
    violations,
    autoFixes,
    sanitizedDraft,
    requiresApproval,
    approvalReasons: Array.from(new Set(approvalReasons)),
  };
}

export function formatRulesForPrompt(evaluation) {
  if (!evaluation) return '';
  const lines = ['=== MANDATORY GOVERNANCE RULES & BRAND TRUTH ==='];
  if (evaluation.brandProfile?.voiceGuidelines) {
    lines.push(`Brand Voice: ${evaluation.brandProfile.voiceGuidelines}`);
  }
  if (evaluation.verifiedOffers?.length > 0) {
    lines.push(
      `Verified Active Offers (ONLY promote these): ${evaluation.verifiedOffers
        .map((o) => `${o.label} [${o.type}]`)
        .join('; ')}`
    );
  } else {
    lines.push('Verified Active Offers: NONE — DO NOT promise free signup, free trials, or promotional pricing.');
  }
  if (evaluation.dataFacts?.length > 0) {
    lines.push(`Approved Brand Facts: ${evaluation.dataFacts.join(' | ')}`);
  }
  if (evaluation.forbiddenTerms?.length > 0) {
    lines.push(`Strictly Forbidden Phrases: ${evaluation.forbiddenTerms.slice(0, 15).join(', ')}`);
  }
  for (const dir of evaluation.promptDirectives || []) {
    lines.push(`- ${dir}`);
  }
  return lines.join('\n');
}
