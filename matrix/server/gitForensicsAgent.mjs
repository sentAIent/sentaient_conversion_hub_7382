import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';

const APP_SCOPE_TO_TARGET = {
  sphinx: 'sphinx',
  'snowboarders-paradise': 'elevate',
  lightspeed: 'lightspeed',
  finance_app: 'liquid',
  lim_clone: 'contango',
  autopilot: 'autopilot',
  'autopilot-mobile': 'autopilot',
  icebreaker: 'icebreaker',
  pyramid: 'pyramid',
  maya: 'maya',
  'public/maya': 'maya',
  legaleagle: 'legaleagle',
  'binaural-assets': 'mindwave',
  'marketing-emails': 'mindwave',
  'fantasy-quant': 'fantasy-quant',
  'fantasy-quant-mobile': 'fantasy-quant',
  interstellar: 'interstellar',
  'public/interstellar-game': 'interstellar',
  matrix: 'matrix',
};

const DEDICATED_APP_DIRS = new Set([
  'sphinx',
  'snowboarders-paradise',
  'lightspeed',
  'finance_app',
  'lim_clone',
  'autopilot-mobile',
  'binaural-assets',
  'marketing-emails',
  'legaleagle',
  'fantasy-quant',
  'fantasy-quant-mobile',
  'icebreaker',
  'pyramid',
  'maya',
  'interstellar',
  'matrix',
]);

const BUILD_OR_NOISE_RE = /(^|\/)(dist|build|\.next|_next|node_modules|__pycache__|coverage|playwright-report|test-results|\.vite|\.vite-cache|tmp_npm)(\/|$)|\.(pyc|pyo|map|bundle)$/i;

const PROTECTED_SHARED_ROOT_FILES = new Set([
  '.eslintrc.json',
  '.gitignore',
  '.github/workflows/ci.yml',
  'index.html',
  'package.json',
  'package-lock.json',
  'vite.config.js',
  'netlify.toml',
  '_redirects',
  'public/_redirects',
  'capacitor.config.json',
  'capacitor.config.ts',
  'android/app/build.gradle',
  'android/variables.gradle',
  'ios/App/App/Info.plist',
]);

function classifyScope(relPath) {
  if (relPath.startsWith('public/maya/')) return 'public/maya';
  if (relPath.startsWith('public/interstellar-game/')) return 'public/interstellar-game';
  if (relPath.startsWith('public/liquid/')) return 'public/liquid';
  const slashIdx = relPath.indexOf('/');
  return slashIdx === -1 ? '(root)' : relPath.slice(0, slashIdx);
}

function computeGitBlobSha(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    return crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
  } catch {
    return null;
  }
}

function runGit(repoRoot, args, maxBuffer = 64 * 1024 * 1024) {
  return execFileSync('git', ['-C', repoRoot, ...args], {
    encoding: 'utf8',
    maxBuffer,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function inferSubjectScopes(subject = '') {
  const s = subject.toLowerCase();
  const hinted = new Set();
  const map = [
    ['interstellar', ['interstellar', 'public/interstellar-game', 'src', 'matrix', 'supabase']],
    ['contango', ['lim_clone']],
    ['lim_clone', ['lim_clone']],
    ['maya', ['maya', 'public/maya', 'pyramid', 'icebreaker', 'src']],
    ['fantasy-quant', ['fantasy-quant', 'fantasy-quant-mobile']],
    ['liquid', ['finance_app']],
    ['mindwave', ['binaural-assets', 'marketing-emails', '(root)', 'ios', 'scripts', 'tests', 'prisma', 'supabase']],
    ['sphinx', ['sphinx']],
    ['elevate', ['snowboarders-paradise']],
    ['lightspeed', ['lightspeed']],
    ['legaleagle', ['legaleagle']],
    ['autopilot', ['autopilot', 'autopilot-mobile']],
    ['pyramid', ['pyramid']],
    ['icebreaker', ['icebreaker']],
    ['matrix', ['matrix']],
  ];
  for (const [kw, dirs] of map) {
    if (s.includes(kw)) dirs.forEach((d) => hinted.add(d));
  }
  return hinted;
}

export function analyzeGitForensics(repoRoot, options = {}) {
  const depth = Math.min(Math.max(Number(options.depth) || 18, 5), 50);
  const gitDir = path.join(repoRoot, '.git');
  if (!fs.existsSync(gitDir)) {
    return {
      ok: false,
      error: `No .git repository found at ${repoRoot}`,
      clobberEvents: [],
      scopeRecoveryPlan: [],
      engineeringChecks: [],
    };
  }

  const logRaw = runGit(repoRoot, ['log', `-n`, String(depth), '--format=%H%x09%h%x09%ct%x09%an%x09%P%x09%s']);
  const commits = logRaw
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [sha, shortSha, ts, author, parentsStr, subject] = line.split('\t');
      return {
        sha,
        shortSha,
        timestamp: new Date(Number(ts) * 1000).toISOString(),
        author,
        parents: (parentsStr || '').trim().split(/\s+/).filter(Boolean),
        subject: subject || '',
      };
    });

  // Track scopes intentionally modified by newer commits (chronological reverse -> forward)
  const clobberEvents = [];
  const rawClobberedScopes = new Map(); // key: `${restoreFromSha}::${scope}`

  // Process from oldest to newest so newer legitimate scoped commits supersede older ones,
  // while stale-tree clobbers are captured accurately.
  const chronological = [...commits].reverse();

  for (const c of chronological) {
    if (c.parents.length === 0) continue;
    const parentSha = c.parents[0];
    let diffRaw = '';
    try {
      diffRaw = runGit(repoRoot, ['diff-tree', '-r', '--no-renames', '--raw', '--no-commit-id', parentSha, c.sha]);
    } catch {
      continue;
    }

    const scopeStats = new Map();
    const lines = diffRaw.trim().split('\n').filter(Boolean);
    for (const line of lines) {
      // format: :100644 100644 <oldSha> <newSha> <status>\t<path>
      const tabIdx = line.indexOf('\t');
      if (tabIdx === -1) continue;
      const meta = line.slice(0, tabIdx).trim().split(/\s+/);
      const filePath = line.slice(tabIdx + 1).trim();
      if (!filePath || BUILD_OR_NOISE_RE.test(filePath)) continue;

      const oldBlobSha = meta[2];
      const newBlobSha = meta[3];
      const status = (meta[4] || '')[0];
      const scope = classifyScope(filePath);

      if (!scopeStats.has(scope)) {
        scopeStats.set(scope, { added: [], modified: [], deleted: [] });
      }
      const st = scopeStats.get(scope);
      if (status === 'A') st.added.push({ path: filePath, oldBlobSha, newBlobSha });
      else if (status === 'M') st.modified.push({ path: filePath, oldBlobSha, newBlobSha });
      else if (status === 'D') st.deleted.push({ path: filePath, oldBlobSha, newBlobSha });
    }

    const hintedScopes = inferSubjectScopes(c.subject);
    const activeFeatureScopes = Array.from(scopeStats.entries())
      .filter(([sc, st]) => st.added.length > 0 || hintedScopes.has(sc))
      .map(([sc]) => sc);

    // Detect stale-tree overwrite: commit has active feature additions/hints in >=1 scope,
    // while deleting files in OTHER unrelated scopes where added.length <= 3 and deleted.length >= 2 (or root compliance files)
    const affectedSiblingScopes = [];
    for (const [scope, st] of scopeStats.entries()) {
      if (hintedScopes.has(scope)) continue;
      const isDedicatedClobber =
        DEDICATED_APP_DIRS.has(scope) && st.deleted.length >= 5 && st.deleted.length >= Math.max(5, st.added.length * 3);
      const isSharedSupportClobber =
        !DEDICATED_APP_DIRS.has(scope) &&
        activeFeatureScopes.length > 0 &&
        st.added.length === 0 &&
        st.deleted.length >= 1 &&
        scope !== 'public/maya' &&
        scope !== 'public/interstellar-game';

      if (isDedicatedClobber || isSharedSupportClobber) {
        affectedSiblingScopes.push({
          scope,
          targetAppId: APP_SCOPE_TO_TARGET[scope] || 'sentaient-web',
          deletedCount: st.deleted.length,
          revertedCount: DEDICATED_APP_DIRS.has(scope) ? st.modified.length : (filePathIsMindwaveShared(st.modified) ? st.modified.length : 0),
          deleted: st.deleted,
          modified: st.modified,
        });

        rawClobberedScopes.set(`${parentSha.slice(0, 8)}::${scope}`, {
          scopeKey: `${parentSha.slice(0, 8)}::${scope}`,
          scope,
          targetAppId: APP_SCOPE_TO_TARGET[scope] || 'sentaient-web',
          clobberedBySha: c.shortSha,
          clobberedByFullSha: c.sha,
          clobberedBySubject: c.subject,
          clobberedAt: c.timestamp,
          restoreFromSha: parentSha.slice(0, 8),
          restoreFromFullSha: parentSha,
          deleted: st.deleted,
          modified: st.modified,
        });
      } else if (DEDICATED_APP_DIRS.has(scope) && (st.added.length > st.deleted.length * 2 || hintedScopes.has(scope))) {
        // A newer commit legitimately upgraded this scope (e.g., Contango a47e8e4 after 2217173)
        for (const k of rawClobberedScopes.keys()) {
          if (k.endsWith(`::${scope}`)) rawClobberedScopes.delete(k);
        }
      }
    }

    if (affectedSiblingScopes.length > 0) {
      const totalDeleted = affectedSiblingScopes.reduce((acc, x) => acc + x.deletedCount, 0);
      const totalReverted = affectedSiblingScopes.reduce((acc, x) => acc + x.revertedCount, 0);
      clobberEvents.push({
        commitSha: c.shortSha,
        fullSha: c.sha,
        parentSha: parentSha.slice(0, 8),
        timestamp: c.timestamp,
        author: c.author,
        subject: c.subject,
        intendedScopes: activeFeatureScopes,
        totalDeletedFiles: totalDeleted,
        totalRevertedFiles: totalReverted,
        clobberedScopes: affectedSiblingScopes.map((s) => ({
          scope: s.scope,
          targetAppId: s.targetAppId,
          deletedCount: s.deletedCount,
          revertedCount: s.revertedCount,
        })),
      });
    }
  }

  // Evaluate live disk state vs each clobbered scope's restoreFromSha blobs so we know what is STILL missing vs already restored!
  const scopeRecoveryPlan = [];
  for (const entry of rawClobberedScopes.values()) {
    const missingFiles = [];
    const revertedFiles = [];
    let alreadyRestoredCount = 0;

    for (const d of entry.deleted) {
      if (PROTECTED_SHARED_ROOT_FILES.has(d.path)) continue;
      const diskFull = path.join(repoRoot, d.path);
      if (fs.existsSync(diskFull)) {
        alreadyRestoredCount += 1;
      } else {
        missingFiles.push(d.path);
      }
    }

    const allowModifiedRestore = DEDICATED_APP_DIRS.has(entry.scope);
    for (const m of entry.modified) {
      if (PROTECTED_SHARED_ROOT_FILES.has(m.path)) continue;
      const isMindwaveEntry = m.path === 'mindwave.html';
      if (!allowModifiedRestore && !isMindwaveEntry) continue;

      const diskFull = path.join(repoRoot, m.path);
      const diskSha = computeGitBlobSha(diskFull);
      if (diskSha && diskSha.startsWith(m.oldBlobSha.replace(/\.+$/, ''))) {
        alreadyRestoredCount += 1;
      } else {
        revertedFiles.push(m.path);
      }
    }

    const pendingRestoreCount = missingFiles.length + revertedFiles.length;
    scopeRecoveryPlan.push({
      scope: entry.scope,
      targetAppId: entry.targetAppId,
      restoreFromSha: entry.restoreFromSha,
      restoreFromFullSha: entry.restoreFromFullSha,
      clobberedBySha: entry.clobberedBySha,
      clobberedBySubject: entry.clobberedBySubject,
      clobberedAt: entry.clobberedAt,
      missingCount: missingFiles.length,
      revertedCount: revertedFiles.length,
      alreadyRestoredCount,
      pendingRestoreCount,
      status: pendingRestoreCount === 0 ? 'restored' : 'needs_restore',
      samplePaths: [...missingFiles.slice(0, 6), ...revertedFiles.slice(0, 4)].slice(0, 8),
      missingFiles,
      revertedFiles,
    });
  }

  scopeRecoveryPlan.sort((a, b) => b.pendingRestoreCount - a.pendingRestoreCount || b.alreadyRestoredCount - a.alreadyRestoredCount);

  const engineeringChecks = runEngineeringDiagnostics(repoRoot, scopeRecoveryPlan);

  return {
    ok: true,
    repoRoot,
    headCommit: commits[0] || null,
    scannedCommits: commits.length,
    clobberEvents: clobberEvents.reverse(),
    totalPendingFiles: scopeRecoveryPlan.reduce((acc, s) => acc + s.pendingRestoreCount, 0),
    totalRestoredFiles: scopeRecoveryPlan.reduce((acc, s) => acc + s.alreadyRestoredCount, 0),
    scopeRecoveryPlan: scopeRecoveryPlan.map(({ missingFiles, revertedFiles, ...summary }) => ({
      ...summary,
      ...(options.includeFileLists ? { missingFiles, revertedFiles } : {}),
    })),
    engineeringChecks,
  };
}

function filePathIsMindwaveShared(modifiedList = []) {
  return modifiedList.some((m) => m.path === 'mindwave.html' || m.path.startsWith('binaural-assets/'));
}

function scanQuickRepoHygiene(repoRoot) {
  const dirsToCheck = ['matrix/src', 'matrix/server', 'src', 'sphinx', 'lightspeed', 'finance_app/src', 'lim_clone/frontend/src', 'snowboarders-paradise'];
  const conflictFiles = [];
  const secretFiles = [];
  const brokenImports = [];
  const conflictRe = /^(<{7}\s|>{7}\s)/m;
  const secretRe = /\b(sk_live_[0-9a-zA-Z]{20,}|rk_live_[0-9a-zA-Z]{20,}|ghp_[0-9a-zA-Z]{30,}|github_pat_[0-9a-zA-Z_]{35,}|AKIA[0-9A-Z]{16})\b|-{5}BEGIN (?:RSA |EC )?PRIVATE KEY-{5}/;
  const importRe = /^\s*import\s+(?:[^;\n'"]*?\s+from\s+)?['"](\.\.?\/[^'"?]+)['"]/gm;

  let scanned = 0;
  for (const rel of dirsToCheck) {
    const start = path.join(repoRoot, rel);
    if (!fs.existsSync(start)) continue;
    const stack = [start];
    while (stack.length > 0 && scanned < 600) {
      const cur = stack.pop();
      let entries = [];
      try {
        entries = fs.readdirSync(cur, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of entries) {
        if (ent.name.startsWith('.') || BUILD_OR_NOISE_RE.test(ent.name) || ent.name === 'node_modules') continue;
        const full = path.join(cur, ent.name);
        if (ent.isDirectory()) {
          stack.push(full);
        } else if (/\.(js|jsx|ts|tsx|mjs|py|go)$/.test(ent.name)) {
          try {
            const stat = fs.statSync(full);
            if (stat.size > 384 * 1024) continue;
            scanned += 1;
            const text = fs.readFileSync(full, 'utf8');
            const relFile = path.relative(repoRoot, full);
            if (conflictRe.test(text)) conflictFiles.push(relFile);
            if (secretRe.test(text)) secretFiles.push(relFile);

            if (relFile.startsWith('matrix/') && /\.(jsx?|mjs)$/.test(ent.name)) {
              const uncommented = text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
              let m;
              importRe.lastIndex = 0;
              while ((m = importRe.exec(uncommented)) !== null) {
                const spec = m[1];
                const baseResolved = path.resolve(path.dirname(full), spec);
                const candidates = [
                  baseResolved,
                  `${baseResolved}.js`,
                  `${baseResolved}.jsx`,
                  `${baseResolved}.mjs`,
                  `${baseResolved}.ts`,
                  `${baseResolved}.tsx`,
                  `${baseResolved}.json`,
                  path.join(baseResolved, 'index.js'),
                  path.join(baseResolved, 'index.jsx'),
                ];
                if (!candidates.some((c) => fs.existsSync(c))) {
                  brokenImports.push(`${relFile} -> ${spec}`);
                }
              }
            }
          } catch {}
        }
      }
    }
  }
  return { scanned, conflictFiles, secretFiles, brokenImports };
}

export function runEngineeringDiagnostics(repoRoot, scopeRecoveryPlan = null) {
  const plan = scopeRecoveryPlan || analyzeGitForensics(repoRoot).scopeRecoveryPlan || [];
  const pendingFiles = plan.reduce((acc, s) => acc + s.pendingRestoreCount, 0);
  const hookFile = path.join(repoRoot, '.githooks', 'pre-commit');
  const gitHookFile = path.join(repoRoot, '.git', 'hooks', 'pre-commit');
  const hasHook =
    (fs.existsSync(hookFile) && fs.readFileSync(hookFile, 'utf8').includes('MULTI_AGENT_COLLISION_SHIELD')) ||
    (fs.existsSync(gitHookFile) && fs.readFileSync(gitHookFile, 'utf8').includes('MULTI_AGENT_COLLISION_SHIELD'));
  const protocolFile = path.join(repoRoot, 'AGENT_GIT_PROTOCOL.md');
  const hasProtocol = fs.existsSync(protocolFile);

  const hygiene = scanQuickRepoHygiene(repoRoot);

  return [
    {
      id: 'git_clobber_integrity',
      label: 'Git Tree & Multi-Agent Commit Integrity (Zero Stale-Tree Clobbers)',
      passed: pendingFiles === 0,
      severity: 'critical',
      remediable: pendingFiles > 0,
      actionId: 'restore_clobbered_files',
      detail:
        pendingFiles === 0
          ? 'All sibling app trees verified intact against recent commit history'
          : `${pendingFiles} files across ${plan.filter((s) => s.pendingRestoreCount > 0).length} app scopes were deleted/reverted by stale-tree commits and are ready for surgical restore`,
    },
    {
      id: 'pre_commit_collision_shield',
      label: 'Pre-Commit Multi-Agent Collision & Mass-Deletion Guard Hook',
      passed: hasHook,
      severity: 'high',
      remediable: !hasHook,
      actionId: 'install_collision_shield',
      detail: hasHook
        ? 'Active in .githooks/pre-commit & .git/hooks/pre-commit'
        : 'Missing cross-app deletion blocker hook (.githooks/pre-commit)',
    },
    {
      id: 'agent_git_protocol',
      label: 'Machine-Readable Multi-Agent Monorepo Git Protocol (AGENT_GIT_PROTOCOL.md)',
      passed: hasProtocol,
      severity: 'medium',
      remediable: !hasProtocol,
      actionId: 'install_collision_shield',
      detail: hasProtocol
        ? 'Verified at AGENT_GIT_PROTOCOL.md'
        : 'Missing AGENT_GIT_PROTOCOL.md isolation rules for concurrent AI coding agents',
    },
    {
      id: 'zero_merge_conflicts',
      label: 'Zero Unresolved Git Merge Conflict Markers (<<<<<<< / >>>>>>>)',
      passed: hygiene.conflictFiles.length === 0,
      severity: 'critical',
      remediable: false,
      detail:
        hygiene.conflictFiles.length === 0
          ? `0 conflict markers across ${hygiene.scanned} sampled source files`
          : `Conflict markers in: ${hygiene.conflictFiles.slice(0, 5).join(', ')}`,
    },
    {
      id: 'zero_live_secrets',
      label: 'Tracked Source Credential & Private-Key Leak Sentry',
      passed: hygiene.secretFiles.length === 0,
      severity: 'critical',
      remediable: false,
      detail:
        hygiene.secretFiles.length === 0
          ? `0 live API keys or private keys in ${hygiene.scanned} source files`
          : `Potential secret exposure in: ${hygiene.secretFiles.slice(0, 5).join(', ')}`,
    },
    {
      id: 'esm_import_graph',
      label: 'ES Module Relative Import Resolution Check',
      passed: hygiene.brokenImports.length === 0,
      severity: 'high',
      remediable: false,
      detail:
        hygiene.brokenImports.length === 0
          ? 'All relative ES module imports resolve cleanly on disk'
          : `Unresolved imports: ${hygiene.brokenImports.slice(0, 4).join('; ')}`,
    },
  ];
}

export function restoreClobberedScopes(repoRoot, options = {}) {
  const dryRun = Boolean(options.dryRun);
  const requestedScopes = Array.isArray(options.scopes) && options.scopes.length > 0 ? new Set(options.scopes) : null;
  const analysis = analyzeGitForensics(repoRoot, { includeFileLists: true, depth: options.depth || 18 });
  if (!analysis.ok) throw new Error(analysis.error || 'Git forensics failed');

  const targets = analysis.scopeRecoveryPlan.filter(
    (s) => s.pendingRestoreCount > 0 && (!requestedScopes || requestedScopes.has(s.scope))
  );

  // Group files to restore by restoreFromFullSha
  const byCommit = new Map();
  const restoredSummary = [];

  for (const t of targets) {
    const paths = [...t.missingFiles, ...t.revertedFiles];
    if (paths.length === 0) continue;
    if (!byCommit.has(t.restoreFromFullSha)) byCommit.set(t.restoreFromFullSha, []);
    byCommit.get(t.restoreFromFullSha).push(...paths);
    restoredSummary.push({
      scope: t.scope,
      targetAppId: t.targetAppId,
      restoreFromSha: t.restoreFromSha,
      clobberedBySha: t.clobberedBySha,
      restoredFilesCount: paths.length,
      missingRestored: t.missingFiles.length,
      revertedRestored: t.revertedFiles.length,
    });
  }

  let totalRestored = 0;
  if (!dryRun) {
    for (const [commitSha, allPaths] of byCommit.entries()) {
      const uniquePaths = Array.from(new Set(allPaths));
      const chunkSize = 150;
      for (let i = 0; i < uniquePaths.length; i += chunkSize) {
        const chunk = uniquePaths.slice(i, i + chunkSize);
        // Use git archive piped to tar -x so we restore exact blobs to disk without locking or corrupting .git/index
        const archiveProc = spawnSync('git', ['-C', repoRoot, 'archive', '--format=tar', commitSha, '--', ...chunk], {
          maxBuffer: 128 * 1024 * 1024,
        });
        if (archiveProc.status !== 0) {
          throw new Error(`git archive failed for ${commitSha.slice(0, 8)}: ${archiveProc.stderr?.toString() || 'unknown error'}`);
        }
        const tarProc = spawnSync('tar', ['-xf', '-', '-C', repoRoot], {
          input: archiveProc.stdout,
          maxBuffer: 64 * 1024 * 1024,
        });
        if (tarProc.status !== 0) {
          throw new Error(`tar extract failed: ${tarProc.stderr?.toString() || 'unknown error'}`);
        }
        totalRestored += chunk.length;
      }
    }
  } else {
    for (const paths of byCommit.values()) totalRestored += new Set(paths).size;
  }

  return {
    ok: true,
    dryRun,
    totalRestoredFiles: totalRestored,
    restoredScopes: restoredSummary,
    postCheck: dryRun ? null : analyzeGitForensics(repoRoot, { depth: options.depth || 18 }),
  };
}

export function installMonorepoCollisionShield(repoRoot) {
  const hookScript = `#!/usr/bin/env bash
# MULTI_AGENT_COLLISION_SHIELD — Managed by Matrix Autonomous Engineering Lab
set -euo pipefail

if [ "\${ALLOW_CROSS_APP_DELETE:-0}" = "1" ]; then
  exit 0
fi

# 1. Block unresolved merge conflict markers in staged files
STAGED_MODS=$(git diff --cached --name-only --diff-filter=ACM || true)
if [ -n "$STAGED_MODS" ]; then
  if echo "$STAGED_MODS" | xargs grep -lE '^(<{7} |>{7} )' 2>/dev/null | head -n 1 | grep -q .; then
    echo "❌ [Matrix Shield] Commit blocked: Unresolved git merge conflict markers (<<<<<<< / >>>>>>>) detected in staged files." >&2
    exit 1
  fi
  if echo "$STAGED_MODS" | xargs grep -lE '(sk_live_[0-9a-zA-Z]{20,}|ghp_[0-9a-zA-Z]{30,}|-{5}BEGIN RSA PRIVATE KEY-{5})' 2>/dev/null | head -n 1 | grep -q .; then
    echo "❌ [Matrix Shield] Commit blocked: Live secret key or private key detected in staged files." >&2
    exit 1
  fi
fi

# 2. Block stale-checkout cross-app mass deletions (when an agent runs 'git add -A' from an un-rebased tree)
DELETED_NON_DIST=$(git diff --cached --name-only --diff-filter=D | grep -vE '^(dist|build|\\.next|_next|node_modules)/' || true)
ADDED_OR_MOD=$(git diff --cached --name-only --diff-filter=AM | grep -vE '^(dist|build|\\.next|_next|node_modules)/' || true)

if [ -n "$DELETED_NON_DIST" ] && [ -n "$ADDED_OR_MOD" ]; then
  DEL_COUNT=$(echo "$DELETED_NON_DIST" | wc -l | tr -d ' ')
  DEL_APPS=$(echo "$DELETED_NON_DIST" | awk -F/ 'NF>1 {print $1}' | sort -u | tr '\\n' ' ')
  MOD_APPS=$(echo "$ADDED_OR_MOD" | awk -F/ 'NF>1 {print $1}' | sort -u | tr '\\n' ' ')
  if [ "$DEL_COUNT" -ge 10 ]; then
    echo "❌ [Matrix Multi-Agent Collision Shield] Commit blocked!" >&2
    echo "   Staged commit deletes $DEL_COUNT non-build source files across: [$DEL_APPS]" >&2
    echo "   while modifying/adding files in: [$MOD_APPS]" >&2
    echo "   Fix: Run 'git reset', then 'git pull --rebase --autostash origin main', and stage ONLY your app directory ('git add <your-app>/')." >&2
    echo "   (If intentional, re-run with ALLOW_CROSS_APP_DELETE=1)" >&2
    exit 1
  fi
fi

exit 0
`;

  const protocolDoc = `# Multi-Agent Monorepo Git Isolation Protocol

Managed & enforced by **Matrix Autonomous Software Engineering Lab** (\`.githooks/pre-commit\`).

## Mandatory Rules for All AI Coding Agents & Engineers

1. **Never Full-Tree Stage at Root**: NEVER run \`git add -A\`, \`git add .\`, or \`git reset --soft origin/main\` from the monorepo root when working on an individual app. Doing so from a stale checkout silently deletes sibling apps pushed by other agents.
2. **Rebase Before Staging**: Always sync against \`origin/main\` immediately before committing:
   \`\`\`bash
   git pull --rebase --autostash origin main
   \`\`\`
3. **Directory-Scoped Staging Only**: Stage **only** the directory and explicit files belonging to your assigned target:
   \`\`\`bash
   git add <your-app-directory>/
   git status --short
   \`\`\`
4. **Verify Zero Sibling Deletions**: Confirm \`git diff --cached --name-status --diff-filter=D\` shows \`0\` unintended deletions outside your assigned directory before running \`git commit\` and \`git push origin main\`.
5. **Automated Enforcement**: The Matrix \`.githooks/pre-commit\` shield automatically blocks commits that delete >=10 source files across sibling app directories, contain unresolved merge markers, or leak live credentials.
`;

  const githooksDir = path.join(repoRoot, '.githooks');
  fs.mkdirSync(githooksDir, { recursive: true });
  const hookPath = path.join(githooksDir, 'pre-commit');
  fs.writeFileSync(hookPath, hookScript, { mode: 0o755 });
  fs.chmodSync(hookPath, 0o755);

  const dotGitHooksDir = path.join(repoRoot, '.git', 'hooks');
  let installedGitHook = false;
  if (fs.existsSync(path.join(repoRoot, '.git'))) {
    try {
      fs.mkdirSync(dotGitHooksDir, { recursive: true });
      const liveHook = path.join(dotGitHooksDir, 'pre-commit');
      fs.writeFileSync(liveHook, hookScript, { mode: 0o755 });
      fs.chmodSync(liveHook, 0o755);
      installedGitHook = true;
    } catch {}
  }

  const protocolPath = path.join(repoRoot, 'AGENT_GIT_PROTOCOL.md');
  fs.writeFileSync(protocolPath, protocolDoc, 'utf8');

  return {
    ok: true,
    hookPath: '.githooks/pre-commit',
    installedGitHook,
    protocolPath: 'AGENT_GIT_PROTOCOL.md',
  };
}
