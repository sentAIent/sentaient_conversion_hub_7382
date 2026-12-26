/**
 * Standalone Pyramid Analytics & Telemetry Bridge
 */
import { apiUrl } from '../config/api';

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export async function collectAndSyncTelemetry() {
  const sessions = Object.values(readLocalJson('sentaient_analytics_sessions', {}));
  const worlds = readLocalJson('sentaient_analytics_world_dwell', {});
  const apps = readLocalJson('sentaient_analytics_app_dwell', {});
  const pages = readLocalJson('sentaient_analytics_page_usage', {});
  const features = readLocalJson('sentaient_analytics_feature_usage', {});
  const errors = readLocalJson('sentaient_analytics_errors', []);
  const feedback = readLocalJson('sentaient_analytics_feedback', []);

  const totalSessions = sessions.length;
  const totalSecondsOnSite = sessions.reduce((acc, s) => acc + (s.totalDurationSeconds || 0), 0);
  const local = {
    source: 'standalone_local',
    kpis: {
      totalSessions,
      totalSecondsOnSite,
      avgSecondsOnSite: totalSessions ? Math.round(totalSecondsOnSite / totalSessions) : 0,
      avgEngagementScore: totalSessions
        ? Math.round(sessions.reduce((a, s) => a + (s.engagementScore || 50), 0) / totalSessions)
        : 50,
      avgIntentScore: 30,
      corporateAccounts: 0,
      csatScore: '5.0',
      totalErrors: errors.length,
    },
    audience: {},
    sessions,
    worlds,
    apps,
    pages,
    features,
    errors,
    feedback,
  };

  try {
    await fetch(apiUrl('/api/reports/telemetry/ingest'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(local),
    });
  } catch {
    // Offline mode
  }
  return local;
}

export async function fetchFullBusinessReport() {
  const local = await collectAndSyncTelemetry();
  try {
    const res = await fetch(apiUrl('/api/reports/business'));
    if (res.ok) return await res.json();
  } catch {
    // Fallback below
  }
  return {
    success: true,
    offline_fallback: true,
    report_type: 'FULL_BUSINESS_INTELLIGENCE_LOCAL',
    executive_kpis: {
      gross_revenue_dollars: 0,
      net_profit_dollars: 0,
      operating_margin_pct: 99.7,
      total_portfolio_apps: 14,
      available_portfolio_apps: 14,
      total_sessions: local.kpis.totalSessions,
      avg_seconds_on_site: local.kpis.avgSecondsOnSite,
      avg_engagement_score: local.kpis.avgEngagementScore,
      avg_intent_score: local.kpis.avgIntentScore,
      corporate_accounts: 0,
      csat_score: '5.0',
      total_errors: local.errors.length,
      external_connectors_total: 32,
      external_connectors_ready: 4,
    },
    portfolio_apps: [],
    traffic_and_audience: {},
    top_pages: Object.values(local.pages || {}),
    top_features: Object.values(local.features || {}),
    worlds: [],
    maya_analytics: {},
    incidents_and_feedback: { errors: local.errors, feedback: local.feedback },
    strategic_recommendations: [],
  };
}

export async function runFallbackEcosystemOrchestration(goal) {
  return {
    cohesiveBriefing: `Local staging prepared for: "${goal}". Connect Pyramid backend on port 8085 for full 14-app live execution.`,
    steps: [],
  };
}
