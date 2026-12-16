import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import sharp from 'sharp';
import ffmpegStatic from 'ffmpeg-static';
import { PUBLISHER_ROOT, REPO_ROOT } from './env.mjs';
import { synthesizeMultiVoiceSegments, synthesizeSpeechSegment } from './maya-voice.mjs';
import { buildOmnichannelExportKit, buildSubtitleCues } from './channel-kit.mjs';
import { buildKineticAssSubtitles, mixVoiceWithAmbientBed } from './captions-audio.mjs';
import { captureLiveWebBroll } from './broll-capture.mjs';
import { renderPhotorealisticAvatarVideo } from './live-avatar-render.mjs';
import { computeCouncilAvatarRect, renderLocal3dLipSyncSegments } from './avatar-3d-renderer.mjs';
import { localizeBannerText, resolveLanguage } from './localization.mjs';
import { resolveStoreMessaging } from './store-status.mjs';

const execFileAsync = promisify(execFile);

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text, maxCharsPerLine = 24, maxLines = 3) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

async function renderCircularAvatarBuffer(thumbRelPath, size, ringColor = '#38BDF8', dim = false) {
  const fullPath = thumbRelPath ? path.join(REPO_ROOT, thumbRelPath) : null;
  if (!fullPath || !fs.existsSync(fullPath)) return null;

  const innerSize = size - 12;
  const circleMask = Buffer.from(
    `<svg width="${innerSize}" height="${innerSize}" xmlns="http://www.w3.org/2000/svg"><circle cx="${innerSize / 2}" cy="${innerSize / 2}" r="${innerSize / 2}" fill="#fff"/></svg>`
  );

  let portrait = sharp(fullPath)
    .resize(innerSize, innerSize, { fit: 'cover', position: 'top' })
    .ensureAlpha();

  if (dim) {
    portrait = portrait.modulate({ brightness: 0.62, saturation: 0.75 });
  }

  const maskedPortrait = await portrait
    .composite([{ input: circleMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  const ringSvg = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 3}" fill="#070d1b" stroke="${escapeXml(ringColor)}" stroke-width="${dim ? 2 : 5}" stroke-opacity="${dim ? 0.35 : 0.95}"/>
    </svg>`
  );

  return sharp(ringSvg)
    .composite([{ input: maskedPortrait, top: 6, left: 6 }])
    .png()
    .toBuffer();
}

function buildOverlaySvg({ width, height, brand, angle, format, avatar, hook, subline, ctaBannerText, liveBadgeText }) {
  const accent = brand.accentHex || '#00D4FF';
  const isVertical = height > width;
  const isLandscape = width > height;
  const badgeText = escapeXml(format?.badge || liveBadgeText || angle?.badge || 'LIVE ON WEB NOW • NO APP STORE WAIT');
  const brandLabel = escapeXml(brand.name.toUpperCase());
  const hookLines = wrapLines(hook, isLandscape ? 32 : isVertical ? 19 : 22, 3).map(escapeXml);
  const taglineLines = wrapLines(subline || brand.tagline, isLandscape ? 54 : isVertical ? 34 : 38, 2).map(escapeXml);
  const shortUrl = escapeXml(brand.webUrl.replace(/^https?:\/\//, ''));
  const avatarName = escapeXml(avatar?.shortName || 'Maya AI');
  const avatarRole = escapeXml(avatar?.roleTitle || 'AI Studio Presenter');
  const safeCtaBanner = escapeXml(ctaBannerText || 'USE IN BROWSER TODAY • SIGN UP FREE');

  const padX = isLandscape ? 84 : 68;
  const badgeY = isLandscape ? 64 : isVertical ? 124 : 68;
  const hookStartY = isLandscape ? 520 : isVertical ? 1150 : 540;
  const lineHeight = isLandscape ? 74 : isVertical ? 80 : 62;
  const fontSize = isLandscape ? 62 : isVertical ? 66 : 52;
  const ctaY = height - (isLandscape ? 148 : isVertical ? 186 : 132);
  const lowerThirdY = hookStartY - 196;

  const hookSvg = hookLines
    .map(
      (line, idx) =>
        `<text x="${padX}" y="${hookStartY + idx * lineHeight}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="${fontSize}" font-weight="800" fill="#FFFFFF">${line}</text>`
    )
    .join('\n');

  const taglineY = hookStartY + hookLines.length * lineHeight + 20;
  const taglineSvg = taglineLines
    .map(
      (line, idx) =>
        `<text x="${padX}" y="${taglineY + idx * 40}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="28" font-weight="400" fill="#D5DCE8">${line}</text>`
    )
    .join('\n');

  return Buffer.from(`
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#05070E" stop-opacity="0.76"/>
      <stop offset="38%" stop-color="#05070E" stop-opacity="0.28"/>
      <stop offset="72%" stop-color="#05070E" stop-opacity="0.90"/>
      <stop offset="100%" stop-color="#05070E" stop-opacity="0.97"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#vignette)"/>
  <rect x="${padX}" y="${badgeY}" width="${Math.min(width - padX * 2, badgeText.length * 14 + 44)}" height="42" rx="21" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-width="2"/>
  <text x="${padX + 22}" y="${badgeY + 28}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="19" font-weight="700" letter-spacing="1.4" fill="${accent}">${badgeText}</text>

  ${avatar ? `
  <rect x="${padX + 128}" y="${lowerThirdY + 12}" width="${Math.min(440, Math.max(290, avatarName.length * 16 + 90))}" height="74" rx="14" fill="#070D1B" fill-opacity="0.88" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.5"/>
  <text x="${padX + 148}" y="${lowerThirdY + 42}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="#FFFFFF">${avatarName}</text>
  <text x="${padX + 148}" y="${lowerThirdY + 69}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="16" font-weight="600" fill="${accent}">${avatarRole} • Maya AI</text>
  ` : ''}

  <text x="${padX}" y="${hookStartY - 72}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="3" fill="${accent}">${brandLabel}</text>
  ${hookSvg}
  ${taglineSvg}

  <rect x="${padX}" y="${ctaY}" width="${width - padX * 2}" height="92" rx="18" fill="${accent}"/>
  <text x="${width / 2}" y="${ctaY + 39}" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="25" font-weight="800" fill="#05070E">${safeCtaBanner}</text>
  <text x="${width / 2}" y="${ctaY + 72}" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="22" font-weight="600" fill="#05070E">${shortUrl}  |  sentaient.com/register</text>
</svg>`);
}

async function renderBrandedImage({
  width,
  height,
  brand,
  angle,
  format,
  avatar,
  hook,
  subline,
  ctaBannerText,
  liveBadgeText,
  heroRelPath,
  outPath,
}) {
  const isVertical = height > width;
  const isLandscape = width > height;
  const padX = isLandscape ? 84 : 68;
  const heroPath = heroRelPath ? path.join(REPO_ROOT, heroRelPath) : null;
  const logoPath = brand.logoAsset ? path.join(REPO_ROOT, brand.logoAsset) : null;

  let base;
  if (heroPath && fs.existsSync(heroPath)) {
    base = sharp(heroPath).resize(width, height, { fit: 'cover', position: 'center' });
  } else {
    base = sharp({
      create: { width, height, channels: 4, background: brand.bgHex || '#05070E' },
    });
  }

  const composites = [
    {
      input: buildOverlaySvg({ width, height, brand, angle, format, avatar, hook, subline, ctaBannerText, liveBadgeText }),
      top: 0,
      left: 0,
    },
  ];

  if (logoPath && fs.existsSync(logoPath)) {
    const logoSize = isVertical ? 120 : 96;
    const logoBuf = await sharp(logoPath)
      .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    composites.push({
      input: logoBuf,
      top: isLandscape ? 54 : isVertical ? 112 : 58,
      left: width - padX - logoSize,
    });
  }

  if (avatar?.thumbAsset) {
    const hookStartY = isLandscape ? 520 : isVertical ? 1150 : 540;
    const avatarBuf = await renderCircularAvatarBuffer(avatar.thumbAsset, 112, brand.accentHex || '#38BDF8', false);
    if (avatarBuf) {
      composites.push({
        input: avatarBuf,
        top: hookStartY - 204,
        left: padX,
      });
    }
  }

  await base.composite(composites).png({ compressionLevel: 8 }).toFile(outPath);
  return outPath;
}

async function renderCouncilFrame({
  width,
  height,
  brand,
  councilRoster,
  activeSeatId,
  quoteText,
  heroRelPath,
  outPath,
}) {
  const accent = brand.accentHex || '#38BDF8';
  const isVertical = height > width;
  const heroPath = heroRelPath ? path.join(REPO_ROOT, heroRelPath) : null;

  const base = heroPath && fs.existsSync(heroPath)
    ? sharp(heroPath).resize(width, height, { fit: 'cover', position: 'center' }).modulate({ brightness: 0.38 })
    : sharp({ create: { width, height, channels: 4, background: '#050814' } });

  const padX = isVertical ? 56 : 76;
  const gridTop = isVertical ? 220 : 148;
  const colGap = 28;
  const rowGap = 24;
  const boxW = Math.floor((width - padX * 2 - colGap) / 2);
  const boxH = isVertical ? 440 : 280;
  const avatarSize = isVertical ? 190 : 144;

  const activeSeat = councilRoster.find((s) => s.seatId === activeSeatId) || councilRoster[0];
  const quoteLines = wrapLines(quoteText, isVertical ? 34 : 62, 3).map(escapeXml);
  const shortUrl = escapeXml(brand.webUrl.replace(/^https?:\/\//, ''));

  const seatCardsSvg = councilRoster
    .map((seat, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = padX + col * (boxW + colGap);
      const y = gridTop + row * (boxH + rowGap);
      const isSpeaking = seat.seatId === activeSeatId;
      return `
      <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="22" fill="#070D1B" fill-opacity="${isSpeaking ? 0.94 : 0.78}" stroke="${seat.accentHex}" stroke-width="${isSpeaking ? 3.5 : 1.5}" stroke-opacity="${isSpeaking ? 1 : 0.35}"/>
      <text x="${x + boxW / 2}" y="${y + boxH - 46}" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="#FFFFFF">${escapeXml(seat.avatar.shortName)}</text>
      <text x="${x + boxW / 2}" y="${y + boxH - 18}" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="1.2" fill="${seat.accentHex}">${escapeXml(seat.role.toUpperCase())}${isSpeaking ? ' • SPEAKING' : ''}</text>`;
    })
    .join('\n');

  const quoteBoxY = gridTop + boxH * 2 + rowGap + 28;
  const quoteBoxH = isVertical ? 260 : 148;
  const ctaY = height - (isVertical ? 148 : 112);

  const svgOverlay = Buffer.from(`
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="#040711" fill-opacity="0.58"/>
  <rect x="${padX}" y="${isVertical ? 82 : 52}" width="370" height="40" rx="20" fill="${accent}" fill-opacity="0.2" stroke="${accent}" stroke-width="2"/>
  <text x="${padX + 20}" y="${isVertical ? 109 : 79}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="18" font-weight="800" letter-spacing="1.4" fill="${accent}">MAYA 4-VOICE AI COUNCIL</text>
  <text x="${padX}" y="${isVertical ? 168 : 118}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="${isVertical ? 40 : 34}" font-weight="800" fill="#FFFFFF">${escapeXml(brand.name)} Live Web Debate</text>

  ${seatCardsSvg}

  <rect x="${padX}" y="${quoteBoxY}" width="${width - padX * 2}" height="${quoteBoxH}" rx="20" fill="#070D1B" fill-opacity="0.95" stroke="${activeSeat.accentHex}" stroke-width="2.5"/>
  <text x="${padX + 28}" y="${quoteBoxY + 38}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="${activeSeat.accentHex}">${escapeXml(activeSeat.avatar.shortName.toUpperCase())} (${escapeXml(activeSeat.role.toUpperCase())})</text>
  ${quoteLines
    .map(
      (line, idx) =>
        `<text x="${padX + 28}" y="${quoteBoxY + 80 + idx * 36}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="${isVertical ? 26 : 24}" font-weight="500" fill="#F8FAFC">${line}</text>`
    )
    .join('\n')}

  <rect x="${padX}" y="${ctaY}" width="${width - padX * 2}" height="76" rx="16" fill="${accent}"/>
  <text x="${width / 2}" y="${ctaY + 34}" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="#05070E">USE IN BROWSER TODAY • SIGN UP FREE</text>
  <text x="${width / 2}" y="${ctaY + 61}" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="18" font-weight="600" fill="#05070E">${shortUrl}  |  sentaient.com/register</text>
</svg>`);

  const composites = [{ input: svgOverlay, top: 0, left: 0 }];

  for (let idx = 0; idx < councilRoster.length; idx += 1) {
    const seat = councilRoster[idx];
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = padX + col * (boxW + colGap) + Math.floor((boxW - avatarSize) / 2);
    const y = gridTop + row * (boxH + rowGap) + 22;
    const isSpeaking = seat.seatId === activeSeatId;
    const avatarBuf = await renderCircularAvatarBuffer(seat.avatar.thumbAsset, avatarSize, seat.accentHex, !isSpeaking);
    if (avatarBuf) {
      composites.push({ input: avatarBuf, top: y, left: x });
    }
  }

  await base.composite(composites).png({ compressionLevel: 8 }).toFile(outPath);
  return outPath;
}

async function compileKenBurnsVideo({
  framePath,
  audioPath,
  durationSec,
  width,
  height,
  outPath,
  assPath = null,
  brollPath = null,
  avatarVideoPath = null,
  outDir = null,
}) {
  const totalFrames = Math.max(150, Math.round(durationSec * 30));
  const upW = Math.round(width * 1.07);
  const upH = Math.round(height * 1.07);
  const hasAss = Boolean(assPath && fs.existsSync(assPath));
  const hasBroll = Boolean(brollPath && fs.existsSync(brollPath));
  const hasAvatarVid = Boolean(avatarVideoPath && fs.existsSync(avatarVideoPath));
  const assBasename = hasAss ? path.basename(assPath) : '';

  const buildArgs = ({ includeAss, includeBroll, includeAvatar }) => {
    const inputs = ['-y', '-loop', '1', '-i', framePath, '-i', audioPath];
    let chain = `[0:v]scale=${upW}:${upH},zoompan=z='min(zoom+0.0004,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${width}x${height}:fps=30,format=yuv420p`;
    let currentLabel = 'bg';
    let nextInputIdx = 2;

    if (includeAvatar || includeBroll) {
      chain += `[${currentLabel}]`;
    }

    if (includeAvatar) {
      inputs.push('-i', avatarVideoPath);
      const isWide = width > height;
      const avW = isWide ? 500 : includeBroll ? 470 : 580;
      const avX = isWide ? width - avW - 84 : includeBroll ? 68 : Math.round((width - avW) / 2);
      const avY = isWide ? 180 : 215;
      const outLabel = `bg_av`;
      chain += `;[${nextInputIdx}:v]scale=${avW}:-2,format=yuv420p[av];[${currentLabel}][av]overlay=${avX}:${avY}:shortest=1[${outLabel}]`;
      currentLabel = outLabel;
      nextInputIdx += 1;
    }

    if (includeBroll) {
      inputs.push('-stream_loop', '-1', '-i', brollPath);
      const pipW = Math.round(width * (width > height ? 0.25 : includeAvatar ? 0.36 : 0.38));
      const pipX = width - pipW - (width > height ? 72 : 56);
      const pipY = width > height ? 175 : 230;
      const outLabel = 'bg_pip';
      chain += `;[${nextInputIdx}:v]scale=${pipW}:-2,format=yuv420p[pip];[${currentLabel}][pip]overlay=${pipX}:${pipY}[${outLabel}]`;
      currentLabel = outLabel;
      nextInputIdx += 1;
    }

    if (includeAss) {
      if (includeAvatar || includeBroll) {
        chain += `;[${currentLabel}]ass=${assBasename}[v]`;
      } else {
        chain += `,ass=${assBasename}[v]`;
      }
    } else if (includeAvatar || includeBroll) {
      chain += `;[${currentLabel}]null[v]`;
    } else {
      chain += `[v]`;
    }

    return [
      ...inputs,
      '-filter_complex', chain,
      '-map', '[v]',
      '-map', '1:a:0',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-t', String(durationSec),
      '-shortest',
      '-movflags', '+faststart',
      outPath,
    ];
  };

  try {
    await execFileAsync(
      ffmpegStatic,
      buildArgs({ includeAss: hasAss, includeBroll: hasBroll, includeAvatar: hasAvatarVid }),
      { cwd: outDir || path.dirname(outPath) }
    );
    return { captionsBurned: hasAss, brollComposited: hasBroll, avatarComposited: hasAvatarVid };
  } catch (err) {
    if (hasAss || hasBroll || hasAvatarVid) {
      console.warn(`[Media] FFmpeg filter fallback triggered (${err.message}); retrying base Ken Burns render.`);
      await execFileAsync(ffmpegStatic, buildArgs({ includeAss: false, includeBroll: false, includeAvatar: false }));
    } else {
      throw err;
    }
    return { captionsBurned: false, brollComposited: false, avatarComposited: false };
  }
}

async function compileMultiFrameVideo({
  segments,
  audioPath,
  width,
  height,
  outPath,
  assPath = null,
  outDir = null,
}) {
  const hasAss = Boolean(assPath && fs.existsSync(assPath));
  const assBasename = hasAss ? path.basename(assPath) : '';
  const anyAvatarOverlay = segments.some((s) => s.avatarVideoPath && fs.existsSync(s.avatarVideoPath));

  const buildArgs = ({ includeAss, includeAvatar }) => {
    const inputs = [];
    const filters = [];
    let inputIdx = 0;

    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      const dur = Math.max(1.5, Number(seg.durationSec) || 4);
      const baseIdx = inputIdx;
      inputs.push('-loop', '1', '-t', String(dur), '-i', seg.framePath);
      inputIdx += 1;

      if (includeAvatar && seg.avatarVideoPath && fs.existsSync(seg.avatarVideoPath) && seg.avatarRect) {
        const avIdx = inputIdx;
        inputs.push('-i', seg.avatarVideoPath);
        inputIdx += 1;
        const { x, y, w } = seg.avatarRect;
        filters.push(`[${baseIdx}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p,setsar=1[b${i}]`);
        filters.push(`[${avIdx}:v]scale=${w}:-2,fps=30,format=yuv420p[av${i}]`);
        filters.push(`[b${i}][av${i}]overlay=${x}:${y}:shortest=1,format=yuv420p,setsar=1[v${i}]`);
      } else {
        filters.push(`[${baseIdx}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p,setsar=1[v${i}]`);
      }
    }

    const audioInputIdx = inputIdx;
    inputs.push('-i', audioPath);
    const concatLabels = segments.map((_, i) => `[v${i}]`).join('');
    let filterComplex = `${filters.join(';')};${concatLabels}concat=n=${segments.length}:v=1:a=0`;
    if (includeAss) {
      filterComplex += `,ass=${assBasename}`;
    }
    filterComplex += `[vout]`;

    return [
      '-y',
      ...inputs,
      '-filter_complex',
      filterComplex,
      '-map', '[vout]',
      '-map', `${audioInputIdx}:a:0`,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      '-movflags', '+faststart',
      outPath,
    ];
  };

  try {
    await execFileAsync(ffmpegStatic, buildArgs({ includeAss: hasAss, includeAvatar: anyAvatarOverlay }), {
      cwd: outDir || path.dirname(outPath),
    });
    return { captionsBurned: hasAss, avatarComposited: anyAvatarOverlay };
  } catch (err) {
    if (hasAss || anyAvatarOverlay) {
      console.warn(`[Media] Multi-frame filter fallback (${err.message}); retrying base compile.`);
      await execFileAsync(ffmpegStatic, buildArgs({ includeAss: false, includeAvatar: false }));
      return { captionsBurned: false, avatarComposited: false };
    }
    throw err;
  }
}

/**
 * Generates native Maya Avatar media assets across all 6 content formats plus
 * an omnichannel export kit (subtitles.srt, email HTML, blog iframe, Reddit Markdown, Icebreaker payload).
 */
export async function generateCampaignMedia({
  brand,
  angle,
  format,
  avatar,
  councilRoster,
  copy,
  heroAsset,
  runId,
  lang = 'en',
  storeMessaging = null,
  enableCaptions = true,
  enableMusicDucking = true,
  enableBroll = false,
  enableLiveAvatar = true,
  enableLocal3d = true,
}) {
  const outDir = path.join(PUBLISHER_ROOT, 'output', runId);
  fs.mkdirSync(outDir, { recursive: true });

  const resolvedLang = typeof lang === 'string' ? resolveLanguage(lang) : resolveLanguage(lang?.code);
  const resolvedStore = storeMessaging || resolveStoreMessaging(brand);
  const ctaBannerText = localizeBannerText(resolvedLang, resolvedStore);
  const liveBadgeText = resolvedStore.mode !== 'web_only_pending' ? resolvedStore.badgeSuffix : resolvedLang.liveBadge;

  const formatId = format?.id || 'vertical_avatar_reel';
  const cardPath = path.join(outDir, `${brand.id}_card.png`);
  const videoPath = path.join(outDir, `${brand.id}_vertical.mp4`);
  let landscapeVideoPath = null;
  let squareVideoPath = null;
  const carouselPaths = [];
  let podcastAudioPath = null;
  let assPath = null;
  let brollPath = null;
  let brollMode = 'disabled';
  let avatarRenderMode = 'studio_portrait';
  let lipSyncTimelinePath = null;
  let lipSyncSpeechIslands = 0;
  let musicDucked = false;
  let captionsBurned = false;
  let durationSec = 14;
  let voiceProvider = 'silent_aac';
  let usedFallbackAudio = true;
  let subtitles = [];

  await renderBrandedImage({
    width: 1080,
    height: 1350,
    brand,
    angle,
    format,
    avatar,
    hook: copy.hook,
    subline: brand.tagline,
    ctaBannerText,
    liveBadgeText,
    heroRelPath: heroAsset,
    outPath: cardPath,
  });

  if (formatId === 'four_voice_council') {
    const roster = councilRoster || [];
    const segPayload = (copy.councilSegments || []).map((seg, idx) => ({
      ...seg,
      voiceName: seg.voiceName || roster[idx]?.avatar?.voiceName || 'Aoede',
      voiceStylePrompt: seg.voiceStylePrompt || roster[idx]?.avatar?.voiceStylePrompt || '',
    }));

    const voiceBundle = await synthesizeMultiVoiceSegments({
      segments: segPayload,
      outDir,
      prefix: `${brand.id}_council`,
      lang: resolvedLang,
    });
    durationSec = voiceBundle.totalDurationSec;
    voiceProvider = voiceBundle.provider;
    usedFallbackAudio = voiceBundle.usedFallbackAudio;
    subtitles = voiceBundle.segments.flatMap((s) =>
      buildSubtitleCues(`${s.speakerName}: ${s.text}`, s.startSec, s.endSec)
    );

    let masterAudio = voiceBundle.masterAudioPath;
    if (enableMusicDucking && !usedFallbackAudio) {
      const mixed = await mixVoiceWithAmbientBed({
        voiceAudioPath: masterAudio,
        durationSec,
        musicMood: brand.musicMood || 'executive',
        outPath: path.join(outDir, `${brand.id}_council_ducked.m4a`),
      });
      masterAudio = mixed.audioPath;
      musicDucked = mixed.musicDucked;
    }

    const councilTimelineFile = path.join(outDir, `${brand.id}_lipsync_timeline.json`);
    const council3d =
      enableLiveAvatar && enableLocal3d
        ? await renderLocal3dLipSyncSegments({
            segments: voiceBundle.segments.map((seg, idx) => ({
              avatar: roster[idx]?.avatar || avatar,
              speakerName: seg.speakerName,
              text: seg.text,
              audioPath: seg.audioPath,
              durationSec: seg.durationSec,
              outPath: path.join(outDir, `${brand.id}_council_seg_${idx}_3d.mp4`),
            })),
            brand,
            width: 320,
            height: 320,
            fps: 30,
            timelineOutPath: councilTimelineFile,
          }).catch(() => ({ rendered: false, provider: 'studio_portrait', segmentResults: [] }))
        : { rendered: false, provider: 'studio_portrait', segmentResults: [] };

    avatarRenderMode = council3d.provider;
    if (fs.existsSync(councilTimelineFile)) lipSyncTimelinePath = councilTimelineFile;
    lipSyncSpeechIslands = council3d.totalSpeechIslands || 0;

    const landscapeSegments = [];
    const verticalSegments = [];
    for (let i = 0; i < voiceBundle.segments.length; i += 1) {
      const seg = voiceBundle.segments[i];
      const seatIndex = Math.max(0, roster.findIndex((r) => r.seatId === seg.seatId));
      const avSegPath = council3d.rendered ? council3d.segmentResults?.[i]?.outPath : null;
      const lFrame = path.join(outDir, `${brand.id}_council_16x9_${i}.png`);
      const vFrame = path.join(outDir, `${brand.id}_council_9x16_${i}.png`);
      await renderCouncilFrame({
        width: 1920,
        height: 1080,
        brand,
        councilRoster: roster,
        activeSeatId: seg.seatId,
        quoteText: seg.text,
        heroRelPath: heroAsset,
        outPath: lFrame,
      });
      await renderCouncilFrame({
        width: 1080,
        height: 1920,
        brand,
        councilRoster: roster,
        activeSeatId: seg.seatId,
        quoteText: seg.text,
        heroRelPath: heroAsset,
        outPath: vFrame,
      });
      landscapeSegments.push({
        framePath: lFrame,
        durationSec: seg.durationSec,
        avatarVideoPath: avSegPath,
        avatarRect: computeCouncilAvatarRect({ width: 1920, height: 1080, seatIndex }),
      });
      verticalSegments.push({
        framePath: vFrame,
        durationSec: seg.durationSec,
        avatarVideoPath: avSegPath,
        avatarRect: computeCouncilAvatarRect({ width: 1080, height: 1920, seatIndex }),
      });
    }

    landscapeVideoPath = path.join(outDir, `${brand.id}_council_16x9.mp4`);
    await compileMultiFrameVideo({
      segments: landscapeSegments,
      audioPath: masterAudio,
      width: 1920,
      height: 1080,
      outPath: landscapeVideoPath,
      outDir,
    });
    await compileMultiFrameVideo({
      segments: verticalSegments,
      audioPath: masterAudio,
      width: 1080,
      height: 1920,
      outPath: videoPath,
      outDir,
    });
  } else if (formatId === 'morning_podcast_briefing') {
    const voiceBundle = await synthesizeMultiVoiceSegments({
      segments: copy.podcastSegments || [],
      outDir,
      prefix: `${brand.id}_podcast`,
      lang: resolvedLang,
    });
    durationSec = voiceBundle.totalDurationSec;
    voiceProvider = voiceBundle.provider;
    usedFallbackAudio = voiceBundle.usedFallbackAudio;
    subtitles = voiceBundle.segments.flatMap((s) => buildSubtitleCues(s.text, s.startSec, s.endSec));

    let masterAudio = voiceBundle.masterAudioPath;
    if (enableMusicDucking && !usedFallbackAudio) {
      const mixed = await mixVoiceWithAmbientBed({
        voiceAudioPath: masterAudio,
        durationSec,
        musicMood: brand.musicMood || 'warm',
        outPath: path.join(outDir, `${brand.id}_podcast_ducked.m4a`),
      });
      masterAudio = mixed.audioPath;
      musicDucked = mixed.musicDucked;
    }
    podcastAudioPath = masterAudio;

    const podTimelineFile = path.join(outDir, `${brand.id}_lipsync_timeline.json`);
    const pod3d =
      enableLiveAvatar && enableLocal3d
        ? await renderLocal3dLipSyncSegments({
            segments: voiceBundle.segments.map((seg, idx) => ({
              avatar,
              speakerName: avatar?.shortName || 'Maya AI',
              text: seg.text,
              audioPath: seg.audioPath,
              durationSec: seg.durationSec,
              outPath: path.join(outDir, `${brand.id}_podcast_seg_${idx}_3d.mp4`),
            })),
            brand,
            width: 580,
            height: 660,
            fps: 30,
            timelineOutPath: podTimelineFile,
          }).catch(() => ({ rendered: false, provider: 'studio_portrait', segmentResults: [] }))
        : { rendered: false, provider: 'studio_portrait', segmentResults: [] };

    avatarRenderMode = pod3d.provider;
    if (fs.existsSync(podTimelineFile)) lipSyncTimelinePath = podTimelineFile;
    lipSyncSpeechIslands = pod3d.totalSpeechIslands || 0;

    const landscapeSegments = [];
    const verticalSegments = [];
    for (let i = 0; i < voiceBundle.segments.length; i += 1) {
      const seg = voiceBundle.segments[i];
      const avSegPath = pod3d.rendered ? pod3d.segmentResults?.[i]?.outPath : null;
      const lFrame = path.join(outDir, `${brand.id}_podcast_16x9_${i}.png`);
      const vFrame = path.join(outDir, `${brand.id}_podcast_9x16_${i}.png`);
      await renderBrandedImage({
        width: 1920,
        height: 1080,
        brand,
        angle,
        format,
        avatar,
        hook: seg.title || copy.hook,
        subline: seg.text,
        ctaBannerText,
        liveBadgeText,
        heroRelPath: heroAsset,
        outPath: lFrame,
      });
      await renderBrandedImage({
        width: 1080,
        height: 1920,
        brand,
        angle,
        format,
        avatar,
        hook: seg.title || copy.hook,
        subline: seg.text,
        ctaBannerText,
        liveBadgeText,
        heroRelPath: heroAsset,
        outPath: vFrame,
      });
      landscapeSegments.push({
        framePath: lFrame,
        durationSec: seg.durationSec,
        avatarVideoPath: avSegPath,
        avatarRect: { x: 1336, y: 180, w: 500 },
      });
      verticalSegments.push({
        framePath: vFrame,
        durationSec: seg.durationSec,
        avatarVideoPath: avSegPath,
        avatarRect: { x: 250, y: 215, w: 580 },
      });
    }

    let assL = null;
    let assV = null;
    if (enableCaptions && subtitles.length > 0) {
      assL = path.join(outDir, `${brand.id}_podcast_16x9.ass`);
      assV = path.join(outDir, `${brand.id}_podcast_9x16.ass`);
      assPath = assV;
      fs.writeFileSync(assL, buildKineticAssSubtitles(subtitles, { width: 1920, height: 1080, accentHex: brand.accentHex }), 'utf-8');
      fs.writeFileSync(assV, buildKineticAssSubtitles(subtitles, { width: 1080, height: 1920, accentHex: brand.accentHex }), 'utf-8');
    }

    landscapeVideoPath = path.join(outDir, `${brand.id}_podcast_16x9.mp4`);
    await compileMultiFrameVideo({
      segments: landscapeSegments,
      audioPath: masterAudio,
      width: 1920,
      height: 1080,
      outPath: landscapeVideoPath,
      assPath: assL,
      outDir,
    });
    const podVert = await compileMultiFrameVideo({
      segments: verticalSegments,
      audioPath: masterAudio,
      width: 1080,
      height: 1920,
      outPath: videoPath,
      assPath: assV,
      outDir,
    });
    captionsBurned = podVert.captionsBurned;
  } else if (formatId === 'square_carousel_kit') {
    const audio = await synthesizeSpeechSegment({
      text: copy.voiceoverScript,
      voiceName: avatar?.voiceName || 'Aoede',
      voiceStylePrompt: avatar?.voiceStylePrompt || '',
      lang: resolvedLang,
      outBasePath: path.join(outDir, `${brand.id}_voice`),
    });
    durationSec = audio.durationSec;
    voiceProvider = audio.provider;
    usedFallbackAudio = audio.usedFallbackAudio;
    subtitles = buildSubtitleCues(copy.voiceoverScript, 0, durationSec);

    let masterAudio = audio.audioPath;
    if (enableMusicDucking && !usedFallbackAudio) {
      const mixed = await mixVoiceWithAmbientBed({
        voiceAudioPath: masterAudio,
        durationSec,
        musicMood: brand.musicMood || 'warm',
        outPath: path.join(outDir, `${brand.id}_voice_ducked.m4a`),
      });
      masterAudio = mixed.audioPath;
      musicDucked = mixed.musicDucked;
    }

    const slides = copy.carouselSlides || [];
    const perSlideDur = Math.max(2, Math.round((durationSec / Math.max(1, slides.length)) * 100) / 100);
    const squareSegments = [];

    for (let i = 0; i < slides.length; i += 1) {
      const slide = slides[i];
      const slidePath = path.join(outDir, `${brand.id}_carousel_slide_${i + 1}.png`);
      await renderBrandedImage({
        width: 1080,
        height: 1080,
        brand,
        angle,
        format: { ...format, badge: slide.eyebrow },
        avatar: i === 0 ? avatar : null,
        hook: slide.headline,
        subline: slide.body,
        ctaBannerText,
        liveBadgeText,
        heroRelPath: (brand.heroAssets && brand.heroAssets[i % brand.heroAssets.length]) || heroAsset,
        outPath: slidePath,
      });
      carouselPaths.push(slidePath);
      squareSegments.push({ framePath: slidePath, durationSec: perSlideDur });
    }

    let assSq = null;
    let assV = null;
    if (enableCaptions && subtitles.length > 0) {
      assSq = path.join(outDir, `${brand.id}_carousel_1x1.ass`);
      assV = path.join(outDir, `${brand.id}_captions.ass`);
      assPath = assV;
      fs.writeFileSync(assSq, buildKineticAssSubtitles(subtitles, { width: 1080, height: 1080, accentHex: brand.accentHex }), 'utf-8');
      fs.writeFileSync(assV, buildKineticAssSubtitles(subtitles, { width: 1080, height: 1920, accentHex: brand.accentHex }), 'utf-8');
    }

    squareVideoPath = path.join(outDir, `${brand.id}_carousel_1x1.mp4`);
    await compileMultiFrameVideo({
      segments: squareSegments,
      audioPath: masterAudio,
      width: 1080,
      height: 1080,
      outPath: squareVideoPath,
      assPath: assSq,
      outDir,
    });

    const verticalFrame = path.join(outDir, `${brand.id}_frame_9x16.png`);
    await renderBrandedImage({
      width: 1080,
      height: 1920,
      brand,
      angle,
      format,
      avatar,
      hook: copy.hook,
      subline: brand.tagline,
      ctaBannerText,
      liveBadgeText,
      heroRelPath: heroAsset,
      outPath: verticalFrame,
    });
    const kbRes = await compileKenBurnsVideo({
      framePath: verticalFrame,
      audioPath: masterAudio,
      durationSec,
      width: 1080,
      height: 1920,
      outPath: videoPath,
      assPath: assV,
      outDir,
    });
    captionsBurned = kbRes.captionsBurned;
  } else {
    const audio = await synthesizeSpeechSegment({
      text: copy.voiceoverScript,
      voiceName: avatar?.voiceName || 'Aoede',
      voiceStylePrompt: avatar?.voiceStylePrompt || '',
      lang: resolvedLang,
      outBasePath: path.join(outDir, `${brand.id}_voice`),
    });
    durationSec = audio.durationSec;
    voiceProvider = audio.provider;
    usedFallbackAudio = audio.usedFallbackAudio;
    subtitles = buildSubtitleCues(copy.voiceoverScript, 0, durationSec);

    let masterAudio = audio.audioPath;
    if (enableMusicDucking && !usedFallbackAudio) {
      const mixed = await mixVoiceWithAmbientBed({
        voiceAudioPath: masterAudio,
        durationSec,
        musicMood: brand.musicMood || 'warm',
        outPath: path.join(outDir, `${brand.id}_voice_ducked.m4a`),
      });
      masterAudio = mixed.audioPath;
      musicDucked = mixed.musicDucked;
    }

    const timelineFile = path.join(outDir, `${brand.id}_lipsync_timeline.json`);
    const local3dFile = path.join(outDir, `${brand.id}_avatar_3d_lipsync.mp4`);
    const liveAttempt = enableLiveAvatar
      ? await renderPhotorealisticAvatarVideo({
          scriptText: copy.voiceoverScript,
          audioPath: audio.audioPath,
          durationSec,
          avatar,
          brand,
          aspectRatio: '9:16',
          outPath: videoPath,
          local3dOutPath: local3dFile,
          timelineOutPath: timelineFile,
          enableLocal3d,
        })
      : { rendered: false, isFullFrame: false, provider: 'studio_portrait' };

    avatarRenderMode = liveAttempt.provider;
    if (fs.existsSync(timelineFile)) lipSyncTimelinePath = timelineFile;
    lipSyncSpeechIslands = liveAttempt.speechIslandsCount || liveAttempt.lipSyncTrack?.speechIslandsCount || 0;
    const avatarVideoPath = !liveAttempt.isFullFrame && liveAttempt.rendered ? liveAttempt.avatarVideoPath : null;

    if (!liveAttempt.rendered || !liveAttempt.isFullFrame) {
      if (enableBroll) {
        const brollRes = await captureLiveWebBroll({
          brand,
          outDir,
          durationSec: Math.min(10, durationSec),
          enabled: true,
        });
        brollPath = brollRes.brollPath;
        brollMode = brollRes.mode;
      }

      let assV = null;
      if (enableCaptions && subtitles.length > 0) {
        assV = path.join(outDir, `${brand.id}_captions.ass`);
        assPath = assV;
        fs.writeFileSync(assV, buildKineticAssSubtitles(subtitles, { width: 1080, height: 1920, accentHex: brand.accentHex }), 'utf-8');
      }

      const verticalFrame = path.join(outDir, `${brand.id}_frame_9x16.png`);
      await renderBrandedImage({
        width: 1080,
        height: 1920,
        brand,
        angle,
        format,
        avatar,
        hook: copy.hook,
        subline: brand.tagline,
        ctaBannerText,
        liveBadgeText,
        heroRelPath: heroAsset,
        outPath: verticalFrame,
      });
      const kbRes = await compileKenBurnsVideo({
        framePath: verticalFrame,
        audioPath: masterAudio,
        durationSec,
        width: 1080,
        height: 1920,
        outPath: videoPath,
        assPath: assV,
        brollPath,
        avatarVideoPath,
        outDir,
      });
      captionsBurned = kbRes.captionsBurned;
    }

    if (formatId === 'landscape_spokesperson') {
      const landscapeFrame = path.join(outDir, `${brand.id}_frame_16x9.png`);
      landscapeVideoPath = path.join(outDir, `${brand.id}_spokesperson_16x9.mp4`);
      let assL = null;
      if (enableCaptions && subtitles.length > 0) {
        assL = path.join(outDir, `${brand.id}_captions_16x9.ass`);
        fs.writeFileSync(assL, buildKineticAssSubtitles(subtitles, { width: 1920, height: 1080, accentHex: brand.accentHex }), 'utf-8');
      }
      await renderBrandedImage({
        width: 1920,
        height: 1080,
        brand,
        angle,
        format,
        avatar,
        hook: copy.hook,
        subline: brand.tagline,
        ctaBannerText,
        liveBadgeText,
        heroRelPath: heroAsset,
        outPath: landscapeFrame,
      });
      await compileKenBurnsVideo({
        framePath: landscapeFrame,
        audioPath: masterAudio,
        durationSec,
        width: 1920,
        height: 1080,
        outPath: landscapeVideoPath,
        assPath: assL,
        brollPath,
        avatarVideoPath,
        outDir,
      });
    }
  }

  const channelKit = buildOmnichannelExportKit({
    brand,
    avatar,
    format,
    copy,
    media: { durationSec, cardPath, videoPath, landscapeVideoPath, squareVideoPath, carouselPaths },
    subtitles,
    lang: resolvedLang.code,
    outDir,
  });

  return {
    outDir,
    formatId,
    cardPath,
    videoPath,
    landscapeVideoPath,
    squareVideoPath,
    carouselPaths,
    podcastAudioPath,
    srtPath: channelKit.srtPath,
    assPath,
    brollPath,
    brollMode,
    lipSyncTimelinePath,
    lipSyncSpeechIslands,
    channelKitPath: channelKit.channelKitPath,
    durationSec,
    voiceProvider,
    avatarRenderMode,
    musicDucked,
    captionsBurned,
    usedFallbackAudio,
  };
}
