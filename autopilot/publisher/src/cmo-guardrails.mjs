/**
 * Chief Marketing Officer (CMO) Guardrails Engine for SentAIent Autopilot.
 *
 * Ensures every single ad passes the "2-Second Casual Scroller Test":
 *   1. ZERO cryptic acronyms, misleading visual tokens (like "0ms" rendering as "Oms"), or engineer jargon.
 *   2. Clear, scroll-stopping plain-English hook (12–48 chars, zero ellipsis, zero trailing period).
 *   3. Clear plain-English App Descriptor directly under the prominent Brand Name + Logo.
 *   4. 2–3 crisp, concrete Feature -> User Benefit statements visible right on the creative.
 */

export const CRYPTIC_JARGON_PATTERNS = [
  { key: 'zero_ms_token', regex: /\b0\s*ms\b/i, reason: '"0ms" reads like "Oms" and means nothing to casual social media users.' },
  { key: 'sub_ms_token', regex: /\b0\.\d+\s*ms\b/i, reason: 'Sub-millisecond timings are meaningless jargon to casual audiences.' },
  { key: 'oms_token', regex: /\boms\b/i, reason: '"OMS" / "Oms" means nothing to casual social media users.' },
  { key: 'telemetry', regex: /\btelemetry\b/i, reason: '"telemetry" is engineer jargon — say "live alerts", "live radar", or "real-time tracking".' },
  { key: 'triangulate', regex: /\btriangulat\w*/i, reason: '"triangulate" is technical jargon — say "detects", "pinpoints", or "spots early".' },
  { key: 'high_consequence_lines', regex: /\bhigh[\s-]+consequence\s+lines?\b/i, reason: '"high consequence lines" is robotic jargon — say "400ft cliff drops" or "steep backcountry runs".' },
  { key: 'technical_alpine_terrain', regex: /\btechnical\s+alpine\s+terrain\b/i, reason: '"technical alpine terrain" is stiff jargon — say "steep Alaskan ridges" or "deep backcountry snow".' },
  { key: 'sub_second_anomaly', regex: /\bsub[\s-]+second\s+anomal\w*/i, reason: '"sub-second anomaly" is opaque jargon — say "spots threats before impact".' },
  { key: 'cognitive_bandwidth', regex: /\bcognitive\s+(bandwidth|stamina|output)\b/i, reason: '"cognitive bandwidth" is jargon — say "deep focus" or "clearer thinking".' },
  { key: 'entrainment_protocol', regex: /\bentrainment\s+protocol\w*/i, reason: '"entrainment protocol" is jargon — say "focus soundscapes" or "calming audio".' },
  { key: 'term_structure', regex: /\bterm\s+structure\w*/i, reason: '"term structure" is opaque for casual scrollers — say "futures curve" or "price trends".' },
  { key: 'asymmetric_liability', regex: /\basymmetric\s+liability\b/i, reason: '"asymmetric liability" is legal jargon — say "unfair risk clauses".' },
  { key: 'lock_free_throughput', regex: /\block[\s-]+free\s+throughput\b/i, reason: '"lock-free throughput" is systems jargon — say "faster cloud speed".' },
  { key: 'corporate_filler', regex: /\b(paradigm|synergy|orchestrat\w*\s+fabric|value\s+unlock|leveraging\s+synergies)\b/i, reason: 'Corporate buzzword fluff weakens consumer conversion.' },
];

export const CRYPTIC_HERO_STAT_RE = /^(0\s*ms|0\.\d+\s*ms|oms|n×n|nxn|term|real|live|irl|360°)$/i;

const UNVERIFIED_FREE_RE = /\b(free\s+sign\s*up|sign\s*up\s*(for\s*)?free|free\s+trial|\$0\b|for\s+free)\b/i;

export function findJargonMatches(text = '') {
  const input = String(text || '');
  if (!input) return [];
  const matches = [];
  for (const rule of CRYPTIC_JARGON_PATTERNS) {
    const m = input.match(rule.regex);
    if (m) {
      matches.push({ key: rule.key, matched: m[0], reason: rule.reason });
    }
  }
  return matches;
}

export function sanitizeCmoText(text = '') {
  return String(text || '')
    .replace(/\b0\s*ms\b/gi, 'instant alerts')
    .replace(/\b0\.\d+\s*ms\b/gi, 'instant response')
    .replace(/\boms\b/gi, 'instant alerts')
    .replace(/\btriangulat(?:e|es|ed|ing)\s+seismic\s+telemetry\b/gi, 'spots earthquakes early')
    .replace(/\bseismic\s+telemetry\b/gi, 'earthquake sensors')
    .replace(/\btelemetry\b/gi, 'live radar')
    .replace(/\btriangulat(?:e|es|ed|ing)\b/gi, 'pinpoints')
    .replace(/\bhigh[\s-]+consequence\s+lines?\b/gi, '400ft cliff drops')
    .replace(/\btechnical\s+alpine\s+terrain\b/gi, 'steep Alaskan peaks')
    .replace(/\bsub[\s-]+second\s+anomal(?:y|ies)\b/gi, 'early threat alerts')
    .replace(/\bcognitive\s+(bandwidth|stamina|output)\b/gi, 'deep focus')
    .replace(/\bentrainment\s+protocols?\b/gi, 'focus soundscapes')
    .replace(/\basymmetric\s+liability\b/gi, 'hidden risk clauses')
    .replace(/\block[\s-]+free\s+throughput\b/gi, 'high-speed performance')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function cleanSingleBenefit(raw = '') {
  return sanitizeCmoText(String(raw || ''))
    .replace(/^[-*•✓✔]\s*/, '')
    .replace(/\u2026|\.{2,}/g, '')
    .replace(/[.!?;,:\s]+$/g, '')
    .trim();
}

/**
 * Audits a CreativePackage against strict CMO standards for casual social media audiences.
 * Returns { passed, score, violations, warnings, checks }.
 */
export function auditCmoCreativePackage({ brandId = 'sentaient', brandName = 'SentAIent', creative = {}, dna = {} } = {}) {
  const violations = [];
  const warnings = [];

  const headline = String(creative?.coverHeadline || '').trim();
  const subline = String(creative?.subheadline || '').trim();
  const heroVal = String(creative?.heroStat?.value || '').trim();
  const appDescriptor = String(creative?.appDescriptor || dna?.appDescriptor || '').trim();
  const benefits = Array.isArray(creative?.featureBenefits)
    ? creative.featureBenefits.map(cleanSingleBenefit).filter(Boolean)
    : [];

  // 1. Cryptic jargon & ambiguous acronym check
  const headlineJargon = findJargonMatches(headline);
  const sublineJargon = findJargonMatches(subline);
  const heroJargon = findJargonMatches(heroVal);
  const isCrypticHeroVal = Boolean(heroVal && CRYPTIC_HERO_STAT_RE.test(heroVal));

  for (const j of headlineJargon) {
    violations.push(`Headline contains casual-unfriendly jargon ("${j.matched}"): ${j.reason}`);
  }
  for (const j of sublineJargon) {
    violations.push(`Subheadline contains casual-unfriendly jargon ("${j.matched}"): ${j.reason}`);
  }
  for (const j of heroJargon) {
    violations.push(`Hero stat contains casual-unfriendly token ("${j.matched}"): ${j.reason}`);
  }
  if (isCrypticHeroVal) {
    violations.push(`Hero stat "${heroVal}" is too cryptic/ambiguous for casual social media users.`);
  }

  // 2. Clear hook check
  const hasEllipsis = /\.\.\.|…/.test(headline) || /\.\.\.|…/.test(subline);
  const hasClearHook = headline.length >= 10 && headline.length <= 54 && !hasEllipsis && !/\.$/.test(headline);
  if (!hasClearHook) {
    violations.push(`Cover headline "${headline}" must be 10–54 chars, punchy, complete, and free of ellipsis or trailing periods.`);
  }

  // 3. App descriptor check
  const hasAppDescriptor = appDescriptor.length >= 8 && appDescriptor.length <= 48;
  if (!hasAppDescriptor) {
    violations.push(`Missing plain-English appDescriptor explaining what ${brandName} actually does.`);
  }

  // 4. Feature -> Benefit proof check
  const validBenefits = benefits.filter((b) => b.length >= 16 && b.length <= 82 && findJargonMatches(b).length === 0 && !UNVERIFIED_FREE_RE.test(b));
  const hasFeatureBenefits = validBenefits.length >= 2;
  if (!hasFeatureBenefits) {
    violations.push(`Creative requires at least 2 plain-English featureBenefits (got ${validBenefits.length}).`);
  } else if (validBenefits.length < 3) {
    warnings.push(`Only ${validBenefits.length} featureBenefits provided; 3 is ideal for scannable proof.`);
  }

  const checks = {
    noCrypticJargon: headlineJargon.length === 0 && sublineJargon.length === 0 && heroJargon.length === 0 && !isCrypticHeroVal,
    hasClearHook,
    hasAppDescriptor,
    hasFeatureBenefits,
  };

  const passedCount = Object.values(checks).filter(Boolean).length;
  const score = violations.length === 0 ? 100 : Math.max(0, Math.round((passedCount / 4) * 75));

  return {
    brandId,
    passed: violations.length === 0,
    score,
    violations,
    warnings,
    checks,
  };
}

/**
 * Guarantees NO cryptic jargon ("Oms"/"0ms", "telemetry", etc.), missing appDescriptor,
 * or missing featureBenefits ever escape to rendering or publishing.
 * Automatically heals offending fields using verified Brand Creative DNA defaults.
 */
export function enforceCmoGuardrails({ creative = {}, brandMeta = {}, dna = {} } = {}) {
  const brandName = brandMeta?.name || dna?.name || 'SentAIent';
  const safeHooks = Array.isArray(dna?.plainEnglishHooks) && dna.plainEnglishHooks.length > 0
    ? dna.plainEnglishHooks
    : [`Discover What ${brandName} Delivers`];
  const safeBenefits = Array.isArray(dna?.featureBenefits) && dna.featureBenefits.length >= 2
    ? dna.featureBenefits.map(cleanSingleBenefit).filter(Boolean).slice(0, 3)
    : [
        `Built specifically for ${dna?.category || brandMeta?.category || 'everyday speed'}`,
        'Opens directly in your browser — no download required',
        `Explore ${brandName} live on sentaient.com`,
      ];

  // Heal headline
  let coverHeadline = sanitizeCmoText(String(creative?.coverHeadline || '').replace(/\.+$/, '').trim());
  if (!coverHeadline || coverHeadline.length < 10 || coverHeadline.length > 52 || findJargonMatches(coverHeadline).length > 0 || /\.\.\.|…/.test(coverHeadline)) {
    coverHeadline = safeHooks[0];
  }

  // Heal accent phrase so it still matches coverHeadline verbatim
  let accentPhrase = String(creative?.accentPhrase || '').trim();
  if (!accentPhrase || !coverHeadline.toLowerCase().includes(accentPhrase.toLowerCase())) {
    const words = coverHeadline.split(/\s+/).filter(Boolean);
    accentPhrase = words.length >= 3 ? words.slice(-2).join(' ') : (words[words.length - 1] || '');
  }

  // Heal subheadline
  let subheadline = sanitizeCmoText(String(creative?.subheadline || '').replace(/\u2026|\.{2,}/g, '.').trim());
  if (!subheadline || subheadline.length < 16 || findJargonMatches(subheadline).length > 0) {
    subheadline = `${safeBenefits[0]}.`;
  }
  if (!/[.!?]$/.test(subheadline)) subheadline = `${subheadline}.`;

  // Heal heroStat (never allow "0ms", "Oms", "N×N", "TERM", etc.)
  const rawHeroVal = String(creative?.heroStat?.value || '').trim();
  const rawHeroLabel = sanitizeCmoText(String(creative?.heroStat?.label || '').trim()).toUpperCase();
  const dnaMetric = Array.isArray(dna?.hudMetrics) && dna.hudMetrics.length > 0 ? dna.hudMetrics[0] : null;
  let heroStat = { value: rawHeroVal, label: rawHeroLabel };
  if (
    !rawHeroVal ||
    !rawHeroLabel ||
    findJargonMatches(rawHeroVal).length > 0 ||
    findJargonMatches(rawHeroLabel).length > 0 ||
    CRYPTIC_HERO_STAT_RE.test(rawHeroVal)
  ) {
    heroStat = {
      value: dnaMetric?.value || '24/7 LIVE',
      label: dnaMetric?.label || String(dna?.appDescriptor || 'READY NOW').toUpperCase().slice(0, 22),
    };
  }

  // Heal featureBenefits (always 3 crisp, human-readable bullets)
  const rawBenefits = Array.isArray(creative?.featureBenefits)
    ? creative.featureBenefits
        .map(cleanSingleBenefit)
        .filter((b) => b.length >= 16 && b.length <= 78 && findJargonMatches(b).length === 0 && !UNVERIFIED_FREE_RE.test(b))
    : [];
  const mergedBenefits = [...rawBenefits];
  for (const fallbackBenefit of safeBenefits) {
    if (mergedBenefits.length >= 3) break;
    if (!mergedBenefits.some((b) => b.toLowerCase() === fallbackBenefit.toLowerCase())) {
      mergedBenefits.push(fallbackBenefit);
    }
  }

  const appDescriptor =
    cleanSingleBenefit(creative?.appDescriptor || dna?.appDescriptor || brandMeta?.category || 'AI Web App').slice(0, 44);

  const healed = {
    ...creative,
    coverHeadline,
    accentPhrase,
    subheadline,
    heroStat,
    appDescriptor,
    featureBenefits: mergedBenefits.slice(0, 3),
  };

  return {
    creative: healed,
    audit: auditCmoCreativePackage({
      brandId: brandMeta?.id || dna?.id || 'sentaient',
      brandName,
      creative: healed,
      dna,
    }),
  };
}
