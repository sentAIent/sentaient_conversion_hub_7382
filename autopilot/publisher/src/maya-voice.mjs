import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import * as googleTTS from 'google-tts-api';
import { applyPronunciationRules } from './maya-avatars.mjs';
import { resolveLanguage } from './localization.mjs';
import { LEAKED_AUDIO_INSTRUCTION_RE } from './audio-qa.mjs';

const execFileAsync = promisify(execFile);

const MALE_VOICES = new Set([
  'Algenib',
  'Charon',
  'Orus',
  'Fenrir',
  'Puck',
  'Sadaltager',
  'Rasalgethi',
  'Algieba',
  'Iapetus',
  'Schedar',
  'Achird',
  'Umbriel',
  'Enceladus',
  'Zubenelgenubi',
]);

/**
 * Wraps raw 16-bit PCM audio bytes in a standard 44-byte RIFF/WAVE header.
 */
export function buildWavFromPcm(pcmBuffer, sampleRate = 24000, channels = 1, bitDepth = 16) {
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function parseSampleRateFromMime(mimeType) {
  const match = String(mimeType || '').match(/rate=(\d+)/i);
  const parsed = match ? parseInt(match[1], 10) : 24000;
  return Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000 ? parsed : 24000;
}

export async function probeAudioDuration(audioPath, fallbackSec = 14) {
  try {
    const { stdout } = await execFileAsync(ffprobeStatic.path, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      audioPath,
    ]);
    const parsed = parseFloat(stdout.trim());
    if (Number.isFinite(parsed) && parsed > 0.5) {
      return Math.round(parsed * 100) / 100;
    }
  } catch {
    // Fall back gracefully if probe fails
  }
  return fallbackSec;
}

export const GEMINI_TTS_MODELS = [
  'gemini-3.8-flash-tts',
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
];

/**
 * Builds a clean Gemini TTS request payload with ONLY spoken script text.
 * Never prepend stage directions or pronunciation hints into contents[0].parts[0].text,
 * because Gemini 3.8 Flash TTS reads them aloud verbatim (and rejects systemInstruction with 400).
 */
export function buildGeminiTtsPayload({ spokenText, voiceName = 'Aoede' }) {
  return {
    contents: [{ role: 'user', parts: [{ text: String(spokenText || '').trim() }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voiceName || 'Aoede' },
        },
      },
    },
  };
}

/**
 * Rejects truncated or duplicated/hallucinated TTS clips by checking audio duration
 * against spoken word count.
 */
export function isPlausibleSpeechDuration({ spokenText, durationSec }) {
  const dur = Number(durationSec);
  if (!Number.isFinite(dur) || dur <= 0) return false;
  const words = String(spokenText || '').trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return false;
  if (words >= 8) {
    const minDur = Math.max(1.5, words / 4.5);
    const maxDur = Math.max(7.5, words / 1.15 + 3.0);
    return dur >= minDur && dur <= maxDur;
  }
  return dur >= 0.6 && dur <= 10.0;
}

async function tryGeminiNeuralTts({ spokenText, voiceName, outWavPath, apiKey, preferredModel = null }) {
  if (!apiKey) return null;
  const cleanSpoken = String(spokenText || '').trim();
  if (!cleanSpoken) return null;
  const wordCount = cleanSpoken.split(/\s+/).filter(Boolean).length;
  const modelOrder = preferredModel && GEMINI_TTS_MODELS.includes(preferredModel)
    ? [preferredModel, ...GEMINI_TTS_MODELS.filter((m) => m !== preferredModel)]
    : GEMINI_TTS_MODELS;

  for (const model of modelOrder) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('gemini_tts_timeout'), 30000);
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(buildGeminiTtsPayload({ spokenText: cleanSpoken, voiceName })),
      });

      if (!res.ok) {
        console.warn(`[MayaVoice] Gemini TTS (${model}) HTTP ${res.status}; trying next neural model.`);
        continue;
      }
      const data = await res.json().catch(() => null);
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p) => p?.inlineData?.data);
      if (!audioPart?.inlineData?.data) {
        console.warn(`[MayaVoice] Gemini TTS (${model}) returned no inline audio; trying next neural model.`);
        continue;
      }

      const rawMime = audioPart.inlineData.mimeType || 'audio/L16;rate=24000';
      const rawBuffer = Buffer.from(audioPart.inlineData.data, 'base64');
      const hasRiffHeader = rawBuffer.length > 12 && rawBuffer.slice(0, 4).toString('ascii') === 'RIFF';
      const wavBuffer =
        !hasRiffHeader && (rawMime.includes('L16') || rawMime.includes('pcm') || rawMime === 'audio/wav')
          ? buildWavFromPcm(rawBuffer, parseSampleRateFromMime(rawMime), 1, 16)
          : rawBuffer;

      fs.writeFileSync(outWavPath, wavBuffer);
      const durationSec = await probeAudioDuration(outWavPath, 14);
      if (!isPlausibleSpeechDuration({ spokenText: cleanSpoken, durationSec })) {
        console.warn(`[MayaVoice] Gemini TTS (${model}) anomalous duration ${durationSec}s for ${wordCount} words; trying next neural model.`);
        try { fs.unlinkSync(outWavPath); } catch { /* ignore */ }
        continue;
      }
      return {
        audioPath: outWavPath,
        durationSec,
        provider: `gemini_tts:${model}:${voiceName || 'Aoede'}`,
        usedFallbackAudio: false,
      };
    } catch (err) {
      console.warn(`[MayaVoice] Gemini TTS (${model}) error: ${err?.message || err}; trying next neural model.`);
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function tryOpenAiTts({ spokenText, voiceName, outMp3Path, apiKey }) {
  const key = String(apiKey || '').trim();
  if (!key || /^(your[-_]|sk-placeholder|sk-proj-xxx)/i.test(key) || key.length < 30) {
    return null;
  }
  const openAiVoice = MALE_VOICES.has(voiceName) ? 'onyx' : 'nova';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('openai_tts_timeout'), 15000);
  try {
    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'tts-1',
        voice: openAiVoice,
        input: spokenText,
        response_format: 'mp3',
      }),
    });
    if (!res.ok) {
      console.warn(`[MayaVoice] OpenAI TTS HTTP ${res.status}; falling back to secondary voice provider.`);
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length) return null;
    fs.writeFileSync(outMp3Path, buf);
    const durationSec = await probeAudioDuration(outMp3Path, 14);
    return { audioPath: outMp3Path, durationSec, provider: `openai_tts:${openAiVoice}`, usedFallbackAudio: false };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function tryGoogleTranslateTts({ spokenText, language, outMp3Path }) {
  try {
    const chunks = await googleTTS.getAllAudioBase64(spokenText, {
      lang: language?.googleTtsLang || 'en',
      slow: false,
      host: 'https://translate.google.com',
      timeout: 12000,
    });
    const buffers = chunks.map((c) => Buffer.from(c.base64, 'base64'));
    fs.writeFileSync(outMp3Path, Buffer.concat(buffers));
    const durationSec = await probeAudioDuration(outMp3Path, 14);
    return { audioPath: outMp3Path, durationSec, provider: 'google_tts', usedFallbackAudio: true, isRoboticFallback: true };
  } catch {
    return null;
  }
}

async function buildSilentFallback({ outM4aPath, durationSec = 12 }) {
  await execFileAsync(ffmpegStatic, [
    '-y',
    '-f', 'lavfi',
    '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
    '-t', String(durationSec),
    '-c:a', 'aac',
    '-b:a', '128k',
    outM4aPath,
  ]);
  return { audioPath: outM4aPath, durationSec, provider: 'silent_aac', usedFallbackAudio: true };
}

export async function masterVoiceBroadcastAudio(inputAudioPath, outAudioPath) {
  if (!inputAudioPath || !fs.existsSync(inputAudioPath)) {
    return inputAudioPath;
  }
  const eqChain = [
    'aresample=48000',
    'highpass=f=75',
    'equalizer=f=220:t=q:w=1.2:g=1.6',
    'equalizer=f=3800:t=q:w=1.3:g=1.5',
    'loudnorm=I=-14:TP=-1.5:LRA=11',
  ].join(',');
  try {
    await execFileAsync(ffmpegStatic, [
      '-y',
      '-i', inputAudioPath,
      '-af', eqChain,
      '-c:a', 'pcm_s16le',
      '-ar', '48000',
      '-ac', '1',
      outAudioPath,
    ]);
    if (fs.existsSync(outAudioPath) && fs.statSync(outAudioPath).size > 1000) {
      return outAudioPath;
    }
  } catch {
    // Graceful fallback to raw voice track if mastering filter fails
  }
  return inputAudioPath;
}

/**
 * Trims dead leading/trailing silence from mastered voiceover audio, adds an exact
 * natural human comma breath (`leadInMs + tailBreathMs` ≈ 190ms across loop boundary),
 * and applies zero-crossing micro-fades so infinite Reel replays never click or stall.
 */
export async function prepareSeamlessLoopAudio(
  inputAudioPath,
  outAudioPath,
  { leadInMs = 50, tailBreathMs = 140, silenceThresholdDb = -48 } = {}
) {
  if (!inputAudioPath || !fs.existsSync(inputAudioPath)) {
    return { audioPath: inputAudioPath, durationSec: 0, trimmed: false, rawDurationSec: 0 };
  }
  const rawDur = await probeAudioDuration(inputAudioPath, 0);
  const tmpTrimPath = `${outAudioPath}.trim.wav`;
  let sourceForPad = inputAudioPath;
  let baseDur = rawDur;
  let usedTrim = false;

  try {
    const trimFilter = [
      `silenceremove=start_periods=1:start_duration=0.02:start_threshold=${silenceThresholdDb}dB`,
      'areverse',
      `silenceremove=start_periods=1:start_duration=0.02:start_threshold=${silenceThresholdDb}dB`,
      'areverse',
    ].join(',');
    await execFileAsync(ffmpegStatic, [
      '-y',
      '-i', inputAudioPath,
      '-af', trimFilter,
      '-c:a', 'pcm_s16le',
      '-ar', '48000',
      '-ac', '1',
      tmpTrimPath,
    ]);
    if (fs.existsSync(tmpTrimPath) && fs.statSync(tmpTrimPath).size > 1000) {
      const trimmedDur = await probeAudioDuration(tmpTrimPath, 0);
      if (trimmedDur >= 2.2 && (rawDur <= 0 || trimmedDur >= rawDur * 0.58)) {
        sourceForPad = tmpTrimPath;
        baseDur = trimmedDur;
        usedTrim = true;
      }
    }
  } catch {
    // Safety fallback to untrimmed audio so soft syllables are never clipped
  }

  const safeLeadMs = Math.max(0, Math.round(Number(leadInMs) || 0));
  const safeTailSec = Math.max(0, (Number(tailBreathMs) || 0) / 1000);
  const expectedFinal = baseDur + safeLeadMs / 1000 + safeTailSec;
  const fadeOutStart = Math.max(0.1, expectedFinal - 0.02);
  const loopFilter = [
    safeLeadMs > 0 ? `adelay=${safeLeadMs}|${safeLeadMs}` : null,
    safeTailSec > 0 ? `apad=pad_dur=${safeTailSec.toFixed(3)}` : null,
    'afade=t=in:st=0:d=0.015',
    `afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.02`,
  ].filter(Boolean).join(',');

  try {
    await execFileAsync(ffmpegStatic, [
      '-y',
      '-i', sourceForPad,
      '-af', loopFilter,
      '-c:a', 'pcm_s16le',
      '-ar', '48000',
      '-ac', '1',
      outAudioPath,
    ]);
    if (fs.existsSync(outAudioPath) && fs.statSync(outAudioPath).size > 1000) {
      const durationSec = await probeAudioDuration(outAudioPath, expectedFinal);
      return { audioPath: outAudioPath, durationSec, trimmed: usedTrim, rawDurationSec: rawDur };
    }
  } catch {
    // Graceful fallback if loop mastering fails
  } finally {
    if (fs.existsSync(tmpTrimPath)) {
      try { fs.unlinkSync(tmpTrimPath); } catch { /* ignore */ }
    }
  }
  return { audioPath: inputAudioPath, durationSec: rawDur, trimmed: false, rawDurationSec: rawDur };
}

/**
 * Synthesizes speech using Maya's pronunciation rules and failover chain:
 * Gemini 2.5 Flash TTS -> OpenAI TTS -> Google TTS -> Silent AAC.
 */
export async function synthesizeSpeechSegment({
  text,
  voiceName = 'Aoede',
  voiceStylePrompt = '',
  lang = 'en',
  outBasePath,
  geminiApiKey = process.env.GEMINI_API_KEY,
  openAiApiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY,
  fallbackDurationSec = 12,
  allowRoboticFallback = false,
  preferredModel = null,
  seamlessLoop = false,
}) {
  const language = typeof lang === 'string' ? resolveLanguage(lang) : resolveLanguage(lang?.code);
  const rawNormalized = String(text || '').replace(/\[[^\]]+\]/g, ' ').replace(/\s+/g, ' ').trim();
  if (LEAKED_AUDIO_INSTRUCTION_RE.test(rawNormalized)) {
    const match = rawNormalized.match(LEAKED_AUDIO_INSTRUCTION_RE);
    console.error(`[MayaVoice] BLOCKED leaked instruction/pronunciation commentary in TTS input ("${match?.[0] || 'instruction'}").`);
    return buildSilentFallback({ outM4aPath: `${outBasePath}.m4a`, durationSec: fallbackDurationSec });
  }
  const spokenText = applyPronunciationRules(rawNormalized);

  const finalizeSynth = async (hit) => {
    if (!hit || hit.usedFallbackAudio) return hit;
    const masteredPath = await masterVoiceBroadcastAudio(hit.audioPath, `${outBasePath}_mastered.wav`);
    let finalPath = masteredPath;
    let durationSec = masteredPath !== hit.audioPath
      ? await probeAudioDuration(masteredPath, hit.durationSec)
      : hit.durationSec;
    let seamlessLoopMastered = false;
    if (seamlessLoop) {
      const looped = await prepareSeamlessLoopAudio(masteredPath, `${outBasePath}_looped.wav`);
      if (looped?.audioPath && looped.audioPath !== masteredPath) {
        finalPath = looped.audioPath;
        durationSec = looped.durationSec;
        seamlessLoopMastered = true;
      }
    }
    return {
      ...hit,
      audioPath: finalPath,
      durationSec,
      mastered: masteredPath !== hit.audioPath,
      seamlessLoopMastered,
    };
  };

  const geminiHit = await tryGeminiNeuralTts({
    spokenText,
    voiceName,
    voiceStylePrompt,
    language,
    outWavPath: `${outBasePath}.wav`,
    apiKey: geminiApiKey,
    preferredModel,
  });
  if (geminiHit) return finalizeSynth(geminiHit);

  const openAiHit = await tryOpenAiTts({
    spokenText,
    voiceName,
    outMp3Path: `${outBasePath}.mp3`,
    apiKey: openAiApiKey,
  });
  if (openAiHit) return finalizeSynth(openAiHit);

  if (allowRoboticFallback) {
    const googleHit = await tryGoogleTranslateTts({
      spokenText,
      language,
      outMp3Path: `${outBasePath}.mp3`,
    });
    if (googleHit) return finalizeSynth(googleHit);
  } else {
    console.warn('[MayaVoice] ERROR: All neural TTS providers failed; refusing robotic Google Translate fallback and emitting clean silent track instead.');
  }

  return buildSilentFallback({ outM4aPath: `${outBasePath}.m4a`, durationSec: fallbackDurationSec });
}

/**
 * Synthesizes multiple speaker turns (e.g., 4-Voice Council or Podcast segments)
 * and concatenates them into a single normalized AAC master audio track.
 */
export async function synthesizeMultiVoiceSegments({
  segments,
  outDir,
  prefix = 'segment',
  lang = 'en',
  geminiApiKey = process.env.GEMINI_API_KEY,
  openAiApiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY,
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const results = [];
  let cursor = 0;

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const base = path.join(outDir, `${prefix}_${i}`);
    const synth = await synthesizeSpeechSegment({
      text: seg.text,
      voiceName: seg.voiceName || 'Aoede',
      voiceStylePrompt: seg.voiceStylePrompt || '',
      lang,
      outBasePath: base,
      geminiApiKey,
      openAiApiKey,
      fallbackDurationSec: 5,
    });
    const startSec = Math.round(cursor * 100) / 100;
    cursor += synth.durationSec;
    const endSec = Math.round(cursor * 100) / 100;
    results.push({
      ...seg,
      ...synth,
      startSec,
      endSec,
    });
  }

  const masterAudioPath = path.join(outDir, `${prefix}_master.m4a`);
  const inputs = [];
  const filterParts = [];
  for (let i = 0; i < results.length; i += 1) {
    inputs.push('-i', results[i].audioPath);
    filterParts.push(`[${i}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo[a${i}]`);
  }
  const concatInputs = results.map((_, i) => `[a${i}]`).join('');
  const filterComplex = `${filterParts.join(';')};${concatInputs}concat=n=${results.length}:v=0:a=1[aout]`;

  await execFileAsync(ffmpegStatic, [
    '-y',
    ...inputs,
    '-filter_complex',
    filterComplex,
    '-map', '[aout]',
    '-c:a', 'aac',
    '-b:a', '192k',
    masterAudioPath,
  ]);

  const totalDurationSec = await probeAudioDuration(masterAudioPath, Math.max(8, cursor));
  const providers = Array.from(new Set(results.map((r) => r.provider)));

  return {
    masterAudioPath,
    totalDurationSec,
    segments: results,
    provider: providers.join(', '),
    usedFallbackAudio: results.every((r) => r.usedFallbackAudio),
  };
}
