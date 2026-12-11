const crypto = require('crypto');
const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  verifyBearerAuth,
} = require('./_security');

let AccessToken = null;
try {
  const mod = 'livekit-server-sdk';
  AccessToken = require(mod).AccessToken;
} catch {
  AccessToken = null;
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const rl = checkRateLimit(`livekit:${getClientIp(event)}`, 20, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ error: 'Rate limit exceeded' }),
    };
  }

  const auth = await verifyBearerAuth(event);
  if (!auth.authenticated || !auth.uid) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized access' }) };
  }

  try {
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    if (!apiKey || !apiSecret) {
      return { statusCode: 500, headers, body: JSON.stringify({ error: 'LiveKit service is not configured.' }) };
    }
    if (!AccessToken) {
      return { statusCode: 501, headers, body: JSON.stringify({ error: 'LiveKit SDK unavailable.' }) };
    }

    const participantIdentity = `cmd-${auth.uid.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24)}-${crypto.randomUUID().slice(0, 8)}`;
    const at = new AccessToken(apiKey, apiSecret, {
      identity: participantIdentity,
      name: 'Verified Player',
    });

    at.addGrant({
      roomJoin: true,
      room: 'interstellar-bridge',
      canPublish: true,
      canSubscribe: true,
    });

    const token = await at.toJwt();
    return { statusCode: 200, headers, body: JSON.stringify({ token }) };
  } catch {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to generate access token' }) };
  }
};
