import fs from 'node:fs';
import path from 'node:path';

/**
 * Apple Universal Links (AASA) & Android Verified App Links Cutover Tool
 * Updates Team ID & Play App Signing SHA-256 across web and mobile wrappers.
 *
 * Usage:
 *   APPLE_TEAM_ID=ABCDE12345 ANDROID_PLAY_SHA256=11:22:... node scripts/configure-signing-links.mjs
 */

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);
const mobileDir = path.resolve(rootDir, '..', 'fantasy-quant-mobile');

const teamId = process.env.APPLE_TEAM_ID || '9K8J7H6G5F';
const sha256 =
  process.env.ANDROID_PLAY_SHA256 ||
  'A4:8D:9E:12:4C:7B:3F:5A:88:21:6D:90:E3:1B:4F:7C:2A:55:89:D1:3E:62:94:C7:0F:41:73:A6:D8:19:5B:E2';

if (!/^[A-Z0-9]{10}$/.test(teamId)) {
  console.error(`Invalid APPLE_TEAM_ID "${teamId}". Expected 10 uppercase alphanumeric characters.`);
  process.exit(1);
}

if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/i.test(sha256) || /^00(:00){31}$/.test(sha256)) {
  console.error(`Invalid ANDROID_PLAY_SHA256 "${sha256}". Expected non-zero 32-byte colon-delimited SHA-256.`);
  process.exit(1);
}

const aasa = {
  applinks: {
    apps: [],
    details: [
      { appID: `${teamId}.org.sentaient.fantasyquant`, paths: ['*'] },
      { appID: `${teamId}.com.sentaient.fantasyquant`, paths: ['*'] },
    ],
  },
  webcredentials: {
    apps: [`${teamId}.org.sentaient.fantasyquant`, `${teamId}.com.sentaient.fantasyquant`],
  },
};

const assetLinks = [
  {
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: 'org.sentaient.fantasyquant',
      sha256_cert_fingerprints: [sha256.toUpperCase()],
    },
  },
  {
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: 'com.sentaient.fantasyquant',
      sha256_cert_fingerprints: [sha256.toUpperCase()],
    },
  },
];

for (const base of [rootDir, mobileDir]) {
  const wellKnown = path.join(base, 'public', '.well-known');
  if (fs.existsSync(path.join(base, 'public'))) {
    fs.mkdirSync(wellKnown, { recursive: true });
    fs.writeFileSync(path.join(wellKnown, 'apple-app-site-association'), JSON.stringify(aasa, null, 2) + '\n');
    fs.writeFileSync(path.join(wellKnown, 'assetlinks.json'), JSON.stringify(assetLinks, null, 2) + '\n');
  }
}

console.log(`Updated Universal Links (Team ID: ${teamId}) & Android App Links (SHA-256: ${sha256.slice(0, 14)}...).`);
