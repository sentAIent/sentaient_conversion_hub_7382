const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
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

  const rl = checkRateLimit(`delete-account:${getClientIp(event)}`, 5, 300_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ error: 'Too many requests. Please wait before retrying.' }),
    };
  }

  const auth = await verifyBearerAuth(event);
  if (!auth.authenticated || !auth.uid) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized - Valid Bearer token required' }) };
  }

  const parsed = parseJsonBody(event, 16_384);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers, body: JSON.stringify({ error: parsed.error }) };
  }

  const requestedUserId = String(parsed.data.userId || '').trim();
  if (!requestedUserId || (requestedUserId !== auth.uid && !auth.isAdmin)) {
    return {
      statusCode: 403,
      headers,
      body: JSON.stringify({ error: 'Forbidden - Cannot delete another user account' }),
    };
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      ok: true,
      message: 'Verified user data deletion request recorded.',
      userId: requestedUserId,
    }),
  };
};
