import { NextRequest } from 'next/server';
import { generateAiResponse } from '@/ai/flows/generate-ai-messages';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const history = Array.isArray(body.history)
      ? body.history.map((m: { role?: string; content?: string }) => ({
          role: m.role === 'assistant' || m.role === 'model' ? ('model' as const) : ('user' as const),
          parts: [{ text: String(m.content || '') }],
        }))
      : [];

    const result = await generateAiResponse({
      conversationHistory: history,
      userMessage: String(body.message || ''),
      modelId: String(body.provider || 'gemini'),
      personaId: body.personaId,
      customSystemPrompt: body.customSystemPrompt,
      language: body.language,
      workflowMode: body.workflowMode,
      responseStyle: body.responseStyle,
    });

    const fullText = result?.aiResponse || '';
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const words = fullText.split(/(\s+)/);
        for (let i = 0; i < words.length; i += 3) {
          const chunk = words.slice(i, i + 3).join('');
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ delta: chunk })}\n\n`)
          );
          await new Promise((r) => setTimeout(r, 12));
        }
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ done: true, fullText })}\n\n`)
        );
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error)?.message || 'Streaming failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
