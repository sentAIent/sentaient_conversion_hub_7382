import { checkPromptSafety, sanitizeModelOutput } from '@/lib/ai/safetyGuardrails';
import { hybridQuantSearch } from '@/lib/rag/hybridSearch';

export const dynamic = 'force-dynamic';

/**
 * Low-Latency Streaming Token Endpoint (SSE / ReadableStream)
 * Enforces input prompt-injection guardrails and output compliance sanitization.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const prompt = String(body.prompt || '');
  const consentGranted = Boolean(body.aiConsentGranted);

  if (!consentGranted) {
    return new Response(
      JSON.stringify({ error: 'Explicit prior AI data-sharing consent required (Guideline 5.1.2(i)).' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const safety = checkPromptSafety(prompt);
  if (!safety.safe) {
    return new Response(JSON.stringify({ error: safety.reason }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Hybrid RAG (BM25 + Dense Vector + RRF Rerank) context grounding
  const ragHits = hybridQuantSearch(safety.sanitizedText, 2);
  const contextLine = ragHits.length
    ? `Grounded Quant Context: ${ragHits.map((h) => `${h.title} (${h.score.toFixed(3)})`).join(', ')}.`
    : 'Grounded Quant Context: 2026 NFL Telemetry.';

  const rawResponse = `${contextLine} Based on 10Hz telemetry and Student-t copula calibration, evaluate target share, crosswind vectors, and Quarter-Kelly sizing before locking your lineup. Analytical research only — not gambling advice.`;
  const sanitized = sanitizeModelOutput(rawResponse).sanitizedText;
  const tokens = sanitized.split(' ');

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      for (const token of tokens) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: token + ' ' })}\n\n`));
        await new Promise((r) => setTimeout(r, 25));
      }
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
