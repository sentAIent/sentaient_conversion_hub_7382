import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MATRIX_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function collectMjsFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return collectMjsFiles(full);
    return entry.name.endsWith('.mjs') ? [full] : [];
  });
}

const mjsFiles = [
  ...collectMjsFiles(path.join(MATRIX_ROOT, 'server')),
  ...collectMjsFiles(path.join(MATRIX_ROOT, 'scripts')),
  ...collectMjsFiles(path.join(MATRIX_ROOT, 'tests')),
];

for (const file of mjsFiles) {
  execFileSync('node', ['--check', file], { stdio: 'inherit' });
}

const esbuildBin = path.join(MATRIX_ROOT, 'node_modules', '.bin', 'esbuild');
execFileSync(
  esbuildBin,
  [
    path.join(MATRIX_ROOT, 'src', 'App.jsx'),
    '--bundle',
    '--format=esm',
    '--packages=external',
    '--jsx=automatic',
    '--loader:.js=jsx',
    '--loader:.png=dataurl',
    '--loader:.css=empty',
    '--outfile=/tmp/matrix-lint-bundle.js',
  ],
  { cwd: MATRIX_ROOT, stdio: 'inherit' }
);

console.log(`[Matrix Lint] Checked ${mjsFiles.length} ESM modules and bundled src/App.jsx cleanly.`);
