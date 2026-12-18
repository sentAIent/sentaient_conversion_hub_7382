import { GoogleGenAI } from '@google/genai';
import { buildMayaHandoffUrl, buildTrackingUrl, buildWebAppHandoffUrl } from './utm.mjs';
import { getMayaAvatarById, resolveCouncilRoster } from './maya-avatars.mjs';
import { resolveLanguage } from './localization.mjs';
import { resolveStoreMessaging } from './store-status.mjs';
import { evaluateContentRules, formatRulesForPrompt, loadRulesConfig } from './rules-engine.mjs';

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
];

function stripMarkdownFences(raw) {
  return String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function truncateText(text, maxLen) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

function buildDefaultCarouselSlides(brand, hook) {
  const props = brand.valueProps || [];
  return [
    {
      eyebrow: `${brand.name.toUpperCase()} • LIVE ON WEB`,
      headline: truncateText(hook, 52),
      body: brand.tagline,
    },
    {
      eyebrow: 'WHY USERS SWITCH TODAY',
      headline: truncateText(props[0] || `Instant ${brand.name} Browser Access`, 52),
      body: props[1] || 'Works right in desktop and mobile browsers with zero App Store wait.',
    },
    {
      eyebrow: 'TRY FREE RIGHT NOW',
      headline: `Open ${brand.name} on sentAIent.com`,
      body: 'Create your free account at sentaient.com/register while mobile store reviews finish.',
    },
  ];
}

function buildDefaultCouncilSegments(brand, councilRoster) {
  const roster = councilRoster?.length === 4 ? councilRoster : resolveCouncilRoster();
  const lines = {
    visionary: `${brand.name} changes the game because anyone can launch it straight in their browser today without waiting on app store approvals.`,
    realist: `${brand.valueProps?.[0] || brand.tagline} That works right now on both desktop and mobile browsers with zero install friction.`,
    contrarian: `Most launches stall for weeks waiting on Apple and Google reviews. Shipping ${brand.name} live on the web captures early adopters immediately.`,
    advocate: `Best part for users: head to sentaient.com, sign up free in seconds, and start using ${brand.name} right away.`,
  };

  return roster.map((seat) => ({
    seatId: seat.seatId,
    role: seat.role,
    speakerName: seat.avatar.shortName,
    voiceName: seat.avatar.voiceName,
    voiceStylePrompt: seat.avatar.voiceStylePrompt,
    accentHex: seat.accentHex,
    thumbAsset: seat.avatar.thumbAsset,
    text: lines[seat.seatId] || brand.tagline,
  }));
}

function buildDefaultPodcastSegments(brand, avatar) {
  const host = avatar || getMayaAvatarById('richard_thorne');
  return [
    {
      id: 'seg_intro',
      title: 'Live Web Ecosystem Briefing',
      voiceName: host.voiceName,
      voiceStylePrompt: host.voiceStylePrompt,
      text: `Hi, I am ${host.shortName} from sentAIent. Today we are spotlighting ${brand.name}, live right now in your browser while our mobile store approvals wrap up.`,
    },
    {
      id: 'seg_spotlight',
      title: `Why ${brand.name} Matters Now`,
      voiceName: host.voiceName,
      voiceStylePrompt: host.voiceStylePrompt,
      text: `${brand.tagline} ${brand.valueProps?.[0] || ''} ${brand.valueProps?.[1] || ''}`.trim(),
    },
    {
      id: 'seg_cta',
      title: 'Try It Free Today',
      voiceName: host.voiceName,
      voiceStylePrompt: host.voiceStylePrompt,
      text: `Skip the download queue. Open ${brand.name} today and create your free account at sentaient.com.`,
    },
  ];
}

/**
 * Ensures every platform post preserves sentaient.com conversion links,
 * respects length limits, and normalizes multi-format Maya structures.
 */
export function enforceCopyConstraints(
  copy,
  brand,
  angle,
  {
    format = null,
    avatar = null,
    councilRoster = null,
    lang = 'en',
    storeMessaging = null,
    trendContext = null,
  } = {}
) {
  const resolvedLang = typeof lang === 'string' ? resolveLanguage(lang) : resolveLanguage(lang?.code);
  const store = storeMessaging || resolveStoreMessaging(brand);
  const utmAngle = format?.id ? `${angle.id}_${format.id}_${resolvedLang.code}` : angle.id;
  const signupUrl = buildTrackingUrl(brand.signupUrl || 'https://sentaient.com/register', {
    platform: 'social',
    brandId: brand.id,
    angle: utmAngle,
  });
  const webUrl = buildTrackingUrl(brand.webUrl, {
    platform: 'social',
    brandId: brand.id,
    angle: utmAngle,
  });
  const mayaHandoffUrl = buildMayaHandoffUrl({
    brand,
    avatar,
    hook: copy.hook || brand.name,
    platform: 'social',
    angle: utmAngle,
    lang: resolvedLang.code,
  });
  const webAppHandoffUrl = buildWebAppHandoffUrl({
    brand,
    avatar,
    hook: copy.hook || brand.name,
    platform: 'social',
    angle: utmAngle,
    lang: resolvedLang.code,
  });
  const hashtags = (brand.hashtags || []).slice(0, 5).join(' ');

  const ensureWebCta = (text, platform) => {
    const pUrl = buildTrackingUrl(brand.webUrl, { platform, brandId: brand.id, angle: utmAngle });
    const pSignup = buildTrackingUrl(brand.signupUrl || 'https://sentaient.com/register', {
      platform,
      brandId: brand.id,
      angle: utmAngle,
    });
    const base = String(text || '').trim();
    if (base.includes('sentaient.com')) {
      return base;
    }
    const storeLine = store.storeLinks.length > 0 ? `\n${store.storeLinks.join(' | ')}` : '';
    return `${base}\n\n${resolvedLang.liveBadge}: ${pUrl}${storeLine}\n${resolvedLang.signupLabel} (${pSignup})`;
  };

  const hook = truncateText(copy.hook || `${brand.name}: Live on Web Today`, 58);
  const voiceoverScript = String(
    copy.voiceoverScript ||
      `${brand.tagline} ${store.voiceoverCta}`
  ).trim();

  const videoCaption = ensureWebCta(
    copy.videoCaption ||
      `${hook}\n\n${brand.tagline}\n\nNo download or app store wait needed — launch ${brand.name} in your browser today.\n\n${hashtags}`,
    'video'
  );

  let youtubeTitle = truncateText(copy.youtubeTitle || `${brand.name} — ${hook} #shorts`, 96);
  if (!youtubeTitle.toLowerCase().includes('#shorts') && (!format || format.aspectRatios?.includes('9:16'))) {
    youtubeTitle = truncateText(`${youtubeTitle} #shorts`, 96);
  }

  const xUrl = buildTrackingUrl(brand.webUrl, { platform: 'x', brandId: brand.id, angle: utmAngle });
  let xPost = String(copy.xPost || `${hook} — try ${brand.name} in your browser today while iOS/Android reviews finish. Sign up free: ${xUrl}`).trim();
  if (!xPost.includes('sentaient.com')) {
    const budget = Math.max(40, 280 - xUrl.length - 12);
    xPost = `${truncateText(xPost, budget)} Sign up: ${xUrl}`;
  }
  if (xPost.length > 280) {
    const budget = Math.max(40, 280 - xUrl.length - 2);
    xPost = `${truncateText(xPost.replace(xUrl, '').trim(), budget)} ${xUrl}`;
    if (xPost.length > 280) {
      xPost = `${truncateText(hook, 280 - xUrl.length - 2)} ${xUrl}`;
    }
  }

  const linkedinPost = ensureWebCta(
    copy.linkedinPost ||
      `${hook}\n\n${brand.valueProps.map((v) => `• ${v}`).join('\n')}\n\nWhile our iOS & Android builds finish store review, ${brand.name} is live right now in your browser.\n\n${hashtags}`,
    'linkedin'
  );

  const shortPost = ensureWebCta(
    copy.shortPost ||
      `${hook} — ${brand.tagline} Use it right in your browser today (no app store wait). ${hashtags}`,
    'social'
  );

  const fallbackSlides = buildDefaultCarouselSlides(brand, hook);
  const rawSlides = Array.isArray(copy.carouselSlides) && copy.carouselSlides.length >= 3
    ? copy.carouselSlides.slice(0, 3)
    : fallbackSlides;
  const carouselSlides = rawSlides.map((slide, idx) => ({
    eyebrow: truncateText(slide?.eyebrow || fallbackSlides[idx].eyebrow, 36),
    headline: truncateText(slide?.headline || fallbackSlides[idx].headline, 54),
    body: truncateText(slide?.body || fallbackSlides[idx].body, 140),
  }));

  const defaultCouncil = buildDefaultCouncilSegments(brand, councilRoster);
  const rawCouncil = Array.isArray(copy.councilSegments) && copy.councilSegments.length >= 4
    ? copy.councilSegments.slice(0, 4)
    : defaultCouncil;
  const councilSegments = defaultCouncil.map((baseSeat, idx) => ({
    ...baseSeat,
    text: truncateText(rawCouncil[idx]?.text || baseSeat.text, 240),
  }));

  const defaultPodcast = buildDefaultPodcastSegments(brand, avatar);
  const rawPodcast = Array.isArray(copy.podcastSegments) && copy.podcastSegments.length >= 3
    ? copy.podcastSegments.slice(0, 3)
    : defaultPodcast;
  const podcastSegments = defaultPodcast.map((baseSeg, idx) => ({
    ...baseSeg,
    title: truncateText(rawPodcast[idx]?.title || baseSeg.title, 60),
    text: truncateText(rawPodcast[idx]?.text || baseSeg.text, 280),
  }));

  const redditTitle = truncateText(
    copy.redditTitle || `${brand.name}: live in your browser today while iOS & Android reviews complete`,
    140
  );
  const redditPost = ensureWebCta(
    copy.redditPost ||
      `**${hook}**\n\n${brand.tagline}\n\n${brand.valueProps.map((v) => `- ${v}`).join('\n')}`,
    'reddit'
  );
  const emailSubject = truncateText(
    copy.emailSubject || `${brand.name} is live on the web today (skip the App Store wait)`,
    110
  );

  return {
    hook,
    voiceoverScript,
    videoCaption,
    youtubeTitle,
    xPost,
    linkedinPost,
    shortPost,
    carouselSlides,
    councilSegments,
    podcastSegments,
    redditTitle,
    redditPost,
    emailSubject,
    lang: resolvedLang.code,
    storeMode: store.mode,
    trendTitle: trendContext?.title || null,
    primaryWebUrl: webUrl,
    primarySignupUrl: signupUrl,
    mayaHandoffUrl,
    webAppHandoffUrl,
  };
}

function applyGovernanceRulesToCopy(builtCopy, brand, { format, lang, storeMessaging, contentSource = 'ai_generated' } = {}) {
  const rulesCfg = loadRulesConfig();
  const evalRes = evaluateContentRules({
    config: rulesCfg,
    context: {
      brand: brand.id,
      platform: 'linkedin',
      format: format?.id || 'vertical_avatar_reel',
      store_mode: storeMessaging?.mode || 'web_only_pending',
      language: lang?.code || lang || 'en',
      content_source: contentSource,
    },
    draft: builtCopy,
  });

  return {
    ...(evalRes.sanitizedDraft || builtCopy),
    ruleEvaluation: {
      matchedRulesCount: evalRes.matchedRules.length,
      matchedRuleIds: evalRes.matchedRules.map((r) => r.id),
      autoFixesCount: evalRes.autoFixes.length,
      violationsCount: evalRes.violations.length,
      requiresApproval: evalRes.requiresApproval,
      approvalReasons: evalRes.approvalReasons,
    },
  };
}

export function buildFallbackCampaign(brand, angle, opts = {}) {
  const resolvedLang = resolveLanguage(opts.lang?.code || opts.lang || 'en');
  const store = opts.storeMessaging || resolveStoreMessaging(brand);
  const hookMap = {
    sentaient: '7 AI Web Apps. Zero App Store Wait.',
    icebreaker: 'Never Have an Awkward Silence Again',
    mindwave: '40Hz Gamma Focus in 1 Click',
    maya: 'Meet Maya: Your 3D Web AI Companion',
    interstellar: 'Explore Deep Space in Your Browser',
    sphinx: 'Live Global Intelligence on the Web',
    legaleagle: 'Spot Contract Red Flags in Seconds',
  };

  const trendPrefix = opts.trendContext?.title
    ? `${truncateText(opts.trendContext.title, 44)} — `
    : '';
  const hook = opts.trendContext?.title
    ? truncateText(`${brand.name}: ${opts.trendContext.title}`, 54)
    : hookMap[brand.id] || `${brand.name} is Live on the Web`;
  const props = brand.valueProps || [];
  const tags = (brand.hashtags || []).slice(0, 5).join(' ');
  const utmAngle = opts.format?.id ? `${angle.id}_${opts.format.id}_${resolvedLang.code}` : angle.id;
  const presenterName = opts.avatar?.shortName || 'Maya';
  const mayaHandoff = buildMayaHandoffUrl({
    brand,
    avatar: opts.avatar,
    hook,
    platform: 'social',
    angle: utmAngle,
    lang: resolvedLang.code,
  });

  return enforceCopyConstraints(
    {
      hook,
      voiceoverScript: `${trendPrefix}${hook}. Hi, I'm ${presenterName} from sentAIent. ${brand.tagline} ${props[0] || ''} ${store.voiceoverCta}`,
      videoCaption: `${hook}\n\n${brand.tagline}\n${props.slice(0, 2).map((p) => `→ ${p}`).join('\n')}\n\n${store.directive}\n${buildTrackingUrl(brand.webUrl, { platform: 'video', brandId: brand.id, angle: utmAngle })}\n${resolvedLang.signupLabel}: ${buildTrackingUrl(brand.signupUrl, { platform: 'video', brandId: brand.id, angle: utmAngle })}\nAsk Maya live: ${mayaHandoff}\n\n${tags}`,
      youtubeTitle: `${brand.name}: ${hook} #shorts`,
      xPost: `${hook} — ${brand.tagline} ${buildTrackingUrl(brand.webUrl, { platform: 'x', brandId: brand.id, angle: utmAngle })}`,
      linkedinPost: `${hook}\n\n${props.map((p) => `• ${p}`).join('\n')}\n\n${store.directive}\nLaunch ${brand.name}: ${buildTrackingUrl(brand.webUrl, { platform: 'linkedin', brandId: brand.id, angle: utmAngle })}\n${resolvedLang.signupLabel}: ${buildTrackingUrl(brand.signupUrl, { platform: 'linkedin', brandId: brand.id, angle: utmAngle })}\n\n${tags}`,
      shortPost: `${hook}\n\n${brand.tagline} ${buildTrackingUrl(brand.webUrl, { platform: 'social', brandId: brand.id, angle: utmAngle })}\n${resolvedLang.signupLabel}: ${buildTrackingUrl(brand.signupUrl, { platform: 'social', brandId: brand.id, angle: utmAngle })}\n\n${tags}`,
    },
    brand,
    angle,
    opts
  );
}

/**
 * Generates conversion-focused social campaign copy + Maya multi-format scripts
 * (Avatar Reels, UGC, Spokesperson, 3-Slide Carousel, 4-Voice Council, Podcast Briefing)
 * with Store Status cutover awareness, multi-language localization, and optional Live Trends.
 */
export async function generateCampaignCopy(
  brand,
  angle,
  {
    format = null,
    avatar = null,
    councilRoster = null,
    lang = 'en',
    storeMessaging = null,
    trendContext = null,
    apiKey = process.env.GEMINI_API_KEY,
  } = {}
) {
  const resolvedLang = typeof lang === 'string' ? resolveLanguage(lang) : resolveLanguage(lang?.code);
  const store = storeMessaging || resolveStoreMessaging(brand);
  const utmAngle = format?.id ? `${angle.id}_${format.id}_${resolvedLang.code}` : angle.id;
  const webUrlVideo = buildTrackingUrl(brand.webUrl, { platform: 'video', brandId: brand.id, angle: utmAngle });
  const signupUrl = buildTrackingUrl(brand.signupUrl, { platform: 'social', brandId: brand.id, angle: utmAngle });
  const mayaHandoff = buildMayaHandoffUrl({
    brand,
    avatar,
    hook: brand.name,
    platform: 'video',
    angle: utmAngle,
    lang: resolvedLang.code,
  });
  const presenterLabel = avatar ? `${avatar.shortName} (${avatar.roleTitle}, tone: ${format?.defaultTone || 'direct'})` : 'Maya AI Presenter';
  const formatLabel = format ? `${format.label} (${format.description})` : '9:16 Avatar Video';
  const trendSection = trendContext?.title
    ? `\nLive Trend Bridge (${trendContext.source}): "${trendContext.title}"\nTrend Directive: ${trendContext.anglePrompt}`
    : '';

  const promptContextRules = formatRulesForPrompt(
    evaluateContentRules({
      config: loadRulesConfig(),
      context: {
        brand: brand.id,
        platform: 'linkedin',
        format: format?.id || 'vertical_avatar_reel',
        store_mode: store.mode,
        language: resolvedLang.code,
        content_source: 'ai_generated',
      },
    })
  );

  if (apiKey) {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are a high-converting growth marketer for SentAIent (${brand.name}) using Maya AI Avatar Clip Studio.
Brand: ${brand.name}
Category: ${brand.category}
Tagline: ${brand.tagline}
Audience: ${brand.audience}
Value Props: ${brand.valueProps.join(' | ')}
Maya Format: ${formatLabel}
Maya Presenter Persona: ${presenterLabel}
Target Output Language: ${resolvedLang.label} (${resolvedLang.code}) — ${resolvedLang.promptDirective}
Store Cutover Mode (${store.mode}): ${store.directive}
Live Web App URL: ${webUrlVideo}
Interactive Maya Handoff URL: ${mayaHandoff}
Creative Angle: ${angle.label} — ${angle.directive}${trendSection}
Allowed Hashtags: ${(brand.hashtags || []).join(' ')}

${promptContextRules}

Goal: ${store.directive} Highlight verified product capabilities cleanly and invite viewers to explore ${brand.webUrl} or talk live with Maya.${promptContextRules.includes('NONE') ? '' : ''}

Return ONLY valid JSON (no markdown fences) with these exact keys:
- "hook": punchy visual headline, max 52 chars, no emojis
- "voiceoverScript": natural 15-20 second spoken script (35-55 words) in ${resolvedLang.label}, no stage directions or emojis, ending by telling listeners to open sentaient.com
- "videoCaption": engaging TikTok/IG/YouTube caption including ${webUrlVideo}, ${mayaHandoff}, and 4-5 hashtags
- "youtubeTitle": catchy title under 90 chars ending with #shorts
- "xPost": punchy X/Twitter post strictly under 265 chars including ${buildTrackingUrl(brand.webUrl, { platform: 'x', brandId: brand.id, angle: utmAngle })}
- "linkedinPost": high-signal builder/product post (90-140 words) with bullet takeaways and ${buildTrackingUrl(brand.webUrl, { platform: 'linkedin', brandId: brand.id, angle: utmAngle })}
- "shortPost": concise Facebook/Threads/Bluesky post including ${buildTrackingUrl(brand.webUrl, { platform: 'threads', brandId: brand.id, angle: utmAngle })}
- "carouselSlides": array of 3 objects [{"eyebrow","headline","body"}] telling a 3-slide visual story ending with ${brand.webUrl}
- "councilSegments": array of 4 objects [{"role":"Visionary"|"Realist"|"Contrarian"|"User Advocate","text":"18-26 spoken words"}] debating ${trendContext?.title ? `"${trendContext.title}" and ` : ''}why users should explore ${brand.name} on sentaient.com today
- "podcastSegments": array of 3 objects [{"title":"...","text":"20-30 spoken words"}] for a 3-part executive briefing ending with sentaient.com
- "redditTitle": builder-focused Reddit title (no hype)
- "redditPost": authentic builder Reddit Markdown post with ${buildTrackingUrl(brand.webUrl, { platform: 'reddit', brandId: brand.id, angle: utmAngle })}
- "emailSubject": compelling email subject line`;

    for (const model of GEMINI_MODELS) {
      try {
        const res = await ai.models.generateContent({ model, contents: prompt });
        const rawText = stripMarkdownFences(res.text);
        if (!rawText) continue;
        const parsed = JSON.parse(rawText);
        if (parsed && parsed.hook && parsed.voiceoverScript) {
          const constrained = enforceCopyConstraints(parsed, brand, angle, {
            format,
            avatar,
            councilRoster,
            lang: resolvedLang,
            storeMessaging: store,
            trendContext,
          });
          return applyGovernanceRulesToCopy(
            {
              source: `gemini:${model}`,
              ...constrained,
            },
            brand,
            { format, lang: resolvedLang, storeMessaging: store, contentSource: 'ai_generated' }
          );
        }
      } catch (err) {
        console.warn(`[Generator] Model ${model} failed: ${err.message?.split('\n')[0] || err}`);
      }
    }
  }

  const fallbackBuilt = buildFallbackCampaign(brand, angle, {
    format,
    avatar,
    councilRoster,
    lang: resolvedLang,
    storeMessaging: store,
    trendContext,
  });
  return applyGovernanceRulesToCopy(
    {
      source: 'curated_fallback',
      ...fallbackBuilt,
    },
    brand,
    { format, lang: resolvedLang, storeMessaging: store, contentSource: 'ai_generated' }
  );
}
