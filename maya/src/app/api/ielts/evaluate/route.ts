import { NextResponse } from 'next/server';
import {
  gradeIeltsSpeakingTurn,
  gradeIeltsWritingTask,
} from '@/lib/ielts-engine';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const mode = String(body.mode || 'speaking');

    if (mode === 'writing') {
      const result = gradeIeltsWritingTask({
        taskType: body.taskType === 'task1' ? 'task1' : 'task2',
        essay: String(body.essay || ''),
      });
      return NextResponse.json({ mode, result });
    }

    const part = body.part === 2 ? 2 : body.part === 3 ? 3 : 1;
    const result = gradeIeltsSpeakingTurn({
      part,
      transcript: String(body.transcript || ''),
      durationSeconds: typeof body.durationSeconds === 'number' ? body.durationSeconds : undefined,
      finalConsonantDetected:
        typeof body.finalConsonantDetected === 'boolean'
          ? body.finalConsonantDetected
          : undefined,
    });
    return NextResponse.json({ mode: 'speaking', result });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'IELTS evaluation failed' },
      { status: 500 }
    );
  }
}
