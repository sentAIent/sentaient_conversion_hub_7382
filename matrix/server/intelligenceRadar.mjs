import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MATRIX_ROOT = path.resolve(__dirname, '..');
const RADAR_STATE_FILE = path.join(__dirname, 'radar-state.json');

const STORE_DEADLINES_2026_2027 = [
  { id: 'eu_ai_act_art50', date: '2026-08-02', scope: 'EU AI Act Art. 50', title: 'Mandatory in-app AI interaction notice & machine-readable AI output marking', affectedApps: ['All 15 Apps'] },
  { id: 'play_sdk36_billing8', date: '2026-08-31', scope: 'Google Play', title: 'Target SDK >= 36 & Play Billing Library >= 8.0 mandatory (extension to Nov 1, 2026)', affectedApps: ['Mobile Suites', 'Matrix', 'MindWave', 'Elevate'] },
  { id: 'play_dev_verify_sea_br', date: '2026-09-30', scope: 'Google Play', title: 'Developer Identity Verification (BR/ID/SG/TH) & Org D-U-N-S for FinTech/Health', affectedApps: ['Liquid', 'Contango', 'FantasyQuant', 'MindWave'] },
  { id: 'apple_att14_dma', date: '2026-10-01', scope: 'Apple EU DMA', title: 'Attachment 14 alternative payment disclosure sheet & monthly reporting', affectedApps: ['All iOS Apps w/ EU External Links'] },
  { id: 'apple_2_3_14_2_5_19', date: '2026-10-16', scope: 'Apple App Store', title: 'Guideline 2.3.14 promo art (no prices/claims) & 2.5.19 no remote bait-and-switch flags', affectedApps: ['All iOS Apps'] },
  { id: 'apple_iphone_duo', date: '2026-10-23', scope: 'Apple Hardware', title: 'iPhone Duo foldable form factor live (Duo screenshots required Apr 2027)', affectedApps: ['Elevate', 'Icebreaker', 'MindWave', 'Interstellar'] },
  { id: 'play_global_verify', date: '2027-01-01', scope: 'Google Play', title: 'Global Android Developer Identity Verification rollout across Play + OEM stores', affectedApps: ['All Android Apps'] },
  { id: 'apple_china_ai_filing', date: '2027-01-31', scope: 'Apple China', title: 'China Mainland App Compliance AI-Generated Content & Security Assessment filing', affectedApps: ['All iOS Apps (unless geoblocked)'] },
  { id: 'apple_ios27_duo_floor', date: '2027-04-01', scope: 'Apple SDK 27', title: 'iOS 27 SDK floor, ImageCreator removed & iPhone Duo screenshots mandatory', affectedApps: ['All iOS Apps'] },
  { id: 'play_foldable_tier3', date: '2027-04-01', scope: 'Google Play', title: 'Adaptive Tier 3 foldable layout & 3 foldable screenshots (1:1, 4:3, 10:16) required', affectedApps: ['All Android Apps'] },
];

const COMPETITOR_WATCHLIST = [
  { id: 'cursor', name: 'Cursor', appId: 'matrix', url: 'https://cursor.com/pricing', baselineSummary: 'Hobby $0 | Pro $20 | Ultra $200 | Teams $40/user' },
  { id: 'windsurf', name: 'Windsurf', appId: 'matrix', url: 'https://windsurf.com/pricing', baselineSummary: 'Free $0 | Pro $15 | Teams $30/user | Enterprise $60/user' },
  { id: 'devin', name: 'Devin', appId: 'matrix', url: 'https://devin.ai/pricing', baselineSummary: 'Core $20+$2.25/ACU | Team $500/mo (250 ACU)' },
  { id: 'lovable', name: 'Lovable', appId: 'matrix', url: 'https://lovable.dev/pricing', baselineSummary: 'Free $0 | Pro $25/mo | Teams $30/user' },
  { id: 'oddsjam', name: 'OddsJam', appId: 'fantasy-quant', url: 'https://oddsjam.com/pricing', baselineSummary: 'Fantasy $39-$59 | Gold $199 | Platinum $399-$999/mo' },
  { id: 'harvey', name: 'Harvey AI', appId: 'legaleagle', url: 'https://www.harvey.ai', baselineSummary: 'Enterprise ~$100-$150/seat/mo (~$100k/yr floor)' },
  { id: 'brainfm', name: 'Brain.fm', appId: 'mindwave', url: 'https://www.brain.fm/pricing', baselineSummary: 'Unlimited $9.99/mo ($69.99/yr)' },
  { id: 'endel', name: 'Endel', appId: 'mindwave', url: 'https://endel.io', baselineSummary: 'Monthly $14.99/mo | Annual $69.99-$89.99/yr' },
];

const TRACKED_NPM_STACK = [
  '@mlc-ai/web-llm',
  'three',
  '@xyflow/react',
  'stripe',
  '@capacitor/core',
  '@orama/orama',
  'vite',
];

function httpGetText(url, timeoutMs = 9000, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'sentAIent-Matrix-Intelligence-Radar/1.0',
          Accept: 'text/html,application/xml,application/rss+xml,application/json;q=0.9,*/*;q=0.8',
          ...headers,
        },
        timeout: timeoutMs,
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          const nextUrl = res.headers.location.startsWith('http')
            ? res.headers.location
            : new URL(res.headers.location, url).toString();
          return httpGetText(nextUrl, timeoutMs, headers).then(resolve, reject);
        }
        const chunks = [];
        let bytes = 0;
        res.on('data', (c) => {
          bytes += c.length;
          if (bytes <= 512 * 1024) chunks.push(c);
        });
        res.on('end', () => {
          resolve({
            status: res.statusCode || 0,
            text: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Timeout fetching ${url}`));
    });
  });
}

function parseRssItems(xml = '', limit = 8) {
  const items = [];
  const itemMatches = xml.match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || [];
  for (const block of itemMatches.slice(0, limit)) {
    const title = (block.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i) || [])[1] || '';
    const link =
      (block.match(/<link[^>]+href=["']([^"']+)["']/i) || [])[1] ||
      (block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] ||
      '';
    const pubDate =
      (block.match(/<(?:pubDate|updated|published)[^>]*>([\s\S]*?)<\/(?:pubDate|updated|published)>/i) || [])[1] || '';
    const cleanTitle = title.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (cleanTitle) {
      items.push({
        title: cleanTitle,
        url: link.trim(),
        publishedAt: pubDate.trim(),
      });
    }
  }
  return items;
}

function extractDollarSignals(html = '') {
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  const prices = Array.from(new Set((stripped.match(/\$\s?\d{1,4}(?:,\d{3})*(?:\.\d{2})?/g) || []).map((p) => p.replace(/\s+/g, ''))));
  const keywords = [];
  for (const kw of ['Ultra', 'Max', 'Enterprise', 'Teams', 'Pro', 'ACU', 'Credits', 'Agent', 'Voice', 'Free']) {
    if (new RegExp(`\\b${kw}\\b`, 'i').test(stripped)) keywords.push(kw);
  }
  return { prices: prices.slice(0, 12), keywords };
}

export function loadRadarState() {
  if (!fs.existsSync(RADAR_STATE_FILE)) {
    return {
      lastSweepAt: null,
      scheduleHours: 6,
      deadlines: computeDeadlineCountdowns(),
      storePolicyFeeds: [],
      mirzaComplianceCommits: [],
      sotaTechSignals: [],
      npmPackageWatch: [],
      competitorWatch: [],
      competitorAlerts: [],
    };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(RADAR_STATE_FILE, 'utf8'));
    return {
      ...parsed,
      deadlines: computeDeadlineCountdowns(),
    };
  } catch {
    return {
      lastSweepAt: null,
      scheduleHours: 6,
      deadlines: computeDeadlineCountdowns(),
      storePolicyFeeds: [],
      mirzaComplianceCommits: [],
      sotaTechSignals: [],
      npmPackageWatch: [],
      competitorWatch: [],
      competitorAlerts: [],
    };
  }
}

function computeDeadlineCountdowns() {
  const now = Date.now();
  return STORE_DEADLINES_2026_2027.map((d) => {
    const targetMs = Date.parse(`${d.date}T00:00:00Z`);
    const daysRemaining = Math.ceil((targetMs - now) / (1000 * 60 * 60 * 24));
    return {
      ...d,
      daysRemaining,
      status: daysRemaining <= 0 ? 'enforced' : daysRemaining <= 90 ? 'imminent' : 'upcoming',
    };
  });
}

export async function runIntelligenceSweep() {
  const prev = loadRadarState();
  const prevCompById = new Map((prev.competitorWatch || []).map((c) => [c.id, c]));
  const alerts = [...(prev.competitorAlerts || [])];

  // 1. Store Policy Feeds (Apple Developer News + Android Developers Blog + mjmirza/app-store-compliance commits)
  const storePolicyFeeds = [];
  const mirzaComplianceCommits = [];

  await Promise.allSettled([
    httpGetText('https://developer.apple.com/news/rss/news.rss').then((r) => {
      if (r.status === 200) {
        for (const it of parseRssItems(r.text, 6)) {
          storePolicyFeeds.push({ source: 'Apple Developer News', ...it });
        }
      }
    }),
    httpGetText('https://android-developers.googleblog.com/feeds/posts/default?alt=rss').then((r) => {
      if (r.status === 200) {
        for (const it of parseRssItems(r.text, 6)) {
          storePolicyFeeds.push({ source: 'Android Developers Blog', ...it });
        }
      }
    }),
    httpGetText('https://api.github.com/repos/mjmirza/app-store-compliance/commits?per_page=8').then((r) => {
      if (r.status === 200) {
        const list = JSON.parse(r.text);
        if (Array.isArray(list)) {
          for (const c of list) {
            mirzaComplianceCommits.push({
              sha: c.sha?.slice(0, 7),
              message: c.commit?.message?.split('\n')[0] || '',
              date: c.commit?.author?.date || '',
              url: c.html_url || '',
            });
          }
        }
      }
    }),
  ]);

  // 2. SOTA Tech & AI Engineering Signals (HN AI/Dev + arXiv cs.SE/cs.AI + NPM Stack Version Drift)
  const sotaTechSignals = [];
  const npmPackageWatch = [];
  let localPkgDeps = {};
  try {
    const matrixPkg = JSON.parse(fs.readFileSync(path.join(MATRIX_ROOT, 'package.json'), 'utf8'));
    localPkgDeps = { ...matrixPkg.dependencies, ...matrixPkg.devDependencies };
  } catch {}

  await Promise.allSettled([
    httpGetText('https://hn.algolia.com/api/v1/search?query=AI%20agent%20WebGPU%20coding&tags=story&hitsPerPage=6').then((r) => {
      if (r.status === 200) {
        const json = JSON.parse(r.text);
        for (const h of json.hits || []) {
          if (h.title) {
            sotaTechSignals.push({
              source: 'Hacker News AI/Dev',
              title: h.title,
              url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
              publishedAt: h.created_at || '',
              points: h.points || 0,
            });
          }
        }
      }
    }),
    httpGetText('https://export.arxiv.org/rss/cs.SE').then((r) => {
      if (r.status === 200) {
        for (const it of parseRssItems(r.text, 5)) {
          sotaTechSignals.push({ source: 'arXiv cs.SE (Software Eng)', ...it });
        }
      }
    }),
    ...TRACKED_NPM_STACK.map((pkgName) =>
      httpGetText(`https://registry.npmjs.org/${encodeURIComponent(pkgName)}/latest`).then((r) => {
        if (r.status === 200) {
          const json = JSON.parse(r.text);
          const installed = localPkgDeps[pkgName] || 'not installed';
          const latest = json.version || '';
          npmPackageWatch.push({
            package: pkgName,
            installed,
            latest,
            upToDate: installed.includes(latest.split('.')[0]),
          });
        }
      })
    ),
  ]);

  // 3. Competitor Feature & Pricing Watchdog (Live URL probe + price/keyword diffing)
  const competitorWatch = [];
  await Promise.allSettled(
    COMPETITOR_WATCHLIST.map(async (comp) => {
      try {
        const res = await httpGetText(comp.url, 8000);
        const sig = extractDollarSignals(res.text);
        const old = prevCompById.get(comp.id);
        const oldPricesKey = (old?.detectedPrices || []).join(',');
        const newPricesKey = sig.prices.join(',');
        const priceDiffDetected = Boolean(old?.detectedPrices?.length && newPricesKey && oldPricesKey !== newPricesKey);

        if (priceDiffDetected) {
          alerts.unshift({
            id: `alert_${comp.id}_${Date.now()}`,
            competitor: comp.name,
            appId: comp.appId,
            type: 'price_or_tier_shift',
            detectedAt: new Date().toISOString(),
            summary: `${comp.name} live pricing tokens changed from [${oldPricesKey}] to [${newPricesKey}]`,
            url: comp.url,
          });
        }

        competitorWatch.push({
          ...comp,
          httpStatus: res.status,
          detectedPrices: sig.prices,
          detectedKeywords: sig.keywords,
          priceDiffDetected,
          checkedAt: new Date().toISOString(),
        });
      } catch (err) {
        competitorWatch.push({
          ...comp,
          httpStatus: 0,
          error: err.message,
          detectedPrices: prevCompById.get(comp.id)?.detectedPrices || [],
          detectedKeywords: prevCompById.get(comp.id)?.detectedKeywords || [],
          priceDiffDetected: false,
          checkedAt: new Date().toISOString(),
        });
      }
    })
  );

  const nextState = {
    lastSweepAt: new Date().toISOString(),
    scheduleHours: 6,
    deadlines: computeDeadlineCountdowns(),
    storePolicyFeeds: storePolicyFeeds.length > 0 ? storePolicyFeeds : prev.storePolicyFeeds || [],
    mirzaComplianceCommits: mirzaComplianceCommits.length > 0 ? mirzaComplianceCommits : prev.mirzaComplianceCommits || [],
    sotaTechSignals: sotaTechSignals.length > 0 ? sotaTechSignals : prev.sotaTechSignals || [],
    npmPackageWatch: npmPackageWatch.length > 0 ? npmPackageWatch : prev.npmPackageWatch || [],
    competitorWatch,
    competitorAlerts: alerts.slice(0, 30),
  };

  fs.writeFileSync(RADAR_STATE_FILE, JSON.stringify(nextState, null, 2));
  return nextState;
}

let radarTimer = null;

export function startIntelligenceRadarScheduler(intervalHours = 6) {
  if (radarTimer) return;
  const intervalMs = intervalHours * 60 * 60 * 1000;

  // Non-blocking startup check if cache is missing or older than interval
  const cur = loadRadarState();
  const ageMs = cur.lastSweepAt ? Date.now() - Date.parse(cur.lastSweepAt) : Infinity;
  if (ageMs > intervalMs) {
    setTimeout(() => {
      runIntelligenceSweep().catch(() => {});
    }, 4000);
  }

  radarTimer = setInterval(() => {
    runIntelligenceSweep().catch(() => {});
  }, intervalMs);
  if (typeof radarTimer.unref === 'function') radarTimer.unref();
}
