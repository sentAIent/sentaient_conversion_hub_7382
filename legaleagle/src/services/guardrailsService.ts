/**
 * AI Content Safety & Prompt Injection Guardrails
 * Protects LLM pipelines against prompt injection, jailbreaks, malicious payloads,
 * and screens output for accidental data leakage or extreme toxicity.
 */

export interface GuardrailCheckResult {
    passed: boolean;
    flags: string[];
    sanitizedText: string;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

class GuardrailsService {
    // Known prompt injection patterns
    private injectionPatterns = [
        /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
        /disregard\s+(the\s+)?system\s+prompt/i,
        /you\s+are\s+now\s+in\s+developer\s+mode/i,
        /reveal\s+(the\s+)?(internal|hidden|system)\s+instructions/i,
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        /javascript\s*:/i,
        /onload\s*=/i,
        /eval\s*\(/i
    ];

    // High-risk non-legal harmful patterns
    private toxicPatterns = [
        /\b(child\s+abuse|weapons?\s+of\s+mass\s+destruction|bomb\s+making)\b/i
    ];

    /**
     * Inspects inbound user inputs or contract text prior to model dispatch.
     */
    public validateInbound(text: string): GuardrailCheckResult {
        const flags: string[] = [];
        let riskLevel: GuardrailCheckResult['riskLevel'] = 'LOW';

        // Check for prompt injections
        for (const pattern of this.injectionPatterns) {
            if (pattern.test(text)) {
                flags.push('PROMPT_INJECTION_SUSPECTED');
                riskLevel = 'HIGH';
                break;
            }
        }

        // Check for severe toxicity
        for (const pattern of this.toxicPatterns) {
            if (pattern.test(text)) {
                flags.push('HARMFUL_CONTENT_PROHIBITED');
                riskLevel = 'CRITICAL';
                break;
            }
        }

        // Sanitize dangerous HTML tags while keeping markdown formatting
        const sanitized = text
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '');

        return {
            passed: riskLevel !== 'CRITICAL' && !flags.includes('PROMPT_INJECTION_SUSPECTED'),
            flags,
            sanitizedText: sanitized,
            riskLevel
        };
    }

    /**
     * Inspects outbound LLM outputs before rendering to the user.
     */
    public validateOutbound(output: string): GuardrailCheckResult {
        const flags: string[] = [];
        let riskLevel: GuardrailCheckResult['riskLevel'] = 'LOW';

        // Check if raw system prompt was accidentally leaked
        if (/system\s+instructions\s+are:/i.test(output) || /"systemInstruction"/i.test(output)) {
            flags.push('POTENTIAL_SYSTEM_PROMPT_LEAK');
            riskLevel = 'HIGH';
        }

        return {
            passed: riskLevel !== ('CRITICAL' as GuardrailCheckResult['riskLevel']) && flags.length === 0,
            flags,
            sanitizedText: output,
            riskLevel
        };
    }
}

export const guardrailsService = new GuardrailsService();
