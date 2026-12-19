import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ELEVENLABS_VOICE_MAP = {
  maya: '21m00Tcm4TlvDq8ikWAM', // Rachel - warm, natural female
  elena: 'EXAVITQu4vr4xnSDxMaL', // Bella / Sarah - expressive female
  aria: 'MF3mGyEYCl7XYWbV9V6O', // Elli - crisp female
  sage: 'ThT5KcBeYPX3keUQqHPh', // Dorothy - calm British-tinged female
  jarvis: 'pNInz6obpgDQGcFmaJgB', // Adam - authoritative male
  atlas: 'ErXwobaYiN019PkySvjV', // Antoni - articulated male
};

const OPENAI_VOICE_MAP = {
  maya: 'nova',
  elena: 'coral',
  aria: 'shimmer',
  sage: 'sage',
  jarvis: 'onyx',
  atlas: 'echo',
};

let cachedRootEnv = null;

function parseEnvFile(filePath) {
  const out = {};
  try {
    if (!fs.existsSync(filePath)) return out;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && val) out[key] = val;
    }
  } catch {}
  return out;
}

export function resolveTtsEnv(env = process.env) {
  if (!cachedRootEnv) {
    const rootEnvPath = path.resolve(__dirname, '../../../.env');
    cachedRootEnv = parseEnvFile(rootEnvPath);
  }
  const openaiKey =
    env.OPENAI_API_KEY ||
    env.VITE_OPENAI_API_KEY ||
    cachedRootEnv.OPENAI_API_KEY ||
    cachedRootEnv.VITE_OPENAI_API_KEY ||
    '';
  const elevenLabsKey =
    env.ELEVENLABS_API_KEY ||
    env.VITE_ELEVENLABS_API_KEY ||
    cachedRootEnv.ELEVENLABS_API_KEY ||
    cachedRootEnv.VITE_ELEVENLABS_API_KEY ||
    '';
  const elevenLabsCustomVoice =
    env.ELEVENLABS_VOICE_ID || cachedRootEnv.ELEVENLABS_VOICE_ID || '';
  return { openaiKey, elevenLabsKey, elevenLabsCustomVoice };
}

export function getMayaTtsStatus(env = process.env) {
  const { openaiKey, elevenLabsKey } = resolveTtsEnv(env);
  const provider = elevenLabsKey ? 'elevenlabs' : openaiKey ? 'openai' : null;
  return {
    available: Boolean(provider),
    provider,
    voices: [
      { id: 'maya', label: 'Maya (Warm Neural)', desc: 'Natural conversational co-pilot' },
      { id: 'elena', label: 'Elena (Expressive)', desc: 'Bright engaging female voice' },
      { id: 'aria', label: 'Aria (Crisp)', desc: 'Clear studio narrator' },
      { id: 'sage', label: 'Sage (Composed)', desc: 'Calm analytical tone' },
      { id: 'atlas', label: 'Atlas (Deep)', desc: 'Confident executive baritone' },
    ],
  };
}

export async function synthesizeMayaSpeech(
  { text, voice = 'maya', speed = 1.0 },
  env = process.env
) {
  const cleanText = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 950);
  if (!cleanText) {
    return { error: 'Text is required for TTS synthesis.', status: 400 };
  }

  const { openaiKey, elevenLabsKey, elevenLabsCustomVoice } = resolveTtsEnv(env);
  const safeSpeed = Math.max(0.8, Math.min(1.25, Number(speed) || 1.0));
  const normalizedVoice = String(voice || 'maya').toLowerCase();

  if (elevenLabsKey) {
    try {
      const elVoiceId =
        ELEVENLABS_VOICE_MAP[normalizedVoice] ||
        elevenLabsCustomVoice ||
        ELEVENLABS_VOICE_MAP.maya;
      const elRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${elVoiceId}`,
        {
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
        }
      );
      if (elRes.ok) {
        const arrBuf = await elRes.arrayBuffer();
        return {
          audioBuffer: Buffer.from(arrBuf),
          contentType: 'audio/mpeg',
          provider: 'elevenlabs',
        };
      }
    } catch {}
  }

  if (openaiKey) {
    const oaVoice = OPENAI_VOICE_MAP[normalizedVoice] || 'nova';
    const tryModels = ['gpt-4o-mini-tts', 'tts-1'];
    for (const model of tryModels) {
      try {
        const body =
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
          body: JSON.stringify(body),
        });
        if (oaRes.ok) {
          const arrBuf = await oaRes.arrayBuffer();
          return {
            audioBuffer: Buffer.from(arrBuf),
            contentType: 'audio/mpeg',
            provider: 'openai',
            model,
          };
        }
      } catch {}
    }
    return { error: 'OpenAI TTS request failed.', status: 502 };
  }

  return {
    unconfigured: true,
    error: 'No server TTS key configured (set OPENAI_API_KEY or ELEVENLABS_API_KEY).',
    status: 503,
  };
}
