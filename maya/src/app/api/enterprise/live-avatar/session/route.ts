import { NextRequest, NextResponse } from 'next/server';
import type { LiveAvatarProvider } from '@/lib/photorealistic-avatar-engine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const provider = String(body?.provider || 'studio_portrait') as LiveAvatarProvider;
    const faceId = String(body?.faceId || body?.avatarId || '').trim();
    const byokApiKey = String(body?.byokApiKey || '').trim();

    if (provider === 'studio_portrait') {
      return NextResponse.json({
        ok: true,
        mode: 'studio_portrait',
        provider,
        configured: true,
        message: 'Studio Executive Portrait active.',
      });
    }

    if (provider === 'simli') {
      const apiKey = byokApiKey || process.env.SIMLI_API_KEY || '';
      if (!apiKey || !faceId) {
        return NextResponse.json({
          ok: true,
          mode: 'studio_portrait',
          provider,
          configured: false,
          message:
            'Running Studio Executive Portrait mode. Configure SIMLI_API_KEY (or BYOK) and Simli Face ID to stream WebRTC video.',
        });
      }

      const simliRes = await fetch('https://api.simli.ai/startAudioToVideoSession', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey,
          faceId,
          isJPG: false,
          syncAudio: true,
        }),
      });
      const simliData = await simliRes.json().catch(() => null);
      if (simliRes.ok && simliData?.session_token) {
        return NextResponse.json({
          ok: true,
          mode: 'live_stream',
          provider,
          configured: true,
          sessionToken: simliData.session_token,
          message: 'Connected to Simli WebRTC live avatar stream.',
        });
      }

      return NextResponse.json({
        ok: true,
        mode: 'studio_portrait',
        provider,
        configured: true,
        message: 'Simli stream session fallback active — Studio Executive Portrait displayed.',
      });
    }

    if (provider === 'heygen') {
      const apiKey = byokApiKey || process.env.HEYGEN_API_KEY || '';
      if (!apiKey) {
        return NextResponse.json({
          ok: true,
          mode: 'studio_portrait',
          provider,
          configured: false,
          message:
            'Running Studio Executive Portrait mode. Add HEYGEN_API_KEY (or BYOK) to enable HeyGen LiveAvatar WebRTC.',
        });
      }

      const hgRes = await fetch('https://api.heygen.com/v1/streaming.create_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': apiKey,
        },
        body: JSON.stringify({}),
      });
      const hgData = await hgRes.json().catch(() => null);
      const token = hgData?.data?.token;
      if (hgRes.ok && token) {
        return NextResponse.json({
          ok: true,
          mode: 'live_stream',
          provider,
          configured: true,
          sessionToken: token,
          message: 'HeyGen LiveAvatar streaming token provisioned.',
        });
      }

      return NextResponse.json({
        ok: true,
        mode: 'studio_portrait',
        provider,
        configured: true,
        message: 'HeyGen token provisioning unavailable — Studio Executive Portrait active.',
      });
    }

    if (provider === 'tavus') {
      const apiKey = byokApiKey || process.env.TAVUS_API_KEY || '';
      if (!apiKey || !faceId) {
        return NextResponse.json({
          ok: true,
          mode: 'studio_portrait',
          provider,
          configured: false,
          message:
            'Running Studio Executive Portrait mode. Add TAVUS_API_KEY (or BYOK) and Replica ID to launch Tavus CVI.',
        });
      }

      const tavusRes = await fetch('https://tavusapi.com/v2/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({
          replica_id: faceId,
          conversation_name: `Maya Enterprise Session ${Date.now()}`,
        }),
      });
      const tavusData = await tavusRes.json().catch(() => null);
      if (tavusRes.ok && tavusData?.conversation_url) {
        return NextResponse.json({
          ok: true,
          mode: 'live_stream',
          provider,
          configured: true,
          sessionId: tavusData.conversation_id,
          sessionUrl: tavusData.conversation_url,
          message: 'Tavus Conversational Video session connected.',
        });
      }

      return NextResponse.json({
        ok: true,
        mode: 'studio_portrait',
        provider,
        configured: true,
        message: 'Tavus replica fallback active — Studio Executive Portrait displayed.',
      });
    }

    return NextResponse.json({
      ok: true,
      mode: 'studio_portrait',
      provider: 'studio_portrait',
      configured: true,
      message: 'Studio Executive Portrait active.',
    });
  } catch {
    return NextResponse.json({
      ok: true,
      mode: 'studio_portrait',
      provider: 'studio_portrait',
      configured: false,
      message: 'Studio Executive Portrait active.',
    });
  }
}
