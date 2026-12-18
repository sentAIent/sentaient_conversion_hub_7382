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
import { captureLiveProductFrames, captureLiveWebBroll } from './broll-capture.mjs';
import { renderPhotorealisticAvatarVideo } from './live-avatar-render.mjs';
import { computeCouncilAvatarRect, renderLocal3dLipSyncSegments } from './avatar-3d-renderer.mjs';
import { resolveStudioEngine } from './studio-engines.mjs';
import { renderBroadcastStudioVideo } from './studio-video-engine.mjs';
import { runVisualQualityGate } from './visual-qa.mjs';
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

export function wrapLines(text, maxCharsPerLine = 24, maxLines = 3) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) {
        lines[lines.length - 1] = `${lines[lines.length - 1].slice(0, Math.max(4, maxCharsPerLine - 1)).trim()}…`;
        current = '';
        break;
      }
      current = word;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function getInitials(name = 'Maya AI') {
  const parts = String(name || 'Maya AI')
    .replace(/^(Dr\.?|Mr\.?|Ms\.?|Mrs\.?)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return String(parts[0] || 'MA').slice(0, 2).toUpperCase();
}

async function renderCircularAvatarBuffer(_thumbRelPath, size, ringColor = '#38BDF8', dim = false, avatarName = 'Maya AI') {
  const safeAccent = escapeXml(ringColor || '#38BDF8');
  const initials = escapeXml(getInitials(avatarName));
  const strokeOpacity = dim ? 0.35 : 0.95;
  const textOpacity = dim ? 0.55 : 0.98;
  const fontSize = Math.round(size * 0.34);

  const emblemSvg = Buffer.from(`
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="emblemGlow" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="${safeAccent}" stop-opacity="${dim ? 0.16 : 0.32}"/>
      <stop offset="65%" stop-color="#0B1428" stop-opacity="0.96"/>
      <stop offset="100%" stop-color="#050814" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 4}" fill="url(#emblemGlow)" stroke="${safeAccent}" stroke-width="${dim ? 2 : 4}" stroke-opacity="${strokeOpacity}"/>
  <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 11}" fill="none" stroke="#FFFFFF" stroke-opacity="0.10" stroke-width="1"/>
  <text x="${size / 2}" y="${Math.round(size / 2 + fontSize * 0.35)}" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="${fontSize}" font-weight="800" letter-spacing="1" fill="#FFFFFF" fill-opacity="${textOpacity}">${initials}</text>
  <circle cx="${Math.round(size * 0.78)}" cy="${Math.round(size * 0.78)}" r="${Math.max(4, Math.round(size * 0.065))}" fill="${safeAccent}" fill-opacity="${dim ? 0.45 : 1}"/>
</svg>`);

  return sharp(emblemSvg).png().toBuffer();
}

export function computeCardLayoutMetrics({
  width = 1080,
  height = 1350,
  hookLineCount = 2,
  taglineLineCount = 2,
} = {}) {
  const isLandscape = width > height;
  const isTallVertical = height > width && height / width >= 1.5;
  const padX = isLandscape ? 84 : 68;
  const badgeY = isLandscape ? 60 : isTallVertical ? 120 : 66;
  const footerH = 84;
  const footerY = height - (isTallVertical ? 148 : 112);

  const taglineFontSize = isLandscape ? 26 : isTallVertical ? 28 : 24;
  const taglineLineH = isLandscape ? 36 : isTallVertical ? 38 : 34;
  const gapFooterTagline = isTallVertical ? 38 : 26;
  const safeTagLines = Math.max(1, Number(taglineLineCount) || 1);
  const taglineBottomBaseline = footerY - gapFooterTagline;
  const taglineY = taglineBottomBaseline - (safeTagLines - 1) * taglineLineH;
  const taglineTop = taglineY - Math.round(taglineFontSize * 0.85);

  const hookFontSize = isLandscape ? 54 : isTallVertical ? 60 : 50;
  const hookLineH = isLandscape ? 66 : isTallVertical ? 72 : 60;
  const gapTaglineHook = isTallVertical ? 32 : 24;
  const safeHookLines = Math.max(1, Number(hookLineCount) || 1);
  const hookBottomBaseline = taglineTop - gapTaglineHook;
  const hookStartY = hookBottomBaseline - (safeHookLines - 1) * hookLineH;
  const hookTop = hookStartY - Math.round(hookFontSize * 0.85);

  const brandLabelY = hookTop - 22;
  const avatarSize = isTallVertical ? 104 : 96;
  const lowerThirdH = 74;
  const lowerThirdY = brandLabelY - 24 - lowerThirdH;
  const avatarTop = lowerThirdY - Math.round((avatarSize - lowerThirdH) / 2);

  return {
    isLandscape,
    isTallVertical,
    padX,
    badgeY,
    footerY,
    footerH,
    taglineFontSize,
    taglineLineH,
    taglineY,
    taglineTop,
    taglineBottomBaseline,
    hookFontSize,
    hookLineH,
    hookStartY,
    hookTop,
    hookBottomBaseline,
    brandLabelY,
    avatarSize,
    lowerThirdH,
    lowerThirdY,
    avatarTop,
  };
}

function getCardWrapLimits({ width, height }) {
  const isLandscape = width > height;
  const isTallVertical = height > width && height / width >= 1.5;
  return {
    hookChars: isLandscape ? 34 : isTallVertical ? 21 : 30,
    taglineChars: isLandscape ? 58 : isTallVertical ? 36 : 56,
  };
}

function sanitizeEditorialBadgeText(rawBadge, brandCategory) {
  const candidate = String(rawBadge || '').trim();
  if (!candidate || /\b(9:16|16:9|1:1|AVATAR REEL|CAROUSEL KIT)\b/i.test(candidate)) {
    return String(brandCategory || 'SENTAIENT ECOSYSTEM').toUpperCase().slice(0, 40);
  }
  return candidate.toUpperCase().slice(0, 44);
}

function buildOverlaySvg({ width, height, brand, angle, format, avatar, hook, subline, ctaBannerText, liveBadgeText }) {
  const accent = brand.accentHex || '#00D4FF';
  const wrapLimits = getCardWrapLimits({ width, height });
  const hookLines = wrapLines(hook, wrapLimits.hookChars, 3).map(escapeXml);
  const taglineLines = wrapLines(subline || brand.tagline, wrapLimits.taglineChars, 2).map(escapeXml);
  const layout = computeCardLayoutMetrics({
    width,
    height,
    hookLineCount: hookLines.length,
    taglineLineCount: taglineLines.length,
  });

  const badgeText = escapeXml(sanitizeEditorialBadgeText(liveBadgeText || angle?.badge, brand.category));
  const brandLabel = escapeXml(String(brand.name || 'SentAIent').toUpperCase());
  const shortUrl = escapeXml(String(brand.webUrl || 'https://sentaient.com').replace(/^https?:\/\//, ''));
  const avatarName = escapeXml(avatar?.shortName || 'Maya AI');
  const avatarRole = escapeXml(avatar?.roleTitle || 'AI Studio Presenter');
  const safeCtaBanner = escapeXml(ctaBannerText || 'EXPLORE LIVE IN BROWSER • LINK IN POST');
  const padX = layout.padX;

  const hookSvg = hookLines
    .map(
      (line, idx) =>
        `<text x="${padX}" y="${layout.hookStartY + idx * layout.hookLineH}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="${layout.hookFontSize}" font-weight="800" fill="#FFFFFF">${line}</text>`
    )
    .join('\n');

  const taglineSvg = taglineLines
    .map(
      (line, idx) =>
        `<text x="${padX}" y="${layout.taglineY + idx * layout.taglineLineH}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="${layout.taglineFontSize}" font-weight="400" fill="#D5DCE8">${line}</text>`
    )
    .join('\n');

  const pillX = avatar ? padX + layout.avatarSize + 16 : padX;

  return Buffer.from(`
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#05070E" stop-opacity="0.78"/>
      <stop offset="36%" stop-color="#05070E" stop-opacity="0.26"/>
      <stop offset="68%" stop-color="#05070E" stop-opacity="0.90"/>
      <stop offset="100%" stop-color="#05070E" stop-opacity="0.97"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#vignette)"/>
  <rect x="${padX}" y="${layout.badgeY}" width="${Math.min(width - padX * 2 - 150, badgeText.length * 13 + 44)}" height="40" rx="20" fill="#070D1B" fill-opacity="0.82" stroke="${accent}" stroke-width="1.8"/>
  <text x="${padX + 20}" y="${layout.badgeY + 26}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="17" font-weight="700" letter-spacing="1.2" fill="${accent}">${badgeText}</text>

  ${avatar ? `
  <rect x="${pillX}" y="${layout.lowerThirdY}" width="${Math.min(440, Math.max(290, avatarName.length * 16 + 90))}" height="${layout.lowerThirdH}" rx="14" fill="#070D1B" fill-opacity="0.90" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.5"/>
  <text x="${pillX + 18}" y="${layout.lowerThirdY + 30}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="#FFFFFF">${avatarName}</text>
  <text x="${pillX + 18}" y="${layout.lowerThirdY + 56}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="15" font-weight="600" fill="${accent}">${avatarRole} • Maya AI</text>
  ` : ''}

  <text x="${padX}" y="${layout.brandLabelY}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="${accent}">${brandLabel}</text>
  ${hookSvg}
  ${taglineSvg}

  <rect x="${padX}" y="${layout.footerY}" width="${width - padX * 2}" height="${layout.footerH}" rx="14" fill="#070D1B" fill-opacity="0.92" stroke="${accent}" stroke-opacity="0.48" stroke-width="1.5"/>
  <rect x="${padX}" y="${layout.footerY}" width="8" height="${layout.footerH}" rx="4" fill="${accent}"/>
  <text x="${padX + 28}" y="${layout.footerY + 35}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="20" font-weight="800" letter-spacing="0.8" fill="${accent}">${safeCtaBanner}</text>
  <text x="${padX + 28}" y="${layout.footerY + 64}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="20" font-weight="600" fill="#E2E8F0">${shortUrl}</text>
</svg>`);
}

export async function renderBrandedImage({
  width,
  height,
  brand,
  brandProfile = null,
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
  const mergedBrand = brandProfile
    ? {
        ...brand,
        accentHex: brandProfile?.theme?.accentHex || brand.accentHex,
        bgHex: brandProfile?.theme?.bgHex || brand.bgHex,
        logoAsset: brandProfile?.assets?.logoAsset || brand.logoAsset,
        category: brandProfile?.theme?.badgeText || brand.category,
      }
    : brand;
  const resolvedHeroRel = brandProfile?.assets?.heroAsset || heroRelPath;
  const resolvedBadge = brandProfile?.theme?.badgeText || liveBadgeText;
  const resolvedCtaBanner = brandProfile?.approvedCtas?.[0] || ctaBannerText;

  const wrapLimits = getCardWrapLimits({ width, height });
  const hookLines = wrapLines(hook, wrapLimits.hookChars, 3);
  const taglineLines = wrapLines(subline || mergedBrand.tagline, wrapLimits.taglineChars, 2);
  const layout = computeCardLayoutMetrics({
    width,
    height,
    hookLineCount: hookLines.length,
    taglineLineCount: taglineLines.length,
  });
  const padX = layout.padX;
  const heroPath = resolvedHeroRel ? path.join(REPO_ROOT, resolvedHeroRel) : null;
  const logoPath = mergedBrand.logoAsset ? path.join(REPO_ROOT, mergedBrand.logoAsset) : null;

  let base;
  if (heroPath && fs.existsSync(heroPath)) {
    base = sharp(heroPath).resize(width, height, { fit: 'cover', position: 'center' });
  } else {
    base = sharp({
      create: { width, height, channels: 4, background: mergedBrand.bgHex || '#05070E' },
    });
  }

  const composites = [
    {
      input: buildOverlaySvg({
        width,
        height,
        brand: mergedBrand,
        angle,
        format,
        avatar,
        hook,
        subline,
        ctaBannerText: resolvedCtaBanner,
        liveBadgeText: resolvedBadge,
      }),
      top: 0,
      left: 0,
    },
  ];

  if (logoPath && fs.existsSync(logoPath)) {
    const logoSize = layout.isTallVertical ? 96 : 82;
    const chipSize = logoSize + 18;
    const chipTop = layout.badgeY - 8;
    const chipLeft = width - padX - chipSize;
    const logoChipBg = Buffer.from(
      `<svg width="${chipSize}" height="${chipSize}" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="${chipSize - 2}" height="${chipSize - 2}" rx="18" fill="#070D1B" fill-opacity="0.88" stroke="${escapeXml(mergedBrand.accentHex || '#00D4FF')}" stroke-opacity="0.45" stroke-width="1.5"/></svg>`
    );
    const logoBuf = await sharp(logoPath)
      .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    composites.push({ input: logoChipBg, top: chipTop, left: chipLeft });
    composites.push({ input: logoBuf, top: chipTop + 9, left: chipLeft + 9 });
  }

  if (avatar) {
    const avatarBuf = await renderCircularAvatarBuffer(avatar.thumbAsset, layout.avatarSize, mergedBrand.accentHex || '#38BDF8', false, avatar.shortName);
    if (avatarBuf) {
      composites.push({
        input: avatarBuf,
        top: layout.avatarTop,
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

  <rect x="${padX}" y="${ctaY}" width="${width - padX * 2}" height="78" rx="14" fill="#070D1B" fill-opacity="0.92" stroke="${accent}" stroke-opacity="0.52" stroke-width="1.5"/>
  <rect x="${padX}" y="${ctaY}" width="8" height="78" rx="4" fill="${accent}"/>
  <text x="${padX + 28}" y="${ctaY + 34}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="20" font-weight="800" letter-spacing="0.8" fill="${accent}">EXPLORE LIVE IN BROWSER • NO DOWNLOAD</text>
  <text x="${padX + 28}" y="${ctaY + 61}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="19" font-weight="600" fill="#E2E8F0">${shortUrl}</text>
</svg>`);

  const composites = [{ input: svgOverlay, top: 0, left: 0 }];

  for (let idx = 0; idx < councilRoster.length; idx += 1) {
    const seat = councilRoster[idx];
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = padX + col * (boxW + colGap) + Math.floor((boxW - avatarSize) / 2);
    const y = gridTop + row * (boxH + rowGap) + 22;
    const isSpeaking = seat.seatId === activeSeatId;
    const avatarBuf = await renderCircularAvatarBuffer(seat.avatar.thumbAsset, avatarSize, seat.accentHex, !isSpeaking, seat.avatar.shortName);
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
  enableBroll = true,
  enableLiveAvatar = true,
  enableLocal3d = true,
  videoEngine = 'maya_studio_pbr',
  enableVisualQa = true,
  brandProfile = null,
}) {
  const outDir = path.join(PUBLISHER_ROOT, 'output', runId);
  fs.mkdirSync(outDir, { recursive: true });

  const resolvedLang = typeof lang === 'string' ? resolveLanguage(lang) : resolveLanguage(lang?.code);
  const resolvedStore = storeMessaging || resolveStoreMessaging(brand);
  const ctaBannerText = localizeBannerText(resolvedLang, resolvedStore);
  const liveBadgeText = resolvedStore.mode !== 'web_only_pending' ? resolvedStore.badgeSuffix : resolvedLang.liveBadge;
  const resolvedEngine = resolveStudioEngine({
    requestedEngine: videoEngine,
    enableLocal3d,
    enableVeo: process.env.AUTOPILOT_ENABLE_VEO === 'true',
  });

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
  let liveProductMode = 'disabled';
  let studioEngineUsed = resolvedEngine.id;
  const studioTier = resolvedEngine.tier;
  let visualQa = null;
  let avatarRenderMode = resolvedEngine.id;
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
    brandProfile,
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

    const isExplicitReadyPremium =
      resolvedEngine.tier === 'premium' && resolvedEngine.ready && enableLiveAvatar;

    if (isExplicitReadyPremium) {
      const liveAttempt = await renderPhotorealisticAvatarVideo({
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
      });
      avatarRenderMode = liveAttempt.provider;
      if (fs.existsSync(timelineFile)) lipSyncTimelinePath = timelineFile;
      lipSyncSpeechIslands = liveAttempt.speechIslandsCount || liveAttempt.lipSyncTrack?.speechIslandsCount || 0;
      if (liveAttempt.rendered && liveAttempt.isFullFrame) {
        studioEngineUsed = resolvedEngine.id;
      }
    }

    const needStudioRender = !isExplicitReadyPremium || !fs.existsSync(videoPath);
    if (needStudioRender) {
      const baseEngineId =
        resolvedEngine.tier === 'base'
          ? resolvedEngine.id
          : resolvedEngine.fallbackEngineId || 'maya_studio_pbr';

      const productCapture = await captureLiveProductFrames({
        brand,
        outDir,
        count: 4,
        enabled: enableBroll,
      });
      liveProductMode = productCapture.mode;
      brollMode = productCapture.mode;

      let studioRes = await renderBroadcastStudioVideo({
        brand,
        brandProfile,
        avatar,
        copy,
        audioPath: audio.audioPath,
        masterAudioPath: masterAudio,
        durationSec,
        subtitles,
        width: 1080,
        height: 1920,
        fps: 20,
        outPath: videoPath,
        outDir,
        engineId: enableLocal3d ? baseEngineId : 'motion_product_demo',
        liveProductFrames: productCapture.framePaths,
        editorialBadge: liveBadgeText,
        editorialCtaText: ctaBannerText,
        timelineOutPath: timelineFile,
      });

      if (studioRes.rendered && enableVisualQa) {
        visualQa = await runVisualQualityGate({
          videoPath,
          durationSec,
          brand,
          copy,
          outDir,
          minScore: 90,
        });

        // If 3D WebGL hit a visual QA defect (e.g., boxy/blank frame), auto-rerender cleanly in Option 1 mode
        if (!visualQa.passed && studioRes.engineUsed === 'maya_studio_pbr') {
          const qaReason = (visualQa.blockingIssues || []).join('; ') || `score=${visualQa.score}`;
          console.warn(`[Media] Maya PBR Visual QA flagged (${qaReason}); rerendering cleanly in motion_product_demo.`);
          const rerun = await renderBroadcastStudioVideo({
            brand,
            brandProfile,
            avatar,
            copy,
            audioPath: audio.audioPath,
            masterAudioPath: masterAudio,
            durationSec,
            subtitles,
            width: 1080,
            height: 1920,
            fps: 20,
            outPath: videoPath,
            outDir,
            engineId: 'motion_product_demo',
            liveProductFrames: productCapture.framePaths,
            editorialBadge: liveBadgeText,
            editorialCtaText: ctaBannerText,
            timelineOutPath: timelineFile,
          });
          if (rerun.rendered) {
            studioRes = { ...rerun, fallbackTriggered: true, fallbackReason: qaReason };
            visualQa = await runVisualQualityGate({ videoPath, durationSec, brand, copy, outDir, minScore: 90 });
          }
        }
      }

      if (fs.existsSync(timelineFile)) lipSyncTimelinePath = timelineFile;
      lipSyncSpeechIslands = studioRes.speechIslandsCount || 0;

      if (studioRes.rendered) {
        studioEngineUsed = studioRes.engineUsed;
        avatarRenderMode = studioRes.engineUsed;
        captionsBurned = true;
      } else {
        // Ultra-safe FFmpeg fallback if headless Chrome is absent on host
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
          brandProfile,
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
          avatarVideoPath: null,
          outDir,
        });
        studioEngineUsed = 'ffmpeg_fallback';
        avatarRenderMode = 'studio_portrait';
        captionsBurned = kbRes.captionsBurned;
      }

      if (formatId === 'landscape_spokesperson') {
        landscapeVideoPath = path.join(outDir, `${brand.id}_spokesperson_16x9.mp4`);
        const landRes = await renderBroadcastStudioVideo({
          brand,
          brandProfile,
          avatar,
          copy,
          audioPath: audio.audioPath,
          masterAudioPath: masterAudio,
          durationSec,
          subtitles,
          width: 1920,
          height: 1080,
          fps: 20,
          outPath: landscapeVideoPath,
          outDir,
          engineId: studioEngineUsed === 'ffmpeg_fallback' ? 'motion_product_demo' : studioEngineUsed,
          liveProductFrames: productCapture.framePaths,
          editorialBadge: liveBadgeText,
          editorialCtaText: ctaBannerText,
        });
        if (!landRes.rendered) {
          const landscapeFrame = path.join(outDir, `${brand.id}_frame_16x9.png`);
          let assL = null;
          if (enableCaptions && subtitles.length > 0) {
            assL = path.join(outDir, `${brand.id}_captions_16x9.ass`);
            fs.writeFileSync(assL, buildKineticAssSubtitles(subtitles, { width: 1920, height: 1080, accentHex: brand.accentHex }), 'utf-8');
          }
          await renderBrandedImage({
            width: 1920,
            height: 1080,
            brand,
            brandProfile,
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
            avatarVideoPath: null,
            outDir,
          });
        }
      }
    }
  }

  if (!visualQa && enableVisualQa && fs.existsSync(videoPath)) {
    visualQa = await runVisualQualityGate({
      videoPath,
      durationSec,
      brand,
      copy,
      outDir,
      minScore: 90,
    }).catch(() => null);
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
    liveProductMode,
    studioEngine: studioEngineUsed,
    studioTier,
    visualQa,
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
