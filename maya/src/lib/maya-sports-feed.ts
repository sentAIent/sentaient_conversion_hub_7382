export interface MayaSportsFeedAlert {
  alertId: string;
  severity: 'CRITICAL' | 'HIGH' | 'MONITOR';
  category: string;
  team: string;
  playerName: string;
  headline: string;
  fantasyImpact: string;
  detectedAtIso: string;
}

export interface MayaSportsFeedAvatar {
  analystId: string;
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

export interface MayaSportsFeedTurn {
  turnId: string;
  speakerId: string;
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
}

export interface MayaSportsFeedEpisode {
  productionId: string;
  category: 'WEEK_SUMMARY' | 'UPCOMING_ANALYTICS' | 'REALTIME_INJURY_WIRE';
  categoryLabel: string;
  format: string;
  title: string;
  subtitle: string;
  triggerMode: string;
  generatedAtIso: string;
  estimatedDurationLabel: string;
  turns: MayaSportsFeedTurn[];
  publicationArticle: {
    masthead: string;
    headline: string;
    deck: string;
    byline: string;
    publishedLabel: string;
    lead: string;
    sections: Array<{
      heading: string;
      authorByline: string;
      body: string;
      keyTakeaway: string;
    }>;
    markdownExport: string;
  };
}

export interface MayaSportsFeedWeatherItem {
  matchup: string;
  homeTeam: string;
  tempF: number;
  windSpeedMph: number;
  windGustMph: number;
  windDirectionCompass: string;
  crossfieldWindMph: number;
  windRelativeToField: string;
  precipChancePct: number;
  precipType: string;
  severity: string;
  tacticalImpactNote: string;
}

export interface MayaSportsFeedPayload {
  schemaVersion: number;
  redactionTier: 'public_pro';
  feedId: string;
  generatedAtIso: string;
  triggerMode: string;
  triggerCategory: string;
  season: number;
  week: number;
  displayWeekLabel: string;
  summaryLine: string;
  breakingInjuryAlerts: MayaSportsFeedAlert[];
  weatherWatchlist?: MayaSportsFeedWeatherItem[];
  avatarKnowledgePack: MayaSportsFeedAvatar[];
  scheduledProductions: MayaSportsFeedEpisode[];
}

export async function fetchMayaSportsFeed(options?: {
  refresh?: boolean;
}): Promise<MayaSportsFeedPayload | null> {
  const qs = options?.refresh ? '?refresh=1' : '';
  const candidates = [
    `/.netlify/functions/maya-sports-feed${qs}`,
    '/maya/data/maya-sports-broadcast-feed.json',
    '/data/maya-sports-broadcast-feed.json',
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) continue;
      const json = (await res.json()) as Partial<MayaSportsFeedPayload>;
      if (
        json &&
        json.redactionTier === 'public_pro' &&
        Array.isArray(json.scheduledProductions)
      ) {
        return json as MayaSportsFeedPayload;
      }
    } catch {
      // try next fallback source
    }
  }
  return null;
}
