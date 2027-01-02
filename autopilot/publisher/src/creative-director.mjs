import { sanitizeLibraryCopy } from './library-publisher.mjs';
import { loadBrandCreativeDna } from './editorial-studio.mjs';
import {
  enforceCmoGuardrails,
  auditCompleteThought,
  AI_SLOP_CLICHE_PATTERNS,
  scoreContentValueDensity,
  SEAMLESS_LOOP_BRIDGE_RE,
} from './cmo-guardrails.mjs';
import { buildTrackingUrl } from './utm.mjs';
import {
  stripLinksForPlatform,
  buildFirstCommentText,
  getBrandCommentKeyword,
  appendAutopilotCaptionDisclosure,
} from './platform-growth-rules.mjs';
import {
  castAvatarForFormat,
  buildFormatCreativePromptDirective,
  isAvatarLedReelFormat,
} from './content-format-matrix.mjs';

export const HOOK_FRAMEWORKS = [
  'pattern_interrupt',
  'costly_mistake',
  'contrarian_truth',
  'before_after_proof',
  'curiosity_gap',
  'rapid_playbook',
];

export const GEMINI_CREATIVE_MODELS = [
  'gemini-3-flash-preview',
  'gemini-flash-latest',
  'gemini-3.5-flash-lite',
];

function selectHookFramework({ seed = 0, optimizationPolicy = null, forceExplore = false } = {}) {
  const pool = HOOK_FRAMEWORKS;
  const scoreMap = optimizationPolicy?.hookStyles;
  if (!forceExplore && scoreMap && typeof scoreMap === 'object') {
    let best = null;
    let bestUcb = -Infinity;
    for (const h of pool) {
      const entry = scoreMap[h];
      const rawUcb = entry?.ucbScore ?? entry?.ucb;
      if (entry && Number.isFinite(Number(rawUcb)) && Number(rawUcb) > bestUcb) {
        bestUcb = Number(rawUcb);
        best = h;
      }
    }
    if (best) return best;
  }
  return pool[Math.abs(Math.round(seed)) % pool.length];
}

const HANGING_END_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'nor', 'for', 'yet', 'so',
  'in', 'on', 'at', 'to', 'of', 'by', 'as', 'up', 'with', 'from',
  'into', 'onto', 'over', 'about', 'under', 'after', 'before', 'without',
  'between', 'through', 'during', 'that', 'this', 'these', 'those',
  'which', 'who', 'whom', 'whose', 'your', 'our', 'their', 'its', 'his', 'her',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'done', 'doing',
  'will', 'would', 'could', 'should', 'can', 'may', 'might', 'must',
  'just', 'only', 'also', 'very', 'more', 'most', 'not', 'no', 'than',
  'finding', 'building', 'creating', 'making', 'getting', 'using',
  'lower', 'higher', 'better', 'faster', 'smarter', 'keep', 'turn', 'give', 'take',
  'binaural', 'synchronized', 'acoustic', 'autonomous', 'quantitative', 'predictive',
  'personalized', 'real-time', 'digital', 'modern', 'global', 'instant', 'adaptive',
  'advanced', 'strategic', 'commercial', 'backcountry', 'orbital', 'alpine',
  'deep', 'calm', 'smart', 'live', 'clean', 'fast', 'new', 'old', 'true', 'real',
]);

const BRAND_HERO_STATS = {
  fantasyquant: { value: '10,000+', label: 'SLATE SIMULATIONS' },
  lightspeed: { value: '24/7 AUTO', label: 'CLOUD DEFENSE' },
  elevate: { value: '416FT', label: 'CLIFF DROP SURVIVAL' },
  interstellar: { value: '3D LIVE', label: 'BROWSER SPACE SIM' },
  sphinx: { value: '24/7 LIVE', label: 'DISASTER ALERTS' },
  mindwave: { value: '40HZ', label: 'FOCUS AUDIO' },
  legaleagle: { value: '10× FASTER', label: 'CONTRACT REVIEW' },
  pyramid: { value: 'AUTOMATED', label: 'VENTURE OPS' },
  liquid: { value: 'LIVE VIEW', label: 'CASH FLOW & TAX' },
  autopilot: { value: '15+ BRANDS', label: 'ONE ENGINE' },
  maya: { value: '3D LIVE', label: 'VOICE ASSISTANT' },
  icebreaker: { value: 'IN PERSON', label: 'LOCAL DISCOVERY' },
  matrix: { value: 'MULTI-AGENT', label: 'CODING STUDIO' },
  contangoquant: { value: 'LIVE DATA', label: 'FUTURES CURVES' },
  sentaient: { value: '15 APPS', label: 'READY IN BROWSER' },
};

const BRAND_SHORT_EYEBROWS = {
  fantasyquant: 'QUANT STRATEGY',
  lightspeed: 'CYBER DEFENSE',
  elevate: 'BACKCOUNTRY SURVIVAL',
  interstellar: 'ORBITAL SIM',
  sphinx: 'THREAT INTEL',
  mindwave: 'NEURO ACOUSTICS',
  legaleagle: 'LEGAL TECH',
  pyramid: 'VENTURE AI',
  liquid: 'LIQUIDITY OPS',
  autopilot: 'GROWTH ENGINE',
  maya: '3D AI AVATAR',
  icebreaker: 'REAL CONNECTION',
  matrix: 'AGENT STUDIO',
  contangoquant: 'FUTURES QUANT',
  sentaient: 'AI ECOSYSTEM',
};

const BRAND_CONTRASTS = {
  fantasyquant: {
    oldWay: 'Most players chase consensus projections with the crowd.',
    newWay: 'Model ownership leverage and win with tournament math.',
  },
  lightspeed: {
    oldWay: 'Legacy teams wait for alerts after exploits hit prod.',
    newWay: 'Autonomous runtime defense blocks exploits early.',
  },
  mindwave: {
    oldWay: 'Generic background playlists drift your focus fast.',
    newWay: 'Synced audio-visual soundscapes lock in calm flow.',
  },
  interstellar: {
    oldWay: 'Heavy desktop installs block quick space matches.',
    newWay: 'Command 3D orbital strategy right inside your browser.',
  },
  legaleagle: {
    oldWay: 'Manual clause redlines slow down every deal cycle.',
    newWay: 'Instant clause-by-clause risk scans finish in seconds.',
  },
  icebreaker: {
    oldWay: 'Endless swiping never creates real-world chemistry.',
    newWay: 'Meet real people nearby with zero awkward cold opens.',
  },
  sphinx: {
    oldWay: 'Static dashboards surface urgent threats too late.',
    newWay: 'Live hazard radar flags emergencies before impact.',
  },
  elevate: {
    oldWay: 'Floaty arcade snow games lack real survival stakes.',
    newWay: 'Carve Alaskan spines with 400ft drops and whiteouts.',
  },
  maya: {
    oldWay: 'Static text chatbots lose high-intent visitors fast.',
    newWay: 'Expressive 3D voice assistants guide visitors live.',
  },
  autopilot: {
    oldWay: 'Generic templated posts erode audience trust fast.',
    newWay: 'Rule-governed editorial campaigns run every channel.',
  },
  liquid: {
    oldWay: 'Lagging spreadsheets hide live liquidity exposure.',
    newWay: 'Track multi-market cash flow and risk in real time.',
  },
  contangoquant: {
    oldWay: 'Delayed commodity charts force guesses on roll yield.',
    newWay: 'Read futures curves and volatility regimes clearly.',
  },
  matrix: {
    oldWay: 'Single-prompt scripts forget context on every run.',
    newWay: 'Orchestrate visual multi-agent coding flows together.',
  },
  pyramid: {
    oldWay: 'Slow manual validation delays every product launch.',
    newWay: 'Automate opportunity testing and venture launch loops.',
  },
  sentaient: {
    oldWay: 'Teams stitch together bloated, unrelated AI tools.',
    newWay: 'Run one focused suite of browser-native AI web apps.',
  },
};

function dedupeBodyAgainstLead(bodyText = '', leadTexts = []) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 36);
  const leadKeys = new Set();
  for (const lt of leadTexts) {
    for (const part of String(lt || '').split(/(?<=[.!?])\s+|\n+/)) {
      const k = norm(part);
      if (k.length >= 16) leadKeys.add(k);
    }
  }
  const sentences = (String(bodyText || '').match(/[^.!?]+[.!?]+/g) || [String(bodyText || '')])
    .map((s) => s.trim())
    .filter(Boolean);
  const seen = new Set(leadKeys);
  const kept = [];
  for (const s of sentences) {
    const k = norm(s);
    if (k.length >= 16 && seen.has(k)) continue;
    if (k.length >= 16) seen.add(k);
    kept.push(s);
  }
  return kept.join(' ').trim();
}

function stripMarkdownAndEllipsis(text) {
  return String(text || '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/[*_`~]+/g, '')
    .replace(/\u2026/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTrailingHangingWords(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  while (words.length > 2) {
    const last = words[words.length - 1].toLowerCase().replace(/[^a-z']/g, '');
    if (HANGING_END_WORDS.has(last)) {
      words.pop();
    } else {
      break;
    }
  }
  return words.join(' ').replace(/[,;:\-–—]+$/g, '').trim();
}

function ensureTerminalPunctuation(text) {
  const s = String(text || '').trim().replace(/[,;:\-–—]+$/g, '').trim();
  if (!s) return '';
  if (/[.!?]$/.test(s)) return s;
  return `${s}.`;
}

/**
 * Trims prose strictly at complete sentence or independent-clause boundaries.
 * NEVER slices mid-sentence, NEVER appends ellipsis ("..." or "…"), and NEVER leaves dangling words.
 */
export function completeSentenceTrim(text, maxChars = 120, { requirePeriod = true, fallback = '' } = {}) {
  const clean = stripMarkdownAndEllipsis(text);
  const finalize = (val) => {
    const polished = String(val || '').replace(/[,;:\-–—]+$/g, '').trim();
    return requirePeriod ? ensureTerminalPunctuation(polished) : polished;
  };
  if (!clean) {
    return fallback ? finalize(fallback) : '';
  }
  if (clean.length <= maxChars && auditCompleteThought(clean).valid) {
    return finalize(clean);
  }

  // Prefer keeping 1+ full sentences that fit within maxChars and pass complete-thought QA
  const sentences = (clean.match(/[^.!?]+[.!?]+/g) || []).map((s) => s.trim()).filter(Boolean);
  let acc = '';
  for (const s of sentences) {
    const candidate = acc ? `${acc} ${s}` : s;
    if (candidate.length <= maxChars && auditCompleteThought(candidate).valid) {
      acc = candidate;
    } else if (acc) {
      break;
    } else {
      break;
    }
  }
  if (acc && acc.length >= 18) {
    return finalize(acc);
  }

  // Check true independent-clause separators (; — –) where left side is a complete thought
  for (const sep of ['; ', ' — ', ' – ']) {
    const idx = clean.indexOf(sep);
    if (idx >= 24 && idx <= maxChars) {
      const left = clean.slice(0, idx).trim();
      if (auditCompleteThought(left).valid) {
        return finalize(left);
      }
    }
  }

  // Prefer verified fallback over chopping a single long sentence in half
  const cleanFallback = stripMarkdownAndEllipsis(fallback);
  if (cleanFallback && auditCompleteThought(cleanFallback).valid) {
    return finalize(cleanFallback);
  }

  // Otherwise return the shortest complete sentence within a modest tolerance rather than truncating mid-thought
  const shortSentence = sentences.find((s) => s.length <= maxChars + 50 && auditCompleteThought(s).valid);
  if (shortSentence) {
    return finalize(shortSentence);
  }

  // Last resort: return original intact thought without chopping words off
  return finalize(clean);
}

/**
 * Distills a library or generated title into a sharp, COMPLETE cover headline
 * (<= maxChars, zero ellipsis, zero mid-thought word chopping).
 */
export function buildCompactCoverHeadline(rawTitle, brandName = 'SentAIent', maxChars = 48, fallbackHooks = []) {
  const cleaned = stripMarkdownAndEllipsis(rawTitle)
    .replace(/[.!?]+$/g, '')
    .replace(/^\s*(how\s+to|the\s+future\s+of|why\s+you\s+need|an\s+introduction\s+to|using)\s+/i, '')
    .trim();

  const pickFallbackHook = (seedText = '') => {
    const hooks = (Array.isArray(fallbackHooks) ? fallbackHooks : [])
      .map((h) => stripMarkdownAndEllipsis(h).replace(/[.!?]+$/g, '').trim())
      .filter((h) => h && h.length <= maxChars && auditCompleteThought(h, { isHeadline: true }).valid);
    if (hooks.length > 0) {
      const seed = [...`${brandName}:${seedText}`].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      return hooks[seed % hooks.length];
    }
    return `${brandName} Built for Results`;
  };

  if (!cleaned) {
    return pickFallbackHook('empty');
  }

  // Split on colon/dash/sentence punctuation if lead is a complete thought
  const parts = cleaned.split(/\s*[:—–]\s*|[.!?]\s+/).map((p) => p.trim()).filter(Boolean);
  const candidate = parts.length > 1 && parts[0].length >= 12 && parts[0].length <= maxChars && auditCompleteThought(parts[0], { isHeadline: true }).valid
    ? parts[0]
    : cleaned;

  if (
    candidate.length <= maxChars &&
    candidate.split(/\s+/).length <= 8 &&
    auditCompleteThought(candidate, { isHeadline: true }).valid
  ) {
    return candidate.charAt(0).toUpperCase() + candidate.slice(1);
  }

  // Check if any split segment fits cleanly and is complete
  for (const part of parts) {
    if (
      part.length >= 12 &&
      part.length <= maxChars &&
      part.split(/\s+/).length <= 8 &&
      auditCompleteThought(part, { isHeadline: true }).valid
    ) {
      return part.charAt(0).toUpperCase() + part.slice(1);
    }
  }

  // Never chop words off the end of an incomplete headline — use a verified complete hook instead!
  return pickFallbackHook(cleaned);
}

const ACCENT_STOPWORDS = new Set([
  'a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'but',
  'with', 'from', 'by', 'as', 'into', 'before', 'after', 'your', 'our', 'their',
  'is', 'are', 'was', 'were', 'be', 'do', 'does', 'did',
]);

function pickAccentPhrase(headline) {
  const words = String(headline || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return words[words.length - 1] || '';
  const lastTwo = words.slice(-2);
  if (
    lastTwo.length === 2 &&
    !ACCENT_STOPWORDS.has(lastTwo[0].toLowerCase().replace(/[^a-z]/g, '')) &&
    !ACCENT_STOPWORDS.has(lastTwo[1].toLowerCase().replace(/[^a-z]/g, '')) &&
    lastTwo.join(' ').length <= 18
  ) {
    return lastTwo.join(' ');
  }
  // Pick the last non-stopword
  for (let i = words.length - 1; i >= 0; i -= 1) {
    if (!ACCENT_STOPWORDS.has(words[i].toLowerCase().replace(/[^a-z]/g, ''))) {
      return words[i];
    }
  }
  return words[words.length - 1];
}

function splitParagraphs(text) {
  return String(text || '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .split(/\n+/)
    .map((p) => p.replace(/^[-*>\s]+/, '').trim())
    .filter((p) => p.length > 20);
}

function extractSentences(text) {
  const clean = stripMarkdownAndEllipsis(text);
  const matches = clean.match(/[^.!?]+[.!?]+/g) || [];
  return matches.map((s) => s.trim()).filter((s) => s.length >= 24);
}

function sanitizeCreativeText(val, { allowFreeClaim = false } = {}) {
  return sanitizeLibraryCopy(stripMarkdownAndEllipsis(val), { allowFreeClaim });
}

function buildCleanVerifiedCta(brandMeta, brandProfile) {
  const raw =
    brandProfile?.approvedCtas?.[0] ||
    brandMeta?.ctaLabel ||
    `Explore ${brandMeta?.name || 'SentAIent'}`;
  const clean = sanitizeLibraryCopy(raw)
    .replace(/\s*[•|]\s*SENTAIENT\.COM\s*$/i, '')
    .replace(/\s*[•|]\s*LINK IN POST\s*$/i, '')
    .trim();
  return clean || `Explore ${brandMeta?.name || 'SentAIent'}`;
}

const LEAKED_STAGE_DIRECTION_RE = /\b(pronounce|prosody|micro[- ]?pauses|broadcast pacing|without adding extra words|read the following|sen[- ]?shunt)\b/i;

/**
 * Chooses a natural continuation bridge phrase matched to the opening sentence
 * so a replaying Reel flows grammatically and rhythmically from ending → word 1.
 */
export function buildLoopBridgePhrase(openingSentence = '') {
  const lead = String(openingSentence || '').trim();
  if (/\?\s*$/.test(lead) || /^(why|how|what|when|where|still|ever|are|do|can|have)\b/i.test(lead)) {
    return ', so ask yourself,';
  }
  if (/^(stop|skip|check|spot|catch|build|ship|turn|run|drop|try|play|command|lock|own|meet|save|review|compare)\b/i.test(lead)) {
    return ', so starting today,';
  }
  return ', because right now,';
}

/**
 * Ensures a Reel voiceover script ends with a natural forward-leaning continuation
 * bridge into Beat 1 rather than a dead-stop terminal period.
 */
export function ensureSeamlessLoopScript(script = '') {
  const clean = String(script || '').replace(/\s+/g, ' ').trim();
  if (!clean) return clean;
  if (SEAMLESS_LOOP_BRIDGE_RE.test(clean)) {
    return clean.replace(/[.!?,\s]+$/, ',');
  }
  const firstSentence = clean.split(/(?<=[.!?])\s+/)[0] || clean;
  const bridge = buildLoopBridgePhrase(firstSentence);
  return `${clean.replace(/[.!?,;:\-–—\s]+$/, '')}${bridge}`;
}

/**
 * Builds a concise, complete spoken voiceover script that ALWAYS preserves
 * the closing brand CTA and avoids mid-sentence truncation.
 */
export function buildCleanVoiceoverScript({
  coverHeadline,
  subheadline,
  benefitLine = '',
  brandName = 'SentAIent',
  shortDomain = 'sentaient.com',
  maxChars = 310,
  seamlessLoop = false,
} = {}) {
  const cleanBrand = String(brandName || 'SentAIent').trim();
  const cleanDomain = String(shortDomain || 'sentaient.com').replace(/^https?:\/\//, '').replace(/\/+$/, '').trim();
  const rawCta = `Explore ${cleanBrand} now at ${cleanDomain}.`;
  const bridgeReserve = seamlessLoop ? 24 : 0;
  const leadBudget = Math.max(40, maxChars - rawCta.length - 1 - bridgeReserve);

  const rawParts = [coverHeadline, subheadline, benefitLine]
    .map((p) => sanitizeCreativeText(p).replace(/[.!?]+$/g, '').trim())
    .filter((p) => p.length >= 6);

  const deduped = [];
  const seen = new Set();
  for (const part of rawParts) {
    const key = part.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!key || seen.has(key)) continue;
    if (deduped.some((existing) => existing.toLowerCase().includes(part.toLowerCase()))) continue;
    seen.add(key);
    deduped.push(ensureTerminalPunctuation(part));
  }

  const chosen = [];
  let used = 0;
  for (const sentence of deduped) {
    const nextLen = used === 0 ? sentence.length : used + 1 + sentence.length;
    if (nextLen <= leadBudget) {
      chosen.push(sentence);
      used = nextLen;
    }
  }

  if (chosen.length === 0 && deduped.length > 0) {
    const trimmedLead = completeSentenceTrim(deduped[0], leadBudget, { requirePeriod: true });
    if (trimmedLead && trimmedLead.length <= leadBudget) {
      chosen.push(trimmedLead);
    }
  }

  const assembled = [...chosen, rawCta].join(' ').replace(/\s+/g, ' ').trim();
  return seamlessLoop ? ensureSeamlessLoopScript(assembled) : assembled;
}

/**
 * Deterministic zero-LLM creative direction fallback that guarantees complete sentences,
 * zero ellipsis, sharp cover headlines, structured 5-slide carousels, and platform-native copy.
 */
export function buildDeterministicCreativePackage({
  candidate,
  brandMeta,
  brandProfile = null,
  optimizationPolicy = null,
  postFormat = null,
  archetypeId = null,
  runId = null,
}) {
  const brandId = brandMeta?.id || 'sentaient';
  const brandName = brandMeta?.name || 'SentAIent';
  const webUrl = brandMeta?.webUrl || 'https://sentaient.com';
  const shortDomain = webUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const rawTitle = sanitizeCreativeText(candidate?.title || `${brandName} Edge`);
  const rawBody = sanitizeCreativeText(candidate?.bodyText || brandMeta?.tagline || '');
  const paragraphs = splitParagraphs(candidate?.bodyText || '');
  const sentences = extractSentences(rawBody);

  const brandDna = loadBrandCreativeDna(brandId);
  const coverHeadline = buildCompactCoverHeadline(rawTitle, brandName, 54, brandDna?.plainEnglishHooks || []);
  const accentPhrase = pickAccentPhrase(coverHeadline);
  const eyebrow = BRAND_SHORT_EYEBROWS[brandId] || String(brandMeta?.category || 'SENTAIENT').split(/\s+/).slice(0, 2).join(' ').toUpperCase();
  // Select first crisp COMPLETE sentence (avoid comma-clipped fragments like "Sphinx watches earthquake sensors, severe weather warnings.")
  const lowerCover = coverHeadline.toLowerCase();
  const cleanShortSentence = sentences.find((s) => s.length >= 24 && s.length <= 84 && !s.toLowerCase().includes(lowerCover));
  const subheadline = cleanShortSentence
    ? completeSentenceTrim(cleanShortSentence, 84, { requirePeriod: true })
    : (brandDna?.featureBenefits?.[0] ? `${brandDna.featureBenefits[0]}.` : completeSentenceTrim(brandMeta?.tagline || 'Built for instant browser access.', 84, { requirePeriod: true }));

  const heroStat = BRAND_HERO_STATS[brandId] || { value: 'LIVE', label: 'BROWSER NATIVE' };
  const contrastPair = BRAND_CONTRASTS[brandId] || BRAND_CONTRASTS.sentaient;

  const benefitsPool = Array.isArray(brandDna?.featureBenefits) ? brandDna.featureBenefits.filter(Boolean) : [];
  const normCmp = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 42);
  const shiftSentence = sentences.find((s) => !s.toLowerCase().includes(lowerCover)) || sentences[0] || benefitsPool[0] || brandMeta?.tagline;
  const shiftKey = normCmp(shiftSentence);
  const edgeCandidate =
    sentences.find((s) => normCmp(s) !== shiftKey && normCmp(s) !== normCmp(subheadline)) ||
    (benefitsPool.length >= 2 ? `${benefitsPool[1]}. ${benefitsPool[2] || ''}`.trim() : null) ||
    brandMeta?.tagline;
  const edgeSentence = edgeCandidate;
  const edgeKey = normCmp(edgeSentence);
  const takeawayCandidate =
    [...sentences].reverse().find((s) => normCmp(s) !== shiftKey && normCmp(s) !== edgeKey && normCmp(s) !== normCmp(subheadline)) ||
    benefitsPool[2] ||
    benefitsPool[1] ||
    contrastPair.newWay ||
    brandMeta?.tagline;
  const takeawaySentence = takeawayCandidate;
  const carouselStylePool = ['problem_playbook', 'myth_vs_reality', 'step_by_step_guide', 'feature_teardown'];
  const carouselSeed = [...`${brandId}:${rawTitle}:cs`].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const carouselStyle = carouselStylePool[carouselSeed % carouselStylePool.length];
  const slideCopy = brandDna?.slideCopy || {};
  let slides;
  if (carouselStyle === 'myth_vs_reality') {
    slides = [
      {
        index: '01',
        kicker: 'THE MYTH',
        headline: slideCopy.shiftHeadline || 'What most teams get wrong',
        body: completeSentenceTrim(shiftSentence, 145, { requirePeriod: true }),
        badge: eyebrow,
      },
      {
        index: '02',
        kicker: 'MYTH VS REALITY',
        headline: slideCopy.contrastHeadline || `Reality with ${brandName}`,
        oldWay: completeSentenceTrim(contrastPair.oldWay, 62, { requirePeriod: true }),
        newWay: completeSentenceTrim(contrastPair.newWay, 62, { requirePeriod: true }),
        body: completeSentenceTrim(edgeSentence, 96, { requirePeriod: true }),
      },
      {
        index: '03',
        kicker: 'THE PAYOFF',
        headline: slideCopy.edgeHeadline || 'Why it matters today',
        body: completeSentenceTrim(edgeSentence, 138, { requirePeriod: true }),
        takeaway: completeSentenceTrim(takeawaySentence, 78, { requirePeriod: true }),
      },
    ];
  } else if (carouselStyle === 'step_by_step_guide') {
    slides = [
      {
        index: '01',
        kicker: 'STEP 01',
        headline: slideCopy.shiftHeadline || 'Start in your browser',
        body: completeSentenceTrim(shiftSentence, 145, { requirePeriod: true }),
        badge: eyebrow,
      },
      {
        index: '02',
        kicker: 'STEP 02',
        headline: slideCopy.contrastHeadline || 'Replace slow work',
        oldWay: completeSentenceTrim(contrastPair.oldWay, 62, { requirePeriod: true }),
        newWay: completeSentenceTrim(contrastPair.newWay, 62, { requirePeriod: true }),
        body: completeSentenceTrim(edgeSentence, 96, { requirePeriod: true }),
      },
      {
        index: '03',
        kicker: 'STEP 03',
        headline: slideCopy.edgeHeadline || 'Scale your results',
        body: completeSentenceTrim(edgeSentence, 138, { requirePeriod: true }),
        takeaway: completeSentenceTrim(takeawaySentence, 78, { requirePeriod: true }),
      },
    ];
  } else if (carouselStyle === 'feature_teardown') {
    slides = [
      {
        index: '01',
        kicker: 'INSIDE THE APP',
        headline: slideCopy.shiftHeadline || `Built inside ${brandName}`,
        body: completeSentenceTrim(shiftSentence, 145, { requirePeriod: true }),
        badge: eyebrow,
      },
      {
        index: '02',
        kicker: 'BEFORE & AFTER',
        headline: slideCopy.contrastHeadline || 'See the upgrade clearly',
        oldWay: completeSentenceTrim(contrastPair.oldWay, 62, { requirePeriod: true }),
        newWay: completeSentenceTrim(contrastPair.newWay, 62, { requirePeriod: true }),
        body: completeSentenceTrim(edgeSentence, 96, { requirePeriod: true }),
      },
      {
        index: '03',
        kicker: 'BOTTOM LINE',
        headline: slideCopy.edgeHeadline || 'One tool. Zero friction.',
        body: completeSentenceTrim(edgeSentence, 138, { requirePeriod: true }),
        takeaway: completeSentenceTrim(takeawaySentence, 78, { requirePeriod: true }),
      },
    ];
  } else {
    slides = [
      {
        index: '01',
        kicker: slideCopy.shiftKicker || 'THE SHIFT',
        headline: slideCopy.shiftHeadline || 'Why the old playbook breaks',
        body: completeSentenceTrim(shiftSentence, 145, { requirePeriod: true }),
        badge: eyebrow,
      },
      {
        index: '02',
        kicker: slideCopy.contrastKicker || 'OLD VS NEW',
        headline: slideCopy.contrastHeadline || `The ${brandName} difference`,
        oldWay: completeSentenceTrim(contrastPair.oldWay, 62, { requirePeriod: true }),
        newWay: completeSentenceTrim(contrastPair.newWay, 62, { requirePeriod: true }),
        body: completeSentenceTrim(edgeSentence, 96, { requirePeriod: true }),
      },
      {
        index: '03',
        kicker: slideCopy.edgeKicker || 'THE EDGE',
        headline: slideCopy.edgeHeadline || 'What compounds from here',
        body: completeSentenceTrim(edgeSentence, 138, { requirePeriod: true }),
        takeaway: completeSentenceTrim(takeawaySentence, 78, { requirePeriod: true }),
      },
    ];
  }

  const closingCta = buildCleanVerifiedCta(brandMeta, brandProfile);
  const voiceoverScript = buildCleanVoiceoverScript({
    coverHeadline,
    subheadline,
    benefitLine: slides[1]?.newWay || '',
    brandName,
    shortDomain,
    maxChars: 310,
    seamlessLoop: true,
  });

  const hookSeed = [...`${brandId}:${rawTitle}:${runId || ''}`].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const hookStyle = selectHookFramework({
    seed: hookSeed,
    optimizationPolicy,
    forceExplore: hookSeed % 4 === 3,
  });
  const attributionAngle = [postFormat || 'editorial', archetypeId || 'auto', hookStyle]
    .map((s) => String(s || '').toLowerCase().replace(/[^a-z0-9_-]/g, ''))
    .filter(Boolean)
    .join('_');

  const trackingSocial = buildTrackingUrl(webUrl, {
    platform: 'instagram',
    brandId,
    angle: attributionAngle,
  });
  const trackingLinkedIn = buildTrackingUrl(webUrl, {
    platform: 'linkedin',
    brandId,
    angle: attributionAngle,
  });
  const trackingFacebook = buildTrackingUrl(webUrl, {
    platform: 'facebook',
    brandId,
    angle: attributionAngle,
  });
  const trackingX = buildTrackingUrl(webUrl, {
    platform: 'x',
    brandId,
    angle: attributionAngle,
  });
  const trackingUrls = {
    instagram: trackingSocial,
    linkedin: trackingLinkedIn,
    facebook: trackingFacebook,
    telegram: trackingSocial,
    x: trackingX,
  };
  const firstComments = {
    linkedin: buildFirstCommentText({ brandName, trackingUrl: trackingLinkedIn, platform: 'linkedin' }),
    facebook: buildFirstCommentText({ brandName, trackingUrl: trackingFacebook, platform: 'facebook' }),
  };
  const commentKw = getBrandCommentKeyword(brandId);

  const tags = (brandMeta?.hashtags || ['#SentAIent', '#AI']).slice(0, 5).join(' ');
  const igLeadMap = {
    pattern_interrupt: `${coverHeadline}.`,
    costly_mistake: `Most teams still get stuck here: ${slides[1].oldWay}`,
    contrarian_truth: `Unpopular truth: ${slides[1].oldWay}`,
    before_after_proof: `Before ${brandName}: ${slides[1].oldWay}\nWith ${brandName}: ${slides[1].newWay}`,
    curiosity_gap: `What happens when you replace slow manual work with ${brandName}?`,
    rapid_playbook: `Save this quick breakdown from ${brandName}:`,
  };
  const igLead = igLeadMap[hookStyle] || `${coverHeadline}.`;

  const rawIgBody = paragraphs.length >= 2
    ? completeSentenceTrim(paragraphs.slice(0, 2).join(' '), 360, { requirePeriod: true })
    : completeSentenceTrim(rawBody, 320, { requirePeriod: true });
  const igBody = dedupeBodyAgainstLead(rawIgBody, [coverHeadline, subheadline, igLead]);
  const igBullets = (Array.isArray(brandDna?.featureBenefits) ? brandDna.featureBenefits : [])
    .filter(Boolean)
    .slice(0, 3)
    .map((b) => `• ${String(b).replace(/\.+$/, '').trim()}`);

  const igCaption = appendAutopilotCaptionDisclosure(
    stripLinksForPlatform(
      [
        igLead,
        '',
        subheadline,
        ...(igBody ? ['', igBody] : []),
        ...(igBullets.length >= 2 ? ['', `What you get with ${brandName}:`, ...igBullets] : []),
        '',
        `Save this breakdown and comment "${commentKw}" — we'll DM you the direct link (or tap the link in bio).`,
        '',
        tags,
      ].join('\n'),
      { platform: 'instagram', brandName, brandId }
    ),
    { platform: 'instagram' }
  );

  // Rotate 4 distinct LinkedIn narrative formats deterministically so LinkedIn NEVER repeats "Old way / New way" boilerplate!
  // Outbound UTM links go into firstComments.linkedin (never inside the post body).
  const liStylePool = ['story_hook', 'contrarian_take', 'operator_breakdown', 'before_after'];
  const liSeed = [...`${brandId}:${rawTitle}`].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const liStyle = liStylePool[liSeed % liStylePool.length];
  const benefitsList = Array.isArray(brandDna?.featureBenefits) ? brandDna.featureBenefits.slice(0, 3) : [];
  let liCaptionRaw = '';
  if (liStyle === 'operator_breakdown' && benefitsList.length >= 2) {
    liCaptionRaw = [
      `${coverHeadline}.`,
      '',
      subheadline,
      '',
      `What stands out in ${brandName}:`,
      ...benefitsList.map((b) => `• ${b}`),
      '',
      `Which step slows your team down most right now?`,
      '',
      tags,
    ].join('\n');
  } else if (liStyle === 'story_hook') {
    const liBodyDeduped = dedupeBodyAgainstLead(completeSentenceTrim(rawBody, 480, { requirePeriod: true }), [coverHeadline, subheadline]);
    liCaptionRaw = [
      `${subheadline}`,
      ...(liBodyDeduped ? ['', liBodyDeduped] : []),
      '',
      `How is your team handling ${benefitsList[0] ? benefitsList[0].toLowerCase() : 'this workflow'} today?`,
      '',
      tags,
    ].join('\n');
  } else if (liStyle === 'contrarian_take') {
    const liBodyDeduped = dedupeBodyAgainstLead(completeSentenceTrim(rawBody, 460, { requirePeriod: true }), [coverHeadline, subheadline, slides[1].oldWay]);
    liCaptionRaw = [
      `Hot take: ${slides[1].oldWay}`,
      ...(liBodyDeduped ? ['', liBodyDeduped] : []),
      '',
      `Built inside ${brandName} — ${benefitsList[1] || subheadline}`,
      '',
      `Do you agree or see it differently?`,
      '',
      tags,
    ].join('\n');
  } else {
    const liBodyDeduped = dedupeBodyAgainstLead(completeSentenceTrim(rawBody, 380, { requirePeriod: true }), [coverHeadline, subheadline, slides[1].oldWay, slides[1].newWay]);
    liCaptionRaw = [
      `${coverHeadline}.`,
      '',
      subheadline,
      '',
      `Before: ${slides[1].oldWay}`,
      `With ${brandName}: ${slides[1].newWay}`,
      ...(liBodyDeduped ? ['', liBodyDeduped] : []),
      '',
      `Would you switch your current workflow over today?`,
      '',
      tags,
    ].join('\n');
  }
  const liCaption = appendAutopilotCaptionDisclosure(
    stripLinksForPlatform(liCaptionRaw, { platform: 'linkedin', brandName, brandId }),
    { platform: 'linkedin' }
  );

  const fbBodyDeduped = dedupeBodyAgainstLead(completeSentenceTrim(rawBody, 280, { requirePeriod: true }), [coverHeadline, subheadline]);
  const fbCaption = appendAutopilotCaptionDisclosure(
    stripLinksForPlatform(
      [
        coverHeadline,
        '',
        subheadline,
        ...(fbBodyDeduped ? ['', fbBodyDeduped] : []),
        '',
        `What's your take — would you run ${brandName} in your workflow?`,
        '',
        tags,
      ].join('\n'),
      { platform: 'facebook', brandName, brandId }
    ),
    { platform: 'facebook' }
  );

  const tgCaption = [
    `${brandName} — ${coverHeadline}`,
    '',
    subheadline,
    `→ ${slides[1].newWay}`,
    '',
    trackingSocial,
  ].join('\n');

  const xCaption = completeSentenceTrim(`${coverHeadline}. ${subheadline}`, 215, { requirePeriod: true }) + ` ${trackingX}`;

  const basePkg = {
    source: 'deterministic_editorial',
    carouselStyle,
    hookStyle,
    attributionAngle,
    eyebrow,
    coverHeadline,
    accentPhrase,
    subheadline,
    heroStat,
    appDescriptor: brandDna?.appDescriptor || brandMeta?.category || 'AI Web App',
    featureBenefits: Array.isArray(brandDna?.featureBenefits) ? brandDna.featureBenefits.slice(0, 3) : [],
    slides,
    closingCta,
    shortDomain,
    voiceoverScript,
    trackingUrls,
    firstComments,
    captions: {
      instagram: igCaption,
      linkedin: liCaption,
      facebook: fbCaption,
      telegram: tgCaption,
      x: xCaption.slice(0, 279),
    },
  };
  return enforceCmoGuardrails({ creative: basePkg, brandMeta, dna: brandDna }).creative;
}

function validateAndMergeLlmPackage(llmObj, fallback, brandMeta) {
  if (!llmObj || typeof llmObj !== 'object') return fallback;
  const brandName = brandMeta?.name || 'SentAIent';
  const brandDna = loadBrandCreativeDna(brandMeta?.id);
  const hasBadEllipsis = (s) => /\.\.\.|…/.test(String(s || ''));

  const pickHeadline = (raw, fb, maxLen) => {
    const clean = sanitizeCreativeText(raw).replace(/\.+$/, '').trim();
    if (!clean || hasBadEllipsis(raw) || clean.length < 6 || clean.length > maxLen) return fb;
    if (!auditCompleteThought(clean, { isHeadline: true }).valid) return fb;
    return buildCompactCoverHeadline(clean, brandName, maxLen, [fb, ...(brandDna?.plainEnglishHooks || [])]);
  };

  const pickSentence = (raw, fb, maxLen) => {
    const clean = sanitizeCreativeText(raw);
    if (!clean || hasBadEllipsis(raw) || clean.length < 16) return fb;
    const candidate = completeSentenceTrim(clean, maxLen, { requirePeriod: true, fallback: fb });
    return auditCompleteThought(candidate, { requireTerminalPunctuation: true }).valid ? candidate : fb;
  };

  const coverHeadline = pickHeadline(llmObj.coverHeadline, fallback.coverHeadline, 40);
  const rawAccent = sanitizeCreativeText(llmObj.accentPhrase || '');
  const accentPhrase =
    rawAccent && coverHeadline.toLowerCase().includes(rawAccent.toLowerCase())
      ? coverHeadline.slice(
          coverHeadline.toLowerCase().indexOf(rawAccent.toLowerCase()),
          coverHeadline.toLowerCase().indexOf(rawAccent.toLowerCase()) + rawAccent.length
        )
      : pickAccentPhrase(coverHeadline);

  const eyebrowRaw = sanitizeCreativeText(llmObj.eyebrow || '').toUpperCase().replace(/[^A-Z0-9\s/&]/g, '').trim();
  const eyebrow = eyebrowRaw && eyebrowRaw.length <= 22 ? eyebrowRaw : fallback.eyebrow;
  const subheadline = pickSentence(llmObj.subheadline, fallback.subheadline, 86);

  const heroStatVal = sanitizeCreativeText(llmObj?.heroStat?.value || '').slice(0, 8);
  const heroStatLabel = sanitizeCreativeText(llmObj?.heroStat?.label || '').toUpperCase().slice(0, 24);
  const heroStat =
    heroStatVal && heroStatLabel && !hasBadEllipsis(heroStatVal) && !hasBadEllipsis(heroStatLabel)
      ? { value: heroStatVal, label: heroStatLabel }
      : fallback.heroStat;

  const llmSlides = Array.isArray(llmObj.slides) ? llmObj.slides : [];
  const slides = [
    {
      index: '01',
      kicker: sanitizeCreativeText(llmSlides[0]?.kicker || fallback.slides[0].kicker).toUpperCase().slice(0, 18),
      headline: pickHeadline(llmSlides[0]?.headline, fallback.slides[0].headline, 34),
      body: pickSentence(llmSlides[0]?.body, fallback.slides[0].body, 136),
      badge: eyebrow,
    },
    {
      index: '02',
      kicker: sanitizeCreativeText(llmSlides[1]?.kicker || fallback.slides[1].kicker).toUpperCase().slice(0, 18),
      headline: pickHeadline(llmSlides[1]?.headline, fallback.slides[1].headline, 34),
      oldWay: pickSentence(llmSlides[1]?.oldWay, fallback.slides[1].oldWay, 64),
      newWay: pickSentence(llmSlides[1]?.newWay, fallback.slides[1].newWay, 64),
      body: pickSentence(llmSlides[1]?.body, fallback.slides[1].body, 98),
    },
    {
      index: '03',
      kicker: sanitizeCreativeText(llmSlides[2]?.kicker || fallback.slides[2].kicker).toUpperCase().slice(0, 18),
      headline: pickHeadline(llmSlides[2]?.headline, fallback.slides[2].headline, 34),
      body: pickSentence(llmSlides[2]?.body, fallback.slides[2].body, 130),
      takeaway: pickSentence(llmSlides[2]?.takeaway, fallback.slides[2].takeaway, 76),
    },
  ];

  const rawLlmVo = sanitizeCreativeText(llmObj.voiceoverScript || '');
  const voWordCount = rawLlmVo.split(/\s+/).filter(Boolean).length;
  const brandMentionRe = new RegExp(
    brandMeta?.id === 'sentaient' ? '\\bsentai?ent\\b' : brandName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    'i'
  );
  const hasSlopInVo = AI_SLOP_CLICHE_PATTERNS.some((re) => re.test(rawLlmVo));
  const hasLoopBridge = SEAMLESS_LOOP_BRIDGE_RE.test(rawLlmVo);
  const voForCheck = hasLoopBridge
    ? rawLlmVo.replace(/[.!?,\s]+$/, ',')
    : (rawLlmVo ? ensureTerminalPunctuation(rawLlmVo) : '');
  const llmVoValid =
    voWordCount >= 18 &&
    rawLlmVo.length <= 340 &&
    !hasBadEllipsis(llmObj.voiceoverScript) &&
    !LEAKED_STAGE_DIRECTION_RE.test(rawLlmVo) &&
    !hasSlopInVo &&
    brandMentionRe.test(rawLlmVo) &&
    auditCompleteThought(voForCheck, { requireTerminalPunctuation: !hasLoopBridge, allowSeamlessLoopBridge: true }).valid;
  const voiceoverScript = llmVoValid ? ensureSeamlessLoopScript(voForCheck) : fallback.voiceoverScript;
  const igHook = sanitizeLibraryCopy(llmObj?.captions?.instagram || '').trim();
  const liPost = sanitizeLibraryCopy(llmObj?.captions?.linkedin || '').trim();

  const rawBenefits = Array.isArray(llmObj.featureBenefits)
    ? llmObj.featureBenefits.map((b) => sanitizeCreativeText(b).replace(/[.!]+$/, '').trim()).filter((b) => b.length >= 16 && b.length <= 76)
    : [];
  const merged = {
    ...fallback,
    source: 'gemini_creative_director',
    eyebrow,
    coverHeadline,
    accentPhrase,
    subheadline,
    heroStat,
    featureBenefits: rawBenefits.length >= 2 ? rawBenefits.slice(0, 3) : fallback.featureBenefits,
    slides,
    voiceoverScript,
    captions: {
      ...fallback.captions,
      ...(igHook.length >= 60 && !hasBadEllipsis(igHook) ? { instagram: igHook } : {}),
      ...(liPost.length >= 80 && !hasBadEllipsis(liPost) ? { linkedin: liPost } : {}),
    },
  };
  return enforceCmoGuardrails({
    creative: merged,
    brandMeta,
    dna: loadBrandCreativeDna(brandMeta?.id),
  }).creative;
}

function classifyHeadlineOpening(text) {
  const s = String(text || '').trim();
  if (!s) return 'statement';
  if (/\?$/.test(s) || /^(why|how|what|when|which|are|is|do|does|can|stop)\b.*\?$/i.test(s)) return 'question';
  if (/^\d|^[$€£]\d|\b\d+[%×x]\b|\b\d{1,3},\d{3}\b/i.test(s)) return 'number_stat';
  if (/^(stop|skip|ditch|quit|never|forget|build|ship|turn|run|review|spot|carve|play|meet|close|see|drop|master|lock|own)\b/i.test(s)) return 'imperative';
  if (/\bvs\.?\b|\binstead of\b|\bwithout\b|\bbeats\b|\bnot\b/i.test(s)) return 'contrast';
  return 'statement';
}

function buildProductionTrace({
  pkg,
  fallback,
  candidate,
  brandMeta,
  source = 'deterministic_fallback',
  maxHashtags = 4,
  ctaStyle = 'brand_url',
}) {
  const brandDna = loadBrandCreativeDna(brandMeta?.id);
  const rawTitle = String(candidate?.title || '').trim();
  const titleAlts = [];
  const pushAlt = (list, text, altSource, reason, allowSameAsSelected = false) => {
    const clean = String(text || '').trim();
    if (!clean) return;
    if (!allowSameAsSelected && clean.toLowerCase() === String(pkg?.coverHeadline || '').trim().toLowerCase() && list === titleAlts) return;
    if (!list.some((x) => x.text.toLowerCase() === clean.toLowerCase())) {
      list.push({ text: clean, source: altSource, reason });
    }
  };
  if (rawTitle) pushAlt(titleAlts, rawTitle, 'library_raw_title', 'Original un-distilled title');
  if (fallback?.coverHeadline && fallback.coverHeadline !== pkg?.coverHeadline) {
    pushAlt(titleAlts, fallback.coverHeadline, 'deterministic_fallback', 'Rule-based headline candidate');
  }
  for (const h of (brandDna?.fallbackHooks || []).slice(0, 3)) {
    pushAlt(titleAlts, h, 'brand_dna_hook_bank', 'Curated brand hook alternative');
  }
  if (titleAlts.length === 0 && rawTitle) {
    pushAlt(titleAlts, rawTitle, 'library_raw_title', 'Original title retained verbatim', true);
  }

  const subAlts = [];
  if (fallback?.subheadline && fallback.subheadline !== pkg?.subheadline) {
    subAlts.push({ text: fallback.subheadline, source: 'deterministic_fallback', reason: 'Rule-based subheadline candidate' });
  }
  if (brandMeta?.tagline && brandMeta.tagline !== pkg?.subheadline) {
    subAlts.push({ text: brandMeta.tagline, source: 'brand_tagline', reason: 'Default brand tagline' });
  }

  const igCaption = String(pkg?.captions?.instagram || '');
  const selectedTags = Array.from(new Set(igCaption.match(/#[A-Za-z0-9_]+/g) || []));
  const selectedSet = new Set(selectedTags.map((t) => t.toLowerCase()));
  const droppedTags = [];
  for (const t of [...(brandMeta?.hashtags || []), ...(brandDna?.hashtags || [])]) {
    const cleanTag = String(t || '').trim();
    if (!cleanTag.startsWith('#')) continue;
    if (!selectedSet.has(cleanTag.toLowerCase()) && !droppedTags.some((d) => d.tag.toLowerCase() === cleanTag.toLowerCase())) {
      droppedTags.push({
        tag: cleanTag,
        reason: selectedTags.length >= maxHashtags ? `Trimmed by maxHashtags=${maxHashtags}` : 'Not selected by caption writer',
      });
    }
  }

  const voWords = String(pkg?.voiceoverScript || '').trim().split(/\s+/).filter(Boolean).length;
  const capWords = igCaption.trim().split(/\s+/).filter(Boolean).length;
  const headWords = String(pkg?.coverHeadline || '').trim().split(/\s+/).filter(Boolean).length;
  const subWords = String(pkg?.subheadline || '').trim().split(/\s+/).filter(Boolean).length;

  return {
    source,
    title: {
      selected: pkg?.coverHeadline || '',
      rawTitle,
      wordCount: headWords,
      charCount: String(pkg?.coverHeadline || '').length,
      hookStyle: pkg?.hookStyle || fallback?.hookStyle || 'pattern_interrupt',
      openingType: classifyHeadlineOpening(pkg?.coverHeadline),
      alternativesConsidered: titleAlts.slice(0, 5),
    },
    subtitle: {
      selected: pkg?.subheadline || '',
      wordCount: subWords,
      charCount: String(pkg?.subheadline || '').length,
      alternativesConsidered: subAlts.slice(0, 3),
    },
    text: {
      captionCharCount: igCaption.length,
      captionWordCount: capWords,
      hasBullets: /(^|\n)\s*[•\-*→✓✔]\s+/m.test(igCaption),
      hasQuestionCloser: /\?(\s*(#[A-Za-z0-9_]+\s*)*)?$/m.test(igCaption.trim()),
      hasSavePrompt: /\b(save|bookmark|share|send this|tag)\b/i.test(igCaption),
      voiceoverWordCount: voWords,
      ctaStyle,
      cmoAutoFixes: Array.isArray(pkg?.cmoAutoFixes) ? pkg.cmoAutoFixes : [],
    },
    hashtags: {
      selected: selectedTags,
      count: selectedTags.length,
      alternativesConsidered: droppedTags.slice(0, 6),
    },
    heroStat: pkg?.heroStat || null,
  };
}

/**
 * Generates an agency-grade CreativePackage (cover headline, complete subheadline,
 * hero stat, 3 carousel insight slides, voiceover script, and platform-native captions)
 * via Gemini 3.5 Flash Lite with guaranteed zero-truncation deterministic fallback.
 */
export async function directCreativePackage({
  candidate,
  brandMeta,
  brandProfile = null,
  creativeControls = null,
  optimizationPolicy = null,
  postFormat = null,
  archetypeId = null,
  avatarCast = null,
  runId = null,
  env = process.env,
  skipLlm = false,
} = {}) {
  const activeCast =
    avatarCast ||
    (isAvatarLedReelFormat(postFormat)
      ? castAvatarForFormat({ brandId: brandMeta?.id, postFormat })
      : null);
  const formatDirective = buildFormatCreativePromptDirective({
    postFormat,
    brandMeta,
    cast: activeCast,
  });
  const maxHashtags = Number.isFinite(Number(creativeControls?.maxHashtags))
    ? Math.max(0, Math.min(10, Math.round(Number(creativeControls.maxHashtags))))
    : 4;
  const emojiPolicy = String(creativeControls?.emojiPolicy || 'minimal').toLowerCase();
  const ctaStyle = String(creativeControls?.ctaStyle || 'brand_url').toLowerCase();
  const temperature = Number.isFinite(Number(creativeControls?.creativityTemperature))
    ? Math.max(0.1, Math.min(0.9, Number(creativeControls.creativityTemperature)))
    : 0.45;
  const aiDisabled = creativeControls?.aiCreativeDirector === false;

  const trimHashtags = (caption) => {
    if (!caption) return caption;
    let count = 0;
    return String(caption)
      .replace(/#[A-Za-z0-9_]+/g, (tag) => {
        count += 1;
        return count <= maxHashtags ? tag : '';
      })
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  };

  const applyCaptionPrefs = (pkg) => ({
    ...pkg,
    captions: {
      ...pkg.captions,
      instagram: trimHashtags(
        appendAutopilotCaptionDisclosure(
          stripLinksForPlatform(pkg.captions?.instagram, {
            platform: 'instagram',
            brandName: brandMeta?.name || 'SentAIent',
            brandId: brandMeta?.id || 'sentaient',
          }),
          { platform: 'instagram' }
        )
      ),
      linkedin: trimHashtags(
        appendAutopilotCaptionDisclosure(
          stripLinksForPlatform(pkg.captions?.linkedin, {
            platform: 'linkedin',
            brandName: brandMeta?.name || 'SentAIent',
            brandId: brandMeta?.id || 'sentaient',
          }),
          { platform: 'linkedin' }
        )
      ),
      facebook: trimHashtags(
        appendAutopilotCaptionDisclosure(
          stripLinksForPlatform(pkg.captions?.facebook, {
            platform: 'facebook',
            brandName: brandMeta?.name || 'SentAIent',
            brandId: brandMeta?.id || 'sentaient',
          }),
          { platform: 'facebook' }
        )
      ),
      x: trimHashtags(pkg.captions?.x),
    },
  });

  const fallback = applyCaptionPrefs(
    buildDeterministicCreativePackage({
      candidate,
      brandMeta,
      brandProfile,
      optimizationPolicy,
      postFormat,
      archetypeId,
      runId,
    })
  );
  const attachTrace = (pkg, srcLabel) => {
    let adjusted = {
      ...pkg,
      formatPlaybookId: postFormat || null,
      castMeta: activeCast
        ? {
            castType: activeCast.castType,
            primaryAvatarId: activeCast.primary?.id || null,
            primaryAvatarName: activeCast.primary?.shortName || activeCast.primary?.name || null,
            voiceName: activeCast.primary?.voiceName || null,
          }
        : null,
    };
    if (srcLabel === 'deterministic_fallback' && activeCast && isAvatarLedReelFormat(postFormat)) {
      const bName = brandMeta?.name || 'SentAIent';
      const speaker = activeCast.primary?.shortName || 'Our team';
      const domain = String(brandMeta?.webUrl || 'https://sentaient.com').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
      if (postFormat === 'ugc_avatar_reel') {
        adjusted.voiceoverScript = `I got tired of dealing with the same headache every week, so I tried ${bName} right in my browser. Zero download, instant results, and it saved me hours immediately. Check it out at ${domain}, because right now,`;
      } else if (postFormat === 'founder_dispatch_reel') {
        adjusted.voiceoverScript = `Founder update: most teams overcomplicate this, so we built ${bName} to run cleanly in one browser tab. We are shipping new upgrades weekly—what should we build next? Explore ${domain}, because right now,`;
      } else if (postFormat === 'bts_team_reel') {
        adjusted.voiceoverScript = `Behind the scenes with ${speaker}: when we engineered ${bName}, we cut out bloated steps so you get real results fast. Here is how it works live at ${domain}, because right now,`;
      } else if (postFormat === 'council_debate_reel') {
        adjusted.voiceoverScript = `Four perspectives on ${bName}: the Visionary sees speed, the Realist checks proof, the Contrarian challenges old habits, and the User Advocate demands simplicity. Which seat wins—1, 2, 3, or 4? See ${domain}, because right now,`;
      } else if (postFormat === 'dual_avatar_skit_reel') {
        const secondary = activeCast.secondary?.shortName || 'Jordan';
        adjusted.voiceoverScript = `${speaker} asked if ${bName} actually works without downloading anything. ${secondary} opened it straight in a phone browser and proved it in ten seconds. Try it yourself at ${domain}, because right now,`;
      }
    }
    return {
      ...adjusted,
      productionTrace: buildProductionTrace({
        pkg: adjusted,
        fallback,
        candidate,
        brandMeta,
        source: srcLabel,
        maxHashtags,
        ctaStyle,
      }),
    };
  };
  const apiKey = String(env.GEMINI_API_KEY || env.GOOGLE_AI_API_KEY || '').trim();
  if (skipLlm || aiDisabled || !apiKey) {
    return attachTrace(fallback, 'deterministic_fallback');
  }

  const brandDna = loadBrandCreativeDna(brandMeta?.id);
  const bannedCliches = (brandDna?.bannedCopyCliches || []).slice(0, 10).join(', ');
  const ctaOptions = (brandDna?.ctaVerbs || ['EXPLORE LIVE']).join(' / ');
  const liPromptStyles = [
    'STORY-LED: Open with a vivid relatable moment or tension, NO "Old way / New way" template.',
    'BULLET BREAKDOWN: Open with a crisp 1-line hook, then 3 punchy bullet points detailing concrete features and benefits, NO "Old way / New way" labels.',
    'CONTRARIAN TAKE: Challenge a common industry assumption in 1 sharp sentence, back it up with practical proof, end with a question.',
    'BEFORE/AFTER CONTRAST: Concise before-vs-after transformation with a clear closing takeaway.',
  ];
  const liStyleSeed = [...`${brandMeta?.id || 'sentaient'}:${candidate?.title || ''}`].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const chosenLiPromptStyle = liPromptStyles[liStyleSeed % liPromptStyles.length];
  const liveDirectives = Array.isArray(optimizationPolicy?.autoPromptDirectives) && optimizationPolicy.autoPromptDirectives.length > 0
    ? optimizationPolicy.autoPromptDirectives.slice(0, 5).map((d) => `- ${d}`).join('\n')
    : '- Prioritize concrete outcomes, crisp pattern-interrupt hooks, and clear save/share/click incentives.';
  const hookGuide = {
    pattern_interrupt: 'Open with a sharp scroll-stopping pattern interrupt naming a vivid tension in under 8 words.',
    costly_mistake: 'Lead with the expensive mistake readers make right now and how this app fixes it immediately.',
    contrarian_truth: 'Challenge a tired industry belief with crisp proof in the very first line.',
    before_after_proof: 'Lead with a stark Old Way vs With [Brand] transformation readers instantly grasp.',
    curiosity_gap: 'Open a genuine curiosity gap around a specific result without clickbait dishonesty.',
    rapid_playbook: 'Frame the post as a tight save-worthy playbook users bookmark and share with teammates.',
  }[fallback.hookStyle] || 'Lead with a punchy, plain-English hook backed by a concrete benefit.';
  const prompt = `You are a Principal Creative Director & Direct-Response Copy Chief (Ogilvy, Schwartz, Hormozi, Red Bull Media House, Stripe Press).
Distill the raw content below into a scroll-stopping, conversion-focused social campaign package for "${brandMeta?.name || 'SentAIent'}" (${brandDna?.category || brandMeta?.category || 'AI web app'}).

BRAND CREATIVE DNA:
- Category: ${brandDna?.category || brandMeta?.category || 'AI web app'}
- Visual Direction: ${brandDna?.visualDirection || 'High-contrast modern editorial'}
- Voice Rules: ${brandDna?.voiceRules || 'Sharp, concrete, zero fluff'}
- Preferred CTA Verbs: ${ctaOptions}
- Banned Clichés / Off-Brand Terms: ${bannedCliches}

DIRECT-RESPONSE HOOK FRAMEWORK (${fallback.hookStyle}):
- ${hookGuide}

FORMAT & AVATAR CASTING DIRECTIVE:
- ${formatDirective}

LIVE AUTONOMOUS PERFORMANCE LEARNINGS (APPLY THESE STRICTLY):
${liveDirectives}

RAW TITLE: ${candidate?.title || ''}
RAW CONTENT: ${String(candidate?.bodyText || '').slice(0, 1400)}
BRAND URL: ${brandMeta?.webUrl || 'https://sentaient.com'}
COPY CONTROLS: maxHashtags=${maxHashtags} | emojiPolicy=${emojiPolicy} | ctaStyle=${ctaStyle}

STRICT NON-NEGOTIABLE CHIEF MARKETING OFFICER (CMO) RULES:
- WRITE FOR A CASUAL SOCIAL MEDIA SCROLLER, NOT AN ENGINEER OR PhD! Every word must make instant sense in 2 seconds.
- NEVER use cryptic acronyms or technical jargon in coverHeadline, heroStat, subheadline, or featureBenefits: BANNED examples include "0ms", "Oms", "0.4ms", "OMS", "telemetry", "triangulate", "high consequence lines", "technical alpine terrain", "sub-second anomaly", "cognitive bandwidth", "term structure", "asymmetric liability".
- ZERO ellipsis ("..." or "…") anywhere.
- COMPLETE THOUGHT MANDATE: Every headline, subheadline, benefit bullet, slide field, voiceover sentence, and caption sentence MUST be a 100% grammatically complete thought. NEVER stop mid-phrase or end on a dangling adjective, modifier, verb, or preposition (FORBIDDEN example: "Endless swiping never replaced real-world human").
- ZERO unverified promo claims ("free signup", "sign up free", "free trial", "$0", "guaranteed").
- "coverHeadline": 3 to 6 punchy, plain-English words backed by a clear benefit or stake, MAX 40 characters, NO period at the end.
- "accentPhrase": 1 or 2 exact consecutive words copied verbatim from coverHeadline for typographic accent.
- "eyebrow": 2 uppercase words MAX (e.g. "SAFETY ALERTS", "SNOWBOARD GAME").
- "subheadline": 1 crisp COMPLETE plain-English sentence explaining what the user gets, MAX 78 characters, ending in "." or "!".
- "heroStat": short HUMAN-READABLE badge (value like "24/7 LIVE", "416FT", "10,000+", "3D LIVE", "10× FASTER" — NEVER "0ms", "Oms", "N×N", or unexplained abbreviations) + plain-English label (<= 22 uppercase chars).
- "featureBenefits": EXACTLY 3 concrete, plain-English Feature -> User Benefit bullets (each 20 to 62 chars, zero jargon, zero trailing period) that directly prove the hook on the graphic itself!
- "slides": EXACTLY 3 objects for carousel slides 2, 3, and 4:
  - Slide 0: { kicker: "WHAT YOU GET", headline (<=32 chars, no period), body (1-2 complete plain-English sentences, <=130 chars) }
  - Slide 1: { kicker: "OLD VS NEW", headline (<=32 chars, no period), oldWay (<=58 chars complete sentence), newWay (<=58 chars complete sentence), body (<=88 chars complete sentence) }
  - Slide 2: { kicker: "WHY IT WINS", headline (<=32 chars, no period), body (<=125 chars complete sentence), takeaway (<=70 chars crisp closer) }
- "voiceoverScript": 30 to 46 spoken words for a SEAMLESS-LOOP 3-beat Reel (12-16s): Beat 1 = sharp costly mistake or counterintuitive hook that stands cleanly alone on Watch #1; Beat 2 = 2-3 concrete, specific, save-worthy facts/clauses/steps/numbers; Beat 3 = how ${brandMeta?.name || 'SentAIent'} solves it + CTA "Explore ${brandMeta?.name || 'SentAIent'} at ${(brandMeta?.webUrl || 'https://sentaient.com').replace(/^https?:\/\//, '').replace(/\/+$/, '')}" ending with a natural continuation bridge (e.g. ", because right now," or ", so starting today," or ", so ask yourself," or ", and remember,") so when the Reel replays, the ending flows grammatically and rhythmically straight back into Beat 1! NEVER mention, teach, or spell out how to pronounce "SentAIent" or any brand name!
- "captions": { "instagram": ZERO URLs allowed in the body — lead with concrete teachable value in line 1 (NEVER "Spotlight from..."), use clean spacing + 3 crisp bullet takeaways, include a save prompt, and end with Comment "${getBrandCommentKeyword(brandMeta?.id)}" for the direct link (or link in bio) + up to ${maxHashtags} hashtags; "linkedin": write in THIS EXACT narrative style (${chosenLiPromptStyle}), ZERO URLs in the main body (the tracked link goes in the first comment automatically), end with a sharp discussion question + "Link in the comments below." + up to ${maxHashtags} hashtags }.
- ZERO AI-SLOP CLICHÉS: NEVER use "dusty textbook exercise", "before the ink dries", "pivot from reactive", "shatters your bottom line", "game-changer", "unlock your potential", "seamless experience", "in today's fast-paced world", or "would you run this workflow". Every sentence must deliver concrete, teachable value viewers hit Save for.
- NEVER explain, joke about, or educate viewers on how to pronounce "SentAIent".
- NEVER use robotic template openers like "The costly mistake holding teams back: ignoring ...", "STOP scrolling if you care about ...", or "3-second playbook for ...".
- AI-CONTENT COMPLIANCE: NEVER claim AI-assisted content is "100% human-made", "no AI used", a "real customer photo", "unedited live news footage", or certified legal/medical/financial advice / guaranteed returns.

Return ONLY valid JSON matching this schema:
{"eyebrow":"","coverHeadline":"","accentPhrase":"","subheadline":"","heroStat":{"value":"","label":""},"featureBenefits":["","",""],"slides":[{"kicker":"","headline":"","body":""},{"kicker":"","headline":"","oldWay":"","newWay":"","body":""},{"kicker":"","headline":"","body":"","takeaway":""}],"voiceoverScript":"","captions":{"instagram":"","linkedin":""}}`;

  const callCreativeModel = async (model, userPrompt) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('creative_director_timeout'), 24000);
    try {
      const genConfig = {
        responseMimeType: 'application/json',
        temperature,
        ...(!/lite/i.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      };
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: userPrompt }] }],
            generationConfig: genConfig,
          }),
        }
      );
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) return null;
      return JSON.parse(rawText);
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  for (const model of GEMINI_CREATIVE_MODELS) {
    const parsed = await callCreativeModel(model, prompt);
    if (!parsed) continue;
    let bestMerged = applyCaptionPrefs(validateAndMergeLlmPackage(parsed, fallback, brandMeta));
    let valueCheck = scoreContentValueDensity({ creative: bestMerged, brandMeta });

    // 2-Pass Senior Editor Escalation: rewrite once if value density < 75 or AI-slop detected
    if (!valueCheck.passed) {
      const rewritePrompt = `${prompt}\n\nSENIOR EDITOR REJECTION — FIX EVERY ISSUE BELOW AND REWRITE WITH CONCRETE, SAVE-WORTHY SPECIFICS:\n- ${valueCheck.issues.join('\n- ')}\nPREVIOUS DRAFT:\n${JSON.stringify(parsed)}`;
      const rewritten = await callCreativeModel(model, rewritePrompt);
      if (rewritten) {
        const candidateMerged = applyCaptionPrefs(validateAndMergeLlmPackage(rewritten, fallback, brandMeta));
        const candidateCheck = scoreContentValueDensity({ creative: candidateMerged, brandMeta });
        if (candidateCheck.score > valueCheck.score) {
          bestMerged = candidateMerged;
          valueCheck = candidateCheck;
        }
      }
    }

    return attachTrace({ ...bestMerged, valueDensity: valueCheck }, bestMerged.source || model);
  }

  return attachTrace(fallback, 'deterministic_fallback');
}
