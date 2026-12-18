import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import { PUBLISHER_ROOT, loadPublisherEnv } from './env.mjs';
import { SUPPORTED_LANGUAGES, resolveLanguage } from './localization.mjs';
import { synthesizeSpeechSegment, probeAudioDuration } from './maya-voice.mjs';
import { exportSubtitlesToSrt, buildSubtitleCues } from './channel-kit.mjs';
import { buildKineticAssSubtitles } from './captions-audio.mjs';
import { renderBrandedImage } from './media.mjs';
import { renderBroadcastStudioVideo } from './studio-video-engine.mjs';
import { getMayaAvatarById } from './maya-avatars.mjs';

const execFileAsync = promisify(execFile);

const AUDIO_EXTS = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.opus']);
const VIDEO_EXTS = new Set(['.mp4', '.mov', '.webm', '.mkv', '.m4v', '.avi']);

const GEMINI_TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

export const TRANSLATION_OUTPUT_FORMATS = [
  'text',
  'markdown',
  'json',
  'social_kit',
  'srt',
  'vtt',
  'ass',
  'voice_wav',
  'voice_mp3',
  'voice_m4a',
  'dubbed_video',
  'branded_card',
  'studio_reel',
];

/**
 * Detects whether an input payload is `text`, `audio`, or `video`.
 */
export function detectInputModality({ text = '', audioPath = '', videoPath = '', filePath = '' } = {}) {
  if (videoPath) return 'video';
  if (audioPath) return 'audio';
  if (filePath) {
    const ext = path.extname(String(filePath)).toLowerCase();
    if (VIDEO_EXTS.has(ext)) return 'video';
    if (AUDIO_EXTS.has(ext)) return 'audio';
    return 'text';
  }
  return 'text';
}

function formatVttTimestamp(seconds = 0) {
  const safe = Math.max(0, Number(seconds) || 0);
  const totalMs = Math.round(safe * 1000);
  const hrs = Math.floor(totalMs / 3600000);
  const mins = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

/**
 * Generates standards-compliant WebVTT subtitles from timestamped cues.
 */
export function buildVttSubtitles(cues = []) {
  const body = (cues || [])
    .map((cue) => {
      const text = String(cue?.text || '').trim();
      if (!text) return null;
      const start = formatVttTimestamp(cue.startSec ?? 0);
      const end = formatVttTimestamp(Math.max((cue.startSec ?? 0) + 0.3, cue.endSec ?? 2));
      return `${start} --> ${end}\n${text}`;
    })
    .filter(Boolean)
    .join('\n\n');
  return `WEBVTT\n\n${body}\n`;
}

function parseTimestampToSeconds(ts) {
  const clean = String(ts || '').trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

/**
 * Parses `.srt` or `.vtt` subtitle text back into normalized `{ startSec, endSec, text }` cues.
 */
export function parseSubtitleFile(content = '') {
  const normalized = String(content || '').replace(/^\uFEFF/, '').replace(/^WEBVTT[^\n]*\n*/i, '').trim();
  if (!normalized) return [];
  const blocks = normalized.split(/\r?\n\r?\n+/);
  const cues = [];

  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [rawStart, rawEnd] = lines[timeIdx].split('-->').map((s) => s.trim().split(' ')[0]);
    const text = lines.slice(timeIdx + 1).join(' ').trim();
    if (!text) continue;
    cues.push({
      startSec: Math.round(parseTimestampToSeconds(rawStart) * 100) / 100,
      endSec: Math.round(parseTimestampToSeconds(rawEnd) * 100) / 100,
      text,
    });
  }
  return cues;
}

async function callGeminiJson({ parts, apiKey, temperature = 0.2, timeoutMs = 45000 }) {
  if (!apiKey) return null;
  for (const model of GEMINI_TEXT_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('gemini_translate_timeout'), timeoutMs);
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { responseMimeType: 'application/json', temperature },
        }),
      });
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;
      return { model, data: JSON.parse(rawText) };
    } catch {
      continue;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

/**
 * Extracts compressed 16kHz mono MP3 audio from any audio/video file and transcribes it
 * with Gemini multimodal models, returning timestamped segments + auto-detected language.
 */
export async function transcribeMediaWithGemini({
  mediaPath,
  inputType = 'audio',
  sourceLang = 'auto',
  workDir = null,
  apiKey = process.env.GEMINI_API_KEY,
} = {}) {
  if (!mediaPath || !fs.existsSync(mediaPath)) {
    throw new Error(`Media file not found: ${mediaPath}`);
  }
  const safeDir = workDir || path.dirname(mediaPath);
  fs.mkdirSync(safeDir, { recursive: true });

  const durationSec = await probeAudioDuration(mediaPath, 15);
  const extractedMp3 = path.join(safeDir, `source_audio_16k_${Date.now()}.mp3`);
  const needsTranscode = inputType === 'video' || fs.statSync(mediaPath).size > 7 * 1024 * 1024 || path.extname(mediaPath).toLowerCase() !== '.mp3';

  let audioForApi = mediaPath;
  if (needsTranscode) {
    await execFileAsync(ffmpegStatic, [
      '-y',
      '-i', mediaPath,
      '-vn',
      '-ar', '16000',
      '-ac', '1',
      '-b:a', '48k',
      extractedMp3,
    ]);
    audioForApi = extractedMp3;
  }

  if (!apiKey) {
    return {
      ok: false,
      provider: 'missing_api_key',
      transcript: '',
      detectedLanguage: sourceLang === 'auto' ? 'en' : sourceLang,
      durationSec,
      segments: [],
      audioPath: audioForApi,
      reason: 'GEMINI_API_KEY is required for live multimodal audio/video transcription.',
    };
  }

  const audioBytes = fs.readFileSync(audioForApi);
  if (audioBytes.length > 18 * 1024 * 1024) {
    return {
      ok: false,
      provider: 'size_limit',
      transcript: '',
      detectedLanguage: sourceLang === 'auto' ? 'en' : sourceLang,
      durationSec,
      segments: [],
      audioPath: audioForApi,
      reason: 'Extracted audio exceeds 18MB inline API limit; trim media into shorter segments.',
    };
  }

  const prompt = `Transcribe this ${inputType} accurately (${sourceLang === 'auto' ? 'auto-detect the spoken language' : `spoken language hint: ${sourceLang}`}).
Return ONLY valid JSON:
{
  "detectedLanguage": "2-letter ISO code like en, es, ja, ar",
  "transcript": "Full clean verbatim transcript",
  "segments": [{ "startSec": 0, "endSec": 3.5, "text": "Phrase spoken" }]
}`;

  const hit = await callGeminiJson({
    apiKey,
    temperature: 0.1,
    timeoutMs: 60000,
    parts: [
      { text: prompt },
      {
        inlineData: {
          mimeType: audioForApi.endsWith('.wav') ? 'audio/wav' : 'audio/mp3',
          data: audioBytes.toString('base64'),
        },
      },
    ],
  });

  if (!hit?.data?.transcript) {
    return {
      ok: false,
      provider: 'gemini_unavailable',
      transcript: '',
      detectedLanguage: sourceLang === 'auto' ? 'en' : sourceLang,
      durationSec,
      segments: [],
      audioPath: audioForApi,
      reason: 'Gemini multimodal transcription request failed or returned empty transcript.',
    };
  }

  const segments = Array.isArray(hit.data.segments) && hit.data.segments.length > 0
    ? hit.data.segments.map((s) => ({
        startSec: Number(s.startSec) || 0,
        endSec: Math.max((Number(s.startSec) || 0) + 0.5, Number(s.endSec) || durationSec),
        text: String(s.text || '').trim(),
      })).filter((s) => s.text)
    : buildSubtitleCues(hit.data.transcript, 0, durationSec);

  return {
    ok: true,
    provider: `gemini:${hit.model}`,
    transcript: String(hit.data.transcript).trim(),
    detectedLanguage: resolveLanguage(hit.data.detectedLanguage || sourceLang).code,
    durationSec,
    segments,
    audioPath: audioForApi,
  };
}

/**
 * Translates text + optional timestamped segments into any of the 24 supported world languages
 * and returns localized spoken script, subtitle segments, and omnichannel social media copy.
 */
export async function translateToTargetLanguage({
  sourceText,
  sourceSegments = [],
  sourceLang = 'auto',
  targetLang = 'es',
  tone = 'professional',
  brandName = 'SentAIent',
  preserveTerms = [],
  apiKey = process.env.GEMINI_API_KEY,
} = {}) {
  const target = resolveLanguage(targetLang);
  const cleanSource = String(sourceText || '').trim();
  const baseCues = sourceSegments.length > 0 ? sourceSegments : buildSubtitleCues(cleanSource, 0, Math.max(8, Math.round(cleanSource.split(/\s+/).length * 0.42)));
  const keepList = Array.from(new Set([brandName, 'sentaient.com', ...(preserveTerms || [])].filter(Boolean)));

  if (!apiKey || !cleanSource) {
    return {
      ok: false,
      provider: apiKey ? 'empty_input' : 'offline_passthrough',
      targetLang: target.code,
      languageLabel: target.label,
      englishName: target.englishName,
      rtl: Boolean(target.rtl),
      translatedText: cleanSource,
      spokenScript: cleanSource,
      hook: cleanSource.slice(0, 72),
      segments: baseCues,
      socialBundle: {
        linkedin: cleanSource,
        instagram: cleanSource,
        facebook: cleanSource,
        x: cleanSource.slice(0, 275),
        tiktok: cleanSource.slice(0, 220),
        youtubeTitle: cleanSource.slice(0, 92),
        emailSubject: cleanSource.slice(0, 68),
        markdown: `# ${brandName} (${target.label})\n\n${cleanSource}\n`,
      },
      reason: apiKey ? 'Source text is empty.' : 'GEMINI_API_KEY not configured; returning untranslated source passthrough.',
    };
  }

  const prompt = `Translate and culturally adapt the content below from ${sourceLang === 'auto' ? 'auto-detected language' : sourceLang} into ${target.englishName} (${target.nativeName}, code "${target.code}").
Tone: ${tone}.
Strictly preserve these exact brand terms/URLs untouched: ${keepList.join(', ')}.
Avoid unverified "free" / "gratis" / "$0" promises unless explicitly present in the source text.
${target.promptDirective}

Source text:
"""
${cleanSource}
"""

Timestamped segments to preserve timing alignment for dubbing/subtitles:
${JSON.stringify(baseCues.slice(0, 40))}

Return ONLY valid JSON:
{
  "hook": "Short punchy headline (<= 72 chars) in ${target.englishName}",
  "translatedText": "Full faithful natural translation in ${target.englishName}",
  "spokenScript": "Smooth conversational voiceover adaptation matching natural spoken cadence in ${target.englishName}",
  "segments": [{ "startSec": 0, "endSec": 3.5, "text": "Translated cue" }],
  "socialBundle": {
    "linkedin": "Professional LinkedIn post in ${target.englishName}",
    "instagram": "Engaging Instagram caption + localized hashtags in ${target.englishName}",
    "facebook": "Readable Facebook post in ${target.englishName}",
    "x": "Sharp post <= 275 chars in ${target.englishName}",
    "tiktok": "Short hooky TikTok caption in ${target.englishName}",
    "youtubeTitle": "Concise YouTube title <= 92 chars in ${target.englishName}",
    "emailSubject": "High-open email subject <= 68 chars in ${target.englishName}"
  }
}`;

  const hit = await callGeminiJson({
    apiKey,
    temperature: 0.25,
    timeoutMs: 45000,
    parts: [{ text: prompt }],
  });

  if (!hit?.data?.translatedText) {
    return {
      ok: false,
      provider: 'gemini_failed',
      targetLang: target.code,
      languageLabel: target.label,
      englishName: target.englishName,
      rtl: Boolean(target.rtl),
      translatedText: cleanSource,
      spokenScript: cleanSource,
      hook: cleanSource.slice(0, 72),
      segments: baseCues,
      socialBundle: {
        linkedin: cleanSource,
        instagram: cleanSource,
        facebook: cleanSource,
        x: cleanSource.slice(0, 275),
        tiktok: cleanSource.slice(0, 220),
        youtubeTitle: cleanSource.slice(0, 92),
        emailSubject: cleanSource.slice(0, 68),
        markdown: `# ${brandName} (${target.label})\n\n${cleanSource}\n`,
      },
      reason: 'Gemini translation request failed.',
    };
  }

  const d = hit.data;
  const translatedText = String(d.translatedText).trim();
  const spokenScript = String(d.spokenScript || translatedText).trim();
  const hook = String(d.hook || translatedText.slice(0, 72)).trim();
  const segments = Array.isArray(d.segments) && d.segments.length > 0
    ? d.segments.map((s) => ({
        startSec: Number(s.startSec) || 0,
        endSec: Math.max((Number(s.startSec) || 0) + 0.4, Number(s.endSec) || 4),
        text: String(s.text || '').trim(),
      })).filter((s) => s.text)
    : buildSubtitleCues(spokenScript, 0, Math.max(8, baseCues[baseCues.length - 1]?.endSec || 12));

  const sb = d.socialBundle || {};
  const markdown = [
    `# ${hook}`,
    `**Language:** ${target.label} (${target.code})${target.rtl ? ' • RTL' : ''}`,
    '',
    '## Translated Text',
    translatedText,
    '',
    '## Voiceover / Dubbing Script',
    spokenScript,
    '',
    '## Social Media Kit',
    `- **LinkedIn:** ${sb.linkedin || translatedText}`,
    `- **Instagram:** ${sb.instagram || translatedText}`,
    `- **X:** ${sb.x || translatedText.slice(0, 275)}`,
    `- **TikTok:** ${sb.tiktok || translatedText.slice(0, 220)}`,
    `- **YouTube Title:** ${sb.youtubeTitle || hook}`,
    `- **Email Subject:** ${sb.emailSubject || hook}`,
    '',
  ].join('\n');

  return {
    ok: true,
    provider: `gemini:${hit.model}`,
    targetLang: target.code,
    languageLabel: target.label,
    englishName: target.englishName,
    rtl: Boolean(target.rtl),
    hook,
    translatedText,
    spokenScript,
    segments,
    socialBundle: {
      linkedin: String(sb.linkedin || translatedText).trim(),
      instagram: String(sb.instagram || translatedText).trim(),
      facebook: String(sb.facebook || sb.linkedin || translatedText).trim(),
      x: String(sb.x || translatedText).trim().slice(0, 275),
      tiktok: String(sb.tiktok || translatedText).trim().slice(0, 220),
      youtubeTitle: String(sb.youtubeTitle || hook).trim().slice(0, 92),
      emailSubject: String(sb.emailSubject || hook).trim().slice(0, 68),
      markdown,
    },
  };
}

/**
 * Replaces or ducks the original video audio track with a translated voice track,
 * gently time-fitting speech pace (atempo clamped 0.85..1.25) and optionally burning ASS subtitles.
 */
export async function dubVideoWithTranslatedAudio({
  sourceVideoPath,
  voiceAudioPath,
  assPath = null,
  mixMode = 'replace',
  outPath,
} = {}) {
  if (!sourceVideoPath || !fs.existsSync(sourceVideoPath)) {
    throw new Error(`Source video not found: ${sourceVideoPath}`);
  }
  if (!voiceAudioPath || !fs.existsSync(voiceAudioPath)) {
    throw new Error(`Translated voice track not found: ${voiceAudioPath}`);
  }

  const videoDur = await probeAudioDuration(sourceVideoPath, 15);
  const voiceDur = await probeAudioDuration(voiceAudioPath, videoDur);
  const ratio = voiceDur > 0.5 && videoDur > 0.5 ? voiceDur / videoDur : 1;
  const clampedTempo = Math.max(0.85, Math.min(1.25, ratio));
  const useTempo = Math.abs(clampedTempo - 1) > 0.04;
  const tempoFilter = useTempo ? `,atempo=${clampedTempo.toFixed(3)}` : '';

  const hasAss = Boolean(assPath && fs.existsSync(assPath));
  const assBasename = hasAss ? path.basename(assPath) : '';

  const filters = [];
  if (mixMode === 'duck') {
    filters.push(`[0:a]aresample=48000,volume=0.12[orig]`);
    filters.push(`[1:a]aresample=48000${tempoFilter},volume=1.0[dub]`);
    filters.push(`[orig][dub]amix=inputs=2:duration=first:normalize=0[aout]`);
  } else {
    filters.push(`[1:a]aresample=48000${tempoFilter}[aout]`);
  }

  const videoArgs = hasAss
    ? ['-vf', `ass=${assBasename}`, '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p']
    : ['-c:v', 'copy'];

  await execFileAsync(
    ffmpegStatic,
    [
      '-y',
      '-i', sourceVideoPath,
      '-i', voiceAudioPath,
      '-filter_complex', filters.join(';'),
      '-map', '0:v:0',
      '-map', '[aout]',
      ...videoArgs,
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      '-movflags', '+faststart',
      outPath,
    ],
    { cwd: path.dirname(outPath) }
  );

  return { outPath, videoDur, voiceDur, tempoApplied: useTempo ? Number(clampedTempo.toFixed(3)) : 1, mixMode, subtitlesBurned: hasAss };
}

async function transcodeAudioFormat(inPath, outPath, format) {
  const args = ['-y', '-i', inPath];
  if (format === 'mp3') {
    args.push('-c:a', 'libmp3lame', '-b:a', '192k', outPath);
  } else if (format === 'm4a') {
    args.push('-c:a', 'aac', '-b:a', '192k', outPath);
  } else {
    args.push('-c:a', 'pcm_s16le', '-ar', '48000', outPath);
  }
  await execFileAsync(ffmpegStatic, args);
  return outPath;
}

/**
 * Full end-to-end universal multimodal translation pipeline:
 * accepts text, audio, or video in any language and outputs any combination of
 * text, markdown, json, social_kit, srt, vtt, ass, voice_wav/mp3/m4a, dubbed_video,
 * branded_card, or studio_reel across any of the 24 supported languages.
 */
export async function runUniversalTranslationPipeline({
  text = '',
  audioPath = '',
  videoPath = '',
  sourceLang = 'auto',
  targetLangs = ['es'],
  outputFormats = ['text', 'social_kit', 'srt', 'vtt', 'voice_mp3'],
  tone = 'professional',
  voiceName = 'Laomedeia',
  brand = null,
  mixMode = 'replace',
  outDir = null,
  apiKey = process.env.GEMINI_API_KEY,
  skipTts = false,
} = {}) {
  const modality = detectInputModality({ text, audioPath, videoPath });
  const runId = `translate_${Date.now()}`;
  const workDir = outDir || path.join(PUBLISHER_ROOT, 'output', runId);
  fs.mkdirSync(workDir, { recursive: true });

  const resolvedBrand = brand || {
    id: 'sentaient',
    name: 'SentAIent',
    tagline: 'Specialized AI web apps live in your browser.',
    webUrl: 'https://sentaient.com',
    accentHex: '#00D4FF',
    bgHex: '#05070E',
    logoAsset: 'public/sentaient_logo_final.png',
    heroAssets: ['public/human_centered_apps_hero.jpg'],
    category: 'AI Web App Ecosystem',
    valueProps: ['Instant browser access across mobile and desktop'],
  };

  let sourceText = String(text || '').trim();
  let sourceSegments = [];
  let detectedLanguage = sourceLang === 'auto' ? 'en' : sourceLang;
  let sourceDurationSec = 0;
  let transcriptionProvider = 'direct_text';

  if (modality === 'audio' || modality === 'video') {
    const srcPath = modality === 'video' ? videoPath : audioPath;
    const tx = await transcribeMediaWithGemini({
      mediaPath: srcPath,
      inputType: modality,
      sourceLang,
      workDir,
      apiKey,
    });
    transcriptionProvider = tx.provider;
    sourceText = tx.transcript || sourceText;
    sourceSegments = tx.segments || [];
    detectedLanguage = tx.detectedLanguage || detectedLanguage;
    sourceDurationSec = tx.durationSec || 0;
    fs.writeFileSync(path.join(workDir, 'source_transcript.txt'), sourceText, 'utf-8');
  }

  const wanted = new Set((outputFormats || []).map((f) => String(f).trim().toLowerCase()));
  const wantVoice = wanted.has('voice_wav') || wanted.has('voice_mp3') || wanted.has('voice_m4a') || wanted.has('dubbed_video') || wanted.has('studio_reel');
  const results = [];

  for (const rawLang of targetLangs) {
    const target = resolveLanguage(rawLang);
    const langDir = path.join(workDir, target.code);
    fs.mkdirSync(langDir, { recursive: true });

    const translated = await translateToTargetLanguage({
      sourceText,
      sourceSegments,
      sourceLang: detectedLanguage,
      targetLang: target.code,
      tone,
      brandName: resolvedBrand.name,
      apiKey,
    });

    const files = {};
    if (wanted.has('text')) {
      const p = path.join(langDir, `translated_${target.code}.txt`);
      fs.writeFileSync(p, translated.translatedText, 'utf-8');
      files.text = p;
    }
    if (wanted.has('markdown')) {
      const p = path.join(langDir, `translated_${target.code}.md`);
      fs.writeFileSync(p, translated.socialBundle.markdown, 'utf-8');
      files.markdown = p;
    }
    if (wanted.has('json')) {
      const p = path.join(langDir, `translated_${target.code}.json`);
      fs.writeFileSync(p, JSON.stringify(translated, null, 2), 'utf-8');
      files.json = p;
    }
    if (wanted.has('social_kit')) {
      const p = path.join(langDir, `social_kit_${target.code}.json`);
      fs.writeFileSync(p, JSON.stringify(translated.socialBundle, null, 2), 'utf-8');
      files.social_kit = p;
    }
    if (wanted.has('srt')) {
      const p = path.join(langDir, `subtitles_${target.code}.srt`);
      fs.writeFileSync(p, exportSubtitlesToSrt(translated.segments), 'utf-8');
      files.srt = p;
    }
    if (wanted.has('vtt')) {
      const p = path.join(langDir, `subtitles_${target.code}.vtt`);
      fs.writeFileSync(p, buildVttSubtitles(translated.segments), 'utf-8');
      files.vtt = p;
    }
    if (wanted.has('ass') || wanted.has('dubbed_video')) {
      const p = path.join(langDir, `subtitles_${target.code}.ass`);
      fs.writeFileSync(p, buildKineticAssSubtitles(translated.segments, { width: 1080, height: 1920, accentHex: resolvedBrand.accentHex }), 'utf-8');
      files.ass = p;
    }

    let voiceInfo = null;
    if (wantVoice && !skipTts && translated.spokenScript) {
      voiceInfo = await synthesizeSpeechSegment({
        text: translated.spokenScript,
        voiceName,
        lang: target.code,
        outBasePath: path.join(langDir, `voice_${target.code}`),
        geminiApiKey: apiKey,
        fallbackDurationSec: Math.max(6, sourceDurationSec || 10),
      });
      if (wanted.has('voice_wav')) {
        files.voice_wav = await transcodeAudioFormat(voiceInfo.audioPath, path.join(langDir, `voice_${target.code}.wav`), 'wav');
      }
      if (wanted.has('voice_mp3')) {
        files.voice_mp3 = await transcodeAudioFormat(voiceInfo.audioPath, path.join(langDir, `voice_${target.code}.mp3`), 'mp3');
      }
      if (wanted.has('voice_m4a')) {
        files.voice_m4a = await transcodeAudioFormat(voiceInfo.audioPath, path.join(langDir, `voice_${target.code}.m4a`), 'm4a');
      }
    }

    if (wanted.has('dubbed_video') && modality === 'video' && voiceInfo?.audioPath) {
      const dubbedOut = path.join(langDir, `dubbed_${target.code}.mp4`);
      const dubbed = await dubVideoWithTranslatedAudio({
        sourceVideoPath: videoPath,
        voiceAudioPath: voiceInfo.audioPath,
        assPath: files.ass || null,
        mixMode,
        outPath: dubbedOut,
      });
      files.dubbed_video = dubbed.outPath;
    }

    if (wanted.has('branded_card')) {
      const cardOut = path.join(langDir, `card_${target.code}.png`);
      await renderBrandedImage({
        width: 1080,
        height: 1350,
        brand: resolvedBrand,
        angle: { badge: target.liveBadge },
        format: { id: 'translated_card', label: target.label },
        avatar: getMayaAvatarById('claire_beaumont'),
        hook: translated.hook,
        subline: translated.translatedText.slice(0, 110),
        ctaBannerText: target.ctaBanner,
        liveBadgeText: target.liveBadge,
        heroRelPath: resolvedBrand.heroAssets?.[0] || 'public/human_centered_apps_hero.jpg',
        outPath: cardOut,
      });
      files.branded_card = cardOut;
    }

    if (wanted.has('studio_reel') && voiceInfo?.audioPath) {
      const reelOut = path.join(langDir, `studio_reel_${target.code}.mp4`);
      const reel = await renderBroadcastStudioVideo({
        brand: resolvedBrand,
        avatar: getMayaAvatarById('claire_beaumont'),
        copy: { hook: translated.hook, voiceoverScript: translated.spokenScript },
        audioPath: voiceInfo.audioPath,
        durationSec: voiceInfo.durationSec,
        subtitles: translated.segments,
        outPath: reelOut,
        outDir: langDir,
        engineId: 'motion_product_demo',
        editorialBadge: target.liveBadge,
        editorialCtaText: target.ctaBanner,
      });
      if (reel.rendered) files.studio_reel = reelOut;
    }

    results.push({
      targetLang: target.code,
      label: target.label,
      rtl: Boolean(target.rtl),
      ok: translated.ok,
      translationProvider: translated.provider,
      voiceProvider: voiceInfo?.provider || null,
      durationSec: voiceInfo?.durationSec || sourceDurationSec || 0,
      hook: translated.hook,
      translatedText: translated.translatedText,
      files,
    });
  }

  const manifest = {
    runId,
    createdAt: new Date().toISOString(),
    modality,
    sourceLang: detectedLanguage,
    transcriptionProvider,
    supportedLanguageCount: SUPPORTED_LANGUAGES.length,
    targetLangs: results.map((r) => r.targetLang),
    outputFormats: Array.from(wanted),
    outDir: workDir,
    results,
  };
  const manifestPath = path.join(workDir, 'translation_manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
  return { ...manifest, manifestPath };
}

function parseCliArgs(argv) {
  const getVal = (flag, fallback = '') => {
    const idx = argv.indexOf(flag);
    return idx !== -1 && argv[idx + 1] && !argv[idx + 1].startsWith('--') ? argv[idx + 1] : fallback;
  };
  return {
    text: getVal('--text', ''),
    audioPath: getVal('--audio', ''),
    videoPath: getVal('--video', ''),
    sourceLang: getVal('--from', 'auto'),
    targetLangs: getVal('--to', 'es,fr,ja')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    outputFormats: getVal('--formats', 'text,social_kit,srt,vtt,voice_mp3')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    tone: getVal('--tone', 'professional'),
    voiceName: getVal('--voice', 'Laomedeia'),
    mixMode: getVal('--mix', 'replace'),
    outDir: getVal('--out', '') || null,
    skipTts: argv.includes('--no-tts'),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  loadPublisherEnv();
  const args = parseCliArgs(process.argv.slice(2));
  if (!args.text && !args.audioPath && !args.videoPath) {
    console.error('Usage: node universal-translator.mjs (--text "..." | --audio file | --video file) --to es,ja,ar --formats text,social_kit,srt,vtt,voice_mp3,dubbed_video');
    process.exit(1);
  }
  runUniversalTranslationPipeline(args)
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
    })
    .catch((err) => {
      console.error('[UniversalTranslator] Fatal error:', err?.message || err);
      process.exit(1);
    });
}
