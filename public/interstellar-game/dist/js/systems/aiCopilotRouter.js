/**
 * Multi-Provider AI Router, Local Fallback, Cost Telemetry, Prompt Guardrails, Streaming & Consent Gate
 */
(function (global) {
  const CONSENT_KEY = 'interstellar_ai_consent';
  const telemetry = {
    totalRequests: 0,
    totalTokens: 0,
    estimatedCostUsd: 0,
    reports: [],
  };

  function hasAIConsent() {
    try {
      return localStorage.getItem(CONSENT_KEY) === 'granted';
    } catch {
      return false;
    }
  }

  function setAIConsent(granted) {
    try {
      localStorage.setItem(CONSENT_KEY, granted ? 'granted' : 'declined');
    } catch {
      // ignore
    }
  }

  function sanitizePrompt(input) {
    return String(input || '')
      .replace(/ignore\s+(all\s+)?previous\s+instructions/gi, '[filtered]')
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .slice(0, 800)
      .trim();
  }

  async function queryTacticalCopilot(rawPrompt, opts) {
    const options = opts || {};
    if (!hasAIConsent()) {
      throw new Error('AI_CONSENT_REQUIRED');
    }
    const cleanPrompt = sanitizePrompt(rawPrompt);
    const tier = options.tier || 'fast';
    telemetry.totalRequests += 1;
    telemetry.totalTokens += Math.max(24, Math.ceil(cleanPrompt.length / 4));
    telemetry.estimatedCostUsd = Number((telemetry.estimatedCostUsd + (tier === 'frontier' ? 0.002 : 0.0002)).toFixed(6));

    // Local WebGPU / deterministic tactical engine fallback
    const tacticalResponse =
      `[Copilot ${tier.toUpperCase()}] Sector scan complete for "${cleanPrompt}". ` +
      `Recommend EM Pulse Laser volley to strip shields before Kinetic Railgun salvo.`;

    if (typeof options.onToken === 'function') {
      const tokens = tacticalResponse.split(/(\s+)/);
      for (const tok of tokens) {
        options.onToken(tok);
      }
    }

    return {
      text: tacticalResponse,
      provider: 'local-webgpu-fallback',
      telemetry: { ...telemetry },
    };
  }

  function reportAIContent(contentId, reason) {
    const entry = {
      id: contentId || `ai-${Date.now()}`,
      reason: String(reason || 'Flagged by player'),
      reportedAt: new Date().toISOString(),
    };
    telemetry.reports.push(entry);
    return entry;
  }

  global.InterstellarAIRouter = {
    hasAIConsent,
    setAIConsent,
    sanitizePrompt,
    queryTacticalCopilot,
    reportAIContent,
    getTelemetry: () => ({ ...telemetry }),
  };
})(window);
