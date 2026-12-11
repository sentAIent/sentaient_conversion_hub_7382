import { NextResponse } from 'next/server';
import { synthesizeSpeech } from '@/ai/flows/synthesize-speech-flow';

export async function POST(req: Request) {
  try {
    const { text, voiceName, voiceStylePrompt, pronunciations } = await req.json();
    const result = await synthesizeSpeech({
      text,
      voiceName: voiceName || 'Aoede',
      voiceStylePrompt,
      pronunciations,
    });
    return NextResponse.json({ audioDataUri: result.audioDataUri });
  } catch (err: any) {
    console.error('Error in /api/speech:', err);
    return NextResponse.json({ error: err.message || 'Speech synthesis failed' }, { status: 500 });
  }
}
