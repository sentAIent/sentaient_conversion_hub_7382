import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { PUBLISHER_ROOT } from './env.mjs';
import { HARD_PLATFORM_CEILINGS, normalizePlatformSafeLimits } from './platform-rate-limits.mjs';

export const DEFAULT_SCHEDULE_CONFIG_PATH = path.join(PUBLISHER_ROOT, 'config', 'schedule-config.json');
export const REMOTE_SCHEDULE_BUCKET = 'autopilot-secrets';
export const REMOTE_SCHEDULE_OBJECT = 'schedule-config.json';

const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const VALID_INSTAGRAM_PLACEMENTS = ['post', 'story', 'reel'];

/**
 * Normalizes Instagram placement selection (array or comma-separated string) into
 * a deduplicated subset of ['post', 'story', 'reel'], supporting any combination
 * including all 3. Falls back to `fallback` if empty/invalid.
 */
export function normalizeInstagramPlacements(raw, fallback = ['post', 'story', 'reel']) {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
    ? raw.split(/[,;\s]+/)
    : [];
  const allowed = new Set(VALID_INSTAGRAM_PLACEMENTS);
  const cleaned = Array.from(
    new Set(
      list
        .map((p) => String(p || '').trim().toLowerCase())
        .filter((p) => allowed.has(p))
    )
  );
  return cleaned.length > 0 ? cleaned : [...fallback];
}

export const DEFAULT_SCHEDULE_CONFIG = {
  version: '1.0.0',
  enabled: true,
  timezone: 'America/Los_Angeles',
  daytimeWindow: {
    enabled: true,
    startHour: 5,
    startMinute: 0,
    endHour: 23,
    endMinute: 0,
    intervalMinutes: 30,
  },
  overnightSlots: ['02:00'],
  activeDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  slotToleranceMinutes: 14,
  maxPostsPer24h: 32,
  minCooldownMinutes: 25,
  platformSafeLimits: HARD_PLATFORM_CEILINGS,
  minQualityScore: 80,
  platforms: ['instagram', 'facebook', 'linkedin', 'telegram'],
  platformRules: {
    pairFacebookAndInstagram: true,
    linkedinOnlyUnlessVisualSuitable: true,
    enforceBrandIntegrityGate: true,
    instagramPlacements: ['post', 'story', 'reel'],
    instagramStoryFormat: 'image',
    instagramTrialReels: {
      enabled: true,
      graduationStrategy: 'SS_PERFORMANCE',
      trialRatioPercent: 60,
    },
  },
  contentMix: {
    mode: 'hybrid',
    newContentEveryNPosts: 3,
    tierOrder: 'highest_first',
    lowestTierThreshold: 80,
    lowestTierFloor: 70,
    allowLowestTier: false,
    notifyBeforeLowestTier: true,
    lowestTierNotifiedAt: null,
  },
  creativeControls: {
    enabledArchetypes: [
      'cinematic_action_poster',
      'game_hud_keyart',
      'editorial_magazine_cover',
      'editorial_ivory_magazine',
      'swiss_color_flood',
      'sculptural_data_poster',
      'split_editorial_diptych',
      'monolith_hardware_frame',
      'bold_manifesto_quote',
      'comparison_vs_card',
      'bento_feature_grid',
    ],
    defaultPostFormat: 'auto',
    antiRepeatWindow: 3,
    alternateLightDarkPolarity: true,
    carouselSlideCount: 5,
    includeReelVoiceover: true,
    voicePersona: 'Aoede',
    aiCreativeDirector: true,
    autoGenerateBackgrounds: true,
    creativityTemperature: 0.45,
    maxHashtags: 4,
    emojiPolicy: 'minimal',
    ctaStyle: 'brand_url',
    stripUnverifiedFreeClaims: true,
    appendUtmTracking: true,
    visualQaMinScore: 88,
    autoRetryOnQaFail: true,
  },
  publishingControls: {
    approvalMode: 'auto_publish',
    publisherTransport: 'direct_first',
    crosspostDefaultIgAccounts: true,
    reelShareToFeedMode: 'auto_clean_grid',
    autoRespondComments: true,
    autoRunPerformanceEval: true,
    alertChannels: ['telegram', 'email', 'sms'],
  },
  reportingConfig: {
    enabled: true,
    frequency: 'daily',
    deliveryHour: 19,
    deliveryMinute: 0,
    timezone: 'America/Los_Angeles',
    channels: {
      telegram: true,
      email: true,
      sms: false,
      slack: false,
      discord: false,
    },
    emails: ['bleonard@sentaient.com'],
    smsNumbers: [],
    telegramChatIds: [],
    slackWebhookUrl: '',
    discordWebhookUrl: '',
    includeSections: {
      executiveSummary: true,
      titleAndSubtitleAnalysis: true,
      textAndHashtagAnalysis: true,
      visualsAndFormats: true,
      alternativesAudit: true,
      healthAndSelfHealing: true,
      nextDayRecommendations: true,
    },
  },
  brandBlacklist: [
    'elevate',
    'fantasyquant',
    'lightspeed',
    'pyramid',
    'liquid',
    'matrix',
    'contangoquant',
  ],
  pausedUntil: null,
};

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function isValidTimezone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: String(tz || '') });
    return true;
  } catch {
    return false;
  }
}

export function normalizeScheduleConfig(raw = {}) {
  const base = DEFAULT_SCHEDULE_CONFIG;
  const dw = raw?.daytimeWindow && typeof raw.daytimeWindow === 'object' ? raw.daytimeWindow : {};
  const pr = raw?.platformRules && typeof raw.platformRules === 'object' ? raw.platformRules : {};
  const cm = raw?.contentMix && typeof raw.contentMix === 'object' ? raw.contentMix : {};
  const cc = raw?.creativeControls && typeof raw.creativeControls === 'object' ? raw.creativeControls : {};
  const pc = raw?.publishingControls && typeof raw.publishingControls === 'object' ? raw.publishingControls : {};
  const validArchetypes = new Set(base.creativeControls.enabledArchetypes);
  const enabledArchetypes = Array.from(
    new Set(
      (Array.isArray(cc.enabledArchetypes) ? cc.enabledArchetypes : base.creativeControls.enabledArchetypes)
        .map((a) => String(a || '').trim().toLowerCase())
        .filter((a) => validArchetypes.has(a))
    )
  );
  const validFormats = new Set([
    'auto',
    'editorial_carousel',
    'editorial_poster',
    'editorial_motion_reel',
    'product_demo_reel',
    'data_stat_card',
    'visual_bento_showcase',
  ]);
  const validVoices = new Set(['Aoede', 'Charon', 'Fenrir', 'Kore', 'Puck', 'Leda']);
  const validEmoji = new Set(['none', 'minimal', 'expressive']);
  const validCta = new Set(['brand_url', 'question_prompt', 'save_and_share', 'subtle']);
  const validApprovalModes = new Set(['auto_publish', 'require_approval_all', 'require_approval_new_only', 'dry_run_only']);
  const validTransports = new Set(['direct_first', 'direct_only', 'upload_post_only']);
  const validReelFeedModes = new Set(['auto_clean_grid', 'always_share', 'reels_tab_only']);
  const validAlertChannels = new Set(['telegram', 'email', 'sms', 'slack', 'discord', 'in_app']);
  const alertChannels = Array.from(
    new Set(
      (Array.isArray(pc.alertChannels) ? pc.alertChannels : base.publishingControls.alertChannels)
        .map((c) => String(c || '').trim().toLowerCase())
        .filter((c) => validAlertChannels.has(c))
    )
  );
  const tempNum = Number(cc.creativityTemperature);
  const creativityTemperature = Number.isFinite(tempNum)
    ? Math.max(0.1, Math.min(0.9, Math.round(tempNum * 20) / 20))
    : base.creativeControls.creativityTemperature;
  const allowedModes = new Set(['hybrid', 'library_only', 'new_only']);
  const mixMode = allowedModes.has(String(cm.mode || '').trim().toLowerCase())
    ? String(cm.mode).trim().toLowerCase()
    : base.contentMix.mode;
  const lowestTierThreshold = clampInt(cm.lowestTierThreshold, 75, 95, base.contentMix.lowestTierThreshold);
  const lowestTierFloor = clampInt(cm.lowestTierFloor, 60, lowestTierThreshold - 1, Math.min(base.contentMix.lowestTierFloor, lowestTierThreshold - 1));
  let lowestTierNotifiedAt = null;
  if (cm.lowestTierNotifiedAt) {
    const dt = new Date(cm.lowestTierNotifiedAt);
    if (!Number.isNaN(dt.getTime())) lowestTierNotifiedAt = dt.toISOString();
  }

  const timezone = isValidTimezone(raw?.timezone) ? String(raw.timezone).trim() : base.timezone;
  const startHour = clampInt(dw.startHour, 0, 23, base.daytimeWindow.startHour);
  const startMinute = clampInt(dw.startMinute, 0, 59, base.daytimeWindow.startMinute);
  const endHour = clampInt(dw.endHour, 0, 23, base.daytimeWindow.endHour);
  const endMinute = clampInt(dw.endMinute, 0, 59, base.daytimeWindow.endMinute);
  const intervalMinutes = clampInt(dw.intervalMinutes, 15, 360, base.daytimeWindow.intervalMinutes);

  const overnightSlots = Array.from(
    new Set(
      (Array.isArray(raw?.overnightSlots) ? raw.overnightSlots : base.overnightSlots)
        .map((s) => String(s || '').trim())
        .filter((s) => TIME_RE.test(s))
    )
  ).sort();

  const activeDaysRaw = Array.isArray(raw?.activeDays) ? raw.activeDays : base.activeDays;
  const activeDays = Array.from(
    new Set(
      activeDaysRaw
        .map((d) => String(d || '').trim().toLowerCase().slice(0, 3))
        .filter((d) => WEEKDAY_KEYS.includes(d))
    )
  );

  const platformsRaw = Array.isArray(raw?.platforms) ? raw.platforms : base.platforms;
  const allowedPlatforms = new Set(['instagram', 'facebook', 'linkedin', 'telegram', 'tiktok', 'x', 'bluesky', 'youtube']);
  const platforms = Array.from(
    new Set(
      platformsRaw
        .map((p) => String(p || '').trim().toLowerCase())
        .filter((p) => allowedPlatforms.has(p))
    )
  );

  const brandBlacklist = Array.from(
    new Set(
      (Array.isArray(raw?.brandBlacklist) ? raw.brandBlacklist : [])
        .map((b) => String(b || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''))
        .filter(Boolean)
    )
  );

  let pausedUntil = null;
  if (raw?.pausedUntil) {
    const dt = new Date(raw.pausedUntil);
    if (!Number.isNaN(dt.getTime())) pausedUntil = dt.toISOString();
  }

  return {
    version: String(raw?.version || base.version),
    updatedAt: raw?.updatedAt || new Date().toISOString(),
    enabled: raw?.enabled !== false,
    timezone,
    daytimeWindow: {
      enabled: dw.enabled !== false,
      startHour,
      startMinute,
      endHour,
      endMinute,
      intervalMinutes,
    },
    overnightSlots,
    activeDays: activeDays.length > 0 ? activeDays : base.activeDays,
    slotToleranceMinutes: clampInt(raw?.slotToleranceMinutes, 5, 29, base.slotToleranceMinutes),
    maxPostsPer24h: clampInt(raw?.maxPostsPer24h, 1, 24, base.maxPostsPer24h),
    minCooldownMinutes: clampInt(raw?.minCooldownMinutes, 20, 240, base.minCooldownMinutes),
    platformSafeLimits: normalizePlatformSafeLimits(raw?.platformSafeLimits || {}),
    minQualityScore: clampInt(raw?.minQualityScore, 70, 99, base.minQualityScore),
    platforms: platforms.length > 0 ? platforms : base.platforms,
    platformRules: {
      pairFacebookAndInstagram: pr.pairFacebookAndInstagram !== false,
      linkedinOnlyUnlessVisualSuitable: pr.linkedinOnlyUnlessVisualSuitable !== false,
      enforceBrandIntegrityGate: pr.enforceBrandIntegrityGate !== false,
      instagramPlacements: normalizeInstagramPlacements(pr.instagramPlacements, base.platformRules.instagramPlacements),
      instagramStoryFormat: String(pr.instagramStoryFormat || '').toLowerCase() === 'video' ? 'video' : 'image',
      instagramTrialReels: {
        enabled: pr.instagramTrialReels?.enabled !== false,
        graduationStrategy:
          String(pr.instagramTrialReels?.graduationStrategy || '').toUpperCase() === 'MANUAL'
            ? 'MANUAL'
            : 'SS_PERFORMANCE',
        trialRatioPercent: clampInt(pr.instagramTrialReels?.trialRatioPercent, 0, 100, 60),
      },
    },
    contentMix: {
      mode: mixMode,
      newContentEveryNPosts: clampInt(cm.newContentEveryNPosts, 2, 10, base.contentMix.newContentEveryNPosts),
      tierOrder: 'highest_first',
      lowestTierThreshold,
      lowestTierFloor,
      allowLowestTier: cm.allowLowestTier === true,
      notifyBeforeLowestTier: cm.notifyBeforeLowestTier !== false,
      lowestTierNotifiedAt,
    },
    creativeControls: {
      enabledArchetypes: enabledArchetypes.length > 0 ? enabledArchetypes : [...base.creativeControls.enabledArchetypes],
      defaultPostFormat: validFormats.has(String(cc.defaultPostFormat || '')) ? String(cc.defaultPostFormat) : 'auto',
      antiRepeatWindow: clampInt(cc.antiRepeatWindow, 1, 5, base.creativeControls.antiRepeatWindow),
      alternateLightDarkPolarity: cc.alternateLightDarkPolarity !== false,
      carouselSlideCount: clampInt(cc.carouselSlideCount, 3, 5, base.creativeControls.carouselSlideCount),
      includeReelVoiceover: cc.includeReelVoiceover !== false,
      voicePersona: validVoices.has(String(cc.voicePersona || '')) ? String(cc.voicePersona) : base.creativeControls.voicePersona,
      aiCreativeDirector: cc.aiCreativeDirector !== false,
      autoGenerateBackgrounds: cc.autoGenerateBackgrounds !== false,
      creativityTemperature,
      maxHashtags: clampInt(cc.maxHashtags, 0, 10, base.creativeControls.maxHashtags),
      emojiPolicy: validEmoji.has(String(cc.emojiPolicy || '')) ? String(cc.emojiPolicy) : base.creativeControls.emojiPolicy,
      ctaStyle: validCta.has(String(cc.ctaStyle || '')) ? String(cc.ctaStyle) : base.creativeControls.ctaStyle,
      stripUnverifiedFreeClaims: cc.stripUnverifiedFreeClaims !== false,
      appendUtmTracking: cc.appendUtmTracking !== false,
      visualQaMinScore: clampInt(cc.visualQaMinScore, 70, 98, base.creativeControls.visualQaMinScore),
      autoRetryOnQaFail: cc.autoRetryOnQaFail !== false,
    },
    publishingControls: {
      approvalMode: validApprovalModes.has(String(pc.approvalMode || '')) ? String(pc.approvalMode) : base.publishingControls.approvalMode,
      publisherTransport: validTransports.has(String(pc.publisherTransport || '')) ? String(pc.publisherTransport) : base.publishingControls.publisherTransport,
      crosspostDefaultIgAccounts: pc.crosspostDefaultIgAccounts !== false,
      reelShareToFeedMode: validReelFeedModes.has(String(pc.reelShareToFeedMode || '')) ? String(pc.reelShareToFeedMode) : base.publishingControls.reelShareToFeedMode,
      autoRespondComments: pc.autoRespondComments !== false,
      autoRunPerformanceEval: pc.autoRunPerformanceEval !== false,
      alertChannels: alertChannels.length > 0 ? alertChannels : [...base.publishingControls.alertChannels],
    },
    reportingConfig: normalizeReportingConfig(raw?.reportingConfig),
    brandBlacklist,
    pausedUntil,
  };
}

const REPORT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REPORT_PHONE_RE = /^\+?[1-9]\d{7,14}$/;

export function normalizeReportingConfig(raw = {}) {
  const base = DEFAULT_SCHEDULE_CONFIG.reportingConfig;
  const r = raw && typeof raw === 'object' ? raw : {};
  const ch = r.channels && typeof r.channels === 'object' ? r.channels : {};
  const sec = r.includeSections && typeof r.includeSections === 'object' ? r.includeSections : {};

  const parseEmails = (val) => {
    const arr = Array.isArray(val) ? val : typeof val === 'string' ? val.split(/[,;\n]+/) : [];
    return Array.from(
      new Set(
        arr
          .map((s) => String(s || '').trim().toLowerCase())
          .filter((s) => REPORT_EMAIL_RE.test(s))
      )
    ).slice(0, 10);
  };
  const parsePhones = (val) => {
    const arr = Array.isArray(val) ? val : typeof val === 'string' ? val.split(/[,;\n]+/) : [];
    return Array.from(
      new Set(
        arr
          .map((s) => String(s || '').replace(/[\s()-]/g, '').trim())
          .filter((s) => REPORT_PHONE_RE.test(s))
          .map((s) => (s.startsWith('+') ? s : `+${s}`))
      )
    ).slice(0, 10);
  };
  const parseChatIds = (val) => {
    const arr = Array.isArray(val) ? val : typeof val === 'string' ? val.split(/[,;\n]+/) : [];
    return Array.from(
      new Set(
        arr
          .map((s) => String(s || '').trim())
          .filter((s) => /^-?\d{5,20}$/.test(s))
      )
    ).slice(0, 5);
  };
  const safeHttps = (val) => {
    const s = String(val || '').trim();
    return /^https:\/\/[^\s]+$/i.test(s) ? s.slice(0, 400) : '';
  };

  const validFreq = new Set(['daily', 'twice_daily', 'weekly']);
  const frequency = validFreq.has(String(r.frequency || '').toLowerCase())
    ? String(r.frequency).toLowerCase()
    : base.frequency;

  const emails = r.emails !== undefined ? parseEmails(r.emails) : [...base.emails];
  const smsNumbers = r.smsNumbers !== undefined ? parsePhones(r.smsNumbers) : [...base.smsNumbers];
  const telegramChatIds = r.telegramChatIds !== undefined ? parseChatIds(r.telegramChatIds) : [...base.telegramChatIds];

  return {
    enabled: r.enabled !== false,
    frequency,
    deliveryHour: clampInt(r.deliveryHour, 0, 23, base.deliveryHour),
    deliveryMinute: clampInt(r.deliveryMinute, 0, 59, base.deliveryMinute),
    timezone: isValidTimezone(r.timezone) ? r.timezone : base.timezone,
    channels: {
      telegram: ch.telegram !== undefined ? Boolean(ch.telegram) : base.channels.telegram,
      email: ch.email !== undefined ? Boolean(ch.email) : base.channels.email,
      sms: ch.sms !== undefined ? Boolean(ch.sms) : base.channels.sms,
      slack: ch.slack !== undefined ? Boolean(ch.slack) : base.channels.slack,
      discord: ch.discord !== undefined ? Boolean(ch.discord) : base.channels.discord,
    },
    emails,
    smsNumbers,
    telegramChatIds,
    slackWebhookUrl: safeHttps(r.slackWebhookUrl),
    discordWebhookUrl: safeHttps(r.discordWebhookUrl),
    includeSections: {
      executiveSummary: sec.executiveSummary !== false,
      titleAndSubtitleAnalysis: sec.titleAndSubtitleAnalysis !== false,
      textAndHashtagAnalysis: sec.textAndHashtagAnalysis !== false,
      visualsAndFormats: sec.visualsAndFormats !== false,
      alternativesAudit: sec.alternativesAudit !== false,
      healthAndSelfHealing: sec.healthAndSelfHealing !== false,
      nextDayRecommendations: sec.nextDayRecommendations !== false,
    },
  };
}

/**
 * Computes all scheduled minute-of-day offsets (0..1439) for a day in the configured timezone.
 */
export function computeScheduledSlotMinutes(config) {
  const cfg = normalizeScheduleConfig(config);
  const slotSet = new Set();

  if (cfg.daytimeWindow.enabled) {
    const startMin = cfg.daytimeWindow.startHour * 60 + cfg.daytimeWindow.startMinute;
    const endMin = cfg.daytimeWindow.endHour * 60 + cfg.daytimeWindow.endMinute;
    const step = Math.max(15, cfg.daytimeWindow.intervalMinutes);

    if (endMin >= startMin) {
      for (let m = startMin; m <= endMin; m += step) {
        slotSet.add(m);
      }
    } else {
      for (let m = startMin; m < 1440; m += step) slotSet.add(m);
      for (let m = 0; m <= endMin; m += step) slotSet.add(m);
    }
  }

  for (const hhmm of cfg.overnightSlots) {
    const match = TIME_RE.exec(hhmm);
    if (!match) continue;
    slotSet.add(Number(match[1]) * 60 + Number(match[2]));
  }

  return Array.from(slotSet).sort((a, b) => a - b);
}

export function formatMinutesAsHHMM(totalMin) {
  const norm = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getLocalTimeParts(date, timezone = 'America/Los_Angeles') {
  const tz = isValidTimezone(timezone) ? timezone : 'America/Los_Angeles';
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = fmt.formatToParts(date);
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);
  const weekday = String(map.weekday || 'mon').toLowerCase().slice(0, 3);
  return {
    timezone: tz,
    weekday,
    hour,
    minute,
    minuteOfDay: hour * 60 + minute,
    hhmm: formatMinutesAsHHMM(hour * 60 + minute),
  };
}

/**
 * Evaluates whether `now` falls inside an active posting slot in the configured timezone
 * (automatically DST-aware via Intl.DateTimeFormat).
 */
export function evaluateScheduleGate({ config, now = new Date() } = {}) {
  const cfg = normalizeScheduleConfig(config);
  const local = getLocalTimeParts(now, cfg.timezone);
  const slots = computeScheduledSlotMinutes(cfg);

  if (!cfg.enabled) {
    return {
      allowed: false,
      reason: 'Publishing is disabled in Schedule & Settings.',
      localTime: local,
      matchedSlot: null,
      nextSlot: null,
      totalSlotsPerDay: slots.length,
    };
  }

  if (cfg.pausedUntil) {
    const pauseDt = new Date(cfg.pausedUntil);
    if (!Number.isNaN(pauseDt.getTime()) && now.getTime() < pauseDt.getTime()) {
      return {
        allowed: false,
        reason: `Publishing is paused until ${pauseDt.toISOString()}.`,
        localTime: local,
        matchedSlot: null,
        nextSlot: pauseDt.toISOString(),
        totalSlotsPerDay: slots.length,
      };
    }
  }

  if (!cfg.activeDays.includes(local.weekday)) {
    return {
      allowed: false,
      reason: `Current day (${local.weekday.toUpperCase()} in ${cfg.timezone}) is disabled in Schedule & Settings.`,
      localTime: local,
      matchedSlot: null,
      nextSlot: null,
      totalSlotsPerDay: slots.length,
    };
  }

  if (slots.length === 0) {
    return {
      allowed: false,
      reason: 'No daytime or overnight posting slots are configured.',
      localTime: local,
      matchedSlot: null,
      nextSlot: null,
      totalSlotsPerDay: 0,
    };
  }

  const tol = cfg.slotToleranceMinutes;
  const dwStartMin = cfg.daytimeWindow.startHour * 60 + cfg.daytimeWindow.startMinute;
  const dwEndMin = cfg.daytimeWindow.endHour * 60 + cfg.daytimeWindow.endMinute;
  const isDaytimeSlot = (s) => {
    if (!cfg.daytimeWindow.enabled) return false;
    return dwEndMin >= dwStartMin ? s >= dwStartMin && s <= dwEndMin : s >= dwStartMin || s <= dwEndMin;
  };
  const isInsideDaytimeWindow = (() => {
    if (!cfg.daytimeWindow.enabled) return false;
    return dwEndMin >= dwStartMin
      ? local.minuteOfDay >= dwStartMin && local.minuteOfDay <= dwEndMin
      : local.minuteOfDay >= dwStartMin || local.minuteOfDay <= dwEndMin;
  })();
  const daytimeTol =
    cfg.daytimeWindow.enabled && isInsideDaytimeWindow && cfg.daytimeWindow.intervalMinutes <= 60
      ? Math.max(tol, Math.ceil(cfg.daytimeWindow.intervalMinutes / 2))
      : tol;

  let matched = null;
  let bestDist = Infinity;
  for (const s of slots) {
    const slotTol = isDaytimeSlot(s) ? daytimeTol : tol;
    const directDiff = Math.abs(local.minuteOfDay - s);
    const wrapDiff = Math.min(directDiff, 1440 - directDiff);
    if (wrapDiff <= slotTol && wrapDiff < bestDist) {
      bestDist = wrapDiff;
      matched = s;
    }
  }

  const nextFuture = slots.find((s) => s > local.minuteOfDay);
  const nextSlot = formatMinutesAsHHMM(nextFuture !== undefined ? nextFuture : slots[0]);

  if (matched !== null) {
    return {
      allowed: true,
      reason: `Matched scheduled slot ${formatMinutesAsHHMM(matched)} (${local.hhmm} ${cfg.timezone}).`,
      localTime: local,
      matchedSlot: formatMinutesAsHHMM(matched),
      nextSlot,
      totalSlotsPerDay: slots.length,
    };
  }

  return {
    allowed: false,
    reason: `Outside scheduled posting window (${local.hhmm} ${cfg.timezone}). Next slot: ${nextSlot} ${cfg.timezone}.`,
    localTime: local,
    matchedSlot: null,
    nextSlot,
    totalSlotsPerDay: slots.length,
  };
}

export function loadScheduleConfigLocal(configPath = DEFAULT_SCHEDULE_CONFIG_PATH) {
  try {
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      return normalizeScheduleConfig(parsed);
    }
  } catch {
    // Non-fatal fallback
  }
  return normalizeScheduleConfig(DEFAULT_SCHEDULE_CONFIG);
}

/**
 * Loads live Schedule & Settings from private Supabase Storage (`autopilot-secrets/schedule-config.json`),
 * falling back cleanly to local `config/schedule-config.json`.
 */
const DEFAULT_SUPABASE_PROJECT_URL = 'https://iutmwkcfbxtdxbsfnnio.supabase.co';

export async function loadScheduleConfigSynced({
  configPath = DEFAULT_SCHEDULE_CONFIG_PATH,
  env = process.env,
} = {}) {
  const local = loadScheduleConfigLocal(configPath);
  const supabaseUrl =
    env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
    env.NEXT_PUBLIC_SUPABASE_URL ||
    env.SUPABASE_URL ||
    env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_PROJECT_URL;
  const supabaseKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_SERVICE_KEY ||
    env.SUPABASE_KEY ||
    env.AUTOPILOT_LIBRARY_SUPABASE_KEY ||
    null;
  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('dummy.supabase.co')) {
    return local;
  }
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase.storage
      .from(REMOTE_SCHEDULE_BUCKET)
      .download(REMOTE_SCHEDULE_OBJECT);
    if (!error && data) {
      const remote = JSON.parse(await data.text());
      return normalizeScheduleConfig(remote);
    }
  } catch {
    // Graceful fallback to local config
  }
  return local;
}

/**
 * Persists Schedule & Settings to local disk and private Supabase Storage (`autopilot-secrets/schedule-config.json`).
 */
export async function saveScheduleConfigSynced(
  config,
  { configPath = DEFAULT_SCHEDULE_CONFIG_PATH, env = process.env } = {}
) {
  const normalized = normalizeScheduleConfig({ ...config, updatedAt: new Date().toISOString() });
  if (configPath) {
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf-8');
  }
  const supabaseUrl =
    env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
    env.NEXT_PUBLIC_SUPABASE_URL ||
    env.SUPABASE_URL ||
    env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_PROJECT_URL;
  const supabaseKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_SERVICE_KEY ||
    env.SUPABASE_KEY ||
    env.AUTOPILOT_LIBRARY_SUPABASE_KEY ||
    null;
  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('dummy.supabase.co')) {
    return { persisted: false, config: normalized };
  }
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const payload = Buffer.from(JSON.stringify(normalized, null, 2), 'utf-8');
    let { error } = await supabase.storage
      .from(REMOTE_SCHEDULE_BUCKET)
      .upload(REMOTE_SCHEDULE_OBJECT, payload, { contentType: 'application/json', upsert: true });
    if (error && /bucket.*not.*found/i.test(error.message || '')) {
      await supabase.storage.createBucket(REMOTE_SCHEDULE_BUCKET, { public: false }).catch(() => {});
      const retry = await supabase.storage
        .from(REMOTE_SCHEDULE_BUCKET)
        .upload(REMOTE_SCHEDULE_OBJECT, payload, { contentType: 'application/json', upsert: true });
      error = retry.error;
    }
    return { persisted: !error, config: normalized, ...(error ? { error: error.message } : {}) };
  } catch (err) {
    return { persisted: false, config: normalized, error: err?.message || String(err) };
  }
}
