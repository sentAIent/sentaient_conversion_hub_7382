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
  LIMB_DISPLAY_LABELS,
  applyFacialExpressionToGlbMesh,
  applyFacialExpressionToVrm,
  captureLimbRestPoses,
  normalizeExpressionId,
  pickLimbFromNdc,
  resolveAvatarLimbChains,
  restoreLimbRestPoses,
  solveLimbDragTarget,
} from '../../services/mayaAvatarControls';

const DEFAULT_VRM_URL = '/avatars/vrm1-sample.vrm';
const VRM_REST_UPPER_ARM_Z = 1.38;
const GLB_TARGET_ARM_DOWN_RAD = 1.43;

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
      faceY = THREE.MathUtils.clamp(hw.y + Math.min(0.06, totalH * 0.04), totalH * 0.62, totalH * 0.94);
    }
  }

  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(16));
  const fullDist = Math.max(isBust || isHalfBody ? 1.45 : 3.4, (totalH * 0.62) / tanHalfFov);
  const minDist = Math.max(0.45, totalD * 0.5 + 0.32);
  const portraitDist = isBust
    ? Math.max(minDist + 0.22, totalH * 1.35)
    : isHalfBody
    ? Math.max(minDist + 0.25, totalH * 1.15)
    : 0.88;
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
  isSpeaking,
  isListening,
  isThinking,
  emotion = 'happy',
  gesture = 'idle',
  resetPoseNonce = 0,
  onDragStateChange = null,
  audioAnalyser,
  onProgress,
  onLoaded,
  onError,
}) {
  const { gl, camera, size: viewportSize } = useThree();
  const controlsRef = useRef(null);
  const [loadedModel, setLoadedModel] = useState(null); // { root, vrm, glbMorphMeshes, glbHead, armSign, headY }
  const modelRef = useRef(null);
  const fftRef = useRef(null);
  const blinkStateRef = useRef({ nextAt: 2.2, until: 0 });
  const gestureTimeRef = useRef(0);
  const limbChainsRef = useRef({});
  const limbRestPosesRef = useRef({});
  const manualLimbPosesRef = useRef(new Map());
  const activeDragRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());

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
    manualLimbPosesRef.current.clear();
    onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });
  }, [resetPoseNonce, onDragStateChange]);

  // Right-click & drag arms and legs via pointer-captured 2-bone CCD IK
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
        hasManualPose: manualLimbPosesRef.current.size > 0,
      });
    };

    const onContextMenu = (e) => {
      e.preventDefault();
    };

    const onPointerDown = (e) => {
      if (e.button !== 2) return;
      const chains = limbChainsRef.current;
      if (!chains || Object.keys(chains).length === 0 || !camera) return;

      const ndc = getNdc(e.clientX, e.clientY);
      const hit = pickLimbFromNdc(chains, camera, ndc.x, ndc.y, 0.24);
      if (!hit) return;

      e.preventDefault();
      e.stopPropagation();

      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camDir, hit.anchorWorldPos);

      activeDragRef.current = {
        chainId: hit.chainId,
        part: hit.part,
        pointerId: e.pointerId,
        plane,
      };
      if (controlsRef.current) controlsRef.current.enabled = false;
      try {
        dom.setPointerCapture?.(e.pointerId);
      } catch {}
      dom.style.cursor = 'grabbing';
      onDragStateChange?.({
        activeLimbLabel: LIMB_DISPLAY_LABELS[hit.chainId],
        hasManualPose: manualLimbPosesRef.current.size > 0,
      });
    };

    const onPointerMove = (e) => {
      const drag = activeDragRef.current;
      if (!drag || !camera) return;
      const chain = limbChainsRef.current[drag.chainId];
      if (!chain) return;

      const ndc = getNdc(e.clientX, e.clientY);
      raycasterRef.current.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      const targetWorld = new THREE.Vector3();
      if (raycasterRef.current.ray.intersectPlane(drag.plane, targetWorld)) {
        if (solveLimbDragTarget(chain, targetWorld, drag.part, 5)) {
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

  // Keep OrbitControls & Camera synced deterministically on load or framing/resize
  useEffect(() => {
    if (isProceduralOrb) {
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
    camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
    camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    if (controlsRef.current) {
      controlsRef.current.target.set(pose.target[0], pose.target[1], pose.target[2]);
      controlsRef.current.update();
    }
  }, [loadedModel, framing, viewportSize.width, viewportSize.height, isProceduralOrb, camera]);

  useEffect(() => {
    let active = true;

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
        onError?.('Unable to load 3D avatar model.');
        return;
      }

      const url = candidates[idx];
      onProgress?.(5);

      loader.load(
        url,
        (gltf) => {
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
                    if (m && m.transparent) {
                      m.alphaTest = Math.max(m.alphaTest || 0, 0.35);
                      m.needsUpdate = true;
                    }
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
            manualLimbPosesRef.current.clear();
            onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });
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
          manualLimbPosesRef.current.clear();
          onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });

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
        },
        (xhr) => {
          if (!active) return;
          if (xhr?.total > 0) {
            onProgress?.(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
          }
        },
        () => {
          tryLoad(idx + 1);
        }
      );
    };

    tryLoad(0);

    return () => {
      active = false;
      if (modelRef.current?.root) {
        safeDisposeObject(modelRef.current.root, gl);
        modelRef.current = null;
      }
    };
  }, [cleanAvatarUrl, reloadKey, isProceduralOrb, gl]);

  // Apply executive & standard preset material styling without reloading the geometry
  useEffect(() => {
    const root = loadedModel?.root;
    if (!root || isProceduralOrb) return;
    const preset = getMayaAvatarPreset(avatarUrl);
    if (root.userData?.isRocketbox || cleanAvatarUrl.includes('/avatars/enterprise/')) {
      return;
    }
    const isBust = cleanAvatarUrl.includes('sculpt-bust');
    const isPlatinum = preset?.bustFinish === 'platinum' || String(avatarUrl || '').includes('#enterprise-platinum');

    root.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const meshName = (child.name || '').toLowerCase();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        if (!mat) return;
        if (isBust && mat.color) {
          mat.color.set(isPlatinum ? '#d8e1ec' : '#d6b25e');
          if ('metalness' in mat) mat.metalness = isPlatinum ? 0.78 : 0.62;
          if ('roughness' in mat) mat.roughness = isPlatinum ? 0.22 : 0.28;
          if (mat.emissive) mat.emissive.set(isPlatinum ? '#0f172a' : '#1e293b');
          return;
        }
        if (!mat.userData) mat.userData = {};
        if (mat.color && !mat.userData.__origColor) {
          mat.userData.__origColor = mat.color.clone();
        }
        const label = `${(mat.name || '').toLowerCase()} ${meshName}`;
        const isSkinOrFace =
          /\b(skin|face|mouth|lip|teeth|tongue|flesh|head)\b/.test(label) &&
          !label.includes('hair') &&
          !label.includes('outfit');
        const isHair = /(hair|kami|fur|bangs|ponytail|eyebrow|beard|mustache)/.test(label);
        const isEye = /(eye|iris|pupil)/.test(label) && !label.includes('brow') && !label.includes('lash');
        const isClothing =
          !isSkinOrFace &&
          !isHair &&
          !isEye &&
          /(wear|huku|cloth|outfit|top|jacket|shirt|suit|coat|pants|dress|skirt|shoe|boot|hoodie|sleeve|torso|vest|uniform|armor|body)/.test(label);

        const setTint = (hex) => {
          if (mat.color && typeof mat.color.set === 'function') mat.color.set(hex);
        };
        const restoreOrig = () => {
          if (mat.userData.__origColor && mat.color) mat.color.copy(mat.userData.__origColor);
        };

        if (isClothing) {
          if (preset?.defaultClothingColor) setTint(preset.defaultClothingColor);
          else restoreOrig();
        } else if (isHair) {
          if (preset?.defaultHairColor) setTint(preset.defaultHairColor);
          else restoreOrig();
        } else if (isEye) {
          if (preset?.defaultEyeColor) setTint(preset.defaultEyeColor);
          else restoreOrig();
        }
      });
    });
  }, [loadedModel, avatarUrl, cleanAvatarUrl, isProceduralOrb]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    // 1. Acoustic speech energy from real AnalyserNode (or smooth syllable fallback)
    let talkValue = 0;
    if (isSpeaking) {
      if (audioAnalyser) {
        if (!fftRef.current || fftRef.current.length !== audioAnalyser.frequencyBinCount) {
          fftRef.current = new Uint8Array(audioAnalyser.frequencyBinCount);
        }
        const bins = fftRef.current;
        audioAnalyser.getByteFrequencyData(bins);
        let sum = 0;
        const limit = Math.max(8, Math.floor(bins.length * 0.55));
        for (let i = 1; i < limit; i += 1) sum += bins[i];
        const avg = sum / (limit - 1);
        if (avg > 2.5) {
          talkValue = Math.min(avg / 52.0, 1.05);
        }
      }
      if (talkValue < 0.04) {
        const pulse = Math.sin(t * 14.0) * 0.4 + Math.cos(t * 7.0) * 0.25 + 0.36;
        talkValue = THREE.MathUtils.clamp(pulse, 0.12, 0.92);
      }
    }

    // 2. Natural blinking
    const bs = blinkStateRef.current;
    if (t >= bs.nextAt) {
      bs.until = t + 0.14;
      bs.nextAt = t + 2.5 + Math.random() * 2.5;
    }
    const blinkVal = t < bs.until ? 1.0 : 0.0;

    const current = modelRef.current;
    if (!current) return;

    // Smooth elevator: full-body center when zoomed out, face/eyes when zoomed in
    if (!isProceduralOrb && controlsRef.current && !activeDragRef.current) {
      const controls = controlsRef.current;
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

    // 3. Animate VRM Avatar
    if (current.vrm) {
      const currentVrm = current.vrm;
      const sign = current.armSign || 1;
      if (currentVrm.humanoid) {
        const chest = currentVrm.humanoid.getNormalizedBoneNode('chest');
        const spine = currentVrm.humanoid.getNormalizedBoneNode('spine');
        const head = currentVrm.humanoid.getNormalizedBoneNode('head');
        const leftUpperArm = currentVrm.humanoid.getNormalizedBoneNode('leftUpperArm');
        const rightUpperArm = currentVrm.humanoid.getNormalizedBoneNode('rightUpperArm');
        const leftLowerArm = currentVrm.humanoid.getNormalizedBoneNode('leftLowerArm');
        const rightLowerArm = currentVrm.humanoid.getNormalizedBoneNode('rightLowerArm');

        const talkGesture = isSpeaking ? Math.sin(t * 4.5) * 0.03 : 0;
        const pointerX = state.pointer.x * 0.2;
        const pointerY = state.pointer.y * 0.15;

        const isLeftArmDragged = manualLimbPosesRef.current.has('leftArm');
        const isRightArmDragged = manualLimbPosesRef.current.has('rightArm');
        const isWaving = gesture === 'wave' && performance.now() / 1000 - gestureTimeRef.current < 2.6;
        if (leftUpperArm && !isLeftArmDragged) {
          leftUpperArm.rotation.x = THREE.MathUtils.lerp(leftUpperArm.rotation.x, 0.03 + talkGesture, 0.1);
          leftUpperArm.rotation.z = THREE.MathUtils.lerp(
            leftUpperArm.rotation.z,
            sign * (VRM_REST_UPPER_ARM_Z + Math.sin(t * 1.5) * 0.01),
            0.1
          );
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
          } else {
            rightUpperArm.rotation.x = THREE.MathUtils.lerp(rightUpperArm.rotation.x, 0.03 - talkGesture, 0.1);
            rightUpperArm.rotation.z = THREE.MathUtils.lerp(
              rightUpperArm.rotation.z,
              -sign * (VRM_REST_UPPER_ARM_Z + Math.sin(t * 1.5) * 0.01),
              0.1
            );
            rightLowerArm.rotation.y = THREE.MathUtils.lerp(rightLowerArm.rotation.y, -sign * 0.06, 0.1);
            rightLowerArm.rotation.z = THREE.MathUtils.lerp(rightLowerArm.rotation.z, -sign * 0.04, 0.1);
          }
        }
        if (leftLowerArm && !isLeftArmDragged) {
          leftLowerArm.rotation.y = THREE.MathUtils.lerp(leftLowerArm.rotation.y, sign * 0.06, 0.1);
          leftLowerArm.rotation.z = THREE.MathUtils.lerp(
            leftLowerArm.rotation.z,
            sign * (0.04 + (isSpeaking ? Math.abs(Math.sin(t * 3.2)) * 0.04 : 0)),
            0.1
          );
        }
        if (chest) {
          chest.rotation.x = Math.sin(t * 1.5) * 0.012;
        }
        if (spine) {
          spine.rotation.x = Math.sin(t * 1.5) * 0.015;
        }
        if (head) {
          const targetHeadX =
            -pointerY +
            (isThinking ? -0.1 : 0) +
            (isSpeaking ? Math.sin(t * 5.0) * 0.025 : 0) +
            (gesture === 'nod' ? Math.sin(t * 6.0) * 0.08 : 0);
          const targetHeadY = pointerX + (isThinking ? 0.14 : Math.sin(t * 0.5) * 0.04);
          const targetHeadZ = isListening ? 0.06 : Math.sin(t * 0.7) * 0.015;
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
        isSpeaking,
        talkValue,
        blinkVal,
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
    if (current.glbHead) {
      const worldHeadBase =
        (current.root?.userData?.isRocketbox && current.root.userData.bip01HeadBaseQuat) ||
        (current.root?.userData?.isValidRig && current.root.userData.validHeadBaseQuat);
      if (worldHeadBase && current.glbHead.parent) {
        const pWorldQ = new THREE.Quaternion();
        current.glbHead.parent.getWorldQuaternion(pWorldQ);
        const worldHeadQ = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(
            -state.pointer.y * 0.09 + (isSpeaking ? Math.sin(t * 5.0) * talkValue * 0.024 : 0),
            state.pointer.x * 0.14 + Math.sin(t * 0.5) * 0.035,
            isSpeaking ? Math.cos(t * 3.8) * talkValue * 0.01 : 0,
            'YXZ'
          )
        );
        const localDelta = pWorldQ.clone().invert().multiply(worldHeadQ).multiply(pWorldQ);
        current.glbHead.quaternion.copy(worldHeadBase).premultiply(localDelta);
        const sp2 = current.root.userData.bip01Spine2 || current.root.userData.validSpine2;
        const sp2Base = current.root.userData.bip01Spine2BaseQuat || current.root.userData.validSpine2BaseQuat;
        if (sp2 && sp2Base) {
          const breathe = Math.sin(t * 1.45) * 0.012 + (isSpeaking ? talkValue * 0.008 : 0);
          if (current.root.userData.isRocketbox) {
            sp2.quaternion.copy(sp2Base).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, breathe)));
          } else if (sp2.parent) {
            const spParentQ = new THREE.Quaternion();
            sp2.parent.getWorldQuaternion(spParentQ);
            const worldBreathe = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), breathe);
            const localBreathe = spParentQ.clone().invert().multiply(worldBreathe).multiply(spParentQ);
            sp2.quaternion.copy(sp2Base).premultiply(localBreathe);
          }
        }
      } else {
        current.glbHead.rotation.y = THREE.MathUtils.lerp(
          current.glbHead.rotation.y,
          state.pointer.x * 0.18 + Math.sin(t * 0.5) * 0.04,
          0.08
        );
        current.glbHead.rotation.x = THREE.MathUtils.lerp(
          current.glbHead.rotation.x,
          -state.pointer.y * 0.12 + (isSpeaking ? Math.sin(t * 5.0) * 0.03 : 0),
          0.08
        );
      }
    }
    for (const mesh of current.glbMorphMeshes || []) {
      applyFacialExpressionToGlbMesh(mesh, emotion, {
        isSpeaking,
        talkValue,
        blinkVal,
        smileStrength: 0.28,
        time: t,
      });
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY }}
        minDistance={isProceduralOrb ? 0.55 : (loadedModel?.minDist ?? 0.45)}
        maxDistance={isProceduralOrb ? 3.2 : (loadedModel?.maxDist ?? 4.8)}
        minPolarAngle={isProceduralOrb ? 0.15 : Math.PI / 2.6}
        maxPolarAngle={isProceduralOrb ? Math.PI - 0.15 : Math.PI / 1.85}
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
        loadedModel?.root && <primitive object={loadedModel.root} />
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
          Retry 3D Avatar
        </button>
      )}
    </div>
  );
}

export default function MayaAvatarStage({
  avatarUrl = DEFAULT_VRM_URL,
  framing = 'face',
  theme = null,
  isSpeaking = false,
  isListening = false,
  isThinking = false,
  emotion = 'happy',
  onEmotionChange = null,
  showExpressionBar = true,
  gesture = 'idle',
  audioAnalyser = null,
  className = '',
}) {
  const [contextLost, setContextLost] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [canvasKey, setCanvasKey] = useState(0);
  const [localEmotion, setLocalEmotion] = useState(emotion || 'happy');
  const [resetPoseNonce, setResetPoseNonce] = useState(0);
  const [dragState, setDragState] = useState({ activeLimbLabel: null, hasManualPose: false });

  useEffect(() => {
    if (emotion) setLocalEmotion(emotion);
  }, [emotion]);

  const effectiveEmotion = onEmotionChange ? emotion : localEmotion;
  const activeExprId = normalizeExpressionId(effectiveEmotion);
  const handleSelectExpr = (exprId) => {
    const next = activeExprId === exprId && exprId !== 'neutral' ? 'neutral' : exprId;
    setLocalEmotion(next);
    onEmotionChange?.(next);
  };
  const isProceduralStage =
    avatarUrl === 'procedural://neural-orb' ||
    avatarUrl === 'procedural://quantum-chronos' ||
    avatarUrl === 'procedural://sovereign-monolith';

  const recoveryCountRef = useRef(0);
  const lostTimerRef = useRef(null);
  const webglCleanupRef = useRef(null);

  useEffect(() => {
    setLoaded(false);
    setLoadPct(0);
    setLoadError(null);
  }, [avatarUrl, reloadKey, canvasKey]);

  useEffect(() => {
    return () => {
      if (lostTimerRef.current) {
        clearTimeout(lostTimerRef.current);
        lostTimerRef.current = null;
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
      errorMsg={loadError || (contextLost ? 'Restoring 3D Maya…' : null)}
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
  const stageBgStyle = isEnterpriseAvatar
    ? { background: 'linear-gradient(to bottom, #0f172a, #020617)' }
    : theme
    ? { background: `linear-gradient(to bottom, ${theme.stageTop || theme.surface}, ${theme.surface})` }
    : undefined;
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
      style={stageBgStyle}
      className={`relative overflow-hidden bg-gradient-to-b from-[#0d1736] via-[#091128] to-[#050814] ${className}`}
    >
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
            {loadPct > 0 ? `Loading 3D Maya… ${loadPct}%` : 'Initializing 3D Maya…'}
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
              dpr={1}
              resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
              camera={{ position: [0, 1.32, 1.45], fov: 32 }}
              gl={{ antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: false }}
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
              <ambientLight intensity={isEnterpriseAvatar ? 1.35 : 1.0} />
              <directionalLight
                position={[1.4, 2.2, 2.5]}
                intensity={isEnterpriseAvatar ? 1.8 : 1.35}
                color={isEnterpriseAvatar ? '#fff7ed' : '#fff9f2'}
              />
              <directionalLight
                position={[-1.6, 1.3, 0.8]}
                intensity={isEnterpriseAvatar ? 1.0 : 0.85}
                color={isEnterpriseAvatar ? '#cbd5e1' : '#60a5fa'}
              />
              <pointLight
                position={[0, 1.5, 1.6]}
                intensity={isEnterpriseAvatar ? 0.65 : 0.55}
                color={isEnterpriseAvatar ? '#fef3c7' : '#c4b5fd'}
              />

              <AvatarStageScene
                avatarUrl={avatarUrl}
                reloadKey={reloadKey}
                framing={framing}
                isSpeaking={isSpeaking}
                isListening={isListening}
                isThinking={isThinking}
                emotion={effectiveEmotion}
                gesture={gesture}
                resetPoseNonce={resetPoseNonce}
                onDragStateChange={setDragState}
                audioAnalyser={audioAnalyser}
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

      {/* Interactive Facial Expression Emoji Strip & Right-Click Limb Drag Controls */}
      {loaded && !contextLost && !loadError && !isProceduralStage && showExpressionBar && (
        <div className="pointer-events-none absolute top-1.5 left-1.5 right-1.5 z-20 flex flex-col items-start gap-1">
          <div
            role="group"
            aria-label="Avatar Facial Expressions"
            className="pointer-events-auto flex items-center flex-wrap gap-0.5 px-1.5 py-1 rounded-xl bg-black/70 border border-white/15 backdrop-blur-md shadow-lg max-w-full"
          >
            {AVATAR_FACIAL_EXPRESSIONS.map((expr) => {
              const isAct = activeExprId === expr.id;
              return (
                <button
                  key={expr.id}
                  type="button"
                  onClick={() => handleSelectExpr(expr.id)}
                  aria-label={`${expr.label} expression`}
                  aria-pressed={isAct}
                  title={`${expr.label} expression`}
                  className={`w-6 h-6 rounded-lg text-[13px] leading-none flex items-center justify-center transition cursor-pointer ${
                    isAct
                      ? 'bg-cyan-400 text-slate-950 ring-1 ring-white shadow-sm scale-110'
                      : 'hover:bg-white/15 opacity-90 hover:opacity-100 hover:scale-110'
                  }`}
                >
                  {expr.emoji}
                </button>
              );
            })}
          </div>

          <div className="pointer-events-auto flex items-center gap-1 flex-wrap">
            <span
              className={`px-2 py-0.5 rounded-full text-[9px] font-mono border backdrop-blur-md select-none ${
                dragState.activeLimbLabel
                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200 font-bold'
                  : 'bg-black/60 border-white/15 text-slate-300'
              }`}
              title="Hold right-click on any arm or leg and drag to pose the avatar"
            >
              {dragState.activeLimbLabel ? `Dragging ${dragState.activeLimbLabel}` : 'Right-click drag limbs'}
            </span>
            {dragState.hasManualPose && (
              <button
                type="button"
                onClick={() => setResetPoseNonce((n) => n + 1)}
                className="px-2 py-0.5 rounded-full bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-amber-200 text-[9px] font-mono font-bold backdrop-blur-md cursor-pointer"
                title="Reset dragged limbs back to natural posture"
              >
                ↺ Reset Pose
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
