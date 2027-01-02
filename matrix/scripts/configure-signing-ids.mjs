import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WORKSPACE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function parseArgs(argv) {
  const out = { dryRun: false };
  for (const arg of argv) {
    if (arg === '--dry-run') out.dryRun = true;
    else if (arg.startsWith('--apple-team-id=')) out.appleTeamId = arg.slice('--apple-team-id='.length).trim();
    else if (arg.startsWith('--sha256-icebreaker=')) out.shaIcebreaker = arg.slice('--sha256-icebreaker='.length).trim();
    else if (arg.startsWith('--sha256-maya=')) out.shaMaya = arg.slice('--sha256-maya='.length).trim();
    else if (arg.startsWith('--sha256-interstellar=')) out.shaInterstellar = arg.slice('--sha256-interstellar='.length).trim();
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const hasAny = Boolean(args.appleTeamId || args.shaIcebreaker || args.shaMaya || args.shaInterstellar);

if (!hasAny) {
  console.log(`Usage: npm --prefix matrix run configure:signing -- [options]

Options:
  --apple-team-id=<10-CHAR>        Replace YOUR_APPLE_TEAM_ID in public/.well-known/apple-app-site-association
  --sha256-icebreaker=<AA:BB:...>  Replace placeholder SHA-256 in icebreaker/b2b-portal/public/.well-known/assetlinks.json
  --sha256-maya=<AA:BB:...>        Replace placeholder SHA-256 in maya/public/.well-known/assetlinks.json
  --dry-run                        Preview updates without modifying files`);
  process.exit(0);
}

const updates = [];

if (args.appleTeamId) {
  if (!/^[A-Z0-9]{10}$/i.test(args.appleTeamId)) {
    console.error(`Invalid --apple-team-id "${args.appleTeamId}" (expected 10 alphanumeric chars).`);
    process.exit(1);
  }
  for (const [label, relPath] of [
    ['Interstellar AASA Apple Team ID', 'public/interstellar-game/.well-known/apple-app-site-association'],
    ['Legal Eagle AASA Apple Team ID', 'legaleagle/public/.well-known/apple-app-site-association'],
    ['SPHINX AASA Apple Team ID', 'sphinx/sphinx-dashboard/public/.well-known/apple-app-site-association'],
    ['Liquid AASA Apple Team ID', 'finance_app/public/.well-known/apple-app-site-association'],
    ['Icebreaker AASA Apple Team ID', 'icebreaker/b2b-portal/public/.well-known/apple-app-site-association'],
    ['Maya AASA Apple Team ID', 'maya/public/.well-known/apple-app-site-association'],
    ['Contango AASA Apple Team ID', 'lim_clone/public/.well-known/apple-app-site-association'],
    ['MindWave / Root AASA Apple Team ID', 'public/.well-known/apple-app-site-association'],
  ]) {
    const aasaPath = path.join(WORKSPACE_ROOT, relPath);
    if (!fs.existsSync(aasaPath)) continue;
    const raw = fs.readFileSync(aasaPath, 'utf8');
    const next = raw.replace(/YOUR_APPLE_TEAM_ID|TEAMID12345|TEAM_ID|TEAMID/g, args.appleTeamId.toUpperCase());
    updates.push({ label, file: aasaPath, changed: next !== raw, next });
  }
}

const shaTargets = [
  ['Icebreaker assetlinks.json SHA-256', 'icebreaker/b2b-portal/public/.well-known/assetlinks.json', args.shaIcebreaker],
  ['Maya assetlinks.json SHA-256', 'maya/public/.well-known/assetlinks.json', args.shaMaya],
  ['Interstellar assetlinks.json SHA-256', 'public/interstellar-game/.well-known/assetlinks.json', args.shaInterstellar],
];

for (const [label, relPath, sha] of shaTargets) {
  if (!sha) continue;
  const normalized = sha.toUpperCase();
  if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(normalized)) {
    console.error(`Invalid SHA-256 fingerprint "${sha}" for ${label} (expected 32 colon-separated hex bytes).`);
    process.exit(1);
  }
  const fullPath = path.join(WORKSPACE_ROOT, relPath);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const parsed = JSON.parse(raw);
  for (const entry of parsed) {
    if (entry?.target?.sha256_cert_fingerprints) {
      entry.target.sha256_cert_fingerprints = [normalized];
    }
  }
  const next = JSON.stringify(parsed, null, 2) + '\n';
  updates.push({ label, file: fullPath, changed: next !== raw, next });
}

for (const u of updates) {
  const rel = path.relative(WORKSPACE_ROOT, u.file);
  if (!u.changed) {
    console.log(`[SKIP] ${u.label}: ${rel} already matches.`);
    continue;
  }
  if (args.dryRun) {
    console.log(`[DRY-RUN] Would update ${u.label} (${rel}).`);
  } else {
    fs.writeFileSync(u.file, u.next, 'utf8');
    console.log(`[UPDATED] ${u.label} (${rel}).`);
  }
}
