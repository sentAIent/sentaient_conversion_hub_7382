/**
 * Zero-Cost In-Memory Vector Search Engine (RAG)
 * 
 * Performs fast text chunking, Cosine Similarity ranking, and semantic retrieval
 * with $0 cloud infrastructure bills.
 */

export type DocumentChunk = {
  id: string;
  documentName: string;
  text: string;
  vector?: number[];
};

/**
 * Splits text into overlapping semantic paragraphs/chunks.
 */
export function chunkText(text: string, chunkSize: number = 400, overlap: number = 50): string[] {
  if (!text || text.trim().length === 0) return [];
  
  const words = text.split(/\s+/);
  if (words.length <= chunkSize) {
    return [text];
  }

  const chunks: string[] = [];
  let i = 0;

  while (i < words.length) {
    const chunkWords = words.slice(i, i + chunkSize);
    chunks.push(chunkWords.join(' '));
    i += (chunkSize - overlap);
  }

  return chunks;
}

/**
 * Computes the Cosine Similarity score between two vector arrays.
 * Score range: [-1, 1] (1 = identical direction).
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length || vecA.length === 0) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Ranks all available document chunks against a user query vector and returns top K matches.
 */
export function searchTopKChunks(
  queryVector: number[],
  chunks: DocumentChunk[],
  topK: number = 3
): { chunk: DocumentChunk; score: number }[] {
  if (!queryVector || queryVector.length === 0 || !chunks || chunks.length === 0) {
    return [];
  }

  const scored = chunks
    .filter(c => c.vector && c.vector.length === queryVector.length)
    .map(chunk => ({
      chunk,
      score: cosineSimilarity(queryVector, chunk.vector!),
    }));

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, topK);
}
