import { loadPublisherEnv } from './env.mjs';
import { generatePlannerSnapshot, writePlannerSnapshot } from './proactive-planner.mjs';
import { dispatchProactiveCheckin } from './proactive-notifier.mjs';

function parseArgs(argv) {
  const getVal = (flag, fallback) => {
    const idx = argv.indexOf(flag);
    return idx !== -1 && argv[idx + 1] && !argv[idx + 1].startsWith('--') ? argv[idx + 1] : fallback;
  };
  return {
    horizon: getVal('--horizon', 'week'),
    channels: getVal('--channels', 'email,sms,mobile')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    dryRun: argv.includes('--dry-run'),
    trend: argv.includes('--trend'),
    baseUrl: getVal('--base-url', process.env.AUTOPILOT_PUBLIC_URL || 'https://sentaient.com'),
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  loadPublisherEnv();

  const snapshot = await generatePlannerSnapshot({
    includeTrends: args.trend,
    includeSupabase: !args.dryRun,
  });

  const dispatch = await dispatchProactiveCheckin({
    snapshot,
    horizon: args.horizon,
    channels: args.channels,
    dryRun: args.dryRun,
    baseUrl: args.baseUrl,
  });

  const updatedSnapshot = {
    ...snapshot,
    latestCheckin: dispatch.checkinRecord,
  };
  const snapshotPath = writePlannerSnapshot(updatedSnapshot);

  console.log('[Autopilot Check-In] Snapshot written:', snapshotPath);
  console.log(
    JSON.stringify(
      {
        checkinId: dispatch.checkinRecord.id,
        horizon: args.horizon,
        dryRun: args.dryRun,
        deepLink: dispatch.messages.deepLink,
        channels: dispatch.results,
        topRecommendations: snapshot.recommendations.slice(0, 3).map((r) => ({
          id: r.id,
          brand: r.brandName,
          format: r.formatLabel,
          potentialScore: r.potentialScore,
          hook: r.suggestedHook,
        })),
        trailing7d: snapshot.trailing7d.focusSummary,
        trailing30d: snapshot.trailing30d.focusSummary,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('[Autopilot Check-In] Fatal error:', err?.message || err);
  process.exit(1);
});
