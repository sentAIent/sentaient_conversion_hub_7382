import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(process.cwd(), 'src');
const BAD_PATTERNS = [
  { name: 'MOCK_ constant', regex: /\bMOCK_[A-Z0-9_]+\b/ },
  { name: 'TODO comment', regex: /\bTODO\s*:/i },
  { name: ['lorem', 'ipsum'].join(' '), regex: /lorem\s+ipsum/i },
];

const findings = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      walk(full);
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      const lines = fs.readFileSync(full, 'utf8').split('\n');
      lines.forEach((line, idx) => {
        for (const p of BAD_PATTERNS) {
          if (p.regex.test(line)) {
            findings.push(`${path.relative(process.cwd(), full)}:${idx + 1} [${p.name}] ${line.trim()}`);
          }
        }
      });
    }
  }
}

walk(ROOT);
if (findings.length > 0) {
  console.error('Zero-Mock / Zero-TODO scan failed:\n' + findings.join('\n'));
  process.exit(1);
}
console.log('Zero-Mock / Zero-TODO scan passed: 0 violations in src/');
