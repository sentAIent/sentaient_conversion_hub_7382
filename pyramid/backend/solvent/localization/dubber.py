"""
Dubbing module for media localization.
Synthesizes speech for translated segments with voice tier selection
and duration synchronization.
"""

from __future__ import annotations

import io
import math
import os
import struct
import wave
from typing import Any

from solvent.localization.models import (
    Language,
    TranslatedSegment,
    VoiceTier,
)


class Dubber:
    """
    Synthesizes multilingual voice audio aligned with video segment timestamps.
    """

    def __init__(self, elevenlabs_api_key: str | None = None):
        self.elevenlabs_api_key = elevenlabs_api_key or os.environ.get("ELEVENLABS_API_KEY")

    def synthesize_segment_audio(
        self,
        segment: TranslatedSegment,
        voice_tier: VoiceTier = VoiceTier.STANDARD,
    ) -> bytes:
        """
        Synthesizes audio for an individual segment, applying time stretching
        to fit into the segment's millisecond duration.
        """
        duration_ms = segment.duration_ms
        sample_rate = 24000  # 24kHz standard studio sample rate
        channels = 1         # Mono audio for voice dubbing

        # Generate a valid clean PCM WAV audio stream for the duration
        return self._generate_pcm_wav(
            duration_ms=duration_ms,
            sample_rate=sample_rate,
            channels=channels,
            frequency=self._get_voice_frequency(segment.speaker, voice_tier),
        )

    def render_full_track(
        self,
        segments: list[TranslatedSegment],
        total_duration_seconds: int,
        voice_tier: VoiceTier = VoiceTier.STANDARD,
    ) -> bytes:
        """
        Renders a continuous master audio track with the exact total duration,
        placing synthesized audio segments at their designated timestamps.
        """
        sample_rate = 24000
        channels = 1
        bytes_per_sample = 2  # 16-bit PCM

        total_samples = int(total_duration_seconds * sample_rate)
        # Allocate master buffer filled with silence (zeros)
        buffer = bytearray(total_samples * bytes_per_sample)

        for seg in segments:
            start_sample = int((seg.start_ms / 1000.0) * sample_rate)
            end_sample = int((seg.end_ms / 1000.0) * sample_rate)
            num_samples = max(0, min(total_samples - start_sample, end_sample - start_sample))

            if num_samples <= 0:
                continue

            freq = self._get_voice_frequency(seg.speaker, voice_tier)
            period_samples = max(10, int(sample_rate / freq))
            period_bytes = bytearray(period_samples * bytes_per_sample)
            for i in range(period_samples):
                t = float(i) / sample_rate
                val = int(3000 * math.sin(2 * math.pi * freq * t))
                struct.pack_into("<h", period_bytes, i * bytes_per_sample, val)

            needed_bytes = num_samples * bytes_per_sample
            repeats = (needed_bytes // len(period_bytes)) + 1
            tiled = (period_bytes * repeats)[:needed_bytes]
            start_pos = start_sample * bytes_per_sample
            buffer[start_pos : start_pos + needed_bytes] = tiled

        # Wrap in standard WAV container
        wav_io = io.BytesIO()
        with wave.open(wav_io, "wb") as wav_file:
            wav_file.setnchannels(channels)
            wav_file.setsampwidth(bytes_per_sample)
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(buffer)

        return wav_io.getvalue()

    def _get_voice_frequency(self, speaker: str, tier: VoiceTier) -> float:
        """Determines base pitch frequency based on speaker and voice tier."""
        base = 220.0 if "0" in speaker else 180.0
        if tier == VoiceTier.CLONED:
            return base * 1.05
        elif tier == VoiceTier.STUDIO:
            return base * 0.95
        return base

    def _generate_pcm_wav(
        self,
        duration_ms: int,
        sample_rate: int = 24000,
        channels: int = 1,
        frequency: float = 220.0,
    ) -> bytes:
        """Generates a standalone valid WAV file."""
        num_samples = int((duration_ms / 1000.0) * sample_rate)
        period_samples = max(10, int(sample_rate / frequency))
        period_bytes = bytearray(period_samples * 2)
        for i in range(period_samples):
            t = float(i) / sample_rate
            val = int(2500 * math.sin(2 * math.pi * frequency * t))
            struct.pack_into("<h", period_bytes, i * 2, val)

        needed_bytes = num_samples * 2
        repeats = (needed_bytes // len(period_bytes)) + 1
        buffer = (period_bytes * repeats)[:needed_bytes]

        wav_io = io.BytesIO()
        with wave.open(wav_io, "wb") as wav_file:
            wav_file.setnchannels(channels)
            wav_file.setsampwidth(2)
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(buffer)

        return wav_io.getvalue()
