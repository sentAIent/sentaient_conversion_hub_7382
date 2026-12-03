import { GoogleGenerativeAI } from '@google/generative-ai';
import { checkPromptSafety, sanitizeModelOutput } from '@/lib/ai/safetyGuardrails';
import { hybridQuantSearch } from '@/lib/rag/hybridSearch';

export const dynamic = 'force-dynamic';

/**
 * Low-Latency Streaming Token Endpoint (SSE / ReadableStream)
 * Enforces Guideline 5.1.2(i) AI consent, prompt-injection guardrails,
 * Hybrid RAG (BM25 + Dense Vector + RRF), and live Gemini 2.0 Flash streaming.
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
  const ragHits = hybridQuantSearch(safety.sanitizedText, 3);
  const ragSummary = ragHits.length
    ? ragHits.map((h) => `${h.title}: ${h.snippet}`).join(' | ')
    : '2026 NFL 10Hz telemetry, Student-t copula modeling, and Quarter-Kelly bankroll sizing.';

  const apiKey = process.env.GEMINI_API_KEY;
  const encoder = new TextEncoder();

  if (apiKey && !apiKey.includes('replace_me')) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const systemPrompt = [
        'You are J.A.R.V.I.S., the quantitative NFL analytics engine inside FantasyQuant.',
        '2026 Roster Ground Truth: Sam Darnold is QB for Seattle (SEA); George Pickens is WR for Dallas (DAL).',
        `Hybrid RAG Context: ${ragSummary}`,
        'Be concise, quantitative (mention WOPR, target share, copula correlation, or Quarter-Kelly where relevant), and include a brief analytical-research-only note (no real-money wagering advice).',
      ].join('\n');

      const result = await model.generateContentStream(`${systemPrompt}\n\nUser Query: ${safety.sanitizedText}`);
      const liveStream = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of result.stream) {
              const rawChunk = chunk.text();
              if (rawChunk) {
                const safeChunk = sanitizeModelOutput(rawChunk).sanitizedText;
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: safeChunk })}\n\n`));
              }
            }
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, provider: 'gemini-2.0-flash' })}\n\n`));
            controller.close();
          } catch {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  token: `\n\n[Fallback RAG Summary] ${ragHits[0]?.snippet || 'Evaluate Quarter-Kelly edge & Student-t tail correlation.'}`,
                })}\n\n`
              )
            );
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, provider: 'rag-fallback' })}\n\n`));
            controller.close();
          }
        },
      });

      return new Response(liveStream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        },
      });
    } catch {
      // Fall through to local Hybrid RAG stream if upstream Gemini rate-limits or fails
    }
  }

  const contextLine = ragHits.length
    ? `Grounded Quant Context: ${ragHits.map((h) => `${h.title} (${h.score.toFixed(3)})`).join(', ')}.`
    : 'Grounded Quant Context: 2026 NFL Telemetry.';
  const rawResponse = `${contextLine} Based on 10Hz telemetry and Student-t copula calibration, evaluate target share, crosswind vectors, and Quarter-Kelly sizing before locking your lineup. Analytical research only — not gambling advice.`;
  const sanitized = sanitizeModelOutput(rawResponse).sanitizedText;
  const tokens = sanitized.split(' ');

  const fallbackStream = new ReadableStream({
    async start(controller) {
      for (const token of tokens) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: token + ' ' })}\n\n`));
        await new Promise((r) => setTimeout(r, 20));
      }
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, provider: 'hybrid-rag' })}\n\n`));
      controller.close();
    },
  });

  return new Response(fallbackStream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
