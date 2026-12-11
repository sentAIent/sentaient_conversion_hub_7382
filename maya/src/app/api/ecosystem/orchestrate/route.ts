import { NextRequest, NextResponse } from 'next/server';
import {
  hasInstitutionalOrAdminAccess,
  orchestrateEcosystemGoal,
  type SentAIentAppId,
} from '@/lib/ecosystem-orchestrator';
import { recordEnterpriseAuditEvent } from '@/lib/enterprise-agent';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const goal = String(body?.goal || '').trim();
    const userTier = String(body?.userTier || 'free');
    const explicitAppIds = Array.isArray(body?.explicitAppIds)
      ? (body.explicitAppIds as SentAIentAppId[])
      : undefined;
    const context = typeof body?.context === 'string' ? body.context : undefined;

    if (!goal) {
      return NextResponse.json({ error: 'goal is required' }, { status: 400 });
    }

    if (!hasInstitutionalOrAdminAccess(userTier)) {
      return NextResponse.json(
        {
          error: 'Institutional or Admin access required for cross-app orchestration.',
          authorized: false,
        },
        { status: 403 }
      );
    }

    const result = await orchestrateEcosystemGoal({
      goal,
      userTier,
      explicitAppIds,
      context,
      skipRemoteApi: true,
    });

    recordEnterpriseAuditEvent(String(body?.tenantId || 'institutional'), 'interaction', {
      orchestrationId: result.orchestrationId,
      appsUsed: result.appsUsed,
    });

    return NextResponse.json({
      ...result,
      source: 'live-api',
    });
  } catch {
    return NextResponse.json({ error: 'Orchestration request failed' }, { status: 500 });
  }
}
