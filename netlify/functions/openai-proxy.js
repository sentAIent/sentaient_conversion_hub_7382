const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  redactSensitiveSecrets,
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

  const rl = checkRateLimit(`openai:${getClientIp(event)}`, 30, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ error: 'Rate limit exceeded' }),
    };
  }

  const apiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Service temporarily unavailable' }) };
  }

  const auth = await verifyBearerAuth(event);
  if (!auth.authenticated) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized access' }) };
  }

  const parsed = parseJsonBody(event, 128_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers, body: JSON.stringify({ error: parsed.error }) };
  }

  const payload = parsed.data;
  const requestedMax = Number(payload.max_tokens) || 500;
  const safePayload = {
    model: typeof payload.model === 'string' ? payload.model : 'gpt-4o-mini',
    messages: Array.isArray(payload.messages) ? payload.messages.slice(-20) : [],
    max_tokens: Math.max(1, Math.min(1500, requestedMax)),
    temperature: typeof payload.temperature === 'number' ? Math.max(0, Math.min(1.5, payload.temperature)) : 0.7,
  };

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(safePayload),
    });

    if (!response.ok) {
      return { statusCode: 502, headers, body: JSON.stringify({ error: 'Upstream AI request failed' }) };
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === 'string') {
      data.choices[0].message.content = redactSensitiveSecrets(content);
    }

    return { statusCode: 200, headers, body: JSON.stringify(data) };
  } catch {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal Server Error' }) };
  }
};
