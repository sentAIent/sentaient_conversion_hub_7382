const {
  checkRateLimit,
  getClientIp,
  parseJsonBody,
  redactSensitiveSecrets,
} = require('./_security');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const rl = checkRateLimit(`csp:${getClientIp(event)}`, 40, 60_000);
  if (!rl.allowed) {
    return { statusCode: 429, body: 'Rate Limit Exceeded' };
  }

  const parsed = parseJsonBody(event, 16_384);
  if (!parsed.ok) {
    return { statusCode: 400, body: 'Invalid CSP report format' };
  }

  console.warn('[CSP VIOLATION REPORTED]', redactSensitiveSecrets(JSON.stringify(parsed.data)).slice(0, 2000));
  return { statusCode: 204, body: '' };
};
