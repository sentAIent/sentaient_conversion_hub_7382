/**
 * Netlify Serverless Function: Maya Neural Human Voice (Gemini 2.5 Flash Preview TTS)
 * Converts Maya's reply into studio-grade natural human WAV audio without exposing API keys.
 */

const {
  checkDistributedRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

const ALLOWED_VOICES = new Set([
  // Female Voices
  'Aoede',
  'Kore',
  'Leda',
  'Zephyr',
  'Gacrux',
  'Sulafat',
  'Despina',
  'Erinome',
  'Autonoe',
  'Callirrhoe',
  'Laomedeia',
  'Vindemiatrix',
  'Achernar',
  // Male Voices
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

const OPENAI_VOICE_BY_GEMINI = {
  // Female
  Aoede: 'nova',
  Kore: 'coral',
  Leda: 'shimmer',
  Zephyr: 'nova',
  Gacrux: 'sage',
  Sulafat: 'coral',
  Despina: 'sage',
  Erinome: 'alloy',
  Autonoe: 'nova',
  Callirrhoe: 'shimmer',
  Laomedeia: 'coral',
  Vindemiatrix: 'sage',
  Achernar: 'shimmer',
  // Male
  Algenib: 'onyx',
  Charon: 'onyx',
  Orus: 'ash',
  Fenrir: 'ash',
  Puck: 'echo',
  Sadaltager: 'fable',
  Rasalgethi: 'echo',
  Algieba: 'ash',
  Iapetus: 'echo',
  Schedar: 'onyx',
  Achird: 'echo',
  Umbriel: 'fable',
  Enceladus: 'fable',
  Zubenelgenubi: 'echo',
};

async function tryOpenAiTtsFallback(spokenText, voiceName, voiceStylePrompt = '') {
  const openAiKey = String(
    process.env.OPENAI_API_KEY ||
      process.env.VITE_OPENAI_API_KEY ||
      process.env.NEXT_PUBLIC_OPENAI_API_KEY ||
      ''
  ).trim();
  if (!openAiKey || openAiKey.startsWith('your-') || openAiKey.startsWith('sk-placeholder')) {
    return null;
  }
  const openAiVoice = OPENAI_VOICE_BY_GEMINI[voiceName] || (MALE_VOICES.has(voiceName) ? 'onyx' : 'nova');
  const attempts = [
    {
      model: 'gpt-4o-mini-tts',
      voice: openAiVoice,
      input: spokenText,
      instructions:
        voiceStylePrompt ||
        'Speak warmly, naturally, and conversationally with authentic human breathing and cadence.',
      response_format: 'mp3',
    },
    {
      model: 'tts-1-hd',
      voice: openAiVoice === 'coral' || openAiVoice === 'sage' ? 'nova' : openAiVoice === 'ash' ? 'onyx' : openAiVoice,
      input: spokenText,
      response_format: 'mp3',
    },
  ];

  for (const payload of attempts) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('openai_tts_timeout'), 15000);
    try {
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openAiKey}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify(payload),
      });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) continue;
      return {
        audioDataUri: `data:audio/mpeg;base64,${buf.toString('base64')}`,
        mimeType: 'audio/mpeg',
        provider: 'openai',
      };
    } catch {
      // try next OpenAI TTS tier
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

const ELEVENLABS_DEFAULT_FEMALE = '21m00Tcm4TlvDq8ikWAM'; // Rachel
const ELEVENLABS_DEFAULT_MALE = 'ErXwobaYiN019PkySvjV'; // Antoni

async function tryElevenLabsTtsWithTimestamps(spokenText, voiceName) {
  const elKey = String(
    process.env.ELEVENLABS_API_KEY ||
      process.env.VITE_ELEVENLABS_API_KEY ||
      process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY ||
      ''
  ).trim();
  if (!elKey || elKey.startsWith('your-') || elKey.startsWith('sk-placeholder')) {
    return null;
  }
  const voiceId = MALE_VOICES.has(voiceName)
    ? process.env.ELEVENLABS_MALE_VOICE_ID || ELEVENLABS_DEFAULT_MALE
    : process.env.ELEVENLABS_FEMALE_VOICE_ID || ELEVENLABS_DEFAULT_FEMALE;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('elevenlabs_timeout'), 16000);
  try {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps`, {
      method: 'POST',
      headers: {
        'xi-api-key': elKey,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        text: spokenText,
        model_id: 'eleven_flash_v2_5',
        voice_settings: { stability: 0.45, similarity_boost: 0.78 },
      }),
    });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    if (!json?.audio_base64) return null;
    return {
      audioDataUri: `data:audio/mpeg;base64,${json.audio_base64}`,
      mimeType: 'audio/mpeg',
      provider: 'elevenlabs',
      alignment: json.alignment || json.normalized_alignment || null,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const DEFAULT_PRONUNCIATION_RULES = [
  { term: 'sentaient.com/contangoquant', spoken: 'sentient dot com, slash Contango Quant', enabled: true },
  { term: 'sentaient.com/fantasyquant', spoken: 'sentient dot com, slash Fantasy Quant', enabled: true },
  { term: 'sentaient.com/legaleagle', spoken: 'sentient dot com, slash Legal Eagle', enabled: true },
  { term: 'sentaient.com/mindwave', spoken: 'sentient dot com, slash Mind Wave', enabled: true },
  { term: 'sentaient.com/icebreaker', spoken: 'sentient dot com, slash Icebreaker', enabled: true },
  { term: 'sentaient.com/autopilot', spoken: 'sentient dot com, slash AutoPilot', enabled: true },
  { term: 'sentaient.com/interstellar', spoken: 'sentient dot com, slash Interstellar', enabled: true },
  { term: 'sentaient.com/lightspeed', spoken: 'sentient dot com, slash Light Speed', enabled: true },
  { term: 'sentaient.com/sphinx', spoken: 'sentient dot com, slash Sphinx', enabled: true },
  { term: 'sentaient.com/maya', spoken: 'sentient dot com, slash Maya', enabled: true },
  { term: 'sentaient.com/elevate', spoken: 'sentient dot com, slash Elevate', enabled: true },
  { term: 'sentaient.com/liquid', spoken: 'sentient dot com, slash Liquid', enabled: true },
  { term: 'sentaient.com/matrix', spoken: 'sentient dot com, slash Matrix', enabled: true },
  { term: 'sentaient.com/pyramid', spoken: 'sentient dot com, slash Pyramid', enabled: true },
  { term: 'sentAIent.com', spoken: 'sentient dot com', enabled: true },
  { term: 'sentAIent.ai', spoken: 'sentient dot A I', enabled: true },
  { term: 'sent-AI-ent', spoken: 'sentient', enabled: true },
  { term: 'sent AI ent', spoken: 'sentient', enabled: true },
  { term: 'sentAIent', spoken: 'sentient', enabled: true },
  { term: 'ContangoQuant', spoken: 'Contango Quant', enabled: true },
  { term: 'contangoquant', spoken: 'Contango Quant', enabled: true },
  { term: 'MindWave', spoken: 'Mind Wave', enabled: true },
  { term: 'FantasyQuant', spoken: 'Fantasy Quant', enabled: true },
  { term: 'LegalEagle', spoken: 'Legal Eagle', enabled: true },
  { term: 'LightSpeed', spoken: 'Light Speed', enabled: true },
  { term: 'AutoPilot', spoken: 'AutoPilot', enabled: true },
  { term: 'Icebreaker', spoken: 'Icebreaker', enabled: true },
  { term: 'GAAP', spoken: 'gap', enabled: true },
  { term: 'SPHINX', spoken: 'Sphinx', enabled: true },
  { term: 'OSINT', spoken: 'oh-sint', enabled: true },
  { term: 'SIGINT', spoken: 'sig-int', enabled: true },
  { term: 'FIRMS', spoken: 'firms', enabled: true },
  { term: 'ADS-B', spoken: 'A D S B', enabled: true },
  { term: 'CAPEX', spoken: 'cap-ex', enabled: true },
  { term: 'EBITDA', spoken: 'ee-bit-dah', enabled: true },
  { term: 'SOC2', spoken: 'sock two', enabled: true },
  { term: 'HIPAA', spoken: 'hip-ah', enabled: true },
  { term: 'HIIT', spoken: 'hit', enabled: true },
  { term: 'VIX', spoken: 'vicks', enabled: true },
  { term: 'SaaS', spoken: 'sass', enabled: true },
];

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractPronunciationsFromKnowledgeBase(kbEntries) {
  if (!Array.isArray(kbEntries)) return [];
  const extracted = [];
  const seen = new Set();

  const addRule = (rawTerm, rawSpoken) => {
    const term = String(rawTerm || '').trim();
    const spoken = String(rawSpoken || '').trim().replace(/\s+/g, ' ');
    if (!term || !spoken || term.length > 48 || spoken.length > 64) return;
    if (term.toLowerCase() === spoken.toLowerCase()) return;
    const key = term.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    extracted.push({ term, spoken, enabled: true });
  };

  for (const entry of kbEntries) {
    if (!entry || entry.enabled === false || typeof entry.content !== 'string') continue;
    const content = entry.content;

    const parenPattern =
      /([A-Za-z0-9][A-Za-z0-9._-]{1,40})\s*\(\s*pronounced\s+["'“”]?([^"'“”),;]{2,60}?)["'“”]?\s*(?:[,;][^)]*)?\)/gi;
    let m;
    while ((m = parenPattern.exec(content)) !== null) {
      addRule(m[1], m[2]);
    }

    const isPattern =
      /([A-Za-z0-9][A-Za-z0-9._-]{1,40})\s+is\s+pronounced\s+["'“”]?([A-Za-z0-9][A-Za-z0-9\s'-]{1,50}?)["'“”]?(?=[.,;!?\n]|$)/gi;
    while ((m = isPattern.exec(content)) !== null) {
      addRule(m[1], m[2]);
    }
  }

  return extracted;
}

function applyPronunciationRules(text, customRules, knowledgeBaseEntries) {
  let out = String(text || '');
  const mergedMap = new Map();

  for (const r of DEFAULT_PRONUNCIATION_RULES) {
    if (r?.term) mergedMap.set(r.term.toLowerCase(), r);
  }
  for (const kbRule of extractPronunciationsFromKnowledgeBase(knowledgeBaseEntries)) {
    mergedMap.set(kbRule.term.toLowerCase(), kbRule);
  }
  if (Array.isArray(customRules)) {
    for (const r of customRules) {
      if (!r || !r.term) continue;
      if (r.enabled === false) {
        mergedMap.delete(String(r.term).toLowerCase());
      } else {
        mergedMap.set(String(r.term).toLowerCase(), r);
      }
    }
  }

  const ordered = Array.from(mergedMap.values())
    .filter((r) => r.enabled !== false && String(r.term || '').trim() && String(r.spoken || '').trim())
    .sort((a, b) => String(b.term).length - String(a.term).length);

  for (const rule of ordered) {
    const term = String(rule.term).trim();
    const spoken = String(rule.spoken).trim();
    const escaped = escapeRegExp(term);
    // Match whole word/token boundaries case-insensitively so sentAIent.com matches cleanly before sentAIent
    const pattern = new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, 'gi');
    out = out.replace(pattern, spoken);
  }

  // Never pass a raw slash right after "sentient dot com" to TTS engines
  out = out.replace(/sentient dot com\/([A-Za-z0-9_-]+)/gi, (_, slug) => {
    const spaced = String(slug).replace(/[-_]+/g, ' ');
    return `sentient dot com, slash ${spaced}`;
  });

  return out;
}

function cleanSpeechText(rawText) {
  const cleaned = String(rawText || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]{1,3}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= 880) return cleaned;
  const slice = cleaned.slice(0, 880);
  const lastPeriod = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
  return lastPeriod > 200 ? slice.slice(0, lastPeriod + 1) : slice;
}

function buildWavFromPcm(pcmBuffer, sampleRate = 24000, channels = 1, bitDepth = 16) {
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  header.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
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

exports.handler = async (event) => {
  const secHeaders = getSecurityHeaders(event, { allowPublicEmbeds: true, methods: 'POST, OPTIONS' });
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: secHeaders, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: secHeaders, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const clientIp = getClientIp(event);
  const auth = await verifyBearerAuth(event);
  const rl = await checkDistributedRateLimit(`maya-speech:${auth.uid || clientIp}`, {
    maxRequests: 60,
    windowMs: 60_000,
    tier: auth.isAdmin ? 'Admin' : auth.authenticated ? 'Pro Stack' : 'Explorer',
  });
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...secHeaders, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Too many voice requests. Please slow down briefly.' }),
    };
  }

  const parsedBody = parseJsonBody(event, 128_000);
  if (!parsedBody.ok) {
    return { statusCode: parsedBody.statusCode, headers: secHeaders, body: JSON.stringify({ ok: false, error: parsedBody.error }) };
  }
  const body = parsedBody.data;

  const preCleaned = applyPronunciationRules(body.text, body.pronunciations, body.knowledgeBase);
  const rawCleanText = cleanSpeechText(preCleaned);
  if (!rawCleanText) {
    return { statusCode: 400, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Text is required' }) };
  }
  const spokenText = applyPronunciationRules(rawCleanText, body.pronunciations, body.knowledgeBase);

  const requestedVoice = String(body.voiceName || 'Aoede');
  const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Aoede';
  const rawStylePrompt = String(body.voiceStylePrompt || '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 220);

  if (
    body.preferTimestamps &&
    (process.env.ELEVENLABS_API_KEY ||
      process.env.VITE_ELEVENLABS_API_KEY ||
      process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY)
  ) {
    const elTimestamped = await tryElevenLabsTtsWithTimestamps(spokenText, voiceName);
    if (elTimestamped?.audioDataUri) {
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({
          ok: true,
          voiceName,
          provider: elTimestamped.provider,
          mimeType: elTimestamped.mimeType,
          spokenApplied: spokenText,
          audioDataUri: elTimestamped.audioDataUri,
          alignment: elTimestamped.alignment,
        }),
      };
    }
  }

  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    process.env.GEMINI_KEY ||
    '';

  if (!apiKey) {
    const elFallback = await tryElevenLabsTtsWithTimestamps(spokenText, voiceName);
    if (elFallback?.audioDataUri) {
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({
          ok: true,
          voiceName,
          provider: elFallback.provider,
          mimeType: elFallback.mimeType,
          spokenApplied: spokenText,
          audioDataUri: elFallback.audioDataUri,
          alignment: elFallback.alignment,
        }),
      };
    }
    const openAiFallback = await tryOpenAiTtsFallback(spokenText, voiceName, rawStylePrompt);
    if (openAiFallback?.audioDataUri) {
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({
          ok: true,
          voiceName,
          provider: openAiFallback.provider,
          mimeType: openAiFallback.mimeType,
          spokenApplied: spokenText,
          audioDataUri: openAiFallback.audioDataUri,
        }),
      };
    }
    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({ ok: false, mode: 'missing_key', error: 'GEMINI_API_KEY not configured' }),
    };
  }
  try {
    const geminiTtsModels = [
      'gemini-3.8-flash-tts',
      'gemini-3.1-flash-tts-preview',
      'gemini-2.5-flash-preview-tts',
    ];
    let res = null;
    let data = {};
    let selectedAudioPart = null;
    for (const model of geminiTtsModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const upstreamController = new AbortController();
      const upstreamTimer = setTimeout(() => upstreamController.abort('upstream_timeout'), 28000);
      try {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: upstreamController.signal,
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: spokenText,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          }),
        });
      } finally {
        clearTimeout(upstreamTimer);
      }
      data = await res.json().catch(() => ({}));
      const candidatePart = res.ok
        ? (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data)
        : null;
      if (candidatePart?.inlineData?.data) {
        const candMime = candidatePart.inlineData.mimeType || 'audio/L16;rate=24000';
        const candBuf = Buffer.from(candidatePart.inlineData.data, 'base64');
        const candIsRiff = candBuf.length > 12 && candBuf.slice(0, 4).toString('ascii') === 'RIFF';
        const candRate = parseSampleRateFromMime(candMime);
        const candPcmBytes = candIsRiff ? Math.max(0, candBuf.length - 44) : candBuf.length;
        const candDurSec = candPcmBytes / (candRate * 2);
        if (isPlausibleSpeechDuration(spokenText, candDurSec)) {
          selectedAudioPart = candidatePart;
          break;
        }
      }
    }
    if (!selectedAudioPart && (!res || !res.ok)) {
      const errMsg = data?.error?.message || `Gemini TTS HTTP ${res ? res.status : 502}`;
      const isQuota = res?.status === 429 || /quota|rate[- ]?limit/i.test(errMsg);
      const openAiFallback = await tryOpenAiTtsFallback(spokenText, voiceName, rawStylePrompt);
      if (openAiFallback?.audioDataUri) {
        return {
          statusCode: 200,
          headers: secHeaders,
          body: JSON.stringify({
            ok: true,
            voiceName,
            provider: openAiFallback.provider,
            mimeType: openAiFallback.mimeType,
            spokenApplied: spokenText,
            audioDataUri: openAiFallback.audioDataUri,
          }),
        };
      }
      return {
        statusCode: 502,
        headers: secHeaders,
        body: JSON.stringify({
          ok: false,
          retryable: !isQuota && (!res || res.status >= 500),
          quotaExceeded: isQuota,
          error: errMsg,
        }),
      };
    }

    const audioPart = selectedAudioPart;
    if (!audioPart?.inlineData?.data) {
      const openAiFallback = await tryOpenAiTtsFallback(spokenText, voiceName, rawStylePrompt);
      if (openAiFallback?.audioDataUri) {
        return {
          statusCode: 200,
          headers: secHeaders,
          body: JSON.stringify({
            ok: true,
            voiceName,
            provider: openAiFallback.provider,
            mimeType: openAiFallback.mimeType,
            spokenApplied: spokenText,
            audioDataUri: openAiFallback.audioDataUri,
          }),
        };
      }
      return {
        statusCode: 502,
        headers: secHeaders,
        body: JSON.stringify({ ok: false, retryable: false, quotaExceeded: false, error: 'Gemini TTS returned no audio payload' }),
      };
    }

    const rawMime = audioPart.inlineData.mimeType || 'audio/L16;rate=24000';
    const rawBuffer = Buffer.from(audioPart.inlineData.data, 'base64');
    const hasRiffHeader = rawBuffer.length > 12 && rawBuffer.slice(0, 4).toString('ascii') === 'RIFF';

    let finalMime = 'audio/wav';
    let finalBuffer = rawBuffer;

    if (!hasRiffHeader && (rawMime.includes('L16') || rawMime.includes('pcm') || rawMime === 'audio/wav')) {
      const rate = parseSampleRateFromMime(rawMime);
      finalBuffer = buildWavFromPcm(rawBuffer, rate, 1, 16);
      finalMime = 'audio/wav';
    } else if (!hasRiffHeader && rawMime) {
      finalMime = rawMime;
    }

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        voiceName,
        mimeType: finalMime,
        spokenApplied: spokenText,
        audioDataUri: `data:${finalMime};base64,${finalBuffer.toString('base64')}`,
      }),
    };
  } catch (err) {
    const isAbort = err?.name === 'AbortError' || String(err).includes('timeout');
    return {
      statusCode: isAbort ? 504 : 500,
      headers: secHeaders,
      body: JSON.stringify({
        ok: false,
        retryable: true,
        error: isAbort ? 'Gemini TTS upstream timeout' : err?.message || 'Speech synthesis error',
      }),
    };
  }
};
