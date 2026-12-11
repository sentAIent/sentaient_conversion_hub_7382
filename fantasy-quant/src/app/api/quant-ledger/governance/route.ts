import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import { FeatureWeightVector } from '@/lib/quant/modelGovernanceEngine';
import {
  evaluateAndMaybePromoteChallenger,
  getQuantLedgerStore,
} from '@/lib/quant/quantLedgerStore';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const dryRun = body.dryRun !== false; // Preview mode by default; live commit requires admin auth

    if (!dryRun) {
      const auth = await requireAdminSession(request);
      if (!auth.ok) return auth.response;
    }

    const store = getQuantLedgerStore();
    const baseWeights = store.shadowChallenger.weights;
    const candidateWeights: FeatureWeightVector = {
      ...baseWeights,
      ...(body.candidateWeights || {}),
    };

    const liveSampleSize = Number(
      body.liveSampleSize ?? store.shadowChallenger.liveMetrics.sampleBets
    );
    const completedGames = Number(
      body.completedGames ?? store.shadowChallenger.liveMetrics.completedGames
    );
    const meanBrierDiff = Number(
      body.meanBrierDiff ??
        Math.round(
          (store.championModel.liveMetrics.brierScore -
            store.shadowChallenger.liveMetrics.brierScore) *
            10000
        ) / 10000
    );
    const stdBrierDiff = Number(body.stdBrierDiff ?? 0.032);
    const fantasyMaeImprovement = Number(
      body.fantasyMaeImprovement ??
        Math.round(
          (store.championModel.liveMetrics.fantasyMaePpr -
            store.shadowChallenger.liveMetrics.fantasyMaePpr) *
            100
        ) / 100
    );
    const daysSinceLastPromotion =
      body.daysSinceLastPromotion !== undefined
        ? Number(body.daysSinceLastPromotion)
        : undefined;

    const result = evaluateAndMaybePromoteChallenger(
      {
        proposalId: body.proposalId,
        targetVersion: String(body.targetVersion || store.shadowChallenger.version),
        candidateWeights,
        liveSampleSize,
        completedGames,
        meanBrierDiff,
        stdBrierDiff,
        fantasyMaeImprovement,
        daysSinceLastPromotion,
        nowIso: new Date().toISOString(),
      },
      { dryRun }
    );

    let persisted = false;
    if (!dryRun) {
      try {
        const supabase = getServiceSupabase();
        if (supabase) {
          await supabase.from('quant_model_change_logs').upsert(
            {
              proposal_id: result.changeLogEntry.proposalId,
              from_version: result.changeLogEntry.fromVersion,
              to_version: result.changeLogEntry.toVersion,
              verdict: result.changeLogEntry.verdict,
              gate_results: result.evaluation.gates,
              weight_diffs: result.changeLogEntry.weightDiffs,
              hypothesis_stats: result.changeLogEntry.hypothesisStats,
              post_change_performance: result.changeLogEntry.postChangeTracking,
              rationale: result.changeLogEntry.rationale,
            },
            { onConflict: 'proposal_id' }
          );

          if (result.promoted) {
            await supabase.from('quant_model_versions').upsert(
              {
                version: result.championModel.version,
                status: 'CHAMPION',
                feature_weights: result.championModel.weights,
                promoted_at: result.championModel.promotedAt,
                cooldown_until: result.championModel.cooldownUntil,
                baseline_metrics: result.championModel.baselineMetrics,
                live_metrics: result.championModel.liveMetrics,
              },
              { onConflict: 'version' }
            );
          }
          persisted = true;
        }
      } catch (err) {
        console.warn('Supabase governance persistence skipped:', err);
      }
    }

    return NextResponse.json({
      status: 'success',
      dryRun,
      persisted,
      ...result,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Governance evaluation failed' },
      { status: 500 }
    );
  }
}
