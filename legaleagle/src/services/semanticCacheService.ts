/**
 * Client & Edge Semantic Cosine Similarity Cache
 * Caches previous contract analyses and legal clause explanations based on vector cosine similarity.
 * Saves tokens and latency when identical or near-identical clauses are evaluated.
 */

export interface CacheEntry {
    queryHash: string;
    clauseText: string;
    perspective: string;
    contractType: string;
    embedding: number[];
    result: any;
    timestamp: number;
    hits: number;
}

export interface SemanticCacheLookupResult {
    hit: boolean;
    similarity: number;
    result?: any;
    cachedTimestamp?: number;
}

class SemanticCacheService {
    private cache: Map<string, CacheEntry> = new Map();
    private similarityThreshold = 0.93; // 93% semantic similarity required for hit
    private maxEntries = 500;

    /**
     * Calculates cosine similarity between two numeric vectors.
     */
    private cosineSimilarity(vecA: number[], vecB: number[]): number {
        if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
        let dot = 0;
        let normA = 0;
        let normB = 0;
        for (let i = 0; i < vecA.length; i++) {
            dot += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }
        return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
    }

    /**
     * Generates a lightweight term-frequency vector for client-side semantic comparison.
     */
    public generateFastEmbedding(text: string): number[] {
        const vocab = [
            'indemnif', 'liabil', 'terminat', 'confidenti', 'govern', 'warrant',
            'damag', 'breach', 'notic', 'severabil', 'disput', 'arbitrat',
            'intellectu', 'propriet', 'assign', 'exclusiv', 'renew', 'pay',
            'incurr', 'default', 'obligat', 'remedi', 'jurisdict', 'consequenti',
            'limit', 'cap', 'surviv', 'covenant', 'repres', 'insur', 'forc'
        ];

        const lower = text.toLowerCase();
        return vocab.map(term => {
            const matches = lower.match(new RegExp(term, 'g'));
            return matches ? matches.length : 0;
        });
    }

    /**
     * Looks up whether a semantically equivalent clause analysis already exists.
     */
    public lookup(
        clauseText: string,
        perspective: string,
        contractType: string
    ): SemanticCacheLookupResult {
        const queryEmbedding = this.generateFastEmbedding(clauseText);
        let bestMatch: CacheEntry | null = null;
        let bestSimilarity = 0;

        for (const entry of this.cache.values()) {
            if (entry.perspective !== perspective || entry.contractType !== contractType) {
                continue;
            }

            const sim = this.cosineSimilarity(queryEmbedding, entry.embedding);
            if (sim > bestSimilarity) {
                bestSimilarity = sim;
                bestMatch = entry;
            }
        }

        if (bestMatch && bestSimilarity >= this.similarityThreshold) {
            bestMatch.hits++;
            return {
                hit: true,
                similarity: bestSimilarity,
                result: bestMatch.result,
                cachedTimestamp: bestMatch.timestamp
            };
        }

        return {
            hit: false,
            similarity: bestSimilarity
        };
    }

    /**
     * Stores a new clause analysis in the semantic cache.
     */
    public set(
        clauseText: string,
        perspective: string,
        contractType: string,
        result: any
    ): void {
        if (this.cache.size >= this.maxEntries) {
            // Evict oldest entry
            const oldestKey = this.cache.keys().next().value;
            if (oldestKey) this.cache.delete(oldestKey);
        }

        const embedding = this.generateFastEmbedding(clauseText);
        const key = `${contractType}_${perspective}_${clauseText.slice(0, 50)}`;

        this.cache.set(key, {
            queryHash: key,
            clauseText,
            perspective,
            contractType,
            embedding,
            result,
            timestamp: Date.now(),
            hits: 0
        });
    }

    public clear(): void {
        this.cache.clear();
    }
}

export const semanticCacheService = new SemanticCacheService();
