/**
 * Live News & Trend Engine for reactive 4-Voice AI Council and Morning Podcast briefings.
 * Fetches top tech/AI stories from Hacker News & Reddit without API keys, with safe curated fallbacks offline.
 */

const CURATED_FALLBACK_TRENDS = [
  {
    title: 'Web-first AI agents replace bloated native mobile installs in 2026',
    url: 'https://sentaient.com',
    source: 'curated_trend',
    score: 120,
  },
  {
    title: 'Real-time multi-voice AI councils help founders stress-test product decisions',
    url: 'https://sentaient.com/maya',
    source: 'curated_trend',
    score: 110,
  },
  {
    title: 'Workers embrace 40Hz gamma audio + visual cymatics to reclaim deep focus blocks',
    url: 'https://sentaient.com/mindwave.html',
    source: 'curated_trend',
    score: 98,
  },
  {
    title: 'Automated contract red-flag detection saves startups from surprise auto-renewals',
    url: 'https://sentaient.com/legaleagle',
    source: 'curated_trend',
    score: 95,
  },
  {
    title: 'In-person social discovery rebounds as mobile web apps remove download friction',
    url: 'https://sentaient.com/icebreaker',
    source: 'curated_trend',
    score: 105,
  },
];

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('trend_fetch_timeout'), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'SentAIentAutopilot/1.0 (+https://sentaient.com)' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveTrends({ timeoutMs = 4500 } = {}) {
  const collected = [];

  try {
    const ids = await fetchJsonWithTimeout('https://hacker-news.firebaseio.com/v0/topstories.json', timeoutMs);
    if (Array.isArray(ids) && ids.length > 0) {
      const topIds = ids.slice(0, 12);
      const items = await Promise.all(
        topIds.map((id) => fetchJsonWithTimeout(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, timeoutMs))
      );
      for (const item of items) {
        if (item?.title && !item?.dead && !item?.deleted) {
          collected.push({
            title: String(item.title).trim(),
            url: item.url || `https://news.ycombinator.com/item?id=${item.id}`,
            source: 'hackernews',
            score: Number(item.score) || 10,
          });
        }
      }
    }
  } catch {
    // Offline or timeout — handled cleanly below
  }

  try {
    const reddit = await fetchJsonWithTimeout('https://www.reddit.com/r/artificial/hot.json?limit=8', timeoutMs);
    const children = reddit?.data?.children || [];
    for (const entry of children) {
      const post = entry?.data;
      if (post?.title && !post?.over_18) {
        collected.push({
          title: String(post.title).trim(),
          url: `https://www.reddit.com${post.permalink || ''}`,
          source: 'reddit_r_artificial',
          score: Number(post.ups) || 10,
        });
      }
    }
  } catch {
    // Offline or rate-limited
  }

  if (collected.length === 0) {
    return { isLive: false, items: CURATED_FALLBACK_TRENDS };
  }

  return { isLive: true, items: collected };
}

export function selectTrendForBrand(brand, trendFeed) {
  const items = Array.isArray(trendFeed?.items) ? trendFeed.items : trendFeed || CURATED_FALLBACK_TRENDS;
  const keywords = (brand?.trendKeywords || [brand?.id, brand?.name]).map((k) => String(k).toLowerCase());
  const genericAi = ['ai', 'agent', 'app', 'web', 'browser', 'llm', 'voice', 'startup'];

  let best = items[0] || CURATED_FALLBACK_TRENDS[0];
  let bestScore = -1;

  for (const item of items) {
    const lower = String(item.title || '').toLowerCase();
    let matchScore = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) matchScore += 25;
    }
    for (const gk of genericAi) {
      if (lower.includes(gk)) matchScore += 5;
    }
    const rankScore = matchScore + Math.min(20, Math.floor((Number(item.score) || 0) / 25));
    if (rankScore > bestScore) {
      bestScore = rankScore;
      best = item;
    }
  }

  return {
    title: best.title,
    url: best.url,
    source: best.source || 'trend',
    isLive: Boolean(trendFeed?.isLive) && best.source !== 'curated_trend',
    anglePrompt: `Bridge today's trending discussion ("${best.title}") into why ${brand?.name || 'SentAIent'} runs live in the browser right now without App Store delays.`,
  };
}
