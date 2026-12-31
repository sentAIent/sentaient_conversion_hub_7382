import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import ffmpegStatic from 'ffmpeg-static';

const execFileAsync = promisify(execFile);

export function formatAssTimestamp(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const totalCs = Math.round(safe * 100);
  const hours = Math.floor(totalCs / 360000);
  const minutes = Math.floor((totalCs % 360000) / 6000);
  const secs = Math.floor((totalCs % 6000) / 100);
  const cs = totalCs % 100;
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function hexToAssColor(hex = '#00D4FF', alpha = '00') {
  const clean = String(hex || '#00D4FF').replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, 'F').slice(0, 6);
  const r = full.slice(0, 2);
  const g = full.slice(2, 4);
  const b = full.slice(4, 6);
  return `&H${alpha}${b}${g}${r}`.toUpperCase();
}

export function escapeAssFilterPath(filePath) {
  return String(filePath || '')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'");
}

/**
 * Generates an ASS subtitle script with word-by-word `\kf` karaoke highlights
 * positioned cleanly inside mobile social safe zones (above CTA & below top badge).
 */
export function buildKineticAssSubtitles(
  cues,
  { width = 1080, height = 1920, accentHex = '#00D4FF', alignment = 2 } = {}
) {
  const isVertical = height > width;
  const isLandscape = width > height;
  const fontSize = isVertical ? 40 : isLandscape ? 46 : 44;
  const marginV = isVertical ? 492 : isLandscape ? 125 : 150;
  const marginL = isVertical ? 72 : 96;
  const marginR = isVertical ? 204 : 96;

  // In ASS, PrimaryColour fills as karaoke sweeps; SecondaryColour is pre-fill base text.
  const highlightPrimary = hexToAssColor(accentHex, '00');
  const whiteSecondary = '&H00FFFFFF';
  const outlineColor = '&H00080C18';
  const backColor = '&HB005070E';

  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: ${width}
PlayResY: ${height}
ScaledBorderAndShadow: yes
WrapStyle: 1

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: MayaKinetic,DejaVu Sans,${fontSize},${highlightPrimary},${whiteSecondary},${outlineColor},${backColor},1,0,0,0,100,100,0,0,3,3,0,${alignment},${marginL},${marginR},${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = (cues || [])
    .map((cue) => {
      const start = formatAssTimestamp(cue.startSec);
      const end = formatAssTimestamp(Math.max((cue.startSec || 0) + 0.35, cue.endSec || 1));
      const clean = String(cue.text || '').replace(/[{}]/g, '').replace(/\r?\n/g, ' ').trim();
      const words = clean.split(/\s+/).filter(Boolean);
      if (words.length === 0) return null;

      const totalCs = Math.max(20, Math.round((Math.max(0.3, (cue.endSec || 1) - (cue.startSec || 0))) * 100));
      const totalChars = words.reduce((s, w) => s + w.length, 0) || 1;
      let assigned = 0;
      const tagged = words
        .map((w, idx) => {
          const share = idx === words.length - 1
            ? Math.max(8, totalCs - assigned)
            : Math.max(8, Math.round((w.length / totalChars) * totalCs));
          assigned += share;
          return `{\\kf${share}}${w}`;
        })
        .join(' ');

      return `Dialogue: 0,${start},${end},MayaKinetic,,0,0,0,,${tagged}`;
    })
    .filter(Boolean)
    .join('\n');

  return `${header}${events}\n`;
}

/**
 * Generates an ambient synth bed tailored to the brand mood and sidechain-ducks
 * it automatically whenever Maya or council voices speak.
 */
export async function mixVoiceWithAmbientBed({
  voiceAudioPath,
  durationSec = 15,
  musicMood = 'warm',
  outPath,
}) {
  if (!voiceAudioPath || !fs.existsSync(voiceAudioPath)) {
    return { audioPath: voiceAudioPath, musicDucked: false };
  }

  const moodExprMap = {
    gamma: '0.32*sin(2*PI*200*t)+0.32*sin(2*PI*240*t)+0.16*sin(2*PI*400*t)',
    pulse: '0.35*sin(2*PI*130.81*t)+0.28*sin(2*PI*196.00*t)+0.18*sin(2*PI*261.63*t)*(0.6+0.4*sin(2*PI*2*t))',
    cinematic: '0.38*sin(2*PI*98.00*t)+0.30*sin(2*PI*146.83*t)+0.22*sin(2*PI*220.00*t)',
    executive: '0.34*sin(2*PI*110.00*t)+0.30*sin(2*PI*164.81*t)+0.20*sin(2*PI*246.94*t)',
    warm: '0.35*sin(2*PI*146.83*t)+0.28*sin(2*PI*220.00*t)+0.22*sin(2*PI*293.66*t)',
  };
  const expr = moodExprMap[musicMood] || moodExprMap.warm;
  const safeDur = Math.max(2, Number(durationSec) || 15);
  const fadeOutStart = Math.max(0.5, safeDur - 0.9);

  const filterComplex = [
    `[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[v_sc][v_mix]`,
    `aevalsrc='${expr}':s=48000:c=stereo:d=${safeDur},lowpass=f=820,afade=t=in:d=0.6,afade=t=out:st=${fadeOutStart}:d=0.85,volume=0.055[bed]`,
    `[bed][v_sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=320[ducked]`,
    `[v_mix][ducked]amix=inputs=2:duration=first:normalize=0[aout]`,
  ].join(';');

  try {
    await execFileAsync(ffmpegStatic, [
      '-y',
      '-i', voiceAudioPath,
      '-filter_complex', filterComplex,
      '-map', '[aout]',
      '-c:a', 'aac',
      '-b:a', '192k',
      outPath,
    ]);
    return { audioPath: outPath, musicDucked: true };
  } catch (err) {
    console.warn(`[CaptionsAudio] Ambient ducking skipped (${err.message}); using dry voice audio.`);
    return { audioPath: voiceAudioPath, musicDucked: false };
  }
}
