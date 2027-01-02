#!/usr/bin/env node
/**
 * Synthesizes 100% REAL human-grade Neural TTS voice tracks for the
 * FantasyQuant Championship Week 17 Multi-Avatar Demo Video.
 *
 * Provider waterfall (ZERO robotic macOS `say` / google-tts fallbacks!):
 *   1. Gemini Neural TTS: gemini-2.5-flash-preview-tts -> gemini-3.1-flash-tts-preview
 *   2. OpenAI Neural TTS: gpt-4o-mini-tts -> tts-1-hd
 *
 * Run standalone (needs outbound HTTPS to generativelanguage.googleapis.com):
 *   node fantasy-quant/scripts/synth-week17-neural-voices.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const SCRATCH_DIR = path.resolve(
  process.env.FQ_DEMO_SCRATCH_DIR ||
    '/Users/ute/.gemini/antigravity/brain/79aad91a-08e7-4088-ad79-d1dd7582b109/scratch/week17-demo'
);
const OUT_DIR = path.join(SCRATCH_DIR, 'neural_audio');
const FFPROBE = require(path.join(REPO_ROOT, 'autopilot/publisher/node_modules/ffprobe-static')).path;

fs.mkdirSync(OUT_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Load API keys quietly from local .env files (NEVER print key values!)
// ---------------------------------------------------------------------------
function readEnvKey(filePath, keyName) {
  if (!fs.existsSync(filePath)) return '';
  const txt = fs.readFileSync(filePath, 'utf8');
  for (const line of txt.split(/\r?\n/)) {
    const m = line.match(new RegExp(`^\\s*${keyName}\\s*=\\s*(.+)\\s*$`));
    if (m) return m[1].trim().replace(/^['"]|['"]$/g, '');
  }
  return '';
}

const GEMINI_API_KEY =
  process.env.GEMINI_API_KEY ||
  readEnvKey(path.join(REPO_ROOT, 'fantasy-quant/.env.local'), 'GEMINI_API_KEY') ||
  readEnvKey(path.join(REPO_ROOT, 'autopilot/publisher/.env'), 'GEMINI_API_KEY') ||
  readEnvKey(path.join(REPO_ROOT, '.env.local'), 'GEMINI_API_KEY');

const OPENAI_API_KEY =
  process.env.OPENAI_API_KEY ||
  readEnvKey(path.join(REPO_ROOT, 'fantasy-quant/.env.local'), 'OPENAI_API_KEY') ||
  readEnvKey(path.join(REPO_ROOT, 'autopilot/publisher/.env'), 'OPENAI_API_KEY') ||
  readEnvKey(path.join(REPO_ROOT, '.env'), 'VITE_OPENAI_API_KEY');

if (!GEMINI_API_KEY && !OPENAI_API_KEY) {
  console.error('[NeuralTTS] FATAL: No GEMINI_API_KEY or OPENAI_API_KEY found in local env files.');
  process.exit(1);
}

console.log(
  `[NeuralTTS] Providers available -> Gemini: ${Boolean(GEMINI_API_KEY)} | OpenAI: ${Boolean(OPENAI_API_KEY)}`
);

// ---------------------------------------------------------------------------
// Cast -> Distinct Real Human Neural Voices
// ---------------------------------------------------------------------------
export const NEURAL_VOICE_MAP = {
  maya_vance: { geminiVoice: 'Despina', openAiVoice: 'nova', role: 'Chief Quant' },
  darius_knox: { geminiVoice: 'Fenrir', openAiVoice: 'onyx', role: 'Ex-All-Pro LB' },
  troy_calloway: { geminiVoice: 'Orus', openAiVoice: 'ash', role: '7-Ring HOF QB' },
  camille_hart: { geminiVoice: 'Laomedeia', openAiVoice: 'shimmer', role: 'Weather & Injury' },
  viktor_kaine: { geminiVoice: 'Charon', openAiVoice: 'echo', role: 'Sharp Props Desk' },
};

// ---------------------------------------------------------------------------
// Natural, Conversational Championship Week 17 Broadcast Script (14 turns)
// Written for real human sports-desk cadence, contractions & rhythm.
// Every single stat matches FantasyQuant's live verified Week 17 engines.
// ---------------------------------------------------------------------------
export const WEEK17_BROADCAST_TURNS = [
  // Ch 1: Key Data & Analytics
  {
    chapterIdx: 0,
    speakerId: 'maya_vance',
    text: `Welcome back to the FantasyQuant Championship Week 17 Desk! If you're playing for a title this weekend, throw those season-long rankings in the trash. Tonight comes down to three real edges: our seven-box injury audit, effective defense rank shifts, and live stadium wind vectors.`,
  },
  {
    chapterIdx: 0,
    speakerId: 'camille_hart',
    text: `And Maya, three outdoor spots jump right off the radar. Philly at San Francisco is looking ugly — steady rain at 75 percent with 16 mile per hour SSE winds gusting to 21. Minnesota at the Jets brings 15 mile per hour MetLife winds gusting to 22, and Detroit at Chicago drops to 29 degrees with a 10.4 mile per hour crosswind.`,
  },
  {
    chapterIdx: 0,
    speakerId: 'darius_knox',
    text: `Now stack the trench injuries right on top of that wind! Tampa loses Vita Vea, Josiah Trotter, and Antoine Winfield Junior — that drops their effective run defense from number 5 all the way to 23. Baltimore's missing its whole secondary, sliding from 14 to 28. And after Samaje Perine exploded for 166 yards, our hot-hand guardrail flags serious committee risk on Chase Brown.`,
  },

  // Ch 2: QBs & RBs
  {
    chapterIdx: 1,
    speakerId: 'maya_vance',
    text: `Let's run through our top Week 17 quarterbacks in four-point passing formats. Josh Allen sits at the very top at 24.1 points against Miami with 41 rushing yards baked in. Jayden Daniels is second at 21.4, Joe Burrow third at 21.3 with 293 passing yards, Dak Prescott fourth at 19.9 indoors, and Patrick Mahomes and Trevor Lawrence are dead even at 19.0.`,
  },
  {
    chapterIdx: 1,
    speakerId: 'troy_calloway',
    text: `Hold on Maya — let me jump in from the quarterback chair, because the film on Josh Allen and Joe Burrow this week is ridiculous. Give Josh Allen clean pockets in Miami and he is going to be out there slanging pissmissiles all afternoon — and with Baltimore missing its whole secondary, Joe Burrow is about to be slanging pissmissiles right over the top for 293-plus yards!`,
  },
  {
    chapterIdx: 1,
    speakerId: 'darius_knox',
    text: `At running back, it's Bijan Robinson leading the charge at 20.9 PPR inside the Atlanta dome against New Orleans' 31st-ranked run defense. Christian McCaffrey and Javonte Williams share 19.8, Kenneth Walker and James Cook hit 19.6, and Ashton Jeanty cracks the top six at 19.1. Oh — and don't sleep on Blake Corum at 16.2 pounding that banged-up Bucs front!`,
  },

  // Ch 3: WRs & TEs
  {
    chapterIdx: 2,
    speakerId: 'maya_vance',
    text: `Wide receiver is where the audit really earns its keep. Pat Bryant headlines our active board at 18.7 PPR against New England's depleted pass defense. Behind him: Parker Washington at 17.6, Ja'Marr Chase at 17.3, Malik Nabers at 16.2, Tre Tucker at 16.0, and Khalil Shakir at 15.9. Just watch CeeDee Lamb at 17.1 — he's DNP Wednesday in concussion protocol.`,
  },
  {
    chapterIdx: 2,
    speakerId: 'viktor_kaine',
    text: `Tight end is the cleanest roster-audit win of the week. We pulled Jake Ferguson and Luke Schoonmaker right off the board since both are done for the season. That vaults Brevyn Spann-Ford straight to TE1 at 11.8 PPR on a 90 percent snap share inside AT&T Stadium. Then you've got Brenton Strange at 11.4, Mike Gesicki at 11.3, Dalton Kincaid at 11.0, and Cole Kmet and Isaiah Likely tied at 10.5.`,
  },

  // Ch 4: Games 1–8
  {
    chapterIdx: 3,
    speakerId: 'viktor_kaine',
    text: `Now every single Week 17 game, starting with the first eight. Thursday night kicks off Baltimore at Cincinnati, Bengals minus 8.5 with a 51.5 total — both stay a pass inside our threshold. Saturday gives us Washington at Jacksonville, Jags minus 7, then Kansas City at the Chargers in SoFi Dome where our fair line makes the Chiefs minus 8.1.`,
  },
  {
    chapterIdx: 3,
    speakerId: 'camille_hart',
    text: `Sunday early opens with Saints at Falcons in the dome, Seattle at Carolina with a 9.4 mile per hour crosswind, and Indy at Cleveland in crisp 31-degree air. Our lone active edge in this half is Giants at Cowboys OVER 53.5 at plus 1.95 percent EV — we've got a 55-point dome shootout. Buffalo at Miami wraps the block with the Bills minus 14.5 in an 18-gust ESE breeze.`,
  },

  // Ch 5: Games 9–16
  {
    chapterIdx: 4,
    speakerId: 'camille_hart',
    text: `Back half of the slate, and this is where the weather prints money. Minnesota at the Jets fires an active UNDER 37.5 at plus 3.95 percent EV in gusty 15 mile per hour MetLife winds. Rams at Bucs sits at L.A. minus 3.5, Steelers head to Tennessee, and the Raiders draw Arizona indoors.`,
  },
  {
    chapterIdx: 4,
    speakerId: 'viktor_kaine',
    text: `Two more high-conviction Unders lock in late Sunday. Detroit at Chicago goes UNDER 51.5 at plus 2.24 percent in freezing 29-degree crosswinds. And our biggest edge of the whole week? Philly at San Francisco UNDER 44.5 at a massive plus 8.47 percent EV with a fair total of 40.7 in that Pacific storm. Sunday night is Denver at New England, and Monday closes with Houston at cold Lambeau Field.`,
  },

  // Ch 6: Player Props & Verdict
  {
    chapterIdx: 5,
    speakerId: 'viktor_kaine',
    text: `Six player props jump straight off our fair-line card. Joe Burrow OVER 268.5 pass yards with a 293 fair projection, Dak Prescott OVER 264.5 indoors at 284, and Bijan Robinson OVER 82.5 rushing projected at 95. Round it out with Blake Corum OVER 74.5 rushing, Pat Bryant OVER 68.5 receiving, and Brevyn Spann-Ford OVER 42.5 receiving.`,
  },
  {
    chapterIdx: 5,
    speakerId: 'darius_knox',
    text: `Just remember that Levi's Stadium storm rule! Stay away from deep passing overs in Philly at San Francisco, lean into the ground volume, and double-check those T-minus 90 minute inactives before you lock anything in.`,
  },
  {
    chapterIdx: 5,
    speakerId: 'maya_vance',
    text: `Every single projection, wind vector, injury gate, and prop card is live right now in FantasyQuant and Maya Sports Network. Trust the numbers, manage your variance, and go bring home that Week 17 championship!`,
  },
];

// ---------------------------------------------------------------------------
// PCM -> WAV wrapper & ffprobe duration check (same pattern as maya-voice.mjs)
// ---------------------------------------------------------------------------
function buildWavFromPcm(pcmBuffer, sampleRate = 24000, channels = 1, bitDepth = 16) {
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

function parseSampleRateFromMime(mimeType) {
  const match = String(mimeType || '').match(/rate=(\d+)/i);
  const parsed = match ? Number.parseInt(match[1], 10) : 24000;
  return Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000 ? parsed : 24000;
}

function probeDuration(filePath) {
  const out = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  const parsed = Number.parseFloat(out);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function isPlausibleDuration(text, dur) {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  if (!Number.isFinite(dur) || dur <= 0.5) return false;
  const minDur = Math.max(1.5, words / 4.6);
  const maxDur = Math.max(8.0, words / 1.15 + 3.5);
  return dur >= minDur && dur <= maxDur;
}

function cleanSpokenText(text) {
  return String(text || '')
    .replace(/\bpissmissiles\b/gi, 'piss missiles')
    .replace(/AT&T/g, 'A T and T')
    .replace(/O\/U/g, 'over under')
    .replace(/T-minus/g, 'T minus')
    .replace(/DNP/g, 'D N P')
    .replace(/SSE/g, 'south-southeast')
    .replace(/ESE/g, 'east-southeast')
    .replace(/WNW/g, 'west-northwest')
    .replace(/PPR/g, 'P P R')
    .replace(/TE1/g, 'tight end one')
    .replace(/EV/g, 'E V')
    .replace(/\s+/g, ' ')
    .trim();
}

const GEMINI_MODELS = ['gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview'];

async function tryGeminiTurn(spokenText, voiceName, outWavPath) {
  if (!GEMINI_API_KEY) return null;
  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('timeout'), 45000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        GEMINI_API_KEY
      )}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          // CRITICAL: spoken text ONLY (no stage directions / no systemInstruction)
          contents: [{ role: 'user', parts: [{ text: spokenText }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        console.warn(`[NeuralTTS] ${model} (${voiceName}) HTTP ${res.status}: ${body.slice(0, 180)}`);
        continue;
      }
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p) => p?.inlineData?.data);
      if (!audioPart?.inlineData?.data) {
        console.warn(`[NeuralTTS] ${model} returned no inline audio`);
        continue;
      }
      const rawMime = audioPart.inlineData.mimeType || 'audio/L16;rate=24000';
      const rawBuf = Buffer.from(audioPart.inlineData.data, 'base64');
      const hasRiff = rawBuf.length > 12 && rawBuf.slice(0, 4).toString('ascii') === 'RIFF';
      const wavBuf =
        !hasRiff && /L16|pcm|wav/i.test(rawMime)
          ? buildWavFromPcm(rawBuf, parseSampleRateFromMime(rawMime), 1, 16)
          : rawBuf;
      fs.writeFileSync(outWavPath, wavBuf);
      const durationSec = probeDuration(outWavPath);
      if (!isPlausibleDuration(spokenText, durationSec)) {
        console.warn(`[NeuralTTS] ${model} anomalous duration ${durationSec.toFixed(2)}s; retrying next model`);
        try {
          fs.unlinkSync(outWavPath);
        } catch {}
        continue;
      }
      return {
        path: outWavPath,
        durationSec: Number(durationSec.toFixed(3)),
        provider: `gemini_tts:${model}`,
        voice: voiceName,
      };
    } catch (err) {
      console.warn(`[NeuralTTS] ${model} error: ${err?.cause?.code || err?.message || err}`);
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function tryOpenAiTurn(spokenText, voiceName, outMp3Path) {
  if (!OPENAI_API_KEY || OPENAI_API_KEY.length < 30) return null;
  for (const model of ['gpt-4o-mini-tts', 'tts-1-hd']) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('timeout'), 35000);
    try {
      const payload = {
        model,
        voice: voiceName,
        input: spokenText,
        response_format: 'mp3',
      };
      if (model === 'gpt-4o-mini-tts') {
        payload.instructions =
          'Sound like a lively, natural, confident NFL studio broadcast analyst on prime-time sports TV. Crisp pacing, warm human energy, natural pauses.';
      }
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        console.warn(`[NeuralTTS] OpenAI ${model} (${voiceName}) HTTP ${res.status}: ${body.slice(0, 180)}`);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2000) continue;
      fs.writeFileSync(outMp3Path, buf);
      const durationSec = probeDuration(outMp3Path);
      if (!isPlausibleDuration(spokenText, durationSec)) {
        try {
          fs.unlinkSync(outMp3Path);
        } catch {}
        continue;
      }
      return {
        path: outMp3Path,
        durationSec: Number(durationSec.toFixed(3)),
        provider: `openai_tts:${model}`,
        voice: voiceName,
      };
    } catch (err) {
      console.warn(`[NeuralTTS] OpenAI ${model} error: ${err?.cause?.code || err?.message || err}`);
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function main() {
  const outJson = path.join(OUT_DIR, 'neural_manifest.json');
  const existingByKey = new Map();
  if (fs.existsSync(outJson)) {
    try {
      const prev = JSON.parse(fs.readFileSync(outJson, 'utf8'));
      for (const pt of prev.turns || []) {
        if (pt?.speakerId && pt?.text && pt?.audioPath && fs.existsSync(pt.audioPath)) {
          const key = `${pt.speakerId}::${pt.text}`;
          existingByKey.set(key, pt);
        }
      }
      console.log(`[NeuralTTS] Loaded ${existingByKey.size} reusable neural clips from existing manifest.`);
    } catch {}
  }

  const manifestOut = [];
  for (let i = 0; i < WEEK17_BROADCAST_TURNS.length; i += 1) {
    const turn = WEEK17_BROADCAST_TURNS[i];
    const vCfg = NEURAL_VOICE_MAP[turn.speakerId];
    const spoken = cleanSpokenText(turn.text);
    const cacheKey = `${turn.speakerId}::${turn.text}`;
    const prevHit = existingByKey.get(cacheKey);
    if (prevHit && /^(gemini_tts:|openai_tts:)/.test(String(prevHit.provider || ''))) {
      console.log(`[NeuralTTS] [${i + 1}/${WEEK17_BROADCAST_TURNS.length}] REUSE ${turn.speakerId} (${prevHit.provider}:${prevHit.voice}, ${prevHit.durationSec.toFixed(2)}s)`);
      manifestOut.push({
        turnIdx: i,
        chapterIdx: turn.chapterIdx,
        speakerId: turn.speakerId,
        text: turn.text,
        audioPath: prevHit.audioPath,
        durationSec: prevHit.durationSec,
        provider: prevHit.provider,
        voice: prevHit.voice,
      });
      continue;
    }

    const hash = crypto.createHash('sha1').update(cacheKey).digest('hex').slice(0, 8);
    const wavPath = path.join(OUT_DIR, `turn_${turn.speakerId}_${hash}.wav`);
    const mp3Path = path.join(OUT_DIR, `turn_${turn.speakerId}_${hash}.mp3`);

    console.log(`[NeuralTTS] [${i + 1}/${WEEK17_BROADCAST_TURNS.length}] SYNTH ${turn.speakerId} (${vCfg.geminiVoice})...`);
    let res = await tryGeminiTurn(spoken, vCfg.geminiVoice, wavPath);
    if (!res) {
      // Brief backoff retry once for transient 429/500 before trying OpenAI neural fallback
      await new Promise((r) => setTimeout(r, 1500));
      res = await tryGeminiTurn(spoken, vCfg.geminiVoice, wavPath);
    }
    if (!res) {
      res = await tryOpenAiTurn(spoken, vCfg.openAiVoice, mp3Path);
    }
    if (!res) {
      throw new Error(
        `All neural TTS providers failed on turn ${i} (${turn.speakerId}). Refusing robotic fallback!`
      );
    }
    console.log(`  -> OK ${res.provider}:${res.voice} (${res.durationSec.toFixed(2)}s)`);
    manifestOut.push({
      turnIdx: i,
      chapterIdx: turn.chapterIdx,
      speakerId: turn.speakerId,
      text: turn.text,
      audioPath: res.path,
      durationSec: res.durationSec,
      provider: res.provider,
      voice: res.voice,
    });
    // Small pacing gap so we stay comfortably inside Gemini TTS RPM limits
    if (i < WEEK17_BROADCAST_TURNS.length - 1) {
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  fs.writeFileSync(
    outJson,
    JSON.stringify(
      {
        generatedAtIso: new Date().toISOString(),
        totalTurns: manifestOut.length,
        totalSpeechSec: Number(manifestOut.reduce((s, t) => s + t.durationSec, 0).toFixed(2)),
        turns: manifestOut,
      },
      null,
      2
    ),
    'utf8'
  );
  console.log(`[NeuralTTS] SUCCESS! ${manifestOut.length}/${WEEK17_BROADCAST_TURNS.length} human neural voice tracks saved -> ${outJson}`);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isDirectRun) {
  main().catch((err) => {
    console.error('[NeuralTTS] FAILED:', err?.message || err);
    process.exit(1);
  });
}
