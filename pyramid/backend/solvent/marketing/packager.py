"""
Packager module for the Marketing Agency Studio.
Formats SEO Markdown articles with frontmatter, Schema.org JSON-LD,
internal linking matrices, and omni-channel distribution guides.
"""

from __future__ import annotations

import json
import os
from typing import Any

from solvent.marketing.models import (
    CompetitorTeardown,
    DistributionAsset,
    MarketingArticle,
    MarketingArtifact,
    MarketingJob,
    MarketingPackage,
)


class MarketingPackager:
    """
    Bundles marketing assets into production deliverables:
    - Markdown articles with YAML frontmatter
    - Schema.org JSON-LD structured data files
    - Internal linking matrix (CSV and Markdown)
    - Social and email distribution playbook
    - Competitor teardown dossier
    - JSON manifest
    """

    def generate_linking_matrix_csv(
        self,
        articles: list[MarketingArticle],
    ) -> str:
        """Generates a CSV mapping target keywords to article slugs and linking anchors."""
        lines = ["Slug,Title,Target Keyword,Tier,Inbound Links Target,Outbound Links Target"]
        pillar_slug = articles[0].slug if articles else "index"
        for a in articles:
            inbound = "All Spokes" if a.slug == pillar_slug else f"Pillar ({pillar_slug})"
            outbound = f"Pillar ({pillar_slug})" if a.slug != pillar_slug else "All Supporting Spokes"
            lines.append(f'"{a.slug}","{a.title}","{a.target_keyword}","{a.content_tier.value}","{inbound}","{outbound}"')
        return "\n".join(lines)

    def generate_linking_matrix_markdown(
        self,
        articles: list[MarketingArticle],
    ) -> str:
        """Generates a visual Markdown table for the topic cluster architecture."""
        lines = [
            "# Master SEO Topic Cluster & Internal Linking Matrix",
            "",
            "| Slug | Title | Target Keyword | Tier | Linking Target |",
            "| :--- | :--- | :--- | :--- | :--- |",
        ]
        pillar_slug = articles[0].slug if articles else "index"
        for a in articles:
            target = "Hub (Pillar)" if a.slug == pillar_slug else f"Link to `{pillar_slug}`"
            lines.append(f"| `{a.slug}` | {a.title} | **{a.target_keyword}** | {a.content_tier.value.upper()} | {target} |")
        lines.append("")
        return "\n".join(lines)

    def package_bundle(
        self,
        job: MarketingJob,
        articles: list[MarketingArticle],
        distribution_assets: list[DistributionAsset],
        teardown: CompetitorTeardown | None = None,
        output_dir: str | None = None,
    ) -> MarketingPackage:
        """
        Assembles all generated marketing assets and saves them to disk.
        """
        artifacts: list[MarketingArtifact] = []
        manifest_files: list[dict[str, Any]] = []

        if output_dir:
            os.makedirs(output_dir, exist_ok=True)

        total_word_count = sum(a.word_count for a in articles)

        # 1. Package Each Article (Markdown with YAML frontmatter + JSON-LD)
        for article in articles:
            frontmatter = (
                f"---\n"
                f'title: "{article.title}"\n'
                f'slug: "{article.slug}"\n'
                f'target_keyword: "{article.target_keyword}"\n'
                f'meta_description: "{article.meta_description}"\n'
                f"reading_time_min: {article.reading_time_min}\n"
                f"word_count: {article.word_count}\n"
                f'content_tier: "{article.content_tier.value}"\n'
                f"---\n\n"
            )
            full_content = frontmatter + article.markdown_body
            art_filename = f"{article.slug}.md"
            art_path = None
            if output_dir:
                art_path = os.path.join(output_dir, art_filename)
                with open(art_path, "w", encoding="utf-8") as f:
                    f.write(full_content)

            art_artifact = MarketingArtifact(
                filename=art_filename,
                media_type="text/markdown",
                content_str=full_content,
                file_path=art_path,
                size_bytes=len(full_content.encode("utf-8")),
            )
            artifacts.append(art_artifact)
            manifest_files.append({
                "type": "article_markdown",
                "filename": art_filename,
                "tier": article.content_tier.value,
                "word_count": article.word_count,
                "size_bytes": art_artifact.size_bytes,
            })

            # Save standalone Schema JSON-LD
            schema_filename = f"{article.slug}_schema.json"
            schema_str = json.dumps(article.schema_json_ld, indent=2)
            schema_path = None
            if output_dir:
                schema_path = os.path.join(output_dir, schema_filename)
                with open(schema_path, "w", encoding="utf-8") as f:
                    f.write(schema_str)

            schema_artifact = MarketingArtifact(
                filename=schema_filename,
                media_type="application/ld+json",
                content_str=schema_str,
                file_path=schema_path,
                size_bytes=len(schema_str.encode("utf-8")),
            )
            artifacts.append(schema_artifact)
            manifest_files.append({
                "type": "schema_json_ld",
                "filename": schema_filename,
                "size_bytes": schema_artifact.size_bytes,
            })

        # 2. Package Linking Matrix
        matrix_csv = self.generate_linking_matrix_csv(articles)
        matrix_filename = f"{job.id}_linking_matrix.csv"
        matrix_path = None
        if output_dir:
            matrix_path = os.path.join(output_dir, matrix_filename)
            with open(matrix_path, "w", encoding="utf-8") as f:
                f.write(matrix_csv)

        matrix_artifact = MarketingArtifact(
            filename=matrix_filename,
            media_type="text/csv",
            content_str=matrix_csv,
            file_path=matrix_path,
            size_bytes=len(matrix_csv.encode("utf-8")),
        )
        artifacts.append(matrix_artifact)
        manifest_files.append({
            "type": "linking_matrix",
            "filename": matrix_filename,
            "size_bytes": matrix_artifact.size_bytes,
        })

        # 3. Package Omni-Channel Social & Email Distribution Playbook
        if distribution_assets:
            dist_lines = [
                f"# Omni-Channel Distribution Playbook for {job.title}",
                f"**Target Audience:** {job.target_audience}",
                "",
                "---",
                "",
            ]
            for asset in distribution_assets:
                dist_lines.extend([
                    f"## 📱 Channel: {asset.channel.upper()} — {asset.title}",
                    "",
                    "```text",
                    asset.content,
                    "```",
                    "",
                    "---",
                    "",
                ])
            dist_content = "\n".join(dist_lines)
            dist_filename = f"{job.id}_distribution_playbook.md"
            dist_path = None
            if output_dir:
                dist_path = os.path.join(output_dir, dist_filename)
                with open(dist_path, "w", encoding="utf-8") as f:
                    f.write(dist_content)

            dist_artifact = MarketingArtifact(
                filename=dist_filename,
                media_type="text/markdown",
                content_str=dist_content,
                file_path=dist_path,
                size_bytes=len(dist_content.encode("utf-8")),
            )
            artifacts.append(dist_artifact)
            manifest_files.append({
                "type": "distribution_playbook",
                "filename": dist_filename,
                "size_bytes": dist_artifact.size_bytes,
            })

        # 4. Package Competitor Teardown Dossier (if requested)
        if teardown:
            td_lines = [
                f"# Competitor Teardown & Counter-Positioning Dossier: {teardown.competitor_name}",
                f"**Domain:** `{teardown.domain}`",
                "",
                "---",
                "",
                "## 1. Value Proposition & Moat Vulnerabilities",
                f"{teardown.value_prop_gap}",
                "",
                "## 2. Pricing Model Critique",
                f"{teardown.pricing_model_critique}",
                "",
                "## 3. High-Value Organic Keyword Vulnerabilities",
            ]
            for kw in teardown.organic_keyword_vulnerabilities:
                td_lines.append(f"- 🎯 *Target Keyword Opportunity:* `{kw}`")
            td_lines.extend([
                "",
                "## 4. Recommended Counter-Positioning Strategy",
                f"{teardown.recommended_counter_strategy}",
                "",
            ])
            td_content = "\n".join(td_lines)
            td_filename = f"{job.id}_competitor_teardown.md"
            td_path = None
            if output_dir:
                td_path = os.path.join(output_dir, td_filename)
                with open(td_path, "w", encoding="utf-8") as f:
                    f.write(td_content)

            td_artifact = MarketingArtifact(
                filename=td_filename,
                media_type="text/markdown",
                content_str=td_content,
                file_path=td_path,
                size_bytes=len(td_content.encode("utf-8")),
            )
            artifacts.append(td_artifact)
            manifest_files.append({
                "type": "competitor_teardown",
                "filename": td_filename,
                "size_bytes": td_artifact.size_bytes,
            })

        # Manifest
        manifest = {
            "job_id": job.id,
            "title": job.title,
            "campaign_type": job.campaign_type.value,
            "article_count": len(articles),
            "total_word_count": total_word_count,
            "files": manifest_files,
        }

        if output_dir:
            manifest_path = os.path.join(output_dir, f"{job.id}_manifest.json")
            with open(manifest_path, "w", encoding="utf-8") as f:
                json.dump(manifest, f, indent=2)

        return MarketingPackage(
            job_id=job.id,
            title=job.title,
            campaign_type=job.campaign_type,
            artifacts=tuple(artifacts),
            manifest=manifest,
            article_count=len(articles),
            total_word_count=total_word_count,
            total_processing_time_ms=920,
        )
