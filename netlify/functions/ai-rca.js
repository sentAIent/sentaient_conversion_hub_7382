const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  sanitizePromptInput,
  verifyBearerAuth,
} = require('./_security');

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const rl = checkRateLimit(`ai-rca:${getClientIp(event)}`, 15, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ error: 'Rate limit exceeded' }),
    };
  }

  const auth = await verifyBearerAuth(event);
  if (!auth.authenticated || !auth.uid) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized: Bearer token required.' }) };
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
      statusCode: 503,
      headers,
      body: JSON.stringify({ error: 'AI RCA service unavailable: missing Gemini configuration.' }),
    };
  }

  const parsed = parseJsonBody(event, 64_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers, body: JSON.stringify({ error: parsed.error }) };
  }

  const errorTraceback = sanitizePromptInput(String(parsed.data.errorTraceback || ''), 4000);
  if (!errorTraceback) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing errorTraceback in payload' }) };
  }

  try {
    const prompt = `You are an expert Site Reliability Engineer (SRE). Analyze the following React stack trace and production error log.
Provide a JSON response with two keys:
1. "root_cause": A brief 2-sentence explanation of what went wrong.
2. "remediation": A 3-step actionable plan to fix the code or infrastructure.

ERROR LOG:
${errorTraceback}`;

    const models = ['gemini-3.5-flash-lite', 'gemini-flash-latest'];
    let response = null;
    for (const model of models) {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      if (response.ok) break;
    }

    if (!response || !response.ok) {
      return { statusCode: 502, headers, body: JSON.stringify({ error: 'Upstream AI Service Error' }) };
    }

    const data = await response.json();
    let textContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textContent) {
      return { statusCode: 502, headers, body: JSON.stringify({ error: 'Invalid response format from Gemini' }) };
    }

    textContent = textContent.replace(/```json/gi, '').replace(/```/g, '').trim();
    const rcaResult = JSON.parse(textContent);

    return { statusCode: 200, headers, body: JSON.stringify(rcaResult) };
  } catch (error) {
    console.error('AI RCA Proxy Error:', error?.message || error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal Server Error' }) };
  }
};
