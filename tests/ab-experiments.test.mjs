import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AB_AUTO_TOUR_PAUSE_VARIANTS,
  AB_BACKGROUND_VARIANTS,
  AB_RAINBOW_START_HUES,
  AB_RING_VARIANTS,
  AB_TINT_VARIANTS,
  aggregateAbExperiments,
  assignAbVariantsForVisitor,
  fnv1aHash,
  resolveExperimentPageTint,
} from '../src/services/abExperiments.js';

test('fnv1aHash is deterministic and unsigned 32-bit', () => {
  const h1 = fnv1aHash('visitor_123::tint_v1');
  const h2 = fnv1aHash('visitor_123::tint_v1');
  const h3 = fnv1aHash('visitor_124::tint_v1');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.ok(h1 >= 0 && h1 <= 0xffffffff);
});

test('assignAbVariantsForVisitor is deterministic and covers all arms uniformly across 5000 visitors', () => {
  const first = assignAbVariantsForVisitor('v_alpha_1');
  const second = assignAbVariantsForVisitor('v_alpha_1');
  assert.equal(first.tint, second.tint);
  assert.equal(first.rainbowStartHue, second.rainbowStartHue);
  assert.equal(first.ringRotation, second.ringRotation);
  assert.equal(first.backgroundVariant, second.backgroundVariant);
  assert.equal(first.autoTourPauseSeconds, second.autoTourPauseSeconds);
  assert.equal(first.comboKey, second.comboKey);

  const tintCounts = new Map();
  const hueCounts = new Map();
  const ringCounts = new Map();
  const bgCounts = new Map();
  const tourCounts = new Map();

  const total = 5000;
  for (let i = 0; i < total; i += 1) {
    const a = assignAbVariantsForVisitor(`visitor_sim_${i}`);
    tintCounts.set(a.tint, (tintCounts.get(a.tint) || 0) + 1);
    hueCounts.set(a.rainbowStartHue, (hueCounts.get(a.rainbowStartHue) || 0) + 1);
    ringCounts.set(a.ringRotation, (ringCounts.get(a.ringRotation) || 0) + 1);
    bgCounts.set(a.backgroundVariant, (bgCounts.get(a.backgroundVariant) || 0) + 1);
    tourCounts.set(a.autoTourPauseSeconds, (tourCounts.get(a.autoTourPauseSeconds) || 0) + 1);

    if (a.backgroundMode === 'void') {
      assert.equal(a.backgroundAutoScroll, false, 'void background must never auto-cycle');
    }
  }

  assert.equal(tintCounts.size, AB_TINT_VARIANTS.length);
  assert.equal(hueCounts.size, AB_RAINBOW_START_HUES.length);
  assert.equal(ringCounts.size, AB_RING_VARIANTS.length);
  assert.equal(bgCounts.size, AB_BACKGROUND_VARIANTS.length);
  assert.equal(tourCounts.size, AB_AUTO_TOUR_PAUSE_VARIANTS.length);

  for (const v of AB_TINT_VARIANTS) {
    const c = tintCounts.get(v.id) || 0;
    assert.ok(c > 380 && c < 620, `Tint arm ${v.id} skewed: ${c}`);
  }
  for (const v of AB_RING_VARIANTS) {
    const c = ringCounts.get(v) || 0;
    assert.ok(c > 1450 && c < 1850, `Ring arm ${v} skewed: ${c}`);
  }
  for (const v of AB_BACKGROUND_VARIANTS) {
    const c = bgCounts.get(v.id) || 0;
    assert.ok(c > 340 && c < 560, `BG arm ${v.id} skewed: ${c}`);
  }
  for (const v of AB_AUTO_TOUR_PAUSE_VARIANTS) {
    const c = tourCounts.get(v) || 0;
    assert.ok(c > 820 && c < 1180, `Tour pause arm ${v}s skewed: ${c}`);
  }
});

test('resolveExperimentPageTint maps off, rainbow, and hex swatches accurately', () => {
  const offTint = resolveExperimentPageTint({ tint: 'off' });
  assert.equal(offTint.enabled, false);
  assert.equal(offTint.intensity, 1.0);
  assert.equal(offTint.mode, 'color');

  const rainbowTint = resolveExperimentPageTint({ tint: 'rainbow' });
  assert.equal(rainbowTint.enabled, true);
  assert.equal(rainbowTint.rainbow, true);
  assert.equal(rainbowTint.intensity, 1.0);

  const hexTint = resolveExperimentPageTint({ tint: '#10B981' });
  assert.equal(hexTint.enabled, true);
  assert.equal(hexTint.rainbow, false);
  assert.equal(hexTint.color, '#10B981');
  assert.equal(hexTint.mode, 'color');
});

test('aggregateAbExperiments computes keep rate, dwell, CSAT, leaders, and auto-tour metrics', () => {
  const sessions = [
    {
      sessionId: 's1',
      totalDurationSeconds: 180,
      engagementScore: 90,
      behavioral: {
        intentScore: 80,
        experiments: {
          tint: '#00E5FF',
          tintLabel: 'Cyber Cyan',
          ringRotation: 'cw',
          backgroundMode: 'nebula',
          backgroundAutoScroll: true,
          backgroundVariant: 'nebula:cycle',
          backgroundLabel: 'Nebula (Auto-Cycle)',
          autoTourPauseSeconds: 6,
          comboKey: '#00E5FF | cw | nebula:cycle',
        },
      },
    },
    {
      sessionId: 's2',
      totalDurationSeconds: 60,
      engagementScore: 40,
      behavioral: {
        intentScore: 20,
        experiments: {
          tint: 'off',
          tintLabel: 'No Tint (Off)',
          ringRotation: 'paused',
          backgroundMode: 'void',
          backgroundAutoScroll: false,
          backgroundVariant: 'void:static',
          backgroundLabel: 'Void (Static)',
          autoTourPauseSeconds: 16,
          comboKey: 'off | paused | void:static',
        },
      },
    },
  ];

  const abEvents = [
    { type: 'experiment_override', sessionId: 's2', factor: 'tint', fromValue: 'off', toValue: '#60A9FF' },
    { type: 'experiment_override', sessionId: 's2', factor: 'backgroundMode', fromValue: 'void', toValue: 'warp' },
    { type: 'experiment_override', sessionId: 's2', factor: 'autoTourPauseSeconds', fromValue: '16', toValue: '8' },
    { type: 'auto_tour_metric', sessionId: 's1', eventName: 'auto_tour_started', assignedPauseSeconds: 6 },
    { type: 'auto_tour_metric', sessionId: 's1', eventName: 'auto_tour_completed', assignedPauseSeconds: 6, worldsViewed: 16 },
    { type: 'auto_tour_metric', sessionId: 's1', eventName: 'auto_tour_paused', assignedPauseSeconds: 6 },
    { type: 'auto_tour_metric', sessionId: 's2', eventName: 'auto_tour_started', assignedPauseSeconds: 16 },
    { type: 'auto_tour_metric', sessionId: 's2', eventName: 'auto_tour_manual_skip', assignedPauseSeconds: 16 },
    { type: 'auto_tour_metric', sessionId: 's2', eventName: 'auto_tour_stopped', assignedPauseSeconds: 16, worldsViewed: 3 },
    { type: 'auto_tour_metric', sessionId: 's2', eventName: 'auto_tour_seconds_changed', assignedPauseSeconds: 16, toSeconds: 8 },
  ];

  const feedback = [
    { sessionId: 's1', rating: 5 },
    { sessionId: 's2', rating: 3 },
  ];

  const result = aggregateAbExperiments(sessions, abEvents, feedback);
  assert.equal(result.totalExperimentSessions, 2);
  assert.equal(result.leaders.tint.key, '#00E5FF');
  assert.equal(result.leaders.ringRotation.key, 'cw');
  assert.equal(result.leaders.backgroundMode.key, 'nebula');
  assert.equal(result.leaders.backgroundFlow.key, 'Auto-Cycle');
  assert.equal(result.leaders.autoTourPause.key, '6s');

  const offTintRow = result.byTint.find((r) => r.key === 'off');
  assert.equal(offTintRow.keepRatePct, 0);
  assert.equal(offTintRow.avgCsat, 3);

  const cyanTintRow = result.byTint.find((r) => r.key === '#00E5FF');
  assert.equal(cyanTintRow.keepRatePct, 100);
  assert.equal(cyanTintRow.avgCsat, 5);
  assert.equal(cyanTintRow.isLeader, true);

  const tour6 = result.byAutoTourPause.find((r) => r.key === '6s');
  assert.equal(tour6.tourStarts, 1);
  assert.equal(tour6.tourCompletions, 1);
  assert.equal(tour6.completionRatePct, 100);
  assert.equal(tour6.avgWorldsViewed, 16);
  assert.equal(tour6.pauses, 1);

  const tour16 = result.byAutoTourPause.find((r) => r.key === '16s');
  assert.equal(tour16.tourStarts, 1);
  assert.equal(tour16.tourCompletions, 0);
  assert.equal(tour16.completionRatePct, 0);
  assert.equal(tour16.manualSkips, 1);
  assert.equal(tour16.avgWorldsViewed, 3);
  assert.equal(tour16.avgAdjustedSeconds, 8);
  assert.equal(tour16.keepRatePct, 0);

  assert.equal(result.topCombinations.length, 2);
  assert.equal(result.topCombinations[0].key, '#00E5FF | cw | nebula:cycle');
});
