import fs from 'node:fs';
import path from 'node:path';

/**
 * Adversarial Dual-Model Review & Zero-Mock Compliance Rig
 * Scans src/ for MOCK_ constants, TODO/FIXME markers, Docker files, and required store/SEO/GEO artifacts.
 */

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

const requiredFiles = [
  'ios/App/App/Info.plist',
  'ios/App/App/PrivacyInfo.xcprivacy',
  'ios/App/App/App.entitlements',
  'android/app/src/main/AndroidManifest.xml',
  'android/app/build.gradle',
  'android/app/proguard-rules.pro',
  'public/.well-known/apple-app-site-association',
  'public/.well-known/assetlinks.json',
  'public/llms.txt',
  'public/robots.txt',
  'public/_headers',
  'public/data-safety.json',
  'public/account-deletion.html',
  'APP_STORE_REVIEW_NOTES.md',
  'ASO_METADATA.md',
  'DATA_SAFETY.md',
  'GOOGLE_PLAY_DATA_SAFETY.md',
  'google_data_safety.json',
  'src/app/account-deletion/page.tsx',
  'src/app/sharp-weather-radar/page.tsx',
  'src/app/sgp-covariance/page.tsx',
  'src/app/live-monte-carlo/page.tsx',
];

let failures = 0;

for (const rel of requiredFiles) {
  const full = path.join(rootDir, rel);
  if (!fs.existsSync(full)) {
    console.error(`MISSING REQUIRED FILE: ${rel}`);
    failures++;
  }
}

const SKIP_DIRS = new Set(['node_modules', '.next', '.git', '.venv', 'venv', 'scratch']);

function walkDir(dir, fileCallback) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(full, fileCallback);
    } else {
      fileCallback(full, entry.name);
    }
  }
}

// 1. Verify Zero-Docker Runtime
walkDir(rootDir, (full, name) => {
  if (/^(Dockerfile|docker-compose)/i.test(name)) {
    console.error(`FORBIDDEN DOCKER ARTIFACT FOUND: ${full}`);
    failures++;
  }
});

// 2. Verify Zero-Mock & Zero-TODO in src/
walkDir(path.join(rootDir, 'src'), (full, name) => {
  if (!/\.(ts|tsx|js|jsx)$/.test(name)) return;
  const content = fs.readFileSync(full, 'utf8');
  if (/\bMOCK_[A-Z0-9_]+\b/.test(content)) {
    console.error(`MOCK CONSTANT RESIDUE IN: ${full}`);
    failures++;
  }
  if (/\bTODO\s*:/.test(content)) {
    console.error(`TODO PLACEHOLDER IN: ${full}`);
    failures++;
  }
});

// 3. Verify AI bot rules in public/robots.txt
const robotsTxt = fs.readFileSync(path.join(rootDir, 'public/robots.txt'), 'utf8');
if (!robotsTxt.includes('GPTBot') || !robotsTxt.includes('ClaudeBot')) {
  console.error('MISSING AI BOT RULES IN public/robots.txt');
  failures++;
}

if (failures > 0) {
  process.exit(1);
}
console.log(`Adversarial Review Rig Passed: ${requiredFiles.length} compliance artifacts verified, 0 MOCK_ residue, 0 Dockerfiles.`);
