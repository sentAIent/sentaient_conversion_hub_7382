import { NextResponse } from 'next/server';
import {
  clearDmRoom,
  getLocalizedDmRoom,
  postDmMessage,
} from '@/lib/dm-room-store';
import { redactPII } from '@/lib/pii-redaction';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const roomId = searchParams.get('roomId') || 'global-bilingual-room';
  const viewerLang = searchParams.get('viewerLang') || 'en';
  const register = (searchParams.get('register') || 'casual') as
    | 'casual'
    | 'formal'
    | 'business';

  const messages = await getLocalizedDmRoom(roomId, viewerLang, register);
  return NextResponse.json({ roomId, viewerLang, count: messages.length, messages });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const text = redactPII(String(body.text || '').trim());
    if (!text) {
      return NextResponse.json({ error: 'Message text is required' }, { status: 400 });
    }

    const localized = await postDmMessage({
      roomId: body.roomId ? String(body.roomId) : 'global-bilingual-room',
      senderId: String(body.senderId || 'user-a'),
      senderName: String(body.senderName || 'Participant'),
      senderLang: body.senderLang ? String(body.senderLang) : 'auto',
      recipientLang: String(body.recipientLang || 'en'),
      text,
      register: body.register || 'casual',
    });

    return NextResponse.json({ message: localized }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to send direct message' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const roomId = searchParams.get('roomId') || 'global-bilingual-room';
  clearDmRoom(roomId);
  return NextResponse.json({ cleared: true, roomId });
}
