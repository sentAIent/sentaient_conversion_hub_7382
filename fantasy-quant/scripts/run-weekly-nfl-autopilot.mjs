#!/usr/bin/env node
/**
 * FantasyQuant — Standalone Weekly NFL Autopilot Runner
 * Zero-server Node ESM CLI invoked by GitHub Actions (and runnable locally).
 *
 * Usage:
 *   node fantasy-quant/scripts/run-weekly-nfl-autopilot.mjs --mode=<mode> [--dry-run] [--offline] [--week=<n>]
 *
 * Modes:
 *   auto                     Infer active window from current America/New_York time
 *   post_game_sunday         Monday 6:00 AM ET: grade Thu/Fri/Sat/Sun games
 *   post_game_mnf_final      Mon night / Tue 12:30 AM ET & Tue 7:00 AM ET: settle MNF (16/16), Vegas comparison & diagnostics
 *   upcoming_week_formulate  Tuesday 10:00 AM ET: formulate upcoming week slate after Vegas/Sleeper open
 *   daily_delta_refresh      Wed–Mon 10:00 AM & 4:30 PM ET: injury, roster, Vegas, Sleeper & internal projection deltas
 *   pre_kickoff_refresh      T-90m / T-30m windows across Thu/Fri/Sat/Sun/Mon
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildScheduledMayaBroadcastFeed,
  writeScheduledMayaBroadcastFeedFiles,
} from './produce-scheduled-maya-broadcasts.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(APP_ROOT, 'data');
const SNAPSHOT_PATH = path.join(DATA_DIR, 'weekly-autopilot-snapshot.json');

const MS_PER_DAY = 86_400_000;
const MS_PER_WEEK = 7 * MS_PER_DAY;
const FETCH_TIMEOUT_MS = 8000;
const SPREAD_DELTA_THRESHOLD = 0.5;
const TOTAL_DELTA_THRESHOLD = 1.0;
const PPR_DELTA_THRESHOLD = 1.5;
const V3_MODEL_VERSION = 'v5.1.0-w14-calibrated';
const MAX_SHADOW_DELTA_RATIO = 0.12;

const VALID_MODES = new Set([
  'auto',
  'post_game_sunday',
  'post_game_mnf_final',
  'upcoming_week_formulate',
  'daily_delta_refresh',
  'pre_kickoff_refresh',
]);

const POSTSEASON_LABELS = {
  19: 'Wild Card Round',
  20: 'Divisional Round',
  21: 'Conference Championships',
  22: 'Super Bowl',
};

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function normalCdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const prob =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - prob : prob;
}

const NFL_STADIUM_COORDS = {
  ARI: { lat: 33.5276, lon: -112.2626, isDome: true, orientationDeg: 170 },
  ATL: { lat: 33.7554, lon: -84.401, isDome: true, orientationDeg: 85 },
  BAL: { lat: 39.278, lon: -76.6227, isDome: false, orientationDeg: 105 },
  BUF: { lat: 42.7738, lon: -78.787, isDome: false, orientationDeg: 125 },
  CAR: { lat: 35.2258, lon: -80.8528, isDome: false, orientationDeg: 135 },
  CHI: { lat: 41.8623, lon: -87.6167, isDome: false, orientationDeg: 5 },
  CIN: { lat: 39.0955, lon: -84.5161, isDome: false, orientationDeg: 145 },
  CLE: { lat: 41.5061, lon: -81.6995, isDome: false, orientationDeg: 40 },
  DAL: { lat: 32.7473, lon: -97.0945, isDome: true, orientationDeg: 70 },
  DEN: { lat: 39.7439, lon: -105.0201, isDome: false, orientationDeg: 0 },
  DET: { lat: 42.34, lon: -83.0456, isDome: true, orientationDeg: 65 },
  GB: { lat: 44.5013, lon: -88.0622, isDome: false, orientationDeg: 0 },
  HOU: { lat: 29.6847, lon: -95.4107, isDome: true, orientationDeg: 0 },
  IND: { lat: 39.7601, lon: -86.1639, isDome: true, orientationDeg: 25 },
  JAX: { lat: 30.324, lon: -81.6373, isDome: false, orientationDeg: 15 },
  KC: { lat: 39.0489, lon: -94.4839, isDome: false, orientationDeg: 120 },
  LAC: { lat: 33.9535, lon: -118.339, isDome: true, orientationDeg: 10 },
  LAR: { lat: 33.9535, lon: -118.339, isDome: true, orientationDeg: 10 },
  LV: { lat: 36.0909, lon: -115.1833, isDome: true, orientationDeg: 0 },
  MIA: { lat: 25.958, lon: -80.2389, isDome: false, orientationDeg: 90 },
  MIN: { lat: 44.9736, lon: -93.2575, isDome: true, orientationDeg: 100 },
  NE: { lat: 42.0909, lon: -71.2643, isDome: false, orientationDeg: 155 },
  NO: { lat: 29.9511, lon: -90.0812, isDome: true, orientationDeg: 135 },
  NYG: { lat: 40.8128, lon: -74.0742, isDome: false, orientationDeg: 140 },
  NYJ: { lat: 40.8128, lon: -74.0742, isDome: false, orientationDeg: 140 },
  PHI: { lat: 39.9008, lon: -75.1675, isDome: false, orientationDeg: 10 },
  PIT: { lat: 40.4468, lon: -80.0158, isDome: false, orientationDeg: 150 },
  SEA: { lat: 47.5952, lon: -122.3316, isDome: false, orientationDeg: 0 },
  SF: { lat: 37.4033, lon: -121.9694, isDome: false, orientationDeg: 145 },
  TB: { lat: 27.9759, lon: -82.5033, isDome: false, orientationDeg: 0 },
  TEN: { lat: 36.1665, lon: -86.7713, isDome: false, orientationDeg: 155 },
  WAS: { lat: 38.9076, lon: -76.8645, isDome: false, orientationDeg: 75 },
};

const COMPASS_16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

function compassFromDeg(deg) {
  return COMPASS_16[Math.round((((Number(deg) % 360) + 360) % 360) / 22.5) % 16];
}

async function fetchOpenMeteoKickoffWeather(homeTeam, kickoffIso) {
  const code = String(homeTeam || '').toUpperCase();
  const meta = NFL_STADIUM_COORDS[code];
  if (!meta) return null;
  if (meta.isDome) {
    return {
      homeTeam: code,
      isDome: true,
      tempF: 72,
      windSpeedMph: 0,
      windGustMph: 0,
      windDirectionDeg: 0,
      windDirectionCompass: 'DOME',
      crossfieldWindMph: 0,
      windRelativeToField: 'DOME',
      precipChancePct: 0,
      precipType: 'NONE',
      severity: 'DOME',
      forecastSummary: '72°F · Dome (0 mph wind)',
    };
  }
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${meta.lat}&longitude=${meta.lon}&hourly=temperature_2m,precipitation_probability,wind_speed_10m,wind_gusts_10m,wind_direction_10m&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=UTC`;
  const res = await fetchJsonWithTimeout(url, 4000);
  if (!res.ok) return null;
  const times = res.data?.hourly?.time || [];
  if (times.length === 0) return null;
  const kickoffMs = Date.parse(kickoffIso);
  let bestIdx = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    const tMs = Date.parse(`${times[i]}:00Z`);
    if (!Number.isFinite(tMs)) continue;
    const diff = Math.abs(tMs - kickoffMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  const tempF = Math.round(Number(res.data?.hourly?.temperature_2m?.[bestIdx] ?? 45));
  const windSpeedMph = round1(Math.max(0, Number(res.data?.hourly?.wind_speed_10m?.[bestIdx] ?? 6)));
  const windGustMph = round1(Math.max(windSpeedMph, Number(res.data?.hourly?.wind_gusts_10m?.[bestIdx] ?? windSpeedMph)));
  const windDirectionDeg = Math.round(((Number(res.data?.hourly?.wind_direction_10m?.[bestIdx] ?? 0) % 360) + 360) % 360);
  const windDirectionCompass = compassFromDeg(windDirectionDeg);
  const deltaRad = ((meta.orientationDeg - windDirectionDeg) * Math.PI) / 180;
  const crossfieldWindMph = round1(Math.abs(windSpeedMph * Math.sin(deltaRad)));
  const parallelWindMph = round1(Math.abs(windSpeedMph * Math.cos(deltaRad)));
  const windRelativeToField =
    windSpeedMph <= 5 ? 'CALM' : crossfieldWindMph >= parallelWindMph * 1.25 ? 'CROSSWIND' : parallelWindMph >= crossfieldWindMph * 1.25 ? 'END_TO_END' : 'DIAGONAL';
  const precipChancePct = Math.round(Number(res.data?.hourly?.precipitation_probability?.[bestIdx] ?? 0));
  const precipType = precipChancePct >= 35 ? (tempF <= 33 ? 'SNOW' : tempF <= 37 ? 'MIX' : 'RAIN') : 'NONE';
  const severity =
    precipType !== 'NONE' && precipChancePct >= 50 ? 'STORM_PRECIP' : windSpeedMph >= 20 || crossfieldWindMph >= 16 ? 'SEVERE_WIND' : windSpeedMph >= 14 || crossfieldWindMph >= 11 ? 'WINDY' : windSpeedMph >= 11 ? 'BREEZY' : 'CALM';
  return {
    homeTeam: code,
    isDome: false,
    tempF,
    windSpeedMph,
    windGustMph,
    windDirectionDeg,
    windDirectionCompass,
    crossfieldWindMph,
    windRelativeToField,
    precipChancePct,
    precipType,
    severity,
    forecastSummary: `${tempF}°F${precipType !== 'NONE' ? ` · ${precipType} (${precipChancePct}%)` : ''} · ${windSpeedMph} mph ${windDirectionCompass} (${windGustMph} gusts · ${crossfieldWindMph} mph x-wind / ${windRelativeToField})`,
  };
}

function parseArgs(argv) {
  const opts = {
    mode: 'auto',
    dryRun: false,
    offline: false,
    forceWeek: null,
  };
  for (const arg of argv) {
    if (arg.startsWith('--mode=')) {
      opts.mode = arg.slice('--mode='.length).trim();
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--offline') {
      opts.offline = true;
    } else if (arg.startsWith('--week=')) {
      const parsed = Number(arg.slice('--week='.length).trim());
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 22) {
        opts.forceWeek = parsed;
      }
    }
  }
  if (!VALID_MODES.has(opts.mode)) {
    throw new Error(`Invalid --mode="${opts.mode}". Expected one of: ${Array.from(VALID_MODES).join(', ')}`);
  }
  return opts;
}

function getEtParts(nowDate) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const map = {};
  for (const p of fmt.formatToParts(nowDate)) {
    map[p.type] = p.value;
  }
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute) || 0;
  return {
    weekday: String(map.weekday || '').toLowerCase().slice(0, 3),
    hour,
    minute,
    minuteOfDay: hour * 60 + minute,
  };
}

function inferAutoMode(nowDate) {
  const et = getEtParts(nowDate);
  if (et.weekday === 'mon' && et.minuteOfDay >= 360 && et.minuteOfDay < 480) {
    return 'post_game_sunday';
  }
  if (
    et.weekday === 'tue' &&
    ((et.minuteOfDay >= 30 && et.minuteOfDay < 120) ||
      (et.minuteOfDay >= 420 && et.minuteOfDay < 540))
  ) {
    return 'post_game_mnf_final';
  }
  if (et.weekday === 'tue' && et.minuteOfDay >= 600 && et.minuteOfDay < 720) {
    return 'upcoming_week_formulate';
  }
  if (et.weekday === 'sun' && et.minuteOfDay >= 690 && et.minuteOfDay < 1200) {
    return 'pre_kickoff_refresh';
  }
  if (
    (et.weekday === 'thu' || et.weekday === 'sat' || et.weekday === 'mon') &&
    et.minuteOfDay >= 1110 &&
    et.minuteOfDay < 1200
  ) {
    return 'pre_kickoff_refresh';
  }
  return 'daily_delta_refresh';
}

function getSeasonWeek1TuesdayMs(season) {
  const sep1 = new Date(Date.UTC(season, 8, 1, 12, 0, 0, 0));
  const sep1Day = sep1.getUTCDay();
  const daysToFirstMonday = (1 - sep1Day + 7) % 7;
  const laborDayMs = sep1.getTime() + daysToFirstMonday * MS_PER_DAY;
  const kickoffThuMs = laborDayMs + 3 * MS_PER_DAY;
  return kickoffThuMs - 2 * MS_PER_DAY;
}

export function resolveNflCalendar(nowInput = new Date(), forceWeek = null) {
  const nowDate = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const nowMs = nowDate.getTime();
  const year = nowDate.getUTCFullYear();
  const currentYearStartMs = getSeasonWeek1TuesdayMs(year);
  const season = nowMs >= currentYearStartMs ? year : year - 1;
  const week1StartMs = getSeasonWeek1TuesdayMs(season);
  const rawWeekIndex = Math.floor((nowMs - week1StartMs) / MS_PER_WEEK);
  const computedWeek = Math.max(1, Math.min(22, rawWeekIndex + 1));
  const week = forceWeek ?? computedWeek;
  const isPostseason = week >= 19;
  const seasonType = isPostseason ? 3 : 2;
  const prevWeek = week > 1 ? week - 1 : null;
  const nextWeek = week < 22 ? week + 1 : null;
  const weekStartMs = week1StartMs + (week - 1) * MS_PER_WEEK;
  const weekEndMs = weekStartMs + MS_PER_WEEK - 1000;
  const displayWeekLabel = isPostseason
    ? POSTSEASON_LABELS[week] || `Postseason Week ${week - 18}`
    : `Week ${week}`;
  return {
    season,
    seasonType,
    week,
    prevWeek,
    nextWeek,
    isPostseason,
    displayWeekLabel,
    weekStartIso: new Date(weekStartMs).toISOString(),
    weekEndIso: new Date(weekEndMs).toISOString(),
  };
}

async function fetchJsonWithTimeout(url, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json', ...headers },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}`, data: null };
    }
    const data = await res.json();
    return { ok: true, error: null, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), data: null };
  } finally {
    clearTimeout(timer);
  }
}

function parseEspnScoreboard(json, season, week, seasonType) {
  const games = [];
  for (const ev of json?.events ?? []) {
    const comp = ev?.competitions?.[0];
    if (!comp?.competitors) continue;
    const home = comp.competitors.find((c) => c.homeAway === 'home');
    const away = comp.competitors.find((c) => c.homeAway === 'away');
    const homeTeam = home?.team?.abbreviation?.toUpperCase();
    const awayTeam = away?.team?.abbreviation?.toUpperCase();
    if (!homeTeam || !awayTeam) continue;

    const odds = comp.odds?.[0];
    const vegasSpreadHome = typeof odds?.spread === 'number' ? round1(odds.spread) : null;
    const vegasTotal = typeof odds?.overUnder === 'number' ? round1(odds.overUnder) : null;
    const state = String(comp.status?.type?.state || '').toLowerCase();
    const completed = Boolean(comp.status?.type?.completed) || state === 'post';
    const status = completed ? 'FINAL' : state === 'in' ? 'IN_PROGRESS' : 'SCHEDULED';
    const awayScore = away?.score !== undefined ? Number(away.score) : null;
    const homeScore = home?.score !== undefined ? Number(home.score) : null;

    games.push({
      gameId: `${season}_${week}_${awayTeam}_${homeTeam}`,
      espnEventId: String(ev.id || `${season}_${week}_${awayTeam}_${homeTeam}`),
      season,
      seasonType,
      week,
      awayTeam,
      homeTeam,
      matchupLabel: `${awayTeam} @ ${homeTeam}`,
      kickoffIso: ev.date || new Date().toISOString(),
      venue: comp.venue?.fullName || `${homeTeam} Stadium`,
      isDome: Boolean(comp.venue?.indoor),
      vegasSpreadHome,
      vegasTotal,
      status,
      awayScore: Number.isFinite(awayScore) ? awayScore : null,
      homeScore: Number.isFinite(homeScore) ? homeScore : null,
    });
  }
  return games;
}

function parseOddsApiGames(oddsData) {
  const byTeamPair = new Map();
  if (!Array.isArray(oddsData)) return byTeamPair;
  for (const ev of oddsData) {
    const book = ev?.bookmakers?.[0];
    if (!book?.markets) continue;
    const spreadMarket = book.markets.find((m) => m.key === 'spreads');
    const totalMarket = book.markets.find((m) => m.key === 'totals');
    const homeOutcome = spreadMarket?.outcomes?.find((o) => o.name === ev.home_team);
    const overOutcome = totalMarket?.outcomes?.find((o) => o.name === 'Over');
    const key = `${ev.away_team}__${ev.home_team}`;
    byTeamPair.set(key, {
      bookmaker: book.title || book.key || 'consensus',
      vegasSpreadHome: typeof homeOutcome?.point === 'number' ? round1(homeOutcome.point) : null,
      vegasTotal: typeof overOutcome?.point === 'number' ? round1(overOutcome.point) : null,
    });
  }
  return byTeamPair;
}

function buildCompactPlayerMap(rawPlayers) {
  const map = {};
  if (!rawPlayers || typeof rawPlayers !== 'object') return map;
  const skillPositions = new Set(['QB', 'RB', 'WR', 'TE', 'K', 'DEF']);
  for (const [playerId, p] of Object.entries(rawPlayers)) {
    if (!p || typeof p !== 'object') continue;
    const pos = String(p.position || '').toUpperCase();
    if (!skillPositions.has(pos)) continue;
    if (!p.team && !p.injury_status && p.status !== 'Inactive') continue;
    map[playerId] = {
      name: p.full_name || `${p.first_name || ''} ${p.last_name || ''}`.trim() || playerId,
      team: p.team || 'FA',
      position: pos,
      status: p.status || 'Active',
      injuryStatus: p.injury_status || null,
      depthChartOrder: typeof p.depth_chart_order === 'number' ? p.depth_chart_order : null,
    };
  }
  return map;
}

function buildCompactProjectionMap(rawProjections) {
  const map = {};
  if (!rawProjections || typeof rawProjections !== 'object') return map;
  for (const [playerId, proj] of Object.entries(rawProjections)) {
    if (!proj || typeof proj !== 'object') continue;
    const ppr = typeof proj.pts_ppr === 'number' ? round2(proj.pts_ppr) : null;
    if (ppr === null || ppr < 1) continue;
    map[playerId] = ppr;
  }
  return map;
}

function computeInternalProjection(game, existingGame, nowMs) {
  const kickedOff =
    game.status !== 'SCHEDULED' ||
    (game.kickoffIso && Date.parse(game.kickoffIso) <= nowMs);
  if (existingGame && (existingGame.sealedPreGame || kickedOff)) {
    return {
      ...existingGame,
      sealedPreGame: true,
      status: game.status,
      actualAwayScore: game.awayScore ?? existingGame.actualAwayScore ?? null,
      actualHomeScore: game.homeScore ?? existingGame.actualHomeScore ?? null,
      sealHash:
        existingGame.sealHash ||
        computeSealHash([existingGame]),
    };
  }

  const baseSpread = game.vegasSpreadHome ?? -2.5;
  const baseTotal = game.vegasTotal ?? 43.5;
  const envShift = game.isDome ? 0.5 : -0.4;
  const fairSpreadHome = round1(baseSpread);
  const fairTotal = round1(baseTotal + envShift);
  const homeCoverProb = round4(normalCdf((baseSpread - fairSpreadHome) / 13.6));
  const overProb = round4(normalCdf((fairTotal - baseTotal) / 13.8));

  const record = {
    gameId: game.gameId,
    matchupLabel: game.matchupLabel,
    awayTeam: game.awayTeam,
    homeTeam: game.homeTeam,
    kickoffIso: game.kickoffIso,
    status: game.status,
    vegasSpreadHome: baseSpread,
    vegasTotal: baseTotal,
    fairSpreadHome,
    fairTotal,
    homeCoverProb,
    overProb,
    sealedPreGame: kickedOff,
    actualAwayScore: game.awayScore,
    actualHomeScore: game.homeScore,
  };
  record.sealHash = computeSealHash([record]);
  return record;
}

function computeSealHash(games) {
  const payload = games
    .map(
      (g) =>
        `${g.gameId}|${g.fairSpreadHome ?? g.v3FairSpreadHome ?? ''}|${g.fairTotal ?? g.v3FairTotal ?? ''}|${g.homeCoverProb ?? ''}|${g.overProb ?? ''}`
    )
    .sort()
    .join(';');
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

function computeDeltaLedgers({ prevSnapshot, nextGames, nextPlayers, nextProjections, nextInternals, nowIso }) {
  const injuryAndRosterDeltas = [];
  const vegasLineDeltas = [];
  const fantasyPlatformDeltas = [];
  const internalProjectionDeltas = [];

  const prevPlayers = prevSnapshot?.players || {};
  for (const [playerId, cur] of Object.entries(nextPlayers)) {
    const prev = prevPlayers[playerId];
    if (!prev) continue;
    const changes = [];
    if (prev.team !== cur.team) changes.push(`team: ${prev.team} -> ${cur.team}`);
    if (prev.injuryStatus !== cur.injuryStatus) {
      changes.push(`injury: ${prev.injuryStatus || 'Healthy'} -> ${cur.injuryStatus || 'Healthy'}`);
    }
    if (prev.status !== cur.status) changes.push(`status: ${prev.status} -> ${cur.status}`);
    if (
      prev.depthChartOrder !== cur.depthChartOrder &&
      (prev.depthChartOrder !== null || cur.depthChartOrder !== null)
    ) {
      changes.push(`depth: ${prev.depthChartOrder ?? 'N/A'} -> ${cur.depthChartOrder ?? 'N/A'}`);
    }
    if (changes.length > 0) {
      injuryAndRosterDeltas.push({
        playerId,
        playerName: cur.name,
        team: cur.team,
        position: cur.position,
        changes,
        detectedAtIso: nowIso,
      });
    }
  }

  const prevGamesById = new Map((prevSnapshot?.activeWeekGames || []).map((g) => [g.gameId, g]));
  for (const g of nextGames) {
    const prev = prevGamesById.get(g.gameId);
    if (!prev) continue;
    const spreadDelta =
      g.vegasSpreadHome !== null && prev.vegasSpreadHome !== null
        ? round1(g.vegasSpreadHome - prev.vegasSpreadHome)
        : 0;
    const totalDelta =
      g.vegasTotal !== null && prev.vegasTotal !== null
        ? round1(g.vegasTotal - prev.vegasTotal)
        : 0;
    if (
      Math.abs(spreadDelta) >= SPREAD_DELTA_THRESHOLD ||
      Math.abs(totalDelta) >= TOTAL_DELTA_THRESHOLD
    ) {
      vegasLineDeltas.push({
        gameId: g.gameId,
        matchupLabel: g.matchupLabel,
        prevSpreadHome: prev.vegasSpreadHome,
        nextSpreadHome: g.vegasSpreadHome,
        spreadDelta,
        prevTotal: prev.vegasTotal,
        nextTotal: g.vegasTotal,
        totalDelta,
        detectedAtIso: nowIso,
      });
    }
  }

  const prevProj = prevSnapshot?.sleeperProjections || {};
  for (const [playerId, curPpr] of Object.entries(nextProjections)) {
    const prevPpr = prevProj[playerId];
    if (typeof prevPpr !== 'number') continue;
    const deltaPpr = round2(curPpr - prevPpr);
    if (Math.abs(deltaPpr) >= PPR_DELTA_THRESHOLD) {
      const info = nextPlayers[playerId] || prevPlayers[playerId];
      fantasyPlatformDeltas.push({
        playerId,
        playerName: info?.name || playerId,
        team: info?.team || 'NFL',
        position: info?.position || 'FLEX',
        prevPpr,
        nextPpr: curPpr,
        deltaPpr,
        detectedAtIso: nowIso,
      });
    }
  }

  const prevInternalsById = new Map(
    (prevSnapshot?.internalProjections || []).map((p) => [p.gameId, p])
  );
  for (const cur of nextInternals) {
    const prev = prevInternalsById.get(cur.gameId);
    if (!prev) continue;
    if (cur.sealedPreGame && prev.sealedPreGame) continue;
    const fairSpreadDelta = round1(cur.fairSpreadHome - prev.fairSpreadHome);
    const fairTotalDelta = round1(cur.fairTotal - prev.fairTotal);
    if (Math.abs(fairSpreadDelta) >= 0.5 || Math.abs(fairTotalDelta) >= 0.5) {
      internalProjectionDeltas.push({
        gameId: cur.gameId,
        matchupLabel: cur.matchupLabel,
        prevFairSpreadHome: prev.fairSpreadHome,
        nextFairSpreadHome: cur.fairSpreadHome,
        fairSpreadDelta,
        prevFairTotal: prev.fairTotal,
        nextFairTotal: cur.fairTotal,
        fairTotalDelta,
        sealedPreGame: cur.sealedPreGame,
        detectedAtIso: nowIso,
      });
    }
  }

  return {
    injuryAndRosterDeltas: injuryAndRosterDeltas.slice(0, 150),
    vegasLineDeltas,
    fantasyPlatformDeltas: fantasyPlatformDeltas
      .sort((a, b) => Math.abs(b.deltaPpr) - Math.abs(a.deltaPpr))
      .slice(0, 150),
    internalProjectionDeltas,
  };
}

/**
 * Detects roster drift between a canonical starter seed map and live Sleeper player data:
 * flags WRONG_TEAM, INJURED_STARTER_UNFLAGGED, DUPLICATE_PLAYER_ACROSS_TEAMS, and MISSING_NFL_TEAM.
 */
export function detectRosterDriftAgainstSleeper(sleeperPlayersMap = {}, rosterSeed = {}) {
  const driftErrors = [];
  const byNameLower = new Map();
  for (const [playerId, info] of Object.entries(sleeperPlayersMap || {})) {
    if (!info || !info.name) continue;
    byNameLower.set(String(info.name).trim().toLowerCase(), {
      playerId,
      team: info.team ? String(info.team).toUpperCase() : null,
      status: String(info.status || 'Active'),
      injuryStatus: info.injuryStatus ? String(info.injuryStatus).toUpperCase() : null,
    });
  }

  const seenTeamByPlayer = new Map();
  for (const [teamCode, starters] of Object.entries(rosterSeed || {})) {
    const teamUpper = String(teamCode).toUpperCase();
    for (const [slot, rawNames] of Object.entries(starters || {})) {
      const list = Array.isArray(rawNames) ? rawNames : [rawNames];
      for (const rawName of list) {
        const cleanName = String(rawName || '').replace(/\([^)]*\)/g, '').trim();
        if (!cleanName) continue;
        const key = cleanName.toLowerCase();

        if (seenTeamByPlayer.has(key) && seenTeamByPlayer.get(key) !== teamUpper) {
          driftErrors.push({
            type: 'DUPLICATE_PLAYER_ACROSS_TEAMS',
            player: cleanName,
            team: teamUpper,
            slot,
            detail: `Also listed on ${seenTeamByPlayer.get(key)}`,
          });
        } else {
          seenTeamByPlayer.set(key, teamUpper);
        }

        const live = byNameLower.get(key);
        if (!live) continue;
        if (!live.team || live.team === 'FA') {
          driftErrors.push({
            type: 'MISSING_NFL_TEAM',
            player: cleanName,
            team: teamUpper,
            slot,
            detail: `Sleeper reports no active NFL team (${live.team || 'null'})`,
          });
        } else if (live.team !== teamUpper) {
          driftErrors.push({
            type: 'WRONG_TEAM',
            player: cleanName,
            team: teamUpper,
            slot,
            detail: `Listed on ${teamUpper}, live Sleeper has ${live.team}`,
          });
        }
        if (live.injuryStatus === 'IR' || live.injuryStatus === 'PUP' || live.injuryStatus === 'OUT') {
          driftErrors.push({
            type: 'INJURED_STARTER_UNFLAGGED',
            player: cleanName,
            team: teamUpper,
            slot,
            detail: `Live Sleeper injuryStatus=${live.injuryStatus}`,
          });
        }
      }
    }
  }

  return {
    passed: driftErrors.length === 0,
    driftCount: driftErrors.length,
    driftErrors,
  };
}

const CANONICAL_WEEK17_STARTER_SEED = {
  NYG: { qb1: ['Jameis Winston'], wr1: ['Malik Nabers'], wr2: ['Malachi Fields'], te1: ['Isaiah Likely'] },
  DAL: { qb1: ['Dak Prescott'], wr1: ['CeeDee Lamb'], wr2: ['George Pickens'], te1: ['Luke Schoonmaker'] },
  PIT: { qb1: ['Drew Allar'], wr1: ['DK Metcalf'], wr2: ['Michael Pittman Jr.'], te1: ['Pat Freiermuth'] },
  TEN: { qb1: ['Cam Ward'], wr1: ['Carnell Tate'], wr2: ["Wan'Dale Robinson"] },
  PHI: { qb1: ['Tanner McKee'], rb1: ['Saquon Barkley'], wr1: ['DeVonta Smith'] },
  MIA: { qb1: ['Kyle McCord'], rb1: ['Jaylen Wright'] },
  ARI: { qb1: ['Carson Beck'], rb1: ['Tyler Allgeier'], wr1: ['Marvin Harrison Jr.'], te1: ['Trey McBride'] },
  NE: { wr2: ['Romeo Doubs'], te1: ['Hunter Henry'] },
  GB: { qb1: ['Jordan Love'], wr1: ['Christian Watson'], wr2: ['Matthew Golden'], te1: ['Tucker Kraft'] },
  ATL: { rb1: ['Bijan Robinson'], wr1: ['Drake London'], wr2: ['Jahan Dotson'], te1: ['Kyle Pitts'] },
  KC: { qb1: ['Patrick Mahomes'], rb1: ['Kenneth Walker III'], wr1: ['Rashee Rice'], te1: ['Travis Kelce'] },
  DEN: { qb1: ['Bo Nix'], rb1: ['Jonah Coleman'], wr1: ['Pat Bryant'], wr2: ['Courtland Sutton'] },
  JAX: { qb1: ['Trevor Lawrence'], wr1: ['Parker Washington'], wr2: ['Jakobi Meyers'] },
  LAR: { qb1: ['Matthew Stafford'], rb1: ['Blake Corum'] },
  TB: { qb1: ['Baker Mayfield'], rb1: ['Sean Tucker'], wr1: ['Chris Godwin Jr.'] },
  LAC: { qb1: ['Justin Herbert'], wr1: ['Ladd McConkey'] },
  CLE: { qb1: ['Shedeur Sanders'], wr1: ['Jerry Jeudy'] },
};

function summarizePreviousWeekSettlement(prevWeekGames) {
  const finalGames = prevWeekGames.filter(
    (g) => g.status === 'FINAL' && g.awayScore !== null && g.homeScore !== null
  );
  let unders = 0;
  let overs = 0;
  let pushes = 0;
  let totalErrorSum = 0;
  let totalCount = 0;
  let spreadErrorSum = 0;
  let spreadCount = 0;

  for (const g of finalGames) {
    const totalPts = g.awayScore + g.homeScore;
    const homeMargin = g.homeScore - g.awayScore;
    if (g.vegasTotal !== null) {
      if (totalPts < g.vegasTotal) unders += 1;
      else if (totalPts > g.vegasTotal) overs += 1;
      else pushes += 1;
      totalErrorSum += Math.abs(totalPts - g.vegasTotal);
      totalCount += 1;
    }
    if (g.vegasSpreadHome !== null) {
      spreadErrorSum += Math.abs(homeMargin + g.vegasSpreadHome);
      spreadCount += 1;
    }
  }

  return {
    totalTrackedGames: prevWeekGames.length,
    finalGames: finalGames.length,
    pendingGames: Math.max(0, prevWeekGames.length - finalGames.length),
    allGamesFinal: prevWeekGames.length > 0 && finalGames.length === prevWeekGames.length,
    underCount: unders,
    overCount: overs,
    pushCount: pushes,
    vegasTotalMae: totalCount > 0 ? round2(totalErrorSum / totalCount) : null,
    vegasSpreadMae: spreadCount > 0 ? round2(spreadErrorSum / spreadCount) : null,
    shadowGovernanceMaxDeltaPct: Math.round(MAX_SHADOW_DELTA_RATIO * 100),
  };
}

function loadPreviousSnapshot() {
  try {
    if (!fs.existsSync(SNAPSHOT_PATH)) return null;
    const raw = fs.readFileSync(SNAPSHOT_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function syncToSupabase(snapshot, broadcastFeed = null) {
  const sbUrl = String(process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const sbKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!sbUrl || !sbKey) {
    return { attempted: false, ok: false, reason: 'missing_supabase_env' };
  }

  const headers = {
    apikey: sbKey,
    Authorization: `Bearer ${sbKey}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates',
  };

  try {
    const runRes = await fetch(`${sbUrl}/rest/v1/quant_weekly_automation_runs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        run_id: snapshot.runId,
        mode: snapshot.mode,
        season: snapshot.calendar.season,
        week: snapshot.calendar.week,
        espn_sync_ok: snapshot.feeds.espnActiveOk,
        espn_games_found: snapshot.activeWeekGames.length,
        newly_graded_count: snapshot.previousWeekSettlement.finalGames,
        formulated_weeks: [`${snapshot.calendar.season}_W${snapshot.calendar.week}`],
        rolled_over_to_week: snapshot.previousWeekSettlement.allGamesFinal
          ? snapshot.calendar.nextWeek
          : null,
        summary: snapshot.summary,
        executed_at: snapshot.generatedAtIso,
      }),
    });

    const slateRes = await fetch(`${sbUrl}/rest/v1/quant_autonomous_week_slates`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slate_key: `${snapshot.calendar.season}_W${snapshot.calendar.week}`,
        season: snapshot.calendar.season,
        season_type: snapshot.calendar.seasonType,
        week: snapshot.calendar.week,
        model_version: V3_MODEL_VERSION,
        source: snapshot.feeds.espnActiveOk ? 'ESPN_LIVE' : 'SCHEDULE_SEED',
        sealed_pregame_hash: snapshot.sealedPreGameHash,
        games_json: snapshot.internalProjections,
        scorecard_json: snapshot.previousWeekSettlement,
        generated_at: snapshot.generatedAtIso,
        last_synced_at: snapshot.generatedAtIso,
      }),
    });

    let broadcastStatus = null;
    if (broadcastFeed) {
      const bfRows = [
        {
          id: 'latest',
          feed_id: broadcastFeed.feedId,
          season: broadcastFeed.season,
          week: broadcastFeed.week,
          trigger_mode: broadcastFeed.triggerMode,
          trigger_category: broadcastFeed.triggerCategory,
          redaction_tier: 'public_pro',
          generated_at: broadcastFeed.generatedAtIso,
          payload: broadcastFeed,
          updated_at: broadcastFeed.generatedAtIso,
        },
        {
          id: `feed_${broadcastFeed.season}_w${broadcastFeed.week}_${String(broadcastFeed.triggerCategory || 'daily').toLowerCase()}`,
          feed_id: broadcastFeed.feedId,
          season: broadcastFeed.season,
          week: broadcastFeed.week,
          trigger_mode: broadcastFeed.triggerMode,
          trigger_category: broadcastFeed.triggerCategory,
          redaction_tier: 'public_pro',
          generated_at: broadcastFeed.generatedAtIso,
          payload: broadcastFeed,
          updated_at: broadcastFeed.generatedAtIso,
        },
      ];
      const bfRes = await fetch(`${sbUrl}/rest/v1/maya_sports_broadcast_feed`, {
        method: 'POST',
        headers,
        body: JSON.stringify(bfRows),
      });
      broadcastStatus = bfRes.status;
    }

    return {
      attempted: true,
      ok: runRes.ok && slateRes.ok && (broadcastStatus === null || (broadcastStatus >= 200 && broadcastStatus < 300)),
      runStatus: runRes.status,
      slateStatus: slateRes.status,
      broadcastStatus,
    };
  } catch (err) {
    return {
      attempted: true,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function pingAppCronEndpoint(mode) {
  const appUrl = String(process.env.FANTASY_QUANT_APP_URL || '').replace(/\/+$/, '');
  const cronSecret = String(process.env.CRON_SECRET || '').trim();
  if (!appUrl || !cronSecret) {
    return { attempted: false, ok: false, reason: 'missing_app_url_or_cron_secret' };
  }
  const mappedMode =
    mode === 'post_game_sunday' || mode === 'post_game_mnf_final'
      ? 'post_game'
      : mode === 'upcoming_week_formulate'
        ? 'formulate'
        : mode === 'pre_kickoff_refresh'
          ? 'pre_kickoff'
          : 'full';
  try {
    const res = await fetch(`${appUrl}/api/cron/weekly-autopilot`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cronSecret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mode: mappedMode, liveSync: true }),
    });
    return { attempted: true, ok: res.ok, status: res.status };
  } catch (err) {
    return {
      attempted: true,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const nowDate = new Date();
  const nowIso = nowDate.toISOString();
  const nowMs = nowDate.getTime();
  const effectiveMode = opts.mode === 'auto' ? inferAutoMode(nowDate) : opts.mode;
  const calendar = resolveNflCalendar(nowDate, opts.forceWeek);
  const prevSnapshot = loadPreviousSnapshot();

  const feeds = {
    offline: opts.offline,
    espnPrevOk: false,
    espnActiveOk: false,
    oddsApiOk: false,
    sleeperPlayersOk: false,
    sleeperProjectionsOk: false,
    weatherOk: false,
    errors: [],
  };

  let prevWeekGames = prevSnapshot?.previousWeekGames || [];
  let activeWeekGames = prevSnapshot?.activeWeekGames || [];
  let players = prevSnapshot?.players || {};
  let sleeperProjections = prevSnapshot?.sleeperProjections || {};

  if (!opts.offline) {
    // 1. ESPN Previous Week Scoreboard (settlement / grading)
    if (calendar.prevWeek) {
      const prevSeasonType = calendar.prevWeek >= 19 ? 3 : 2;
      const prevEspnWeek = prevSeasonType === 3 ? calendar.prevWeek - 18 : calendar.prevWeek;
      const prevRes = await fetchJsonWithTimeout(
        `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=${prevSeasonType}&week=${prevEspnWeek}&dates=${calendar.season}`
      );
      if (prevRes.ok) {
        feeds.espnPrevOk = true;
        prevWeekGames = parseEspnScoreboard(
          prevRes.data,
          calendar.season,
          calendar.prevWeek,
          prevSeasonType
        );
      } else {
        feeds.errors.push(`espn_prev:${prevRes.error}`);
      }
    }

    // 2. ESPN Active / Upcoming Week Scoreboard
    const activeEspnWeek = calendar.seasonType === 3 ? calendar.week - 18 : calendar.week;
    const activeRes = await fetchJsonWithTimeout(
      `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=${calendar.seasonType}&week=${activeEspnWeek}&dates=${calendar.season}`
    );
    if (activeRes.ok) {
      feeds.espnActiveOk = true;
      activeWeekGames = parseEspnScoreboard(
        activeRes.data,
        calendar.season,
        calendar.week,
        calendar.seasonType
      );
    } else {
      feeds.errors.push(`espn_active:${activeRes.error}`);
    }

    // 3. Optional The Odds API consensus lines (when ODDS_API_KEY is configured)
    const oddsKey = String(process.env.ODDS_API_KEY || '').trim();
    if (oddsKey) {
      const oddsRes = await fetchJsonWithTimeout(
        `https://api.the-odds-api.com/v4/sports/americanfootball_nfl/odds?regions=us&markets=spreads,totals&oddsFormat=american&apiKey=${encodeURIComponent(oddsKey)}`
      );
      if (oddsRes.ok) {
        feeds.oddsApiOk = true;
        const oddsMap = parseOddsApiGames(oddsRes.data);
        if (oddsMap.size > 0) {
          activeWeekGames = activeWeekGames.map((g) => {
            for (const [pairKey, val] of oddsMap.entries()) {
              if (pairKey.includes(g.homeTeam) && pairKey.includes(g.awayTeam)) {
                return {
                  ...g,
                  vegasSpreadHome: val.vegasSpreadHome ?? g.vegasSpreadHome,
                  vegasTotal: val.vegasTotal ?? g.vegasTotal,
                };
              }
            }
            return g;
          });
        }
      } else {
        feeds.errors.push(`odds_api:${oddsRes.error}`);
      }
    }

    // 4. Sleeper NFL Players (injury & roster deltas)
    const playersRes = await fetchJsonWithTimeout('https://api.sleeper.app/v1/players/nfl');
    if (playersRes.ok) {
      feeds.sleeperPlayersOk = true;
      players = buildCompactPlayerMap(playersRes.data);
    } else {
      feeds.errors.push(`sleeper_players:${playersRes.error}`);
    }

    // 5. Sleeper Weekly Projections (fantasy platform consensus PPR deltas)
    const sleeperType = calendar.seasonType === 3 ? 'post' : 'regular';
    const projRes = await fetchJsonWithTimeout(
      `https://api.sleeper.app/projections/nfl/${calendar.season}/${calendar.week}?season_type=${sleeperType}`
    );
    if (projRes.ok) {
      feeds.sleeperProjectionsOk = true;
      sleeperProjections = buildCompactProjectionMap(projRes.data);
    } else {
      feeds.errors.push(`sleeper_projections:${projRes.error}`);
    }

    // 6. Live Open-Meteo Kickoff-Hour Stadium Weather & Wind Vectors (all outdoor games)
    if (activeWeekGames.length > 0) {
      const updated = [];
      let weatherHits = 0;
      for (const g of activeWeekGames) {
        const w = await fetchOpenMeteoKickoffWeather(g.homeTeam, g.kickoffIso);
        if (w) {
          weatherHits += 1;
          updated.push({ ...g, weather: w });
        } else {
          updated.push(g);
        }
      }
      activeWeekGames = updated;
      feeds.weatherOk = weatherHits > 0;
    }
  }

  const prevInternalsById = new Map(
    (prevSnapshot?.internalProjections || []).map((p) => [p.gameId, p])
  );
  const internalProjections = activeWeekGames.map((g) =>
    computeInternalProjection(g, prevInternalsById.get(g.gameId) || null, nowMs)
  );
  const sealedPreGameHash = computeSealHash(internalProjections);

  const deltas = computeDeltaLedgers({
    prevSnapshot,
    nextGames: activeWeekGames,
    nextPlayers: players,
    nextProjections: sleeperProjections,
    nextInternals: internalProjections,
    nowIso,
  });

  const previousWeekSettlement = summarizePreviousWeekSettlement(prevWeekGames);
  const rosterIntegrity = detectRosterDriftAgainstSleeper(
    players,
    CANONICAL_WEEK17_STARTER_SEED
  );

  const runId = `gha-weekly-${effectiveMode}-${nowDate.getTime()}`;
  const summary = `mode=${effectiveMode} | ${calendar.season} ${calendar.displayWeekLabel} | prevFinal=${previousWeekSettlement.finalGames}/${previousWeekSettlement.totalTrackedGames} | activeGames=${activeWeekGames.length} | deltas(inj=${deltas.injuryAndRosterDeltas.length}, vegas=${deltas.vegasLineDeltas.length}, sleeper=${deltas.fantasyPlatformDeltas.length}, internal=${deltas.internalProjectionDeltas.length}) | rosterDrift=${rosterIntegrity.driftCount} | seal=${sealedPreGameHash}`;

  const snapshot = {
    schemaVersion: 1,
    runId,
    mode: effectiveMode,
    requestedMode: opts.mode,
    generatedAtIso: nowIso,
    modelVersion: V3_MODEL_VERSION,
    calendar,
    feeds,
    sealedPreGameHash,
    previousWeekSettlement,
    rosterIntegrity,
    deltaCounts: {
      injuryAndRoster: deltas.injuryAndRosterDeltas.length,
      vegasLines: deltas.vegasLineDeltas.length,
      fantasyPlatforms: deltas.fantasyPlatformDeltas.length,
      internalProjections: deltas.internalProjectionDeltas.length,
    },
    deltas,
    previousWeekGames: prevWeekGames,
    activeWeekGames,
    internalProjections,
    // Keep compact player/projection maps for next-run delta diffs
    players,
    sleeperProjections,
    summary,
  };

  const broadcastFeed = buildScheduledMayaBroadcastFeed(snapshot, {
    triggerMode: effectiveMode,
    nowIso,
  });

  let wroteSnapshot = false;
  let writtenBroadcastPaths = [];
  if (!opts.dryRun) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
    wroteSnapshot = true;
    writtenBroadcastPaths = writeScheduledMayaBroadcastFeedFiles(
      broadcastFeed,
      path.resolve(APP_ROOT, '..')
    );
  }

  let supabaseSync = { attempted: false, ok: false, reason: 'skipped' };
  let appCronPing = { attempted: false, ok: false, reason: 'skipped' };
  if (!opts.dryRun && !opts.offline) {
    supabaseSync = await syncToSupabase(snapshot, broadcastFeed);
    appCronPing = await pingAppCronEndpoint(effectiveMode);
  }

  const broadcastFeedSummary = {
    feedId: broadcastFeed.feedId,
    redactionTier: broadcastFeed.redactionTier,
    triggerCategory: broadcastFeed.triggerCategory,
    productionsCount: broadcastFeed.scheduledProductions.length,
    avatarsUpdatedCount: broadcastFeed.avatarKnowledgePack.length,
    alertsCount: broadcastFeed.breakingInjuryAlerts.length,
    writtenPaths: writtenBroadcastPaths,
  };

  const output = {
    ok: true,
    runId,
    mode: effectiveMode,
    requestedMode: opts.mode,
    dryRun: opts.dryRun,
    offline: opts.offline,
    wroteSnapshot,
    snapshotPath: SNAPSHOT_PATH,
    calendar,
    feeds,
    sealedPreGameHash,
    previousWeekSettlement,
    rosterIntegrity,
    deltaCounts: snapshot.deltaCounts,
    broadcastFeedSummary,
    supabaseSync,
    appCronPing,
    summary,
  };
  console.log(JSON.stringify(output, null, 2));
}

const isDirectExec =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExec) {
  main().catch((err) => {
    console.error('[run-weekly-nfl-autopilot] ERROR:', err);
    process.exit(1);
  });
}
