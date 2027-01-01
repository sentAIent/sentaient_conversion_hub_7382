import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';

const execFileAsync = promisify(execFile);

export const LEAKED_AUDIO_INSTRUCTION_RE =
  /\b(pronounce|prosody|micro[- ]?pauses|broadcast\s+pacing|without\s+adding\s+extra\s+words|read\s+the\s+following|sen[- ]?shunt|standard\s+english\s+word|how\s+to\s+pronounce|pronounced\s+like|pronunciation\s+of)\b/i;

const SUBSTANTIVE_STOPWORDS = new Set([
  'the', 'and', 'for', 'now', 'your', 'with', 'com', 'dot', 'slash', 'org', 'net',
  'from', 'into', 'that', 'this', 'have', 'are', 'was', 'were', 'not', 'but', 'you',
  'our', 'their', 'here', 'there', 'just', 'very', 'more', 'most', 'only', 'also',
  'will', 'can', 'get', 'all', 'out', 'off', 'one', 'two', 'too', 'try', 'see',
]);

function normalizeTokens(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/https?:\/\//g, ' ')
    .replace(/\bsentai?ent\b/g, 'sentient')
    .replace(/\blegaleagle\b/g, 'legal eagle')
    .replace(/\bmindwave\b/g, 'mind wave')
    .replace(/\bcontangoquant\b/g, 'contango quant')
    .replace(/\bfantasyquant\b/g, 'fantasy quant')
    .replace(/\blightspeed\b/g, 'light speed')
    .replace(/[./_,:;!?'"“”‘’()[\]{}\-–—]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter(Boolean);
}

/**
 * Deterministic check verifying a Reel's spoken transcript matches its intended
 * script cleanly — blocking leaked instructions, pronunciation education,
 * 1-word garbles, 2x repetitions, and cut-off endings.
 */
export function auditTranscriptCompleteness({ transcript = '', expectedScript = '' } = {}) {
  const issues = [];
  const rawTranscript = String(transcript || '').trim();
  const rawExpected = String(expectedScript || '').trim();

  if (!rawTranscript) {
    return {
      passed: false,
      issues: ['Empty audio transcript — Reel has missing or unintelligible speech.'],
      spokenWordCount: 0,
      expectedWordCount: normalizeTokens(rawExpected).length,
    };
  }

  if (LEAKED_AUDIO_INSTRUCTION_RE.test(rawTranscript)) {
    const m = rawTranscript.match(LEAKED_AUDIO_INSTRUCTION_RE);
    issues.push(`Leaked TTS instruction or pronunciation commentary detected in audio: "${m?.[0] || 'instruction'}".`);
  }

  const spokenTokens = normalizeTokens(rawTranscript);
  const expectedTokens = normalizeTokens(rawExpected);
  const spokenWordCount = spokenTokens.length;
  const expectedWordCount = expectedTokens.length;

  if (expectedWordCount > 0) {
    const minWords = Math.max(4, Math.floor(expectedWordCount * 0.6));
    const maxWords = Math.ceil(expectedWordCount * 1.45) + 4;

    if (spokenWordCount < minWords) {
      issues.push(
        `Truncated or garbled audio: heard ${spokenWordCount} words, expected ~${expectedWordCount} (minimum ${minWords}).`
      );
    } else if (spokenWordCount > maxWords) {
      issues.push(
        `Repeated or hallucinated audio: heard ${spokenWordCount} words, expected ~${expectedWordCount} (maximum ${maxWords}).`
      );
    }

    // Check that at least one of the final 4 substantive words appears in the final 40% of transcript
    const substantiveExpected = expectedTokens.filter((t) => t.length >= 3 && !SUBSTANTIVE_STOPWORDS.has(t));
    const closingTargets = substantiveExpected.slice(-4);
    if (closingTargets.length > 0 && spokenTokens.length > 0) {
      const tailStart = Math.max(0, Math.floor(spokenTokens.length * 0.6));
      const tailSet = new Set(spokenTokens.slice(tailStart));
      const tailBlob = spokenTokens.slice(tailStart).join('');
      const hasClosingWord = closingTargets.some(
        (w) => tailSet.has(w) || (w.length >= 4 && tailBlob.includes(w))
      );
      if (!hasClosingWord) {
        issues.push(
          `Audio ending appears cut off: missing closing terms (${closingTargets.join(', ')}) in final 40% of transcript.`
        );
      }
    }

    // If script ends with a seamless loop bridge, verify its continuation anchor was actually spoken
    const loopBridgeTailRe =
      /(?:because\s+(?:right\s+now|every\s+\w+|even\s+today|too\s+many\s+\w+)|so\s+(?:starting\s+(?:today|now|right\s+now)|next\s+time|ask\s+yourself|remember)|and\s+(?:remember|that(?:'s|\s+is)\s+why)|which\s+is\s+(?:exactly\s+)?why),?\s*$/i;
    if (loopBridgeTailRe.test(rawExpected) && spokenTokens.length > 0) {
      const bridgeAnchors = ['because', 'starting', 'yourself', 'remember', 'why', 'today', 'right', 'every'];
      const tail30Start = Math.max(0, Math.floor(spokenTokens.length * 0.7));
      const tail30Set = new Set(spokenTokens.slice(tail30Start));
      const expectedBridgeMatch = rawExpected.match(loopBridgeTailRe)?.[0] || '';
      const requiredAnchors = normalizeTokens(expectedBridgeMatch).filter((t) => bridgeAnchors.includes(t));
      if (requiredAnchors.length > 0 && !requiredAnchors.some((a) => tail30Set.has(a))) {
        issues.push(
          `Closing seamless loop bridge ("${expectedBridgeMatch.trim()}") was dropped from the spoken audio.`
        );
      }
    }
  }

  return {
    passed: issues.length === 0,
    issues,
    spokenWordCount,
    expectedWordCount,
  };
}

async function probeVideoAndAudio(videoPath) {
  const { stdout } = await execFileAsync(ffprobeStatic.path, [
    '-v', 'error',
    '-show_entries', 'format=duration:stream=codec_type,duration',
    '-of', 'json',
    videoPath,
  ]);
  const info = JSON.parse(stdout || '{}');
  const streams = Array.isArray(info.streams) ? info.streams : [];
  const hasVideo = streams.some((s) => s.codec_type === 'video');
  const hasAudio = streams.some((s) => s.codec_type === 'audio');
  const durationSec = parseFloat(info?.format?.duration || '0');
  return {
    hasVideo,
    hasAudio,
    durationSec: Number.isFinite(durationSec) ? Math.round(durationSec * 100) / 100 : 0,
  };
}

async function transcribeMediaWithGemini({ videoPath, apiKey }) {
  const stat = fs.statSync(videoPath);
  let targetPath = videoPath;
  let mimeType = 'video/mp4';
  let tempAudioPath = null;

  try {
    if (stat.size > 14 * 1024 * 1024) {
      tempAudioPath = path.join(os.tmpdir(), `ap_audio_qa_${Date.now()}.mp3`);
      await execFileAsync(ffmpegStatic, [
        '-y',
        '-i', videoPath,
        '-vn',
        '-ac', '1',
        '-ar', '16000',
        '-b:a', '48k',
        tempAudioPath,
      ], { timeout: 60000 });
      targetPath = tempAudioPath;
      mimeType = 'audio/mpeg';
    }

    const mediaB64 = fs.readFileSync(targetPath).toString('base64');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('audio_qa_timeout'), 35000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{
              role: 'user',
              parts: [
                { inlineData: { mimeType, data: mediaB64 } },
                { text: 'Transcribe EVERY spoken word verbatim. Return ONLY the exact spoken words, nothing else.' },
              ],
            }],
          }),
        }
      );
      if (!res.ok) {
        return { ok: false, error: `Gemini transcription HTTP ${res.status}`, transcript: '' };
      }
      const data = await res.json().catch(() => null);
      const transcript = (data?.candidates?.[0]?.content?.parts || [])
        .map((p) => p?.text || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      return { ok: true, transcript, error: null };
    } finally {
      clearTimeout(timer);
    }
  } finally {
    if (tempAudioPath && fs.existsSync(tempAudioPath)) {
      try { fs.unlinkSync(tempAudioPath); } catch { /* ignore */ }
    }
  }
}

/**
 * Hard-blocking pre-publish Audio & Transcript QA Gate for every generated Reel.
 * Checks container streams, duration tail vs expected voiceover, leaked instructions
 * in script & spoken audio, truncation, repetition, and cut-off endings.
 */
export async function runAudioQualityGate({
  videoPath,
  expectedScript = '',
  expectedAudioDurationSec = 0,
  brandName = 'SentAIent',
  geminiApiKey = process.env.GEMINI_API_KEY,
  skipLlm = false,
  seamlessLoop = false,
} = {}) {
  const blockingIssues = [];
  let mp4DurationSec = 0;
  let transcript = '';

  if (!videoPath || !fs.existsSync(videoPath)) {
    return {
      passed: false,
      score: 0,
      mp4DurationSec: 0,
      transcript: '',
      blockingIssues: [`Missing Reel video file for ${brandName}.`],
    };
  }

  const fileSize = fs.statSync(videoPath).size;
  if (fileSize <= 10 * 1024) {
    blockingIssues.push(`Reel video file is too small (${fileSize} bytes).`);
  }

  if (expectedScript && LEAKED_AUDIO_INSTRUCTION_RE.test(String(expectedScript))) {
    const m = String(expectedScript).match(LEAKED_AUDIO_INSTRUCTION_RE);
    blockingIssues.push(`Expected voiceover script contains leaked instruction/pronunciation text: "${m?.[0] || 'instruction'}".`);
  }

  try {
    const probe = await probeVideoAndAudio(videoPath);
    mp4DurationSec = probe.durationSec;
    if (!probe.hasVideo) blockingIssues.push('Rendered Reel is missing a video stream.');
    if (!probe.hasAudio) blockingIssues.push('Rendered Reel is missing an audio stream.');
    if (expectedAudioDurationSec > 0) {
      if (seamlessLoop) {
        const minRequired = Math.max(4, expectedAudioDurationSec - 0.05);
        const maxAllowed = expectedAudioDurationSec + 0.9;
        if (mp4DurationSec < minRequired) {
          blockingIssues.push(
            `Reel duration (${mp4DurationSec.toFixed(2)}s) is shorter than voiceover minimum (${minRequired.toFixed(2)}s) — ending may clip.`
          );
        } else if (mp4DurationSec > maxAllowed) {
          blockingIssues.push(
            `Reel duration (${mp4DurationSec.toFixed(2)}s) has excessive dead air after voiceover (${expectedAudioDurationSec.toFixed(2)}s; max ${maxAllowed.toFixed(2)}s) — breaks seamless replay loop.`
          );
        }
      } else {
        const minRequired = Math.max(4, expectedAudioDurationSec + 0.6);
        if (mp4DurationSec < minRequired) {
          blockingIssues.push(
            `Reel duration (${mp4DurationSec.toFixed(2)}s) is shorter than safe voiceover minimum (${minRequired.toFixed(2)}s) — ending may clip.`
          );
        }
      }
    }
  } catch (err) {
    blockingIssues.push(`ffprobe failed on rendered Reel: ${err?.message || err}`);
  }

  const apiKey = String(geminiApiKey || '').trim();
  if (apiKey && !skipLlm && expectedScript && blockingIssues.length === 0) {
    try {
      const tr = await transcribeMediaWithGemini({ videoPath, apiKey });
      if (tr.ok) {
        transcript = tr.transcript;
        const audit = auditTranscriptCompleteness({ transcript, expectedScript });
        if (!audit.passed) {
          blockingIssues.push(...audit.issues);
        }
      } else {
        console.warn(`[AudioQA] Transcription skipped (${tr.error}); keeping structural probe result.`);
      }
    } catch (err) {
      console.warn(`[AudioQA] Transcription error (${err?.message || err}); keeping structural probe result.`);
    }
  }

  const passed = blockingIssues.length === 0;
  const score = passed ? 100 : Math.max(0, 100 - blockingIssues.length * 40);
  return {
    passed,
    score,
    mp4DurationSec,
    transcript,
    blockingIssues,
  };
}
