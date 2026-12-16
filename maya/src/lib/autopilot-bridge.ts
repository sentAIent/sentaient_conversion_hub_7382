/**
 * 1:1 Mirror of src/services/autopilotBridge.js
 * Deep bidirectional campaign, UTM attribution, 3-Variant A/B pack,
 * omnichannel drip scheduler, and live cross-tab sync bridge between Maya and Autopilot.
 */
import {
  buildShareableClipUrl,
  createClipProject,
  syncSubtitlesFromScript,
  type AvatarClipProject,
  type ClipScriptToneId,
} from './avatar-clip-studio';
import {
  buildChannelExportPackage,
  enqueueAutopilotAvatarCampaign,
  generateAbHookVariants,
  getTalentRoleById,
  stageClipForAutopilot,
  type AvatarTalentRoleId,
  type ClipChannelId,
} from './clip-studio-library';
import { enrichClipWithCatalogMeta, saveEnrichedClipToInbox } from './clip-catalog-director';
import { remixVideoProject } from './convo-video-director';

export const AUTOPILOT_SYNC_CHANNEL = 'sentaient_autopilot_sync';

export interface AutopilotDripStepBlueprint {
  dayOffset: number;
  hourOffset?: number;
  channel: string;
  platforms: string[];
  label: string;
}

export interface AutopilotDripPreset {
  id: 'flash_social_blitz' | 'b2b_authority_funnel' | 'icebreaker_viral_loop' | 'omnichannel_launch_pack';
  name: string;
  badge: string;
  description: string;
  steps: AutopilotDripStepBlueprint[];
}

export const AUTOPILOT_DRIP_PRESETS: AutopilotDripPreset[] = [
  {
    id: 'flash_social_blitz',
    name: '48h Social & Icebreaker Blitz',
    badge: '3 Touches • 48h',
    description: 'Launch interactive video + Icebreaker first, follow up with Email HTML at +18h, then SMS/WhatsApp recap at +48h.',
    steps: [
      { dayOffset: 0, hourOffset: 0, channel: 'social_video', platforms: ['icebreaker', 'tiktok', 'instagram'], label: 'Short-Form Video & Icebreaker Drop' },
      { dayOffset: 0, hourOffset: 18, channel: 'email', platforms: ['email'], label: 'Follow-Up Interactive Video Email' },
      { dayOffset: 2, hourOffset: 0, channel: 'sms', platforms: ['whatsapp', 'sms'], label: 'High-Intent DM & SMS Recap' },
    ],
  },
  {
    id: 'b2b_authority_funnel',
    name: '7-Day B2B Authority Funnel',
    badge: '4 Touches • 7d',
    description: '16:9 Quant Desk executive clip on LinkedIn/X/YouTube, interactive blog embed, executive email briefing, and Reddit deep-dive.',
    steps: [
      { dayOffset: 0, hourOffset: 0, channel: 'social_video', platforms: ['linkedin', 'x', 'youtube'], label: '16:9 Executive Keynote Drop' },
      { dayOffset: 2, hourOffset: 0, channel: 'website_blog', platforms: ['website', 'blog'], label: 'Website Card & Blog Embed Publish' },
      { dayOffset: 4, hourOffset: 0, channel: 'email', platforms: ['email'], label: 'Prospect ROI Email Sequence' },
      { dayOffset: 7, hourOffset: 0, channel: 'community', platforms: ['reddit', 'threads'], label: 'Community AMA & Thread Breakdown' },
    ],
  },
  {
    id: 'icebreaker_viral_loop',
    name: '72h Icebreaker Viral Loop',
    badge: '3 Touches • 72h',
    description: 'Neon 9:16 social drop into Icebreaker + Reels, Remix Variant B hook at +24h, and recap testimonial clip at +72h.',
    steps: [
      { dayOffset: 0, hourOffset: 0, channel: 'icebreaker', platforms: ['icebreaker', 'instagram', 'tiktok'], label: 'Variant A: Neon 9:16 Hook Drop' },
      { dayOffset: 1, hourOffset: 0, channel: 'remix_b', platforms: ['icebreaker', 'threads', 'x'], label: 'Variant B: Remixed Pattern Interrupt' },
      { dayOffset: 3, hourOffset: 0, channel: 'social_video', platforms: ['youtube', 'facebook'], label: 'Variant C: Social Proof Recap' },
    ],
  },
  {
    id: 'omnichannel_launch_pack',
    name: '10-Day Omnichannel 3x A/B Pack',
    badge: '5 Touches • 10d',
    description: 'Full 3-variant creative test (9:16 + 16:9 + 1:1) sequenced across Social, Icebreaker, Website, Blog, Email & SMS.',
    steps: [
      { dayOffset: 0, hourOffset: 0, channel: 'variant_a', platforms: ['icebreaker', 'tiktok', 'instagram'], label: 'Touch 1: 9:16 Viral Hook A' },
      { dayOffset: 2, hourOffset: 0, channel: 'variant_b', platforms: ['linkedin', 'x', 'youtube'], label: 'Touch 2: 16:9 Authority Variant B' },
      { dayOffset: 4, hourOffset: 0, channel: 'website_blog', platforms: ['website', 'blog'], label: 'Touch 3: Evergreen Website & Blog' },
      { dayOffset: 7, hourOffset: 0, channel: 'email', platforms: ['email'], label: 'Touch 4: Warm Pipeline Email Drop' },
      { dayOffset: 10, hourOffset: 0, channel: 'variant_c', platforms: ['reddit', 'whatsapp', 'pinterest'], label: 'Touch 5: 1:1 Carousel & Direct DM' },
    ],
  },
];

function slugifyToken(s: unknown): string {
  return (
    String(s || 'maya_clip')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 48) || 'maya_clip'
  );
}

export function buildUtmTrackingUrl(
  baseUrl: string,
  opts: { source?: string; medium?: string; campaign?: string; content?: string } = {}
): string {
  const raw = String(baseUrl || 'https://sentaient.com').trim();
  if (!/^https?:\/\//i.test(raw)) {
    return 'https://sentaient.com';
  }
  try {
    const parsed = new URL(raw);
    parsed.searchParams.set('utm_source', slugifyToken(opts.source || 'autopilot'));
    parsed.searchParams.set('utm_medium', slugifyToken(opts.medium || 'avatar_video'));
    parsed.searchParams.set('utm_campaign', slugifyToken(opts.campaign || 'maya_studio'));
    parsed.searchParams.set('utm_content', slugifyToken(opts.content || 'variant_a'));
    return parsed.toString();
  } catch {
    return 'https://sentaient.com';
  }
}

export function buildAutopilotAbCampaignPack(
  project: AvatarClipProject,
  options: { roleId?: AvatarTalentRoleId; brandName?: string; toneId?: ClipScriptToneId; explicitOrigin?: string } = {}
) {
  const base = enrichClipWithCatalogMeta(createClipProject(project));
  const roleId = (options.roleId || (base.avatarRole as AvatarTalentRoleId) || 'spokesperson') as AvatarTalentRoleId;
  const brand = options.brandName || base.brandName || 'sentAIent';
  const toneId = options.toneId || base.scriptTone || 'casual';
  const explicitOrigin = options.explicitOrigin;

  const hookVariants = generateAbHookVariants(
    base.script || base.title,
    roleId,
    { brand, product: base.title, recipient: base.recipientName || 'friend' },
    toneId
  );

  const specs: Array<{
    variantKey: 'A' | 'B' | 'C';
    label: string;
    recipeId: string;
    channelId: ClipChannelId;
    aspectRatio: '9:16' | '16:9' | '1:1';
    utmSource: string;
  }> = [
    {
      variantKey: 'A',
      label: 'Variant A • 9:16 Viral Hook',
      recipeId: 'viral_shorts',
      channelId: 'icebreaker',
      aspectRatio: '9:16',
      utmSource: 'icebreaker',
    },
    {
      variantKey: 'B',
      label: 'Variant B • 16:9 Authority Deck',
      recipeId: 'executive_deck',
      channelId: 'social_landscape',
      aspectRatio: '16:9',
      utmSource: 'linkedin',
    },
    {
      variantKey: 'C',
      label: 'Variant C • 1:1 Social Square',
      recipeId: 'editorial_quote',
      channelId: 'social_short',
      aspectRatio: '1:1',
      utmSource: 'instagram',
    },
  ];

  return specs.map((spec, idx) => {
    const remixed = remixVideoProject(base, spec.recipeId);
    const hook = hookVariants[idx] || hookVariants[0];
    const hookedScript = hook?.script || remixed.script;
    const syncedProj = enrichClipWithCatalogMeta(
      syncSubtitlesFromScript(
        createClipProject({
          ...remixed,
          title: `${base.title} [${spec.variantKey}: ${hook?.angle || spec.aspectRatio}]`,
          avatarRole: roleId,
          channelId: spec.channelId,
          aspectRatio: spec.aspectRatio,
          brandName: brand,
          script: hookedScript,
          baseScript: hookedScript,
          visualInserts: base.visualInserts || remixed.visualInserts,
        }),
        hookedScript
      )
    );
    const baseShare = buildShareableClipUrl(syncedProj, explicitOrigin);
    const utmUrl = buildUtmTrackingUrl(baseShare, {
      source: spec.utmSource,
      medium: 'autopilot_avatar_video',
      campaign: base.title,
      content: `variant_${spec.variantKey.toLowerCase()}`,
    });
    const exportPkg = buildChannelExportPackage(syncedProj, utmUrl, spec.channelId);

    return {
      variantKey: spec.variantKey,
      label: spec.label,
      angle: hook?.angle || spec.label,
      badge: hook?.badge || spec.aspectRatio,
      channelId: spec.channelId,
      aspectRatio: spec.aspectRatio,
      utmUrl,
      project: syncedProj,
      exportPackage: exportPkg,
    };
  });
}

export function buildAutopilotDripSchedule(
  project: AvatarClipProject,
  dripPresetId = 'flash_social_blitz',
  options: { scheduledAt?: string | null; shareUrl?: string; explicitOrigin?: string } = {}
) {
  const preset = AUTOPILOT_DRIP_PRESETS.find((p) => p.id === dripPresetId) || AUTOPILOT_DRIP_PRESETS[0];
  const startDate = options.scheduledAt ? new Date(options.scheduledAt) : new Date();
  const safeStartMs = Number.isNaN(startDate.getTime()) ? Date.now() : startDate.getTime();
  const baseUrl = options.shareUrl || buildShareableClipUrl(project, options.explicitOrigin);

  const steps = preset.steps.map((step, idx) => {
    const offsetMs = ((step.dayOffset || 0) * 24 + (step.hourOffset || 0)) * 3600 * 1000;
    const atIso = new Date(safeStartMs + offsetMs).toISOString();
    const primarySource = step.platforms[0] || 'autopilot';
    const utmUrl = buildUtmTrackingUrl(baseUrl, {
      source: primarySource,
      medium: `drip_${step.channel}`,
      campaign: project?.title || 'maya_drip',
      content: `step_${idx + 1}`,
    });
    return {
      stepNumber: idx + 1,
      dayOffset: step.dayOffset,
      hourOffset: step.hourOffset || 0,
      scheduledAtIso: atIso,
      channel: step.channel,
      platforms: step.platforms,
      label: step.label,
      utmUrl,
      title: `${project?.title || 'Maya Recap'} — ${step.label}`,
    };
  });

  return {
    presetId: preset.id,
    presetName: preset.name,
    badge: preset.badge,
    steps,
  };
}

export async function dispatchToAutopilotEngine(opts: {
  project: AvatarClipProject;
  roleId?: AvatarTalentRoleId;
  channelId?: ClipChannelId;
  platforms?: string[];
  dripPresetId?: string;
  includeAbVariants?: boolean;
  scheduledAt?: string | null;
  brandName?: string;
  explicitOrigin?: string;
  authToken?: string | null;
}) {
  const roleId: AvatarTalentRoleId = opts.roleId || 'spokesperson';
  const channelId: ClipChannelId = opts.channelId || 'social_short';
  const platforms = opts.platforms || ['icebreaker', 'linkedin', 'x'];
  const dripPresetId = opts.dripPresetId || 'flash_social_blitz';
  const brandName = opts.brandName || 'sentAIent';

  const enriched = enrichClipWithCatalogMeta(createClipProject({ ...opts.project, avatarRole: roleId, brandName }));
  saveEnrichedClipToInbox(enriched);

  const primaryShareUrl = buildShareableClipUrl(enriched, opts.explicitOrigin);
  const utmShareUrl = buildUtmTrackingUrl(primaryShareUrl, {
    source: platforms[0] || 'autopilot',
    medium: 'autopilot_campaign',
    campaign: enriched.title,
    content: roleId,
  });

  const exportPkg = buildChannelExportPackage(enriched, utmShareUrl, channelId);
  const dripSchedule = buildAutopilotDripSchedule(enriched, dripPresetId, {
    scheduledAt: opts.scheduledAt,
    shareUrl: utmShareUrl,
    explicitOrigin: opts.explicitOrigin,
  });

  stageClipForAutopilot({
    project: enriched,
    brand: brandName,
    campaignTitle: enriched.title,
    roleId,
    channelId,
  });

  const abPack = opts.includeAbVariants
    ? buildAutopilotAbCampaignPack(enriched, { roleId, brandName, explicitOrigin: opts.explicitOrigin })
    : [];

  const variantsToQueue =
    abPack.length > 0
      ? abPack.map((v) => ({
          title: v.project.title,
          aspectRatio: v.aspectRatio,
          script: v.project.script,
          channelId: v.channelId,
          shareUrl: v.utmUrl,
          emailSubject: v.exportPackage.emailSubject,
          projectSnapshot: v.project,
        }))
      : [
          {
            title: enriched.title,
            aspectRatio: enriched.aspectRatio,
            script: enriched.script,
            channelId,
            shareUrl: utmShareUrl,
            emailSubject: exportPkg.emailSubject,
            projectSnapshot: enriched,
          },
        ];

  let latestQueue: Array<any> = [];
  for (const item of variantsToQueue) {
    latestQueue = enqueueAutopilotAvatarCampaign({
      status: opts.scheduledAt ? 'scheduled' : 'draft',
      title: item.title,
      brand: brandName,
      avatarName: enriched.avatarName,
      avatarUrl: enriched.avatarUrl,
      roleId,
      channelId: item.channelId,
      aspectRatio: item.aspectRatio,
      script: item.script,
      emailSubject: item.emailSubject,
      shareUrl: item.shareUrl,
      hasVideoBlob: false,
      keywords: enriched.keywords,
      terminology: enriched.terminology,
      oneLiner: enriched.oneLiner,
      synopsis: enriched.synopsis,
      takeaways: enriched.takeaways,
      projectSnapshot: item.projectSnapshot,
    });
  }

  let serverReceipt: any = null;
  if (typeof fetch === 'function') {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (opts.authToken) headers.Authorization = `Bearer ${opts.authToken}`;
      const res = await fetch('/api/autopilot-dispatch', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          campaignTitle: enriched.title,
          brandName,
          roleId,
          roleLabel: getTalentRoleById(roleId)?.label || roleId,
          dripPresetId: dripSchedule.presetId,
          platforms,
          utmBaseUrl: utmShareUrl,
          variants: variantsToQueue.map((v) => ({
            title: v.title,
            aspectRatio: v.aspectRatio,
            channelId: v.channelId,
            shareUrl: v.shareUrl,
          })),
          scheduleSteps: dripSchedule.steps,
        }),
      });
      if (res.ok) {
        serverReceipt = await res.json().catch(() => null);
      }
    } catch {
      // Static preview or offline fallback
    }
  }

  if (typeof window !== 'undefined') {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(AUTOPILOT_SYNC_CHANNEL);
        ch.postMessage({
          type: 'AUTOPILOT_CAMPAIGN_QUEUED',
          campaignTitle: enriched.title,
          queuedVariants: variantsToQueue.length,
          dripPresetId: dripSchedule.presetId,
        });
        ch.close();
      }
    } catch {
      // ignore BroadcastChannel errors
    }
  }

  return {
    ok: true,
    campaignId: serverReceipt?.campaignId || `ap_${Date.now().toString(36)}`,
    dispatchedMode: serverReceipt?.dispatchedMode || 'local_queue',
    queuedVariants: variantsToQueue.length,
    utmShareUrl,
    dripSchedule,
    abPack,
    queueLength: latestQueue.length,
  };
}

export function loadAllMayaConversationsForAutopilot() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  const keys = ['sentaient_maya_conversations_v1', 'maya_saved_conversations_v2'];
  const merged: Array<any> = [];
  const seen = new Set<string>();

  for (const key of keys) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      for (const conv of parsed) {
        if (!conv || !conv.id || seen.has(conv.id)) continue;
        seen.add(conv.id);
        merged.push({
          ...conv,
          sourceSurface: key.includes('sentaient') ? 'Website & Embed' : 'Maya Studio',
          messages: (conv.messages || []).map((m: any) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: String(m.content || m.text || ''),
            ...(m.imageDataUri ? { imageDataUri: m.imageDataUri } : {}),
            ...(Array.isArray(m.attachments) ? { attachments: m.attachments } : {}),
            timestamp: m.timestamp,
          })),
        });
      }
    } catch {
      // ignore storage errors
    }
  }

  return merged.sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
  );
}
