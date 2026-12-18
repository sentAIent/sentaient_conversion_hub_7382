import { UploadPost } from 'upload-post';
import { loadPublisherEnv } from './env.mjs';

function parseArg(flag, defaultValue) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return defaultValue;
}

async function main() {
  const envInfo = loadPublisherEnv();
  if (!envInfo.hasUploadPostKey) {
    console.error('UPLOAD_POST_API_KEY is missing.');
    process.exit(1);
  }

  const username = parseArg('--user', process.env.UPLOAD_POST_USER || 'sentaient');
  const platformsArg = parseArg('--platforms', 'tiktok,instagram,youtube,x,linkedin,facebook,threads');
  const platforms = platformsArg
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);

  const client = new UploadPost(process.env.UPLOAD_POST_API_KEY);

  try {
    await client.createUser(username);
    console.log(`Created Upload-Post profile: ${username}`);
  } catch (err) {
    const status = err?.response?.status || err?.statusCode;
    if (status === 409 || /already/i.test(err?.message || '')) {
      console.log(`Using existing Upload-Post profile: ${username}`);
    } else {
      console.error(`createUser warning: ${err?.message || err}`);
    }
  }

  const jwtRes = await client.generateJwt(username, {
    platforms,
    connectTitle: `Connect ${username} Social Accounts`,
    connectDescription: 'Authorize SentAIent Autopilot to publish across your social channels.',
    redirectUrl: 'https://sentaient.com/autopilot',
    redirectButtonText: 'Return to SentAIent',
  });

  const connectUrl = jwtRes?.access_url || jwtRes?.connection_url || jwtRes?.url;

  if (!connectUrl) {
    console.error('Upload-Post did not return an access_url or connection_url. Response:', JSON.stringify(jwtRes));
    process.exit(1);
  }

  console.log('\nOpen this Upload-Post OAuth connection URL in your browser to link accounts:');
  console.log(connectUrl);
  if (jwtRes?.duration) {
    console.log(`Link valid for: ${jwtRes.duration}`);
  }
}

main().catch((err) => {
  console.error('Failed to generate connection URL:', err?.message || err);
  process.exit(1);
});
