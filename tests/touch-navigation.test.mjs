import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  normalizeWheelDeltaY,
  resolveTouchAxis,
  resolveTouchSwipeDirection,
} from '../src/pages/demo3d/navigation/touchNavigation.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('resolveTouchSwipeDirection maps swipe up to forward (+1) and swipe down to back (-1)', () => {
  assert.equal(resolveTouchSwipeDirection(500, 420, 200, 205), 1);
  assert.equal(resolveTouchSwipeDirection(420, 500, 200, 195), -1);
});

test('resolveTouchSwipeDirection ignores taps, short drags, and horizontal swipes', () => {
  assert.equal(resolveTouchSwipeDirection(400, 390, 200, 200), 0);
  assert.equal(resolveTouchSwipeDirection(400, 375, 200, 200), 0);
  assert.equal(resolveTouchSwipeDirection(400, 350, 100, 220), 0);
  assert.equal(resolveTouchSwipeDirection(Number.NaN, 300, 0, 0), 0);
});

test('resolveTouchAxis locks vertical and horizontal gestures cleanly', () => {
  assert.equal(resolveTouchAxis(100, 100, 102, 103), null);
  assert.equal(resolveTouchAxis(100, 100, 104, 120), 'y');
  assert.equal(resolveTouchAxis(100, 100, 130, 104), 'x');
});

test('normalizeWheelDeltaY normalizes pixels, lines, and pages within safe bounds', () => {
  assert.equal(normalizeWheelDeltaY(60, 0), 60);
  assert.equal(normalizeWheelDeltaY(-400, 0), -160);
  assert.equal(normalizeWheelDeltaY(3, 1), 84);
  assert.equal(normalizeWheelDeltaY(1, 2, 700), 160);
  assert.equal(normalizeWheelDeltaY(-1, 2, 700), -160);
  assert.equal(normalizeWheelDeltaY(Number.NaN, 0), 0);
});

test('MindWave and Icebreaker worlds no longer deadlock scroll containers with overflow hidden', () => {
  const mindWaveSrc = fs.readFileSync(
    path.join(ROOT, 'src/pages/demo3d/worlds/WorldMindWave.jsx'),
    'utf8'
  );
  const icebreakerSrc = fs.readFileSync(
    path.join(ROOT, 'src/pages/demo3d/worlds/WorldIcebreaker.jsx'),
    'utf8'
  );

  assert.equal(mindWaveSrc.includes("overflow = 'hidden'"), false);
  assert.equal(mindWaveSrc.includes('mindwaveLocked'), false);
  assert.equal(icebreakerSrc.includes("overflow = 'hidden'"), false);
  assert.equal(icebreakerSrc.includes("createElement('div')"), false);
  assert.equal(icebreakerSrc.includes('9500'), true);
});
