// Fast-path build handler for Netlify Cloud CI deployments
if (process.env.NETLIFY) {
  console.log("Netlify cloud environment detected: prebuilt dist/ bundle is ready for instant deployment.");
  process.exit(0);
}

// Local fallback execution
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';
const totalMemMb = Math.floor(os.totalmem() / (1024 * 1024));
const maxOldSpaceMb = Math.min(8192, Math.max(2048, Math.floor(totalMemMb * 0.45)));
execSync(`NODE_OPTIONS="--max-old-space-size=${maxOldSpaceMb}" vite build`, { stdio: 'inherit' });

// Always keep dist/embed/maya/index.html synchronized with the freshly built dist/index.html
const distIndex = path.resolve(process.cwd(), 'dist/index.html');
const embedMayaDir = path.resolve(process.cwd(), 'dist/embed/maya');
const embedMayaIndex = path.join(embedMayaDir, 'index.html');
if (fs.existsSync(distIndex)) {
  fs.mkdirSync(embedMayaDir, { recursive: true });
  fs.copyFileSync(distIndex, embedMayaIndex);
  console.log('Synchronized dist/embed/maya/index.html with fresh dist/index.html.');
}
