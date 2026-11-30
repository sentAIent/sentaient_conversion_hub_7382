// Test Suite for Mountain Tracker Precision Telemetry & Social Studio
const { MountainTrackerService, TRACKER_STATES, RESORT_MOUNTAIN_REGISTRY } = require('../services/mountainTrackerService');
const { ShredderSocialService } = require('../services/shredderSocialService');
const { IcebreakerSocialService } = require('../services/icebreakerSocialService');

console.log('--- Starting On-Mountain Precision Telemetry Test Suite ---');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  PASS: ${message}`);
    passed++;
  } else {
    console.error(`  FAIL: ${message}`);
    failed++;
  }
}

// 1. Telemetry & Physical Metrics Calculation Test
{
  const tracker = new MountainTrackerService();
  tracker.startSession('whistler');

  // Initial state should be resting break at base
  assert(tracker.state === TRACKER_STATES.RESTING_BREAK, 'Initial tracker state starts in RESTING_BREAK');

  // Feed 10 consecutive downward slope coordinate updates (> 2.5 m/s, negative elevation rate)
  let lat = 50.1163;
  let lng = -122.9574;
  let alt = 2100;

  for (let i = 1; i <= 10; i++) {
    lat += 0.0002;
    lng += 0.0001;
    alt -= 25; // 25m drop per second
    tracker.feedPositionUpdate({
      lat,
      lng,
      altitudeM: alt,
      speedMps: 18.0, // ~40.2 mph
      timestamp: Date.now() + i * 1000,
    });
  }

  const live = tracker.getLiveTelemetry();
  assert(live.state === TRACKER_STATES.DESCENDING_RUN, 'Auto-detects DESCENDING_RUN when downward elevation rate and speed exceed thresholds');
  assert(live.currentSpeedMph >= 40.0, 'Instantaneous speed in MPH accurately calculated (40+ mph)');
  assert(live.totalVerticalDropFt >= 700, 'Vertical drop accumulated in feet (> 700 ft)');
  assert(live.totalDistanceMiles > 0, 'Distance accumulated in miles');
  assert(tracker.activeRun !== null, 'Active run instance is tracked with breadcrumb coordinates');
}

// 2. Top-to-Bottom Run Duration and Run Average Speed Test
{
  const tracker = new MountainTrackerService();
  tracker.startSession('whistler');

  const startTime = Date.now();
  // Simulate Run 1
  tracker._startNewRun(startTime, 2200, 50.1163, -122.9574);
  tracker.activeRun.distanceM = 3200; // 3.2 km run
  tracker.currentElevationM = 1400; // 800m drop
  tracker.currentSpeedMps = 20.0;
  tracker.maxSpeedMps = 24.0;

  // Complete Run after 120 seconds
  tracker.activeRun.startTime = startTime - 120000;
  tracker._completeRun();

  assert(tracker.runs.length === 1, 'Run record saved upon run completion');
  const run1 = tracker.runs[0];
  assert(run1.durationSec === 120, 'Top-to-bottom run duration calculated accurately (120s)');
  assert(run1.averageSpeedMps > 20, 'Run average speed computed from distance / duration (> 20 m/s)');
  assert(run1.averageSpeedMph >= 50, 'Average speed correctly converted to MPH');
  assert(run1.vertDropFt > 0, 'Run vertical drop captured in feet');
}

// 3. Chairlift Ascent & 4-Way Time Accumulation Test
{
  const tracker = new MountainTrackerService();
  tracker.startSession('whistler');

  // Trigger Lift Ascent (Positive vertical velocity and moderate speed)
  tracker.feedPositionUpdate({
    lat: 50.1163,
    lng: -122.9574,
    altitudeM: 1000,
    speedMps: 4.5,
    timestamp: Date.now(),
  });
  tracker.feedPositionUpdate({
    lat: 50.1165,
    lng: -122.9576,
    altitudeM: 1030, // +30m vert gain
    speedMps: 4.5,
    timestamp: Date.now() + 2000,
  });

  const live = tracker.getLiveTelemetry();
  assert(live.state === TRACKER_STATES.ASCENDING_LIFT, 'Auto-detects ASCENDING_LIFT during steady positive elevation gain');

  // Verify timer tick allocation
  tracker._onTimerTick();
  assert(tracker.totalLiftTimeSec >= 1, 'Total lift time accumulates into lift category');
}

// 4. GPX File Generation & Validity Test
{
  const tracker = new MountainTrackerService();
  tracker.startSession('whistler');
  tracker.feedPositionUpdate({ lat: 50.1163, lng: -122.9574, altitudeM: 2000, speedMps: 15.0 });
  const gpx = tracker.generateGPX();
  assert(gpx.includes('<?xml version="1.0" encoding="UTF-8"?>'), 'GPX output has valid XML declaration');
  assert(gpx.includes('<trkpt lat="50.1163" lon="-122.9574">'), 'GPX track points contain valid latitude and longitude');
}

// 5. Shredder & Icebreaker Social Platform Integration Test
{
  const shredder = new ShredderSocialService();
  const riders = shredder.getRiders('whistler');
  assert(riders.length > 0, 'Shredder returns riders for Whistler Blackcomb');
  const squad = shredder.getSquadLeaderboard();
  assert(squad.length >= 3, 'Squad leaderboard provides real-time vert comparisons');

  const icebreaker = new IcebreakerSocialService();
  const initialCount = icebreaker.getFeed().length;
  const post = icebreaker.publishPost({
    author: 'Test Rider',
    resort: 'Whistler Blackcomb',
    trail: 'Peak to Creek',
    caption: 'Clean test lap!',
    mediaType: 'CARD',
    stats: { vertFt: '28,450 ft', topSpeed: '52.4 mph' },
  });
  assert(icebreaker.getFeed().length === initialCount + 1, 'New stats card successfully posted to in-app Icebreaker community feed');
  const likes = icebreaker.likePost(post.id);
  assert(likes === 2, 'Props / Likes increment properly');
}

console.log(`\nMountain Companion Tests Completed: ${passed}/${passed + failed} Passed.`);
if (failed > 0) {
  console.error('TESTS FAILED');
  process.exit(1);
} else {
  console.log('ALL MOUNTAIN COMPANION & TELEMETRY TESTS PASSED PERFECTLY!\n');
  process.exit(0);
}
