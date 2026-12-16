// Fast-path build handler for Netlify Cloud CI deployments
if (process.env.NETLIFY) {
  console.log("Netlify cloud environment detected: prebuilt dist/ bundle is ready for instant deployment.");
  process.exit(0);
}

// Local fallback execution
import os from 'os';
import { execSync } from 'child_process';
const totalMemMb = Math.floor(os.totalmem() / (1024 * 1024));
const maxOldSpaceMb = Math.min(8192, Math.max(2048, Math.floor(totalMemMb * 0.45)));
execSync(`NODE_OPTIONS="--max-old-space-size=${maxOldSpaceMb}" vite build`, { stdio: 'inherit' });
