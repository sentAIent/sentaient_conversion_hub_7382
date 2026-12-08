/**
 * Netlify Serverless Function: Enterprise Photorealistic Live Avatar Session Broker
 * Supports Simli (3DGS WebRTC), HeyGen LiveAvatar (WebRTC), and Tavus CVI (Phoenix).
 * Returns clean `studio_portrait` fallback when provider API keys are unconfigured.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

function respond(statusCode, payload) {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(payload),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return respond(405, { ok: false, error: 'Method Not Allowed' });
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return respond(400, { ok: false, error: 'Invalid JSON body' });
  }

  const provider = String(body.provider || 'studio_portrait').toLowerCase().trim();
  const faceId = String(body.faceId || body.avatarId || '').trim();
  const byokApiKey = String(body.byokApiKey || '').trim();

  if (provider === 'studio_portrait') {
    return respond(200, {
      ok: true,
      mode: 'studio_portrait',
      provider: 'studio_portrait',
      configured: true,
      message: 'Studio Executive Portrait stage active with acoustic resonance sync.',
    });
  }

  try {
    if (provider === 'simli') {
      const apiKey = byokApiKey || process.env.SIMLI_API_KEY || '';
      if (!apiKey || !faceId) {
        return respond(200, {
          ok: true,
          mode: 'studio_portrait',
          provider,
          configured: false,
          message:
            'Running Studio Executive Portrait mode. Configure SIMLI_API_KEY (or BYOK) + Simli Face ID for live WebRTC streaming.',
        });
      }

      const simliRes = await fetch('https://api.simli.ai/startAudioToVideoSession', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, faceId, isJPG: false, syncAudio: true }),
      });
      const simliData = await simliRes.json().catch(() => null);
      if (simliRes.ok && simliData?.session_token) {
        return respond(200, {
          ok: true,
          mode: 'live_stream',
          provider,
          configured: true,
          sessionToken: simliData.session_token,
          message: 'Connected to Simli WebRTC live avatar stream.',
        });
      }

      return respond(200, {
        ok: true,
        mode: 'studio_portrait',
        provider,
        configured: true,
        message: 'Simli stream fallback active — Studio Executive Portrait displayed.',
      });
    }

    if (provider === 'heygen') {
      const apiKey = byokApiKey || process.env.HEYGEN_API_KEY || '';
      if (!apiKey) {
        return respond(200, {
          ok: true,
          mode: 'studio_portrait',
          provider,
          configured: false,
          message:
            'Running Studio Executive Portrait mode. Configure HEYGEN_API_KEY (or BYOK) to enable HeyGen LiveAvatar WebRTC.',
        });
      }

      const hgRes = await fetch('https://api.heygen.com/v1/streaming.create_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': apiKey },
        body: JSON.stringify({}),
      });
      const hgData = await hgRes.json().catch(() => null);
      const token = hgData?.data?.token;
      if (hgRes.ok && token) {
        return respond(200, {
          ok: true,
          mode: 'live_stream',
          provider,
          configured: true,
          sessionToken: token,
          message: 'HeyGen LiveAvatar streaming token provisioned.',
        });
      }

      return respond(200, {
        ok: true,
        mode: 'studio_portrait',
        provider,
        configured: true,
        message: 'HeyGen streaming fallback active — Studio Executive Portrait displayed.',
      });
    }

    if (provider === 'tavus') {
      const apiKey = byokApiKey || process.env.TAVUS_API_KEY || '';
      if (!apiKey || !faceId) {
        return respond(200, {
          ok: true,
          mode: 'studio_portrait',
          provider,
          configured: false,
          message:
            'Running Studio Executive Portrait mode. Configure TAVUS_API_KEY (or BYOK) + Replica ID for Tavus CVI.',
        });
      }

      const tavusRes = await fetch('https://tavusapi.com/v2/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
        body: JSON.stringify({
          replica_id: faceId,
          conversation_name: `sentAIent Concierge Session ${Date.now()}`,
        }),
      });
      const tavusData = await tavusRes.json().catch(() => null);
      if (tavusRes.ok && tavusData?.conversation_url) {
        return respond(200, {
          ok: true,
          mode: 'live_stream',
          provider,
          configured: true,
          sessionId: tavusData.conversation_id,
          sessionUrl: tavusData.conversation_url,
          message: 'Tavus Conversational Video session connected.',
        });
      }

      return respond(200, {
        ok: true,
        mode: 'studio_portrait',
        provider,
        configured: true,
        message: 'Tavus replica fallback active — Studio Executive Portrait displayed.',
      });
    }
  } catch {
    // Clean graceful fallback
  }

  return respond(200, {
    ok: true,
    mode: 'studio_portrait',
    provider: 'studio_portrait',
    configured: false,
    message: 'Studio Executive Portrait active.',
  });
};
