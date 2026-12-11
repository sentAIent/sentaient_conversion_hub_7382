const {
  assertSafeIdentifier,
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }
  if (event.httpMethod !== 'POST' && event.httpMethod !== 'GET') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const rl = checkRateLimit(`maxun:${getClientIp(event)}`, 30, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ error: 'Rate limit exceeded' }),
    };
  }

  const auth = await verifyBearerAuth(event);
  if (!auth.authenticated) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized access' }) };
  }

  const maxunApiUrl = process.env.MAXUN_API_URL || 'http://localhost:8080';
  const apiKey = process.env.MAXUN_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Service not configured' }) };
  }

  try {
    const action = String(event.path || '').split('/').pop();

    if (action === 'run' && event.httpMethod === 'POST') {
      const parsedBody = parseJsonBody(event, 64_000);
      if (!parsedBody.ok) {
        return { statusCode: parsedBody.statusCode, headers, body: JSON.stringify({ error: parsedBody.error }) };
      }
      const idCheck = assertSafeIdentifier(parsedBody.data.robotId, 'robotId');
      if (!idCheck.valid) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: idCheck.reason }) };
      }
      const response = await fetch(`${maxunApiUrl}/api/v1/robots/${idCheck.value}/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(parsedBody.data.inputData || {}),
      });
      const data = await response.json().catch(() => ({}));
      return { statusCode: response.ok ? 200 : 502, headers, body: JSON.stringify(data) };
    }

    if (action === 'result' && event.httpMethod === 'GET') {
      const runCheck = assertSafeIdentifier(event.queryStringParameters?.runId, 'runId');
      if (!runCheck.valid) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: runCheck.reason }) };
      }
      const response = await fetch(`${maxunApiUrl}/api/v1/runs/${runCheck.value}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      const data = await response.json().catch(() => ({}));
      return { statusCode: response.ok ? 200 : 502, headers, body: JSON.stringify(data) };
    }

    return { statusCode: 404, headers, body: JSON.stringify({ error: 'Not Found' }) };
  } catch {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal Server Error' }) };
  }
};
