"""
Pyramid Business & 14-App Intelligence Reporting Engine
=======================================================
Unifies consolidated financials, treasury escrow, 14-app mesh diagnostics,
live traffic & audience analytics, page-by-page dwell, feature-by-feature
engagement, Maya concierge turn logs, error incidents, CSAT feedback, and
external integration health into comprehensive executive reports and exports.
"""

from __future__ import annotations

import csv
import html as html_lib
import io
import json
import time
from typing import Any, Dict, List, Optional


class BusinessIntelligenceEngine:
    """Generates full business reports, per-app deep dives, traffic/feature audits, and exports."""

    # Path prefix mapping to attribute page traffic accurately across all 14 apps
    PAGE_PREFIX_TO_APP = {
        "/legaleagle": "legaleagle",
        "/legal": "legaleagle",
        "/autopilot": "autopilot",
        "/ai-solutions-experience-center": "autopilot",
        "/liquid": "finance_app",
        "/contango": "lim_quant",
        "/maya": "maya_concierge",
        "/embed/maya": "maya_concierge",
        "/matrix": "agent_studio",
        "/agent-studio": "agent_studio",
        "/lightspeed": "lightspeed",
        "/sphinx": "sphinx_security",
        "/fantasyquant": "fantasy_quant",
        "/mindwave": "mindwave",
        "/elevate": "elevate",
        "/landing": "elevate",
        "/icebreaker": "icebreaker",
        "/icebusiness": "icebreaker",
        "/iceadmin": "icebreaker",
        "/interstellar": "interstellar",
        "/pyramid": "pyramid",
        "/admin": "pyramid",
        "/analytics": "pyramid",
    }

    def __init__(
        self,
        coordinator,
        finance_bridge,
        orchestrator,
        integrations_hub,
        policy_engine,
        dispute_vault,
        policy_radar,
    ):
        self.coordinator = coordinator
        self.finance_bridge = finance_bridge
        self.orchestrator = orchestrator
        self.integrations_hub = integrations_hub
        self.policy_engine = policy_engine
        self.dispute_vault = dispute_vault
        self.policy_radar = policy_radar

        self.ingested_snapshots: List[Dict[str, Any]] = []
        self.latest_telemetry: Dict[str, Any] = {
            "source": "internal_baseline",
            "kpis": {
                "totalSessions": 0,
                "totalSecondsOnSite": 0,
                "avgSecondsOnSite": 0,
                "avgEngagementScore": 0,
                "avgIntentScore": 0,
                "highIntentSessions": 0,
                "corporateAccounts": 0,
                "csatScore": "5.0",
                "totalErrors": 0,
                "totalFeedback": 0,
            },
            "audience": {},
            "worlds": {},
            "apps": {},
            "pages": {},
            "features": {},
            "mayaByApp": {},
            "errors": [],
            "feedback": [],
            "sessions": [],
        }

    def _infer_app_for_page(self, path: str, explicit_app: Optional[str] = None) -> str:
        if explicit_app:
            resolved = self.coordinator.app_mesh.resolve_app_id(explicit_app)
            if resolved in self.coordinator.app_mesh.apps:
                return resolved
        clean = str(path or "/").lower().split("?")[0]
        for prefix, app_id in self.PAGE_PREFIX_TO_APP.items():
            if clean.startswith(prefix):
                return app_id
        return "pyramid"

    def ingest_telemetry_snapshot(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Ingests live frontend ComprehensiveAnalytics or Supabase analytics telemetry."""
        data = dict(payload or {})
        self.ingested_snapshots.append({"ts": time.time(), "source": data.get("source", "browser")})
        if len(self.ingested_snapshots) > 50:
            self.ingested_snapshots = self.ingested_snapshots[-50:]

        # Merge pages & derive page breakdown from sessions if needed
        pages: Dict[str, Dict[str, Any]] = dict(data.get("pages") or {})
        for sess in data.get("sessions", []):
            entry = sess.get("entryPath") or "/"
            visited = (sess.get("behavioral") or {}).get("pagesVisited") or [entry]
            dur = int(sess.get("totalDurationSeconds") or 0)
            scroll = int((sess.get("behavioral") or {}).get("maxScrollDepthPct") or 0)
            rage = int(sess.get("rageClicksDetected") or 0)
            for p_path in visited:
                p_rec = pages.setdefault(
                    p_path,
                    {
                        "path": p_path,
                        "app": self._infer_app_for_page(p_path),
                        "visits": 0,
                        "totalSeconds": 0,
                        "avgSeconds": 0,
                        "maxScrollPct": 0,
                        "rageClicks": 0,
                    },
                )
                p_rec["visits"] += 1
                p_rec["totalSeconds"] += round(dur / max(1, len(visited)))
                p_rec["avgSeconds"] = round(p_rec["totalSeconds"] / max(1, p_rec["visits"]))
                p_rec["maxScrollPct"] = max(p_rec.get("maxScrollPct", 0), scroll)
                p_rec["rageClicks"] += rage

        for p_path, p_rec in pages.items():
            p_rec.setdefault("path", p_path)
            p_rec["app"] = self._infer_app_for_page(p_path, p_rec.get("app"))

        self.latest_telemetry = {
            "source": data.get("source", "browser"),
            "ingested_at": time.time(),
            "kpis": {**self.latest_telemetry["kpis"], **(data.get("kpis") or {})},
            "audience": data.get("audience") or self.latest_telemetry["audience"],
            "worlds": data.get("worlds") or self.latest_telemetry["worlds"],
            "apps": data.get("apps") or self.latest_telemetry["apps"],
            "pages": pages,
            "features": data.get("features") or self.latest_telemetry["features"],
            "mayaByApp": data.get("mayaByApp") or self.latest_telemetry["mayaByApp"],
            "errors": data.get("errors") or [],
            "feedback": data.get("feedback") or [],
            "sessions": (data.get("sessions") or [])[:100],
        }
        return {
            "success": True,
            "ingested_at": self.latest_telemetry["ingested_at"],
            "pages_tracked": len(pages),
            "features_tracked": len(self.latest_telemetry["features"]),
            "sessions_tracked": len(self.latest_telemetry["sessions"]),
        }

    def _normalize_app_analytics(self, canonical_app_id: str) -> Dict[str, Any]:
        """Collects traffic, pages, features, errors, and Maya metrics for a single canonical app."""
        mesh = self.coordinator.app_mesh
        app_spec = mesh.apps[canonical_app_id]
        match_keys = {canonical_app_id.lower()} | {a.lower() for a in app_spec.aliases}

        raw_apps = self.latest_telemetry.get("apps") or {}
        visits = 0
        total_seconds = 0
        for key, stat in raw_apps.items():
            if mesh.resolve_app_id(key) == canonical_app_id or str(key).lower() in match_keys:
                visits += int(stat.get("visitCount", 0))
                total_seconds += int(stat.get("totalSeconds", 0))

        pages_list = []
        for p_path, p_stat in (self.latest_telemetry.get("pages") or {}).items():
            owner = self._infer_app_for_page(p_path, p_stat.get("app"))
            if owner == canonical_app_id:
                pages_list.append({**p_stat, "path": p_path, "app": canonical_app_id})
        pages_list.sort(key=lambda x: x.get("visits", 0), reverse=True)

        features_list = []
        feature_actions = 0
        for feat in (self.latest_telemetry.get("features") or {}).values():
            f_app = mesh.resolve_app_id(str(feat.get("app", "")))
            if f_app == canonical_app_id or str(feat.get("app", "")).lower() in match_keys:
                cnt = int(feat.get("count", 0))
                feature_actions += cnt
                features_list.append({"feature": feat.get("feature", "interaction"), "count": cnt})
        features_list.sort(key=lambda x: x["count"], reverse=True)

        maya_turns = 0
        maya_latency = 0
        maya_topics: List[str] = []
        for m_key, m_stat in (self.latest_telemetry.get("mayaByApp") or {}).items():
            if mesh.resolve_app_id(m_key) == canonical_app_id or str(m_key).lower() in match_keys:
                maya_turns += int(m_stat.get("turns", 0))
                maya_latency = int(m_stat.get("avgLatencyMs", maya_latency))
                maya_topics.extend(m_stat.get("topics") or [])

        app_errors = [
            err for err in (self.latest_telemetry.get("errors") or [])
            if mesh.resolve_app_id(str(err.get("app") or err.get("world") or "")) == canonical_app_id
        ]
        app_feedback = [
            fb for fb in (self.latest_telemetry.get("feedback") or [])
            if mesh.resolve_app_id(str(fb.get("app") or "")) == canonical_app_id
        ]

        return {
            "visits": visits,
            "total_seconds": total_seconds,
            "avg_seconds": round(total_seconds / visits) if visits > 0 else 0,
            "pages": pages_list,
            "features": features_list,
            "feature_actions_count": feature_actions,
            "maya_turns": maya_turns,
            "maya_avg_latency_ms": maya_latency,
            "maya_topics": maya_topics[:10],
            "errors": app_errors,
            "error_count": len(app_errors),
            "feedback": app_feedback,
        }

    def generate_full_business_report(self) -> Dict[str, Any]:
        """Builds a complete 360-degree business, financial, 14-app, traffic, page & feature report."""
        pl = self.finance_bridge.get_consolidated_pl()
        cash_flow = self.finance_bridge.get_13_week_cash_flow()
        vault_summary = self.coordinator.vault.get_vault_summary()
        mesh_status = self.coordinator.app_mesh.get_mesh_status()
        integrations = self.integrations_hub.get_catalog()
        fleet_tel = self.orchestrator.get_fleet_telemetry()
        tel = self.latest_telemetry
        kpis = tel.get("kpis") or {}

        revenue_by_app = pl.get("revenue_by_app") or {}
        portfolio_apps: List[Dict[str, Any]] = []
        for aid, app_info in mesh_status["apps"].items():
            usage = self._normalize_app_analytics(aid)
            # Match revenue across canonical ID and aliases
            rev_dollars = float(revenue_by_app.get(aid, 0.0))
            for alias in app_info.get("aliases", []):
                rev_dollars += float(revenue_by_app.get(alias, 0.0))

            portfolio_apps.append({
                "app_id": aid,
                "app_name": app_info["app_name"],
                "category": app_info["category"],
                "route_url": app_info.get("route_url", ""),
                "is_available": app_info["is_available"],
                "jobs_dispatched": app_info["total_jobs_dispatched"],
                "attributed_revenue_dollars": round(rev_dollars, 2),
                "visits": usage["visits"],
                "total_dwell_seconds": usage["total_seconds"],
                "pages_count": len(usage["pages"]),
                "feature_actions_count": usage["feature_actions_count"],
                "maya_turns": usage["maya_turns"],
                "error_count": usage["error_count"],
                "health_status": "ATTENTION" if usage["error_count"] > 0 else ("ONLINE" if app_info["is_available"] else "OFFLINE"),
            })

        traffic_report = self.generate_traffic_and_feature_report()
        pending_approvals = [r for r in self.policy_engine.list_queue() if r.get("status") == "pending"]

        # Strategic recommendations derived from live numbers
        recommendations: List[Dict[str, str]] = []
        error_apps = [a["app_name"] for a in portfolio_apps if a["error_count"] > 0]
        if error_apps:
            recommendations.append({
                "priority": "HIGH",
                "area": "Reliability",
                "title": f"Resolve {sum(a['error_count'] for a in portfolio_apps)} runtime error(s) in {', '.join(error_apps)}",
                "action": "Route error trace to Matrix Code Engine + LightSpeed security gate.",
            })
        if pending_approvals:
            recommendations.append({
                "priority": "HIGH",
                "area": "Governance",
                "title": f"{len(pending_approvals)} sensitive business action(s) awaiting human sign-off",
                "action": "Review Policy Gates queue inside Pyramid or approve directly via Maya.",
            })
        unconfigured = integrations["total_connectors"] - integrations["configured_count"]
        if unconfigured > 0:
            recommendations.append({
                "priority": "MEDIUM",
                "area": "API Automation",
                "title": f"Connect remaining {unconfigured} external API credentials (Plaid, Mercury, QuickBooks, Gusto, HubSpot)",
                "action": "Add BYOK tokens in Pyramid Integrations Hub for full autonomous execution.",
            })
        recommendations.append({
            "priority": "GROWTH",
            "area": "Cross-App Funnel",
            "title": "Trigger Autopilot + Maya outreach on high-intent sessions",
            "action": f"Operating margin is {pl['operating_margin_pct']}%; allocate growth buffer to highest-dwell apps.",
        })

        return {
            "report_type": "FULL_BUSINESS_INTELLIGENCE",
            "generated_at": time.time(),
            "executive_kpis": {
                "gross_revenue_dollars": pl["gross_revenue_dollars"],
                "net_profit_dollars": pl["net_profit_dollars"],
                "operating_margin_pct": pl["operating_margin_pct"],
                "treasury_balance_dollars": round(self.coordinator.treasury.balance_cents() / 100.0, 2),
                "projected_13_week_cash_dollars": cash_flow[-1]["ending_cash_balance"] if cash_flow else 0.0,
                "tax_escrow_dollars": round(vault_summary.get("tax_escrow_cents", 0) / 100.0, 2),
                "total_portfolio_apps": mesh_status["total_connected_apps"],
                "available_portfolio_apps": mesh_status["available_apps_count"],
                "total_sessions": kpis.get("totalSessions", 0),
                "avg_seconds_on_site": kpis.get("avgSecondsOnSite", 0),
                "avg_engagement_score": kpis.get("avgEngagementScore", 0),
                "avg_intent_score": kpis.get("avgIntentScore", 0),
                "corporate_accounts": kpis.get("corporateAccounts", 0),
                "csat_score": kpis.get("csatScore", "5.0"),
                "total_errors": len(tel.get("errors") or []),
                "pending_approvals_count": len(pending_approvals),
                "external_connectors_total": integrations["total_connectors"],
                "external_connectors_ready": integrations["configured_count"],
            },
            "financials": {
                "consolidated_pl": pl,
                "cash_flow_13_week": cash_flow,
                "vault": vault_summary,
            },
            "portfolio_apps": portfolio_apps,
            "traffic_and_audience": traffic_report["audience"],
            "top_pages": traffic_report["pages"],
            "top_features": traffic_report["features"],
            "worlds": traffic_report["worlds"],
            "maya_analytics": traffic_report["maya_by_app"],
            "incidents_and_feedback": {
                "errors": (tel.get("errors") or [])[:25],
                "feedback": (tel.get("feedback") or [])[:25],
            },
            "compliance_and_governance": {
                "policy_radar_status": "ALIGNED_2026",
                "dispute_defense_manifests_count": len(self.dispute_vault.manifests),
                "pending_approvals": pending_approvals,
                "daemon_services_count": len(fleet_tel.get("services", [])),
            },
            "strategic_recommendations": recommendations,
        }

    def generate_app_deep_dive(self, app_id: str) -> Dict[str, Any]:
        """Generates a deep-dive report for any of the 14 portfolio apps down to page & feature."""
        canonical = self.coordinator.app_mesh.resolve_app_id(app_id)
        diag = self.coordinator.app_mesh.get_app_diagnostics(canonical)
        if not diag.get("found"):
            return {"found": False, "error": f"App '{app_id}' not found in 14-app portfolio."}

        usage = self._normalize_app_analytics(canonical)
        pl = self.finance_bridge.get_consolidated_pl()
        rev_by_app = pl.get("revenue_by_app") or {}
        rev_dollars = float(rev_by_app.get(canonical, 0.0))
        for alias in diag.get("aliases", []):
            rev_dollars += float(rev_by_app.get(alias, 0.0))

        related_connectors = [
            {"id": c["id"], "name": c["name"], "domain": c["domain_label"], "configured": c["configured"]}
            for c in self.integrations_hub.get_catalog()["connectors"]
            if c["owning_app"] == canonical
        ]

        return {
            "found": True,
            "report_type": "SINGLE_APP_DEEP_DIVE",
            "generated_at": time.time(),
            "app": diag,
            "financials": {
                "attributed_revenue_dollars": round(rev_dollars, 2),
                "jobs_dispatched": diag["total_jobs_dispatched"],
            },
            "traffic_and_engagement": {
                "visits": usage["visits"],
                "total_dwell_seconds": usage["total_seconds"],
                "avg_dwell_seconds": usage["avg_seconds"],
                "maya_turns": usage["maya_turns"],
                "maya_avg_latency_ms": usage["maya_avg_latency_ms"],
                "maya_top_topics": usage["maya_topics"],
            },
            "pages": usage["pages"],
            "features": usage["features"],
            "incidents": usage["errors"],
            "feedback": usage["feedback"],
            "linked_external_apis": related_connectors,
        }

    def generate_traffic_and_feature_report(self) -> Dict[str, Any]:
        """Generates granular user traffic, page-by-page, feature-by-feature & world report."""
        tel = self.latest_telemetry
        raw_features = list((tel.get("features") or {}).values())
        total_feat_actions = sum(int(f.get("count", 0)) for f in raw_features) or 1
        features_sorted = sorted(
            [
                {
                    "app": self.coordinator.app_mesh.resolve_app_id(str(f.get("app", "global"))),
                    "feature": str(f.get("feature", "event")),
                    "count": int(f.get("count", 0)),
                    "share_pct": round((int(f.get("count", 0)) / total_feat_actions) * 100.0, 1),
                }
                for f in raw_features
            ],
            key=lambda x: x["count"],
            reverse=True,
        )

        pages_sorted = sorted(
            list((tel.get("pages") or {}).values()),
            key=lambda x: x.get("visits", 0),
            reverse=True,
        )

        worlds_sorted = sorted(
            [
                {
                    "world": w_name,
                    "total_seconds": int(stat.get("totalSeconds", 0)),
                    "visit_count": int(stat.get("visitCount", 0)),
                    "avg_seconds": int(stat.get("avgSeconds", 0)),
                }
                for w_name, stat in (tel.get("worlds") or {}).items()
            ],
            key=lambda x: x["total_seconds"],
            reverse=True,
        )

        return {
            "report_type": "TRAFFIC_PAGES_AND_FEATURES",
            "generated_at": time.time(),
            "kpis": tel.get("kpis") or {},
            "audience": tel.get("audience") or {},
            "pages": pages_sorted,
            "features": features_sorted,
            "worlds": worlds_sorted,
            "maya_by_app": tel.get("mayaByApp") or {},
        }

    def export_report(
        self,
        report_type: str = "business",
        fmt: str = "markdown",
        app_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Exports any report as markdown, json, csv, or html."""
        if report_type == "app" and app_id:
            payload = self.generate_app_deep_dive(app_id)
        elif report_type == "traffic":
            payload = self.generate_traffic_and_feature_report()
        else:
            payload = self.generate_full_business_report()

        fmt_clean = (fmt or "markdown").lower()
        if fmt_clean == "json":
            return {"format": "json", "content": json.dumps(payload, indent=2, default=str)}

        if fmt_clean == "csv":
            buf = io.StringIO()
            writer = csv.writer(buf)
            if "portfolio_apps" in payload:
                writer.writerow(["app_id", "app_name", "category", "route_url", "available", "visits", "dwell_seconds", "feature_actions", "revenue_dollars", "errors", "health"])
                for app in payload["portfolio_apps"]:
                    writer.writerow([
                        app["app_id"], app["app_name"], app["category"], app["route_url"],
                        app["is_available"], app["visits"], app["total_dwell_seconds"],
                        app["feature_actions_count"], app["attributed_revenue_dollars"],
                        app["error_count"], app["health_status"],
                    ])
            else:
                writer.writerow(["key", "value"])
                for k, v in payload.items():
                    writer.writerow([k, json.dumps(v, default=str)])
            return {"format": "csv", "content": buf.getvalue()}

        # Build Markdown representation first
        lines = [f"# sentAIent Pyramid Report ({payload.get('report_type', report_type)})", ""]
        if "executive_kpis" in payload:
            ek = payload["executive_kpis"]
            lines.extend([
                "## Executive KPIs",
                f"- **Consolidated Gross Revenue:** ${ek['gross_revenue_dollars']:,.2f}",
                f"- **Consolidated Net Profit:** ${ek['net_profit_dollars']:,.2f} ({ek['operating_margin_pct']}% margin)",
                f"- **Portfolio Apps Online:** {ek['available_portfolio_apps']}/{ek['total_portfolio_apps']}",
                f"- **Traffic Sessions:** {ek['total_sessions']} (Avg Dwell: {ek['avg_seconds_on_site']}s, CSAT: {ek['csat_score']})",
                f"- **External API Connectors:** {ek['external_connectors_ready']}/{ek['external_connectors_total']} ready",
                "",
                "## 14-App Portfolio Breakdown",
            ])
            for a in payload["portfolio_apps"]:
                lines.append(
                    f"- **{a['app_name']}** (`{a['app_id']}`) | Route: `{a['route_url']}` | Visits: {a['visits']} | Features: {a['feature_actions_count']} | Rev: ${a['attributed_revenue_dollars']:,.2f} | Health: {a['health_status']}"
                )
        elif "app" in payload:
            app_info = payload["app"]
            tr = payload["traffic_and_engagement"]
            lines.extend([
                f"## App Deep Dive: {app_info['app_name']} (`{app_info['app_id']}`)",
                f"- **Category:** {app_info['category']} | **Route:** `{app_info['route_url']}`",
                f"- **Visits:** {tr['visits']} | **Total Dwell:** {tr['total_dwell_seconds']}s | **Maya Turns:** {tr['maya_turns']}",
                f"- **Attributed Revenue:** ${payload['financials']['attributed_revenue_dollars']:,.2f}",
                "",
                "### Pages",
            ])
            for p in payload.get("pages", []):
                lines.append(f"- `{p['path']}` — {p['visits']} visits ({p['totalSeconds']}s)")
            lines.append("\n### Top Features")
            for f in payload.get("features", []):
                lines.append(f"- `{f['feature']}` — {f['count']} actions")
        else:
            lines.append(json.dumps(payload, indent=2, default=str))

        md_text = "\n".join(lines)
        if fmt_clean == "html":
            escaped = html_lib.escape(md_text).replace("\n", "<br/>")
            return {"format": "html", "content": f"<html><body style='font-family:sans-serif;background:#07090e;color:#e2e8f0;padding:24px;'>{escaped}</body></html>"}

        return {"format": "markdown", "content": md_text}
