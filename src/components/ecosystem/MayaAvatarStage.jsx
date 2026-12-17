import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { hexToRgba, getMayaAvatarPreset } from '../../services/mayaEngine';
import {
  AVATAR_FACIAL_EXPRESSIONS,
  HEAD_DISPLAY_LABEL,
  LIMB_DISPLAY_LABELS,
  applyAnatomicalArmPose,
  applyAnatomicalHeadPose,
  applyFacialExpressionToGlbMesh,
  applyFacialExpressionToVrm,
  captureLimbRestPoses,
  pickLimbFromNdc,
  resolveAvatarHeadRig,
  resolveAvatarLimbChains,
  restoreHeadRestPose,
  restoreLimbRestPoses,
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

const DEFAULT_VRM_URL = '/avatars/vrm1-sample.vrm';
const VRM_REST_UPPER_ARM_Z = 1.38;
const GLB_TARGET_ARM_DOWN_RAD = 1.43;
const MAX_AVATAR_BUFFER_CACHE = 12;
const AVATAR_BUFFER_CACHE = new Map();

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

function StageLightingRig({ lightingPreset = 'studio' }) {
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
      envTex?.dispose?.();
    };
  }, [gl, scene, presetId, preset.exposure]);

  return (
    <>
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />
      <directionalLight position={[1.85, 2.35, 2.5]} intensity={preset.keyIntensity} color={preset.keyColor} />
      <directionalLight position={[-2.1, 1.35, 1.45]} intensity={preset.fillIntensity} color={preset.fillColor} />
      <directionalLight position={[-0.6, 2.2, -2.3]} intensity={preset.rimIntensity} color={preset.rimColor} />
    </>
  );
}

function GroundedStageFloor({ accentColor = '#38bdf8', isSpeaking = false, isListening = false, isThinking = false, visible = true }) {
  const ringRef = useRef(null);
  const [shadowTex, setShadowTex] = useState(null);

  useEffect(() => {
    if (!visible) return undefined;
    const tex = createContactShadowTexture();
    setShadowTex(tex);
    return () => {
      tex?.dispose?.();
    };
  }, [visible]);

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

function ProceduralNeuralOrb({ isSpeaking, audioAnalyser }) {
  const groupRef = useRef();
  const coreRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const fftRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    let energy = isSpeaking ? 0.35 + Math.abs(Math.sin(t * 10)) * 0.35 : 0.08;
    if (isSpeaking && audioAnalyser) {
      if (!fftRef.current || fftRef.current.length !== audioAnalyser.frequencyBinCount) {
        fftRef.current = new Uint8Array(audioAnalyser.frequencyBinCount);
      }
      audioAnalyser.getByteFrequencyData(fftRef.current);
      let sum = 0;
      for (let i = 0; i < fftRef.current.length; i += 1) sum += fftRef.current[i];
      energy = Math.min(1.1, sum / (fftRef.current.length * 70));
    }
    if (coreRef.current) {
      coreRef.current.scale.setScalar(1 + energy * 0.28);
      coreRef.current.rotation.y = t * (0.8 + energy);
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * (1.1 + energy);
      ring1Ref.current.rotation.x = Math.PI / 3 + Math.sin(t) * 0.15;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * (0.9 + energy);
    }
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 1.8) * 0.025;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[0.14, 3]} />
        <meshStandardMaterial color="#38bdf8" emissive="#6366f1" emissiveIntensity={isSpeaking ? 2.2 : 1.1} roughness={0.2} metalness={0.8} />
      </mesh>
      <mesh ref={ring1Ref}>
        <torusGeometry args={[0.24, 0.006, 16, 80]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.4} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[Math.PI / 4, 0, 0]}>
        <torusGeometry args={[0.29, 0.005, 16, 80]} />
        <meshStandardMaterial color="#818cf8" emissive="#a855f7" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

function ProceduralChronosTesseract({ isSpeaking, audioAnalyser }) {
  const outerRef = useRef();
  const innerRef = useRef();
  const fftRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    let energy = isSpeaking ? 0.35 + Math.abs(Math.sin(t * 10)) * 0.35 : 0.1;
    if (isSpeaking && audioAnalyser) {
      if (!fftRef.current || fftRef.current.length !== audioAnalyser.frequencyBinCount) {
        fftRef.current = new Uint8Array(audioAnalyser.frequencyBinCount);
      }
      audioAnalyser.getByteFrequencyData(fftRef.current);
      let sum = 0;
      for (let i = 0; i < fftRef.current.length; i += 1) sum += fftRef.current[i];
      energy = Math.min(1.15, sum / (fftRef.current.length * 70));
    }
    if (outerRef.current) {
      outerRef.current.rotation.x = t * 0.45;
      outerRef.current.rotation.y = t * (0.65 + energy * 0.6);
      outerRef.current.scale.setScalar(1 + energy * 0.14);
    }
    if (innerRef.current) {
      innerRef.current.rotation.x = -t * 0.7;
      innerRef.current.rotation.z = t * (0.9 + energy);
      innerRef.current.scale.setScalar(1 + energy * 0.25);
    }
  });

  return (
    <group>
      <mesh ref={outerRef}>
        <boxGeometry args={[0.3, 0.3, 0.3]} />
        <meshStandardMaterial color="#f59e0b" emissive="#a855f7" emissiveIntensity={isSpeaking ? 1.8 : 1.0} wireframe />
      </mesh>
      <mesh ref={innerRef}>
        <octahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial color="#e879f9" emissive="#f59e0b" emissiveIntensity={isSpeaking ? 2.2 : 1.2} roughness={0.2} metalness={0.85} />
      </mesh>
    </group>
  );
}

function ProceduralSovereignMonolith({ isSpeaking, audioAnalyser }) {
  const outerRef = useRef();
  const innerRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const fftRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    let energy = isSpeaking ? 0.25 + Math.abs(Math.sin(t * 7)) * 0.22 : 0.06;
    if (isSpeaking && audioAnalyser) {
      if (!fftRef.current || fftRef.current.length !== audioAnalyser.frequencyBinCount) {
        fftRef.current = new Uint8Array(audioAnalyser.frequencyBinCount);
      }
      audioAnalyser.getByteFrequencyData(fftRef.current);
      let sum = 0;
      for (let i = 0; i < fftRef.current.length; i += 1) sum += fftRef.current[i];
      energy = Math.min(0.9, sum / (fftRef.current.length * 85));
    }
    if (outerRef.current) {
      outerRef.current.rotation.x = t * 0.22;
      outerRef.current.rotation.y = t * (0.32 + energy * 0.35);
      outerRef.current.scale.setScalar(1 + energy * 0.1);
    }
    if (innerRef.current) {
      innerRef.current.rotation.x = -t * 0.3;
      innerRef.current.rotation.z = t * (0.4 + energy * 0.5);
      innerRef.current.scale.setScalar(1 + energy * 0.18);
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * (0.5 + energy * 0.6);
      ring1Ref.current.rotation.x = Math.PI / 3;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * (0.42 + energy * 0.5);
    }
  });

  return (
    <group>
      <mesh ref={innerRef}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial
          color="#0f172a"
          emissive="#d4af37"
          emissiveIntensity={isSpeaking ? 1.15 : 0.45}
          roughness={0.14}
          metalness={0.92}
        />
      </mesh>
      <mesh ref={outerRef}>
        <dodecahedronGeometry args={[0.19, 0]} />
        <meshStandardMaterial color="#d4af37" emissive="#d4af37" emissiveIntensity={0.8} wireframe transparent opacity={0.85} />
      </mesh>
      <mesh ref={ring1Ref}>
        <torusGeometry args={[0.25, 0.0055, 16, 80]} />
        <meshStandardMaterial color="#e2c06d" emissive="#d4af37" emissiveIntensity={1.1} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[Math.PI / 4, 0, 0]}>
        <torusGeometry args={[0.3, 0.0045, 16, 80]} />
        <meshStandardMaterial color="#cbd5e1" emissive="#94a3b8" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

function AvatarStageScene({
  avatarUrl = DEFAULT_VRM_URL,
  reloadKey = 0,
  framing = 'face',
  lightingPreset = 'studio',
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
  const limbChainsRef = useRef({});
  const limbRestPosesRef = useRef({});
  const manualLimbPosesRef = useRef(new Map());
  const headRigRef = useRef(null);
  const manualHeadPoseRef = useRef(null);
  const activeDragRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const activeLightingId = normalizeLightingPresetId(lightingPreset);
  const activeLighting = AVATAR_STAGE_LIGHTING_PRESETS[activeLightingId];

  const isProceduralChronos = avatarUrl === 'procedural://quantum-chronos';
  const isProceduralSovereign = avatarUrl === 'procedural://sovereign-monolith';
  const isProceduralOrb =
    avatarUrl === 'procedural://neural-orb' || isProceduralChronos || isProceduralSovereign;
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
      camera.position.set(0, 0, 1.05);
      camera.lookAt(0, 0, 0);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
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
    onLoadStart?.();

    if (modelRef.current?.root) {
      safeDisposeObject(modelRef.current.root, gl);
      modelRef.current = null;
      setLoadedModel(null);
    }

    if (isProceduralOrb) {
      onLoaded?.();
      return () => {
        active = false;
      };
    }

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.register((parser) => new VRMLoaderPlugin(parser));

    const withFreshEnterpriseRevision = (u) => {
      if (!u || u.includes('?')) return u;
      if (u.endsWith('/business-female-01.glb') || u.endsWith('/business-female-02.glb')) {
        return `${u}?v=valid2026`;
      }
      return u;
    };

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

          if (leftUpperArm) leftUpperArm.rotation.set(0.03, 0, sign * VRM_REST_UPPER_ARM_Z);
          if (rightUpperArm) rightUpperArm.rotation.set(0.03, 0, -sign * VRM_REST_UPPER_ARM_Z);
          if (leftLowerArm) leftLowerArm.rotation.set(0, sign * 0.06, sign * 0.04);
          if (rightLowerArm) rightLowerArm.rotation.set(0, -sign * 0.06, -sign * 0.04);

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
      if (modelRef.current?.root) {
        safeDisposeObject(modelRef.current.root, gl);
        modelRef.current = null;
      }
    };
  }, [cleanAvatarUrl, reloadKey, isProceduralOrb, gl]);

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
        controls.target.set(0, nextY, 0);
        camera.position.y += dy;
        controls.update();
      }
    }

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
            : 0.03 + talkGesture + lConvoW * presence.convoArmLeft.flexionRad * 0.85;
          const targetLZ = isNamasteBow
            ? sign * 0.38
            : isHandsOnHips
            ? sign * 0.85
            : sign * (VRM_REST_UPPER_ARM_Z - lConvoW * (presence.convoArmLeft.abductionRad * 0.8 + 0.06) + Math.sin(t * 1.5) * 0.01);
          leftUpperArm.rotation.x = THREE.MathUtils.lerp(leftUpperArm.rotation.x, targetLX, 0.12);
          leftUpperArm.rotation.z = THREE.MathUtils.lerp(leftUpperArm.rotation.z, targetLZ, 0.12);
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
              0.03 - talkGesture + rConvoW * presence.convoArmRight.flexionRad * 0.9,
              0.1
            );
            rightUpperArm.rotation.z = THREE.MathUtils.lerp(
              rightUpperArm.rotation.z,
              -sign * (VRM_REST_UPPER_ARM_Z - rConvoW * (presence.convoArmRight.abductionRad * 0.8 + 0.08) + Math.sin(t * 1.5) * 0.01),
              0.1
            );
            rightLowerArm.rotation.y = THREE.MathUtils.lerp(
              rightLowerArm.rotation.y,
              -sign * (0.06 + rConvoW * presence.convoArmRight.elbowFlexionRad * 0.85),
              0.12
            );
            rightLowerArm.rotation.z = THREE.MathUtils.lerp(
              rightLowerArm.rotation.z,
              -sign * (0.04 + rConvoW * presence.convoArmRight.wristPitchRad * 0.4),
              0.12
            );
          }
        }
        if (leftLowerArm && !isLeftArmDragged) {
          const targetLLY = isNamasteBow
            ? sign * 1.42
            : isHandsOnHips
            ? sign * 1.15
            : sign * (0.06 + lConvoW * presence.convoArmLeft.elbowFlexionRad * 0.85);
          const targetLLZ = isNamasteBow
            ? -sign * 0.15
            : isHandsOnHips
            ? -sign * 0.22
            : sign * (0.04 + lConvoW * presence.convoArmLeft.wristPitchRad * 0.4 + (isSpeaking ? Math.abs(Math.sin(t * 3.2)) * 0.04 : 0));
          leftLowerArm.rotation.y = THREE.MathUtils.lerp(leftLowerArm.rotation.y, targetLLY, 0.12);
          leftLowerArm.rotation.z = THREE.MathUtils.lerp(leftLowerArm.rotation.z, targetLLZ, 0.12);
        }
        if (chest) {
          chest.rotation.x = THREE.MathUtils.lerp(
            chest.rotation.x,
            presence.breathChest + (isNamasteBow ? 0.16 : 0),
            0.12
          );
          chest.rotation.y = THREE.MathUtils.lerp(chest.rotation.y, presence.spineCounterYaw, 0.08);
        }
        if (spine) {
          spine.rotation.x = THREE.MathUtils.lerp(
            spine.rotation.x,
            presence.breathChest * 1.2 + (isNamasteBow ? 0.08 : 0),
            0.12
          );
          spine.rotation.z = THREE.MathUtils.lerp(spine.rotation.z, presence.hipSwayRoll * 0.6, 0.08);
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
          presence.breathChest + (isSpeaking ? talkValue * 0.008 : 0) + (gesture === 'namaste_bow' ? 0.16 : 0);
        if (current.root.userData.isRocketbox) {
          sp2.quaternion
            .copy(sp2Base)
            .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(presence.hipSwayRoll * 0.45, presence.spineCounterYaw * 0.65, breathe)));
        } else if (sp2.parent) {
          const spParentQ = new THREE.Quaternion();
          sp2.parent.getWorldQuaternion(spParentQ);
          const worldBreathe = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(breathe, presence.spineCounterYaw * 0.65, presence.hipSwayRoll * 0.45)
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
      if (isSpeaking && presence.convoArmRight.activeWeight > 0.03) {
        applySafeGlbArmPose('rightArm', presence.convoArmRight);
      } else {
        slerpArmToRest('rightArm');
      }
      if (isSpeaking && presence.convoArmLeft.activeWeight > 0.03) {
        applySafeGlbArmPose('leftArm', presence.convoArmLeft);
      } else {
        slerpArmToRest('leftArm');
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
      });
    }
  });

  return (
    <>
      <StageLightingRig lightingPreset={activeLightingId} />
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
      />
      {isProceduralOrb ? (
        isProceduralSovereign ? (
          <ProceduralSovereignMonolith isSpeaking={isSpeaking} audioAnalyser={audioAnalyser} />
        ) : isProceduralChronos ? (
          <ProceduralChronosTesseract isSpeaking={isSpeaking} audioAnalyser={audioAnalyser} />
        ) : (
          <ProceduralNeuralOrb isSpeaking={isSpeaking} audioAnalyser={audioAnalyser} />
        )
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
  const [loaded, setLoaded] = useState(false);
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
  const [localGesture, setLocalGesture] = useState(gesture || 'idle');
  const localGestureTimerRef = useRef(null);
  const [resetPoseNonce, setResetPoseNonce] = useState(0);
  const [resetViewNonce, setResetViewNonce] = useState(0);
  const [dragState, setDragState] = useState({ activeLimbLabel: null, hasManualPose: false });
  const [showExpressionsTray, setShowExpressionsTray] = useState(false);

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
  const activeGesture = onTriggerGesture ? gesture || 'idle' : localGesture;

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
  const isProceduralStage =
    avatarUrl === 'procedural://neural-orb' ||
    avatarUrl === 'procedural://quantum-chronos' ||
    avatarUrl === 'procedural://sovereign-monolith';

  const recoveryCountRef = useRef(0);
  const lostTimerRef = useRef(null);
  const webglCleanupRef = useRef(null);

  const cleanAvatarUrlForStage = String(avatarUrl || DEFAULT_VRM_URL).split('#')[0];

  useEffect(() => {
    setLoaded(false);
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
      onRetry={() => {
        if (lostTimerRef.current) {
          clearTimeout(lostTimerRef.current);
          lostTimerRef.current = null;
        }
        recoveryCountRef.current = 0;
        setContextLost(false);
        setLoadError(null);
        setCanvasKey((k) => k + 1);
        setReloadKey((k) => k + 1);
      }}
    />
  );

  const isEnterpriseAvatar =
    String(avatarUrl || '').includes('/avatars/enterprise/') ||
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
      <div className="relative flex-1 min-h-0 w-full overflow-hidden">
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
                dpr={[1, 1.75]}
                resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
                camera={{ position: [0, 1.32, 1.45], fov: 32 }}
                gl={{
                  antialias: true,
                  alpha: true,
                  powerPreference: 'low-power',
                  preserveDrawingBuffer: true,
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.02,
                  outputColorSpace: THREE.SRGBColorSpace,
                }}
                onCreated={({ gl }) => {
                  webglCleanupRef.current?.();
                  const canvas = gl.domElement;

                  const onContextLost = (e) => {
                    e.preventDefault();
                    setContextLost(true);
                    if (lostTimerRef.current) {
                      clearTimeout(lostTimerRef.current);
                      lostTimerRef.current = null;
                    }
                    lostTimerRef.current = setTimeout(() => {
                      lostTimerRef.current = null;
                      setLoadError('WebGL context paused — tap Retry');
                    }, 4500);
                  };

                  const onContextRestored = () => {
                    if (lostTimerRef.current) {
                      clearTimeout(lostTimerRef.current);
                      lostTimerRef.current = null;
                    }
                    recoveryCountRef.current = 0;
                    setContextLost(false);
                    setLoadError(null);
                    setReloadKey((k) => k + 1);
                  };

                  canvas.addEventListener('webglcontextlost', onContextLost, false);
                  canvas.addEventListener('webglcontextrestored', onContextRestored, false);
                  webglCleanupRef.current = () => {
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
                  onLoadStart={() => {
                    setLoaded(false);
                    setLoadPct(0);
                    setLoadError(null);
                  }}
                  onProgress={(pct) => setLoadPct(pct)}
                  onLoaded={() => {
                    recoveryCountRef.current = 0;
                    setLoadPct(100);
                    setLoaded(true);
                  }}
                  onError={(msg) => setLoadError(msg)}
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
            <div className="flex items-center justify-between gap-1 flex-wrap">
              <div className="flex items-center gap-1 flex-wrap">
                <div
                  role="group"
                  aria-label="Camera Shots"
                  className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-slate-900/90 border border-white/15"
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
                <button
                  type="button"
                  data-testid="maya-stage-lighting-btn"
                  onClick={handleCycleLighting}
                  title={`Cycle studio lighting (${activeLightingObj.label})`}
                  className="px-2 py-0.5 rounded-full bg-slate-900/90 hover:bg-white/15 border border-white/15 text-[9px] font-mono text-amber-200 cursor-pointer"
                >
                  ☀ {activeLightingObj.label}
                </button>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                <div
                  role="group"
                  aria-label="Quick Gestures"
                  className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-full bg-slate-900/90 border border-white/15"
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
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono transition cursor-pointer flex items-center gap-0.5 ${
                          activeG
                            ? 'bg-emerald-400 text-slate-950 font-bold shadow'
                            : 'text-slate-200 hover:bg-white/15'
                        }`}
                      >
                        <span>{g.icon}</span>
                      </button>
                    );
                  })}
                </div>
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
                  data-testid="maya-stage-reset-btn"
                  onClick={handleResetViewAndPose}
                  className={`px-2 py-0.5 rounded-full border text-[9px] font-mono font-bold cursor-pointer transition ${
                    dragState.hasManualPose
                      ? 'bg-amber-500/30 hover:bg-amber-500/45 border-amber-400/60 text-amber-100'
                      : 'bg-slate-900/90 hover:bg-white/15 border-white/15 text-slate-200'
                  }`}
                  title="Reset camera angle, pose, and manual limb drags"
                >
                  ↺ Reset
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
