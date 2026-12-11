import { UploadPost } from 'upload-post';
import { loadPublisherEnv } from './env.mjs';

function sanitizeAccountInfo(accountInfo) {
  if (!accountInfo || typeof accountInfo !== 'object') return accountInfo;
  if (Array.isArray(accountInfo)) {
    return accountInfo.map(sanitizeAccountInfo);
  }
  const safe = {};
  for (const [k, v] of Object.entries(accountInfo)) {
    if (/token|secret|key|password|auth/i.test(k)) continue;
    safe[k] = typeof v === 'object' && v !== null ? sanitizeAccountInfo(v) : v;
  }
  return safe;
}

export async function fetchUploadPostProfiles(apiKey) {
  const client = new UploadPost(apiKey);
  const res = await client.listUsers();
  const profiles = (res?.profiles || []).map((p) => {
    const socialAccounts = {};
    for (const [platform, details] of Object.entries(p.social_accounts || {})) {
      if (details && details !== '') {
        socialAccounts[platform] = sanitizeAccountInfo(details);
      }
    }
    return {
      username: p.username,
      created_at: p.created_at || null,
      connectedPlatforms: Object.keys(socialAccounts),
      socialAccounts,
    };
  });
  return {
    success: Boolean(res?.success ?? true),
    limit: res?.limit ?? null,
    plan: res?.plan ?? null,
    profiles,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const envInfo = loadPublisherEnv();
  if (!envInfo.hasUploadPostKey) {
    console.error('UPLOAD_POST_API_KEY is missing.');
    process.exit(1);
  }
  try {
    const summary = await fetchUploadPostProfiles(process.env.UPLOAD_POST_API_KEY);
    console.log(JSON.stringify(summary, null, 2));
  } catch (err) {
    console.error('Upload-Post listUsers error:', err?.response?.status || '', err?.message || err);
    process.exit(1);
  }
}
