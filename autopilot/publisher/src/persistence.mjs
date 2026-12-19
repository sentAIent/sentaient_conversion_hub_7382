import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { PUBLISHER_ROOT } from './env.mjs';

export function scoreCampaign(copy, media) {
  let score = 60;
  if (copy.hook && copy.hook.length >= 12 && copy.hook.length <= 58) score += 10;
  if (copy.videoCaption?.includes('sentaient.com')) score += 10;
  if (copy.xPost && copy.xPost.length <= 280 && copy.xPost.includes('sentaient.com')) score += 10;
  if (media?.videoPath && fs.existsSync(media.videoPath)) score += 5;
  if (media?.cardPath && fs.existsSync(media.cardPath)) score += 5;
  return Math.min(100, score);
}

/**
 * Persists a sanitized run report locally under autopilot/publisher/logs/
 * and optionally upserts the piece to Supabase `autopilot_content`.
 */
export async function persistRunReport({
  brand,
  angle,
  format = null,
  avatar = null,
  lang = 'en',
  storeMessaging = null,
  trendContext = null,
  photorealisticProviders = null,
  omnichannelDispatch = null,
  approvalGate = null,
  copy,
  media,
  publishResult,
  dryRun,
}) {
  const logsDir = path.join(PUBLISHER_ROOT, 'logs');
  fs.mkdirSync(logsDir, { recursive: true });

  const id = `ap_${brand.id}_${Date.now()}`;
  const timestamp = new Date().toISOString();
  const score = scoreCampaign(copy, media);

  const report = {
    id,
    timestamp,
    dryRun,
    brandId: brand.id,
    brandName: brand.name,
    websiteUrl: brand.webUrl,
    signupUrl: brand.signupUrl,
    angle: angle.id,
    formatId: format?.id || media?.formatId || 'vertical_avatar_reel',
    formatLabel: format?.label || null,
    avatarId: avatar?.id || null,
    avatarName: avatar?.name || null,
    lang,
    storeMode: storeMessaging?.mode || 'web_only_pending',
    trendContext: trendContext ? { title: trendContext.title, source: trendContext.source, isLive: trendContext.isLive } : null,
    photorealisticProviders,
    copySource: copy.source,
    score,
    copy: {
      hook: copy.hook,
      youtubeTitle: copy.youtubeTitle,
      xPost: copy.xPost,
      videoCaption: copy.videoCaption,
      linkedinPost: copy.linkedinPost,
      shortPost: copy.shortPost,
      redditTitle: copy.redditTitle || null,
      emailSubject: copy.emailSubject || null,
      mayaHandoffUrl: copy.mayaHandoffUrl || null,
      voiceoverScript: copy.voiceoverScript,
    },
    media: {
      formatId: media?.formatId || format?.id || null,
      cardPath: media?.cardPath || null,
      videoPath: media?.videoPath || null,
      landscapeVideoPath: media?.landscapeVideoPath || null,
      squareVideoPath: media?.squareVideoPath || null,
      carouselPaths: media?.carouselPaths || [],
      podcastAudioPath: media?.podcastAudioPath || null,
      srtPath: media?.srtPath || null,
      assPath: media?.assPath || null,
      brollPath: media?.brollPath || null,
      brollMode: media?.brollMode || 'disabled',
      channelKitPath: media?.channelKitPath || null,
      voiceProvider: media?.voiceProvider || null,
      avatarRenderMode: media?.avatarRenderMode || 'studio_portrait',
      lipSyncSpeechIslands: media?.lipSyncSpeechIslands || 0,
      lipSyncTimelinePath: media?.lipSyncTimelinePath || null,
      captionsBurned: Boolean(media?.captionsBurned),
      musicDucked: Boolean(media?.musicDucked),
      durationSec: media?.durationSec || null,
      usedFallbackAudio: Boolean(media?.usedFallbackAudio),
    },
    omnichannelDispatch,
    approvalGate,
    publishResult,
  };

  const logFile = path.join(logsDir, `run_${brand.id}_${Date.now()}.json`);
  fs.writeFileSync(logFile, JSON.stringify(report, null, 2), 'utf-8');

  let supabaseSynced = false;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey && !dryRun) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { error } = await supabase.from('autopilot_content').upsert(
        {
          content_number: Math.floor(Date.now() / 1000),
          piece_id: `#${Math.floor(Date.now() / 1000)}`,
          id,
          timestamp,
          type: format?.id === 'square_carousel_kit' ? 'carousel' : format?.id === 'morning_podcast_briefing' ? 'podcast' : 'video',
          title: copy.hook,
          app_name: brand.name,
          website_url: brand.webUrl,
          brand_name: brand.name,
          content: copy.videoCaption,
          platform: (publishResult?.platformsAttempted || []).join(','),
          status: publishResult?.overallStatus || 'unknown',
          overall_score: score,
          score_grade: score >= 90 ? 'S' : score >= 80 ? 'A' : 'B',
          target_market: brand.audience,
          category: brand.category,
          details: report,
        },
        { onConflict: 'id' }
      );
      if (error) {
        console.warn(`[Persistence] Supabase upsert skipped/failed: ${error.message}`);
      } else {
        supabaseSynced = true;
      }
    } catch (err) {
      console.warn(`[Persistence] Supabase error: ${err.message}`);
    }
  }

  return { logFile, supabaseSynced, score };
}
