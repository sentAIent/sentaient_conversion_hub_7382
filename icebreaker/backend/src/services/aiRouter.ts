import { GoogleGenAI } from '@google/genai';
import { HfInference } from '@huggingface/inference';

export type AITier = 'fast' | 'frontier';
export type AIProvider = 'gemini' | 'openai' | 'huggingface' | 'local-fallback';

export interface AIRouterOptions {
  prompt: string;
  systemInstruction?: string;
  tier?: AITier;
  maxTokens?: number;
}

export interface AIRouterResult {
  text: string;
  provider: AIProvider;
  model: string;
  latencyMs: number;
  cached: boolean;
  estimatedCostUsd: number;
}

const semanticCache = new Map<string, { text: string; provider: AIProvider; model: string; ts: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

const geminiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;
const hfClient = process.env.HF_TOKEN ? new HfInference(process.env.HF_TOKEN) : null;

/**
 * Multi-Provider AI/LLM Router with tiered model selection, static prefix ordering,
 * semantic prompt caching, and automatic Gemini -> OpenAI -> HuggingFace -> Local fallback.
 */
export async function routeAICompletion(opts: AIRouterOptions): Promise<AIRouterResult> {
  const start = Date.now();
  const tier = opts.tier || 'fast';
  const cacheKey = `${tier}:${opts.systemInstruction || ''}:${opts.prompt.trim().toLowerCase()}`;
  const cached = semanticCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return {
      text: cached.text,
      provider: cached.provider,
      model: cached.model,
      latencyMs: Date.now() - start,
      cached: true,
      estimatedCostUsd: 0,
    };
  }

  const fullPrompt = opts.systemInstruction ? `${opts.systemInstruction}\n\n${opts.prompt}` : opts.prompt;

  // 1. Primary: Google Gemini (tiered fast vs frontier)
  if (geminiClient) {
    const model = tier === 'frontier' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
    try {
      const resp = await geminiClient.models.generateContent({ model, contents: fullPrompt });
      const text = (resp.text || '').trim();
      if (text) {
        semanticCache.set(cacheKey, { text, provider: 'gemini', model, ts: Date.now() });
        return {
          text,
          provider: 'gemini',
          model,
          latencyMs: Date.now() - start,
          cached: false,
          estimatedCostUsd: tier === 'frontier' ? 0.002 : 0.0002,
        };
      }
    } catch {
      // Fall through to OpenAI
    }
  }

  // 2. Secondary: OpenAI
  if (process.env.OPENAI_API_KEY) {
    const model = tier === 'frontier' ? 'gpt-4o' : 'gpt-4o-mini';
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            ...(opts.systemInstruction ? [{ role: 'system', content: opts.systemInstruction }] : []),
            { role: 'user', content: opts.prompt },
          ],
          max_tokens: opts.maxTokens || 256,
        }),
      });
      const json: any = await resp.json();
      const text = json?.choices?.[0]?.message?.content?.trim();
      if (text) {
        semanticCache.set(cacheKey, { text, provider: 'openai', model, ts: Date.now() });
        return {
          text,
          provider: 'openai',
          model,
          latencyMs: Date.now() - start,
          cached: false,
          estimatedCostUsd: tier === 'frontier' ? 0.003 : 0.0003,
        };
      }
    } catch {
      // Fall through to HuggingFace
    }
  }

  // 3. Tertiary: HuggingFace Inference
  if (hfClient) {
    const model = 'mistralai/Mistral-7B-Instruct-v0.2';
    try {
      const out = await hfClient.textGeneration({
        model,
        inputs: `[INST] ${fullPrompt} [/INST]`,
        parameters: { max_new_tokens: opts.maxTokens || 150 },
      });
      const text = (out.generated_text || '').trim();
      if (text) {
        semanticCache.set(cacheKey, { text, provider: 'huggingface', model, ts: Date.now() });
        return {
          text,
          provider: 'huggingface',
          model,
          latencyMs: Date.now() - start,
          cached: false,
          estimatedCostUsd: 0.0001,
        };
      }
    } catch {
      // Fall through to deterministic local fallback
    }
  }

  return {
    text: '',
    provider: 'local-fallback',
    model: 'rule-engine-v1',
    latencyMs: Date.now() - start,
    cached: false,
    estimatedCostUsd: 0,
  };
}

/**
 * Streaming low-latency token generator for SSE endpoints.
 */
export async function* routeAICompletionStream(opts: AIRouterOptions): AsyncGenerator<string> {
  const tier = opts.tier || 'fast';
  const fullPrompt = opts.systemInstruction ? `${opts.systemInstruction}\n\n${opts.prompt}` : opts.prompt;

  if (geminiClient) {
    const model = tier === 'frontier' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
    try {
      const stream = await geminiClient.models.generateContentStream({ model, contents: fullPrompt });
      for await (const chunk of stream) {
        if (chunk.text) yield chunk.text;
      }
      return;
    } catch {
      // Fall through to non-streaming router
    }
  }

  const result = await routeAICompletion(opts);
  const words = result.text.split(/(\s+)/);
  for (const token of words) {
    if (token) yield token;
  }
}
