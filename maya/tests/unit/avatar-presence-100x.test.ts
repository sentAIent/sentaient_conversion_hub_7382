import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  AVATAR_CAMERA_ORDER,
  AVATAR_CAMERA_SHOTS,
  AVATAR_LIGHTING_ORDER,
  AVATAR_STAGE_GESTURES,
  AVATAR_STAGE_LIGHTING_PRESETS,
  AvatarPresenceEngine,
  normalizeCameraShotId,
  normalizeLightingPresetId,
} from '@/lib/avatar-presence';
import {
  applyFacialExpressionToGlbMesh,
  applyFacialExpressionToVrm,
} from '@/lib/avatar-expressions';
import {
  AVATAR_CAMERA_ORDER as WIDGET_CAMERA_ORDER,
  AVATAR_CAMERA_SHOTS as WIDGET_CAMERA_SHOTS,
  AVATAR_LIGHTING_ORDER as WIDGET_LIGHTING_ORDER,
  AVATAR_STAGE_GESTURES as WIDGET_STAGE_GESTURES,
  AVATAR_STAGE_LIGHTING_PRESETS as WIDGET_STAGE_LIGHTING_PRESETS,
  AvatarPresenceEngine as WidgetAvatarPresenceEngine,
  normalizeCameraShotId as widgetNormalizeCameraShotId,
  normalizeLightingPresetId as widgetNormalizeLightingPresetId,
} from '../../../src/services/mayaAvatarPresence.js';
import {
  applyFacialExpressionToGlbMesh as widgetApplyFacialExpressionToGlbMesh,
  applyFacialExpressionToVrm as widgetApplyFacialExpressionToVrm,
} from '../../../src/services/mayaAvatarControls.js';
import {
  buildVisemeTimelineFromCharAlignment,
  createAcousticLipSyncState,
  evaluateLipSyncFrame,
  LipSyncController,
} from '@/lib/avatar-lipsync';
import { applyPhysicalPortraitMaterialPass } from '@/lib/avatar-lighting';
import { hasClipStudioAccess, hasPhotorealisticAccess } from '@/lib/ecosystem-orchestrator';
import {
  buildVisemeTimelineFromCharAlignment as widgetBuildVisemeTimelineFromCharAlignment,
  createAcousticLipSyncState as widgetCreateAcousticLipSyncState,
  evaluateLipSyncFrame as widgetEvaluateLipSyncFrame,
  LipSyncController as WidgetLipSyncController,
} from '../../../src/services/mayaLipSync.js';
import { applyPhysicalPortraitMaterialPass as widgetApplyPhysicalPortraitMaterialPass } from '../../../src/services/mayaAvatarLighting.js';
import {
  hasClipStudioAccess as widgetHasClipStudioAccess,
  hasPhotorealisticAccess as widgetHasPhotorealisticAccess,
} from '../../../src/context/PassportContext.jsx';

function createMockMesh(morphNames: string[]): THREE.Mesh {
  const dict: Record<string, number> = {};
  const inf: number[] = [];
  morphNames.forEach((n, idx) => {
    dict[n] = idx;
    inf.push(0);
  });
  return {
    morphTargetDictionary: dict,
    morphTargetInfluences: inf,
  } as unknown as THREE.Mesh;
}

describe('Avatar 100x Upgrade — Presence, Lighting, Gaze & Studio/Widget Parity', () => {
  it('maintains 1:1 configuration parity between Maya Studio and Website Widget', () => {
    expect(WIDGET_LIGHTING_ORDER).toEqual(AVATAR_LIGHTING_ORDER);
    expect(WIDGET_CAMERA_ORDER).toEqual(AVATAR_CAMERA_ORDER);
    expect(WIDGET_STAGE_LIGHTING_PRESETS).toEqual(AVATAR_STAGE_LIGHTING_PRESETS);
    expect(WIDGET_CAMERA_SHOTS).toEqual(AVATAR_CAMERA_SHOTS);
    expect(WIDGET_STAGE_GESTURES).toEqual(AVATAR_STAGE_GESTURES);

    expect(AVATAR_LIGHTING_ORDER).toEqual(['studio', 'boardroom', 'daylight', 'hologram', 'noir']);
    expect(AVATAR_CAMERA_ORDER).toEqual(['face', 'portrait', 'three_quarter', 'full']);
    expect(AVATAR_CAMERA_SHOTS.three_quarter.yawOffsetRad).toBeCloseTo(0.27, 4);

    expect(normalizeLightingPresetId('NOIR')).toBe('noir');
    expect(widgetNormalizeLightingPresetId('unknown')).toBe('studio');
    expect(normalizeCameraShotId('THREE_QUARTER')).toBe('three_quarter');
    expect(widgetNormalizeCameraShotId('')).toBe('face');
  });

  it('produces identical deterministic presence frames in Studio and Widget engines', () => {
    const studioEngine = new AvatarPresenceEngine();
    const widgetEngine = new WidgetAvatarPresenceEngine();

    studioEngine.triggerAcknowledge(0.5, 1.45);
    widgetEngine.triggerAcknowledge(0.5, 1.45);

    const fStudio = studioEngine.step({
      time: 0.75,
      dt: 0.016,
      isSpeaking: true,
      talkValue: 0.68,
      pointerX: 0.35,
      pointerY: 0.2,
    });
    const fWidget = widgetEngine.step({
      time: 0.75,
      dt: 0.016,
      isSpeaking: true,
      talkValue: 0.68,
      pointerX: 0.35,
      pointerY: 0.2,
    });

    expect(fWidget).toEqual(fStudio);
    expect(fStudio.acknowledgeWeight).toBeGreaterThan(0.5);
    expect(fStudio.cheekWarmth).toBeGreaterThan(0.05);
    expect(fStudio.vocalBrowBoost).toBeGreaterThan(0.05);
  });

  it('drives asymmetric natural blinks and conversational arm emphasis without out-of-range spikes', () => {
    const engine = new AvatarPresenceEngine();
    let maxBlink = 0;
    let sawPartialBlink = false;
    let peakArmWeight = 0;

    for (let i = 0; i < 240; i++) {
      const time = i * 0.016;
      const speaking = time < 2.2;
      const frame = engine.step({
        time,
        dt: 0.016,
        isSpeaking: speaking,
        talkValue: speaking ? 0.65 : 0,
        pointerX: 0.1,
        pointerY: 0.05,
      });
      expect(frame.blinkVal).toBeGreaterThanOrEqual(0);
      expect(frame.blinkVal).toBeLessThanOrEqual(1);
      if (frame.blinkVal > 0.05 && frame.blinkVal < 0.95) sawPartialBlink = true;
      maxBlink = Math.max(maxBlink, frame.blinkVal);
      peakArmWeight = Math.max(peakArmWeight, frame.convoArmRight.activeWeight);
    }

    expect(maxBlink).toBeGreaterThan(0.9);
    expect(sawPartialBlink).toBe(true);
    expect(peakArmWeight).toBeGreaterThan(0.35);

    const idleAfterSpeech = engine.step({
      time: 6.5,
      dt: 0.05,
      isSpeaking: false,
      talkValue: 0,
    });
    expect(idleAfterSpeech.convoArmRight.activeWeight).toBeLessThan(0.2);
  });

  it('applies thinking upward eye bias cleanly', () => {
    const engine = new AvatarPresenceEngine();
    let lastFrame = engine.step({ time: 0.1, dt: 0.016, isSpeaking: false, isThinking: true });
    for (let i = 1; i < 60; i++) {
      lastFrame = engine.step({
        time: 0.1 + i * 0.03,
        dt: 0.03,
        isSpeaking: false,
        isThinking: true,
        pointerX: 0,
        pointerY: 0,
      });
    }
    expect(lastFrame.eyeGazeY).toBeGreaterThan(0.15);
  });

  it('drives eyeLook*, browInnerUp, and cheekSquint* in ARKit, Rocketbox, and VALID morph targets with 1:1 Widget parity', () => {
    const arkitNames = [
      'jawOpen',
      'mouthSmile',
      'mouthSmileLeft',
      'mouthSmileRight',
      'browInnerUp',
      'browOuterUpLeft',
      'browOuterUpRight',
      'cheekSquintLeft',
      'cheekSquintRight',
      'eyeBlinkLeft',
      'eyeBlinkRight',
      'eyeLookOutLeft',
      'eyeLookInLeft',
      'eyeLookOutRight',
      'eyeLookInRight',
      'eyeLookUpLeft',
      'eyeLookUpRight',
      'eyeLookDownLeft',
      'eyeLookDownRight',
    ];
    const mStudio = createMockMesh(arkitNames);
    const mWidget = createMockMesh(arkitNames);

    const opts = {
      isSpeaking: true,
      talkValue: 0.5,
      blinkVal: 0.12,
      eyeGazeX: 0.5,
      eyeGazeY: 0.4,
      vocalBrowBoost: 0.18,
      cheekWarmth: 0.22,
      lerpAlpha: 1,
      time: 1.0,
    };

    applyFacialExpressionToGlbMesh(mStudio, 'neutral', opts);
    widgetApplyFacialExpressionToGlbMesh(mWidget, 'neutral', opts);

    expect(mWidget.morphTargetInfluences).toEqual(mStudio.morphTargetInfluences);
    const d = mStudio.morphTargetDictionary!;
    const inf = mStudio.morphTargetInfluences!;
    expect(inf[d.eyeLookOutRight]).toBeCloseTo(0.36, 3);
    expect(inf[d.eyeLookInLeft]).toBeCloseTo(0.36, 3);
    expect(inf[d.eyeLookOutLeft]).toBe(0);
    expect(inf[d.eyeLookUpLeft]).toBeCloseTo(0.26, 3);
    expect(inf[d.browInnerUp]).toBeGreaterThan(0.17);
    expect(inf[d.cheekSquintLeft]).toBeGreaterThan(0.12);

    // Rocketbox parity check
    const rbNames = [
      'AK_25_JawOpen',
      'AK_03_BrowInnerUp',
      'AK_04_BrowOuterUpLeft',
      'AK_05_BrowOuterUpRight',
      'AK_07_CheekSquintLeft',
      'AK_08_CheekSquintRight',
      'AK_09_EyeBlinkLeft',
      'AK_10_EyeBlinkRight',
      'AK_11_EyeLookDownLeft',
      'AK_12_EyeLookDownRight',
      'AK_13_EyeLookInLeft',
      'AK_14_EyeLookInRight',
      'AK_15_EyeLookOutLeft',
      'AK_16_EyeLookOutRight',
      'AK_17_EyeLookUpLeft',
      'AK_18_EyeLookUpRight',
      'AK_44_MouthSmileLeft',
      'AK_45_MouthSmileRight',
    ];
    const rbStudio = createMockMesh(rbNames);
    const rbWidget = createMockMesh(rbNames);
    applyFacialExpressionToGlbMesh(rbStudio, 'happy', { ...opts, eyeGazeX: -0.4, eyeGazeY: -0.3 });
    widgetApplyFacialExpressionToGlbMesh(rbWidget, 'happy', { ...opts, eyeGazeX: -0.4, eyeGazeY: -0.3 });
    expect(rbWidget.morphTargetInfluences).toEqual(rbStudio.morphTargetInfluences);
    expect(rbStudio.morphTargetInfluences![rbStudio.morphTargetDictionary!.AK_15_EyeLookOutLeft]).toBeGreaterThan(0.25);
    expect(rbStudio.morphTargetInfluences![rbStudio.morphTargetDictionary!.AK_11_EyeLookDownLeft]).toBeGreaterThan(0.15);

    // VALID parity check
    const validNames = [
      'h_expressions.MouthOpen_h',
      'h_expressions.LbrowUp_h',
      'h_expressions.RbrowUp_h',
      'h_expressions.Lsquint_h',
      'h_expressions.Rsquint_h',
      'h_expressions.LsmileClose_h',
      'h_expressions.RsmileClose_h',
    ];
    const vStudio = createMockMesh(validNames);
    const vWidget = createMockMesh(validNames);
    applyFacialExpressionToGlbMesh(vStudio, 'neutral', opts);
    widgetApplyFacialExpressionToGlbMesh(vWidget, 'neutral', opts);
    expect(vWidget.morphTargetInfluences).toEqual(vStudio.morphTargetInfluences);
    expect(vStudio.morphTargetInfluences![vStudio.morphTargetDictionary!['h_expressions.LbrowUp_h']]).toBeGreaterThan(0.14);
    expect(vStudio.morphTargetInfluences![vStudio.morphTargetDictionary!['h_expressions.Lsquint_h']]).toBeGreaterThan(0.1);
  });

  it('rotates VRM eye bones smoothly with gaze and keeps eye look zero when omitted', () => {
    const makeVrm = () => {
      const store: Record<string, number> = {};
      const leftEye = { rotation: new THREE.Euler() };
      const rightEye = { rotation: new THREE.Euler() };
      return {
        leftEye,
        rightEye,
        expressionManager: {
          expressionMap: { blinkLeft: {}, blinkRight: {}, happy: {}, surprised: {}, relaxed: {}, sad: {}, angry: {}, aa: {}, ih: {}, ou: {}, oh: {} },
          getValue: (k: string) => store[k] || 0,
          setValue: (k: string, v: number) => {
            store[k] = v;
          },
        },
        humanoid: {
          getNormalizedBoneNode: (name: string) =>
            name === 'leftEye' ? leftEye : name === 'rightEye' ? rightEye : null,
        },
      };
    };

    const sVrm = makeVrm();
    const wVrm = makeVrm();
    const opts = {
      isSpeaking: true,
      talkValue: 0.4,
      blinkVal: 0.2,
      eyeGazeX: 0.5,
      eyeGazeY: 0.5,
      vocalBrowBoost: 0.2,
      cheekWarmth: 0.2,
      lerpAlpha: 1,
      time: 0.5,
    };

    applyFacialExpressionToVrm(sVrm, 'neutral', opts);
    widgetApplyFacialExpressionToVrm(wVrm, 'neutral', opts);

    expect(sVrm.leftEye.rotation.y).toBeCloseTo(-0.07, 4);
    expect(sVrm.leftEye.rotation.x).toBeCloseTo(-0.045, 4);
    expect(wVrm.leftEye.rotation.y).toBeCloseTo(sVrm.leftEye.rotation.y, 6);
    expect(wVrm.rightEye.rotation.x).toBeCloseTo(sVrm.rightEye.rotation.x, 6);
  });

  it('damps static smile corners during active speech lip-sync while keeping them full at rest', () => {
    const rbNames = ['AK_25_JawOpen', 'AK_44_MouthSmileLeft', 'AK_45_MouthSmileRight'];
    const resting = createMockMesh(rbNames);
    const speakingO = createMockMesh(rbNames);

    const lipO = {
      sil: 0, PP: 0, FF: 0, TH: 0, DD: 0, KK: 0, CH: 0, SS: 0, RR: 0,
      AA: 0.1, E: 0, I: 0, O: 0.85, U: 0.1, jawOpen: 0.42, energy: 0.85,
    };

    applyFacialExpressionToGlbMesh(resting, 'happy', {
      isSpeaking: false,
      talkValue: 0,
      blinkVal: 0,
      lerpAlpha: 1,
    });
    applyFacialExpressionToGlbMesh(speakingO, 'happy', {
      isSpeaking: true,
      talkValue: 0.85,
      lipSync: lipO as any,
      blinkVal: 0,
      lerpAlpha: 1,
    });

    const d = resting.morphTargetDictionary!;
    expect(resting.morphTargetInfluences![d.AK_44_MouthSmileLeft]).toBeCloseTo(0.52, 2);
    expect(speakingO.morphTargetInfluences![d.AK_44_MouthSmileLeft]).toBeLessThan(0.2);

    const vrmRestStore: Record<string, number> = {};
    const vrmSpeakStore: Record<string, number> = {};
    const makeVrm = (store: Record<string, number>) => ({
      expressionManager: {
        expressionMap: { happy: {}, surprised: {}, relaxed: {}, sad: {}, angry: {}, aa: {}, ih: {}, ou: {}, oh: {}, blink: {} },
        getValue: (k: string) => store[k] || 0,
        setValue: (k: string, v: number) => { store[k] = v; },
      },
    });
    applyFacialExpressionToVrm(makeVrm(vrmRestStore), 'happy', { isSpeaking: false, talkValue: 0, blinkVal: 0, lerpAlpha: 1 });
    applyFacialExpressionToVrm(makeVrm(vrmSpeakStore), 'happy', { isSpeaking: true, talkValue: 0.85, lipSync: lipO as any, blinkVal: 0, lerpAlpha: 1 });
    expect(vrmRestStore.happy).toBeGreaterThan(0.75);
    expect(vrmSpeakStore.happy).toBeLessThan(0.25);
  });

  it('builds exact millisecond-locked viseme timelines from char alignments & closes overrun browser fallback', () => {
    const alignment = {
      characters: ['h', 'e', 'l', 'l', 'o', ' ', 'b', 'y', 'e'],
      character_start_times_seconds: [0.0, 0.06, 0.14, 0.2, 0.28, 0.38, 0.5, 0.56, 0.64],
      character_end_times_seconds: [0.06, 0.14, 0.2, 0.28, 0.38, 0.5, 0.56, 0.64, 0.75],
    };

    const tlStudio = buildVisemeTimelineFromCharAlignment(alignment);
    const tlWidget = widgetBuildVisemeTimelineFromCharAlignment(alignment);
    expect(tlStudio).toEqual(tlWidget);
    expect(tlStudio).not.toBeNull();
    expect(tlStudio!.durationSec).toBeCloseTo(0.75, 3);
    expect(tlStudio!.segments.some((s) => s.viseme === 'PP' && s.startSec === 0.5)).toBe(true);

    const ctrl = new LipSyncController();
    const wCtrl = new WidgetLipSyncController();
    ctrl.startAudioClip('hello bye', 0.75, null, { charAlignment: alignment });
    wCtrl.startAudioClip('hello bye', 0.75, null, { charAlignment: alignment });
    expect(wCtrl.sample(0)).not.toBeNull();

    // Browser fallback closes cleanly to sil once estimated duration overruns
    ctrl.startBrowserUtterance('hi', 1.0);
    const farFutureMs = performance.now() + 30000;
    const closedFrame = evaluateLipSyncFrame({
      isSpeaking: true,
      analyser: null,
      controller: ctrl,
      nowMs: farFutureMs,
    });
    const widgetClosedFrame = widgetEvaluateLipSyncFrame({
      isSpeaking: true,
      analyser: null,
      controller: wCtrl,
      nowMs: farFutureMs,
    });
    expect(closedFrame.jawOpen).toBe(0);
    expect(closedFrame.sil).toBe(1);
    expect(widgetClosedFrame).toBeDefined();
  });

  it('enforces Option 1 Photorealistic tier gating cleanly with Admin strict-tier test support', () => {
    // Studio strict tier checks
    expect(hasPhotorealisticAccess('free', 'admin@sentaient.com', true)).toBe(false);
    expect(hasClipStudioAccess('free', 'admin@sentaient.com', true)).toBe(false);
    expect(hasPhotorealisticAccess('pro', 'admin@sentaient.com', true)).toBe(true);
    expect(hasPhotorealisticAccess('premium', 'admin@sentaient.com', true)).toBe(true);
    expect(hasPhotorealisticAccess('enterprise', null, true)).toBe(true);
    expect(hasPhotorealisticAccess('admin', null, true)).toBe(true);

    // Widget PassportContext strict tier checks
    expect(widgetHasPhotorealisticAccess({ tier: 'Free', isAdmin: true }, { strictTier: true })).toBe(false);
    expect(widgetHasClipStudioAccess({ tier: 'Explorer', isAdmin: true }, { strictTier: true })).toBe(false);
    expect(widgetHasPhotorealisticAccess({ tier: 'Premium', isAdmin: true }, { strictTier: true })).toBe(true);
    expect(widgetHasPhotorealisticAccess({ tier: 'Enterprise', isAdmin: true }, { strictTier: true })).toBe(true);
    expect(widgetHasPhotorealisticAccess({ tier: 'Admin', isAdmin: true }, { strictTier: true })).toBe(true);
    // Non-strict Admin convenience preserved
    expect(widgetHasPhotorealisticAccess({ tier: 'Explorer', isAdmin: true })).toBe(true);
  });

  it('calibrates glossy cornea catchlights and warm subsurface skin bounce in 1:1 Studio/Widget parity', () => {
    const makeGroup = () => {
      const g = new THREE.Group();
      const skinMesh = new THREE.Mesh(
        new THREE.BoxGeometry(),
        new THREE.MeshStandardMaterial({ name: '_Body', roughness: 0.5, metalness: 0 })
      );
      const eyeMesh = new THREE.Mesh(
        new THREE.BoxGeometry(),
        new THREE.MeshStandardMaterial({ name: 'Cornea_Mat', roughness: 0.3, metalness: 0.2 })
      );
      g.add(skinMesh, eyeMesh);
      return { g, skinMat: skinMesh.material as THREE.MeshStandardMaterial, eyeMat: eyeMesh.material as THREE.MeshStandardMaterial };
    };

    const s = makeGroup();
    const w = makeGroup();
    applyPhysicalPortraitMaterialPass(s.g, 1.0);
    widgetApplyPhysicalPortraitMaterialPass(w.g, 1.0);

    expect(s.eyeMat.roughness).toBeLessThanOrEqual(0.05);
    expect(s.eyeMat.envMapIntensity).toBeGreaterThanOrEqual(1.85);
    expect(s.skinMat.roughness).toBeCloseTo(0.68, 3);
    expect(s.skinMat.emissiveIntensity).toBeCloseTo(0.045, 4);
    expect(w.skinMat.emissiveIntensity).toBeCloseTo(s.skinMat.emissiveIntensity, 4);
    expect(w.eyeMat.roughness).toBeCloseTo(s.eyeMat.roughness, 4);
  });

  it('closes mouth (jawOpen === 0, AA === 0) on inter-word spaces even when audio analyser has active RMS', () => {
    const noisyAnalyser = {
      fftSize: 512,
      frequencyBinCount: 256,
      context: { sampleRate: 48000 } as BaseAudioContext,
      getFloatTimeDomainData(arr: Float32Array) {
        for (let i = 0; i < arr.length; i += 1) arr[i] = 0.14 * Math.sin(i * 0.25);
      },
      getByteFrequencyData(arr: Uint8Array) {
        arr.fill(0);
        for (let b = 4; b < 20; b += 1) arr[b] = 200;
      },
    } as unknown as AnalyserNode;

    const alignment = {
      characters: ['h', 'a', ' ', 'b', 'a'],
      character_start_times_seconds: [0.0, 0.08, 0.2, 0.55, 0.65],
      character_end_times_seconds: [0.08, 0.2, 0.55, 0.65, 0.85],
    };

    const sCtrl = new LipSyncController();
    const wCtrl = new WidgetLipSyncController();
    const fakeAudio = { duration: 0.85, currentTime: 0.35, paused: false } as HTMLAudioElement;
    sCtrl.startAudioClip('ha ba', 0.85, fakeAudio, { charAlignment: alignment });
    wCtrl.startAudioClip('ha ba', 0.85, fakeAudio as any, { charAlignment: alignment });

    const sAc = createAcousticLipSyncState();
    const wAc = widgetCreateAcousticLipSyncState();
    const sPause = evaluateLipSyncFrame({ isSpeaking: true, analyser: noisyAnalyser, acousticState: sAc, controller: sCtrl });
    const wPause = widgetEvaluateLipSyncFrame({ isSpeaking: true, analyser: noisyAnalyser as any, acousticState: wAc as any, controller: wCtrl, nowMs: performance.now() });

    expect(sPause.jawOpen).toBe(0);
    expect(sPause.AA).toBe(0);
    expect(wPause.jawOpen).toBe(0);
    expect(wPause.AA).toBe(0);
  });
});
