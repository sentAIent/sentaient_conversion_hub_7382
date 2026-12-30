/**
 * Platform-Native Social Growth & Anti-Penalty Rules Engine for SentAIent AutoPilot.
 *
 * Single source of truth enforcing non-negotiable organic distribution rules:
 *  1. Zero raw outbound URLs inside Instagram, Facebook, or LinkedIn post bodies.
 *  2. External UTM links posted automatically as the FIRST COMMENT on Facebook & LinkedIn.
 *  3. Instagram uses comment-keyword trigger + link-in-bio CTAs (no dead URLs).
 *  4. Zero broken template hook splices (e.g. "ignoring <full clause>").
 *  5. Zero simultaneous Feed Image + Reel self-cannibalization on the same IG account.
 *  6. Differentiated hub vs. app-specific Instagram captions + staggered multi-account posting.
 *  7. Discovery-first format weighting (Reels & Carousels prioritized over static single images).
 */

export const PLATFORM_GROWTH_RULES = [
  {
    id: 'no_links_in_ig_body',
    platforms: ['instagram'],
    severity: 'block',
    description: 'Never place raw https:// URLs in Instagram captions; use a 1-word comment keyword trigger + link-in-bio CTA.',
  },
  {
    id: 'links_in_first_comment_fb_li',
    platforms: ['facebook', 'linkedin'],
    severity: 'block',
    description: 'Strip outbound URLs from Facebook and LinkedIn main post bodies and auto-post the tracked UTM link as the first comment.',
  },
  {
    id: 'no_broken_template_openers',
    platforms: ['instagram', 'facebook', 'linkedin', 'x', 'telegram'],
    severity: 'block',
    description: 'Block ungrammatical template concatenations such as "The costly mistake holding teams back: ignoring <clause>".',
  },
  {
    id: 'no_feed_reel_cannibalization',
    platforms: ['instagram'],
    severity: 'block',
    description: 'Never publish both a single Feed Image and a Reel of the same asset simultaneously on the same Instagram account.',
  },
  {
    id: 'differentiated_ig_crosspost',
    platforms: ['instagram'],
    severity: 'warn',
    description: 'Differentiate hub (@sentaient.ai / @sentaient.sai) captions from app-specific account captions and stagger multi-account sends.',
  },
  {
    id: 'reel_share_to_feed_when_solo',
    platforms: ['instagram'],
    severity: 'warn',
    description: 'When Reel owns the IG slot without a separate Feed Post, set share_to_feed=true so it enters both Feed and Reels discovery.',
  },
  {
    id: 'discovery_format_priority',
    platforms: ['instagram', 'facebook'],
    severity: 'warn',
    description: 'Prioritize native Reels and multi-slide Carousels over static single images for cold-start organic discovery.',
  },
  {
    id: 'trial_reels_gated_by_scale',
    platforms: ['instagram'],
    severity: 'warn',
    description: 'Keep Trial Reels disabled until accounts have sufficient audience scale; publish standard Reels to Feed + Reels tab.',
  },
  {
    id: 'personal_vs_org_linkedin_voice',
    platforms: ['linkedin'],
    severity: 'warn',
    description: 'Company Page and Personal Profile LinkedIn posts must use distinct narrative leads and comment-hosted links.',
  },
  {
    id: 'live_linkedin_org_metrics',
    platforms: ['linkedin'],
    severity: 'warn',
    description: 'Poll LinkedIn organizationalEntityShareStatistics and follower count so analytics never falsely display 0.',
  },
  {
    id: 'ai_provenance_xmp_metadata',
    platforms: ['instagram', 'facebook', 'linkedin', 'tiktok', 'youtube', 'x', 'telegram'],
    severity: 'block',
    description: 'Embed IPTC XMP DigitalSourceType (compositeWithTrainedAlgorithmicMedia) and CreatorTool/EXIF/MP4 metadata in all rendered images and videos.',
  },
  {
    id: 'ai_platform_disclosure_flags',
    platforms: ['youtube', 'tiktok'],
    severity: 'block',
    description: 'Set official API AI/synthetic media disclosure flags (YouTube status.containsSyntheticMedia=true, TikTok post_info.is_aigc=true).',
  },
  {
    id: 'ai_visible_autopilot_credit',
    platforms: ['instagram', 'facebook', 'linkedin', 'tiktok', 'youtube', 'x', 'telegram'],
    severity: 'warn',
    description: 'Render a subtle peripheral "PRODUCED BY AUTOPILOT • AI" colophon with small AutoPilot icon far from the featured brand logo and main content, plus "Produced by AutoPilot AI." in IG/FB/LI captions.',
  },
  {
    id: 'ai_non_deception_and_disclaimers',
    platforms: ['instagram', 'facebook', 'linkedin', 'tiktok', 'youtube', 'x', 'telegram'],
    severity: 'block',
    description: 'Block deceptive synthetic claims (e.g. "real customer photo", "100% human-made", "unedited live footage", "guaranteed returns", fake professional credentials).',
  },
];

export const AI_PROVENANCE_DIGITAL_SOURCE_TYPE =
  'http://cv.iptc.org/newscodes/digitalsourcetype/compositeWithTrainedAlgorithmicMedia';

export const AI_DECEPTIVE_CLAIM_PATTERNS = [
  { key: 'fake_human_made', regex: /\b100%\s*human[\s-]made\b/i, reason: 'Deceptive origin claim contradicting AI-assisted production.' },
  { key: 'fake_no_ai', regex: /\bno\s+ai\s+used\b/i, reason: 'Deceptive origin claim contradicting AI-assisted production.' },
  { key: 'fake_customer_photo', regex: /\breal\s+customer\s+photo\b/i, reason: 'Synthetic visual must never be presented as a real customer photo.' },
  { key: 'fake_unedited_footage', regex: /\bunedited\s+live\s+footage\b/i, reason: 'AI-assisted media must never be misrepresented as unedited live footage.' },
  { key: 'fake_breaking_news_footage', regex: /\breal\s+breaking\s+news\s+footage\b/i, reason: 'AI-assisted media must never be misrepresented as real breaking news footage.' },
  { key: 'fake_attorney_claim', regex: /\bverified\s+licensed\s+attorney\b/i, reason: 'AI tool must never impersonate a verified licensed attorney.' },
  { key: 'fake_doctor_claim', regex: /\bboard[\s-]certified\s+doctor\b/i, reason: 'AI tool must never impersonate a board-certified doctor.' },
  { key: 'guaranteed_returns', regex: /\bguaranteed\s+returns?\b/i, reason: 'Deceptive/non-compliant financial return guarantee.' },
  { key: 'guaranteed_profits', regex: /\bguaranteed\s+profits?\b/i, reason: 'Deceptive/non-compliant financial profit guarantee.' },
];

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildAiProvenanceXmp({
  brandName = 'SentAIent',
  creatorTool = 'SentAIent AutoPilot AI',
} = {}) {
  const safeBrand = escapeXml(brandName || 'SentAIent');
  const safeTool = escapeXml(creatorTool || 'SentAIent AutoPilot AI');
  return [
    '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>',
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">',
    '  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    '    <rdf:Description rdf:about=""',
    '      xmlns:xmp="http://ns.adobe.com/xap/1.0/"',
    '      xmlns:dc="http://purl.org/dc/elements/1.1/"',
    '      xmlns:iptcExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"',
    `      xmp:CreatorTool="${safeTool}"`,
    `      iptcExt:DigitalSourceType="${AI_PROVENANCE_DIGITAL_SOURCE_TYPE}">`,
    '      <dc:creator><rdf:Seq><rdf:li>SentAIent AutoPilot</rdf:li></rdf:Seq></dc:creator>',
    `      <dc:description><rdf:Alt><rdf:li xml:lang="x-default">AI-assisted creative for ${safeBrand} produced by ${safeTool}.</rdf:li></rdf:Alt></dc:description>`,
    '    </rdf:Description>',
    '  </rdf:RDF>',
    '</x:xmpmeta>',
    '<?xpacket end="w"?>',
  ].join('\n');
}

export function appendAutopilotCaptionDisclosure(text = '', { platform = 'instagram' } = {}) {
  const plat = String(platform || '').trim().toLowerCase();
  const raw = String(text || '').trim();
  if (!raw || !['instagram', 'facebook', 'linkedin'].includes(plat)) return raw;
  if (/\b(?:produced\s+by|by)\s+autopilot\b/i.test(raw)) return raw;

  const disclosureLine = 'Produced by AutoPilot AI.';
  const lines = raw.split(/\r?\n/);
  const tagIdx = lines.findIndex((l, i) => i >= Math.max(0, lines.length - 3) && HASHTAG_ONLY_LINE_RE.test(l.trim()));
  if (tagIdx !== -1) {
    const before = lines.slice(0, tagIdx).join('\n').trim();
    const after = lines.slice(tagIdx).join('\n').trim();
    return [before, disclosureLine, after].filter(Boolean).join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  return `${raw}\n\n${disclosureLine}`;
}

export const BRAND_COMMENT_KEYWORDS = {
  legaleagle: 'LEGAL',
  mindwave: 'CALM',
  icebreaker: 'MEET',
  maya: 'MAYA',
  autopilot: 'PILOT',
  sphinx: 'ALERT',
  interstellar: 'FLEET',
  sentaient: 'AI',
  elevate: 'DROP',
  lightspeed: 'SHIELD',
  fantasyquant: 'EDGE',
  contangoquant: 'CURVE',
  liquid: 'FLOW',
  matrix: 'BUILD',
  pyramid: 'LAUNCH',
};

export const BROKEN_TEMPLATE_PATTERNS = [
  {
    key: 'costly_mistake_ignoring_clause',
    regex: /the costly mistake holding teams back:\s*ignoring\b/i,
    reason: 'Broken template splice gluing "ignoring" directly onto a headline.',
  },
  {
    key: 'stop_scrolling_if_care_about',
    regex: /stop scrolling if you care about\b/i,
    reason: 'Generic robotic template opener that reads like automated spam.',
  },
  {
    key: 'three_second_playbook_for',
    regex: /3-second playbook for\b/i,
    reason: 'Template opener that often produces ungrammatical concatenations.',
  },
  {
    key: 'ignoring_verb_clause',
    regex: /\bignoring\s+(?:[a-z0-9'-]+\s+){2,}(?:push|pulls|drains|breaks|kills|hurts|slows|stops|makes|builds|keeps|turns|means|replaces)\b/i,
    reason: 'Ungrammatical "ignoring <full verb clause>" splice.',
  },
];

const URL_RE = /https?:\/\/[^\s<>()]+/gi;
const URL_INTRO_LINE_RE =
  /^\s*(?:[→\-*•]\s*)?(?:try|explore|take a look|check out|open|launch|see|visit|start|learn more|link|read more|get access|sign up|watch|discover)\b[^\n]*https?:\/\//i;
const BARE_URL_LINE_RE = /^\s*https?:\/\/\S+\s*$/i;
const HASHTAG_ONLY_LINE_RE = /^\s*(?:#[A-Za-z0-9_]+\s*)+$/;
const HUB_ACCOUNT_IDS = new Set(['17841467094169108', '17841466889608731']);

export function getBrandCommentKeyword(brandId = 'sentaient') {
  const key = String(brandId || 'sentaient').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return BRAND_COMMENT_KEYWORDS[key] || 'LINK';
}

export function buildFirstCommentText({
  brandName = 'SentAIent',
  trackingUrl = '',
  platform = 'linkedin',
} = {}) {
  const cleanUrl = String(trackingUrl || '').trim();
  const cleanName = String(brandName || 'SentAIent').trim();
  if (!cleanUrl) return '';
  if (String(platform || '').toLowerCase() === 'facebook') {
    return `Explore ${cleanName} live in your browser (no download required): ${cleanUrl}`;
  }
  return `Try ${cleanName} live in your browser (no download required): ${cleanUrl}`;
}

export function stripBrokenTemplateLines(text = '') {
  const raw = String(text || '');
  if (!raw) return '';
  const lines = raw.split(/\r?\n/);
  const cleaned = [];
  for (const line of lines) {
    if (BROKEN_TEMPLATE_PATTERNS.some((p) => p.regex.test(line))) {
      continue;
    }
    cleaned.push(line);
  }
  return cleaned.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function formatCleanDisplayDomain({ brandId = 'sentaient', primaryWebUrl = '' } = {}) {
  const raw = String(primaryWebUrl || '').trim();
  if (raw) {
    const cleaned = raw
      .replace(/^https?:\/\//i, '')
      .replace(/^www\./i, '')
      .split(/[?#]/)[0]
      .replace(/\/+$/, '');
    if (cleaned) return cleaned;
  }
  const key = String(brandId || 'sentaient').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return !key || key === 'sentaient' ? 'sentaient.com' : `sentaient.com/${key}`;
}

export function buildLinkedinPlainDomainCta({
  brandName = 'SentAIent',
  brandId = 'sentaient',
  primaryWebUrl = '',
} = {}) {
  const cleanName = String(brandName || 'SentAIent').trim();
  const cleanDomain = formatCleanDisplayDomain({ brandId, primaryWebUrl });
  return `Explore ${cleanName} live in your browser: ${cleanDomain}`;
}

const LINKEDIN_COMMENT_PROMISE_LINE_RE = /^\s*link in the (?:first )?comments?(?: below)?\.?\s*$/i;
const LINKEDIN_COMMENT_PROMISE_INLINE_RE = /\blink in the (?:first )?comments?(?: below)?\.?/gi;

export function replaceLinkedinCommentPromiseWithDomain(
  commentary = '',
  { brandName = 'SentAIent', brandId = 'sentaient', primaryWebUrl = '' } = {}
) {
  const raw = String(commentary || '').trim();
  const cta = buildLinkedinPlainDomainCta({ brandName, brandId, primaryWebUrl });
  const cleanDomain = formatCleanDisplayDomain({ brandId, primaryWebUrl });
  if (!raw) return cta;

  let replaced = false;
  const lines = raw.split(/\r?\n/);
  const updatedLines = [];
  for (const line of lines) {
    if (LINKEDIN_COMMENT_PROMISE_LINE_RE.test(line)) {
      updatedLines.push(cta);
      replaced = true;
    } else if (LINKEDIN_COMMENT_PROMISE_INLINE_RE.test(line)) {
      LINKEDIN_COMMENT_PROMISE_INLINE_RE.lastIndex = 0;
      const next = line.replace(LINKEDIN_COMMENT_PROMISE_INLINE_RE, cta).replace(/[ \t]{2,}/g, ' ').trim();
      updatedLines.push(next);
      replaced = true;
    } else {
      LINKEDIN_COMMENT_PROMISE_INLINE_RE.lastIndex = 0;
      updatedLines.push(line);
    }
  }

  if (replaced) {
    return updatedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  if (raw.toLowerCase().includes(cleanDomain.toLowerCase())) {
    return raw;
  }

  const tagIdx = updatedLines.findIndex(
    (l, i) => i >= Math.max(0, updatedLines.length - 3) && HASHTAG_ONLY_LINE_RE.test(l.trim())
  );
  if (tagIdx !== -1) {
    const before = updatedLines.slice(0, tagIdx).join('\n').trim();
    const after = updatedLines.slice(tagIdx).join('\n').trim();
    return [before, cta, after].filter(Boolean).join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  return `${raw}\n\n${cta}`.replace(/\n{3,}/g, '\n\n').trim();
}

export function stripLinksForPlatform(
  text = '',
  {
    platform = 'instagram',
    brandName = 'SentAIent',
    brandId = 'sentaient',
    allowFirstComment = true,
    primaryWebUrl = '',
  } = {}
) {
  const plat = String(platform || '').trim().toLowerCase();
  const raw = String(text || '');
  if (!raw) return '';
  if (!['instagram', 'facebook', 'linkedin'].includes(plat)) {
    return raw;
  }

  const lines = raw.split(/\r?\n/);
  const bodyLines = [];
  const hashtagLines = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (bodyLines.length > 0 && bodyLines[bodyLines.length - 1] !== '') {
        bodyLines.push('');
      }
      continue;
    }
    if (HASHTAG_ONLY_LINE_RE.test(trimmed)) {
      hashtagLines.push(trimmed);
      continue;
    }
    if (BARE_URL_LINE_RE.test(trimmed) || URL_INTRO_LINE_RE.test(trimmed)) {
      continue;
    }
    if (plat === 'linkedin' && allowFirstComment === false && LINKEDIN_COMMENT_PROMISE_LINE_RE.test(trimmed)) {
      continue;
    }
    if (URL_RE.test(trimmed)) {
      URL_RE.lastIndex = 0;
      const withoutUrl = trimmed
        .replace(URL_RE, '')
        .replace(/\s*(?:at|via|here|live at|live on|explore at|try at)\s*:?\s*$/i, '')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
      if (withoutUrl && withoutUrl.length >= 12) {
        bodyLines.push(withoutUrl);
      }
      continue;
    }
    URL_RE.lastIndex = 0;
    if (plat === 'linkedin' && allowFirstComment === false && LINKEDIN_COMMENT_PROMISE_INLINE_RE.test(line)) {
      LINKEDIN_COMMENT_PROMISE_INLINE_RE.lastIndex = 0;
      const cleaned = line.replace(LINKEDIN_COMMENT_PROMISE_INLINE_RE, '').replace(/[ \t]{2,}/g, ' ').trim();
      if (cleaned) bodyLines.push(cleaned);
      continue;
    }
    LINKEDIN_COMMENT_PROMISE_INLINE_RE.lastIndex = 0;
    bodyLines.push(line);
  }

  while (bodyLines.length > 0 && bodyLines[bodyLines.length - 1] === '') {
    bodyLines.pop();
  }
  while (bodyLines.length > 0 && bodyLines[0] === '') {
    bodyLines.shift();
  }

  const bodyText = bodyLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const lower = bodyText.toLowerCase();

  let ctaLine = '';
  if (plat === 'instagram') {
    const hasNativeIgCta = /\bcomment\s+["'“”]?[a-z0-9]{2,14}["'“”]?\b|\blink in bio\b/i.test(lower);
    if (!hasNativeIgCta) {
      const kw = getBrandCommentKeyword(brandId);
      ctaLine = `Comment "${kw}" and we'll send the direct link — or tap the link in bio.`;
    }
  } else if (plat === 'facebook') {
    if (!/\bfirst comment\b|\bcomment below\b|\bin the comments\b/i.test(lower)) {
      ctaLine = 'Link in the first comment.';
    }
  } else if (plat === 'linkedin') {
    if (allowFirstComment === false) {
      const cleanDomain = formatCleanDisplayDomain({ brandId, primaryWebUrl });
      if (!lower.includes(cleanDomain.toLowerCase())) {
        ctaLine = buildLinkedinPlainDomainCta({ brandName, brandId, primaryWebUrl });
      }
    } else if (!/\bin the comments\b|\bfirst comment\b|\bcomment below\b/i.test(lower)) {
      ctaLine = 'Link in the comments below.';
    }
  }

  const parts = [];
  if (bodyText) parts.push(bodyText);
  if (ctaLine) parts.push(ctaLine);
  if (hashtagLines.length > 0) parts.push(hashtagLines.join(' '));
  return parts.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function buildDifferentiatedInstagramCaption({
  baseCaption = '',
  brand = {},
  accountId = '',
  accountIndex = 0,
  isHub = false,
  hubHandle = '',
} = {}) {
  const brandName = String(brand?.name || 'SentAIent').trim();
  const brandId = String(brand?.id || 'sentaient').trim().toLowerCase();
  const kw = getBrandCommentKeyword(brandId);
  const clean = stripLinksForPlatform(stripBrokenTemplateLines(baseCaption), {
    platform: 'instagram',
    brandName,
    brandId,
  });

  const effectiveHub = isHub || HUB_ACCOUNT_IDS.has(String(accountId || '').trim());
  if (!effectiveHub && accountIndex <= 0) {
    return clean.slice(0, 2200);
  }

  const lines = clean.split(/\r?\n/);
  const hashtagLines = [];
  const bodyBlocks = [];
  for (const line of lines) {
    const t = line.trim();
    if (HASHTAG_ONLY_LINE_RE.test(t)) {
      hashtagLines.push(t);
    } else {
      bodyBlocks.push(line);
    }
  }
  const coreText = bodyBlocks.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const coreLines = coreText.split(/\n+/).map((l) => l.trim()).filter(Boolean);

  // Swap opening line and closing CTA so hubs & secondary accounts never publish verbatim duplicates
  const filteredCore = coreLines.filter(
    (l) => !/^comment\s+["'“”]?[a-z0-9]+/i.test(l) && !/tap the link in bio/i.test(l)
  );
  const existingTags = hashtagLines
    .join(' ')
    .split(/\s+/)
    .filter((t) => /^#[A-Za-z0-9_]+$/.test(t));

  if (effectiveHub) {
    const label = hubHandle || (String(accountId) === '17841467094169108' ? '@sentaient.ai' : '@sentaient.sai');
    const substantiveLines = filteredCore.length > 0 ? filteredCore : coreLines;
    const hookLine = substantiveLines[0] || '';
    const bodyRest = substantiveLines.slice(1, 7).join('\n\n');
    const hubCta = `Inside the ${label} ecosystem — save this breakdown and comment "${kw}" for the direct link to ${brandName}.`;
    const rotatedTags = Array.from(new Set(['#SentAIent', '#AIApps', ...existingTags.slice(0, 2)])).slice(0, 4);
    const out = [hookLine, bodyRest, hubCta, rotatedTags.join(' ')].filter(Boolean).join('\n\n');
    return out.replace(URL_RE, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2200);
  }

  // Secondary app account variation — preserve value-first hook and full body
  const substantiveLines = filteredCore.length > 0 ? filteredCore : coreLines;
  const hookLine = substantiveLines[0] || '';
  const bodyRest = substantiveLines.slice(1, 7).join('\n\n');
  const altCta = `Bookmark this ${brandName} playbook and comment "${kw}" for the direct link.`;
  const rotatedTags = Array.from(new Set([...existingTags.slice(1), '#SentAIent'])).slice(0, 4);
  const out = [hookLine, bodyRest, altCta, rotatedTags.join(' ')].filter(Boolean).join('\n\n');
  return out.replace(URL_RE, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2200);
}

export function resolveNonCannibalizingIgPlacements({
  requestedPlacements = [],
  formatId = '',
  hasCarousel = false,
  hasVideo = false,
  allowSimultaneousPostAndReel = false,
} = {}) {
  const ordered = ['post', 'reel', 'story'].filter((p) =>
    (Array.isArray(requestedPlacements) ? requestedPlacements : [])
      .map((x) => String(x || '').trim().toLowerCase())
      .includes(p)
  );
  if (allowSimultaneousPostAndReel || ordered.length <= 1) {
    return ordered;
  }

  const isCarouselPost = Boolean(hasCarousel || String(formatId || '').toLowerCase() === 'editorial_carousel');
  if (isCarouselPost) {
    return ordered.filter((p) => p !== 'reel');
  }
  if (ordered.includes('reel') && hasVideo) {
    return ordered.filter((p) => p !== 'post');
  }
  return ordered;
}

/**
 * Splits Instagram placements across multiple linked Business Manager accounts so
 * ZERO byte-identical media assets are uploaded simultaneously across accounts.
 * - Account 0 (primary hub/account): gets primary non-cannibalizing placements (e.g. ['reel', 'story'] or ['post', 'story'])
 * - Account 1 (secondary): gets strictly DIFFERENT media type (e.g. ['post'] 4:5 cover/carousel if primary got Reel, or ['reel'] if primary got Carousel)
 * - Account 2+: gets unused 'story' only, or skipped
 */
export function resolveMultiAccountIgPlacements({
  accountIds = [],
  requestedPlacements = [],
  formatId = '',
  hasCarousel = false,
  hasCard = false,
  hasVideo = false,
  hasStory = false,
  allowSimultaneousPostAndReel = false,
  allowIdenticalPixelCrosspost = false,
} = {}) {
  const ids = Array.isArray(accountIds) ? accountIds.filter(Boolean) : [];
  const plan = {};
  if (ids.length === 0) return plan;

  if (ids.length === 1 || allowIdenticalPixelCrosspost) {
    const per = resolveNonCannibalizingIgPlacements({
      requestedPlacements,
      formatId,
      hasCarousel,
      hasVideo,
      allowSimultaneousPostAndReel,
    });
    for (const id of ids) plan[id] = [...per];
    return plan;
  }

  const ordered = ['post', 'reel', 'story'].filter((p) =>
    (Array.isArray(requestedPlacements) ? requestedPlacements : [])
      .map((x) => String(x || '').trim().toLowerCase())
      .includes(p)
  );
  const wantPost = ordered.includes('post') && (hasCard || hasCarousel);
  const wantReel = ordered.includes('reel') && hasVideo;
  const wantStory = ordered.includes('story') && (hasStory || hasCard);

  const primary = resolveNonCannibalizingIgPlacements({
    requestedPlacements: ordered,
    formatId,
    hasCarousel,
    hasVideo,
    allowSimultaneousPostAndReel,
  });
  const used = new Set(primary);
  plan[ids[0]] = primary;

  if (ids[1]) {
    const secondary = [];
    if (primary.includes('reel') && wantPost && !used.has('post')) {
      secondary.push('post');
      used.add('post');
    } else if (primary.includes('post') && wantReel && !used.has('reel')) {
      secondary.push('reel');
      used.add('reel');
    } else if (wantStory && !used.has('story')) {
      secondary.push('story');
      used.add('story');
    } else if (wantStory && primary.includes('story') && primary.length >= 2) {
      // Move Story from primary to secondary so both accounts get distinct media
      plan[ids[0]] = primary.filter((p) => p !== 'story');
      secondary.push('story');
    }
    plan[ids[1]] = secondary;
  }

  for (let i = 2; i < ids.length; i += 1) {
    if (wantStory && !used.has('story')) {
      plan[ids[i]] = ['story'];
      used.add('story');
    } else {
      plan[ids[i]] = [];
    }
  }

  return plan;
}

function findConsecutiveDuplicateSentences(text = '') {
  const sentences = String(text || '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24 && !/^#[A-Za-z0-9_]+/.test(s));
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 42);
  for (let i = 1; i < sentences.length; i += 1) {
    const prev = norm(sentences[i - 1]);
    const curr = norm(sentences[i]);
    if (prev.length >= 20 && prev === curr) {
      return sentences[i];
    }
  }
  return null;
}

export function auditPlatformGrowthCompliance({ captions = {}, creative = null } = {}) {
  const violations = [];
  for (const plat of ['instagram', 'facebook', 'linkedin']) {
    const body = String(captions?.[plat] || '');
    if (!body) continue;
    URL_RE.lastIndex = 0;
    if (URL_RE.test(body)) {
      violations.push(
        plat === 'instagram'
          ? 'Instagram caption contains a raw URL — remove URL and use comment keyword + link-in-bio CTA.'
          : `${plat[0].toUpperCase() + plat.slice(1)} caption body contains a raw URL — move outbound link to the first comment.`
      );
    }
    URL_RE.lastIndex = 0;
    for (const rule of BROKEN_TEMPLATE_PATTERNS) {
      if (rule.regex.test(body)) {
        violations.push(`${plat}: ${rule.reason}`);
      }
    }
    for (const rule of AI_DECEPTIVE_CLAIM_PATTERNS) {
      if (rule.regex.test(body)) {
        violations.push(`${plat}: ${rule.reason}`);
      }
    }
    const dupSentence = findConsecutiveDuplicateSentences(body);
    if (dupSentence) {
      violations.push(`${plat}: contains consecutive duplicate sentence ("${dupSentence.slice(0, 60)}").`);
    }
  }

  if (creative && typeof creative === 'object') {
    const fields = [];
    if (creative.coverHeadline) fields.push(['coverHeadline', creative.coverHeadline]);
    if (creative.subheadline) fields.push(['subheadline', creative.subheadline]);
    if (creative.voiceoverScript) fields.push(['voiceoverScript', creative.voiceoverScript]);
    if (Array.isArray(creative.featureBenefits)) {
      creative.featureBenefits.forEach((b, i) => b && fields.push([`featureBenefits[${i}]`, b]));
    }
    if (Array.isArray(creative.slides)) {
      creative.slides.forEach((sl, idx) => {
        if (!sl || typeof sl !== 'object') return;
        for (const key of ['headline', 'body', 'oldWay', 'newWay', 'takeaway']) {
          if (sl[key]) fields.push([`slides[${idx}].${key}`, sl[key]]);
        }
      });
    }
    for (const [fieldName, val] of fields) {
      const s = String(val || '');
      for (const rule of AI_DECEPTIVE_CLAIM_PATTERNS) {
        if (rule.regex.test(s)) {
          violations.push(`${fieldName}: ${rule.reason}`);
        }
      }
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}
