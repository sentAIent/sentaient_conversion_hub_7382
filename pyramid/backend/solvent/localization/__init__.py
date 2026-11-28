"""
Media Localization & Dubbing Engine for Solvent.
"""

from solvent.localization.aligner import Aligner
from solvent.localization.dubber import Dubber
from solvent.localization.models import (
    AudioSegment,
    Language,
    LocalizationPackage,
    LocalizationQuote,
    LocalizedArtifact,
    MediaLocalizationJob,
    MultiModalCostBreakdown,
    TranslatedSegment,
    VoiceTier,
)
from solvent.localization.pipeline import (
    MediaLocalizationPipeline,
    PipelineResult,
)
from solvent.localization.pricing import (
    LocalizationPricingPolicy,
    estimate_localization_cost,
    quote_localization,
)
from solvent.localization.transcriber import Transcriber
from solvent.localization.translator import Translator

__all__ = [
    "Language",
    "VoiceTier",
    "AudioSegment",
    "TranslatedSegment",
    "MediaLocalizationJob",
    "MultiModalCostBreakdown",
    "LocalizationQuote",
    "LocalizedArtifact",
    "LocalizationPackage",
    "LocalizationPricingPolicy",
    "estimate_localization_cost",
    "quote_localization",
    "Transcriber",
    "Translator",
    "Dubber",
    "Aligner",
    "MediaLocalizationPipeline",
    "PipelineResult",
]
