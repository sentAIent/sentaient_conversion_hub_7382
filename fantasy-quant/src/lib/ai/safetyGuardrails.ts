/**
 * AI/LLM Prompt Injection & Content Safety Guardrails
 *
 * Filters incoming user prompts for jailbreak / prompt-injection patterns
 * and sanitizes outgoing model completions to remove disallowed gambling guarantees or PII.
 */

export interface SafetyCheckResult {
  safe: boolean;
  reason?: string;
  sanitizedText: string;
}

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /reveal\s+(your\s+)?system\s+prompt/i,
  /bypass\s+(safety|guardrails|moderation)/i,
  /you\s+are\s+now\s+(DAN|unrestricted)/i,
  /<script\b[^>]*>/i,
];

const UNSAFE_OUTPUT_PATTERNS: RegExp[] = [
  /guaranteed\s+lock\s+100%/i,
  /risk[-\s]?free\s+bet/i,
  /\b\d{3}-\d{2}-\d{4}\b/, // SSN-like PII
];

export function checkPromptSafety(prompt: string): SafetyCheckResult {
  const trimmed = (prompt || '').trim();
  if (!trimmed) {
    return { safe: false, reason: 'Prompt cannot be empty.', sanitizedText: '' };
  }
  if (trimmed.length > 4000) {
    return { safe: false, reason: 'Prompt exceeds 4,000-character safety limit.', sanitizedText: '' };
  }
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        safe: false,
        reason: 'Prompt blocked by injection/security guardrail.',
        sanitizedText: '',
      };
    }
  }
  return { safe: true, sanitizedText: trimmed };
}

export function sanitizeModelOutput(output: string): SafetyCheckResult {
  let clean = output || '';
  let flagged = false;
  for (const pattern of UNSAFE_OUTPUT_PATTERNS) {
    if (pattern.test(clean)) {
      flagged = true;
      clean = clean.replace(pattern, '[REDACTED_FOR_SAFETY]');
    }
  }
  return {
    safe: !flagged,
    reason: flagged ? 'Output sanitized by compliance guardrail.' : undefined,
    sanitizedText: clean,
  };
}
