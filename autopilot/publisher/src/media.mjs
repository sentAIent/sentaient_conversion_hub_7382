import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import sharp from 'sharp';
import ffmpegStatic from 'ffmpeg-static';
import { PUBLISHER_ROOT, REPO_ROOT } from './env.mjs';
import { synthesizeMultiVoiceSegments, synthesizeSpeechSegment } from './maya-voice.mjs';
import { buildOmnichannelExportKit, buildSubtitleCues } from './channel-kit.mjs';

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

function buildOverlaySvg({ width, height, brand, angle, format, avatar, hook, subline }) {
  const accent = brand.accentHex || '#00D4FF';
  const isVertical = height > width;
  const isLandscape = width > height;
  const badgeText = escapeXml(format?.badge || angle?.badge || 'LIVE ON WEB NOW • NO APP STORE WAIT');
  const brandLabel = escapeXml(brand.name.toUpperCase());
  const hookLines = wrapLines(hook, isLandscape ? 32 : isVertical ? 19 : 22, 3).map(escapeXml);
  const taglineLines = wrapLines(subline || brand.tagline, isLandscape ? 54 : isVertical ? 34 : 38, 2).map(escapeXml);
  const shortUrl = escapeXml(brand.webUrl.replace(/^https?:\/\//, ''));
  const avatarName = escapeXml(avatar?.shortName || 'Maya AI');
  const avatarRole = escapeXml(avatar?.roleTitle || 'AI Studio Presenter');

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
  <text x="${width / 2}" y="${ctaY + 39}" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="26" font-weight="800" fill="#05070E">USE IN BROWSER TODAY • SIGN UP FREE</text>
  <text x="${width / 2}" y="${ctaY + 72}" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="22" font-weight="600" fill="#05070E">${shortUrl}  |  sentaient.com/register</text>
</svg>`);
}

async function renderBrandedImage({ width, height, brand, angle, format, avatar, hook, subline, heroRelPath, outPath }) {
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
      input: buildOverlaySvg({ width, height, brand, angle, format, avatar, hook, subline }),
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

async function compileKenBurnsVideo({ framePath, audioPath, durationSec, width, height, outPath }) {
  const totalFrames = Math.max(150, Math.round(durationSec * 30));
  const upW = Math.round(width * 1.07);
  const upH = Math.round(height * 1.07);
  await execFileAsync(ffmpegStatic, [
    '-y',
    '-loop', '1',
    '-i', framePath,
    '-i', audioPath,
    '-filter_complex',
    `[0:v]scale=${upW}:${upH},zoompan=z='min(zoom+0.0004,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${width}x${height}:fps=30,format=yuv420p[v]`,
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
  ]);
}

async function compileMultiFrameVideo({ segments, audioPath, width, height, outPath }) {
  const inputs = [];
  const filters = [];
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const dur = Math.max(1.5, Number(seg.durationSec) || 4);
    inputs.push('-loop', '1', '-t', String(dur), '-i', seg.framePath);
    filters.push(`[${i}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p,setsar=1[v${i}]`);
  }
  const audioInputIdx = segments.length;
  inputs.push('-i', audioPath);
  const concatLabels = segments.map((_, i) => `[v${i}]`).join('');
  const filterComplex = `${filters.join(';')};${concatLabels}concat=n=${segments.length}:v=1:a=0[vout]`;

  await execFileAsync(ffmpegStatic, [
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
  ]);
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
}) {
  const outDir = path.join(PUBLISHER_ROOT, 'output', runId);
  fs.mkdirSync(outDir, { recursive: true });

  const formatId = format?.id || 'vertical_avatar_reel';
  const cardPath = path.join(outDir, `${brand.id}_card.png`);
  const videoPath = path.join(outDir, `${brand.id}_vertical.mp4`);
  let landscapeVideoPath = null;
  let squareVideoPath = null;
  const carouselPaths = [];
  let podcastAudioPath = null;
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
    });
    durationSec = voiceBundle.totalDurationSec;
    voiceProvider = voiceBundle.provider;
    usedFallbackAudio = voiceBundle.usedFallbackAudio;
    subtitles = voiceBundle.segments.flatMap((s) =>
      buildSubtitleCues(`${s.speakerName}: ${s.text}`, s.startSec, s.endSec)
    );

    const landscapeSegments = [];
    const verticalSegments = [];
    for (let i = 0; i < voiceBundle.segments.length; i += 1) {
      const seg = voiceBundle.segments[i];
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
      landscapeSegments.push({ framePath: lFrame, durationSec: seg.durationSec });
      verticalSegments.push({ framePath: vFrame, durationSec: seg.durationSec });
    }

    landscapeVideoPath = path.join(outDir, `${brand.id}_council_16x9.mp4`);
    await compileMultiFrameVideo({
      segments: landscapeSegments,
      audioPath: voiceBundle.masterAudioPath,
      width: 1920,
      height: 1080,
      outPath: landscapeVideoPath,
    });
    await compileMultiFrameVideo({
      segments: verticalSegments,
      audioPath: voiceBundle.masterAudioPath,
      width: 1080,
      height: 1920,
      outPath: videoPath,
    });
  } else if (formatId === 'morning_podcast_briefing') {
    const voiceBundle = await synthesizeMultiVoiceSegments({
      segments: copy.podcastSegments || [],
      outDir,
      prefix: `${brand.id}_podcast`,
    });
    podcastAudioPath = voiceBundle.masterAudioPath;
    durationSec = voiceBundle.totalDurationSec;
    voiceProvider = voiceBundle.provider;
    usedFallbackAudio = voiceBundle.usedFallbackAudio;
    subtitles = voiceBundle.segments.flatMap((s) => buildSubtitleCues(s.text, s.startSec, s.endSec));

    const landscapeSegments = [];
    const verticalSegments = [];
    for (let i = 0; i < voiceBundle.segments.length; i += 1) {
      const seg = voiceBundle.segments[i];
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
        heroRelPath: heroAsset,
        outPath: vFrame,
      });
      landscapeSegments.push({ framePath: lFrame, durationSec: seg.durationSec });
      verticalSegments.push({ framePath: vFrame, durationSec: seg.durationSec });
    }

    landscapeVideoPath = path.join(outDir, `${brand.id}_podcast_16x9.mp4`);
    await compileMultiFrameVideo({
      segments: landscapeSegments,
      audioPath: voiceBundle.masterAudioPath,
      width: 1920,
      height: 1080,
      outPath: landscapeVideoPath,
    });
    await compileMultiFrameVideo({
      segments: verticalSegments,
      audioPath: voiceBundle.masterAudioPath,
      width: 1080,
      height: 1920,
      outPath: videoPath,
    });
  } else if (formatId === 'square_carousel_kit') {
    const audio = await synthesizeSpeechSegment({
      text: copy.voiceoverScript,
      voiceName: avatar?.voiceName || 'Aoede',
      voiceStylePrompt: avatar?.voiceStylePrompt || '',
      outBasePath: path.join(outDir, `${brand.id}_voice`),
    });
    durationSec = audio.durationSec;
    voiceProvider = audio.provider;
    usedFallbackAudio = audio.usedFallbackAudio;
    subtitles = buildSubtitleCues(copy.voiceoverScript, 0, durationSec);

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
        heroRelPath: (brand.heroAssets && brand.heroAssets[i % brand.heroAssets.length]) || heroAsset,
        outPath: slidePath,
      });
      carouselPaths.push(slidePath);
      squareSegments.push({ framePath: slidePath, durationSec: perSlideDur });
    }

    squareVideoPath = path.join(outDir, `${brand.id}_carousel_1x1.mp4`);
    await compileMultiFrameVideo({
      segments: squareSegments,
      audioPath: audio.audioPath,
      width: 1080,
      height: 1080,
      outPath: squareVideoPath,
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
      heroRelPath: heroAsset,
      outPath: verticalFrame,
    });
    await compileKenBurnsVideo({
      framePath: verticalFrame,
      audioPath: audio.audioPath,
      durationSec,
      width: 1080,
      height: 1920,
      outPath: videoPath,
    });
  } else {
    const audio = await synthesizeSpeechSegment({
      text: copy.voiceoverScript,
      voiceName: avatar?.voiceName || 'Aoede',
      voiceStylePrompt: avatar?.voiceStylePrompt || '',
      outBasePath: path.join(outDir, `${brand.id}_voice`),
    });
    durationSec = audio.durationSec;
    voiceProvider = audio.provider;
    usedFallbackAudio = audio.usedFallbackAudio;
    subtitles = buildSubtitleCues(copy.voiceoverScript, 0, durationSec);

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
      heroRelPath: heroAsset,
      outPath: verticalFrame,
    });
    await compileKenBurnsVideo({
      framePath: verticalFrame,
      audioPath: audio.audioPath,
      durationSec,
      width: 1080,
      height: 1920,
      outPath: videoPath,
    });

    if (formatId === 'landscape_spokesperson') {
      const landscapeFrame = path.join(outDir, `${brand.id}_frame_16x9.png`);
      landscapeVideoPath = path.join(outDir, `${brand.id}_spokesperson_16x9.mp4`);
      await renderBrandedImage({
        width: 1920,
        height: 1080,
        brand,
        angle,
        format,
        avatar,
        hook: copy.hook,
        subline: brand.tagline,
        heroRelPath: heroAsset,
        outPath: landscapeFrame,
      });
      await compileKenBurnsVideo({
        framePath: landscapeFrame,
        audioPath: audio.audioPath,
        durationSec,
        width: 1920,
        height: 1080,
        outPath: landscapeVideoPath,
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
    channelKitPath: channelKit.channelKitPath,
    durationSec,
    voiceProvider,
    usedFallbackAudio,
  };
}
