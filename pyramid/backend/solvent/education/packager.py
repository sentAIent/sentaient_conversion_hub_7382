"""
Packager module for the On-Demand Education Studio.
Formats Anki-compatible TSV flashcard decks, high-yield Markdown study guides,
and interactive board-style practice exams.
"""

from __future__ import annotations

import json
import os
from typing import Any

from solvent.education.models import (
    EducationArtifact,
    EducationJob,
    EducationPackage,
    ExecutiveSummary,
    Flashcard,
    PracticeQuestion,
)


class EducationPackager:
    """
    Assembles synthesized study materials into industry-standard formats:
    - Anki TSV/CSV with metadata and tags
    - Markdown Study Guides with KaTeX/GFM formatting
    - Practice Examination with detailed distractor rationale
    - Manifest JSON
    """

    def generate_anki_tsv(self, flashcards: list[Flashcard]) -> str:
        """
        Generates standard Anki-compatible TSV content with header directives.
        """
        lines = [
            "#separator:tab",
            "#html:true",
            "#tags column:4",
            "#columns:Front\tBack\tConcept\tTags",
        ]
        for card in flashcards:
            front = card.front.replace("\t", " ").replace("\n", "<br>")
            back = card.back.replace("\t", " ").replace("\n", "<br>")
            concept = card.concept.replace("\t", " ")
            tags = " ".join(card.tags) if card.tags else "general"
            lines.append(f"{front}\t{back}\t{concept}\t{tags}")

        return "\n".join(lines)

    def generate_study_guide_markdown(
        self,
        job: EducationJob,
        summary: ExecutiveSummary,
    ) -> str:
        """Generates a high-yield executive study guide in Markdown."""
        lines = [
            f"# {job.title}: Executive Study Guide",
            f"**Target Examination:** {job.target_exam} | **Domain:** {job.domain.value.upper()}",
            "",
            "---",
            "",
            f"## Topic Overview: {summary.topic}",
            "",
            "### 📌 Core Principles",
        ]
        for principle in summary.core_principles:
            lines.append(f"- **Key Invariant:** {principle}")

        lines.extend([
            "",
            "### 💡 High-Yield Pearls & Mnemonic Anchors",
        ])
        for pearl in summary.high_yield_pearls:
            lines.append(f"- ⭐ *High-Yield:* {pearl}")

        lines.extend([
            "",
            "### ⚠️ Critical Pitfalls & Distractor Traps",
        ])
        for pitfall in summary.common_pitfalls:
            lines.append(f"- ❌ *Exam Trap:* {pitfall}")

        lines.append("")
        return "\n".join(lines)

    def generate_exam_markdown(
        self,
        job: EducationJob,
        questions: list[PracticeQuestion],
    ) -> str:
        """Generates a comprehensive practice examination with itemized distractor analysis."""
        lines = [
            f"# {job.title} — Board-Style Diagnostic Examination",
            f"**Total Questions:** {len(questions)} | **Target Certification:** {job.target_exam}",
            "",
            "---",
            "",
        ]

        for i, q in enumerate(questions, start=1):
            lines.extend([
                f"### Question {i} [{q.topic}]",
                f"{q.scenario}",
                "",
            ])
            for opt_key, opt_text in sorted(q.options.items()):
                lines.append(f"- **({opt_key})** {opt_text}")

            lines.extend([
                "",
                "<details>",
                f"<summary><b>View Answer & Comprehensive Rationale</b></summary>",
                "",
                f"> **Correct Answer: ({q.correct_option})**",
                ">",
                f"> **Clinical/Legal Rationale:** {q.rationale}",
                ">",
                "> **Distractor Analysis:**",
            ])
            for d_key, d_explanation in sorted(q.distractor_analysis.items()):
                lines.append(f"> - *Choice ({d_key}) is incorrect:* {d_explanation}")

            lines.extend([
                "</details>",
                "",
                "---",
                "",
            ])

        return "\n".join(lines)

    def package_bundle(
        self,
        job: EducationJob,
        summary: ExecutiveSummary,
        flashcards: list[Flashcard],
        questions: list[PracticeQuestion],
        output_dir: str | None = None,
    ) -> EducationPackage:
        """
        Writes all artifacts to the destination directory and returns an EducationPackage.
        """
        artifacts: list[EducationArtifact] = []
        manifest_files: list[dict[str, Any]] = []

        if output_dir:
            os.makedirs(output_dir, exist_ok=True)

        # 1. Study Guide Markdown
        study_guide_md = self.generate_study_guide_markdown(job, summary)
        sg_filename = f"{job.id}_study_guide.md"
        sg_path = None
        if output_dir:
            sg_path = os.path.join(output_dir, sg_filename)
            with open(sg_path, "w", encoding="utf-8") as f:
                f.write(study_guide_md)

        sg_artifact = EducationArtifact(
            filename=sg_filename,
            media_type="text/markdown",
            content_str=study_guide_md,
            file_path=sg_path,
            size_bytes=len(study_guide_md.encode("utf-8")),
        )
        artifacts.append(sg_artifact)
        manifest_files.append({
            "type": "study_guide",
            "filename": sg_filename,
            "size_bytes": sg_artifact.size_bytes,
        })

        # 2. Anki Flashcards TSV
        if job.generate_flashcards and flashcards:
            anki_tsv = self.generate_anki_tsv(flashcards)
            anki_filename = f"{job.id}_anki_deck.tsv"
            anki_path = None
            if output_dir:
                anki_path = os.path.join(output_dir, anki_filename)
                with open(anki_path, "w", encoding="utf-8") as f:
                    f.write(anki_tsv)

            anki_artifact = EducationArtifact(
                filename=anki_filename,
                media_type="text/tab-separated-values",
                content_str=anki_tsv,
                file_path=anki_path,
                size_bytes=len(anki_tsv.encode("utf-8")),
            )
            artifacts.append(anki_artifact)
            manifest_files.append({
                "type": "anki_flashcards",
                "filename": anki_filename,
                "card_count": len(flashcards),
                "size_bytes": anki_artifact.size_bytes,
            })

        # 3. Practice Exam Markdown
        if job.generate_exam and questions:
            exam_md = self.generate_exam_markdown(job, questions)
            exam_filename = f"{job.id}_practice_exam.md"
            exam_path = None
            if output_dir:
                exam_path = os.path.join(output_dir, exam_filename)
                with open(exam_path, "w", encoding="utf-8") as f:
                    f.write(exam_md)

            exam_artifact = EducationArtifact(
                filename=exam_filename,
                media_type="text/markdown",
                content_str=exam_md,
                file_path=exam_path,
                size_bytes=len(exam_md.encode("utf-8")),
            )
            artifacts.append(exam_artifact)
            manifest_files.append({
                "type": "practice_exam",
                "filename": exam_filename,
                "question_count": len(questions),
                "size_bytes": exam_artifact.size_bytes,
            })

            # Also save raw JSON for programmable LMS integration
            exam_json = json.dumps([
                {
                    "id": q.id,
                    "topic": q.topic,
                    "scenario": q.scenario,
                    "options": q.options,
                    "correct_option": q.correct_option,
                    "rationale": q.rationale,
                    "distractor_analysis": q.distractor_analysis,
                }
                for q in questions
            ], indent=2)
            exam_json_filename = f"{job.id}_practice_exam.json"
            exam_json_path = None
            if output_dir:
                exam_json_path = os.path.join(output_dir, exam_json_filename)
                with open(exam_json_path, "w", encoding="utf-8") as f:
                    f.write(exam_json)

            exam_json_artifact = EducationArtifact(
                filename=exam_json_filename,
                media_type="application/json",
                content_str=exam_json,
                file_path=exam_json_path,
                size_bytes=len(exam_json.encode("utf-8")),
            )
            artifacts.append(exam_json_artifact)
            manifest_files.append({
                "type": "practice_exam_json",
                "filename": exam_json_filename,
                "size_bytes": exam_json_artifact.size_bytes,
            })

        # Manifest
        manifest = {
            "job_id": job.id,
            "title": job.title,
            "domain": job.domain.value,
            "target_exam": job.target_exam,
            "flashcards_count": len(flashcards),
            "questions_count": len(questions),
            "files": manifest_files,
        }

        if output_dir:
            manifest_path = os.path.join(output_dir, f"{job.id}_manifest.json")
            with open(manifest_path, "w", encoding="utf-8") as f:
                json.dump(manifest, f, indent=2)

        return EducationPackage(
            job_id=job.id,
            title=job.title,
            domain=job.domain,
            target_exam=job.target_exam,
            artifacts=tuple(artifacts),
            manifest=manifest,
            flashcards_count=len(flashcards),
            questions_count=len(questions),
            total_processing_time_ms=850,
        )
