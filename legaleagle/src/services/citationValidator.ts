/**
 * Statutory Citation Validator & Legal Codex
 * Deterministic statutory verification engine to prevent LLM hallucination of statutes,
 * regulations, and legal precedents.
 */

export interface VerifiedStatute {
    citation: string;
    normalizedId: string;
    title: string;
    jurisdiction: 'US-Federal' | 'California' | 'Delaware' | 'New York' | 'European Union' | 'UCC';
    summary: string;
    keyRequirements: string[];
    riskImpact: 'HIGH' | 'MEDIUM' | 'INFO';
    verified: boolean;
}

export interface CitationValidationResult {
    rawCitation: string;
    isRecognized: boolean;
    statute?: VerifiedStatute;
    verificationStatus: 'VERIFIED' | 'UNVERIFIED_POSSIBLE_HALLUCINATION' | 'INFORMATIONAL';
    explanation: string;
}

export interface CitationValidationSummary {
    totalDetected: number;
    verifiedCount: number;
    unverifiedCount: number;
    results: CitationValidationResult[];
}

/**
 * Codified Statutory Knowledge Base
 */
export const STATUTORY_CODEX: Record<string, VerifiedStatute> = {
    'CAL_BPC_16600': {
        citation: 'Cal. Bus. & Prof. Code § 16600',
        normalizedId: 'CAL_BPC_16600',
        title: 'California Prohibition of Restraints on Trade / Non-Compete Invalidation',
        jurisdiction: 'California',
        summary: 'Declares every contract restraining anyone from engaging in a lawful profession, trade, or business void, with minimal exceptions (sale of business). Reinforced by SB 699 and AB 1076 making out-of-state non-competes void and actionable.',
        keyRequirements: [
            'Non-compete clauses against employees are void per se.',
            'Employer cannot enforce out-of-state restrictive covenants against CA residents.',
            'Requires mandatory written notice to employees subject to unlawful covenants.'
        ],
        riskImpact: 'HIGH',
        verified: true
    },
    'FTC_16_CFR_910': {
        citation: '16 C.F.R. Part 910',
        normalizedId: 'FTC_16_CFR_910',
        title: 'FTC Non-Compete Clause Rule',
        jurisdiction: 'US-Federal',
        summary: 'Federal Trade Commission rule designating non-compete clauses with workers as an unfair method of competition under Section 5 of the FTC Act. (Subject to judicial stay/injunction; enforceability varies by court jurisdiction).',
        keyRequirements: [
            'Deems worker non-competes unfair competition.',
            'Requires clear notification to workers that existing non-competes are void (if upheld).',
            'Carves out bona fide sale of business entities.'
        ],
        riskImpact: 'HIGH',
        verified: true
    },
    'GDPR_ART_44': {
        citation: 'GDPR Art. 44-49',
        normalizedId: 'GDPR_ART_44',
        title: 'EU General Data Protection Regulation - Cross-Border Data Transfers',
        jurisdiction: 'European Union',
        summary: 'Governs transfers of personal data to third countries or international organizations, mandating adequacy decisions, Standard Contractual Clauses (SCCs), or Binding Corporate Rules (BCRs).',
        keyRequirements: [
            'Requires valid transfer mechanism (e.g. EU-US Data Privacy Framework or EU SCCs).',
            'Mandates Transfer Impact Assessment (TIA) under Schrems II.',
            'Demands supplementary technical safeguards if foreign surveillance risks exist.'
        ],
        riskImpact: 'HIGH',
        verified: true
    },
    'GDPR_ART_28': {
        citation: 'GDPR Art. 28',
        normalizedId: 'GDPR_ART_28',
        title: 'GDPR Data Processing Agreement (DPA) Mandate',
        jurisdiction: 'European Union',
        summary: 'Requires a binding data processing agreement between controller and processor defining duration, purpose, categories of data, and audit rights.',
        keyRequirements: [
            'Sub-processor authorization requirements.',
            'Immediate notification of data breaches.',
            'Right to audit and deletion of data upon contract termination.'
        ],
        riskImpact: 'HIGH',
        verified: true
    },
    'UCC_2_302': {
        citation: 'U.C.C. § 2-302',
        normalizedId: 'UCC_2_302',
        title: 'Uniform Commercial Code - Unconscionable Contract or Clause',
        jurisdiction: 'UCC',
        summary: 'Authorizes courts to refuse enforcement of a contract or clause found to be unconscionable at the time it was made, or limit its application to avoid an unconscionable result.',
        keyRequirements: [
            'Procedural unconscionability (unequal bargaining power, surprise).',
            'Substantive unconscionability (overly harsh, one-sided terms).'
        ],
        riskImpact: 'MEDIUM',
        verified: true
    },
    'UCC_2_207': {
        citation: 'U.C.C. § 2-207',
        normalizedId: 'UCC_2_207',
        title: 'Uniform Commercial Code - Additional Terms in Acceptance ("Battle of the Forms")',
        jurisdiction: 'UCC',
        summary: 'Governs contract formation where offer and acceptance exchange differing standard terms, resolving conflicting merchant provisions.',
        keyRequirements: [
            'Definite and seasonable expression of acceptance operates as acceptance even with additional terms.',
            'Between merchants, additional terms become part of contract unless expressly limited or materially alter deal.'
        ],
        riskImpact: 'MEDIUM',
        verified: true
    },
    'DTSA_18_USC_1836': {
        citation: '18 U.S.C. § 1836',
        normalizedId: 'DTSA_18_USC_1836',
        title: 'Defend Trade Secrets Act (DTSA)',
        jurisdiction: 'US-Federal',
        summary: 'Federal cause of action for trade secret misappropriation related to products or services used in interstate or foreign commerce, including civil seizure remedies.',
        keyRequirements: [
            'Requires reasonable measures taken by owner to protect trade secret secrecy.',
            'Provides exemplary damages and attorneys fees for willful and malicious misappropriation.'
        ],
        riskImpact: 'HIGH',
        verified: true
    },
    'DTSA_18_USC_1833B': {
        citation: '18 U.S.C. § 1833(b)',
        normalizedId: 'DTSA_18_USC_1833B',
        title: 'DTSA Whistleblower Immunity Notice Requirement',
        jurisdiction: 'US-Federal',
        summary: 'Mandates that any employer agreement with employees, contractors, or consultants concerning confidentiality must include notice of immunity for disclosing trade secrets in confidence to government officials.',
        keyRequirements: [
            'Failure to include notice forfeits exemplary damages and attorney fees in DTSA lawsuits.',
            'Must provide direct notice or reference to an accessible whistleblower policy.'
        ],
        riskImpact: 'HIGH',
        verified: true
    },
    'DGCL_145': {
        citation: '8 Del. C. § 145',
        normalizedId: 'DGCL_145',
        title: 'Delaware General Corporation Law - Indemnification of Officers & Directors',
        jurisdiction: 'Delaware',
        summary: 'Governs indemnification and advancement of expenses for directors, officers, employees, and agents in third-party or derivative actions.',
        keyRequirements: [
            'Requires good faith and reasonable belief conduct was not opposed to corporation interests.',
            'Mandatory indemnification to the extent individual is successful on merits.',
            'Advancement of defense expenses permitted upon undertaking.'
        ],
        riskImpact: 'MEDIUM',
        verified: true
    },
    'NY_GOL_5_903': {
        citation: 'N.Y. Gen. Oblig. Law § 5-903',
        normalizedId: 'NY_GOL_5_903',
        title: 'New York Automatic Renewal Law (Evergreen Clauses)',
        jurisdiction: 'New York',
        summary: 'Requires written notice to the buyer/lessee between 15 and 30 days prior to the expiration of a contract calling for automatic renewal for a period longer than one month.',
        keyRequirements: [
            'Evergreen renewal clause unenforceable without timely statutory advance notice.',
            'Applies to service, maintenance, or repair contracts.'
        ],
        riskImpact: 'MEDIUM',
        verified: true
    },
    'CCPA_1798': {
        citation: 'Cal. Civ. Code § 1798.100 et seq.',
        normalizedId: 'CCPA_1798',
        title: 'California Consumer Privacy Act (CCPA / CPRA)',
        jurisdiction: 'California',
        summary: 'Provides California consumers statutory rights regarding collection, use, sale, and sharing of personal data, imposing strict requirements on service provider contracts.',
        keyRequirements: [
            'Service provider contracts must prohibit retaining, using, or disclosing data outside direct business purpose.',
            'Certifications of compliance required in vendor agreements.'
        ],
        riskImpact: 'HIGH',
        verified: true
    },
    'COPYRIGHT_101': {
        citation: '17 U.S.C. § 101 & 201(b)',
        normalizedId: 'COPYRIGHT_101',
        title: 'US Copyright Act - Work Made for Hire Doctrine',
        jurisdiction: 'US-Federal',
        summary: 'Defines works made for hire: employee work within scope of employment, or specifically ordered/commissioned works under express written agreement in 9 enumerated statutory categories.',
        keyRequirements: [
            'For independent contractors, a contract must expressly state work is a work made for hire AND fit 9 statutory categories.',
            'Otherwise requires explicit present assignment ("hereby assigns") to convey IP ownership.'
        ],
        riskImpact: 'HIGH',
        verified: true
    }
};

/**
 * Citation pattern matching rules
 */
const CITATION_RULES: { pattern: RegExp; id: string }[] = [
    { pattern: /(?:Cal\.?\s*Bus\.?\s*(?:&|and)\s*Prof\.?\s*Code|\bBPC\b|\bBus\.?\s*&\s*Prof\.?\s*Code)\s*§?\s*16600/i, id: 'CAL_BPC_16600' },
    { pattern: /16\s*C\.?F\.?R\.?\s*(?:Part\s*)?910|FTC.*non-?compete.*rule/i, id: 'FTC_16_CFR_910' },
    { pattern: /GDPR.*Art(?:icle)?\.?\s*(?:44|45|46|47|48|49)|(?:cross-?border|international)\s*data\s*transfers?.*(?:GDPR|SCCs?)/i, id: 'GDPR_ART_44' },
    { pattern: /GDPR.*Art(?:icle)?\.?\s*28|data\s*processing\s*agreement.*Art(?:icle)?\.?\s*28/i, id: 'GDPR_ART_28' },
    { pattern: /(?:U\.?C\.?C\.?|Uniform\s*Commercial\s*Code)\s*§?\s*2-302|unconscionab(?:le|ility)/i, id: 'UCC_2_302' },
    { pattern: /(?:U\.?C\.?C\.?|Uniform\s*Commercial\s*Code)\s*§?\s*2-207|battle\s*of\s*the\s*forms/i, id: 'UCC_2_207' },
    { pattern: /18\s*U\.?S\.?C\.?\s*§?\s*1836|Defend\s*Trade\s*Secrets\s*Act|DTSA/i, id: 'DTSA_18_USC_1836' },
    { pattern: /18\s*U\.?S\.?C\.?\s*§?\s*1833\s*\(\s*b\s*\)|whistleblower\s*immunity.*DTSA/i, id: 'DTSA_18_USC_1833B' },
    { pattern: /8\s*Del\.?\s*C\.?\s*§?\s*145|DGCL\s*§?\s*145|Delaware.*indemnif/i, id: 'DGCL_145' },
    { pattern: /N\.?Y\.?\s*Gen\.?\s*Oblig\.?\s*Law\s*§?\s*5-903|GOL\s*§?\s*5-903|New\s*York.*automatic\s*renewal/i, id: 'NY_GOL_5_903' },
    { pattern: /Cal\.?\s*Civ\.?\s*Code\s*§?\s*1798|CCPA|CPRA/i, id: 'CCPA_1798' },
    { pattern: /17\s*U\.?S\.?C\.?\s*§?\s*(?:101|201)|work\s*(?:made\s*)?for\s*hire/i, id: 'COPYRIGHT_101' },
];

/**
 * Validates whether a given citation is codified and verified in the statutory database.
 */
export function validateCitation(rawCitation: string): CitationValidationResult {
    const trimmed = rawCitation.trim();

    for (const rule of CITATION_RULES) {
        if (rule.pattern.test(trimmed)) {
            const statute = STATUTORY_CODEX[rule.id];
            return {
                rawCitation: trimmed,
                isRecognized: true,
                statute,
                verificationStatus: 'VERIFIED',
                explanation: `Verified statutory reference: ${statute.citation} (${statute.title}). Deterministically codified.`
            };
        }
    }

    // Check for suspicious citations that look like statutes but are unrecognized
    const isStatutoryFormat = /\b(?:\d+\s+[A-Z]\.?\s*[A-Z]\.?\s*§|\b(?:Code|Stat\.|Rev\.|CFR|USC|Art(?:icle)?)\s*§?\s*\d+)/i.test(trimmed);

    if (isStatutoryFormat) {
        return {
            rawCitation: trimmed,
            isRecognized: false,
            verificationStatus: 'UNVERIFIED_POSSIBLE_HALLUCINATION',
            explanation: `Citation matches statutory pattern but is NOT verified in the codified database. Potential AI hallucination or obscure local jurisdiction.`
        };
    }

    return {
        rawCitation: trimmed,
        isRecognized: false,
        verificationStatus: 'INFORMATIONAL',
        explanation: 'Generic legal reference or doctrine not matched to codified statutory index.'
    };
}

/**
 * Extracts statutory and regulatory citations from arbitrary legal text or LLM analysis
 * and validates each one.
 */
export function extractAndValidateCitations(text: string): CitationValidationSummary {
    if (!text || typeof text !== 'string') {
        return { totalDetected: 0, verifiedCount: 0, unverifiedCount: 0, results: [] };
    }

    const matchedIds = new Set<string>();
    const results: CitationValidationResult[] = [];

    // Check for known codified citations
    for (const rule of CITATION_RULES) {
        if (rule.pattern.test(text) && !matchedIds.has(rule.id)) {
            matchedIds.add(rule.id);
            const statute = STATUTORY_CODEX[rule.id];
            results.push({
                rawCitation: statute.citation,
                isRecognized: true,
                statute,
                verificationStatus: 'VERIFIED',
                explanation: `Verified reference: ${statute.title} [${statute.jurisdiction}]`
            });
        }
    }

    // Also look for generic section citations that might not be in our codified list
    const genericCitationRegex = /(?:§+\s*\d+[\w.-]*|\b\d+\s+U\.S\.C\.\s*§?\s*\d+|\b\d+\s+C\.F\.R\.\s*§?\s*\d+)/g;
    const genericMatches = text.match(genericCitationRegex) || [];

    for (const match of genericMatches) {
        const alreadyCovered = results.some(r => r.rawCitation.includes(match) || (r.statute && r.statute.citation.includes(match)));
        if (!alreadyCovered && results.length < 15) {
            const check = validateCitation(match);
            results.push(check);
        }
    }

    const verifiedCount = results.filter(r => r.verificationStatus === 'VERIFIED').length;
    const unverifiedCount = results.filter(r => r.verificationStatus === 'UNVERIFIED_POSSIBLE_HALLUCINATION').length;

    return {
        totalDetected: results.length,
        verifiedCount,
        unverifiedCount,
        results
    };
}
