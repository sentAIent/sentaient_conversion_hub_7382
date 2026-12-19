/**
 * Netlify Serverless Function: Maya Audio Transcription (Gemini Multimodal STT)
 * Transcribes microphone recordings from browsers without native SpeechRecognition or in Duplex mode.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

function parseAudioDataUri(uri) {
  if (typeof uri !== 'string') return null;
  const match = uri.match(/^data:(audio\/[a-zA-Z0-9.+_-]+)(?:;[^,]+)*;base64,(.+)$/s);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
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
    process.env.VITE_GEMINI_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    process.env.GEMINI_KEY ||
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

  const parsed = parseAudioDataUri(body.audioDataUri);
  if (!parsed) {
    return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ ok: false, error: 'Valid audio data URI is required' }) };
  }

  const languageHint = body.language ? ` Language hint: ${String(body.language)}.` : '';
  const models = ['gemini-3-flash-preview', 'gemini-flash-latest', 'gemini-3.5-flash-lite'];

  for (const model of models) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { inlineData: parsed },
                {
                  text: `Transcribe the spoken audio accurately. Output ONLY the exact spoken words as plain text. Do not add quotes or commentary. Return an empty string if silent.${languageHint}`,
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 300 },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) continue;

      const text = (data?.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || '')
        .join('')
        .trim();

      return {
        statusCode: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify({ ok: true, modelUsed: model, transcription: text }),
      };
    } catch {
      // Try next candidate
    }
  }

  return {
    statusCode: 502,
    headers: CORS_HEADERS,
    body: JSON.stringify({ ok: false, error: 'Gemini audio transcription failed' }),
  };
};
