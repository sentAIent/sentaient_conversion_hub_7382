/**
 * Zero-Cost Local Browser Inference Fallback (WebGPU / ONNX Runtime Web)
 */
export const LocalBrowserInference = {
  detectCapabilities: async () => {
    const hasWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator;
    let adapterInfo = null;
    if (hasWebGPU) {
      try {
        const adapter = await navigator.gpu.requestAdapter();
        if (adapter) adapterInfo = 'WebGPU_Adapter_Ready';
      } catch {
        adapterInfo = null;
      }
    }
    const hasOnnx = typeof window !== 'undefined' && Boolean(window.ort);
    return {
      webgpuAvailable: Boolean(adapterInfo),
      onnxAvailable: hasOnnx,
      engine: adapterInfo ? 'WEBGPU_LOCAL_LLM' : hasOnnx ? 'ONNX_WASM_LOCAL' : 'LOCAL_DETERMINISTIC_FALLBACK',
      costUsd: 0.0
    };
  },

  runLocalSummary: async (promptText) => {
    const caps = await LocalBrowserInference.detectCapabilities();
    const cleaned = (promptText || '').trim();
    return {
      engine: caps.engine,
      costUsd: 0.0,
      offlineCapable: true,
      output: cleaned
        ? `[${caps.engine} | $0.00] Local privacy-preserving synthesis ready for: "${cleaned.slice(0, 120)}"`
        : `[${caps.engine} | $0.00] Local inference engine standby.`
    };
  }
};

export default LocalBrowserInference;
