import { describe, expect, it } from 'vitest';
import { evaluateBargeIn, pickBackchannelPhrase } from '@/lib/duplex-voice-vision';
import { simulateRemotePeerTurn } from '@/lib/multiplayer-3d-room';
import { ARTICULATION_GUIDES, computePitchContourComparison } from '@/lib/pronunciation-xray';
import { STROKE_ORDER_GUIDES, extractEssayFromImageDataUrl } from '@/lib/ocr-and-strokes';
import {
  BUILT_IN_LOOK_PRESETS,
  getUnlockedProgressionBadges,
} from '@/lib/look-presets-store';

describe('Next-Gen Duplex, Multiplayer 3D, Pronunciation X-Ray, OCR/Strokes & Look Presets', () => {
  it('supports full-duplex barge-in detection and multilingual backchanneling', () => {
    const fakeAnalyser = {
      fftSize: 8,
      getByteTimeDomainData: (arr: Uint8Array) => {
        arr.fill(220); // high RMS speech burst
      },
    } as unknown as AnalyserNode;

    const barge = evaluateBargeIn({ analyser: fakeAnalyser, isAvatarSpeaking: true, threshold: 0.08 });
    expect(barge.shouldInterrupt).toBe(true);
    expect(barge.rms).toBeGreaterThan(0.2);
    expect(pickBackchannelPhrase('vi-VN', 0)).toContain('Ừ');
  });

  it('auto-translates remote peer turns in Multiplayer 3D Exchange Rooms', async () => {
    const peer = await simulateRemotePeerTurn({
      peerName: 'Marcus',
      peerAvatarUrl: '/avatars/enterprise/business-male-04.glb',
      peerLang: 'es',
      viewerLang: 'en',
      peerText: 'Hola amigo, vamos a practicar.',
    });
    expect(peer.avatarUrl).toBe('/avatars/enterprise/business-male-04.glb');
    expect(peer.lastTranslatedText).toBeTruthy();
    expect(peer.isSpeaking).toBe(true);
  });

  it('computes pitch-contour alignment and articulation guides', () => {
    const res = computePitchContourComparison(
      'Consistent practice leads to fluent conversation',
      'Consistent practice leads to fluent conversation'
    );
    expect(res.nativeCurve.length).toBeGreaterThanOrEqual(6);
    expect(res.alignmentScore).toBeGreaterThanOrEqual(85);
    expect(ARTICULATION_GUIDES.length).toBeGreaterThanOrEqual(4);
  });

  it('provides stroke-order guides and graceful offline photo-to-essay OCR fallback', async () => {
    expect(STROKE_ORDER_GUIDES.map((g) => g.lang)).toEqual(['ja', 'zh', 'ko']);
    const ocr = await extractEssayFromImageDataUrl('data:image/jpeg;base64,AAAA');
    expect(ocr.text.length).toBeGreaterThan(20);
  });

  it('provides built-in look/pose presets and progression badge unlocks', () => {
    expect(BUILT_IN_LOOK_PRESETS.length).toBeGreaterThanOrEqual(3);
    const badges = getUnlockedProgressionBadges({
      xp: 120,
      streakDays: 3,
      savedMocksCount: 1,
      bestBand: 7.0,
    });
    expect(badges.every((b) => b.unlocked)).toBe(true);
  });
});
