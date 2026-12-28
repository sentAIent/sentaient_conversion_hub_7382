import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { hexToRgba, getMayaAvatarPreset } from '../../services/mayaEngine';
import { isSafePerformanceMode } from '../../utils/devicePerformance';
import {
  AVATAR_BODY_POSES,
  AVATAR_FACIAL_EXPRESSIONS,
  HEAD_DISPLAY_LABEL,
  LIMB_DISPLAY_LABELS,
  applyAnatomicalArmPose,
  applyAnatomicalHeadPose,
  applyFacialExpressionToGlbMesh,
  applyFacialExpressionToVrm,
  captureLimbRestPoses,
  deserializeManualPoseSnapshot,
  getAvatarBodyPose,
  normalizeBodyPoseId,
  pickLimbFromNdc,
  resolveAvatarHeadRig,
  resolveAvatarLimbChains,
  restoreHeadRestPose,
  restoreLimbRestPoses,
  serializeManualPoseSnapshot,
  solveHeadDragPose,
  solveLimbDragTarget,
} from '../../services/mayaAvatarControls';
import {
  applyAvatarAppearanceMaterials,
  applyAvatarBodyAndFaceCustomization,
  captureAvatarRigRestState,
  mergeAvatarCustomization,
} from '../../services/mayaAvatarCustomization';
import {
  applyAvatarWardrobe3D,
  disposeWardrobeAttachments,
} from '../../services/mayaAvatarWardrobe3d';
import {
  createAcousticLipSyncState,
  createSilentVisemeWeights,
  evaluateLipSyncFrame,
  sharedLipSyncController,
} from '../../services/mayaLipSync';
import {
  AVATAR_CAMERA_ORDER,
  AVATAR_CAMERA_SHOTS,
  AVATAR_LIGHTING_ORDER,
  AVATAR_STAGE_GESTURES,
  AVATAR_STAGE_LIGHTING_PRESETS,
  AvatarPresenceEngine,
  normalizeCameraShotId,
  normalizeLightingPresetId,
} from '../../services/mayaAvatarPresence';
import {
  applyPhysicalPortraitMaterialPass,
  createContactShadowTexture,
  createStudioEnvironmentTexture,
} from '../../services/mayaAvatarLighting';
import {
  buildProceduralCharacter,
  disposeProceduralCharacter,
  isProceduralAvatarUrl,
  updateProceduralCharacterFrame,
} from '../../services/mayaProceduralCharacters';

const DEFAULT_VRM_URL = '/avatars/vrm1-sample.vrm';
const VRM_REST_UPPER_ARM_Z = 1.38;
const GLB_TARGET_ARM_DOWN_RAD = 1.43;
const MAX_AVATAR_BUFFER_CACHE = 12;
const AVATAR_BUFFER_CACHE = new Map();
const PREWARMING_URLS = new Set();

function withFreshEnterpriseRevision(u) {
  if (!u || u.includes('?')) return u;
  if (u.endsWith('/business-female-01.glb') || u.endsWith('/business-female-02.glb')) {
    return `${u}?v=valid2026`;
  }
  return u;
}

export function prewarmAvatarBuffers(urls = []) {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  const cleanList = Array.from(
    new Set(
      (Array.isArray(urls) ? urls : [])
        .map((u) => String(u || '').split('#')[0])
        .filter((u) => u && !u.startsWith('procedural://') && !u.startsWith('blob:'))
        .map(withFreshEnterpriseRevision)
    )
  ).slice(0, 6);

  const run = () => {
    cleanList.forEach((url, idx) => {
      if (AVATAR_BUFFER_CACHE.has(url) || PREWARMING_URLS.has(url)) return;
      PREWARMING_URLS.add(url);
      window.setTimeout(() => {
        fetch(url, { priority: 'low' })
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .then((buf) => {
            if (buf && buf.byteLength > 0) setCachedAvatarBuffer(url, buf);
          })
          .catch(() => {})
          .finally(() => PREWARMING_URLS.delete(url));
      }, 350 + idx * 450);
    });
  };

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    window.setTimeout(run, 600);
  }
}

function setCachedAvatarBuffer(url, buf) {
  if (!url || !buf) return;
  if (AVATAR_BUFFER_CACHE.has(url)) {
    AVATAR_BUFFER_CACHE.delete(url);
  }
  while (AVATAR_BUFFER_CACHE.size >= MAX_AVATAR_BUFFER_CACHE) {
    const oldestKey = AVATAR_BUFFER_CACHE.keys().next().value;
    if (oldestKey === undefined) break;
    AVATAR_BUFFER_CACHE.delete(oldestKey);
  }
  AVATAR_BUFFER_CACHE.set(url, buf);
}

function relaxArmBoneToSide(upperArm, childBone, targetDownAngleRad = GLB_TARGET_ARM_DOWN_RAD) {
  if (!upperArm || !upperArm.parent || !childBone) return false;
  upperArm.updateMatrixWorld(true);
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  upperArm.getWorldPosition(p0);
  childBone.getWorldPosition(p1);
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  if (Math.hypot(dx, dy) < 0.0001) return false;
  const currentDownAngle = Math.atan2(-dy, Math.max(0.0001, Math.abs(dx)));
  const deltaDown = targetDownAngleRad - currentDownAngle;
  if (deltaDown <= 0.03) return false;
  const zSign = dx >= 0 ? -1 : 1;
  const pWorldQ = new THREE.Quaternion();
  upperArm.parent.getWorldQuaternion(pWorldQ);
  const worldDeltaQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), zSign * deltaDown);
  const localDelta = pWorldQ.clone().invert().multiply(worldDeltaQ).multiply(pWorldQ);
  upperArm.quaternion.premultiply(localDelta);
  upperArm.updateMatrixWorld(true);
  return true;
}

function normalizeBoneName(name) {
  return String(name || '').toLowerCase().replace(/[\s_:-]/g, '');
}

function findNormalizedBone(root, candidateNames) {
  if (!root || !Array.isArray(candidateNames) || candidateNames.length === 0) return null;
  for (const nm of candidateNames) {
    const exact = root.getObjectByName(nm);
    if (exact) return exact;
  }
  const targets = new Set(candidateNames.map(normalizeBoneName).filter(Boolean));
  let matched = null;
  root.traverse((obj) => {
    if (matched) return;
    if (targets.has(normalizeBoneName(obj.name))) {
      matched = obj;
    }
  });
  return matched;
}

function isRocketboxRig(root) {
  return Boolean(
    findNormalizedBone(root, [
      'Bip01 Head',
      'Bip01_Head',
      'Bip01 L UpperArm',
      'Bip01_L_UpperArm',
      'Bip01 R UpperArm',
      'Bip01_R_UpperArm',
    ])
  );
}

function isValidAvatarRig(root) {
  if (!root) return false;
  let found = false;
  root.traverse((obj) => {
    if (found) return;
    if (obj.isMesh && obj.morphTargetDictionary) {
      const dict = obj.morphTargetDictionary;
      if (
        dict['h_expressions.MouthOpen_h'] !== undefined ||
        dict['h_expressions.AE_AA_h'] !== undefined ||
        dict['h_expressions.ReyeClose_h'] !== undefined
      ) {
        found = true;
      }
    }
  });
  return found;
}

function applyForearmCurve(bone, angleRad) {
  if (!bone || !bone.parent) return;
  const pWorldQ = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(pWorldQ);
  const worldDeltaQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angleRad);
  const localDelta = pWorldQ.clone().invert().multiply(worldDeltaQ).multiply(pWorldQ);
  bone.quaternion.premultiply(localDelta);
  bone.updateMatrixWorld(true);
}

function setMorphValue(dict, inf, primaryKey, altKey, target, lerpAlpha) {
  const key = dict[primaryKey] !== undefined ? primaryKey : altKey && dict[altKey] !== undefined ? altKey : null;
  if (!key) return;
  const idx = dict[key];
  inf[idx] = lerpAlpha >= 1 ? target : THREE.MathUtils.lerp(inf[idx] || 0, target, lerpAlpha);
}

function relaxGlbArmsToSides(root, targetDownAngleRad = GLB_TARGET_ARM_DOWN_RAD) {
  const pairs = [
    { upper: ['Bip01 L UpperArm', 'Bip01_L_UpperArm'], child: ['Bip01 L Forearm', 'Bip01_L_Forearm', 'Bip01 L Hand', 'Bip01_L_Hand'] },
    { upper: ['Bip01 R UpperArm', 'Bip01_R_UpperArm'], child: ['Bip01 R Forearm', 'Bip01_R_Forearm', 'Bip01 R Hand', 'Bip01_R_Hand'] },
    {
      upper: ['mixamorig:LeftArm', 'mixamorigLeftArm', 'LeftArm'],
      child: ['mixamorig:LeftForeArm', 'mixamorigLeftForeArm', 'LeftForeArm', 'mixamorig:LeftHand', 'mixamorigLeftHand', 'LeftHand'],
    },
    {
      upper: ['mixamorig:RightArm', 'mixamorigRightArm', 'RightArm'],
      child: ['mixamorig:RightForeArm', 'mixamorigRightForeArm', 'RightForeArm', 'mixamorig:RightHand', 'mixamorigRightHand', 'RightHand'],
    },
  ];
  root.updateMatrixWorld(true);
  let modified = false;
  for (const pair of pairs) {
    if (relaxArmBoneToSide(findNormalizedBone(root, pair.upper), findNormalizedBone(root, pair.child), targetDownAngleRad)) {
      modified = true;
    }
  }
  return modified;
}

class MayaWebGLErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function safeDisposeObject(obj, gl) {
  if (!obj) return;
  try {
    const rawCtx = gl?.getContext?.();
    if (!rawCtx || rawCtx.isContextLost?.()) return;
  } catch {
    return;
  }
  try {
    if (obj.userData?.vrm) {
      VRMUtils.deepDispose(obj);
      return;
    }
    obj.traverse((child) => {
      if (child.geometry?.dispose) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (!m) return;
          for (const val of Object.values(m)) {
            if (val && val.isTexture && val.dispose) val.dispose();
          }
          m.dispose?.();
        });
      }
    });
  } catch {
    // ignore disposal errors on context loss
  }
}

function computeDesiredTargetY(dist, bodyCenterY = 0.81, faceY = 1.48, nearDist = 1.05, farDist = 2.85) {
  const span = Math.max(0.15, farDist - nearDist);
  const tRaw = THREE.MathUtils.clamp((farDist - dist) / span, 0, 1);
  const faceWeight = tRaw * tRaw * (3 - 2 * tRaw);
  return THREE.MathUtils.lerp(bodyCenterY, faceY, faceWeight);
}

function measureAvatarFrame(root, { isBust = false, isHalfBody = false, headBone = null } = {}) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (!box.isEmpty()) {
    const center = new THREE.Vector3();
    box.getCenter(center);
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box.min.y;
    root.updateMatrixWorld(true);
  }
  const alignedBox = new THREE.Box3().setFromObject(root);
  const totalH = alignedBox.isEmpty() ? (isBust ? 0.72 : 1.62) : Math.max(0.35, alignedBox.max.y - alignedBox.min.y);
  const totalW = alignedBox.isEmpty() ? 0.55 : Math.max(0.25, alignedBox.max.x - alignedBox.min.x);
  const totalD = alignedBox.isEmpty() ? 0.35 : Math.max(0.2, alignedBox.max.z - alignedBox.min.z);
  const bodyCenterY = totalH * 0.5;

  let faceY = totalH * (isHalfBody ? 0.78 : 0.87);
  if (isBust) {
    faceY = totalH * 0.56;
  } else if (headBone) {
    const hw = new THREE.Vector3();
    headBone.getWorldPosition(hw);
    if (Number.isFinite(hw.y) && hw.y > totalH * 0.45) {
      faceY = THREE.MathUtils.clamp(hw.y + Math.min(0.02, totalH * 0.015), totalH * 0.62, totalH * 0.94);
    }
  }

  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(16));
  const fullDist = Math.max(isBust || isHalfBody ? 1.45 : 3.4, (totalH * 0.62) / tanHalfFov);
  const minDist = Math.max(0.45, totalD * 0.5 + 0.32);
  const portraitDist = isBust
    ? Math.max(minDist + 0.22, totalH * 1.35)
    : isHalfBody
    ? Math.max(minDist + 0.25, totalH * 1.15)
    : 0.68;
  const faceDist = isBust
    ? Math.max(portraitDist + 0.25, fullDist * 0.85)
    : isHalfBody
    ? Math.max(portraitDist + 0.28, fullDist * 0.86)
    : 1.55;
  const nearElevatorDist = isBust || isHalfBody ? portraitDist : 1.05;
  const farElevatorDist = isBust || isHalfBody ? fullDist * 1.15 : Math.min(2.85, fullDist * 0.85);
  const maxDist = isBust || isHalfBody ? Math.max(4.4, fullDist * 2.6) : Math.max(5.2, fullDist * 1.6);

  return {
    bodyCenterY,
    faceY,
    totalH,
    totalW,
    totalD,
    fullDist,
    faceDist,
    portraitDist,
    minDist,
    maxDist,
    nearElevatorDist,
    farElevatorDist,
    isBust,
    isHalfBody,
  };
}

function computeCameraPose({
  framing = 'face',
  faceY = 1.48,
  bodyCenterY = 0.81,
  fullDist = 3.45,
  totalW = 0.55,
  faceDist = 1.55,
  portraitDist = 0.88,
  nearElevatorDist = 1.05,
  farElevatorDist = 2.85,
  isBust = false,
  isHalfBody = false,
  aspect = 1.6,
}) {
  const safeAspect = Math.max(0.45, Math.min(3.5, aspect || 1.6));
  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(16));
  const narrowBoost = safeAspect < 1 ? 1 / Math.max(0.62, safeAspect) : 1;
  const widePull = safeAspect > 2.2 ? 1 + (safeAspect - 2.2) * 0.14 : 1;
  const widthFullDist = (totalW * 0.68) / (tanHalfFov * safeAspect);

  if (framing === 'portrait') {
    const widthPortraitDist = (totalW * (isBust ? 0.45 : 0.35)) / (tanHalfFov * safeAspect);
    const dist = Math.max(portraitDist * (isBust || isHalfBody ? 1 : narrowBoost) * widePull, widthPortraitDist);
    return {
      pos: [0, faceY, dist],
      target: [0, faceY, 0],
    };
  }
  if (framing === 'three_quarter') {
    const widthThreeQDist = (totalW * (isBust || isHalfBody ? 0.56 : 0.52)) / (tanHalfFov * safeAspect);
    const rawDist =
      isBust || isHalfBody
        ? Math.max(portraitDist * 1.18, faceDist * 1.15)
        : Math.min(fullDist * 0.62, Math.max(portraitDist * 1.85, faceDist * 1.2));
    const dist = Math.max(rawDist * widePull, widthThreeQDist);
    const targetY = isBust
      ? faceY
      : computeDesiredTargetY(dist, bodyCenterY, faceY, nearElevatorDist, farElevatorDist);
    const yaw = AVATAR_CAMERA_SHOTS.three_quarter.yawOffsetRad;
    return {
      pos: [Math.sin(yaw) * dist, targetY + 0.04, Math.cos(yaw) * dist],
      target: [0, targetY, 0],
    };
  }
  if (framing === 'full') {
    const dist = Math.max(fullDist, widthFullDist);
    return {
      pos: [0, bodyCenterY, dist],
      target: [0, bodyCenterY, 0],
    };
  }
  // Default 'face': comfortable upper/face-centered framing synced with the zoom-elevator curve
  const widthFaceDist = (totalW * (isBust || isHalfBody ? 0.58 : 0.42)) / (tanHalfFov * safeAspect);
  const dist = Math.max(faceDist * (isBust || isHalfBody ? 1 : narrowBoost) * widePull, widthFaceDist);
  const y =
    safeAspect > 2.2
      ? faceY - (isBust ? 0.015 : 0.04)
      : computeDesiredTargetY(dist, bodyCenterY, faceY, nearElevatorDist, farElevatorDist);
  return {
    pos: [0, y, dist],
    target: [0, y, 0],
  };
}

function StageLightingRig({ lightingPreset = 'studio', reloadKey = 0 }) {
  const { gl, scene } = useThree();
  const presetId = normalizeLightingPresetId(lightingPreset);
  const preset = AVATAR_STAGE_LIGHTING_PRESETS[presetId];

  useEffect(() => {
    const envTex = createStudioEnvironmentTexture(gl, presetId);
    if (envTex) {
      scene.environment = envTex;
    }
    if (gl && Number.isFinite(preset.exposure)) {
      gl.toneMappingExposure = preset.exposure;
    }
    return () => {
      if (scene.environment === envTex) {
        scene.environment = null;
      }
      envTex?.userData?.__pmremRenderTarget?.dispose?.();
      envTex?.dispose?.();
    };
  }, [gl, scene, presetId, preset.exposure, reloadKey]);

  return (
    <>
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />
      <directionalLight position={[1.85, 2.35, 2.5]} intensity={preset.keyIntensity} color={preset.keyColor} />
      <directionalLight position={[-2.1, 1.35, 1.45]} intensity={preset.fillIntensity} color={preset.fillColor} />
      <directionalLight position={[-0.6, 2.2, -2.3]} intensity={preset.rimIntensity} color={preset.rimColor} />
    </>
  );
}

function GroundedStageFloor({ accentColor = '#38bdf8', isSpeaking = false, isListening = false, isThinking = false, visible = true, reloadKey = 0 }) {
  const ringRef = useRef(null);
  const [shadowTex, setShadowTex] = useState(null);

  useEffect(() => {
    if (!visible) return undefined;
    const tex = createContactShadowTexture();
    setShadowTex(tex);
    return () => {
      tex?.dispose?.();
    };
  }, [visible, reloadKey]);

  useFrame((state) => {
    if (!visible || !ringRef.current) return;
    const t = state.clock.getElapsedTime();
    const active = isSpeaking || isListening || isThinking;
    const pulse = active ? 1 + Math.sin(t * (isSpeaking ? 6.5 : 3.2)) * 0.045 : 1 + Math.sin(t * 1.4) * 0.015;
    ringRef.current.scale.set(pulse, pulse, 1);
    if (ringRef.current.material) {
      ringRef.current.material.opacity = isSpeaking ? 0.42 : isListening ? 0.34 : isThinking ? 0.28 : 0.14;
    }
  });

  if (!visible) return null;

  return (
    <group position={[0, 0.002, 0]}>
      {shadowTex && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={-2}>
          <planeGeometry args={[1.15, 1.15]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.85} />
        </mesh>
      )}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} renderOrder={-1}>
        <ringGeometry args={[0.38, 0.415, 48]} />
        <meshBasicMaterial color={accentColor} transparent depthWrite={false} opacity={0.14} />
      </mesh>
    </group>
  );
}

function ProceduralCharacterRig({ avatarUrl, isSpeaking, emotion = 'happy', audioAnalyser }) {
  const fftRef = useRef(null);
  const builtRef = useRef(null);
  const [groupObj, setGroupObj] = useState(null);

  useEffect(() => {
    const built = buildProceduralCharacter(avatarUrl);
    builtRef.current = built;
    setGroupObj(built.group);
    return () => {
      disposeProceduralCharacter(built.group);
      builtRef.current = null;
      setGroupObj(null);
    };
  }, [avatarUrl]);

  useFrame((state) => {
    if (!builtRef.current?.refs) return;
    const t = state.clock.getElapsedTime();
    let energy = isSpeaking ? 0.42 + Math.abs(Math.sin(t * 9.5)) * 0.4 : 0.08;
    if (isSpeaking && audioAnalyser) {
      if (!fftRef.current || fftRef.current.length !== audioAnalyser.frequencyBinCount) {
        fftRef.current = new Uint8Array(audioAnalyser.frequencyBinCount);
      }
      audioAnalyser.getByteFrequencyData(fftRef.current);
      let sum = 0;
      for (let i = 0; i < fftRef.current.length; i += 1) sum += fftRef.current[i];
      energy = Math.min(1.15, sum / (fftRef.current.length * 70));
    }
    const blinkCycle = t % 4.6;
    const blinkVal = blinkCycle > 4.44 ? Math.sin(((blinkCycle - 4.44) / 0.16) * Math.PI) : 0;
    updateProceduralCharacterFrame(builtRef.current.refs, {
      time: t,
      isSpeaking: Boolean(isSpeaking),
      energy,
      emotion,
      blinkVal,
      gazeX: state.pointer?.x || 0,
      gazeY: state.pointer?.y || 0,
    });
  });

  return groupObj ? <primitive object={groupObj} /> : null;
}

function AvatarStageScene({
  avatarUrl = DEFAULT_VRM_URL,
  reloadKey = 0,
  framing = 'face',
  lightingPreset = 'studio',
  bodyPose = 'relaxed_natural',
  expressionIntensity = 1.0,
  savedRigPose = null,
  rigHandleRef = null,
  customization = null,
  isSpeaking,
  isListening,
  isThinking,
  emotion = 'happy',
  gesture = 'idle',
  resetPoseNonce = 0,
  resetViewNonce = 0,
  onDragStateChange = null,
  onAcknowledge = null,
  audioAnalyser,
  lipSyncEnabled = true,
  lipSyncIntensity = 'balanced',
  onProgress,
  onLoadStart,
  onLoaded,
  onError,
}) {
  const { gl, camera, size: viewportSize } = useThree();
  const controlsRef = useRef(null);
  const [loadedModel, setLoadedModel] = useState(null); // { root, vrm, glbMorphMeshes, glbHead, armSign, headY }
  const modelRef = useRef(null);
  const acousticStateRef = useRef(createAcousticLipSyncState());
  const prevLipSyncRef = useRef(null);
  const presenceRef = useRef(new AvatarPresenceEngine());
  const pointerNdcRef = useRef({ x: 0, y: 0 });
  const lastClockRef = useRef(0);
  const cameraAnimRef = useRef(null);
  const prevModelSigRef = useRef('');
  const gestureTimeRef = useRef(0);
  const exprBoostFramesRef = useRef(0);
  const lastEmotionRef = useRef(emotion);
  const limbChainsRef = useRef({});
  const limbRestPosesRef = useRef({});
  const manualLimbPosesRef = useRef(new Map());
  const headRigRef = useRef(null);
  const manualHeadPoseRef = useRef(null);
  const activeDragRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const activeLightingId = normalizeLightingPresetId(lightingPreset);
  const activeLighting = AVATAR_STAGE_LIGHTING_PRESETS[activeLightingId];
  const activeBodyPose = getAvatarBodyPose(bodyPose);

  useEffect(() => {
    if (emotion !== lastEmotionRef.current) {
      lastEmotionRef.current = emotion;
      exprBoostFramesRef.current = 4;
    }
  }, [emotion]);

  useEffect(() => {
    if (!rigHandleRef) return;
    rigHandleRef.current = {
      capturePoseSnapshot: () =>
        serializeManualPoseSnapshot(manualLimbPosesRef.current, manualHeadPoseRef.current),
      applyPoseSnapshot: (snapshot) => {
        if (!snapshot) return false;
        const { limbMap, head } = deserializeManualPoseSnapshot(snapshot);
        manualLimbPosesRef.current = limbMap;
        limbMap.forEach((pose, chainId) => {
          const chain = limbChainsRef.current[chainId];
          if (!chain) return;
          chain.upper.quaternion.copy(pose.upper);
          chain.lower.quaternion.copy(pose.lower);
        });
        if (head && headRigRef.current) {
          manualHeadPoseRef.current = { ...head };
          applyAnatomicalHeadPose(headRigRef.current, head);
        }
        onDragStateChange?.({
          activeLimbLabel: null,
          hasManualPose: limbMap.size > 0 || Boolean(head),
        });
        return true;
      },
      clearManualPose: () => {
        restoreLimbRestPoses(limbChainsRef.current, limbRestPosesRef.current);
        restoreHeadRestPose(headRigRef.current);
        manualLimbPosesRef.current.clear();
        manualHeadPoseRef.current = null;
        onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });
      },
    };
  }, [rigHandleRef, loadedModel, onDragStateChange]);

  useEffect(() => {
    if (!savedRigPose || !loadedModel) return;
    const { limbMap, head } = deserializeManualPoseSnapshot(savedRigPose);
    if (limbMap.size > 0 || head) {
      manualLimbPosesRef.current = limbMap;
      limbMap.forEach((pose, chainId) => {
        const chain = limbChainsRef.current[chainId];
        if (!chain) return;
        chain.upper.quaternion.copy(pose.upper);
        chain.lower.quaternion.copy(pose.lower);
      });
      if (head && headRigRef.current) {
        manualHeadPoseRef.current = { ...head };
        applyAnatomicalHeadPose(headRigRef.current, head);
      }
      onDragStateChange?.({
        activeLimbLabel: null,
        hasManualPose: true,
      });
    }
  }, [savedRigPose, loadedModel, onDragStateChange]);

  const isProceduralOrb = isProceduralAvatarUrl(avatarUrl);
  const cleanAvatarUrl = String(avatarUrl || DEFAULT_VRM_URL).split('#')[0];

  useEffect(() => {
    gestureTimeRef.current = performance.now() / 1000;
  }, [gesture]);

  useEffect(() => {
    if (!resetPoseNonce) return;
    restoreLimbRestPoses(limbChainsRef.current, limbRestPosesRef.current);
    restoreHeadRestPose(headRigRef.current);
    manualLimbPosesRef.current.clear();
    manualHeadPoseRef.current = null;
    onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });
  }, [resetPoseNonce, onDragStateChange]);

  // Right-click & drag head, arms, and legs via pointer-captured physical IK
  useEffect(() => {
    const dom = gl?.domElement;
    if (!dom || isProceduralOrb) return;

    const getNdc = (clientX, clientY) => {
      const rect = dom.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        y: -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
      };
    };

    const hasAnyManualPose = () =>
      manualLimbPosesRef.current.size > 0 || manualHeadPoseRef.current !== null;

    const getTargetLabel = (id) => (id === 'head' ? HEAD_DISPLAY_LABEL : LIMB_DISPLAY_LABELS[id]);

    const endDrag = () => {
      const drag = activeDragRef.current;
      if (!drag) return;
      try {
        if (dom.hasPointerCapture?.(drag.pointerId)) {
          dom.releasePointerCapture(drag.pointerId);
        }
      } catch {}
      activeDragRef.current = null;
      if (controlsRef.current) controlsRef.current.enabled = true;
      dom.style.cursor = '';
      onDragStateChange?.({
        activeLimbLabel: null,
        hasManualPose: hasAnyManualPose(),
      });
    };

    const onContextMenu = (e) => {
      e.preventDefault();
    };

    const onPointerDown = (e) => {
      if (e.button !== 2) return;
      const chains = limbChainsRef.current;
      const headRig = headRigRef.current;
      if (((!chains || Object.keys(chains).length === 0) && !headRig) || !camera) return;

      const ndc = getNdc(e.clientX, e.clientY);
      const hit = pickLimbFromNdc(chains || {}, camera, ndc.x, ndc.y, 0.24, headRig);
      if (!hit) return;

      e.preventDefault();
      e.stopPropagation();

      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camDir, hit.anchorWorldPos);

      const startHeadPose = manualHeadPoseRef.current ?? headRig?.currentPose ?? { yawRad: 0, pitchRad: 0, rollRad: 0 };
      activeDragRef.current = {
        chainId: hit.chainId,
        part: hit.part,
        pointerId: e.pointerId,
        plane,
        startNdcX: ndc.x,
        startNdcY: ndc.y,
        startYawRad: startHeadPose.yawRad,
        startPitchRad: startHeadPose.pitchRad,
      };
      if (controlsRef.current) controlsRef.current.enabled = false;
      try {
        dom.setPointerCapture?.(e.pointerId);
      } catch {}
      dom.style.cursor = 'grabbing';
      onDragStateChange?.({
        activeLimbLabel: getTargetLabel(hit.chainId),
        hasManualPose: hasAnyManualPose(),
      });
    };

    const onPointerMove = (e) => {
      const drag = activeDragRef.current;
      if (!drag || !camera) return;

      const ndc = getNdc(e.clientX, e.clientY);
      if (drag.chainId === 'head') {
        const headRig = headRigRef.current;
        if (!headRig) return;
        const solvedHead = solveHeadDragPose(
          headRig,
          drag.startYawRad ?? 0,
          drag.startPitchRad ?? 0,
          ndc.x - (drag.startNdcX ?? ndc.x),
          ndc.y - (drag.startNdcY ?? ndc.y)
        );
        if (solvedHead) {
          manualHeadPoseRef.current = solvedHead;
          onDragStateChange?.({
            activeLimbLabel: HEAD_DISPLAY_LABEL,
            hasManualPose: true,
          });
        }
        return;
      }

      const chain = limbChainsRef.current[drag.chainId];
      if (!chain) return;

      raycasterRef.current.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      const targetWorld = new THREE.Vector3();
      if (raycasterRef.current.ray.intersectPlane(drag.plane, targetWorld)) {
        const collisionCtx = {
          root: modelRef.current?.root || null,
          chains: limbChainsRef.current,
          headRig: headRigRef.current,
          vrm: modelRef.current?.vrm || null,
        };
        if (solveLimbDragTarget(chain, targetWorld, drag.part === 'upper' ? 'upper' : 'lower', 5, collisionCtx)) {
          manualLimbPosesRef.current.set(drag.chainId, {
            upper: chain.upper.quaternion.clone(),
            lower: chain.lower.quaternion.clone(),
          });
          onDragStateChange?.({
            activeLimbLabel: LIMB_DISPLAY_LABELS[drag.chainId],
            hasManualPose: true,
          });
        }
      }
    };

    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('pointerdown', onPointerDown, true);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', endDrag);
    dom.addEventListener('pointercancel', endDrag);
    window.addEventListener('blur', endDrag);

    return () => {
      endDrag();
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('pointerdown', onPointerDown, true);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', endDrag);
      dom.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('blur', endDrag);
    };
  }, [gl, camera, isProceduralOrb, onDragStateChange]);

  // Subtle hover eye-gaze tracking & left-click warm avatar acknowledgment
  useEffect(() => {
    const dom = gl?.domElement;
    if (!dom || isProceduralOrb) return undefined;
    let tapStart = null;

    const updateNdc = (clientX, clientY) => {
      const rect = dom.getBoundingClientRect();
      pointerNdcRef.current = {
        x: THREE.MathUtils.clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1),
        y: THREE.MathUtils.clamp(-(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1), -1, 1),
      };
    };

    const onMove = (e) => updateNdc(e.clientX, e.clientY);
    const onLeave = () => {
      pointerNdcRef.current = { x: 0, y: 0 };
    };
    const onTapDown = (e) => {
      if (e.button !== 0 || activeDragRef.current) {
        tapStart = null;
        return;
      }
      tapStart = { x: e.clientX, y: e.clientY };
    };
    const onTapUp = (e) => {
      if (e.button !== 0 || !tapStart || activeDragRef.current) {
        tapStart = null;
        return;
      }
      const dist = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
      tapStart = null;
      if (dist < 6) {
        presenceRef.current.triggerAcknowledge(lastClockRef.current, 1.45);
        onAcknowledge?.();
      }
    };

    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerleave', onLeave);
    dom.addEventListener('pointerdown', onTapDown);
    dom.addEventListener('pointerup', onTapUp);
    return () => {
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerleave', onLeave);
      dom.removeEventListener('pointerdown', onTapDown);
      dom.removeEventListener('pointerup', onTapUp);
    };
  }, [gl, isProceduralOrb, onAcknowledge]);

  // Keep OrbitControls & Camera synced deterministically on load or framing/reset/resize
  useEffect(() => {
    if (isProceduralOrb) {
      cameraAnimRef.current = null;
      const isCore =
        avatarUrl === 'procedural://neural-orb' ||
        avatarUrl === 'procedural://quantum-chronos' ||
        avatarUrl === 'procedural://sovereign-monolith';
      const camZ = isCore ? 1.25 : 1.48;
      const targetY = isCore ? 0 : 0.02;
      camera.position.set(0, targetY, camZ);
      camera.lookAt(0, targetY, 0);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, targetY, 0);
        controlsRef.current.update();
      }
      return;
    }
    const aspect = viewportSize.height > 0 ? viewportSize.width / viewportSize.height : 1.6;
    if (camera && camera.isPerspectiveCamera && Math.abs(camera.aspect - aspect) > 0.005) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    const pose = computeCameraPose({
      framing,
      faceY: loadedModel?.faceY ?? 1.48,
      bodyCenterY: loadedModel?.bodyCenterY ?? 0.81,
      fullDist: loadedModel?.fullDist ?? 3.45,
      totalW: loadedModel?.totalW ?? 0.55,
      faceDist: loadedModel?.faceDist ?? 1.55,
      portraitDist: loadedModel?.portraitDist ?? 0.88,
      nearElevatorDist: loadedModel?.nearElevatorDist ?? 1.05,
      farElevatorDist: loadedModel?.farElevatorDist ?? 2.85,
      isBust: Boolean(loadedModel?.isBust),
      isHalfBody: Boolean(loadedModel?.isHalfBody),
      aspect,
    });
    const modelSig = `${cleanAvatarUrl}:${loadedModel?.root?.uuid || 'none'}`;
    const isNewModel = prevModelSigRef.current !== modelSig;
    prevModelSigRef.current = modelSig;
    if (isNewModel || !loadedModel) {
      cameraAnimRef.current = null;
      camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
      camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
      if (controlsRef.current) {
        controlsRef.current.target.set(pose.target[0], pose.target[1], pose.target[2]);
        controlsRef.current.update();
      }
    } else {
      cameraAnimRef.current = {
        pos: new THREE.Vector3(pose.pos[0], pose.pos[1], pose.pos[2]),
        target: new THREE.Vector3(pose.target[0], pose.target[1], pose.target[2]),
      };
    }
  }, [loadedModel, cleanAvatarUrl, framing, resetViewNonce, viewportSize.width, viewportSize.height, isProceduralOrb, camera]);

  useEffect(() => {
    let active = true;
    const hadPreviousModel = Boolean(modelRef.current?.root);
    onLoadStart?.({ hasPrevious: hadPreviousModel });

    if (isProceduralOrb) {
      if (modelRef.current?.root) {
        safeDisposeObject(modelRef.current.root, gl);
        modelRef.current = null;
        setLoadedModel(null);
      }
      onLoaded?.();
      return () => {
        active = false;
      };
    }

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.register((parser) => new VRMLoaderPlugin(parser));

    const candidates = [
      withFreshEnterpriseRevision(cleanAvatarUrl),
      '/avatars/vrm1-sample.vrm',
      '/avatars/alicia-solid.vrm',
      '/avatars/avatar-sample-a.vrm',
    ].filter((u, idx, arr) => u && arr.indexOf(u) === idx);

    const tryLoad = (idx) => {
      if (!active) return;
      if (idx >= candidates.length) {
        onError?.('Unable to load avatar model.');
        return;
      }

      const url = candidates[idx];
      const basePath = url.slice(0, url.lastIndexOf('/') + 1) || '/';
      onProgress?.(5);

      const onGltfLoaded = (gltf) => {
          if (!active) {
            safeDisposeObject(gltf.userData?.vrm?.scene || gltf.scene, gl);
            return;
          }

          const vrmInstance = gltf.userData?.vrm;
          if (!vrmInstance) {
            // Standard GLB path (Socrates Bust, Robot, Realistic Humans, Cyber Android, Soldier)
            const root = gltf.scene;
            const isBust = url.includes('sculpt-bust');
            const isRocketbox = isRocketboxRig(root);
            const isValidRig = !isRocketbox && isValidAvatarRig(root);
            root.userData.isRocketbox = isRocketbox;
            root.userData.isValidRig = isValidRig;
            const morphMeshes = [];
            let glbHead = null;
            let hasLegs = false;
            root.traverse((obj) => {
              obj.frustumCulled = false;
              if (/leg|foot|toe|thigh|calf/i.test(obj.name || '')) {
                hasLegs = true;
              }
              if (obj.isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
                if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
                  morphMeshes.push(obj);
                }
                if ((isRocketbox || isValidRig) && obj.material) {
                  const rbMats = Array.isArray(obj.material) ? obj.material : [obj.material];
                  rbMats.forEach((m) => {
                    if (!m) return;
                    const label = `${m.name || ''} ${obj.name || ''}`.toLowerCase();
                    const isEye = /(eye|iris|pupil|cornea)/.test(label) && !label.includes('brow') && !label.includes('lash');
                    const isHair = /(hair|wig|brow|lash|beard|opacity)/.test(label);
                    const isSkin = /(_body|skin|face|head|flesh|dds)/.test(label) && !isHair && !isEye;
                    if (isEye) {
                      if ('roughness' in m) m.roughness = Math.min(m.roughness ?? 0.2, 0.14);
                      if ('metalness' in m) m.metalness = 0.0;
                    } else if (isHair) {
                      if ('roughness' in m) m.roughness = Math.max(m.roughness ?? 0.68, 0.72);
                      if ('metalness' in m) m.metalness = 0.0;
                      m.alphaTest = Math.max(m.alphaTest || 0, 0.42);
                      m.side = THREE.DoubleSide;
                    } else if (isSkin) {
                      if ('roughness' in m) m.roughness = Math.max(m.roughness ?? 0.6, 0.65);
                      if ('metalness' in m) m.metalness = Math.min(m.metalness ?? 0, 0.04);
                    } else {
                      if ('roughness' in m) m.roughness = Math.max(m.roughness ?? 0.7, 0.76);
                      if ('metalness' in m) m.metalness = Math.min(m.metalness ?? 0, 0.06);
                    }
                    if (m.transparent) {
                      m.alphaTest = Math.max(m.alphaTest || 0, 0.35);
                    }
                    m.needsUpdate = true;
                  });
                }
                if (url.includes('cyber-xbot') && obj.material) {
                  const xMats = Array.isArray(obj.material) ? obj.material : [obj.material];
                  xMats.forEach((xm) => {
                    if (!xm) return;
                    if (xm.name && xm.name.toLowerCase().includes('joint')) {
                      xm.color = new THREE.Color('#242d3d');
                      xm.metalness = 0.85;
                      xm.roughness = 0.25;
                    } else {
                      xm.color = new THREE.Color('#f5f7fa');
                      xm.metalness = 0.15;
                      xm.roughness = 0.25;
                    }
                    xm.needsUpdate = true;
                  });
                }
                if (isBust) {
                  if (obj.material) {
                    const prevMats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    prevMats.forEach((m) => m?.dispose?.());
                  }
                  obj.material = new THREE.MeshStandardMaterial({
                    color: new THREE.Color('#d6b25e'),
                    metalness: 0.62,
                    roughness: 0.28,
                    emissive: new THREE.Color('#1e293b'),
                    emissiveIntensity: 0.15,
                  });
                }
              }
              const nm = normalizeBoneName(obj.name);
              if (!isBust && (nm === 'head' || nm === 'mixamorighead' || nm === 'bip01head')) {
                glbHead = obj;
              }
            });

            if (url.includes('cyber-xbot') && glbHead && !glbHead.getObjectByName('nexus_face_rig')) {
              const faceRig = new THREE.Group();
              faceRig.name = 'nexus_face_rig';
              const visorMat = new THREE.MeshStandardMaterial({
                color: new THREE.Color('#050a14'),
                emissive: new THREE.Color('#0369a1'),
                emissiveIntensity: 0.18,
                metalness: 0.94,
                roughness: 0.06,
                side: THREE.DoubleSide,
              });
              const visor = new THREE.Mesh(
                new THREE.CylinderGeometry(9.25, 8.75, 5.9, 36, 1, false, -Math.PI * 0.31, Math.PI * 0.62),
                visorMat
              );
              visor.position.set(0, 7.6, 5.2);
              faceRig.add(visor);
              const bezelMat = new THREE.MeshStandardMaterial({
                color: new THREE.Color('#94a3b8'),
                metalness: 0.9,
                roughness: 0.2,
              });
              const browTrim = new THREE.Mesh(
                new THREE.CylinderGeometry(9.39, 9.39, 0.26, 36, 1, true, -Math.PI * 0.315, Math.PI * 0.63),
                bezelMat
              );
              browTrim.position.set(0, 10.56, 5.2);
              faceRig.add(browTrim);
              const chinTrim = new THREE.Mesh(
                new THREE.CylinderGeometry(8.89, 8.89, 0.22, 36, 1, true, -Math.PI * 0.3, Math.PI * 0.6),
                bezelMat
              );
              chinTrim.position.set(0, 4.64, 5.2);
              faceRig.add(chinTrim);
              const eyeMat = new THREE.MeshStandardMaterial({
                color: new THREE.Color('#bae6fd'),
                emissive: new THREE.Color('#38bdf8'),
                emissiveIntensity: 3.2,
                roughness: 0.08,
                metalness: 0.15,
              });
              const eyeGeo = new THREE.CapsuleGeometry(0.42, 1.85, 8, 16);
              const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
              leftEye.name = 'nexus_eye_left';
              leftEye.scale.set(1.0, 1.0, 0.28);
              leftEye.rotation.set(0, 0.28, Math.PI / 2 + 0.06);
              leftEye.position.set(2.8, 8.35, 14.22);
              const rightEye = new THREE.Mesh(eyeGeo, eyeMat.clone());
              rightEye.name = 'nexus_eye_right';
              rightEye.scale.set(1.0, 1.0, 0.28);
              rightEye.rotation.set(0, -0.28, Math.PI / 2 - 0.06);
              rightEye.position.set(-2.8, 8.35, 14.22);
              faceRig.add(leftEye, rightEye);
              const statusSlit = new THREE.Mesh(
                new THREE.CapsuleGeometry(0.09, 1.25, 6, 12),
                new THREE.MeshStandardMaterial({
                  color: new THREE.Color('#38bdf8'),
                  emissive: new THREE.Color('#0ea5e9'),
                  emissiveIntensity: 2.2,
                })
              );
              statusSlit.name = 'nexus_status_jewel';
              statusSlit.rotation.z = Math.PI / 2;
              statusSlit.position.set(0, 9.92, 14.62);
              faceRig.add(statusSlit);
              const mouthGroup = new THREE.Group();
              mouthGroup.name = 'nexus_mouth_group';
              mouthGroup.position.set(0, 5.85, 14.32);
              const mouthMat = new THREE.MeshStandardMaterial({
                color: new THREE.Color('#bae6fd'),
                emissive: new THREE.Color('#38bdf8'),
                emissiveIntensity: 2.6,
                roughness: 0.12,
              });
              [
                { x: -1.45, h: 0.28, z: -0.22 },
                { x: -0.72, h: 0.48, z: -0.06 },
                { x: 0, h: 0.66, z: 0 },
                { x: 0.72, h: 0.48, z: -0.06 },
                { x: 1.45, h: 0.28, z: -0.22 },
              ].forEach((bar, idx) => {
                const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, bar.h, 6, 12), mouthMat);
                seg.name = `nexus_eq_bar_${idx}`;
                seg.position.set(bar.x, 0, bar.z);
                mouthGroup.add(seg);
              });
              faceRig.add(mouthGroup);
              glbHead.add(faceRig);
            }

            if (!isBust && !url.includes('robot-expressive')) {
              root.updateMatrixWorld(true);
              relaxGlbArmsToSides(root, GLB_TARGET_ARM_DOWN_RAD);
              if (isRocketbox) {
                applyForearmCurve(findNormalizedBone(root, ['Bip01 L Forearm', 'Bip01_L_Forearm']), 0.06);
                applyForearmCurve(findNormalizedBone(root, ['Bip01 R Forearm', 'Bip01_R_Forearm']), 0.06);
                const sp2 = findNormalizedBone(root, ['Bip01 Spine2', 'Bip01_Spine2']);
                if (sp2) {
                  root.userData.bip01Spine2 = sp2;
                  root.userData.bip01Spine2BaseQuat = sp2.quaternion.clone();
                }
                if (glbHead) {
                  root.userData.bip01HeadBaseQuat = glbHead.quaternion.clone();
                }
              } else if (isValidRig) {
                applyForearmCurve(findNormalizedBone(root, ['LeftForeArm']), 0.06);
                applyForearmCurve(findNormalizedBone(root, ['RightForeArm']), 0.06);
                const sp2 = findNormalizedBone(root, ['Spine2']);
                if (sp2) {
                  root.userData.validSpine2 = sp2;
                  root.userData.validSpine2BaseQuat = sp2.quaternion.clone();
                }
                if (glbHead) {
                  root.userData.validHeadBaseQuat = glbHead.quaternion.clone();
                }
              }
            }

            const isHalfBody = !isBust && !hasLegs && !isRocketbox && !isValidRig;
            root.updateMatrixWorld(true);
            const rawBox = new THREE.Box3().setFromObject(root);
            const rawSize = new THREE.Vector3();
            rawBox.getSize(rawSize);
            if (!rawBox.isEmpty() && rawSize.y > 0.0001) {
              const targetHeight = isBust ? 0.72 : isHalfBody ? 0.78 : isRocketbox || isValidRig ? 1.66 : 1.62;
              const scaleFactor = targetHeight / rawSize.y;
              root.scale.multiplyScalar(scaleFactor);
            }

            const preFrame = measureAvatarFrame(root, { isBust, isHalfBody, headBone: glbHead });
            const chains = resolveAvatarLimbChains(root);
            limbChainsRef.current = chains;
            limbRestPosesRef.current = captureLimbRestPoses(chains);
            headRigRef.current = resolveAvatarHeadRig(root, null, chains);
            manualLimbPosesRef.current.clear();
            manualHeadPoseRef.current = null;
            onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });
            captureAvatarRigRestState(root);
            const nextState = {
              root,
              vrm: null,
              glbMorphMeshes: morphMeshes,
              glbHead,
              armSign: 1,
              ...preFrame,
            };
            // Swap seamlessly: only dispose previous model once the new one is ready
            if (modelRef.current?.root && modelRef.current.root !== root) {
              safeDisposeObject(modelRef.current.root, gl);
            }
            const initGlbPose = getAvatarBodyPose(bodyPose);

            if (!isBust && !url.includes('robot-expressive')) {
              const initCtx = { root, chains, headRig: headRigRef.current, vrm: null };
              if (chains.leftArm?.upper && chains.leftArm?.lower) {
                applyAnatomicalArmPose(chains.leftArm, initGlbPose.leftArm, initCtx);
              }
              if (chains.rightArm?.upper && chains.rightArm?.lower) {
                applyAnatomicalArmPose(chains.rightArm, initGlbPose.rightArm, initCtx);
              }
            }
            modelRef.current = nextState;
            setLoadedModel(nextState);
            onLoaded?.();
            return;
          }

          // Native Maya VRM 0.0 / 1.0 path
          VRMUtils.rotateVRM0(vrmInstance);
          vrmInstance.scene.traverse((obj) => {
            obj.frustumCulled = false;
          });

          // Relax T-pose arms down cleanly with bone-axis sign detection
          const leftUpperArm = vrmInstance.humanoid?.getNormalizedBoneNode('leftUpperArm');
          const rightUpperArm = vrmInstance.humanoid?.getNormalizedBoneNode('rightUpperArm');
          const leftLowerArm = vrmInstance.humanoid?.getNormalizedBoneNode('leftLowerArm');
          const rightLowerArm = vrmInstance.humanoid?.getNormalizedBoneNode('rightLowerArm');
          const leftHand = vrmInstance.humanoid?.getNormalizedBoneNode('leftHand');

          let sign = 1;
          if (leftUpperArm && leftHand) {
            leftUpperArm.rotation.z = VRM_REST_UPPER_ARM_Z;
            vrmInstance.update(0);
            vrmInstance.scene.updateMatrixWorld(true);
            const shoulderPos = new THREE.Vector3();
            const handPos = new THREE.Vector3();
            leftUpperArm.getWorldPosition(shoulderPos);
            leftHand.getWorldPosition(handPos);
            if (handPos.y > shoulderPos.y) sign = -1;
          }

          const initVrmPose = getAvatarBodyPose(bodyPose);
          if (leftUpperArm) leftUpperArm.rotation.set(0.03 + initVrmPose.leftArm.flexionRad, 0, sign * (VRM_REST_UPPER_ARM_Z - initVrmPose.leftArm.abductionRad * 0.25));
          if (rightUpperArm) rightUpperArm.rotation.set(0.03 + initVrmPose.rightArm.flexionRad, 0, -sign * (VRM_REST_UPPER_ARM_Z - initVrmPose.rightArm.abductionRad * 0.25));
          if (leftLowerArm) leftLowerArm.rotation.set(0, sign * initVrmPose.leftArm.elbowFlexionRad, sign * 0.05);
          if (rightLowerArm) rightLowerArm.rotation.set(0, -sign * initVrmPose.rightArm.elbowFlexionRad, -sign * 0.05);

          vrmInstance.update(0);
          const headNode = vrmInstance.humanoid?.getNormalizedBoneNode('head');
          const preFrame = measureAvatarFrame(vrmInstance.scene, { headBone: headNode });
          const vrmChains = resolveAvatarLimbChains(vrmInstance.scene, vrmInstance);
          limbChainsRef.current = vrmChains;
          limbRestPosesRef.current = captureLimbRestPoses(vrmChains);
          headRigRef.current = resolveAvatarHeadRig(vrmInstance.scene, vrmInstance, vrmChains);
          manualLimbPosesRef.current.clear();
          manualHeadPoseRef.current = null;
          onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });
          captureAvatarRigRestState(vrmInstance.scene, vrmInstance);

          const nextState = {
            root: vrmInstance.scene,
            vrm: vrmInstance,
            glbMorphMeshes: [],
            glbHead: null,
            armSign: sign,
            ...preFrame,
          };
          if (modelRef.current?.root && modelRef.current.root !== vrmInstance.scene) {
            safeDisposeObject(modelRef.current.root, gl);
          }
          modelRef.current = nextState;
          setLoadedModel(nextState);
          onLoaded?.();
      };

      const onGltfError = (err) => {
        console.warn(`[MayaAvatar] Failed to load "${url}", trying fallback.`, err);
        tryLoad(idx + 1);
      };

      const cachedBuf = AVATAR_BUFFER_CACHE.get(url);
      if (cachedBuf) {
        onProgress?.(70);
        try {
          loader.parse(cachedBuf.slice(0), basePath, onGltfLoaded, onGltfError);
        } catch (err) {
          AVATAR_BUFFER_CACHE.delete(url);
          onGltfError(err);
        }
        return;
      }

      if (typeof fetch === 'function') {
        onProgress?.(20);
        fetch(url)
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            onProgress?.(55);
            return res.arrayBuffer();
          })
          .then((buf) => {
            if (!active) return;
            setCachedAvatarBuffer(url, buf);
            onProgress?.(80);
            loader.parse(buf.slice(0), basePath, onGltfLoaded, onGltfError);
          })
          .catch(() => {
            if (!active) return;
            loader.load(
              url,
              onGltfLoaded,
              (xhr) => {
                if (!active) return;
                if (xhr?.total > 0) {
                  onProgress?.(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
                }
              },
              onGltfError
            );
          });
        return;
      }

      loader.load(
        url,
        onGltfLoaded,
        (xhr) => {
          if (!active) return;
          if (xhr?.total > 0) {
            onProgress?.(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
          }
        },
        onGltfError
      );
    };

    Promise.resolve(MeshoptDecoder?.ready)
      .catch(() => {})
      .then(() => {
        if (active) tryLoad(0);
      });

    return () => {
      active = false;
    };
  }, [cleanAvatarUrl, reloadKey, isProceduralOrb, gl]);

  // Dispose active 3D model strictly on unmount (swaps dispose seamlessly inside onGltfLoaded)
  useEffect(() => {
    return () => {
      if (modelRef.current?.root) {
        safeDisposeObject(modelRef.current.root, gl);
        modelRef.current = null;
      }
    };
  }, [gl]);

  // Apply unified body/face morphing, complexion/material styling & 3D wardrobe without reloading geometry
  useEffect(() => {
    const root = loadedModel?.root;
    if (!root || isProceduralOrb) return;
    const preset = getMayaAvatarPreset(avatarUrl);
    const effectiveProfile = mergeAvatarCustomization(
      preset?.defaultCustomization,
      {
        ...(preset?.defaultClothingColor ? { clothingColor: preset.defaultClothingColor } : {}),
        ...(preset?.defaultHairColor ? { hairColor: preset.defaultHairColor } : {}),
        ...(preset?.defaultEyeColor ? { eyeColor: preset.defaultEyeColor } : {}),
        ...(preset?.defaultAccessories ? { accessories: preset.defaultAccessories } : {}),
        ...(preset?.defaultFacialHairStyle ? { facialHairStyle: preset.defaultFacialHairStyle } : {}),
      },
      customization
    );
    const isPlatinum =
      preset?.bustFinish === 'platinum' || String(avatarUrl || '').includes('#enterprise-platinum');

    try {
      applyAvatarBodyAndFaceCustomization(root, effectiveProfile, loadedModel.vrm);
      applyAvatarAppearanceMaterials(root, effectiveProfile, {
        baseVrmUrl: cleanAvatarUrl,
        isPlatinumBust: isPlatinum,
      });
      applyAvatarWardrobe3D(root, effectiveProfile, {
        vrm: loadedModel.vrm,
        baseUrl: cleanAvatarUrl,
      });
      applyPhysicalPortraitMaterialPass(root, activeLighting.envIntensity);
    } catch (err) {
      console.warn('[MayaAvatar] Customization pass skipped:', err);
    }

    return () => {
      disposeWardrobeAttachments(root);
    };
  }, [loadedModel, avatarUrl, cleanAvatarUrl, isProceduralOrb, customization, activeLighting.envIntensity]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    lastClockRef.current = t;

    // 1. Dual-signal coarticulated phoneme + real-time spectral formant lip-sync
    const lipSync = lipSyncEnabled
      ? evaluateLipSyncFrame({
          isSpeaking,
          analyser: audioAnalyser,
          acousticState: acousticStateRef.current,
          controller: sharedLipSyncController,
          nowMs: performance.now(),
          prevWeights: prevLipSyncRef.current,
          dt,
        })
      : createSilentVisemeWeights();
    prevLipSyncRef.current = lipSync;
    const talkValue = lipSyncEnabled ? lipSync.energy : 0;

    // 2. Lifelike eye saccades, asymmetric blinks, breathing, hip balance, and vocal brow warmth
    const presence = presenceRef.current.step({
      time: t,
      dt,
      isSpeaking: Boolean(isSpeaking),
      isListening: Boolean(isListening),
      isThinking: Boolean(isThinking),
      talkValue,
      pointerX: pointerNdcRef.current.x,
      pointerY: pointerNdcRef.current.y,
    });
    const blinkVal = presence.blinkVal;

    const current = modelRef.current;
    if (!current) return;

    // Smooth camera shot transitions or zoom elevator
    if (!isProceduralOrb && controlsRef.current && !activeDragRef.current) {
      const controls = controlsRef.current;
      const camPosFinite =
        Number.isFinite(camera.position.x) &&
        Number.isFinite(camera.position.y) &&
        Number.isFinite(camera.position.z);
      const targetFinite =
        Number.isFinite(controls.target.x) &&
        Number.isFinite(controls.target.y) &&
        Number.isFinite(controls.target.z);
      if (!camPosFinite || !targetFinite) {
        cameraAnimRef.current = null;
        const safeAspect = viewportSize.height > 0 ? viewportSize.width / viewportSize.height : 1.6;
        const recoveryPose = computeCameraPose({
          framing,
          faceY: current.faceY ?? 1.48,
          bodyCenterY: current.bodyCenterY ?? 0.81,
          fullDist: current.fullDist ?? 3.45,
          totalW: current.totalW ?? 0.55,
          faceDist: current.faceDist ?? 1.55,
          portraitDist: current.portraitDist ?? 0.88,
          nearElevatorDist: current.nearElevatorDist ?? 1.05,
          farElevatorDist: current.farElevatorDist ?? 2.85,
          isBust: Boolean(current.isBust),
          isHalfBody: Boolean(current.isHalfBody),
          aspect: safeAspect,
        });
        camera.position.set(recoveryPose.pos[0], recoveryPose.pos[1], recoveryPose.pos[2]);
        controls.target.set(recoveryPose.target[0], recoveryPose.target[1], recoveryPose.target[2]);
        controls.update();
      } else {
        const anim = cameraAnimRef.current;
        if (anim) {
          const camAlpha = 1 - Math.exp(-8.5 * Math.max(0.008, dt));
          camera.position.lerp(anim.pos, camAlpha);
          controls.target.lerp(anim.target, camAlpha);
          controls.update();
          if (camera.position.distanceTo(anim.pos) < 0.008 && controls.target.distanceTo(anim.target) < 0.008) {
            camera.position.copy(anim.pos);
            controls.target.copy(anim.target);
            controls.update();
            cameraAnimRef.current = null;
          }
        } else {
          const dist = camera.position.distanceTo(controls.target);
          const desiredY = computeDesiredTargetY(
            dist,
            current.bodyCenterY ?? 0.81,
            current.faceY ?? 1.48,
            current.nearElevatorDist ?? 1.05,
            current.farElevatorDist ?? 2.85
          );
          const nextY = THREE.MathUtils.lerp(controls.target.y, desiredY, 0.14);
          const dy = nextY - controls.target.y;
          if (Number.isFinite(dist) && Number.isFinite(desiredY) && Number.isFinite(nextY) && Number.isFinite(dy)) {
            controls.target.set(0, nextY, 0);
            camera.position.y += dy;
            controls.update();
          }
        }
      }
    }

    const exprBoostActive = exprBoostFramesRef.current > 0;
    if (exprBoostActive) exprBoostFramesRef.current -= 1;

    // 3. Animate VRM Avatar
    if (current.vrm) {
      const currentVrm = current.vrm;
      const sign = current.armSign || 1;
      if (currentVrm.humanoid) {
        const chest = currentVrm.humanoid.getNormalizedBoneNode('chest');
        const spine = currentVrm.humanoid.getNormalizedBoneNode('spine');
        const head = currentVrm.humanoid.getNormalizedBoneNode('head');
        const leftShoulder = currentVrm.humanoid.getNormalizedBoneNode('leftShoulder');
        const rightShoulder = currentVrm.humanoid.getNormalizedBoneNode('rightShoulder');
        const leftUpperArm = currentVrm.humanoid.getNormalizedBoneNode('leftUpperArm');
        const rightUpperArm = currentVrm.humanoid.getNormalizedBoneNode('rightUpperArm');
        const leftLowerArm = currentVrm.humanoid.getNormalizedBoneNode('leftLowerArm');
        const rightLowerArm = currentVrm.humanoid.getNormalizedBoneNode('rightLowerArm');

        const talkGesture = isSpeaking ? Math.sin(t * 4.5) * 0.03 : 0;
        const pointerX = (pointerNdcRef.current.x || state.pointer.x) * 0.2;
        const pointerY = (pointerNdcRef.current.y || state.pointer.y) * 0.15;

        const isLeftArmDragged = manualLimbPosesRef.current.has('leftArm');
        const isRightArmDragged = manualLimbPosesRef.current.has('rightArm');
        const isWaving = gesture === 'wave';
        const isHandsOnHips = gesture === 'hands_on_hips';
        const isNamasteBow = gesture === 'namaste_bow';
        const isAdjustGlasses = gesture === 'adjust_glasses';
        const isGestureThinking = gesture === 'thinking';
        const lConvoW = gesture === 'idle' && isSpeaking ? presence.convoArmLeft.activeWeight : 0;
        const rConvoW = gesture === 'idle' && isSpeaking ? presence.convoArmRight.activeWeight : 0;

        if (leftShoulder) {
          leftShoulder.rotation.z = THREE.MathUtils.lerp(leftShoulder.rotation.z, sign * presence.breathShoulderLift, 0.12);
        }
        if (rightShoulder) {
          rightShoulder.rotation.z = THREE.MathUtils.lerp(rightShoulder.rotation.z, -sign * presence.breathShoulderLift, 0.12);
        }

        if (leftUpperArm && !isLeftArmDragged) {
          const targetLX = isNamasteBow
            ? 0.28
            : isHandsOnHips
            ? 0.08
            : 0.03 + activeBodyPose.leftArm.flexionRad + talkGesture + lConvoW * presence.convoArmLeft.flexionRad * 0.75;
          const targetLZ = isNamasteBow
            ? sign * 0.38
            : isHandsOnHips
            ? sign * 0.85
            : sign * (VRM_REST_UPPER_ARM_Z - activeBodyPose.leftArm.abductionRad * 0.32 - lConvoW * (presence.convoArmLeft.abductionRad * 0.65) + Math.sin(t * 1.5) * 0.012);
          leftUpperArm.rotation.x = THREE.MathUtils.lerp(leftUpperArm.rotation.x, targetLX, 0.14);
          leftUpperArm.rotation.z = THREE.MathUtils.lerp(leftUpperArm.rotation.z, targetLZ, 0.14);
        }
        if (rightUpperArm && rightLowerArm && !isRightArmDragged) {
          if (isWaving) {
            rightUpperArm.rotation.x = THREE.MathUtils.lerp(rightUpperArm.rotation.x, 0.42, 0.12);
            rightUpperArm.rotation.z = THREE.MathUtils.lerp(rightUpperArm.rotation.z, sign * 0.62, 0.12);
            rightLowerArm.rotation.y = THREE.MathUtils.lerp(rightLowerArm.rotation.y, -sign * 1.35, 0.12);
            rightLowerArm.rotation.z = THREE.MathUtils.lerp(
              rightLowerArm.rotation.z,
              -sign * 0.15 + Math.sin(t * 7.5) * 0.28,
              0.2
            );
          } else if (isAdjustGlasses) {
            rightUpperArm.rotation.x = THREE.MathUtils.lerp(rightUpperArm.rotation.x, 0.46, 0.12);
            rightUpperArm.rotation.z = THREE.MathUtils.lerp(rightUpperArm.rotation.z, -sign * 0.18, 0.12);
            rightLowerArm.rotation.y = THREE.MathUtils.lerp(rightLowerArm.rotation.y, -sign * 1.55, 0.14);
            rightLowerArm.rotation.z = THREE.MathUtils.lerp(
              rightLowerArm.rotation.z,
              -sign * 0.12 + Math.sin(t * 2.6) * 0.04,
              0.14
            );
          } else if (isGestureThinking) {
            rightUpperArm.rotation.x = THREE.MathUtils.lerp(rightUpperArm.rotation.x, 0.34, 0.12);
            rightUpperArm.rotation.z = THREE.MathUtils.lerp(rightUpperArm.rotation.z, -sign * 0.22, 0.12);
            rightLowerArm.rotation.y = THREE.MathUtils.lerp(rightLowerArm.rotation.y, -sign * 1.42, 0.14);
            rightLowerArm.rotation.z = THREE.MathUtils.lerp(rightLowerArm.rotation.z, -sign * 0.28, 0.14);
          } else if (isHandsOnHips) {
            rightUpperArm.rotation.x = THREE.MathUtils.lerp(rightUpperArm.rotation.x, 0.08, 0.12);
            rightUpperArm.rotation.z = THREE.MathUtils.lerp(rightUpperArm.rotation.z, -sign * 0.85, 0.12);
            rightLowerArm.rotation.y = THREE.MathUtils.lerp(rightLowerArm.rotation.y, -sign * 1.15, 0.12);
            rightLowerArm.rotation.z = THREE.MathUtils.lerp(rightLowerArm.rotation.z, sign * 0.22, 0.12);
          } else if (isNamasteBow) {
            rightUpperArm.rotation.x = THREE.MathUtils.lerp(rightUpperArm.rotation.x, 0.28, 0.12);
            rightUpperArm.rotation.z = THREE.MathUtils.lerp(rightUpperArm.rotation.z, -sign * 0.38, 0.12);
            rightLowerArm.rotation.y = THREE.MathUtils.lerp(rightLowerArm.rotation.y, -sign * 1.42, 0.12);
            rightLowerArm.rotation.z = THREE.MathUtils.lerp(rightLowerArm.rotation.z, sign * 0.15, 0.12);
          } else {
            rightUpperArm.rotation.x = THREE.MathUtils.lerp(
              rightUpperArm.rotation.x,
              0.03 + activeBodyPose.rightArm.flexionRad - talkGesture + rConvoW * presence.convoArmRight.flexionRad * 0.78,
              0.14
            );
            rightUpperArm.rotation.z = THREE.MathUtils.lerp(
              rightUpperArm.rotation.z,
              -sign * (VRM_REST_UPPER_ARM_Z - activeBodyPose.rightArm.abductionRad * 0.32 - rConvoW * (presence.convoArmRight.abductionRad * 0.65) + Math.sin(t * 1.5) * 0.012),
              0.14
            );
            rightLowerArm.rotation.y = THREE.MathUtils.lerp(
              rightLowerArm.rotation.y,
              -sign * (activeBodyPose.rightArm.elbowFlexionRad + rConvoW * presence.convoArmRight.elbowFlexionRad * 0.75),
              0.14
            );
            rightLowerArm.rotation.z = THREE.MathUtils.lerp(
              rightLowerArm.rotation.z,
              -sign * (0.04 + rConvoW * presence.convoArmRight.wristPitchRad * 0.4),
              0.14
            );
          }
        }
        if (leftLowerArm && !isLeftArmDragged) {
          const targetLLY = isNamasteBow
            ? sign * 1.42
            : isHandsOnHips
            ? sign * 1.15
            : sign * (activeBodyPose.leftArm.elbowFlexionRad + lConvoW * presence.convoArmLeft.elbowFlexionRad * 0.75);
          const targetLLZ = isNamasteBow
            ? -sign * 0.15
            : isHandsOnHips
            ? -sign * 0.22
            : sign * (0.04 + lConvoW * presence.convoArmLeft.wristPitchRad * 0.4 + (isSpeaking ? Math.abs(Math.sin(t * 3.2)) * 0.04 : 0));
          leftLowerArm.rotation.y = THREE.MathUtils.lerp(leftLowerArm.rotation.y, targetLLY, 0.14);
          leftLowerArm.rotation.z = THREE.MathUtils.lerp(leftLowerArm.rotation.z, targetLLZ, 0.14);
        }
        if (chest) {
          chest.rotation.x = THREE.MathUtils.lerp(
            chest.rotation.x,
            presence.breathChest + activeBodyPose.spinePitchRad + (isNamasteBow ? 0.16 : 0),
            0.12
          );
          chest.rotation.y = THREE.MathUtils.lerp(chest.rotation.y, presence.spineCounterYaw + activeBodyPose.spineYawRad, 0.1);
        }
        if (spine) {
          spine.rotation.x = THREE.MathUtils.lerp(
            spine.rotation.x,
            presence.breathChest * 1.2 + activeBodyPose.spinePitchRad * 0.5 + (isNamasteBow ? 0.08 : 0),
            0.12
          );
          spine.rotation.z = THREE.MathUtils.lerp(spine.rotation.z, presence.hipSwayRoll * 0.6 + activeBodyPose.spineRollRad, 0.1);
        }
        if (headRigRef.current) {
          const isDraggingHeadNow = activeDragRef.current?.chainId === 'head';
          if (manualHeadPoseRef.current) {
            applyAnatomicalHeadPose(headRigRef.current, {
              yawRad: manualHeadPoseRef.current.yawRad,
              pitchRad:
                manualHeadPoseRef.current.pitchRad +
                (isDraggingHeadNow ? 0 : isSpeaking ? Math.sin(t * 5.0) * 0.018 : 0),
              rollRad: manualHeadPoseRef.current.rollRad || 0,
            });
          } else {
            const targetHeadX =
              -pointerY +
              (isThinking || isGestureThinking ? -0.1 : 0) +
              (isSpeaking ? Math.sin(t * 5.0) * 0.025 : 0) +
              (gesture === 'nod' ? Math.sin(t * 6.0) * 0.11 : 0) +
              presence.acknowledgeWeight * 0.11 +
              (isNamasteBow ? 0.16 : 0);
            const targetHeadY =
              pointerX +
              presence.eyeGazeX * 0.08 +
              (isThinking || isGestureThinking ? 0.14 : Math.sin(t * 0.5) * 0.04);
            const targetHeadZ = isListening ? 0.06 : isGestureThinking ? -0.06 : presence.hipSwayRoll * 0.55;
            const prevPose = headRigRef.current.currentPose || { yawRad: 0, pitchRad: 0, rollRad: 0 };
            applyAnatomicalHeadPose(headRigRef.current, {
              yawRad: THREE.MathUtils.lerp(prevPose.yawRad, targetHeadY, 0.1),
              pitchRad: THREE.MathUtils.lerp(prevPose.pitchRad, targetHeadX, 0.1),
              rollRad: THREE.MathUtils.lerp(prevPose.rollRad, targetHeadZ, 0.1),
            });
          }
        } else if (head) {
          const targetHeadX =
            -pointerY +
            (isThinking || isGestureThinking ? -0.1 : 0) +
            (isSpeaking ? Math.sin(t * 5.0) * 0.025 : 0) +
            (gesture === 'nod' ? Math.sin(t * 6.0) * 0.11 : 0) +
            presence.acknowledgeWeight * 0.11 +
            (isNamasteBow ? 0.16 : 0);
          const targetHeadY =
            pointerX +
            presence.eyeGazeX * 0.08 +
            (isThinking || isGestureThinking ? 0.14 : Math.sin(t * 0.5) * 0.04);
          const targetHeadZ = isListening ? 0.06 : isGestureThinking ? -0.06 : presence.hipSwayRoll * 0.55;
          head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, targetHeadX, 0.1);
          head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, targetHeadY, 0.1);
          head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, targetHeadZ, 0.1);
        }
      }

      if (manualLimbPosesRef.current.size > 0) {
        manualLimbPosesRef.current.forEach((pose, chainId) => {
          const chain = limbChainsRef.current[chainId];
          if (!chain) return;
          chain.upper.quaternion.copy(pose.upper);
          chain.lower.quaternion.copy(pose.lower);
        });
      }

      applyFacialExpressionToVrm(currentVrm, emotion, {
        isSpeaking: Boolean(isSpeaking && lipSyncEnabled),
        talkValue: lipSyncEnabled ? talkValue : 0,
        lipSync,
        lipSyncIntensity,
        blinkVal,
        eyeGazeX: presence.eyeGazeX,
        eyeGazeY: presence.eyeGazeY,
        vocalBrowBoost: presence.vocalBrowBoost,
        cheekWarmth: presence.cheekWarmth,
        smileStrength: 0.28,
        time: t,
        dt,
        immediateBoost: exprBoostActive,
        expressionIntensity,
      });

      currentVrm.update(dt);
      return;
    }

    if (manualLimbPosesRef.current.size > 0) {
      manualLimbPosesRef.current.forEach((pose, chainId) => {
        const chain = limbChainsRef.current[chainId];
        if (!chain) return;
        chain.upper.quaternion.copy(pose.upper);
        chain.lower.quaternion.copy(pose.lower);
      });
    }

    // 4. Animate GLB Avatar (Rocketbox Enterprise + VALID Enterprise + Standard GLBs)
    if (current.root?.userData?.isRocketbox || current.root?.userData?.isValidRig) {
      const sp2 = current.root.userData.bip01Spine2 || current.root.userData.validSpine2;
      const sp2Base = current.root.userData.bip01Spine2BaseQuat || current.root.userData.validSpine2BaseQuat;
      if (sp2 && sp2Base) {
        const breathe =
          presence.breathChest + activeBodyPose.spinePitchRad + (isSpeaking ? talkValue * 0.008 : 0) + (gesture === 'namaste_bow' ? 0.16 : 0);
        const yawPose = presence.spineCounterYaw * 0.65 + activeBodyPose.spineYawRad;
        const rollPose = presence.hipSwayRoll * 0.45 + activeBodyPose.spineRollRad;
        if (current.root.userData.isRocketbox) {
          sp2.quaternion
            .copy(sp2Base)
            .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rollPose, yawPose, breathe)));
        } else if (sp2.parent) {
          const spParentQ = new THREE.Quaternion();
          sp2.parent.getWorldQuaternion(spParentQ);
          const worldBreathe = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(breathe, yawPose, rollPose)
          );
          const localBreathe = spParentQ.clone().invert().multiply(worldBreathe).multiply(spParentQ);
          sp2.quaternion.copy(sp2Base).premultiply(localBreathe);
        }
        sp2.updateMatrixWorld(true);
      }
    }

    const glbNodPitch =
      gesture === 'nod'
        ? Math.sin(t * 6.0) * 0.12
        : gesture === 'namaste_bow'
        ? 0.16
        : gesture === 'thinking'
        ? -0.06
        : presence.acknowledgeWeight * 0.11;
    const glbThinkingYaw = gesture === 'thinking' ? 0.14 : 0;
    const ptrX = pointerNdcRef.current.x || state.pointer.x;
    const ptrY = pointerNdcRef.current.y || state.pointer.y;
    const glbHeadRig = headRigRef.current;
    if (glbHeadRig) {
      const isDraggingHeadNow = activeDragRef.current?.chainId === 'head';
      if (manualHeadPoseRef.current) {
        applyAnatomicalHeadPose(glbHeadRig, {
          yawRad: manualHeadPoseRef.current.yawRad,
          pitchRad:
            manualHeadPoseRef.current.pitchRad +
            (isDraggingHeadNow ? 0 : isSpeaking ? Math.sin(t * 5.0) * talkValue * 0.02 : 0),
          rollRad: manualHeadPoseRef.current.rollRad || 0,
        });
      } else {
        const targetYaw = ptrX * 0.16 + presence.eyeGazeX * 0.08 + Math.sin(t * 0.5) * 0.03 + glbThinkingYaw;
        const targetPitch = -ptrY * 0.11 + (isSpeaking ? Math.sin(t * 5.0) * talkValue * 0.024 : 0) + glbNodPitch;
        const targetRoll = (isSpeaking ? Math.cos(t * 3.8) * talkValue * 0.01 : 0) + presence.hipSwayRoll * 0.5;
        const prevPose = glbHeadRig.currentPose || { yawRad: 0, pitchRad: 0, rollRad: 0 };
        applyAnatomicalHeadPose(glbHeadRig, {
          yawRad: THREE.MathUtils.lerp(prevPose.yawRad, targetYaw, 0.1),
          pitchRad: THREE.MathUtils.lerp(prevPose.pitchRad, targetPitch, 0.1),
          rollRad: THREE.MathUtils.lerp(prevPose.rollRad, targetRoll, 0.1),
        });
      }
    } else if (current.glbHead) {
      current.glbHead.rotation.y = THREE.MathUtils.lerp(
        current.glbHead.rotation.y,
        ptrX * 0.18 + presence.eyeGazeX * 0.08 + Math.sin(t * 0.5) * 0.03 + glbThinkingYaw,
        0.08
      );
      current.glbHead.rotation.x = THREE.MathUtils.lerp(
        current.glbHead.rotation.x,
        -ptrY * 0.12 + (isSpeaking ? Math.sin(t * 5.0) * 0.03 : 0) + glbNodPitch,
        0.08
      );
    }

    // Choreographed & collision-safe GLB arm gestures when arms are not manually posed via right-click drag
    const glbChains = limbChainsRef.current;
    const glbRest = limbRestPosesRef.current;
    const glbCollisionCtx = {
      root: current.root,
      chains: glbChains,
      headRig: glbHeadRig,
      vrm: null,
    };
    const applySafeGlbArmPose = (armKey, pose) => {
      if (manualLimbPosesRef.current.has(armKey)) return;
      const chain = glbChains?.[armKey];
      if (!chain?.upper || !chain?.lower) return;
      const prevU = chain.upper.quaternion.clone();
      const prevL = chain.lower.quaternion.clone();
      applyAnatomicalArmPose(chain, pose, glbCollisionCtx);
      chain.upper.quaternion.slerpQuaternions(prevU, chain.upper.quaternion, 0.22);
      chain.lower.quaternion.slerpQuaternions(prevL, chain.lower.quaternion, 0.22);
    };
    const slerpArmToRest = (armKey) => {
      if (manualLimbPosesRef.current.has(armKey)) return;
      const chain = glbChains?.[armKey];
      const rest = glbRest?.[armKey];
      if (!chain?.upper || !chain?.lower || !rest?.upper || !rest?.lower) return;
      chain.upper.quaternion.slerp(rest.upper, 0.16);
      chain.lower.quaternion.slerp(rest.lower, 0.16);
    };
    if (gesture === 'wave') {
      applySafeGlbArmPose('rightArm', {
        flexionRad: 0.72,
        abductionRad: 1.32,
        axialTwistRad: 0.45 + Math.sin(t * 7.5) * 0.25,
        elbowFlexionRad: 1.48,
      });
      slerpArmToRest('leftArm');
    } else if (gesture === 'thinking') {
      applySafeGlbArmPose('rightArm', {
        flexionRad: 0.92,
        abductionRad: -0.14,
        axialTwistRad: -0.35,
        elbowFlexionRad: 1.95,
      });
      slerpArmToRest('leftArm');
    } else if (gesture === 'adjust_glasses') {
      applySafeGlbArmPose('rightArm', {
        flexionRad: 1.05,
        abductionRad: 0.12,
        axialTwistRad: -0.24,
        elbowFlexionRad: 2.05 + Math.sin(t * 2.5) * 0.04,
      });
      slerpArmToRest('leftArm');
    } else if (gesture === 'hands_on_hips') {
      applySafeGlbArmPose('rightArm', {
        flexionRad: 0.12,
        abductionRad: 0.56,
        axialTwistRad: 0.35,
        elbowFlexionRad: 1.42,
      });
      applySafeGlbArmPose('leftArm', {
        flexionRad: 0.12,
        abductionRad: 0.56,
        axialTwistRad: -0.35,
        elbowFlexionRad: 1.42,
      });
    } else if (gesture === 'namaste_bow') {
      applySafeGlbArmPose('rightArm', {
        flexionRad: 0.65,
        abductionRad: -0.2,
        axialTwistRad: -0.3,
        elbowFlexionRad: 1.55,
      });
      applySafeGlbArmPose('leftArm', {
        flexionRad: 0.65,
        abductionRad: -0.2,
        axialTwistRad: 0.3,
        elbowFlexionRad: 1.55,
      });
    } else {
      const rightPose =
        isSpeaking && presence.convoArmRight.activeWeight > 0.03
          ? {
              flexionRad: activeBodyPose.rightArm.flexionRad + presence.convoArmRight.flexionRad * 0.75,
              abductionRad: activeBodyPose.rightArm.abductionRad + presence.convoArmRight.abductionRad * 0.65,
              axialTwistRad: activeBodyPose.rightArm.axialTwistRad + presence.convoArmRight.axialTwistRad * 0.75,
              elbowFlexionRad: Math.max(activeBodyPose.rightArm.elbowFlexionRad, presence.convoArmRight.elbowFlexionRad * 0.9),
            }
          : activeBodyPose.rightArm;
      const leftPose =
        isSpeaking && presence.convoArmLeft.activeWeight > 0.03
          ? {
              flexionRad: activeBodyPose.leftArm.flexionRad + presence.convoArmLeft.flexionRad * 0.75,
              abductionRad: activeBodyPose.leftArm.abductionRad + presence.convoArmLeft.abductionRad * 0.65,
              axialTwistRad: activeBodyPose.leftArm.axialTwistRad + presence.convoArmLeft.axialTwistRad * 0.75,
              elbowFlexionRad: Math.max(activeBodyPose.leftArm.elbowFlexionRad, presence.convoArmLeft.elbowFlexionRad * 0.9),
            }
          : activeBodyPose.leftArm;
      if (glbChains?.rightArm) {
        applySafeGlbArmPose('rightArm', rightPose);
      } else {
        slerpArmToRest('rightArm');
      }
      if (glbChains?.leftArm) {
        applySafeGlbArmPose('leftArm', leftPose);
      } else {
        slerpArmToRest('leftArm');
      }
    }
    if (cleanAvatarUrl.includes('cyber-xbot') && current.glbHead) {
      const eyeL = current.glbHead.getObjectByName('nexus_eye_left');
      const eyeR = current.glbHead.getObjectByName('nexus_eye_right');
      const eyeScaleY = Math.max(0.06, 1.0 - blinkVal * 0.94);
      if (eyeL) eyeL.scale.set(eyeScaleY, 1.0, 0.28);
      if (eyeR) eyeR.scale.set(eyeScaleY, 1.0, 0.28);
      const mouthGroup = current.glbHead.getObjectByName('nexus_mouth_group');
      if (mouthGroup) {
        mouthGroup.children.forEach((bar, idx) => {
          const wave = isSpeaking
            ? 1.0 + talkValue * (1.2 + 0.65 * Math.abs(Math.sin(t * 12.0 + idx * 1.1)))
            : 1.0 + 0.08 * Math.sin(t * 2.5 + idx * 0.8);
          bar.scale.set(1.0, wave, 1.0);
        });
      }
      const statusJewel = current.glbHead.getObjectByName('nexus_status_jewel');
      if (statusJewel?.material?.emissiveIntensity !== undefined) {
        statusJewel.material.emissiveIntensity = 2.0 + Math.sin(t * 3.5) * 0.4 + (isSpeaking ? talkValue * 1.2 : 0);
      }
    }
    for (const mesh of current.glbMorphMeshes || []) {
      applyFacialExpressionToGlbMesh(mesh, emotion, {
        isSpeaking: Boolean(isSpeaking && lipSyncEnabled),
        talkValue: lipSyncEnabled ? talkValue : 0,
        lipSync,
        lipSyncIntensity,
        blinkVal,
        eyeGazeX: presence.eyeGazeX,
        eyeGazeY: presence.eyeGazeY,
        vocalBrowBoost: presence.vocalBrowBoost,
        cheekWarmth: presence.cheekWarmth,
        smileStrength: 0.28,
        time: t,
        dt,
        immediateBoost: exprBoostActive,
        expressionIntensity,
      });
    }
  });

  return (
    <>
      <StageLightingRig lightingPreset={activeLightingId} reloadKey={reloadKey} />
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        onStart={() => {
          cameraAnimRef.current = null;
        }}
        mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY }}
        minDistance={isProceduralOrb ? 0.55 : (loadedModel?.minDist ?? 0.45)}
        maxDistance={isProceduralOrb ? 3.2 : (loadedModel?.maxDist ?? 4.8)}
        minPolarAngle={isProceduralOrb ? 0.15 : Math.PI / 2.6}
        maxPolarAngle={isProceduralOrb ? Math.PI - 0.15 : Math.PI / 1.85}
      />
      <GroundedStageFloor
        accentColor={activeLighting.auraAccent}
        isSpeaking={Boolean(isSpeaking)}
        isListening={Boolean(isListening)}
        isThinking={Boolean(isThinking)}
        visible={!isProceduralOrb}
        reloadKey={reloadKey}
      />
      {isProceduralOrb ? (
        <ProceduralCharacterRig
          avatarUrl={avatarUrl}
          isSpeaking={isSpeaking}
          emotion={emotion}
          audioAnalyser={audioAnalyser}
        />
      ) : (
        loadedModel?.root && <primitive key={loadedModel.root.uuid} object={loadedModel.root} />
      )}
    </>
  );
}

function FallbackAvatarOrb({ isSpeaking, isListening, isThinking, errorMsg, onRetry }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-indigo-950/80 via-[#080f24] to-[#050914] relative overflow-hidden px-3 text-center">
      <div
        className={`w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
          isSpeaking
            ? 'border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.55)] scale-105'
            : isListening
            ? 'border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.45)] animate-pulse'
            : isThinking
            ? 'border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.4)]'
            : 'border-indigo-400/60 shadow-[0_0_18px_rgba(129,140,248,0.3)]'
        }`}
      >
        <img src="/maya_logo_final.png" alt="Maya" className="w-12 h-12 rounded-full object-cover" />
      </div>
      <span className="mt-1.5 text-[10px] font-mono tracking-widest uppercase text-indigo-200/80">
        {errorMsg
          ? errorMsg
          : isSpeaking
          ? 'Speaking'
          : isListening
          ? 'Listening'
          : isThinking
          ? 'Thinking'
          : 'Maya Online'}
      </span>
      {onRetry && errorMsg && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-[10px] text-indigo-100 hover:bg-indigo-500/50 cursor-pointer"
        >
          Retry Avatar
        </button>
      )}
    </div>
  );
}

const TEMP_EXPRESSION_MS = 2400;

export default function MayaAvatarStage({
  avatarUrl = DEFAULT_VRM_URL,
  framing = 'face',
  onChangeFraming = null,
  lightingPreset = undefined,
  onChangeLightingPreset = null,
  bodyPose = 'relaxed_natural',
  onChangeBodyPose = null,
  expressionIntensity = 1.0,
  savedRigPose = null,
  rigHandleRef = null,
  onRequestSaveScene = null,
  theme = null,
  customization = null,
  isSpeaking = false,
  isListening = false,
  isThinking = false,
  emotion = 'happy',
  onEmotionChange = null,
  onExpressionClick = null,
  showExpressionBar = true,
  showStageControls = true,
  gesture = 'idle',
  onTriggerGesture = null,
  audioAnalyser = null,
  lipSyncEnabled = true,
  lipSyncIntensity = 'balanced',
  className = '',
}) {
  const [contextLost, setContextLost] = useState(false);
  const safeMode = isSafePerformanceMode();
  const [loaded, setLoaded] = useState(false);
  const [isSwitchingModel, setIsSwitchingModel] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [canvasKey, setCanvasKey] = useState(0);
  const [localEmotion, setLocalEmotion] = useState(emotion || 'happy');
  const [pinnedExpr, setPinnedExpr] = useState(null);
  const [tempExpr, setTempExpr] = useState(null);
  const tempExprTimerRef = useRef(null);
  const [localFraming, setLocalFraming] = useState(normalizeCameraShotId(framing));
  const [localLighting, setLocalLighting] = useState(normalizeLightingPresetId(lightingPreset));
  const [localBodyPose, setLocalBodyPose] = useState(normalizeBodyPoseId(bodyPose));
  const [localGesture, setLocalGesture] = useState(gesture || 'idle');
  const localGestureTimerRef = useRef(null);
  const [resetPoseNonce, setResetPoseNonce] = useState(0);
  const [resetViewNonce, setResetViewNonce] = useState(0);
  const [dragState, setDragState] = useState({ activeLimbLabel: null, hasManualPose: false });
  const [showExpressionsTray, setShowExpressionsTray] = useState(false);
  const [showStageMoreMenu, setShowStageMoreMenu] = useState(false);

  useEffect(() => {
    setLocalBodyPose(normalizeBodyPoseId(bodyPose));
  }, [bodyPose]);

  useEffect(() => {
    if (emotion) setLocalEmotion(emotion);
  }, [emotion]);

  useEffect(() => {
    setLocalFraming(normalizeCameraShotId(framing));
  }, [framing]);

  useEffect(() => {
    if (lightingPreset !== undefined) {
      setLocalLighting(normalizeLightingPresetId(lightingPreset));
    }
  }, [lightingPreset]);

  useEffect(() => {
    setLocalGesture(gesture || 'idle');
  }, [gesture]);

  const activeFraming = onChangeFraming ? normalizeCameraShotId(framing) : localFraming;
  const activeLightingId = lightingPreset !== undefined && onChangeLightingPreset ? normalizeLightingPresetId(lightingPreset) : localLighting;
  const activeLightingObj = AVATAR_STAGE_LIGHTING_PRESETS[activeLightingId];
  const activeBodyPoseId = onChangeBodyPose ? normalizeBodyPoseId(bodyPose) : localBodyPose;
  const activeGesture = onTriggerGesture ? gesture || 'idle' : localGesture;

  const handleSelectBodyPose = (nextPoseId) => {
    const normalized = normalizeBodyPoseId(nextPoseId);
    setLocalBodyPose(normalized);
    onChangeBodyPose?.(normalized);
  };

  const handleSelectFraming = (nextShot) => {
    const normalized = normalizeCameraShotId(nextShot);
    setLocalFraming(normalized);
    onChangeFraming?.(normalized);
  };

  const handleCycleLighting = () => {
    const idx = AVATAR_LIGHTING_ORDER.indexOf(activeLightingId);
    const next = AVATAR_LIGHTING_ORDER[(idx + 1) % AVATAR_LIGHTING_ORDER.length];
    setLocalLighting(next);
    onChangeLightingPreset?.(next);
  };

  const handleTriggerGesture = (nextGestureId) => {
    if (localGestureTimerRef.current) {
      clearTimeout(localGestureTimerRef.current);
      localGestureTimerRef.current = null;
    }
    const targetG = activeGesture === nextGestureId && nextGestureId !== 'idle' ? 'idle' : nextGestureId;
    setLocalGesture(targetG);
    onTriggerGesture?.(targetG);
    if (!onTriggerGesture && targetG !== 'idle') {
      localGestureTimerRef.current = window.setTimeout(() => {
        localGestureTimerRef.current = null;
        setLocalGesture('idle');
      }, 2600);
    }
  };

  const handleResetViewAndPose = () => {
    setResetPoseNonce((n) => n + 1);
    setResetViewNonce((n) => n + 1);
    if (localGestureTimerRef.current) {
      clearTimeout(localGestureTimerRef.current);
      localGestureTimerRef.current = null;
    }
    setLocalGesture('idle');
    onTriggerGesture?.('idle');
  };

  const baseEmotion = onEmotionChange ? emotion : localEmotion;
  const effectiveEmotion = pinnedExpr || tempExpr || baseEmotion;

  const clearTempExprTimer = () => {
    if (tempExprTimerRef.current) {
      clearTimeout(tempExprTimerRef.current);
      tempExprTimerRef.current = null;
    }
  };

  const handleLeftClickExpr = (exprId) => {
    clearTempExprTimer();
    setPinnedExpr(null);
    setTempExpr(exprId);
    setLocalEmotion(exprId);
    onEmotionChange?.(exprId);
    onExpressionClick?.(exprId);
    tempExprTimerRef.current = window.setTimeout(() => {
      tempExprTimerRef.current = null;
      setTempExpr(null);
      setLocalEmotion('neutral');
      onEmotionChange?.('neutral');
    }, TEMP_EXPRESSION_MS);
  };

  const handleRightClickExpr = (e, exprId) => {
    e.preventDefault();
    e.stopPropagation();
    clearTempExprTimer();
    setTempExpr(null);
    if (pinnedExpr === exprId) {
      setPinnedExpr(null);
      setLocalEmotion('neutral');
      onEmotionChange?.('neutral');
    } else {
      setPinnedExpr(exprId);
      setLocalEmotion(exprId);
      onEmotionChange?.(exprId);
      onExpressionClick?.(exprId);
    }
  };
  const isProceduralStage = isProceduralAvatarUrl(avatarUrl);

  const MAX_AUTO_RECOVERIES = 4;
  const recoveryCountRef = useRef(0);
  const lostTimerRef = useRef(null);
  const webglCleanupRef = useRef(null);
  const glRef = useRef(null);
  const pendingVisibleRecoverRef = useRef(false);
  const contextLostRef = useRef(contextLost);
  const loadErrorRef = useRef(loadError);
  contextLostRef.current = contextLost;
  loadErrorRef.current = loadError;

  const recoverWebGLCanvas = useCallback((resetCounter = false) => {
    if (lostTimerRef.current) {
      clearTimeout(lostTimerRef.current);
      lostTimerRef.current = null;
    }
    pendingVisibleRecoverRef.current = false;
    if (resetCounter) {
      recoveryCountRef.current = 0;
    }
    setContextLost(false);
    setLoadError(null);
    setCanvasKey((k) => k + 1);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return undefined;
    const handleResume = () => {
      if (document.visibilityState === 'hidden') return;
      let isLost = false;
      try {
        isLost = Boolean(glRef.current?.getContext?.()?.isContextLost?.());
      } catch {
        isLost = false;
      }
      if (pendingVisibleRecoverRef.current || contextLostRef.current || Boolean(loadErrorRef.current) || isLost) {
        recoverWebGLCanvas(true);
      }
    };
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);
    return () => {
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [recoverWebGLCanvas]);

  const cleanAvatarUrlForStage = String(avatarUrl || DEFAULT_VRM_URL).split('#')[0];
  const hasLoadedOnceRef = useRef(false);

  useEffect(() => {
    if (hasLoadedOnceRef.current && loaded) {
      setIsSwitchingModel(true);
    } else {
      setLoaded(false);
    }
    setLoadPct(0);
    setLoadError(null);
  }, [cleanAvatarUrlForStage, reloadKey, canvasKey]);

  useEffect(() => {
    return () => {
      if (lostTimerRef.current) {
        clearTimeout(lostTimerRef.current);
        lostTimerRef.current = null;
      }
      if (tempExprTimerRef.current) {
        clearTimeout(tempExprTimerRef.current);
        tempExprTimerRef.current = null;
      }
      if (localGestureTimerRef.current) {
        clearTimeout(localGestureTimerRef.current);
        localGestureTimerRef.current = null;
      }
      webglCleanupRef.current?.();
      webglCleanupRef.current = null;
    };
  }, []);

  const fallback = (
    <FallbackAvatarOrb
      isSpeaking={isSpeaking}
      isListening={isListening}
      isThinking={isThinking}
      errorMsg={loadError || (contextLost ? 'Restoring Maya…' : null)}
      onRetry={() => recoverWebGLCanvas(true)}
    />
  );

  const isEnterpriseAvatar =
    String(avatarUrl || '').includes('/avatars/enterprise/') ||
    String(avatarUrl || '').includes('/avatars/everyday/') ||
    avatarUrl === 'procedural://sovereign-monolith';
  const stageBgStyle = {
    background: `radial-gradient(circle at 50% 24%, ${activeLightingObj.stageTop}, ${
      theme?.surface && !isEnterpriseAvatar && activeLightingId === 'studio'
        ? theme.surface
        : activeLightingObj.stageBottom
    })`,
  };
  const glowStyle = isEnterpriseAvatar
    ? {
        background: `radial-gradient(circle at 50% 42%, ${
          isSpeaking ? 'rgba(251,191,36,0.2)' : 'rgba(148,163,184,0.14)'
        }, transparent 70%)`,
      }
    : theme
    ? {
        background: `radial-gradient(circle at 50% 42%, ${
          isSpeaking
            ? hexToRgba(theme.accent, 0.28)
            : isListening
            ? 'rgba(16,185,129,0.22)'
            : hexToRgba(theme.primary, 0.2)
        }, transparent 68%)`,
      }
    : undefined;

  return (
    <div
      data-lipsync={lipSyncEnabled ? 'on' : 'off'}
      data-lipsync-intensity={lipSyncIntensity}
      style={stageBgStyle}
      className={`relative flex flex-col overflow-hidden bg-gradient-to-b from-[#0d1736] via-[#091128] to-[#050814] ${className}`}
    >
      <div className="relative flex-1 min-h-[220px] w-full overflow-hidden">
        <div
          style={glowStyle}
          className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
            isSpeaking
              ? 'opacity-90 bg-[radial-gradient(circle_at_50%_42%,rgba(56,189,248,0.26),transparent_68%)]'
              : isListening
              ? 'opacity-90 bg-[radial-gradient(circle_at_50%_42%,rgba(16,185,129,0.22),transparent_68%)]'
              : 'opacity-65 bg-[radial-gradient(circle_at_50%_42%,rgba(99,102,241,0.18),transparent_68%)]'
          }`}
        />

        {!loaded && !contextLost && !loadError && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 z-10">
            <div className="w-6 h-6 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
            <span className="text-[10px] font-mono text-cyan-200/80">
              {loadPct > 0 ? `Loading Maya… ${loadPct}%` : 'Initializing Maya…'}
            </span>
          </div>
        )}

        {loaded && isSwitchingModel && !contextLost && !loadError && (
          <div className="pointer-events-none absolute top-2 right-2 z-20 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-950/85 border border-cyan-400/50 text-[9px] font-mono text-cyan-200 backdrop-blur-md">
            <span className="w-2.5 h-2.5 rounded-full border border-cyan-300 border-t-transparent animate-spin" />
            <span>Switching…</span>
          </div>
        )}

        {contextLost && !loadError && (
          <div className="absolute inset-0 z-20">{fallback}</div>
        )}

        {loadError ? (
          fallback
        ) : (
          <div className={`w-full h-full ${contextLost ? 'opacity-0 pointer-events-none' : ''}`}>
            <MayaWebGLErrorBoundary fallback={fallback} resetKey={`${canvasKey}-${avatarUrl}`}>
              <Canvas
                key={canvasKey}
                dpr={safeMode ? [1, 1.25] : [1, 1.5]}
                resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
                camera={{ position: [0, 1.32, 1.45], fov: 32 }}
                gl={{
                  antialias: !safeMode,
                  alpha: true,
                  powerPreference: 'low-power',
                  preserveDrawingBuffer: true,
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.02,
                  outputColorSpace: THREE.SRGBColorSpace,
                }}
                onCreated={({ gl }) => {
                  webglCleanupRef.current?.();
                  glRef.current = gl;
                  const canvas = gl.domElement;

                  const onContextLost = (e) => {
                    e.preventDefault();
                    setContextLost(true);
                    if (lostTimerRef.current) {
                      clearTimeout(lostTimerRef.current);
                      lostTimerRef.current = null;
                    }
                    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
                      pendingVisibleRecoverRef.current = true;
                      return;
                    }
                    lostTimerRef.current = setTimeout(() => {
                      lostTimerRef.current = null;
                      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
                        pendingVisibleRecoverRef.current = true;
                        return;
                      }
                      if (recoveryCountRef.current < MAX_AUTO_RECOVERIES) {
                        recoveryCountRef.current += 1;
                        recoverWebGLCanvas(false);
                      } else {
                        setLoadError('WebGL context paused — tap Retry');
                      }
                    }, 2200);
                  };

                  const onContextRestored = () => {
                    if (lostTimerRef.current) {
                      clearTimeout(lostTimerRef.current);
                      lostTimerRef.current = null;
                    }
                    pendingVisibleRecoverRef.current = false;
                    recoveryCountRef.current = 0;
                    setContextLost(false);
                    setLoadError(null);
                    setReloadKey((k) => k + 1);
                  };

                  canvas.addEventListener('webglcontextlost', onContextLost, false);
                  canvas.addEventListener('webglcontextrestored', onContextRestored, false);
                  webglCleanupRef.current = () => {
                    if (glRef.current === gl) {
                      glRef.current = null;
                    }
                    canvas.removeEventListener('webglcontextlost', onContextLost, false);
                    canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
                  };
                }}
              >
                <AvatarStageScene
                  avatarUrl={avatarUrl}
                  reloadKey={reloadKey}
                  framing={activeFraming}
                  lightingPreset={activeLightingId}
                  bodyPose={activeBodyPoseId}
                  expressionIntensity={expressionIntensity}
                  savedRigPose={savedRigPose}
                  rigHandleRef={rigHandleRef}
                  customization={customization}
                  isSpeaking={isSpeaking}
                  isListening={isListening}
                  isThinking={isThinking}
                  emotion={effectiveEmotion}
                  gesture={activeGesture}
                  resetPoseNonce={resetPoseNonce}
                  resetViewNonce={resetViewNonce}
                  onDragStateChange={setDragState}
                  audioAnalyser={audioAnalyser}
                  lipSyncEnabled={lipSyncEnabled}
                  lipSyncIntensity={lipSyncIntensity}
                  onLoadStart={(info) => {
                    if (info?.hasPrevious && hasLoadedOnceRef.current) {
                      setIsSwitchingModel(true);
                    } else {
                      setLoaded(false);
                    }
                    setLoadPct(0);
                    setLoadError(null);
                  }}
                  onProgress={(pct) => setLoadPct(pct)}
                  onLoaded={() => {
                    recoveryCountRef.current = 0;
                    hasLoadedOnceRef.current = true;
                    setLoadPct(100);
                    setLoaded(true);
                    setIsSwitchingModel(false);
                  }}
                  onError={(msg) => {
                    setIsSwitchingModel(false);
                    setLoadError(msg);
                  }}
                />
              </Canvas>
            </MayaWebGLErrorBoundary>
          </div>
        )}

        {dragState.activeLimbLabel && (
          <span className="pointer-events-none absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full text-[9px] font-mono border backdrop-blur-md select-none bg-emerald-500/25 border-emerald-400/60 text-emerald-200 font-bold">
            Dragging {dragState.activeLimbLabel}
          </span>
        )}
      </div>

      {/* Docked Stage Controls & Facial Expression Bar BELOW the 3D Viewport (zero avatar overlap) */}
      {loaded && !contextLost && !loadError && !isProceduralStage && showExpressionBar && (
        <div className="shrink-0 z-20 bg-slate-950/90 border-t border-white/10 px-2 py-1 flex flex-col gap-1">
          {showExpressionsTray && (
            <div
              role="group"
              aria-label="Avatar Facial Expressions"
              className="flex items-center flex-wrap gap-0.5 pb-1 border-b border-white/10"
            >
              {AVATAR_FACIAL_EXPRESSIONS.map((expr) => {
                const isPinned = pinnedExpr === expr.id;
                const isTemp = !isPinned && tempExpr === expr.id;
                return (
                  <button
                    key={expr.id}
                    type="button"
                    onClick={() => handleLeftClickExpr(expr.id)}
                    onContextMenu={(e) => handleRightClickExpr(e, expr.id)}
                    aria-label={`${expr.label} expression`}
                    aria-pressed={isPinned}
                    title={
                      isPinned
                        ? `${expr.label} engaged (right-click to release, left-click for temporary)`
                        : `${expr.label} — left-click: temporary · right-click: hold`
                    }
                    className={`relative w-6 h-6 rounded-lg text-[13px] leading-none flex items-center justify-center transition cursor-pointer ${
                      isPinned
                        ? 'bg-cyan-400 text-slate-950 ring-2 ring-white shadow-[0_0_10px_rgba(34,211,238,0.65)] scale-105'
                        : isTemp
                        ? 'bg-cyan-400/35 text-white ring-1 ring-cyan-300/80 scale-105'
                        : 'hover:bg-white/15 opacity-90 hover:opacity-100'
                    }`}
                  >
                    {expr.emoji}
                    {isPinned && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-white shadow"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {showStageControls && (
            <div className="relative flex items-center justify-between gap-1">
              {showStageMoreMenu && (
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setShowStageMoreMenu(false)}
                  aria-hidden="true"
                />
              )}
              <div className="flex items-center gap-1 min-w-0">
                <div
                  role="group"
                  aria-label="Camera Shots"
                  className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-slate-900/90 border border-white/15 shrink-0"
                >
                  {AVATAR_CAMERA_ORDER.map((shotId) => {
                    const shot = AVATAR_CAMERA_SHOTS[shotId];
                    const activeShot = activeFraming === shotId;
                    return (
                      <button
                        key={shotId}
                        type="button"
                        data-testid={`maya-stage-shot-btn-${shotId}`}
                        onClick={() => handleSelectFraming(shotId)}
                        title={`Camera framing: ${shot.label}`}
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold transition cursor-pointer ${
                          activeShot
                            ? 'bg-cyan-400 text-slate-950 shadow'
                            : 'text-slate-300 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        {shot.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <select
                  aria-label="Avatar Body Pose"
                  data-testid="maya-stage-pose-select"
                  value={activeBodyPoseId}
                  onChange={(e) => handleSelectBodyPose(e.target.value)}
                  title="Choose natural body posture or pose"
                  className="min-w-0 max-w-[125px] px-2 py-0.5 rounded-full bg-slate-900/95 hover:bg-slate-800 border border-cyan-400/35 text-[9px] font-mono font-bold text-cyan-200 cursor-pointer"
                >
                  {AVATAR_BODY_POSES.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#070d1b] text-white">
                      {p.icon} {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  data-testid="maya-stage-expressions-toggle"
                  aria-expanded={showExpressionsTray}
                  onClick={() => setShowExpressionsTray((v) => !v)}
                  title="Toggle facial expressions bar"
                  className={`px-1.5 py-0.5 rounded-full border text-[10px] cursor-pointer transition ${
                    showExpressionsTray || pinnedExpr || tempExpr
                      ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200'
                      : 'bg-slate-900/90 hover:bg-white/15 border-white/15 text-slate-200'
                  }`}
                >
                  😊
                </button>
                <button
                  type="button"
                  data-testid="maya-stage-more-btn"
                  aria-expanded={showStageMoreMenu}
                  onClick={() => setShowStageMoreMenu((v) => !v)}
                  className={`px-2 py-0.5 rounded-full border text-[9px] font-mono font-bold cursor-pointer transition ${
                    showStageMoreMenu || dragState.hasManualPose
                      ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200'
                      : 'bg-slate-900/90 hover:bg-white/15 border-white/15 text-slate-200'
                  }`}
                  title="Lighting, Gestures, Save Scene & Reset"
                >
                  Stage ▾
                </button>
              </div>

              {showStageMoreMenu && (
                <div className="absolute right-0 bottom-full mb-1.5 z-30 w-60 rounded-2xl border border-cyan-400/35 bg-slate-950/95 p-2.5 shadow-2xl backdrop-blur-xl space-y-2">
                  <button
                    type="button"
                    data-testid="maya-stage-lighting-btn"
                    onClick={handleCycleLighting}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/10 text-[10px] font-mono text-amber-200 cursor-pointer flex items-center justify-between"
                  >
                    <span>☀ Lighting</span>
                    <span>{activeLightingObj.label}</span>
                  </button>

                  <div className="space-y-1">
                    <div className="text-[9px] font-mono uppercase text-slate-400 px-1">Quick Gestures</div>
                    <div
                      role="group"
                      aria-label="Quick Gestures"
                      className="grid grid-cols-3 gap-1"
                    >
                      {AVATAR_STAGE_GESTURES.map((g) => {
                        const activeG = activeGesture === g.id;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            data-testid={`maya-stage-gesture-btn-${g.id}`}
                            onClick={() => handleTriggerGesture(g.id)}
                            title={`Perform ${g.label} gesture`}
                            className={`px-1.5 py-1 rounded-lg text-[9px] font-mono transition cursor-pointer flex items-center justify-center gap-1 border ${
                              activeG
                                ? 'bg-emerald-400 text-slate-950 border-emerald-200 font-bold'
                                : 'bg-slate-900 text-slate-200 border-white/10 hover:bg-white/10'
                            }`}
                          >
                            <span>{g.icon}</span>
                            <span className="truncate">{g.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1 border-t border-white/10">
                    {onRequestSaveScene && (
                      <button
                        type="button"
                        data-testid="maya-stage-save-scene-btn"
                        onClick={() => {
                          setShowStageMoreMenu(false);
                          onRequestSaveScene();
                        }}
                        className="flex-1 px-2 py-1 rounded-lg bg-indigo-600/80 hover:bg-indigo-500 border border-indigo-300/50 text-[9px] font-mono font-bold text-white cursor-pointer"
                      >
                        💾 Save Scene
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid="maya-stage-reset-btn"
                      onClick={() => {
                        setShowStageMoreMenu(false);
                        handleResetViewAndPose();
                      }}
                      className="flex-1 px-2 py-1 rounded-lg bg-slate-900 hover:bg-white/10 border border-white/15 text-[9px] font-mono font-bold text-slate-200 cursor-pointer"
                    >
                      ↺ Reset Pose
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
