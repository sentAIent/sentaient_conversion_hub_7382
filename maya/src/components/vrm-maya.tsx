"use client";

import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { VRM, VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";
import * as THREE from "three";
import { Loader2, Info, Sparkles, RefreshCw } from "lucide-react";
import { getCustomVrmFromDB } from "@/lib/vrm-storage";
import {
  buildProceduralCharacter,
  disposeProceduralCharacter,
  isProceduralAvatarUrl,
  updateProceduralCharacterFrame,
  type ProceduralCharacterRefs,
} from "@/lib/procedural-characters";
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from "@/lib/avatar-presets";
import { getAnimatedQuaternionBoneNames } from "@/lib/glb-animation-utils";
import {
  relaxGlbArmsToSides,
  findNormalizedBone,
  isRocketboxRig,
  applyRocketboxNaturalPosture,
  isValidAvatarRig,
  applyValidNaturalPosture,
  VRM_REST_UPPER_ARM_Z,
  GLB_TARGET_ARM_DOWN_RAD,
} from "@/lib/avatar-pose-utils";
import type { AvatarBodyPose, MayaMood } from "@/lib/types";
import {
  applyFacialExpressionToGlbMesh,
  applyFacialExpressionToVrm,
} from "@/lib/avatar-expressions";
import {
  createAcousticLipSyncState,
  createSilentVisemeWeights,
  evaluateLipSyncFrame,
  sharedLipSyncController,
  type VisemeWeights,
} from "@/lib/avatar-lipsync";
import {
  HEAD_DISPLAY_LABEL,
  LIMB_DISPLAY_LABELS,
  applyAnatomicalArmPose,
  applyAnatomicalHeadPose,
  applyAnatomicalLegPose,
  captureLimbRestPoses,
  pickLimbFromNdc,
  resolveAvatarHeadRig,
  resolveAvatarLimbChains,
  restoreHeadRestPose,
  restoreLimbRestPoses,
  solveHeadDragPose,
  solveLimbDragTarget,
  type AvatarDragTargetId,
  type LimbChainId,
  type LimbRestPoseMap,
  type ResolvedHeadRig,
  type ResolvedLimbChain,
} from "@/lib/avatar-limb-drag";
import {
  applyAvatarAppearanceMaterials,
  applyAvatarBodyAndFaceCustomization,
  captureAvatarRigRestState,
  mergeAvatarCustomization,
  type AvatarCustomizationProfile,
} from "@/lib/avatar-customization";
import {
  applyAvatarWardrobe3D,
  disposeWardrobeAttachments,
} from "@/lib/avatar-wardrobe-3d";
import {
  AVATAR_CAMERA_SHOTS,
  AVATAR_STAGE_LIGHTING_PRESETS,
  AvatarPresenceEngine,
  normalizeCameraShotId,
  normalizeLightingPresetId,
  type AvatarCameraShotId,
  type AvatarLightingPresetId,
} from "@/lib/avatar-presence";
import {
  applyPhysicalPortraitMaterialPass,
  createContactShadowTexture,
  createStudioEnvironmentTexture,
} from "@/lib/avatar-lighting";
import EmotionBadge from "./emotion-badge";
import WebGLErrorBoundary from "./webgl-error-boundary";
import { createXRStore, XR } from "@react-three/xr";

const store = createXRStore({ emulate: false });

// Suppress internal @react-three/fiber deprecation warning for THREE.Clock until upstream migrates to THREE.Timer
if (typeof window !== "undefined") {
  const origWarn = console.warn;
  console.warn = (...args: any[]) => {
    if (typeof args[0] === "string" && args[0].includes("THREE.Clock: This module has been deprecated")) {
      return;
    }
    origWarn.apply(console, args);
  };
}

let globalContextLost = false;

function safeDisposeObject(obj: THREE.Object3D | null, gl?: THREE.WebGLRenderer | null) {
  if (!obj) return;
  try {
    const rawCtx = gl?.getContext();
    if (globalContextLost || !rawCtx || rawCtx.isContextLost?.()) {
      return;
    }
  } catch {
    return;
  }

  try {
    if ((obj as any).userData?.vrm) {
      try {
        VRMUtils.deepDispose(obj);
        return;
      } catch {}
    }
    obj.traverse((child: any) => {
      try {
        if (child.geometry && typeof child.geometry.dispose === 'function') {
          child.geometry.dispose();
        }
      } catch {}
      try {
        if (child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m: any) => {
            if (m) {
              for (const val of Object.values(m)) {
                if (val && (val as any).isTexture && typeof (val as any).dispose === 'function') {
                  try { (val as any).dispose(); } catch {}
                }
              }
              if (typeof m.dispose === 'function') {
                try { m.dispose(); } catch {}
              }
            }
          });
        }
      } catch {}
    });
  } catch {
    // Suppress WebGL context loss disposal errors
  }
}

export type AvatarGesture =
  | 'idle'
  | 'wave'
  | 'thinking'
  | 'nod'
  | 'hands_on_hips'
  | 'adjust_glasses'
  | 'namaste_bow'
  | null;

function StageLightingRig({
  lightingPreset = 'studio',
  fallbackRimColor,
}: {
  lightingPreset?: AvatarLightingPresetId;
  fallbackRimColor?: string;
}) {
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
      <directionalLight
        position={[-0.6, 2.2, -2.3]}
        intensity={preset.rimIntensity}
        color={presetId === 'studio' && fallbackRimColor ? fallbackRimColor : preset.rimColor}
      />
    </>
  );
}

function GroundedStageFloor({
  y = -0.82,
  accentColor = '#38bdf8',
  isSpeaking = false,
  visible = true,
}: {
  y?: number;
  accentColor?: string;
  isSpeaking?: boolean;
  visible?: boolean;
}) {
  const ringRef = useRef<THREE.Mesh | null>(null);
  const [shadowTex, setShadowTex] = useState<THREE.CanvasTexture | null>(null);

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
    const pulse = isSpeaking ? 1 + Math.sin(t * 6.5) * 0.045 : 1 + Math.sin(t * 1.4) * 0.015;
    ringRef.current.scale.set(pulse, pulse, 1);
    const mat = ringRef.current.material as THREE.MeshBasicMaterial | undefined;
    if (mat) {
      mat.opacity = isSpeaking ? 0.42 : 0.16;
    }
  });

  if (!visible) return null;

  return (
    <group position={[0, y, 0]}>
      {shadowTex && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={-2}>
          <planeGeometry args={[1.25, 1.25]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.85} />
        </mesh>
      )}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} renderOrder={-1}>
        <ringGeometry args={[0.42, 0.455, 48]} />
        <meshBasicMaterial color={accentColor} transparent depthWrite={false} opacity={0.16} />
      </mesh>
    </group>
  );
}

type VrmMayaProps = {
  mayaUrl: string; // File path or identifier (e.g., "/avatars/companion.vrm")
  isSpeaking: boolean;
  audioAnalyser?: AnalyserNode | null;
  lipSyncEnabled?: boolean;
  lipSyncIntensity?: 'subtle' | 'balanced' | 'expressive';
  smileStrength?: number;
  blinkFrequency?: number;
  emotion?: MayaMood;
  backdropId?: 'boardroom' | 'hologram' | 'zen' | 'cyberpunk' | 'library';
  conversationTurnCount?: number;
  accessories?: string[];
  clothingColor?: string;
  hairColor?: string;
  eyeColor?: string;
  chronosLineColor?: string;
  chronosCoreColor?: string;
  bodyPose?: AvatarBodyPose;
  roomPropMode?: 'none' | 'study-desk' | 'cafe' | 'ielts-examiner';
  whiteboardText?: string;
  peerAvatarUrl?: string;
  peerIsSpeaking?: boolean;
  peerName?: string;
  peerSubtitle?: string;
  facialHairStyle?: string;
  facialHairColor?: string;
  avatarCustomization?: Partial<AvatarCustomizationProfile>;
  lowPowerMode?: boolean;
  userTier?: import('@/lib/types').MayaUserTier;
  showWatermarkForTiers?: import('@/lib/types').MayaUserTier[];
  compact?: boolean;
  activeGesture?: AvatarGesture;
  lightingPreset?: AvatarLightingPresetId;
  cameraShot?: AvatarCameraShotId;
  resetPoseNonce?: number;
  resetViewNonce?: number;
  hideBuiltInOverlays?: boolean;
  enterARRef?: React.MutableRefObject<(() => void) | null>;
  onDragStateChange?: (dragState: { activeLimbLabel: string | null; hasManualPose: boolean }) => void;
  onSelectAvatar?: (mayaUrl: string, backdropId?: 'boardroom' | 'hologram' | 'zen' | 'cyberpunk' | 'library') => void;
  onOpenSettings?: () => void;
};

// Scene component to load and animate VRM, GLB (Realistic Humans / Robots / Cyber / Sculptures), and Procedural AI Orbs
const VRMScene = ({
  mayaUrl,
  isSpeaking,
  audioAnalyser,
  lipSyncEnabled = true,
  lipSyncIntensity = 'balanced',
  smileStrength = 0.3,
  blinkFrequency = 3.0,
  emotion = 'neutral',
  accessories,
  clothingColor,
  hairColor,
  eyeColor,
  chronosLineColor,
  chronosCoreColor,
  bodyPose,
  roomPropMode = 'none',
  whiteboardText,
  peerAvatarUrl,
  peerIsSpeaking = false,
  peerName,
  peerSubtitle,
  facialHairStyle,
  facialHairColor,
  avatarCustomization,
  lowPowerMode,
  activeGesture = 'idle',
  lightingPreset = 'studio',
  cameraShot = 'portrait',
  resetPoseNonce = 0,
  resetViewNonce = 0,
  onDragStateChange,
  onLoaded,
  onError,
  onFrameFaceTarget,
  onFrameFeetY,
  cameraAnimCancelRef,
}: VrmMayaProps & {
  onLoaded: () => void;
  onError: (err: string) => void;
  onFrameFaceTarget?: (faceY: number) => void;
  onFrameFeetY?: (feetY: number) => void;
  cameraAnimCancelRef?: React.MutableRefObject<(() => void) | null>;
}) => {
  const { scene, gl, camera, controls } = useThree() as any;
  const [vrm, setVrm] = useState<VRM | null>(null);
  const vrmRef = useRef<VRM | null>(null);
  const [glbScene, setGlbScene] = useState<THREE.Group | null>(null);
  const glbSceneRef = useRef<THREE.Group | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const glbActionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const glbHeadBoneRef = useRef<THREE.Object3D | null>(null);
  const glbNeckBoneRef = useRef<THREE.Object3D | null>(null);
  const glbHeadBaseQuatRef = useRef<THREE.Quaternion | null>(null);
  const glbHeadBaseEulerRef = useRef<THREE.Euler | null>(null);
  const glbLastHeadOffsetQuatRef = useRef<THREE.Quaternion | null>(null);
  const glbArmBaseQuatsRef = useRef<Record<string, THREE.Quaternion>>({});
  const glbLastArmOffsetQuatsRef = useRef<Record<string, THREE.Quaternion>>({});
  const glbAnimatedQuatBonesRef = useRef<Set<string>>(new Set());
  const glbGestureAppliedRef = useRef(false);
  const glbLegPoseAppliedRef = useRef(false);
  const glbArmPoseAppliedRef = useRef(false);
  const glbSitOffsetYRef = useRef(0);
  const vrmRestHipsPosYRef = useRef<number | null>(null);
  const glbMorphMeshesRef = useRef<THREE.Mesh[]>([]);
  const limbChainsRef = useRef<Partial<Record<LimbChainId, ResolvedLimbChain>>>({});
  const limbRestPosesRef = useRef<LimbRestPoseMap>({});
  const manualLimbPosesRef = useRef<Map<LimbChainId, { upper: THREE.Quaternion; lower: THREE.Quaternion }>>(new Map());
  const headRigRef = useRef<ResolvedHeadRig | null>(null);
  const manualHeadPoseRef = useRef<{ yawRad: number; pitchRad: number; rollRad: number } | null>(null);
  const activeDragRef = useRef<{
    chainId: AvatarDragTargetId;
    part: 'upper' | 'lower' | 'head';
    pointerId: number;
    plane: THREE.Plane;
    startNdcX?: number;
    startNdcY?: number;
    startYawRad?: number;
    startPitchRad?: number;
  } | null>(null);
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const acousticStateRef = useRef(createAcousticLipSyncState());
  const prevLipSyncRef = useRef<VisemeWeights | null>(null);
  const orbGroupRef = useRef<THREE.Group | null>(null);
  const orbInnerRef = useRef<THREE.Mesh | null>(null);
  const orbShellRef = useRef<THREE.Mesh | null>(null);
  const orbRing1Ref = useRef<THREE.Mesh | null>(null);
  const orbRing2Ref = useRef<THREE.Mesh | null>(null);
  const orbRing3Ref = useRef<THREE.Mesh | null>(null);
  const smoothedPointerRef = useRef({ x: 0, y: 0 });
  const pointerNdcRef = useRef({ x: 0, y: 0 });
  const presenceRef = useRef<AvatarPresenceEngine>(new AvatarPresenceEngine());
  const cameraAnimRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const lastClockTimeRef = useRef(0);
  const hasFramedRef = useRef(false);
  const isBustModelRef = useRef(false);
  const armSignRef = useRef<number>(1);
  const gestureWeightRef = useRef<number>(0);
  const fullViewDistRef = useRef<number>(2.5);
  const faceTargetYRef = useRef<number>(0);
  const activeLightingId = normalizeLightingPresetId(lightingPreset);
  const activeLightingObj = AVATAR_STAGE_LIGHTING_PRESETS[activeLightingId];
  const activeShotId = normalizeCameraShotId(cameraShot);
  const [reloadKey, setReloadKey] = useState(0);

  const safeSmileStrength = smileStrength ?? 0.3;
  const safeBlinkFrequency = Math.max(0.5, blinkFrequency ?? 3.0);
  
  // Blink state
  const blinkTimerRef = useRef(0);
  const nextBlinkRef = useRef(2 + Math.random() * 3);
  const isBlinkingRef = useRef(false);
  const blinkDurationRef = useRef(0.15);
  const blinkProgressRef = useRef(0);
  
  // WebRTC Lip-sync state
  const webrtcRmsRef = useRef(0);

  useEffect(() => {
    const handleAvatarChanged = () => setReloadKey(prev => prev + 1);
    const handleWebrtcLipsync = (e: any) => { webrtcRmsRef.current = e.detail; };
    
    window.addEventListener('avatar-changed', handleAvatarChanged);
    window.addEventListener('webrtc-lipsync', handleWebrtcLipsync);
    
    return () => {
      window.removeEventListener('avatar-changed', handleAvatarChanged);
      window.removeEventListener('webrtc-lipsync', handleWebrtcLipsync);
    };
  }, []);

  const rawUrl = mayaUrl ? mayaUrl.split("#")[0] : "/avatars/vrm1-sample.vrm";
  const baseVrmUrl = rawUrl.includes("realistic-michelle.glb") ? "/avatars/vrm1-sample.vrm" : rawUrl;
  const isProcedural = isProceduralAvatarUrl(baseVrmUrl);
  const isProceduralOrb = isProcedural;
  const isProceduralChronos = baseVrmUrl === "procedural://quantum-chronos";
  const isProceduralSovereign = baseVrmUrl === "procedural://sovereign-monolith";

  // Reset right-click dragged limbs & head back to natural resting pose when requested
  useEffect(() => {
    if (!resetPoseNonce) return;
    restoreLimbRestPoses(limbChainsRef.current, limbRestPosesRef.current);
    restoreHeadRestPose(headRigRef.current);
    manualLimbPosesRef.current.clear();
    manualHeadPoseRef.current = null;
    onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });
  }, [resetPoseNonce, onDragStateChange]);

  // Pointer hover gaze + left-click tap warm avatar acknowledgment + camera anim cancel wiring
  useEffect(() => {
    if (cameraAnimCancelRef) {
      cameraAnimCancelRef.current = () => {
        cameraAnimRef.current = null;
      };
    }
    const dom = gl?.domElement as HTMLCanvasElement | undefined;
    if (!dom || isProcedural) return undefined;
    let tapStart: { x: number; y: number } | null = null;

    const onMove = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      pointerNdcRef.current = {
        x: THREE.MathUtils.clamp(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1),
        y: THREE.MathUtils.clamp(-(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1), -1, 1),
      };
    };
    const onLeave = () => {
      pointerNdcRef.current = { x: 0, y: 0 };
    };
    const onTapDown = (e: PointerEvent) => {
      if (e.button !== 0 || activeDragRef.current) {
        tapStart = null;
        return;
      }
      tapStart = { x: e.clientX, y: e.clientY };
    };
    const onTapUp = (e: PointerEvent) => {
      if (e.button !== 0 || !tapStart || activeDragRef.current) {
        tapStart = null;
        return;
      }
      const dist = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
      tapStart = null;
      if (dist < 6) {
        presenceRef.current.triggerAcknowledge(lastClockTimeRef.current, 1.45);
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
  }, [gl, isProcedural, cameraAnimCancelRef]);

  // Smooth camera preset framing on shot change or Reset click
  useEffect(() => {
    if (isProcedural || !hasFramedRef.current) return;
    const faceY = faceTargetYRef.current;
    const fullDist = fullViewDistRef.current;
    const isBust = isBustModelRef.current;
    const shotCfg = AVATAR_CAMERA_SHOTS[activeShotId];
    let dist = fullDist;
    let targetY = faceY;
    let posY = faceY * 0.45;
    const isSitting = bodyPose?.stance === 'sit';
    const sitDeltaY = isSitting && !isBust ? -0.28 : 0;
    if (activeShotId === 'face') {
      dist = isBust ? Math.max(0.75, fullDist * 0.58) : Math.max(isSitting ? fullDist * 0.56 : 0.86, fullDist * 0.42);
      targetY = faceY + sitDeltaY;
      posY = targetY;
    } else if (activeShotId === 'portrait') {
      dist = isBust ? Math.max(0.95, fullDist * 0.72) : Math.max(isSitting ? fullDist * 0.68 : 1.16, fullDist * 0.58);
      targetY = (isBust ? faceY : faceY * 0.85) + sitDeltaY;
      posY = targetY;
    } else if (activeShotId === 'three_quarter') {
      dist = isBust ? Math.max(1.08, fullDist * 0.82) : Math.max(1.38, fullDist * 0.72);
      targetY = (isBust ? faceY : faceY * 0.65) + sitDeltaY;
      posY = targetY + 0.04;
    } else {
      dist = isSitting && !isBust ? Math.min(5.5, fullDist * 1.16) : fullDist;
      targetY = isSitting && !isBust ? Math.max(-0.22, faceY * 0.2 + sitDeltaY) : faceY * 0.55;
      posY = isSitting && !isBust ? targetY + 0.06 : faceY * 0.45;
    }
    const yaw = shotCfg.yawOffsetRad || 0;
    const nextPos = new THREE.Vector3(Math.sin(yaw) * dist, posY, Math.cos(yaw) * dist);
    const nextTarget = new THREE.Vector3(0, targetY, 0);
    cameraAnimRef.current = { pos: nextPos, target: nextTarget };
    onFrameFaceTarget?.(targetY);
  }, [activeShotId, resetViewNonce, isProcedural, onFrameFaceTarget, bodyPose?.stance]);

  // Right-click & drag head, arms, and legs via pointer-captured physical IK
  useEffect(() => {
    const dom = gl?.domElement as HTMLCanvasElement | undefined;
    if (!dom || isProcedural) return;

    const getNdc = (clientX: number, clientY: number) => {
      const rect = dom.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        y: -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
      };
    };

    const hasAnyManualPose = () =>
      manualLimbPosesRef.current.size > 0 || manualHeadPoseRef.current !== null;

    const getTargetLabel = (id: AvatarDragTargetId) =>
      id === 'head' ? HEAD_DISPLAY_LABEL : LIMB_DISPLAY_LABELS[id];

    const endDrag = () => {
      const drag = activeDragRef.current;
      if (!drag) return;
      try {
        if (dom.hasPointerCapture?.(drag.pointerId)) {
          dom.releasePointerCapture(drag.pointerId);
        }
      } catch {}
      activeDragRef.current = null;
      if (controls) controls.enabled = true;
      dom.style.cursor = '';
      onDragStateChange?.({
        activeLimbLabel: null,
        hasManualPose: hasAnyManualPose(),
      });
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onPointerDown = (e: PointerEvent) => {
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
      if (controls) controls.enabled = false;
      try {
        dom.setPointerCapture?.(e.pointerId);
      } catch {}
      dom.style.cursor = 'grabbing';
      onDragStateChange?.({
        activeLimbLabel: getTargetLabel(hit.chainId),
        hasManualPose: hasAnyManualPose(),
      });
    };

    const onPointerMove = (e: PointerEvent) => {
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
          root: glbSceneRef.current || vrmRef.current?.scene || null,
          chains: limbChainsRef.current,
          headRig: headRigRef.current,
          vrm: vrmRef.current,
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
  }, [gl, camera, controls, isProcedural, onDragStateChange]);

  useEffect(() => {
    let active = true;

    // Clean up previous models before loading new one
    if (vrmRef.current) {
      scene.remove(vrmRef.current.scene);
      safeDisposeObject(vrmRef.current.scene, gl);
      vrmRef.current = null;
      setVrm(null);
    }
    if (glbSceneRef.current) {
      scene.remove(glbSceneRef.current);
      safeDisposeObject(glbSceneRef.current, gl);
      glbSceneRef.current = null;
      setGlbScene(null);
    }
    if (mixerRef.current) {
      mixerRef.current.stopAllAction();
      mixerRef.current = null;
    }
    glbActionsRef.current = {};
    glbHeadBoneRef.current = null;
    glbNeckBoneRef.current = null;
    glbHeadBaseQuatRef.current = null;
    glbLastHeadOffsetQuatRef.current = null;
    glbArmBaseQuatsRef.current = {};
    glbLastArmOffsetQuatsRef.current = {};
    glbAnimatedQuatBonesRef.current = new Set();
    glbGestureAppliedRef.current = false;
    glbArmPoseAppliedRef.current = false;
    glbLegPoseAppliedRef.current = false;
    glbSitOffsetYRef.current = 0;
    vrmRestHipsPosYRef.current = null;
    glbMorphMeshesRef.current = [];

    if (isProcedural) {
      if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
        camera.position.set(0, 0.02, 1.2);
        camera.lookAt(0, 0, 0);
      }
      onLoaded();
      return () => {
        active = false;
      };
    }

    function frameObjectInFullView(obj: THREE.Object3D, padding = 1.26) {
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      if (box.isEmpty()) return;
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      // Center full avatar cleanly in the viewport so head-to-toe is visible
      obj.position.x -= center.x;
      obj.position.y -= center.y;
      obj.position.z -= center.z;
      obj.updateMatrixWorld(true);

      const persp = camera as THREE.PerspectiveCamera;
      if (persp.isPerspectiveCamera) {
        // Determine the avatar's face/head Y height (after centering at 0) so OrbitControls zooms straight to the face
        let faceY = baseVrmUrl.includes("sculpt-bust") ? 0.02 : size.y * 0.36;
        const vrmHead = vrmRef.current?.humanoid?.getNormalizedBoneNode("head");
        const activeHead = vrmHead || glbHeadBoneRef.current;
        if (activeHead && !baseVrmUrl.includes("sculpt-bust")) {
          const hw = new THREE.Vector3();
          activeHead.getWorldPosition(hw);
          faceY = THREE.MathUtils.clamp(hw.y + 0.04, 0, size.y * 0.45);
        }
        faceTargetYRef.current = faceY;

        const halfFovRad = THREE.MathUtils.degToRad((persp.fov || 36) / 2);
        const spanFromFaceToFeet = Math.max(size.y * 0.5 + faceY, size.y * 0.65);
        const heightDist = (spanFromFaceToFeet * 1.12) / Math.tan(halfFovRad);
        const widthDist = (Math.max(size.x, 0.3) / 2) * padding / (Math.tan(halfFovRad) * (persp.aspect || 1));
        const dist = Math.max(1.35, Math.min(4.8, Math.max(heightDist, widthDist)));
        fullViewDistRef.current = dist;
        isBustModelRef.current = baseVrmUrl.includes("sculpt-bust");
        hasFramedRef.current = true;
        cameraAnimRef.current = null;

        const alignedBox = new THREE.Box3().setFromObject(obj);
        if (!alignedBox.isEmpty()) {
          onFrameFeetY?.(alignedBox.min.y);
        }

        const isBust = isBustModelRef.current;
        const shotCfg = AVATAR_CAMERA_SHOTS[activeShotId];
        let initDist = dist;
        let initTargetY = isBust ? faceY : faceY * 0.55;
        let initPosY = faceY * 0.45;
        if (activeShotId === 'face') {
          initDist = isBust ? Math.max(0.75, dist * 0.58) : Math.max(0.86, dist * 0.42);
          initTargetY = faceY;
          initPosY = faceY;
        } else if (activeShotId === 'portrait') {
          initDist = isBust ? Math.max(0.95, dist * 0.72) : Math.max(1.16, dist * 0.58);
          initTargetY = isBust ? faceY : faceY * 0.85;
          initPosY = initTargetY;
        } else if (activeShotId === 'three_quarter') {
          initDist = isBust ? Math.max(1.08, dist * 0.82) : Math.max(1.38, dist * 0.72);
          initTargetY = isBust ? faceY : faceY * 0.65;
          initPosY = initTargetY + 0.04;
        }
        const yaw = shotCfg.yawOffsetRad || 0;
        persp.position.set(Math.sin(yaw) * initDist, initPosY, Math.cos(yaw) * initDist);
        persp.lookAt(0, initTargetY, 0);
        onFrameFaceTarget?.(initTargetY);
        if (controls && typeof controls.update === 'function') {
          controls.target?.set(0, initTargetY, 0);
          controls.update();
        }
      }
    }

    async function loadModel() {
      let targetUrl = baseVrmUrl;
      if (baseVrmUrl?.startsWith("blob:")) {
        const freshBlobUrl = await getCustomVrmFromDB();
        targetUrl = freshBlobUrl || "/avatars/vrm1-sample.vrm";
      } else if (!targetUrl || (!targetUrl.startsWith("/") && !targetUrl.startsWith("http"))) {
        targetUrl = "/avatars/vrm1-sample.vrm";
      }

      function expandAvatarUrlCandidates(url: string): string[] {
        if (!url) return [];
        if (
          url.startsWith("blob:") ||
          url.startsWith("data:") ||
          url.startsWith("http://") ||
          url.startsWith("https://") ||
          url.startsWith("procedural://")
        ) {
          return [url];
        }

        const rawClean = url.startsWith("/") ? url : `/${url}`;
        const clean =
          !rawClean.includes("?") &&
          (rawClean.endsWith("/business-female-01.glb") || rawClean.endsWith("/business-female-02.glb"))
            ? `${rawClean}?v=valid2026`
            : rawClean;
        const withMaya = clean.startsWith("/maya/") ? clean : `/maya${clean}`;
        const withoutMaya = clean.replace(/^\/maya\//, "/");
        const relative = withoutMaya.replace(/^\//, "");

        const isUnderMaya =
          (typeof window !== "undefined" &&
            (window.location.pathname.startsWith("/maya") ||
              window.location.pathname.includes("/maya/"))) ||
          process.env.NEXT_PUBLIC_BASE_PATH === "/maya";

        const ordered = isUnderMaya
          ? [withMaya, withoutMaya, relative]
          : [withoutMaya, withMaya, relative];

        return ordered.filter((u, i, self) => u && self.indexOf(u) === i);
      }

      const targetCandidates = expandAvatarUrlCandidates(targetUrl);
      const fallbackAvatars = [
        "/avatars/vrm1-sample.vrm",
        "/avatars/avatar-sample-a.vrm",
        "/avatars/robot-expressive.glb",
        "/avatars/alicia-solid.vrm",
        "/avatars/companion.vrm",
      ];
      const fallbackCandidates = fallbackAvatars
        .filter((fb) => fb !== targetUrl.split("?")[0] && fb !== targetUrl)
        .flatMap((fb) => expandAvatarUrlCandidates(fb));

      const urlsToTry = [...targetCandidates, ...fallbackCandidates].filter(
        (u, index, self) => u && self.indexOf(u) === index
      );

      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      loader.register((parser) => new VRMLoaderPlugin(parser));

      function tryNextUrl(urlIndex: number) {
        if (!active) return;
        if (urlIndex >= urlsToTry.length) {
          console.error("All avatar model URLs failed to load.");
          onError(
            `Could not find companion avatar. Please select an avatar style in the picker or Settings.`
          );
          return;
        }

        const currentUrl = urlsToTry[urlIndex];
        console.log(`[Avatar Loader] Loading 3D model from (attempt ${urlIndex + 1}/${urlsToTry.length}):`, currentUrl);

        loader.load(
          currentUrl,
          (gltf) => {
            if (!active) {
              const vrmInstance = gltf.userData.vrm as VRM;
              if (vrmInstance) {
                safeDisposeObject(vrmInstance.scene, gl);
              } else {
                safeDisposeObject(gltf.scene, gl);
              }
              return;
            }

            const vrmInstance = gltf.userData.vrm as VRM;

            // CASE A: Standard 3D GLB Avatar (Realistic Humans, 3D Robot, Cyber Android, 3D Sculpture)
            if (!vrmInstance) {
              const root = gltf.scene;
              root.traverse((obj: any) => {
                obj.frustumCulled = false;
                if (obj.isMesh) {
                  obj.castShadow = true;
                  obj.receiveShadow = true;
                  if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
                    glbMorphMeshesRef.current.push(obj);
                  }
                  // Apply Gilded Bronze-Marble shader to untextured sculpture bust
                  if (currentUrl.includes("sculpt-bust")) {
                    obj.material = new THREE.MeshStandardMaterial({
                      color: new THREE.Color("#d6b25e"),
                      metalness: 0.62,
                      roughness: 0.28,
                      emissive: new THREE.Color("#1e293b"),
                      emissiveIntensity: 0.15,
                    });
                  }
                }
                const nodeName = (obj.name || "").toLowerCase().replace(/[:_\s]/g, "");
                if (nodeName === "mixamorighead" || nodeName === "head" || nodeName === "bip01head") {
                  glbHeadBoneRef.current = obj;
                }
                if (nodeName === "mixamorigneck" || nodeName === "neck" || nodeName === "bip01neck") {
                  glbNeckBoneRef.current = obj;
                }
              });

              // Style-specific framing, scale, and posture setup
              if (currentUrl.includes("realistic-michelle")) {
                // Relax T-pose arms down naturally on Mixamo rig
                const leftArm = findNormalizedBone(root, ["mixamorig:LeftArm", "mixamorigLeftArm", "LeftArm"]);
                const rightArm = findNormalizedBone(root, ["mixamorig:RightArm", "mixamorigRightArm", "RightArm"]);
                const leftForeArm = findNormalizedBone(root, ["mixamorig:LeftForeArm", "mixamorigLeftForeArm", "LeftForeArm"]);
                const rightForeArm = findNormalizedBone(root, ["mixamorig:RightForeArm", "mixamorigRightForeArm", "RightForeArm"]);
                if (leftArm) leftArm.rotateX(1.18);
                if (rightArm) rightArm.rotateX(1.18);
                if (leftForeArm) leftForeArm.rotateZ(0.18);
                if (rightForeArm) rightForeArm.rotateZ(-0.18);
                root.position.set(0, -1.29, 0);
              } else if (currentUrl.includes("realistic-soldier")) {
                root.scale.setScalar(0.98);
                const head = glbHeadBoneRef.current || findNormalizedBone(root, ["mixamorigHead", "mixamorig:Head", "Head"]);
                if (head) {
                  root.updateMatrixWorld(true);
                  const headPos = new THREE.Vector3();
                  head.getWorldPosition(headPos);
                  root.position.set(0, -(headPos.y - 0.06), 0);
                } else {
                  root.position.set(0, -1.48, 0);
                }
              } else if (currentUrl.includes("realistic-male")) {
                root.position.set(0, -(0.564 - 0.04), 0);
                root.scale.setScalar(1.05);
              } else if (currentUrl.includes("robot-expressive")) {
                // Full expressive Pixar-style robot scaled to fill viewport nicely
                root.scale.setScalar(0.135);
                root.position.set(0, -0.26, 0);
              } else if (currentUrl.includes("cyber-xbot")) {
                root.position.set(0, -1.5, 0);

                // Transform body from raw salmon-pink to sophisticated ceramic off-white with dark graphite joints
                root.traverse((child: any) => {
                  if (child.isMesh && child.material) {
                    const mats = Array.isArray(child.material) ? child.material : [child.material];
                    mats.forEach((mat: any) => {
                      if (mat.name && mat.name.toLowerCase().includes("joint")) {
                        mat.color = new THREE.Color("#242d3d");
                        mat.metalness = 0.85;
                        mat.roughness = 0.25;
                      } else {
                        mat.color = new THREE.Color("#f5f7fa");
                        mat.metalness = 0.15;
                        mat.roughness = 0.25;
                      }
                    });
                  }
                });

                const head = glbHeadBoneRef.current || root.getObjectByName("mixamorigHead") || root.getObjectByName("mixamorig:Head");
                if (head) {
                  glbHeadBoneRef.current = head;
                  const existingRig = head.getObjectByName("nexus_face_rig");
                  if (existingRig) head.remove(existingRig);

                  const faceRig = new THREE.Group();
                  faceRig.name = "nexus_face_rig";

                  // 1. Sleek Curved Wrap-Around Obsidian Visor (contoured to X-Bot head)
                  const visorMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color("#050a14"),
                    emissive: new THREE.Color("#0369a1"),
                    emissiveIntensity: 0.16,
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

                  // Satin Titanium Visor Brow & Chin Trim
                  const bezelMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color("#94a3b8"),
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

                  // 2. Sleek Futuristic Cyber-Optic Eyes (tapered horizontal light bars)
                  const eyeMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color("#bae6fd"),
                    emissive: new THREE.Color("#38bdf8"),
                    emissiveIntensity: 3.2,
                    roughness: 0.08,
                    metalness: 0.15,
                  });
                  const eyeGeo = new THREE.CapsuleGeometry(0.42, 1.85, 8, 16);

                  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
                  leftEye.name = "nexus_eye_left";
                  leftEye.scale.set(1.0, 1.0, 0.28);
                  leftEye.rotation.set(0, 0.28, Math.PI / 2 + 0.06);
                  leftEye.position.set(2.8, 8.35, 14.22);
                  faceRig.add(leftEye);

                  const rightEye = new THREE.Mesh(eyeGeo, eyeMat.clone());
                  rightEye.name = "nexus_eye_right";
                  rightEye.scale.set(1.0, 1.0, 0.28);
                  rightEye.rotation.set(0, -0.28, Math.PI / 2 - 0.06);
                  rightEye.position.set(-2.8, 8.35, 14.22);
                  faceRig.add(rightEye);

                  // 3. Subtle Micro-LED Brow Sensor Slit
                  const statusMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color("#38bdf8"),
                    emissive: new THREE.Color("#0ea5e9"),
                    emissiveIntensity: 2.2,
                  });
                  const statusSlit = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 1.25, 6, 12), statusMat);
                  statusSlit.name = "nexus_status_jewel";
                  statusSlit.rotation.z = Math.PI / 2;
                  statusSlit.position.set(0, 9.92, 14.62);
                  faceRig.add(statusSlit);

                  // 4. Sleek 5-Bar Voice Equalizer Arc (replaces boxy smile)
                  const mouthGroup = new THREE.Group();
                  mouthGroup.name = "nexus_mouth_group";
                  mouthGroup.position.set(0, 5.85, 14.32);

                  const mouthMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color("#bae6fd"),
                    emissive: new THREE.Color("#38bdf8"),
                    emissiveIntensity: 2.6,
                    roughness: 0.12,
                  });

                  const eqOffsets = [
                    { x: -1.45, h: 0.28, z: -0.22 },
                    { x: -0.72, h: 0.48, z: -0.06 },
                    { x: 0, h: 0.66, z: 0 },
                    { x: 0.72, h: 0.48, z: -0.06 },
                    { x: 1.45, h: 0.28, z: -0.22 },
                  ];
                  eqOffsets.forEach((bar, idx) => {
                    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, bar.h, 6, 12), mouthMat);
                    seg.name = `nexus_eq_bar_${idx}`;
                    seg.position.set(bar.x, 0, bar.z);
                    mouthGroup.add(seg);
                  });

                  faceRig.add(mouthGroup);
                  head.add(faceRig);
                }
              } else if (currentUrl.includes("sculpt-bust")) {
                root.scale.setScalar(0.056);
                root.position.set(0, 0.02, 0);
              } else if (isRocketboxRig(root)) {
                // Microsoft Rocketbox Enterprise Business Avatars (Bip01 skeleton, 175 blendshapes, meters)
                root.userData.isRocketbox = true;
                root.traverse((child: any) => {
                  if (child.isMesh && child.material) {
                    const mats = Array.isArray(child.material) ? child.material : [child.material];
                    mats.forEach((m: any) => {
                      if (!m) return;
                      const label = `${m.name || ''} ${child.name || ''}`.toLowerCase();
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
                });

                root.updateMatrixWorld(true);
                relaxGlbArmsToSides(root, GLB_TARGET_ARM_DOWN_RAD);
                const { spine2, spine2BaseQuat } = applyRocketboxNaturalPosture(root);
                if (spine2 && spine2BaseQuat) {
                  root.userData.bip01Spine2 = spine2;
                  root.userData.bip01Spine2BaseQuat = spine2BaseQuat;
                }

                const rbBox = new THREE.Box3().setFromObject(root);
                const rbSize = new THREE.Vector3();
                rbBox.getSize(rbSize);
                if (!rbBox.isEmpty() && rbSize.y > 0.001) {
                  const targetHeight = 1.66;
                  const scaleFactor = targetHeight / rbSize.y;
                  root.scale.multiplyScalar(scaleFactor);
                }
              } else if (isValidAvatarRig(root)) {
                // VALID Executive Business Avatars (Maya/Mixamo bones, 96 h_expressions facial blendshapes, meters)
                root.userData.isValidRig = true;
                root.traverse((child: any) => {
                  if (child.isMesh && child.material) {
                    const mats = Array.isArray(child.material) ? child.material : [child.material];
                    mats.forEach((m: any) => {
                      if (!m) return;
                      const label = `${m.name || ''} ${child.name || ''}`.toLowerCase();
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
                });

                root.updateMatrixWorld(true);
                relaxGlbArmsToSides(root, GLB_TARGET_ARM_DOWN_RAD);
                const { spine2, spine2BaseQuat } = applyValidNaturalPosture(root);
                if (spine2 && spine2BaseQuat) {
                  root.userData.validSpine2 = spine2;
                  root.userData.validSpine2BaseQuat = spine2BaseQuat;
                }

                const vBox = new THREE.Box3().setFromObject(root);
                const vSize = new THREE.Vector3();
                vBox.getSize(vSize);
                if (!vBox.isEmpty() && vSize.y > 0.001) {
                  const targetHeight = 1.66;
                  const scaleFactor = targetHeight / vSize.y;
                  root.scale.multiplyScalar(scaleFactor);
                }
              } else {
                // Generic GLB auto-framing via bounding box
                const box = new THREE.Box3().setFromObject(root);
                const size = new THREE.Vector3();
                const center = new THREE.Vector3();
                box.getSize(size);
                box.getCenter(center);
                const targetHeight = 1.65;
                const scaleFactor = size.y > 0.001 ? targetHeight / size.y : 1;
                root.scale.setScalar(scaleFactor);
                root.position.set(-center.x * scaleFactor, -(box.max.y * scaleFactor - 0.2), -center.z * scaleFactor);
              }

              root.updateMatrixWorld(true);
              if (glbHeadBoneRef.current) {
                glbHeadBaseQuatRef.current = glbHeadBoneRef.current.quaternion.clone();
                glbHeadBaseEulerRef.current = glbHeadBoneRef.current.rotation.clone();
              }
              const rArm = findNormalizedBone(root, ["mixamorigRightArm", "mixamorig:RightArm", "RightArm", "Bip01 R UpperArm", "Bip01_R_UpperArm"]);
              const rForeArm = findNormalizedBone(root, ["mixamorigRightForeArm", "mixamorig:RightForeArm", "RightForeArm", "Bip01 R Forearm", "Bip01_R_Forearm"]);
              const lArm = findNormalizedBone(root, ["mixamorigLeftArm", "mixamorig:LeftArm", "LeftArm", "Bip01 L UpperArm", "Bip01_L_UpperArm"]);
              const lForeArm = findNormalizedBone(root, ["mixamorigLeftForeArm", "mixamorig:LeftForeArm", "LeftForeArm", "Bip01 L Forearm", "Bip01_L_Forearm"]);

              let idlePlaying = false;
              // Setup skeletal animations if present
              if (gltf.animations && gltf.animations.length > 0) {
                const mixer = new THREE.AnimationMixer(root);
                mixerRef.current = mixer;
                gltf.animations.forEach((clip) => {
                  glbActionsRef.current[clip.name.toLowerCase()] = mixer.clipAction(clip);
                });
                const idleAction =
                  glbActionsRef.current["idle_eyes"] ||
                  glbActionsRef.current["idle_eyes_2"] ||
                  glbActionsRef.current["idle"] ||
                  glbActionsRef.current["standing"] ||
                  (!currentUrl.includes("realistic-michelle") ? Object.values(glbActionsRef.current)[0] : undefined);
                if (idleAction) {
                  idleAction.reset().fadeIn(0.2).play();
                  glbAnimatedQuatBonesRef.current = getAnimatedQuaternionBoneNames(idleAction.getClip());
                  idlePlaying = glbAnimatedQuatBonesRef.current.size > 0;
                } else {
                  glbAnimatedQuatBonesRef.current = new Set();
                }
              }

              if (
                !idlePlaying &&
                !root.userData.isRocketbox &&
                !root.userData.isValidRig &&
                !currentUrl.includes("sculpt-bust") &&
                !currentUrl.includes("robot-expressive")
              ) {
                relaxGlbArmsToSides(root, GLB_TARGET_ARM_DOWN_RAD);
              }

              const armBaseQuats: Record<string, THREE.Quaternion> = {};
              if (rArm) armBaseQuats.rightArm = rArm.quaternion.clone();
              if (rForeArm) armBaseQuats.rightForeArm = rForeArm.quaternion.clone();
              if (lArm) armBaseQuats.leftArm = lArm.quaternion.clone();
              if (lForeArm) armBaseQuats.leftForeArm = lForeArm.quaternion.clone();
              glbArmBaseQuatsRef.current = armBaseQuats;

              frameObjectInFullView(root, currentUrl.includes("sculpt-bust") ? 1.45 : 1.26);

              const chains = resolveAvatarLimbChains(root);
              limbChainsRef.current = chains;
              limbRestPosesRef.current = captureLimbRestPoses(chains);
              headRigRef.current = resolveAvatarHeadRig(root, null, chains);
              manualLimbPosesRef.current.clear();
              manualHeadPoseRef.current = null;
              onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });
              captureAvatarRigRestState(root);

              setGlbScene(root);
              glbSceneRef.current = root;
              onLoaded();
              return;
            }

            // CASE B: VRM 0.0 / 1.0 Avatar
            VRMUtils.rotateVRM0(vrmInstance);
            vrmInstance.scene.traverse((obj) => {
              obj.frustumCulled = false;
            });

            // Relax rigid T-pose arms down to the avatar's sides automatically
            const leftUpperArm = vrmInstance.humanoid?.getNormalizedBoneNode("leftUpperArm");
            const rightUpperArm = vrmInstance.humanoid?.getNormalizedBoneNode("rightUpperArm");
            const leftLowerArm = vrmInstance.humanoid?.getNormalizedBoneNode("leftLowerArm");
            const rightLowerArm = vrmInstance.humanoid?.getNormalizedBoneNode("rightLowerArm");
            const leftHand = vrmInstance.humanoid?.getNormalizedBoneNode("leftHand");

            let sign = 1;
            if (leftUpperArm && leftHand) {
              leftUpperArm.rotation.z = VRM_REST_UPPER_ARM_Z;
              vrmInstance.update(0);
              vrmInstance.scene.updateMatrixWorld(true);
              const shoulderPos = new THREE.Vector3();
              const handPos = new THREE.Vector3();
              leftUpperArm.getWorldPosition(shoulderPos);
              leftHand.getWorldPosition(handPos);
              if (handPos.y > shoulderPos.y) {
                sign = -1;
              }
            }
            armSignRef.current = sign;

            if (leftUpperArm) leftUpperArm.rotation.set(0.03, 0, sign * VRM_REST_UPPER_ARM_Z);
            if (rightUpperArm) rightUpperArm.rotation.set(0.03, 0, -sign * VRM_REST_UPPER_ARM_Z);
            if (leftLowerArm) leftLowerArm.rotation.set(0, sign * 0.06, sign * 0.04);
            if (rightLowerArm) rightLowerArm.rotation.set(0, -sign * 0.06, -sign * 0.04);
            vrmInstance.update(0);

            // Auto-frame the full VRM avatar cleanly in the viewport
            vrmRef.current = vrmInstance;
            vrmInstance.scene.position.set(0, 0, 0);
            frameObjectInFullView(vrmInstance.scene, 1.24);

            const vrmChains = resolveAvatarLimbChains(vrmInstance.scene, vrmInstance);
            limbChainsRef.current = vrmChains;
            limbRestPosesRef.current = captureLimbRestPoses(vrmChains);
            headRigRef.current = resolveAvatarHeadRig(vrmInstance.scene, vrmInstance, vrmChains);
            manualLimbPosesRef.current.clear();
            manualHeadPoseRef.current = null;
            onDragStateChange?.({ activeLimbLabel: null, hasManualPose: false });
            const vrmRestHips = vrmInstance.humanoid?.getNormalizedBoneNode("hips");
            vrmRestHipsPosYRef.current = vrmRestHips ? vrmRestHips.position.y : 0.9;
            captureAvatarRigRestState(vrmInstance.scene, vrmInstance);

            setVrm(vrmInstance);
            onLoaded();
          },
          undefined,
          (err) => {
            if (!active) return;
            console.warn(`Failed to load avatar from ${currentUrl}:`, err);
            tryNextUrl(urlIndex + 1);
          }
        );
      }

      Promise.resolve((MeshoptDecoder as any)?.ready)
        .catch(() => {})
        .then(() => {
          if (active) tryNextUrl(0);
        });
    }

    loadModel();

    return () => {
      active = false;
      if (vrmRef.current) {
        scene.remove(vrmRef.current.scene);
        safeDisposeObject(vrmRef.current.scene, gl);
        vrmRef.current = null;
      }
      if (glbSceneRef.current) {
        scene.remove(glbSceneRef.current);
        safeDisposeObject(glbSceneRef.current, gl);
        glbSceneRef.current = null;
      }
      if (mixerRef.current) {
        mixerRef.current.stopAllAction();
        mixerRef.current = null;
      }
      try {
        gl?.renderLists?.dispose?.();
      } catch {}
    };
  }, [baseVrmUrl, isProcedural, scene, reloadKey]);

  // Trigger expressive clips on GLB models when speaking starts/stops
  useEffect(() => {
    const actions = glbActionsRef.current;
    if (!actions || Object.keys(actions).length === 0) return;
    const talkClip = actions["agree"] || actions["yes"] || actions["wave"] || actions["thumbsup"];
    const idleClip = actions["idle_eyes"] || actions["idle_eyes_2"] || actions["idle"] || actions["standing"];
    if (isSpeaking && talkClip) {
      talkClip.reset().fadeIn(0.25).play();
      const combined = getAnimatedQuaternionBoneNames(idleClip?.getClip());
      getAnimatedQuaternionBoneNames(talkClip.getClip()).forEach((b) => combined.add(b));
      glbAnimatedQuatBonesRef.current = combined;
    } else if (!isSpeaking && talkClip && idleClip) {
      talkClip.fadeOut(0.3);
      idleClip.reset().fadeIn(0.3).play();
      glbAnimatedQuatBonesRef.current = getAnimatedQuaternionBoneNames(idleClip.getClip());
    }
  }, [isSpeaking]);

  // Unified Body/Face Morphing, Complexion/Material Tinting & Calibrated 3D Wardrobe Engine across ALL Rigs
  useEffect(() => {
    const targetRoot = vrm?.scene || glbSceneRef.current;
    if (!targetRoot) return;
    const activePreset = getAvatarPresetById(mayaUrl);
    const effectiveProfile = mergeAvatarCustomization(
      activePreset?.defaultCustomization,
      avatarCustomization,
      {
        ...(clothingColor !== undefined ? { clothingColor } : {}),
        ...(hairColor !== undefined ? { hairColor } : {}),
        ...(eyeColor !== undefined ? { eyeColor } : {}),
        ...(facialHairStyle !== undefined ? { facialHairStyle: facialHairStyle as any } : {}),
        ...(facialHairColor !== undefined ? { facialHairColor } : {}),
        ...(accessories !== undefined ? { accessories } : {}),
      }
    );

    const isPlatinumBust =
      baseVrmUrl.includes("sculpt-bust") && Boolean(mayaUrl?.includes("#enterprise-platinum"));

    applyAvatarBodyAndFaceCustomization(targetRoot, effectiveProfile, vrm);
    applyAvatarAppearanceMaterials(targetRoot, effectiveProfile, {
      baseVrmUrl,
      isPlatinumBust,
    });
    applyAvatarWardrobe3D(targetRoot, effectiveProfile, {
      vrm,
      baseUrl: baseVrmUrl,
    });
    applyPhysicalPortraitMaterialPass(targetRoot, activeLightingObj.envIntensity);

    return () => {
      disposeWardrobeAttachments(targetRoot);
    };
  }, [
    vrm,
    glbScene,
    mayaUrl,
    baseVrmUrl,
    avatarCustomization,
    accessories,
    clothingColor,
    hairColor,
    eyeColor,
    facialHairStyle,
    facialHairColor,
    activeLightingObj.envIntensity,
  ]);
  const startTimeRef = useRef(0);
  
  useEffect(() => {
    startTimeRef.current = performance.now();
  }, []);

  // Animation Loop (Breathing, Blinking, Eye Saccades, Conversational Gestures, Lip-sync)
  useFrame((state, delta) => {
    const clampedDelta = Math.min(delta, 0.05);
    const time = (performance.now() - startTimeRef.current) / 1000;
    lastClockTimeRef.current = time;

    // Smoothly interpolate camera when switching Studio framing presets or resetting view
    if (cameraAnimRef.current && controls && !activeDragRef.current) {
      const camAlpha = 1 - Math.exp(-8.5 * Math.max(0.008, clampedDelta));
      camera.position.lerp(cameraAnimRef.current.pos, camAlpha);
      if (controls.target?.lerp) {
        controls.target.lerp(cameraAnimRef.current.target, camAlpha);
      }
      controls.update?.();
      if (
        camera.position.distanceTo(cameraAnimRef.current.pos) < 0.01 &&
        (!controls.target || controls.target.distanceTo(cameraAnimRef.current.target) < 0.01)
      ) {
        camera.position.copy(cameraAnimRef.current.pos);
        controls.target?.copy(cameraAnimRef.current.target);
        controls.update?.();
        cameraAnimRef.current = null;
      }
    }

    // Smooth transition weight for 3D gesture & posing system
    const targetGestureWeight = activeGesture && activeGesture !== 'idle' ? 1.0 : 0.0;
    gestureWeightRef.current = THREE.MathUtils.lerp(
      gestureWeightRef.current,
      targetGestureWeight,
      Math.min(clampedDelta * 6.0, 0.4)
    );
    const gWeight = gestureWeightRef.current;

    // Compute dual-signal coarticulated phoneme + spectral formant lip-sync frame
    const lipSync = lipSyncEnabled
      ? evaluateLipSyncFrame({
          isSpeaking,
          analyser: audioAnalyser,
          acousticState: acousticStateRef.current,
          controller: sharedLipSyncController,
          nowMs: performance.now(),
          prevWeights: prevLipSyncRef.current,
          dt: clampedDelta,
        })
      : createSilentVisemeWeights();
    prevLipSyncRef.current = lipSync;
    let talkValue = lipSyncEnabled ? lipSync.energy : 0;

    if (lipSyncEnabled && talkValue < 0.05 && webrtcRmsRef.current > 0.01) {
      talkValue = Math.min(webrtcRmsRef.current * 4.5, 1.0);
      webrtcRmsRef.current = THREE.MathUtils.lerp(webrtcRmsRef.current, 0, 0.15);
    }

    // Natural eye saccades, asymmetric blinks, breathing, hip sway, and conversational arm presence
    const presence = presenceRef.current.step({
      time,
      dt: clampedDelta,
      isSpeaking: Boolean(isSpeaking),
      talkValue,
      pointerX: pointerNdcRef.current.x || state.pointer.x,
      pointerY: pointerNdcRef.current.y || state.pointer.y,
      blinkFrequency: safeBlinkFrequency,
    });
    const blinkVal = presence.blinkVal;

    // 1. PROCEDURAL AI ORB, QUANTUM TESSERACT & SOVEREIGN MONOLITH ANIMATION
    if ((isProceduralOrb || isProceduralChronos || isProceduralSovereign) && orbGroupRef.current) {
      const pulseMultiplier = isProceduralSovereign ? 0.24 : isProceduralChronos ? 0.45 : 0.38;
      const pulse = 1 + talkValue * pulseMultiplier + Math.sin(time * 2.4) * 0.04;
      if (orbInnerRef.current) {
        orbInnerRef.current.scale.setScalar(pulse);
        const speedFactor = isProceduralSovereign ? 0.35 : 0.8;
        orbInnerRef.current.rotation.y = time * (speedFactor + talkValue * (isProceduralSovereign ? 0.9 : 2.0));
        orbInnerRef.current.rotation.x = time * (isProceduralChronos ? 1.2 : isProceduralSovereign ? 0.22 : 0.5);
        if (isProceduralChronos || isProceduralSovereign) {
          orbInnerRef.current.rotation.z = time * (isProceduralSovereign ? 0.25 : 0.7);
        }
      }
      if (orbShellRef.current) {
        orbShellRef.current.scale.setScalar(1 + talkValue * (isProceduralSovereign ? 0.14 : 0.22));
        orbShellRef.current.rotation.y = -time * (isProceduralSovereign ? 0.25 : 0.45) + state.pointer.x * 0.4;
        orbShellRef.current.rotation.x = time * (isProceduralSovereign ? 0.18 : 0.3) - state.pointer.y * 0.4;
        if (isProceduralChronos || isProceduralSovereign) {
          orbShellRef.current.rotation.z = -time * (isProceduralSovereign ? 0.2 : 0.5);
        }
      }
      if (orbRing1Ref.current) {
        orbRing1Ref.current.rotation.z = time * ((isProceduralSovereign ? 0.55 : 1.1) + talkValue * 1.4);
        orbRing1Ref.current.rotation.x = Math.PI / 3 + Math.sin(time) * 0.12;
      }
      if (orbRing2Ref.current) {
        orbRing2Ref.current.rotation.y = -time * ((isProceduralSovereign ? 0.45 : 0.9) + talkValue * 1.2);
        orbRing2Ref.current.rotation.z = Math.PI / 4 + Math.cos(time * 0.8) * 0.12;
      }
      if (orbRing3Ref.current) {
        orbRing3Ref.current.rotation.x = time * ((isProceduralSovereign ? 0.35 : 0.7) + talkValue * 1.6);
        orbRing3Ref.current.scale.setScalar(1 + talkValue * 0.12);
      }
      orbGroupRef.current.position.y = 0.03 + Math.sin(time * 1.6) * 0.012;
      return;
    }

    // 2. STANDARD GLB 3D AVATAR ANIMATION (Realistic Humans, 3D Robot, Cyber Android, Sculpture)
    if (glbSceneRef.current) {
      const root = glbSceneRef.current;

      // Undo previous frame's procedural head & arm offsets BEFORE mixer.update so rotations NEVER accumulate (no owl head!)
      if (glbHeadBoneRef.current && glbLastHeadOffsetQuatRef.current) {
        glbHeadBoneRef.current.quaternion.multiply(glbLastHeadOffsetQuatRef.current.clone().invert());
        glbLastHeadOffsetQuatRef.current = null;
      }
      const prevArmOffsets = glbLastArmOffsetQuatsRef.current;
      if (Object.keys(prevArmOffsets).length > 0) {
        const boneMap: Record<string, THREE.Object3D | undefined> = {
          rightArm: findNormalizedBone(root, ["mixamorigRightArm", "mixamorig:RightArm", "RightArm", "Bip01 R UpperArm"]),
          rightForeArm: findNormalizedBone(root, ["mixamorigRightForeArm", "mixamorig:RightForeArm", "RightForeArm", "Bip01 R Forearm"]),
          leftArm: findNormalizedBone(root, ["mixamorigLeftArm", "mixamorig:LeftArm", "LeftArm", "Bip01 L UpperArm"]),
          leftForeArm: findNormalizedBone(root, ["mixamorigLeftForeArm", "mixamorig:LeftForeArm", "LeftForeArm", "Bip01 L Forearm"]),
        };
        for (const [k, q] of Object.entries(prevArmOffsets)) {
          const b = boneMap[k];
          if (b) b.quaternion.multiply(q.clone().invert());
        }
        glbLastArmOffsetQuatsRef.current = {};
      }

      if (mixerRef.current) {
        mixerRef.current.update(clampedDelta);
      }
      // If Sculpture Bust (no skeleton), animate whole bust with subtle floating, mouse look, and speech resonance
      if (baseVrmUrl.includes("sculpt-bust")) {
        root.position.y = 0.02 + Math.sin(time * 1.6) * 0.01;
        const targetRotY = state.pointer.x * 0.3;
        const targetRotX = -state.pointer.y * 0.18 + (isSpeaking ? Math.sin(time * 10) * talkValue * 0.045 : 0);
        root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, targetRotY, 0.08);
        root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, targetRotX, 0.1);
        return;
      }

      // If Realistic Michelle (no Idle clip in GLB, relaxed T-pose), add procedural breathing + speech gesture
      if (baseVrmUrl.includes("realistic-michelle")) {
        const spine = findNormalizedBone(root, ["mixamorig:Spine1", "mixamorigSpine1", "mixamorig:Spine", "mixamorigSpine"]);
        if (spine) {
          spine.rotation.x = Math.sin(time * 1.7) * 0.025 + (isSpeaking ? Math.sin(time * 6) * talkValue * 0.03 : 0);
          spine.rotation.z = Math.cos(time * 1.2) * 0.015;
        }
      }

      // Breathing on Rocketbox / VALID spine BEFORE head rotation so cervical rig stays aligned
      if (root.userData?.isRocketbox || root.userData?.isValidRig) {
        const sp2 = (root.userData.bip01Spine2 || root.userData.validSpine2) as THREE.Object3D | undefined;
        const sp2Base = (root.userData.bip01Spine2BaseQuat || root.userData.validSpine2BaseQuat) as THREE.Quaternion | undefined;
        if (sp2 && sp2Base) {
          const breathe = presence.breathChest + (isSpeaking ? talkValue * 0.008 : 0);
          if (root.userData.isRocketbox) {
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

      // Anatomically clamped head & neck rotation (supports manual right-click drag, sliders, pointer look & speech nod)
      const headRig = headRigRef.current;
      const headBone = glbHeadBoneRef.current;
      const rawPtrX = pointerNdcRef.current.x || state.pointer.x;
      const rawPtrY = pointerNdcRef.current.y || state.pointer.y;
      const targetLookX = Math.max(-0.18, Math.min(0.18, rawPtrX * 0.16 + presence.eyeGazeX * 0.08));
      const targetLookY = Math.max(-0.14, Math.min(0.14, rawPtrY * 0.12));
      smoothedPointerRef.current.x = THREE.MathUtils.lerp(smoothedPointerRef.current.x, targetLookX, 0.06);
      smoothedPointerRef.current.y = THREE.MathUtils.lerp(smoothedPointerRef.current.y, targetLookY, 0.06);
      const isDraggingHeadNow = activeDragRef.current?.chainId === 'head';
      const nodOffset =
        (isSpeaking ? Math.sin(time * 8.5) * talkValue * 0.025 : 0) +
        presence.acknowledgeWeight * 0.11 +
        (activeGesture === 'nod' ? gWeight * (Math.sin(time * 6.5) * 0.16 + 0.05) : 0) +
        (activeGesture === 'namaste_bow' ? gWeight * 0.16 : 0);
      const tiltOffset =
        (isSpeaking ? Math.cos(time * 4.2) * talkValue * 0.012 : 0) +
        presence.hipSwayRoll * 0.45 +
        (activeGesture === 'thinking' ? gWeight * -0.06 : 0);
      const gestureYaw = activeGesture === 'thinking' ? gWeight * 0.16 : 0;

      if (headRig) {
        if (manualHeadPoseRef.current) {
          applyAnatomicalHeadPose(headRig, {
            yawRad: manualHeadPoseRef.current.yawRad + (bodyPose?.headYaw || 0),
            pitchRad:
              manualHeadPoseRef.current.pitchRad +
              (bodyPose?.headPitch || 0) +
              (isDraggingHeadNow ? 0 : nodOffset * 0.55),
            rollRad:
              (manualHeadPoseRef.current.rollRad || 0) +
              (isDraggingHeadNow ? 0 : tiltOffset * 0.5),
          });
        } else {
          applyAnatomicalHeadPose(headRig, {
            yawRad: smoothedPointerRef.current.x + (bodyPose?.headYaw || 0) + gestureYaw,
            pitchRad: -smoothedPointerRef.current.y + nodOffset + (bodyPose?.headPitch || 0),
            rollRad: tiltOffset,
          });
        }
      } else if (headBone) {
        const headEuler = new THREE.Euler(
          -smoothedPointerRef.current.y + nodOffset + (bodyPose?.headPitch || 0),
          smoothedPointerRef.current.x + (bodyPose?.headYaw || 0) + gestureYaw,
          tiltOffset,
          'YXZ'
        );
        const headOffsetQuat = new THREE.Quaternion().setFromEuler(headEuler);
        if (mixerRef.current && glbAnimatedQuatBonesRef.current.has(headBone.name)) {
          headBone.quaternion.multiply(headOffsetQuat);
          glbLastHeadOffsetQuatRef.current = headOffsetQuat.clone();
        } else if (glbHeadBaseQuatRef.current) {
          headBone.quaternion.copy(glbHeadBaseQuatRef.current).multiply(headOffsetQuat);
          glbLastHeadOffsetQuatRef.current = null;
        }
      }

      // Collision-safe anatomical gestures & bodyPose arm/leg controls on GLB rigs
      const glbCollisionCtx = {
        root,
        chains: limbChainsRef.current,
        headRig: headRigRef.current,
        vrm: null,
      };
      const rightArm = findNormalizedBone(root, ["mixamorigRightArm", "mixamorig:RightArm", "RightArm", "Bip01 R UpperArm"]);
      const rightForeArm = findNormalizedBone(root, ["mixamorigRightForeArm", "mixamorig:RightForeArm", "RightForeArm", "Bip01 R Forearm"]);
      const leftArm = findNormalizedBone(root, ["mixamorigLeftArm", "mixamorig:LeftArm", "LeftArm", "Bip01 L UpperArm"]);
      const leftForeArm = findNormalizedBone(root, ["mixamorigLeftForeArm", "mixamorig:LeftForeArm", "LeftForeArm", "Bip01 L Forearm"]);
      const rArmChain = limbChainsRef.current.rightArm;
      const lArmChain = limbChainsRef.current.leftArm;

      const applyArmOffset = (bone: THREE.Object3D | undefined, key: string, offset: THREE.Quaternion) => {
        if (!bone) return;
        const base = glbArmBaseQuatsRef.current[key];
        if (mixerRef.current && glbAnimatedQuatBonesRef.current.has(bone.name)) {
          bone.quaternion.multiply(offset);
          glbLastArmOffsetQuatsRef.current[key] = offset.clone();
        } else if (base) {
          bone.quaternion.copy(base).multiply(offset);
        }
      };

      if (gWeight > 0.01) {
        glbGestureAppliedRef.current = true;
        if (rArmChain && lArmChain) {
          if (activeGesture === 'wave') {
            const waveOsc = Math.sin(time * 7.5) * 0.25;
            if (!manualLimbPosesRef.current.has('rightArm')) {
              applyAnatomicalArmPose(
                rArmChain,
                { flexionRad: 0.72 * gWeight, abductionRad: 1.32 * gWeight, axialTwistRad: (0.45 + waveOsc) * gWeight, elbowFlexionRad: 1.48 * gWeight },
                glbCollisionCtx
              );
            }
            if (!manualLimbPosesRef.current.has('leftArm')) {
              applyAnatomicalArmPose(lArmChain, { flexionRad: 0.05 * gWeight, abductionRad: 0.05 * gWeight, elbowFlexionRad: 0.08 * gWeight }, glbCollisionCtx);
            }
          } else if (activeGesture === 'thinking') {
            if (!manualLimbPosesRef.current.has('rightArm')) {
              applyAnatomicalArmPose(
                rArmChain,
                { flexionRad: 0.92 * gWeight, abductionRad: -0.14 * gWeight, axialTwistRad: -0.35 * gWeight, elbowFlexionRad: 1.95 * gWeight },
                glbCollisionCtx
              );
            }
            if (!manualLimbPosesRef.current.has('leftArm')) {
              applyAnatomicalArmPose(
                lArmChain,
                { flexionRad: 0.42 * gWeight, abductionRad: -0.12 * gWeight, axialTwistRad: 0.28 * gWeight, elbowFlexionRad: 1.15 * gWeight },
                glbCollisionCtx
              );
            }
          } else if (activeGesture === 'hands_on_hips') {
            if (!manualLimbPosesRef.current.has('leftArm')) {
              applyAnatomicalArmPose(
                lArmChain,
                { flexionRad: 0.12 * gWeight, abductionRad: 0.56 * gWeight, axialTwistRad: -0.35 * gWeight, elbowFlexionRad: 1.42 * gWeight },
                glbCollisionCtx
              );
            }
            if (!manualLimbPosesRef.current.has('rightArm')) {
              applyAnatomicalArmPose(
                rArmChain,
                { flexionRad: 0.12 * gWeight, abductionRad: 0.56 * gWeight, axialTwistRad: 0.35 * gWeight, elbowFlexionRad: 1.42 * gWeight },
                glbCollisionCtx
              );
            }
          } else if (activeGesture === 'adjust_glasses') {
            if (!manualLimbPosesRef.current.has('rightArm')) {
              applyAnatomicalArmPose(
                rArmChain,
                { flexionRad: 1.05 * gWeight, abductionRad: 0.12 * gWeight, axialTwistRad: -0.24 * gWeight, elbowFlexionRad: (2.05 + Math.sin(time * 2.5) * 0.04) * gWeight },
                glbCollisionCtx
              );
            }
            if (!manualLimbPosesRef.current.has('leftArm')) {
              applyAnatomicalArmPose(lArmChain, { flexionRad: 0.05 * gWeight, elbowFlexionRad: 0.08 * gWeight }, glbCollisionCtx);
            }
          } else if (activeGesture === 'namaste_bow') {
            if (!manualLimbPosesRef.current.has('leftArm')) {
              applyAnatomicalArmPose(
                lArmChain,
                { flexionRad: 0.65 * gWeight, abductionRad: -0.2 * gWeight, axialTwistRad: 0.3 * gWeight, elbowFlexionRad: 1.55 * gWeight },
                glbCollisionCtx
              );
            }
            if (!manualLimbPosesRef.current.has('rightArm')) {
              applyAnatomicalArmPose(
                rArmChain,
                { flexionRad: 0.65 * gWeight, abductionRad: -0.2 * gWeight, axialTwistRad: -0.3 * gWeight, elbowFlexionRad: 1.55 * gWeight },
                glbCollisionCtx
              );
            }
          }
        } else if (activeGesture === 'wave' && rightArm && rightForeArm) {
          const waveOsc = Math.sin(time * 7.5) * 0.32;
          const rArmQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.5 * gWeight, -0.3 * gWeight, 0.4 * gWeight));
          const rForeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, waveOsc * gWeight, (-1.2 + waveOsc * 0.2) * gWeight));
          applyArmOffset(rightArm, 'rightArm', rArmQuat);
          applyArmOffset(rightForeArm, 'rightForeArm', rForeQuat);
        }
      } else if (glbGestureAppliedRef.current) {
        glbGestureAppliedRef.current = false;
        const resetArmChains: Partial<Record<LimbChainId, ResolvedLimbChain>> = {};
        if (rArmChain && !manualLimbPosesRef.current.has('rightArm')) resetArmChains.rightArm = rArmChain;
        if (lArmChain && !manualLimbPosesRef.current.has('leftArm')) resetArmChains.leftArm = lArmChain;
        if (Object.keys(resetArmChains).length > 0) {
          restoreLimbRestPoses(resetArmChains, limbRestPosesRef.current);
        }
        const restore = (bone: THREE.Object3D | undefined, key: string) => {
          const base = glbArmBaseQuatsRef.current[key];
          if (bone && base && !(mixerRef.current && glbAnimatedQuatBonesRef.current.has(bone.name))) {
            bone.quaternion.copy(base);
          }
        };
        if (!manualLimbPosesRef.current.has('rightArm')) {
          restore(rightArm, 'rightArm');
          restore(rightForeArm, 'rightForeArm');
        }
        if (!manualLimbPosesRef.current.has('leftArm')) {
          restore(leftArm, 'leftArm');
          restore(leftForeArm, 'leftForeArm');
        }
      } else if (isSpeaking && rArmChain && lArmChain && (!bodyPose || (!bodyPose.leftArmRaise && !bodyPose.rightArmRaise))) {
        if (presence.convoArmRight.activeWeight > 0.03 && !manualLimbPosesRef.current.has('rightArm')) {
          applyAnatomicalArmPose(rArmChain, presence.convoArmRight, glbCollisionCtx);
        }
        if (presence.convoArmLeft.activeWeight > 0.03 && !manualLimbPosesRef.current.has('leftArm')) {
          applyAnatomicalArmPose(lArmChain, presence.convoArmLeft, glbCollisionCtx);
        }
      }

      // Apply custom bodyPose offsets & seated grounding on GLB humanoid bones (arms, hands, legs, sit/stand)
      const isGlbSitting = bodyPose?.stance === 'sit';
      const glbSpread = bodyPose?.legSpread || 0;
      const targetGlbSitOffset = isGlbSitting && !baseVrmUrl.includes("sculpt-bust") ? -0.32 : 0;
      glbSitOffsetYRef.current = THREE.MathUtils.lerp(glbSitOffsetYRef.current, targetGlbSitOffset, 0.18);
      if (Math.abs(glbSitOffsetYRef.current) < 0.001 && targetGlbSitOffset === 0) glbSitOffsetYRef.current = 0;
      root.userData.__sitOffsetY = glbSitOffsetYRef.current;
      if (
        !baseVrmUrl.includes("sculpt-bust") &&
        (root.userData.__groundedRootY !== undefined || root.userData.__restRootY !== undefined)
      ) {
        const baseRootY = root.userData.__groundedRootY ?? root.userData.__restRootY ?? root.position.y;
        root.position.y = baseRootY + glbSitOffsetYRef.current;
      }

      const hasCustomArmPose = Boolean(
        bodyPose &&
          ((typeof bodyPose.leftArmRaise === 'number' && Math.abs(bodyPose.leftArmRaise) > 1e-4) ||
            (typeof bodyPose.rightArmRaise === 'number' && Math.abs(bodyPose.rightArmRaise) > 1e-4))
      );
      if (hasCustomArmPose && bodyPose) {
        glbArmPoseAppliedRef.current = true;
        if (lArmChain && !manualLimbPosesRef.current.has('leftArm') && typeof bodyPose.leftArmRaise === 'number' && Math.abs(bodyPose.leftArmRaise) > 1e-4) {
          applyAnatomicalArmPose(
            lArmChain,
            {
              flexionRad: Math.max(0, bodyPose.leftArmRaise) * 0.28,
              abductionRad: bodyPose.leftArmRaise,
              elbowFlexionRad: Math.max(0, bodyPose.leftArmRaise) * 0.22,
            },
            glbCollisionCtx
          );
        } else if (leftArm && !lArmChain && typeof bodyPose.leftArmRaise === 'number' && bodyPose.leftArmRaise !== 0) {
          applyArmOffset(leftArm, 'leftArm', new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -bodyPose.leftArmRaise)));
        }
        if (rArmChain && !manualLimbPosesRef.current.has('rightArm') && typeof bodyPose.rightArmRaise === 'number' && Math.abs(bodyPose.rightArmRaise) > 1e-4) {
          applyAnatomicalArmPose(
            rArmChain,
            {
              flexionRad: Math.max(0, bodyPose.rightArmRaise) * 0.28,
              abductionRad: bodyPose.rightArmRaise,
              elbowFlexionRad: Math.max(0, bodyPose.rightArmRaise) * 0.22,
            },
            glbCollisionCtx
          );
        } else if (rightArm && !rArmChain && typeof bodyPose.rightArmRaise === 'number' && bodyPose.rightArmRaise !== 0) {
          applyArmOffset(rightArm, 'rightArm', new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, bodyPose.rightArmRaise)));
        }
      } else if (glbArmPoseAppliedRef.current && gWeight <= 0.01) {
        const resetArms: Partial<Record<LimbChainId, ResolvedLimbChain>> = {};
        if (lArmChain && !manualLimbPosesRef.current.has('leftArm')) resetArms.leftArm = lArmChain;
        if (rArmChain && !manualLimbPosesRef.current.has('rightArm')) resetArms.rightArm = rArmChain;
        if (Object.keys(resetArms).length > 0) {
          restoreLimbRestPoses(resetArms, limbRestPosesRef.current);
        }
        glbArmPoseAppliedRef.current = false;
      }

      const leftHand = findNormalizedBone(root, ["mixamorigLeftHand", "mixamorig:LeftHand", "LeftHand", "Bip01 L Hand"]);
      const rightHand = findNormalizedBone(root, ["mixamorigRightHand", "mixamorig:RightHand", "RightHand", "Bip01 R Hand"]);
      if (leftHand && typeof bodyPose?.leftHandCurl === 'number') leftHand.rotation.x = THREE.MathUtils.clamp(bodyPose.leftHandCurl, -0.7, 0.7);
      if (rightHand && typeof bodyPose?.rightHandCurl === 'number') rightHand.rotation.x = THREE.MathUtils.clamp(bodyPose.rightHandCurl, -0.7, 0.7);

      const lLegChain = limbChainsRef.current.leftLeg;
      const rLegChain = limbChainsRef.current.rightLeg;
      if (isGlbSitting || Math.abs(glbSpread) > 1e-4) {
        if (lLegChain && !manualLimbPosesRef.current.has('leftLeg')) {
          applyAnatomicalLegPose(lLegChain, {
            flexionRad: isGlbSitting ? 1.38 : 0,
            abductionRad: glbSpread,
            kneeFlexionRad: isGlbSitting ? 1.42 : 0,
          }, glbCollisionCtx);
        }
        if (rLegChain && !manualLimbPosesRef.current.has('rightLeg')) {
          applyAnatomicalLegPose(rLegChain, {
            flexionRad: isGlbSitting ? 1.38 : 0,
            abductionRad: glbSpread,
            kneeFlexionRad: isGlbSitting ? 1.42 : 0,
          }, glbCollisionCtx);
        }
        glbLegPoseAppliedRef.current = true;
      } else if (glbLegPoseAppliedRef.current) {
        const resetChains: Partial<Record<LimbChainId, ResolvedLimbChain>> = {};
        if (lLegChain && !manualLimbPosesRef.current.has('leftLeg')) resetChains.leftLeg = lLegChain;
        if (rLegChain && !manualLimbPosesRef.current.has('rightLeg')) resetChains.rightLeg = rLegChain;
        if (Object.keys(resetChains).length > 0) {
          restoreLimbRestPoses(resetChains, limbRestPosesRef.current);
        }
        glbLegPoseAppliedRef.current = false;
      }

      // Preserve user right-click dragged arm/leg poses across mixer/gesture frames
      if (manualLimbPosesRef.current.size > 0) {
        manualLimbPosesRef.current.forEach((pose, chainId) => {
          const chain = limbChainsRef.current[chainId];
          if (!chain) return;
          chain.upper.quaternion.copy(pose.upper);
          chain.lower.quaternion.copy(pose.lower);
        });
      }

      // Friendly, sophisticated robot facial expression for Nexus-X
      if (baseVrmUrl.includes("cyber-xbot")) {
        const head = glbHeadBoneRef.current;
        if (head) {
          const eyeL = head.getObjectByName("nexus_eye_left");
          const eyeR = head.getObjectByName("nexus_eye_right");
          const eyeScaleY = Math.max(0.06, 1.0 - blinkVal * 0.94);
          // Eye capsules are rotated ~90deg on Z, so local X is vertical height
          if (eyeL) eyeL.scale.set(eyeScaleY, 1.0, 0.28);
          if (eyeR) eyeR.scale.set(eyeScaleY, 1.0, 0.28);

          // Sleek 5-bar voice equalizer animation
          const mouthGroup = head.getObjectByName("nexus_mouth_group");
          if (mouthGroup) {
            mouthGroup.children.forEach((bar, idx) => {
              const wave = isSpeaking
                ? 1.0 + talkValue * (1.2 + 0.65 * Math.abs(Math.sin(time * 12.0 + idx * 1.1)))
                : 1.0 + 0.08 * Math.sin(time * 2.5 + idx * 0.8);
              bar.scale.set(1.0, wave, 1.0);
            });
          }

          // Gentle calm status pulse
          const statusJewel = head.getObjectByName("nexus_status_jewel") as THREE.Mesh | undefined;
          if (statusJewel && statusJewel.material && (statusJewel.material as any).emissiveIntensity !== undefined) {
            (statusJewel.material as any).emissiveIntensity = 2.0 + Math.sin(time * 3.5) * 0.4 + (isSpeaking ? talkValue * 1.2 : 0);
          }
        }
      }

      // Morph targets on Expressive Robot or Facial GLBs (Realistic Marcus, Rocketbox, VALID, Robot, etc.)
      if (glbMorphMeshesRef.current.length > 0) {
        glbMorphMeshesRef.current.forEach((mesh) => {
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
            smileStrength: safeSmileStrength,
            time,
          });
        });
      }
      return;
    }

    // 3. VRM AVATAR ANIMATION
    const currentVrm = vrmRef.current;
    if (!currentVrm) return;

    // Idle breathing & natural relaxed arm posture
    if (currentVrm.humanoid) {
      const chest = currentVrm.humanoid.getNormalizedBoneNode("chest");
      const spine = currentVrm.humanoid.getNormalizedBoneNode("spine");
      const head = currentVrm.humanoid.getNormalizedBoneNode("head");
      const leftUpperArm = currentVrm.humanoid.getNormalizedBoneNode("leftUpperArm");
      const rightUpperArm = currentVrm.humanoid.getNormalizedBoneNode("rightUpperArm");
      const leftLowerArm = currentVrm.humanoid.getNormalizedBoneNode("leftLowerArm");
      const rightLowerArm = currentVrm.humanoid.getNormalizedBoneNode("rightLowerArm");
      const leftHand = currentVrm.humanoid.getNormalizedBoneNode("leftHand");
      const rightHand = currentVrm.humanoid.getNormalizedBoneNode("rightHand");
      const sign = armSignRef.current;

      const talkGesture = isSpeaking ? Math.sin(time * 4.5) * 0.035 : 0;
      const lConvoW = activeGesture === 'idle' && isSpeaking ? presence.convoArmLeft.activeWeight : 0;
      const rConvoW = activeGesture === 'idle' && isSpeaking ? presence.convoArmRight.activeWeight : 0;
      const mouseX = (pointerNdcRef.current.x || state.pointer.x) * 0.25 + presence.eyeGazeX * 0.08;
      const mouseY = (pointerNdcRef.current.y || state.pointer.y) * 0.2 - presence.acknowledgeWeight * 0.11;

      // Base idle / breathing / conversational hand-gesture pose targets
      const idleLUA = {
        x: 0.03 + talkGesture + lConvoW * presence.convoArmLeft.flexionRad * 0.85,
        y: 0,
        z: sign * (VRM_REST_UPPER_ARM_Z - lConvoW * (presence.convoArmLeft.abductionRad * 0.8 + 0.06) + Math.sin(time * 1.5) * 0.01),
      };
      const idleRUA = {
        x: 0.03 - talkGesture + rConvoW * presence.convoArmRight.flexionRad * 0.9,
        y: 0,
        z: -sign * (VRM_REST_UPPER_ARM_Z - rConvoW * (presence.convoArmRight.abductionRad * 0.8 + 0.08) + Math.sin(time * 1.5) * 0.01),
      };
      const idleLLA = {
        x: 0,
        y: sign * (0.06 + lConvoW * presence.convoArmLeft.elbowFlexionRad * 0.85),
        z: sign * (0.04 + lConvoW * presence.convoArmLeft.wristPitchRad * 0.4 + (isSpeaking ? Math.abs(Math.sin(time * 3.2)) * 0.04 : 0)),
      };
      const idleRLA = {
        x: 0,
        y: -sign * (0.06 + rConvoW * presence.convoArmRight.elbowFlexionRad * 0.85),
        z: -sign * (0.04 + rConvoW * presence.convoArmRight.wristPitchRad * 0.4 + (isSpeaking ? Math.abs(Math.cos(time * 3.2)) * 0.04 : 0)),
      };
      const idleLH = { x: 0, y: 0, z: 0 };
      const idleRH = { x: 0, y: 0, z: 0 };
      const idleChest = { x: presence.breathChest, y: presence.spineCounterYaw, z: presence.hipSwayRoll * 0.45 };
      const idleSpine = { x: presence.breathChest * 1.2, y: 0, z: presence.hipSwayRoll * 0.5 };
      const idleHead = {
        x: THREE.MathUtils.lerp(head?.rotation.x || 0, -mouseY, 0.1),
        y: THREE.MathUtils.lerp(head?.rotation.y || 0, mouseX, 0.1),
        z: presence.hipSwayRoll * 0.45,
      };

      // Specific Poses & Gestures targets
      let targetLUA = idleLUA;
      let targetRUA = idleRUA;
      let targetLLA = idleLLA;
      let targetRLA = idleRLA;
      let targetLH = idleLH;
      let targetRH = idleRH;
      let targetChest = idleChest;
      let targetSpine = idleSpine;
      let targetHead = idleHead;

      if (activeGesture === 'wave') {
        const waveOsc = Math.sin(time * 7.5) * 0.32;
        targetRUA = {
          x: 0.45,
          y: -sign * 0.25,
          z: sign * 0.65, // Raised arm up above shoulder!
        };
        targetRLA = {
          x: 0.1,
          y: -sign * 1.45, // Forearm bent up ~90 deg!
          z: -sign * 0.15 + waveOsc, // Waving oscillation!
        };
        targetRH = { x: 0, y: 0, z: waveOsc * 0.35 };
        targetHead = { x: 0.05, y: -0.06, z: -0.08 };
      } else if (activeGesture === 'thinking') {
        targetRUA = {
          x: 0.72, // Hand brought forward in front of chest
          y: -sign * 0.28,
          z: -sign * 0.42, // Tucked across chest
        };
        targetRLA = {
          x: 0.25,
          y: -sign * 1.95, // Forearm points up toward chin
          z: -sign * 0.2,
        };
        targetRH = { x: 0.3, y: 0, z: 0 };
        targetLUA = {
          x: 0.45,
          y: 0,
          z: sign * 0.75, // Left arm supporting lower chest
        };
        targetLLA = {
          x: 0,
          y: sign * 1.35,
          z: sign * 0.15,
        };
        targetHead = {
          x: -0.16, // Looking up thoughtfully
          y: 0.22,  // Tilted to the side
          z: -0.1,
        };
      } else if (activeGesture === 'nod') {
        const nodOsc = Math.sin(time * 6.0) * 0.24 + 0.08;
        targetHead = {
          x: nodOsc, // Emphatic nodding
          y: THREE.MathUtils.lerp(head?.rotation.y || 0, mouseX * 0.5, 0.1),
          z: 0,
        };
        targetChest = {
          x: Math.sin(time * 6.0) * 0.04,
          y: 0,
          z: 0,
        };
      } else if (activeGesture === 'hands_on_hips') {
        targetLUA = {
          x: -0.18,
          y: -sign * 0.35,
          z: sign * 0.72, // Elbows flared out to sides
        };
        targetLLA = {
          x: -0.1,
          y: sign * 1.45, // Hands on hips
          z: sign * 0.25,
        };
        targetLH = { x: 0, y: 0, z: -sign * 0.3 };
        targetRUA = {
          x: -0.18,
          y: sign * 0.35,
          z: -sign * 0.72, // Elbows flared out to sides
        };
        targetRLA = {
          x: -0.1,
          y: -sign * 1.45, // Hands on hips
          z: -sign * 0.25,
        };
        targetRH = { x: 0, y: 0, z: sign * 0.3 };
        targetChest = { x: -0.08, y: 0, z: 0 }; // Chest held proudly
        targetSpine = { x: -0.04, y: 0, z: 0 };
        targetHead = { x: -0.06, y: mouseX * 0.5, z: 0 };
      } else if (activeGesture === 'adjust_glasses') {
        targetRUA = {
          x: 0.88, // Reaching up to face
          y: -sign * 0.45,
          z: -sign * 0.25,
        };
        targetRLA = {
          x: 0.35,
          y: -sign * 2.2, // Touching bridge of glasses
          z: -sign * 0.15,
        };
        targetRH = { x: 0.3, y: 0, z: -sign * 0.2 };
        targetHead = { x: 0.1, y: -0.05, z: 0 };
      } else if (activeGesture === 'namaste_bow') {
        targetLUA = {
          x: 0.75, // Both arms forward
          y: sign * 0.35,
          z: sign * 0.42,
        };
        targetLLA = {
          x: 0.2,
          y: sign * 1.65, // Palms meet at sternum
          z: 0,
        };
        targetLH = { x: 0, y: -sign * 0.3, z: 0 };
        targetRUA = {
          x: 0.75, // Both arms forward
          y: -sign * 0.35,
          z: -sign * 0.42,
        };
        targetRLA = {
          x: 0.2,
          y: -sign * 1.65, // Palms meet at sternum
          z: 0,
        };
        targetRH = { x: 0, y: sign * 0.3, z: 0 };
        targetSpine = { x: 0.2, y: 0, z: 0 }; // Respectful forward bow
        targetChest = { x: 0.14, y: 0, z: 0 };
        targetHead = { x: 0.18, y: 0, z: 0 };
      }

      const isLeftArmDragged = manualLimbPosesRef.current.has('leftArm');
      const isRightArmDragged = manualLimbPosesRef.current.has('rightArm');
      const isLeftLegDragged = manualLimbPosesRef.current.has('leftLeg');
      const isRightLegDragged = manualLimbPosesRef.current.has('rightLeg');

      // Smoothly blend each bone towards target based on gWeight (preserving right-click dragged limbs)
      if (leftUpperArm && !isLeftArmDragged) {
        leftUpperArm.rotation.x = THREE.MathUtils.lerp(idleLUA.x, targetLUA.x, gWeight);
        leftUpperArm.rotation.y = THREE.MathUtils.lerp(idleLUA.y, targetLUA.y, gWeight);
        leftUpperArm.rotation.z = THREE.MathUtils.lerp(idleLUA.z, targetLUA.z, gWeight);
      }
      if (rightUpperArm && !isRightArmDragged) {
        rightUpperArm.rotation.x = THREE.MathUtils.lerp(idleRUA.x, targetRUA.x, gWeight);
        rightUpperArm.rotation.y = THREE.MathUtils.lerp(idleRUA.y, targetRUA.y, gWeight);
        rightUpperArm.rotation.z = THREE.MathUtils.lerp(idleRUA.z, targetRUA.z, gWeight);
      }
      if (leftLowerArm && !isLeftArmDragged) {
        leftLowerArm.rotation.x = THREE.MathUtils.lerp(idleLLA.x, targetLLA.x, gWeight);
        leftLowerArm.rotation.y = THREE.MathUtils.lerp(idleLLA.y, targetLLA.y, gWeight);
        leftLowerArm.rotation.z = THREE.MathUtils.lerp(idleLLA.z, targetLLA.z, gWeight);
      }
      if (rightLowerArm && !isRightArmDragged) {
        rightLowerArm.rotation.x = THREE.MathUtils.lerp(idleRLA.x, targetRLA.x, gWeight);
        rightLowerArm.rotation.y = THREE.MathUtils.lerp(idleRLA.y, targetRLA.y, gWeight);
        rightLowerArm.rotation.z = THREE.MathUtils.lerp(idleRLA.z, targetRLA.z, gWeight);
      }
      if (leftHand) {
        leftHand.rotation.x = THREE.MathUtils.lerp(idleLH.x, targetLH.x, gWeight);
        leftHand.rotation.y = THREE.MathUtils.lerp(idleLH.y, targetLH.y, gWeight);
        leftHand.rotation.z = THREE.MathUtils.lerp(idleLH.z, targetLH.z, gWeight);
      }
      if (rightHand) {
        rightHand.rotation.x = THREE.MathUtils.lerp(idleRH.x, targetRH.x, gWeight);
        rightHand.rotation.y = THREE.MathUtils.lerp(idleRH.y, targetRH.y, gWeight);
        rightHand.rotation.z = THREE.MathUtils.lerp(idleRH.z, targetRH.z, gWeight);
      }
      if (chest) {
        chest.rotation.x = THREE.MathUtils.lerp(idleChest.x, targetChest.x, gWeight);
        chest.rotation.z = THREE.MathUtils.lerp(idleChest.z, targetChest.z, gWeight);
      }
      if (spine) {
        spine.rotation.x = THREE.MathUtils.lerp(idleSpine.x, targetSpine.x, gWeight);
      }
      const bp = bodyPose;
      const vrmCollisionCtx = {
        root: currentVrm.scene,
        chains: limbChainsRef.current,
        headRig: headRigRef.current,
        vrm: currentVrm,
      };
      if (headRigRef.current) {
        const isDraggingHeadNow = activeDragRef.current?.chainId === 'head';
        if (manualHeadPoseRef.current) {
          applyAnatomicalHeadPose(headRigRef.current, {
            yawRad: manualHeadPoseRef.current.yawRad + (bp?.headYaw || 0),
            pitchRad:
              manualHeadPoseRef.current.pitchRad +
              (bp?.headPitch || 0) +
              (isDraggingHeadNow ? 0 : isSpeaking ? Math.sin(time * 5.0) * 0.018 : 0),
            rollRad: manualHeadPoseRef.current.rollRad || 0,
          });
        } else {
          const blendedX = THREE.MathUtils.lerp(idleHead.x, targetHead.x, gWeight) + (bp?.headPitch || 0);
          const blendedY = THREE.MathUtils.lerp(idleHead.y, targetHead.y, gWeight) + (bp?.headYaw || 0);
          const blendedZ = THREE.MathUtils.lerp(idleHead.z, targetHead.z, gWeight);
          applyAnatomicalHeadPose(headRigRef.current, {
            yawRad: blendedY,
            pitchRad: blendedX,
            rollRad: blendedZ,
          });
        }
      } else if (head) {
        head.rotation.x = THREE.MathUtils.lerp(idleHead.x, targetHead.x, gWeight);
        head.rotation.y = THREE.MathUtils.lerp(idleHead.y, targetHead.y, gWeight);
        head.rotation.z = THREE.MathUtils.lerp(idleHead.z, targetHead.z, gWeight);
      }
      // Apply custom individual bodyPose offsets on VRM humanoid bones (arms, hands, legs, sit/stand)
      if (bp) {
        if (leftUpperArm && !isLeftArmDragged && typeof bp.leftArmRaise === 'number' && Math.abs(bp.leftArmRaise) > 1e-4 && limbChainsRef.current.leftArm) {
          applyAnatomicalArmPose(
            limbChainsRef.current.leftArm,
            {
              flexionRad: Math.max(0, bp.leftArmRaise) * 0.25,
              abductionRad: bp.leftArmRaise,
              elbowFlexionRad: Math.max(0, bp.leftArmRaise) * 0.18,
            },
            vrmCollisionCtx
          );
        } else if (leftUpperArm && !isLeftArmDragged && typeof bp.leftArmRaise === 'number') {
          leftUpperArm.rotation.z -= sign * bp.leftArmRaise;
        }
        if (rightUpperArm && !isRightArmDragged && typeof bp.rightArmRaise === 'number' && Math.abs(bp.rightArmRaise) > 1e-4 && limbChainsRef.current.rightArm) {
          applyAnatomicalArmPose(
            limbChainsRef.current.rightArm,
            {
              flexionRad: Math.max(0, bp.rightArmRaise) * 0.25,
              abductionRad: bp.rightArmRaise,
              elbowFlexionRad: Math.max(0, bp.rightArmRaise) * 0.18,
            },
            vrmCollisionCtx
          );
        } else if (rightUpperArm && !isRightArmDragged && typeof bp.rightArmRaise === 'number') {
          rightUpperArm.rotation.z += sign * bp.rightArmRaise;
        }
        if (leftHand && typeof bp.leftHandCurl === 'number') {
          leftHand.rotation.x += THREE.MathUtils.clamp(bp.leftHandCurl, -0.7, 0.7);
        }
        if (rightHand && typeof bp.rightHandCurl === 'number') {
          rightHand.rotation.x += THREE.MathUtils.clamp(bp.rightHandCurl, -0.7, 0.7);
        }
        if (!headRigRef.current && head) {
          if (typeof bp.headPitch === 'number') head.rotation.x += bp.headPitch;
          if (typeof bp.headYaw === 'number') head.rotation.y += bp.headYaw;
        }
        const hips = currentVrm.humanoid.getNormalizedBoneNode("hips");
        const lUpLeg = currentVrm.humanoid.getNormalizedBoneNode("leftUpperLeg");
        const rUpLeg = currentVrm.humanoid.getNormalizedBoneNode("rightUpperLeg");
        const lLowLeg = currentVrm.humanoid.getNormalizedBoneNode("leftLowerLeg");
        const rLowLeg = currentVrm.humanoid.getNormalizedBoneNode("rightLowerLeg");
        const isSitting = bp?.stance === 'sit';
        const spread = bp?.legSpread || 0;
        if (hips) {
          if (vrmRestHipsPosYRef.current === null) {
            vrmRestHipsPosYRef.current = hips.position.y;
          }
          const restHipsY = vrmRestHipsPosYRef.current ?? 0.9;
          const targetHipsY = restHipsY + (isSitting ? -0.32 : 0);
          hips.position.y = THREE.MathUtils.lerp(hips.position.y, targetHipsY, 0.22);
        }
        if ((isSitting || Math.abs(spread) > 1e-4) && limbChainsRef.current.leftLeg && limbChainsRef.current.rightLeg) {
          if (!isLeftLegDragged) {
            applyAnatomicalLegPose(
              limbChainsRef.current.leftLeg,
              { flexionRad: isSitting ? 1.38 : 0, abductionRad: spread, kneeFlexionRad: isSitting ? 1.42 : 0 },
              vrmCollisionCtx
            );
          }
          if (!isRightLegDragged) {
            applyAnatomicalLegPose(
              limbChainsRef.current.rightLeg,
              { flexionRad: isSitting ? 1.38 : 0, abductionRad: spread, kneeFlexionRad: isSitting ? 1.42 : 0 },
              vrmCollisionCtx
            );
          }
        } else {
          if (lUpLeg && !isLeftLegDragged) {
            lUpLeg.rotation.x = THREE.MathUtils.lerp(lUpLeg.rotation.x, isSitting ? -1.35 : 0, 0.22);
            lUpLeg.rotation.z = THREE.MathUtils.lerp(lUpLeg.rotation.z, sign * spread, 0.22);
          }
          if (rUpLeg && !isRightLegDragged) {
            rUpLeg.rotation.x = THREE.MathUtils.lerp(rUpLeg.rotation.x, isSitting ? -1.35 : 0, 0.22);
            rUpLeg.rotation.z = THREE.MathUtils.lerp(rUpLeg.rotation.z, -sign * spread, 0.22);
          }
          if (lLowLeg && !isLeftLegDragged) {
            lLowLeg.rotation.x = THREE.MathUtils.lerp(lLowLeg.rotation.x, isSitting ? 1.4 : 0, 0.22);
          }
          if (rLowLeg && !isRightLegDragged) {
            rLowLeg.rotation.x = THREE.MathUtils.lerp(rLowLeg.rotation.x, isSitting ? 1.4 : 0, 0.22);
          }
        }
      } else {
        const hips = currentVrm.humanoid.getNormalizedBoneNode("hips");
        if (hips && vrmRestHipsPosYRef.current !== null) {
          hips.position.y = THREE.MathUtils.lerp(hips.position.y, vrmRestHipsPosYRef.current, 0.22);
        }
        const lUpLeg = currentVrm.humanoid.getNormalizedBoneNode("leftUpperLeg");
        const rUpLeg = currentVrm.humanoid.getNormalizedBoneNode("rightUpperLeg");
        const lLowLeg = currentVrm.humanoid.getNormalizedBoneNode("leftLowerLeg");
        const rLowLeg = currentVrm.humanoid.getNormalizedBoneNode("rightLowerLeg");
        if (lUpLeg && !isLeftLegDragged) {
          lUpLeg.rotation.x = THREE.MathUtils.lerp(lUpLeg.rotation.x, 0, 0.22);
          lUpLeg.rotation.z = THREE.MathUtils.lerp(lUpLeg.rotation.z, 0, 0.22);
        }
        if (rUpLeg && !isRightLegDragged) {
          rUpLeg.rotation.x = THREE.MathUtils.lerp(rUpLeg.rotation.x, 0, 0.22);
          rUpLeg.rotation.z = THREE.MathUtils.lerp(rUpLeg.rotation.z, 0, 0.22);
        }
        if (lLowLeg && !isLeftLegDragged) lLowLeg.rotation.x = THREE.MathUtils.lerp(lLowLeg.rotation.x, 0, 0.22);
        if (rLowLeg && !isRightLegDragged) rLowLeg.rotation.x = THREE.MathUtils.lerp(rLowLeg.rotation.x, 0, 0.22);
      }

      if (manualLimbPosesRef.current.size > 0) {
        manualLimbPosesRef.current.forEach((pose, chainId) => {
          const chain = limbChainsRef.current[chainId];
          if (!chain) return;
          chain.upper.quaternion.copy(pose.upper);
          chain.lower.quaternion.copy(pose.lower);
        });
      }
    }

    // Dynamic VRM Facial Expressions, Eye Gaze, Blinking & Lip-sync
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
      smileStrength: safeSmileStrength,
      gestureWeight: gWeight,
      activeGesture,
      time,
    });

    currentVrm.update(clampedDelta);
  });

  if (isProcedural) {
    return (
      <StandaloneProceduralCharacter
        avatarUrl={baseVrmUrl}
        isSpeaking={isSpeaking}
        emotion={emotion}
        audioAnalyser={audioAnalyser}
        coreColor={chronosCoreColor}
        lineColor={chronosLineColor}
      />
    );
  }

  if (glbScene) {
    return <primitive object={glbScene} />;
  }

  return vrm ? <primitive object={vrm.scene} /> : null;
};

function StandaloneProceduralCharacter({
  avatarUrl,
  isSpeaking,
  emotion = 'neutral',
  audioAnalyser,
  coreColor,
  lineColor,
}: {
  avatarUrl: string;
  isSpeaking: boolean;
  emotion?: string;
  audioAnalyser?: AnalyserNode | null;
  coreColor?: string;
  lineColor?: string;
}) {
  const fftRef = useRef<Uint8Array | null>(null);
  const refsRef = useRef<ProceduralCharacterRefs | null>(null);
  const [groupObj, setGroupObj] = useState<THREE.Group | null>(null);

  useEffect(() => {
    const built = buildProceduralCharacter(avatarUrl, { coreColor, lineColor });
    refsRef.current = built.refs;
    setGroupObj(built.group);
    return () => {
      disposeProceduralCharacter(built.group);
      refsRef.current = null;
      setGroupObj(null);
    };
  }, [avatarUrl, coreColor, lineColor]);

  useFrame((state) => {
    if (!refsRef.current) return;
    const t = state.clock.getElapsedTime();
    let energy = isSpeaking ? 0.42 + Math.abs(Math.sin(t * 9.5)) * 0.4 : 0.08;
    if (isSpeaking && audioAnalyser) {
      if (!fftRef.current || fftRef.current.length !== audioAnalyser.frequencyBinCount) {
        fftRef.current = new Uint8Array(audioAnalyser.frequencyBinCount);
      }
      audioAnalyser.getByteFrequencyData(fftRef.current as Uint8Array<ArrayBuffer>);
      let sum = 0;
      for (let i = 0; i < fftRef.current.length; i += 1) sum += fftRef.current[i];
      energy = Math.min(1.15, sum / (fftRef.current.length * 70));
    }
    const blinkCycle = t % 4.6;
    const blinkVal = blinkCycle > 4.44 ? Math.sin(((blinkCycle - 4.44) / 0.16) * Math.PI) : 0;
    updateProceduralCharacterFrame(refsRef.current, {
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

function RoomProps3D({
  stance,
  mode = 'none',
  whiteboardText,
  accentColor = '#22d3ee',
  feetY = -0.82,
}: {
  stance?: 'stand' | 'sit';
  mode?: 'none' | 'study-desk' | 'cafe' | 'ielts-examiner';
  whiteboardText?: string;
  accentColor?: string;
  feetY?: number;
}) {
  const showChair = stance === 'sit' || mode !== 'none';
  const showDesk = mode !== 'none';

  const boardTexture = React.useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 496, 240);
      ctx.fillStyle = accentColor;
      ctx.font = 'bold 22px monospace';
      ctx.fillText(
        mode === 'ielts-examiner'
          ? 'IELTS BAND 7.0+ BOARD'
          : mode === 'cafe'
          ? 'CAFÉ EXCHANGE NOTES'
          : 'STUDY WHITEBOARD',
        26,
        44
      );
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px sans-serif';
      const msg = (whiteboardText || '• Use concession: "Admittedly..., nevertheless..."\n• Release final /s, t, d/ consonants\n• Target 250+ words in Task 2').split('\n');
      msg.slice(0, 5).forEach((line, i) => {
        ctx.fillText(line.slice(0, 48), 26, 86 + i * 32);
      });
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [mode, whiteboardText, accentColor]);

  if (!showChair && !showDesk) return null;

  return (
    <group position={[0, feetY, 0]}>
      {showChair && (
        <group position={[0, 0.34, -0.16]}>
          {/* Seat */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.42, 0.05, 0.4]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.3} />
          </mesh>
          {/* Backrest */}
          <mesh position={[0, 0.28, -0.18]}>
            <boxGeometry args={[0.4, 0.5, 0.05]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.4} />
          </mesh>
          {/* Pedestal */}
          <mesh position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.035, 0.045, 0.34, 16]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      )}
      {showDesk && (
        <group position={[0, 0.56, 0.42]}>
          <mesh>
            <boxGeometry args={[0.96, 0.04, 0.46]} />
            <meshStandardMaterial color={mode === 'cafe' ? '#78350f' : '#1e293b'} roughness={0.45} metalness={0.25} />
          </mesh>
          <mesh position={[-0.42, -0.28, 0]}>
            <boxGeometry args={[0.04, 0.56, 0.38]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0.42, -0.28, 0]}>
            <boxGeometry args={[0.04, 0.56, 0.38]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      )}
      {showDesk && boardTexture && (
        <mesh position={[-0.68, 1.15, -0.35]} rotation={[0, 0.32, 0]}>
          <planeGeometry args={[0.92, 0.46]} />
          <meshBasicMaterial map={boardTexture} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function MultiplayerPeerScene({
  url,
  isSpeaking,
  lipSyncEnabled = true,
}: {
  url: string;
  isSpeaking: boolean;
  lipSyncEnabled?: boolean;
}) {
  const { gl } = useThree();
  const [peerRoot, setPeerRoot] = useState<THREE.Object3D | null>(null);
  const peerRef = useRef<THREE.Object3D | null>(null);
  const peerVrmRef = useRef<VRM | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.register((parser) => new VRMLoaderPlugin(parser));
    const clean = url.split('?')[0].split('#')[0];
    const candidates = clean.startsWith('/maya/') ? [clean, clean.replace(/^\/maya/, '')] : [`/maya${clean}`, clean];

    const tryLoad = (idx: number) => {
      if (!active || idx >= candidates.length) return;
      loader.load(
        candidates[idx],
        (gltf) => {
          if (!active) return;
          const vrmInst = gltf.userData?.vrm as VRM | undefined;
          const obj = vrmInst ? vrmInst.scene : gltf.scene;
          if (vrmInst) {
            VRMUtils.rotateVRM0(vrmInst);
            const lu = vrmInst.humanoid?.getNormalizedBoneNode('leftUpperArm');
            const ru = vrmInst.humanoid?.getNormalizedBoneNode('rightUpperArm');
            const ll = vrmInst.humanoid?.getNormalizedBoneNode('leftLowerArm');
            const rl = vrmInst.humanoid?.getNormalizedBoneNode('rightLowerArm');
            const lh = vrmInst.humanoid?.getNormalizedBoneNode('leftHand');
            let peerSign = 1;
            if (lu && lh) {
              lu.rotation.z = VRM_REST_UPPER_ARM_Z;
              vrmInst.update(0);
              vrmInst.scene.updateMatrixWorld(true);
              const sp = new THREE.Vector3();
              const hp = new THREE.Vector3();
              lu.getWorldPosition(sp);
              lh.getWorldPosition(hp);
              if (hp.y > sp.y) peerSign = -1;
            }
            if (lu) lu.rotation.set(0.03, 0, peerSign * VRM_REST_UPPER_ARM_Z);
            if (ru) ru.rotation.set(0.03, 0, -peerSign * VRM_REST_UPPER_ARM_Z);
            if (ll) ll.rotation.set(0, peerSign * 0.06, peerSign * 0.04);
            if (rl) rl.rotation.set(0, -peerSign * 0.06, -peerSign * 0.04);
            vrmInst.update(0);
            peerVrmRef.current = vrmInst;
          } else {
            relaxGlbArmsToSides(obj, GLB_TARGET_ARM_DOWN_RAD);
          }
          obj.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(obj);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);
          const scale = size.y > 0.01 ? 1.55 / size.y : 1;
          obj.scale.setScalar(scale);
          obj.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
          peerRef.current = obj;
          setPeerRoot(obj);
        },
        undefined,
        () => tryLoad(idx + 1)
      );
    };
    tryLoad(0);

    return () => {
      active = false;
      if (peerRef.current) {
        safeDisposeObject(peerRef.current, gl);
        peerRef.current = null;
      }
      peerVrmRef.current = null;
      setPeerRoot(null);
    };
  }, [url, gl]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (peerVrmRef.current) {
      peerVrmRef.current.expressionManager?.setValue(
        'aa',
        lipSyncEnabled && isSpeaking ? Math.abs(Math.sin(t * 10)) * 0.45 : 0
      );
      peerVrmRef.current.update(Math.min(delta, 0.05));
    }
    if (peerRef.current) {
      peerRef.current.rotation.y = -0.25 + (isSpeaking ? Math.sin(t * 3.5) * 0.05 : 0);
    }
  });

  return peerRoot ? <primitive object={peerRoot} /> : null;
}

function HolographicHUD({ color = '#00ffcc' }: { color?: string }) {
  const hudRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (hudRef.current) {
      hudRef.current.position.y = 0.05 + Math.sin(clock.getElapsedTime() * 1.2) * 0.008;
      hudRef.current.rotation.y = -0.28 + Math.cos(clock.getElapsedTime() * 0.8) * 0.02;
    }
  });

  return (
    <group ref={hudRef} position={[0.34, 0.05, -0.05]} rotation={[0, -0.28, 0]}>
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[0.28, 0.38]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.07}
          side={THREE.DoubleSide}
        />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[new THREE.PlaneGeometry(0.28, 0.38)]} />
        <lineBasicMaterial color={color} transparent opacity={0.35} />
      </lineSegments>
      <mesh position={[0, 0.12, 0.002]}>
        <ringGeometry args={[0.025, 0.028, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// Main Export Component with Hologram Backdrop
const VrmMaya = ({
  mayaUrl,
  isSpeaking,
  audioAnalyser,
  lipSyncEnabled = true,
  lipSyncIntensity = 'balanced',
  smileStrength,
  blinkFrequency,
  emotion,
  backdropId,
  conversationTurnCount = 0,
  accessories,
  clothingColor,
  hairColor,
  eyeColor,
  chronosLineColor,
  chronosCoreColor,
  bodyPose,
  roomPropMode = 'none',
  whiteboardText,
  peerAvatarUrl,
  peerIsSpeaking = false,
  peerName,
  peerSubtitle,
  facialHairStyle,
  facialHairColor,
  avatarCustomization,
  lowPowerMode,
  userTier = 'free',
  showWatermarkForTiers = ['free'],
  compact = false,
  activeGesture = 'idle',
  lightingPreset = 'studio',
  cameraShot = 'portrait',
  resetViewNonce: externalResetViewNonce = 0,
  hideBuiltInOverlays = false,
  enterARRef,
  onSelectAvatar,
  onOpenSettings,
}: VrmMayaProps) => {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [vrmKey, setVrmKey] = useState<number>(0);
  const [canvasKey, setCanvasKey] = useState<number>(0);
  const [orbitTarget, setOrbitTarget] = useState<[number, number, number]>([0, 0.55, 0]);
  const [feetY, setFeetY] = useState<number>(-0.82);
  const [resetPoseNonce, setResetPoseNonce] = useState<number>(0);
  const [localResetViewNonce, setLocalResetViewNonce] = useState<number>(0);
  const cameraAnimCancelRef = useRef<(() => void) | null>(null);
  const combinedResetViewNonce = externalResetViewNonce + localResetViewNonce;

  useEffect(() => {
    if (!enterARRef) return;
    enterARRef.current = () => {
      try {
        store.enterAR();
      } catch (err) {
        console.warn('[XR] Unable to enter AR:', err);
      }
    };
    return () => {
      enterARRef.current = null;
    };
  }, [enterARRef]);

  useEffect(() => {
    if (!externalResetViewNonce) return;
    setResetPoseNonce((n) => n + 1);
  }, [externalResetViewNonce]);
  const [dragState, setDragState] = useState<{ activeLimbLabel: string | null; hasManualPose: boolean }>({
    activeLimbLabel: null,
    hasManualPose: false,
  });
  const isProceduralAvatar = isProceduralAvatarUrl(mayaUrl);
  const effectiveBackdropId = backdropId || getAvatarPresetById(mayaUrl)?.backdropId || 'hologram';
  const activeLightingId = normalizeLightingPresetId(lightingPreset);
  const activeLightingObj = AVATAR_STAGE_LIGHTING_PRESETS[activeLightingId];

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);
  }, [mayaUrl?.split('#')[0]]);

  useEffect(() => {
    const handleVrmChange = () => {
      setLoading(true);
      setErrorMsg(null);
      setVrmKey(prev => prev + 1);
    };
    window.addEventListener('vrm-changed', handleVrmChange);
    return () => window.removeEventListener('vrm-changed', handleVrmChange);
  }, []);

  const theme = {
    boardroom: {
      bgGrad: 'from-slate-900 via-slate-950 to-slate-950',
      radialGlow: 'border-amber-400/15 bg-slate-800/35 blur-[90px]',
      lightColor: '#fff7ed',
      secondLight: '#cbd5e1',
      ambientIntensity: 1.65,
      directionalIntensity: 2.2,
      gridColor: 'transparent',
      borderAccent: 'border-amber-400/25 shadow-slate-950/60',
      textAccent: 'text-amber-300',
    },
    hologram: {
      bgGrad: 'from-cyan-950/20 via-teal-900/10 to-transparent',
      radialGlow: 'border-cyan-500/10 bg-cyan-500/5 blur-[80px]',
      lightColor: '#00ffcc',
      secondLight: '#3b82f6',
      ambientIntensity: 1.5,
      directionalIntensity: 2.0,
      gridColor: 'rgba(0,255,204,0.06)',
      borderAccent: 'border-cyan-400/20 shadow-cyan-500/10',
      textAccent: 'text-cyan-400',
    },
    zen: {
      bgGrad: 'from-amber-950/10 via-rose-900/10 to-transparent',
      radialGlow: 'border-pink-500/15 bg-pink-500/5 blur-[90px]',
      lightColor: '#ffd1dc',
      secondLight: '#f59e0b',
      ambientIntensity: 1.8,
      directionalIntensity: 1.5,
      gridColor: 'rgba(255,183,197,0.04)',
      borderAccent: 'border-pink-400/20 shadow-pink-500/10',
      textAccent: 'text-pink-400',
    },
    cyberpunk: {
      bgGrad: 'from-fuchsia-950/30 via-indigo-950/20 to-transparent',
      radialGlow: 'border-fuchsia-500/20 bg-fuchsia-500/10 blur-[100px]',
      lightColor: '#f43f5e',
      secondLight: '#8b5cf6',
      ambientIntensity: 1.3,
      directionalIntensity: 2.5,
      gridColor: 'rgba(236,72,153,0.08)',
      borderAccent: 'border-fuchsia-400/20 shadow-fuchsia-500/10',
      textAccent: 'text-fuchsia-400',
    },
    library: {
      bgGrad: 'from-stone-900/40 via-amber-950/20 to-transparent',
      radialGlow: 'border-amber-600/10 bg-amber-600/5 blur-[80px]',
      lightColor: '#fbbf24',
      secondLight: '#78350f',
      ambientIntensity: 1.2,
      directionalIntensity: 2.0,
      gridColor: 'rgba(217,119,6,0.04)',
      borderAccent: 'border-amber-400/20 shadow-amber-500/10',
      textAccent: 'text-amber-400',
    },
  }[effectiveBackdropId] || {
    bgGrad: 'from-cyan-950/20 via-teal-900/10 to-transparent',
    radialGlow: 'border-cyan-500/10 bg-cyan-500/5 blur-[80px]',
    lightColor: '#00ffcc',
    secondLight: '#3b82f6',
    ambientIntensity: 1.5,
    directionalIntensity: 2.0,
    gridColor: 'rgba(0,255,204,0.06)',
    borderAccent: 'border-cyan-400/20 shadow-cyan-500/10',
    textAccent: 'text-cyan-400',
  };

  return (
    <div
      data-lipsync={lipSyncEnabled ? 'on' : 'off'}
      data-lipsync-intensity={lipSyncIntensity}
      className={`w-full h-full flex-1 relative flex items-center justify-center bg-gradient-to-b ${theme.bgGrad} overflow-hidden`}
    >
      {/* Dynamic Grid Background */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: 0.8,
          backgroundImage: `linear-gradient(to right, ${theme.gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${theme.gridColor} 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse 75% 70% at 50% 50%, #000 70%, transparent 100%)',
        }}
      />
      
      {/* Radial neon glow rings behind avatar */}
      <div className={`absolute w-[600px] h-[600px] rounded-full border ${theme.radialGlow} pointer-events-none animate-pulse`} />
 
      <div className={`relative w-full h-full flex-1 bg-black/25 backdrop-blur-sm overflow-hidden flex flex-col justify-center items-center`}>
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 gap-3 text-cyan-300">
            <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
            <p className="text-sm font-medium">Loading companion avatar...</p>
          </div>
        )}
 
        {errorMsg ? (
          <div className="p-6 text-center max-w-lg space-y-4 z-20 overflow-y-auto max-h-[90vh]">
            <div className="w-14 h-14 bg-cyan-500/10 border border-cyan-400/30 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-cyan-500/20">
              <Sparkles className="w-7 h-7 text-cyan-400" />
            </div>
            <h3 className="text-xl font-bold text-white tracking-tight">Select a Preconfigured Avatar</h3>
            <p className="text-xs sm:text-sm text-cyan-300/80 leading-relaxed">
              Choose from 10 high-fidelity avatars below, or load the instant neural hologram core.
            </p>

            {/* Quick-Access Grid of Preconfigured Avatars */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-left">
              {AVATAR_PRESET_OPTIONS.slice(0, 6).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setLoading(true);
                    onSelectAvatar?.(preset.id, preset.backdropId);
                    setVrmKey((prev) => prev + 1);
                  }}
                  className="p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-cyan-400/30 hover:border-cyan-400 transition-all flex flex-col justify-between group active:scale-95 shadow-md hover:shadow-cyan-500/20 cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className="w-3 h-3 rounded-full border border-white/30"
                      style={{ backgroundColor: preset.swatchHex }}
                    />
                    <span className="text-[8px] font-mono uppercase px-1 py-0.5 rounded bg-white/10 text-cyan-200">
                      {preset.badge}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white truncate group-hover:text-cyan-300">
                    {preset.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">
                    {preset.subtitle}
                  </div>
                </button>
              ))}
            </div>

            {/* Quick Actions: Instant Aether Hologram, Retry, and Settings */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setLoading(true);
                  onSelectAvatar?.("procedural://neural-orb", "hologram");
                  setVrmKey((prev) => prev + 1);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 hover:brightness-110 shadow-lg shadow-cyan-500/30 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Launch Aether (Neural Hologram)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setLoading(true);
                  setVrmKey((prev) => prev + 1);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>

              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 transition-all active:scale-95 cursor-pointer"
                >
                  All Settings
                </button>
              )}
            </div>

            {/* Collapsible Custom Avatar (VRoid Studio) Guide for advanced users */}
            <details className="mt-4 pt-3 border-t border-white/10 text-left text-xs text-slate-400 cursor-pointer">
              <summary className="hover:text-cyan-300 font-medium select-none">Want to import a custom character from VRoid Studio?</summary>
              <div className="mt-2 p-3 bg-slate-950/80 rounded-xl border border-white/10 text-[11px] text-cyan-200/80 space-y-1">
                <p>1. Export your custom model as <strong>.vrm</strong> in VRoid Studio (free desktop app).</p>
                <p>2. Click <strong>Upload .VRM / .GLB</strong> in Settings or the avatar picker.</p>
                <p>3. Your custom avatar saves to your local browser database automatically.</p>
              </div>
            </details>
          </div>
        ) : (
          <>
            {!compact && !hideBuiltInOverlays && (
            <div className="absolute top-4 right-4 z-50">
              <button 
                onClick={() => store.enterAR()}
                className="bg-cyan-600/90 hover:bg-cyan-500 text-white px-4 py-2 rounded-full font-medium shadow-lg backdrop-blur-sm border border-cyan-400/30 transition-colors flex items-center gap-2 text-sm"
              >
                Enter AR
              </button>
            </div>
            )}
            <WebGLErrorBoundary
              onRetry={() => {
                globalContextLost = false;
                setCanvasKey((prev) => prev + 1);
                setVrmKey((prev) => prev + 1);
              }}
              onFallbackOrb={() => {
                globalContextLost = false;
                onSelectAvatar?.("procedural://neural-orb", "hologram");
                setCanvasKey((prev) => prev + 1);
              }}
            >
              <Canvas
              key={canvasKey}
              className="w-full h-full"
              style={{ width: '100%', height: '100%' }}
              dpr={[1, 1.75]}
              performance={{ min: 0.5 }}
              gl={{
                powerPreference: "high-performance",
                antialias: true,
                preserveDrawingBuffer: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.02,
                outputColorSpace: THREE.SRGBColorSpace,
              }}
              onCreated={({ gl }) => {
                const dom = gl.domElement;
                const onContextLost = (e: Event) => {
                  e.preventDefault();
                  globalContextLost = true;
                  console.warn("[WebGL] Context lost handled gracefully. Preventing context abort.");
                };
                const onContextRestored = () => {
                  console.info("[WebGL] Context restored. Refreshing Canvas...");
                  setTimeout(() => {
                    globalContextLost = false;
                    setCanvasKey((prev) => prev + 1);
                  }, 250);
                };
                dom.addEventListener("webglcontextlost", onContextLost, false);
                dom.addEventListener("webglcontextrestored", onContextRestored, false);
              }}
            >
              <XR store={store}>
                <PerspectiveCamera makeDefault position={[0, 0.25, 2.5]} fov={36} />
                <OrbitControls 
              makeDefault
              enablePan={false}
              enableZoom={true} 
              onStart={() => {
                cameraAnimCancelRef.current?.();
              }}
              mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY }}
              maxDistance={6.0}
              minDistance={0.55}
              maxPolarAngle={Math.PI / 1.65} 
              minPolarAngle={Math.PI / 2.8}
              target={orbitTarget}
            />
            
            <StageLightingRig
              lightingPreset={activeLightingId}
              fallbackRimColor={theme.lightColor || '#93c5fd'}
            />
            <GroundedStageFloor
              y={feetY}
              accentColor={activeLightingObj.auraAccent}
              isSpeaking={isSpeaking}
              visible={!isProceduralAvatar}
            />
            <HolographicHUD color={effectiveBackdropId === 'boardroom' ? '#d4af37' : (chronosLineColor || theme.lightColor)} />
            <RoomProps3D
              stance={bodyPose?.stance}
              mode={roomPropMode}
              whiteboardText={whiteboardText}
              accentColor={chronosLineColor || theme.lightColor}
              feetY={feetY}
            />

            <group position={peerAvatarUrl ? [-0.44, 0, 0] : [0, 0, 0]}>
              <VRMScene
                key={`${vrmKey}-${mayaUrl.split('#')[0]}`}
                mayaUrl={mayaUrl}
                isSpeaking={isSpeaking}
                audioAnalyser={audioAnalyser}
                lipSyncEnabled={lipSyncEnabled}
                lipSyncIntensity={lipSyncIntensity}
                smileStrength={smileStrength}
                blinkFrequency={blinkFrequency}
                emotion={emotion}
                accessories={accessories}
                clothingColor={clothingColor}
                hairColor={hairColor}
                eyeColor={eyeColor}
                chronosLineColor={chronosLineColor}
                chronosCoreColor={chronosCoreColor}
                bodyPose={bodyPose}
                facialHairStyle={facialHairStyle}
                facialHairColor={facialHairColor}
                avatarCustomization={avatarCustomization}
                lowPowerMode={lowPowerMode}
                activeGesture={activeGesture}
                lightingPreset={activeLightingId}
                cameraShot={cameraShot}
                resetPoseNonce={resetPoseNonce}
                resetViewNonce={combinedResetViewNonce}
                onDragStateChange={setDragState}
                onLoaded={() => setLoading(false)}
                onFrameFaceTarget={(faceY) => setOrbitTarget([0, faceY, 0])}
                onFrameFeetY={(nextFeetY) => setFeetY(nextFeetY)}
                cameraAnimCancelRef={cameraAnimCancelRef}
                onError={(msg) => {
                  setLoading(false);
                  setErrorMsg(msg);
                }}
              />
            </group>

            {peerAvatarUrl && (
              <group position={[0.48, 0, 0]}>
                <MultiplayerPeerScene
                  url={peerAvatarUrl}
                  isSpeaking={peerIsSpeaking}
                  lipSyncEnabled={lipSyncEnabled}
                />
              </group>
            )}
              </XR>
            </Canvas>
            </WebGLErrorBoundary>
            {showWatermarkForTiers.includes(userTier) && (
              <div className="absolute bottom-2 right-3 z-10 pointer-events-none select-none px-2 py-0.5 rounded-md bg-black/40 border border-cyan-400/20 backdrop-blur-sm text-[10px] font-mono tracking-wider text-cyan-300/75 shadow-sm">
                Made with Maya Studio
              </div>
            )}
          </>
        )}
 
        {/* Floating Hologram Indicator badge */}
        {!errorMsg && !loading && (
          <>
            {!compact && !hideBuiltInOverlays && (
              <>
                <div className={`absolute top-4 left-4 bg-black/60 backdrop-blur-md rounded-xl px-4 py-2 flex items-center gap-2 border border-cyan-400/20 shadow-xl z-10`}>
                  <div className={`w-2.5 h-2.5 rounded-full ${isSpeaking ? "bg-emerald-400 animate-ping" : "bg-cyan-400"}`} />
                  <span className="text-white text-xs font-semibold uppercase tracking-wider">
                    {isSpeaking ? "Speaking" : "Active"}
                  </span>
                </div>
                <EmotionBadge 
                  emotion={emotion || 'neutral'} 
                  conversationTurnCount={conversationTurnCount || 0}
                />
              </>
            )}
            {!isProceduralAvatar && !compact && (dragState.activeLimbLabel || dragState.hasManualPose) && (
              <div className="absolute bottom-3 right-4 z-30 flex flex-col items-end gap-1.5 pointer-events-auto">
                {dragState.activeLimbLabel && (
                  <div className="px-3 py-1 rounded-full backdrop-blur-md border text-[11px] font-mono shadow-lg select-none bg-emerald-500/20 border-emerald-400/60 text-emerald-200 font-semibold">
                    Dragging {dragState.activeLimbLabel}
                  </div>
                )}
                {dragState.hasManualPose && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetPoseNonce((n) => n + 1);
                      setLocalResetViewNonce((n) => n + 1);
                    }}
                    className="px-3 py-1.5 rounded-full bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/60 text-amber-200 text-[11px] font-mono font-bold shadow-lg backdrop-blur-md transition cursor-pointer"
                    title="Reset dragged limbs and camera view back to natural posture"
                  >
                    ↺ Reset Pose & View
                  </button>
                )}
              </div>
            )}
            {!isProceduralAvatar && compact && dragState.hasManualPose && (
              <button
                type="button"
                onClick={() => setResetPoseNonce((n) => n + 1)}
                className="absolute top-2 right-2 z-30 px-2 py-0.5 rounded-full bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/60 text-amber-200 text-[10px] font-mono font-bold shadow backdrop-blur-md transition cursor-pointer"
                title="Reset dragged limbs back to natural posture"
              >
                ↺ Reset
              </button>
            )}
            {peerAvatarUrl && peerSubtitle && (
              <div className="absolute top-28 right-4 max-w-xs z-20 px-3 py-2 rounded-xl bg-slate-950/85 border border-cyan-400/40 backdrop-blur-md text-xs shadow-xl">
                <div className="text-[10px] font-mono font-bold text-cyan-300 uppercase">
                  {peerName || 'Partner'} (Live Translated)
                </div>
                <div className="text-white mt-0.5">{peerSubtitle}</div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default VrmMaya;
