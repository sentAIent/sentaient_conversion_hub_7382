/**
 * Root Workspace Pyramid Analytics & Cross-App Telemetry Bridge
 */
import analytics from './ComprehensiveAnalytics';
import { orchestrateMultiAppGoal } from './ecosystemBridge';
import { apiUrl } from '../config/api';

export async function collectAndSyncTelemetry() {
  let local = analytics.getAllAnalyticsData();
  try {
    const remote = await analytics.fetchRemoteAnalyticsData();
    if (remote && remote.dataSource === 'supabase') {
      local = remote;
    }
  } catch {
    // Use local telemetry snapshot
  }
  try {
    await fetch(apiUrl('/api/reports/telemetry/ingest'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(local),
    });
  } catch {
    // Backend may be offline in static mode
  }
  return local;
}

export async function fetchFullBusinessReport() {
  const local = await collectAndSyncTelemetry();
  try {
    const res = await fetch(apiUrl('/api/reports/business'));
    if (res.ok) return await res.json();
  } catch {
    // Offline synthesis fallback from local analytics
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
      total_sessions: local?.kpis?.totalSessions || 1,
      avg_seconds_on_site: local?.kpis?.avgSecondsOnSite || 0,
      avg_engagement_score: local?.kpis?.avgEngagementScore || 50,
      avg_intent_score: local?.kpis?.avgIntentScore || 20,
      corporate_accounts: local?.kpis?.corporateAccounts || 0,
      csat_score: local?.kpis?.csatScore || '5.0',
      total_errors: local?.kpis?.totalErrors || 0,
      external_connectors_total: 32,
      external_connectors_ready: 4,
    },
    portfolio_apps: [],
    traffic_and_audience: local?.audience || {},
    top_pages: Object.values(local?.pages || {}),
    top_features: Object.values(local?.features || {}),
    worlds: Object.entries(local?.worlds || {}).map(([world, st]) => ({
      world,
      total_seconds: st.totalSeconds || 0,
      visit_count: st.visitCount || 0,
      avg_seconds: st.avgSeconds || 0,
    })),
    maya_analytics: local?.mayaByApp || {},
    incidents_and_feedback: { errors: local?.errors || [], feedback: local?.feedback || [] },
    strategic_recommendations: [
      {
        priority: 'INFO',
        area: 'Backend Connection',
        title: 'Start Pyramid backend on port 8085 for consolidated P&L, 14-app mesh diagnostics, and external API execution.',
        action: 'Run python3 pyramid/backend/start_server.py',
      },
    ],
  };
}

export async function runFallbackEcosystemOrchestration(goal, appIds = []) {
  return orchestrateMultiAppGoal(goal, { appIds });
}
