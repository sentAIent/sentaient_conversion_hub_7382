/**
 * Self-Evolving App Store & Google Play Policy Radar
 * Fetches official Apple Developer News & Android Developers Blog RSS feeds.
 */

const FEEDS = [
  { name: 'Apple Developer News', url: 'https://developer.apple.com/news/rss/news.rss' },
  { name: 'Android Developers Blog', url: 'https://feeds.feedburner.com/blogspot/hsDu' },
];

async function runPolicyRadar() {
  const report = [];
  for (const feed of FEEDS) {
    try {
      const res = await fetch(feed.url);
      const xml = await res.text();
      const titles = [...xml.matchAll(/<title><!\[CDATA\[(.*?)\]\]>|<title>(.*?)<\/title>/g)]
        .map((m) => m[1] || m[2])
        .slice(1, 6);
      report.push({ feed: feed.name, status: 'OK', recentHeadlines: titles });
    } catch (err) {
      report.push({ feed: feed.name, status: 'FETCH_SKIPPED', error: String(err) });
    }
  }
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), report }, null, 2));
}

runPolicyRadar();
