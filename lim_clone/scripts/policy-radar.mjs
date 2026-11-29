#!/usr/bin/env node
/**
 * Self-Evolving Policy Radar (Apple App Store & Google Play RSS Monitor)
 */
const FEEDS = [
  'https://developer.apple.com/news/rss/news.rss',
  'https://android-developers.googleblog.com/feeds/posts/default',
];

async function runPolicyRadar() {
  const results = [];
  for (const url of FEEDS) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      results.push({ url, ok: res.ok, status: res.status });
    } catch (err) {
      results.push({ url, ok: false, error: err?.message || 'offline' });
    }
  }
  console.log('Policy Radar Check:', JSON.stringify(results));
}

runPolicyRadar();
