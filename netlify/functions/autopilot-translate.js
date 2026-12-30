/**
 * Netlify Serverless Function: Universal Multimodal Translation & Voice Dubbing API
 * Accepts text, audio, or video (up to ~4.5MB inline) across 24 major world languages
 * and outputs translated text, social media kits, SRT/WebVTT subtitles, Markdown/JSON,
 * and synthesized Gemini human voice audio (WAV data URLs, up to 3 tracks per call).
 */
const {
  checkDistributedRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
} = require('./_security');

const GEMINI_TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

const LANGUAGES = [
  { code: 'en', label: 'English', englishName: 'English', nativeName: 'English', region: 'global', rtl: false },
  { code: 'es', label: 'Español', englishName: 'Spanish', nativeName: 'Español', region: 'latam', rtl: false },
  { code: 'pt', label: 'Português', englishName: 'Portuguese', nativeName: 'Português', region: 'latam', rtl: false },
  { code: 'fr', label: 'Français', englishName: 'French', nativeName: 'Français', region: 'europe', rtl: false },
  { code: 'de', label: 'Deutsch', englishName: 'German', nativeName: 'Deutsch', region: 'europe', rtl: false },
  { code: 'it', label: 'Italiano', englishName: 'Italian', nativeName: 'Italiano', region: 'europe', rtl: false },
  { code: 'nl', label: 'Nederlands', englishName: 'Dutch', nativeName: 'Nederlands', region: 'europe', rtl: false },
  { code: 'ru', label: 'Русский', englishName: 'Russian', nativeName: 'Русский', region: 'europe', rtl: false },
  { code: 'ar', label: 'العربية', englishName: 'Arabic', nativeName: 'العربية', region: 'mena', rtl: true },
  { code: 'hi', label: 'हिन्दी', englishName: 'Hindi', nativeName: 'हिन्दी', region: 'apac', rtl: false },
  { code: 'zh', label: '中文 (简体)', englishName: 'Chinese (Simplified)', nativeName: '简体中文', region: 'apac', rtl: false },
  { code: 'zh-tw', label: '繁體中文', englishName: 'Chinese (Traditional)', nativeName: '繁體中文', region: 'apac', rtl: false },
  { code: 'ja', label: '日本語', englishName: 'Japanese', nativeName: '日本語', region: 'apac', rtl: false },
  { code: 'ko', label: '한국어', englishName: 'Korean', nativeName: '한국어', region: 'apac', rtl: false },
  { code: 'tr', label: 'Türkçe', englishName: 'Turkish', nativeName: 'Türkçe', region: 'mena', rtl: false },
  { code: 'pl', label: 'Polski', englishName: 'Polish', nativeName: 'Polski', region: 'europe', rtl: false },
  { code: 'vi', label: 'Tiếng Việt', englishName: 'Vietnamese', nativeName: 'Tiếng Việt', region: 'apac', rtl: false },
  { code: 'id', label: 'Bahasa Indonesia', englishName: 'Indonesian', nativeName: 'Bahasa Indonesia', region: 'apac', rtl: false },
  { code: 'th', label: 'ภาษาไทย', englishName: 'Thai', nativeName: 'ภาษาไทย', region: 'apac', rtl: false },
  { code: 'sv', label: 'Svenska', englishName: 'Swedish', nativeName: 'Svenska', region: 'europe', rtl: false },
  { code: 'uk', label: 'Українська', englishName: 'Ukrainian', nativeName: 'Українська', region: 'europe', rtl: false },
  { code: 'he', label: 'עברית', englishName: 'Hebrew', nativeName: 'עברית', region: 'mena', rtl: true },
  { code: 'tl', label: 'Tagalog / Filipino', englishName: 'Filipino', nativeName: 'Tagalog', region: 'apac', rtl: false },
  { code: 'sw', label: 'Kiswahili', englishName: 'Swahili', nativeName: 'Kiswahili', region: 'mena', rtl: false },
];

const VOICE_PRESETS = [
  { id: 'Laomedeia', label: 'Claire (Warm Female)' },
  { id: 'Despina', label: 'Maya (Approachable Female)' },
  { id: 'Kore', label: 'Victoria (Executive Female)' },
  { id: 'Algenib', label: 'Richard (CEO Male)' },
  { id: 'Charon', label: 'Julian (Authoritative Male)' },
  { id: 'Orus', label: 'Alexander (Broadcast Male)' },
];

const OUTPUT_FORMATS = [
  { id: 'text', label: 'Translated Text' },
  { id: 'social_kit', label: 'Social Media Kit' },
  { id: 'srt', label: 'SRT Subtitles' },
  { id: 'vtt', label: 'WebVTT Subtitles' },
  { id: 'voice_audio', label: 'AI Human Voice (WAV)' },
  { id: 'markdown', label: 'Markdown Export' },
];

function json(statusCode, body, headers) {
  return {
    statusCode,
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

function fmtSrt(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const ms = Math.round(s * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const se = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(se).padStart(2, '0')},${String(r).padStart(3, '0')}`;
}

function fmtVtt(sec) {
  return fmtSrt(sec).replace(',', '.');
}

function toSrt(cues) {
  return (cues || [])
    .map((c, i) => `${i + 1}\n${fmtSrt(c.startSec)} --> ${fmtSrt(c.endSec)}\n${String(c.text || '').trim()}`)
    .join('\n\n');
}

function toVtt(cues) {
  return `WEBVTT\n\n${(cues || [])
    .map((c) => `${fmtVtt(c.startSec)} --> ${fmtVtt(c.endSec)}\n${String(c.text || '').trim()}`)
    .join('\n\n')}\n`;
}

function buildWavFromPcm(pcmBuffer, sampleRate = 24000) {
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

async function callGeminiJson(parts, apiKey, temperature = 0.2, timeoutMs = 45000) {
  for (const model of GEMINI_TEXT_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: { responseMimeType: 'application/json', temperature },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) continue;
      return { model, data: JSON.parse(raw) };
    } catch {
      continue;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

const GEMINI_TTS_MODELS = [
  'gemini-3.8-flash-tts',
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
];

const BRAND_PRONUNCIATION_RULES = [
  { term: 'sentaient.com/contangoquant', spoken: 'sentient dot com, slash Contango Quant' },
  { term: 'sentaient.com/fantasyquant', spoken: 'sentient dot com, slash Fantasy Quant' },
  { term: 'sentaient.com/legaleagle', spoken: 'sentient dot com, slash Legal Eagle' },
  { term: 'sentaient.com/mindwave', spoken: 'sentient dot com, slash Mind Wave' },
  { term: 'sentaient.com/icebreaker', spoken: 'sentient dot com, slash Icebreaker' },
  { term: 'sentaient.com/autopilot', spoken: 'sentient dot com, slash AutoPilot' },
  { term: 'sentaient.com/interstellar', spoken: 'sentient dot com, slash Interstellar' },
  { term: 'sentaient.com/lightspeed', spoken: 'sentient dot com, slash Light Speed' },
  { term: 'sentaient.com/sphinx', spoken: 'sentient dot com, slash Sphinx' },
  { term: 'sentaient.com/maya', spoken: 'sentient dot com, slash Maya' },
  { term: 'sentaient.com/elevate', spoken: 'sentient dot com, slash Elevate' },
  { term: 'sentaient.com/liquid', spoken: 'sentient dot com, slash Liquid' },
  { term: 'sentaient.com/matrix', spoken: 'sentient dot com, slash Matrix' },
  { term: 'sentaient.com/pyramid', spoken: 'sentient dot com, slash Pyramid' },
  { term: 'sentAIent.com', spoken: 'sentient dot com' },
  { term: 'sentAIent.ai', spoken: 'sentient dot A I' },
  { term: 'sentAIent', spoken: 'sentient' },
  { term: 'ContangoQuant', spoken: 'Contango Quant' },
  { term: 'contangoquant', spoken: 'Contango Quant' },
  { term: 'FantasyQuant', spoken: 'Fantasy Quant' },
  { term: 'LegalEagle', spoken: 'Legal Eagle' },
  { term: 'MindWave', spoken: 'Mind Wave' },
  { term: 'LightSpeed', spoken: 'Light Speed' },
];

function applyBrandPronunciation(text) {
  let out = String(text || '');
  const ordered = [...BRAND_PRONUNCIATION_RULES].sort((a, b) => b.term.length - a.term.length);
  for (const rule of ordered) {
    const escaped = rule.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, 'gi'), rule.spoken);
  }
  out = out.replace(/sentient dot com\/([A-Za-z0-9_-]+)/gi, (_, slug) => {
    return `sentient dot com, slash ${String(slug).replace(/[-_]+/g, ' ')}`;
  });
  return out;
}

function isPlausibleSpeechDuration(text, durationSec) {
  const dur = Number(durationSec);
  if (!Number.isFinite(dur) || dur <= 0) return false;
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return false;
  if (words >= 8) {
    return dur >= Math.max(1.5, words / 4.5) && dur <= Math.max(7.5, words / 1.15 + 3.0);
  }
  return dur >= 0.6 && dur <= 10.0;
}

async function synthesizeGeminiWavDataUrl(spokenText, languageName, voiceName, apiKey) {
  const cleanText = applyBrandPronunciation(spokenText);
  if (!cleanText.trim()) return null;
  for (const model of GEMINI_TTS_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: cleanText,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName || 'Laomedeia' } },
              },
            },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const audioPart = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (!audioPart?.inlineData?.data) continue;

      const mime = audioPart.inlineData.mimeType || 'audio/L16;rate=24000';
      const rawBuf = Buffer.from(audioPart.inlineData.data, 'base64');
      const isRiff = rawBuf.length > 12 && rawBuf.slice(0, 4).toString('ascii') === 'RIFF';
      const srMatch = String(mime).match(/rate=(\d+)/i);
      const sampleRate = srMatch ? parseInt(srMatch[1], 10) : 24000;
      const pcmBytes = isRiff ? Math.max(0, rawBuf.length - 44) : rawBuf.length;
      const estDurationSec = pcmBytes / (sampleRate * 2);
      if (!isPlausibleSpeechDuration(cleanText, estDurationSec)) continue;
      const wavBuf = !isRiff ? buildWavFromPcm(rawBuf, sampleRate) : rawBuf;
      return `data:audio/wav;base64,${wavBuf.toString('base64')}`;
    } catch {
      continue;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, 'GET, POST, OPTIONS');
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';

  if (event.httpMethod === 'GET') {
    return json(
      200,
      {
        ok: true,
        hasGeminiKey: Boolean(apiKey),
        languages: LANGUAGES,
        voicePresets: VOICE_PRESETS,
        outputFormats: OUTPUT_FORMATS,
        maxInlineBytes: 4.5 * 1024 * 1024,
      },
      headers
    );
  }

  if (event.httpMethod !== 'POST') {
    return json(405, { ok: false, error: 'Method not allowed' }, headers);
  }

  const ip = getClientIp(event);
  const rl = await checkDistributedRateLimit(`autopilot-translate:${ip}`, 15, 60000);
  if (rl && rl.allowed === false) {
    return json(429, { ok: false, error: 'Rate limit exceeded. Try again shortly.' }, headers);
  }

  const parsed = parseJsonBody(event);
  if (!parsed || typeof parsed !== 'object') {
    return json(400, { ok: false, error: 'Invalid JSON request body.' }, headers);
  }

  if (!apiKey) {
    return json(503, { ok: false, error: 'GEMINI_API_KEY is not configured on the server.' }, headers);
  }

  const inputType = ['text', 'audio', 'video'].includes(parsed.inputType) ? parsed.inputType : 'text';
  const sourceLang = String(parsed.sourceLang || 'auto').trim();
  const targetLangs = Array.isArray(parsed.targetLangs) && parsed.targetLangs.length > 0
    ? parsed.targetLangs.slice(0, 6)
    : ['es'];
  const outputFormats = Array.isArray(parsed.outputFormats) && parsed.outputFormats.length > 0
    ? parsed.outputFormats
    : ['text', 'social_kit', 'srt', 'vtt'];
  const tone = String(parsed.tone || 'professional').slice(0, 40);
  const voiceName = String(parsed.voiceName || 'Laomedeia').slice(0, 40);
  const brandName = String(parsed.brandName || 'SentAIent').slice(0, 60);

  let sourceText = String(parsed.text || '').trim();
  let sourceSegments = [];
  let detectedLanguage = sourceLang === 'auto' ? 'en' : sourceLang;

  if (inputType === 'audio' || inputType === 'video') {
    const b64 = String(parsed.mediaBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
    if (!b64) {
      return json(400, { ok: false, error: 'Missing mediaBase64 payload for audio/video input.' }, headers);
    }
    const approxBytes = Math.floor((b64.length * 3) / 4);
    if (approxBytes > 4.6 * 1024 * 1024) {
      return json(
        413,
        {
          ok: false,
          error: 'Inline upload exceeds 4.5MB serverless limit. Use the local CLI (`npm --prefix autopilot/publisher run translate -- --video <file>`) for full-length videos and FFmpeg dubbing.',
        },
        headers
      );
    }

    const mimeType = String(parsed.mimeType || (inputType === 'video' ? 'video/mp4' : 'audio/mp3'));
    const tx = await callGeminiJson(
      [
        {
          text: `Transcribe this ${inputType} accurately (${sourceLang === 'auto' ? 'auto-detect the spoken language' : `language hint: ${sourceLang}`}). Return ONLY valid JSON: {"detectedLanguage":"iso code","transcript":"full transcript","segments":[{"startSec":0,"endSec":3.5,"text":"phrase"}]}`,
        },
        { inlineData: { mimeType, data: b64 } },
      ],
      apiKey,
      0.1,
      55000
    );
    if (!tx?.data?.transcript) {
      return json(502, { ok: false, error: 'Unable to transcribe the uploaded media file.' }, headers);
    }
    sourceText = String(tx.data.transcript).trim();
    detectedLanguage = String(tx.data.detectedLanguage || detectedLanguage).trim().toLowerCase();
    sourceSegments = Array.isArray(tx.data.segments) ? tx.data.segments : [];
  }

  if (!sourceText) {
    return json(400, { ok: false, error: 'Please provide text or an audio/video file to translate.' }, headers);
  }

  const wantVoice = outputFormats.includes('voice_audio');
  let voiceGeneratedCount = 0;
  const results = [];

  for (const code of targetLangs) {
    const lang = LANGUAGES.find((l) => l.code === String(code).toLowerCase()) || LANGUAGES[1];
    const tr = await callGeminiJson(
      [
        {
          text: `Translate and adapt this content from ${detectedLanguage} into ${lang.englishName} (${lang.nativeName}, code "${lang.code}").
Tone: ${tone}. Preserve "${brandName}" and "sentaient.com" verbatim. Avoid unverified "free"/"gratis" claims unless present in source.
Source text:
"""
${sourceText}
"""
Segments: ${JSON.stringify(sourceSegments.slice(0, 35))}

Return ONLY valid JSON:
{
  "hook": "Headline <= 72 chars",
  "translatedText": "Full faithful translation",
  "spokenScript": "Smooth natural voiceover adaptation",
  "segments": [{"startSec":0,"endSec":3.5,"text":"cue"}],
  "socialBundle": {
    "linkedin": "LinkedIn post",
    "instagram": "Instagram caption + hashtags",
    "x": "X post <= 275 chars",
    "youtubeTitle": "Title <= 92 chars",
    "emailSubject": "Subject <= 68 chars"
  }
}`,
        },
      ],
      apiKey,
      0.25,
      45000
    );

    if (!tr?.data?.translatedText) {
      results.push({ targetLang: lang.code, label: lang.label, ok: false, error: 'Translation request failed.' });
      continue;
    }

    const d = tr.data;
    const cues = Array.isArray(d.segments) && d.segments.length > 0
      ? d.segments
      : [{ startSec: 0, endSec: Math.max(4, Math.round(sourceText.split(/\s+/).length * 0.4)), text: d.spokenScript || d.translatedText }];

    let audioDataUrl = null;
    if (wantVoice && voiceGeneratedCount < 3) {
      audioDataUrl = await synthesizeGeminiWavDataUrl(d.spokenScript || d.translatedText, lang.englishName, voiceName, apiKey);
      if (audioDataUrl) voiceGeneratedCount += 1;
    }

    const sb = d.socialBundle || {};
    const markdown = `# ${d.hook || lang.label}\n**Language:** ${lang.label} (${lang.code})\n\n## Translated Text\n${d.translatedText}\n\n## Voiceover Script\n${d.spokenScript || d.translatedText}\n\n## Social Kit\n- **LinkedIn:** ${sb.linkedin || ''}\n- **Instagram:** ${sb.instagram || ''}\n- **X:** ${sb.x || ''}\n- **YouTube:** ${sb.youtubeTitle || ''}\n- **Email Subject:** ${sb.emailSubject || ''}\n`;

    results.push({
      targetLang: lang.code,
      label: lang.label,
      englishName: lang.englishName,
      rtl: lang.rtl,
      ok: true,
      model: tr.model,
      hook: d.hook || '',
      translatedText: d.translatedText,
      spokenScript: d.spokenScript || d.translatedText,
      socialBundle: sb,
      srt: toSrt(cues),
      vtt: toVtt(cues),
      markdown,
      audioDataUrl,
    });
  }

  return json(
    200,
    {
      ok: true,
      inputType,
      detectedLanguage,
      sourceTranscript: sourceText,
      results,
      voiceCapNote:
        wantVoice && targetLangs.length > 3
          ? 'Audio synthesis capped at 3 languages per web request; use the local CLI for bulk dubbing.'
          : null,
    },
    headers
  );
};
