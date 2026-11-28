"""
Data models for the Media Localization & Dubbing Engine.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class Language(str, Enum):
    """Supported target and source languages."""
    EN = "en"
    ES = "es"  # Spanish
    DE = "de"  # German
    JA = "ja"  # Japanese
    FR = "fr"  # French
    PT = "pt"  # Portuguese
    HI = "hi"  # Hindi
    ZH = "zh"  # Mandarin Chinese


class VoiceTier(str, Enum):
    """Voice synthesis tier."""
    STANDARD = "standard"  # Neural TTS (lowest cost)
    CLONED = "cloned"      # High-fidelity zero-shot voice cloning
    STUDIO = "studio"      # Multi-speaker emotional voice cloning


@dataclass(frozen=True)
class AudioSegment:
    """An aligned segment of transcribed audio."""
    start_ms: int
    end_ms: int
    text: str
    speaker: str = "speaker_0"
    confidence: float = 0.98

    @property
    def duration_ms(self) -> int:
        return self.end_ms - self.start_ms

    @property
    def duration_seconds(self) -> float:
        return self.duration_ms / 1000.0


@dataclass(frozen=True)
class TranslatedSegment:
    """A translated segment synchronized with the source audio segment."""
    start_ms: int
    end_ms: int
    target_lang: Language
    original_text: str
    translated_text: str
    speaker: str = "speaker_0"
    speed_factor: float = 1.0  # Dynamic adjustment to match source segment duration
    audio_bytes: bytes | None = None

    @property
    def duration_ms(self) -> int:
        return self.end_ms - self.start_ms


@dataclass(frozen=True)
class MediaLocalizationJob:
    """Inbound customer request for media localization."""
    id: str
    title: str
    source_media_url: str
    duration_seconds: int
    source_language: Language
    target_languages: tuple[Language, ...]
    voice_tier: VoiceTier
    budget_cents: int
    customer_email: str
    speaker_count: int = 1
    generate_subtitles: bool = True
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class MultiModalCostBreakdown:
    """Granular cost breakdown of the multi-modal localization pipeline."""
    whisper_minutes: float
    whisper_cost_cents: int
    translation_input_tokens: int
    translation_output_tokens: int
    translation_cost_cents: int
    tts_characters: int
    tts_cost_cents: int
    packaging_cost_cents: int
    total_cost_cents: int
    per_language_breakdown: dict[str, int] = field(default_factory=dict)


@dataclass(frozen=True)
class LocalizationQuote:
    """Margin gate decision for a media localization job."""
    price_cents: int
    est_cost_cents: int
    margin_cents: int
    margin_pct: float
    accepted: bool
    reason: str
    cost_breakdown: MultiModalCostBreakdown
    counter_offer_cents: int | None = None


@dataclass(frozen=True)
class LocalizedArtifact:
    """A delivered file artifact in the final package."""
    filename: str
    media_type: str
    language: Language
    content_bytes: bytes | None = None
    file_path: str | None = None
    size_bytes: int = 0


@dataclass(frozen=True)
class LocalizationPackage:
    """Final delivery package for the customer."""
    job_id: str
    title: str
    duration_seconds: int
    source_language: Language
    target_languages: tuple[Language, ...]
    artifacts: tuple[LocalizedArtifact, ...]
    manifest: dict[str, Any]
    total_processing_time_ms: int
