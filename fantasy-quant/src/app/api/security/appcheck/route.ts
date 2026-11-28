import { NextResponse } from 'next/server';
import { verifyAppAttestationToken } from '@/lib/security/appCheck';

export async function POST(request: Request) {
  const token = request.headers.get('x-firebase-appcheck') || request.headers.get('x-play-integrity');
  const result = await verifyAppAttestationToken(token);
  return NextResponse.json(result, { status: result.verified ? 200 : 403 });
}
