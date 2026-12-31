/**
 * Chief Marketing Officer (CMO) Guardrails Engine for SentAIent Autopilot.
 *
 * Ensures every single ad passes the "2-Second Casual Scroller Test":
 *   1. ZERO cryptic acronyms, misleading visual tokens (like "0ms" rendering as "Oms"), or engineer jargon.
 *   2. Clear, scroll-stopping plain-English hook (12–48 chars, zero ellipsis, zero trailing period).
 *   3. Clear plain-English App Descriptor directly under the prominent Brand Name + Logo.
 *   4. 2–3 crisp, concrete Feature -> User Benefit statements visible right on the creative.
 */

import {
  auditPlatformGrowthCompliance,
  stripLinksForPlatform,
  stripBrokenTemplateLines,
} from './platform-growth-rules.mjs';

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

/**
 * Words that unambiguously leave an English headline or sentence unfinished when trailing.
 * Deliberately excludes valid predicative complements (e.g. "live", "fast", "faster", "smarter",
 * "better", "calm", "clear", "clean", "ready", "now", "today", "early", "safe", "strong").
 */
export const DANGLING_END_WORDS = new Set([
  // Articles, determiners, pronouns & possessives
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'every', 'other', 'another',
  'my', 'your', 'our', 'their', 'its', 'his', 'her', 'whose', 'which', 'who', 'whom',
  // Prepositions & conjunctions
  'and', 'or', 'but', 'nor', 'yet', 'so', 'than',
  'in', 'on', 'at', 'to', 'of', 'by', 'as', 'up', 'with', 'from', 'for',
  'into', 'onto', 'over', 'about', 'under', 'after', 'before', 'without',
  'between', 'through', 'during', 'across', 'against', 'toward', 'towards',
  'within', 'beyond', 'behind', 'around',
  // Auxiliaries, negations & degree adverbs
  'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did',
  'will', 'would', 'could', 'should', 'can', 'may', 'might', 'must',
  'very', 'just', 'only', 'still', 'already', 'never', 'always', 'not', 'no',
  'more', 'most', 'less', 'least', 'also',
  // Transitive verbs & participles missing their object
  'replaced', 'replacing', 'built', 'designed', 'made', 'powered', 'driven', 'tuned', 'focused',
  'finding', 'creating', 'making', 'getting', 'using', 'turning', 'giving', 'taking',
  'keeping', 'stopping', 'starting', 'watching', 'waiting', 'chasing', 'guessing', 'stitching',
  'missing', 'ignoring', 'protecting', 'delivering', 'transforming', 'enabling', 'helping',
  'showing', 'bringing', 'leaving', 'losing', 'winning', 'running', 'working', 'moving',
  'living', 'feeling', 'thinking', 'seeing', 'knowing', 'wanting', 'needing', 'collecting',
  'reconciling', 'orchestrating', 'blending', 'commanding',
  'mastering', 'surviving',
  // Strictly prenominal modifiers that cannot finish a thought alone
  'human', 'everyday', 'effortless', 'awkward', 'expressive', 'modern', 'digital',
  'personal', 'emotional', 'financial', 'social', 'visual', 'quantitative', 'technical',
  'physical', 'mental', 'cognitive', 'global', 'local', 'autonomous', 'predictive',
  'adaptive', 'strategic', 'commercial', 'generic', 'manual', 'static', 'hidden',
  'unfair', 'endless', 'passive', 'mutual', 'shared', 'fragile', 'massive', 'giant',
  'single', 'zero', 'real', 'true', 'new', 'old', 'last', 'next',
  'raw', 'pure', 'hot', 'warm', 'flat', 'binaural', 'synchronized', 'acoustic',
  'backcountry', 'orbital', 'alpine',
]);

const DANGLING_HYPHEN_MODIFIER_RE = /^[a-z]+-(world|time|day|click|speed|stakes|based|powered|driven|first|native|ready|grade|level|scale|aware|free|heavy|term|end|pass|line|class|rate)$/i;
const VALID_TRAILING_PHRASE_RE = /(?:^|\s)(built\s+in|drop\s+in|log\s+in|sign\s+in|opt\s+in|check\s+in|lock\s+in|talk\s+to|listen\s+to|connect\s+to|matters\s+most|and\s+more|&\s+more|stand\s+out|roll\s+out|reach\s+out|scale\s+up|speed\s+up|set\s+up|back\s+up|level\s+up|show\s+up)\s*$/i;
const DOUBLED_WORD_RE = /\b([a-z]{2,})\s+\1\b/i;

export const SEAMLESS_LOOP_BRIDGE_RE =
  /(?:,\s*|—\s*|-\s*)(?:because\s+(?:right\s+now|every\s+\w+|even\s+today|too\s+many\s+\w+)|so\s+(?:starting\s+(?:today|now|right\s+now)|next\s+time|ask\s+yourself|remember)|and\s+(?:remember|that(?:'s|\s+is)\s+why)|which\s+is\s+(?:exactly\s+)?why),?\s*$/i;

/**
 * Audits whether a headline, sentence, slide field, or caption prose block is a
 * grammatically complete thought with zero truncation, ellipsis, or dangling modifiers.
 */
export function auditCompleteThought(text, { field = 'copy', isHeadline = false, requireTerminalPunctuation = false, allowSeamlessLoopBridge = false } = {}) {
  const raw = String(text || '').trim();
  const issues = [];
  if (!raw) {
    return { valid: false, issues: [`${field}: copy is empty.`] };
  }

  if (/\.\.\.|…/.test(raw)) {
    issues.push(`${field}: contains ellipsis truncation ("..." or "…").`);
  }

  const hasValidLoopBridge = allowSeamlessLoopBridge && SEAMLESS_LOOP_BRIDGE_RE.test(raw);
  const bodyToAudit = hasValidLoopBridge ? raw.replace(SEAMLESS_LOOP_BRIDGE_RE, '.').trim() : raw;

  if (!hasValidLoopBridge && /[,;:\-–—]\s*$/.test(raw)) {
    issues.push(`${field}: ends abruptly with trailing punctuation ("${raw.slice(-1)}").`);
  }

  // Unbalanced quotes or parentheses
  const quoteCount = (raw.match(/"/g) || []).length;
  if (quoteCount % 2 !== 0) {
    issues.push(`${field}: contains unbalanced double quotes.`);
  }
  const openParens = (raw.match(/\(/g) || []).length;
  const closeParens = (raw.match(/\)/g) || []).length;
  if (openParens !== closeParens) {
    issues.push(`${field}: contains unbalanced parentheses.`);
  }

  // Doubled consecutive words (e.g. "the the", "your your")
  const dup = raw.match(DOUBLED_WORD_RE);
  if (dup) {
    issues.push(`${field}: contains doubled word ("${dup[0]}").`);
  }

  if (requireTerminalPunctuation && !hasValidLoopBridge && !/[.!?]$/.test(raw)) {
    issues.push(`${field}: missing terminal sentence punctuation (. ! ?).`);
  }

  const strippedEnd = bodyToAudit.replace(/[.!?'"”’)\]]+$/g, '').trim();
  const tokens = strippedEnd.split(/\s+/).filter(Boolean);
  if (tokens.length > 0 && !VALID_TRAILING_PHRASE_RE.test(strippedEnd)) {
    const lastTokenRaw = tokens[tokens.length - 1].replace(/^['"“‘(\[]+/, '');
    const lastTokenClean = lastTokenRaw.toLowerCase().replace(/[^a-z'-]/g, '');
    if (DANGLING_HYPHEN_MODIFIER_RE.test(lastTokenClean)) {
      issues.push(`${field}: ends on dangling hyphenated modifier ("${lastTokenRaw}").`);
    } else if (DANGLING_END_WORDS.has(lastTokenClean)) {
      issues.push(`${field}: ends on incomplete/dangling word ("${lastTokenRaw}").`);
    }
  }

  if (isHeadline && /\.\s*$/.test(raw)) {
    issues.push(`${field}: headline must not end with a trailing period.`);
  }

  return { valid: issues.length === 0, issues };
}

function auditCaptionBlocks(captionText, field) {
  const issues = [];
  const lines = String(captionText || '').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.length < 18) continue;
    // Skip URL-only, hashtag-only, or short CTA link lines
    if (/^https?:\/\//i.test(line)) continue;
    if (/^(#[A-Za-z0-9_]+\s*)+$/.test(line)) continue;
    if (/https?:\/\//i.test(line) && line.replace(/https?:\/\/\S+/g, '').trim().length < 48) continue;
    if (/^[•\-*→✓✔]\s*/.test(line) && /https?:\/\//i.test(line)) continue;
    // Strip trailing hashtags and trailing link-introducer phrases (e.g. "...live at https://...")
    const cleaned = line
      .replace(/^[-*•→✓✔]\s*/, '')
      .replace(/(?:\s+#[A-Za-z0-9_]+)+\s*$/, '')
      .replace(/\s+(?:at|on|via|here)\s*:?\s*https?:\/\/\S+/gi, '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\s*[:\-–—]\s*$/, '')
      .trim();
    if (!cleaned || cleaned.length < 16) continue;
    // Lines ending with ":" legitimately introduce a bullet list right below
    if (/:$/.test(cleaned)) continue;
    const res = auditCompleteThought(cleaned, { field });
    if (!res.valid) issues.push(...res.issues);
  }
  return issues;
}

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
  const headlineThought = auditCompleteThought(headline, { field: 'coverHeadline', isHeadline: true });
  const sublineThought = subline ? auditCompleteThought(subline, { field: 'subheadline', requireTerminalPunctuation: true }) : { valid: true, issues: [] };
  const hasClearHook = headline.length >= 10 && headline.length <= 54 && !hasEllipsis && !/\.$/.test(headline) && headlineThought.valid;
  if (!hasClearHook) {
    violations.push(`Cover headline "${headline}" must be 10–54 chars, punchy, grammatically complete, and free of ellipsis or trailing periods.`);
  }

  // 2b. Full-surface complete-thought audit (cover, subline, benefits, all slides, voiceover, captions)
  const thoughtIssues = [];
  if (!headlineThought.valid) thoughtIssues.push(...headlineThought.issues);
  if (!sublineThought.valid) thoughtIssues.push(...sublineThought.issues);
  for (let i = 0; i < benefits.length; i += 1) {
    const bRes = auditCompleteThought(benefits[i], { field: `featureBenefits[${i}]` });
    if (!bRes.valid) thoughtIssues.push(...bRes.issues);
  }
  const slides = Array.isArray(creative?.slides) ? creative.slides : [];
  slides.forEach((sl, idx) => {
    if (!sl || typeof sl !== 'object') return;
    for (const key of ['headline', 'body', 'oldWay', 'newWay', 'takeaway']) {
      if (sl[key]) {
        const sRes = auditCompleteThought(sl[key], {
          field: `slides[${idx}].${key}`,
          isHeadline: key === 'headline',
        });
        if (!sRes.valid) thoughtIssues.push(...sRes.issues);
      }
    }
  });
  if (creative?.voiceoverScript) {
    const voRes = auditCompleteThought(creative.voiceoverScript, { field: 'voiceoverScript', allowSeamlessLoopBridge: true });
    if (!voRes.valid) thoughtIssues.push(...voRes.issues);
  }
  if (creative?.captions && typeof creative.captions === 'object') {
    for (const [plat, text] of Object.entries(creative.captions)) {
      if (!text) continue;
      thoughtIssues.push(...auditCaptionBlocks(text, `captions.${plat}`));
    }
  }
  if (thoughtIssues.length > 0) {
    violations.push(...thoughtIssues);
  }

  // 3. App descriptor check
  const hasAppDescriptor = appDescriptor.length >= 8 && appDescriptor.length <= 48;
  if (!hasAppDescriptor) {
    violations.push(`Missing plain-English appDescriptor explaining what ${brandName} actually does.`);
  }

  // 4. Feature -> Benefit proof check
  const validBenefits = benefits.filter((b) => b.length >= 16 && b.length <= 82 && findJargonMatches(b).length === 0 && !UNVERIFIED_FREE_RE.test(b) && auditCompleteThought(b).valid);
  const hasFeatureBenefits = validBenefits.length >= 2;
  if (!hasFeatureBenefits) {
    violations.push(`Creative requires at least 2 plain-English featureBenefits (got ${validBenefits.length}).`);
  } else if (validBenefits.length < 3) {
    warnings.push(`Only ${validBenefits.length} featureBenefits provided; 3 is ideal for scannable proof.`);
  }

  // 5. Platform-native growth & AI-content compliance (no raw links in IG/FB/LI bodies, no broken templates, no deceptive synthetic claims)
  const growthAudit = auditPlatformGrowthCompliance({ captions: creative?.captions || {}, creative });
  if (!growthAudit.passed) {
    violations.push(...growthAudit.violations);
  }

  const checks = {
    noCrypticJargon: headlineJargon.length === 0 && sublineJargon.length === 0 && heroJargon.length === 0 && !isCrypticHeroVal,
    hasClearHook,
    completeThoughts: thoughtIssues.length === 0,
    hasAppDescriptor,
    hasFeatureBenefits,
    platformGrowthCompliant: growthAudit.passed,
  };

  const passedCount = Object.values(checks).filter(Boolean).length;
  const score = violations.length === 0 ? 100 : Math.max(0, Math.round((passedCount / 6) * 70));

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

  // Heal headline (rotate deterministically across verified DNA hooks if incomplete/truncated/jargon)
  let coverHeadline = sanitizeCmoText(String(creative?.coverHeadline || '').replace(/\.+$/, '').trim());
  const hookSeed = [...`${brandName}:${creative?.coverHeadline || ''}`].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  if (
    !coverHeadline ||
    coverHeadline.length < 10 ||
    coverHeadline.length > 52 ||
    findJargonMatches(coverHeadline).length > 0 ||
    /\.\.\.|…/.test(coverHeadline) ||
    !auditCompleteThought(coverHeadline, { isHeadline: true }).valid
  ) {
    const validSafeHooks = safeHooks.filter((h) => h && auditCompleteThought(h, { isHeadline: true }).valid);
    coverHeadline = validSafeHooks.length > 0
      ? validSafeHooks[hookSeed % validSafeHooks.length]
      : safeHooks[0];
  }

  // Heal accent phrase so it still matches coverHeadline verbatim
  let accentPhrase = String(creative?.accentPhrase || '').trim();
  if (!accentPhrase || !coverHeadline.toLowerCase().includes(accentPhrase.toLowerCase())) {
    const words = coverHeadline.split(/\s+/).filter(Boolean);
    accentPhrase = words.length >= 3 ? words.slice(-2).join(' ') : (words[words.length - 1] || '');
  }

  // Heal subheadline
  let subheadline = sanitizeCmoText(String(creative?.subheadline || '').replace(/\u2026|\.{2,}/g, '.').trim());
  if (subheadline && !/[.!?]$/.test(subheadline)) subheadline = `${subheadline}.`;
  if (
    !subheadline ||
    subheadline.length < 16 ||
    findJargonMatches(subheadline).length > 0 ||
    !auditCompleteThought(subheadline, { requireTerminalPunctuation: true }).valid
  ) {
    subheadline = `${safeBenefits[0]}.`;
  }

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

  // Heal featureBenefits (always 3 crisp, human-readable, complete bullets)
  const rawBenefits = Array.isArray(creative?.featureBenefits)
    ? creative.featureBenefits
        .map(cleanSingleBenefit)
        .filter((b) => b.length >= 16 && b.length <= 78 && findJargonMatches(b).length === 0 && !UNVERIFIED_FREE_RE.test(b) && auditCompleteThought(b).valid)
    : [];
  const mergedBenefits = [...rawBenefits];
  for (const fallbackBenefit of safeBenefits) {
    if (mergedBenefits.length >= 3) break;
    if (!mergedBenefits.some((b) => b.toLowerCase() === fallbackBenefit.toLowerCase())) {
      mergedBenefits.push(fallbackBenefit);
    }
  }

  // Heal incomplete slide fields from verified DNA copy without chopping sentences
  const slideCopy = dna?.slideCopy || {};
  const healedSlides = Array.isArray(creative?.slides)
    ? creative.slides.map((sl, idx) => {
        if (!sl || typeof sl !== 'object') return sl;
        const next = { ...sl };
        const fallbackHeadline =
          idx === 0
            ? (slideCopy.shiftHeadline || `Built inside ${brandName}`)
            : idx === 1
            ? (slideCopy.contrastHeadline || `The ${brandName} difference`)
            : (slideCopy.edgeHeadline || `Explore ${brandName} live`);
        if (next.headline && !auditCompleteThought(next.headline, { isHeadline: true }).valid) {
          next.headline = String(fallbackHeadline).replace(/\.+$/, '').trim();
        }
        for (const bodyKey of ['body', 'oldWay', 'newWay', 'takeaway']) {
          if (!next[bodyKey]) continue;
          const cleanedField = sanitizeCmoText(String(next[bodyKey]).replace(/\u2026|\.{2,}/g, '.').trim());
          const withPunct = /[.!?]$/.test(cleanedField) ? cleanedField : `${cleanedField}.`;
          if (auditCompleteThought(withPunct, { requireTerminalPunctuation: true }).valid) {
            next[bodyKey] = withPunct;
          } else if (bodyKey === 'body' || bodyKey === 'newWay') {
            next[bodyKey] = `${mergedBenefits[idx % mergedBenefits.length] || safeBenefits[0]}.`;
          } else if (bodyKey === 'takeaway') {
            next[bodyKey] = `${mergedBenefits[mergedBenefits.length - 1] || safeBenefits[0]}.`;
          } else {
            next[bodyKey] = subheadline;
          }
        }
        return next;
      })
    : creative?.slides;

  // Heal voiceoverScript if incomplete
  let voiceoverScript = sanitizeCmoText(String(creative?.voiceoverScript || '').replace(/\u2026|\.{2,}/g, '.').trim());
  if (voiceoverScript && !/[.!?]$/.test(voiceoverScript)) voiceoverScript = `${voiceoverScript}.`;
  if (voiceoverScript && !auditCompleteThought(voiceoverScript, { requireTerminalPunctuation: true }).valid) {
    voiceoverScript = `${coverHeadline}. ${subheadline} Explore ${brandName} live on sentaient.com.`;
  }

  const appDescriptor =
    cleanSingleBenefit(creative?.appDescriptor || dna?.appDescriptor || brandMeta?.category || 'AI Web App').slice(0, 44);

  // Auto-heal platform-native caption rules (no raw URLs in IG/FB/LI bodies, no broken template lines)
  const cmoAutoFixes = Array.isArray(creative?.cmoAutoFixes) ? [...creative.cmoAutoFixes] : [];
  let healedCaptions = creative?.captions;
  if (creative?.captions && typeof creative.captions === 'object') {
    healedCaptions = { ...creative.captions };
    const brandId = brandMeta?.id || dna?.id || 'sentaient';
    for (const plat of ['instagram', 'facebook', 'linkedin']) {
      const orig = healedCaptions[plat];
      if (!orig) continue;
      const noBroken = stripBrokenTemplateLines(orig);
      const cleaned = stripLinksForPlatform(noBroken, { platform: plat, brandName, brandId });
      if (cleaned !== orig) {
        if (/https?:\/\//i.test(orig) && !/https?:\/\//i.test(cleaned)) {
          cmoAutoFixes.push(`${plat}: moved outbound URL out of post body`);
        }
        if (noBroken !== orig) {
          cmoAutoFixes.push(`${plat}: removed broken template opener`);
        }
        healedCaptions[plat] = cleaned;
      }
    }
  }

  const healed = {
    ...creative,
    coverHeadline,
    accentPhrase,
    subheadline,
    heroStat,
    appDescriptor,
    featureBenefits: mergedBenefits.slice(0, 3),
    ...(Array.isArray(healedSlides) ? { slides: healedSlides } : {}),
    ...(voiceoverScript ? { voiceoverScript } : {}),
    ...(healedCaptions ? { captions: healedCaptions } : {}),
    ...(cmoAutoFixes.length > 0 ? { cmoAutoFixes } : {}),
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

export const AI_SLOP_CLICHE_PATTERNS = [
  /\bdusty\s+textbook\s+exercise\b/i,
  /\bpivot\s+from\s+reactive\b/i,
  /\bshatters?\s+your\s+bottom\s+line\b/i,
  /\bbefore\s+the\s+ink\s+dries\b/i,
  /\bin\s+today['’]?s\s+fast[\s-]paced\b/i,
  /\bunlock\s+your\s+(?:full\s+)?potential\b/i,
  /\bgame[\s-]?changer\b/i,
  /\btake\s+your\s+\w+\s+to\s+the\s+next\s+level\b/i,
  /\bseamless\s+experience\b/i,
  /\bwould\s+you\s+run\s+this\s+workflow\b/i,
  /\b(?:how\s+to\s+pronounce|pronounced\s+like|pronunciation\s+of|sen[\s-]shunt)\b/i,
];

const SPECIFICITY_NUMBER_RE = /\b\d+(?:\.\d+)?(?:[%×x]|hz|ft|s|sec|seconds?|min|minutes?|days?|hours?|k|\+)?\b/i;
const SPECIFICITY_MECHANISM_RE = /\b(clause|indemnif|auto[- ]?renewal|termination|redline|ip\s+cap|40hz|binaural|gamma|alpha|zero[- ]trust|firewall|api\s+key|monte\s+carlo|ownership|stacking|blizzard|cliff|spine|orbital|slingshot|checklist|step\s*1|first|second|third|3-point|60-day|90-minute|cap\s+liability|mutual\s+indemnity|audit|scan|benchmark|playbook)\b/i;

/**
 * Scores how concrete, save-worthy, and cliché-free a creative package is (0-100).
 */
export function scoreContentValueDensity({ creative = {}, brandMeta = {} } = {}) {
  const brandName = String(brandMeta?.name || 'SentAIent').trim();
  const headline = String(creative?.coverHeadline || '').trim();
  const subheadline = String(creative?.subheadline || '').trim();
  const vo = String(creative?.voiceoverScript || '').trim();
  const igCap = String(creative?.captions?.instagram || '').trim();
  const slidesText = Array.isArray(creative?.slides)
    ? creative.slides.map((s) => `${s?.headline || ''} ${s?.body || ''} ${s?.oldWay || ''} ${s?.newWay || ''} ${s?.takeaway || ''}`).join(' ')
    : '';
  const allCopy = `${headline}\n${subheadline}\n${vo}\n${igCap}\n${slidesText}`;

  const slopMatches = [];
  for (const re of AI_SLOP_CLICHE_PATTERNS) {
    const m = allCopy.match(re);
    if (m) slopMatches.push(m[0]);
  }

  const issues = [];
  let score = 40;

  if (SPECIFICITY_NUMBER_RE.test(allCopy)) {
    score += 15;
  } else {
    issues.push('Add concrete numbers, timeframes, or thresholds (e.g., 60-day notice, 3 clauses, 40Hz, 10 seconds).');
  }

  if (SPECIFICITY_MECHANISM_RE.test(allCopy)) {
    score += 15;
  } else {
    issues.push(`Name specific ${brandName} mechanisms, failure modes, or actionable steps instead of generic hype.`);
  }

  if (/(^|\n)\s*[•\-*✓✔]\s+/m.test(igCap)) {
    score += 10;
  } else {
    issues.push('Structure Instagram caption takeaways with clean scannable bullet points.');
  }

  const voWords = vo.split(/\s+/).filter(Boolean).length;
  const brandMentionRe = new RegExp(
    brandMeta?.id === 'sentaient' ? '\\bsentai?ent\\b' : brandName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    'i'
  );
  const voHasBrand = brandMentionRe.test(vo);
  const voHasDomain = /\bsentaient\.com/i.test(vo);
  if (voWords >= 24 && voWords <= 60 && /[.!?]$/.test(vo) && voHasBrand && voHasDomain) {
    score += 10;
  } else {
    issues.push('Tighten voiceoverScript into a 3-beat 24-60 word script naming the brand and sentaient.com CTA.');
  }

  const thoughtChecks = [
    auditCompleteThought(headline, { field: 'coverHeadline', isHeadline: true }),
    auditCompleteThought(subheadline, { field: 'subheadline', requireTerminalPunctuation: true }),
    auditCompleteThought(vo, { field: 'voiceoverScript', requireTerminalPunctuation: true }),
  ];
  const badThoughts = thoughtChecks.flatMap((c) => c.issues || []);
  if (badThoughts.length === 0) {
    score += 10;
  } else {
    issues.push(...badThoughts.slice(0, 3));
  }

  if (slopMatches.length > 0) {
    score -= slopMatches.length * 25;
    issues.push(`Remove banned AI-slop / pronunciation phrases: ${slopMatches.join(', ')}.`);
  }

  const finalScore = Math.max(0, Math.min(100, score));
  return {
    score: finalScore,
    passed: finalScore >= 75 && slopMatches.length === 0,
    slopMatches,
    issues,
  };
}
