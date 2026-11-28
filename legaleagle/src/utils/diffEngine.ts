/**
 * Contract Diff & Counterparty Trick Detector Engine
 * Fast Myers/LCS token-based diffing with heuristic detection of stealth legal modifications.
 */

export type DiffChangeType = 'insert' | 'delete' | 'equal';

export interface DiffToken {
    type: DiffChangeType;
    value: string;
}

export interface SneakyChangeAlert {
    id: string;
    category: 'LIABILITY' | 'INDEMNITY' | 'TERMINATION' | 'PAYMENT' | 'RESTRICTIVE_COVENANT' | 'JURISDICTION' | 'GENERAL';
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
    title: string;
    explanation: string;
    originalSnippet?: string;
    revisedSnippet?: string;
}

export interface DiffResult {
    tokens: DiffToken[];
    addedCount: number;
    deletedCount: number;
    unchangedCount: number;
    trickAlerts: SneakyChangeAlert[];
    similarityScore: number;
}

/**
 * Tokenize text into words, whitespace, and punctuation for granular legal comparison.
 */
function tokenize(text: string): string[] {
    if (!text) return [];
    // Match words, numbers, or individual punctuation/newlines/whitespace
    const tokens = text.match(/\w+|[^\w\s]|\s+/g) || [];
    return tokens;
}

/**
 * Computes Longest Common Subsequence (LCS) table for tokens.
 */
function computeLCS(tokensA: string[], tokensB: string[]): number[][] {
    const m = tokensA.length;
    const n = tokensB.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

    for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
            if (tokensA[i] === tokensB[j]) {
                dp[i + 1][j + 1] = dp[i][j] + 1;
            } else {
                dp[i + 1][j + 1] = Math.max(dp[i + 1][j], dp[i][j + 1]);
            }
        }
    }

    return dp;
}

/**
 * Backtracks the LCS table to build unified diff tokens.
 */
function backtrackLCS(dp: number[][], tokensA: string[], tokensB: string[]): DiffToken[] {
    let i = tokensA.length;
    let j = tokensB.length;
    const rawTokens: DiffToken[] = [];

    while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && tokensA[i - 1] === tokensB[j - 1]) {
            rawTokens.push({ type: 'equal', value: tokensA[i - 1] });
            i--;
            j--;
        } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
            rawTokens.push({ type: 'insert', value: tokensB[j - 1] });
            j--;
        } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
            rawTokens.push({ type: 'delete', value: tokensA[i - 1] });
            i--;
        }
    }

    return rawTokens.reverse();
}

/**
 * Sneak Detection Heuristics: Scans additions and deletions for typical counterparty traps.
 */
function detectSneakyTricks(tokens: DiffToken[]): SneakyChangeAlert[] {
    const alerts: SneakyChangeAlert[] = [];
    const addedText = tokens.filter(t => t.type === 'insert').map(t => t.value).join('');
    const deletedText = tokens.filter(t => t.type === 'delete').map(t => t.value).join('');

    // 1. Shift from Mutual to Unilateral
    if (/\bmutual(?:ly)?\b/i.test(deletedText) && /\b(?:solely|exclusively|unilateral(?:ly)?)\b/i.test(addedText)) {
        alerts.push({
            id: 'unilateral-shift',
            category: 'GENERAL',
            severity: 'CRITICAL',
            title: 'Mutual Obligation Stripped to Unilateral',
            explanation: 'The counterparty quietly removed mutuality and made the covenant binding solely on your side.'
        });
    }

    // 2. Limitation of Liability Gutted or Capped
    if (/(?:aggregate liability|limitation of liability|maximum liability)/i.test(deletedText) || /(?:aggregate liability|limitation of liability|maximum liability)/i.test(addedText)) {
        if (/\b(?:exceed|cap|aggregate)\b/i.test(addedText) && /\b(?:fee|paid|\$|\d+)\b/i.test(addedText)) {
            alerts.push({
                id: 'liability-altered',
                category: 'LIABILITY',
                severity: 'CRITICAL',
                title: 'Liability Cap Altered / Restricted',
                explanation: 'Modifications detected in the Limitation of Liability section. Ensure their liability cap was not quietly lowered.'
            });
        }
    }

    // 3. Indemnification One-Sided Expansion
    if (/(?:indemnif|hold harmless|defend)/i.test(addedText)) {
        alerts.push({
            id: 'indemnity-added',
            category: 'INDEMNITY',
            severity: 'HIGH',
            title: 'New Indemnification Obligations Inserted',
            explanation: 'New indemnification language has been added into the revised draft. Review defense obligations and scope.'
        });
    }

    // 4. Termination Notice Period Shortened
    const noticeMatchDel = deletedText.match(/(\d+)\s*(?:days?|calendar days?)\s*(?:written)?\s*notice/i);
    const noticeMatchAdd = addedText.match(/(\d+)\s*(?:days?|calendar days?)\s*(?:written)?\s*notice/i);
    if (noticeMatchDel && noticeMatchAdd) {
        const oldDays = parseInt(noticeMatchDel[1], 10);
        const newDays = parseInt(noticeMatchAdd[1], 10);
        if (newDays < oldDays) {
            alerts.push({
                id: 'notice-shortened',
                category: 'TERMINATION',
                severity: 'HIGH',
                title: `Termination Notice Window Reduced (${oldDays}d → ${newDays}d)`,
                explanation: `The counterparty reduced the advance notice period required to cure default or terminate from ${oldDays} days to ${newDays} days.`
            });
        }
    }

    // 5. Restrictive Covenants Sneaked In
    if (/(?:non-?compete|non-?solicit|restraint of trade|exclusiv(?:e|ity))/i.test(addedText) && !/(?:non-?compete|non-?solicit)/i.test(deletedText)) {
        alerts.push({
            id: 'restrictive-covenant-sneaked',
            category: 'RESTRICTIVE_COVENANT',
            severity: 'CRITICAL',
            title: 'Sneak Non-Compete / Non-Solicit Clause Added',
            explanation: 'The revised agreement contains new restrictive covenants (non-compete or non-solicitation of clients/employees) that were absent in the prior draft.'
        });
    }

    // 6. Governing Law / Jurisdiction Silently Shifted
    if (/(?:governing law|jurisdiction|venue|arbitration|forum)/i.test(addedText) && /(?:governing law|jurisdiction|venue)/i.test(deletedText)) {
        alerts.push({
            id: 'governing-law-altered',
            category: 'JURISDICTION',
            severity: 'HIGH',
            title: 'Governing Law or Venue Clause Altered',
            explanation: 'Governing law, jurisdiction, or dispute resolution forum has been modified between drafts.'
        });
    }

    // 7. Automatic Renewal (Evergreen Clause) Inserted
    if (/(?:automatic(?:ally)?\s*renew|evergreen|successive\s*periods?)/i.test(addedText) && !/(?:automatic(?:ally)?\s*renew|evergreen)/i.test(deletedText)) {
        alerts.push({
            id: 'evergreen-added',
            category: 'TERMINATION',
            severity: 'HIGH',
            title: 'Automatic Renewal / Evergreen Clause Injected',
            explanation: 'The revised draft binds you to automatic renewals unless canceled within a strict advance notice window.'
        });
    }

    return alerts;
}

/**
 * Computes full contract diff and analyzes sneaky counterparty alterations.
 */
export function computeContractDiff(textA: string, textB: string): DiffResult {
    if (!textA && !textB) {
        return {
            tokens: [],
            addedCount: 0,
            deletedCount: 0,
            unchangedCount: 0,
            trickAlerts: [],
            similarityScore: 100
        };
    }

    const tokensA = tokenize(textA);
    const tokensB = tokenize(textB);

    // If document is extremely large, cap token array for performance
    const maxTokens = 6000;
    const sampleA = tokensA.slice(0, maxTokens);
    const sampleB = tokensB.slice(0, maxTokens);

    const dp = computeLCS(sampleA, sampleB);
    const rawDiff = backtrackLCS(dp, sampleA, sampleB);

    let addedCount = 0;
    let deletedCount = 0;
    let unchangedCount = 0;

    for (const t of rawDiff) {
        if (t.type === 'insert') addedCount++;
        else if (t.type === 'delete') deletedCount++;
        else unchangedCount++;
    }

    const total = addedCount + deletedCount + unchangedCount;
    const similarityScore = total > 0 ? Math.round((unchangedCount / (unchangedCount + (addedCount + deletedCount) / 2)) * 100) : 100;
    const trickAlerts = detectSneakyTricks(rawDiff);

    return {
        tokens: rawDiff,
        addedCount,
        deletedCount,
        unchangedCount,
        trickAlerts,
        similarityScore
    };
}
