/**
 * PII Redactor Utility
 * 
 * Intercepts text before sending to LLM APIs and redacts Personally Identifiable Information.
 */

// Luhn algorithm check to verify valid credit card numbers and avoid false positives
export const isValidLuhn = (numStr: string): boolean => {
    const clean = numStr.replace(/\D/g, '');
    if (clean.length < 13 || clean.length > 19) return false;
    let sum = 0;
    let shouldDouble = false;
    for (let i = clean.length - 1; i >= 0; i--) {
        let digit = parseInt(clean.charAt(i), 10);
        if (shouldDouble) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        sum += digit;
        shouldDouble = !shouldDouble;
    }
    return sum % 10 === 0;
};

export const PII_PATTERNS = {
    EMAIL: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    PHONE: /(?:\+\d{1,3}[- ]?)?\(?\d{3}\)?[- .]?\d{3}[- .]?\d{4}/g,
    SSN: /\b\d{3}[-]?\d{2}[-]?\d{4}\b/g,
    TAX_ID_EIN: /\b\d{2}-\d{7}\b/g,
    IP_ADDRESS: /\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b/g,
    IBAN: /\b[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}([A-Z0-9]?){0,16}\b/g,
    ROUTING_NUMBER: /\b(?:ABA|Routing|RTN)[#:\s]*(\d{9})\b/gi,
    CREDIT_CARD_CANDIDATE: /\b(?:\d{4}[- ]?){3}\d{4}\b|\b\d{4}[- ]?\d{6}[- ]?\d{5}\b/g,
    PASSPORT: /\b(?:Passport(?:\s+No\.?|\s+Number|\s+#)?[:\s]*)([A-Z0-9]{6,9})\b/gi
};

export interface PiiScanResult {
    totalEntities: number;
    isProtected: boolean;
    counts: {
        email: number;
        phone: number;
        ssnTaxId: number;
        creditCard: number;
        bankRouting: number;
        ipAddress: number;
        passport: number;
    };
    categoriesFound: string[];
}

/**
 * Scans text and reports the quantity of PII entities found
 */
export const scanPIIEntities = (text: string): PiiScanResult => {
    if (!text || !text.trim()) {
        return {
            totalEntities: 0,
            isProtected: true,
            counts: {
                email: 0,
                phone: 0,
                ssnTaxId: 0,
                creditCard: 0,
                bankRouting: 0,
                ipAddress: 0,
                passport: 0
            },
            categoriesFound: []
        };
    }

    const emailMatches = text.match(PII_PATTERNS.EMAIL) || [];
    const phoneMatches = text.match(PII_PATTERNS.PHONE) || [];
    const ssnMatches = text.match(PII_PATTERNS.SSN) || [];
    const einMatches = text.match(PII_PATTERNS.TAX_ID_EIN) || [];
    const ipMatches = text.match(PII_PATTERNS.IP_ADDRESS) || [];
    const ibanMatches = text.match(PII_PATTERNS.IBAN) || [];
    const routingMatches = text.match(PII_PATTERNS.ROUTING_NUMBER) || [];
    const passportMatches = text.match(PII_PATTERNS.PASSPORT) || [];

    // Filter credit card candidates with Luhn algorithm
    const cardCandidates = text.match(PII_PATTERNS.CREDIT_CARD_CANDIDATE) || [];
    const validCards = cardCandidates.filter(c => isValidLuhn(c));

    const counts = {
        email: emailMatches.length,
        phone: phoneMatches.length,
        ssnTaxId: ssnMatches.length + einMatches.length,
        creditCard: validCards.length,
        bankRouting: ibanMatches.length + routingMatches.length,
        ipAddress: ipMatches.length,
        passport: passportMatches.length
    };

    const categoriesFound: string[] = [];
    if (counts.email > 0) categoriesFound.push(`${counts.email} Email${counts.email > 1 ? 's' : ''}`);
    if (counts.phone > 0) categoriesFound.push(`${counts.phone} Phone${counts.phone > 1 ? 's' : ''}`);
    if (counts.ssnTaxId > 0) categoriesFound.push(`${counts.ssnTaxId} SSN/Tax ID${counts.ssnTaxId > 1 ? 's' : ''}`);
    if (counts.creditCard > 0) categoriesFound.push(`${counts.creditCard} Credit Card${counts.creditCard > 1 ? 's' : ''}`);
    if (counts.bankRouting > 0) categoriesFound.push(`${counts.bankRouting} Bank Account${counts.bankRouting > 1 ? 's' : ''}`);
    if (counts.ipAddress > 0) categoriesFound.push(`${counts.ipAddress} IP Address${counts.ipAddress > 1 ? 'es' : ''}`);
    if (counts.passport > 0) categoriesFound.push(`${counts.passport} Passport${counts.passport > 1 ? 's' : ''}`);

    const totalEntities = Object.values(counts).reduce((a, b) => a + b, 0);

    return {
        totalEntities,
        isProtected: true,
        counts,
        categoriesFound
    };
};

export const redactPII = (text: string): { redactedText: string; mapping: Record<string, string> } => {
    let redactedText = text;
    const mapping: Record<string, string> = {};
    let counter = 1;

    const replacePattern = (pattern: RegExp, placeholderPrefix: string, filterFn?: (match: string) => boolean) => {
        redactedText = redactedText.replace(pattern, (match) => {
            if (filterFn && !filterFn(match)) {
                return match;
            }
            const placeholder = `[${placeholderPrefix}_${counter++}]`;
            mapping[placeholder] = match;
            return placeholder;
        });
    };

    replacePattern(PII_PATTERNS.EMAIL, 'EMAIL');
    replacePattern(PII_PATTERNS.PHONE, 'PHONE');
    replacePattern(PII_PATTERNS.SSN, 'SSN');
    replacePattern(PII_PATTERNS.TAX_ID_EIN, 'TAX_ID');
    replacePattern(PII_PATTERNS.IBAN, 'BANK_IBAN');
    replacePattern(PII_PATTERNS.ROUTING_NUMBER, 'BANK_ROUTING');
    replacePattern(PII_PATTERNS.IP_ADDRESS, 'IP_ADDR');
    replacePattern(PII_PATTERNS.PASSPORT, 'PASSPORT');
    replacePattern(PII_PATTERNS.CREDIT_CARD_CANDIDATE, 'CARD', (match) => isValidLuhn(match));

    return { redactedText, mapping };
};

export const restorePII = (redactedText: string, mapping: Record<string, string>): string => {
    let restoredText = redactedText;
    for (const [placeholder, original] of Object.entries(mapping)) {
        // Escape brackets for Regex
        const regex = new RegExp(placeholder.replace(/\[/g, '\\[').replace(/\]/g, '\\]'), 'g');
        restoredText = restoredText.replace(regex, original);
    }
    return restoredText;
};
