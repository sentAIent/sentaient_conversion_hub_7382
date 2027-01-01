#!/usr/bin/env node
/**
 * FantasyQuant <-> SentAIent Maya — Scheduled Broadcast & Avatar Sync Producer
 *
 * Pure zero-dependency ESM module (invoked by run-weekly-nfl-autopilot.mjs or standalone CLI)
 * that transforms any ingested NFL autopilot snapshot into a strictly `public_pro`-redacted
 * broadcast feed containing:
 *   - 12/12 Maya Sports Network avatar live knowledge packs
 *   - Breaking injury, roster, Vegas line, and snap-share hot-hand alerts
 *   - 6 auto-produced broadcasts spanning WEEK_SUMMARY, UPCOMING_ANALYTICS, and
 *     REALTIME_INJURY_WIRE across all 6 broadcast formats
 *   - Mirror files written identically to:
 *       fantasy-quant/data/maya-sports-broadcast-feed.json
 *       public/data/maya-sports-broadcast-feed.json
 *       maya/public/data/maya-sports-broadcast-feed.json
 *
 * Usage:
 *   node fantasy-quant/scripts/produce-scheduled-maya-broadcasts.mjs [--snapshot=<path>] [--dry-run]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(APP_ROOT, '..');
const DEFAULT_SNAPSHOT_PATH = path.join(APP_ROOT, 'data', 'weekly-autopilot-snapshot.json');

export const SCHEDULED_FEED_MIRROR_PATHS = Object.freeze([
  'fantasy-quant/data/maya-sports-broadcast-feed.json',
  'public/data/maya-sports-broadcast-feed.json',
  'maya/public/data/maya-sports-broadcast-feed.json',
]);

export const SCHEDULED_BROADCAST_CADENCE = Object.freeze([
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
]);

export const SCHEDULED_ANALYST_ROSTER = Object.freeze([
  {
    id: 'darius_knox',
    name: 'Darius Knox',
    nickname: 'Tank',
    archetype: 'former_player',
    archetypeLabel: 'Former Pro Player',
    title: '12-Year All-Pro LB & Film Room General',
    accentColor: '#f97316',
    badgeText: 'EX-ALL-PRO LB',
    mayaTtsVoice: 'tank',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'executive_tailored',
  },
  {
    id: 'troy_calloway',
    name: 'Troy Calloway',
    nickname: 'TC',
    archetype: 'former_player',
    archetypeLabel: 'Former Pro Player',
    title: 'Former Pro Bowl QB & Coverage Technician',
    accentColor: '#fb923c',
    badgeText: 'EX-PRO BOWL QB',
    mayaTtsVoice: 'troy',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'founder_minimal',
  },
  {
    id: 'maya_vance',
    name: 'Maya Vance',
    nickname: 'Maya',
    archetype: 'data_quant',
    archetypeLabel: 'Data Analytics Expert',
    title: 'Chief Quant & Probability Architect',
    accentColor: '#06b6d4',
    badgeText: 'CHIEF QUANT',
    mayaTtsVoice: 'maya',
    sentaientAvatarPreset: '/avatars/vrm1-sample.vrm',
    wardrobePreset: 'executive_tailored',
  },
  {
    id: 'marcus_sterling',
    name: 'Dr. Marcus Sterling',
    nickname: 'Stat Doc',
    archetype: 'data_quant',
    archetypeLabel: 'Data Analytics Expert',
    title: '10Hz RFID Trench & Telemetry Quant',
    accentColor: '#10b981',
    badgeText: 'TRENCH TELEMETRY',
    mayaTtsVoice: 'atlas',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'founder_minimal',
  },
  {
    id: 'vinnie_deluca',
    name: 'Vinnie DeLuca',
    nickname: 'Boom',
    archetype: 'play_by_play',
    archetypeLabel: 'Play-by-Play Announcer',
    title: 'Primetime High-Voltage Play-by-Play',
    accentColor: '#ef4444',
    badgeText: 'PRIMETIME PBP',
    mayaTtsVoice: 'vinnie',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'creator_street',
  },
  {
    id: 'harlan_brooks',
    name: 'Harlan Brooks',
    nickname: 'The Voice',
    archetype: 'play_by_play',
    archetypeLabel: 'Play-by-Play Announcer',
    title: 'Classic Network Broadcast Voice',
    accentColor: '#eab308',
    badgeText: 'NETWORK PBP',
    mayaTtsVoice: 'harlan',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'executive_tailored',
  },
  {
    id: 'elena_rostova',
    name: 'Elena Rostova',
    nickname: 'Wire',
    archetype: 'sideline_courtside',
    archetypeLabel: 'Sideline & Courtside Insider',
    title: 'Lead Sideline & Injury Cascade Insider',
    accentColor: '#f59e0b',
    badgeText: 'SIDELINE INSIDER',
    mayaTtsVoice: 'elena',
    sentaientAvatarPreset: '/avatars/vrm1-sample.vrm',
    wardrobePreset: 'alpine_pro',
  },
  {
    id: 'devon_reed',
    name: 'Devon Reed',
    nickname: 'Courtside',
    archetype: 'sideline_courtside',
    archetypeLabel: 'Sideline & Courtside Insider',
    title: 'Courtside & Locker Room Reporter',
    accentColor: '#14b8a6',
    badgeText: 'COURTSIDE LIVE',
    mayaTtsVoice: 'devon',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'creator_street',
  },
  {
    id: 'viktor_kaine',
    name: 'Viktor Kaine',
    nickname: 'Syndicate',
    archetype: 'sharp_bettor',
    archetypeLabel: 'Sharp Bettor & Props Trader',
    title: 'Syndicate Risk & CLV Strategist',
    accentColor: '#a855f7',
    badgeText: 'SHARP SYNDICATE',
    mayaTtsVoice: 'viktor',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'founder_minimal',
  },
  {
    id: 'sienna_vale',
    name: 'Sienna Vale',
    nickname: 'Props Queen',
    archetype: 'sharp_bettor',
    archetypeLabel: 'Sharp Bettor & Props Trader',
    title: 'Vegas Props & SGP Floor Trader',
    accentColor: '#ec4899',
    badgeText: 'PROPS TRADER',
    mayaTtsVoice: 'sienna',
    sentaientAvatarPreset: '/avatars/vrm1-sample.vrm',
    wardrobePreset: 'executive_tailored',
  },
  {
    id: 'camille_hart',
    name: 'Camille Hart',
    nickname: 'Host',
    archetype: 'studio_journalist',
    archetypeLabel: 'Studio Anchor & Columnist',
    title: 'Studio Anchor & Debate Moderator',
    accentColor: '#38bdf8',
    badgeText: 'STUDIO ANCHOR',
    mayaTtsVoice: 'camille',
    sentaientAvatarPreset: '/avatars/vrm1-sample.vrm',
    wardrobePreset: 'executive_tailored',
  },
  {
    id: 'graham_mercer',
    name: 'Graham Mercer',
    nickname: 'The Pen',
    archetype: 'studio_journalist',
    archetypeLabel: 'Studio Anchor & Columnist',
    title: 'Longform Sports Columnist & Managing Editor',
    accentColor: '#94a3b8',
    badgeText: 'SENIOR COLUMNIST',
    mayaTtsVoice: 'graham',
    sentaientAvatarPreset: '/avatars/enterprise/business-male-04.glb',
    wardrobePreset: 'founder_minimal',
  },
]);

const ANALYST_BY_ID = new Map(SCHEDULED_ANALYST_ROSTER.map((a) => [a.id, a]));

const VERIFIED_WEEK17_WEATHER_WATCHLIST = [
  { matchup: 'PHI @ SF', homeTeam: 'SF', tempF: 58, windSpeedMph: 16, windGustMph: 21, windDirectionCompass: 'SSE', crossfieldWindMph: 2.8, windRelativeToField: 'END_TO_END', precipChancePct: 75, precipType: 'RAIN', severity: 'STORM_PRECIP', tacticalImpactNote: 'Pacific storm rain + gusty SSE winds depress deep passing & FGs; boost SF/PHI rush share.' },
  { matchup: 'MIN @ NYJ', homeTeam: 'NYJ', tempF: 39, windSpeedMph: 15, windGustMph: 22, windDirectionCompass: 'WNW', crossfieldWindMph: 6.3, windRelativeToField: 'END_TO_END', precipChancePct: 20, precipType: 'NONE', severity: 'WINDY', tacticalImpactNote: 'Chilly brisk WNW wind (22 mph gusts) at MetLife trims deep balls & long kicks.' },
  { matchup: 'BUF @ MIA', homeTeam: 'MIA', tempF: 76, windSpeedMph: 13, windGustMph: 18, windDirectionCompass: 'ESE', crossfieldWindMph: 5.5, windRelativeToField: 'END_TO_END', precipChancePct: 15, precipType: 'NONE', severity: 'BREEZY', tacticalImpactNote: 'Warm Atlantic ESE breeze (18 mph gusts); minor drag on deep corner routes.' },
  { matchup: 'DET @ CHI', homeTeam: 'CHI', tempF: 29, windSpeedMph: 12, windGustMph: 17, windDirectionCompass: 'NW', crossfieldWindMph: 10.4, windRelativeToField: 'CROSSWIND', precipChancePct: 20, precipType: 'NONE', severity: 'BREEZY', tacticalImpactNote: 'Soldier Field 10.4 mph NW crosswind in 29°F air; slight trim to deep pass accuracy.' },
  { matchup: 'HOU @ GB', homeTeam: 'GB', tempF: 33, windSpeedMph: 10, windGustMph: 15, windDirectionCompass: 'WNW', crossfieldWindMph: 9.7, windRelativeToField: 'CROSSWIND', precipChancePct: 15, precipType: 'NONE', severity: 'CALM', tacticalImpactNote: 'Cold Lambeau evening with WNW crosswind — monitor gusts pre-kickoff.' },
  { matchup: 'SEA @ CAR', homeTeam: 'CAR', tempF: 54, windSpeedMph: 10, windGustMph: 14, windDirectionCompass: 'SSW', crossfieldWindMph: 9.4, windRelativeToField: 'CROSSWIND', precipChancePct: 25, precipType: 'NONE', severity: 'CALM', tacticalImpactNote: 'Cool, manageable breeze; minimal fantasy disruption.' },
  { matchup: 'LAR @ TB', homeTeam: 'TB', tempF: 69, windSpeedMph: 10, windGustMph: 14, windDirectionCompass: 'S', crossfieldWindMph: 0.0, windRelativeToField: 'END_TO_END', precipChancePct: 15, precipType: 'NONE', severity: 'CALM', tacticalImpactNote: 'Clearing Florida afternoon; clean air channel for Corum & LAR/TB skill players.' },
  { matchup: 'PIT @ TEN', homeTeam: 'TEN', tempF: 48, windSpeedMph: 8, windGustMph: 12, windDirectionCompass: 'S', crossfieldWindMph: 3.4, windRelativeToField: 'END_TO_END', precipChancePct: 25, precipType: 'NONE', severity: 'CALM', tacticalImpactNote: 'Chilly overcast Nashville air; clean passing conditions.' },
  { matchup: 'WAS @ JAX', homeTeam: 'JAX', tempF: 66, windSpeedMph: 7, windGustMph: 11, windDirectionCompass: 'ESE', crossfieldWindMph: 7.0, windRelativeToField: 'CROSSWIND', precipChancePct: 10, precipType: 'NONE', severity: 'CALM', tacticalImpactNote: 'Mild sunny Jacksonville afternoon; ideal for Parker Washington.' },
  { matchup: 'IND @ CLE', homeTeam: 'CLE', tempF: 31, windSpeedMph: 5, windGustMph: 9, windDirectionCompass: 'WNW', crossfieldWindMph: 4.7, windRelativeToField: 'CALM', precipChancePct: 10, precipType: 'NONE', severity: 'CALM', tacticalImpactNote: 'Cold but calm lakefront conditions — much cleaner than typical December CLE wind.' },
  { matchup: 'DEN @ NE', homeTeam: 'NE', tempF: 27, windSpeedMph: 5, windGustMph: 9, windDirectionCompass: 'NNW', crossfieldWindMph: 0.4, windRelativeToField: 'CALM', precipChancePct: 10, precipType: 'NONE', severity: 'CALM', tacticalImpactNote: 'Freezing SNF Foxborough air, light 5 mph NNW wind (clean passing geometry).' },
  { matchup: 'BAL @ CIN', homeTeam: 'CIN', tempF: 34, windSpeedMph: 3, windGustMph: 6, windDirectionCompass: 'SE', crossfieldWindMph: 0.5, windRelativeToField: 'CALM', precipChancePct: 10, precipType: 'NONE', severity: 'CALM', tacticalImpactNote: 'Chilly & calm TNF evening — green light for Burrow, Higgins, and Ravens pass-catchers.' },
];

function buildWeatherWatchlistFromSnapshot(snapshot) {
  const liveByHome = new Map();
  for (const g of Array.isArray(snapshot?.activeWeekGames) ? snapshot.activeWeekGames : []) {
    if (g?.weather && !g.weather.isDome) {
      liveByHome.set(String(g.homeTeam || '').toUpperCase(), {
        matchup: g.matchupLabel || `${g.awayTeam} @ ${g.homeTeam}`,
        ...g.weather,
        tacticalImpactNote: g.weather.forecastSummary || 'Live Open-Meteo kickoff forecast.',
      });
    }
  }
  return VERIFIED_WEEK17_WEATHER_WATCHLIST.map((base) => liveByHome.get(base.homeTeam) || base);
}

const VERIFIED_BASELINE_WEEK17_ALERTS = [
  {
    alertId: 'base-w17-sf-weather',
    severity: 'HIGH',
    category: 'WEATHER',
    team: 'SF',
    playerName: 'PHI @ SF Weather (Levi’s)',
    headline: 'PHI @ SF Storm Alert: 58°F, Rain (75%), 16 mph SSE wind (21 mph gusts).',
    fantasyImpact: 'Trims deep passing & FG accuracy; upgrades SF/PHI rushing volume & Under lean.',
  },
  {
    alertId: 'base-w17-nyj-weather',
    severity: 'HIGH',
    category: 'WEATHER',
    team: 'NYJ',
    playerName: 'MIN @ NYJ Weather (MetLife)',
    headline: 'MIN @ NYJ Wind Alert: 39°F, 15 mph WNW wind (22 mph gusts).',
    fantasyImpact: 'Mild-to-moderate drag on deep boundary routes & long FGs at MetLife.',
  },
  {
    alertId: 'base-w17-tb-spine',
    severity: 'CRITICAL',
    category: 'INJURY',
    team: 'TB',
    playerName: 'Vita Vea / Josiah Trotter / Antoine Winfield Jr.',
    headline: 'TB defensive spine hit by 3 starter IRs (Vea NT, Trotter LB, Winfield S) — run D #5 → #23.',
    fantasyImpact: 'Major lift for Blake Corum (16.2 PPR) and LAR positive script with Tristan Wirfs also on IR.',
  },
  {
    alertId: 'base-w17-bal-secondary',
    severity: 'CRITICAL',
    category: 'INJURY',
    team: 'BAL',
    playerName: 'Kyle Hamilton / Marlon Humphrey / Chidobe Awuzie',
    headline: 'BAL secondary ruled OUT for TNF @ CIN — pass defense slides #14 → #28.',
    fantasyImpact: 'Joe Burrow & Tee Higgins upgraded; CIN offensive pass-funnel stays high.',
  },
  {
    alertId: 'base-w17-cin-perine',
    severity: 'HIGH',
    category: 'SNAP_SHARE',
    team: 'CIN',
    playerName: 'Chase Brown / Samaje Perine',
    headline: 'Samaje Perine W16 166 yds / 2 TDs (72% snaps) triggers TNF committee split risk.',
    fantasyImpact: 'Chase Brown trimmed to 14.0 PPR on short week with CIN RG Dalton Risner OUT.',
  },
  {
    alertId: 'base-w17-kc-worthy',
    severity: 'HIGH',
    category: 'INJURY',
    team: 'KC',
    playerName: 'Xavier Worthy / Rashee Rice',
    headline: 'Xavier Worthy DNP Tue & Wed (left shoulder); Rashee Rice FP (knee/hamstring).',
    fantasyImpact: 'Rice projects 15.4 PPR (17.2 PPR upside if Worthy sits) vs LAC with Henley DNP.',
  },
  {
    alertId: 'base-w17-dal-lamb-te',
    severity: 'HIGH',
    category: 'INJURY',
    team: 'DAL',
    playerName: 'CeeDee Lamb / Brevyn Spann-Ford',
    headline: 'CeeDee Lamb DNP Wed (concussion protocol); Ferguson & Schoonmaker both out for season.',
    fantasyImpact: 'Spann-Ford owns 90% TE snap share (6/93/1 W16) inside O/U 53.5 dome shootout vs NYG.',
  },
  {
    alertId: 'base-w17-ne-lbs',
    severity: 'MONITOR',
    category: 'INJURY',
    team: 'NE',
    playerName: 'Christian Elliss / Darius Muasau / Namdi Obiazor',
    headline: 'Three Patriots LBs listed DNP entering Week 17 vs DEN (run D #10 → #17).',
    fantasyImpact: 'Improves DEN efficiency and keeps Pat Bryant (18.7 PPR) as a championship WR1.',
  },
];

function resolveTriggerCategory(triggerMode) {
  if (triggerMode === 'post_game_sunday' || triggerMode === 'post_game_mnf_final' || triggerMode === 'post_game') {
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

function formatShortTimeEt(iso) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso)) + ' ET';
  } catch {
    return iso;
  }
}

function stripForbiddenAdminKeys(value) {
  if (Array.isArray(value)) {
    return value.map((item) => stripForbiddenAdminKeys(item));
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (/^(shadowWeight|internalDiagnostics|adminOnly|v1Proj|v2Proj|v3Delta|brierInternal|calibrationGate|secret|token|serviceRole)/i.test(k)) {
        continue;
      }
      if (typeof v === 'string') {
        clean[k] = v.replace(/\/admin\b[a-zA-Z0-9_/-]*/gi, '/maya-network');
      } else {
        clean[k] = stripForbiddenAdminKeys(v);
      }
    }
    return clean;
  }
  return value;
}

export function buildBreakingAlertsFromSnapshot(snapshot, nowIso) {
  const alerts = [];
  const deltas = snapshot?.deltas || {};

  const injDeltas = Array.isArray(deltas.injuryAndRosterDeltas) ? deltas.injuryAndRosterDeltas : [];
  for (const d of injDeltas.slice(0, 6)) {
    const name = String(d.playerName || d.name || d.playerId || 'Unknown Player');
    const team = String(d.team || 'NFL').toUpperCase();
    const toStatus = String(d.toStatus || d.newStatus || d.after || 'UPDATED');
    const isCritical = /^(OUT|IR|PUP|DOUBTFUL)$/i.test(toStatus);
    alerts.push({
      alertId: `inj-${team}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      severity: isCritical ? 'CRITICAL' : 'HIGH',
      category: d.deltaType === 'TEAM_CHANGE' ? 'ROSTER' : 'INJURY',
      team,
      playerName: name,
      headline: `${name} (${team}): ${d.fromStatus || d.prevStatus || 'ACTIVE'} → ${toStatus}`,
      fantasyImpact: String(d.impactNote || `Monitor lineup slot and backup snap share for ${team}.`),
      detectedAtIso: nowIso,
    });
  }

  const vegasDeltas = Array.isArray(deltas.vegasLineDeltas) ? deltas.vegasLineDeltas : [];
  for (const v of vegasDeltas.slice(0, 3)) {
    const matchup = String(v.matchup || v.gameId || 'NFL Matchup');
    const deltaLabel = [
      v.spreadDelta ? `Spread ${v.spreadDelta > 0 ? '+' : ''}${v.spreadDelta}` : null,
      v.totalDelta ? `Total ${v.totalDelta > 0 ? '+' : ''}${v.totalDelta}` : null,
    ].filter(Boolean).join(' · ') || 'Line movement detected';
    alerts.push({
      alertId: `vegas-${String(v.gameId || matchup).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      severity: Math.abs(Number(v.totalDelta || 0)) >= 2 || Math.abs(Number(v.spreadDelta || 0)) >= 1.5 ? 'HIGH' : 'MONITOR',
      category: 'LINE_MOVE',
      team: String(v.homeTeam || 'NFL').toUpperCase(),
      playerName: matchup,
      headline: `${matchup}: ${deltaLabel}`,
      fantasyImpact: 'Re-check implied team totals, TD environment, and QB/WR passing pace.',
      detectedAtIso: nowIso,
    });
  }

  // Merge verified baseline alerts so offline/quiet runs remain rich and actionable
  const seenPlayers = new Set(alerts.map((a) => a.playerName.toLowerCase()));
  for (const base of VERIFIED_BASELINE_WEEK17_ALERTS) {
    if (alerts.length >= 8) break;
    if (!seenPlayers.has(base.playerName.toLowerCase())) {
      alerts.push({ ...base, detectedAtIso: nowIso });
    }
  }

  return alerts.slice(0, 8);
}

function buildAvatarKnowledgePack({ displayWeekLabel, triggerCategory, updatedAtIso, prevSummary, alerts, topMatchupHeadline }) {
  const topAlert = alerts[0] || VERIFIED_BASELINE_WEEK17_ALERTS[0];
  const topAlert2 = alerts[1] || VERIFIED_BASELINE_WEEK17_ALERTS[1];
  const activeAlertCount = alerts.length;

  const takeById = {
    darius_knox: {
      headline: `${displayWeekLabel} is won in the trenches — TB without Vita Vea changes the whole slate.`,
      bullets: [
        'Blake Corum gets massive interior lanes against TB’s depleted spine (16.2 PPR).',
        'Samaje Perine just put 166 yds & 2 TDs on tape — respect the TNF committee split.',
        topAlert.headline,
      ],
      watchlist: ['Blake Corum', 'Chase Brown', 'Samaje Perine', 'D’Andre Swift'],
    },
    troy_calloway: {
      headline: `Clean dome pockets separate winners in ${displayWeekLabel}: Winston vs DAL & Rice vs LAC lead the reads.`,
      bullets: [
        'Jameis Winston projects 18.1 (4pt) / 21.9 (6pt) against DAL #31 pass defense.',
        'Rashee Rice thrives over the middle with LB Daiyan Henley DNP and Worthy banged up.',
        'Baltimore losing Hamilton, Humphrey, and Awuzie opens wide post-snap throws.',
      ],
      watchlist: ['Jameis Winston', 'Rashee Rice', 'Pat Bryant', 'Parker Washington'],
    },
    maya_vance: {
      headline: `Effective defense ranks beat stale season-long tables — ${activeAlertCount} live alerts synced.`,
      bullets: [
        'TB effective run D shifts #5 → #23; BAL effective pass D shifts #14 → #28.',
        'Top 4 RB model order: Bijan (20.9) → Swift (18.8) → Corum (16.2) → Brown (14.0).',
        `Trigger mode: ${triggerCategory} · ${prevSummary}.`,
      ],
      watchlist: ['Bijan Robinson', 'D’Andre Swift', 'Blake Corum', 'Rashee Rice'],
    },
    marcus_sterling: {
      headline: `10Hz snap & trench telemetry flags Brevyn Spann-Ford (90% snaps) and Rice (75% snaps).`,
      bullets: [
        'RJ Harvey out-snapped Jonah Coleman 48% to 41% in Week 16 — passing work stays split.',
        'CIN RG Dalton Risner OUT trims interior push against healthy BAL Front-7.',
        'CHI OG Jonah Jackson DNP shaved -3% inside efficiency off D’Andre Swift.',
      ],
      watchlist: ['Brevyn Spann-Ford', 'Rashee Rice', 'RJ Harvey', 'Jonah Coleman'],
    },
    vinnie_deluca: {
      headline: `CHAMPIONSHIP ${displayWeekLabel} IS LIVE! ${topAlert.headline}`,
      bullets: [
        'Buckle up for the DAL vs NYG 53.5-total dome shootout!',
        'Do NOT burn your FLEX on a Thursday committee if Saturday/Sunday upside sits on your bench.',
        topMatchupHeadline,
      ],
      watchlist: ['Jameis Winston', 'Rashee Rice', 'Bijan Robinson', 'Brevyn Spann-Ford'],
    },
    harlan_brooks: {
      headline: `Late-season drama arrives with ${prevSummary} and decisive injury twists across ${displayWeekLabel}.`,
      bullets: [
        'Every title hinges on staying one injury report ahead of the room.',
        'Pat Bryant and Parker Washington headline disciplined WR championship plays.',
        `Updated live at ${formatShortTimeEt(updatedAtIso)}.`,
      ],
      watchlist: ['Pat Bryant', 'Parker Washington', 'Bijan Robinson', 'Blake Corum'],
    },
    elena_rostova: {
      headline: `LIVE INJURY WIRE: ${activeAlertCount} active alerts — monitor Worthy (KC) & Lamb (DAL) closely.`,
      bullets: [
        topAlert.headline,
        topAlert2.headline,
        'T-90m official inactives and T-30m warmups automatically refresh this brief.',
      ],
      watchlist: ['Xavier Worthy', 'CeeDee Lamb', 'Brevyn Spann-Ford', 'Chase Brown'],
    },
    devon_reed: {
      headline: `Weather & wind wire: PHI @ SF rain + 16 mph SSE (21 gusts), MIN @ NYJ 15 mph WNW, DET @ CHI 12 mph NW.`,
      bullets: [
        'PHI @ SF: 58°F · Rain (75%) · 16 mph SSE (21 gusts) trims deep throws & boosts rush share.',
        'DET @ CHI: 29°F · 12 mph NW crosswind (10.4 mph x-wind) at Soldier Field.',
        'BAL @ CIN (3 mph SE) & domes (SoFi, AT&T, Mercedes-Benz, State Farm) stay pristine.',
      ],
      watchlist: ['Rashee Rice', 'Brevyn Spann-Ford', 'D’Andre Swift', 'Bijan Robinson'],
    },
    viktor_kaine: {
      headline: `Fade stale box scores and public name value — price effective matchups & line moves.`,
      bullets: [
        'Public overrates TB #5 run D; sharp pricing already accounts for three spine IRs.',
        'Short-week RB committees compress ceiling and burn FLEX optionality.',
        `Tracking ${activeAlertCount} real-time alert edges across ${displayWeekLabel}.`,
      ],
      watchlist: ['Blake Corum', 'Rashee Rice', 'Chase Brown', 'Jameis Winston'],
    },
    sienna_vale: {
      headline: `Props desk loves reception & alt-yardage ladders on backup vacuums and soft LBs.`,
      bullets: [
        'Rashee Rice receptions & yards climb sharply if Worthy is limited/out.',
        'Brevyn Spann-Ford anytime TD & yards pop if CeeDee Lamb stays in protocol.',
        'DAL vs NYG 53.5 total creates prime correlated same-game stacks.',
      ],
      watchlist: ['Rashee Rice', 'Brevyn Spann-Ford', 'Parker Washington', 'Pat Bryant'],
    },
    camille_hart: {
      headline: `Welcome back to the live desk — 12 analysts synced with the latest ${displayWeekLabel} data.`,
      bullets: [
        `Latest cycle: ${triggerCategory} (${formatShortTimeEt(updatedAtIso)}).`,
        'Top debate: Rashee Rice vs Brevyn Spann-Ford vs Chase Brown vs Jonah Coleman at FLEX.',
        'Switch between Week Summary, Upcoming Analytics & Live Injury Wire anytime.',
      ],
      watchlist: ['Rashee Rice', 'Brevyn Spann-Ford', 'Chase Brown', 'Blake Corum'],
    },
    graham_mercer: {
      headline: `The story of ${displayWeekLabel}: injuries reshaped the trenches, and snap shares exposed the truth.`,
      bullets: [
        prevSummary,
        'Spann-Ford stepping into a 90% snap role mirrors every late-December league-winner arc.',
        'Read the full auto-published Markdown magazine feature inside either app.',
      ],
      watchlist: ['Brevyn Spann-Ford', 'Blake Corum', 'Samaje Perine', 'Pat Bryant'],
    },
  };

  return SCHEDULED_ANALYST_ROSTER.map((analyst) => {
    const custom = takeById[analyst.id] || {
      headline: `${displayWeekLabel} live sync complete for ${analyst.name}.`,
      bullets: [topAlert.headline, topAlert2.headline],
      watchlist: ['Bijan Robinson', 'Rashee Rice', 'Blake Corum'],
    };
    const injuryAlerts = alerts.slice(0, 3).map((a) => `${a.team}: ${a.headline}`);
    const systemPromptBriefing = [
      `[${analyst.name} (${analyst.archetypeLabel}) — ${displayWeekLabel} Live Sync]`,
      `Headline: ${custom.headline}`,
      ...custom.bullets.map((b) => `- ${b}`),
      `Watchlist: ${custom.watchlist.join(', ')}`,
    ].join('\n');

    return {
      analystId: analyst.id,
      name: analyst.name,
      nickname: analyst.nickname,
      archetype: analyst.archetype,
      archetypeLabel: analyst.archetypeLabel,
      title: analyst.title,
      badgeText: analyst.badgeText,
      accentColor: analyst.accentColor,
      mayaTtsVoice: analyst.mayaTtsVoice,
      sentaientAvatarPreset: analyst.sentaientAvatarPreset,
      wardrobePreset: analyst.wardrobePreset,
      updatedAtIso,
      headlineTake: custom.headline,
      keyBulletPoints: custom.bullets,
      watchlistPlayers: custom.watchlist,
      injuryAlerts,
      systemPromptBriefing,
    };
  });
}

function makeTurn(speakerId, idx, cueType, stageDirection, text, highlightStat) {
  const speaker = ANALYST_BY_ID.get(speakerId) || SCHEDULED_ANALYST_ROSTER[0];
  const mins = Math.floor((idx * 32) / 60);
  const secs = String((idx * 32) % 60).padStart(2, '0');
  return {
    turnId: `sched_turn_${idx + 1}_${speaker.id}`,
    speakerId: speaker.id,
    speakerName: speaker.name,
    nickname: speaker.nickname,
    archetype: speaker.archetype,
    cueType,
    stageDirection,
    text,
    voiceScript: text,
    highlightStat,
    accentColor: speaker.accentColor,
    mayaTtsVoice: speaker.mayaTtsVoice,
    timestampLabel: `${mins}:${secs}`,
  };
}

function buildEpisode({
  productionId,
  category,
  categoryLabel,
  format,
  title,
  subtitle,
  triggerMode,
  generatedAtIso,
  castIds,
  turns,
  articleHeadline,
  articleDeck,
  articleLead,
  articleSections,
  pullQuotes,
  chartTitle,
  chartData,
  tableTitle,
  tableHeaders,
  tableRows,
  displayWeekLabel,
}) {
  const cast = castIds
    .map((id) => ANALYST_BY_ID.get(id))
    .filter(Boolean)
    .map((a) => ({
      id: a.id,
      name: a.name,
      nickname: a.nickname,
      archetype: a.archetype,
      archetypeLabel: a.archetypeLabel,
      accentColor: a.accentColor,
      badgeText: a.badgeText,
      mayaTtsVoice: a.mayaTtsVoice,
      sentaientAvatarPreset: a.sentaientAvatarPreset,
      wardrobePreset: a.wardrobePreset,
    }));

  const markdownExport = [
    `# ${articleHeadline}`,
    `*${articleDeck}*`,
    '',
    `**${categoryLabel}** · ${displayWeekLabel} · Updated ${formatShortTimeEt(generatedAtIso)}`,
    '',
    articleLead,
    '',
    ...articleSections.flatMap((s) => [
      `## ${s.heading}`,
      `*By ${s.authorByline}*`,
      '',
      s.body,
      '',
      `> **Key Takeaway:** ${s.keyTakeaway}`,
      '',
    ]),
    '---',
    '*Produced automatically by the FantasyQuant × SentAIent Maya Sports Broadcast Network.*',
  ].join('\n');

  const aspectRatio = format === 'CLIP_STUDIO_HANDOFF' || format === 'SIDELINE_COURTSIDE' ? '9:16' : '16:9';
  const studioUrl = `https://sentaient.com/autopilot/studio?app=fantasy&format=${encodeURIComponent(format)}&production=${encodeURIComponent(productionId)}&aspect=${encodeURIComponent(aspectRatio)}`;

  return {
    productionId,
    category,
    categoryLabel,
    format,
    title,
    subtitle,
    triggerMode,
    generatedAtIso,
    estimatedDurationLabel: format === 'CLIP_STUDIO_HANDOFF' ? '60s vertical cut' : `${Math.max(2, Math.round(turns.length * 0.65))} min listen`,
    cast,
    chapters: turns.map((t, i) => ({
      title: i === 0 ? 'Cold Open' : i === turns.length - 1 ? 'Final Verdict' : `${t.nickname}: ${t.highlightStat || 'Segment'}`,
      timestamp: t.timestampLabel,
    })),
    turns,
    publicationArticle: {
      masthead: 'SENTAIENT × FANTASYQUANT DISPATCH',
      headline: articleHeadline,
      deck: articleDeck,
      byline: cast.map((c) => c.name).join(' · '),
      publishedLabel: formatShortTimeEt(generatedAtIso),
      readTimeLabel: '4 min read',
      lead: articleLead,
      sections: articleSections,
      pullQuotes,
      markdownExport,
    },
    mayaEcosystemHandoff: {
      appId: 'fantasy',
      siteId: 'sentaient_fantasyquant',
      studioUrl,
      aspectRatio,
      scenePresetId: format === 'SIDELINE_COURTSIDE' ? 'sideline_tunnel_live' : format === 'PLAY_BY_PLAY_BOOTH' ? 'primetime_booth' : 'glass_debate_desk',
      title,
      shotList: turns.map((t, idx) => ({
        shotNumber: idx + 1,
        timestamp: t.timestampLabel,
        durationSec: 12,
        speakerId: t.speakerId,
        speakerName: t.speakerName,
        cameraFraming: idx === 0 ? 'wide_desk' : format === 'SIDELINE_COURTSIDE' ? 'sideline_handheld' : idx % 2 === 0 ? 'tight_closeup' : 'split_screen',
        teleprompterLine: t.voiceScript.slice(0, 180),
        graphicOverlay: t.highlightStat || categoryLabel,
      })),
    },
    visualSummary: {
      charts: [
        {
          id: `${productionId}_chart_1`,
          chartType: 'bar',
          title: chartTitle,
          unit: 'pts',
          data: chartData,
        },
      ],
      tables: [
        {
          id: `${productionId}_table_1`,
          title: tableTitle,
          headers: tableHeaders,
          rows: tableRows,
        },
      ],
    },
  };
}

export function buildScheduledMayaBroadcastFeed(snapshot = {}, options = {}) {
  const nowIso = options.nowIso || snapshot?.generatedAtIso || new Date().toISOString();
  const triggerMode = options.triggerMode || snapshot?.mode || 'daily_delta_refresh';
  const triggerCategory = resolveTriggerCategory(triggerMode);
  const season = Number(snapshot?.calendar?.season || 2026);
  const week = Number(snapshot?.calendar?.week || 17);
  const displayWeekLabel = String(snapshot?.calendar?.displayWeekLabel || `Week ${week}`);
  const prevFinal = Number(snapshot?.previousWeekSettlement?.finalGames ?? 16);
  const prevTotal = Number(snapshot?.previousWeekSettlement?.totalTrackedGames ?? 16);
  const prevSummary = `${prevFinal}/${prevTotal} previous-week games final`;
  const activeGamesCount = Array.isArray(snapshot?.activeWeekGames) && snapshot.activeWeekGames.length > 0
    ? snapshot.activeWeekGames.length
    : 16;

  const alerts = buildBreakingAlertsFromSnapshot(snapshot, nowIso);
  const weatherWatchlist = buildWeatherWatchlistFromSnapshot(snapshot);
  const topAlert = alerts[0];
  const topAlert2 = alerts[1] || topAlert;
  const topMatchupHeadline = `${displayWeekLabel} Slate: ${activeGamesCount} games synced · DAL vs NYG O/U 53.5 leads shootout spots.`;

  const avatarKnowledgePack = buildAvatarKnowledgePack({
    displayWeekLabel,
    triggerCategory,
    updatedAtIso: nowIso,
    prevSummary,
    alerts,
    topMatchupHeadline,
  });

  const feedId = `maya-sports-feed-${season}-w${week}-${triggerCategory.toLowerCase()}-${Date.parse(nowIso) || Date.now()}`;

  const scheduledProductions = [
    // 1. WEEK_SUMMARY — PODCAST
    buildEpisode({
      productionId: `sched_${season}_w${week}_week_summary_podcast`,
      category: 'WEEK_SUMMARY',
      categoryLabel: 'Week Summary',
      format: 'PODCAST',
      title: `${displayWeekLabel} Post-Game Summary Podcast`,
      subtitle: `${prevSummary} · Biggest breakouts, injury dominoes & snap-share truths.`,
      triggerMode,
      generatedAtIso: nowIso,
      castIds: ['camille_hart', 'darius_knox', 'maya_vance', 'elena_rostova'],
      turns: [
        makeTurn('camille_hart', 0, 'OPEN', 'Studio mics live · upbeat intro bed', `Welcome back to The Quant & Film Podcast! We have ${prevSummary} logged and every ${displayWeekLabel} roster and injury ripple loaded live across FantasyQuant and Maya.`, `${prevFinal}/${prevTotal} Final`),
        makeTurn('darius_knox', 1, 'ANALYSIS', 'Taps All-22 telestrator', `The biggest tape takeaway from last week? Samaje Perine erupting for 166 yards and 2 touchdowns on 72% snaps while Chase Brown sat. Coaches reward that physicality on a short Thursday turnaround.`, 'Perine 166 yds / 2 TD'),
        makeTurn('maya_vance', 2, 'ANALYSIS', 'Pulls up effective defense chart', `And looking ahead, our effective defense adjustments moved TB run defense from #5 to #23 after three starter IRs, and BAL pass defense from #14 to #28. Season-long tables would mislead managers completely.`, 'TB #5→#23 · BAL #14→#28'),
        makeTurn('elena_rostova', 3, 'VERDICT', 'Checks live tunnel feed', `Don’t lock your FLEX early Thursday without checking KC and DAL practice reports: Xavier Worthy DNP back-to-back days and CeeDee Lamb in concussion protocol keep Rashee Rice and Brevyn Spann-Ford front and center.`, `${alerts.length} Active Alerts`),
      ],
      articleHeadline: `${displayWeekLabel} Recap & Fallout: Snap Shares That Flipped Championships`,
      articleDeck: `How breakout backup usage and defensive spine IRs reshaped the slate with ${prevSummary}.`,
      articleLead: `With ${prevSummary} verified in the FantasyQuant ledger, the story shifted quickly from rear-view box scores to forward-looking snap shares and trench health.`,
      articleSections: [
        { heading: 'Trench & Backfield Realities', authorByline: 'Darius Knox', body: 'Samaje Perine proved why hot-hand audit gates matter, forcing a committee discount on Chase Brown on Thursday Night Football. Meanwhile, Blake Corum enters a smash lane against Tampa Bay without Vita Vea, Josiah Trotter, and Antoine Winfield Jr.', keyTakeaway: 'Downgrade short-week committees; upgrade healthy bellcows facing depleted A-gaps.' },
        { heading: 'What the Tracking Numbers Confirm', authorByline: 'Maya Vance', body: 'Effective defense translation caught both the Tampa Bay run collapse and Baltimore’s secondary absences immediately. Pair Rashee Rice’s 75% snap floor with dome environments like AT&T Stadium (O/U 53.5).', keyTakeaway: 'Always price current-week personnel, never September-to-November reputations.' },
      ],
      pullQuotes: [
        { quote: 'Coaches trust the guy who just dropped 166 yards and two scores on tape.', attribution: 'Darius Knox' },
        { quote: 'The season-long rank is lying to you — effective rank tells the real story.', attribution: 'Maya Vance' },
      ],
      chartTitle: `${displayWeekLabel} Priority PPR Projections`,
      chartData: [
        { label: 'Bijan Robinson', value: 20.9, delta: 'Tier 1' },
        { label: 'D’Andre Swift', value: 18.8, delta: 'Monangai OUT' },
        { label: 'Pat Bryant', value: 18.7, delta: 'WR1' },
        { label: 'Parker Washington', value: 17.6, delta: 'vs WAS #32' },
        { label: 'Blake Corum', value: 16.2, delta: 'TB #23 Eff' },
        { label: 'Rashee Rice', value: 15.4, delta: '17.2 Ceiling' },
        { label: 'Chase Brown', value: 14.0, delta: 'Split Risk' },
      ],
      tableTitle: 'Key Post-Game Takeaways & Action Moves',
      tableHeaders: ['Team', 'Signal', 'Actionable Shift'],
      tableRows: [
        ['CIN', 'Perine 166 yds / 2 TDs (72% snaps)', 'Trim Chase Brown to 14.0 PPR (TNF split)'],
        ['LAR @ TB', 'TB NT/LB/S on IR', 'Boost Blake Corum to 16.2 PPR'],
        ['DAL', 'Ferguson & Schoonmaker OUT', 'Spann-Ford owns 90% TE snap share'],
        ['DEN', 'RJ Harvey 48% vs Coleman 41%', 'Keep Jonah Coleman TD-dependent (11.8 PPR)'],
      ],
      displayWeekLabel,
    }),

    // 2. WEEK_SUMMARY — SPORTS_PUBLICATION
    buildEpisode({
      productionId: `sched_${season}_w${week}_week_summary_magazine`,
      category: 'WEEK_SUMMARY',
      categoryLabel: 'Week Summary',
      format: 'SPORTS_PUBLICATION',
      title: `${displayWeekLabel} Editorial Magazine Dispatch`,
      subtitle: 'Auto-published longform summary with pull quotes & copyable Markdown export.',
      triggerMode,
      generatedAtIso: nowIso,
      castIds: ['graham_mercer', 'troy_calloway', 'marcus_sterling', 'elena_rostova'],
      turns: [
        makeTurn('graham_mercer', 0, 'OPEN', 'Editorial voiceover · warm newsroom bed', `In our ${displayWeekLabel} magazine cover story: three injured Tampa Bay defenders, one breakout Bengals backup, and a tight end stepping into 90% of Dallas’s snaps.`, 'Cover Dispatch'),
        makeTurn('troy_calloway', 1, 'ANALYSIS', 'QB film desk breakdown', `From the quarterback chair, Jameis Winston indoors against Dallas’s 31st-ranked defense gives Malik Nabers, Malachi Fields, and Isaiah Likely every clean vertical window they want.`, 'Winston 18.1 / 21.9'),
        makeTurn('marcus_sterling', 2, 'ANALYSIS', 'Micro-telemetry chart overlay', `Tracking confirms Rashee Rice played 50 snaps (75%) last week and earned 9 targets — if Xavier Worthy sits Saturday, Rice’s target share hits league-winning density.`, 'Rice 75% Snaps'),
        makeTurn('elena_rostova', 3, 'VERDICT', 'Newsroom ticker close', `Bookmark this dispatch inside both Maya and FantasyQuant — the next automatic refresh fires on the next practice report or T-90m inactive lock.`, 'Auto-Synced'),
      ],
      articleHeadline: `Championship ${displayWeekLabel}: The Injuries & Snap Shares That Decided the Season`,
      articleDeck: `Full editorial synthesis of ${prevSummary}, trench collapses, and verified start/sit verdicts.`,
      articleLead: `Fantasy championships rarely turn on chalk superstars. They swing on noticing Vita Vea’s IR transaction, reading RJ Harvey’s 48% snap split, and holding a FLEX spot open past Thursday night.`,
      articleSections: [
        { heading: 'The FLEX Dilemma Solved', authorByline: 'Graham Mercer', body: 'Comparing Rashee Rice (15.4 PPR, 17.2 if Worthy sits), Brevyn Spann-Ford (11.8 PPR, 15.7 if Lamb sits), Chase Brown (14.0 PPR, TNF committee), and Jonah Coleman (11.8 PPR, 41% snaps) favors Saturday upside over Thursday risk.', keyTakeaway: 'Start Rashee Rice; pivot to Spann-Ford in TEP or if CeeDee Lamb is ruled out.' },
        { heading: 'Quarterback Room Check', authorByline: 'Troy Calloway', body: 'Indoor turf, clean timing, and explosive perimeter separation keep Jameis Winston at the top of streaming/QB2 rankings versus Dallas.', keyTakeaway: 'Prioritize dome totals and healthy OL protection pockets.' },
      ],
      pullQuotes: [
        { quote: 'Every box score hides a locker-room storyline waiting to be written.', attribution: 'Graham Mercer' },
      ],
      chartTitle: 'FLEX Decision Comparison (PPR)',
      chartData: [
        { label: 'Rashee Rice (KC)', value: 15.4, delta: 'START #1' },
        { label: 'Chase Brown (CIN)', value: 14.0, delta: 'TNF Risk' },
        { label: 'Brevyn Spann-Ford (DAL)', value: 11.8, delta: '15.7 if Lamb OUT' },
        { label: 'Jonah Coleman (DEN)', value: 11.8, delta: '41% Snaps' },
      ],
      tableTitle: 'FLEX 7-Box Audit Matrix',
      tableHeaders: ['Player', 'Kickoff', 'PPR', 'Key Signal'],
      tableRows: [
        ['Rashee Rice', 'Sat @ LAC', '15.4 (17.2↑)', 'Worthy DNP Tue/Wed; 75% snaps'],
        ['Brevyn Spann-Ford', 'Sun vs NYG', '11.8 (15.7↑)', '90% TE snaps; O/U 53.5 dome'],
        ['Chase Brown', 'Thu vs BAL', '14.0', 'Perine 166-yd W16; Risner OUT'],
        ['Jonah Coleman', 'Sun @ NE', '11.8', 'Harvey out-snapped 48% to 41%'],
      ],
      displayWeekLabel,
    }),

    // 3. UPCOMING_ANALYTICS — STUDIO_PANEL
    buildEpisode({
      productionId: `sched_${season}_w${week}_upcoming_studio_panel`,
      category: 'UPCOMING_ANALYTICS',
      categoryLabel: 'Upcoming Game Analytics',
      format: 'STUDIO_PANEL',
      title: `${displayWeekLabel} Upcoming Analytics Debate Desk`,
      subtitle: '4-seat clash: Former All-Pro vs Chief Quant vs Sharp Syndicate vs Anchor.',
      triggerMode,
      generatedAtIso: nowIso,
      castIds: ['camille_hart', 'darius_knox', 'maya_vance', 'viktor_kaine'],
      turns: [
        makeTurn('camille_hart', 0, 'OPEN', 'LED wall sweeps to Week 17 slate', `Thirty seconds on the clock! ${topMatchupHeadline} Tank, Maya, Viktor — give us your sharpest upcoming-game conviction.`, `${activeGamesCount} Games Live`),
        makeTurn('darius_knox', 1, 'COUNTERPOINT', 'Leans forward at glass desk', `Blake Corum over Chase Brown is common sense! Tampa Bay is missing its entire defensive spine while Baltimore still has Roquan Smith and Nnamdi Madubuike waiting in the B-gap.`, 'Corum > Brown'),
        makeTurn('maya_vance', 2, 'ANALYSIS', 'Swipes distribution model onto glass', `Numbers back you up, Tank: Corum projects 16.2 PPR vs Brown at 14.0. At QB, Jameis Winston leads our streaming pack at 18.1 standard 4pt and 21.9 6pt against DAL.`, '16.2 vs 14.0 PPR'),
        makeTurn('viktor_kaine', 3, 'VERDICT', 'Smirks coolly over risk sheet', `The market is slow to price injury cascades on Wednesday. Grab Rashee Rice before Worthy’s official tag hits and avoid burning FLEX flexibility on Thursday night committees.`, '+EV Discipline'),
      ],
      articleHeadline: `${displayWeekLabel} Debate Desk: Where Tape, Quant Models & Sharps Agree`,
      articleDeck: 'Three high-conviction upcoming matchup edges across RB, WR, QB, and FLEX.',
      articleLead: `When a former All-Pro linebacker, a stochastic modeler, and a syndicate trader all flag the same slate misalignment, pay attention.`,
      articleSections: [
        { heading: 'Consensus Locks', authorByline: 'Camille Hart', body: 'Bijan Robinson (20.9), D’Andre Swift (18.8), and Blake Corum (16.2) anchor the RB board. Pat Bryant (18.7) and Parker Washington (17.6) lead the WR rankings.', keyTakeaway: 'Fade stale defensive reputations and lean into healthy volume.' },
      ],
      pullQuotes: [
        { quote: 'The public buys jersey names; the sharpest edges live in effective depth charts.', attribution: 'Viktor Kaine' },
      ],
      chartTitle: 'Top Verified RB Matchup Board (PPR)',
      chartData: [
        { label: 'Bijan Robinson', value: 20.9, delta: 'vs NO #31' },
        { label: 'D’Andre Swift', value: 18.8, delta: 'Monangai OUT' },
        { label: 'Blake Corum', value: 16.2, delta: 'TB #23 Eff' },
        { label: 'Chase Brown', value: 14.0, delta: 'Committee' },
        { label: 'Emmett Johnson', value: 13.0, delta: 'vs LAC #32' },
      ],
      tableTitle: 'Upcoming Slate Headline Environments',
      tableHeaders: ['Matchup', 'Vegas Anchor', 'Key Injury Edge'],
      tableRows: [
        ['NYG @ DAL', 'DAL -3.5 · O/U 53.5 (Dome)', 'Lamb Q; Spann-Ford 90% snaps'],
        ['KC @ LAC', 'KC -7.5 · O/U 43.5 (Dome)', 'Worthy DNP; Henley DNP'],
        ['LAR @ TB', 'Indoor/Positive Script', 'TB Vea/Trotter/Winfield IR'],
        ['BAL @ CIN', 'TNF Primetime', 'BAL 3x DB OUT; Risner OUT'],
      ],
      displayWeekLabel,
    }),

    // 4. UPCOMING_ANALYTICS — PLAY_BY_PLAY_BOOTH
    buildEpisode({
      productionId: `sched_${season}_w${week}_upcoming_booth`,
      category: 'UPCOMING_ANALYTICS',
      categoryLabel: 'Upcoming Game Analytics',
      format: 'PLAY_BY_PLAY_BOOTH',
      title: `${displayWeekLabel} Primetime Booth Preview`,
      subtitle: 'High-energy play-by-play booth with ex-QB color & live telemetry overlays.',
      triggerMode,
      generatedAtIso: nowIso,
      castIds: ['vinnie_deluca', 'troy_calloway', 'marcus_sterling', 'elena_rostova'],
      turns: [
        makeTurn('vinnie_deluca', 0, 'OPEN', 'Crowd swell fades under booth mic', `BUCKLE UP! It’s ${displayWeekLabel} championship football — starting tonight under the primetime lights with Baltimore and Cincinnati!`, 'TNF Kickoff'),
        makeTurn('troy_calloway', 1, 'PLAY_CALL', 'Draws route concept on screen', `Watch Joe Burrow exploit single-high coverage with Kyle Hamilton and Marlon Humphrey sidelined. Underneath checkdowns open immediately whenever Roquan Smith drops deep.`, 'Pass Funnel'),
        makeTurn('marcus_sterling', 2, 'ANALYSIS', 'Stats lower-third slides in', `Watch the trenches on Sunday too: Denver’s Pat Bryant draws a Patriots defense missing three linebackers at practice, keeping Bryant locked at 18.7 PPR.`, 'Bryant 18.7 PPR'),
        makeTurn('elena_rostova', 3, 'SIDELINE_TOSS', 'Live IFB tunnel audio', `We’re monitoring every late scratch right here — as soon as the T-90m inactives publish, our booth updates automatically in both apps.`, 'T-90m Armed'),
      ],
      articleHeadline: `Inside the Booth: How ${displayWeekLabel}’s Marquee Matchups Will Play Out`,
      articleDeck: 'Play-by-play game scripts paired with coverage disguises and trench metrics.',
      articleLead: `From Thursday night’s depleted Baltimore secondary to Saturday’s SoFi AFC West clash, tempo and injuries will decide every fourth quarter.`,
      articleSections: [
        { heading: 'AFC North Primetime Script', authorByline: 'Troy Calloway', body: 'With Baltimore’s secondary missing three key starters while the Front-7 stays intact, expect Cincinnati to attack through the air rather than grind into Madubuike and Roquan Smith.', keyTakeaway: 'Pass volume surges; rushing lane efficiency compresses.' },
      ],
      pullQuotes: [
        { quote: 'OH MY GOODNESS, HE JUST FLIPPED THE SLATE ON ITS HEAD!', attribution: 'Vinnie DeLuca' },
      ],
      chartTitle: 'Headline WR Targets & PPR Upside',
      chartData: [
        { label: 'Pat Bryant', value: 18.7, delta: 'vs NE' },
        { label: 'Parker Washington', value: 17.6, delta: 'vs WAS' },
        { label: 'Rashee Rice', value: 15.4, delta: 'vs LAC' },
      ],
      tableTitle: 'Booth Coverage Watchlist',
      tableHeaders: ['Game', 'Key Storyline', 'Top Fantasy Beneficiary'],
      tableRows: [
        ['BAL @ CIN', 'BAL 3 DBs OUT', 'Burrow / Higgins / Roquan (IDP)'],
        ['KC @ LAC', 'Worthy shoulder DNP', 'Rashee Rice'],
        ['NYG @ DAL', '53.5 dome total', 'Winston / Nabers / Spann-Ford'],
      ],
      displayWeekLabel,
    }),

    // 5. REALTIME_INJURY_WIRE — SIDELINE_COURTSIDE
    buildEpisode({
      productionId: `sched_${season}_w${week}_injury_wire_sideline`,
      category: 'REALTIME_INJURY_WIRE',
      categoryLabel: 'Real-Time Injury Wire',
      format: 'SIDELINE_COURTSIDE',
      title: `LIVE Injury & Lineup Wire (${displayWeekLabel})`,
      subtitle: `${alerts.length} active injury, roster, line-move & snap-share alerts refreshed on ingest.`,
      triggerMode,
      generatedAtIso: nowIso,
      castIds: ['elena_rostova', 'devon_reed', 'sienna_vale', 'darius_knox'],
      turns: [
        makeTurn('elena_rostova', 0, 'SIDELINE_TOSS', 'Live tunnel camera framing', `Breaking from the ${displayWeekLabel} sideline wire — ${topAlert.headline} Fantasy impact: ${topAlert.fantasyImpact}`, topAlert.severity),
        makeTurn('devon_reed', 1, 'ANALYSIS', 'Field-level wind & turf report', `Also tracking alert #2: ${topAlert2.headline} Both SoFi (KC-LAC) and AT&T (NYG-DAL) play indoors, keeping weather variance at zero for your weekend pivots.`, topAlert2.team),
        makeTurn('sienna_vale', 2, 'COUNTERPOINT', 'Props floor alert flashing', `Watch how quickly reception props adjust on Rashee Rice and Brevyn Spann-Ford once final Friday practice tags drop. Early movement always signals active confidence.`, 'Props Edge'),
        makeTurn('darius_knox', 3, 'VERDICT', 'Clipboard check', `Protect your FLEX slot — never burn it on Thursday unless you have zero better Saturday or Sunday options.`, 'Hold FLEX'),
      ],
      articleHeadline: `${displayWeekLabel} Real-Time Injury Wire: ${alerts.length} Alerts Impacting Lineups`,
      articleDeck: 'Auto-refreshed every daily delta ingest and T-90m / T-30m pre-kickoff window.',
      articleLead: `Every practice downgrade, IR move, and sudden line swing feeds directly into this live wire inside both FantasyQuant and SentAIent Maya.`,
      articleSections: alerts.slice(0, 4).map((a) => ({
        heading: `[${a.severity}] ${a.team} — ${a.playerName}`,
        authorByline: 'Elena Rostova',
        body: `${a.headline} ${a.fantasyImpact}`,
        keyTakeaway: `Monitor ${a.team} official inactive report prior to kickoff.`,
      })),
      pullQuotes: [
        { quote: 'Keep one eye on Friday’s final tag before you lock a single slot.', attribution: 'Elena Rostova' },
      ],
      chartTitle: 'Active Alerts by Severity',
      chartData: [
        { label: 'CRITICAL', value: alerts.filter((a) => a.severity === 'CRITICAL').length, delta: 'Act Now' },
        { label: 'HIGH', value: alerts.filter((a) => a.severity === 'HIGH').length, delta: 'Pivot Watch' },
        { label: 'MONITOR', value: alerts.filter((a) => a.severity === 'MONITOR').length, delta: 'Track T-90m' },
      ],
      tableTitle: 'Live Breaking Alert Ledger',
      tableHeaders: ['Severity', 'Team', 'Headline'],
      tableRows: alerts.slice(0, 6).map((a) => [a.severity, a.team, a.headline]),
      displayWeekLabel,
    }),

    // 6. REALTIME_INJURY_WIRE — CLIP_STUDIO_HANDOFF
    buildEpisode({
      productionId: `sched_${season}_w${week}_clip_studio_reel`,
      category: 'REALTIME_INJURY_WIRE',
      categoryLabel: 'Real-Time Injury Wire',
      format: 'CLIP_STUDIO_HANDOFF',
      title: `60s Championship Wire Reel (${displayWeekLabel})`,
      subtitle: 'Timecoded 9:16 video script ready to render in SentAIent Maya Clip Studio.',
      triggerMode,
      generatedAtIso: nowIso,
      castIds: ['vinnie_deluca', 'maya_vance', 'sienna_vale', 'devon_reed'],
      turns: [
        makeTurn('vinnie_deluca', 0, 'OPEN', '0–15s hook · punch-in zoom', `STOP setting your ${displayWeekLabel} FLEX before you hear these 3 injury bombshells!`, 'HOOK · 0:00'),
        makeTurn('maya_vance', 1, 'ANALYSIS', '15–30s overlay · stat card pop', `Number 1: TB lost Vea, Trotter, and Winfield to IR — Blake Corum shoots up to 16.2 PPR!`, 'CORUM 16.2'),
        makeTurn('sienna_vale', 2, 'ANALYSIS', '30–45s split screen · prop ticker', `Number 2: Worthy DNP back-to-back days puts Rashee Rice in line for 17.2 PPR ceiling Saturday!`, 'RICE 17.2↑'),
        makeTurn('devon_reed', 3, 'VERDICT', '45–60s CTA card', `Number 3: CeeDee Lamb in protocol opens a 90% snap ceiling for Brevyn Spann-Ford inside a 53.5 total. Open Maya or FantasyQuant for live T-30m updates!`, 'CTA · 0:45'),
      ],
      articleHeadline: `60s Social Reel Script: 3 ${displayWeekLabel} Lineup Bombshells`,
      articleDeck: 'Auto-synced shot list and teleprompter cues for SentAIent Maya Clip Studio.',
      articleLead: `Ready-to-publish vertical short summarizing the highest-leverage breaking news on the slate.`,
      articleSections: [
        { heading: 'Render Notes', authorByline: 'SentAIent Maya Director', body: 'Use 9:16 framing, rapid cut pacing every 12–15 seconds, and overlaid FantasyQuant PPR badge graphics.', keyTakeaway: 'Launch straight into Maya Clip Studio from either app.' },
      ],
      pullQuotes: [
        { quote: 'Backup breakouts create the softest edges on the board.', attribution: 'Sienna Vale' },
      ],
      chartTitle: 'Reel Highlight Upside (PPR)',
      chartData: [
        { label: 'Rashee Rice (↑)', value: 17.2, delta: 'If Worthy OUT' },
        { label: 'Blake Corum', value: 16.2, delta: 'TB Spine IR' },
        { label: 'Spann-Ford (↑)', value: 15.7, delta: 'If Lamb OUT' },
      ],
      tableTitle: 'Shot-by-Shot Cue Sheet',
      tableHeaders: ['Shot', 'Time', 'Speaker', 'Overlay'],
      tableRows: [
        ['1', '0:00', 'Vinnie DeLuca', 'HOOK · 3 Bombshells'],
        ['2', '0:15', 'Maya Vance', 'Corum 16.2 PPR'],
        ['3', '0:30', 'Sienna Vale', 'Rice 17.2↑ PPR'],
        ['4', '0:45', 'Devon Reed', 'Spann-Ford 90% Snaps'],
      ],
      displayWeekLabel,
    }),
  ];

  const rawFeed = {
    schemaVersion: 1,
    redactionTier: 'public_pro',
    feedId,
    generatedAtIso: nowIso,
    sourceRunId: String(snapshot?.runId || `local-${Date.now()}`),
    triggerMode,
    triggerCategory,
    season,
    week,
    displayWeekLabel,
    summaryLine: `${displayWeekLabel} · ${avatarKnowledgePack.length}/12 avatars synced · ${scheduledProductions.length} broadcasts ready · ${alerts.length} live alerts (${triggerCategory})`,
    scheduleMatrix: SCHEDULED_BROADCAST_CADENCE.map((w) => ({
      ...w,
      isActiveTrigger: w.triggerMode === triggerMode,
    })),
    breakingInjuryAlerts: alerts,
    weatherWatchlist,
    avatarKnowledgePack,
    scheduledProductions,
  };

  return stripForbiddenAdminKeys(rawFeed);
}

export function writeScheduledMayaBroadcastFeedFiles(feed, repoRoot = REPO_ROOT) {
  const serialized = `${JSON.stringify(feed, null, 2)}\n`;
  const writtenPaths = [];
  for (const relPath of SCHEDULED_FEED_MIRROR_PATHS) {
    const absPath = path.join(repoRoot, relPath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, serialized, 'utf8');
    writtenPaths.push(absPath);
  }
  return writtenPaths;
}

function parseCliArgs(argv) {
  const opts = {
    snapshotPath: DEFAULT_SNAPSHOT_PATH,
    dryRun: false,
    triggerMode: null,
  };
  for (const arg of argv) {
    if (arg.startsWith('--snapshot=')) {
      opts.snapshotPath = path.resolve(arg.slice('--snapshot='.length).trim());
    } else if (arg.startsWith('--mode=')) {
      opts.triggerMode = arg.slice('--mode='.length).trim();
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    }
  }
  return opts;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  let snapshot = {};
  if (fs.existsSync(opts.snapshotPath)) {
    snapshot = JSON.parse(fs.readFileSync(opts.snapshotPath, 'utf8'));
  }
  const feed = buildScheduledMayaBroadcastFeed(snapshot, {
    triggerMode: opts.triggerMode || snapshot?.mode || 'daily_delta_refresh',
  });
  const writtenPaths = opts.dryRun ? [] : writeScheduledMayaBroadcastFeedFiles(feed, REPO_ROOT);
  console.log(
    JSON.stringify(
      {
        ok: true,
        feedId: feed.feedId,
        redactionTier: feed.redactionTier,
        triggerMode: feed.triggerMode,
        triggerCategory: feed.triggerCategory,
        avatarsUpdatedCount: feed.avatarKnowledgePack.length,
        productionsCount: feed.scheduledProductions.length,
        alertsCount: feed.breakingInjuryAlerts.length,
        dryRun: opts.dryRun,
        writtenPaths,
      },
      null,
      2
    )
  );
}

const isDirectExec =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExec) {
  main().catch((err) => {
    console.error('[produce-scheduled-maya-broadcasts] ERROR:', err);
    process.exit(1);
  });
}
