#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const targetDir = path.resolve(process.cwd(), 'src');
const findings = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      const content = fs.readFileSync(full, 'utf8');
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        if (/\bMOCK_[A-Z0-9_]+/.test(line) || /\balert\s*\(/.test(line)) {
          findings.push(`${path.relative(process.cwd(), full)}:${idx + 1}: ${line.trim()}`);
        }
      });
    }
  }
}

walk(targetDir);
if (findings.length > 0) {
  console.error('Zero-Mock / Alert Audit FAILED:\n' + findings.join('\n'));
  process.exit(1);
}
console.log('Zero-Mock & Guideline 2.1 Audit PASSED (0 MOCK_ symbols, 0 alert() calls).');
