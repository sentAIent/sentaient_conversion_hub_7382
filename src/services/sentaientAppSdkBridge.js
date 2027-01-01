/**
 * Live Bidirectional SPA SDK Bridge for all 14 active sentAIent apps + Hub.
 * Provides consistent hostContext, whitelisted hostActions, and safe action execution
 * to AskMayaConcierge across every SPA route without exposing secrets or arbitrary eval.
 */

import { ECOSYSTEM_APPS, findEcosystemApp } from './ecosystemBridge';
import { getSentaientAppEmbedPreset } from './sentaientAppPresets';

const APP_ROUTE_MAP = {
  sentaient: '/',
  sphinx: '/sphinx/',
  contango: '/contango/',
  liquid: '/liquid',
  legal: '/legaleagle/',
  autopilot: '/autopilot/studio',
  pyramid: '/pyramid',
  matrix: '/matrix',
  lightspeed: '/lightspeed/',
  fantasy: '/fantasyquant',
  mindwave: '/mindwave',
  elevate: '/landing',
  icebreaker: '/icebreaker/',
  interstellar: '/interstellar',
  maya: '/maya/index.html',
};

const CORE_UNIVERSAL_ACTIONS = [
  {
    name: 'open_autopilot_studio',
    label: 'Open Autopilot Avatar Studio',
    description: 'Launch Autopilot Studio to cast any Maya World avatar or record human-like video.',
  },
  {
    name: 'open_content_studio',
    label: 'Open Content Studio',
    description: 'Open Maya Content Studio to auto-edit conversations into multi-channel video.',
  },
  {
    name: 'open_planner',
    label: 'Open Autopilot Planner',
    description: 'Open the Autopilot campaign planner, calendar, and rules hub.',
  },
  {
    name: 'open_maya_worlds',
    label: 'Open Maya Worlds',
    description: 'Open Maya Worlds to call specialists, mentors, friends, or UGC presenters.',
  },
  {
    name: 'open_maya_flow',
    label: 'Open Maya Flow',
    description: 'Open the Maya Flow proactive command center, approvals, triggers, and recipes.',
  },
  {
    name: 'open_maya_habits',
    label: 'Open Maya Habits',
    description: 'Open scheduled proactive habits and rituals across sentAIent apps.',
  },
  {
    name: 'cast_world_avatar',
    label: 'Cast World Avatar in Autopilot',
    description: 'Stage a Maya World avatar person and open Autopilot Studio ready to film.',
  },
  {
    name: 'navigate_to_app',
    label: 'Navigate to sentAIent App',
    description: 'Open any of the 14 active sentAIent applications.',
  },
  {
    name: 'toggle_gpu_safe_mode',
    label: 'Toggle GPU Lite Mode',
    description: 'Toggle lightweight GPU mode for heavy 3D/WebGL apps like Interstellar or Sphinx.',
  },
];

const APP_SPECIFIC_ACTIONS = {
  sphinx: [
    { name: 'run_parcel_brief', label: 'Run Parcel Recon Brief', description: 'Queue a parcel & hazard summary across Sphinx and Legal Eagle.' },
  ],
  contango: [
    { name: 'sync_fills_to_liquid', label: 'Sync Fills to Liquid', description: 'Trigger Contango execution fill reconciliation inside Liquid GAAP.' },
  ],
  liquid: [
    { name: 'open_treasury_close', label: 'Open Treasury Close Checklist', description: 'Start the monthly Liquid GAAP & cashflow close review.' },
  ],
  legal: [
    { name: 'start_contract_audit', label: 'Start Contract Audit', description: 'Open a structured NDA/MSA redline & liability risk review.' },
  ],
  autopilot: [
    { name: 'launch_ab_remix', label: 'Cast 3x A/B Avatar Remix', description: 'Open Autopilot Studio ready for 9:16, 16:9, and 1:1 avatar variants.' },
  ],
  pyramid: [
    { name: 'run_margin_pulse', label: 'Run Margin & Profit Pulse', description: 'Open a Pyramid unit economics & LTV:CAC briefing.' },
  ],
  matrix: [
    { name: 'run_arch_review', label: 'Run Architecture Check', description: 'Open Matrix + LightSpeed ship-readiness gate.' },
  ],
  lightspeed: [
    { name: 'run_security_audit', label: 'Run Zero-Trust Audit', description: 'Inspect CSP, SSRF, and edge posture rules.' },
  ],
  fantasy: [
    { name: 'open_kelly_sizing', label: 'Open Kelly Edge Sizing', description: 'Inspect probability edge and bankroll sizing analysis.' },
  ],
  mindwave: [
    { name: 'start_focus_audio', label: 'Start Focus Soundscape', description: 'Pair Maya coaching with binaural neuro-acoustic focus.' },
  ],
  elevate: [
    { name: 'run_recovery_plan', label: 'Build Recovery Split', description: 'Dial in zone-2 vs. intensity training and recovery cues.' },
  ],
  icebreaker: [
    { name: 'create_venue_invite_clip', label: 'Film Icebreaker Invite Clip', description: 'Open Autopilot Studio framed 9:16 for Icebreaker live feed.' },
  ],
  interstellar: [
    { name: 'toggle_gpu_safe_mode', label: 'Toggle 60fps Fleet Safe Mode', description: 'Switch Maya into GPU-safe lite mode alongside WebGL fleet rendering.' },
  ],
  maya: [
    { name: 'open_maya_worlds', label: 'Call a World Person', description: 'Jump into Maya Worlds to call any specialist or creator.' },
  ],
  sentaient: [
    { name: 'open_maya_worlds', label: 'Explore Maya Worlds', description: 'Launch the Maya Worlds directory across all 14 apps.' },
  ],
};

function dedupeActions(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item?.name || seen.has(item.name)) continue;
    seen.add(item.name);
    out.push(item);
  }
  return out;
}

export function getSentaientAppSdkBinding(appId = 'sentaient', pathname = '/') {
  const preset = getSentaientAppEmbedPreset(appId) || getSentaientAppEmbedPreset('sentaient');
  const resolvedId = preset?.appId || 'sentaient';
  const ecoApp = findEcosystemApp(resolvedId);
  const specific = APP_SPECIFIC_ACTIONS[resolvedId] || [];
  const actions = dedupeActions([...specific, ...CORE_UNIVERSAL_ACTIONS]);

  const context = {
    appId: resolvedId,
    siteName: preset?.siteName || ecoApp?.name || 'sentAIent',
    roleTitle: preset?.roleTitle || 'Ecosystem AI Concierge',
    route: String(pathname || '/'),
    entityType: resolvedId,
    category: ecoApp?.category || 'Autonomous Ops & Growth',
    gpuFriendlyDefault: Boolean(preset?.gpuFriendlyDefault),
    audioDucking: Boolean(preset?.audioDucking),
    activeEcosystemAppCount: ECOSYSTEM_APPS.filter((a) => a.id !== 'sentaient').length,
    capabilities: {
      mayaWorlds: true,
      autopilotStudioLink: true,
      contentStudioLink: true,
      mayaFlow: true,
      mayaHabits: true,
    },
  };

  const executeAction = (actionName, params = {}, handlers = {}) => {
    const safeAction = String(actionName || '').trim();
    const safeParams = params && typeof params === 'object' ? params : {};

    switch (safeAction) {
      case 'open_autopilot_studio':
      case 'launch_ab_remix':
      case 'create_venue_invite_clip':
        if (typeof handlers.navigate === 'function') {
          handlers.navigate(
            safeAction === 'create_venue_invite_clip'
              ? '/autopilot/studio?channel=icebreaker&from=sdk'
              : '/autopilot/studio?from=sdk'
          );
        }
        return { ok: true, action: safeAction, target: '/autopilot/studio' };

      case 'open_planner':
        if (typeof handlers.navigate === 'function') handlers.navigate('/autopilot/planner');
        return { ok: true, action: safeAction, target: '/autopilot/planner' };

      case 'open_content_studio':
        handlers.openPanel?.('studio');
        return { ok: true, action: safeAction, panel: 'studio' };

      case 'open_maya_worlds':
        handlers.openPanel?.('worlds');
        return { ok: true, action: safeAction, panel: 'worlds' };

      case 'open_maya_flow':
        handlers.openPanel?.('flow');
        return { ok: true, action: safeAction, panel: 'flow' };

      case 'open_maya_habits':
        handlers.openPanel?.('habits');
        return { ok: true, action: safeAction, panel: 'habits' };

      case 'cast_world_avatar': {
        const qs = new URLSearchParams({ from: 'maya_world' });
        if (safeParams.worldId) qs.set('worldId', String(safeParams.worldId));
        if (safeParams.personId) qs.set('personId', String(safeParams.personId));
        const dest = `/autopilot/studio?${qs.toString()}`;
        if (typeof handlers.openNewTab === 'function') handlers.openNewTab(dest);
        else if (typeof handlers.navigate === 'function') handlers.navigate(dest);
        return { ok: true, action: safeAction, target: dest };
      }

      case 'navigate_to_app': {
        const targetId = String(safeParams.appId || 'sentaient').toLowerCase().trim();
        if (targetId === 'cloveh2o') {
          return { ok: false, error: 'CloveH2O is not yet launched.' };
        }
        const dest = APP_ROUTE_MAP[targetId] || '/';
        if (typeof handlers.navigate === 'function') handlers.navigate(dest);
        return { ok: true, action: safeAction, target: dest };
      }

      case 'toggle_gpu_safe_mode':
        handlers.toggleGpuSafeMode?.();
        return { ok: true, action: safeAction };

      case 'run_parcel_brief':
      case 'sync_fills_to_liquid':
      case 'open_treasury_close':
      case 'start_contract_audit':
      case 'run_margin_pulse':
      case 'run_arch_review':
      case 'run_security_audit':
      case 'open_kelly_sizing':
      case 'start_focus_audio':
      case 'run_recovery_plan':
        handlers.openPanel?.('flow');
        return { ok: true, action: safeAction, panel: 'flow', appId: resolvedId };

      default:
        return { ok: false, error: `Unknown SDK action: ${safeAction}` };
    }
  };

  return {
    appId: resolvedId,
    context,
    actions,
    executeAction,
  };
}

export function listAllSdkBoundAppIds() {
  return ECOSYSTEM_APPS.filter((a) => a.id !== 'cloveh2o').map((a) => a.id);
}
