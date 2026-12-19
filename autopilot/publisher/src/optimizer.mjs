import fs from 'fs';
import path from 'path';
import { UploadPost } from 'upload-post';
import { createClient } from '@supabase/supabase-js';
import { PUBLISHER_ROOT, loadPublisherEnv } from './env.mjs';

function ensureBucket(map, key) {
  if (!key) return null;
  if (!map[key]) {
    map[key] = { runs: 0, conversions: 0, engagementPoints: 0, avgScore: 0, scoreSum: 0 };
  }
  return map[key];
}

/**
 * Computes explore/exploit (UCB1) weights per brand, format, avatar, and angle from:
 * 1) Local run logs (`autopilot/publisher/logs/*.json`)
 * 2) Optional Supabase `analytics_events` (`signup_conversion` attributed via `utm_campaign` & `utm_content`)
 * 3) Optional Upload-Post post analytics (`getCachedPostAnalytics`)
 */
export async function computePerformanceWeights({
  logsDir = path.join(PUBLISHER_ROOT, 'logs'),
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL,
  supabaseKey =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY,
  uploadPostApiKey = process.env.UPLOAD_POST_API_KEY,
  profileUser = process.env.UPLOAD_POST_USER || null,
} = {}) {
  const stats = {
    brands: {},
    formats: {},
    avatars: {},
    angles: {},
    totalRuns: 0,
    totalConversions: 0,
    sourcesUsed: ['local_logs'],
  };

  if (fs.existsSync(logsDir)) {
    const files = fs
      .readdirSync(logsDir)
      .filter((f) => f.startsWith('run_') && f.endsWith('.json'));

    for (const file of files) {
      try {
        const record = JSON.parse(fs.readFileSync(path.join(logsDir, file), 'utf-8'));
        stats.totalRuns += 1;
        const score = Number(record.score) || 80;
        const liveBonus = record?.publishResult?.overallStatus === 'published' ? 20 : 0;

        for (const [bucketName, id] of [
          ['brands', record.brandId],
          ['formats', record.formatId],
          ['avatars', record.avatarId],
          ['angles', record.angle],
        ]) {
          const entry = ensureBucket(stats[bucketName], id);
          if (entry) {
            entry.runs += 1;
            entry.scoreSum += score + liveBonus;
            entry.avgScore = Math.round((entry.scoreSum / entry.runs) * 10) / 10;
          }
        }
      } catch {
        // Ignore malformed log files
      }
    }
  }

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data: convEvents, error } = await supabase
        .from('analytics_events')
        .select('payload, created_at')
        .eq('event_type', 'signup_conversion')
        .order('created_at', { ascending: false })
        .limit(500);

      if (!error && Array.isArray(convEvents)) {
        stats.sourcesUsed.push('supabase_signup_conversions');
        for (const row of convEvents) {
          const p = row?.payload || {};
          const brandId = p.utm_campaign || p.brandId || null;
          const contentTag = String(p.utm_content || '');
          const avatarId = p.mayaAvatar || p.avatarId || null;
          stats.totalConversions += 1;

          const b = ensureBucket(stats.brands, brandId);
          if (b) b.conversions += 1;
          const a = ensureBucket(stats.avatars, avatarId);
          if (a) a.conversions += 1;

          // Match format/angle tokens encoded in utm_content (e.g. "web_launch_no_wait_four_voice_council")
          for (const fmtId of Object.keys(stats.formats)) {
            if (contentTag.includes(fmtId)) stats.formats[fmtId].conversions += 1;
          }
          for (const angId of Object.keys(stats.angles)) {
            if (contentTag.includes(angId)) stats.angles[angId].conversions += 1;
          }
        }
      }
    } catch {
      // Supabase offline or schema not applied yet
    }
  }

  if (uploadPostApiKey && profileUser) {
    try {
      const client = new UploadPost(uploadPostApiKey);
      const cached = await client.getCachedPostAnalytics(profileUser, { limit: 25 }).catch(() => null);
      const posts = Array.isArray(cached?.posts) ? cached.posts : Array.isArray(cached?.data) ? cached.data : [];
      if (posts.length > 0) {
        stats.sourcesUsed.push('upload_post_cached_analytics');
        for (const post of posts) {
          const eng = Number(post.views || 0) * 0.01 + Number(post.likes || 0) * 2 + Number(post.comments || 0) * 4;
          const caption = String(post.title || post.caption || '').toLowerCase();
          for (const bId of Object.keys(stats.brands)) {
            if (caption.includes(bId)) {
              stats.brands[bId].engagementPoints += Math.round(eng);
            }
          }
        }
      }
    } catch {
      // Ignore if profile not linked yet
    }
  }

  return stats;
}

/**
 * Picks an item from candidates using UCB1-style exploit + exploration bonus
 * so high-converting Maya formats and avatars earn more slots without starving exploration.
 */
export function pickOptimizedChoice(candidates, statsMap = {}, slotIndex = 0, idKey = 'id') {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const totalObservations = Object.values(statsMap).reduce((sum, s) => sum + (s?.runs || 0), 0);
  if (totalObservations === 0) {
    return candidates[Math.abs(slotIndex) % candidates.length];
  }

  // Reserve every 4th slot as deterministic rotation to guarantee ongoing exploration
  if (Math.abs(slotIndex) % 4 === 3) {
    return candidates[Math.abs(slotIndex) % candidates.length];
  }

  let best = candidates[0];
  let bestUcb = -Infinity;

  for (const item of candidates) {
    const key = item[idKey];
    const s = statsMap[key];
    if (!s || s.runs === 0) {
      return item;
    }
    const conversionRate = s.conversions / s.runs;
    const meanReward = s.avgScore / 100 + conversionRate * 3.0 + Math.min(0.5, s.engagementPoints / (s.runs * 500));
    const exploreBonus = Math.sqrt((2 * Math.log(Math.max(2, totalObservations))) / s.runs) * 0.35;
    const ucb = meanReward + exploreBonus;
    if (ucb > bestUcb) {
      bestUcb = ucb;
      best = item;
    }
  }

  return best;
}

const isCli = process.argv[1] && process.argv[1].endsWith('optimizer.mjs');
if (isCli) {
  loadPublisherEnv();
  computePerformanceWeights()
    .then((report) => {
      console.log(JSON.stringify(report, null, 2));
    })
    .catch((err) => {
      console.error('[Optimizer] Error:', err?.message || err);
      process.exitCode = 1;
    });
}
