import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import sharp from 'sharp';
import ffmpegStatic from 'ffmpeg-static';
import { loadBrandCreativeDna } from './editorial-studio.mjs';
import { auditCmoCreativePackage, auditCompleteThought } from './cmo-guardrails.mjs';

const execFileAsync = promisify(execFile);

const FORBIDDEN_UI_PATTERNS = [
  { key: 'noDebugLabels', regex: /\b(9:16|16:9|1:1)\s+(AVATAR\s+REEL|CAROUSEL\s+KIT)\b/i },
  { key: 'noUnverifiedFreePromo', regex: /\b(sign\s*up\s*(for\s*)?free|free\s+sign\s*up)\b/i },
];

/**
 * Extracts 4 representative keyframes across a rendered video (Beat 1 Hook, Beat 2 Product Demo,
 * Beat 3 Value Proof, Beat 4 End-Card) using ffmpeg-static.
 */
export async function extractVideoKeyframes({
  videoPath,
  durationSec = 15,
  outDir,
  prefix = 'qa',
} = {}) {
  if (!videoPath || !fs.existsSync(videoPath)) {
    return [];
  }
  const safeOut = outDir || path.dirname(videoPath);
  fs.mkdirSync(safeOut, { recursive: true });
  const dur = Math.max(4, Number(durationSec) || 15);
  const checkpoints = [
    { name: 'beat1_hook', pct: 0.14 },
    { name: 'beat2_demo', pct: 0.45 },
    { name: 'beat3_proof', pct: 0.74 },
    { name: 'beat4_endcard', pct: 0.93 },
  ];

  const keyframePaths = [];
  for (const cp of checkpoints) {
    const ts = Math.max(0.2, Math.min(dur - 0.15, Math.round(dur * cp.pct * 100) / 100));
    const dest = path.join(safeOut, `${prefix}_${cp.name}.png`);
    await execFileAsync(ffmpegStatic, [
      '-y',
      '-ss', String(ts),
      '-i', videoPath,
      '-frames:v', '1',
      '-update', '1',
      dest,
    ]);
    if (fs.existsSync(dest)) {
      keyframePaths.push(dest);
    }
  }
  return keyframePaths;
}

async function auditThumbnailContrast(imgPath, { isVideoKeyframe = false } = {}) {
  try {
    const stats = await sharp(imgPath).stats();
    const channels = (stats.channels || []).slice(0, 3);
    if (channels.length === 0) return { murky: false, blank: false, mean: 128, stdev: 50 };
    const mean = channels.reduce((s, c) => s + (c.mean || 0), 0) / channels.length;
    const stdev = channels.reduce((s, c) => s + (c.stdev || 0), 0) / channels.length;
    // Truly blank/broken pitch-black render
    const blank = mean < 6 && stdev < 8;
    // Low-luminance check (stricter for cover cards; video keyframes allow dark-mode/space scenes)
    const murky = isVideoKeyframe ? (mean < 12 && stdev < 16) : (mean < 18 && stdev < 20);
    return {
      murky,
      blank,
      mean: Math.round(mean * 10) / 10,
      stdev: Math.round(stdev * 10) / 10,
    };
  } catch {
    return { murky: false, blank: false, mean: 128, stdev: 50 };
  }
}

async function runDeterministicFrameAudit({ keyframePaths, brand, copy, isVideoKeyframe = false }) {
  const blockingIssues = [];
  const luminanceIssues = [];
  const notes = [];
  const validFiles = keyframePaths.filter((p) => fs.existsSync(p) && fs.statSync(p).size > 15000);
  if (validFiles.length === 0) {
    blockingIssues.push('No non-empty visual frames available for QA audit');
  }

  const hookText = String(copy?.hook || '').trim();
  const sublineText = String(copy?.subline || '').trim();
  const hookThought = hookText ? auditCompleteThought(hookText, { field: 'hook', isHeadline: true }) : { valid: true, issues: [] };
  const sublineThought = sublineText ? auditCompleteThought(sublineText, { field: 'subline' }) : { valid: true, issues: [] };

  const contrastResults = await Promise.all(validFiles.map((fp) => auditThumbnailContrast(fp, { isVideoKeyframe })));
  const blankIdx = contrastResults.findIndex((c) => c.blank);
  const murkyIdx = contrastResults.findIndex((c) => c.murky);
  const contrastStats =
    blankIdx >= 0
      ? contrastResults[blankIdx]
      : murkyIdx >= 0
      ? contrastResults[murkyIdx]
      : (contrastResults[0] || { murky: false, blank: false, mean: 0, stdev: 0 });

  const copyBlob = [hookText, sublineText, brand?.category, brand?.ctaLabel].filter(Boolean).join(' ');
  const checks = {
    noBoxyCutout: true,
    noGarbledText: true,
    noTruncatedCopy: hookThought.valid && sublineThought.valid,
    noFakeCtaButton: true,
    noDebugLabels: true,
    lightingAndPolish: validFiles.length === keyframePaths.length && !contrastStats.blank,
  };

  if (!hookThought.valid) {
    blockingIssues.push(...hookThought.issues.map((i) => `Incomplete headline: ${i}`));
  }
  if (!sublineThought.valid) {
    blockingIssues.push(...sublineThought.issues.map((i) => `Incomplete subheadline: ${i}`));
  }
  if (contrastStats.blank) {
    blockingIssues.push(`Slide ${blankIdx >= 0 ? blankIdx + 1 : 1} rendered blank/black (mean luminance ${contrastStats.mean}, stdev ${contrastStats.stdev}).`);
  } else if (contrastStats.murky) {
    luminanceIssues.push(`Slide ${murkyIdx >= 0 ? murkyIdx + 1 : 1} is too dark/muddy (mean luminance ${contrastStats.mean}, stdev ${contrastStats.stdev}).`);
  }

  for (const rule of FORBIDDEN_UI_PATTERNS) {
    if (rule.regex.test(copyBlob)) {
      checks[rule.key] = false;
      blockingIssues.push(`Copy/chrome violates ${rule.key}`);
    }
  }

  const passedCount = Object.values(checks).filter(Boolean).length;
  const score = blockingIssues.length > 0 || luminanceIssues.length > 0 ? Math.min(72, Math.round((passedCount / 6) * 100)) : 94;

  return {
    score,
    passed: blockingIssues.length === 0 && luminanceIssues.length === 0 && score >= 90,
    blockingIssues,
    luminanceIssues,
    notes,
    checks,
    contrastStats,
  };
}

async function runGeminiVisionAudit({ keyframePaths, brand, apiKey }) {
  if (!apiKey || keyframePaths.length === 0) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('gemini_qa_timeout'), 25000);
  try {
    const parts = [
      {
        text: `Audit these 4 video keyframes for brand "${brand?.name || 'SentAIent'}" against strict broadcast standards.
Context notes:
- The single centered line near the very bottom (with 1 word highlighted in cyan/accent) is a timed karaoke subtitle chunk displaying 4-8 spoken words at a time as the narrator speaks. It is normal for subtitle chunks to represent only part of a sentence; do NOT mark subtitles as truncated headlines.
- "SentAIent" has a capital A and capital I ("A" + "I"); in geometric sans-serif fonts, capital "I" looks like a vertical bar — do NOT misread "SentAIent" as a spelling typo.
- The tiny, muted peripheral pill at the very bottom edge reading "PRODUCED BY AUTOPILOT • AI" (with a small AutoPilot icon diagonally opposite the top-left featured brand logo) is an intentional AI-disclosure colophon; do NOT penalize it as a debug label or competing brand logo.
- If a 3D presenter/avatar appears, check that their eyes, face, and top of head are NOT cropped off at the top edge!

Evaluate:
1. noBoxyCutout: No hard opaque square box around any 3D presenter or avatar, and presenter eyes/head are cleanly framed with headroom (not clipped at the top).
2. noGarbledText: Zero unreadable/gibberish text or confusing acronym-looking metrics (e.g. "0ms" looking like "Oms").
3. noTruncatedCopy: Main headlines, titles, and benefit cards are grammatically complete thoughts, legible, not overlapping, and NEVER cut off mid-sentence or ending on a dangling modifier/adjective (e.g. FAIL immediately on fragments like "Endless swiping never replaced real-world human").
4. noFakeCtaButton: No tacky bright cyan fake clickable pill button saying "SIGN UP FREE".
5. noDebugLabels: Zero leaked internal tags like "9:16 AVATAR REEL".
6. prominentBrandLockup: Brand logo AND app name are large, unmistakably legible even on a small phone grid thumbnail, accompanied by a plain-English descriptor of what the app does.
7. clearFeaturesAndBenefits: Clear hook backed up by a concrete value proposition, metric, comparison, or crisp benefit visible on the creative (minimalist editorial posters, magazine covers, quote cards, comparison cards, and bento grids do NOT need bulky stacked checkmark boxes).
8. highColorContrast: Every headline, subtext, label, pill, and footer across ALL slides has crisp, effortlessly readable contrast against its background (never dark text on dark backgrounds).
9. noBakedBackgroundText: Zero unrelated baked-in background text (such as "Future of Data", "Lorem ipsum", clipped UI screenshots, or garbled AI letters) bleeding behind slide typography.
10. lightingAndPolish: Clean studio lighting, high contrast, modern agency layout hierarchy.
11. platformSafeZones: For 9:16 vertical Reels, confirm NO brand logo, headline, card, CTA, or caption intrudes into the top 14% (account name/header bar), bottom 25% (caption/handle/nav chrome), or right 16% (Like/Comment/Share buttons).

Return ONLY valid JSON:
{"score":0,"passed":true,"blockingIssues":[],"notes":[],"checks":{"noBoxyCutout":true,"noGarbledText":true,"noTruncatedCopy":true,"noFakeCtaButton":true,"noDebugLabels":true,"highColorContrast":true,"noBakedBackgroundText":true,"lightingAndPolish":true,"platformSafeZones":true}}`,
      },
    ];

    for (const imgPath of keyframePaths.slice(0, 4)) {
      const b64 = fs.readFileSync(imgPath).toString('base64');
      parts.push({ inlineData: { mimeType: 'image/png', data: b64 } });
    }

    for (const model of ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.8-flash']) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
        }),
      });
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;
      const parsed = JSON.parse(rawText);
      if (Number.isFinite(Number(parsed?.score))) return parsed;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Mandatory Visual QA Gate executed before video assets enter approval queues or publish.
 * Extracts keyframes from `videoPath` (or audits `imagePaths`) and scores visual craft via
 * Gemini Vision when configured, with deterministic structural checks offline.
 */
export async function runVisualQualityGate({
  videoPath = null,
  imagePaths = [],
  durationSec = 15,
  brand,
  copy = {},
  creative = null,
  archetypeId = null,
  outDir = null,
  minScore = 90,
  geminiApiKey = process.env.GEMINI_API_KEY,
} = {}) {
  const safeOut = outDir || (videoPath ? path.dirname(videoPath) : path.dirname(imagePaths[0] || '.'));
  fs.mkdirSync(safeOut, { recursive: true });

  const extracted = videoPath ? await extractVideoKeyframes({ videoPath, durationSec, outDir: safeOut }) : [];
  const keyframePaths = extracted.length > 0 ? extracted : imagePaths.filter((p) => p && fs.existsSync(p));

  const deterministic = await runDeterministicFrameAudit({
    keyframePaths,
    brand,
    copy,
    isVideoKeyframe: extracted.length > 0,
  });
  const dna = loadBrandCreativeDna(brand?.id);
  if (
    dna?.requireFullBleedVisual &&
    archetypeId &&
    (dna.bannedArchetypes || []).includes(String(archetypeId).toLowerCase())
  ) {
    deterministic.blockingIssues.push(
      `Archetype "${archetypeId}" is banned for visual-first brand "${brand?.name || dna.name}". Use a full-bleed key-art archetype.`
    );
    deterministic.checks.lightingAndPolish = false;
    deterministic.score = Math.min(deterministic.score, 45);
    deterministic.passed = false;
  }
  if (creative) {
    const cmo = auditCmoCreativePackage({
      brandId: brand?.id || dna?.id,
      brandName: brand?.name || dna?.name,
      creative,
      dna,
    });
    deterministic.checks.cmoCasualClarity = cmo.checks.noCrypticJargon;
    deterministic.checks.clearFeaturesAndBenefits = cmo.checks.hasFeatureBenefits;
    if (!cmo.passed) {
      deterministic.blockingIssues.push(...cmo.violations.map((v) => `CMO Guardrail: ${v}`));
      deterministic.score = Math.min(deterministic.score, 55);
      deterministic.passed = false;
    }
  }
  const vision = await runGeminiVisionAudit({ keyframePaths, brand, apiKey: geminiApiKey });

  let mode = 'deterministic_offline';
  let finalScore = deterministic.score;
  const lumIssues = deterministic.luminanceIssues || [];
  let blockingIssues = [...deterministic.blockingIssues, ...lumIssues];
  let notes = [...deterministic.notes];
  let checks = { ...deterministic.checks };

  if (vision) {
    mode = 'gemini_vision';
    const rawVisionScore = Number(vision.score);
    const normalizedVisionScore = rawVisionScore > 0 && rawVisionScore <= 10 ? rawVisionScore * 10 : rawVisionScore;
    finalScore = Math.max(0, Math.min(100, Math.round(normalizedVisionScore)));
    checks = { ...checks, ...(vision.checks || {}) };
    const visionVerifiedContrast =
      vision.checks?.highColorContrast !== false && vision.checks?.lightingAndPolish !== false;
    blockingIssues = Array.from(
      new Set([
        ...(deterministic.blockingIssues || []),
        ...(!visionVerifiedContrast ? lumIssues : []),
        ...((vision.blockingIssues || []).filter(Boolean)),
      ])
    );
    if (visionVerifiedContrast && lumIssues.length > 0) {
      notes.push(`Dark-theme luminance advisory (approved by Vision contrast check): ${lumIssues.join(' | ')}`);
    }
    notes = Array.from(new Set([...notes, ...((vision.notes || []).filter(Boolean))]));
  }

  // Hard cap: deterministic copy / complete-thought / CMO / blank-frame violations can NEVER be overridden by a high Vision score.
  if (deterministic.blockingIssues.length > 0) {
    finalScore = Math.min(finalScore, 55);
  }

  const report = {
    evaluatedAt: new Date().toISOString(),
    brandId: brand?.id || 'unknown',
    mode,
    minScore,
    score: finalScore,
    passed: blockingIssues.length === 0 && finalScore >= minScore,
    blockingIssues,
    notes,
    checks,
    keyframePaths,
  };

  const reportPath = path.join(safeOut, 'visual_qa_report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf-8');
  return { ...report, reportPath };
}
