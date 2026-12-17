import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const srcHtml = path.join(distDir, 'index.html');
const embedDir = path.join(distDir, 'embed', 'maya');
const destHtml = path.join(embedDir, 'index.html');

if (!fs.existsSync(srcHtml)) {
  console.error(`[sync-embed-entry] Missing build artifact: ${srcHtml}`);
  process.exit(1);
}

fs.mkdirSync(embedDir, { recursive: true });
fs.copyFileSync(srcHtml, destHtml);
console.log(`[sync-embed-entry] Copied ${srcHtml} -> ${destHtml}`);
