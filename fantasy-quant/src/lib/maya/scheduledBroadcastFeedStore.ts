import fs from 'node:fs';
import path from 'node:path';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import type { FootballAnalyticsPayload } from '@/lib/quant/footballAnalyticsEngine';
import type { QuantLedgerRuntimeState } from '@/lib/quant/quantLedgerStore';
import {
  buildMayaSportsNetworkCatalog,
  produceMayaSportsBroadcast,
  type BroadcastFormatId,
  type MayaBroadcastProduction,
  type MayaSportsAnalystId,
} from './mayaSportsNetworkEngine';

export type BroadcastTriggerCategory =
  | 'WEEK_SUMMARY'
  | 'UPCOMING_ANALYTICS'
  | 'REALTIME_INJURY_WIRE'
  | 'DAILY_DELTA_BRIEF';

export interface ScheduledCadenceWindow {
  id: string;
  triggerMode: string;
  triggerCategory: BroadcastTriggerCategory;
  label: string;
  cadenceEt: string;
  formats: BroadcastFormatId[];
  description: string;
  isActiveTrigger?: boolean;
}

export interface BreakingSportsAlert {
  alertId: string;
  severity: 'CRITICAL' | 'HIGH' | 'MONITOR';
  category: 'INJURY' | 'ROSTER' | 'LINE_MOVE' | 'SNAP_SHARE';
  team: string;
  playerName: string;
  headline: string;
  fantasyImpact: string;
  detectedAtIso: string;
}

export interface ScheduledAvatarKnowledge {
  analystId: MayaSportsAnalystId;
  name: string;
  nickname: string;
  archetype: string;
  archetypeLabel: string;
  title: string;
  badgeText: string;
  accentColor: string;
  mayaTtsVoice: string;
  sentaientAvatarPreset: string;
  wardrobePreset: string;
  updatedAtIso: string;
  headlineTake: string;
  keyBulletPoints: string[];
  watchlistPlayers: string[];
  injuryAlerts: string[];
  systemPromptBriefing: string;
}

export interface ScheduledBroadcastEpisode {
  productionId: string;
  category: Exclude<BroadcastTriggerCategory, 'DAILY_DELTA_BRIEF'>;
  categoryLabel: string;
  format: BroadcastFormatId;
  title: string;
  subtitle: string;
  triggerMode: string;
  generatedAtIso: string;
  estimatedDurationLabel: string;
  cast: Array<{
    id: MayaSportsAnalystId;
    name: string;
    nickname: string;
    archetype: string;
    archetypeLabel: string;
    accentColor: string;
    badgeText: string;
    mayaTtsVoice: string;
    sentaientAvatarPreset: string;
    wardrobePreset: string;
  }>;
  chapters: Array<{ title: string; timestamp: string }>;
  turns: Array<{
    turnId: string;
    speakerId: MayaSportsAnalystId;
    speakerName: string;
    nickname: string;
    archetype: string;
    cueType: string;
    stageDirection: string;
    text: string;
    voiceScript: string;
    highlightStat?: string;
    accentColor: string;
    mayaTtsVoice: string;
    timestampLabel: string;
  }>;
  publicationArticle: {
    masthead: string;
    headline: string;
    deck: string;
    byline: string;
    publishedLabel: string;
    readTimeLabel: string;
    lead: string;
    sections: Array<{
      heading: string;
      authorByline: string;
      body: string;
      keyTakeaway: string;
    }>;
    pullQuotes: Array<{ quote: string; attribution: string }>;
    markdownExport: string;
  };
  mayaEcosystemHandoff: {
    appId: 'fantasy';
    siteId: 'sentaient_fantasyquant';
    studioUrl: string;
    aspectRatio: '9:16' | '16:9';
    scenePresetId: string;
    title: string;
    shotList: Array<{
      shotNumber: number;
      timestamp: string;
      durationSec: number;
      speakerId: MayaSportsAnalystId;
      speakerName: string;
      cameraFraming: string;
      teleprompterLine: string;
      graphicOverlay?: string;
    }>;
  };
  visualSummary: {
    charts: Array<{
      id: string;
      chartType: string;
      title: string;
      unit?: string;
      data: Array<{ label: string; value: number; delta?: string }>;
    }>;
    tables: Array<{
      id: string;
      title: string;
      headers: string[];
      rows: Array<Array<string | number>>;
    }>;
  };
}

export interface ScheduledMayaBroadcastFeed {
  schemaVersion: number;
  redactionTier: 'public_pro';
  feedId: string;
  generatedAtIso: string;
  sourceRunId: string;
  triggerMode: string;
  triggerCategory: BroadcastTriggerCategory;
  season: number;
  week: number;
  displayWeekLabel: string;
  summaryLine: string;
  scheduleMatrix: ScheduledCadenceWindow[];
  breakingInjuryAlerts: BreakingSportsAlert[];
  avatarKnowledgePack: ScheduledAvatarKnowledge[];
  scheduledProductions: ScheduledBroadcastEpisode[];
}

export interface ScheduledFeedRefreshSummary {
  feedId: string;
  triggerMode: string;
  triggerCategory: BroadcastTriggerCategory;
  avatarsUpdatedCount: number;
  productionsCount: number;
  alertsCount: number;
  persistedSupabase: boolean;
  pushedWebhook: boolean;
  generatedAtIso: string;
}

declare global {
  var __fqScheduledMayaBroadcastFeed: ScheduledMayaBroadcastFeed | undefined;
}

const DEFAULT_CADENCE_MATRIX: ScheduledCadenceWindow[] = [
  {
    id: 'week_summary_sunday',
    triggerMode: 'post_game_sunday',
    triggerCategory: 'WEEK_SUMMARY',
    label: 'Post-Sunday Recap Show',
    cadenceEt: 'Mon 6:00 AM ET',
    formats: ['PODCAST', 'SPORTS_PUBLICATION'],
    description: 'Full Thu–Sun slate grading, box-score takeaways & waiver fallout.',
  },
  {
    id: 'week_summary_mnf',
    triggerMode: 'post_game_mnf_final',
    triggerCategory: 'WEEK_SUMMARY',
    label: 'MNF Final & Full-Week Magazine',
    cadenceEt: 'Tue 12:30 AM & 7:00 AM ET',
    formats: ['PODCAST', 'SPORTS_PUBLICATION'],
    description: '16/16 settled week recap, Vegas benchmarks & longform columnist dispatch.',
  },
  {
    id: 'upcoming_week_launch',
    triggerMode: 'upcoming_week_formulate',
    triggerCategory: 'UPCOMING_ANALYTICS',
    label: 'Upcoming Week Debate Desk',
    cadenceEt: 'Tue 10:00 AM ET',
    formats: ['STUDIO_PANEL', 'PLAY_BY_PLAY_BOOTH'],
    description: 'Opening matchup debate, effective defense ranks & prime-time booth preview.',
  },
  {
    id: 'daily_delta_sync',
    triggerMode: 'daily_delta_refresh',
    triggerCategory: 'DAILY_DELTA_BRIEF',
    label: 'Daily Injury & Line Delta Sync',
    cadenceEt: 'Wed–Mon 10:00 AM & 4:30 PM ET',
    formats: ['STUDIO_PANEL', 'SIDELINE_COURTSIDE'],
    description: '2x/day practice reports, roster moves, Vegas steam & Sleeper deltas.',
  },
  {
    id: 'realtime_pre_kickoff',
    triggerMode: 'pre_kickoff_refresh',
    triggerCategory: 'REALTIME_INJURY_WIRE',
    label: 'Real-Time T-90m / T-30m Wire',
    cadenceEt: 'Thu / Sat / Sun / Mon Pre-Kickoff',
    formats: ['SIDELINE_COURTSIDE', 'CLIP_STUDIO_HANDOFF'],
    description: 'Official inactives, warmup alerts & 60s SentAIent Maya vertical reels.',
  },
];

function resolveTriggerCategory(triggerMode: string): BroadcastTriggerCategory {
  if (
    triggerMode === 'post_game_sunday' ||
    triggerMode === 'post_game_mnf_final' ||
    triggerMode === 'post_game'
  ) {
    return 'WEEK_SUMMARY';
  }
  if (triggerMode === 'upcoming_week_formulate' || triggerMode === 'formulate') {
    return 'UPCOMING_ANALYTICS';
  }
  if (triggerMode === 'pre_kickoff_refresh' || triggerMode === 'pre_kickoff') {
    return 'REALTIME_INJURY_WIRE';
  }
  return 'DAILY_DELTA_BRIEF';
}

function readFeedFromDisk(): ScheduledMayaBroadcastFeed | null {
  try {
    const filePath = [
      path.join(process.cwd(), 'data', 'maya-sports-broadcast-feed.json'),
      path.join(process.cwd(), 'fantasy-quant', 'data', 'maya-sports-broadcast-feed.json'),
    ].find((p) => fs.existsSync(/*turbopackIgnore: true*/ p));
    if (!filePath) return null;
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ filePath, 'utf8');
    const parsed = JSON.parse(raw) as ScheduledMayaBroadcastFeed;
    if (parsed && parsed.redactionTier === 'public_pro' && Array.isArray(parsed.avatarKnowledgePack)) {
      return parsed;
    }
  } catch {
    // Non-blocking fallback
  }
  return null;
}

function adaptProductionToScheduledEpisode(
  production: MayaBroadcastProduction,
  category: Exclude<BroadcastTriggerCategory, 'DAILY_DELTA_BRIEF'>,
  categoryLabel: string,
  triggerMode: string
): ScheduledBroadcastEpisode {
  return {
    productionId: `${production.productionId}_${category.toLowerCase()}`,
    category,
    categoryLabel,
    format: production.format,
    title: production.title,
    subtitle: production.subtitle,
    triggerMode,
    generatedAtIso: production.generatedAtIso,
    estimatedDurationLabel: production.estimatedDurationLabel,
    cast: production.cast.map((a) => ({
      id: a.id,
      name: a.name,
      nickname: a.nickname,
      archetype: a.archetype,
      archetypeLabel: a.archetypeLabel,
      accentColor: a.accentColor,
      badgeText: a.badgeText,
      mayaTtsVoice: a.voiceProfile.mayaTtsVoice,
      sentaientAvatarPreset: a.sentaientAvatarPreset,
      wardrobePreset: a.wardrobePreset,
    })),
    chapters: production.chapters,
    turns: production.turns.map((t) => {
      const speaker = production.cast.find((a) => a.id === t.speakerId);
      return {
        turnId: t.turnId,
        speakerId: t.speakerId,
        speakerName: t.speakerName,
        nickname: t.nickname,
        archetype: t.archetype,
        cueType: t.cueType,
        stageDirection: t.stageDirection,
        text: t.text,
        voiceScript: t.voiceScript,
        highlightStat: t.highlightStat,
        accentColor: t.accentColor,
        mayaTtsVoice: speaker?.voiceProfile.mayaTtsVoice || 'maya',
        timestampLabel: t.timestampLabel,
      };
    }),
    publicationArticle: {
      masthead: production.publicationArticle.masthead,
      headline: production.publicationArticle.headline,
      deck: production.publicationArticle.deck,
      byline: production.publicationArticle.byline,
      publishedLabel: production.publicationArticle.publishedLabel,
      readTimeLabel: production.publicationArticle.readTimeLabel,
      lead: production.publicationArticle.lead,
      sections: production.publicationArticle.sections,
      pullQuotes: production.publicationArticle.pullQuotes,
      markdownExport: production.publicationArticle.markdownExport,
    },
    mayaEcosystemHandoff: {
      appId: 'fantasy',
      siteId: 'sentaient_fantasyquant',
      studioUrl: production.mayaEcosystemHandoff.studioUrl,
      aspectRatio: production.mayaEcosystemHandoff.aspectRatio,
      scenePresetId: production.mayaEcosystemHandoff.scenePresetId,
      title: production.mayaEcosystemHandoff.title,
      shotList: production.mayaEcosystemHandoff.shotList.map((s) => ({
        shotNumber: s.shotNumber,
        timestamp: s.timestamp,
        durationSec: s.durationSec,
        speakerId: s.speakerId,
        speakerName: s.speakerName,
        cameraFraming: s.cameraFraming,
        teleprompterLine: s.teleprompterLine,
        graphicOverlay: s.graphicOverlay,
      })),
    },
    visualSummary: {
      charts: production.charts.map((c, idx) => {
        const primaryKey = c.series[0]?.key || 'value';
        return {
          id: `${production.productionId}_c_${idx + 1}`,
          chartType: c.chartType,
          title: c.title,
          unit: c.unit,
          data: c.data.map((d) => ({
            label: String(d[c.xKey] ?? ''),
            value: Number(d[primaryKey] ?? 0),
          })),
        };
      }),
      tables: production.tables.map((t, idx) => ({
        id: `${production.productionId}_t_${idx + 1}`,
        title: t.title,
        headers: t.columns.map((col) => col.label),
        rows: t.rows.map((row) => t.columns.map((col) => row[col.key] ?? '')),
      })),
    },
  };
}

export function getScheduledMayaBroadcastFeed(): ScheduledMayaBroadcastFeed | null {
  if (globalThis.__fqScheduledMayaBroadcastFeed) {
    return globalThis.__fqScheduledMayaBroadcastFeed;
  }
  const disk = readFeedFromDisk();
  if (disk) {
    globalThis.__fqScheduledMayaBroadcastFeed = disk;
    return disk;
  }
  return null;
}

export async function refreshScheduledMayaBroadcastFeed(params: {
  triggerMode: string;
  store: QuantLedgerRuntimeState;
  analytics: FootballAnalyticsPayload;
  liveInjuries?: Array<{ team?: string; playerName?: string; status?: string; note?: string }>;
  persistToSupabase?: boolean;
  nowIso?: string;
}): Promise<{ feed: ScheduledMayaBroadcastFeed; summary: ScheduledFeedRefreshSummary }> {
  const nowIso = params.nowIso || new Date().toISOString();
  const triggerMode = params.triggerMode || 'daily_delta_refresh';
  const triggerCategory = resolveTriggerCategory(triggerMode);
  const season = params.store.activeCalendar.season || 2026;
  const week = params.store.activeCalendar.week || 17;
  const displayWeekLabel = params.store.activeCalendar.displayWeekLabel || `Week ${week}`;
  const catalog = buildMayaSportsNetworkCatalog();

  const existingDisk = readFeedFromDisk();
  const liveAlerts: BreakingSportsAlert[] = (params.liveInjuries || [])
    .slice(0, 6)
    .map((inj, idx) => {
      const team = String(inj.team || 'NFL').toUpperCase();
      const playerName = String(inj.playerName || 'Active Monitor');
      const status = String(inj.status || 'UPDATED').toUpperCase();
      return {
        alertId: `live-${team}-${idx}-${Date.now()}`,
        severity: /^(OUT|IR|DOUBTFUL)$/.test(status) ? 'CRITICAL' : 'HIGH',
        category: 'INJURY' as const,
        team,
        playerName,
        headline: `${playerName} (${team}): ${status}`,
        fantasyImpact: String(inj.note || `Check ${team} depth chart cascade & T-30m warmups.`),
        detectedAtIso: nowIso,
      };
    });

  const mergedAlerts =
    liveAlerts.length > 0
      ? [...liveAlerts, ...(existingDisk?.breakingInjuryAlerts || [])].slice(0, 8)
      : existingDisk?.breakingInjuryAlerts || [];

  // Always synthesize public_pro broadcasts (isAdmin: false strictly enforced)
  const makeEpisode = (
    format: BroadcastFormatId,
    category: Exclude<BroadcastTriggerCategory, 'DAILY_DELTA_BRIEF'>,
    categoryLabel: string,
    topicPrompt: string,
    cast: MayaSportsAnalystId[]
  ) =>
    adaptProductionToScheduledEpisode(
      produceMayaSportsBroadcast({
        format,
        topicPrompt,
        analystIds: cast,
        banterHeat: category === 'REALTIME_INJURY_WIRE' ? 'PLAYOFF_HYPE' : 'SPICY_DEBATE',
        sportFocus: 'NFL',
        store: params.store,
        footballPayload: params.analytics,
        isAdmin: false,
      }),
      category,
      categoryLabel,
      triggerMode
    );

  const scheduledProductions: ScheduledBroadcastEpisode[] = [
    makeEpisode(
      'PODCAST',
      'WEEK_SUMMARY',
      'Week Summary',
      `${displayWeekLabel} Post-Game Summary: biggest breakouts, injury dominoes & snap-share truths`,
      ['camille_hart', 'darius_knox', 'maya_vance', 'elena_rostova']
    ),
    makeEpisode(
      'SPORTS_PUBLICATION',
      'WEEK_SUMMARY',
      'Week Summary',
      `${displayWeekLabel} Editorial Magazine Dispatch: championships, FLEX audit & quarterback reads`,
      ['graham_mercer', 'troy_calloway', 'marcus_sterling', 'elena_rostova']
    ),
    makeEpisode(
      'STUDIO_PANEL',
      'UPCOMING_ANALYTICS',
      'Upcoming Game Analytics',
      `${displayWeekLabel} Upcoming Debate Desk: Bijan, Swift, Corum vs Chase Brown & FLEX Rashee Rice`,
      ['camille_hart', 'darius_knox', 'maya_vance', 'viktor_kaine']
    ),
    makeEpisode(
      'PLAY_BY_PLAY_BOOTH',
      'UPCOMING_ANALYTICS',
      'Upcoming Game Analytics',
      `${displayWeekLabel} Primetime Booth Preview: BAL @ CIN, KC @ LAC, NYG @ DAL 53.5 total`,
      ['vinnie_deluca', 'troy_calloway', 'marcus_sterling', 'elena_rostova']
    ),
    makeEpisode(
      'SIDELINE_COURTSIDE',
      'REALTIME_INJURY_WIRE',
      'Real-Time Injury Wire',
      `${displayWeekLabel} Live Injury & Lineup Wire: Worthy, CeeDee Lamb, TB Spine IRs & T-90m inactives`,
      ['elena_rostova', 'devon_reed', 'sienna_vale', 'darius_knox']
    ),
    makeEpisode(
      'CLIP_STUDIO_HANDOFF',
      'REALTIME_INJURY_WIRE',
      'Real-Time Injury Wire',
      `${displayWeekLabel} 60s Wire Reel: 3 lineup bombshells before kickoff`,
      ['vinnie_deluca', 'maya_vance', 'sienna_vale', 'devon_reed']
    ),
  ];

  const diskAvatarMap = new Map(
    (existingDisk?.avatarKnowledgePack || []).map((a) => [a.analystId, a])
  );

  const avatarKnowledgePack: ScheduledAvatarKnowledge[] = catalog.analysts.map((a) => {
    const prior = diskAvatarMap.get(a.id);
    const injuryAlerts = mergedAlerts.slice(0, 3).map((x) => `${x.team}: ${x.headline}`);
    const headlineTake =
      prior?.headlineTake ||
      `${displayWeekLabel} (${triggerCategory}) synced for ${a.name}: ${mergedAlerts[0]?.headline || 'slate live'}.`;
    const keyBulletPoints = prior?.keyBulletPoints || [
      ...mergedAlerts.slice(0, 2).map((x) => x.headline),
      'Synced live across FantasyQuant and SentAIent Maya.',
    ];
    const watchlistPlayers = prior?.watchlistPlayers || [
      'Bijan Robinson',
      'Blake Corum',
      'Rashee Rice',
      'Brevyn Spann-Ford',
    ];
    return {
      analystId: a.id,
      name: a.name,
      nickname: a.nickname,
      archetype: a.archetype,
      archetypeLabel: a.archetypeLabel,
      title: a.title,
      badgeText: a.badgeText,
      accentColor: a.accentColor,
      mayaTtsVoice: a.voiceProfile.mayaTtsVoice,
      sentaientAvatarPreset: a.sentaientAvatarPreset,
      wardrobePreset: a.wardrobePreset,
      updatedAtIso: nowIso,
      headlineTake,
      keyBulletPoints,
      watchlistPlayers,
      injuryAlerts,
      systemPromptBriefing: [
        `[${a.name} (${a.archetypeLabel}) — ${displayWeekLabel} Live Sync]`,
        `Headline: ${headlineTake}`,
        ...keyBulletPoints.map((b) => `- ${b}`),
        `Watchlist: ${watchlistPlayers.join(', ')}`,
      ].join('\n'),
    };
  });

  const feedId = `maya-sports-feed-${season}-w${week}-${triggerCategory.toLowerCase()}-${Date.parse(nowIso) || Date.now()}`;
  const feed: ScheduledMayaBroadcastFeed = {
    schemaVersion: 1,
    redactionTier: 'public_pro',
    feedId,
    generatedAtIso: nowIso,
    sourceRunId: `fq-cron-${triggerMode}-${Date.now()}`,
    triggerMode,
    triggerCategory,
    season,
    week,
    displayWeekLabel,
    summaryLine: `${displayWeekLabel} · ${avatarKnowledgePack.length}/12 avatars synced · ${scheduledProductions.length} broadcasts ready · ${mergedAlerts.length} live alerts (${triggerCategory})`,
    scheduleMatrix: DEFAULT_CADENCE_MATRIX.map((w) => ({
      ...w,
      isActiveTrigger: w.triggerMode === triggerMode,
    })),
    breakingInjuryAlerts: mergedAlerts,
    avatarKnowledgePack,
    scheduledProductions,
  };

  globalThis.__fqScheduledMayaBroadcastFeed = feed;

  let persistedSupabase = false;
  if (params.persistToSupabase !== false) {
    try {
      const supabase = getServiceSupabase();
      if (supabase) {
        const { error } = await supabase.from('maya_sports_broadcast_feed').upsert(
          [
            {
              id: 'latest',
              feed_id: feed.feedId,
              season: feed.season,
              week: feed.week,
              trigger_mode: feed.triggerMode,
              trigger_category: feed.triggerCategory,
              redaction_tier: 'public_pro',
              generated_at: feed.generatedAtIso,
              payload: feed,
              updated_at: nowIso,
            },
            {
              id: `feed_${feed.season}_w${feed.week}_${feed.triggerCategory.toLowerCase()}`,
              feed_id: feed.feedId,
              season: feed.season,
              week: feed.week,
              trigger_mode: feed.triggerMode,
              trigger_category: feed.triggerCategory,
              redaction_tier: 'public_pro',
              generated_at: feed.generatedAtIso,
              payload: feed,
              updated_at: nowIso,
            },
          ],
          { onConflict: 'id' }
        );
        persistedSupabase = !error;
      }
    } catch {
      persistedSupabase = false;
    }
  }

  let pushedWebhook = false;
  const webhookUrl = process.env.SENTAIENT_MAYA_FEED_WEBHOOK_URL?.trim();
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (webhookUrl && cronSecret) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cronSecret}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(feed),
      });
      pushedWebhook = res.ok;
    } catch {
      pushedWebhook = false;
    }
  }

  return {
    feed,
    summary: {
      feedId: feed.feedId,
      triggerMode,
      triggerCategory,
      avatarsUpdatedCount: feed.avatarKnowledgePack.length,
      productionsCount: feed.scheduledProductions.length,
      alertsCount: feed.breakingInjuryAlerts.length,
      persistedSupabase,
      pushedWebhook,
      generatedAtIso: nowIso,
    },
  };
}
