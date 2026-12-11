import { describe, it, expect, beforeEach } from 'vitest';
import {
  SENTAIENT_ECOSYSTEM_APPS,
  hasPaidTier,
  hasInstitutionalOrAdminAccess,
  selectAppsForGoal,
  orchestrateEcosystemGoal,
  loadOrchestrationHistory,
  clearOrchestrationHistory,
  buildInstitutionalOrchestratorPrompt,
} from '@/lib/ecosystem-orchestrator';

describe('Institutional Multi-App Ecosystem Orchestrator', () => {
  beforeEach(() => {
    if (typeof window === 'undefined') {
      const store = new Map<string, string>();
      (globalThis as Record<string, unknown>).window = {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            store.set(k, String(v));
          },
          removeItem: (k: string) => {
            store.delete(k);
          },
        },
      };
    }
    clearOrchestrationHistory();
  });

  it('enforces paid and institutional/admin tier access controls', () => {
    expect(hasPaidTier('free')).toBe(false);
    expect(hasPaidTier('pro')).toBe(true);
    expect(hasPaidTier('ultra')).toBe(true);
    expect(hasPaidTier('institutional')).toBe(true);
    expect(hasPaidTier('admin')).toBe(true);

    expect(hasInstitutionalOrAdminAccess('free')).toBe(false);
    expect(hasInstitutionalOrAdminAccess('pro')).toBe(false);
    expect(hasInstitutionalOrAdminAccess('ultra')).toBe(false);
    expect(hasInstitutionalOrAdminAccess('institutional')).toBe(true);
    expect(hasInstitutionalOrAdminAccess('admin')).toBe(true);
  });

  it('denies cross-app execution for non-institutional/non-admin tiers', async () => {
    for (const deniedTier of ['free', 'pro', 'ultra'] as const) {
      const result = await orchestrateEcosystemGoal({
        goal: 'Review NDA contract and hedge equity portfolio',
        userTier: deniedTier,
        skipRemoteApi: true,
      });
      expect(result.authorized).toBe(false);
      expect(result.steps).toEqual([]);
      expect(result.appsUsed).toEqual([]);
    }
  });

  it('includes all 14 active sentAIent apps and excludes excluded legacy items', () => {
    expect(SENTAIENT_ECOSYSTEM_APPS).toHaveLength(14);
    const ids = SENTAIENT_ECOSYSTEM_APPS.map((a) => a.id);
    expect(ids).toEqual([
      'legal',
      'contango',
      'fantasy',
      'autopilot',
      'liquid',
      'sphinx',
      'pyramid',
      'matrix',
      'lightspeed',
      'maya',
      'mindwave',
      'elevate',
      'icebreaker',
      'interstellar',
    ]);
    const serialized = JSON.stringify(SENTAIENT_ECOSYSTEM_APPS).toLowerCase();
    expect(serialized).not.toContain('cloveh2o');
  });

  it('routes single-app domain goals accurately', () => {
    expect(
      selectAppsForGoal('Review this SaaS MSA contract liability clause').map((a) => a.id)
    ).toContain('legal');
    expect(
      selectAppsForGoal('Analyze VIX options term structure and equity volatility').map((a) => a.id)
    ).toContain('contango');
    expect(
      selectAppsForGoal('Rank PPR fantasy football waiver pickups for my quarterback').map((a) => a.id)
    ).toContain('fantasy');
    expect(
      selectAppsForGoal('Create an SEO topic cluster and high conversion marketing campaign').map((a) => a.id)
    ).toContain('autopilot');
  });

  it('chains compound multi-app goals cohesively across related apps', async () => {
    const reResult = await orchestrateEcosystemGoal({
      goal: 'Evaluate multifamily real estate parcel cap rate, audit the lease contract, and model tax cashflow',
      userTier: 'institutional',
      skipRemoteApi: true,
    });
    expect(reResult.authorized).toBe(true);
    expect(reResult.appsUsed).toContain('sphinx');
    expect(reResult.appsUsed).toContain('legal');
    expect(reResult.appsUsed).toContain('liquid');
    expect(reResult.steps.length).toBeGreaterThanOrEqual(3);

    const fantasyResult = await orchestrateEcosystemGoal({
      goal: 'Optimize my fantasy football PPR lineup with Kelly bankroll sizing',
      userTier: 'admin',
      skipRemoteApi: true,
    });
    expect(fantasyResult.authorized).toBe(true);
    expect(fantasyResult.appsUsed).toContain('fantasy');
    expect(fantasyResult.appsUsed).toContain('contango');
    expect(fantasyResult.appsUsed).toContain('liquid');

    const marketingResult = await orchestrateEcosystemGoal({
      goal: 'Launch an ad marketing campaign with strict legal compliance disclosure checks',
      userTier: 'institutional',
      skipRemoteApi: true,
    });
    expect(marketingResult.authorized).toBe(true);
    expect(marketingResult.appsUsed).toContain('autopilot');
    expect(marketingResult.appsUsed).toContain('legal');
  });

  it('persists orchestration history and clears cleanly', async () => {
    await orchestrateEcosystemGoal({
      goal: 'Audit SOC2 zero-trust CSP latency posture',
      userTier: 'admin',
      skipRemoteApi: true,
    });
    const history = loadOrchestrationHistory();
    expect(history).toHaveLength(1);
    expect(history[0].appsUsed).toContain('lightspeed');

    clearOrchestrationHistory();
    expect(loadOrchestrationHistory()).toHaveLength(0);
  });

  it('injects system prompt instructions only for institutional and admin tiers', () => {
    expect(buildInstitutionalOrchestratorPrompt('free')).toBe('');
    expect(buildInstitutionalOrchestratorPrompt('pro')).toBe('');
    const adminPrompt = buildInstitutionalOrchestratorPrompt('admin');
    expect(adminPrompt).toContain('Legal Eagle');
    expect(adminPrompt).toContain('Contango Quant');
    expect(adminPrompt).toContain('FantasyQuant');
    expect(adminPrompt).toContain('Autopilot');
  });
});
