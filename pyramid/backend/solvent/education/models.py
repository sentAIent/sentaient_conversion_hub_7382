"""
Data models for the On-Demand Education & Academic Synthesis Engine.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class AcademicDomain(str, Enum):
    """Academic and professional certification domains."""
    MEDICINE = "medicine"    # USMLE, MCAT, NCLEX
    LAW = "law"              # Bar Exam, LSAT, MPRE
    FINANCE = "finance"      # CFA, CPA, Series 7
    STEM = "stem"            # Computer Science, Electrical Engineering, Physics


class ExamDifficulty(str, Enum):
    """Difficulty tier for synthesized exams and questions."""
    UNDERGRADUATE = "undergraduate"
    GRADUATE = "graduate"
    BOARD_EXAM = "board_exam"


class QuestionType(str, Enum):
    """Format of synthesized examination questions."""
    VIGNETTE = "vignette"            # Multi-sentence scenario/case study
    CONCEPTUAL = "conceptual"        # Principle testing
    QUANTITATIVE = "quantitative"    # Numerical calculation / formula application


@dataclass(frozen=True)
class Flashcard:
    """An Anki-compatible spaced repetition flashcard."""
    id: str
    front: str
    back: str
    concept: str
    difficulty: ExamDifficulty = ExamDifficulty.BOARD_EXAM
    tags: tuple[str, ...] = field(default_factory=tuple)


@dataclass(frozen=True)
class PracticeQuestion:
    """A board-style vignette question with comprehensive distractor analysis."""
    id: str
    topic: str
    scenario: str
    options: dict[str, str]          # e.g. {"A": "...", "B": "...", "C": "...", "D": "..."}
    correct_option: str              # e.g. "B"
    rationale: str                   # Deep explanation of why the correct option is right
    distractor_analysis: dict[str, str] # Explanation of why each wrong choice is incorrect
    difficulty: ExamDifficulty = ExamDifficulty.BOARD_EXAM


@dataclass(frozen=True)
class ExecutiveSummary:
    """High-yield synthesis of key academic principles."""
    topic: str
    core_principles: tuple[str, ...]
    high_yield_pearls: tuple[str, ...]
    common_pitfalls: tuple[str, ...]


@dataclass(frozen=True)
class EducationJob:
    """Inbound customer request for academic study package generation."""
    id: str
    title: str
    domain: AcademicDomain
    difficulty: ExamDifficulty
    source_tokens: int              # Estimated tokens in source textbooks/notes
    target_exam: str                # e.g. "USMLE Step 1", "California Bar Exam"
    budget_cents: int               # Customer willingness to pay
    customer_email: str
    generate_flashcards: bool = True
    generate_exam: bool = True
    requested_questions_count: int = 10
    requested_flashcards_count: int = 20
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class EducationCostBreakdown:
    """Granular cost accounting for academic LLM ingestion and reasoning."""
    source_tokens: int
    ingestion_embedding_cost_cents: int
    context_reading_tokens: int
    context_reading_cost_cents: int
    synthesis_reasoning_tokens: int
    synthesis_reasoning_cost_cents: int
    packaging_overhead_cents: int
    total_cost_cents: int


@dataclass(frozen=True)
class EducationQuote:
    """Margin gate decision for an academic synthesis job."""
    price_cents: int
    est_cost_cents: int
    margin_cents: int
    margin_pct: float
    accepted: bool
    reason: str
    cost_breakdown: EducationCostBreakdown
    counter_offer_cents: int | None = None


@dataclass(frozen=True)
class EducationArtifact:
    """A delivered file in the study studio package."""
    filename: str
    media_type: str
    content_str: str | None = None
    file_path: str | None = None
    size_bytes: int = 0


@dataclass(frozen=True)
class EducationPackage:
    """Final delivery package containing study guides, Anki deck, and practice exam."""
    job_id: str
    title: str
    domain: AcademicDomain
    target_exam: str
    artifacts: tuple[EducationArtifact, ...]
    manifest: dict[str, Any]
    flashcards_count: int
    questions_count: int
    total_processing_time_ms: int
