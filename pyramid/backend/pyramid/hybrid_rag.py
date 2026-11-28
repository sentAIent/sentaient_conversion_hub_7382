"""
Hybrid RAG Retrieval Engine (Dense Vector + Sparse BM25 + RRF Reranking)
========================================================================
Provides zero-dependency hybrid retrieval with inline chunk citations for
Pyramid's Matrix RAG and executive intelligence queries.
"""

from __future__ import annotations

import math
import re
from collections import Counter
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple


_TOKEN_RE = re.compile(r"[a-z0-9]+")


def _tokenize(text: str) -> List[str]:
    return _TOKEN_RE.findall((text or "").lower())


@dataclass
class DocumentChunk:
    doc_id: str
    title: str
    chunk_index: int
    text: str
    metadata: Dict[str, Any] = field(default_factory=dict)

    @property
    def citation(self) -> str:
        return f"[{self.doc_id}#{self.chunk_index}]"


@dataclass
class RetrievalHit:
    chunk: DocumentChunk
    bm25_score: float
    dense_score: float
    rrf_score: float
    citation: str


class HybridRAGEngine:
    """Combines sparse BM25 + dense hashed-projection cosine + RRF reranking."""

    def __init__(self, vector_dim: int = 64, k1: float = 1.5, b: float = 0.75):
        self.vector_dim = vector_dim
        self.k1 = k1
        self.b = b
        self.chunks: List[DocumentChunk] = []
        self._doc_tokens: List[List[str]] = []
        self._doc_tf: List[Counter] = []
        self._doc_vectors: List[List[float]] = []
        self._df: Counter = Counter()
        self._avg_dl: float = 0.0

    def _embed(self, tokens: List[str]) -> List[float]:
        """Deterministic dense projection embedding with L2 normalization."""
        vec = [0.0] * self.vector_dim
        for tok in tokens:
            h = hash(tok)
            idx = abs(h) % self.vector_dim
            sign = 1.0 if (h & 1) == 0 else -1.0
            vec[idx] += sign
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [v / norm for v in vec]

    @staticmethod
    def _cosine(a: List[float], b: List[float]) -> float:
        return sum(x * y for x, y in zip(a, b))

    def index_document(
        self,
        doc_id: str,
        title: str,
        content: str,
        chunk_size_words: int = 80,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> int:
        words = (content or "").split()
        if not words:
            return 0
        added = 0
        for idx, start in enumerate(range(0, len(words), chunk_size_words)):
            piece = " ".join(words[start : start + chunk_size_words])
            chunk = DocumentChunk(
                doc_id=doc_id,
                title=title,
                chunk_index=idx,
                text=piece,
                metadata=metadata or {},
            )
            tokens = _tokenize(piece)
            tf = Counter(tokens)
            self.chunks.append(chunk)
            self._doc_tokens.append(tokens)
            self._doc_tf.append(tf)
            self._doc_vectors.append(self._embed(tokens))
            for term in set(tokens):
                self._df[term] += 1
            added += 1

        total_len = sum(len(t) for t in self._doc_tokens)
        self._avg_dl = total_len / max(1, len(self._doc_tokens))
        return added

    def _bm25_score(self, query_tokens: List[str], doc_idx: int) -> float:
        n_docs = len(self.chunks)
        if n_docs == 0:
            return 0.0
        tf_map = self._doc_tf[doc_idx]
        dl = len(self._doc_tokens[doc_idx])
        score = 0.0
        for term in query_tokens:
            df = self._df.get(term, 0)
            if df == 0:
                continue
            idf = math.log(1.0 + (n_docs - df + 0.5) / (df + 0.5))
            tf = tf_map.get(term, 0)
            denom = tf + self.k1 * (1.0 - self.b + self.b * (dl / max(1.0, self._avg_dl)))
            score += idf * ((tf * (self.k1 + 1.0)) / max(1e-9, denom))
        return score

    def search(self, query: str, top_k: int = 5) -> List[RetrievalHit]:
        if not self.chunks:
            return []
        q_tokens = _tokenize(query)
        q_vec = self._embed(q_tokens)

        bm25_scores: List[Tuple[int, float]] = []
        dense_scores: List[Tuple[int, float]] = []
        for idx in range(len(self.chunks)):
            bm25_scores.append((idx, self._bm25_score(q_tokens, idx)))
            dense_scores.append((idx, self._cosine(q_vec, self._doc_vectors[idx])))

        bm25_ranked = {idx: rank for rank, (idx, _) in enumerate(sorted(bm25_scores, key=lambda x: x[1], reverse=True), start=1)}
        dense_ranked = {idx: rank for rank, (idx, _) in enumerate(sorted(dense_scores, key=lambda x: x[1], reverse=True), start=1)}

        rrf_k = 60.0
        bm25_lookup = dict(bm25_scores)
        dense_lookup = dict(dense_scores)

        fused: List[RetrievalHit] = []
        for idx, chunk in enumerate(self.chunks):
            rrf = (1.0 / (rrf_k + bm25_ranked[idx])) + (1.0 / (rrf_k + dense_ranked[idx]))
            fused.append(
                RetrievalHit(
                    chunk=chunk,
                    bm25_score=round(bm25_lookup[idx], 4),
                    dense_score=round(dense_lookup[idx], 4),
                    rrf_score=round(rrf, 6),
                    citation=chunk.citation,
                )
            )
        fused.sort(key=lambda h: h.rrf_score, reverse=True)
        return fused[:top_k]
