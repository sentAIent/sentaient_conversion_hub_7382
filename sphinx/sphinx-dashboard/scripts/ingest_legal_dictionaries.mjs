// sphinx/sphinx-dashboard/scripts/ingest_legal_dictionaries.mjs
// Automated Ingestion and Partitioning of Unabridged Legal Dictionaries:
// 1. Black's Law Dictionary (2nd Edition 1910) - 13,261 entries
// 2. John Bouvier's Law Dictionary (Revised 6th Edition 1856) - ~9,000 entries across 24 volumes
// Generates partitioned letter JSON files and a lightweight master search index for sub-millisecond retrieval.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outLegalDir = path.join(rootDir, 'public', 'data', 'legal');
const blacksOutDir = path.join(outLegalDir, 'blacks');
const bouvierOutDir = path.join(outLegalDir, 'bouvier');

fs.mkdirSync(blacksOutDir, { recursive: true });
fs.mkdirSync(bouvierOutDir, { recursive: true });

async function ingestBlacks() {
  console.log("=== INGESTING BLACK'S LAW DICTIONARY (2ND ED 1910) ===");
  const rawPath = "/Users/infinitealpha/.gemini/antigravity/brain/99241934-e1b9-48ad-9a9f-e172bbe5249d/.system_generated/steps/51750/content.md";
  const rawContent = fs.readFileSync(rawPath, 'utf8');
  const jsonStart = rawContent.indexOf('[');
  const jsonEnd = rawContent.lastIndexOf(']') + 1;
  const entries = JSON.parse(rawContent.slice(jsonStart, jsonEnd));
  console.log(`Found ${entries.length} raw Black's Law entries.`);

  const letterBuckets = {};
  for (let c = 65; c <= 90; c++) {
    letterBuckets[String.fromCharCode(c)] = [];
  }

  const masterIndex = [];

  for (const item of entries) {
    const term = (item.title || '').trim();
    if (!term) continue;

    // Clean body HTML tags like <br>, <i>, etc.
    const body = String(item.body || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();

    let letter = (item.letter || term[0] || 'A').toUpperCase();
    if (!letterBuckets[letter]) {
      letter = 'A';
    }

    const cleanEntry = {
      term: term,
      letter: letter,
      body: body,
      source: "Black's Law Dictionary (2nd Ed. 1910)"
    };

    letterBuckets[letter].push(cleanEntry);
    masterIndex.push({
      term: term,
      source: 'BLACKS',
      letter: letter.toLowerCase()
    });
  }

  for (const [letter, items] of Object.entries(letterBuckets)) {
    const filePath = path.join(blacksOutDir, `${letter.toLowerCase()}.json`);
    fs.writeFileSync(filePath, JSON.stringify(items, null, 2), 'utf8');
    console.log(`Saved Black's Law letter ${letter}: ${items.length} entries`);
  }

  return masterIndex;
}

async function ingestBouvier() {
  console.log("\n=== INGESTING BOUVIER'S LAW DICTIONARY (6TH ED 1856) ===");
  const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'y'];
  const masterIndex = [];

  for (const letter of letters) {
    const url = `http://www.constitution.org/bouv/bouvier${letter}.txt`;
    console.log(`Fetching Bouvier volume letter '${letter.toUpperCase()}' from ${url}...`);

    let rawText = '';
    // Check if letter A is already cached locally
    if (letter === 'a') {
      const cached = "/Users/infinitealpha/.gemini/antigravity/brain/99241934-e1b9-48ad-9a9f-e172bbe5249d/.system_generated/steps/51764/content.md";
      if (fs.existsSync(cached)) {
        rawText = fs.readFileSync(cached, 'utf8');
      }
    }

    if (!rawText) {
      try {
        let res = await fetch(url);
        if (!res.ok && letter === 'u') {
          // Fallback to HTML version on constitution.org
          const htmlUrl = 'http://www.constitution.org/bouv/bouvier_u.htm';
          console.log(`Trying HTML fallback for letter U: ${htmlUrl}...`);
          res = await fetch(htmlUrl);
        }
        if (!res.ok) {
          console.warn(`Failed to fetch ${url}: ${res.statusText}`);
          continue;
        }
        rawText = await res.text();
        if (rawText.includes('<HTML>') || rawText.includes('<!DOCTYPE')) {
          rawText = rawText
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<\/p>/gi, '\n\n')
            .replace(/<[^>]+>/g, '')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'");
        }
      } catch (err) {
        console.error(`Error fetching letter ${letter}:`, err.message);
        continue;
      }
    }

    const lines = rawText.split('\n');
    let startIdx = 0;
    // Skip preface if present in letter A
    for (let i = 0; i < Math.min(lines.length, 300); i++) {
      if (lines[i].includes('A, the first letter') || lines[i].includes('A MENSA ET THORO')) {
        startIdx = i;
        break;
      }
    }

    const volumeLines = startIdx > 0 ? lines.slice(startIdx) : lines;
    const entries = [];
    let currentTerm = null;
    let currentBody = [];

    for (let i = 0; i < volumeLines.length; i++) {
      const line = volumeLines[i].trim();
      if (!line) {
        if (currentBody.length > 0 && currentBody[currentBody.length - 1] !== '') {
          currentBody.push('');
        }
        continue;
      }

      // Term pattern: starts with capital letters, spaces, hyphens, parentheses, followed by comma/period
      const match = volumeLines[i].match(/^([A-Z][A-Z0-9\s\/\-\'\(\)\&]+?)(?:,\s*|\.\s+)(.*)/);
      if (
        match && 
        match[1].length >= 1 && 
        match[1].length < 80 && 
        match[1] === match[1].toUpperCase() && 
        !match[1].startsWith('VOL.') && 
        !match[1].startsWith('CHAPTER') &&
        !match[1].startsWith('LAW DICTIONARY')
      ) {
        if (currentTerm) {
          entries.push({
            term: currentTerm,
            letter: letter.toUpperCase(),
            body: currentBody.join(' ').replace(/\s+/g, ' ').trim(),
            source: "Bouvier's Law Dictionary (6th Ed. 1856)"
          });
        }
        currentTerm = match[1].trim();
        currentBody = [match[2]];
      } else if (currentTerm) {
        currentBody.push(line);
      }
    }

    if (currentTerm) {
      entries.push({
        term: currentTerm,
        letter: letter.toUpperCase(),
        body: currentBody.join(' ').replace(/\s+/g, ' ').trim(),
        source: "Bouvier's Law Dictionary (6th Ed. 1856)"
      });
    }

    const filePath = path.join(bouvierOutDir, `${letter}.json`);
    fs.writeFileSync(filePath, JSON.stringify(entries, null, 2), 'utf8');
    console.log(`Saved Bouvier letter ${letter.toUpperCase()}: ${entries.length} entries`);

    for (const entry of entries) {
      masterIndex.push({
        term: entry.term,
        source: 'BOUVIER',
        letter: letter
      });
    }
  }

  return masterIndex;
}

async function run() {
  const blacksIndex = await ingestBlacks();
  const bouvierIndex = await ingestBouvier();

  const combinedIndex = [...blacksIndex, ...bouvierIndex];
  console.log(`\n=== TOTAL UNABRIDGED LEGAL CORPUS: ${combinedIndex.length} ENTRIES ===`);
  console.log(`Black's Law (1910): ${blacksIndex.length} entries`);
  console.log(`Bouvier's (1856): ${bouvierIndex.length} entries`);

  const indexFilePath = path.join(outLegalDir, 'legal_terms_index.json');
  fs.writeFileSync(indexFilePath, JSON.stringify(combinedIndex), 'utf8');
  console.log(`Saved unified master index to ${indexFilePath} (${(fs.statSync(indexFilePath).size / 1024).toFixed(1)} KB)`);

  // Mirror to dist/sphinx/data/legal if dist exists
  const distLegalDir = path.join(rootDir, '..', '..', 'dist', 'sphinx', 'data', 'legal');
  if (fs.existsSync(path.dirname(distLegalDir))) {
    fs.cpSync(outLegalDir, distLegalDir, { recursive: true });
    console.log(`Mirrored full legal corpus to ${distLegalDir}`);
  }

  console.log('Ingestion and partitioning complete!');
}

run().catch(err => {
  console.error("Ingestion failed:", err);
  process.exit(1);
});
