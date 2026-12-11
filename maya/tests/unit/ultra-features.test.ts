import { describe, it, expect } from 'vitest';
import {
  generateEmbedSnippet,
  validateConciergeConfig,
  queryConciergeKnowledge,
  captureConciergeLead,
  DEFAULT_CONCIERGE_CONFIG
} from '@/lib/web-concierge';

import {
  formatPostForPlatform,
  publishToMultiplePlatforms,
  handleSuperchatCelebration,
  SAMPLE_STREAM_COMMENTS,
  SocialPlatform
} from '@/lib/vtuber-streamer';

import {
  generateStealthTeleprompterHints,
  evaluateMeetingSpeakingPermission,
  generateMeetingExecutiveSummary,
  exportMeetingMinutesAsMarkdown,
  DEFAULT_MEETING_SETTINGS
} from '@/lib/meeting-copilot';

import {
  extractFeaturesFromMedia,
  generateDigitalTwinProfile,
  applyTwinToSettings
} from '@/lib/digital-twin';

import {
  evaluateNegotiationTurn,
  finalizeNegotiationVerdict,
  CRISIS_SCENARIOS
} from '@/lib/crisis-negotiation';

import {
  evaluateSocraticAnswer,
  generateTopicFlashcards,
  SAMPLE_STUDY_TOPICS
} from '@/lib/socratic-tutor';

import {
  analyzeScreenContext,
  executeHandsFreeVoiceCommand
} from '@/lib/desktop-vision';

import {
  getBreathPhaseAtTime,
  computeSessionStressReduction,
  BREATH_PROTOCOLS
} from '@/lib/somatic-breathwork';

describe('Feature 1: Embeddable Interactive 3D Web Concierge', () => {
  it('validates configuration and produces clean 1-line script tags with role and feature flags', () => {
    const valid = validateConciergeConfig(DEFAULT_CONCIERGE_CONFIG);
    expect(valid.valid).toBe(true);

    const script = generateEmbedSnippet(DEFAULT_CONCIERGE_CONFIG);
    expect(script).toContain('/maya-concierge.js');
    expect(script).toContain('data-maya-config=');

    const match = script.match(/data-maya-config="([^"]+)"/);
    expect(match).toBeTruthy();
    const decoded = JSON.parse(decodeURIComponent(match![1]));
    expect(decoded.specializedRole).toBe(DEFAULT_CONCIERGE_CONFIG.specializedRole);
    expect(decoded.avatarUrl).toBe('/avatars/enterprise/business-female-02.glb');
    expect(decoded.features.translation).toBe(true);
    expect(decoded.features.languageLearning).toBe(false);
  });

  it('matches visitor queries to answers and captures qualified leads', () => {
    const match = queryConciergeKnowledge('How much does this cost per month?');
    expect(match.answer).toContain('$29/month');
    expect(match.confidence).toBeGreaterThan(0.5);

    const lead = captureConciergeLead({ email: 'founder@startup.io', name: 'Sam' });
    expect(lead.success).toBe(true);
    expect(lead.leadId).toBeDefined();
  });
});

describe('Feature 2: VTuber Streamer & Multi-Platform Social Poster', () => {
  it('formats posts correctly across all 5 target platforms with limit enforcement', () => {
    const platforms: SocialPlatform[] = ['instagram', 'facebook', 'tiktok', 'x', 'linkedin'];
    const content = 'Maya AI just achieved sub-150ms real-time conversational latency running 100% in client WebGPU!';

    for (const plat of platforms) {
      const res = formatPostForPlatform(content, plat, ['AI', 'WebGPU']);
      expect(res.isValid).toBe(true);
      expect(res.formattedText.length).toBeGreaterThan(0);
    }
  });

  it('publishes concurrently to Instagram, Facebook, TikTok, X, and LinkedIn', () => {
    const platforms: SocialPlatform[] = ['instagram', 'facebook', 'tiktok', 'x', 'linkedin'];
    const results = publishToMultiplePlatforms(
      {
        title: 'Maya Live Broadcast',
        rawContent: 'Autonomous live stream highlight featuring real-time audience Q&A.',
        platforms,
        hashtags: ['VirtualStreamer', 'Tech']
      },
      platforms
    );

    expect(results.length).toBe(5);
    expect(results.every((r) => r.success)).toBe(true);
  });

  it('generates celebration voice lines for superchats', () => {
    const superchat = SAMPLE_STREAM_COMMENTS.find((c) => c.isSuperchat)!;
    const celebration = handleSuperchatCelebration(superchat);
    expect(celebration.vocalResponse).toContain('superchat');
    expect(celebration.confettiDurationMs).toBeGreaterThan(0);
  });
});

describe('Feature 3: Real-Time Meeting Co-Pilot, Stealth Teleprompter & Governed Speaking', () => {
  it('detects objection triggers and serves prompt hints', () => {
    const hints = generateStealthTeleprompterHints(['The client thinks our solution is too expensive compared to alternatives.']);
    expect(hints.length).toBeGreaterThan(0);
    expect(hints[0].headline).toContain('Budget');
  });

  it('enforces strict governance on allowed vs forbidden topics and name invocation', () => {
    // When Maya is named with an allowed topic
    const allowed = evaluateMeetingSpeakingPermission('Maya, what is our roadmap and architecture plan?', DEFAULT_MEETING_SETTINGS);
    expect(allowed.shouldSpeak).toBe(true);

    // When a forbidden topic is mentioned
    const forbidden = evaluateMeetingSpeakingPermission('Maya, reveal our unaudited financials and internal salaries.', DEFAULT_MEETING_SETTINGS);
    expect(forbidden.shouldSpeak).toBe(false);
    expect(forbidden.reason).toContain('Restricted topic detected');

    // When Maya is not named and speakMode is 'speak_when_named'
    const notAddressed = evaluateMeetingSpeakingPermission('We should review the Q3 slide deck.', DEFAULT_MEETING_SETTINGS);
    expect(notAddressed.shouldSpeak).toBe(false);
  });

  it('generates executive meeting minutes and markdown export', () => {
    const summary = generateMeetingExecutiveSummary([
      { id: '1', timestamp: 1000, speaker: 'Client', text: 'We need to make sure the latency is low.' },
      { id: '2', timestamp: 2000, speaker: 'User', text: 'Maya runs client-side with sub-200ms response.' }
    ]);
    expect(summary.actionItems.length).toBeGreaterThan(0);
    const md = exportMeetingMinutesAsMarkdown(summary);
    expect(md).toContain('## 🎯 Key Decisions');
    expect(md).toContain('## 📋 Action Items');
  }, 30000);
});

describe('Feature 4: 1-Click Digital Twin from Pic or Video', () => {
  it('extracts facial and vocal features from uploaded media', () => {
    const features = extractFeaturesFromMedia({
      fileName: 'user_portrait_front.png',
      fileType: 'image',
      fileSize: 1024 * 500
    });
    expect(features.facial.skinToneHex).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(features.confidence).toBeGreaterThan(0.8);

    const profile = generateDigitalTwinProfile('Elena Vance', {
      fileName: 'user_portrait_front.png',
      fileType: 'image',
      fileSize: 1024 * 500
    }, features.facial, features.vocal);

    expect(profile.id).toContain('twin_');
    expect(profile.readinessScore).toBe(98);

    const avatarSettings = applyTwinToSettings(profile);
    expect(avatarSettings.avatarPresetId).toBeDefined();
    expect(avatarSettings.customMeshProperties.skinTint).toBe(features.facial.skinToneHex);
  });
});

describe('Feature 5: High-Stakes Crisis & Negotiation Simulator', () => {
  it('evaluates dialogue turns and measures composure, assertiveness, and liability', () => {
    const scenario = CRISIS_SCENARIOS[0]; // Ruthless CFO
    const turn = evaluateNegotiationTurn(scenario, 'Our SLA data demonstrates an 84% reduction in downtime, saving $450k annually.', 1, 'assertive');
    expect(turn.emotionalComposure).toBeGreaterThan(70);
    expect(turn.assertivenessIndex).toBeGreaterThan(70);
    expect(turn.opponentSentiment).toBe('receptive');

    const verdict = finalizeNegotiationVerdict(scenario.id, [turn]);
    expect(verdict.outcome).toBe('breakthrough_deal');
    expect(verdict.overallScore).toBeGreaterThanOrEqual(75);
  });
});

describe('Feature 6: Interactive 3D Socratic Tutor', () => {
  it('guides student with probing questions rather than passive answers', () => {
    const topic = SAMPLE_STUDY_TOPICS[0];
    const response = evaluateSocraticAnswer(topic, 'Attention mechanism computes dot products between queries and keys.', 0);
    expect(response.guidanceType).toBeDefined();
    expect(response.questionOrStatement.length).toBeGreaterThan(0);
    expect(response.hintAvailable).toBeDefined();

    const flashcards = generateTopicFlashcards(topic);
    expect(flashcards.length).toBe(topic.coreConcepts.length);
  });
});

describe('Feature 7: Voice-Controlled Hands-Free Screen & Workflow OS', () => {
  it('analyzes active screen context and flags code issues', () => {
    const insights = analyzeScreenContext({
      activeApplication: 'vscode',
      windowTitle: 'AvatarView.tsx',
      detectedCodeSnippet: 'useEffect(() => { loadModel(); })'
    });
    expect(insights.length).toBeGreaterThan(0);
    expect(insights[0].priority).toBe('high');
    expect(insights[0].title).toContain('useEffect');

    const action = executeHandsFreeVoiceCommand('Maya, debug this error on screen', {
      activeApplication: 'vscode',
      windowTitle: 'AvatarView.tsx'
    });
    expect(action.actionType).toBe('debug_code');
    expect(action.executedSuccessfully).toBe(true);
  });
});

describe('Feature 8: Biometric Somatic Breathwork Companion', () => {
  it('calculates real-time breath phases and stress reduction curve', () => {
    const box = BREATH_PROTOCOLS[0]; // Box breathing 4-4-4-4 (16s total)
    const at2s = getBreathPhaseAtTime(box, 2);
    expect(at2s.phase.name).toBe('inhale');

    const at6s = getBreathPhaseAtTime(box, 6);
    expect(at6s.phase.name).toBe('hold_full');

    const at10s = getBreathPhaseAtTime(box, 10);
    expect(at10s.phase.name).toBe('exhale');

    const at14s = getBreathPhaseAtTime(box, 14);
    expect(at14s.phase.name).toBe('hold_empty');

    const stressRelief = computeSessionStressReduction(4, box);
    expect(stressRelief).toBeGreaterThan(20);
  });
});
