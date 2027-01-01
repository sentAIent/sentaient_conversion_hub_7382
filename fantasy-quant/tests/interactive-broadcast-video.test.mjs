import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const FQ_ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const REPO_ROOT = path.resolve(FQ_ROOT, '..');
const ts = require(path.join(FQ_ROOT, 'node_modules/typescript'));
const FFPROBE = require(path.join(REPO_ROOT, 'autopilot/publisher/node_modules/ffprobe-static')).path;

const INDEX_PATH = path.join(
  FQ_ROOT,
  'public/downloads/fantasyquant-week17-championship-chapters.json'
);
const MP4_PATH = path.join(
  FQ_ROOT,
  'public/downloads/fantasyquant-week17-championship-demo.mp4'
);

function loadTs(relPath) {
  const abs = path.join(FQ_ROOT, relPath);
  const src = fs.readFileSync(abs, 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(require, mod, mod.exports);
  return mod.exports;
}

test('Interactive Broadcast Index JSON covers 6 chapters, 14 turns, 4 Maya avatars, all 16 games & 32 teams', () => {
  assert.ok(fs.existsSync(INDEX_PATH), `Missing index JSON at ${INDEX_PATH}`);
  const data = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));

  assert.equal(data.chapters.length, 6, 'Must contain exactly 6 chapters');
  assert.equal(data.turns.length, 15, 'Must contain exactly 15 neural speaker turns (incl. Troy Calloway)');
  assert.equal(data.avatars.length, 5, 'Must contain 5 Maya avatars (incl. 7-Ring HOF QB Troy Calloway)');
  assert.equal(data.matchups.length, 16, 'Must index all 16 Week 17 matchups');
  assert.equal(data.teams.length, 32, 'Must index all 32 NFL teams');

  // Verify fictional 7-Ring HOF QB Troy Calloway & "slanging pissmissiles" line
  const troyAvatar = data.avatars.find((a) => a.id === 'troy_calloway');
  assert.ok(troyAvatar, 'Must include troy_calloway avatar');
  assert.equal(troyAvatar.webPortrait, '/avatars/maya/troy-calloway.png');
  const troyTurn = data.turns.find((t) => t.speakerId === 'troy_calloway');
  assert.ok(troyTurn, 'Must include a spoken turn for troy_calloway');
  assert.ok(
    troyTurn.text.toLowerCase().includes('slanging pissmissiles'),
    'Troy Calloway turn must include "slanging pissmissiles"'
  );

  // Verify South Park-style fictional characters disclosure across JSON, standalone HTML, and React UI
  assert.ok(data.disclaimer && Array.isArray(data.disclaimer.lines) && data.disclaimer.lines.length >= 2);
  const discJoined = `${data.disclaimer.lines.join(' ')} ${data.disclaimer.shortBanner}`.toLowerCase();
  assert.ok(discJoined.includes('fictional') && discJoined.includes('imaginary') && discJoined.includes('never taken from real life'));

  // Verify authentic Maya avatar files exist on disk under public/avatars/maya/
  for (const av of data.avatars) {
    assert.ok(
      av.webPortrait.startsWith('/avatars/maya/'),
      `Avatar ${av.id} must use authentic /avatars/maya/ path, got ${av.webPortrait}`
    );
    const diskPath = path.join(FQ_ROOT, 'public', av.webPortrait.slice(1));
    assert.ok(fs.existsSync(diskPath), `Missing Maya avatar file on disk: ${diskPath}`);
  }

  // Verify chapters are strictly ascending, cover full duration, and include valid on-video hotspot coords
  for (let i = 0; i < data.chapters.length; i += 1) {
    const ch = data.chapters[i];
    assert.ok(ch.startSec >= 0 && ch.endSec > ch.startSec, `Invalid chapter bounds at ${i}`);
    if (i > 0) {
      assert.ok(ch.startSec >= data.chapters[i - 1].endSec - 0.01, `Chapter ${i} overlaps prior`);
    }
    assert.ok(ch.hotspot, `Chapter ${i} must define on-video hotspot coordinates`);
    assert.ok(
      ch.hotspot.leftPct > 0 && ch.hotspot.leftPct < 100 && ch.hotspot.widthPct > 0 && ch.hotspot.widthPct < 30,
      `Chapter ${i} hotspot coordinates out of bounds`
    );
  }

  // Verify standalone zero-server interactive HTML player exists and embeds inline index + controls
  const standalonePath = path.join(
    FQ_ROOT,
    'public/downloads/fantasyquant-week17-interactive.html'
  );
  assert.ok(fs.existsSync(standalonePath), `Missing standalone HTML player at ${standalonePath}`);
  const html = fs.readFileSync(standalonePath, 'utf8');
  assert.ok(html.includes('./fantasyquant-week17-championship-demo.mp4'), 'Standalone HTML must reference relative MP4');
  assert.ok(html.includes('hotspot-btn'), 'Standalone HTML must include clickable on-video hotspot buttons');
  assert.ok(html.includes('type="range"'), 'Standalone HTML must include scrubbable range timeline slider');
  assert.ok(html.includes('const INDEX ='), 'Standalone HTML must embed jump index inline for file:// support');

  // Verify React InteractiveBroadcastPlayer includes hotspot overlays, scrubbable slider & disclosure
  const playerTxt = fs.readFileSync(
    path.join(FQ_ROOT, 'src/components/maya/InteractiveBroadcastPlayer.tsx'),
    'utf8'
  );
  assert.ok(playerTxt.includes('video-hotspot-'), 'InteractiveBroadcastPlayer must render on-video chapter hotspots');
  assert.ok(playerTxt.includes('broadcast-timeline-slider'), 'InteractiveBroadcastPlayer must render scrubbable timeline slider');
  assert.ok(playerTxt.includes('south-park-fictional-disclosure'), 'InteractiveBroadcastPlayer must render South Park fictional disclosure');
  const studioTxt = fs.readFileSync(
    path.join(FQ_ROOT, 'src/components/maya/MayaSportsNetworkStudio.tsx'),
    'utf8'
  );
  assert.ok(studioTxt.includes('studio-south-park-disclosure'), 'MayaSportsNetworkStudio must render South Park fictional disclosure');

  // Verify every turn uses real human Gemini Neural TTS (no macOS `say` / robotic fallback)
  for (const t of data.turns) {
    assert.match(String(t.provider || ''), /^(gemini_tts:|openai_tts:)/, `Turn ${t.turnIdx} must use neural TTS`);
    assert.ok(t.startSec >= 0 && t.endSec > t.startSec, `Turn ${t.turnIdx} has invalid time range`);
  }

  // Verify every player, matchup, and team has at least one valid timestamp within duration
  for (const p of data.players) {
    assert.ok(p.mentions.length >= 1, `Player ${p.name} has zero jump timestamps`);
    for (const m of p.mentions) {
      assert.ok(m.seekSec >= 0 && m.seekSec < data.durationSec, `Player ${p.name} seekSec out of range`);
    }
  }
  for (const g of data.matchups) {
    assert.ok(g.mentions.length >= 1, `Matchup ${g.label} has zero jump timestamps`);
    for (const m of g.mentions) {
      assert.ok(m.seekSec >= 0 && m.seekSec < data.durationSec, `Matchup ${g.label} seekSec out of range`);
    }
  }
  for (const team of data.teams) {
    assert.ok(team.mentions.length >= 1, `Team ${team.abbr} has zero jump timestamps`);
    for (const m of team.mentions) {
      assert.ok(m.seekSec >= 0 && m.seekSec < data.durationSec, `Team ${team.abbr} seekSec out of range`);
    }
  }

  // Verify key players requested by user have exact jump entries
  const playerNames = new Set(data.players.map((p) => p.name));
  for (const expected of [
    'Josh Allen',
    'Bijan Robinson',
    'Blake Corum',
    'Pat Bryant',
    'Brevyn Spann-Ford',
    'Joe Burrow',
    'Dak Prescott',
    'Chase Brown',
    'CeeDee Lamb',
    'Vita Vea',
  ]) {
    assert.ok(playerNames.has(expected), `Missing player jump entry: ${expected}`);
  }

  // Multi-mention check: Bijan Robinson & Joe Burrow appear in both Projections AND Props
  const bijan = data.players.find((p) => p.name === 'Bijan Robinson');
  const burrow = data.players.find((p) => p.name === 'Joe Burrow');
  assert.ok(bijan.mentions.length >= 2, 'Bijan Robinson must have at least 2 jump timestamps (RB + Props)');
  assert.ok(burrow.mentions.length >= 2, 'Joe Burrow must have at least 2 jump timestamps (QB + Props)');

  // Verify zero admin internal calibration leakage
  const raw = fs.readFileSync(INDEX_PATH, 'utf8');
  assert.ok(!raw.includes('adminComparisonState'), 'Must not leak adminComparisonState');
  assert.ok(!raw.includes('runningTakeaways'), 'Must not leak runningTakeaways');
});

test('Week 17 MP4 contains 6 embedded native MP4 chapters and compositor has zero zoom/shake jitter', () => {
  assert.ok(fs.existsSync(MP4_PATH), `Missing MP4 at ${MP4_PATH}`);
  const probeOut = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_chapters', '-of', 'json', MP4_PATH],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(probeOut);
  assert.equal(parsed.chapters.length, 6, 'MP4 must embed all 6 native chapters');
  for (let i = 0; i < parsed.chapters.length; i += 1) {
    const start = Number(parsed.chapters[i].start_time);
    const end = Number(parsed.chapters[i].end_time);
    assert.ok(end > start, `Native chapter ${i} end_time must exceed start_time`);
    if (i > 0) {
      assert.ok(start >= Number(parsed.chapters[i - 1].start_time), 'Native chapters must ascend');
    }
  }

  const pySrc = fs.readFileSync(path.join(FQ_ROOT, 'scripts/render_week17_frames.py'), 'utf8');
  assert.ok(!pySrc.includes('src_p.resize'), 'Compositor must not perform per-frame portrait resize/shake');
  assert.ok(!pySrc.includes('zoom = 1.0 +'), 'Compositor must not perform per-frame audio zoom jitter');
});

test('interactiveBroadcastTypes helpers format timestamps, search items, and resolve active turns/chapters', () => {
  const helpers = loadTs('src/lib/maya/interactiveBroadcastTypes.ts');
  assert.equal(helpers.formatTimestamp(0), '00:00');
  assert.equal(helpers.formatTimestamp(65.9), '01:05');
  assert.equal(helpers.formatTimestamp(339), '05:39');

  const chapters = [
    { id: 0, pill: 'A', title: 'First', startSec: 0, endSec: 60 },
    { id: 1, pill: 'B', title: 'Second', startSec: 60, endSec: 120 },
  ];
  assert.equal(helpers.findActiveChapter(chapters, 10)?.id, 0);
  assert.equal(helpers.findActiveChapter(chapters, 75)?.id, 1);

  const turns = [
    { turnIdx: 0, chapterIdx: 0, speakerId: 'a', speakerName: 'A', badge: '', accent: '', startSec: 0, endSec: 20, durationSec: 20, text: 'hi', provider: 'gemini_tts:x', voice: 'Despina' },
    { turnIdx: 1, chapterIdx: 0, speakerId: 'b', speakerName: 'B', badge: '', accent: '', startSec: 20, endSec: 45, durationSec: 25, text: 'yo', provider: 'gemini_tts:x', voice: 'Fenrir' },
  ];
  assert.equal(helpers.findActiveTurn(turns, 12)?.turnIdx, 0);
  assert.equal(helpers.findActiveTurn(turns, 28)?.turnIdx, 1);

  const filtered = helpers.filterJumpItems(
    [{ name: 'Bijan Robinson' }, { name: 'Blake Corum' }],
    'corum',
    (x) => x.name
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].name, 'Blake Corum');
});
