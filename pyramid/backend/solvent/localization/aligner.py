"""
Aligner and Packaging module for media localization.
Formats SubRip (.srt) and WebVTT (.vtt) subtitles and bundles multi-language packages.
"""

from __future__ import annotations

import json
import os
from typing import Any

from solvent.localization.models import (
    Language,
    LocalizationPackage,
    LocalizedArtifact,
    MediaLocalizationJob,
    TranslatedSegment,
)


class Aligner:
    """
    Formats subtitles and packages multi-track localized media artifacts.
    """

    @staticmethod
    def format_srt_timestamp(ms: int) -> str:
        """Converts milliseconds to SRT timestamp: HH:MM:SS,mmm"""
        hours = ms // 3_600_000
        ms %= 3_600_000
        minutes = ms // 60_000
        ms %= 60_000
        seconds = ms // 1_000
        millis = ms % 1_000
        return f"{hours:02d}:{minutes:02d}:{seconds:02d},{millis:03d}"

    @staticmethod
    def format_vtt_timestamp(ms: int) -> str:
        """Converts milliseconds to WebVTT timestamp: HH:MM:SS.mmm"""
        hours = ms // 3_600_000
        ms %= 3_600_000
        minutes = ms // 60_000
        ms %= 60_000
        seconds = ms // 1_000
        millis = ms % 1_000
        return f"{hours:02d}:{minutes:02d}:{seconds:02d}.{millis:03d}"

    def generate_srt(self, segments: list[TranslatedSegment]) -> str:
        """Generates standard SubRip (.srt) formatted text."""
        lines = []
        for index, seg in enumerate(segments, start=1):
            start_str = self.format_srt_timestamp(seg.start_ms)
            end_str = self.format_srt_timestamp(seg.end_ms)
            lines.append(str(index))
            lines.append(f"{start_str} --> {end_str}")
            lines.append(seg.translated_text)
            lines.append("")  # Blank line separator
        return "\n".join(lines)

    def generate_vtt(self, segments: list[TranslatedSegment]) -> str:
        """Generates WebVTT (.vtt) formatted text."""
        lines = ["WEBVTT", ""]
        for index, seg in enumerate(segments, start=1):
            start_str = self.format_vtt_timestamp(seg.start_ms)
            end_str = self.format_vtt_timestamp(seg.end_ms)
            lines.append(str(index))
            lines.append(f"{start_str} --> {end_str}")
            lines.append(seg.translated_text)
            lines.append("")
        return "\n".join(lines)

    def package_bundle(
        self,
        job: MediaLocalizationJob,
        localized_data: dict[Language, dict[str, Any]],
        output_dir: str | None = None,
    ) -> LocalizationPackage:
        """
        Assembles all generated audio tracks, subtitle files, and manifest into
        a finalized LocalizationPackage.
        """
        artifacts: list[LocalizedArtifact] = []
        manifest_files: list[dict[str, Any]] = []

        if output_dir:
            os.makedirs(output_dir, exist_ok=True)

        for lang, data in localized_data.items():
            segments: list[TranslatedSegment] = data.get("segments", [])
            audio_bytes: bytes = data.get("audio_bytes", b"")

            # 1. Master Audio Track
            audio_filename = f"{job.id}_audio_{lang.value}.wav"
            audio_path = None
            if output_dir:
                audio_path = os.path.join(output_dir, audio_filename)
                with open(audio_path, "wb") as f:
                    f.write(audio_bytes)

            audio_artifact = LocalizedArtifact(
                filename=audio_filename,
                media_type="audio/wav",
                language=lang,
                content_bytes=audio_bytes,
                file_path=audio_path,
                size_bytes=len(audio_bytes),
            )
            artifacts.append(audio_artifact)
            manifest_files.append({
                "type": "audio",
                "filename": audio_filename,
                "language": lang.value,
                "size_bytes": len(audio_bytes),
            })

            # 2. SubRip (.srt) Subtitles
            if job.generate_subtitles:
                srt_content = self.generate_srt(segments).encode("utf-8")
                srt_filename = f"{job.id}_subtitles_{lang.value}.srt"
                srt_path = None
                if output_dir:
                    srt_path = os.path.join(output_dir, srt_filename)
                    with open(srt_path, "wb") as f:
                        f.write(srt_content)

                srt_artifact = LocalizedArtifact(
                    filename=srt_filename,
                    media_type="text/plain",
                    language=lang,
                    content_bytes=srt_content,
                    file_path=srt_path,
                    size_bytes=len(srt_content),
                )
                artifacts.append(srt_artifact)
                manifest_files.append({
                    "type": "subtitles_srt",
                    "filename": srt_filename,
                    "language": lang.value,
                    "size_bytes": len(srt_content),
                })

                # 3. WebVTT (.vtt) Subtitles
                vtt_content = self.generate_vtt(segments).encode("utf-8")
                vtt_filename = f"{job.id}_subtitles_{lang.value}.vtt"
                vtt_path = None
                if output_dir:
                    vtt_path = os.path.join(output_dir, vtt_filename)
                    with open(vtt_path, "wb") as f:
                        f.write(vtt_content)

                vtt_artifact = LocalizedArtifact(
                    filename=vtt_filename,
                    media_type="text/vtt",
                    language=lang,
                    content_bytes=vtt_content,
                    file_path=vtt_path,
                    size_bytes=len(vtt_content),
                )
                artifacts.append(vtt_artifact)
                manifest_files.append({
                    "type": "subtitles_vtt",
                    "filename": vtt_filename,
                    "language": lang.value,
                    "size_bytes": len(vtt_content),
                })

        # Manifest
        manifest = {
            "job_id": job.id,
            "title": job.title,
            "duration_seconds": job.duration_seconds,
            "source_language": job.source_language.value,
            "target_languages": [l.value for l in job.target_languages],
            "voice_tier": job.voice_tier.value,
            "files": manifest_files,
        }

        if output_dir:
            manifest_path = os.path.join(output_dir, f"{job.id}_manifest.json")
            with open(manifest_path, "w", encoding="utf-8") as f:
                json.dump(manifest, f, indent=2)

        return LocalizationPackage(
            job_id=job.id,
            title=job.title,
            duration_seconds=job.duration_seconds,
            source_language=job.source_language,
            target_languages=job.target_languages,
            artifacts=tuple(artifacts),
            manifest=manifest,
            total_processing_time_ms=1200,
        )
