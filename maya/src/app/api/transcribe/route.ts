import { NextResponse } from 'next/server';
import { transcribeAudio } from '@/ai/flows/transcribe-audio-flow';

export async function POST(req: Request) {
  try {
    const { audioDataUri } = await req.json();
    const result = await transcribeAudio({ audioDataUri });
    return NextResponse.json({ transcription: result.transcription });
  } catch (err: any) {
    console.error('Error in /api/transcribe:', err);
    return NextResponse.json({ error: err.message || 'Transcription failed' }, { status: 500 });
  }
}
