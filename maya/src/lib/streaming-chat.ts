import { getAiResponse } from '@/app/actions';
import type { AgentWorkflowMode, MayaUserTier, Message, ResponseStyleMode } from '@/lib/types';
import { getAppIntegrityHeaders } from './app-integrity';

export interface StreamAiParams {
  history: Message[];
  message: string;
  provider?: 'gemini' | 'openai' | 'grok' | 'groq' | 'local';
  personaId?: string;
  customSystemPrompt?: string;
  language?: string;
  userTier?: string;
  workflowMode?: string;
  responseStyle?: string;
  insights?: string[];
  userId?: string;
  onDelta?: (partialText: string, delta: string) => void;
}

/**
 * Streams AI token deltas over SSE (/api/chat/stream) for low-latency UX,
 * gracefully falling back to standard getAiResponse when offline or static-hosted.
 */
export async function streamAiResponse(params: StreamAiParams): Promise<string> {
  try {
    const integrityHeaders = await getAppIntegrityHeaders();
    const res = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...integrityHeaders,
      },
      body: JSON.stringify({
        history: params.history,
        message: params.message,
        provider: params.provider || 'gemini',
        personaId: params.personaId,
        customSystemPrompt: params.customSystemPrompt,
        language: params.language,
        userTier: params.userTier,
        workflowMode: params.workflowMode,
        responseStyle: params.responseStyle,
      }),
    });

    if (!res.ok || !res.body) {
      throw new Error(`Stream unavailable (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.delta) {
            accumulated += payload.delta;
            params.onDelta?.(accumulated, payload.delta);
          }
          if (payload.done && payload.fullText) {
            accumulated = payload.fullText;
          }
        } catch {
          // ignore malformed SSE chunk
        }
      }
    }

    if (accumulated.trim()) return accumulated;
  } catch {
    // Fallback to standard response path
  }

  const fallback = await getAiResponse(
    params.history,
    params.message,
    params.provider || 'gemini',
    undefined,
    undefined,
    undefined,
    params.insights,
    undefined,
    params.userId,
    undefined,
    params.personaId,
    params.customSystemPrompt,
    params.language,
    params.userTier as MayaUserTier | undefined,
    params.workflowMode as AgentWorkflowMode | undefined,
    params.responseStyle as ResponseStyleMode | undefined
  );
  params.onDelta?.(fallback, fallback);
  return fallback;
}
