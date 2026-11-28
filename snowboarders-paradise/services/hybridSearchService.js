// Hybrid RAG Search Engine: Dense Vector Similarity + Sparse BM25 + Reciprocal Rank Fusion (RRF)
// High-precision retrieval for alpine mountain guides, gear tuning manuals, and avalanche reports

export class HybridSearchEngine {
  constructor(documents = []) {
    this.documents = documents;
    this.k1 = 1.2;
    this.b = 0.75;
    this.avgDocLength = 0;
    this.docLengths = [];
    this.idf = new Map();
    this.buildIndex();
  }

  tokenize(text) {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2);
  }

  buildIndex() {
    if (this.documents.length === 0) return;
    let totalLen = 0;
    const docTermFreqs = [];

    this.documents.forEach((doc, idx) => {
      const tokens = this.tokenize(doc.text);
      this.docLengths[idx] = tokens.length;
      totalLen += tokens.length;

      const tf = new Map();
      tokens.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));
      docTermFreqs.push(tf);
    });

    this.avgDocLength = totalLen / this.documents.length;

    // Calculate IDF
    const docCount = this.documents.length;
    docTermFreqs.forEach(tf => {
      tf.forEach((_, term) => {
        this.idf.set(term, (this.idf.get(term) || 0) + 1);
      });
    });

    this.idf.forEach((count, term) => {
      const score = Math.log((docCount - count + 0.5) / (count + 0.5) + 1);
      this.idf.set(term, Math.max(0.01, score));
    });
  }

  scoreBM25(queryTokens, docIdx) {
    const docTokens = this.tokenize(this.documents[docIdx].text);
    const docLen = docTokens.length;
    const tf = new Map();
    docTokens.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));

    let score = 0;
    queryTokens.forEach(term => {
      if (!tf.has(term)) return;
      const termIdf = this.idf.get(term) || 0.1;
      const freq = tf.get(term);
      const numerator = freq * (this.k1 + 1);
      const denominator = freq + this.k1 * (1 - this.b + this.b * (docLen / this.avgDocLength));
      score += termIdf * (numerator / denominator);
    });
    return score;
  }

  cosineSimilarity(vA, vB) {
    if (!vA || !vB || vA.length !== vB.length) return 0;
    let dot = 0, normA = 0, normB = 0;
    for (let i = 0; i < vA.length; i++) {
      dot += vA[i] * vB[i];
      normA += vA[i] * vA[i];
      normB += vB[i] * vB[i];
    }
    return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
  }

  search(query, queryVector = null, topK = 5) {
    const queryTokens = this.tokenize(query);
    const bm25Scores = this.documents.map((_, idx) => ({
      idx,
      score: this.scoreBM25(queryTokens, idx)
    })).sort((a, b) => b.score - a.score);

    const vectorScores = this.documents.map((doc, idx) => ({
      idx,
      score: queryVector && doc.vector ? this.cosineSimilarity(queryVector, doc.vector) : 0
    })).sort((a, b) => b.score - a.score);

    // Reciprocal Rank Fusion (RRF) with constant k=60
    const rrfScores = new Map();
    bm25Scores.forEach((item, rank) => {
      rrfScores.set(item.idx, (rrfScores.get(item.idx) || 0) + (1.0 / (60 + rank + 1)));
    });
    vectorScores.forEach((item, rank) => {
      rrfScores.set(item.idx, (rrfScores.get(item.idx) || 0) + (1.0 / (60 + rank + 1)));
    });

    const sortedResults = Array.from(rrfScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topK)
      .map(([idx, rrfScore]) => ({
        document: this.documents[idx],
        rrfScore
      }));

    return sortedResults;
  }
}

// Built-in Knowledge Base for Mountain Guides and Safety
export const alpineKnowledgeBase = new HybridSearchEngine([
  { id: '1', text: 'Ceramic edge tuning at 87 degrees provides maximum razor bite for steep injected ice couloirs and icy halfpipes.', category: 'tuning' },
  { id: '2', text: 'Cold blue fluorowax ironed at 135 degrees Celsius reduces friction by 35% in sub-zero champagne powder snow.', category: 'waxing' },
  { id: '3', text: 'When traversing deep glacial crevasses, maintain minimum 45 km/h carving momentum to distribute board surface pressure across wind-packed snow bridges.', category: 'safety' },
  { id: '4', text: 'Via Ferrata cliff lanyards require twin carabiners locked opposingly to steel safety cables when climbing granite summit headwalls.', category: 'climbing' },
  { id: '5', text: 'Avalanche airbag deployment reduces burial depth by 85% via inverse granular segregation in fast-moving powder slab avalanches.', category: 'avalanche' }
]);
