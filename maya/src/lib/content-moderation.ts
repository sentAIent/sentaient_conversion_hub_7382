/**
 * AI Content Moderation & User Reporting Flow
 * Satisfies Apple App Store Guideline 1.2 & Google Play AI-Generated Content Policy.
 */

export type ContentReportReason =
  | 'inappropriate_or_nsfw'
  | 'harassment_or_hate'
  | 'harmful_advice'
  | 'hallucination_or_spam'
  | 'other';

export interface AiContentReport {
  id: string;
  messageId: string;
  reason: ContentReportReason;
  details?: string;
  excerpt?: string;
  createdAt: string;
  syncedToServer: boolean;
}

const REPORT_STORAGE_KEY = 'maya_ai_content_reports_v1';

export function loadReportedAiContent(): AiContentReport[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(REPORT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function submitAiContentReport(input: {
  messageId: string;
  reason: ContentReportReason;
  details?: string;
  excerpt?: string;
}): Promise<AiContentReport> {
  const report: AiContentReport = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    messageId: input.messageId,
    reason: input.reason,
    details: input.details?.trim(),
    excerpt: input.excerpt?.slice(0, 240),
    createdAt: new Date().toISOString(),
    syncedToServer: false,
  };

  try {
    const res = await fetch('/api/report-content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
    });
    if (res.ok) {
      report.syncedToServer = true;
    }
  } catch {
    // Offline / static export fallback: persisted locally below
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const existing = loadReportedAiContent();
      window.localStorage.setItem(
        REPORT_STORAGE_KEY,
        JSON.stringify([report, ...existing].slice(0, 100))
      );
    } catch {}
  }

  return report;
}
