import { loadPublisherEnv } from './env.mjs';
import { detectDirectPublishers } from './direct-publishers.mjs';

loadPublisherEnv();
const status = detectDirectPublishers(process.env);
const hasUploadPost = Boolean(process.env.UPLOAD_POST_API_KEY);

console.log('=== SENTAIENT AUTOPILOT — DIRECT OFFICIAL API STATUS ($0/mo) ===');
console.log(`Publisher mode: ${process.env.AUTOPILOT_PUBLISHER_MODE || 'direct_first'} (Upload-Post fallback: ${hasUploadPost ? 'configured' : 'not configured'})`);
console.log(`Ready direct platforms (${status.readyPlatforms.length}): ${status.readyPlatforms.join(', ') || 'none yet'}\n`);

for (const [platform, info] of Object.entries(status.statuses)) {
  const badge = info.ready ? '✅ READY' : '⚪ NEEDS KEY';
  const missing = info.missingVars.length ? ` | Add: ${info.missingVars.join(', ')}` : '';
  console.log(`- ${platform.padEnd(10)} ${badge}${missing} (${info.notes})`);
}
