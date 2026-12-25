import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const interactiveDemoSrc = fs.readFileSync(
  path.join(ROOT, 'src/pages/ai-solutions-experience-center/components/InteractiveDemo.jsx'),
  'utf8'
);
const solutionTheaterSrc = fs.readFileSync(
  path.join(ROOT, 'src/pages/ai-solutions-experience-center/components/SolutionTheater.jsx'),
  'utf8'
);
const experienceCenterSrc = fs.readFileSync(
  path.join(ROOT, 'src/pages/ai-solutions-experience-center/index.jsx'),
  'utf8'
);

test('InteractiveDemo uses live maya-agent AI with multi-turn history and zero template fallbacks or window scrollIntoView', () => {
  assert.ok(
    interactiveDemoSrc.includes('/.netlify/functions/maya-agent'),
    'InteractiveDemo must call /.netlify/functions/maya-agent'
  );
  assert.ok(
    interactiveDemoSrc.includes('history: historyPayload'),
    'InteractiveDemo must send multi-turn history to avoid repetition'
  );
  assert.ok(
    interactiveDemoSrc.includes('customSystemPrompt: DEMO_SYSTEM_PROMPTS'),
    'InteractiveDemo must pass mode-specific customSystemPrompt'
  );
  assert.equal(
    interactiveDemoSrc.includes('getBotResponse'),
    false,
    'Hardcoded getBotResponse template lookup must be removed'
  );
  assert.equal(
    interactiveDemoSrc.includes('scrollIntoView'),
    false,
    'InteractiveDemo must NOT call scrollIntoView (scroll inner container only)'
  );
  assert.ok(
    interactiveDemoSrc.includes('messagesContainerRef.current') && interactiveDemoSrc.includes('.scrollTo('),
    'InteractiveDemo must scroll only the inner messages container'
  );
});

test('SolutionTheater renders line breaks cleanly, pauses on hover, offers manual controls, and stops at final step', () => {
  assert.ok(solutionTheaterSrc.includes('whitespace-pre-line'), 'Step content must preserve newlines');
  assert.ok(solutionTheaterSrc.includes('onMouseEnter'), 'SolutionTheater must pause auto-play on hover');
  assert.ok(solutionTheaterSrc.includes('Prev') && solutionTheaterSrc.includes('Next'), 'SolutionTheater must provide Prev/Next controls');
  assert.ok(
    solutionTheaterSrc.includes('prev >= totalSteps - 1') && solutionTheaterSrc.includes('setIsPlaying(false)'),
    'SolutionTheater must stop at the final step instead of endlessly resetting to Step 1'
  );
  assert.equal(solutionTheaterSrc.includes('scale-105'), false, 'Active card must not scale-105 and jitter layout');
});

test('Experience Center only scrolls demo section into view when it is not already visible', () => {
  assert.ok(experienceCenterSrc.includes('getBoundingClientRect'), 'Scroll helper must check viewport visibility before scrolling');
});
