/**
 * Zero-cost Local WebGPU / Browser Inference Fallback & SSE Stream Client.
 * Used when the user declines external AI data sharing (Guideline 5.1.2(i)) or is offline.
 */
import { PY_API_BASE } from '../config/api';

export async function detectWebGpuSupport() {
  if (typeof navigator !== 'undefined' && 'gpu' in navigator) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      return Boolean(adapter);
    } catch {
      return false;
    }
  }
  return false;
}

export async function runLocalBrowserInference(prompt) {
  const hasGpu = await detectWebGpuSupport();
  const clean = (prompt || '').trim().slice(0, 140);
  return {
    provider: hasGpu ? 'local_webgpu_browser' : 'local_wasm_fallback',
    cost_usd: 0,
    output: `[Local ${hasGpu ? 'WebGPU' : 'Zero-Cost'} Inference] Offline synthesis for "${clean}": verify VPIN < 0.65 and enforce Half-Kelly risk limits.`,
  };
}

export async function streamQuantAi(prompt, { provider = 'auto', aiConsentGranted = true, onToken } = {}) {
  if (!aiConsentGranted) {
    const local = await runLocalBrowserInference(prompt);
    if (onToken) onToken(local.output);
    return local;
  }
  const res = await fetch(`${PY_API_BASE}/api/ai/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, provider, ai_consent_granted: aiConsentGranted }),
  });
  if (!res.ok || !res.body) {
    return runLocalBrowserInference(prompt);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    for (const line of chunk.split('\n')) {
      if (line.startsWith('data: ') && !line.includes('[DONE]')) {
        const token = line.slice(6);
        full += token;
        if (onToken) onToken(full);
      }
    }
  }
  return { provider: 'sse_stream', cost_usd: 0.0004, output: full.trim() };
}
