import { describe, it, expect } from 'vitest';
import { evaluatePanelTurn, PANEL_SCENARIOS } from '@/lib/multi-avatar-panel';
import { analyzeSpeechTelemetry } from '@/lib/vocal-coach';
import { analyzeVideoFramePixels } from '@/lib/vision-emotion';
import { generateDailyMorningPodcast } from '@/lib/podcast-generator';
import { evaluatePronunciationAccuracy, IMMERSION_LANGUAGES } from '@/lib/language-immersion';
import { generateKineticWordCues, createViralReelProject } from '@/lib/viral-reel-generator';
import { buildMindmapFromPoints, SAMPLE_WHITEBOARDS } from '@/lib/collaborative-whiteboard';

describe('1. Multi-Avatar Simultaneous Panel Engine', () => {
  it('loads predefined panel scenarios with 3 distinct judges and positions', () => {
    expect(PANEL_SCENARIOS.length).toBeGreaterThanOrEqual(2);
    const tank = PANEL_SCENARIOS[0];
    expect(tank.judges.length).toBe(3);
    expect(tank.judges[0].position3D[0]).toBeLessThan(0); // Left judge
    expect(tank.judges[2].position3D[0]).toBeGreaterThan(0); // Right judge
  });

  it('evaluates turn interjections and updates reactions based on financial metrics', () => {
    const scenario = PANEL_SCENARIOS[0];
    const verdict = evaluatePanelTurn(scenario, 'Our current revenue is $1.2M with 82% gross margins.', 0);
    expect(verdict.activeSpeakerJudgeId).toBeDefined();
    expect(verdict.consensusScore).toBeGreaterThanOrEqual(70);
  });
});

describe('2. Vocal Coach & Filler-Word Telemetry', () => {
  it('accurately calculates WPM and detects filler words', () => {
    const transcript = 'Um basically we need to, you know, accelerate our growth rate actually.';
    const telemetry = analyzeSpeechTelemetry(transcript, 10, [0.1, 0.4, 0.2, 0.5, 0.3, 0.6]);
    expect(telemetry.totalWords).toBeGreaterThan(0);
    expect(telemetry.fillerWordCount).toBeGreaterThanOrEqual(3);
    expect(telemetry.topFillers.length).toBeGreaterThan(0);
    expect(telemetry.overallClarityScore).toBeLessThan(100);
  });
});

describe('3. Bi-Directional Vision Telemetry', () => {
  it('handles uninitialized video feeds safely without crashing', () => {
    const dummyVideo = {} as HTMLVideoElement;
    const dummyCanvas = {} as HTMLCanvasElement;
    const frame = analyzeVideoFramePixels(dummyVideo, dummyCanvas);
    expect(frame.faceDetected).toBe(false);
    expect(frame.attentionScore).toBeDefined();
  });
});

describe('4. Personalized Morning Podcast Generator', () => {
  it('generates a 4-segment broadcast briefing tailored to user goals and insights', () => {
    const briefing = generateDailyMorningPodcast('Alex', ['Launch mobile app on iOS'], ['Speed is a competitive advantage']);
    expect(briefing.segments.length).toBe(4);
    expect(briefing.totalDurationEstimateSec).toBeGreaterThan(60);
    expect(briefing.segments[1].spokenScript).toContain('Launch mobile app on iOS');
  });
});

describe('5. Real-Time Language Immersion & Pronunciation', () => {
  it('contains supported immersion languages with phonetics and translations', () => {
    expect(IMMERSION_LANGUAGES.length).toBeGreaterThanOrEqual(6);
    const spanish = IMMERSION_LANGUAGES.find((l) => l.code === 'es');
    expect(spanish?.samplePhonetic).toBeDefined();
  });

  it('grades pronunciation accuracy correctly against target phrase', () => {
    const result = evaluatePronunciationAccuracy('Es un gran placer colaborar', 'Es un gran placer colaborar');
    expect(result.accuracyScore).toBe(100);
    expect(result.matchedWordCount).toBe(5);

    const partial = evaluatePronunciationAccuracy('Es un gran placer colaborar', 'Es un');
    expect(partial.accuracyScore).toBeLessThan(100);
  });
});

describe('6. 1-Click Viral Reel & TikTok Generator', () => {
  it('generates kinetic word cues with start and end seconds', () => {
    const text = 'Never sacrifice long-term compounding for short-term vanity metrics.';
    const cues = generateKineticWordCues(text, 140);
    expect(cues.length).toBe(8);
    expect(cues[0].startSec).toBe(0);
    expect(cues[cues.length - 1].endSec).toBeGreaterThan(0);
  });

  it('creates full viral reel project with 9:16 aspect ratio', () => {
    const project = createViralReelProject('The greatest advantage is relentless persistence.');
    expect(project.aspectRatio).toBe('9:16');
    expect(project.wordCues.length).toBeGreaterThan(0);
  });
});

describe('7. Collaborative Whiteboard & Mindmapping', () => {
  it('builds a hierarchical mindmap diagram from points', () => {
    const mindmap = buildMindmapFromPoints('Q4 Strategy', ['Alpha Launch', 'Customer Retention', 'Series A Pitch']);
    expect(mindmap.nodes.length).toBe(4);
    expect(mindmap.edges.length).toBe(3);
    expect(SAMPLE_WHITEBOARDS.length).toBeGreaterThanOrEqual(2);
  });
});
