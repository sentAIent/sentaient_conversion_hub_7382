#!/usr/bin/env node
/**
 * Renders the FantasyQuant Championship Week 17 Multi-Avatar Studio Demo Video.
 *
 * Output:
 *   fantasy-quant/public/downloads/fantasyquant-week17-championship-demo.mp4
 *
 * 100% local / sandbox-safe (no Chrome/Puppeteer, no network APIs):
 *   - Loads live verified Week 17 data directly from FantasyQuant TypeScript engines
 *   - Synthesizes 4 distinct broadcast analyst voices via macOS `say`
 *   - Masters every turn at 48kHz / -14 LUFS via `ffmpeg-static` + subtle chapter chimes
 *   - Extracts exact 24fps RMS speech energy envelope for real audio-synced avatar animation
 *   - Renders 6 crisp vector-sharp 1404x744 data wall PNG plates via `sharp` SVG rasterizer
 *   - Pipes 1920x1080 24fps composited frames from `render_week17_frames.py` into H.264/AAC MP4
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const FQ_ROOT = path.join(REPO_ROOT, 'fantasy-quant');
const SCRATCH_DIR = path.resolve(
  process.env.FQ_DEMO_SCRATCH_DIR ||
    '/Users/ute/.gemini/antigravity/brain/79aad91a-08e7-4088-ad79-d1dd7582b109/scratch/week17-demo'
);
const OUT_MP4 = path.join(FQ_ROOT, 'public/downloads/fantasyquant-week17-championship-demo.mp4');
const OUT_CHAPTERS_JSON = path.join(FQ_ROOT, 'public/downloads/fantasyquant-week17-championship-chapters.json');
const OUT_STANDALONE_HTML = path.join(FQ_ROOT, 'public/downloads/fantasyquant-week17-interactive.html');
const FFMPEG = require(path.join(REPO_ROOT, 'autopilot/publisher/node_modules/ffmpeg-static'));
const FFPROBE = require(path.join(REPO_ROOT, 'autopilot/publisher/node_modules/ffprobe-static')).path;
const sharp = require(path.join(REPO_ROOT, 'node_modules/sharp'));
const ts = require(path.join(FQ_ROOT, 'node_modules/typescript'));

const WEB_ONLY = process.argv.includes('--web-only');

const FPS = 24;
const SAMPLE_RATE = 48000;
const CH_CHIME_SEC = 0.28;
const TURN_PAUSE_SEC = 0.20;
const INTRO_DISCLAIMER_SEC = 5.5;
const OUTRO_PAD_SEC = 0.75;

const FICTIONAL_CAST_DISCLOSURE = {
  title: 'FICTIONAL CHARACTERS DISCLOSURE',
  lines: [
    'ALL CHARACTERS AND ANALYST PERSONAS IN THIS BROADCAST — EVEN THOSE WHO LOOK LIKE 7-RING HALL OF FAME QUARTERBACKS — ARE ENTIRELY FICTIONAL AND PURELY IMAGINARY.',
    'NO CHARACTER, LIKENESS, VOICE, OR PERSONALITY IS EVER TAKEN FROM REAL LIFE. ALL ANALYST VOICES ARE IMPERSONATED... POORLY.',
    'THE FOLLOWING PROGRAM CONTAINS UNHINGED FOOTBALL SLANG AND SHARP QUANT TAKES, AND DUE TO ITS CONTENT IT SHOULD NOT BE MISTAKEN FOR REAL-LIFE BIOGRAPHY BY ANYONE.',
  ],
  shortBanner:
    'ALL CHARACTERS & VOICES ARE ENTIRELY FICTIONAL AND PURELY IMAGINARY — NEVER TAKEN FROM REAL LIFE. ALL VOICES ARE IMPERSONATED... POORLY.',
};

fs.mkdirSync(SCRATCH_DIR, { recursive: true });
fs.mkdirSync(path.join(SCRATCH_DIR, 'audio'), { recursive: true });
fs.mkdirSync(path.join(SCRATCH_DIR, 'plates'), { recursive: true });
fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

// ---------------------------------------------------------------------------
// 1. Dynamic TS loader (mirrors produce-scheduled-maya-broadcasts.mjs)
// ---------------------------------------------------------------------------
const tsCache = new Map();
function loadTs(relPath) {
  const abs = path.isAbsolute(relPath) ? relPath : path.join(REPO_ROOT, relPath);
  if (tsCache.has(abs)) return tsCache.get(abs);
  const src = fs.readFileSync(abs, 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  tsCache.set(abs, mod.exports);
  const req = (spec) => {
    if (spec.startsWith('.') || spec.startsWith('@/')) {
      const base = spec.startsWith('@/')
        ? path.join(FQ_ROOT, 'src', spec.slice(2))
        : path.resolve(path.dirname(abs), spec);
      for (const cand of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
          return loadTs(cand);
        }
      }
    }
    return require(spec);
  };
  new Function('require', 'module', 'exports', outputText)(req, mod, mod.exports);
  tsCache.set(abs, mod.exports);
  return mod.exports;
}

// ---------------------------------------------------------------------------
// 2. Helpers: XML escaping, formatting, duration probe
// ---------------------------------------------------------------------------
function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtSpread(homeSpread) {
  if (homeSpread === 0) return 'PK';
  return homeSpread > 0 ? `+${homeSpread}` : `${homeSpread}`;
}

function fmtSpreadMatchup(away, home, homeSpread) {
  if (homeSpread === 0) return `${home} PK`;
  return homeSpread < 0 ? `${home} ${homeSpread}` : `${away} -${homeSpread}`;
}

function probeDuration(filePath) {
  const out = execFileSync(FFPROBE, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath,
  ], { encoding: 'utf8' }).trim();
  const parsed = Number.parseFloat(out);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

// ---------------------------------------------------------------------------
// 3. Extract Verified Week 17 Data from Live FantasyQuant Engines
// ---------------------------------------------------------------------------
console.log('[FQ-Demo] Loading verified Week 17 quant engines...');
const autoEngine = loadTs('fantasy-quant/src/lib/quant/autonomousWeeklyEngine.ts');
const effEngine = loadTs('fantasy-quant/src/lib/quant/effectiveMatchupEngine.ts');
const analyzerMod = loadTs('fantasy-quant/src/lib/maya/onDemandTargetAnalyzer.ts');
const faMod = loadTs('fantasy-quant/src/lib/quant/footballAnalyticsEngine.ts');

const slate = autoEngine.buildVerifiedWeek17LiveSlate();
const qbsRaw = autoEngine.buildVerifiedWeek17QbProjections();
const skillsRaw = effEngine.buildVerifiedWeek17SkillProjections(slate);
const targetDir = analyzerMod.buildOnDemandTargetDirectory();
const faPayload = faMod.getFootballAnalyticsPayload();

const gamesById = new Map(slate.games.map((g) => [g.gameId, g]));

// Injury-audited exclusions (season-ending IR / OUT players)
const OUT_FOR_SEASON_TE = new Set(['Luke Schoonmaker', 'Jake Ferguson']);
const CAUTION_FLAGS = new Map([
  ['CeeDee Lamb', 'Q · DNP Wed (Concussion)'],
  ['Chase Brown', 'Committee Risk (Perine)'],
]);

function rankedByPos(pos, count, excludeSet = new Set()) {
  const items = targetDir.players
    .filter((p) => p.position === pos && !excludeSet.has(p.playerName))
    .map((p) => {
      const game = gamesById.get(p.gameId);
      const qbMatch = pos === 'QB' ? qbsRaw.find((q) => q.playerName === p.playerName) : null;
      const rbMatch = pos === 'RB' ? skillsRaw.rbs.find((r) => r.playerName === p.playerName) : null;
      const wrMatch = pos === 'WR' ? skillsRaw.wrs.find((w) => w.playerName === p.playerName) : null;
      const skillMatch = rbMatch || wrMatch;
      return {
        name: p.playerName,
        team: p.team,
        opp: p.opponent,
        pos,
        gameId: p.gameId,
        proj: Number((qbMatch?.pts4ptPassTd ?? skillMatch?.ppr ?? p.headlinePpr ?? 0).toFixed(1)),
        floor: qbMatch?.floorP10 ?? skillMatch?.floorP10 ?? null,
        ceiling: qbMatch?.ceilingP90 ?? skillMatch?.ceilingP90 ?? null,
        passYds: qbMatch?.passYds ?? null,
        passTds: qbMatch?.passTds ?? null,
        rushYds: qbMatch?.rushYds ?? null,
        statLine: skillMatch?.statLine ?? null,
        defShift: skillMatch ? `#${skillMatch.seasonOppRank} → #${skillMatch.effectiveOppRank}` : null,
        weatherShort: game?.weather?.isDome
          ? '72°F Dome'
          : game?.weather
          ? `${game.weather.tempF}°F · ${game.weather.windSpeedMph} mph ${game.weather.windDirectionCompass}`
          : '',
        flag: CAUTION_FLAGS.get(p.playerName) ?? null,
      };
    })
    .sort((a, b) => b.proj - a.proj);
  return items.slice(0, count);
}

const topQbs = rankedByPos('QB', 6);
const topRbs = rankedByPos('RB', 6);
const blakeCorum = skillsRaw.rbs.find((r) => r.playerName === 'Blake Corum');
const topWrs = rankedByPos('WR', 7);
const topTes = rankedByPos('TE', 6, OUT_FOR_SEASON_TE);

// Verified active Week 17 games split cleanly 8 + 8 across Chapters 4 and 5
const gamesSlateA = slate.games.slice(0, 8);
const gamesSlateB = slate.games.slice(8, 16);

// Notable Week 17 Player Props grounded directly in FQ's verified projections
const propCard = [
  {
    player: 'Joe Burrow',
    team: 'CIN vs BAL',
    market: 'Pass Yards',
    side: 'OVER 268.5',
    fairProj: '293 yds',
    edgeLabel: '+24.5 yd edge',
    catalyst: 'BAL secondary OUT (Hamilton, Humphrey, Awuzie); #14→#28 pass D',
    tone: '#10b981',
  },
  {
    player: 'Dak Prescott',
    team: 'DAL vs NYG',
    market: 'Pass Yards',
    side: 'OVER 264.5',
    fairProj: '284 yds',
    edgeLabel: '+19.5 yd edge',
    catalyst: 'AT&T Dome · 53.5 O/U (v3 55.0) vs NYG #29 pass D',
    tone: '#10b981',
  },
  {
    player: 'Bijan Robinson',
    team: 'ATL vs NO',
    market: 'Rush Yards',
    side: 'OVER 82.5',
    fairProj: '95 yds',
    edgeLabel: '+12.5 yd edge',
    catalyst: 'Closed Dome · #31 NO run D · 0.72 proj rush TD',
    tone: '#06b6d4',
  },
  {
    player: 'Blake Corum',
    team: 'LAR @ TB',
    market: 'Rush Yards',
    side: 'OVER 74.5',
    fairProj: '91 yds',
    edgeLabel: '+16.5 yd edge',
    catalyst: 'TB run D #5→#23 (Vea, Trotter, Winfield Jr. on IR)',
    tone: '#f97316',
  },
  {
    player: 'Pat Bryant',
    team: 'DEN @ NE',
    market: 'Rec Yards',
    side: 'OVER 68.5',
    fairProj: '84 yds',
    edgeLabel: '+15.5 yd edge',
    catalyst: '8.8 proj targets · NE pass D #24→#28 · 3 LBs DNP',
    tone: '#a855f7',
  },
  {
    player: 'Brevyn Spann-Ford',
    team: 'DAL vs NYG',
    market: 'Rec Yards',
    side: 'OVER 42.5',
    fairProj: '56 yds',
    edgeLabel: '+13.5 yd edge',
    catalyst: '90% TE snap share (W16 6/93/1) · Ferg & Schoon out',
    tone: '#eab308',
  },
];

// Check key weather games
const phiSf = gamesById.get('2026_17_PHI_SF');
const minNyj = gamesById.get('2026_17_MIN_NYJ');
const bufMia = gamesById.get('2026_17_BUF_MIA');
const detChi = gamesById.get('2026_17_DET_CHI');

// ---------------------------------------------------------------------------
// 4. Cast of 4 Maya Sports Network Avatars
// ---------------------------------------------------------------------------
const AVATARS = [
  {
    id: 'maya_vance',
    name: 'Maya Vance',
    shortName: 'Maya',
    badge: 'CHIEF QUANT',
    credentials: 'PhD Stochastic Modeling · 7-Box Audit Host',
    accent: '#06b6d4',
    portrait: path.join(FQ_ROOT, 'public/avatars/maya/maya-vance.png'),
    webPortrait: '/avatars/maya/maya-vance.png',
    voice: 'Despina',
    rate: 186,
    filter: 'aresample=48000,highpass=f=75,equalizer=f=220:t=q:w=1.2:g=1.2,equalizer=f=3800:t=q:w=1.3:g=1.2,loudnorm=I=-14:TP=-1.5:LRA=10',
  },
  {
    id: 'darius_knox',
    name: 'Darius "Tank" Knox',
    shortName: 'Tank',
    badge: 'EX-ALL-PRO LB',
    credentials: '12-Yr NFL LB · Trench & Hot-Hand Film Room',
    accent: '#f97316',
    portrait: path.join(FQ_ROOT, 'public/avatars/maya/darius-knox.png'),
    webPortrait: '/avatars/maya/darius-knox.png',
    voice: 'Fenrir',
    rate: 180,
    filter: 'aresample=48000,highpass=f=75,equalizer=f=220:t=q:w=1.2:g=1.2,equalizer=f=3800:t=q:w=1.3:g=1.2,loudnorm=I=-14:TP=-1.5:LRA=10',
  },
  {
    id: 'troy_calloway',
    name: 'Troy Calloway',
    shortName: 'Troy (HOF)',
    badge: '7-RING HOF QB',
    credentials: '7x Fictional Rings · Strictly Imaginary QB Booth',
    accent: '#fb923c',
    portrait: path.join(FQ_ROOT, 'public/avatars/maya/troy-calloway.png'),
    webPortrait: '/avatars/maya/troy-calloway.png',
    voice: 'Orus',
    rate: 184,
    filter: 'aresample=48000,highpass=f=75,equalizer=f=220:t=q:w=1.2:g=1.2,equalizer=f=3800:t=q:w=1.3:g=1.2,loudnorm=I=-14:TP=-1.5:LRA=10',
  },
  {
    id: 'camille_hart',
    name: 'Camille Hart',
    shortName: 'Camille',
    badge: 'WEATHER & INJURY',
    credentials: 'Stadium Aerodynamics & Pre-Kickoff Wire',
    accent: '#a855f7',
    portrait: path.join(FQ_ROOT, 'public/avatars/maya/camille-hart.png'),
    webPortrait: '/avatars/maya/camille-hart.png',
    voice: 'Laomedeia',
    rate: 186,
    filter: 'aresample=48000,highpass=f=75,equalizer=f=220:t=q:w=1.2:g=1.2,equalizer=f=3800:t=q:w=1.3:g=1.2,loudnorm=I=-14:TP=-1.5:LRA=10',
  },
  {
    id: 'viktor_kaine',
    name: 'Viktor Kaine',
    shortName: 'Viktor',
    badge: 'SHARP PROPS DESK',
    credentials: 'True-Line Fair Odds & Player Prop EV',
    accent: '#10b981',
    portrait: path.join(FQ_ROOT, 'public/avatars/maya/viktor-kaine.png'),
    webPortrait: '/avatars/maya/viktor-kaine.png',
    voice: 'Charon',
    rate: 192,
    filter: 'aresample=48000,highpass=f=75,equalizer=f=220:t=q:w=1.2:g=1.2,equalizer=f=3800:t=q:w=1.3:g=1.2,loudnorm=I=-14:TP=-1.5:LRA=10',
  },
];
const avatarMap = new Map(AVATARS.map((a) => [a.id, a]));

// ---------------------------------------------------------------------------
// 5. Chapters & Tight Broadcast Script (14 conversational turns)
// ---------------------------------------------------------------------------
const CHAPTERS = [
  { id: 0, pill: 'ANALYTICS', title: 'Championship Week 17 · Key Data & Analytics' },
  { id: 1, pill: 'QB & RB', title: 'Top Projected Fantasy QBs & RBs (Week 17)' },
  { id: 2, pill: 'WR & TE', title: 'Top Projected Fantasy WRs & TEs (Injury-Audited)' },
  { id: 3, pill: 'GAMES 1–8', title: 'All Week 17 Games Outlook · Slate 1–8 (TNF – Early)' },
  { id: 4, pill: 'GAMES 9–16', title: 'All Week 17 Games Outlook · Slate 9–16 (Early – MNF)' },
  { id: 5, pill: 'PROPS', title: 'Notable Week 17 Player Prop Bets & Verdict' },
];

const TURNS = [
  // Ch 1: Key Analytics
  {
    chapterIdx: 0,
    speakerId: 'maya_vance',
    text: `Welcome to the FantasyQuant Championship Week 17 Desk. Before you lock a single lineup or bet, throw out season-long rankings and focus on three edges: our seven-box injury audit gate, effective defense rank shifts, and live stadium wind vectors.`,
  },
  {
    chapterIdx: 0,
    speakerId: 'camille_hart',
    text: `Three outdoor games demand immediate attention on the weather wire. Philly at San Francisco is a Pacific storm with 75 percent rain and 16 mile per hour SSE winds gusting to 21. Minnesota at the Jets brings 15 mile per hour gusts to 22, and Detroit at Chicago hits 29 degrees with a 10.4 mile per hour crosswind.`,
  },
  {
    chapterIdx: 0,
    speakerId: 'darius_knox',
    text: `And stack trench injuries right on top of that weather. Tampa Bay loses Vita Vea, Josiah Trotter, and Antoine Winfield Junior — dropping their effective run defense from number 5 to 23. Meanwhile, Baltimore's secondary absences slide their pass defense from 14 to 28, and Samaje Perine's 166-yard eruption triggers our hot-hand guardrail on Chase Brown.`,
  },

  // Ch 2: QBs & RBs
  {
    chapterIdx: 1,
    speakerId: 'maya_vance',
    text: `Let's hit our top Week 17 quarterbacks in four-point passing formats. Josh Allen leads the slate at 24.1 points against Miami with 41 rushing yards projected. Jayden Daniels sits second at 21.4, Joe Burrow third at 21.3 with 293 passing yards, Dak Prescott fourth at 19.9 indoors, and Patrick Mahomes and Trevor Lawrence tie at 19.0.`,
  },
  {
    chapterIdx: 1,
    speakerId: 'darius_knox',
    text: `At running back, Bijan Robinson tops the board at 20.9 PPR inside the Atlanta dome facing New Orleans' 31st-ranked run defense. Christian McCaffrey and Javonte Williams share 19.8, Kenneth Walker and James Cook hit 19.6, and D'Andre Swift checks in at 19.0. Plus keep an eye on Blake Corum at 16.2 surging into Tampa Bay's decimated front.`,
  },

  // Ch 3: WRs & TEs
  {
    chapterIdx: 2,
    speakerId: 'maya_vance',
    text: `Wide receiver is where our injury audit separates winners from traps. Pat Bryant leads at 18.7 PPR against New England's degraded pass defense, followed by Parker Washington at 17.6, Ja'Marr Chase at 17.3, Malik Nabers at 16.2, Khalil Shakir at 15.9, and Rashee Rice at 15.4 with 17.2 upside if Xavier Worthy sits. Flag CeeDee Lamb at 17.1 as questionable in concussion protocol.`,
  },
  {
    chapterIdx: 2,
    speakerId: 'viktor_kaine',
    text: `At tight end, we stripped out Jake Ferguson and Luke Schoonmaker because both are out for the season. That promotes Brevyn Spann-Ford straight to TE1 at 11.8 PPR on a 90 percent snap share inside AT&T Stadium. Behind him: Brenton Strange at 11.4, Mike Gesicki at 11.3, Dalton Kincaid at 11.0, and Cole Kmet and Isaiah Likely tied at 10.5.`,
  },

  // Ch 4: Games 1-8
  {
    chapterIdx: 3,
    speakerId: 'viktor_kaine',
    text: `Now every single Week 17 matchup, starting with the first eight games. Thursday opens with Baltimore at Cincinnati, Bengals minus 8.5 and a 51.5 total — both pass inside threshold. Saturday brings Washington at Jacksonville, Jags minus 7, and Kansas City at the Chargers in SoFi Dome with Chiefs fair at minus 8.1.`,
  },
  {
    chapterIdx: 3,
    speakerId: 'camille_hart',
    text: `Sunday early kicks off with Saints at Falcons in the dome, Seattle at Carolina with a 9.4 mile per hour crosswind, and Indy at Cleveland in crisp 31-degree air. Our lone active edge in this block is Giants at Cowboys OVER 53.5 at plus 1.95 percent EV, projecting a 55-point dome shootout. Buffalo at Miami rounds out the eight with Bills minus 14.5 in an 18-gust ESE breeze.`,
  },

  // Ch 5: Games 9-16
  {
    chapterIdx: 4,
    speakerId: 'camille_hart',
    text: `Back half of the slate — and this is where the weather edges print. Minnesota at the Jets triggers an active UNDER 37.5 at plus 3.95 percent EV in 15 mile per hour MetLife winds. Rams at Bucs stays tight at LAR minus 3.5, Steelers face Titans in Nashville, and Raiders visit Cardinals indoors.`,
  },
  {
    chapterIdx: 4,
    speakerId: 'viktor_kaine',
    text: `Two more high-conviction Unders lock in late Sunday. Detroit at Chicago goes UNDER 51.5 at plus 2.24 percent in 29-degree crosswinds. Our biggest edge of the entire week is Philly at San Francisco UNDER 44.5 at plus 8.47 percent EV with a fair total of 40.7 in heavy rain. Sunday night sends Denver to New England, and Monday closes with Houston at cold Lambeau Field.`,
  },

  // Ch 6: Player Props & Verdict
  {
    chapterIdx: 5,
    speakerId: 'viktor_kaine',
    text: `Six notable player props stand out from our verified projections. Back Joe Burrow OVER 268.5 pass yards with a 293-yard fair line, Dak Prescott OVER 264.5 indoors at 284, and Bijan Robinson OVER 82.5 rush yards projected at 95. Add Blake Corum OVER 74.5 rushing, Pat Bryant OVER 68.5 receiving, and Brevyn Spann-Ford OVER 42.5 receiving.`,
  },
  {
    chapterIdx: 5,
    speakerId: 'darius_knox',
    text: `On top of those six overs, remember the Levi's Stadium storm rule: lean away from deep passing overs in Philly at San Francisco and respect the rushing volume bump. Check those T-minus 90 minute inactives before kickoff.`,
  },
  {
    chapterIdx: 5,
    speakerId: 'maya_vance',
    text: `All 16 games, injury gates, wind vectors, and prop cards are live right now inside FantasyQuant and Maya Sports Network. Trust the process, manage your variance, and go win Championship Week 17.`,
  },
];

// ---------------------------------------------------------------------------
// 6. Real Human Neural Audio Mastering & 24fps RMS Energy Envelope
//    (ZERO macOS `say` / robotic TTS fallback — strictly requires neural_manifest.json)
// ---------------------------------------------------------------------------
const NEURAL_MANIFEST_PATH = path.join(SCRATCH_DIR, 'neural_audio', 'neural_manifest.json');
if (!fs.existsSync(NEURAL_MANIFEST_PATH)) {
  throw new Error(
    `Missing neural voice tracks at ${NEURAL_MANIFEST_PATH}. Run: node fantasy-quant/scripts/synth-week17-neural-voices.mjs`
  );
}
const neuralManifest = JSON.parse(fs.readFileSync(NEURAL_MANIFEST_PATH, 'utf8'));
if (!Array.isArray(neuralManifest.turns) || neuralManifest.turns.length === 0) {
  throw new Error('neural_manifest.json contains zero synthesized turns.');
}
for (const nt of neuralManifest.turns) {
  if (!/^(gemini_tts:|openai_tts:)/.test(String(nt.provider || ''))) {
    throw new Error(`Turn ${nt.turnIdx} used non-neural provider "${nt.provider}" — refusing to render!`);
  }
  if (!nt.audioPath || !fs.existsSync(nt.audioPath)) {
    throw new Error(`Missing neural audio file for turn ${nt.turnIdx}: ${nt.audioPath}`);
  }
}

function masterNeuralTurnAudio(neuralTurn, idx) {
  const av = avatarMap.get(neuralTurn.speakerId);
  const wavPath = path.join(SCRATCH_DIR, 'audio', `neural_master_${idx}.wav`);
  execFileSync(FFMPEG, [
    '-y',
    '-i', neuralTurn.audioPath,
    '-af', av.filter,
    '-ar', String(SAMPLE_RATE),
    '-ac', '1',
    '-c:a', 'pcm_s16le',
    wavPath,
  ], { stdio: 'ignore' });
  const durationSec = probeDuration(wavPath);
  return { wavPath, durationSec };
}

function makeSilenceWav(outPath, sec) {
  execFileSync(FFMPEG, [
    '-y',
    '-f', 'lavfi',
    '-i', `anullsrc=r=${SAMPLE_RATE}:cl=mono`,
    '-t', sec.toFixed(3),
    '-c:a', 'pcm_s16le',
    outPath,
  ], { stdio: 'ignore' });
}

function makeChapterChimeWav(outPath, sec = CH_CHIME_SEC) {
  // Pleasant warm dual-tone broadcast bumper (C5 + G5 soft chime with fade)
  execFileSync(FFMPEG, [
    '-y',
    '-f', 'lavfi',
    '-i', `sine=frequency=523.25:sample_rate=${SAMPLE_RATE}:duration=${sec.toFixed(3)}`,
    '-f', 'lavfi',
    '-i', `sine=frequency=783.99:sample_rate=${SAMPLE_RATE}:duration=${sec.toFixed(3)}`,
    '-filter_complex',
    `[0:a]volume=0.055[a0];[1:a]volume=0.04[a1];[a0][a1]amix=inputs=2:duration=first,afade=t=in:st=0:d=0.02,afade=t=out:st=0.07:d=${(sec - 0.07).toFixed(3)}`,
    '-ar', String(SAMPLE_RATE),
    '-ac', '1',
    '-c:a', 'pcm_s16le',
    outPath,
  ], { stdio: 'ignore' });
}

console.log(`[FQ-Demo] Mastering ${neuralManifest.turns.length} human neural voiceover turns...`);
const introSil = path.join(SCRATCH_DIR, 'audio', 'sil_intro.wav');
const pauseSil = path.join(SCRATCH_DIR, 'audio', 'sil_pause.wav');
const outroSil = path.join(SCRATCH_DIR, 'audio', 'sil_outro.wav');
const chimeWav = path.join(SCRATCH_DIR, 'audio', 'ch_chime.wav');
makeSilenceWav(introSil, INTRO_DISCLAIMER_SEC);
makeSilenceWav(pauseSil, TURN_PAUSE_SEC);
makeSilenceWav(outroSil, OUTRO_PAD_SEC);
makeChapterChimeWav(chimeWav, CH_CHIME_SEC);

const concatEntries = [introSil];
let cursorSec = INTRO_DISCLAIMER_SEC;
let lastChapter = -1;
const timelineTurns = [];
const chapterStartTimes = new Array(CHAPTERS.length).fill(0);

for (let i = 0; i < neuralManifest.turns.length; i += 1) {
  const t = neuralManifest.turns[i];
  if (t.chapterIdx !== lastChapter) {
    if (lastChapter !== -1) {
      concatEntries.push(chimeWav);
      cursorSec += probeDuration(chimeWav);
    }
    chapterStartTimes[t.chapterIdx] = cursorSec;
    lastChapter = t.chapterIdx;
  }
  const { wavPath, durationSec } = masterNeuralTurnAudio(t, i);
  const startSec = cursorSec;
  const endSec = startSec + durationSec;

  // Build proportional word timings (weight longer words slightly heavier)
  const words = t.text.split(/\s+/).filter(Boolean);
  const weights = words.map((w) => Math.max(2, w.replace(/[^a-zA-Z0-9]/g, '').length) + (/[.,;:!?]$/.test(w) ? 3.5 : 0));
  const totalW = weights.reduce((a, b) => a + b, 0);
  let wc = startSec;
  const wordTimings = words.map((w, wi) => {
    const dur = (weights[wi] / totalW) * durationSec;
    const item = { w, start: Number(wc.toFixed(3)), end: Number((wc + dur).toFixed(3)) };
    wc += dur;
    return item;
  });

  timelineTurns.push({
    turnIdx: i,
    chapterIdx: t.chapterIdx,
    speakerId: t.speakerId,
    text: t.text,
    provider: t.provider,
    voice: t.voice,
    startSec: Number(startSec.toFixed(3)),
    endSec: Number(endSec.toFixed(3)),
    durationSec: Number(durationSec.toFixed(3)),
    wordTimings,
  });

  concatEntries.push(wavPath);
  cursorSec = endSec;
  if (i < neuralManifest.turns.length - 1 && neuralManifest.turns[i + 1].chapterIdx === t.chapterIdx) {
    concatEntries.push(pauseSil);
    cursorSec += probeDuration(pauseSil);
  }
}
concatEntries.push(outroSil);
cursorSec += probeDuration(outroSil);

const concatListPath = path.join(SCRATCH_DIR, 'audio', 'concat.txt');
fs.writeFileSync(concatListPath, concatEntries.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');

const masterWav = path.join(SCRATCH_DIR, 'master_audio.wav');
execFileSync(FFMPEG, [
  '-y',
  '-f', 'concat',
  '-safe', '0',
  '-i', concatListPath,
  '-ar', String(SAMPLE_RATE),
  '-ac', '2',
  '-c:a', 'pcm_s16le',
  masterWav,
], { stdio: 'ignore' });

const totalDurationSec = probeDuration(masterWav);
const totalFrames = Math.ceil(totalDurationSec * FPS);
console.log(`[FQ-Demo] Master audio ready: ${totalDurationSec.toFixed(2)}s (${totalFrames} frames @ ${FPS}fps)`);

// Extract exact 24fps RMS energy envelope from PCM WAV (skip 44-byte header, stereo 16-bit LE)
const wavBuf = fs.readFileSync(masterWav);
const dataIdx = wavBuf.indexOf(Buffer.from('data'));
const pcmStart = dataIdx >= 0 ? dataIdx + 8 : 44;
const samplesPerFrame = Math.floor(SAMPLE_RATE / FPS);
const bytesPerSampleFrame = 4; // 2 channels * 2 bytes
const rawEnergies = [];
let maxRms = 0.001;
for (let f = 0; f < totalFrames; f += 1) {
  const startSample = f * samplesPerFrame;
  let sumSq = 0;
  let count = 0;
  for (let s = 0; s < samplesPerFrame; s += 2) {
    const off = pcmStart + (startSample + s) * bytesPerSampleFrame;
    if (off + 1 >= wavBuf.length) break;
    const v = wavBuf.readInt16LE(off) / 32768;
    sumSq += v * v;
    count += 1;
  }
  const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
  if (rms > maxRms) maxRms = rms;
  rawEnergies.push(rms);
}
// Normalize and smooth (fast attack, natural decay)
let env = 0;
const frameEnergies = rawEnergies.map((r) => {
  const norm = clamp((r / (maxRms * 0.68)), 0, 1);
  env = norm > env ? env * 0.35 + norm * 0.65 : env * 0.72 + norm * 0.28;
  return Number(clamp(env, 0, 1).toFixed(3));
});

// ---------------------------------------------------------------------------
// 7. Render 6 Vector-Sharp Chapter Data Wall Plates (1404 x 744) via sharp SVG
// ---------------------------------------------------------------------------
const PW = 1404;
const PH = 744;

function svgShell(chapterLabel, title, subtitle, innerBody, accent = '#06b6d4') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}">
  <defs>
    <linearGradient id="bgWall" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b152a"/>
      <stop offset="55%" stop-color="#091020"/>
      <stop offset="100%" stop-color="#070d1b"/>
    </linearGradient>
    <linearGradient id="hdrBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.28"/>
      <stop offset="60%" stop-color="${accent}" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </linearGradient>
    <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#1e293b" stroke-width="0.6" stroke-opacity="0.45"/>
    </pattern>
  </defs>
  <rect x="0" y="0" width="${PW}" height="${PH}" rx="18" fill="url(#bgWall)" stroke="#1e3a5f" stroke-width="1.5"/>
  <rect x="0" y="0" width="${PW}" height="${PH}" rx="18" fill="url(#grid)"/>
  <rect x="0" y="0" width="${PW}" height="92" rx="18" fill="url(#hdrBar)"/>
  <line x1="28" y1="92" x2="${PW - 28}" y2="92" stroke="#1e3a5f" stroke-width="1.2"/>
  <rect x="28" y="20" width="6" height="52" rx="3" fill="${accent}"/>
  <text x="48" y="39" fill="${accent}" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="700" letter-spacing="2">${esc(chapterLabel)}</text>
  <text x="48" y="72" fill="#f8fafc" font-family="Helvetica, Arial, sans-serif" font-size="31" font-weight="700">${esc(title)}</text>
  <text x="${PW - 32}" y="68" text-anchor="end" fill="#94a3b8" font-family="Menlo, monospace" font-size="14">${esc(subtitle)}</text>
  ${innerBody}
</svg>`;
}

function sevColor(sev) {
  if (sev === 'STORM_PRECIP') return { fg: '#f87171', bg: '#450a0a', stroke: '#ef4444' };
  if (sev === 'WINDY') return { fg: '#fbbf24', bg: '#451a03', stroke: '#f59e0b' };
  if (sev === 'BREEZY') return { fg: '#38bdf8', bg: '#082f49', stroke: '#0284c7' };
  if (sev === 'DOME') return { fg: '#22d3ee', bg: '#083344', stroke: '#06b6d4' };
  return { fg: '#94a3b8', bg: '#0f172a', stroke: '#334155' };
}

function buildPlate0Analytics() {
  const weatherCards = [
    { game: 'PHI @ SF', venue: "Levi's Stadium", temp: `${phiSf.weather.tempF}°F`, wind: `${phiSf.weather.windSpeedMph} mph ${phiSf.weather.windDirectionCompass} (G${phiSf.weather.windGustMph})`, detail: `RAIN ${phiSf.weather.precipChancePct}% · Total ${phiSf.weather.gameTotalDeltaPts} pts · Deep WR -10%`, sev: 'STORM_PRECIP', edge: 'UNDER 44.5 (+8.47% EV)' },
    { game: 'MIN @ NYJ', venue: 'MetLife Stadium', temp: `${minNyj.weather.tempF}°F`, wind: `${minNyj.weather.windSpeedMph} mph ${minNyj.weather.windDirectionCompass} (G${minNyj.weather.windGustMph})`, detail: `End-to-End Wind · ${minNyj.weather.kickingAccuracyDeltaPct}% FG Acc · RB +3%`, sev: 'WINDY', edge: 'UNDER 37.5 (+3.95% EV)' },
    { game: 'DET @ CHI', venue: 'Soldier Field', temp: `${detChi.weather.tempF}°F`, wind: `${detChi.weather.windSpeedMph} mph ${detChi.weather.windDirectionCompass} (G${detChi.weather.windGustMph})`, detail: `10.4 mph Crosswind · Freezing air`, sev: 'BREEZY', edge: 'UNDER 51.5 (+2.24% EV)' },
    { game: 'BUF @ MIA', venue: 'Hard Rock Stadium', temp: `${bufMia.weather.tempF}°F`, wind: `${bufMia.weather.windSpeedMph} mph ${bufMia.weather.windDirectionCompass} (G${bufMia.weather.windGustMph})`, detail: `End-to-End Coastal Breeze · Mild drag`, sev: 'BREEZY', edge: 'Monitor Deep Throws' },
  ];

  const kpiCards = [
    { label: '7-BOX AUDIT GATE', val: '100%', sub: '32/32 Rosters · Zero IR Errors', color: '#06b6d4' },
    { label: 'TB RUN D SHIFT', val: '#5 → #23', sub: 'Vea · Trotter · Winfield IR', color: '#f97316' },
    { label: 'BAL PASS D SHIFT', val: '#14 → #28', sub: 'Hamilton · Humphrey · Awuzie OUT', color: '#f87171' },
    { label: 'HOT-HAND ALERT', val: '166 yds', sub: 'Perine W16 → Brown committee', color: '#eab308' },
  ];

  const kpisSvg = kpiCards.map((k, i) => {
    const x = 28 + i * 340;
    return `<g>
      <rect x="${x}" y="114" width="322" height="106" rx="14" fill="#0f1c34" stroke="${k.color}" stroke-opacity="0.55" stroke-width="1.4"/>
      <text x="${x + 20}" y="143" fill="${k.color}" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="1.4">${esc(k.label)}</text>
      <text x="${x + 20}" y="183" fill="#f8fafc" font-family="Helvetica, Arial, sans-serif" font-size="31" font-weight="700">${esc(k.val)}</text>
      <text x="${x + 20}" y="207" fill="#94a3b8" font-family="Helvetica, Arial, sans-serif" font-size="13">${esc(k.sub)}</text>
    </g>`;
  }).join('');

  const weatherSvg = weatherCards.map((w, i) => {
    const y = 278 + i * 102;
    const sc = sevColor(w.sev);
    return `<g>
      <rect x="28" y="${y}" width="668" height="88" rx="12" fill="#0d182d" stroke="${sc.stroke}" stroke-opacity="0.5" stroke-width="1.3"/>
      <rect x="28" y="${y}" width="7" height="88" rx="3" fill="${sc.stroke}"/>
      <text x="50" y="${y + 30}" fill="#f8fafc" font-family="Helvetica, Arial, sans-serif" font-size="21" font-weight="700">${esc(w.game)}</text>
      <text x="190" y="${y + 28}" fill="#94a3b8" font-family="Helvetica, Arial, sans-serif" font-size="14">${esc(w.venue)}</text>
      <rect x="524" y="${y + 12}" width="154" height="26" rx="13" fill="${sc.bg}" stroke="${sc.stroke}" stroke-width="1"/>
      <text x="601" y="${y + 30}" text-anchor="middle" fill="${sc.fg}" font-family="Menlo, monospace" font-size="12" font-weight="700">${esc(w.sev.replace('_', ' '))}</text>
      <text x="50" y="${y + 58}" fill="#e2e8f0" font-family="Menlo, monospace" font-size="15" font-weight="700">${esc(w.temp)}  ·  ${esc(w.wind)}</text>
      <text x="50" y="${y + 78}" fill="#94a3b8" font-family="Helvetica, Arial, sans-serif" font-size="13">${esc(w.detail)}</text>
      <text x="678" y="${y + 76}" text-anchor="end" fill="#34d399" font-family="Menlo, monospace" font-size="13" font-weight="700">${esc(w.edge)}</text>
    </g>`;
  }).join('');

  // Right column: Advanced Telemetry Leaders from footballAnalyticsEngine
  const topYac = faPayload.leaders.topYacOverExpected;
  const topYaco = faPayload.leaders.topYacoPerAtt;
  const topOl = faPayload.leaders.topOlYardsBeforeContact;
  const topQb = faPayload.leaders.topQbCpoe;
  const telemetryItems = [
    { metric: 'OL YARDS BEFORE CONTACT', leader: `${topOl.team} Offensive Line`, val: `${topOl.avgYardsBeforeContact} yds/att`, note: `RBWR ${topOl.runBlockWinRatePct}% · PBWR ${topOl.passBlockWinRatePct}% · ALY ${topOl.adjustedLineYards}`, pct: 95, color: '#06b6d4' },
    { metric: 'RB YARDS AFTER CONTACT', leader: `${topYaco.name} (${topYaco.team})`, val: `${topYaco.yacoPerAtt} yds/att`, note: `RYOE +${topYaco.ryoe} · Broken Tackles ${topYaco.brokenTackles} · ${topYaco.rbCreationSharePct}% self`, pct: 92, color: '#f97316' },
    { metric: 'WR YAC OVER EXPECTED', leader: `${topYac.name} (${topYac.team})`, val: `+${topYac.yacOverExpected} yds`, note: `YPRR ${topYac.yprr} · ${topYac.avgSeparationYds} yd sep · +${topYac.epaPerTarget} EPA/tgt`, pct: 89, color: '#a855f7' },
    { metric: 'QB CPOE & ACCURACY', leader: `${topQb.name} (${topQb.team})`, val: `+${topQb.cpoe}% CPOE`, note: `Comp ${topQb.completionPct}% vs ${topQb.expectedCompletionPct}% xComp · TE +${topQb.byTargetGroup.TE.cpoe}%`, pct: 86, color: '#10b981' },
  ];

  const teleSvg = telemetryItems.map((t, i) => {
    const y = 278 + i * 102;
    const barW = Math.round(580 * (t.pct / 100));
    return `<g>
      <rect x="724" y="${y}" width="652" height="88" rx="12" fill="#0d182d" stroke="#1e3a5f" stroke-width="1.2"/>
      <text x="746" y="${y + 26}" fill="${t.color}" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="1.2">${esc(t.metric)}</text>
      <text x="746" y="${y + 52}" fill="#f8fafc" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700">${esc(t.leader)}</text>
      <text x="1354" y="${y + 42}" text-anchor="end" fill="${t.color}" font-family="Menlo, monospace" font-size="20" font-weight="700">${esc(t.val)}</text>
      <rect x="746" y="${y + 62}" width="580" height="8" rx="4" fill="#1e293b"/>
      <rect x="746" y="${y + 62}" width="${barW}" height="8" rx="4" fill="${t.color}"/>
      <text x="746" y="${y + 82}" fill="#94a3b8" font-family="Helvetica, Arial, sans-serif" font-size="12.5">${esc(t.note)}</text>
    </g>`;
  }).join('');

  const sectionHeaders = `
    <text x="32" y="262" fill="#e2e8f0" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="1.4">OUTDOOR WEATHER &amp; WIND-VECTOR WATCHLIST</text>
    <text x="728" y="262" fill="#e2e8f0" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="1.4">ADVANCED TELEMETRY LEADERS (TRENCH · YACOE · CPOE)</text>
    <rect x="28" y="692" width="1348" height="36" rx="8" fill="#0f2336" stroke="#06b6d4" stroke-opacity="0.4"/>
    <text x="48" y="715" fill="#bae6fd" font-family="Menlo, monospace" font-size="13.5">GUARDRAILS ACTIVE: 7-Box Audit · Effective DC Ranks · Stadium Wind Decomposition · Hot-Hand Split Risk (Chase Brown / Perine)</text>
  `;

  return svgShell(
    'CHAPTER 01 · QUANT FOUNDATION',
    'Week 17 Key Data & Analytics Pillars',
    '2026 NFL Championship Slate',
    kpisSvg + sectionHeaders + weatherSvg + teleSvg,
    '#06b6d4'
  );
}

function buildBarColumnSvg(players, x, yStart, width, accent, labelTitle, maxVal, extraFn) {
  const header = `<text x="${x + 4}" y="${yStart - 16}" fill="${accent}" font-family="Helvetica, Arial, sans-serif" font-size="17" font-weight="700" letter-spacing="1.6">${esc(labelTitle)}</text>`;
  const rowH = 82;
  const rows = players.map((p, i) => {
    const y = yStart + i * rowH;
    const barMax = width - 48;
    const barW = Math.max(40, Math.round(barMax * (p.proj / maxVal)));
    const flagTag = p.flag
      ? `<rect x="${x + width - 226}" y="${y + 10}" width="128" height="22" rx="11" fill="#451a03" stroke="#f59e0b" stroke-width="0.9"/><text x="${x + width - 162}" y="${y + 25}" text-anchor="middle" fill="#fbbf24" font-family="Menlo, monospace" font-size="10.5" font-weight="700">${esc(p.flag.length > 20 ? 'CAUTION FLAG' : p.flag)}</text>`
      : '';
    return `<g>
      <rect x="${x}" y="${y}" width="${width}" height="72" rx="12" fill="#0d182d" stroke="${i === 0 ? accent : '#1e3a5f'}" stroke-opacity="${i === 0 ? 0.8 : 0.9}" stroke-width="${i === 0 ? 1.8 : 1.1}"/>
      <rect x="${x + 14}" y="${y + 14}" width="32" height="32" rx="8" fill="${i === 0 ? accent : '#1e293b'}"/>
      <text x="${x + 30}" y="${y + 36}" text-anchor="middle" fill="${i === 0 ? '#04121f' : '#e2e8f0'}" font-family="Menlo, monospace" font-size="16" font-weight="700">${i + 1}</text>
      <text x="${x + 58}" y="${y + 30}" fill="#f8fafc" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700">${esc(p.name)}</text>
      <text x="${x + 58}" y="${y + 49}" fill="#94a3b8" font-family="Helvetica, Arial, sans-serif" font-size="13">${esc(p.team)} vs ${esc(p.opp)}  ·  ${esc(extraFn(p))}</text>
      ${flagTag}
      <text x="${x + width - 18}" y="${y + 36}" text-anchor="end" fill="${accent}" font-family="Menlo, monospace" font-size="25" font-weight="700">${esc(p.proj.toFixed(1))}</text>
      <rect x="${x + 58}" y="${y + 58}" width="${barMax - 28}" height="6" rx="3" fill="#1e293b"/>
      <rect x="${x + 58}" y="${y + 58}" width="${Math.min(barMax - 28, barW)}" height="6" rx="3" fill="${accent}" fill-opacity="${i === 0 ? 1 : 0.72}"/>
    </g>`;
  }).join('');
  return header + rows;
}

function buildPlate1QbRb() {
  const qbCol = buildBarColumnSvg(
    topQbs,
    28,
    144,
    662,
    '#06b6d4',
    'TOP 6 QUARTERBACKS · 4-PT PASS TD',
    26,
    (p) => `${p.passYds} pass · ${p.passTds} TD · ${p.rushYds} rush · ${p.weatherShort}`
  );
  const rbCol = buildBarColumnSvg(
    topRbs,
    714,
    144,
    662,
    '#f97316',
    'TOP 6 RUNNING BACKS · FULL PPR',
    23,
    (p) => `${p.defShift ? `Run D ${p.defShift} · ` : ''}${p.weatherShort}`
  );

  const callout = `<g>
    <rect x="28" y="648" width="1348" height="74" rx="12" fill="#1a1207" stroke="#f97316" stroke-opacity="0.65" stroke-width="1.4"/>
    <text x="52" y="677" fill="#fb923c" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="700" letter-spacing="1.4">SMASH-SPOT WATCH · EFFECTIVE DEFENSE SURGE</text>
    <text x="52" y="704" fill="#f8fafc" font-family="Helvetica, Arial, sans-serif" font-size="17">Blake Corum (LAR @ TB): <tspan fill="#fb923c" font-weight="700">${blakeCorum ? blakeCorum.ppr : 16.2} PPR</tspan>  ·  ${esc(blakeCorum ? blakeCorum.statLine : '91 rush / 0.63 rTD')}  ·  TB Run D #5 → #23 (Vea, Trotter, Winfield Jr. on IR)</text>
  </g>`;

  return svgShell(
    'CHAPTER 02 · POSITIONAL PROJECTIONS',
    'Top Projected Fantasy QBs & RBs',
    '4-pt Pass TD / Full PPR',
    qbCol + rbCol + callout,
    '#f97316'
  );
}

function buildPlate2WrTe() {
  const wrClean = topWrs.filter((w) => w.name !== 'CeeDee Lamb').slice(0, 6);
  const wrCol = buildBarColumnSvg(
    wrClean,
    28,
    144,
    662,
    '#a855f7',
    'TOP 6 ACTIVE WIDE RECEIVERS · FULL PPR',
    21,
    (p) => `${p.defShift ? `Pass D ${p.defShift} · ` : ''}${p.weatherShort}`
  );
  const teCol = buildBarColumnSvg(
    topTes,
    714,
    144,
    662,
    '#10b981',
    'TOP 6 ACTIVE TIGHT ENDS · INJURY-AUDITED PPR',
    14,
    (p) => p.name === 'Brevyn Spann-Ford' ? '90% TE snaps · W16 6/93/1 · Dome' : `${p.weatherShort}`
  );

  const footer = `<g>
    <rect x="28" y="648" width="662" height="74" rx="12" fill="#231207" stroke="#f59e0b" stroke-opacity="0.7" stroke-width="1.4"/>
    <text x="50" y="677" fill="#fbbf24" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="1.2">CONCUSSION MONITOR · VERIFIED FLAG</text>
    <text x="50" y="704" fill="#e2e8f0" font-family="Helvetica, Arial, sans-serif" font-size="15.5">CeeDee Lamb (DAL vs NYG · 17.1 PPR) — DNP Wed concussion protocol</text>

    <rect x="714" y="648" width="662" height="74" rx="12" fill="#07211d" stroke="#10b981" stroke-opacity="0.7" stroke-width="1.4"/>
    <text x="736" y="677" fill="#34d399" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="1.2">ZERO-ERROR ROSTER AUDIT EXCLUSIONS</text>
    <text x="736" y="704" fill="#e2e8f0" font-family="Helvetica, Arial, sans-serif" font-size="15.5">Excluded IR/Out TEs: Jake Ferguson &amp; Luke Schoonmaker (season)</text>
  </g>`;

  return svgShell(
    'CHAPTER 03 · POSITIONAL PROJECTIONS',
    'Top Projected Fantasy WRs & TEs',
    'Injury-Audited · Active Roster Only',
    wrCol + teCol + footer,
    '#a855f7'
  );
}

function buildGamesTablePlate(games, chapterLabel, title, subtitle, accent) {
  const cols = [
    { x: 46, label: 'SLOT', anchor: 'start' },
    { x: 162, label: 'MATCHUP', anchor: 'start' },
    { x: 355, label: 'SPREAD (V3 FAIR)', anchor: 'start' },
    { x: 565, label: 'O/U (V3 FAIR)', anchor: 'start' },
    { x: 758, label: 'WEATHER & WIND VECTOR', anchor: 'start' },
    { x: 1352, label: 'MODEL SIGNAL / EDGE', anchor: 'end' },
  ];

  const headerRow = `
    <rect x="28" y="114" width="1348" height="40" rx="8" fill="#10203a"/>
    ${cols.map((c) => `<text x="${c.x}" y="140" text-anchor="${c.anchor}" fill="#7dd3fc" font-family="Menlo, monospace" font-size="13" font-weight="700" letter-spacing="1">${esc(c.label)}</text>`).join('')}
  `;

  const rowH = 66;
  const rowsSvg = games.map((g, i) => {
    const y = 162 + i * rowH;
    const isActiveTotal = !String(g.totalPick).startsWith('PASS');
    const isActiveSpread = !String(g.spreadPick).startsWith('PASS');
    const sc = sevColor(g.weather.severity);
    const hasPrecip = g.weather.precipChancePct >= 40;
    const windStr = g.isDome
      ? `72°F · Dome (0 mph)`
      : hasPrecip
      ? `${g.weather.tempF}°F · ${g.weather.windSpeedMph} mph ${g.weather.windDirectionCompass} (G${g.weather.windGustMph}) · ${g.weather.precipType} ${g.weather.precipChancePct}%`
      : `${g.weather.tempF}°F · ${g.weather.windSpeedMph} mph ${g.weather.windDirectionCompass} (G${g.weather.windGustMph}) · ${g.weather.windRelativeToField.replace(/_/g, '-')}`;
    const precipStr = '';

    const signalText = isActiveTotal
      ? `${g.totalPick} (+${g.totalEdgePct.toFixed(2)}% EV)`
      : isActiveSpread
      ? `${g.spreadPick} (+${g.spreadEdgePct.toFixed(2)}% EV)`
      : `PASS · Fair ${g.v3FairTotal}`;

    const slotLabel = g.slot.replace('SUN_EARLY', 'SUN 1PM').replace('SUN_LATE', 'SUN 4PM');
    const vSpreadStr = `${fmtSpreadMatchup(g.awayTeam, g.homeTeam, g.vegasSpreadHome)}  (${fmtSpread(g.v3FairSpreadHome)})`;
    const ouStr = `${g.vegasTotal}  (v3 ${g.v3FairTotal})`;

    return `<g>
      <rect x="28" y="${y}" width="1348" height="58" rx="10" fill="${isActiveTotal || isActiveSpread ? '#082725' : i % 2 === 0 ? '#0d182d' : '#0a1324'}" stroke="${isActiveTotal || isActiveSpread ? '#10b981' : '#1e3a5f'}" stroke-opacity="${isActiveTotal || isActiveSpread ? 0.85 : 0.7}" stroke-width="${isActiveTotal || isActiveSpread ? 1.5 : 1}"/>
      <text x="46" y="${y + 34}" fill="#94a3b8" font-family="Menlo, monospace" font-size="13" font-weight="700">${esc(slotLabel)}</text>
      <text x="162" y="${y + 35}" fill="#f8fafc" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700">${esc(g.matchupLabel)}</text>
      <text x="355" y="${y + 34}" fill="#cbd5e1" font-family="Menlo, monospace" font-size="15">${esc(vSpreadStr)}</text>
      <text x="565" y="${y + 34}" fill="#e2e8f0" font-family="Menlo, monospace" font-size="15" font-weight="700">${esc(ouStr)}</text>
      <rect x="752" y="${y + 13}" width="368" height="32" rx="8" fill="${sc.bg}" stroke="${sc.stroke}" stroke-opacity="0.7" stroke-width="1"/>
      <text x="768" y="${y + 34}" fill="${sc.fg}" font-family="Menlo, monospace" font-size="12.5" font-weight="700">${esc(windStr + precipStr)}</text>
      <text x="1352" y="${y + 34}" text-anchor="end" fill="${isActiveTotal || isActiveSpread ? '#34d399' : '#64748b'}" font-family="Menlo, monospace" font-size="14" font-weight="700">${esc(signalText)}</text>
    </g>`;
  }).join('');

  const legend = `<text x="34" y="716" fill="#94a3b8" font-family="Menlo, monospace" font-size="12.5">ACTIVE MODEL EDGES HIGHLIGHTED IN EMERALD (&gt;= 1.8% Total EV / &gt;= 1.5% Spread EV)  ·  SPREAD SHOWN FROM HOME PERSPECTIVE IN PARENS</text>`;

  return svgShell(chapterLabel, title, subtitle, headerRow + rowsSvg + legend, accent);
}

function buildPlate5Props() {
  const cardsSvg = propCard.map((p, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 28 + col * 686;
    const y = 126 + row * 176;
    return `<g>
      <rect x="${x}" y="${y}" width="662" height="156" rx="14" fill="#0d182d" stroke="${p.tone}" stroke-opacity="0.65" stroke-width="1.6"/>
      <rect x="${x}" y="${y}" width="8" height="156" rx="4" fill="${p.tone}"/>
      <text x="${x + 28}" y="${y + 36}" fill="#f8fafc" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="700">${esc(p.player)}</text>
      <text x="${x + 28}" y="${y + 60}" fill="#94a3b8" font-family="Menlo, monospace" font-size="14">${esc(p.team)}  ·  ${esc(p.market)}</text>
      <rect x="${x + 474}" y="${y + 18}" width="166" height="32" rx="16" fill="#052e2b" stroke="${p.tone}" stroke-width="1.2"/>
      <text x="${x + 557}" y="${y + 39}" text-anchor="middle" fill="${p.tone}" font-family="Menlo, monospace" font-size="13.5" font-weight="700">${esc(p.side)}</text>
      <line x1="${x + 28}" y1="${y + 78}" x2="${x + 638}" y2="${y + 78}" stroke="#1e293b" stroke-width="1.2"/>
      <text x="${x + 28}" y="${y + 109}" fill="#e2e8f0" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700">FQ Fair Projection: <tspan fill="${p.tone}" font-family="Menlo, monospace">${esc(p.fairProj)}</tspan></text>
      <text x="${x + 638}" y="${y + 109}" text-anchor="end" fill="#34d399" font-family="Menlo, monospace" font-size="16" font-weight="700">${esc(p.edgeLabel)}</text>
      <text x="${x + 28}" y="${y + 138}" fill="#94a3b8" font-family="Helvetica, Arial, sans-serif" font-size="14">${esc(p.catalyst)}</text>
    </g>`;
  }).join('');

  const banner = `<g>
    <rect x="28" y="658" width="1348" height="62" rx="12" fill="#2a0d12" stroke="#f87171" stroke-opacity="0.7" stroke-width="1.3"/>
    <text x="52" y="695" fill="#fca5a5" font-family="Helvetica, Arial, sans-serif" font-size="16.5" font-weight="700">WEATHER PROP RULE: <tspan fill="#f8fafc" font-weight="400">Fade deep WR/QB passing overs in PHI @ SF (Rain 75%, 16 mph SSE) · Confirm T-90m inactives &amp; T-30m warmups pre-lock.</tspan></text>
  </g>`;

  return svgShell(
    'CHAPTER 06 · PLAYER PROP CARD & VERDICT',
    'Notable Week 17 Player Prop Bets',
    'Fair-Line Edges · Quarter-Kelly',
    cardsSvg + banner,
    '#10b981'
  );
}

const plateBuilders = [
  () => buildPlate0Analytics(),
  () => buildPlate1QbRb(),
  () => buildPlate2WrTe(),
  () => buildGamesTablePlate(gamesSlateA, 'CHAPTER 04 · FULL SLATE OUTLOOK (1 OF 2)', 'All Week 17 Games · TNF through Sun Early', 'Games 1–8 · Spreads, Totals & Wind', '#38bdf8'),
  () => buildGamesTablePlate(gamesSlateB, 'CHAPTER 05 · FULL SLATE OUTLOOK (2 OF 2)', 'All Week 17 Games · Sun Early through MNF', 'Games 9–16 · Weather & Active Edges', '#10b981'),
  () => buildPlate5Props(),
];

console.log('[FQ-Demo] Rasterizing 6 vector SVG data wall plates via sharp...');
const platePaths = [];
for (let i = 0; i < plateBuilders.length; i += 1) {
  const svgStr = plateBuilders[i]();
  const svgOut = path.join(SCRATCH_DIR, 'plates', `plate_${i}.svg`);
  const pngOut = path.join(SCRATCH_DIR, 'plates', `plate_${i}.png`);
  fs.writeFileSync(svgOut, svgStr, 'utf8');
  await sharp(Buffer.from(svgStr)).png({ compressionLevel: 6 }).toFile(pngOut);
  platePaths.push(pngOut);
}
console.log('[FQ-Demo] All 6 1404x744 PNG plates rendered.');

// Build scoreboard ticker text covering ALL 16 Week 17 games + top leaders
const tickerParts = [
  'FANTASYQUANT CHAMPIONSHIP WEEK 17',
  ...slate.games.map((g) => {
    const w = g.isDome ? 'DOME' : `${g.weather.tempF}°F ${g.weather.windSpeedMph}mph ${g.weather.windDirectionCompass}`;
    const sig = !String(g.totalPick).startsWith('PASS') ? ` ★ ${g.totalPick} (+${g.totalEdgePct}% EV)` : '';
    return `${g.matchupLabel}  ${fmtSpreadMatchup(g.awayTeam, g.homeTeam, g.vegasSpreadHome)}  O/U ${g.vegasTotal} (v3 ${g.v3FairTotal})  ${w}${sig}`;
  }),
  `TOP QB: ${topQbs[0].name} ${topQbs[0].proj}`,
  `TOP RB: ${topRbs[0].name} ${topRbs[0].proj}`,
  `TOP WR: ${topWrs[0].name} ${topWrs[0].proj}`,
  `TOP TE: ${topTes[0].name} ${topTes[0].proj}`,
];
const tickerText = `   •   ${tickerParts.join('   •   ')}   •   `;

// ---------------------------------------------------------------------------
// 7b. Build Native MP4 FFMETADATA1 Chapters & Interactive Jump Index JSON
// ---------------------------------------------------------------------------
const chaptersWithBounds = CHAPTERS.map((c, idx) => {
  const pillX = 468 + idx * 210;
  const pillY = 18;
  const pillW = 200;
  const pillH = 32;
  return {
    id: c.id,
    pill: c.pill,
    title: c.title,
    startSec: Number(chapterStartTimes[idx].toFixed(3)),
    endSec: Number((idx < CHAPTERS.length - 1 ? chapterStartTimes[idx + 1] : totalDurationSec).toFixed(3)),
    hotspot: {
      leftPct: Number(((pillX / 1920) * 100).toFixed(4)),
      topPct: Number(((pillY / 1080) * 100).toFixed(4)),
      widthPct: Number(((pillW / 1920) * 100).toFixed(4)),
      heightPct: Number(((pillH / 1080) * 100).toFixed(4)),
    },
    platePath: platePaths[idx],
  };
});

function escFfmeta(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/=/g, '\\=')
    .replace(/;/g, '\\;')
    .replace(/#/g, '\\#')
    .replace(/\n/g, ' ');
}

const ffmetaLines = [
  ';FFMETADATA1',
  'title=FantasyQuant Championship Week 17 Interactive Maya Broadcast',
  'artist=FantasyQuant & Maya Sports Network',
  'comment=Authentic Maya 3D avatars with real Gemini Neural TTS and chapter markers',
  '',
];
for (const ch of chaptersWithBounds) {
  ffmetaLines.push('[CHAPTER]');
  ffmetaLines.push('TIMEBASE=1/1000');
  ffmetaLines.push(`START=${Math.round(ch.startSec * 1000)}`);
  ffmetaLines.push(`END=${Math.round(ch.endSec * 1000)}`);
  ffmetaLines.push(`title=${escFfmeta(`${ch.id + 1}. ${ch.title}`)}`);
  ffmetaLines.push('');
}
const chaptersFfmetaPath = path.join(SCRATCH_DIR, 'chapters.ffmeta');
fs.writeFileSync(chaptersFfmetaPath, ffmetaLines.join('\n'), 'utf8');

function normalizeToken(w) {
  return String(w || '')
    .toLowerCase()
    .replace(/[’‘']/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function findPhraseMentions(aliases) {
  const seenKey = new Set();
  const hits = [];
  const normAliases = aliases
    .map((a) => a.split(/\s+/).map(normalizeToken).filter(Boolean))
    .filter((arr) => arr.length > 0)
    .sort((a, b) => b.length - a.length);

  for (const t of timelineTurns) {
    const toks = t.wordTimings.map((wt) => normalizeToken(wt.w));
    const matchedIndices = [];
    for (let i = 0; i < toks.length; i += 1) {
      if (matchedIndices.includes(i)) continue;
      for (const aliasToks of normAliases) {
        if (i + aliasToks.length > toks.length) continue;
        let ok = true;
        for (let k = 0; k < aliasToks.length; k += 1) {
          if (toks[i + k] !== aliasToks[k]) {
            ok = false;
            break;
          }
        }
        if (ok) {
          const firstWord = t.wordTimings[i];
          const seekSec = Math.max(0, Number((firstWord.start - 0.35).toFixed(2)));
          const dedupKey = `${t.turnIdx}`;
          if (!seenKey.has(dedupKey)) {
            seenKey.add(dedupKey);
            const lo = Math.max(0, i - 3);
            const hi = Math.min(t.wordTimings.length, i + aliasToks.length + 7);
            const snippet = t.wordTimings.slice(lo, hi).map((wt) => wt.w).join(' ');
            const ch = chaptersWithBounds[t.chapterIdx];
            const av = avatarMap.get(t.speakerId);
            hits.push({
              seekSec,
              chapterIdx: t.chapterIdx,
              chapterPill: ch.pill,
              chapterTitle: ch.title,
              turnIdx: t.turnIdx,
              speakerId: t.speakerId,
              speakerName: av ? av.name : t.speakerId,
              snippet,
            });
          }
          for (let k = 0; k < aliasToks.length; k += 1) matchedIndices.push(i + k);
          break;
        }
      }
    }
  }
  return hits.sort((a, b) => a.seekSec - b.seekSec);
}

function dedupeMentions(list) {
  const byTurn = new Map();
  for (const m of list) {
    if (!byTurn.has(m.turnIdx) || m.seekSec < byTurn.get(m.turnIdx).seekSec) {
      byTurn.set(m.turnIdx, m);
    }
  }
  return Array.from(byTurn.values()).sort((a, b) => a.seekSec - b.seekSec);
}

const PLAYER_DEFS = [
  { name: 'Josh Allen', team: 'BUF', position: 'QB', aliases: ['Josh Allen'], tags: ['QB1', 'Top Projection'] },
  { name: 'Jayden Daniels', team: 'WAS', position: 'QB', aliases: ['Jayden Daniels'], tags: ['QB2', 'Top Projection'] },
  { name: 'Joe Burrow', team: 'CIN', position: 'QB', aliases: ['Joe Burrow'], tags: ['QB3', 'Prop Over'] },
  { name: 'Dak Prescott', team: 'DAL', position: 'QB', aliases: ['Dak Prescott'], tags: ['QB4', 'Prop Over', 'Dome'] },
  { name: 'Patrick Mahomes', team: 'KC', position: 'QB', aliases: ['Patrick Mahomes'], tags: ['Top 6 QB'] },
  { name: 'Trevor Lawrence', team: 'JAX', position: 'QB', aliases: ['Trevor Lawrence'], tags: ['Top 6 QB'] },
  { name: 'Bijan Robinson', team: 'ATL', position: 'RB', aliases: ['Bijan Robinson'], tags: ['RB1', 'Prop Over', 'Dome'] },
  { name: 'Christian McCaffrey', team: 'SF', position: 'RB', aliases: ['Christian McCaffrey'], tags: ['Top 3 RB', 'Storm Game'] },
  { name: 'Javonte Williams', team: 'DAL', position: 'RB', aliases: ['Javonte Williams'], tags: ['Top 3 RB', 'Dome'] },
  { name: 'Kenneth Walker', team: 'SEA', position: 'RB', aliases: ['Kenneth Walker'], tags: ['Top 5 RB'] },
  { name: 'James Cook', team: 'BUF', position: 'RB', aliases: ['James Cook'], tags: ['Top 5 RB'] },
  { name: 'Ashton Jeanty', team: 'LV', position: 'RB', aliases: ['Ashton Jeanty'], tags: ['Top 6 RB', 'Dome'] },
  { name: 'Blake Corum', team: 'LAR', position: 'RB', aliases: ['Blake Corum'], tags: ['Smash Spot', 'Prop Over'] },
  { name: 'Chase Brown', team: 'CIN', position: 'RB', aliases: ['Chase Brown'], tags: ['Committee Risk'] },
  { name: 'Samaje Perine', team: 'CIN', position: 'RB', aliases: ['Samaje Perine'], tags: ['Hot-Hand Guardrail'] },
  { name: 'Pat Bryant', team: 'DEN', position: 'WR', aliases: ['Pat Bryant'], tags: ['WR1', 'Prop Over'] },
  { name: 'Parker Washington', team: 'JAX', position: 'WR', aliases: ['Parker Washington'], tags: ['WR2'] },
  { name: "Ja'Marr Chase", team: 'CIN', position: 'WR', aliases: ["Ja'Marr Chase", 'JaMarr Chase'], tags: ['WR3'] },
  { name: 'Malik Nabers', team: 'NYG', position: 'WR', aliases: ['Malik Nabers'], tags: ['Top 6 WR', 'Dome'] },
  { name: 'Tre Tucker', team: 'LV', position: 'WR', aliases: ['Tre Tucker'], tags: ['Top 6 WR', 'Dome'] },
  { name: 'Khalil Shakir', team: 'BUF', position: 'WR', aliases: ['Khalil Shakir'], tags: ['Top 6 WR'] },
  { name: 'CeeDee Lamb', team: 'DAL', position: 'WR', aliases: ['CeeDee Lamb'], tags: ['Concussion Monitor'] },
  { name: 'Brevyn Spann-Ford', team: 'DAL', position: 'TE', aliases: ['Brevyn Spann-Ford', 'Brevyn SpannFord'], tags: ['TE1', 'Prop Over', 'Dome'] },
  { name: 'Brenton Strange', team: 'JAX', position: 'TE', aliases: ['Brenton Strange'], tags: ['TE2'] },
  { name: 'Mike Gesicki', team: 'CIN', position: 'TE', aliases: ['Mike Gesicki'], tags: ['TE3'] },
  { name: 'Dalton Kincaid', team: 'BUF', position: 'TE', aliases: ['Dalton Kincaid'], tags: ['TE4'] },
  { name: 'Cole Kmet', team: 'CHI', position: 'TE', aliases: ['Cole Kmet'], tags: ['Top 6 TE'] },
  { name: 'Isaiah Likely', team: 'BAL', position: 'TE', aliases: ['Isaiah Likely'], tags: ['Top 6 TE'] },
  { name: 'Jake Ferguson', team: 'DAL', position: 'TE', aliases: ['Jake Ferguson'], tags: ['Season IR'] },
  { name: 'Luke Schoonmaker', team: 'DAL', position: 'TE', aliases: ['Luke Schoonmaker'], tags: ['Season IR'] },
  { name: 'Vita Vea', team: 'TB', position: 'DEF', aliases: ['Vita Vea'], tags: ['IR · Run D Shift'] },
  { name: 'Josiah Trotter', team: 'TB', position: 'DEF', aliases: ['Josiah Trotter'], tags: ['IR · Run D Shift'] },
  { name: 'Antoine Winfield Jr.', team: 'TB', position: 'DEF', aliases: ['Antoine Winfield Junior', 'Antoine Winfield'], tags: ['IR · Defense Shift'] },
];

const playersIndex = PLAYER_DEFS.map((pd) => {
  const mentions = findPhraseMentions(pd.aliases);
  return {
    id: pd.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    name: pd.name,
    team: pd.team,
    position: pd.position,
    tags: pd.tags,
    mentions,
  };
}).filter((p) => p.mentions.length > 0);

const MATCHUP_ALIASES = {
  '2026_17_BAL_CIN': ['Baltimore at Cincinnati'],
  '2026_17_WAS_JAX': ['Washington at Jacksonville'],
  '2026_17_KC_LAC': ['Kansas City at the Chargers'],
  '2026_17_NO_ATL': ['Saints at Falcons'],
  '2026_17_SEA_CAR': ['Seattle at Carolina'],
  '2026_17_IND_CLE': ['Indy at Cleveland'],
  '2026_17_NYG_DAL': ['Giants at Cowboys'],
  '2026_17_BUF_MIA': ['Buffalo at Miami'],
  '2026_17_MIN_NYJ': ['Minnesota at the Jets'],
  '2026_17_LAR_TB': ['Rams at Bucs'],
  '2026_17_PIT_TEN': ['Steelers head to Tennessee'],
  '2026_17_LV_ARI': ['Raiders draw Arizona'],
  '2026_17_DET_CHI': ['Detroit at Chicago'],
  '2026_17_PHI_SF': ['Philly at San Francisco'],
  '2026_17_DEN_NE': ['Denver at New England'],
  '2026_17_HOU_GB': ['Houston at cold Lambeau'],
};

const matchupsIndex = slate.games.map((g) => {
  const aliases = MATCHUP_ALIASES[g.gameId] || [g.matchupLabel];
  const mentions = findPhraseMentions(aliases);
  const weatherSummary = g.isDome
    ? '72°F · Dome'
    : `${g.weather.tempF}°F · ${g.weather.windSpeedMph} mph ${g.weather.windDirectionCompass}${g.weather.precipChancePct >= 40 ? ` · ${g.weather.precipType} ${g.weather.precipChancePct}%` : ''}`;
  const isActiveTotal = !String(g.totalPick).startsWith('PASS');
  const isActiveSpread = !String(g.spreadPick).startsWith('PASS');
  const signal = isActiveTotal
    ? `${g.totalPick} (+${g.totalEdgePct.toFixed(2)}% EV)`
    : isActiveSpread
    ? `${g.spreadPick} (+${g.spreadEdgePct.toFixed(2)}% EV)`
    : `PASS · Fair ${g.v3FairTotal}`;
  return {
    gameId: g.gameId,
    label: g.matchupLabel,
    awayTeam: g.awayTeam,
    homeTeam: g.homeTeam,
    slot: g.slot.replace('SUN_EARLY', 'SUN 1PM').replace('SUN_LATE', 'SUN 4PM'),
    spread: `${fmtSpreadMatchup(g.awayTeam, g.homeTeam, g.vegasSpreadHome)} (v3 ${fmtSpread(g.v3FairSpreadHome)})`,
    total: `${g.vegasTotal} (v3 ${g.v3FairTotal})`,
    weatherSummary,
    signal,
    mentions,
  };
});

const TEAM_NAMES = {
  ARI: 'Arizona Cardinals', ATL: 'Atlanta Falcons', BAL: 'Baltimore Ravens', BUF: 'Buffalo Bills',
  CAR: 'Carolina Panthers', CHI: 'Chicago Bears', CIN: 'Cincinnati Bengals', CLE: 'Cleveland Browns',
  DAL: 'Dallas Cowboys', DEN: 'Denver Broncos', DET: 'Detroit Lions', GB: 'Green Bay Packers',
  HOU: 'Houston Texans', IND: 'Indianapolis Colts', JAX: 'Jacksonville Jaguars', KC: 'Kansas City Chiefs',
  LAC: 'Los Angeles Chargers', LAR: 'Los Angeles Rams', LV: 'Las Vegas Raiders', MIA: 'Miami Dolphins',
  MIN: 'Minnesota Vikings', NE: 'New England Patriots', NO: 'New Orleans Saints', NYG: 'New York Giants',
  NYJ: 'New York Jets', PHI: 'Philadelphia Eagles', PIT: 'Pittsburgh Steelers', SEA: 'Seattle Seahawks',
  SF: 'San Francisco 49ers', TB: 'Tampa Bay Buccaneers', TEN: 'Tennessee Titans', WAS: 'Washington Commanders',
};

const teamsIndex = Object.keys(TEAM_NAMES).sort().map((abbr) => {
  const game = matchupsIndex.find((m) => m.awayTeam === abbr || m.homeTeam === abbr);
  const playerHits = playersIndex
    .filter((p) => p.team === abbr)
    .flatMap((p) => p.mentions);
  const mentions = dedupeMentions([...(game ? game.mentions : []), ...playerHits]);
  return {
    abbr,
    name: TEAM_NAMES[abbr],
    matchupLabel: game ? game.label : '',
    gameId: game ? game.gameId : '',
    mentions,
  };
});

const publicBroadcastIndex = {
  version: '2.0',
  generatedAtIso: new Date().toISOString(),
  title: 'FantasyQuant Championship Week 17 — Interactive Maya Broadcast',
  subtitle: 'Authentic Maya 3D avatars, Gemini Neural TTS, 6 chapters, all 16 matchups & instant player/team skip',
  videoUrl: '/downloads/fantasyquant-week17-championship-demo.mp4',
  durationSec: Number(totalDurationSec.toFixed(3)),
  disclaimerSec: INTRO_DISCLAIMER_SEC,
  disclaimer: FICTIONAL_CAST_DISCLOSURE,
  fps: FPS,
  width: 1920,
  height: 1080,
  avatars: AVATARS.map((a) => ({
    id: a.id,
    name: a.name,
    shortName: a.shortName,
    badge: a.badge,
    credentials: a.credentials,
    accent: a.accent,
    webPortrait: a.webPortrait,
    voice: a.voice,
  })),
  chapters: chaptersWithBounds.map(({ platePath: _unused, ...rest }) => rest),
  turns: timelineTurns.map((t) => {
    const av = avatarMap.get(t.speakerId);
    const isLockerRoomOnly = /piss\s*missile/i.test(t.text);
    const cleanText = t.text
      .replace(/\bSLANGING\s+PISSMISSILES?\b/g, 'LAUNCHING ABSOLUTE LASER BEAMS')
      .replace(/\bslanging\s+piss\s*missiles?\b/gi, 'launching absolute laser beams')
      .replace(/\bpiss\s*missiles\b/gi, 'laser beams')
      .replace(/\bpiss\s*missile\b/gi, 'laser beam');
    return {
      turnIdx: t.turnIdx,
      chapterIdx: t.chapterIdx,
      speakerId: t.speakerId,
      speakerName: av ? av.name : t.speakerId,
      badge: av ? av.badge : '',
      accent: av ? av.accent : '#06b6d4',
      startSec: t.startSec,
      endSec: t.endSec,
      durationSec: t.durationSec,
      text: t.text,
      cleanText,
      lockerRoomOnly: isLockerRoomOnly,
      provider: t.provider,
      voice: t.voice,
    };
  }),
  players: playersIndex,
  matchups: matchupsIndex,
  teams: teamsIndex,
};

fs.writeFileSync(OUT_CHAPTERS_JSON, JSON.stringify(publicBroadcastIndex, null, 2), 'utf8');
console.log(
  `[FQ-Demo] Wrote interactive index JSON: ${OUT_CHAPTERS_JSON} (${playersIndex.length} players, ${matchupsIndex.length} matchups, ${teamsIndex.length} teams)`
);

// Generate zero-server standalone interactive HTML player (works directly from file:// or HTTP)
const standaloneIndexJson = JSON.stringify({
  ...publicBroadcastIndex,
  videoUrl: './fantasyquant-week17-championship-demo.mp4',
  avatars: publicBroadcastIndex.avatars.map((a) => ({
    ...a,
    webPortrait: `../avatars/maya/${path.basename(a.webPortrait)}`,
  })),
}).replace(/</g, '\\u003c');

const standaloneHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>FantasyQuant Week 17 — Interactive Maya Broadcast</title>
<style>
  :root {
    --bg: #050a16; --panel: #0b1325; --panel2: #081020; --border: #1e2d4a;
    --text: #f1f5f9; --muted: #94a3b8; --cyan: #06b6d4; --emerald: #10b981;
    --purple: #a855f7; --orange: #f97316;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: var(--bg); color: var(--text); }
  .wrap { max-width: 1400px; margin: 0 auto; padding: 18px 20px 36px; }
  .hdr { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--border); padding-bottom: 14px; margin-bottom: 18px; }
  .badges { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
  .badge { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 3px 8px; border-radius: 999px; border: 1px solid; }
  .b-cyan { color: #67e8f9; border-color: rgba(6,182,212,.45); background: rgba(6,182,212,.12); }
  .b-em { color: #6ee7b7; border-color: rgba(16,185,129,.45); background: rgba(16,185,129,.12); }
  .b-pu { color: #d8b4fe; border-color: rgba(168,85,247,.45); background: rgba(168,85,247,.12); }
  h1 { margin: 0; font-size: 22px; letter-spacing: -.02em; }
  .sub { margin: 4px 0 0; font-size: 12px; color: var(--muted); }
  .dl-btn { display: inline-flex; align-items: center; gap: 6px; background: var(--cyan); color: #04121f; text-decoration: none; font-weight: 800; font-size: 12px; padding: 9px 14px; border-radius: 10px; }
  .grid { display: grid; grid-template-columns: minmax(0, 1.85fr) minmax(320px, 1fr); gap: 18px; align-items: start; }
  @media (max-width: 1024px) { .grid { grid-template-columns: 1fr; } }
  .player-shell { position: relative; border-radius: 14px; overflow: hidden; border: 1px solid var(--border); background: #000; box-shadow: 0 20px 50px rgba(0,0,0,.5); }
  .player-shell video { display: block; width: 100%; aspect-ratio: 16 / 9; background: #000; }
  .hotspot-layer { position: absolute; inset: 0; pointer-events: none; }
  .hotspot-btn { position: absolute; pointer-events: auto; background: transparent; border: 2px solid transparent; border-radius: 999px; cursor: pointer; transition: background .12s, border-color .12s, box-shadow .12s; padding: 0; }
  .hotspot-btn:hover, .hotspot-btn:focus-visible { background: rgba(6,182,212,.22); border-color: #67e8f9; box-shadow: 0 0 12px rgba(6,182,212,.65); outline: none; }
  .toast { margin-top: 10px; padding: 8px 12px; border-radius: 10px; border: 1px solid rgba(6,182,212,.45); background: rgba(8,51,68,.5); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #cffafe; display: none; justify-content: space-between; align-items: center; }
  .toast.show { display: flex; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; margin-top: 12px; }
  .timeline-top { display: flex; justify-content: space-between; align-items: center; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #cbd5e1; margin-bottom: 8px; }
  .slider-wrap { position: relative; padding: 4px 0 8px; }
  input[type="range"].scrubber { width: 100%; accent-color: #06b6d4; cursor: pointer; height: 6px; }
  .ch-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; margin-top: 8px; }
  @media (max-width: 720px) { .ch-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .ch-btn { border: 1px solid var(--border); background: var(--panel2); color: var(--muted); border-radius: 10px; padding: 7px 8px; text-align: left; cursor: pointer; transition: all .12s; }
  .ch-btn:hover { border-color: #475569; color: var(--text); }
  .ch-btn.active { border-color: #22d3ee; background: rgba(6,182,212,.18); color: #fff; }
  .ch-time { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 800; color: #22d3ee; }
  .ch-pill { font-size: 10px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
  .sync-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .avatar-img { width: 52px; height: 52px; border-radius: 10px; object-fit: cover; object-position: top; background: #0e1730; border: 2px solid var(--cyan); flex-shrink: 0; }
  .sync-meta { flex: 1; min-width: 180px; }
  .sync-name { font-size: 13px; font-weight: 800; }
  .sync-text { font-size: 11px; color: #cbd5e1; margin: 3px 0 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .ctrls { display: flex; gap: 6px; flex-wrap: wrap; }
  .ctrl-btn { border: 1px solid #334155; background: #081020; color: #e2e8f0; border-radius: 8px; padding: 7px 10px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 700; cursor: pointer; }
  .ctrl-btn:hover { background: #1e293b; }
  .ctrl-rate { border-color: rgba(6,182,212,.5); background: rgba(6,182,212,.15); color: #a5f3fc; }
  .sidebar { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; display: flex; flex-direction: column; max-height: 82vh; position: sticky; top: 14px; }
  .sb-head { padding: 14px; border-bottom: 1px solid var(--border); }
  .sb-title { display: flex; justify-content: space-between; align-items: center; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 10px; }
  .sb-count { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--muted); }
  .search { width: 100%; background: #050b18; border: 1px solid #334155; color: #fff; border-radius: 10px; padding: 8px 10px; font-size: 12px; outline: none; }
  .search:focus { border-color: #22d3ee; }
  .tabs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin-top: 10px; }
  .tab { border: 1px solid transparent; background: #081020; color: var(--muted); border-radius: 8px; padding: 6px 4px; font-size: 10px; font-weight: 700; cursor: pointer; }
  .tab.active { border-color: rgba(6,182,212,.5); background: rgba(6,182,212,.18); color: #a5f3fc; }
  .pos-row { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
  .pos-btn { border: none; border-radius: 6px; padding: 3px 8px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 700; cursor: pointer; background: #1e293b; color: #cbd5e1; }
  .pos-btn.active { background: var(--cyan); color: #04121f; }
  .list { padding: 10px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 8px; }
  .item { background: #070e1d; border: 1px solid var(--border); border-radius: 10px; padding: 10px; }
  .item.active { border-color: #22d3ee; background: rgba(6,182,212,.12); }
  .item-top { display: flex; justify-content: space-between; gap: 8px; align-items: start; }
  .item-title { font-size: 12px; font-weight: 800; color: #fff; }
  .item-sub { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--muted); margin-top: 2px; }
  .chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
  .jump-chip { border: 1px solid rgba(6,182,212,.45); background: rgba(6,182,212,.14); color: #cffafe; border-radius: 7px; padding: 4px 8px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 700; cursor: pointer; }
  .jump-chip:hover { background: var(--cyan); color: #04121f; }
  .jump-chip.em { border-color: rgba(16,185,129,.45); background: rgba(16,185,129,.14); color: #a7f3d0; }
  .jump-chip.em:hover { background: var(--emerald); color: #04121f; }
  .jump-chip.pu { border-color: rgba(168,85,247,.45); background: rgba(168,85,247,.14); color: #e9d5ff; }
  .jump-chip.pu:hover { background: var(--purple); color: #04121f; }
  .turn-btn { width: 100%; text-align: left; cursor: pointer; }
  .turn-txt { font-size: 11px; color: #cbd5e1; line-height: 1.45; margin-top: 4px; }
  .cast-row { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
  @media (max-width: 900px) { .cast-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .disc-card { background: #000; border: 2px solid #fff; border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; text-align: center; }
  .disc-title { font-family: Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 900; letter-spacing: .12em; color: #fff; margin-bottom: 6px; }
  .disc-line { font-family: Arial, Helvetica, sans-serif; font-size: 11px; font-weight: 800; line-height: 1.45; color: #f1f5f9; margin: 4px auto; max-width: 920px; }
  .disc-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 10px; }
  .cast-btn { display: flex; align-items: center; gap: 8px; border: 1px solid var(--border); background: var(--panel); border-radius: 10px; padding: 8px; cursor: pointer; color: #fff; text-align: left; }
  .cast-btn.active { border-color: #22d3ee; }
  .cast-img { width: 38px; height: 38px; border-radius: 8px; object-fit: cover; object-position: top; background: #0e1730; }
</style>
</head>
<body>
<div class="wrap">
  <div class="hdr">
    <div>
      <div class="badges">
        <span class="badge b-cyan">Authentic Maya 3D Avatars</span>
        <span class="badge b-em">Clickable On-Video Chapters</span>
        <span class="badge b-pu">Zero-Server Offline Player</span>
      </div>
      <h1 id="title"></h1>
      <p class="sub">Click any chapter pill directly on top of the video, drag the timeline slider, or jump straight to any player, game, or team on the right.</p>
    </div>
    <a class="dl-btn" href="./fantasyquant-week17-championship-demo.mp4" download="fantasyquant-week17-championship-demo.mp4">Download MP4</a>
  </div>

  <div class="grid">
    <div>
      <div class="disc-card" id="discCard">
        <div class="disc-title" id="discTitle"></div>
        <div id="discLines"></div>
        <div class="disc-actions">
          <button class="ctrl-btn" id="openPcBtn" type="button">🛡️ Family Safe Active — Parental Controls</button>
          <button class="ctrl-btn" id="replayDisc" type="button">▶ 00:00 Replay Disclosure</button>
          <button class="ctrl-btn ctrl-rate" id="jumpTroy" type="button" style="display:none;">▶ Jump to Troy (7-Ring HOF QB) · "Slanging Pissmissiles"</button>
        </div>
      </div>
      <div class="card" id="pcPanel" style="display:none;margin-top:0;margin-bottom:14px;border-color:#10b981;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong style="font-size:13px;">Parental Controls &amp; 18+ Locker Room Mode</strong>
          <button class="ctrl-btn" id="closePcBtn" type="button">Close</button>
        </div>
        <div id="pcMsg" style="font-size:11px;margin-bottom:8px;color:#6ee7b7;"></div>
        <div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--border);">
          <div>
            <div style="font-size:12px;font-weight:700;">Locker Room Mode (18+ Adults Only)</div>
            <div style="font-size:10px;color:var(--muted);">Defaults to Family Safe. Turning ON requires 18+ DOB verification and no active PIN lock.</div>
          </div>
          <button class="ctrl-btn" id="lrToggleBtn" type="button">OFF (SAFE)</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:end;padding:8px 0;border-top:1px solid var(--border);">
          <div>
            <label for="dobIn" style="display:block;font-size:10px;color:var(--muted);">Date of Birth (18+)</label>
            <input id="dobIn" type="date" class="search" style="width:155px;padding:6px 8px;"/>
          </div>
          <label style="font-size:10px;color:#cbd5e1;display:flex;gap:5px;align-items:center;padding-bottom:6px;">
            <input id="attestIn" type="checkbox"/> I am 18+ years old
          </label>
          <button class="ctrl-btn ctrl-rate" id="verifyAgeBtn" type="button">Verify 18+</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:end;padding:8px 0;border-top:1px solid var(--border);">
          <div>
            <label for="pinIn" style="display:block;font-size:10px;color:var(--muted);">Guardian PIN (4–8 digits)</label>
            <input id="pinIn" type="password" inputmode="numeric" maxlength="8" placeholder="e.g. 2468" class="search" style="width:130px;padding:6px 8px;"/>
          </div>
          <button class="ctrl-btn" id="lockPinBtn" type="button">Lock Parental Controls</button>
          <button class="ctrl-btn" id="unlockPinBtn" type="button" style="display:none;">Unlock With PIN</button>
        </div>
      </div>
      <div class="player-shell">
        <video id="video" controls playsinline preload="metadata" src="./fantasyquant-week17-championship-demo.mp4"></video>
        <div class="hotspot-layer" id="hotspots"></div>
      </div>

      <div class="toast" id="toast"><span id="toastText"></span><button class="ctrl-btn" id="toastClose" type="button">Dismiss</button></div>

      <div class="card">
        <div class="timeline-top">
          <span id="activeChLabel">CHAPTERS</span>
          <span id="timeLabel">00:00 / 00:00</span>
        </div>
        <div class="slider-wrap">
          <input type="range" id="scrubber" class="scrubber" min="0" max="100" step="0.1" value="0" aria-label="Broadcast timeline slider"/>
        </div>
        <div class="ch-grid" id="chGrid"></div>
      </div>

      <div class="card sync-bar">
        <img id="spkImg" class="avatar-img" alt="Active speaker"/>
        <div class="sync-meta">
          <div class="sync-name" id="spkName"></div>
          <p class="sync-text" id="spkText"></p>
        </div>
        <div class="ctrls">
          <button class="ctrl-btn" id="prevTurn" type="button">Prev</button>
          <button class="ctrl-btn" id="rew10" type="button">-10s</button>
          <button class="ctrl-btn" id="fwd10" type="button">+10s</button>
          <button class="ctrl-btn" id="nextTurn" type="button">Next</button>
          <button class="ctrl-btn ctrl-rate" id="rateBtn" type="button">1x</button>
        </div>
      </div>

      <div class="cast-row" id="castRow"></div>
    </div>

    <div class="sidebar">
      <div class="sb-head">
        <div class="sb-title">
          <span>Jump to Player / Team / Game</span>
          <span class="sb-count" id="sbCount"></span>
        </div>
        <input id="search" class="search" type="text" placeholder="Search player, team, or matchup (e.g. PHI @ SF)..."/>
        <div class="tabs" id="tabs">
          <button class="tab active" data-tab="players" type="button">Players</button>
          <button class="tab" data-tab="matchups" type="button">Games</button>
          <button class="tab" data-tab="teams" type="button">Teams</button>
          <button class="tab" data-tab="chapters" type="button">Chaps</button>
          <button class="tab" data-tab="transcript" type="button">Script</button>
        </div>
        <div class="pos-row" id="posRow"></div>
      </div>
      <div class="list" id="list"></div>
    </div>
  </div>
</div>

<script>
const INDEX = ${standaloneIndexJson};
const video = document.getElementById('video');
const scrubber = document.getElementById('scrubber');
const timeLabel = document.getElementById('timeLabel');
const activeChLabel = document.getElementById('activeChLabel');
const chGrid = document.getElementById('chGrid');
const hotspots = document.getElementById('hotspots');
const toast = document.getElementById('toast');
const toastText = document.getElementById('toastText');
const listEl = document.getElementById('list');
const searchEl = document.getElementById('search');
const posRow = document.getElementById('posRow');
const spkImg = document.getElementById('spkImg');
const spkName = document.getElementById('spkName');
const spkText = document.getElementById('spkText');
const castRow = document.getElementById('castRow');

let tab = 'players';
let posFilter = 'ALL';
let currentTime = 0;
let pendingSeek = null;
const rates = [1, 1.25, 1.5];
let rateIdx = 0;
const avatarMap = new Map(INDEX.avatars.map(a => [a.id, a]));
const PC_KEY = 'fq_parental_controls_v1';
let pcState = { ratingTier: 'ALL_AGES', lockerRoomModeEnabled: false, ageVerifiedAdult: false, parentalLockEnabled: false, maxAllowedTier: 'ADULT_18_LOCKER_ROOM', parentalPinHash: null, parentalPinSalt: null };
try {
  const saved = JSON.parse(localStorage.getItem(PC_KEY) || 'null');
  if (saved && typeof saved === 'object') pcState = Object.assign(pcState, saved);
} catch {}
function savePc() {
  try { localStorage.setItem(PC_KEY, JSON.stringify(pcState)); } catch {}
  renderPcUi();
  updateSync();
  renderList();
}
function isLrActive() {
  return Boolean(pcState.lockerRoomModeEnabled && pcState.ageVerifiedAdult && !pcState.parentalLockEnabled && pcState.ratingTier === 'ADULT_18_LOCKER_ROOM');
}
function safeCopy(txt) {
  const s = String(txt || '');
  if (isLrActive()) return s;
  return s.replace(/\\bslanging\\s+piss\\s*missiles?\\b/gi, 'launching absolute laser beams').replace(/\\bpiss\\s*missiles\\b/gi, 'laser beams').replace(/\\bpiss\\s*missile\\b/gi, 'laser beam').replace(/\\bUNHINGED FOOTBALL SLANG\\b/g, 'BOLD FOOTBALL TAKES');
}
async function sha256(pin, salt) {
  const buf = new TextEncoder().encode(salt + ':' + pin);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}
function renderPcUi() {
  const lr = isLrActive();
  document.getElementById('openPcBtn').textContent = pcState.parentalLockEnabled ? '🔒 PIN Locked (Safe) — Parental Controls' : lr ? '🔥 18+ Locker Room Mode ON' : '🛡️ Family Safe Active — Parental Controls';
  document.getElementById('jumpTroy').style.display = lr ? 'inline-flex' : 'none';
  document.getElementById('lrToggleBtn').textContent = lr ? 'ON (18+ ACTIVE)' : 'OFF (SAFE)';
  document.getElementById('lockPinBtn').style.display = pcState.parentalLockEnabled ? 'none' : 'inline-flex';
  document.getElementById('unlockPinBtn').style.display = pcState.parentalLockEnabled ? 'inline-flex' : 'none';
  if (INDEX.disclaimer) {
    document.getElementById('discTitle').textContent = INDEX.disclaimer.title;
    document.getElementById('discLines').innerHTML = (INDEX.disclaimer.lines || []).map(l => '<div class="disc-line">' + escHtml(safeCopy(l)) + '</div>').join('');
  }
}
function applyAutoSkip(rawSec) {
  if (isLrActive()) return { sec: rawSec, skipped: false };
  for (const t of INDEX.turns) {
    if (t.lockerRoomOnly && rawSec >= t.startSec - 0.1 && rawSec < t.endSec) {
      return { sec: Math.min(INDEX.durationSec - 0.5, t.endSec + 0.15), skipped: true };
    }
  }
  return { sec: rawSec, skipped: false };
}

document.getElementById('title').textContent = INDEX.title;
document.getElementById('sbCount').textContent = INDEX.players.length + 'P · ' + INDEX.matchups.length + 'G · ' + INDEX.teams.length + 'T';
scrubber.max = String(INDEX.durationSec || 100);
document.getElementById('openPcBtn').addEventListener('click', () => {
  const p = document.getElementById('pcPanel');
  p.style.display = p.style.display === 'none' ? 'block' : 'none';
});
document.getElementById('closePcBtn').addEventListener('click', () => {
  document.getElementById('pcPanel').style.display = 'none';
});
document.getElementById('verifyAgeBtn').addEventListener('click', () => {
  const msg = document.getElementById('pcMsg');
  if (pcState.parentalLockEnabled) { msg.textContent = 'Locked by Guardian PIN. Unlock first.'; return; }
  const dob = document.getElementById('dobIn').value;
  const att = document.getElementById('attestIn').checked;
  if (!att || !/^\\d{4}-\\d{2}-\\d{2}$/.test(dob)) { msg.textContent = 'Enter a valid DOB and check the 18+ confirmation box.'; return; }
  const parts = dob.split('-').map(Number);
  const now = new Date();
  let age = now.getUTCFullYear() - parts[0];
  if (now.getUTCMonth() + 1 < parts[1] || (now.getUTCMonth() + 1 === parts[1] && now.getUTCDate() < parts[2])) age -= 1;
  if (age < 18) { pcState.ageVerifiedAdult = false; pcState.lockerRoomModeEnabled = false; pcState.ratingTier = 'ALL_AGES'; savePc(); msg.textContent = 'Must be 18+ to unlock Locker Room Mode. Kept in Family Safe mode.'; return; }
  pcState.ageVerifiedAdult = true;
  savePc();
  msg.textContent = 'Age verified (18+). Click the Locker Room Mode button to toggle ON.';
});
document.getElementById('lrToggleBtn').addEventListener('click', () => {
  const msg = document.getElementById('pcMsg');
  if (isLrActive()) { pcState.lockerRoomModeEnabled = false; pcState.ratingTier = 'TEEN_13'; savePc(); msg.textContent = 'Locker Room Mode disabled.'; return; }
  if (pcState.parentalLockEnabled) { msg.textContent = 'Parental PIN Lock is active.'; return; }
  if (!pcState.ageVerifiedAdult) { msg.textContent = 'Verify 18+ date of birth first.'; return; }
  pcState.lockerRoomModeEnabled = true; pcState.ratingTier = 'ADULT_18_LOCKER_ROOM'; savePc(); msg.textContent = '18+ Locker Room Mode enabled.';
});
document.getElementById('lockPinBtn').addEventListener('click', async () => {
  const msg = document.getElementById('pcMsg');
  const pin = document.getElementById('pinIn').value.trim();
  if (!/^\\d{4,8}$/.test(pin)) { msg.textContent = 'PIN must be 4 to 8 digits.'; return; }
  const salt = String(Date.now());
  pcState.parentalPinSalt = salt;
  pcState.parentalPinHash = await sha256(pin, salt);
  pcState.parentalLockEnabled = true;
  pcState.maxAllowedTier = 'ALL_AGES';
  pcState.ratingTier = 'ALL_AGES';
  pcState.lockerRoomModeEnabled = false;
  document.getElementById('pinIn').value = '';
  savePc();
  msg.textContent = 'Guardian PIN lock enabled. Locker Room Mode forced OFF.';
});
document.getElementById('unlockPinBtn').addEventListener('click', async () => {
  const msg = document.getElementById('pcMsg');
  const pin = document.getElementById('pinIn').value.trim();
  const cand = await sha256(pin, pcState.parentalPinSalt || '');
  if (cand !== pcState.parentalPinHash) { msg.textContent = 'Incorrect PIN.'; return; }
  pcState.parentalLockEnabled = false; pcState.parentalPinHash = null; pcState.parentalPinSalt = null; pcState.maxAllowedTier = 'ADULT_18_LOCKER_ROOM'; pcState.lockerRoomModeEnabled = false;
  document.getElementById('pinIn').value = '';
  savePc();
  msg.textContent = 'Parental PIN lock removed.';
});
document.getElementById('replayDisc').addEventListener('click', () => seekTo(0, '00:00 Fictional Characters Disclosure'));
document.getElementById('jumpTroy').addEventListener('click', () => {
  const troyTurn = INDEX.turns.find(t => t.speakerId === 'troy_calloway');
  if (troyTurn) seekTo(troyTurn.startSec, 'Troy Calloway (7-Ring HOF QB) · Slanging Pissmissiles');
});
renderPcUi();

function fmt(sec) {
  const s = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function activeChapter(t) {
  for (let i = INDEX.chapters.length - 1; i >= 0; i--) {
    if (t >= INDEX.chapters[i].startSec - 0.15) return INDEX.chapters[i];
  }
  return INDEX.chapters[0];
}
function activeTurn(t) {
  for (let i = INDEX.turns.length - 1; i >= 0; i--) {
    if (t >= INDEX.turns[i].startSec - 0.15) return INDEX.turns[i];
  }
  return INDEX.turns[0];
}
function seekTo(sec, label) {
  const dur = video.duration && Number.isFinite(video.duration) ? video.duration : INDEX.durationSec;
  const rawClamped = Math.max(0, Math.min(sec, Math.max(0, dur - 0.5)));
  const skip = applyAutoSkip(rawClamped);
  const clamped = skip.sec;
  if (video.readyState >= 1) {
    video.currentTime = clamped;
    video.play().catch(() => {});
  } else {
    pendingSeek = clamped;
    video.load();
  }
  currentTime = clamped;
  scrubber.value = String(clamped);
  updateSync();
  if (skip.skipped) {
    toastText.textContent = 'Skipped 18+ Locker Room segment — enable Locker Room Mode (18+) in Parental Controls to play.';
    toast.classList.add('show');
  } else if (label) {
    toastText.textContent = 'Jumped to ' + fmt(clamped) + ' — ' + label;
    toast.classList.add('show');
  }
}
function updateSync() {
  const ch = activeChapter(currentTime);
  const tr = activeTurn(currentTime);
  const av = tr ? avatarMap.get(tr.speakerId) : INDEX.avatars[0];
  timeLabel.textContent = fmt(currentTime) + ' / ' + fmt(INDEX.durationSec);
  if (ch) activeChLabel.textContent = 'CHAPTER ' + (ch.id + 1) + ' · ' + fmt(ch.startSec) + ' — ' + ch.pill;
  if (av && tr) {
    spkImg.src = av.webPortrait;
    spkImg.style.borderColor = av.accent;
    spkName.textContent = av.name + ' · ' + av.badge;
    spkText.textContent = isLrActive() ? tr.text : (tr.cleanText || safeCopy(tr.text));
  }
  document.querySelectorAll('.ch-btn').forEach(b => b.classList.toggle('active', ch && Number(b.dataset.id) === ch.id));
  document.querySelectorAll('.cast-btn').forEach(b => b.classList.toggle('active', av && b.dataset.id === av.id));
  if (tab === 'transcript' || tab === 'chapters') renderList();
}
function escHtml(v) {
  return String(v || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function renderList() {
  const q = (searchEl.value || '').trim().toLowerCase();
  posRow.style.display = tab === 'players' ? 'flex' : 'none';
  let html = '';
  if (tab === 'players') {
    const items = INDEX.players.filter(p => (posFilter === 'ALL' || p.position === posFilter) && (!q || (p.name + ' ' + p.team + ' ' + p.position + ' ' + p.tags.join(' ')).toLowerCase().includes(q)));
    html = items.map(p => '<div class="item"><div class="item-top"><div><div class="item-title">' + escHtml(p.name) + '</div><div class="item-sub">' + escHtml(p.position + ' · ' + p.team) + '</div></div></div><div class="chips">' + p.mentions.map(m => '<button class="jump-chip" type="button" data-seek="' + m.seekSec + '" data-label="' + escHtml(p.name + ' (' + m.chapterPill + ')') + '">▶ ' + fmt(m.seekSec) + ' · ' + escHtml(m.chapterPill) + '</button>').join('') + '</div></div>').join('') || '<p class="sub" style="text-align:center;padding:24px;">No matching players.</p>';
  } else if (tab === 'matchups') {
    const items = INDEX.matchups.filter(m => !q || (m.label + ' ' + m.awayTeam + ' ' + m.homeTeam + ' ' + m.weatherSummary + ' ' + m.signal).toLowerCase().includes(q));
    html = items.map(m => '<div class="item"><div class="item-title">' + escHtml(m.label) + '</div><div class="item-sub">' + escHtml(m.slot + ' · ' + m.spread + ' · O/U ' + m.total) + '</div><div class="item-sub">' + escHtml(m.weatherSummary + ' · ' + m.signal) + '</div><div class="chips">' + m.mentions.map(h => '<button class="jump-chip em" type="button" data-seek="' + h.seekSec + '" data-label="' + escHtml(m.label + ' (' + h.chapterPill + ')') + '">▶ ' + fmt(h.seekSec) + ' · ' + escHtml(h.chapterPill) + '</button>').join('') + '</div></div>').join('') || '<p class="sub" style="text-align:center;padding:24px;">No matching games.</p>';
  } else if (tab === 'teams') {
    const items = INDEX.teams.filter(t => !q || (t.abbr + ' ' + t.name + ' ' + t.matchupLabel).toLowerCase().includes(q));
    html = items.map(t => '<div class="item"><div class="item-title">' + escHtml(t.abbr + ' — ' + t.name) + '</div><div class="item-sub">Week 17: ' + escHtml(t.matchupLabel) + '</div><div class="chips">' + t.mentions.map(h => '<button class="jump-chip pu" type="button" data-seek="' + h.seekSec + '" data-label="' + escHtml(t.name + ' (' + h.chapterPill + ')') + '">▶ ' + fmt(h.seekSec) + ' · ' + escHtml(h.chapterPill) + '</button>').join('') + '</div></div>').join('') || '<p class="sub" style="text-align:center;padding:24px;">No matching teams.</p>';
  } else if (tab === 'chapters') {
    const chNow = activeChapter(currentTime);
    html = INDEX.chapters.map(c => '<button class="item turn-btn ' + (chNow && chNow.id === c.id ? 'active' : '') + '" type="button" data-seek="' + c.startSec + '" data-label="' + escHtml(c.title) + '"><div class="ch-time">CH 0' + (c.id + 1) + ' · ' + fmt(c.startSec) + ' – ' + fmt(c.endSec) + '</div><div class="item-title" style="margin-top:3px;">' + escHtml(c.title) + '</div></button>').join('');
  } else {
    const trNow = activeTurn(currentTime);
    const items = INDEX.turns.filter(t => !q || (t.speakerName + ' ' + t.badge + ' ' + t.text).toLowerCase().includes(q));
    html = items.map(t => '<button class="item turn-btn ' + (trNow && trNow.turnIdx === t.turnIdx ? 'active' : '') + '" type="button" data-seek="' + t.startSec + '" data-label="' + escHtml(t.speakerName + ' · ' + fmt(t.startSec)) + '"><div class="item-top"><span class="item-title" style="color:' + escHtml(t.accent) + ';">' + escHtml(t.speakerName + ' · ' + t.badge) + '</span><span class="ch-time">' + fmt(t.startSec) + '</span></div><div class="turn-txt">' + escHtml(t.lockerRoomOnly && !isLrActive() ? '[18+ Locker Room segment hidden in Family Safe mode — unlock in Parental Controls]' : (isLrActive() ? t.text : (t.cleanText || safeCopy(t.text)))) + '</div></button>').join('');
  }
  listEl.innerHTML = html;
}

// Render clickable on-video chapter pill hotspots & below-video chapter buttons
INDEX.chapters.forEach(c => {
  if (c.hotspot) {
    const hb = document.createElement('button');
    hb.type = 'button';
    hb.className = 'hotspot-btn';
    hb.style.left = c.hotspot.leftPct + '%';
    hb.style.top = c.hotspot.topPct + '%';
    hb.style.width = c.hotspot.widthPct + '%';
    hb.style.height = c.hotspot.heightPct + '%';
    hb.title = 'Jump to ' + fmt(c.startSec) + ' — ' + c.title;
    hb.setAttribute('aria-label', hb.title);
    hb.addEventListener('click', () => seekTo(c.startSec, (c.id + 1) + '. ' + c.title));
    hotspots.appendChild(hb);
  }
  const cb = document.createElement('button');
  cb.type = 'button';
  cb.className = 'ch-btn';
  cb.dataset.id = String(c.id);
  cb.innerHTML = '<div class="ch-time">' + fmt(c.startSec) + '</div><div class="ch-pill">' + escHtml(c.pill) + '</div>';
  cb.title = 'Jump to ' + fmt(c.startSec) + ' — ' + c.title;
  cb.addEventListener('click', () => seekTo(c.startSec, (c.id + 1) + '. ' + c.title));
  chGrid.appendChild(cb);
});

INDEX.avatars.forEach(av => {
  const first = INDEX.turns.find(t => t.speakerId === av.id);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'cast-btn';
  b.dataset.id = av.id;
  b.innerHTML = '<img class="cast-img" src="' + escHtml(av.webPortrait) + '" alt="' + escHtml(av.name) + '"/><div><div style="font-size:12px;font-weight:800;">' + escHtml(av.shortName) + '</div><div style="font-family:ui-monospace,monospace;font-size:9px;color:' + escHtml(av.accent) + ';">' + escHtml(av.badge) + '</div></div>';
  b.addEventListener('click', () => first && seekTo(first.startSec, av.name + ' (first segment)'));
  castRow.appendChild(b);
});

['ALL','QB','RB','WR','TE','DEF'].forEach(pos => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'pos-btn' + (pos === 'ALL' ? ' active' : '');
  b.textContent = pos;
  b.addEventListener('click', () => {
    posFilter = pos;
    document.querySelectorAll('.pos-btn').forEach(x => x.classList.toggle('active', x.textContent === pos));
    renderList();
  });
  posRow.appendChild(b);
});

listEl.addEventListener('click', e => {
  const btn = e.target.closest('[data-seek]');
  if (!btn) return;
  seekTo(Number(btn.dataset.seek), btn.dataset.label);
});
document.getElementById('tabs').addEventListener('click', e => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  tab = btn.dataset.tab;
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === btn));
  renderList();
});
searchEl.addEventListener('input', renderList);
scrubber.addEventListener('input', () => {
  seekTo(Number(scrubber.value));
});
video.addEventListener('loadedmetadata', () => {
  if (Number.isFinite(video.duration) && video.duration > 0) scrubber.max = String(video.duration);
  video.playbackRate = rates[rateIdx];
  if (pendingSeek !== null) {
    video.currentTime = pendingSeek;
    pendingSeek = null;
    video.play().catch(() => {});
  }
});
video.addEventListener('timeupdate', () => {
  const skip = applyAutoSkip(video.currentTime);
  if (skip.skipped && Math.abs(skip.sec - video.currentTime) > 0.25) {
    video.currentTime = skip.sec;
    currentTime = skip.sec;
    scrubber.value = String(skip.sec);
    toastText.textContent = 'Skipped 18+ Locker Room segment — enable Locker Room Mode (18+) in Parental Controls to play.';
    toast.classList.add('show');
    updateSync();
    return;
  }
  currentTime = video.currentTime;
  scrubber.value = String(currentTime);
  updateSync();
});
document.getElementById('toastClose').addEventListener('click', () => toast.classList.remove('show'));
document.getElementById('rew10').addEventListener('click', () => seekTo(currentTime - 10));
document.getElementById('fwd10').addEventListener('click', () => seekTo(currentTime + 10));
document.getElementById('prevTurn').addEventListener('click', () => {
  const tr = activeTurn(currentTime);
  if (!tr) return;
  const target = INDEX.turns[Math.max(0, tr.turnIdx - 1)];
  seekTo(target.startSec, target.speakerName + ' · Turn ' + (target.turnIdx + 1));
});
document.getElementById('nextTurn').addEventListener('click', () => {
  const tr = activeTurn(currentTime);
  if (!tr) return;
  const target = INDEX.turns[Math.min(INDEX.turns.length - 1, tr.turnIdx + 1)];
  seekTo(target.startSec, target.speakerName + ' · Turn ' + (target.turnIdx + 1));
});
document.getElementById('rateBtn').addEventListener('click', e => {
  rateIdx = (rateIdx + 1) % rates.length;
  video.playbackRate = rates[rateIdx];
  e.currentTarget.textContent = rates[rateIdx] + 'x';
});

updateSync();
renderList();
</script>
</body>
</html>
`;

fs.writeFileSync(OUT_STANDALONE_HTML, standaloneHtml, 'utf8');
console.log(`[FQ-Demo] Wrote zero-server standalone interactive HTML player: ${OUT_STANDALONE_HTML}`);

if (WEB_ONLY) {
  console.log('[FQ-Demo] --web-only complete (skipped MP4 re-encode).');
  process.exit(0);
}

// Write manifest for Python compositor
const manifest = {
  fps: FPS,
  width: 1920,
  height: 1080,
  totalDurationSec: Number(totalDurationSec.toFixed(3)),
  totalFrames,
  masterWav,
  outMp4: OUT_MP4,
  chaptersFfmetaPath,
  disclaimerSec: INTRO_DISCLAIMER_SEC,
  disclaimer: FICTIONAL_CAST_DISCLOSURE,
  ffmpegPath: FFMPEG,
  avatars: AVATARS,
  chapters: chaptersWithBounds,
  turns: timelineTurns,
  frameEnergies,
  tickerText,
};
const manifestPath = path.join(SCRATCH_DIR, 'manifest.json');
fs.writeFileSync(manifestPath, JSON.stringify(manifest), 'utf8');
console.log(`[FQ-Demo] Wrote manifest (${(fs.statSync(manifestPath).size / 1024).toFixed(1)} KB). Starting Python frame compositor + ffmpeg H.264 encode...`);

// ---------------------------------------------------------------------------
// 8. Launch render_week17_frames.py -> pipes RGB24 directly to ffmpeg-static
// ---------------------------------------------------------------------------
const pyScript = path.join(FQ_ROOT, 'scripts/render_week17_frames.py');
await new Promise((resolve, reject) => {
  const child = spawn('python3', [pyScript, manifestPath], { stdio: 'inherit' });
  child.on('error', reject);
  child.on('exit', (code) => {
    if (code === 0) resolve();
    else reject(new Error(`render_week17_frames.py exited with code ${code}`));
  });
});

console.log(`[FQ-Demo] Extracting 6 mid-chapter QA keyframes...`);
for (let c = 0; c < CHAPTERS.length; c += 1) {
  const chStart = chapterStartTimes[c];
  const chEnd = c < CHAPTERS.length - 1 ? chapterStartTimes[c + 1] : totalDurationSec - 1;
  const mid = (chStart + chEnd) / 2;
  const qaPng = path.join(SCRATCH_DIR, `qa_ch${c + 1}.png`);
  execFileSync(FFMPEG, [
    '-y',
    '-ss', mid.toFixed(2),
    '-i', OUT_MP4,
    '-frames:v', '1',
    qaPng,
  ], { stdio: 'ignore' });
}

const stats = fs.statSync(OUT_MP4);
console.log(`[FQ-Demo] DONE! ${OUT_MP4} (${(stats.size / (1024 * 1024)).toFixed(2)} MB, ${totalDurationSec.toFixed(2)}s)`);
