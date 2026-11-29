import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENTS_FILE = path.join(__dirname, 'client-workspaces.json');

const DEFAULT_MONOREPO = 'sentAIent/sentaient_conversion_hub_7382';

export const SENTAIENT_TARGETS = [
  { id: 'sentaient-web', name: 'sentaient.com (Main WebApp / Website / 3D Hub)', dir: '.', extraDirs: [], publicDir: 'public', githubRepo: DEFAULT_MONOREPO, githubSubdir: '.', type: 'Flagship Web + Mobile', benchmarkCategory: 'sentaient-web' },
  { id: 'matrix', name: 'Matrix (Autonomous Engineering Lab)', dir: 'matrix', extraDirs: [], publicDir: 'matrix/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'matrix', type: 'WebApp / AI Dev Lab', benchmarkCategory: 'matrix' },
  { id: 'autopilot', name: 'AutoPilot (Marketing Studio — Web + Mobile)', dir: 'autopilot', extraDirs: ['autopilot-mobile', 'autopilot-mobile/web', 'autopilot/orchestrator', 'autopilot/engine', 'autopilot/mcp', 'autopilot/remotion-engine'], publicDir: 'autopilot/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'autopilot', type: 'Web + Mobile Suite', benchmarkCategory: 'autopilot' },
  { id: 'fantasy-quant', name: 'FantasyQuant (Sports Quant — Web + Mobile)', dir: 'fantasy-quant', extraDirs: ['fantasy-quant-mobile', 'fantasy-quant/etl', 'fantasy-quant/ml-engine', 'fantasy-quant/scripts'], publicDir: 'fantasy-quant/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'fantasy-quant', type: 'Web + Mobile Suite', benchmarkCategory: 'fantasy-quant' },
  { id: 'pyramid', name: 'Pyramid (Autonomous Profit Engine)', dir: 'pyramid', extraDirs: ['pyramid/frontend', 'pyramid/backend', 'pyramid/public'], publicDir: 'pyramid/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'pyramid', type: 'AI Executive App', benchmarkCategory: 'pyramid' },
  { id: 'liquid', name: 'Liquid (Autonomous Accounting, Tax & Crypto)', dir: 'finance_app', extraDirs: ['finance_app/backend_ai', 'finance_app/scripts'], publicDir: 'finance_app/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'finance_app', type: 'FinTech + Web3 App', benchmarkCategory: 'liquid' },
  { id: 'contango', name: 'Contango (Algorithmic Trading & Quant)', dir: 'lim_clone', extraDirs: ['lim_clone/frontend', 'lim_clone/backend_python', 'lim_clone/backend_go'], publicDir: 'lim_clone/frontend/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'lim_clone', type: 'Quant Trading Suite', benchmarkCategory: 'contango' },
  { id: 'icebreaker', name: 'Icebreaker (Social & Merchant Suite)', dir: 'icebreaker', extraDirs: ['icebreaker/mobile', 'icebreaker/b2b-portal', 'icebreaker/b2b-portal/public', 'icebreaker/mobile/public', 'icebreaker/admin-dashboard', 'icebreaker/backend', 'icebreaker/shared', 'icebreaker/ops'], publicDir: 'icebreaker/b2b-portal/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'icebreaker', type: 'Web + Mobile Suite', benchmarkCategory: 'icebreaker' },
  { id: 'maya', name: 'Maya (Empathetic AI Avatar)', dir: 'maya', extraDirs: ['maya/voice-backend', 'public/maya'], publicDir: 'public/maya', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'maya', type: 'AI Companion', benchmarkCategory: 'maya' },
  { id: 'legaleagle', name: 'Legal Eagle (AI Contract Defense)', dir: 'legaleagle', extraDirs: ['legaleagle/services', 'legaleagle/extension', 'legaleagle/scripts'], publicDir: 'legaleagle/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'legaleagle', altGithubRepo: 'sentAIent/legaleagle', altGithubSubdir: '.', type: 'LegalTech App', benchmarkCategory: 'legaleagle' },
  { id: 'lightspeed', name: 'LightSpeed (Autonomous AI CTO & Cloud)', dir: 'lightspeed', extraDirs: ['lightspeed/ai_engine', 'lightspeed/scripts'], publicDir: 'lightspeed/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'lightspeed', type: 'Cloud / Infra App', benchmarkCategory: 'lightspeed' },
  { id: 'sphinx', name: 'Sphinx (Global Threat & Asset Intel)', dir: 'sphinx', extraDirs: ['sphinx/sphinx-dashboard', 'sphinx/sphinx-core', 'sphinx/sphinx-mobile', 'sphinx/base-defense'], publicDir: 'sphinx/sphinx-dashboard/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'sphinx', type: 'Security / Intel App', benchmarkCategory: 'sphinx' },
  { id: 'elevate', name: 'Elevate (3D Freeride Snowboard & Mountain)', dir: 'snowboarders-paradise', extraDirs: ['snowboarders-paradise/public', 'snowboarders-paradise/components', 'snowboarders-paradise/services', 'snowboarders-paradise/backend', 'snowboarders-paradise/server', 'snowboarders-paradise/scripts'], publicDir: 'snowboarders-paradise/public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'snowboarders-paradise', type: '3D Sports + Companion', benchmarkCategory: 'elevate' },
  { id: 'mindwave', name: 'MindWave (Brainwave & Sound Healing)', dir: 'mindwave', entryHtml: 'mindwave.html', extraDirs: ['binaural-assets/js', 'binaural-beats', 'scripts'], configDirs: ['.', 'ios', 'android', 'supabase', 'prisma', 'tests', '.github'], publicDir: 'public', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'mindwave', type: 'Wellness + Audio App', benchmarkCategory: 'mindwave' },
  { id: 'interstellar', name: 'Interstellar (Galactic Strategy Game)', dir: 'public/interstellar-game', extraDirs: ['interstellar', 'src/pages/interstellar'], publicDir: 'public/interstellar-game', githubRepo: DEFAULT_MONOREPO, githubSubdir: 'public/interstellar-game', type: '3D WebGL Game', benchmarkCategory: 'interstellar' },
];

export function getDefaultClients() {
  return {
    sentaient: {
      id: 'sentaient',
      name: 'sentAIent',
      domain: 'sentaient.com',
      githubOrg: 'sentAIent',
      targets: SENTAIENT_TARGETS,
    },
  };
}

export function loadClients() {
  const defaults = getDefaultClients();
  if (!fs.existsSync(CLIENTS_FILE)) {
    fs.writeFileSync(CLIENTS_FILE, JSON.stringify(defaults, null, 2));
    return defaults;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(CLIENTS_FILE, 'utf8'));
    const defaultMap = new Map(SENTAIENT_TARGETS.map((t) => [t.id, t]));
    const mergedSentaientTargets = parsed.sentaient?.targets?.length
      ? parsed.sentaient.targets.map((t) => {
          const def = defaultMap.get(t.id) || {};
          return {
            ...def,
            ...t,
            extraDirs: def.extraDirs || t.extraDirs || [],
            configDirs: def.configDirs || t.configDirs || [],
            entryHtml: def.entryHtml || t.entryHtml || null,
            publicDir: def.publicDir || t.publicDir || 'public',
            altGithubRepo: def.altGithubRepo || t.altGithubRepo || null,
            altGithubSubdir: def.altGithubSubdir || t.altGithubSubdir || '.',
          };
        })
      : SENTAIENT_TARGETS;

    return {
      ...defaults,
      ...parsed,
      sentaient: {
        ...defaults.sentaient,
        ...(parsed.sentaient || {}),
        targets: mergedSentaientTargets,
      },
    };
  } catch {
    return defaults;
  }
}

export function saveClients(clients) {
  fs.writeFileSync(CLIENTS_FILE, JSON.stringify(clients, null, 2));
  return clients;
}

export function upsertClientWorkspace({ id, name, domain, initialDir, githubOrg, githubRepo }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Client / Organization name is required');
  const cleanId = String(id || cleanName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!cleanId) throw new Error('Invalid client ID');

  const cleanDomain = String(domain || `${cleanId}.com`).trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const clients = loadClients();
  const existing = clients[cleanId];
  const baseDir = String(initialDir || '.').trim() || '.';

  const defaultTargets = existing?.targets?.length
    ? existing.targets
    : [
        {
          id: `${cleanId}-web`,
          name: `${cleanDomain} (Main WebApp / Website)`,
          dir: baseDir,
          extraDirs: [],
          publicDir: baseDir === '.' ? 'public' : `${baseDir}/public`,
          githubRepo: String(githubRepo || '').trim() || null,
          githubSubdir: '.',
          type: 'Web + Mobile App',
          benchmarkCategory: 'sentaient-web',
        },
      ];

  const updated = {
    id: cleanId,
    name: cleanName,
    domain: cleanDomain,
    githubOrg: String(githubOrg || existing?.githubOrg || '').trim() || null,
    targets: defaultTargets,
    updatedAt: new Date().toISOString(),
  };

  const next = { ...clients, [cleanId]: updated };
  saveClients(next);
  return { client: updated, clients: next };
}

export function addTargetToClient({ clientId, name, dir, githubRepo, githubSubdir, githubBranch, type, benchmarkCategory }) {
  const clients = loadClients();
  const client = clients[clientId];
  if (!client) throw new Error(`Client workspace "${clientId}" not found`);

  const cleanName = String(name || '').trim();
  const cleanDir = String(dir || '.').trim();
  const cleanRepo = String(githubRepo || '').trim();
  if (!cleanName || (!cleanDir && !cleanRepo)) {
    throw new Error('App name and either a GitHub repo or local directory path are required');
  }

  const appId = `${clientId}-${cleanName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const cleanRelDir = cleanDir.replace(/^\/+/, '') || '.';
  const newTarget = {
    id: appId,
    name: cleanName,
    dir: cleanRelDir,
    extraDirs: [],
    publicDir: cleanRelDir === '.' ? 'public' : `${cleanRelDir}/public`,
    githubRepo: cleanRepo || null,
    githubSubdir: String(githubSubdir || '.').trim() || '.',
    githubBranch: String(githubBranch || '').trim() || null,
    type: String(type || 'Web + Mobile App').trim(),
    benchmarkCategory: benchmarkCategory || 'sentaient-web',
  };

  const filtered = client.targets.filter((t) => t.id !== appId);
  const updatedClient = {
    ...client,
    targets: [...filtered, newTarget],
    updatedAt: new Date().toISOString(),
  };

  const next = { ...clients, [clientId]: updatedClient };
  saveClients(next);
  return { target: newTarget, client: updatedClient, clients: next };
}

export function updateClientTarget({ clientId, targetId, githubRepo, githubSubdir, githubBranch, dir }) {
  const clients = loadClients();
  const client = clients[clientId];
  if (!client) throw new Error(`Client workspace "${clientId}" not found`);

  const idx = client.targets.findIndex((t) => t.id === targetId);
  if (idx === -1) throw new Error(`Target "${targetId}" not found in ${client.name}`);

  const prev = client.targets[idx];
  const updatedTarget = {
    ...prev,
    ...(githubRepo !== undefined ? { githubRepo: String(githubRepo).trim() || null } : {}),
    ...(githubSubdir !== undefined ? { githubSubdir: String(githubSubdir).trim() || '.' } : {}),
    ...(githubBranch !== undefined ? { githubBranch: String(githubBranch).trim() || null } : {}),
    ...(dir !== undefined && String(dir).trim() ? { dir: String(dir).trim().replace(/^\/+/, '') } : {}),
  };

  const nextTargets = client.targets.map((t, i) => (i === idx ? updatedTarget : t));
  const updatedClient = { ...client, targets: nextTargets, updatedAt: new Date().toISOString() };
  const nextClients = { ...clients, [clientId]: updatedClient };
  saveClients(nextClients);
  return { target: updatedTarget, client: updatedClient, clients: nextClients };
}

export function applyDiscoveredGitHubRepos({ clientId, discoveredRepos, importUnmatched = false }) {
  const clients = loadClients();
  const client = clients[clientId];
  if (!client) throw new Error(`Client workspace "${clientId}" not found`);

  let matchedCount = 0;
  let importedCount = 0;
  let nextTargets = [...client.targets];

  for (const repo of discoveredRepos || []) {
    if (repo.matchedTargetId) {
      const idx = nextTargets.findIndex((t) => t.id === repo.matchedTargetId);
      if (idx !== -1 && repo.name !== 'sentaient_conversion_hub_7382') {
        nextTargets[idx] = {
          ...nextTargets[idx],
          githubRepo: repo.fullName,
          githubSubdir: '.',
          githubBranch: repo.defaultBranch || null,
        };
        matchedCount += 1;
        continue;
      }
    }

    if (importUnmatched && repo.fullName) {
      const newId = `${clientId}-${repo.name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (!nextTargets.some((t) => t.id === newId || t.githubRepo === repo.fullName)) {
        nextTargets.push({
          id: newId,
          name: repo.name,
          dir: repo.name,
          extraDirs: [],
          publicDir: 'public',
          githubRepo: repo.fullName,
          githubSubdir: '.',
          githubBranch: repo.defaultBranch || null,
          type: repo.private ? 'Private GitHub Repo' : 'Public GitHub Repo',
          benchmarkCategory: repo.matchedTargetId || 'sentaient-web',
        });
        importedCount += 1;
      }
    }
  }

  const updatedClient = { ...client, targets: nextTargets, updatedAt: new Date().toISOString() };
  const nextClients = { ...clients, [clientId]: updatedClient };
  saveClients(nextClients);
  return { matchedCount, importedCount, client: updatedClient, clients: nextClients };
}
