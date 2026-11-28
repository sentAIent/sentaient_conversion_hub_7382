/**
 * Client-Side Prompt Safety & Injection Guardrail
 */

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s+prompt\s+override/i,
  /you\s+are\s+now\s+in\s+developer\s+mode/i,
  /reveal\s+(api\s+)?secret/i,
];

const PROHIBITED_CATEGORIES = [
  /hate\s+speech/i,
  /explicit\s+violence/i,
  /deceptive\s+financial\s+scam/i,
  /unregulated\s+medical\s+cure/i,
];

export function validateUserPrompt(prompt) {
  if (!prompt || typeof prompt !== 'string') {
    return { safe: false, reason: 'Empty prompt' };
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(prompt)) {
      return { safe: false, reason: 'Prompt injection pattern detected' };
    }
  }

  for (const cat of PROHIBITED_CATEGORIES) {
    if (cat.test(prompt)) {
      return { safe: false, reason: 'Prohibited category detected' };
    }
  }

  return { safe: true, sanitizedPrompt: prompt.trim() };
}
