/**
 * Tiered Video Studio Engine Registry.
 * Separates base near-free production engines (default: Overhauled Maya PBR Studio + Option 1
 * Multi-Scene Motion-Graphics) from explicit paid premium studio options (HeyGen, Hedra, Fal, Veo)
 * so premium APIs never trigger unapproved spend or silent paid fallbacks.
 */

export const STUDIO_VIDEO_ENGINES = [
  {
    id: 'maya_studio_pbr',
    tier: 'base',
    label: 'Maya PBR 3D Studio + Live Demo',
    description:
      'Near-free 30fps Three.js PMREM studio lighting, transparent alpha compositing, AvatarPresenceEngine micro-expressions & gestures, PCM phoneme lip-sync, mastered Gemini human voice, and live product walkthrough beats.',
    estimatedCostPerVideoUsd: 0.003,
    requiresApiKeys: [],
    fallbackEngineId: 'motion_product_demo',
    capabilities: ['pbr_lighting', 'alpha_composite', 'presence_gestures', 'pcm_lipsync', 'live_product_beats'],
  },
  {
    id: 'motion_product_demo',
    tier: 'base',
    label: 'Motion Graphics + Real Product Demo (Option 1)',
    description:
      'Multi-scene kinetic typography, reactive voice waveform, real browser product walkthroughs, and editorial end-card (selectable base engine & automatic WebGL fallback).',
    estimatedCostPerVideoUsd: 0.003,
    requiresApiKeys: [],
    fallbackEngineId: null,
    capabilities: ['kinetic_typography', 'waveform_orb', 'live_product_beats', 'visual_qa'],
  },
  {
    id: 'premium_heygen_avatar_iv',
    tier: 'premium',
    label: 'HeyGen Avatar IV Studio (Premium)',
    description: 'Broadcast photorealistic Photo Look or Digital Twin presenter via direct HeyGen API.',
    estimatedCostPerVideoUsd: 0.58,
    requiresApiKeys: ['HEYGEN_API_KEY'],
    fallbackEngineId: 'maya_studio_pbr',
    capabilities: ['photoreal_human', 'digital_twin', '1080p_native'],
  },
  {
    id: 'premium_hedra_char3',
    tier: 'premium',
    label: 'Hedra Character-3 Studio (Premium)',
    description: 'Expressive studio portrait presenter animation via direct Hedra Character-3 API.',
    estimatedCostPerVideoUsd: 0.75,
    requiresApiKeys: ['HEDRA_API_KEY'],
    fallbackEngineId: 'maya_studio_pbr',
    capabilities: ['photoreal_human', 'expressive_acting'],
  },
  {
    id: 'premium_fal_omnihuman',
    tier: 'premium',
    label: 'Fal.ai OmniHuman / Kling Avatar (Premium)',
    description: 'Full upper-body & hand-gesturing photorealistic human presenter via Fal.ai pay-as-you-go.',
    estimatedCostPerVideoUsd: 0.84,
    requiresApiKeys: ['FAL_KEY'],
    fallbackEngineId: 'maya_studio_pbr',
    capabilities: ['photoreal_human', 'upper_body_gestures'],
  },
  {
    id: 'premium_veo_cinema',
    tier: 'premium',
    label: 'Google Veo 3.1 Cinema B-Roll + Motion Demo (Premium)',
    description: 'Text-free Veo 3.1 Lite/Fast B-roll cuts blended with real browser product captures.',
    estimatedCostPerVideoUsd: 0.32,
    requiresApiKeys: ['GEMINI_API_KEY'],
    requiresOptInFlag: 'enableVeo',
    fallbackEngineId: 'maya_studio_pbr',
    capabilities: ['veo_cinema_broll', 'live_product_beats'],
  },
];

export const STUDIO_ENGINE_BY_ID = Object.fromEntries(STUDIO_VIDEO_ENGINES.map((e) => [e.id, e]));

function hasConfiguredKey(keyName, env) {
  const val = String(env?.[keyName] || '').trim();
  return Boolean(val && !/^(your[-_]|placeholder|xxx|null|undefined)/i.test(val));
}

/**
 * Resolves the active video studio engine cleanly.
 * Defaults to `maya_studio_pbr` (or `motion_product_demo` when `enableLocal3d` is false).
 * Premium tiers are only activated when explicitly requested AND credentials/opt-in are present.
 */
export function resolveStudioEngine({
  requestedEngine = 'auto',
  enableLocal3d = true,
  enableVeo = false,
  env = process.env,
} = {}) {
  const rawId = String(requestedEngine || 'auto').trim().toLowerCase();
  const baseDefaultId = enableLocal3d ? 'maya_studio_pbr' : 'motion_product_demo';

  if (!rawId || rawId === 'auto') {
    const def = STUDIO_ENGINE_BY_ID[baseDefaultId];
    return {
      ...def,
      ready: true,
      reason: enableLocal3d
        ? 'Default near-free Overhauled Maya PBR Studio active'
        : 'Base Motion + Real Product Demo engine active (--no-3d-avatar)',
    };
  }

  const candidate = STUDIO_ENGINE_BY_ID[rawId];
  if (!candidate) {
    const def = STUDIO_ENGINE_BY_ID[baseDefaultId];
    return {
      ...def,
      ready: true,
      reason: `Unknown engine "${rawId}"; using base engine ${def.id}`,
    };
  }

  if (candidate.tier === 'base') {
    if (candidate.id === 'maya_studio_pbr' && !enableLocal3d) {
      return {
        ...STUDIO_ENGINE_BY_ID.motion_product_demo,
        ready: true,
        reason: 'Switched to Option 1 base engine because local 3D was disabled',
      };
    }
    return {
      ...candidate,
      ready: true,
      reason: `Base engine ${candidate.id} selected`,
    };
  }

  const missingKeys = (candidate.requiresApiKeys || []).filter((k) => !hasConfiguredKey(k, env));
  if (missingKeys.length > 0) {
    return {
      ...candidate,
      ready: false,
      reason: `Premium engine ${candidate.id} requires ${missingKeys.join(', ')} (not configured); fallback available: ${candidate.fallbackEngineId}`,
    };
  }

  if (candidate.requiresOptInFlag === 'enableVeo' && !enableVeo) {
    return {
      ...candidate,
      ready: false,
      reason: `Premium engine ${candidate.id} requires explicit opt-in flag (enableVeo=true); fallback available: ${candidate.fallbackEngineId}`,
    };
  }

  return {
    ...candidate,
    ready: true,
    reason: `Premium engine ${candidate.id} explicitly enabled`,
  };
}

/**
 * Returns sanitized engine catalog status for UI & telemetry dashboards.
 */
export function getStudioEngineCatalog(env = process.env, opts = {}) {
  return STUDIO_VIDEO_ENGINES.map((engine) => {
    const resolved = resolveStudioEngine({
      requestedEngine: engine.id,
      enableLocal3d: true,
      enableVeo: Boolean(opts.enableVeo),
      env,
    });
    return {
      id: engine.id,
      tier: engine.tier,
      label: engine.label,
      description: engine.description,
      estimatedCostPerVideoUsd: engine.estimatedCostPerVideoUsd,
      ready: resolved.ready,
      statusReason: resolved.reason,
      fallbackEngineId: engine.fallbackEngineId,
      capabilities: engine.capabilities,
    };
  });
}
