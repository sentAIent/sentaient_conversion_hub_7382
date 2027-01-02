import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { evaluateCategoryBenchmark } from './categoryBenchmarks.mjs';
import {
  loadClients,
  upsertClientWorkspace,
  addTargetToClient,
  updateClientTarget,
  applyDiscoveredGitHubRepos,
} from './clientWorkspaces.mjs';
import {
  getGitHubAuthStatus,
  saveGitHubCredentials,
  discoverGitHubRepos,
  syncGitHubRepoToCache,
} from './githubScanner.mjs';
import {
  analyzeGitForensics,
  restoreClobberedScopes,
  installMonorepoCollisionShield,
} from './gitForensicsAgent.mjs';
import {
  getCompetitiveIntelligence,
  addCustomCompetitor,
} from './competitiveIntelligence.mjs';
import { runTierAAutoFix, createTierAGitHubPR } from './readinessAutoFixer.mjs';
import {
  evaluateMirzaComplianceChecks,
  saveAttestationFile,
  ATTESTATION_DEFS,
} from './storeComplianceDeepChecks.mjs';
import {
  loadRadarState,
  runIntelligenceSweep,
  startIntelligenceRadarScheduler,
} from './intelligenceRadar.mjs';
import {
  getStripeStatus,
  saveStripeCredentials,
  loadCatalog,
  upsertCatalogItem,
  syncItemWithStripe,
  syncAllWithStripe,
  createCheckoutSession,
  verifyCheckoutSession,
} from './stripeManager.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MATRIX_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(MATRIX_ROOT, '..');
const CRASHES_FILE = path.join(__dirname, 'crashes.json');
const PORT = Number(process.env.MATRIX_PORT || 5176);

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function checkBinary(bin) {
  try {
    const { stdout } = await execFileAsync('which', [bin]);
    return { available: true, path: stdout.trim() };
  } catch {
    return { available: false, path: null };
  }
}

const SKIP_WALK_DIRS = new Set([
  'node_modules', 'vendor', 'dist', 'build', 'out', '_next', '.github-scan-cache', 'coverage', 'Pods', 'testenv', 'venv',
  '__pycache__', 'fincept_analytics', 'FinceptTerminal_reference', 'tile_cache', 'Crucix',
  'osiris', 'ruview', 'moneyprinterturbo', 'open-seo', 'openmontage', 'short-video-generator-AI',
  'general-legal-mcp', 'contract-risk-auditor', 'tmp_awesome_llm_apps', 'allama-repo',
  'archive', 'scratch', 'react_backup', 'backups_perfect', 'public_html_backup',
  'playwright-report', 'test-results', 'tmp_npm', 'images', 'avatars', 'audio', 'sounds', 'vendor',
]);

function walkFiles(dir, exts = ['.js', '.jsx', '.ts', '.tsx'], maxFiles = 400, results = []) {
  if (!fs.existsSync(dir) || results.length >= maxFiles) return results;
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    if (results.length >= maxFiles) break;
    if (entry.name.startsWith('.') || SKIP_WALK_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, maxFiles, results);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function runZeroMockScan(targetDir) {
  const scanRoot = fs.existsSync(targetDir) ? targetDir : path.join(MATRIX_ROOT, 'src');
  const files = walkFiles(scanRoot);
  const findings = {
    timers: [],
    mocks: [],
    todos: [],
    deadButtons: [],
  };

  for (const file of files) {
    const rel = path.relative(WORKSPACE_ROOT, file);
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');

    lines.forEach((line, idx) => {
      const lineNum = idx + 1;
      if (/\b(setTimeout|setInterval)\s*\(/.test(line)) {
        findings.timers.push({ file: rel, line: lineNum, snippet: line.trim().slice(0, 100) });
      }
      if (/\b(MOCK_|mockData|dummyData|fake[A-Z]\w*)/.test(line)) {
        findings.mocks.push({ file: rel, line: lineNum, snippet: line.trim().slice(0, 100) });
      }
      if (/\/\/\s*(TODO|FIXME)\b/.test(line)) {
        findings.todos.push({ file: rel, line: lineNum, snippet: line.trim().slice(0, 100) });
      }
    });

    for (const m of content.matchAll(/<button\b([^>]*)>/gs)) {
      const attrs = m[1];
      if (!attrs.includes('onClick') && !attrs.includes('submit') && !attrs.includes('disabled')) {
        const lineNum = content.slice(0, m.index).split('\n').length;
        findings.deadButtons.push({ file: rel, line: lineNum });
      }
    }
  }

  return {
    scannedRoot: path.relative(WORKSPACE_ROOT, scanRoot) || 'matrix/src',
    filesScanned: files.length,
    counts: {
      timers: findings.timers.length,
      mocks: findings.mocks.length,
      todos: findings.todos.length,
      deadButtons: findings.deadButtons.length,
    },
    findings: {
      timers: findings.timers.slice(0, 25),
      mocks: findings.mocks.slice(0, 25),
      todos: findings.todos.slice(0, 25),
      deadButtons: findings.deadButtons.slice(0, 25),
    },
    clean: findings.mocks.length === 0 && findings.deadButtons.length === 0,
    timestamp: new Date().toISOString(),
  };
}

function readOptionalFile(relPath) {
  const full = path.join(WORKSPACE_ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  try {
    return fs.readFileSync(full, 'utf8');
  } catch {
    return null;
  }
}

function runStoreComplianceAudit() {
  const pkgRaw = readOptionalFile('package.json');
  const pkg = pkgRaw ? JSON.parse(pkgRaw) : {};
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };

  const buildGradle = readOptionalFile('android/app/build.gradle') || readOptionalFile('android/variables.gradle') || '';
  const infoPlist = readOptionalFile('ios/App/App/Info.plist') || '';
  const privacyManifest = readOptionalFile('ios/App/App/PrivacyInfo.xcprivacy');
  const aasa = readOptionalFile('public/.well-known/apple-app-site-association');
  const assetLinks = readOptionalFile('public/.well-known/assetlinks.json');
  const capConfig = readOptionalFile('capacitor.config.json') || readOptionalFile('capacitor.config.ts');

  const sdkMatch = buildGradle.match(/(?:targetSdkVersion|targetSdk)\s*[=:]?\s*(\d+)/);
  const compileMatch = buildGradle.match(/(?:compileSdkVersion|compileSdk)\s*[=:]?\s*(\d+)/);
  const targetSdk = sdkMatch ? Number(sdkMatch[1]) : null;
  const compileSdk = compileMatch ? Number(compileMatch[1]) : null;

  const hasRevenueCat = Boolean(deps['@revenuecat/purchases-capacitor']);
  const hasAuthDelete = Boolean(
    fs.existsSync(path.join(WORKSPACE_ROOT, 'src/components/NukeDataButton.jsx')) ||
    (readOptionalFile('src/contexts/AuthContext.jsx') || '').toLowerCase().includes('delete')
  );

  const hasMicDesc = infoPlist.includes('NSMicrophoneUsageDescription');
  const hasCamDesc = infoPlist.includes('NSCameraUsageDescription');

  const rules = [
    {
      id: 'rule_iap',
      platform: 'Apple App Store',
      guideline: 'Guideline 3.1.1 (In-App Purchase / StoreKit 2)',
      status: hasRevenueCat ? 'pass' : 'warn',
      desc: hasRevenueCat
        ? 'Detected @revenuecat/purchases-capacitor in package.json for native StoreKit 2 billing.'
        : 'No native IAP SDK (@revenuecat/purchases-capacitor) detected in root package.json.',
      fix: hasRevenueCat ? 'RevenueCat Capacitor bridge installed.' : 'Install @revenuecat/purchases-capacitor for digital goods on iOS.',
    },
    {
      id: 'rule_delete_account',
      platform: 'Apple App Store',
      guideline: 'Guideline 5.1.1(v) (Account Deletion)',
      status: hasAuthDelete ? 'pass' : 'fail',
      desc: hasAuthDelete
        ? 'User data / account deletion handler found (NukeDataButton / AuthContext).'
        : 'No in-app account deletion control found.',
      fix: hasAuthDelete ? 'Account deletion control verified in workspace.' : 'Add an in-app account deletion endpoint and UI button.',
    },
    {
      id: 'rule_plist',
      platform: 'Apple App Store',
      guideline: 'Info.plist Permissions & PrivacyInfo.xcprivacy',
      status: privacyManifest ? 'pass' : infoPlist ? 'warn' : 'fail',
      desc: `Info.plist: ${infoPlist ? 'present' : 'missing'} (Mic: ${hasMicDesc ? 'yes' : 'no'}, Cam: ${hasCamDesc ? 'yes' : 'no'}) | PrivacyInfo.xcprivacy: ${privacyManifest ? 'present' : 'missing'}.`,
      fix: privacyManifest ? 'PrivacyInfo.xcprivacy found in ios/App/App/.' : 'Export PrivacyInfo.xcprivacy from App Store Compliance Cockpit into ios/App/App/.',
    },
    {
      id: 'rule_android_sdk',
      platform: 'Google Play Store',
      guideline: 'Target SDK 35+ Compliance',
      status: targetSdk && targetSdk >= 35 ? 'pass' : targetSdk ? 'warn' : 'fail',
      desc: targetSdk
        ? `android/app/build.gradle reports targetSdk=${targetSdk}, compileSdk=${compileSdk || 'unknown'}.`
        : 'Could not read targetSdkVersion from android/app/build.gradle.',
      fix: targetSdk && targetSdk >= 35 ? `Target SDK ${targetSdk} meets Google Play 2025/2026 requirements.` : 'Update targetSdkVersion & compileSdkVersion to 35+ in android/variables.gradle.',
    },
    {
      id: 'rule_universal_links',
      platform: 'Apple & Google',
      guideline: 'Universal Links & App Links (.well-known)',
      status: aasa && assetLinks ? 'pass' : aasa || assetLinks ? 'warn' : 'fail',
      desc: `AASA: ${aasa ? 'present' : 'missing'} | assetlinks.json: ${assetLinks ? 'present' : 'missing'} | Capacitor config: ${capConfig ? 'present' : 'missing'}.`,
      fix: aasa && assetLinks ? 'Both deep-link manifests exist in public/.well-known/.' : 'Generate and place apple-app-site-association & assetlinks.json in public/.well-known/.',
    },
  ];

  const passCount = rules.filter((r) => r.status === 'pass').length;
  return {
    rules,
    summary: {
      passCount,
      total: rules.length,
      scorePct: Math.round((passCount / rules.length) * 100),
      targetSdk,
      compileSdk,
      hasCapacitor: Boolean(capConfig),
    },
    timestamp: new Date().toISOString(),
  };
}

async function analyzeRepository(repoUrl) {
  const trimmed = (repoUrl || '').trim();
  const ghMatch = trimmed.match(/github\.com\/([^/]+)\/([^/#?]+)/i);

  if (!ghMatch) {
    // Analyze local workspace
    const pkgRaw = readOptionalFile('package.json');
    const pkg = pkgRaw ? JSON.parse(pkgRaw) : {};
    const files = walkFiles(path.join(WORKSPACE_ROOT, 'src'));
    return {
      source: 'local-workspace',
      repository: WORKSPACE_ROOT,
      totalFiles: files.length,
      framework: pkg.dependencies?.next ? 'Next.js' : pkg.dependencies?.vite || pkg.devDependencies?.vite ? 'Vite + React' : 'JavaScript',
      coreDependencies: Object.keys(pkg.dependencies || {}).slice(0, 18),
      routingMap: files
        .filter((f) => f.includes('/pages/') || f.includes('Routes'))
        .slice(0, 12)
        .reduce((acc, f) => {
          const rel = path.relative(WORKSPACE_ROOT, f);
          acc[`/${path.basename(f, path.extname(f)).toLowerCase()}`] = rel;
          return acc;
        }, {}),
      keyArchitecturalPatterns: [
        `Local workspace scan found ${files.length} source files under src/.`,
        `Package "${pkg.name || 'unknown'}" v${pkg.version || '0.0.0'} with ${Object.keys(pkg.dependencies || {}).length} dependencies.`,
      ],
    };
  }

  const owner = ghMatch[1];
  const repo = ghMatch[2].replace(/\.git$/, '');
  const headers = { 'User-Agent': 'Matrix-Agent-Studio/1.0', Accept: 'application/vnd.github+json' };

  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
  if (!repoRes.ok) {
    throw new Error(`GitHub API returned ${repoRes.status} for ${owner}/${repo}`);
  }
  const repoMeta = await repoRes.json();
  const branch = repoMeta.default_branch || 'main';

  const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`, { headers });
  const treeData = treeRes.ok ? await treeRes.json() : { tree: [] };
  const treeFiles = (treeData.tree || []).filter((t) => t.type === 'blob').map((t) => t.path);

  let pkgDeps = [];
  if (treeFiles.includes('package.json')) {
    const pkgRes = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/package.json`, { headers });
    if (pkgRes.ok) {
      const pkg = await pkgRes.json();
      pkgDeps = Object.keys(pkg.dependencies || {}).slice(0, 20);
    }
  }

  const routeFiles = treeFiles.filter((p) => /(pages|routes|app)\//i.test(p)).slice(0, 12);
  const routingMap = {};
  for (const rf of routeFiles) {
    routingMap[`/${rf}`] = rf;
  }

  return {
    source: 'github-api',
    repository: `${owner}/${repo}`,
    description: repoMeta.description,
    stars: repoMeta.stargazers_count,
    language: repoMeta.language,
    totalFiles: treeFiles.length,
    framework: pkgDeps.includes('next') ? 'Next.js' : pkgDeps.includes('react') ? 'React' : repoMeta.language || 'Unknown',
    coreDependencies: pkgDeps,
    routingMap,
    keyArchitecturalPatterns: [
      `Default branch "${branch}" contains ${treeFiles.length} tracked files.`,
      `Primary language: ${repoMeta.language || 'N/A'} (${repoMeta.stargazers_count} stars).`,
      pkgDeps.length ? `Detected ${pkgDeps.length} npm dependencies in package.json.` : 'No root package.json detected.',
    ],
  };
}

async function auditLiveSeoUrl(targetUrl) {
  const start = Date.now();
  const res = await fetch(targetUrl, {
    headers: { 'User-Agent': 'Matrix-SEO-Auditor/1.0' },
    redirect: 'follow',
  });
  const html = await res.text();
  const latencyMs = Date.now() - start;

  const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i);
  const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i);
  const ogImage = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i);
  const jsonLdMatches = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const imgTags = [...html.matchAll(/<img\b([^>]*)>/gi)];
  const imgsMissingAlt = imgTags.filter((m) => !/\balt\s*=\s*["'][^"']+["']/i.test(m[1])).length;

  return {
    url: res.url,
    status: res.status,
    latencyMs,
    bytes: Buffer.byteLength(html, 'utf8'),
    title: titleMatch ? titleMatch[1].trim() : null,
    description: descMatch ? descMatch[1].trim() : null,
    canonical: canonicalMatch ? canonicalMatch[1].trim() : null,
    ogTitle: ogTitle ? ogTitle[1].trim() : null,
    ogImage: ogImage ? ogImage[1].trim() : null,
    jsonLdCount: jsonLdMatches.length,
    h1Count: h1Matches.length,
    totalImages: imgTags.length,
    imgsMissingAlt,
    timestamp: new Date().toISOString(),
  };
}

async function syncStandardsFeeds() {
  const feeds = [
    { name: 'Apple Developer News', url: 'https://developer.apple.com/news/rss/news.rss' },
    { name: 'Google Search Central', url: 'https://developers.google.com/search/blog/atom.xml' },
  ];

  const items = [];
  const errors = [];

  for (const feed of feeds) {
    try {
      const res = await fetch(feed.url, { headers: { 'User-Agent': 'Matrix-Standards-Radar/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const entries = [...xml.matchAll(/<(?:item|entry)>([\s\S]*?)<\/(?:item|entry)>/gi)].slice(0, 3);
      for (const entry of entries) {
        const block = entry[1];
        const title = (block.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i)?.[1] || '').trim();
        const date = (block.match(/<(?:pubDate|updated|published)[^>]*>([\s\S]*?)<\/(?:pubDate|updated|published)>/i)?.[1] || '').trim();
        const link = (block.match(/<link[^>]*href=["']([^"']+)["']/i)?.[1] || block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] || '').trim();
        if (title) {
          items.push({
            id: `live_${items.length + 1}`,
            source: `${feed.name}${date ? ` (${date.slice(0, 16)})` : ''}`,
            title,
            impact: feed.name.includes('Apple') ? 'App Store / iOS' : 'Search / Web Vitals',
            status: 'synced',
            actionTaken: link ? `Live feed item retrieved: ${link}` : 'Retrieved from live RSS feed.',
          });
        }
      }
    } catch (err) {
      errors.push(`${feed.name}: ${err.message}`);
    }
  }

  return { items, errors, syncedAt: new Date().toISOString() };
}

function loadCrashes() {
  if (!fs.existsSync(CRASHES_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(CRASHES_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveCrashes(list) {
  fs.writeFileSync(CRASHES_FILE, JSON.stringify(list, null, 2));
}

function lookupStackSnippet(stackText) {
  const match = (stackText || '').match(/([\w./-]+\.(?:jsx?|tsx?|kt|swift)):(\d+)/);
  if (!match) return null;
  const relFile = match[1];
  const targetLine = Number(match[2]);
  const candidates = [
    path.join(MATRIX_ROOT, relFile),
    path.join(WORKSPACE_ROOT, relFile),
    path.join(MATRIX_ROOT, 'src/components', path.basename(relFile)),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) return null;
  const lines = fs.readFileSync(found, 'utf8').split('\n');
  const start = Math.max(0, targetLine - 3);
  const end = Math.min(lines.length, targetLine + 2);
  return {
    file: path.relative(WORKSPACE_ROOT, found),
    line: targetLine,
    snippet: lines.slice(start, end).map((l, i) => `${start + i + 1}: ${l}`).join('\n'),
  };
}

const PORTFOLIO_TARGETS = [
  { id: 'sentaient-web', name: 'sentaient.com (Main WebApp / Website / 3D Hub)', dir: '.', extraDirs: [], publicDir: 'public', type: 'Flagship Web + Mobile' },
  { id: 'matrix', name: 'Matrix (Autonomous Engineering Lab)', dir: 'matrix', extraDirs: [], publicDir: 'matrix/public', type: 'WebApp / AI Dev Lab' },
  { id: 'autopilot', name: 'AutoPilot (Marketing Studio — Web + Mobile)', dir: 'autopilot', extraDirs: ['autopilot-mobile'], publicDir: 'autopilot/public', type: 'Web + Mobile Suite' },
  { id: 'fantasy-quant', name: 'FantasyQuant (Sports Quant — Web + Mobile)', dir: 'fantasy-quant', extraDirs: ['fantasy-quant-mobile'], publicDir: 'fantasy-quant/public', type: 'Web + Mobile Suite' },
  { id: 'pyramid', name: 'Pyramid (Autonomous Profit Engine)', dir: 'pyramid', extraDirs: ['pyramid/frontend', 'pyramid/backend'], publicDir: 'pyramid/frontend/public', type: 'AI Executive App' },
  { id: 'liquid', name: 'Liquid (Autonomous Accounting, Tax & Crypto)', dir: 'finance_app', extraDirs: [], publicDir: 'finance_app/public', type: 'FinTech + Web3 App' },
  { id: 'contango', name: 'Contango (Algorithmic Trading & Quant)', dir: 'lim_clone', extraDirs: ['lim_clone/frontend', 'lim_clone/backend_python', 'lim_clone/backend_go'], publicDir: 'lim_clone/frontend/public', type: 'Quant Trading Suite' },
  { id: 'icebreaker', name: 'Icebreaker (Social & Merchant Suite)', dir: 'icebreaker', extraDirs: ['icebreaker/mobile', 'icebreaker/b2b-portal'], publicDir: 'public/icebreaker', type: 'Web + Mobile Suite' },
  { id: 'maya', name: 'Maya (Empathetic AI Avatar)', dir: 'maya', extraDirs: ['public/maya'], publicDir: 'public/maya', type: 'AI Companion' },
  { id: 'legaleagle', name: 'Legal Eagle (AI Contract Defense)', dir: 'legaleagle', extraDirs: [], publicDir: 'legaleagle/public', type: 'LegalTech App' },
  { id: 'lightspeed', name: 'LightSpeed (Autonomous AI CTO & Cloud)', dir: 'lightspeed', extraDirs: [], publicDir: 'lightspeed/public', type: 'Cloud / Infra App' },
  { id: 'sphinx', name: 'Sphinx (Global Threat & Asset Intel)', dir: 'sphinx', extraDirs: [], publicDir: 'sphinx/public', type: 'Security / Intel App' },
  { id: 'elevate', name: 'Elevate (3D Freeride Snowboard & Mountain)', dir: 'snowboarders-paradise', extraDirs: [], publicDir: 'snowboarders-paradise/public', type: '3D Sports + Companion' },
  { id: 'mindwave', name: 'MindWave (Brainwave & Sound Healing)', dir: 'mindwave', extraDirs: ['binaural-beats'], publicDir: 'public/binaural-beats', type: 'Wellness + Audio App' },
  { id: 'interstellar', name: 'Interstellar (Galactic Strategy Game)', dir: 'public/interstellar-game', extraDirs: ['interstellar', 'src/pages/interstellar'], publicDir: 'public/interstellar-game', type: '3D WebGL Game' },
];

let activeScanRoot = WORKSPACE_ROOT;

function findFirstExisting(baseDirs, candidates) {
  const dirs = Array.isArray(baseDirs) ? baseDirs : [baseDirs];
  for (const d of dirs) {
    if (!d) continue;
    for (const rel of candidates) {
      const full = path.join(d, rel);
      if (fs.existsSync(full)) return { rel: path.relative(activeScanRoot, full) || rel, full };
    }
  }
  return null;
}

function readIfExists(fullPath) {
  if (!fullPath || !fs.existsSync(fullPath)) return '';
  try {
    return fs.readFileSync(fullPath, 'utf8');
  } catch {
    return '';
  }
}

function scanDirText(dirsInput, pattern, maxFiles = 300) {
  const dirs = Array.isArray(dirsInput) ? dirsInput : [dirsInput];
  for (const dir of dirs) {
    if (!dir || !fs.existsSync(dir)) continue;
    const files = walkFiles(dir, ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.sql', '.py', '.go', '.json', '.md', '.xml', '.plist', '.gradle'], maxFiles);
    for (const f of files) {
      try {
        if (fs.statSync(f).size > 512 * 1024) continue;
        const content = fs.readFileSync(f, 'utf8');
        if (pattern.test(content)) return path.relative(activeScanRoot, f);
      } catch {}
    }
  }
  return false;
}

function evaluateSingleTarget(target, rootOverride = WORKSPACE_ROOT, scanMeta = { mode: 'local' }) {
  const prevRoot = activeScanRoot;
  activeScanRoot = rootOverride;
  try {
  const isStandaloneGithub =
    scanMeta?.mode === 'github' && (!target.githubSubdir || target.githubSubdir === '.');
  const relDir = scanMeta?.mode === 'github' ? (target.githubSubdir || '.') : target.dir;
  const relExtraDirs = isStandaloneGithub ? [] : (target.extraDirs || []);
  const relConfigDirs = isStandaloneGithub ? [] : (target.configDirs || []);
  const relPubDir = isStandaloneGithub ? 'public' : target.publicDir;

  const primaryDir = path.join(rootOverride, relDir);
  const primaryExists = fs.existsSync(primaryDir);
  const allBaseDirs = [primaryDir, ...relExtraDirs.map((d) => path.join(rootOverride, d))];
  const configBaseDirs = relConfigDirs.map((d) => path.join(rootOverride, d));
  const baseDir = Array.from(new Set([...allBaseDirs, ...configBaseDirs]));
  const pubDir = relPubDir ? Array.from(new Set([path.join(rootOverride, relPubDir), ...baseDir])) : baseDir;
  const srcDir = allBaseDirs.map((d) => (fs.existsSync(path.join(d, 'src')) ? path.join(d, 'src') : d));
  const dbAndWebScanDirs = !isStandaloneGithub && baseDir.includes(rootOverride)
    ? Array.from(
        new Set([
          ...baseDir.filter((d) => d !== rootOverride),
          ...['supabase', 'prisma', 'netlify', 'functions', 'server', 'scripts', ...(relDir === '.' ? ['src'] : [])]
            .map((sub) => path.join(rootOverride, sub))
            .filter((p) => fs.existsSync(p)),
        ])
      )
    : baseDir;
  const exists = allBaseDirs.some((d) => fs.existsSync(d));

  const pkgHits = baseDir
    .map((d) => findFirstExisting(d, ['package.json', 'mobile/package.json', 'admin-dashboard/package.json', 'backend/package.json']))
    .filter(Boolean);
  const pkgHit = pkgHits[0] || null;
  let pkg = { scripts: {}, dependencies: {}, devDependencies: {} };
  for (const ph of pkgHits) {
    try {
      const parsed = JSON.parse(readIfExists(ph.full) || '{}');
      pkg.scripts = { ...pkg.scripts, ...(parsed.scripts || {}) };
      pkg.dependencies = { ...pkg.dependencies, ...(parsed.dependencies || {}) };
      pkg.devDependencies = { ...pkg.devDependencies, ...(parsed.devDependencies || {}) };
    } catch {}
  }
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const depNames = Object.keys(deps).join(' ');

  const defaultHtmlCandidates = [
    'index.html',
    'public/index.html',
    'app/layout.tsx',
    'src/app/layout.tsx',
    'App.tsx',
    'App.js',
    'src/App.tsx',
    'src/App.jsx',
  ];
  const htmlHit =
    (target.entryHtml && (findFirstExisting(baseDir, [target.entryHtml]) || findFirstExisting(pubDir, [target.entryHtml])))
    || findFirstExisting(baseDir, defaultHtmlCandidates)
    || findFirstExisting(pubDir, defaultHtmlCandidates);
  const htmlContent = htmlHit ? readIfExists(htmlHit.full) : '';

  // Expo / React Native managed workflow config support (app.json / eas.json)
  const expoAppHit = findFirstExisting(baseDir, ['app.json', 'mobile/app.json', 'app.config.js']);
  const expoRaw = expoAppHit ? readIfExists(expoAppHit.full) : '';
  let expoCfg = null;
  try {
    if (expoAppHit?.full?.endsWith('.json') && expoRaw) expoCfg = JSON.parse(expoRaw)?.expo || null;
  } catch {}
  const easHit = findFirstExisting(baseDir, ['eas.json', 'mobile/eas.json']);
  const expoMajorMatch = String(deps['expo'] || '').match(/(\d{2})/);
  const expoSdkMajor = expoMajorMatch ? Number(expoMajorMatch[1]) : null;

  // 1. Apple App Store checks (2025-2026 Guidelines)
  const iosProjHit = findFirstExisting(baseDir, ['ios/App/App.xcodeproj', 'ios/App/App.xcworkspace', 'mobile/ios', 'ios'])
    || (expoCfg?.ios ? expoAppHit : null);
  const plistHit = findFirstExisting(baseDir, ['ios/App/App/Info.plist', 'mobile/ios/App/App/Info.plist', 'Info.plist'])
    || (expoCfg?.ios?.infoPlist ? expoAppHit : null);
  const plistRaw = (plistHit ? readIfExists(plistHit.full) : '') + '\n' + expoRaw;
  const hasPlistPerms = /NS(Camera|Microphone|PhotoLibrary|LocationWhenInUse|FaceID)UsageDescription/.test(plistRaw);
  const hasExportComp = /ITSAppUsesNonExemptEncryption|usesNonExemptEncryption/.test(plistRaw);
  const xcprivacyHit = findFirstExisting(baseDir, ['ios/App/App/PrivacyInfo.xcprivacy', 'ios/App/PrivacyInfo.xcprivacy', 'mobile/ios/App/App/PrivacyInfo.xcprivacy', 'PrivacyInfo.xcprivacy'])
    || (expoCfg?.ios?.privacyManifests ? expoAppHit : null);
  const hasIap = Boolean(deps['@revenuecat/purchases-capacitor'] || deps['react-native-purchases'] || deps['react-native-iap'] || deps['expo-in-app-purchases'] || deps['stripe'] || scanDirText(srcDir, /RevenueCat|StoreKit|Purchases\.configure|iap-service/i));
  const hasDeleteAcct = Boolean(scanDirText(srcDir, /deleteAccount|deleteUser|NukeDataButton|Delete Account|account-deletion-modal|api\/account\/delete/i));
  const hasAppleSignIn = Boolean(deps['expo-apple-authentication'] || scanDirText(srcDir, /OAuthProvider\(['"]apple\.com|signInWithApple|apple-auth|AppleAuthentication/i) || plistRaw.includes('com.apple.developer.applesignin'));
  const reviewNotesHit = findFirstExisting(baseDir, ['APP_STORE_REVIEW_NOTES.md', 'APP_STORE_REVIEW_NOTE.md', 'docs/APP_STORE_REVIEW_NOTES.md', 'docs/APP_STORE_SUBMISSION_GUIDE.md', 'APP_STORE_PLAY_STORE_GUIDE.md', 'fastlane/metadata/review_information/notes.txt']);
  const aasaHit = findFirstExisting(pubDir, ['.well-known/apple-app-site-association', 'public/.well-known/apple-app-site-association']) || findFirstExisting(baseDir, ['.well-known/apple-app-site-association', 'public/.well-known/apple-app-site-association']);
  const hasAiConsent512 = Boolean(scanDirText(srcDir, /LegalConsentModal|AIConsent|ai-consent|AIDisclosure|third.?party AI|prior permission/i));
  const hasAiModerationReport = Boolean(scanDirText(srcDir, /VisionModerator|reportAbuse|reportContent|flagContent|openAIReportModal|aiReportModal|AIContentReport|aiModeration|SafetySuite|api\/ai\/report/i));
  const noPlaceholderTodo = !scanDirText(srcDir, /lorem ipsum|\/\/\s*TODO\b/i);

  // 2. Google Play checks (2025-2026 Policies)
  const androidHit = findFirstExisting(baseDir, ['android/app/build.gradle', 'mobile/android/app/build.gradle', 'android'])
    || (expoCfg?.android ? expoAppHit : null);
  const gradleHit = findFirstExisting(baseDir, ['android/variables.gradle', 'android/app/build.gradle', 'mobile/android/variables.gradle']);
  const gradleRaw = gradleHit ? readIfExists(gradleHit.full) : '';
  const appGradleRaw = readIfExists(findFirstExisting(baseDir, ['android/app/build.gradle'])?.full);
  const rootGradleRaw = readIfExists(findFirstExisting(baseDir, ['android/build.gradle', 'mobile/android/build.gradle'])?.full);
  const sdkMatch = gradleRaw.match(/(?:targetSdkVersion|targetSdk)\s*[=:]?\s*(\d+)/);
  const targetSdk = sdkMatch ? Number(sdkMatch[1]) : (expoSdkMajor && expoSdkMajor >= 52 ? 36 : null);
  const manifestXmlHit = findFirstExisting(baseDir, ['android/app/src/main/AndroidManifest.xml', 'mobile/android/app/src/main/AndroidManifest.xml'])
    || (expoCfg?.android ? expoAppHit : null);
  const has16KbPageAlign = /useLegacyPackaging\s*=?\s*false/.test(appGradleRaw) || /gradle:(?:8\.(?:[5-9]|\d{2})|[9-9]\d*\.)/.test(rootGradleRaw) || Boolean(expoSdkMajor && expoSdkMajor >= 52) || !androidHit;
  const hasProguard = /minifyEnabled\s+true|proguardFiles/.test(appGradleRaw) || Boolean(easHit);
  const assetLinksHit = findFirstExisting(pubDir, ['.well-known/assetlinks.json', 'public/.well-known/assetlinks.json']) || findFirstExisting(baseDir, ['.well-known/assetlinks.json', 'public/.well-known/assetlinks.json']);
  const assetLinksRaw = assetLinksHit ? readIfExists(assetLinksHit.full) : '';
  const hasValidAssetLinks = Boolean(assetLinksHit && !assetLinksRaw.includes('REPLACE_WITH'));
  const asoDocHit = findFirstExisting(baseDir, ['ASO_METADATA.md', 'ASO_DOCS.md', 'ASO_STORE_LISTING.md', 'PLAY_STORE_DATA_SAFETY.md', 'GOOGLE_PLAY_DATA_SAFETY.md', 'DATA_SAFETY.md', 'docs/DATA_SAFETY.md', 'docs/DATA_SAFETY_GOOGLE_PLAY.md', 'APP_STORE_PLAY_STORE_GUIDE.md', 'google_data_safety.json', 'public/data-safety.json', 'public/data-safety.html']);
  const hasFastlane = Boolean(findFirstExisting(baseDir, ['fastlane', 'ios/fastlane', 'android/fastlane', 'eas.json', 'mobile/eas.json', '.github/workflows/mobile-release.yml', '.github/workflows/mobile-ci.yml']));
  const hasPlayIntegrity = Boolean(scanDirText(srcDir, /playIntegrity|AppCheck|recaptcha/i));
  const hasWebDeleteUrl = Boolean(findFirstExisting(pubDir, ['delete-account.html', 'account-deletion.html']) || scanDirText(dbAndWebScanDirs, /delete-account|account-deletion|NukeDataButton/i));

  // 3. Database Structure, Indexing, RLS & Hybrid Retrieval
  const schemaHit = findFirstExisting(baseDir, ['supabase/migrations', 'supabase_migrations_seed.sql', 'schema.sql', 'src/database/schema.sql', 'database.sql', 'prisma/schema.prisma', 'supabase']);
  const rlsHit = scanDirText(dbAndWebScanDirs, /ENABLE ROW LEVEL SECURITY|CREATE POLICY|rules_version/i);
  const indexHit = scanDirText(dbAndWebScanDirs, /CREATE\s+(?:UNIQUE\s+)?INDEX|@@index|FOREIGN KEY|REFERENCES/i);
  const poolingHit = scanDirText(dbAndWebScanDirs, /pool|pgbouncer|6543|max_connections/i);
  const localDbHit = Boolean(deps['rxdb'] || deps['dexie'] || deps['@capacitor/preferences'] || scanDirText(srcDir, /rxdb|indexedDB|LocalDB|localSyncStore/i));
  const hybridRagHit = Boolean(deps['@orama/orama'] || deps['mem0ai'] || scanDirText(srcDir, /bm25|hybrid|rerank|graphRAG|orama|pgvector/i));
  const mockHit = scanDirText(srcDir, /\bMOCK_[A-Z0-9_]+|mockData\b/);
  const gdprHit = Boolean(scanDirText(srcDir, /gdprParser|gdprZipParser|NukeDataButton|exportUserData|export-data|dataExport|exportUtils|user\/export/i));

  // 4. AI/LLM Model Switching, Routing & Cost Reduction
  const modelRouterHit = scanDirText(srcDir, /modelRouter|LLMRouterService|llmRouter|AISdkClient|DistributedComputeRouter|gemini-2\.5|gpt-4o-mini/i);
  const tieredRoutingHit = scanDirText(srcDir, /flash|mini|3B|selectedModelTier|model\s*=/i);
  const stickyCascadeHit = scanDirText(srcDir, /fallback|escalat|sticky|retry|circuit/i);
  const promptCachePrefixHit = scanDirText(srcDir, /promptCache|systemPrompt|prefix|cache_control/i);
  const localWebGpuHit = Boolean(deps['@mlc-ai/web-llm'] || deps['@xenova/transformers'] || scanDirText(srcDir, /CreateMLCEngine|web-llm|onnx/i));
  const semanticCacheHit = scanDirText(srcDir, /semanticCache|cosine|0\.9[2-5]|mem0|redis/i);
  const costTelemetryHit = Boolean(deps['langfuse'] || scanDirText(srcDir, /langfuse|token|creditsSaved|rateLimit/i));
  const guardrailsHit = Boolean(deps['dompurify'] || scanDirText(srcDir, /VisionModerator|DOMPurify|sanitize/i));
  const streamingHit = scanDirText(srcDir, /stream:\s*true|EventSource|ReadableStream|onChunk/i);

  // 5. WebApp Core Functionality & State-of-the-Art Features
  const hasBuildScript = Boolean(pkgHit && ((pkg.scripts?.build && (pkg.scripts?.dev || pkg.scripts?.start)) || (pkg.scripts?.start && (pkg.scripts?.web || pkg.scripts?.ios || deps['expo']))));
  const errorBoundaryHit = Boolean(deps['@sentry/react'] || deps['@sentry/nextjs'] || scanDirText(srcDir, /ErrorBoundary|componentDidCatch|CrashlyticsHotfixSentry/i) || findFirstExisting(baseDir, ['app/error.tsx', 'src/app/error.tsx', 'src/app/global-error.tsx']));
  const pwaHit = Boolean(findFirstExisting(pubDir, ['manifest.json', 'manifest.webmanifest', 'sw.js', 'offline.html']) || findFirstExisting(baseDir, ['src/app/~offline', 'app/~offline', 'src/app/manifest.ts', 'app/manifest.ts']) || deps['vite-plugin-pwa'] || deps['next-pwa'] || deps['@ducanh2912/next-pwa']);
  const lazySplitHit = scanDirText(srcDir, /React\.lazy|Suspense|next\/dynamic|\bimport\s*\(/);
  const realtimeHit = Boolean(deps['livekit-client'] || deps['@livekit/components-react'] || deps['socket.io-client'] || scanDirText(srcDir, /MultiplayerService|WebSocket|RTCPeerConnection/i));
  const webgl3dHit = Boolean(deps['three'] || deps['@gltf-transform/core'] || scanDirText(srcDir, /GLTFOptimizer|Canvas|WebGL/i));
  const i18nHit = Boolean(deps['i18next'] || deps['next-intl'] || scanDirText(srcDir, /GlobalLocalizationEngine|Localizable\.strings|dir=["']rtl|i18n/i));

  // 6. Website & Landing Page
  const hasViewport = /name=["']viewport["']/i.test(htmlContent) || htmlContent.includes('viewport') || Boolean(htmlHit && /(?:layout\.tsx|App\.(?:tsx|js))$/.test(htmlHit.rel));
  const conversionFlowHit = Boolean(scanDirText(srcDir, /Pricing|Checkout|stripe|Landing/i) || findFirstExisting(baseDir, ['src/pages/pricing.jsx', 'src/pages/checkout-success.jsx', 'app/pricing/page.tsx', 'src/app/pricing/page.tsx']));
  const deployCfgHit = findFirstExisting(baseDir, ['netlify.toml', 'vercel.json', '_redirects', 'public/_redirects', 'next.config.ts', 'next.config.mjs', 'next.config.js', 'coolify.json', 'render.yaml', 'apphosting.yaml']);
  const demoTrustHit = Boolean(scanDirText(srcDir, /InteractiveDeviceSimulator|TrustTransparencyHub|TrustHub|trust-hub|trust-transparency-hub|InteractiveTrustSimulator|Simulator|DemoHome/i));
  const perfAssetHit = /preconnect|preload|webp|woff2|GLTF|next\/font|font-geist/i.test(htmlContent) || Boolean(findFirstExisting(pubDir, ['fonts']));

  // 7. Marketing, SEO, GEO & Social
  const hasMetaDesc = /<meta[^>]+name=["']description["']|description\s*:/i.test(htmlContent) || Boolean(deps['react-helmet']);
  const hasOg = /property=["']og:|openGraph\s*:/i.test(htmlContent) || Boolean(findFirstExisting(baseDir, ['src/app/api/og', 'app/api/og']));
  const hasJsonLd = /application\/ld\+json/i.test(htmlContent) || Boolean(scanDirText(srcDir, /application\/ld\+json|schema\.org/i));
  const robotsFileHit = findFirstExisting(pubDir, ['robots.txt']) || findFirstExisting(baseDir, ['public/robots.txt', 'src/app/robots.ts', 'app/robots.ts', 'src/app/robots.txt/route.ts']);
  const hasRobots = Boolean(robotsFileHit);
  const hasSitemap = Boolean(findFirstExisting(pubDir, ['sitemap.xml']) || findFirstExisting(baseDir, ['public/sitemap.xml', 'src/app/sitemap.ts', 'app/sitemap.ts', 'src/app/sitemap.xml/route.ts']));
  const hasLlmsTxt = Boolean(findFirstExisting(pubDir, ['llms.txt']) || findFirstExisting(baseDir, ['public/llms.txt']));
  const robotsRaw = readIfExists(robotsFileHit?.full);
  const hasAiCrawlerRules = /GPTBot|ClaudeBot|Google-Extended|PerplexityBot|\*['"]?\s*\}/i.test(robotsRaw);
  const hasFaqOrProductSchema = /FAQPage|Product|HowTo|SoftwareApplication/i.test(htmlContent + (scanDirText(srcDir, /FAQPage|SoftwareApplication/i) || ''));
  const hasLcpImgGuard = /fetchpriority=|width=.*height=/i.test(htmlContent) || Boolean(scanDirText(srcDir, /next\/image|priority\b/));
  const viralShareHit = Boolean(findFirstExisting(baseDir, ['VIRAL_GROWTH_PLAYBOOK.md']) || scanDirText(srcDir, /ViralShareModal|ViralExporter|share/i));
  const analyticsHit = Boolean(deps['posthog-js'] || deps['react-ga4'] || scanDirText(srcDir, /ComprehensiveAnalytics|gtag|posthog|measurementId/i));

  // 8. Legal, Trust, Accessibility & Docs
  const hasPrivacy = Boolean(findFirstExisting(baseDir, ['privacy.html', 'privacy-policy.html', 'public/privacy.html', 'public/privacy-policy.html', 'src/pages/PrivacyTerms.jsx', 'app/privacy/page.tsx', 'src/app/privacy/page.tsx', 'src/app/compliance/page.tsx', 'app/compliance/page.tsx']));
  const hasTos = Boolean(findFirstExisting(baseDir, ['tos.html', 'terms.html', 'terms-of-service.html', 'public/tos.html', 'public/terms.html', 'public/terms-of-service.html', 'terms/index.html', 'src/pages/PrivacyTerms.jsx', 'src/pages/AccountAndLegal.jsx', 'app/terms/page.tsx', 'src/app/terms/page.tsx', 'src/app/compliance/page.tsx']));
  const cspHit = Boolean(findFirstExisting(pubDir, ['_headers']) || findFirstExisting(baseDir, ['_headers', 'src/app/api/csp-report']) || /Content-Security-Policy/i.test(htmlContent) || scanDirText(dbAndWebScanDirs, /Content-Security-Policy/i, 40));
  const a11yHit = scanDirText(srcDir, /aria-label|aria-live|role=|ComplianceSentry|WCAG/i) || (/aria-label|aria-live|role=/i.test(htmlContent) ? (htmlHit?.rel || 'entryHtml') : null);
  const docsHit = findFirstExisting(baseDir, ['README.md', 'MINDWAVE_README.md', 'AGENTS.md', 'APP_STORE_REVIEW_NOTES.md', 'docs/APP_STORE_REVIEW_NOTES.md']);

  // 9. DevOps, Testing & Evolving 2026+ Standards
  const testsHit = findFirstExisting(baseDir, ['tests', 'playwright.config.ts', 'playwright.config.js', 'src/__tests__']) || (pkg.scripts?.test ? { rel: 'package.json:test' } : null);
  const lintHit = findFirstExisting(baseDir, ['.eslintrc.json', '.eslintrc.cjs', '.eslintrc.js', 'eslint.config.mjs', 'eslint.config.js', '.oxlintrc.json', '.husky', '.husky/pre-commit']) || (pkg.scripts?.lint ? { rel: 'package.json:lint' } : null);
  const ciHit = findFirstExisting(baseDir, ['.github/workflows', 'netlify.toml', 'vercel.json']);
  const noDockerDep = !findFirstExisting(baseDir, ['docker-compose.yml', 'Dockerfile']) || Boolean(scanDirText(srcDir, /Zero-Docker|Bare-Metal/i));
  const standardsRadarHit = Boolean(
    findFirstExisting(baseDir, ['.github/workflows/policy-radar.yml', 'scripts/policy-radar.mjs', 'scripts/policy-radar.js', 'scripts/policy_radar.ts', 'backend/pyramid/policy_radar.py']) ||
    scanDirText(dbAndWebScanDirs, /SelfEvolvingStandardsRadar|PolicyRadar|policy[_-]radar|standards-sync/i)
  );
  const adversarialHit = Boolean(
    findFirstExisting(baseDir, ['.github/workflows/adversarial-review.yml', 'scripts/adversarial-review.mjs', 'scripts/adversarial-review.js', 'scripts/adversarialAudit.js', 'backend/tests/test_adversarial_zero_mock.py']) ||
    scanDirText(dbAndWebScanDirs, /AdversarialReviewHarness|AdversarialReviewRig|ZeroMockDataRig|adversarial[_-]?review|adversarialAudit|adversarial_zero_mock/i)
  );

  const sections = [
    {
      id: 'app_store',
      title: '1. Apple App Store (2026 Guaranteed Acceptance)',
      items: [
        { label: 'Native iOS Xcode project / wrapper', done: Boolean(iosProjHit), detail: iosProjHit ? iosProjHit.rel : 'Missing ios/ project' },
        { label: 'Info.plist privacy usage descriptions', done: hasPlistPerms, detail: plistHit ? (hasPlistPerms ? plistHit.rel : 'Info.plist missing NS*UsageDescription keys') : 'Missing Info.plist' },
        { label: 'PrivacyInfo.xcprivacy Required Reason API manifest', done: Boolean(xcprivacyHit), detail: xcprivacyHit ? xcprivacyHit.rel : 'Missing PrivacyInfo.xcprivacy' },
        { label: 'Guideline 3.1.1 StoreKit 2 / IAP SDK', done: hasIap, detail: hasIap ? 'RevenueCat / IAP / Stripe detected' : 'No IAP SDK in dependencies' },
        { label: 'Guideline 5.1.1(v) In-app Account Deletion', done: hasDeleteAcct, detail: hasDeleteAcct ? 'Account/data deletion handler found' : 'Missing in-app account deletion' },
        { label: 'Guideline 5.1.2(i) Third-party AI disclosure & consent', done: hasAiConsent512, detail: hasAiConsent512 ? 'AI data-sharing consent modal found' : 'Missing explicit prior AI data-sharing consent' },
        { label: 'Guideline 1.2 AI content moderation & reporting', done: hasAiModerationReport, detail: hasAiModerationReport ? 'Moderation / reporting flow found' : 'Missing user AI content reporting flow' },
        { label: 'Guideline 4.8 Sign in with Apple parity', done: hasAppleSignIn, detail: hasAppleSignIn ? 'Apple Sign-In / entitlement detected' : 'Missing Sign in with Apple' },
        { label: 'Guideline 2.1 Zero placeholder/TODO & Demo Notes', done: Boolean(reviewNotesHit) && noPlaceholderTodo, detail: reviewNotesHit ? (noPlaceholderTodo ? reviewNotesHit.rel : 'Contains TODO/lorem ipsum') : 'Missing APP_STORE_REVIEW_NOTES.md' },
        { label: 'Export Compliance (ITSAppUsesNonExemptEncryption)', done: hasExportComp, detail: hasExportComp ? 'Configured in Info.plist' : 'Missing ITSAppUsesNonExemptEncryption key' },
        { label: 'Universal Links (apple-app-site-association)', done: Boolean(aasaHit), detail: aasaHit ? aasaHit.rel : 'Missing AASA file' },
      ],
    },
    {
      id: 'google_play',
      title: '2. Google Play Console (2026 Guaranteed Acceptance)',
      items: [
        { label: 'Android Gradle native project', done: Boolean(androidHit), detail: androidHit ? androidHit.rel : 'Missing android/ Gradle project' },
        { label: 'Target SDK 35+ (36 req Aug 2026)', done: Boolean(targetSdk && targetSdk >= 35), detail: targetSdk ? `targetSdkVersion = ${targetSdk} (${targetSdk >= 36 ? '2026+ ready' : 'upgrade to 36 by Aug 2026'})` : 'targetSdk not found' },
        { label: '16 KB Memory Page Size alignment (May 2026 mandate)', done: has16KbPageAlign, detail: has16KbPageAlign ? 'useLegacyPackaging = false / compliant' : 'Set packagingOptions jniLibs useLegacyPackaging = false' },
        { label: 'AndroidManifest.xml permissions & config', done: Boolean(manifestXmlHit), detail: manifestXmlHit ? manifestXmlHit.rel : 'Missing AndroidManifest.xml' },
        { label: 'Play Billing / IAP integration', done: hasIap, detail: hasIap ? 'Billing SDK present' : 'Missing billing SDK' },
        { label: 'R8 / ProGuard release minification', done: hasProguard, detail: hasProguard ? 'minifyEnabled / proguard configured' : 'Release minification not enabled' },
        { label: 'Play Integrity / AppCheck anti-abuse', done: hasPlayIntegrity, detail: hasPlayIntegrity ? 'AppCheck / Play Integrity / reCAPTCHA found' : 'Missing Play Integrity / AppCheck' },
        { label: 'Web-based Account Deletion URL + In-app deletion', done: hasWebDeleteUrl && hasDeleteAcct, detail: hasWebDeleteUrl ? 'Web + in-app deletion verified' : 'Missing web account deletion URL' },
        { label: 'AI-Generated Content reporting & safety filter', done: hasAiModerationReport, detail: hasAiModerationReport ? 'AI content reporting present' : 'Missing Play AI content reporting' },
        { label: 'Verified App Links (assetlinks.json w/ SHA-256)', done: hasValidAssetLinks, detail: assetLinksHit ? (hasValidAssetLinks ? assetLinksHit.rel : 'Contains placeholder SHA-256') : 'Missing assetlinks.json' },
        { label: 'Data Safety, ASO Docs & Fastlane Tracks', done: Boolean(asoDocHit) && hasFastlane, detail: `ASO: ${asoDocHit ? 'yes' : 'no'}, Fastlane: ${hasFastlane ? 'yes' : 'no'}` },
      ],
    },
    {
      id: 'database_retrieval',
      title: '3. Database Structure, Indexing, RLS & Hybrid Retrieval',
      items: [
        { label: 'Relational SQL / Prisma / Supabase schema', done: Boolean(schemaHit), detail: schemaHit ? schemaHit.rel : 'Missing schema / migrations' },
        { label: 'Row-Level Security (RLS) & tenant isolation', done: Boolean(rlsHit), detail: rlsHit ? `Verified in ${rlsHit}` : 'No RLS / Firestore rules detected' },
        { label: 'Database indexing & foreign key constraints', done: Boolean(indexHit), detail: indexHit ? `Verified in ${indexHit}` : 'No explicit DB indexes/FKs detected' },
        { label: 'Connection pooling / PgBouncer readiness', done: Boolean(poolingHit), detail: poolingHit ? `Verified in ${poolingHit}` : 'No connection pooling config detected' },
        { label: 'Local-first offline DB / sync (RxDB/Dexie/Prefs)', done: localDbHit, detail: localDbHit ? 'Local-first persistence detected' : 'No local-first storage layer' },
        { label: 'Hybrid RAG (Dense Vector + Sparse BM25 + Rerank)', done: hybridRagHit, detail: hybridRagHit ? 'Hybrid RAG / Orama / BM25 detected' : 'Missing Hybrid BM25 + Vector retrieval' },
        { label: 'Zero-Mock production code (no MOCK_ arrays)', done: !mockHit, detail: mockHit ? `Mock residue found in ${mockHit}` : '0 MOCK_ constants in src/' },
        { label: 'GDPR / User data portability & export', done: gdprHit, detail: gdprHit ? 'GDPR export parser present' : 'Missing user data export' },
      ],
    },
    {
      id: 'ai_routing_cost',
      title: '4. AI/LLM Model Switching, Accuracy & Cost Reduction',
      items: [
        { label: 'Multi-provider AI/LLM router (Gemini/OpenAI/Local)', done: Boolean(modelRouterHit), detail: modelRouterHit ? `Verified in ${modelRouterHit}` : 'No multi-model router detected' },
        { label: 'Tiered model switching (fast/cheap vs. frontier)', done: Boolean(tieredRoutingHit), detail: tieredRoutingHit ? `Verified in ${tieredRoutingHit}` : 'No tiered model routing detected' },
        { label: 'Confidence escalation & sticky-session fallback', done: Boolean(stickyCascadeHit), detail: stickyCascadeHit ? `Verified in ${stickyCascadeHit}` : 'Missing confidence fallback / circuit breaker' },
        { label: 'Static prefix ordering for Provider Prompt Caching', done: Boolean(promptCachePrefixHit), detail: promptCachePrefixHit ? `Verified in ${promptCachePrefixHit}` : 'Missing static prefix prompt caching' },
        { label: 'Zero-cost Local WebGPU / ONNX inference fallback', done: localWebGpuHit, detail: localWebGpuHit ? 'WebLLM / Transformers.js / ONNX present' : 'No local browser inference fallback' },
        { label: 'Semantic cache (0.92-0.95 cosine similarity)', done: Boolean(semanticCacheHit), detail: semanticCacheHit ? `Verified in ${semanticCacheHit}` : 'No semantic cosine cache detected' },
        { label: 'Token / cost telemetry & budget guardrails', done: costTelemetryHit, detail: costTelemetryHit ? 'Langfuse / cost tracking detected' : 'No LLM cost telemetry detected' },
        { label: 'Prompt injection & content safety guardrails', done: guardrailsHit, detail: guardrailsHit ? 'DOMPurify / VisionModerator detected' : 'No input/output safety guardrails' },
        { label: 'Streaming / low-latency token UX', done: Boolean(streamingHit), detail: streamingHit ? `Verified in ${streamingHit}` : 'No streaming completion support' },
      ],
    },
    {
      id: 'webapp_features',
      title: '5. WebApp Core Functionality & SOTA Features',
      items: [
        { label: 'Valid package.json build & dev scripts', done: hasBuildScript, detail: pkgHit ? pkgHit.rel : 'Missing build/dev scripts' },
        { label: 'Global ErrorBoundary & crash telemetry', done: errorBoundaryHit, detail: errorBoundaryHit ? 'ErrorBoundary / Sentry / Crashlytics present' : 'Missing ErrorBoundary' },
        { label: 'PWA Offline Manifest & Service Worker', done: pwaHit, detail: pwaHit ? 'PWA manifest / SW present' : 'Missing PWA manifest/SW' },
        { label: 'Route-level code splitting (React.lazy / dynamic)', done: Boolean(lazySplitHit), detail: lazySplitHit ? `Verified in ${lazySplitHit}` : 'No lazy code splitting' },
        { label: 'Real-time voice / WebRTC / multiplayer', done: realtimeHit, detail: realtimeHit ? 'LiveKit / WebRTC / Realtime detected' : 'No real-time media/sync' },
        { label: '3D / WebGL / glTF-Transform asset pipeline', done: webgl3dHit, detail: webgl3dHit ? 'Three.js / glTF-Transform detected' : 'No 3D optimization pipeline' },
        { label: 'Multi-locale i18n & RTL layout support', done: i18nHit, detail: i18nHit ? 'Localization / RTL detected' : 'Missing i18n/RTL support' },
      ],
    },
    {
      id: 'website_landing',
      title: '6. Website & Landing Page Architecture',
      items: [
        { label: 'Entry HTML / App Router layout', done: Boolean(htmlHit), detail: htmlHit ? htmlHit.rel : 'Missing index.html / layout' },
        { label: 'Mobile-first responsive viewport', done: hasViewport, detail: hasViewport ? 'Viewport meta configured' : 'Missing viewport meta' },
        { label: 'LCP fetchpriority & CLS image dimension guards', done: hasLcpImgGuard, detail: hasLcpImgGuard ? 'LCP/CLS attributes found' : 'Missing fetchpriority/explicit image dimensions' },
        { label: 'Conversion Landing, Pricing & Stripe Checkout', done: conversionFlowHit, detail: conversionFlowHit ? 'Pricing / Checkout / Stripe detected' : 'Missing pricing/checkout flow' },
        { label: 'Edge hosting & SPA redirects config', done: Boolean(deployCfgHit), detail: deployCfgHit ? deployCfgHit.rel : 'Missing netlify.toml / vercel.json / _redirects' },
        { label: 'Interactive Simulator / Trust Hub', done: demoTrustHit, detail: demoTrustHit ? 'Interactive simulator / Trust hub present' : 'Missing interactive demo' },
        { label: 'Font preconnect & modern asset optimization', done: perfAssetHit, detail: perfAssetHit ? 'Font/asset optimization detected' : 'Missing preload/font optimization' },
      ],
    },
    {
      id: 'marketing_seo_geo',
      title: '7. Marketing, SEO, GEO (AI Search) & Social',
      items: [
        { label: 'Dynamic Title & Meta Description', done: hasMetaDesc, detail: hasMetaDesc ? 'Meta description / Helmet present' : 'Missing SEO meta description' },
        { label: 'OpenGraph & Twitter Social Cards', done: hasOg, detail: hasOg ? 'OpenGraph tags present' : 'Missing OG tags' },
        { label: 'Schema.org JSON-LD (FAQPage/SoftwareApp/Org)', done: hasJsonLd && Boolean(hasFaqOrProductSchema), detail: hasJsonLd ? 'JSON-LD structured data present' : 'Missing JSON-LD' },
        { label: 'robots.txt, sitemap.xml & AI bot rules (GPTBot/ClaudeBot)', done: hasRobots && hasSitemap && hasAiCrawlerRules, detail: `robots: ${hasRobots ? 'yes' : 'no'}, sitemap: ${hasSitemap ? 'yes' : 'no'}, AI bots: ${hasAiCrawlerRules ? 'yes' : 'no'}` },
        { label: 'GEO AI Search Citability (llms.txt)', done: hasLlmsTxt, detail: hasLlmsTxt ? 'llms.txt present' : 'Missing public/llms.txt' },
        { label: 'Viral Sharing & Referral Mechanics', done: viralShareHit, detail: viralShareHit ? 'Viral share modal / playbook present' : 'Missing viral share mechanics' },
        { label: 'Analytics & Conversion Attribution (GA4/PostHog)', done: analyticsHit, detail: analyticsHit ? 'PostHog / GA4 / Analytics detected' : 'Missing analytics instrumentation' },
      ],
    },
    {
      id: 'legal_docs',
      title: '8. Legal, Trust, Accessibility & Submission Docs',
      items: [
        { label: 'Privacy Policy route / standalone HTML', done: hasPrivacy, detail: hasPrivacy ? 'Privacy Policy found' : 'Missing Privacy Policy' },
        { label: 'Terms of Service (ToS) / EULA', done: hasTos, detail: hasTos ? 'Terms of Service found' : 'Missing ToS / EULA' },
        { label: 'Strict CSP & Security Headers (_headers)', done: cspHit, detail: cspHit ? 'CSP / _headers configured' : 'Missing CSP / _headers' },
        { label: 'WCAG 2.1/2.2 AA Accessibility semantics', done: Boolean(a11yHit), detail: a11yHit ? `Verified in ${a11yHit}` : 'No ARIA / WCAG audit detected' },
        { label: 'README / Submission & Agent Documentation', done: Boolean(docsHit), detail: docsHit ? docsHit.rel : 'Missing documentation' },
      ],
    },
    {
      id: 'devops_evolving',
      title: '9. DevOps, QA & Evolving 2026+ Standards',
      items: [
        { label: 'Automated Unit / E2E Test Suite', done: Boolean(testsHit), detail: testsHit ? testsHit.rel : 'Missing tests / Playwright config' },
        { label: 'ESLint / Prettier / Husky Quality Gate', done: Boolean(lintHit), detail: lintHit ? lintHit.rel : 'Missing lint config' },
        { label: 'CI/CD Pipeline (.github / deploy config)', done: Boolean(ciHit), detail: ciHit ? ciHit.rel : 'Missing CI/CD workflows' },
        { label: 'Bare-Metal / Edge-First (Zero-Docker runtime)', done: noDockerDep, detail: noDockerDep ? 'No mandatory Docker dependency' : 'Contains Dockerfile/compose' },
        { label: 'Self-Evolving Policy Radar (Apple/Google RSS)', done: standardsRadarHit, detail: standardsRadarHit ? 'Live standards radar active' : 'No automated policy radar' },
        { label: 'Adversarial Dual-Model Review & Zero-Mock Rig', done: adversarialHit, detail: adversarialHit ? 'Adversarial review & scan active' : 'Missing adversarial review rig' },
      ],
    },
    evaluateCategoryBenchmark({
      targetId: target.benchmarkCategory || target.id,
      baseDir: dbAndWebScanDirs,
      srcDir,
      pubDir,
      deps,
      findFirstExisting,
      workspaceRoot: rootOverride,
    }),
    evaluateMirzaComplianceChecks({
      baseDir: dbAndWebScanDirs,
      srcDir,
      dbAndWebScanDirs,
      deps,
      pkg,
      plistRaw,
      appGradleRaw,
      manifestXmlRaw: manifestXmlHit ? readIfExists(manifestXmlHit.full) : '',
      expoCfg,
      findFirstExisting,
      scanDirText,
      readIfExists,
    }),
  ];

  let totalItems = 0;
  let totalDone = 0;
  const computedSections = sections.map((sec) => {
    const secDone = sec.items.filter((i) => i.done).length;
    const secTotal = sec.items.length;
    totalItems += secTotal;
    totalDone += secDone;
    return {
      ...sec,
      doneCount: secDone,
      totalCount: secTotal,
      percentage: Math.round((secDone / secTotal) * 100),
    };
  });

  return {
    id: target.id,
    name: target.name,
    dir: target.dir,
    githubRepo: target.githubRepo || null,
    githubSubdir: target.githubSubdir || '.',
    githubBranch: target.githubBranch || null,
    scanMeta,
    type: target.type,
    exists,
    primaryExists,
    doneCount: totalDone,
    totalCount: totalItems,
    overallPercentage: exists && totalItems > 0 ? Math.round((totalDone / totalItems) * 100) : 0,
    sections: computedSections,
  };
  } finally {
    activeScanRoot = prevRoot;
  }
}

export async function evaluatePortfolio(options = {}) {
  const clients = loadClients();
  const reqClientId = options.clientId || 'sentaient';
  const scanSource = options.scanSource === 'github' ? 'github' : 'local';
  const client = clients[reqClientId] || clients.sentaient || Object.values(clients)[0];
  const allClientTargets = client.targets || PORTFOLIO_TARGETS;

  const availableTargets = allClientTargets.map((t) => ({
    id: t.id,
    name: t.name,
    shortName: t.name.split(' (')[0],
    dir: t.dir,
    githubRepo: t.githubRepo || null,
    githubSubdir: t.githubSubdir || '.',
    githubBranch: t.githubBranch || null,
    type: t.type,
  }));

  const requestedIds = Array.isArray(options.targetIds) && options.targetIds.length > 0
    ? new Set(options.targetIds)
    : null;

  const targetsToEvaluate = requestedIds
    ? allClientTargets.filter((t) => requestedIds.has(t.id))
    : allClientTargets;

  const finalTargets = targetsToEvaluate.length > 0 ? targetsToEvaluate : allClientTargets;
  const apps = [];

  // Group unique GitHub repositories across requested targets and sync them in parallel once per repo
  const repoSyncResults = new Map();
  if (scanSource === 'github') {
    const repoGroups = new Map();
    for (const t of finalTargets) {
      if (!t.githubRepo) continue;
      const groupKey = `${t.githubRepo.toLowerCase()}::${t.githubBranch || ''}`;
      if (!repoGroups.has(groupKey)) {
        repoGroups.set(groupKey, { repo: t.githubRepo, branch: t.githubBranch || '', paths: [] });
      }
      const grp = repoGroups.get(groupKey);
      const sub = t.githubSubdir || '.';
      grp.paths.push(sub);
      if (sub !== '.') {
        if (Array.isArray(t.extraDirs)) grp.paths.push(...t.extraDirs);
        if (Array.isArray(t.configDirs)) grp.paths.push(...t.configDirs);
        if (t.publicDir) grp.paths.push(t.publicDir);
      }

      if (t.altGithubRepo) {
        const altKey = `${t.altGithubRepo.toLowerCase()}::`;
        if (!repoGroups.has(altKey)) {
          repoGroups.set(altKey, { repo: t.altGithubRepo, branch: '', paths: [t.altGithubSubdir || '.'] });
        }
      }
    }

    await Promise.all(
      Array.from(repoGroups.entries()).map(async ([groupKey, grp]) => {
        try {
          const syncInfo = await syncGitHubRepoToCache(grp.repo, grp.branch, grp.paths);
          repoSyncResults.set(groupKey, { ok: true, syncInfo });
        } catch (err) {
          repoSyncResults.set(groupKey, { ok: false, error: err.message });
        }
      })
    );
  }

  for (const t of finalTargets) {
    if (scanSource === 'github' && t.githubRepo) {
      const groupKey = `${t.githubRepo.toLowerCase()}::${t.githubBranch || ''}`;
      const res = repoSyncResults.get(groupKey);
      if (res?.ok) {
        const { syncInfo } = res;
        let ghEval = evaluateSingleTarget(t, syncInfo.repoDir, {
          mode: 'github',
          repo: syncInfo.repoSlug,
          subdir: t.githubSubdir || '.',
          commitSha: syncInfo.commitSha,
          authMode: syncInfo.authMode,
          fromCache: syncInfo.fromCache,
        });

        if (t.altGithubRepo) {
          const altRes = repoSyncResults.get(`${t.altGithubRepo.toLowerCase()}::`);
          if (altRes?.ok) {
            const altSub = t.altGithubSubdir || '.';
            const altTarget = {
              ...t,
              githubRepo: t.altGithubRepo,
              githubSubdir: altSub,
              ...(altSub === '.' ? { extraDirs: ['services', 'extension', 'scripts'], publicDir: 'public' } : {}),
            };
            const altEval = evaluateSingleTarget(altTarget, altRes.syncInfo.repoDir, {
              mode: 'github',
              repo: altRes.syncInfo.repoSlug,
              subdir: altSub,
              commitSha: altRes.syncInfo.commitSha,
              authMode: altRes.syncInfo.authMode,
              fromCache: altRes.syncInfo.fromCache,
            });
            if (altEval.overallPercentage > ghEval.overallPercentage) {
              ghEval = altEval;
            }
          }
        }
        if ((!ghEval.exists || !ghEval.primaryExists) && fs.existsSync(path.join(WORKSPACE_ROOT, t.dir || '.'))) {
          apps.push(
            evaluateSingleTarget(t, WORKSPACE_ROOT, {
              mode: 'local-unpushed',
              repo: syncInfo.repoSlug,
              subdir: t.githubSubdir || '.',
              commitSha: syncInfo.commitSha,
            })
          );
        } else {
          if (fs.existsSync(path.join(WORKSPACE_ROOT, t.dir || '.'))) {
            const localEval = evaluateSingleTarget(t, WORKSPACE_ROOT, { mode: 'local' });
            if (localEval.overallPercentage > ghEval.overallPercentage) {
              ghEval.scanMeta = { ...ghEval.scanMeta, localUnpushedPct: localEval.overallPercentage };
            }
          }
          apps.push(ghEval);
        }
      } else {
        apps.push(
          evaluateSingleTarget(t, WORKSPACE_ROOT, {
            mode: 'local-fallback',
            repo: t.githubRepo,
            warning: res?.error || 'GitHub sync failed',
          })
        );
      }
    } else {
      apps.push(evaluateSingleTarget(t, WORKSPACE_ROOT, { mode: 'local' }));
    }
  }

  const avg = apps.length > 0
    ? Math.round(apps.reduce((sum, a) => sum + a.overallPercentage, 0) / apps.length)
    : 0;

  return {
    clientId: client.id,
    clientName: client.name,
    clientDomain: client.domain,
    githubOrg: client.githubOrg || null,
    scanSource,
    isPartialScan: Boolean(requestedIds && finalTargets.length < allClientTargets.length),
    scannedIds: apps.map((a) => a.id),
    totalTargets: allClientTargets.length,
    availableTargets,
    averagePercentage: avg,
    apps,
    evaluatedAt: new Date().toISOString(),
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = reqUrl.pathname;

  try {
    if (pathname === '/api/matrix/health' && req.method === 'GET') {
      const bins = ['git', 'node', 'npm', 'fastlane', 'xcodebuild', 'pod', 'gradle'];
      const tools = {};
      await Promise.all(bins.map(async (b) => { tools[b] = await checkBinary(b); }));
      return sendJson(res, 200, {
        ok: true,
        node: process.version,
        platform: process.platform,
        workspaceRoot: WORKSPACE_ROOT,
        matrixRoot: MATRIX_ROOT,
        tools,
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === '/api/matrix/zero-mock-scan' && req.method === 'POST') {
      const body = await readBody(req);
      const target = body.target ? path.resolve(WORKSPACE_ROOT, body.target) : path.join(MATRIX_ROOT, 'src');
      return sendJson(res, 200, runZeroMockScan(target));
    }

    if (pathname === '/api/matrix/workspace-search' && req.method === 'POST') {
      const body = await readBody(req);
      const query = String(body.query || '').trim();
      if (!query) return sendJson(res, 400, { error: 'Missing query parameter' });
      const maxResults = Math.min(50, Math.max(1, Number(body.maxResults) || 25));
      const searchDirs = [
        path.join(MATRIX_ROOT, 'src'),
        path.join(MATRIX_ROOT, 'server'),
        path.join(MATRIX_ROOT, 'tests'),
      ];
      const files = searchDirs.flatMap((d) =>
        fs.existsSync(d)
          ? walkFiles(d, ['.js', '.jsx', '.mjs', '.json', '.md', '.ts', '.tsx'])
          : []
      );
      const needle = query.toLowerCase();
      const results = [];
      let totalMatches = 0;
      for (const file of files) {
        try {
          const content = fs.readFileSync(file, 'utf8');
          const lines = content.split('\n');
          lines.forEach((lineText, idx) => {
            if (lineText.toLowerCase().includes(needle)) {
              totalMatches += 1;
              if (results.length < maxResults) {
                results.push({
                  file: path.relative(WORKSPACE_ROOT, file),
                  line: idx + 1,
                  snippet: lineText.trim().slice(0, 140),
                });
              }
            }
          });
        } catch {}
      }
      return sendJson(res, 200, {
        ok: true,
        query,
        filesScanned: files.length,
        totalMatches,
        results,
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === '/api/matrix/audit-store-compliance' && req.method === 'POST') {
      return sendJson(res, 200, runStoreComplianceAudit());
    }

    if (pathname === '/api/matrix/analyze-repo' && req.method === 'POST') {
      const body = await readBody(req);
      const data = await analyzeRepository(body.repoUrl);
      return sendJson(res, 200, data);
    }

    if (pathname === '/api/matrix/seo-audit' && req.method === 'POST') {
      const body = await readBody(req);
      if (!body.url) return sendJson(res, 400, { error: 'Missing url parameter' });
      const data = await auditLiveSeoUrl(body.url);
      return sendJson(res, 200, data);
    }

    if (pathname === '/api/matrix/standards-sync' && req.method === 'POST') {
      const data = await syncStandardsFeeds();
      return sendJson(res, 200, data);
    }

    if (pathname === '/api/matrix/crashes' && req.method === 'GET') {
      return sendJson(res, 200, { crashes: loadCrashes() });
    }

    if (pathname === '/api/matrix/crashes' && req.method === 'POST') {
      const body = await readBody(req);
      const list = loadCrashes();
      const sourceMatch = lookupStackSnippet(body.stack || '');
      const entry = {
        id: `crash_${Date.now()}`,
        platform: body.platform || 'Production Web',
        device: body.device || 'Desktop / Mobile',
        error: body.error || 'Unhandled Runtime Exception',
        stack: body.stack || 'Unknown stack frame',
        status: sourceMatch ? 'located' : 'logged',
        sourceMatch,
        timestamp: new Date().toISOString(),
      };
      list.unshift(entry);
      saveCrashes(list.slice(0, 50));
      return sendJson(res, 201, { crash: entry, crashes: list.slice(0, 50) });
    }

    if (pathname === '/api/matrix/mobile-build-check' && req.method === 'POST') {
      const hasIos = fs.existsSync(path.join(WORKSPACE_ROOT, 'ios'));
      const hasAndroid = fs.existsSync(path.join(WORKSPACE_ROOT, 'android'));
      const hasFastlane = fs.existsSync(path.join(WORKSPACE_ROOT, 'fastlane')) || fs.existsSync(path.join(WORKSPACE_ROOT, 'ios/fastlane'));
      const hasCap = fs.existsSync(path.join(WORKSPACE_ROOT, 'capacitor.config.json')) || fs.existsSync(path.join(WORKSPACE_ROOT, 'capacitor.config.ts'));
      return sendJson(res, 200, {
        hasIos,
        hasAndroid,
        hasFastlane,
        hasCap,
        tools: {
          xcodebuild: await checkBinary('xcodebuild'),
          fastlane: await checkBinary('fastlane'),
          pod: await checkBinary('pod'),
        },
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === '/api/matrix/github/status' && req.method === 'GET') {
      return sendJson(res, 200, await getGitHubAuthStatus());
    }

    if (pathname === '/api/matrix/github/credentials' && req.method === 'POST') {
      const body = await readBody(req);
      return sendJson(res, 200, await saveGitHubCredentials(body));
    }

    if (pathname === '/api/matrix/github/discover' && req.method === 'POST') {
      const body = await readBody(req);
      const repos = await discoverGitHubRepos(body.orgOrUser || 'sentAIent');
      let applied = null;
      if (body.clientId) {
        applied = applyDiscoveredGitHubRepos({
          clientId: body.clientId,
          discoveredRepos: repos,
          importUnmatched: Boolean(body.importUnmatched),
        });
      }
      return sendJson(res, 200, {
        repos,
        matchedCount: applied?.matchedCount || 0,
        importedCount: applied?.importedCount || 0,
        client: applied?.client || null,
      });
    }

    if (pathname === '/api/matrix/clients/update-target' && req.method === 'POST') {
      const body = await readBody(req);
      const updated = updateClientTarget(body);
      return sendJson(res, 200, updated);
    }

    if (pathname === '/api/matrix/clients' && req.method === 'GET') {
      const clients = loadClients();
      return sendJson(res, 200, {
        clients: Object.values(clients).map((c) => ({
          id: c.id,
          name: c.name,
          domain: c.domain,
          githubOrg: c.githubOrg || null,
          targetCount: (c.targets || []).length,
          targets: (c.targets || []).map((t) => ({
            id: t.id,
            name: t.name,
            shortName: t.name.split(' (')[0],
            dir: t.dir,
            githubRepo: t.githubRepo || null,
            githubSubdir: t.githubSubdir || '.',
            githubBranch: t.githubBranch || null,
            type: t.type,
          })),
        })),
      });
    }

    if (pathname === '/api/matrix/clients' && req.method === 'POST') {
      const body = await readBody(req);
      const created = upsertClientWorkspace(body);
      return sendJson(res, 200, {
        client: created.client,
        clients: Object.values(created.clients).map((c) => ({
          id: c.id,
          name: c.name,
          domain: c.domain,
          githubOrg: c.githubOrg || null,
          targetCount: (c.targets || []).length,
          targets: (c.targets || []).map((t) => ({
            id: t.id,
            name: t.name,
            shortName: t.name.split(' (')[0],
            dir: t.dir,
            githubRepo: t.githubRepo || null,
            githubSubdir: t.githubSubdir || '.',
            githubBranch: t.githubBranch || null,
            type: t.type,
          })),
        })),
      });
    }

    if (pathname === '/api/matrix/clients/add-app' && req.method === 'POST') {
      const body = await readBody(req);
      const added = addTargetToClient(body);
      return sendJson(res, 200, {
        target: added.target,
        client: added.client,
      });
    }

    if (pathname === '/api/matrix/evaluate-portfolio' && (req.method === 'POST' || req.method === 'GET')) {
      const body = req.method === 'POST' ? await readBody(req) : {};
      const qClient = reqUrl.searchParams.get('clientId');
      const qSource = reqUrl.searchParams.get('scanSource');
      return sendJson(
        res,
        200,
        await evaluatePortfolio({
          clientId: body.clientId || qClient || 'sentaient',
          targetIds: body.targetIds || null,
          scanSource: body.scanSource || qSource || 'github',
        })
      );
    }

    // --- Git Forensics, Multi-Agent Collision Guard & Self-Healing Agent API ---
    if (pathname === '/api/matrix/git-forensics' && (req.method === 'GET' || req.method === 'POST')) {
      const body = req.method === 'POST' ? await readBody(req) : {};
      const depth = Number(body.depth || reqUrl.searchParams.get('depth') || 18);
      const includeFileLists = Boolean(body.includeFileLists || reqUrl.searchParams.get('includeFileLists') === '1');
      return sendJson(res, 200, analyzeGitForensics(WORKSPACE_ROOT, { depth, includeFileLists }));
    }

    if (pathname === '/api/matrix/git-forensics/restore' && req.method === 'POST') {
      const body = await readBody(req);
      return sendJson(
        res,
        200,
        restoreClobberedScopes(WORKSPACE_ROOT, {
          scopes: Array.isArray(body.scopes) ? body.scopes : null,
          dryRun: Boolean(body.dryRun),
          depth: Number(body.depth || 18),
        })
      );
    }

    if (pathname === '/api/matrix/git-forensics/install-shield' && req.method === 'POST') {
      const shield = installMonorepoCollisionShield(WORKSPACE_ROOT);
      return sendJson(res, 200, {
        ...shield,
        postCheck: analyzeGitForensics(WORKSPACE_ROOT, { depth: 18 }),
      });
    }

    // --- Competitive Analysis, Pricing Tiers & Feature Matrix API ---
    if (pathname === '/api/matrix/competitive-analysis' && req.method === 'GET') {
      const withLive = reqUrl.searchParams.get('live') === '1';
      let portfolioApps = null;
      if (withLive) {
        const p = await evaluatePortfolio({ clientId: 'sentaient', scanSource: 'local' });
        portfolioApps = p.apps;
      }
      return sendJson(res, 200, getCompetitiveIntelligence({ portfolioApps }));
    }

    if (pathname === '/api/matrix/competitive-analysis/add-competitor' && req.method === 'POST') {
      const body = await readBody(req);
      const created = addCustomCompetitor(body);
      return sendJson(res, 200, {
        created,
        report: getCompetitiveIntelligence(),
      });
    }

    // --- Ongoing Policy, SOTA Tech & Competitor Change Radar + Store Console Attestation API ---
    if (pathname === '/api/matrix/radar' && req.method === 'GET') {
      return sendJson(res, 200, {
        ...loadRadarState(),
        attestationDefs: ATTESTATION_DEFS,
      });
    }

    if (pathname === '/api/matrix/radar/sweep' && req.method === 'POST') {
      const state = await runIntelligenceSweep();
      return sendJson(res, 200, {
        ...state,
        attestationDefs: ATTESTATION_DEFS,
      });
    }

    if (pathname === '/api/matrix/readiness/attest' && req.method === 'POST') {
      const body = await readBody(req);
      const clients = loadClients();
      const client = clients[body.clientId || 'sentaient'] || clients.sentaient;
      const target = (client?.targets || []).find((t) => t.id === body.targetId);
      if (!target) return sendJson(res, 404, { error: `Unknown targetId "${body.targetId}"` });
      const targetDir = path.join(WORKSPACE_ROOT, target.dir === '.' ? '' : target.dir);
      const saved = saveAttestationFile(targetDir, body.checks || {});
      return sendJson(res, 200, { ok: true, targetId: target.id, attestation: saved });
    }

    if (pathname === '/api/matrix/readiness/autofix' && req.method === 'POST') {
      const body = await readBody(req);
      const clients = loadClients();
      const client = clients[body.clientId || 'sentaient'] || clients.sentaient;
      const target = (client?.targets || []).find((t) => t.id === body.targetId);
      if (!target) return sendJson(res, 404, { error: `Unknown targetId "${body.targetId}"` });
      const fixReport = runTierAAutoFix(target, WORKSPACE_ROOT, { dryRun: Boolean(body.dryRun) });
      const evaluation = fixReport.ok && !body.dryRun ? evaluateSingleTarget(target) : null;
      return sendJson(res, fixReport.ok ? 200 : 400, { ...fixReport, evaluation });
    }

    if (pathname === '/api/matrix/readiness/autofix-batch' && req.method === 'POST') {
      const body = await readBody(req);
      const clients = loadClients();
      const client = clients[body.clientId || 'sentaient'] || clients.sentaient;
      const requestedIds = Array.isArray(body.targetIds) && body.targetIds.length > 0 ? new Set(body.targetIds) : null;
      const targets = (client?.targets || []).filter((t) => !requestedIds || requestedIds.has(t.id));
      const dryRun = Boolean(body.dryRun);
      const results = targets.map((t) => ({
        targetId: t.id,
        name: t.name,
        shortName: t.shortName || t.name,
        ...runTierAAutoFix(t, WORKSPACE_ROOT, { dryRun }),
      }));
      const totalFixed = results.reduce((sum, r) => sum + (r.summary?.fixed || 0), 0);
      const totalAlreadyOk = results.reduce((sum, r) => sum + (r.summary?.alreadyOk || 0), 0);
      const totalSkipped = results.reduce((sum, r) => sum + (r.summary?.skipped || 0), 0);
      return sendJson(res, 200, {
        ok: true,
        dryRun,
        results,
        summary: {
          targetsProcessed: results.length,
          totalFixed,
          totalAlreadyOk,
          totalSkipped,
        },
      });
    }

    if (pathname === '/api/matrix/readiness/autofix-pr' && req.method === 'POST') {
      const body = await readBody(req);
      const clients = loadClients();
      const client = clients[body.clientId || 'sentaient'] || clients.sentaient;
      const target = (client?.targets || []).find((t) => t.id === body.targetId);
      if (!target) return sendJson(res, 404, { error: `Unknown targetId "${body.targetId}"` });
      const prResult = await createTierAGitHubPR(target, { dryRun: Boolean(body.dryRun) });
      return sendJson(res, prResult.ok ? 200 : 400, prResult);
    }

    // --- Stripe Price, Payment Link & Checkout API ---
    if (pathname === '/api/matrix/stripe/status' && req.method === 'GET') {
      return sendJson(res, 200, await getStripeStatus());
    }

    if (pathname === '/api/matrix/stripe/credentials' && req.method === 'POST') {
      const body = await readBody(req);
      const status = await saveStripeCredentials(body);
      return sendJson(res, 200, status);
    }

    if (pathname === '/api/matrix/stripe/catalog' && req.method === 'GET') {
      return sendJson(res, 200, { catalog: loadCatalog() });
    }

    if (pathname === '/api/matrix/stripe/update-item' && req.method === 'POST') {
      const body = await readBody(req);
      const updated = upsertCatalogItem(body);
      return sendJson(res, 200, updated);
    }

    if (pathname === '/api/matrix/stripe/sync' && req.method === 'POST') {
      const body = await readBody(req);
      const origin = body.origin || req.headers.origin || 'http://localhost:5173';
      if (body.all) {
        return sendJson(res, 200, await syncAllWithStripe(origin, body.group || null));
      }
      if (!body.key) return sendJson(res, 400, { error: 'Missing item key' });
      return sendJson(res, 200, await syncItemWithStripe(body.key, origin));
    }

    if (pathname === '/api/matrix/stripe/checkout' && req.method === 'POST') {
      const body = await readBody(req);
      const origin = body.origin || req.headers.origin || 'http://localhost:5173';
      const session = await createCheckoutSession(body, origin);
      return sendJson(res, 200, session);
    }

    if (pathname === '/api/matrix/stripe/verify-session' && req.method === 'GET') {
      const sessionId = reqUrl.searchParams.get('session_id');
      return sendJson(res, 200, await verifyCheckoutSession(sessionId));
    }

    // Compatibility endpoint for PyramidOrderPortal / MobileBridge (/api/checkout/create)
    if (pathname === '/api/checkout/create' && req.method === 'POST') {
      const body = await readBody(req);
      const origin = body.origin || req.headers.origin || 'http://localhost:5173';
      const session = await createCheckoutSession(
        {
          name: `Pyramid OS — ${body.tier_title || 'Autonomous Venture Tier'}`,
          description: `Venture Vertical: ${body.venture_type || 'enterprise'}`,
          amountDollars: Number(body.amount_dollars) || 95,
          mode: 'payment',
          customerEmail: body.client_email,
          cancelPath: '/pyramid',
          metadata: { venture_type: body.venture_type || 'enterprise', tier_title: body.tier_title || '' },
        },
        origin
      );
      return sendJson(res, 200, {
        success: true,
        checkout_session: {
          checkout_url: session.url,
          session_id: session.sessionId,
        },
      });
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    return sendJson(res, 500, { error: err?.message || 'Internal Matrix server error' });
  }
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, () => {
    console.log(`[Matrix Backend] Listening on http://localhost:${PORT} & http://127.0.0.1:${PORT} (Workspace: ${WORKSPACE_ROOT})`);
    startIntelligenceRadarScheduler(6);
  });
}

export { server };
