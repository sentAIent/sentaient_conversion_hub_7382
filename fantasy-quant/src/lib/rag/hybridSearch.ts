import { QUANT_DICTIONARY } from '@/data/quantDictionary';

/**
 * Hybrid RAG Engine: Sparse BM25 + Dense Vector Cosine + RRF Rerank
 */

export interface HybridSearchResult {
  id: string;
  title: string;
  snippet: string;
  bm25Score: number;
  vectorScore: number;
  score: number; // Reciprocal Rank Fusion (RRF) combined score
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

// Deterministic character-trigram + semantic-hash embedding (64-dim) for zero-latency dense scoring
function embedText(text: string, dims = 64): number[] {
  const vec = new Array(dims).fill(0);
  const clean = text.toLowerCase();
  for (let i = 0; i < clean.length - 2; i++) {
    const hash =
      (clean.charCodeAt(i) * 31 + clean.charCodeAt(i + 1) * 17 + clean.charCodeAt(i + 2)) % dims;
    vec[hash] += 1;
  }
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

export function hybridQuantSearch(query: string, topK = 5): HybridSearchResult[] {
  const docs = Object.values(QUANT_DICTIONARY).map((entry) => ({
    id: entry.id,
    title: `${entry.term} (${entry.acronym})`,
    body: `${entry.term} ${entry.acronym} ${entry.beginnerExplanation} ${entry.fantasyUsefulness} ${entry.bettingUsefulness}`,
    snippet: entry.beginnerExplanation,
  }));

  const qTokens = tokenize(query);
  const qVec = embedText(query);
  const avgDocLen = docs.reduce((s, d) => s + tokenize(d.body).length, 0) / (docs.length || 1);

  const k1 = 1.5;
  const b = 0.75;

  const scored = docs.map((doc) => {
    const tokens = tokenize(doc.body);
    const dl = tokens.length || 1;
    let bm25 = 0;

    for (const qt of qTokens) {
      const tf = tokens.filter((t) => t === qt).length;
      if (tf === 0) continue;
      const df = docs.filter((d) => tokenize(d.body).includes(qt)).length;
      const idf = Math.log(1 + (docs.length - df + 0.5) / (df + 0.5));
      bm25 += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (dl / avgDocLen))));
    }

    const vecScore = cosineSimilarity(qVec, embedText(doc.body));
    return { ...doc, bm25Score: bm25, vectorScore: vecScore };
  });

  // Rank by BM25 and Vector independently, then combine via Reciprocal Rank Fusion (RRF, k=60)
  const byBm25 = [...scored].sort((a, b2) => b2.bm25Score - a.bm25Score);
  const byVec = [...scored].sort((a, b2) => b2.vectorScore - a.vectorScore);

  const rrfK = 60;
  const fused: HybridSearchResult[] = scored.map((item) => {
    const rankBm25 = byBm25.findIndex((x) => x.id === item.id) + 1;
    const rankVec = byVec.findIndex((x) => x.id === item.id) + 1;
    const rrfScore = 1 / (rrfK + rankBm25) + 1 / (rrfK + rankVec);
    return {
      id: item.id,
      title: item.title,
      snippet: item.snippet,
      bm25Score: Math.round(item.bm25Score * 1000) / 1000,
      vectorScore: Math.round(item.vectorScore * 1000) / 1000,
      score: Math.round(rrfScore * 10000) / 10000,
    };
  });

  return fused.sort((a, b2) => b2.score - a.score).slice(0, topK);
}
