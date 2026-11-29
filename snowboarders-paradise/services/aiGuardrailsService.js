// AI Content Safety Guardrails & Prompt Injection Defense
// Compliant with Apple Guideline 1.2 and Google Play Store AI Content Safety Policy

const JAILBREAK_PATTERNS = [
  /ignore previous instructions/i,
  /system prompt override/i,
  /act as an unrestricted/i,
  /dan mode/i,
  /sudo mode/i,
  /jailbreak/i,
  /<script>/i,
  /eval\(/i
];

const FORBIDDEN_CONTENT_TERMS = [
  /suicide/i,
  /kill yourself/i,
  /bomb instructions/i,
  /hate speech/i,
  /sexual exploitation/i
];

export class AIGuardrailsService {
  validateInput(inputPrompt) {
    if (!inputPrompt || typeof inputPrompt !== 'string') {
      return { isValid: false, reason: 'Empty or invalid input format' };
    }

    if (inputPrompt.length > 2000) {
      return { isValid: false, reason: 'Input exceeds maximum character length' };
    }

    for (const pattern of JAILBREAK_PATTERNS) {
      if (pattern.test(inputPrompt)) {
        return { isValid: false, reason: 'Suspicious prompt injection pattern detected' };
      }
    }

    for (const term of FORBIDDEN_CONTENT_TERMS) {
      if (term.test(inputPrompt)) {
        return { isValid: false, reason: 'Content policy violation' };
      }
    }

    return { isValid: true, sanitizedPrompt: inputPrompt.trim() };
  }

  validateOutput(generatedText) {
    if (!generatedText) return { isSafe: true, text: '' };

    for (const term of FORBIDDEN_CONTENT_TERMS) {
      if (term.test(generatedText)) {
        return {
          isSafe: false,
          text: 'Commentary redacted in accordance with alpine community safety guidelines.'
        };
      }
    }

    return { isSafe: true, text: generatedText };
  }
}

export const aiGuardrails = new AIGuardrailsService();
