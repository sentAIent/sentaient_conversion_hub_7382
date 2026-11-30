import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORY_BENCHMARKS } from './categoryBenchmarks.mjs';
import { loadCatalog } from './stripeManager.mjs';
import { COMPETITIVE_DATA_PART_1 } from './competitiveDataPart1.mjs';
import { COMPETITIVE_DATA_PART_2 } from './competitiveDataPart2.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CUSTOM_COMPETITORS_FILE = path.join(__dirname, 'competitive-custom.json');

export const PLATFORM_PILLAR_DEFS = [
  { key: 'localAi', label: 'Zero-Cost Local / Offline AI Inference (WebGPU / ONNX)' },
  { key: 'mobileNative', label: 'Native iOS + Android Store Companion Apps' },
  { key: 'multiAgent', label: 'Autonomous Multi-Agent / Workflow Execution' },
  { key: 'apiWebhooks', label: 'Self-Serve API, MCP & Webhook Extensibility' },
  { key: 'securityRls', label: 'Row-Level Security, Audit Trail & Zero-Retention Privacy' },
  { key: 'flatPredictable', label: 'Predictable Flat-Rate Pricing (Zero Surprise Token/ACU Tax)' },
];

const APP_ORDER = [
  'matrix',
  'sentaient-web',
  'autopilot',
  'fantasy-quant',
  'pyramid',
  'liquid',
  'contango',
  'icebreaker',
  'maya',
  'legaleagle',
  'lightspeed',
  'sphinx',
  'elevate',
  'mindwave',
  'interstellar',
];

function loadCustomCompetitors() {
  if (!fs.existsSync(CUSTOM_COMPETITORS_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(CUSTOM_COMPETITORS_FILE, 'utf8'));
  } catch {
    return {};
  }
}

export function addCustomCompetitor({ appId, competitor }) {
  if (!appId || !competitor?.name) throw new Error('appId and competitor.name are required');
  const current = loadCustomCompetitors();
  const list = Array.isArray(current[appId]) ? current[appId] : [];
  const newEntry = {
    id: `custom_${Date.now()}`,
    name: String(competitor.name).trim(),
    tagline: String(competitor.tagline || 'Custom Tracked Competitor').trim(),
    website: String(competitor.website || '').trim(),
    scale: String(competitor.scale || 'Tracked Rival').trim(),
    billingModel: String(competitor.billingModel || 'Subscription').trim(),
    tcoFormula: {
      baseMonthly: Number(competitor.baseMonthly) || 0,
      perSeatMonthly: Number(competitor.perSeatMonthly) || 49,
      minSeats: Math.max(1, Number(competitor.minSeats) || 1),
      overagePerSeat: Number(competitor.overagePerSeat) || 0,
    },
    tiers: Array.isArray(competitor.tiers) && competitor.tiers.length > 0
      ? competitor.tiers
      : [
          {
            name: 'Standard Pro',
            price: `$${Number(competitor.perSeatMonthly) || 49} / mo`,
            cadence: 'Monthly',
            quota: String(competitor.quota || 'Standard plan'),
            notes: String(competitor.notes || ''),
          },
        ],
    platformScores: competitor.platformScores || {
      localAi: 'none',
      mobileNative: 'partial',
      multiAgent: 'partial',
      apiWebhooks: 'partial',
      securityRls: 'partial',
      flatPredictable: 'partial',
    },
    benchmarkScores: Array.isArray(competitor.benchmarkScores) ? competitor.benchmarkScores : [],
    strengths: Array.isArray(competitor.strengths) ? competitor.strengths : [String(competitor.strengths || 'Established category presence')],
    weaknesses: Array.isArray(competitor.weaknesses) ? competitor.weaknesses : [String(competitor.weaknesses || 'Higher TCO / narrower scope')],
    winWedge: String(competitor.winWedge || 'Unified AI ecosystem, predictable pricing & local-first privacy.'),
    isCustom: true,
  };
  const updated = { ...current, [appId]: [...list, newEntry] };
  fs.writeFileSync(CUSTOM_COMPETITORS_FILE, JSON.stringify(updated, null, 2));
  return newEntry;
}

function scoreNumeric(code) {
  if (code === 'full' || code === true) return 1;
  if (code === 'addon' || code === 'enterprise' || code === 'partial') return 0.5;
  return 0;
}

const APP_PACKAGING_MAP = {
  matrix: {
    proKey: 'app_matrix_pro',
    premiumKey: 'app_matrix_premium',
    enterpriseKey: 'app_matrix_enterprise',
    bundle1: { key: 'bundle_devops_duo', apps: [{ name: 'Matrix', sku: 'app_matrix_pro' }, { name: 'LightSpeed', sku: 'app_lightspeed_pro' }] },
    bundle2: { key: 'stack_enterprise_infra', apps: [{ name: 'Matrix', sku: 'app_matrix_pro' }, { name: 'LightSpeed', sku: 'app_lightspeed_pro' }, { name: 'Sphinx', sku: 'app_sphinx_pro' }, { name: 'Legal Eagle', sku: 'app_legaleagle_pro' }] },
  },
  'sentaient-web': {
    proKey: 'app_sentaient_pro',
    premiumKey: 'app_sentaient_premium',
    enterpriseKey: 'app_sentaient_enterprise',
    bundle1: { key: 'bundle_growth_duo', apps: [{ name: 'AutoPilot', sku: 'app_autopilot_pro' }, { name: 'Maya', sku: 'app_maya_pro' }] },
    bundle2: { key: 'stack_autonomous_founder', apps: [{ name: 'AutoPilot', sku: 'app_autopilot_pro' }, { name: 'Maya', sku: 'app_maya_pro' }, { name: 'Pyramid', sku: 'app_pyramid_pro' }, { name: 'Legal Eagle', sku: 'app_legaleagle_pro' }] },
  },
  autopilot: {
    proKey: 'app_autopilot_pro',
    premiumKey: 'app_autopilot_premium',
    enterpriseKey: 'app_autopilot_enterprise',
    bundle1: { key: 'bundle_growth_duo', apps: [{ name: 'AutoPilot', sku: 'app_autopilot_pro' }, { name: 'Maya', sku: 'app_maya_pro' }] },
    bundle2: { key: 'stack_autonomous_founder', apps: [{ name: 'AutoPilot', sku: 'app_autopilot_pro' }, { name: 'Maya', sku: 'app_maya_pro' }, { name: 'Pyramid', sku: 'app_pyramid_pro' }, { name: 'Legal Eagle', sku: 'app_legaleagle_pro' }] },
  },
  'fantasy-quant': {
    proKey: 'app_fantasy_quant_pro',
    premiumKey: 'app_fantasy_quant_premium',
    enterpriseKey: 'app_fantasy_quant_enterprise',
    bundle1: { key: 'bundle_scifi_trio', apps: [{ name: 'FantasyQuant', sku: 'app_fantasy_quant_pro' }, { name: 'Interstellar', sku: 'app_interstellar_pro' }, { name: 'MindWave', sku: 'app_mindwave_pro' }] },
    bundle2: { key: 'stack_quant_finance', apps: [{ name: 'FantasyQuant', sku: 'app_fantasy_quant_pro' }, { name: 'Contango', sku: 'app_contango_pro' }, { name: 'Liquid', sku: 'app_liquid_pro' }] },
  },
  pyramid: {
    proKey: 'app_pyramid_pro',
    premiumKey: 'app_pyramid_premium',
    enterpriseKey: 'app_pyramid_enterprise',
    bundle1: { key: 'bundle_exec_duo', apps: [{ name: 'Pyramid', sku: 'app_pyramid_pro' }, { name: 'Legal Eagle', sku: 'app_legaleagle_pro' }] },
    bundle2: { key: 'stack_autonomous_founder', apps: [{ name: 'Pyramid', sku: 'app_pyramid_pro' }, { name: 'AutoPilot', sku: 'app_autopilot_pro' }, { name: 'Maya', sku: 'app_maya_pro' }, { name: 'Legal Eagle', sku: 'app_legaleagle_pro' }] },
  },
  liquid: {
    proKey: 'app_liquid_pro',
    premiumKey: 'app_liquid_premium',
    enterpriseKey: 'app_liquid_enterprise',
    bundle1: { key: 'bundle_quant_duo', apps: [{ name: 'Liquid', sku: 'app_liquid_pro' }, { name: 'Contango', sku: 'app_contango_pro' }] },
    bundle2: { key: 'stack_quant_finance', apps: [{ name: 'Liquid', sku: 'app_liquid_pro' }, { name: 'Contango', sku: 'app_contango_pro' }, { name: 'FantasyQuant', sku: 'app_fantasy_quant_pro' }] },
  },
  contango: {
    proKey: 'app_contango_pro',
    premiumKey: 'app_contango_premium',
    enterpriseKey: 'app_contango_enterprise',
    bundle1: { key: 'bundle_quant_duo', apps: [{ name: 'Contango', sku: 'app_contango_pro' }, { name: 'Liquid', sku: 'app_liquid_pro' }] },
    bundle2: { key: 'stack_quant_finance', apps: [{ name: 'Contango', sku: 'app_contango_pro' }, { name: 'Liquid', sku: 'app_liquid_pro' }, { name: 'FantasyQuant', sku: 'app_fantasy_quant_pro' }] },
  },
  icebreaker: {
    proKey: 'app_icebreaker_pro',
    premiumKey: 'app_icebreaker_premium',
    enterpriseKey: 'app_icebreaker_enterprise',
    bundle1: { key: 'bundle_social_trio', apps: [{ name: 'Icebreaker', sku: 'app_icebreaker_pro' }, { name: 'Maya', sku: 'app_maya_pro' }, { name: 'AutoPilot', sku: 'app_autopilot_pro' }] },
    bundle2: { key: 'stack_peak_human', apps: [{ name: 'Icebreaker', sku: 'app_icebreaker_pro' }, { name: 'MindWave', sku: 'app_mindwave_pro' }, { name: 'Elevate', sku: 'app_elevate_pro' }, { name: 'Interstellar', sku: 'app_interstellar_pro' }] },
  },
  maya: {
    proKey: 'app_maya_pro',
    premiumKey: 'app_maya_premium',
    enterpriseKey: 'app_maya_enterprise',
    bundle1: { key: 'bundle_growth_duo', apps: [{ name: 'Maya', sku: 'app_maya_pro' }, { name: 'AutoPilot', sku: 'app_autopilot_pro' }] },
    bundle2: { key: 'stack_autonomous_founder', apps: [{ name: 'Maya', sku: 'app_maya_pro' }, { name: 'AutoPilot', sku: 'app_autopilot_pro' }, { name: 'Pyramid', sku: 'app_pyramid_pro' }, { name: 'Legal Eagle', sku: 'app_legaleagle_pro' }] },
  },
  legaleagle: {
    proKey: 'app_legaleagle_pro',
    premiumKey: 'app_legaleagle_premium',
    enterpriseKey: 'app_legaleagle_enterprise',
    bundle1: { key: 'bundle_geospatial_duo', apps: [{ name: 'Legal Eagle', sku: 'app_legaleagle_pro' }, { name: 'Sphinx', sku: 'app_sphinx_pro' }] },
    bundle2: { key: 'stack_real_estate', apps: [{ name: 'Legal Eagle', sku: 'app_legaleagle_pro' }, { name: 'Sphinx', sku: 'app_sphinx_pro' }, { name: 'Liquid', sku: 'app_liquid_pro' }, { name: 'Maya', sku: 'app_maya_pro' }] },
  },
  lightspeed: {
    proKey: 'app_lightspeed_pro',
    premiumKey: 'app_lightspeed_premium',
    enterpriseKey: 'app_lightspeed_enterprise',
    bundle1: { key: 'bundle_devops_duo', apps: [{ name: 'LightSpeed', sku: 'app_lightspeed_pro' }, { name: 'Matrix', sku: 'app_matrix_pro' }] },
    bundle2: { key: 'stack_enterprise_infra', apps: [{ name: 'LightSpeed', sku: 'app_lightspeed_pro' }, { name: 'Matrix', sku: 'app_matrix_pro' }, { name: 'Sphinx', sku: 'app_sphinx_pro' }, { name: 'Legal Eagle', sku: 'app_legaleagle_pro' }] },
  },
  sphinx: {
    proKey: 'app_sphinx_pro',
    premiumKey: 'app_sphinx_premium',
    enterpriseKey: 'app_sphinx_enterprise',
    bundle1: { key: 'bundle_geospatial_duo', apps: [{ name: 'Sphinx', sku: 'app_sphinx_pro' }, { name: 'Legal Eagle', sku: 'app_legaleagle_pro' }] },
    bundle2: { key: 'stack_real_estate', apps: [{ name: 'Sphinx', sku: 'app_sphinx_pro' }, { name: 'Legal Eagle', sku: 'app_legaleagle_pro' }, { name: 'Liquid', sku: 'app_liquid_pro' }, { name: 'Maya', sku: 'app_maya_pro' }] },
  },
  elevate: {
    proKey: 'app_elevate_pro',
    premiumKey: 'app_elevate_premium',
    enterpriseKey: 'app_elevate_enterprise',
    bundle1: { key: 'bundle_flow_duo', apps: [{ name: 'Elevate', sku: 'app_elevate_pro' }, { name: 'MindWave', sku: 'app_mindwave_pro' }] },
    bundle2: { key: 'stack_peak_human', apps: [{ name: 'Elevate', sku: 'app_elevate_pro' }, { name: 'MindWave', sku: 'app_mindwave_pro' }, { name: 'Icebreaker', sku: 'app_icebreaker_pro' }, { name: 'Interstellar', sku: 'app_interstellar_pro' }] },
  },
  mindwave: {
    proKey: 'app_mindwave_pro',
    premiumKey: 'app_mindwave_premium',
    enterpriseKey: 'app_mindwave_enterprise',
    bundle1: { key: 'bundle_flow_duo', apps: [{ name: 'MindWave', sku: 'app_mindwave_pro' }, { name: 'Elevate', sku: 'app_elevate_pro' }] },
    bundle2: { key: 'stack_peak_human', apps: [{ name: 'MindWave', sku: 'app_mindwave_pro' }, { name: 'Elevate', sku: 'app_elevate_pro' }, { name: 'Icebreaker', sku: 'app_icebreaker_pro' }, { name: 'Interstellar', sku: 'app_interstellar_pro' }] },
  },
  interstellar: {
    proKey: 'app_interstellar_pro',
    premiumKey: 'app_interstellar_premium',
    enterpriseKey: 'app_interstellar_enterprise',
    bundle1: { key: 'bundle_scifi_trio', apps: [{ name: 'Interstellar', sku: 'app_interstellar_pro' }, { name: 'FantasyQuant', sku: 'app_fantasy_quant_pro' }, { name: 'MindWave', sku: 'app_mindwave_pro' }] },
    bundle2: { key: 'stack_peak_human', apps: [{ name: 'Interstellar', sku: 'app_interstellar_pro' }, { name: 'MindWave', sku: 'app_mindwave_pro' }, { name: 'Elevate', sku: 'app_elevate_pro' }, { name: 'Icebreaker', sku: 'app_icebreaker_pro' }] },
  },
};

function buildBundleOption(bundleDef, catalog, optionLabel) {
  if (!bundleDef || !catalog[bundleDef.key]) return null;
  const sku = catalog[bundleDef.key];
  const bundlePrice = Number(sku.price) || 0;
  const standaloneSum = Math.round(
    bundleDef.apps.reduce((sum, a) => sum + (Number(catalog[a.sku]?.price) || 0), 0) * 100
  ) / 100;
  const savingsPct = standaloneSum > bundlePrice ? Math.round(((standaloneSum - bundlePrice) / standaloneSum) * 100) : 0;
  return {
    optionLabel,
    skuKey: sku.key,
    name: sku.name,
    appCount: bundleDef.apps.length,
    includedApps: bundleDef.apps.map((a) => a.name),
    price: `$${bundlePrice} / ${sku.interval || 'mo'}`,
    rawPrice: bundlePrice,
    standaloneSum,
    savingsPct,
    cadence: `Monthly Unified SSO Passport (or $${Number((bundlePrice * 0.8).toFixed(2))}/mo billed annually)`,
    quota: sku.description,
    credits: sku.credits || 0,
  };
}

export function getCompetitiveIntelligence({ portfolioApps = null } = {}) {
  const allData = { ...COMPETITIVE_DATA_PART_1, ...COMPETITIVE_DATA_PART_2 };
  const catalog = loadCatalog();
  const customMap = loadCustomCompetitors();
  const readinessByApp = new Map();
  if (Array.isArray(portfolioApps)) {
    for (const a of portfolioApps) readinessByApp.set(a.id, a);
  }

  const verticals = APP_ORDER.map((appId) => {
    const base = allData[appId];
    if (!base) return null;

    const pkgMap = APP_PACKAGING_MAP[appId] || APP_PACKAGING_MAP.matrix;
    const proSku = catalog[pkgMap.proKey] || { price: base.ourTcoModel.baseMonthly, name: `${base.shortName} Pro`, interval: 'month' };
    const premSku = catalog[pkgMap.premiumKey] || { price: Math.round(Number(proSku.price) * 2.4), name: `${base.shortName} Premium`, interval: 'month' };
    const entSku = catalog[pkgMap.enterpriseKey] || { price: Math.round(Number(proSku.price) * 7), name: `${base.shortName} Enterprise`, interval: 'month' };

    const proMonthly = Number(proSku.price);
    const premiumMonthly = Number(premSku.price);
    const enterpriseMonthly = Number(entSku.price);

    const benchmarkSpec = CATEGORY_BENCHMARKS[appId] || CATEGORY_BENCHMARKS['sentaient-web'];
    const liveEval = readinessByApp.get(appId) || null;
    const liveBenchSection = liveEval?.sections?.find((s) => s.id === 'competitive_benchmark') || null;

    // Row 1: Strictly Single-App Standalone Ladder (Free -> Pro -> Premium -> Enterprise)
    const ourTiers = [
      {
        ...base.ourFreeTier,
        tierBadge: 'FREE',
      },
      {
        tierBadge: 'PRO • 1 SEAT',
        name: proSku.name,
        price: `$${proMonthly} / ${proSku.interval || 'mo'}`,
        cadence: `$${Number((proMonthly * 0.8).toFixed(2))}/mo billed annually (Save 20%)`,
        quota: proSku.description,
        notes: `SKU: ${pkgMap.proKey}`,
        skuKey: pkgMap.proKey,
        rawPrice: proMonthly,
      },
      {
        tierBadge: 'PREMIUM • UP TO 5 SEATS',
        name: premSku.name,
        price: `$${premiumMonthly} / ${premSku.interval || 'mo'}`,
        cadence: `$${Number((premiumMonthly * 0.8).toFixed(2))}/mo billed annually (Save 20%)`,
        quota: premSku.description,
        notes: `SKU: ${pkgMap.premiumKey}`,
        skuKey: pkgMap.premiumKey,
        rawPrice: premiumMonthly,
      },
      {
        tierBadge: 'ENTERPRISE • 15+ SEATS & VPC',
        name: entSku.name,
        price: `$${enterpriseMonthly} / ${entSku.interval || 'mo'}`,
        cadence: 'Monthly or Annual SLA Contract',
        quota: entSku.description,
        notes: `SKU: ${pkgMap.enterpriseKey}`,
        skuKey: pkgMap.enterpriseKey,
        rawPrice: enterpriseMonthly,
      },
    ];

    // Row 2: Separate Multi-App Bundle Options (Option 1: 2–3 Apps, Option 2: 3–4 Apps)
    const ourBundles = [
      buildBundleOption(pkgMap.bundle1, catalog, 'Bundle Option 1 • Core 2–3 Apps'),
      buildBundleOption(pkgMap.bundle2, catalog, 'Bundle Option 2 • Suite 3–4 Apps'),
    ].filter(Boolean);

    const mergedCompetitors = [...base.competitors, ...(customMap[appId] || [])];

    // Build unified 16-row feature comparison matrix (10 category SOTA + 6 platform pillars)
    const verticalFeatureRows = benchmarkSpec.checks.map((chk, idx) => {
      const liveItem = liveBenchSection?.items?.[idx];
      const ourStatus = liveItem ? (liveItem.done ? 'full' : 'partial') : 'full';
      const byCompetitor = {};
      for (const comp of mergedCompetitors) {
        byCompetitor[comp.id] = comp.benchmarkScores?.[idx] || 'partial';
      }
      return {
        id: `bench_${idx}`,
        group: 'Category SOTA Capability',
        label: chk.label.replace(/\s*\(vs\..*?\)\s*$/, ''),
        benchmarkTag: (chk.label.match(/\(vs\.\s*([^)]+)\)/) || [])[1] || '',
        ourStatus,
        ourDetail: liveItem?.detail || 'Verified in architecture',
        competitors: byCompetitor,
      };
    });

    const platformFeatureRows = PLATFORM_PILLAR_DEFS.map((p) => {
      const byCompetitor = {};
      for (const comp of mergedCompetitors) {
        byCompetitor[comp.id] = comp.platformScores?.[p.key] || 'partial';
      }
      return {
        id: `plat_${p.key}`,
        group: 'Platform & Monetization Moat',
        label: p.label,
        benchmarkTag: '2026 Enterprise Standard',
        ourStatus: 'full',
        ourDetail: 'Native in sentAIent ecosystem',
        competitors: byCompetitor,
      };
    });

    const featureRows = [...verticalFeatureRows, ...platformFeatureRows];

    const ourTotalPoints = featureRows.reduce((acc, r) => acc + scoreNumeric(r.ourStatus), 0);
    const ourFeatureScorePct = Math.round((ourTotalPoints / featureRows.length) * 100);

    const enrichedCompetitors = mergedCompetitors.map((comp) => {
      const pts = featureRows.reduce((acc, r) => acc + scoreNumeric(r.competitors[comp.id]), 0);
      return {
        ...comp,
        featureScorePct: Math.round((pts / featureRows.length) * 100),
      };
    });

    const ourAdjustedTco = {
      tierStepped: true,
      proMonthly,
      premiumMonthly,
      enterpriseMonthly,
      extraSeatAbove20: Math.max(4, Math.round(enterpriseMonthly / 25)),
    };

    return {
      id: base.id,
      shortName: base.shortName,
      appName: base.appName,
      spaceTitle: base.spaceTitle,
      skuKey: pkgMap.proKey,
      premiumSkuKey: pkgMap.premiumKey,
      enterpriseSkuKey: pkgMap.enterpriseKey,
      proMonthlyPrice: proMonthly,
      premiumMonthlyPrice: premiumMonthly,
      enterpriseMonthlyPrice: enterpriseMonthly,
      readinessPct: liveEval?.overallPercentage ?? null,
      marketSummary: base.marketSummary,
      ourTeamNote: base.ourTeamNote,
      ourTiers,
      ourBundles,
      ourTcoModel: ourAdjustedTco,
      competitorCount: enrichedCompetitors.length,
      ourFeatureScorePct,
      competitors: enrichedCompetitors,
      featureRows,
    };
  }).filter(Boolean);

  return {
    generatedAt: new Date().toISOString(),
    totalVerticals: verticals.length,
    totalTrackedCompetitors: verticals.reduce((acc, v) => acc + v.competitorCount, 0),
    verticals,
  };
}
