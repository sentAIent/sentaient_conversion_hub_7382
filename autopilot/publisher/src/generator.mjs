import { GoogleGenAI } from '@google/genai';
import { buildTrackingUrl } from './utm.mjs';
import { getMayaAvatarById, resolveCouncilRoster } from './maya-avatars.mjs';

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
export function enforceCopyConstraints(copy, brand, angle, { format = null, avatar = null, councilRoster = null } = {}) {
  const utmAngle = format?.id ? `${angle.id}_${format.id}` : angle.id;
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
    return `${base}\n\nTry ${brand.name} live in your browser (no App Store wait): ${pUrl}\nFree signup: ${pSignup}`;
  };

  const hook = truncateText(copy.hook || `${brand.name}: Live on Web Today`, 58);
  const voiceoverScript = String(
    copy.voiceoverScript ||
      `${brand.tagline} You don't have to wait for mobile app store approvals. Open ${brand.name} right in your browser today and create your free account at sentaient.com.`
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
    primaryWebUrl: webUrl,
    primarySignupUrl: signupUrl,
  };
}

export function buildFallbackCampaign(brand, angle, opts = {}) {
  const hookMap = {
    sentaient: '7 AI Web Apps. Zero App Store Wait.',
    icebreaker: 'Never Have an Awkward Silence Again',
    mindwave: '40Hz Gamma Focus in 1 Click',
    maya: 'Meet Maya: Your 3D Web AI Companion',
    interstellar: 'Explore Deep Space in Your Browser',
    sphinx: 'Live Global Intelligence on the Web',
    legaleagle: 'Spot Contract Red Flags in Seconds',
  };

  const hook = hookMap[brand.id] || `${brand.name} is Live on the Web`;
  const props = brand.valueProps || [];
  const tags = (brand.hashtags || []).slice(0, 5).join(' ');
  const utmAngle = opts.format?.id ? `${angle.id}_${opts.format.id}` : angle.id;
  const presenterName = opts.avatar?.shortName || 'Maya';

  return enforceCopyConstraints(
    {
      hook,
      voiceoverScript: `${hook}. Hi, I'm ${presenterName} from sentAIent. ${brand.tagline} ${props[0] || ''} You don't have to wait for Apple or Google app store approvals—launch ${brand.name} right in your browser today and sign up free at sentaient.com.`,
      videoCaption: `${hook}\n\n${brand.tagline}\n${props.slice(0, 2).map((p) => `→ ${p}`).join('\n')}\n\nLaunch ${brand.name} directly in your mobile or desktop browser while store approvals finish:\n${buildTrackingUrl(brand.webUrl, { platform: 'video', brandId: brand.id, angle: utmAngle })}\nFree account signup: ${buildTrackingUrl(brand.signupUrl, { platform: 'video', brandId: brand.id, angle: utmAngle })}\n\n${tags}`,
      youtubeTitle: `${brand.name}: ${hook} #shorts`,
      xPost: `${hook} — ${brand.tagline} Use it in your browser today (no App Store wait): ${buildTrackingUrl(brand.webUrl, { platform: 'x', brandId: brand.id, angle: utmAngle })}`,
      linkedinPost: `${hook}\n\nWhile mobile app store reviews run in parallel, ${brand.name} is already live on the web:\n${props.map((p) => `• ${p}`).join('\n')}\n\nLaunch ${brand.name}: ${buildTrackingUrl(brand.webUrl, { platform: 'linkedin', brandId: brand.id, angle: utmAngle })}\nCreate a free SentAIent account: ${buildTrackingUrl(brand.signupUrl, { platform: 'linkedin', brandId: brand.id, angle: utmAngle })}\n\n${tags}`,
      shortPost: `${hook}\n\n${brand.tagline} Open it right in your browser today — no download needed: ${buildTrackingUrl(brand.webUrl, { platform: 'social', brandId: brand.id, angle: utmAngle })}\nSign up free: ${buildTrackingUrl(brand.signupUrl, { platform: 'social', brandId: brand.id, angle: utmAngle })}\n\n${tags}`,
    },
    brand,
    angle,
    opts
  );
}

/**
 * Generates conversion-focused social campaign copy + Maya multi-format scripts
 * (Avatar Reels, UGC, Spokesperson, 3-Slide Carousel, 4-Voice Council, Podcast Briefing).
 */
export async function generateCampaignCopy(
  brand,
  angle,
  { format = null, avatar = null, councilRoster = null, apiKey = process.env.GEMINI_API_KEY } = {}
) {
  const utmAngle = format?.id ? `${angle.id}_${format.id}` : angle.id;
  const webUrlVideo = buildTrackingUrl(brand.webUrl, { platform: 'video', brandId: brand.id, angle: utmAngle });
  const signupUrl = buildTrackingUrl(brand.signupUrl, { platform: 'social', brandId: brand.id, angle: utmAngle });
  const presenterLabel = avatar ? `${avatar.shortName} (${avatar.roleTitle}, tone: ${format?.defaultTone || 'direct'})` : 'Maya AI Presenter';
  const formatLabel = format ? `${format.label} (${format.description})` : '9:16 Avatar Video';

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
Live Web App URL: ${webUrlVideo}
Signup URL: ${signupUrl}
Creative Angle: ${angle.label} — ${angle.directive}
Allowed Hashtags: ${(brand.hashtags || []).join(' ')}

Goal: Drive real users to sign up at sentaient.com/register and use the live web app right now in their browser while Apple App Store and Google Play developer approvals are finalizing.

Return ONLY valid JSON (no markdown fences) with these exact keys:
- "hook": punchy visual headline, max 52 chars, no emojis
- "voiceoverScript": natural 15-20 second spoken script (35-55 words) in the presenter's voice, no stage directions or emojis, ending by telling listeners to open sentaient.com in their browser today
- "videoCaption": engaging TikTok/IG/YouTube caption including ${webUrlVideo}, signup CTA for sentaient.com/register, and 4-5 hashtags
- "youtubeTitle": catchy title under 90 chars ending with #shorts
- "xPost": punchy X/Twitter post strictly under 265 chars including ${buildTrackingUrl(brand.webUrl, { platform: 'x', brandId: brand.id, angle: utmAngle })}
- "linkedinPost": high-signal builder/product post (90-140 words) with bullet takeaways and ${buildTrackingUrl(brand.webUrl, { platform: 'linkedin', brandId: brand.id, angle: utmAngle })} + ${signupUrl}
- "shortPost": concise Facebook/Threads/Bluesky post including ${buildTrackingUrl(brand.webUrl, { platform: 'threads', brandId: brand.id, angle: utmAngle })}
- "carouselSlides": array of 3 objects [{"eyebrow","headline","body"}] telling a 3-slide visual story ending with sentaient.com/register
- "councilSegments": array of 4 objects [{"role":"Visionary"|"Realist"|"Contrarian"|"User Advocate","text":"18-26 spoken words"}] debating why users should try ${brand.name} live on sentaient.com today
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
          return {
            source: `gemini:${model}`,
            ...enforceCopyConstraints(parsed, brand, angle, { format, avatar, councilRoster }),
          };
        }
      } catch (err) {
        console.warn(`[Generator] Model ${model} failed: ${err.message?.split('\n')[0] || err}`);
      }
    }
  }

  return {
    source: 'curated_fallback',
    ...buildFallbackCampaign(brand, angle, { format, avatar, councilRoster }),
  };
}
