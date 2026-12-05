import { NextResponse } from 'next/server';
import {
  clearMemories,
  deleteMemory,
  loadMemories,
  recallRelevantMemories,
  saveMemory,
} from '@/lib/companion-memory';
import { redactPII } from '@/lib/pii-redaction';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId') || 'local-demo-user';
  const query = searchParams.get('query') || '';

  const memories = query
    ? recallRelevantMemories(query, userId, 10)
    : loadMemories(userId);

  return NextResponse.json({ userId, count: memories.length, memories });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = String(body.userId || 'local-demo-user');
    const content = redactPII(String(body.content || '').trim());
    if (!content) {
      return NextResponse.json({ error: 'Memory content is required' }, { status: 400 });
    }

    const item = saveMemory({
      userId,
      category: body.category || 'fact',
      content,
      importance: Number(body.importance || 3),
      tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
    });

    return NextResponse.json({ memory: item }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to save memory' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId') || 'local-demo-user';
  const memoryId = searchParams.get('id');

  if (memoryId) {
    const removed = deleteMemory(memoryId, userId);
    return NextResponse.json({ deleted: removed, memoryId });
  }

  clearMemories(userId);
  return NextResponse.json({ cleared: true, userId });
}
