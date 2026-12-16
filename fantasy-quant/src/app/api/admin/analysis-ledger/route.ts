import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import {
  DEFENSIVE_SYSTEM_PROFILES,
  type PredictabilityDelta,
  type ProfitabilityDelta,
  searchRunningTakeaways,
  type TakeawayCategory,
  type TakeawayChangeStage,
  type TakeawayDomainGroup,
  type TakeawaySeverity,
  type TakeawayStatus,
} from '@/lib/quant/adminComparisonLedgerEngine';
import {
  getAdminAnalysisLedgerState,
  getDiscrepancyReports,
  gradeAdminWeekendComparison,
  recordAdminTakeaway,
  setAdminTakeawayStatus,
} from '@/lib/quant/quantLedgerStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const state = getAdminAnalysisLedgerState();
  const searchResult = searchRunningTakeaways(state.runningTakeaways, {
    q: searchParams.get('q') || undefined,
    domainGroup: (searchParams.get('domainGroup') as TakeawayDomainGroup | 'ALL') || 'ALL',
    category: (searchParams.get('category') as TakeawayCategory | 'ALL') || 'ALL',
    severity: (searchParams.get('severity') as TakeawaySeverity | 'ALL') || 'ALL',
    status: (searchParams.get('status') as TakeawayStatus | 'ALL') || 'ALL',
    stage: (searchParams.get('stage') as TakeawayChangeStage | 'ALL') || 'ALL',
    sortBy:
      (searchParams.get('sortBy') as
        | 'RELEVANCE_THEN_RECENCY'
        | 'RECENCY'
        | 'SEVERITY'
        | 'ROI_IMPACT') || 'RELEVANCE_THEN_RECENCY',
  });

  return NextResponse.json({
    ok: true,
    adminOnly: true,
    searchResult,
    defensiveSystems: Object.values(DEFENSIVE_SYSTEM_PROFILES).sort(
      (a, b) => a.nflRank - b.nflRank
    ),
    discrepancyReports: getDiscrepancyReports({ isAdmin: true }),
    state,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      action?: 'add_takeaway' | 'update_takeaway_status' | 'grade_game_comparison';
      gameId?: string | null;
      domainGroup?: TakeawayDomainGroup;
      category?: TakeawayCategory;
      changeCommitStage?: TakeawayChangeStage;
      severity?: TakeawaySeverity;
      title?: string;
      observation?: string;
      rootCause?: string;
      quantEvidence?: string;
      actionRule?: string;
      v1VsV2Verdict?: string;
      tags?: string[];
      affectedFeatures?: string[];
      affectedModules?: string[];
      predictabilityDelta?: PredictabilityDelta;
      profitabilityDelta?: ProfitabilityDelta;
      takeawayId?: string;
      status?: TakeawayStatus;
      awayScore?: number;
      homeScore?: number;
      playerActuals?: Record<string, { actualPropValue?: number; actualPpr?: number }>;
      adminNotes?: string;
    };

    const action = body.action;
    const supabase = getServiceSupabase();

    if (action === 'add_takeaway') {
      if (!body.title?.trim() || !body.observation?.trim()) {
        return NextResponse.json(
          { error: 'title and observation are required for add_takeaway' },
          { status: 400 }
        );
      }

      const entry = recordAdminTakeaway({
        gameId: body.gameId || null,
        domainGroup: body.domainGroup,
        category: body.category || 'V1_VS_V2_POSTGAME_AUDIT',
        changeCommitStage: body.changeCommitStage,
        severity: body.severity || 'HIGH',
        title: body.title.trim(),
        observation: body.observation.trim(),
        rootCause: body.rootCause?.trim() || 'Logged directly from Admin Takeaways Console',
        quantEvidence: body.quantEvidence?.trim() || 'Week 14 live observation',
        actionRule: body.actionRule?.trim() || 'Track through shadow evaluation before weight vote',
        v1VsV2Verdict: body.v1VsV2Verdict?.trim() || 'ADMIN_LOGGED',
        tags: Array.isArray(body.tags) ? body.tags : undefined,
        affectedFeatures: Array.isArray(body.affectedFeatures) ? body.affectedFeatures : undefined,
        affectedModules: Array.isArray(body.affectedModules) ? body.affectedModules : undefined,
        predictabilityDelta: body.predictabilityDelta,
        profitabilityDelta: body.profitabilityDelta,
        createdBy: auth.userId,
      });

      if (supabase) {
        await supabase.from('quant_running_takeaways_ledger').upsert(
          {
            takeaway_id: entry.takeawayId,
            season: entry.season,
            week: entry.week,
            game_id: entry.gameId,
            domain_group: entry.domainGroup,
            category: entry.category,
            change_commit_stage: entry.changeCommitStage,
            severity: entry.severity,
            title: entry.title,
            observation: entry.observation,
            root_cause: entry.rootCause,
            quant_evidence: entry.quantEvidence,
            action_rule: entry.actionRule,
            v1_vs_v2_verdict: entry.v1VsV2Verdict,
            tags: entry.tags,
            affected_features: entry.affectedFeatures,
            affected_modules: entry.affectedModules,
            predictability_delta: entry.predictabilityDelta,
            profitability_delta: entry.profitabilityDelta,
            status: entry.status,
            created_by: entry.createdBy,
            updated_at: entry.updatedAtIso,
          },
          { onConflict: 'takeaway_id' }
        );
      }

      return NextResponse.json({
        ok: true,
        entry,
        state: getAdminAnalysisLedgerState(),
      });
    }

    if (action === 'update_takeaway_status') {
      if (!body.takeawayId || !body.status) {
        return NextResponse.json(
          { error: 'takeawayId and status are required' },
          { status: 400 }
        );
      }
      const updated = setAdminTakeawayStatus(body.takeawayId, body.status);
      if (!updated) {
        return NextResponse.json(
          { error: `Takeaway ${body.takeawayId} not found` },
          { status: 404 }
        );
      }
      if (supabase) {
        await supabase
          .from('quant_running_takeaways_ledger')
          .update({ status: updated.status, updated_at: updated.updatedAtIso })
          .eq('takeaway_id', updated.takeawayId);
      }

      return NextResponse.json({
        ok: true,
        updated,
        state: getAdminAnalysisLedgerState(),
      });
    }

    if (action === 'grade_game_comparison') {
      if (
        !body.gameId ||
        typeof body.awayScore !== 'number' ||
        typeof body.homeScore !== 'number'
      ) {
        return NextResponse.json(
          { error: 'gameId, awayScore, and homeScore are required' },
          { status: 400 }
        );
      }

      const graded = gradeAdminWeekendComparison({
        gameId: body.gameId,
        awayScore: body.awayScore,
        homeScore: body.homeScore,
        playerActuals: body.playerActuals,
        adminNotes: body.adminNotes,
      });

      const state = getAdminAnalysisLedgerState();
      if (supabase) {
        await supabase.from('quant_analysis_snapshots').upsert(
          [state.v1Snapshot, state.v2Snapshot].map((snap) => ({
            snapshot_id: snap.snapshotId,
            season: state.season,
            week: state.week,
            variant: snap.variant,
            locked_at: snap.lockedAtIso,
            methodology_notes: snap.methodologyNotes,
            schedule_json: snap.schedule,
            bets_json: snap.bets,
            fantasy_json: snap.fantasy,
            graded_summary_json: snap.scorecard,
          })),
          { onConflict: 'snapshot_id' }
        );
        await supabase.from('quant_running_takeaways_ledger').upsert(
          {
            takeaway_id: graded.newTakeaway.takeawayId,
            season: graded.newTakeaway.season,
            week: graded.newTakeaway.week,
            game_id: graded.newTakeaway.gameId,
            domain_group: graded.newTakeaway.domainGroup,
            category: graded.newTakeaway.category,
            change_commit_stage: graded.newTakeaway.changeCommitStage,
            severity: graded.newTakeaway.severity,
            title: graded.newTakeaway.title,
            observation: graded.newTakeaway.observation,
            root_cause: graded.newTakeaway.rootCause,
            quant_evidence: graded.newTakeaway.quantEvidence,
            action_rule: graded.newTakeaway.actionRule,
            v1_vs_v2_verdict: graded.newTakeaway.v1VsV2Verdict,
            tags: graded.newTakeaway.tags,
            affected_features: graded.newTakeaway.affectedFeatures,
            affected_modules: graded.newTakeaway.affectedModules,
            predictability_delta: graded.newTakeaway.predictabilityDelta,
            profitability_delta: graded.newTakeaway.profitabilityDelta,
            status: graded.newTakeaway.status,
            created_by: graded.newTakeaway.createdBy,
            updated_at: graded.newTakeaway.updatedAtIso,
          },
          { onConflict: 'takeaway_id' }
        );
      }

      return NextResponse.json({
        ok: true,
        graded,
        state,
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    console.error('Admin analysis ledger POST error:', err);
    return NextResponse.json(
      { error: 'Failed to update admin analysis comparison & takeaways ledger' },
      { status: 500 }
    );
  }
}
