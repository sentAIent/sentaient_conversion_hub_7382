#!/usr/bin/env node
/**
 * Self-Evolving Policy Radar (Apple App Store & Google Play Policy RSS Monitor).
 */
const FEEDS = [
  { name: 'Apple Developer News', url: 'https://developer.apple.com/news/rss/news.rss' },
  { name: 'Android Developers Blog', url: 'https://android-developers.googleblog.com/feeds/posts/default?alt=rss' },
];

const KEYWORDS = ['privacy', 'billing', 'storekit', '16 kb', 'sdk', 'ai', 'compliance', 'account deletion'];

async function checkFeeds() {
  for (const feed of FEEDS) {
    try {
      const res = await fetch(feed.url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) {
        console.log(`[PolicyRadar] ${feed.name}: HTTP ${res.status}`);
        continue;
      }
      const xml = await res.text();
      const matches = KEYWORDS.filter((kw) => xml.toLowerCase().includes(kw));
      console.log(`[PolicyRadar] ${feed.name}: OK — matched policy keywords: ${matches.join(', ') || 'none'}`);
    } catch (err) {
      console.log(`[PolicyRadar] ${feed.name}: skipped (${err.message})`);
    }
  }
}

checkFeeds();
