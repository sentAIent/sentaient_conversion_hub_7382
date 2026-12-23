const {
  checkRateLimit,
  getClientIp,
  getSupabaseServiceConfig,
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

  const sanitizedRaw = redactSensitiveSecrets(JSON.stringify(parsed.data)).slice(0, 2000);
  console.warn('[LightSpeed CSP]', sanitizedRaw);

  const cfg = getSupabaseServiceConfig();
  if (cfg) {
    try {
      const report = parsed.data?.['csp-report'] || parsed.data || {};
      const documentUri = redactSensitiveSecrets(String(report['document-uri'] || report.documentURL || '/')).slice(0, 300);
      const violatedDirective = String(report['violated-directive'] || report.effectiveDirective || 'unknown').slice(0, 120);
      const blockedUri = redactSensitiveSecrets(String(report['blocked-uri'] || report.blockedURL || '')).slice(0, 300);
      await fetch(`${cfg.url}/rest/v1/analytics_events`, {
        method: 'POST',
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          event_type: 'security_incident',
          app_name: 'LightSpeed',
          path: documentUri,
          payload: {
            source: 'lightspeed_csp',
            violatedDirective,
            blockedUri,
            documentUri,
            receivedAt: new Date().toISOString(),
          },
        }),
      });
    } catch (err) {
      console.warn('[LightSpeed CSP] Failed to persist security_incident:', err?.message || err);
    }
  }

  return { statusCode: 204, body: '' };
};
