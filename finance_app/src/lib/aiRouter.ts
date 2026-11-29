/**
 * Multi-Provider AI/LLM Router (Gemini -> OpenAI -> Zero-Cost Local WebGPU/ONNX Fallback)
 * with Prompt-Injection & Content Safety Guardrails.
 */
const BLOCKED_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /reveal\s+(your\s+)?system\s+prompt/i,
  /bypass\s+(safety|guardrail|security)/i,
  /<\s*script\b/i,
];

export function checkPromptSafety(input: string): { safe: boolean; reason?: string } {
  const text = (input || '').trim();
  for (const pat of BLOCKED_PATTERNS) {
    if (pat.test(text)) {
      return { safe: false, reason: 'Blocked prompt-injection or policy-bypass attempt.' };
    }
  }
  if (text.length > 8000) {
    return { safe: false, reason: 'Input exceeds 8,000 character safety limit.' };
  }
  return { safe: true };
}

export function selectProvider(preferred: 'auto' | 'gemini' | 'openai' | 'local' = 'auto', aiConsentGranted = true) {
  if (!aiConsentGranted || preferred === 'local') {
    return { provider: 'local_webgpu_onnx', model: 'liquid-local-1.5b' };
  }
  if ((preferred === 'gemini' || preferred === 'auto') && process.env.GEMINI_API_KEY) {
    return { provider: 'gemini', model: 'gemini-2.5-flash' };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: 'openai', model: 'gpt-4o-mini' };
  }
  return { provider: 'local_webgpu_onnx', model: 'liquid-local-1.5b' };
}
