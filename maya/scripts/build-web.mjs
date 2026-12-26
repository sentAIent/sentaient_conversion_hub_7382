import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mayaRoot = path.resolve(__dirname, '..');
const apiDir = path.join(mayaRoot, 'src/app/api');
const backupDir = path.join(mayaRoot, '.api-static-export-backup');
const outDir = path.join(mayaRoot, 'out');
const publicMayaDir = path.resolve(mayaRoot, '../public/maya');

function restoreApiDir() {
  if (fs.existsSync(backupDir) && !fs.existsSync(apiDir)) {
    fs.renameSync(backupDir, apiDir);
    console.log('Restored maya/src/app/api after static export.');
  }
}

process.on('SIGINT', () => {
  restoreApiDir();
  process.exit(130);
});
process.on('SIGTERM', () => {
  restoreApiDir();
  process.exit(143);
});

let moved = false;
try {
  if (fs.existsSync(backupDir)) {
    throw new Error(`Backup directory already exists at ${backupDir}. Aborting to avoid overwriting.`);
  }
  if (fs.existsSync(apiDir)) {
    fs.renameSync(apiDir, backupDir);
    moved = true;
    console.log('Temporarily excluded maya/src/app/api for Next.js static export.');
  }

  execSync('NEXT_PUBLIC_BASE_PATH=/maya NODE_ENV=production npx next build', {
    cwd: mayaRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      NEXT_PUBLIC_BASE_PATH: '/maya',
      NODE_ENV: 'production',
    },
  });
} finally {
  if (moved) {
    restoreApiDir();
  }
}

const outIndex = path.join(outDir, 'index.html');
if (!fs.existsSync(outIndex)) {
  throw new Error(`Expected static export at ${outIndex}, but it was not found.`);
}

fs.mkdirSync(publicMayaDir, { recursive: true });
execSync(`rsync -a --delete --exclude='avatars' "${outDir}/" "${publicMayaDir}/"`, {
  stdio: 'inherit',
});
console.log(`Synchronized ${outDir}/ -> ${publicMayaDir}/ (preserving avatars/).`);
