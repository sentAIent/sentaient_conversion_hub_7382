import type { FootballAnalyticsPayload } from '@/lib/quant/footballAnalyticsEngine';
import type { QuantLedgerRuntimeState } from '@/lib/quant/quantLedgerStore';
import {
  buildVerifiedWeek17QbProjections,
  buildVerifiedWeek17LiveSlate,
} from '@/lib/quant/autonomousWeeklyEngine';
import {
  buildVerifiedWeek17SkillProjections,
  computeEffectiveWeekDefense,
} from '@/lib/quant/effectiveMatchupEngine';
import {
  MAYA_QUANT_AVATARS,
  type MayaChartSpec,
  type MayaQuantResponse,
  type MayaTableSpec,
} from '@/lib/quant/mayaQuantBrain';
import type { AnalyticalPerspectivesConfig } from '@/lib/quant/analyticalPerspectivesEngine';
import {
  sanitizeBroadcastCopy,
  type ContentRatingTier,
} from '@/lib/compliance/contentRatingEngine';
import {
  buildOnDemandTargetDirectory,
  formatScoringLabel,
  runOnDemandTargetAnalysis,
  type AnalysisTargetMode,
  type OnDemandAnalysisReport,
  type ScoringFormatKey,
} from './onDemandTargetAnalyzer';

export type AnalystArchetypeId =
  | 'former_player'
  | 'data_quant'
  | 'play_by_play'
  | 'sideline_courtside'
  | 'sharp_bettor'
  | 'studio_journalist';

export type MayaSportsAnalystId =
  | 'darius_knox'
  | 'troy_calloway'
  | 'maya_vance'
  | 'marcus_sterling'
  | 'vinnie_deluca'
  | 'harlan_brooks'
  | 'elena_rostova'
  | 'devon_reed'
  | 'viktor_kaine'
  | 'sienna_vale'
  | 'camille_hart'
  | 'graham_mercer';

export type BroadcastFormatId =
  | 'PODCAST'
  | 'STUDIO_PANEL'
  | 'PLAY_BY_PLAY_BOOTH'
  | 'SIDELINE_COURTSIDE'
  | 'SPORTS_PUBLICATION'
  | 'CLIP_STUDIO_HANDOFF';

export type BanterHeatLevel = 'CALM_EDITORIAL' | 'SPICY_DEBATE' | 'PLAYOFF_HYPE';

export interface MayaSportsAnalyst {
  id: MayaSportsAnalystId;
  name: string;
  nickname: string;
  archetype: AnalystArchetypeId;
  archetypeLabel: string;
  title: string;
  credentials: string;
  bio: string;
  signatureStyle: string;
  catchphrases: string[];
  accentColor: string;
  badgeText: string;
  sentaientAvatarPreset: string;
  wardrobePreset: string;
  voiceProfile: {
    mayaTtsVoice: string;
    webSpeechPitch: number;
    webSpeechRate: number;
    cadence: string;
  };
  specialties: string[];
  rivalryWith: MayaSportsAnalystId[];
}

export interface MayaBroadcastFormatMeta {
  id: BroadcastFormatId;
  label: string;
  shortLabel: string;
  tagline: string;
  defaultCast: MayaSportsAnalystId[];
  sceneSetting: string;
  accentColor: string;
  aspectHint: string;
  estimatedDuration: string;
}

export interface MayaBroadcastTurn {
  turnId: string;
  speakerId: MayaSportsAnalystId;
  speakerName: string;
  nickname: string;
  archetype: AnalystArchetypeId;
  cueType:
    | 'OPEN'
    | 'ANALYSIS'
    | 'COUNTERPOINT'
    | 'INTERRUPTION'
    | 'SIDELINE_TOSS'
    | 'PLAY_CALL'
    | 'VERDICT';
  stageDirection: string;
  text: string;
  voiceScript: string;
  highlightStat?: string;
  accentColor: string;
  timestampLabel: string;
}

export interface PublicationSection {
  heading: string;
  authorId: MayaSportsAnalystId;
  authorByline: string;
  body: string;
  keyTakeaway: string;
}

export interface SportsPublicationArticle {
  masthead: string;
  headline: string;
  deck: string;
  byline: string;
  publishedLabel: string;
  readTimeLabel: string;
  lead: string;
  sections: PublicationSection[];
  pullQuotes: Array<{ quote: string; attribution: string }>;
  filmRoomSidebar: string[];
  quantBox: Array<{ label: string; value: string }>;
  markdownExport: string;
}

export interface MayaEcosystemShotSpec {
  shotNumber: number;
  timestamp: string;
  durationSec: number;
  speakerId: MayaSportsAnalystId;
  speakerName: string;
  cameraFraming: 'wide_desk' | 'tight_closeup' | 'split_screen' | 'sideline_handheld' | 'lower_third_graphic';
  wardrobePreset: string;
  lightingCue: string;
  teleprompterLine: string;
  graphicOverlay?: string;
}

export interface MayaEcosystemHandoffPayload {
  appId: 'fantasy';
  siteId: 'sentaient_fantasyquant';
  studioUrl: string;
  scenePresetId: string;
  aspectRatio: '9:16' | '16:9';
  aestheticId: string;
  title: string;
  castAvatars: Array<{
    analystId: MayaSportsAnalystId;
    name: string;
    sentaientAvatarPreset: string;
    mayaTtsVoice: string;
    wardrobePreset: string;
  }>;
  shotList: MayaEcosystemShotSpec[];
}

export interface BroadcastEpisodePreset {
  id: string;
  title: string;
  subtitle: string;
  format: BroadcastFormatId;
  banterHeat: BanterHeatLevel;
  analystIds: MayaSportsAnalystId[];
  topicPrompt: string;
}

export interface MayaBroadcastProduction {
  productionId: string;
  format: BroadcastFormatId;
  formatMeta: MayaBroadcastFormatMeta;
  banterHeat: BanterHeatLevel;
  lockerRoomMode: boolean;
  contentRating: ContentRatingTier;
  sportFocus: 'NFL' | 'NBA' | 'MULTI_SPORT';
  topicPrompt: string;
  title: string;
  subtitle: string;
  cast: MayaSportsAnalyst[];
  disagreementScore: number;
  estimatedDurationLabel: string;
  chapters: Array<{ title: string; timestamp: string }>;
  turns: MayaBroadcastTurn[];
  charts: MayaChartSpec[];
  tables: MayaTableSpec[];
  visualPayload: MayaQuantResponse;
  publicationArticle: SportsPublicationArticle;
  mayaEcosystemHandoff: MayaEcosystemHandoffPayload;
  analysisReport?: OnDemandAnalysisReport;
  followUpPrompts: string[];
  generatedAtIso: string;
}

export const ANALYST_ARCHETYPE_LABELS: Record<AnalystArchetypeId, string> = {
  former_player: 'Former Pro Player',
  data_quant: 'Data Analytics Expert',
  play_by_play: 'Play-by-Play Announcer',
  sideline_courtside: 'Sideline & Courtside Insider',
  sharp_bettor: 'Sharp Bettor & Props Trader',
  studio_journalist: 'Studio Anchor & Columnist',
};

export const FICTIONAL_CAST_DISCLOSURE = {
  title: 'FICTIONAL CHARACTERS DISCLOSURE',
  lines: [
    'ALL CHARACTERS AND ANALYST PERSONAS IN THIS BROADCAST — EVEN THOSE WHO LOOK LIKE 7-RING HALL OF FAME QUARTERBACKS — ARE ENTIRELY FICTIONAL AND PURELY IMAGINARY.',
    'NO CHARACTER, LIKENESS, VOICE, OR PERSONALITY IS EVER TAKEN FROM REAL LIFE. ALL ANALYST VOICES ARE IMPERSONATED... POORLY.',
    'THE FOLLOWING PROGRAM CONTAINS UNHINGED FOOTBALL SLANG AND SHARP QUANT TAKES, AND DUE TO ITS CONTENT IT SHOULD NOT BE MISTAKEN FOR REAL-LIFE BIOGRAPHY BY ANYONE.',
  ],
  shortBanner:
    'ALL CHARACTERS & VOICES ARE ENTIRELY FICTIONAL AND PURELY IMAGINARY — NEVER TAKEN FROM REAL LIFE. ALL VOICES ARE IMPERSONATED... POORLY.',
} as const;

export const MAYA_SPORTS_ANALYSTS: readonly MayaSportsAnalyst[] = [
  // 1. Former Pro Players (2 options)
  {
    id: 'darius_knox',
    name: 'Darius Knox',
    nickname: 'Tank',
    archetype: 'former_player',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.former_player,
    title: '12-Year All-Pro LB & Film Room General',
    credentials: '2x All-Pro · 1,180 Career Tackles · Super Bowl Champion',
    bio: 'Reads offensive lines, A-gap stunts, and hot-hand running back rotations from 12 NFL seasons in the middle of the box.',
    signatureStyle: 'Gravelly, locker-room blunt, challenges pure spreadsheet takes with pad-level reality.',
    catchphrases: [
      'Pull up the All-22 and stop staring at Excel!',
      'When your nose tackle hits IR, everybody suddenly gets five yards before contact.',
      'Coaches trust the guy who just dropped 166 yards and two scores on tape.',
    ],
    accentColor: '#f97316',
    badgeText: 'EX-ALL-PRO LB',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'executive_tailored',
    voiceProfile: { mayaTtsVoice: 'tank', webSpeechPitch: 0.84, webSpeechRate: 0.99, cadence: 'Boisterous, punchy, pauses for emphasis' },
    specialties: ['Front-7 Trench Integrity', 'RB Hot-Hand Splits', 'Red-Zone Physicality'],
    rivalryWith: ['maya_vance', 'viktor_kaine'],
  },
  {
    id: 'troy_calloway',
    name: 'Troy Calloway',
    nickname: 'Seven-Ring',
    archetype: 'former_player',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.former_player,
    title: 'Fictional 7-Ring Hall-of-Fame Pocket QB & Booth Legend',
    credentials: '7x Fictional Rings · 89,214 Imaginary Yards · Strictly Imaginary Film Room',
    bio: 'Breaks down coverage disguises, progression timing, deep-ball chemistry, and blitz hot reads like a live QB meeting room.',
    signatureStyle: 'Poised, surgical, deadpan pocket perfectionist who calls live arm talent straight from the booth.',
    catchphrases: [
      'Look at the safety rotation post-snap — that throw is wide open.',
      "Give this quarterback a clean pocket and he's going to be out there slanging pissmissiles all afternoon.",
      'You cannot judge a rookie QB without looking at his third-read protection.',
    ],
    accentColor: '#fb923c',
    badgeText: '7-RING HOF QB',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'founder_minimal',
    voiceProfile: { mayaTtsVoice: 'troy', webSpeechPitch: 0.93, webSpeechRate: 1.0, cadence: 'Smooth, articulate, rhythmic coach-speak' },
    specialties: ['Coverage Disguises', 'QB Decision Timing', 'WR/TE Route Trees'],
    rivalryWith: ['marcus_sterling', 'vinnie_deluca'],
  },

  // 2. Data Analytics Experts (2 options)
  {
    id: 'maya_vance',
    name: 'Maya Vance',
    nickname: 'Maya',
    archetype: 'data_quant',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.data_quant,
    title: 'Chief Quant & Probability Architect',
    credentials: 'PhD Stochastic Modeling · SentAIent Maya Host',
    bio: 'Connects FantasyQuant’s 7-box audit gate, effective defense rank translator, and P10–P90 outcome distributions directly to every debate.',
    signatureStyle: 'Razor-sharp, unflappable, turns hot takes into exact probabilities and distributions.',
    catchphrases: [
      'Show me the distribution, not just the highlight reel.',
      'The season-long rank is lying to you — effective rank tells the real story.',
      'Floor, median, ceiling: let the numbers settle the shouting match.',
    ],
    accentColor: '#06b6d4',
    badgeText: 'CHIEF QUANT',
    sentaientAvatarPreset: '/avatars/vrm1-sample.vrm',
    wardrobePreset: 'executive_tailored',
    voiceProfile: { mayaTtsVoice: 'maya', webSpeechPitch: 1.05, webSpeechRate: 1.02, cadence: 'Crisp, upbeat, mathematically authoritative' },
    specialties: ['Effective Defense Modeling', 'P10–P90 Distributions', '7-Box Audit Gates'],
    rivalryWith: ['darius_knox', 'vinnie_deluca'],
  },
  {
    id: 'marcus_sterling',
    name: 'Dr. Marcus Sterling',
    nickname: 'Stat Doc',
    archetype: 'data_quant',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.data_quant,
    title: '10Hz RFID Trench & Telemetry Quant',
    credentials: 'MIT Data Science · NGS Tracking Specialist',
    bio: 'Lives inside Yards Before Contact, Pass Block Win Rate, Yards After Contact, and target-group CPOE splits.',
    signatureStyle: 'Clinical, laser-focused on micro-telemetry that exposes box-score mirages.',
    catchphrases: [
      'Tracking data saw that collapse three weeks before the standings did.',
      'Separate OL creation from RB creation before you crown anybody.',
      'Control for air yards and separation — the sample size screams signal.',
    ],
    accentColor: '#10b981',
    badgeText: 'TRENCH TELEMETRY',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'founder_minimal',
    voiceProfile: { mayaTtsVoice: 'atlas', webSpeechPitch: 0.91, webSpeechRate: 1.0, cadence: 'Measured, precise, professorial calm' },
    specialties: ['OL YBC & PBWR', 'RB YACo Efficiency', 'WR YPRR / YACOE'],
    rivalryWith: ['troy_calloway', 'graham_mercer'],
  },

  // 3. Play-by-Play Announcers (2 options)
  {
    id: 'vinnie_deluca',
    name: 'Vinnie DeLuca',
    nickname: 'Boom',
    archetype: 'play_by_play',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.play_by_play,
    title: 'Primetime High-Voltage Play-by-Play',
    credentials: '3x Emmy Nominee · Primetime Booth Voice',
    bio: 'Calls every lineup debate and fourth-quarter drive like a walk-off overtime touchdown on national television.',
    signatureStyle: 'Electric, theatrical, quick-witted transitions that turn stats into drama.',
    catchphrases: [
      'BUCKLE UP, AMERICA — we have a championship week powder keg!',
      'OH MY GOODNESS, HE JUST FLIPPED THE SLATE ON ITS HEAD!',
      'Toss it down to the sideline — the meter is hitting RED!',
    ],
    accentColor: '#ef4444',
    badgeText: 'PRIMETIME PBP',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'creator_street',
    voiceProfile: { mayaTtsVoice: 'vinnie', webSpeechPitch: 1.04, webSpeechRate: 1.12, cadence: 'Fast, crescendoing, broadcast showmanship' },
    specialties: ['High-Energy Booth Calls', 'Momentum Swings', 'Cold Opens & Hooks'],
    rivalryWith: ['maya_vance', 'harlan_brooks'],
  },
  {
    id: 'harlan_brooks',
    name: 'Harlan Brooks',
    nickname: 'The Voice',
    archetype: 'play_by_play',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.play_by_play,
    title: 'Classic Network Broadcast Voice',
    credentials: '25 Years Network TV · 4x Championship Broadcasts',
    bio: 'Brings iconic big-game gravitas, poetic phrasing, and crisp booth pacing that lets the biggest moments breathe.',
    signatureStyle: 'Baritone, cinematic, timeless Sunday-afternoon command.',
    catchphrases: [
      'Late December football has a way of separating poetry from panic.',
      'And down the sideline goes the season — with one decisive call left.',
      'Let us set the stage inside the dome where championships are decided.',
    ],
    accentColor: '#eab308',
    badgeText: 'NETWORK PBP',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'executive_tailored',
    voiceProfile: { mayaTtsVoice: 'harlan', webSpeechPitch: 0.86, webSpeechRate: 0.96, cadence: 'Resonant, deliberate, dramatic timing' },
    specialties: ['Big-Game Storytelling', 'Booth Orchestration', 'Cinematic Intros'],
    rivalryWith: ['vinnie_deluca'],
  },

  // 4. Sideline & Courtside Insiders (2 options)
  {
    id: 'elena_rostova',
    name: 'Elena Rostova',
    nickname: 'Wire',
    archetype: 'sideline_courtside',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.sideline_courtside,
    title: 'Lead Sideline & Injury Cascade Insider',
    credentials: 'NFL Insider · T-90m Inactives Specialist',
    bio: 'Tracks every Wednesday walkthrough, IR transaction, ankle tape job, and coaching whisper before Vegas finishes moving.',
    signatureStyle: 'Urgent, scoop-driven, always two texts ahead of the broadcast booth.',
    catchphrases: [
      'Reporting live from the tunnel — here is what the practice report actually means.',
      'Keep one eye on Friday’s final tag before you lock a single slot.',
      'Nobody on the broadcast desk mentioned this IR domino, so I am putting it on the record.',
    ],
    accentColor: '#f59e0b',
    badgeText: 'SIDELINE INSIDER',
    sentaientAvatarPreset: '/avatars/vrm1-sample.vrm',
    wardrobePreset: 'alpine_pro',
    voiceProfile: { mayaTtsVoice: 'elena', webSpeechPitch: 1.03, webSpeechRate: 1.03, cadence: 'Alert, rapid, live-dispatch precision' },
    specialties: ['IR & Injury Cascades', 'T-90m Inactive Scoops', 'Coaching Staff Reads'],
    rivalryWith: ['graham_mercer'],
  },
  {
    id: 'devon_reed',
    name: 'Devon Reed',
    nickname: 'Courtside',
    archetype: 'sideline_courtside',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.sideline_courtside,
    title: 'Courtside & Locker Room Reporter',
    credentials: 'Cross-Sport Sideline · Turf, Wind & Vibe Check',
    bio: 'Covers both NFL sidelines and NBA courtside beats — capturing warm-up body language, wind gusts, and locker-room chemistry.',
    signatureStyle: 'Conversational, observant, bridges player energy with live game environment.',
    catchphrases: [
      'Standing right behind the bench — the energy around this backfield tells you everything.',
      'Wind flags are snapping sideways on the north end zone right now.',
      'You can hear the confidence in the huddle during pregame walk-throughs.',
    ],
    accentColor: '#14b8a6',
    badgeText: 'COURTSIDE LIVE',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'creator_street',
    voiceProfile: { mayaTtsVoice: 'devon', webSpeechPitch: 0.96, webSpeechRate: 1.03, cadence: 'Warm, vivid, live on-the-scene energy' },
    specialties: ['Warmup Body Language', 'Stadium Weather & Turf', 'NFL/NBA Crossover Beats'],
    rivalryWith: ['viktor_kaine'],
  },

  // 5. Sharp Bettors & Props Traders (2 options)
  {
    id: 'viktor_kaine',
    name: 'Viktor Kaine',
    nickname: 'Syndicate',
    archetype: 'sharp_bettor',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.sharp_bettor,
    title: 'Syndicate Risk & CLV Strategist',
    credentials: 'Former Quantitative Desk Lead · Market Efficiency',
    bio: 'Fades public narratives ruthlessly, tracks closing line value, and sizes every risk play with disciplined bankroll theory.',
    signatureStyle: 'Cool, contrarian, ruthlessly allergic to recency bias.',
    catchphrases: [
      'The public is buying the jersey name; the market already priced the downside.',
      'Do not confuse a good story with positive expected value.',
      'If everyone on TV loves it at kickoff, ask who is holding the other ticket.',
    ],
    accentColor: '#a855f7',
    badgeText: 'SHARP SYNDICATE',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'founder_minimal',
    voiceProfile: { mayaTtsVoice: 'viktor', webSpeechPitch: 0.87, webSpeechRate: 0.97, cadence: 'Dry, surgical, unapologetically skeptical' },
    specialties: ['Closing Line Value', 'Contrarian Leverage', 'Bankroll Risk Control'],
    rivalryWith: ['darius_knox', 'devon_reed'],
  },
  {
    id: 'sienna_vale',
    name: 'Sienna Vale',
    nickname: 'Props Queen',
    archetype: 'sharp_bettor',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.sharp_bettor,
    title: 'Vegas Props & SGP Floor Trader',
    credentials: 'Ex-Las Vegas Oddsmaker · Player Prop Correlation',
    bio: 'Prices player props, alt-yardage ladders, and correlated same-game stacks faster than anyone in the studio.',
    signatureStyle: 'Fast-talking, sharp-eyed, always spots mispriced backup usage and RB checkdown props.',
    catchphrases: [
      'The TD line moved, the reception prop did not — that is your window.',
      'Stack the dome shootout, fade the injured spine, pocket the correlation.',
      'Backup breakouts create the softest prop numbers on Wednesday night.',
    ],
    accentColor: '#ec4899',
    badgeText: 'PROPS TRADER',
    sentaientAvatarPreset: '/avatars/vrm1-sample.vrm',
    wardrobePreset: 'executive_tailored',
    voiceProfile: { mayaTtsVoice: 'sienna', webSpeechPitch: 1.07, webSpeechRate: 1.06, cadence: 'Brisk, savvy, trading-floor swagger' },
    specialties: ['Player Prop Ladders', 'Correlated SGP Stacks', 'Market Mispricings'],
    rivalryWith: ['harlan_brooks'],
  },

  // 6. Studio Anchors & Sports Journalists (2 options)
  {
    id: 'camille_hart',
    name: 'Camille Hart',
    nickname: 'Host',
    archetype: 'studio_journalist',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.studio_journalist,
    title: 'Studio Anchor & Debate Moderator',
    credentials: 'Prime Desk Host · Cross-Platform Showrunner',
    bio: 'Steers fiery panels, keeps ex-players and quants on the clock, calls out contradictions, and nails every segment verdict.',
    signatureStyle: 'Commanding, witty, keeps debates razor-sharp and viewer-friendly.',
    catchphrases: [
      'Hold on — Tank, let Maya finish the number before you throw a penalty flag!',
      'Thirty seconds on the clock: give America ONE name and stand on it.',
      'That is why we sit tape and telemetry at the same desk.',
    ],
    accentColor: '#38bdf8',
    badgeText: 'STUDIO ANCHOR',
    sentaientAvatarPreset: '/avatars/vrm1-sample.vrm',
    wardrobePreset: 'executive_tailored',
    voiceProfile: { mayaTtsVoice: 'camille', webSpeechPitch: 1.01, webSpeechRate: 1.03, cadence: 'Confident, crisp, TV-anchor pacing' },
    specialties: ['Panel Moderation', 'Debate Framing', 'Audience Verdicts'],
    rivalryWith: ['vinnie_deluca'],
  },
  {
    id: 'graham_mercer',
    name: 'Graham Mercer',
    nickname: 'The Pen',
    archetype: 'studio_journalist',
    archetypeLabel: ANALYST_ARCHETYPE_LABELS.studio_journalist,
    title: 'Longform Sports Columnist & Managing Editor',
    credentials: 'National Magazine Writer · 2x Sports Feature Award',
    bio: 'Turns raw Week 17 debates, injury ripples, and analytics revelations into crisp, publication-grade magazine features.',
    signatureStyle: 'Literary, analytical, frames statistics inside unforgettable human narratives.',
    catchphrases: [
      'Every box score hides a locker-room storyline waiting to be written.',
      'The headline writes itself when the front office changes a defense overnight.',
      'Zoom out one level and you see the exact pivot that decided the trophy.',
    ],
    accentColor: '#94a3b8',
    badgeText: 'SENIOR COLUMNIST',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'founder_minimal',
    voiceProfile: { mayaTtsVoice: 'graham', webSpeechPitch: 0.9, webSpeechRate: 0.96, cadence: 'Warm, literate, editorial documentary feel' },
    specialties: ['Longform Features', 'Editorial Headlines', 'Narrative Synthesis'],
    rivalryWith: ['marcus_sterling', 'elena_rostova'],
  },
];

export const MAYA_BROADCAST_FORMATS: readonly MayaBroadcastFormatMeta[] = [
  {
    id: 'PODCAST',
    label: 'The Quant & Film Podcast',
    shortLabel: 'Podcast',
    tagline: 'Long-form studio roundtable: Cold Open → Tape vs. Numbers → Hot-Hand Audit → Lock of the Week.',
    defaultCast: ['camille_hart', 'darius_knox', 'maya_vance', 'elena_rostova'],
    sceneSetting: 'Acoustic Studio Table · Multi-Mic Boom Setup',
    accentColor: '#06b6d4',
    aspectHint: '16:9 / Audio Feed',
    estimatedDuration: '4 min read · ~3:40 audio',
  },
  {
    id: 'STUDIO_PANEL',
    label: 'Sunday Countdown Debate Desk',
    shortLabel: 'Studio Panel',
    tagline: 'Fast-paced 4-seat TV clash pitting former pros against data quants and Vegas sharps.',
    defaultCast: ['camille_hart', 'darius_knox', 'maya_vance', 'viktor_kaine'],
    sceneSetting: 'Glass Desk Broadcast Stage · LED Matchup Wall',
    accentColor: '#f97316',
    aspectHint: '16:9 Live Desk',
    estimatedDuration: '3 min read · ~2:50 audio',
  },
  {
    id: 'PLAY_BY_PLAY_BOOTH',
    label: 'Primetime Broadcast Booth',
    shortLabel: 'Play-by-Play',
    tagline: 'Electric game-call booth pairing play-by-play energy with ex-QB color and sideline tosses.',
    defaultCast: ['vinnie_deluca', 'troy_calloway', 'elena_rostova', 'marcus_sterling'],
    sceneSetting: 'High-Altitude Stadium Booth · Crowd Bed & Replay Telestrator',
    accentColor: '#ef4444',
    aspectHint: '16:9 Broadcast Feed',
    estimatedDuration: '3 min read · ~2:35 audio',
  },
  {
    id: 'SIDELINE_COURTSIDE',
    label: 'Sideline & Courtside Live Wire',
    shortLabel: 'Sideline / Courtside',
    tagline: 'Pre-kickoff tunnel dispatches, wind/turf checks, warmup body language & injury cascades.',
    defaultCast: ['elena_rostova', 'devon_reed', 'darius_knox', 'sienna_vale'],
    sceneSetting: 'Field-Level Sideline & Courtside Press Row · Live IFB',
    accentColor: '#f59e0b',
    aspectHint: '9:16 Mobile Live',
    estimatedDuration: '3 min read · ~2:25 audio',
  },
  {
    id: 'SPORTS_PUBLICATION',
    label: 'Editorial Sports Publication',
    shortLabel: 'Publication',
    tagline: 'Print/digital magazine dispatch with headline, deck, multi-bylined sections, pull quotes & Markdown export.',
    defaultCast: ['graham_mercer', 'troy_calloway', 'marcus_sterling', 'elena_rostova'],
    sceneSetting: 'Newsroom Print & Digital Feature Layout',
    accentColor: '#94a3b8',
    aspectHint: 'Editorial Article + MD',
    estimatedDuration: '5 min magazine read',
  },
  {
    id: 'CLIP_STUDIO_HANDOFF',
    label: 'SentAIent Maya Clip Director',
    shortLabel: 'Maya Clips',
    tagline: 'Timecoded 9:16 video shot list, camera cues, wardrobe presets & SentAIent Maya Studio handoff.',
    defaultCast: ['vinnie_deluca', 'maya_vance', 'sienna_vale', 'devon_reed'],
    sceneSetting: 'SentAIent Maya Multi-Track Video Timeline',
    accentColor: '#a855f7',
    aspectHint: '9:16 Social Reel',
    estimatedDuration: '60s cut · 6 shots',
  },
];

export const BROADCAST_EPISODE_PRESETS: readonly BroadcastEpisodePreset[] = [
  {
    id: 'w17_rb_clash',
    title: 'Week 17 RB Wars: Vita Vea IR vs. Perine Breakout',
    subtitle: 'Corum surges past Chase Brown while Tank Knox clashes with Maya Vance on short-week splits.',
    format: 'STUDIO_PANEL',
    banterHeat: 'SPICY_DEBATE',
    analystIds: ['camille_hart', 'darius_knox', 'maya_vance', 'viktor_kaine'],
    topicPrompt: 'Pick 4 Week 17 RBs: Bijan Robinson, D’Andre Swift, Blake Corum (TB Vita Vea IR), Chase Brown (Samaje Perine 166-yd W16), Emmett Johnson, Jonah Coleman',
  },
  {
    id: 'w17_qb_wr_pod',
    title: 'Quant & Film Pod: Winston Dome Shootout & Pat Bryant',
    subtitle: 'Inside Jameis Winston’s weapons (Nabers + Malachi Fields + Likely) and Pat Bryant’s breakout.',
    format: 'PODCAST',
    banterHeat: 'CALM_EDITORIAL',
    analystIds: ['camille_hart', 'troy_calloway', 'maya_vance', 'elena_rostova'],
    topicPrompt: 'Week 17 QB & WR decisions: Jameis Winston vs Cam Ward/Shedeur/Herbert plus Pat Bryant, Parker Washington, and Rashee Rice',
  },
  {
    id: 'tnf_booth_wire',
    title: 'TNF Primetime Booth: Ravens Secondary Collapse @ Bengals',
    subtitle: 'Vinnie DeLuca & Troy Calloway call BAL@CIN with Elena Rostova’s live injury wire.',
    format: 'PLAY_BY_PLAY_BOOTH',
    banterHeat: 'PLAYOFF_HYPE',
    analystIds: ['vinnie_deluca', 'troy_calloway', 'elena_rostova', 'marcus_sterling'],
    topicPrompt: 'Thursday Night Football BAL @ CIN: Hamilton/Humphrey/Awuzie OUT, Chase Brown vs Samaje Perine split, Roquan Smith IDP tackle funnel',
  },
  {
    id: 'editorial_championship',
    title: 'Championship Issue: Guardrails That Win December Trophies',
    subtitle: 'Graham Mercer anchors a full magazine feature translating injuries, tape, and tracking metrics.',
    format: 'SPORTS_PUBLICATION',
    banterHeat: 'CALM_EDITORIAL',
    analystIds: ['graham_mercer', 'troy_calloway', 'marcus_sterling', 'elena_rostova'],
    topicPrompt: 'Week 17 championship blueprint: effective defense rankings after IRs, OL absences, backup hot-hand splits, and top starts',
  },
];

export function getSportsAnalystById(id: string): MayaSportsAnalyst | undefined {
  return MAYA_SPORTS_ANALYSTS.find((a) => a.id === id);
}

export function getBroadcastFormatMeta(id: BroadcastFormatId): MayaBroadcastFormatMeta {
  return MAYA_BROADCAST_FORMATS.find((f) => f.id === id) || MAYA_BROADCAST_FORMATS[0];
}

export function buildMayaSportsNetworkCatalog(options?: { lockerRoomMode?: boolean }) {
  const allowLockerRoom = options?.lockerRoomMode === true;
  const analysts = MAYA_SPORTS_ANALYSTS.map((a) => ({
    ...a,
    catchphrases: a.catchphrases.map((c) => sanitizeBroadcastCopy(c, allowLockerRoom)),
  }));
  const byArchetype = (Object.keys(ANALYST_ARCHETYPE_LABELS) as AnalystArchetypeId[]).map(
    (archetype) => ({
      archetype,
      label: ANALYST_ARCHETYPE_LABELS[archetype],
      analysts: analysts.filter((a) => a.archetype === archetype),
    })
  );
  return {
    totalAnalysts: analysts.length,
    totalFormats: MAYA_BROADCAST_FORMATS.length,
    archetypes: byArchetype,
    analysts,
    formats: [...MAYA_BROADCAST_FORMATS],
    presets: [...BROADCAST_EPISODE_PRESETS],
    targetDirectory: buildOnDemandTargetDirectory(),
    legacyPopupAvatarCount: MAYA_QUANT_AVATARS.length,
    sentaientBridge: {
      appId: 'fantasy',
      siteId: 'sentaient_fantasyquant',
      ttsBridgeRoute: '/api/maya/tts-bridge',
      studioBaseUrl: 'https://sentaient.com/maya',
    },
  };
}

function buildVoiceLine(text: string): string {
  return text.replace(/`/g, '').replace(/\s+/g, ' ').trim();
}

function pickCast(
  formatMeta: MayaBroadcastFormatMeta,
  requestedIds?: MayaSportsAnalystId[]
): MayaSportsAnalyst[] {
  const valid = (requestedIds || [])
    .map((id) => getSportsAnalystById(id))
    .filter((a): a is MayaSportsAnalyst => Boolean(a));
  const deduped: MayaSportsAnalyst[] = [];
  for (const a of valid) {
    if (!deduped.some((x) => x.id === a.id)) deduped.push(a);
  }
  if (deduped.length >= 2) return deduped.slice(0, 5);
  return formatMeta.defaultCast
    .map((id) => getSportsAnalystById(id))
    .filter((a): a is MayaSportsAnalyst => Boolean(a));
}

function buildAnalystVoiceCommentary(params: {
  analyst: MayaSportsAnalyst;
  format: BroadcastFormatId;
  banterHeat: BanterHeatLevel;
  topicPrompt: string;
  winstonPts: string;
  corumPpr: number;
  brownPpr: number;
  bijanPpr: number;
  swiftPpr: number;
  bryantPpr: number;
  washingtonPpr: number;
  tbSeasonRank: number;
  tbEffRank: number;
  balPassSeason: number;
  balPassEff: number;
  topOlTeam: string;
  topOlYbc: number;
  topQbCpoeTeam: string;
  topQbCpoeVal: number;
  isAdmin: boolean;
}): {
  cueType: MayaBroadcastTurn['cueType'];
  stageDirection: string;
  text: string;
  highlightStat?: string;
} {
  const { analyst, format, banterHeat } = params;
  const spicyPrefix =
    banterHeat === 'SPICY_DEBATE'
      ? 'Stop right there — '
      : banterHeat === 'PLAYOFF_HYPE'
        ? 'OH! Listen to this! '
        : '';

  switch (analyst.id) {
    case 'camille_hart':
      return {
        cueType: 'OPEN',
        stageDirection: 'Turns to the main desk camera as lower-third graphics animate in.',
        text: `Welcome to ${getBroadcastFormatMeta(format).label}! Tonight we tackle "${params.topicPrompt.slice(0, 120)}" — tape, tracking data, injuries, and Vegas prices all sharing one desk. Let's settle Blake Corum vs. Chase Brown and lock in our championship starts.`,
        highlightStat: `${params.tbSeasonRank}→#${params.tbEffRank} TB Eff. Run D`,
      };
    case 'vinnie_deluca':
      return {
        cueType: 'PLAY_CALL',
        stageDirection: 'Leans into the booth headset with rising broadcast energy.',
        text: `BUCKLE UP, AMERICA! Fourth-and-season, championship trophy on the line! Blake Corum takes the handoff straight into a Buccaneers defense MISSING Vita Vea, Josiah Trotter, AND Antoine Winfield Jr. — ${params.corumPpr} projected PPR points! And down the seam? Pat Bryant catches his third straight week's touchdown with ${params.bryantPpr} PPR! TOSS IT TO THE ANALYSTS!`,
        highlightStat: `Corum ${params.corumPpr} · Bryant ${params.bryantPpr} PPR`,
      };
    case 'harlan_brooks':
      return {
        cueType: 'PLAY_CALL',
        stageDirection: 'Warm stadium ambience rises as Harlan sets the cinematic scene.',
        text: `Late December football separates patience from panic. Inside Tampa Bay, an injured defensive spine turns a season-long #${params.tbSeasonRank} wall into a #${params.tbEffRank} vulnerability. Across the map in Dallas, Jameis Winston steps indoors with Malik Nabers, Malachi Fields, and Isaiah Likely staring down a generous 53.5 total.`,
        highlightStat: `NYG @ DAL · 53.5 O/U`,
      };
    case 'darius_knox':
      return {
        cueType: 'COUNTERPOINT',
        stageDirection: 'Taps the film telestrator hard and stares straight across the desk.',
        text: `${spicyPrefix}pull up the All-22 and stop staring at raw season ranks! As a former middle linebacker, I promise you: losing Vita Vea on IR collapses the entire A-gap. Corum (${params.corumPpr} PPR) runs downhill all afternoon! AND hear me on Chase Brown (${params.brownPpr} PPR): Samaje Perine just went for 166 scrimmage yards and two scores on 72% of snaps — Zac Taylor is NOT ignoring that hot hand on a short Thursday night!`,
        highlightStat: `Perine W16: 166 yds / 2 TDs`,
      };
    case 'troy_calloway':
      return {
        cueType: 'ANALYSIS',
        stageDirection: 'Traces a post-dig route over the broadcast monitor.',
        text: `From a quarterback's eyes, two things jump off the screen. First, Jameis Winston (${params.winstonPts} pts) gets a dome track meet with Malachi Fields stretching the boundary at 17.3 yards per catch alongside Malik Nabers — give him a clean pocket indoors and he's going to be slanging pissmissiles all afternoon. Second, Baltimore is down Kyle Hamilton, Marlon Humphrey, and Chidobe Awuzie, dropping their pass defense from #${params.balPassSeason} to #${params.balPassEff}.`,
        highlightStat: `BAL Pass D: #${params.balPassSeason}→#${params.balPassEff}`,
      };
    case 'maya_vance':
      return {
        cueType: 'ANALYSIS',
        stageDirection: 'Swipes live distribution curves onto the translucent studio screen.',
        text: `${spicyPrefix}Tank and I actually agree once the 7-box audit gate runs! Our adjusted Week 17 run-defense translator lifts Bijan Robinson to ${params.bijanPpr} PPR, D'Andre Swift to ${params.swiftPpr} PPR, and Blake Corum up to ${params.corumPpr} PPR — vaulting him cleanly ahead of Chase Brown (${params.brownPpr} PPR) after applying the Perine hot-hand haircut. At WR, it's Pat Bryant (${params.bryantPpr}) and Parker Washington (${params.washingtonPpr}).${params.isAdmin ? ' (Admin audit gate: 7/7 checks APPROVED fresh.)' : ''}`,
        highlightStat: `Bijan ${params.bijanPpr} · Swift ${params.swiftPpr} · Corum ${params.corumPpr}`,
      };
    case 'marcus_sterling':
      return {
        cueType: 'ANALYSIS',
        stageDirection: 'Points directly at the 10Hz RFID trench telemetry heatmap.',
        text: `Zoom into the tracking layer: ${params.topOlTeam} leads our offensive-line Yards Before Contact metric at ${params.topOlYbc} yards, while ${params.topQbCpoeTeam} tops target-group CPOE at +${params.topQbCpoeVal}%. Combine that with Tampa's front-7 IR shock and Chicago losing OG Jonah Jackson (DNP), and you understand why Corum rises while Swift carries a slight inside-rush haircut despite bell-cow volume.`,
        highlightStat: `${params.topOlTeam} ${params.topOlYbc} YBC · +${params.topQbCpoeVal}% CPOE`,
      };
    case 'elena_rostova':
      return {
        cueType: 'SIDELINE_TOSS',
        stageDirection: 'Adjusts earpiece live from the stadium tunnel during pregame warmups.',
        text: `Coming to you from the sideline wire: check every IR domino before kickoff. Tampa placed NT Vita Vea, LB Josiah Trotter, S Antoine Winfield Jr., and LT Tristan Wirfs on IR. Baltimore ruled out Hamilton, Humphrey, Awuzie, and LT Ronnie Stanley for Thursday night. Chicago lost RB2 Kyle Monangai (MCL), while Atlanta cleared Bijan Robinson after a full Wednesday practice and Samaje Perine practiced in full Wednesday to share work with Chase Brown.`,
        highlightStat: `TB: 4 Key IRs · BAL: 4 Starters OUT`,
      };
    case 'devon_reed':
      return {
        cueType: 'SIDELINE_TOSS',
        stageDirection: 'Frames up courtside/field-level beside the player tunnel.',
        text: `Weather & sideline wire across Week 17: PHI @ SF gets hit with rain and 16 mph SSE gusts (up to 21 mph), MIN @ NYJ faces a 15 mph WNW crosswind, DET @ CHI brings 29°F with 12 mph NW wind at Soldier Field, while BAL @ CIN is calm (34°F, 3 mph SE) and NYG @ DAL, KC @ LAC, and NO @ ATL play indoors!`,
        highlightStat: `SF 16mph SSE Rain · NYJ 15mph WNW`,
      };
    case 'viktor_kaine':
      return {
        cueType: 'INTERRUPTION',
        stageDirection: 'Leans forward coolly, flipping a pen across the desk.',
        text: `${spicyPrefix}don't pay retail for jersey names. Justin Herbert versus Steve Spagnuolo's #2 defense is a textbook name-brand trap at 17.8 implied points and 51 sacks taken. Meanwhile, the market is slow to punish Chase Brown's short-week Thursday night split with Perine — sharp managers take Bijan, Swift, Corum, and stay flexible at RB4 based on PPR vs. Standard scoring.`,
        highlightStat: `Herbert: 17.8 Implied vs #2 KC`,
      };
    case 'sienna_vale':
      return {
        cueType: 'COUNTERPOINT',
        stageDirection: 'Taps the Vegas props ticker lighting up behind the trading desk.',
        text: `Props angle right here! Backup breakouts leave the softest numbers on the board. With Baltimore missing three starting defensive backs, Cincinnati RB/WR receiving ladders stay live even if Brown splits carries with Perine. And if Brian Thomas Jr. misses Saturday with that hamstring, Parker Washington's target and yardage ladders become my favorite championship-week stack.`,
        highlightStat: `WAS Pass D: #32 Eff. Rank`,
      };
    case 'graham_mercer':
      return {
        cueType: 'VERDICT',
        stageDirection: 'Closes his notebook calmly as the camera pulls into a tight editorial frame.',
        text: `Strip away the noise and Week 17 writes a remarkably clear thesis: trophies are won in the trenches, on the Wednesday practice sheet, and in the honest space between season-long myth and Sunday reality. Vita Vea's absence remakes Tampa Bay. Perine's breakout tempers Cincinnati. And disciplined process beats panic every December.`,
        highlightStat: `Thesis: Effective Matchup > Raw Rank`,
      };
  }
}

function buildTargetSpecificAnalystTurn(params: {
  analyst: MayaSportsAnalyst;
  report: OnDemandAnalysisReport;
  format: BroadcastFormatId;
  banterHeat: BanterHeatLevel;
}): {
  cueType: MayaBroadcastTurn['cueType'];
  stageDirection: string;
  text: string;
  highlightStat?: string;
} {
  const { analyst, report, format, banterHeat } = params;
  const fmtLabel = formatScoringLabel(report.scoringFormat);
  const top = report.analyzedPlayers[0];
  const second = report.analyzedPlayers[1];
  const last = report.analyzedPlayers[report.analyzedPlayers.length - 1];
  const g = report.resolvedGame;
  const spicyPrefix =
    banterHeat === 'SPICY_DEBATE'
      ? 'Hold everything — '
      : banterHeat === 'PLAYOFF_HYPE'
        ? 'OH! LISTEN TO THIS! '
        : '';

  if (report.mode === 'GAME' && g) {
    const awayDef = g.awayEffDef;
    const homeDef = g.homeEffDef;
    switch (analyst.id) {
      case 'camille_hart':
        return {
          cueType: 'OPEN',
          stageDirection: 'Desk graphic lights up with the full Vegas & matchup board.',
          text: `Welcome to ${getBroadcastFormatMeta(format).label}! Full game breakdown on ${g.matchupLabel} (${g.kickoffLabel}, ${g.venue}). Vegas has the total at ${g.vegasTotal} with implied scores ${g.awayTeam} ${g.impliedAwayPts} – ${g.homeTeam} ${g.impliedHomePts}. Let's dive in!`,
          highlightStat: `${g.matchupLabel} · O/U ${g.vegasTotal}`,
        };
      case 'darius_knox':
        return {
          cueType: 'COUNTERPOINT',
          stageDirection: 'Taps the trench breakdown screen.',
          text: `${spicyPrefix}look at the trenches in ${g.matchupLabel}! ${g.awayTeam}'s run defense shifts from #${awayDef.seasonRunDefRank} to #${awayDef.effectiveRunDefRank}, while ${g.homeTeam} moves from #${homeDef.seasonRunDefRank} to #${homeDef.effectiveRunDefRank}. ${top ? `${top.playerName} (${top.selectedFormatScore} ${fmtLabel})` : g.homeTeam} is the physical edge play I am circling on tape!`,
          highlightStat: `${g.awayTeam} #${awayDef.effectiveRunDefRank} · ${g.homeTeam} #${homeDef.effectiveRunDefRank} Run D`,
        };
      case 'troy_calloway':
        return {
          cueType: 'ANALYSIS',
          stageDirection: 'Draws route trees across the monitor.',
          text: `Through the air, ${g.awayTeam}'s DC (${g.awayDc.dcName}, #${g.awayDc.nflRank}) and ${g.homeTeam}'s DC (${g.homeDc.dcName}, #${g.homeDc.nflRank}) dictate every progression. Give ${top ? top.playerName : g.homeTeam} a clean pocket and watch him stay out there slanging pissmissiles all afternoon with ${g.isDome ? 'controlled dome conditions' : 'outdoor elements'} alongside ${second ? second.playerName : g.awayTeam}.`,
          highlightStat: `DC #${g.awayDc.nflRank} vs #${g.homeDc.nflRank}`,
        };
      case 'maya_vance':
        return {
          cueType: 'ANALYSIS',
          stageDirection: 'Swipes implied-total and player distribution curves onto screen.',
          text: `Our 7-box model prices ${g.awayTeam} at ${g.impliedAwayPts} implied points and ${g.homeTeam} at ${g.impliedHomePts}. Top projected producer: ${top ? `${top.playerName} (${top.selectedFormatScore} ${fmtLabel}, P10–P90 ${top.floorP10}–${top.ceilingP90})` : 'N/A'}${second ? `, followed by ${second.playerName} (${second.selectedFormatScore})` : ''}.`,
          highlightStat: `${top ? `${top.playerName.split(' ').slice(-1)[0]} ${top.selectedFormatScore}` : `O/U ${g.vegasTotal}`}`,
        };
      case 'marcus_sterling':
        return {
          cueType: 'ANALYSIS',
          stageDirection: 'Highlights effective defense rank shift table.',
          text: `Telemetry flags both pass-defense shifts: ${g.awayTeam} pass D moves #${awayDef.seasonPassDefRank}→#${awayDef.effectivePassDefRank} and ${g.homeTeam} moves #${homeDef.seasonPassDefRank}→#${homeDef.effectivePassDefRank}. Target the softer slot/boundary matchup for ceiling.`,
          highlightStat: `Pass D: #${awayDef.effectivePassDefRank} vs #${homeDef.effectivePassDefRank}`,
        };
      case 'vinnie_deluca':
        return {
          cueType: 'PLAY_CALL',
          stageDirection: 'Energized broadcast booth open.',
          text: `BUCKLE UP FOR ${g.matchupLabel}! Total sitting at ${g.vegasTotal} under the ${g.isDome ? 'dome lights' : 'open sky'}! ${top ? `${top.playerName.toUpperCase()} leads the slate at ${top.selectedFormatScore} projected ${fmtLabel} points` : 'Championship drama ahead'}!`,
          highlightStat: `${g.vegasTotal} Total · ${g.isDome ? 'DOME' : 'OUTDOORS'}`,
        };
      case 'harlan_brooks':
        return {
          cueType: 'PLAY_CALL',
          stageDirection: 'Measured big-game booth cadence.',
          text: `Inside ${g.venue}, ${g.matchupLabel} carries a ${g.vegasTotal}-point stage. ${g.scriptSummary}`,
          highlightStat: g.kickoffLabel,
        };
      case 'elena_rostova':
        return {
          cueType: 'SIDELINE_TOSS',
          stageDirection: 'Adjusts sideline earpiece.',
          text: `Injury wire for ${g.matchupLabel}: ${g.keyInjuries[0] || 'Check T-90m official inactives.'} Keep an eye on final practice tags before locking both-team stacks.`,
          highlightStat: `${g.keyInjuries.length} Injury Notes`,
        };
      case 'devon_reed':
        return {
          cueType: 'SIDELINE_TOSS',
          stageDirection: 'Reports from field level.',
          text: `From ${g.venue}: ${g.weather.forecastSummary}. ${g.weather.tacticalImpactNote}`,
          highlightStat: g.weather.isDome
            ? '72°F · Dome'
            : `${g.weather.tempF}°F · ${g.weather.windSpeedMph} mph ${g.weather.windDirectionCompass}`,
        };
      case 'viktor_kaine':
        return {
          cueType: 'INTERRUPTION',
          stageDirection: 'Taps Vegas odds sheet.',
          text: `${spicyPrefix}respect the market efficiency on ${g.matchupLabel}. Spread is ${g.homeTeam} ${g.vegasSpreadHome > 0 ? `+${g.vegasSpreadHome}` : g.vegasSpreadHome} with total ${g.vegasTotal}. Don't overpay for chalk secondary pieces when ${top?.playerName || g.homeTeam} absorbs the cleanest volume.`,
          highlightStat: `Spread ${g.vegasSpreadHome > 0 ? `+${g.vegasSpreadHome}` : g.vegasSpreadHome}`,
        };
      case 'sienna_vale':
        return {
          cueType: 'COUNTERPOINT',
          stageDirection: 'Points at correlated SGP props wall.',
          text: `Correlated stack alert for ${g.matchupLabel}: pair ${top ? top.playerName : g.homeTeam}${second ? ` with ${second.playerName}` : ''} to capture the ${g.vegasTotal}-point shootout script and alt-yardage upside!`,
          highlightStat: `${g.vegasTotal} O/U Stack`,
        };
      case 'graham_mercer':
        return {
          cueType: 'VERDICT',
          stageDirection: 'Closes feature notebook.',
          text: `The story of ${g.matchupLabel} comes down to implied pace and injured defenders. ${report.executiveVerdict}`,
          highlightStat: 'Editorial Thesis',
        };
    }
  }

  // PLAYER or PLAYER_SET mode — every analyst speaks specifically about the requested player(s)
  const namesSummary = report.analyzedPlayers
    .slice(0, 4)
    .map((p) => p.playerName)
    .join(', ');
  const topLabel = top ? `${top.playerName} (${top.selectedFormatScore} ${fmtLabel})` : 'top option';
  const secondLabel = second ? `${second.playerName} (${second.selectedFormatScore} ${fmtLabel})` : '';
  const lastLabel = last && last.playerName !== top?.playerName ? `${last.playerName} (${last.selectedFormatScore} ${fmtLabel})` : '';

  switch (analyst.id) {
    case 'camille_hart':
      return {
        cueType: 'OPEN',
        stageDirection: 'Turns to main camera with custom comparison graphic live.',
        text: `Welcome to ${getBroadcastFormatMeta(format).label}! On the desk right now: ${namesSummary} scored in ${fmtLabel}. ${second ? `The #1 pick is ${topLabel} over ${secondLabel} — let's break down every angle!` : `Full 7-box audit on ${topLabel}.`}`,
        highlightStat: `#1 ${top?.playerName.split(' ').slice(-1)[0] || ''}: ${top?.selectedFormatScore ?? 0}`,
      };
    case 'darius_knox':
      return {
        cueType: 'COUNTERPOINT',
        stageDirection: 'Taps All-22 monitor directly.',
        text: `${spicyPrefix}look beyond raw name value! ${top ? `${top.playerName} vs ${top.opponent} (#${top.seasonOppRank}→#${top.effectiveOppRank} effective) gives you the cleanest physical matchup.` : ''} ${lastLabel ? `Be cautious with ${lastLabel}: ${last?.ownOlAndTeammateFlags[0] || 'volume and split risk keep the ceiling capped.'}` : top?.ownOlAndTeammateFlags[0] || ''}`,
        highlightStat: top ? `${top.opponent}: #${top.seasonOppRank}→#${top.effectiveOppRank}` : fmtLabel,
      };
    case 'troy_calloway':
      return {
        cueType: 'ANALYSIS',
        stageDirection: 'Traces route progressions over matchup monitor.',
        text: `Reading coverage and quarterback chemistry: ${top?.playerName} projects ${top?.statLine}. ${second ? `Right behind is ${second.playerName} (${second.statLine}) — watch how game script tilts the final snap share.` : top?.rationale}`,
        highlightStat: top?.statLine.split('·')[0].trim() || fmtLabel,
      };
    case 'maya_vance':
      return {
        cueType: 'ANALYSIS',
        stageDirection: 'Swipes multi-format distribution bars onto studio screen.',
        text: `${spicyPrefix}here is the exact ${fmtLabel} board from our 7-box engine: ${report.analyzedPlayers.slice(0, 4).map((p, i) => `#${i + 1} ${p.playerName} ${p.selectedFormatScore} (P10–P90 ${p.floorP10}–${p.ceilingP90})`).join(', ')}. ${top && second ? `Edge between #1 and #2 is ${(top.selectedFormatScore - second.selectedFormatScore).toFixed(1)} points.` : ''}`,
        highlightStat: `${fmtLabel}: ${top?.selectedFormatScore ?? 0} Top`,
      };
    case 'marcus_sterling':
      return {
        cueType: 'ANALYSIS',
        stageDirection: 'Highlights radar & trench telemetry metrics.',
        text: `Micro-telemetry confirms ${top?.playerName}'s profile: volume ${top?.radarScores.volume}/100, efficiency ${top?.radarScores.efficiency}/100, matchup ${top?.radarScores.matchup}/100, and trenches ${top?.radarScores.trenches}/100. ${top?.oppDefensiveAbsences.length ? `Opp absences (${top.oppDefensiveAbsences.slice(0, 2).join(', ')}) shift the baseline meaningfully.` : ''}`,
        highlightStat: `Vol ${top?.radarScores.volume} · Mat ${top?.radarScores.matchup}`,
      };
    case 'vinnie_deluca':
      return {
        cueType: 'PLAY_CALL',
        stageDirection: 'Electric booth delivery.',
        text: `IT’S SHOWTIME FOR ${namesSummary.toUpperCase()}! Standing at the top of the leaderboard in ${fmtLabel}? ${top?.playerName.toUpperCase()} AT ${top?.selectedFormatScore} POINTS with a P90 CEILING OF ${top?.ceilingP90}!`,
        highlightStat: `P90 Ceil: ${top?.ceilingP90 ?? 0}`,
      };
    case 'harlan_brooks':
      return {
        cueType: 'PLAY_CALL',
        stageDirection: 'Cinematic network broadcast tone.',
        text: `Every lineup call writes the final chapter. Under ${fmtLabel} scoring, ${topLabel} sets the standard${secondLabel ? ` while ${secondLabel} stays close behind as your primary pivot.` : '.'}`,
        highlightStat: report.verdictBadge,
      };
    case 'elena_rostova':
      return {
        cueType: 'SIDELINE_TOSS',
        stageDirection: 'Checks live injury feed from tunnel.',
        text: `Live injury & snap-share check: ${report.analyzedPlayers.slice(0, 3).map((p) => `${p.playerName} (${p.ownOlAndTeammateFlags[0] || 'active'})`).join(' · ')}. Always re-verify T-90m official inactives before locking.`,
        highlightStat: `7/7 Audit Approved`,
      };
    case 'devon_reed':
      return {
        cueType: 'SIDELINE_TOSS',
        stageDirection: 'Field-level locker room dispatch.',
        text: `Weather & field check for ${top?.playerName} (${top?.team} vs ${top?.opponent}): ${top?.weather.forecastSummary || 'Checking stadium wind.'} ${top?.weather.tacticalImpactNote || ''} Projected range: ${top?.floorP10}–${top?.ceilingP90}.`,
        highlightStat: top?.weather.isDome
          ? '72°F Dome'
          : `${top?.weather.tempF}°F · ${top?.weather.windSpeedMph} ${top?.weather.windDirectionCompass}`,
      };
    case 'viktor_kaine':
      return {
        cueType: 'INTERRUPTION',
        stageDirection: 'Flips risk sheet across the desk.',
        text: `${spicyPrefix}don't chase last week's box score without checking floor and split risk! ${lastLabel ? `${lastLabel} carries the thinnest margin here.` : ''} In ${fmtLabel}, trust the verified edge on ${topLabel}.`,
        highlightStat: lastLabel ? `Fade: ${last?.playerName.split(' ').slice(-1)[0]}` : `Edge: ${top?.selectedFormatScore}`,
      };
    case 'sienna_vale':
      return {
        cueType: 'COUNTERPOINT',
        stageDirection: 'Taps Vegas prop ticker.',
        text: `Props & ceiling angle: ${top?.playerName} carries a ${top?.ceilingP90}-point P90 ceiling (${top?.statLine}) against ${top?.opponent}'s #${top?.effectiveOppRank} effective defense. Look for reception and alt-yardage ladders before Sunday lock.`,
        highlightStat: `P90: ${top?.ceilingP90 ?? 0} pts`,
      };
    case 'graham_mercer':
      return {
        cueType: 'VERDICT',
        stageDirection: 'Closes notebook for the final word.',
        text: `Bottom line: ${report.executiveVerdict}`,
        highlightStat: report.verdictBadge,
      };
  }
}

export function produceMayaSportsBroadcast(input: {
  format: BroadcastFormatId;
  topicPrompt?: string;
  analystIds?: MayaSportsAnalystId[];
  banterHeat?: BanterHeatLevel;
  sportFocus?: 'NFL' | 'NBA' | 'MULTI_SPORT';
  analysisMode?: AnalysisTargetMode;
  gameId?: string;
  playerNames?: string[];
  scoringFormat?: ScoringFormatKey;
  perspectives?: Partial<AnalyticalPerspectivesConfig>;
  lockerRoomMode?: boolean;
  store: QuantLedgerRuntimeState;
  footballPayload: FootballAnalyticsPayload;
  isAdmin: boolean;
}): MayaBroadcastProduction {
  const formatMeta = getBroadcastFormatMeta(input.format);
  const banterHeat = input.banterHeat || 'SPICY_DEBATE';
  const allowLockerRoom = input.lockerRoomMode === true;
  const contentRating: ContentRatingTier = allowLockerRoom ? 'ADULT_18_LOCKER_ROOM' : 'ALL_AGES';
  const sportFocus = input.sportFocus || 'NFL';
  const topicPrompt =
    String(input.topicPrompt || '').trim() ||
    'Week 17 Championship Decisions: QBs, 4 RBs (Vita Vea IR & Perine Split), Pat Bryant & Top WRs';

  const hasCustomTarget = Boolean(
    input.gameId ||
      (input.playerNames && input.playerNames.length > 0) ||
      (input.analysisMode && input.analysisMode !== 'TOPIC')
  );

  const analysisReport: OnDemandAnalysisReport = runOnDemandTargetAnalysis({
    mode:
      input.analysisMode ||
      (input.gameId
        ? 'GAME'
        : input.playerNames && input.playerNames.length === 1
          ? 'PLAYER'
          : input.playerNames && input.playerNames.length > 1
            ? 'PLAYER_SET'
            : 'TOPIC'),
    gameId: input.gameId,
    playerNames: input.playerNames,
    topicPrompt,
    scoringFormat: input.scoringFormat || 'PPR',
    perspectives: input.perspectives,
    store: input.store,
    footballPayload: input.footballPayload,
    isAdmin: input.isAdmin,
  });

  const cast = pickCast(formatMeta, input.analystIds);
  const w17Slate = buildVerifiedWeek17LiveSlate();
  const qbs = buildVerifiedWeek17QbProjections(w17Slate);
  const skills = buildVerifiedWeek17SkillProjections(w17Slate);
  const tbDef = computeEffectiveWeekDefense('TB');
  const balDef = computeEffectiveWeekDefense('BAL');

  const winston = qbs.find((q) => q.playerName === 'Jameis Winston');
  const corum = skills.rbs.find((r) => r.playerName === 'Blake Corum');
  const brown = skills.rbs.find((r) => r.playerName === 'Chase Brown');
  const bijan = skills.rbs.find((r) => r.playerName === 'Bijan Robinson');
  const swift = skills.rbs.find((r) => r.playerName === "D'Andre Swift");
  const bryant = skills.wrs.find((w) => w.playerName === 'Pat Bryant');
  const washington = skills.wrs.find((w) => w.playerName === 'Parker Washington');

  const topOl = input.footballPayload.leaders.topOlYardsBeforeContact;
  const topQb = input.footballPayload.leaders.topQbCpoe;

  const sharedStats = {
    format: input.format,
    banterHeat,
    topicPrompt,
    winstonPts: `${winston?.pts4ptPassTd ?? 18.1} 4pt / ${winston?.pts6ptPassTd ?? 21.9} 6pt`,
    corumPpr: corum?.ppr ?? 16.2,
    brownPpr: brown?.ppr ?? 14.0,
    bijanPpr: bijan?.ppr ?? 20.9,
    swiftPpr: swift?.ppr ?? 18.8,
    bryantPpr: bryant?.ppr ?? 18.7,
    washingtonPpr: washington?.ppr ?? 17.6,
    tbSeasonRank: tbDef.seasonRunDefRank,
    tbEffRank: tbDef.effectiveRunDefRank,
    balPassSeason: balDef.seasonPassDefRank,
    balPassEff: balDef.effectivePassDefRank,
    topOlTeam: topOl?.team || 'DET',
    topOlYbc: topOl?.avgYardsBeforeContact ?? 2.3,
    topQbCpoeTeam: topQb?.team || 'BUF',
    topQbCpoeVal: topQb?.cpoe ?? 4.8,
    isAdmin: input.isAdmin,
  };

  // Assemble dynamic multi-speaker script with realistic rivalries & closing verdict
  const turns: MayaBroadcastTurn[] = cast.map((analyst, idx) => {
    const built = hasCustomTarget
      ? buildTargetSpecificAnalystTurn({
          analyst,
          report: analysisReport,
          format: input.format,
          banterHeat,
        })
      : buildAnalystVoiceCommentary({ analyst, ...sharedStats });
    const mins = Math.floor((idx * 38) / 60);
    const secs = String((idx * 38) % 60).padStart(2, '0');
    const rawTurnText = hasCustomTarget
      ? built.text
      : built.text;
    const textWithLens =
      idx === 0 && analysisReport.perspectiveMode !== 'FULL'
        ? `[Lens: ${analysisReport.perspectivesSummary}] ${rawTurnText}`
        : rawTurnText;
    return {
      turnId: `turn_${idx + 1}_${analyst.id}`,
      speakerId: analyst.id,
      speakerName: analyst.name,
      nickname: analyst.nickname,
      archetype: analyst.archetype,
      cueType: idx === 0 ? 'OPEN' : idx === cast.length - 1 ? 'VERDICT' : built.cueType,
      stageDirection: built.stageDirection,
      text: sanitizeBroadcastCopy(textWithLens, allowLockerRoom),
      voiceScript: sanitizeBroadcastCopy(buildVoiceLine(textWithLens), allowLockerRoom),
      highlightStat: built.highlightStat,
      accentColor: analyst.accentColor,
      timestampLabel: `${mins}:${secs}`,
    };
  });

  // Add a fiery cross-fire rebuttal turn when >= 2 cast members are rivals
  const rivalPair = cast.find((a) =>
    cast.some((b) => b.id !== a.id && a.rivalryWith.includes(b.id))
  );
  if (rivalPair) {
    const opponent = cast.find(
      (b) => b.id !== rivalPair.id && rivalPair.rivalryWith.includes(b.id)
    );
    if (opponent) {
      const topTarget = analysisReport.analyzedPlayers[0];
      const secondTarget = analysisReport.analyzedPlayers[1];
      const clashText = hasCustomTarget
        ? banterHeat === 'CALM_EDITORIAL'
          ? `Respect to ${opponent.nickname}, and here is the synthesis on ${analysisReport.subjectTitle}: ${analysisReport.executiveVerdict}`
          : `Hold on, ${opponent.nickname} — look straight at the board! ${topTarget ? `${topTarget.playerName} (${topTarget.selectedFormatScore} ${formatScoringLabel(analysisReport.scoringFormat)})` : analysisReport.subjectTitle}${secondTarget ? ` edges ${secondTarget.playerName} (${secondTarget.selectedFormatScore})` : ''} once all 7 injury, trench, and snap-share checks run.`
        : banterHeat === 'CALM_EDITORIAL'
          ? `Respect to ${opponent.nickname}, and here is the synthesis between our two viewpoints: lock in Bijan, Swift, and Blake Corum behind TB's depleted front-7, then treat Chase Brown versus Emmett Johnson by your exact scoring format (PPR vs. Standard).`
          : `Hold on, ${opponent.nickname} — that's the exact nuance trophies hinge on! Keep the raw myth out of Sunday morning lineups: ${tbDef.team} plays without Vita Vea, Cincinnati has to respect Perine's 166-yard tape, and our 7-box audit catches both before kickoff.`;
      turns.push({
        turnId: `turn_${turns.length + 1}_clash`,
        speakerId: rivalPair.id,
        speakerName: rivalPair.name,
        nickname: rivalPair.nickname,
        archetype: rivalPair.archetype,
        cueType: 'COUNTERPOINT',
        stageDirection: `Cuts back cleanly to respond directly to ${opponent.name}.`,
        text: sanitizeBroadcastCopy(clashText, allowLockerRoom),
        voiceScript: sanitizeBroadcastCopy(buildVoiceLine(clashText), allowLockerRoom),
        highlightStat: `${rivalPair.nickname} vs ${opponent.nickname}`,
        accentColor: rivalPair.accentColor,
        timestampLabel: `${Math.floor((turns.length * 38) / 60)}:${String((turns.length * 38) % 60).padStart(2, '0')}`,
      });
    }
  }

  // Compute disagreement score based on rivalries + banter heat
  let rivalryEdges = 0;
  for (const a of cast) {
    for (const b of cast) {
      if (a.id < b.id && (a.rivalryWith.includes(b.id) || b.rivalryWith.includes(a.id))) {
        rivalryEdges += 1;
      }
    }
  }
  const baseHeat = banterHeat === 'PLAYOFF_HYPE' ? 76 : banterHeat === 'SPICY_DEBATE' ? 68 : 34;
  const disagreementScore = Math.min(98, baseHeat + rivalryEdges * 11);

  const charts: MayaChartSpec[] = hasCustomTarget
    ? analysisReport.charts
    : [
    {
      id: 'w17_rb_audited_chart',
      title: 'Week 17 Audited RB Projections (PPR / Half / Std)',
      subtitle: 'Includes TB #5→#23 IR collapse (Vita Vea) & Perine W16 breakout haircut on Chase Brown',
      chartType: 'bar',
      xKey: 'player',
      unit: 'pts',
      series: [
        { key: 'ppr', label: 'PPR', color: '#06b6d4' },
        { key: 'halfPpr', label: 'Half-PPR', color: '#f59e0b' },
        { key: 'std', label: 'Standard', color: '#10b981' },
      ],
      data: skills.rbs.map((r) => ({
        player: r.playerName.split(' ').slice(-1)[0],
        ppr: r.ppr,
        halfPpr: r.halfPpr,
        std: r.std,
      })),
    },
    {
      id: 'w17_wr_qb_radar_chart',
      title: 'Top Week 17 WRs (Pat Bryant Added) — PPR & Ceiling',
      chartType: 'bar',
      xKey: 'player',
      unit: 'pts',
      series: [
        { key: 'ppr', label: 'Projected PPR', color: '#a855f7' },
        { key: 'ceiling', label: 'P90 Ceiling', color: '#f97316' },
      ],
      data: skills.wrs.map((w) => ({
        player: w.playerName.split(' ').slice(-1)[0],
        ppr: w.ppr,
        ceiling: w.ceilingP90,
      })),
    },
  ];

  const tables: MayaTableSpec[] = hasCustomTarget
    ? analysisReport.tables
    : [
    {
      id: 'w17_broadcast_rb_table',
      title: 'Week 17 Audited RB Decision Board',
      columns: [
        { key: 'player', label: 'RB' },
        { key: 'matchup', label: 'Matchup' },
        { key: 'rankShift', label: 'Season→Eff. D' },
        { key: 'ppr', label: 'PPR', align: 'right' },
        { key: 'halfPpr', label: 'Half', align: 'right' },
        { key: 'std', label: 'Std', align: 'right' },
      ],
      rows: skills.rbs.map((r) => ({
        player: r.playerName,
        matchup: `${r.team} vs/at ${r.opponent}`,
        rankShift: `#${r.seasonOppRank} → #${r.effectiveOppRank}`,
        ppr: r.ppr,
        halfPpr: r.halfPpr,
        std: r.std,
      })),
    },
    {
      id: 'w17_broadcast_wr_table',
      title: 'Week 17 WR Decision Board (Top 2 Highlighted)',
      columns: [
        { key: 'player', label: 'WR' },
        { key: 'matchup', label: 'Matchup' },
        { key: 'ppr', label: 'PPR', align: 'right' },
        { key: 'halfPpr', label: 'Half', align: 'right' },
        { key: 'std', label: 'Std', align: 'right' },
      ],
      rows: skills.wrs.map((w) => ({
        player: w.playerName,
        matchup: `${w.team} vs/at ${w.opponent}`,
        ppr: w.ppr,
        halfPpr: w.halfPpr,
        std: w.std,
      })),
    },
  ];

  const generatedAtIso = new Date().toISOString();
  const castNames = cast.map((c) => c.name).join(', ');
  const sections: PublicationSection[] = cast.slice(0, 4).map((a, i) => ({
    heading:
      i === 0
        ? 'The Opening Thesis: Why Effective Matchups Beat Season Myths'
        : i === 1
          ? 'Tape & Trenches: What the Film Room Sees'
          : i === 2
            ? 'Inside the Injury Wire & Backup Hot-Hand Risks'
            : 'The Final Verdict & Lineup Locks',
    authorId: a.id,
    authorByline: `${a.name} · ${a.title}`,
    body: turns[i]?.text || '',
    keyTakeaway: turns[i]?.highlightStat || formatMeta.shortLabel,
  }));

  const pullQuotes = turns.slice(0, 3).map((t) => ({
    quote: t.text.split('.').slice(0, 1).join('.') + '.',
    attribution: `${t.speakerName} (${t.nickname})`,
  }));

  const headline = hasCustomTarget
    ? `${formatMeta.shortLabel}: ${analysisReport.subjectTitle}`
    : `${formatMeta.shortLabel}: The Week 17 Trophy Blueprint — Vita Vea IR Remakes TB & Perine Tempers Chase Brown`;
  const deck = hasCustomTarget
    ? analysisReport.subjectSubtitle
    : `${castNames} break down effective defensive collapses, 7-box audit guardrails, and exact Week 17 RB/WR/QB starts.`;

  const markdownExport = [
    `# ${headline}`,
    `> ${deck}`,
    '',
    `**Byline:** ${castNames} | **Edition:** FantasyQuant Editorial Dispatch | **Sport:** ${sportFocus}`,
    ...(hasCustomTarget ? ['', `**Executive Verdict:** ${analysisReport.executiveVerdict}`] : []),
    '',
    ...sections.flatMap((s) => [
      `## ${s.heading}`,
      `*${s.authorByline}*`,
      '',
      s.body,
      '',
      `**Key Stat:** \`${s.keyTakeaway}\``,
      '',
    ]),
    '## Film Room Sidebar',
    ...(hasCustomTarget
      ? analysisReport.filmRoomBullets.map((b) => `- ${b}`)
      : [
          '- TB defensive spine gutted on IR: Vita Vea (NT), Josiah Trotter (LB), Antoine Winfield Jr. (S).',
          '- CIN short-week split risk: Samaje Perine posted 166 scrimmage yards & 2 TDs on 72% snaps in W16.',
          '- NYG dome shootout: Jameis Winston + Malik Nabers + Malachi Fields + Isaiah Likely indoors vs DAL.',
        ]),
  ].join('\n');

  const publicationArticle: SportsPublicationArticle = {
    masthead: 'THE FANTASYQUANT DISPATCH',
    headline,
    deck,
    byline: castNames,
    publishedLabel: 'Week 17 Championship Edition · Dec 30, 2026',
    readTimeLabel: '4 min read',
    lead: hasCustomTarget
      ? analysisReport.executiveVerdict
      : `When December championships arrive, the difference between a box-score mirage and a verified edge lives in the injury wire and the trenches. Here is how ${castNames} call the Week 17 slate.`,
    sections,
    pullQuotes,
    filmRoomSidebar: hasCustomTarget
      ? analysisReport.filmRoomBullets
      : [
          `TB Run D collapses #${tbDef.seasonRunDefRank} → #${tbDef.effectiveRunDefRank} with Vita Vea, Josiah Trotter & Antoine Winfield Jr. on IR`,
          `BAL Pass D collapses #${balDef.seasonPassDefRank} → #${balDef.effectivePassDefRank} (Hamilton, Humphrey, Awuzie OUT)`,
          `Chase Brown haircut for Samaje Perine W16 breakout (20/137/1 + 3/29/1, 72% snaps)`,
          `WR top 2: Pat Bryant (${bryant?.ppr ?? 18.7} PPR) & Parker Washington (${washington?.ppr ?? 17.6} PPR)`,
        ],
    quantBox: hasCustomTarget
      ? analysisReport.quantBox
      : [
          { label: 'QB1 Start', value: `Jameis Winston (${sharedStats.winstonPts})` },
          { label: 'RB Top 3 Locks', value: `Bijan (${bijan?.ppr ?? 20.9}) · Swift (${swift?.ppr ?? 18.8}) · Corum (${corum?.ppr ?? 16.2})` },
          { label: 'RB4 Split Watch', value: `Chase Brown (${brown?.ppr ?? 14.0} PPR) vs Emmett (13.0)` },
          { label: 'WR Top 2 Starts', value: `Pat Bryant (${bryant?.ppr ?? 18.7}) · P. Washington (${washington?.ppr ?? 17.6})` },
        ],
    markdownExport,
  };

  const aspectRatio: '9:16' | '16:9' =
    input.format === 'CLIP_STUDIO_HANDOFF' || input.format === 'SIDELINE_COURTSIDE'
      ? '9:16'
      : '16:9';

  const shotList: MayaEcosystemShotSpec[] = turns.slice(0, 6).map((t, idx) => {
    const analyst = getSportsAnalystById(t.speakerId) || cast[0];
    return {
      shotNumber: idx + 1,
      timestamp: t.timestampLabel,
      durationSec: 10,
      speakerId: analyst.id,
      speakerName: analyst.name,
      cameraFraming:
        idx === 0
          ? 'wide_desk'
          : analyst.archetype === 'sideline_courtside'
            ? 'sideline_handheld'
            : idx % 2 === 1
              ? 'tight_closeup'
              : 'split_screen',
      wardrobePreset: analyst.wardrobePreset,
      lightingCue:
        input.format === 'PLAY_BY_PLAY_BOOTH'
          ? 'stadium_rim'
          : banterHeat === 'SPICY_DEBATE'
            ? 'boardroom_contrast'
            : 'studio_daylight',
      teleprompterLine: t.voiceScript.slice(0, 240),
      graphicOverlay: t.highlightStat,
    };
  });

  const mayaEcosystemHandoff: MayaEcosystemHandoffPayload = {
    appId: 'fantasy',
    siteId: 'sentaient_fantasyquant',
    studioUrl: `https://sentaient.com/maya?app=fantasy&format=${encodeURIComponent(input.format)}&aspect=${encodeURIComponent(aspectRatio)}`,
    scenePresetId:
      input.format === 'STUDIO_PANEL'
        ? 'scene_boardroom_keynote'
        : input.format === 'PODCAST'
          ? 'scene_coffeehouse_chat'
          : 'scene_product_host',
    aspectRatio,
    aestheticId: banterHeat === 'PLAYOFF_HYPE' ? 'broadcast_primetime' : 'quant_editorial',
    title: headline,
    castAvatars: cast.map((a) => ({
      analystId: a.id,
      name: a.name,
      sentaientAvatarPreset: a.sentaientAvatarPreset,
      mayaTtsVoice: a.voiceProfile.mayaTtsVoice,
      wardrobePreset: a.wardrobePreset,
    })),
    shotList,
  };

  const visualPayload: MayaQuantResponse = {
    intent: 'FANTASY_SCORING_RANKINGS',
    avatar: MAYA_QUANT_AVATARS[0],
    title: headline,
    narrative: turns[0]?.text || '',
    voiceScript: turns.map((t) => `${t.speakerName}: ${t.voiceScript}`).join(' '),
    kpis: hasCustomTarget
      ? analysisReport.kpis
      : [
          { label: 'Cast Size', value: `${cast.length} Analysts`, tone: 'cyan' },
          { label: 'Heat / Clash', value: `${disagreementScore}/100`, tone: disagreementScore >= 75 ? 'rose' : 'amber' },
          { label: 'TB Run D Shift', value: `#${tbDef.seasonRunDefRank} → #${tbDef.effectiveRunDefRank}`, tone: 'emerald' },
          { label: 'Top WR Pair', value: 'Bryant + Wash', tone: 'purple' },
        ],
    charts,
    tables,
    citations: ['effectiveMatchupEngine', 'autonomousWeeklyEngine', 'footballAnalyticsEngine'],
    followUpPrompts: [
      'Now run it as a high-voltage Play-by-Play Booth with Vinnie DeLuca & Troy Calloway',
      'Switch to Editorial Sports Publication and export the full Markdown feature',
      'Generate a 9:16 SentAIent Maya Clip Director shot list for Week 17 RB starts',
    ],
    deepLinks: [
      { label: 'Audio Briefing', href: '/audio-briefing' },
      { label: 'Football Analytics', href: '/football-analytics' },
      { label: 'Player Matchup Intel', href: '/player-matchup-intel' },
    ],
  };

  return {
    productionId: `maya-net-${input.format.toLowerCase()}-${Date.now()}`,
    format: input.format,
    formatMeta,
    banterHeat,
    lockerRoomMode: allowLockerRoom,
    contentRating,
    sportFocus,
    topicPrompt,
    title: headline,
    subtitle: deck,
    cast,
    disagreementScore,
    estimatedDurationLabel: formatMeta.estimatedDuration,
    chapters: turns.map((t) => ({
      title: `${t.nickname} (${t.cueType})`,
      timestamp: t.timestampLabel,
    })),
    turns,
    charts,
    tables,
    visualPayload,
    publicationArticle,
    mayaEcosystemHandoff,
    analysisReport,
    followUpPrompts: visualPayload.followUpPrompts,
    generatedAtIso,
  };
}
