const ELEVENLABS_VOICE_MAP = {
  maya: '21m00Tcm4TlvDq8ikWAM',
  elena: 'EXAVITQu4vr4xnSDxMaL',
  aria: 'MF3mGyEYCl7XYWbV9V6O',
  sage: 'ThT5KcBeYPX3keUQqHPh',
  jarvis: 'pNInz6obpgDQGcFmaJgB',
  atlas: 'ErXwobaYiN019PkySvjV',
  tank: 'pNInz6obpgDQGcFmaJgB',
  troy: 'ErXwobaYiN019PkySvjV',
  vinnie: 'VR6AewLTigWG4xSOukaG',
  harlan: 'TxGEqnHWrfWFTfGW9XjX',
  devon: 'onwK4e9ZLuTAKqWW03F9',
  viktor: 'N2lVS1w4EtoT3dr4eOWO',
  sienna: 'EXAVITQu4vr4xnSDxMaL',
  camille: '21m00Tcm4TlvDq8ikWAM',
  graham: 'JBFqnCBsd6RMkjVDRZzb',
};

const OPENAI_VOICE_MAP = {
  maya: 'nova',
  elena: 'coral',
  aria: 'shimmer',
  sage: 'sage',
  jarvis: 'onyx',
  atlas: 'echo',
  tank: 'onyx',
  troy: 'echo',
  vinnie: 'fable',
  harlan: 'ash',
  devon: 'alloy',
  viktor: 'onyx',
  sienna: 'shimmer',
  camille: 'coral',
  graham: 'sage',
};

function getCorsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: getCorsHeaders(), body: '' };
  }

  const openaiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY || '';
  const elevenLabsKey = process.env.ELEVENLABS_API_KEY || process.env.VITE_ELEVENLABS_API_KEY || '';

  if (event.httpMethod === 'GET') {
    const provider = elevenLabsKey ? 'elevenlabs' : openaiKey ? 'openai' : null;
    return {
      statusCode: 200,
      headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        available: Boolean(provider),
        provider,
        voices: [
          { id: 'maya', label: 'Maya (Warm Neural)' },
          { id: 'elena', label: 'Elena (Expressive)' },
          { id: 'aria', label: 'Aria (Crisp)' },
          { id: 'sage', label: 'Sage (Composed)' },
          { id: 'atlas', label: 'Atlas (Deep)' },
          { id: 'tank', label: 'Tank (Ex-LB Film Desk)' },
          { id: 'troy', label: 'Troy (Ex-QB Analyst)' },
          { id: 'vinnie', label: 'Vinnie (Play-by-Play Hype)' },
          { id: 'harlan', label: 'Harlan (Classic Booth)' },
          { id: 'devon', label: 'Devon (Sideline/Courtside)' },
          { id: 'viktor', label: 'Viktor (Syndicate Quant)' },
          { id: 'sienna', label: 'Sienna (Vegas Floor Trader)' },
          { id: 'camille', label: 'Camille (Studio Anchor)' },
          { id: 'graham', label: 'Graham (Senior Columnist)' },
        ],
      }),
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  let body = {};
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Invalid JSON body' }),
    };
  }

  const cleanText = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 950);
  if (!cleanText) {
    return {
      statusCode: 400,
      headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Text is required' }),
    };
  }

  const normalizedVoice = String(body.voice || 'maya').toLowerCase();
  const safeSpeed = Math.max(0.8, Math.min(1.25, Number(body.speed) || 1.0));

  if (elevenLabsKey) {
    try {
      const voiceId =
        ELEVENLABS_VOICE_MAP[normalizedVoice] ||
        process.env.ELEVENLABS_VOICE_ID ||
        ELEVENLABS_VOICE_MAP.maya;
      const elRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'xi-api-key': elevenLabsKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: cleanText,
          model_id: 'eleven_turbo_v2_5',
          voice_settings: {
            stability: 0.45,
            similarity_boost: 0.82,
            style: 0.25,
            use_speaker_boost: true,
          },
        }),
      });
      if (elRes.ok) {
        const buf = Buffer.from(await elRes.arrayBuffer());
        return {
          statusCode: 200,
          headers: {
            ...getCorsHeaders(),
            'Content-Type': 'audio/mpeg',
            'X-Maya-TTS-Provider': 'elevenlabs',
            'Cache-Control': 'no-store',
          },
          isBase64Encoded: true,
          body: buf.toString('base64'),
        };
      }
    } catch {}
  }

  if (openaiKey) {
    const oaVoice = OPENAI_VOICE_MAP[normalizedVoice] || 'nova';
    for (const model of ['gpt-4o-mini-tts', 'tts-1']) {
      try {
        const payload =
          model === 'gpt-4o-mini-tts'
            ? {
                model,
                voice: oaVoice,
                input: cleanText,
                response_format: 'mp3',
                speed: safeSpeed,
                instructions:
                  'Speak like a warm, natural, expressive human co-pilot. Use smooth conversational intonation and brief natural pauses with zero robotic stiffness.',
              }
            : {
                model,
                voice: oaVoice,
                input: cleanText,
                response_format: 'mp3',
                speed: safeSpeed,
              };

        const oaRes = await fetch('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openaiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
        if (oaRes.ok) {
          const buf = Buffer.from(await oaRes.arrayBuffer());
          return {
            statusCode: 200,
            headers: {
              ...getCorsHeaders(),
              'Content-Type': 'audio/mpeg',
              'X-Maya-TTS-Provider': 'openai',
              'Cache-Control': 'no-store',
            },
            isBase64Encoded: true,
            body: buf.toString('base64'),
          };
        }
      } catch {}
    }
    return {
      statusCode: 502,
      headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'OpenAI TTS synthesis failed.' }),
    };
  }

  return {
    statusCode: 503,
    headers: { ...getCorsHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ unconfigured: true, error: 'No server TTS key configured.' }),
  };
};
