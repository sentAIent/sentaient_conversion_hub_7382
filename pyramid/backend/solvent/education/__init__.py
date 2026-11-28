"""
On-Demand Education & Academic Synthesis Engine for Solvent.
"""

from solvent.education.models import (
    AcademicDomain,
    EducationArtifact,
    EducationCostBreakdown,
    EducationJob,
    EducationPackage,
    EducationQuote,
    ExamDifficulty,
    ExecutiveSummary,
    Flashcard,
    PracticeQuestion,
    QuestionType,
)
from solvent.education.packager import EducationPackager
from solvent.education.pipeline import (
    EducationPipeline,
    EducationPipelineResult,
)
from solvent.education.pricing import (
    EducationPricingPolicy,
    estimate_education_cost,
    quote_education,
)
from solvent.education.synthesizer import AcademicSynthesizer

__all__ = [
    "AcademicDomain",
    "ExamDifficulty",
    "QuestionType",
    "Flashcard",
    "PracticeQuestion",
    "ExecutiveSummary",
    "EducationJob",
    "EducationCostBreakdown",
    "EducationQuote",
    "EducationArtifact",
    "EducationPackage",
    "EducationPricingPolicy",
    "estimate_education_cost",
    "quote_education",
    "AcademicSynthesizer",
    "EducationPackager",
    "EducationPipeline",
    "EducationPipelineResult",
]
