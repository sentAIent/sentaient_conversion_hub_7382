/**
 * Netlify Serverless Function: Maya Neural Human Voice (Gemini 2.5 Flash Preview TTS)
 * Converts Maya's reply into studio-grade natural human WAV audio without exposing API keys.
 */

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

async function tryOpenAiTtsFallback(spokenText, voiceName) {
  const openAiKey = String(process.env.OPENAI_API_KEY || '').trim();
  if (!openAiKey || openAiKey.startsWith('your-') || openAiKey.startsWith('sk-placeholder')) {
    return null;
  }
  const openAiVoice = MALE_VOICES.has(voiceName) ? 'onyx' : 'nova';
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
      body: JSON.stringify({
        model: 'tts-1',
        voice: openAiVoice,
        input: spokenText,
        response_format: 'mp3',
      }),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length) return null;
    return {
      audioDataUri: `data:audio/mpeg;base64,${buf.toString('base64')}`,
      mimeType: 'audio/mpeg',
      provider: 'openai',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const DEFAULT_PRONUNCIATION_RULES = [
  { term: 'sentAIent.com', spoken: 'sentient dot com', enabled: true },
  { term: 'sentAIent.ai', spoken: 'sentient dot A I', enabled: true },
  { term: 'sent-AI-ent', spoken: 'sentient', enabled: true },
  { term: 'sent AI ent', spoken: 'sentient', enabled: true },
  { term: 'sentAIent', spoken: 'sentient', enabled: true },
  { term: 'Contango', spoken: 'con-tang-go', enabled: true },
  { term: 'MindWave', spoken: 'Mind Wave', enabled: true },
  { term: 'FantasyQuant', spoken: 'Fantasy Quant', enabled: true },
  { term: 'LegalEagle', spoken: 'Legal Eagle', enabled: true },
  { term: 'LightSpeed', spoken: 'Light Speed', enabled: true },
  { term: 'GAAP', spoken: 'gap', enabled: true },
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

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    '';

  if (!apiKey) {
    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: false, mode: 'missing_key', error: 'GEMINI_API_KEY not configured' }),
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ ok: false, error: 'Invalid JSON body' }) };
  }

  const preCleaned = applyPronunciationRules(body.text, body.pronunciations, body.knowledgeBase);
  const rawCleanText = cleanSpeechText(preCleaned);
  if (!rawCleanText) {
    return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ ok: false, error: 'Text is required' }) };
  }
  const spokenText = applyPronunciationRules(rawCleanText, body.pronunciations, body.knowledgeBase);

  const requestedVoice = String(body.voiceName || 'Aoede');
  const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Aoede';
  const rawStylePrompt = String(body.voiceStylePrompt || '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 220);
  const deliveryDirection = rawStylePrompt
    ? `${rawStylePrompt} Read the following text naturally and accurately without adding extra words:`
    : 'Read the following text naturally and warmly. Do not answer questions or add extra words:';

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const upstreamController = new AbortController();
    const upstreamTimer = setTimeout(() => upstreamController.abort('upstream_timeout'), 28000);
    let res;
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
                  text: `${deliveryDirection}\n\n${spokenText}`,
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

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = data?.error?.message || `Gemini TTS HTTP ${res.status}`;
      const isQuota = res.status === 429 || /quota|rate[- ]?limit/i.test(errMsg);
      const openAiFallback = await tryOpenAiTtsFallback(spokenText, voiceName);
      if (openAiFallback?.audioDataUri) {
        return {
          statusCode: 200,
          headers: CORS_HEADERS,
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
        headers: CORS_HEADERS,
        body: JSON.stringify({
          ok: false,
          retryable: !isQuota && res.status >= 500,
          quotaExceeded: isQuota,
          error: errMsg,
        }),
      };
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const audioPart = parts.find((p) => p?.inlineData?.data);
    if (!audioPart?.inlineData?.data) {
      const openAiFallback = await tryOpenAiTtsFallback(spokenText, voiceName);
      if (openAiFallback?.audioDataUri) {
        return {
          statusCode: 200,
          headers: CORS_HEADERS,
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
        headers: CORS_HEADERS,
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
      headers: CORS_HEADERS,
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
      headers: CORS_HEADERS,
      body: JSON.stringify({
        ok: false,
        retryable: true,
        error: isAbort ? 'Gemini TTS upstream timeout' : err?.message || 'Speech synthesis error',
      }),
    };
  }
};
