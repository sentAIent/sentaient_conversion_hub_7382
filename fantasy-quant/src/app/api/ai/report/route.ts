import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';

interface ModerationReport {
  id: string;
  timestamp: string;
  contentSnippet: string;
  reason: string;
  status: string;
  persisted?: boolean;
}

const globalForReports = globalThis as unknown as {
  __fqAiReports?: ModerationReport[];
};

if (!globalForReports.__fqAiReports) {
  globalForReports.__fqAiReports = [];
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const contentSnippet = String(body.contentSnippet || '').slice(0, 300);
    const reason = String(body.reason || 'Inaccurate or inappropriate AI output').slice(0, 200);

    let report: ModerationReport = {
      id: `rep-${Date.now()}`,
      timestamp: new Date().toISOString(),
      contentSnippet,
      reason,
      status: 'RECEIVED_FOR_MODERATION',
      persisted: false,
    };

    try {
      const supabase = getServiceSupabase();
      if (supabase) {
        const { data, error } = await supabase
          .from('ai_moderation_reports')
          .insert({
            content_snippet: contentSnippet,
            reason,
            status: 'RECEIVED_FOR_MODERATION',
          })
          .select('id, created_at')
          .single();
        if (!error && data) {
          report = {
            ...report,
            id: data.id,
            timestamp: data.created_at,
            persisted: true,
          };
        }
      }
    } catch {
      // Fallback to in-memory cache when offline
    }

    globalForReports.__fqAiReports!.unshift(report);
    return NextResponse.json({ success: true, report });
  } catch {
    return NextResponse.json({ error: 'Failed to submit AI moderation report' }, { status: 400 });
  }
}

export async function GET() {
  try {
    const supabase = getServiceSupabase();
    if (supabase) {
      const { data, error } = await supabase
        .from('ai_moderation_reports')
        .select('id, created_at, content_snippet, reason, status')
        .order('created_at', { ascending: false })
        .limit(50);
      if (!error && data) {
        return NextResponse.json({
          reports: data.map((r) => ({
            id: r.id,
            timestamp: r.created_at,
            contentSnippet: r.content_snippet,
            reason: r.reason,
            status: r.status,
            persisted: true,
          })),
        });
      }
    }
  } catch {
    // Fallback to memory cache
  }
  return NextResponse.json({ reports: globalForReports.__fqAiReports || [] });
}
