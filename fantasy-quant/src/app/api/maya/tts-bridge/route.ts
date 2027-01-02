import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const DEFAULT_MAYA_TTS_ENDPOINT = 'https://sentaient.com/.netlify/functions/maya-tts';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      text?: string;
      voice?: string;
      speed?: number;
    };

    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 950);
    if (!text) {
      return NextResponse.json(
        { ok: false, fallback: 'web_speech', error: 'Text is required' },
        { status: 400 }
      );
    }

    const voice = String(body.voice || 'maya').trim().toLowerCase();
    const speed = Math.max(0.8, Math.min(1.35, Number(body.speed) || 1.0));
    const endpoint = String(
      process.env.MAYA_TTS_ENDPOINT || DEFAULT_MAYA_TTS_ENDPOINT
    ).trim();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice, speed }),
        signal: controller.signal,
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('audio/')) {
        return NextResponse.json({
          ok: false,
          fallback: 'web_speech',
          reason: `upstream_status_${res.status}`,
        });
      }

      const audioBuffer = await res.arrayBuffer();
      const base64Audio = Buffer.from(audioBuffer).toString('base64');
      return NextResponse.json({
        ok: true,
        provider: res.headers.get('x-maya-tts-provider') || 'sentaient_maya',
        mimeType: contentType,
        audioBase64: base64Audio,
      });
    } catch {
      return NextResponse.json({
        ok: false,
        fallback: 'web_speech',
        reason: 'upstream_unreachable',
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return NextResponse.json({
      ok: false,
      fallback: 'web_speech',
      reason: 'invalid_request',
    });
  }
}
