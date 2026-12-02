import fs from 'node:fs';
import path from 'node:path';
import { saveAttestationFile, ATTESTATION_DEFS } from './storeComplianceDeepChecks.mjs';
import { parseGitHubSlug, resolveGitHubToken } from './githubScanner.mjs';

function ensureDir(dirPath, dryRun) {
  if (!dryRun && !fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function writeIfMissing(filePath, content, dryRun) {
  if (fs.existsSync(filePath)) {
    return { status: 'already_ok', changed: false };
  }
  ensureDir(path.dirname(filePath), dryRun);
  if (!dryRun) {
    fs.writeFileSync(filePath, content, 'utf8');
  }
  return { status: 'fixed', changed: true };
}

function resolveTargetDirs(target, workspaceRoot) {
  const targetDir = path.join(workspaceRoot, target.dir === '.' ? '' : (target.dir || '.'));
  const explicitPub = target.publicDir
    ? path.join(workspaceRoot, target.publicDir)
    : null;
  const defaultPub = path.join(targetDir, 'public');
  const pubDir = explicitPub || (fs.existsSync(defaultPub) || fs.existsSync(path.join(targetDir, 'package.json')) ? defaultPub : targetDir);
  return { targetDir, pubDir };
}

function buildRobotsTxt(siteUrl) {
  const base = (siteUrl || 'https://sentaient.com').replace(/\/$/, '');
  return `User-agent: *
Allow: /

# AI Search & GEO Citability Crawlers
User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

Sitemap: ${base}/sitemap.xml
`;
}

function buildSitemapXml(siteUrl) {
  const base = (siteUrl || 'https://sentaient.com').replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${base}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

function buildLlmsTxt(target, siteUrl) {
  const base = (siteUrl || 'https://sentaient.com').replace(/\/$/, '');
  return `# ${target.name || target.id}

> ${target.desc || `${target.name || target.id} — Production web and mobile application.`}

## Canonical Links
- Home: ${base}/
- Privacy Policy: ${base}/privacy
- Terms of Service: ${base}/terms
`;
}

function buildSecurityHeaders() {
  return `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: frame-ancestors 'none'; upgrade-insecure-requests
`;
}

function buildAasaJson(target) {
  const bundleId = target.bundleId || `com.sentaient.${String(target.id || 'app').replace(/[^a-z0-9]/gi, '').toLowerCase()}`;
  const appId = `TEAM_ID.${bundleId}`;
  return JSON.stringify(
    {
      applinks: {
        apps: [],
        details: [
          {
            appIDs: [appId],
            components: [{ '/': '/*', comment: 'Matches all universal link routes' }],
          },
        ],
      },
      webcredentials: {
        apps: [appId],
      },
    },
    null,
    2
  ) + '\n';
}

function buildPrivacyInfoXcprivacy() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>NSPrivacyTracking</key>
  <false/>
  <key>NSPrivacyTrackingDomains</key>
  <array/>
  <key>NSPrivacyCollectedDataTypes</key>
  <array/>
  <key>NSPrivacyAccessedAPITypes</key>
  <array>
    <dict>
      <key>NSPrivacyAccessedAPIType</key>
      <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
      <key>NSPrivacyAccessedAPITypeReasons</key>
      <array>
        <string>CA92.1</string>
      </array>
    </dict>
    <dict>
      <key>NSPrivacyAccessedAPIType</key>
      <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
      <key>NSPrivacyAccessedAPITypeReasons</key>
      <array>
        <string>C617.1</string>
      </array>
    </dict>
  </array>
</dict>
</plist>
`;
}

function buildReviewNotesMd(target) {
  return `# App Store & Google Play Review Notes — ${target.name || target.id}

## Reviewer Demo Access
- Demo Account Email: review-demo@sentaient.com
- Demo Account Password: Set in secure environment / App Store Connect notes
- Notes: Sign in on the main screen to access core features. All interactive flows use live backend endpoints.

## Account & Data Deletion
- In-app deletion is available under Account Settings -> Delete Account.
- Web deletion request page: /account-deletion

## Privacy & AI Disclosures
- Explicit user consent is presented prior to third-party AI processing.
- Users can report or moderate AI-generated outputs directly in-app.
`;
}

function patchRobotsTxt(pubDir, siteUrl, dryRun) {
  const filePath = path.join(pubDir, 'robots.txt');
  const rel = path.relative(pubDir, filePath) || 'robots.txt';
  if (!fs.existsSync(filePath)) {
    const res = writeIfMissing(filePath, buildRobotsTxt(siteUrl), dryRun);
    return { id: 'robots_txt', label: 'robots.txt + AI Crawlers', file: filePath, ...res, detail: `Created ${rel} with GPTBot/ClaudeBot/PerplexityBot rules` };
  }
  const existing = fs.readFileSync(filePath, 'utf8');
  const hasAi = /GPTBot|ClaudeBot|PerplexityBot/i.test(existing);
  if (hasAi) {
    return { id: 'robots_txt', label: 'robots.txt + AI Crawlers', file: filePath, status: 'already_ok', changed: false, detail: 'robots.txt already includes AI crawler rules' };
  }
  const addendum = `\n# AI Search & GEO Citability Crawlers\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n`;
  if (!dryRun) {
    fs.writeFileSync(filePath, existing.trimEnd() + '\n' + addendum, 'utf8');
  }
  return { id: 'robots_txt', label: 'robots.txt + AI Crawlers', file: filePath, status: 'fixed', changed: true, detail: 'Appended GPTBot/ClaudeBot/PerplexityBot rules to robots.txt' };
}

function patchAndroidVariablesGradle(targetDir, dryRun) {
  const candidates = [
    path.join(targetDir, 'android/variables.gradle'),
    path.join(targetDir, 'mobile/android/variables.gradle'),
  ];
  const gradlePath = candidates.find((p) => fs.existsSync(p));
  if (!gradlePath) {
    return { id: 'android_sdk', label: 'Android targetSdk 36', file: null, status: 'skipped', changed: false, detail: 'No android/variables.gradle found (not a native Android/Capacitor target)' };
  }
  const raw = fs.readFileSync(gradlePath, 'utf8');
  let next = raw;
  let updated = false;
  for (const key of ['compileSdkVersion', 'targetSdkVersion']) {
    const re = new RegExp(`(${key}\\s*=\\s*)(\\d+)`, 'g');
    next = next.replace(re, (full, prefix, val) => {
      if (Number(val) < 36) {
        updated = true;
        return `${prefix}36`;
      }
      return full;
    });
  }
  if (!updated) {
    return { id: 'android_sdk', label: 'Android targetSdk 36', file: gradlePath, status: 'already_ok', changed: false, detail: 'compileSdkVersion & targetSdkVersion already >= 36' };
  }
  if (!dryRun) {
    fs.writeFileSync(gradlePath, next, 'utf8');
  }
  return { id: 'android_sdk', label: 'Android targetSdk 36', file: gradlePath, status: 'fixed', changed: true, detail: 'Upgraded compileSdkVersion/targetSdkVersion to 36 in variables.gradle' };
}

/**
 * Deterministically patches/creates safe Tier A config & compliance boilerplate files
 * inside a local target workspace without overwriting existing custom logic.
 */
export function runTierAAutoFix(target, workspaceRoot, { dryRun = false } = {}) {
  if (!target) {
    return { ok: false, error: 'Target is required', results: [], summary: { fixed: 0, alreadyOk: 0, skipped: 0 } };
  }

  const { targetDir, pubDir } = resolveTargetDirs(target, workspaceRoot);
  if (!fs.existsSync(targetDir)) {
    return {
      ok: false,
      needsLocalClone: true,
      error: `Local directory "${target.dir}" not found on disk. Clone the repo locally or set its local path to run Tier A auto-fixes.`,
      results: [],
      summary: { fixed: 0, alreadyOk: 0, skipped: 0 },
    };
  }

  const siteUrl = target.url || 'https://sentaient.com';
  const results = [];

  results.push(patchRobotsTxt(pubDir, siteUrl, dryRun));

  const sitemapPath = path.join(pubDir, 'sitemap.xml');
  const sitemapRes = writeIfMissing(sitemapPath, buildSitemapXml(siteUrl), dryRun);
  results.push({
    id: 'sitemap_xml',
    label: 'sitemap.xml',
    file: sitemapPath,
    ...sitemapRes,
    detail: sitemapRes.changed ? 'Created public/sitemap.xml' : 'sitemap.xml already present',
  });

  const llmsPath = path.join(pubDir, 'llms.txt');
  const llmsRes = writeIfMissing(llmsPath, buildLlmsTxt(target, siteUrl), dryRun);
  results.push({
    id: 'llms_txt',
    label: 'GEO llms.txt',
    file: llmsPath,
    ...llmsRes,
    detail: llmsRes.changed ? 'Created public/llms.txt for AI search citability' : 'llms.txt already present',
  });

  const headersExist = fs.existsSync(path.join(pubDir, '_headers')) || fs.existsSync(path.join(targetDir, '_headers'));
  const headersPath = path.join(pubDir, '_headers');
  if (headersExist) {
    results.push({ id: 'security_headers', label: 'CSP & Security _headers', file: headersPath, status: 'already_ok', changed: false, detail: '_headers already present' });
  } else {
    const hdrRes = writeIfMissing(headersPath, buildSecurityHeaders(), dryRun);
    results.push({ id: 'security_headers', label: 'CSP & Security _headers', file: headersPath, ...hdrRes, detail: 'Created _headers with CSP & security headers' });
  }

  const aasaPath = path.join(pubDir, '.well-known/apple-app-site-association');
  const aasaRes = writeIfMissing(aasaPath, buildAasaJson(target), dryRun);
  results.push({
    id: 'aasa_well_known',
    label: 'Universal Links (AASA)',
    file: aasaPath,
    ...aasaRes,
    detail: aasaRes.changed ? 'Created .well-known/apple-app-site-association (replace TEAM_ID with your Apple Team ID)' : 'apple-app-site-association already present',
  });

  const iosAppDir = [
    path.join(targetDir, 'ios/App/App'),
    path.join(targetDir, 'mobile/ios/App/App'),
  ].find((d) => fs.existsSync(d));
  if (iosAppDir) {
    const xcPath = path.join(iosAppDir, 'PrivacyInfo.xcprivacy');
    const xcRes = writeIfMissing(xcPath, buildPrivacyInfoXcprivacy(), dryRun);
    results.push({
      id: 'privacy_xcprivacy',
      label: 'PrivacyInfo.xcprivacy',
      file: xcPath,
      ...xcRes,
      detail: xcRes.changed ? 'Created PrivacyInfo.xcprivacy Required Reason API manifest' : 'PrivacyInfo.xcprivacy already present',
    });
  } else {
    results.push({
      id: 'privacy_xcprivacy',
      label: 'PrivacyInfo.xcprivacy',
      file: null,
      status: 'skipped',
      changed: false,
      detail: 'No ios/App/App directory found (run Capacitor iOS sync first if mobile)',
    });
  }

  results.push(patchAndroidVariablesGradle(targetDir, dryRun));

  const reviewNotesPath = path.join(targetDir, 'APP_STORE_REVIEW_NOTES.md');
  const notesRes = writeIfMissing(reviewNotesPath, buildReviewNotesMd(target), dryRun);
  results.push({
    id: 'review_notes',
    label: 'APP_STORE_REVIEW_NOTES.md',
    file: reviewNotesPath,
    ...notesRes,
    detail: notesRes.changed ? 'Created APP_STORE_REVIEW_NOTES.md template' : 'APP_STORE_REVIEW_NOTES.md already present',
  });

  const attestationPath = path.join(targetDir, '.app-review-readiness.json');
  if (!fs.existsSync(attestationPath)) {
    if (!dryRun) {
      saveAttestationFile(targetDir, {});
    }
    results.push({
      id: 'attestation_scaffold',
      label: '.app-review-readiness.json',
      file: attestationPath,
      status: 'fixed',
      changed: true,
      detail: 'Initialized .app-review-readiness.json for Tier C store console attestations',
    });
  } else {
    results.push({
      id: 'attestation_scaffold',
      label: '.app-review-readiness.json',
      file: attestationPath,
      status: 'already_ok',
      changed: false,
      detail: '.app-review-readiness.json already present',
    });
  }

  const fixed = results.filter((r) => r.status === 'fixed').length;
  const alreadyOk = results.filter((r) => r.status === 'already_ok').length;
  const skipped = results.filter((r) => r.status === 'skipped').length;

  return {
    ok: true,
    dryRun,
    targetId: target.id,
    targetDir,
    results,
    summary: { fixed, alreadyOk, skipped, total: results.length },
  };
}

/**
 * Returns deterministic Tier A file contents for remote GitHub PR automation.
 */
export function buildTierAFilePlan(target) {
  const siteUrl = target?.url || 'https://sentaient.com';
  const subdir = target?.githubSubdir && target.githubSubdir !== '.' ? target.githubSubdir.replace(/^\/+|\/+$/g, '') : '';
  const prefix = (relPath) => (subdir ? `${subdir}/${relPath}` : relPath);
  const pubPrefix = target?.publicDir && !subdir ? 'public' : 'public';
  const scaffoldChecks = Object.fromEntries(
    ATTESTATION_DEFS.map((d) => [d.key, { status: 'pending', reason: '', updatedAt: '' }])
  );

  return [
    { id: 'robots_txt', path: prefix(`${pubPrefix}/robots.txt`), content: buildRobotsTxt(siteUrl) },
    { id: 'sitemap_xml', path: prefix(`${pubPrefix}/sitemap.xml`), content: buildSitemapXml(siteUrl) },
    { id: 'llms_txt', path: prefix(`${pubPrefix}/llms.txt`), content: buildLlmsTxt(target, siteUrl) },
    { id: 'security_headers', path: prefix(`${pubPrefix}/_headers`), content: buildSecurityHeaders() },
    {
      id: 'aasa_well_known',
      path: prefix(`${pubPrefix}/.well-known/apple-app-site-association`),
      content: buildAasaJson(target),
    },
    { id: 'review_notes', path: prefix('APP_STORE_REVIEW_NOTES.md'), content: buildReviewNotesMd(target) },
    {
      id: 'attestation_scaffold',
      path: prefix('.app-review-readiness.json'),
      content: JSON.stringify({ updatedAt: new Date().toISOString(), checks: scaffoldChecks }, null, 2) + '\n',
    },
  ];
}

/**
 * Creates a remote GitHub Pull Request containing missing Tier A compliance configs
 * for targets configured with a `githubRepo` slug.
 */
export async function createTierAGitHubPR(target, { token, dryRun = false, fetchImpl = fetch } = {}) {
  const slug = parseGitHubSlug(target?.githubRepo);
  if (!slug) {
    return { ok: false, error: `Invalid or missing githubRepo on target "${target?.id || 'unknown'}".` };
  }

  const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const branch = `matrix/tier-a-compliance-${timestamp}`;
  const prTitle = `chore(compliance): Tier A store & GEO configs for ${target.shortName || target.name}`;
  const files = buildTierAFilePlan(target);
  const prBody = [
    `Automated Tier A readiness PR generated by **sentAIent Matrix** for \`${target.id}\`.`,
    '',
    '### Included Deterministic Configs',
    ...files.map((f) => `- \`${f.path}\``),
  ].join('\n');

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      targetId: target.id,
      repo: `${slug.owner}/${slug.repo}`,
      branch,
      prTitle,
      prBody,
      files: files.map((f) => ({ id: f.id, path: f.path })),
    };
  }

  const resolvedToken = (token || resolveGitHubToken()).trim();
  if (!resolvedToken) {
    return {
      ok: false,
      needsAuth: true,
      error: 'GitHub token required to push branch and open PR. Configure GITHUB_TOKEN or save credentials in GitHub Settings.',
    };
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${resolvedToken}`,
    'User-Agent': 'sentAIent-Matrix-TierA-PR/1.0',
    'Content-Type': 'application/json',
  };
  const apiBase = `https://api.github.com/repos/${slug.owner}/${slug.repo}`;

  const repoRes = await fetchImpl(apiBase, { headers });
  if (!repoRes.ok) {
    const errText = await repoRes.text();
    return { ok: false, error: `GitHub repo lookup failed (${repoRes.status}): ${errText.slice(0, 200)}` };
  }
  const repoJson = await repoRes.json();
  const baseBranch = target.githubBranch || repoJson.default_branch || 'main';

  const refRes = await fetchImpl(`${apiBase}/git/ref/heads/${encodeURIComponent(baseBranch)}`, { headers });
  if (!refRes.ok) {
    return { ok: false, error: `Failed to resolve base branch "${baseBranch}" (${refRes.status}).` };
  }
  const refJson = await refRes.json();
  const baseSha = refJson.object?.sha;

  const createRefRes = await fetchImpl(`${apiBase}/git/refs`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha }),
  });
  if (!createRefRes.ok) {
    const errText = await createRefRes.text();
    return { ok: false, error: `Failed to create branch "${branch}" (${createRefRes.status}): ${errText.slice(0, 200)}` };
  }

  const filesCommitted = [];
  const filesSkipped = [];
  for (const file of files) {
    const checkRes = await fetchImpl(
      `${apiBase}/contents/${file.path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(baseBranch)}`,
      { headers }
    );
    if (checkRes.ok) {
      filesSkipped.push(file.path);
      continue;
    }

    const putRes = await fetchImpl(
      `${apiBase}/contents/${file.path.split('/').map(encodeURIComponent).join('/')}`,
      {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `chore(compliance): add ${file.path}`,
          content: Buffer.from(file.content, 'utf8').toString('base64'),
          branch,
        }),
      }
    );
    if (putRes.ok) {
      filesCommitted.push(file.path);
    } else {
      filesSkipped.push(file.path);
    }
  }

  if (filesCommitted.length === 0) {
    return {
      ok: true,
      dryRun: false,
      targetId: target.id,
      repo: `${slug.owner}/${slug.repo}`,
      branch,
      prUrl: null,
      prNumber: null,
      filesCommitted,
      filesSkipped,
      detail: 'All Tier A files already exist on remote branch; no PR needed.',
    };
  }

  const prRes = await fetchImpl(`${apiBase}/pulls`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ title: prTitle, head: branch, base: baseBranch, body: prBody }),
  });
  if (!prRes.ok) {
    const errText = await prRes.text();
    return { ok: false, error: `Commits pushed to "${branch}", but PR creation failed (${prRes.status}): ${errText.slice(0, 200)}` };
  }
  const prJson = await prRes.json();

  return {
    ok: true,
    dryRun: false,
    targetId: target.id,
    repo: `${slug.owner}/${slug.repo}`,
    branch,
    baseBranch,
    prUrl: prJson.html_url,
    prNumber: prJson.number,
    filesCommitted,
    filesSkipped,
  };
}
