"use client";

import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRM, VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";
import * as THREE from "three";
import { Loader2, Info, Sparkles, RefreshCw } from "lucide-react";
import { getCustomVrmFromDB } from "@/lib/vrm-storage";
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from "@/lib/avatar-presets";
import { getAnimatedQuaternionBoneNames } from "@/lib/glb-animation-utils";
import type { AvatarBodyPose } from "@/lib/types";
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

type VrmMayaProps = {
  mayaUrl: string; // File path or identifier (e.g., "/avatars/companion.vrm")
  isSpeaking: boolean;
  audioAnalyser?: AnalyserNode | null;
  smileStrength?: number;
  blinkFrequency?: number;
  emotion?: 'neutral' | 'happy' | 'thinking' | 'surprised' | 'empathetic';
  backdropId?: 'hologram' | 'zen' | 'cyberpunk' | 'library';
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
  lowPowerMode?: boolean;
  userTier?: 'free' | 'pro' | 'ultra';
  showWatermarkForTiers?: ('free' | 'pro' | 'ultra')[];
  activeGesture?: AvatarGesture;
  onSelectAvatar?: (mayaUrl: string, backdropId?: 'hologram' | 'zen' | 'cyberpunk' | 'library') => void;
  onOpenSettings?: () => void;
};

// Scene component to load and animate VRM, GLB (Realistic Humans / Robots / Cyber / Sculptures), and Procedural AI Orbs
const VRMScene = ({
  mayaUrl,
  isSpeaking,
  audioAnalyser,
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
  lowPowerMode,
  activeGesture = 'idle',
  onLoaded,
  onError,
  onFrameFaceTarget,
}: VrmMayaProps & {
  onLoaded: () => void;
  onError: (err: string) => void;
  onFrameFaceTarget?: (faceY: number) => void;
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
  const glbMorphMeshesRef = useRef<THREE.Mesh[]>([]);
  const audioDataArrayRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const orbGroupRef = useRef<THREE.Group | null>(null);
  const orbInnerRef = useRef<THREE.Mesh | null>(null);
  const orbShellRef = useRef<THREE.Mesh | null>(null);
  const orbRing1Ref = useRef<THREE.Mesh | null>(null);
  const orbRing2Ref = useRef<THREE.Mesh | null>(null);
  const orbRing3Ref = useRef<THREE.Mesh | null>(null);
  const smoothedPointerRef = useRef({ x: 0, y: 0 });
  const armSignRef = useRef<number>(1);
  const gestureWeightRef = useRef<number>(0);
  const fullViewDistRef = useRef<number>(2.5);
  const faceTargetYRef = useRef<number>(0);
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
  const isProceduralOrb = baseVrmUrl === "procedural://neural-orb";
  const isProceduralChronos = baseVrmUrl === "procedural://quantum-chronos";
  const isProcedural = isProceduralOrb || isProceduralChronos;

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

        persp.position.set(0, faceY * 0.45, dist);
        persp.lookAt(0, faceY, 0);
        onFrameFaceTarget?.(faceY);
        if (controls && typeof controls.update === 'function') {
          controls.target?.set(0, faceY, 0);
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

        const clean = url.startsWith("/") ? url : `/${url}`;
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
                if (nodeName === "mixamorighead" || nodeName === "head") {
                  glbHeadBoneRef.current = obj;
                }
                if (nodeName === "mixamorigneck" || nodeName === "neck") {
                  glbNeckBoneRef.current = obj;
                }
              });

              // Style-specific framing, scale, and posture setup
              if (currentUrl.includes("realistic-michelle")) {
                // Relax T-pose arms down naturally on Mixamo rig
                const leftArm = root.getObjectByName("mixamorig:LeftArm");
                const rightArm = root.getObjectByName("mixamorig:RightArm");
                const leftForeArm = root.getObjectByName("mixamorig:LeftForeArm");
                const rightForeArm = root.getObjectByName("mixamorig:RightForeArm");
                if (leftArm) leftArm.rotateX(1.18);
                if (rightArm) rightArm.rotateX(1.18);
                if (leftForeArm) leftForeArm.rotateZ(0.18);
                if (rightForeArm) rightForeArm.rotateZ(-0.18);
                root.position.set(0, -1.29, 0);
              } else if (currentUrl.includes("realistic-soldier")) {
                root.scale.setScalar(0.98);
                const head = glbHeadBoneRef.current || root.getObjectByName("mixamorigHead") || root.getObjectByName("mixamorig:Head");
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
                    new THREE.CylinderGeometry(8.6, 8.1, 4.8, 36, 1, false, -Math.PI * 0.23, Math.PI * 0.46),
                    visorMat
                  );
                  visor.position.set(0, 6.0, 4.2);
                  faceRig.add(visor);

                  // Satin Titanium Visor Brow & Chin Trim
                  const bezelMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color("#94a3b8"),
                    metalness: 0.9,
                    roughness: 0.2,
                  });
                  const browTrim = new THREE.Mesh(
                    new THREE.CylinderGeometry(8.72, 8.72, 0.22, 36, 1, true, -Math.PI * 0.235, Math.PI * 0.47),
                    bezelMat
                  );
                  browTrim.position.set(0, 8.42, 4.2);
                  faceRig.add(browTrim);

                  // 2. Sleek Futuristic Cyber-Optic Eyes (tapered horizontal light bars)
                  const eyeMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color("#7dd3fc"),
                    emissive: new THREE.Color("#0ea5e9"),
                    emissiveIntensity: 2.8,
                    roughness: 0.1,
                    metalness: 0.2,
                  });
                  const eyeGeo = new THREE.CapsuleGeometry(0.26, 1.3, 8, 16);

                  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
                  leftEye.name = "nexus_eye_left";
                  leftEye.scale.set(1.0, 1.0, 0.28);
                  leftEye.rotation.set(0, 0.24, Math.PI / 2 + 0.08);
                  leftEye.position.set(2.35, 6.65, 12.35);
                  faceRig.add(leftEye);

                  const rightEye = new THREE.Mesh(eyeGeo, eyeMat.clone());
                  rightEye.name = "nexus_eye_right";
                  rightEye.scale.set(1.0, 1.0, 0.28);
                  rightEye.rotation.set(0, -0.24, Math.PI / 2 - 0.08);
                  rightEye.position.set(-2.35, 6.65, 12.35);
                  faceRig.add(rightEye);

                  // 3. Subtle Micro-LED Brow Sensor Slit
                  const statusMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color("#38bdf8"),
                    emissive: new THREE.Color("#0284c7"),
                    emissiveIntensity: 2.0,
                  });
                  const statusSlit = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 1.1, 6, 12), statusMat);
                  statusSlit.name = "nexus_status_jewel";
                  statusSlit.rotation.z = Math.PI / 2;
                  statusSlit.position.set(0, 7.95, 12.75);
                  faceRig.add(statusSlit);

                  // 4. Sleek 5-Bar Voice Equalizer Arc (replaces boxy smile)
                  const mouthGroup = new THREE.Group();
                  mouthGroup.name = "nexus_mouth_group";
                  mouthGroup.position.set(0, 4.45, 12.55);

                  const mouthMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color("#7dd3fc"),
                    emissive: new THREE.Color("#0ea5e9"),
                    emissiveIntensity: 2.4,
                    roughness: 0.15,
                  });

                  const eqOffsets = [
                    { x: -1.1, h: 0.18, z: -0.1 },
                    { x: -0.55, h: 0.34, z: -0.03 },
                    { x: 0, h: 0.48, z: 0 },
                    { x: 0.55, h: 0.34, z: -0.03 },
                    { x: 1.1, h: 0.18, z: -0.1 },
                  ];
                  eqOffsets.forEach((bar, idx) => {
                    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, bar.h, 6, 12), mouthMat);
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
              const rArm = root.getObjectByName("mixamorigRightArm") || root.getObjectByName("mixamorig:RightArm") || root.getObjectByName("RightArm");
              const rForeArm = root.getObjectByName("mixamorigRightForeArm") || root.getObjectByName("mixamorig:RightForeArm") || root.getObjectByName("RightForeArm");
              const lArm = root.getObjectByName("mixamorigLeftArm") || root.getObjectByName("mixamorig:LeftArm") || root.getObjectByName("LeftArm");
              const lForeArm = root.getObjectByName("mixamorigLeftForeArm") || root.getObjectByName("mixamorig:LeftForeArm") || root.getObjectByName("LeftForeArm");
              const armBaseQuats: Record<string, THREE.Quaternion> = {};
              if (rArm) armBaseQuats.rightArm = rArm.quaternion.clone();
              if (rForeArm) armBaseQuats.rightForeArm = rForeArm.quaternion.clone();
              if (lArm) armBaseQuats.leftArm = lArm.quaternion.clone();
              if (lForeArm) armBaseQuats.leftForeArm = lForeArm.quaternion.clone();
              glbArmBaseQuatsRef.current = armBaseQuats;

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
                } else {
                  glbAnimatedQuatBonesRef.current = new Set();
                }
              }

              frameObjectInFullView(root, currentUrl.includes("sculpt-bust") ? 1.45 : 1.26);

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
              leftUpperArm.rotation.z = 1.18;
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

            if (leftUpperArm) leftUpperArm.rotation.set(0.08, 0, sign * 1.18);
            if (rightUpperArm) rightUpperArm.rotation.set(0.08, 0, -sign * 1.18);
            if (leftLowerArm) leftLowerArm.rotation.set(0, sign * 0.15, sign * 0.08);
            if (rightLowerArm) rightLowerArm.rotation.set(0, -sign * 0.15, -sign * 0.08);
            vrmInstance.update(0);

            // Auto-frame the full VRM avatar cleanly in the viewport
            vrmRef.current = vrmInstance;
            vrmInstance.scene.position.set(0, 0, 0);
            frameObjectInFullView(vrmInstance.scene, 1.24);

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

      tryNextUrl(0);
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

  // Handle 3D Accessories and Optional Custom Hair, Eye & Clothing Color across ALL Avatar Types (VRM and GLB)
  useEffect(() => {
    // 1. Optional Custom Hair, Eye & Clothing Tint (for VRM & GLB) with original-color caching for Reset
    const applyColorTinting = (rootScene: any) => {
      if (!rootScene) return;
      const effectiveHairColor = hairColor || getAvatarPresetById(mayaUrl)?.defaultHairColor;
      rootScene.traverse((child: any) => {
        if (!child.isMesh || !child.material) return;
        const meshName = (child.name || '').toLowerCase();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((mat: any) => {
          if (!mat) return;
          const label = `${(mat.name || '').toLowerCase()} ${meshName}`;
          if (!mat.userData) mat.userData = {};
          if (mat.color && !mat.userData.__origColor) {
            mat.userData.__origColor = mat.color.clone();
          }
          if (mat.uniforms?.litFactor?.value && !mat.userData.__origLit) {
            mat.userData.__origLit = mat.uniforms.litFactor.value.clone();
          }
          const setTint = (hex: string) => {
            if (mat.color && typeof mat.color.set === 'function') mat.color.set(hex);
            if (mat.uniforms?.litFactor?.value && typeof mat.uniforms.litFactor.value.set === 'function') {
              mat.uniforms.litFactor.value.set(hex);
            }
          };
          const restoreOrig = () => {
            if (mat.userData.__origColor && mat.color) mat.color.copy(mat.userData.__origColor);
            if (mat.userData.__origLit && mat.uniforms?.litFactor?.value) {
              mat.uniforms.litFactor.value.copy(mat.userData.__origLit);
            }
          };

          const isSkinOrFace =
            /\b(skin|face|mouth|lip|teeth|tongue|flesh|head)\b/.test(label) &&
            !label.includes('hair') &&
            !label.includes('outfit');
          const isHair =
            /(hair|kami|fur|bangs|ponytail|eyebrow|beard|mustache)/.test(label);
          const isEye =
            /(eye|iris|pupil)/.test(label) && !label.includes('brow') && !label.includes('lash');
          const isClothing =
            !isSkinOrFace &&
            !isHair &&
            !isEye &&
            /(wear|huku|cloth|outfit|top|jacket|shirt|suit|coat|pants|dress|skirt|shoe|boot|hoodie|sleeve|torso|vest|uniform|armor|body)/.test(label);

          if (isClothing) {
            if (clothingColor) setTint(clothingColor);
            else restoreOrig();
          } else if (isHair) {
            if (effectiveHairColor) setTint(effectiveHairColor);
            else restoreOrig();
          } else if (isEye) {
            if (eyeColor) setTint(eyeColor);
            else restoreOrig();
          }
        });
      });
    };

    if (vrm?.scene) applyColorTinting(vrm.scene);
    if (glbSceneRef.current) applyColorTinting(glbSceneRef.current);

    // 2. Head, Neck & Hand Bone Resolution (VRM humanoid or GLB skeletal armature)
    const headBone =
      vrm?.humanoid?.getNormalizedBoneNode("head") ||
      glbHeadBoneRef.current ||
      glbSceneRef.current?.getObjectByName("mixamorigHead") ||
      glbSceneRef.current?.getObjectByName("mixamorig:Head") ||
      glbSceneRef.current?.getObjectByName("Head");

    const neckBone =
      vrm?.humanoid?.getNormalizedBoneNode("neck") ||
      vrm?.humanoid?.getNormalizedBoneNode("chest") ||
      glbSceneRef.current?.getObjectByName("mixamorigNeck") ||
      glbSceneRef.current?.getObjectByName("mixamorig:Neck") ||
      glbSceneRef.current?.getObjectByName("Neck") ||
      glbSceneRef.current?.getObjectByName("mixamorigSpine2") ||
      headBone;

    const leftRingBone =
      vrm?.humanoid?.getNormalizedBoneNode("leftRingProximal") ||
      vrm?.humanoid?.getNormalizedBoneNode("leftRingIntermediate") ||
      vrm?.humanoid?.getNormalizedBoneNode("leftHand") ||
      glbSceneRef.current?.getObjectByName("mixamorigLeftHandRing1") ||
      glbSceneRef.current?.getObjectByName("mixamorig:LeftHandRing1") ||
      glbSceneRef.current?.getObjectByName("mixamorigLeftHand") ||
      glbSceneRef.current?.getObjectByName("LeftHandRing1") ||
      glbSceneRef.current?.getObjectByName("LeftHand");

    if (!headBone) return;

    // Remove existing accessories cleanly from head, neck and ring finger
    const existingHead = headBone.children.filter((c: any) => c.name && c.name.startsWith("acc_"));
    existingHead.forEach((c: any) => headBone.remove(c));
    if (neckBone && neckBone !== headBone) {
      const existingNeck = neckBone.children.filter((c: any) => c.name && c.name.startsWith("acc_"));
      existingNeck.forEach((c: any) => neckBone.remove(c));
    }
    if (leftRingBone) {
      const existingRing = leftRingBone.children.filter((c: any) => c.name && c.name.startsWith("acc_"));
      existingRing.forEach((c: any) => leftRingBone.remove(c));
    }

    const accList = accessories || [];
    if (accList.length === 0) return;

    // Coordinate scale multiplier depending on model skeleton units
    const s = baseVrmUrl.includes("cyber-xbot")
      ? 100
      : baseVrmUrl.includes("robot-expressive")
      ? 6.5
      : 1.0;

    // A. Cyberpunk Holographic HUD Visor
    if (accList.includes("cyber_visor")) {
      const visorGroup = new THREE.Group();
      visorGroup.name = "acc_cyber_visor";
      const glassMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#00ffff"),
        emissive: new THREE.Color("#00e5ff"),
        emissiveIntensity: 1.2,
        transparent: true,
        opacity: 0.78,
        roughness: 0.08,
        metalness: 0.85,
      });
      const visorShield = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.045 * s, 0.015 * s), glassMat);
      visorShield.position.set(0, 0.05 * s, 0.108 * s);
      const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#0f172a"), metalness: 0.9, roughness: 0.2 });
      const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.015 * s, 0.02 * s, 0.09 * s), frameMat);
      templeL.position.set(0.09 * s, 0.05 * s, 0.06 * s);
      const templeR = new THREE.Mesh(new THREE.BoxGeometry(0.015 * s, 0.02 * s, 0.09 * s), frameMat);
      templeR.position.set(-0.09 * s, 0.05 * s, 0.06 * s);
      visorGroup.add(visorShield, templeL, templeR);
      headBone.add(visorGroup);
    }

    // B. Floating Celestial Angelic Halo
    if (accList.includes("angelic_halo")) {
      const haloGroup = new THREE.Group();
      haloGroup.name = "acc_angelic_halo";
      const haloMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#fbbf24"),
        emissive: new THREE.Color("#f59e0b"),
        emissiveIntensity: 2.2,
        metalness: 0.92,
        roughness: 0.12,
      });
      const haloMesh = new THREE.Mesh(new THREE.TorusGeometry(0.12 * s, 0.012 * s, 16, 64), haloMat);
      haloMesh.rotation.x = Math.PI / 2 + 0.12;
      haloMesh.position.set(0, 0.24 * s, -0.02 * s);
      haloGroup.add(haloMesh);
      headBone.add(haloGroup);
    }

    // C. Studio Monitor Headphones
    if (accList.includes("studio_headphones")) {
      const hpGroup = new THREE.Group();
      hpGroup.name = "acc_studio_headphones";
      const bandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#1e293b"), metalness: 0.85, roughness: 0.3 });
      const cupMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#0ea5e9"),
        emissive: new THREE.Color("#0284c7"),
        emissiveIntensity: 0.6,
        metalness: 0.75,
        roughness: 0.2,
      });
      const cushionMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#090d16"), roughness: 0.9 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.108 * s, 0.014 * s, 12, 32, Math.PI), bandMat);
      band.position.set(0, 0.065 * s, 0);
      hpGroup.add(band);
      [-1, 1].forEach((side) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038 * s, 0.038 * s, 0.025 * s, 32), cupMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(side * 0.108 * s, 0.035 * s, 0);
        const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.04 * s, 0.012 * s, 32), cushionMat);
        cushion.rotation.z = Math.PI / 2;
        cushion.position.set(side * 0.095 * s, 0.035 * s, 0);
        hpGroup.add(cup, cushion);
      });
      headBone.add(hpGroup);
    }

    // D. Holographic Cyber Antennas / Cat Ears
    if (accList.includes("cat_ears")) {
      const earsGroup = new THREE.Group();
      earsGroup.name = "acc_cat_ears";
      const baseMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#0f172a"), metalness: 0.85, roughness: 0.2 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#ec4899"),
        emissive: new THREE.Color("#f43f5e"),
        emissiveIntensity: 2.2,
      });
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.032 * s, 0.08 * s, 4), baseMat);
        ear.position.set(side * 0.075 * s, 0.17 * s, -0.01 * s);
        ear.rotation.z = -side * 0.25;
        ear.rotation.y = Math.PI / 4;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018 * s, 0.035 * s, 4), glowMat);
        tip.position.set(side * 0.086 * s, 0.20 * s, -0.01 * s);
        tip.rotation.z = -side * 0.25;
        tip.rotation.y = Math.PI / 4;
        earsGroup.add(ear, tip);
      });
      headBone.add(earsGroup);
    }

    // E. Cyber Samurai Oni Mask
    if (accList.includes("oni_mask")) {
      const maskGroup = new THREE.Group();
      maskGroup.name = "acc_oni_mask";
      const armorMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#1e1e24"), metalness: 0.8, roughness: 0.25 });
      const ledMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#ef4444"),
        emissive: new THREE.Color("#dc2626"),
        emissiveIntensity: 2.2,
      });
      const chinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.11 * s, 0.065 * s, 0.05 * s), armorMat);
      chinGuard.position.set(0, -0.045 * s, 0.095 * s);
      const ventL = new THREE.Mesh(new THREE.BoxGeometry(0.035 * s, 0.008 * s, 0.01 * s), ledMat);
      ventL.position.set(0.03 * s, -0.045 * s, 0.122 * s);
      const ventR = new THREE.Mesh(new THREE.BoxGeometry(0.035 * s, 0.008 * s, 0.01 * s), ledMat);
      ventR.position.set(-0.03 * s, -0.045 * s, 0.122 * s);
      maskGroup.add(chinGuard, ventL, ventR);
      headBone.add(maskGroup);
    }

    // F. Steampunk Brass & Leather Goggles
    if (accList.includes("steampunk_goggles")) {
      const gogGroup = new THREE.Group();
      gogGroup.name = "acc_steampunk_goggles";
      const brassMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#d97706"), metalness: 0.88, roughness: 0.28 });
      const lensMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#10b981"),
        emissive: new THREE.Color("#059669"),
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.85,
      });
      [-1, 1].forEach((side) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026 * s, 0.007 * s, 16, 32), brassMat);
        rim.position.set(side * 0.042 * s, 0.115 * s, 0.082 * s);
        rim.rotation.x = -0.25;
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.024 * s, 32), lensMat);
        lens.position.set(side * 0.042 * s, 0.115 * s, 0.084 * s);
        lens.rotation.x = -0.25;
        gogGroup.add(rim, lens);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.025 * s, 0.008 * s, 0.008 * s), brassMat);
      bridge.position.set(0, 0.115 * s, 0.082 * s);
      bridge.rotation.x = -0.25;
      gogGroup.add(bridge);
      headBone.add(gogGroup);
    }

    // G. Titanium Wireframe Spectacles
    if (accList.includes("glasses")) {
      const specGroup = new THREE.Group();
      specGroup.name = "acc_glasses";
      const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#334155"), metalness: 0.9, roughness: 0.2 });
      const glassMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#e2e8f0"), transparent: true, opacity: 0.35, roughness: 0.05 });
      [-1, 1].forEach((side) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026 * s, 0.003 * s, 12, 32), frameMat);
        rim.position.set(side * 0.042 * s, 0.048 * s, 0.098 * s);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.024 * s, 32), glassMat);
        lens.position.set(side * 0.042 * s, 0.048 * s, 0.098 * s);
        specGroup.add(rim, lens);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.025 * s, 0.003 * s, 0.003 * s), frameMat);
      bridge.position.set(0, 0.048 * s, 0.098 * s);
      specGroup.add(bridge);
      headBone.add(specGroup);
    }

    // H. Victorian Executive Top Hat
    if (accList.includes("top_hat")) {
      const hatGroup = new THREE.Group();
      hatGroup.name = "acc_top_hat";
      const hatMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#0f172a"), roughness: 0.4 });
      const ribbonMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#dc2626"), roughness: 0.3 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.14 * s, 0.01 * s, 32), hatMat);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * s, 0.09 * s, 0.13 * s, 32), hatMat);
      crown.position.y = 0.07 * s;
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.096 * s, 0.096 * s, 0.025 * s, 32), ribbonMat);
      ribbon.position.y = 0.018 * s;
      hatGroup.add(brim, crown, ribbon);
      hatGroup.position.set(0, 0.17 * s, -0.01 * s);
      hatGroup.rotation.x = -0.12;
      headBone.add(hatGroup);
    }

    // --- Hats & Headwear Styles ---
    if (accList.includes("fedora_hat")) {
      const fedoraGroup = new THREE.Group();
      fedoraGroup.name = "acc_fedora_hat";
      const feltMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#1e293b"), roughness: 0.7 });
      const bandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#0f172a"), roughness: 0.3 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.145 * s, 0.145 * s, 0.008 * s, 32), feltMat);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.082 * s, 0.094 * s, 0.085 * s, 32), feltMat);
      crown.position.y = 0.045 * s;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * s, 0.095 * s, 0.02 * s, 32), bandMat);
      band.position.y = 0.012 * s;
      fedoraGroup.add(brim, crown, band);
      fedoraGroup.position.set(0, 0.15 * s, 0.01 * s);
      fedoraGroup.rotation.x = -0.08;
      headBone.add(fedoraGroup);
    }

    if (accList.includes("beanie_hat")) {
      const beanieGroup = new THREE.Group();
      beanieGroup.name = "acc_beanie_hat";
      const knitMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#334155"), roughness: 0.9 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.106 * s, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), knitMat);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.098 * s, 0.018 * s, 16, 32), knitMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.02 * s;
      beanieGroup.add(dome, cuff);
      beanieGroup.position.set(0, 0.075 * s, -0.015 * s);
      headBone.add(beanieGroup);
    }

    if (accList.includes("baseball_cap")) {
      const capGroup = new THREE.Group();
      capGroup.name = "acc_baseball_cap";
      const capMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#0284c7"), roughness: 0.6 });
      const visorMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#0f172a"), roughness: 0.4 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.104 * s, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12 * s, 0.008 * s, 0.09 * s), visorMat);
      visor.position.set(0, 0.025 * s, 0.125 * s);
      visor.rotation.x = -0.15;
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.012 * s, 16, 16), visorMat);
      button.position.y = 0.105 * s;
      capGroup.add(dome, visor, button);
      capGroup.position.set(0, 0.07 * s, -0.01 * s);
      headBone.add(capGroup);
    }

    if (accList.includes("beret_hat")) {
      const beretGroup = new THREE.Group();
      beretGroup.name = "acc_beret_hat";
      const woolMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#831843"), roughness: 0.85 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.125 * s, 0.095 * s, 0.032 * s, 32), woolMat);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.004 * s, 0.004 * s, 0.015 * s, 8), woolMat);
      tip.position.y = 0.022 * s;
      beretGroup.add(disc, tip);
      beretGroup.position.set(0.025 * s, 0.145 * s, -0.01 * s);
      beretGroup.rotation.z = -0.28;
      beretGroup.rotation.x = -0.1;
      headBone.add(beretGroup);
    }

    if (accList.includes("cowboy_hat")) {
      const cbGroup = new THREE.Group();
      cbGroup.name = "acc_cowboy_hat";
      const leatherMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#78350f"), roughness: 0.65 });
      const bandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#d97706"), metalness: 0.6, roughness: 0.3 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.165 * s, 0.165 * s, 0.008 * s, 32), leatherMat);
      brim.scale.set(1.15, 1, 1.35);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.09 * s, 0.1 * s, 32), leatherMat);
      crown.position.y = 0.05 * s;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.092 * s, 0.092 * s, 0.018 * s, 32), bandMat);
      band.position.y = 0.012 * s;
      cbGroup.add(brim, crown, band);
      cbGroup.position.set(0, 0.145 * s, 0);
      cbGroup.rotation.x = -0.05;
      headBone.add(cbGroup);
    }

    if (accList.includes("royal_crown")) {
      const crownGroup = new THREE.Group();
      crownGroup.name = "acc_royal_crown";
      const goldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#eab308"), metalness: 0.95, roughness: 0.15 });
      const rubyMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#dc2626"), emissive: new THREE.Color("#b91c1c"), emissiveIntensity: 1.5, roughness: 0.1 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.098 * s, 0.098 * s, 0.025 * s, 32, 1, true), goldMat);
      crownGroup.add(ring);
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI * 2) / 6;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.018 * s, 0.045 * s, 4), goldMat);
        spike.position.set(Math.cos(angle) * 0.098 * s, 0.035 * s, Math.sin(angle) * 0.098 * s);
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.008 * s, 16, 16), rubyMat);
        gem.position.set(Math.cos(angle) * 0.099 * s, 0.012 * s, Math.sin(angle) * 0.099 * s);
        crownGroup.add(spike, gem);
      }
      crownGroup.position.set(0, 0.155 * s, 0);
      headBone.add(crownGroup);
    }

    if (accList.includes("tiara")) {
      const tiaraGroup = new THREE.Group();
      tiaraGroup.name = "acc_tiara";
      const silverMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f1f5f9"), metalness: 0.95, roughness: 0.1 });
      const gemMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#38bdf8"), emissive: new THREE.Color("#0284c7"), emissiveIntensity: 2.0 });
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.095 * s, 0.005 * s, 8, 32, Math.PI * 0.65), silverMat);
      arch.rotation.x = Math.PI / 2 + 0.35;
      arch.rotation.z = -Math.PI * 0.325;
      tiaraGroup.add(arch);
      for (let i = -2; i <= 2; i++) {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.008 * s, (0.035 - Math.abs(i) * 0.006) * s, 4), silverMat);
        spire.position.set(i * 0.024 * s, (0.018 - Math.abs(i) * 0.003) * s, 0.096 * s);
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.005 * s, 12, 12), gemMat);
        gem.position.set(i * 0.024 * s, (0.032 - Math.abs(i) * 0.006) * s, 0.097 * s);
        tiaraGroup.add(spire, gem);
      }
      tiaraGroup.position.set(0, 0.12 * s, 0);
      headBone.add(tiaraGroup);
    }

    if (accList.includes("wizard_hat")) {
      const wizGroup = new THREE.Group();
      wizGroup.name = "acc_wizard_hat";
      const feltMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#312e81"), roughness: 0.75 });
      const runeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#fbbf24"), emissive: new THREE.Color("#f59e0b"), emissiveIntensity: 1.8 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.165 * s, 0.165 * s, 0.008 * s, 32), feltMat);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.095 * s, 0.28 * s, 32), feltMat);
      cone.position.set(0, 0.14 * s, -0.02 * s);
      cone.rotation.x = -0.15;
      const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.03 * s, 0.006 * s, 12, 16), runeMat);
      buckle.position.set(0, 0.02 * s, 0.096 * s);
      wizGroup.add(brim, cone, buckle);
      wizGroup.position.set(0, 0.155 * s, -0.01 * s);
      headBone.add(wizGroup);
    }

    // --- Masks & Face Wraps Styles ---
    if (accList.includes("stealth_mask")) {
      const smGroup = new THREE.Group();
      smGroup.name = "acc_stealth_mask";
      const fabricMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#18181b"), roughness: 0.85 });
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.11 * s, 0.075 * s, 0.06 * s), fabricMat);
      mask.position.set(0, -0.038 * s, 0.092 * s);
      smGroup.add(mask);
      headBone.add(smGroup);
    }

    if (accList.includes("gas_mask")) {
      const gmGroup = new THREE.Group();
      gmGroup.name = "acc_gas_mask";
      const rubberMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#27272a"), roughness: 0.7 });
      const filterMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#eab308"), metalness: 0.8, roughness: 0.3 });
      const facepiece = new THREE.Mesh(new THREE.BoxGeometry(0.09 * s, 0.08 * s, 0.07 * s), rubberMat);
      facepiece.position.set(0, -0.035 * s, 0.092 * s);
      [-1, 1].forEach((side) => {
        const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * s, 0.025 * s, 0.025 * s, 24), filterMat);
        canister.rotation.z = Math.PI / 2;
        canister.position.set(side * 0.06 * s, -0.045 * s, 0.105 * s);
        gmGroup.add(canister);
      });
      gmGroup.add(facepiece);
      headBone.add(gmGroup);
    }

    if (accList.includes("masquerade_mask")) {
      const mqGroup = new THREE.Group();
      mqGroup.name = "acc_masquerade_mask";
      const maskMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f8fafc"), metalness: 0.4, roughness: 0.2 });
      const goldTrim = new THREE.MeshStandardMaterial({ color: new THREE.Color("#eab308"), metalness: 0.9, roughness: 0.2 });
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.14 * s, 0.05 * s, 0.015 * s), maskMat);
      shield.position.set(0, 0.045 * s, 0.098 * s);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.01 * s, 16, 16), goldTrim);
      gem.position.set(0, 0.075 * s, 0.102 * s);
      mqGroup.add(shield, gem);
      headBone.add(mqGroup);
    }

    if (accList.includes("cyber_respirator")) {
      const crGroup = new THREE.Group();
      crGroup.name = "acc_cyber_respirator";
      const techMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#09090b"), metalness: 0.85, roughness: 0.25 });
      const glowMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#06b6d4"), emissive: new THREE.Color("#0891b2"), emissiveIntensity: 2.2 });
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * s, 0.045 * s, 0.05 * s, 6), techMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(0, -0.045 * s, 0.115 * s);
      [-1, 1].forEach((side) => {
        const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.012 * s, 0.008 * s, 0.04 * s), glowMat);
        conduit.position.set(side * 0.035 * s, -0.045 * s, 0.115 * s);
        crGroup.add(conduit);
      });
      crGroup.add(core);
      headBone.add(crGroup);
    }

    if (accList.includes("ninja_veil")) {
      const nvGroup = new THREE.Group();
      nvGroup.name = "acc_ninja_veil";
      const veilMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#111827"), roughness: 0.9 });
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.088 * s, 0.115 * s, 0.11 * s, 32, 1, true), veilMat);
      drape.position.set(0, -0.06 * s, 0.035 * s);
      nvGroup.add(drape);
      headBone.add(nvGroup);
    }

    // --- Eyewear & Shades Styles ---
    if (accList.includes("aviator_shades")) {
      const avGroup = new THREE.Group();
      avGroup.name = "acc_aviator_shades";
      const goldFrameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#eab308"), metalness: 0.95, roughness: 0.15 });
      const darkLensMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#09090b"), metalness: 0.8, roughness: 0.1, transparent: true, opacity: 0.85 });
      [-1, 1].forEach((side) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026 * s, 0.0025 * s, 12, 32), goldFrameMat);
        rim.scale.set(1.1, 1.25, 1);
        rim.position.set(side * 0.042 * s, 0.045 * s, 0.098 * s);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.025 * s, 32), darkLensMat);
        lens.scale.set(1.1, 1.25, 1);
        lens.position.set(side * 0.042 * s, 0.045 * s, 0.098 * s);
        avGroup.add(rim, lens);
      });
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.065 * s, 0.003 * s, 0.003 * s), goldFrameMat);
      topBar.position.set(0, 0.065 * s, 0.099 * s);
      avGroup.add(topBar);
      headBone.add(avGroup);
    }

    if (accList.includes("matrix_sunglasses")) {
      const matGroup = new THREE.Group();
      matGroup.name = "acc_matrix_sunglasses";
      const blackLens = new THREE.MeshStandardMaterial({ color: new THREE.Color("#020617"), roughness: 0.05, metalness: 0.9 });
      [-1, 1].forEach((side) => {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.038 * s, 0.016 * s, 0.005 * s), blackLens);
        lens.position.set(side * 0.042 * s, 0.048 * s, 0.099 * s);
        matGroup.add(lens);
      });
      headBone.add(matGroup);
    }

    if (accList.includes("retro_round_shades")) {
      const rkGroup = new THREE.Group();
      rkGroup.name = "acc_retro_round_shades";
      const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#d97706"), metalness: 0.7, roughness: 0.3 });
      const amberLens = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f59e0b"), transparent: true, opacity: 0.8, roughness: 0.1 });
      [-1, 1].forEach((side) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024 * s, 0.003 * s, 12, 32), frameMat);
        rim.position.set(side * 0.042 * s, 0.048 * s, 0.098 * s);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.023 * s, 32), amberLens);
        lens.position.set(side * 0.042 * s, 0.048 * s, 0.098 * s);
        rkGroup.add(rim, lens);
      });
      headBone.add(rkGroup);
    }

    if (accList.includes("vr_headset")) {
      const vrGroup = new THREE.Group();
      vrGroup.name = "acc_vr_headset";
      const vrMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#0f172a"), metalness: 0.85, roughness: 0.2 });
      const ledMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#10b981"), emissive: new THREE.Color("#059669"), emissiveIntensity: 2.0 });
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.165 * s, 0.075 * s, 0.065 * s), vrMat);
      visor.position.set(0, 0.045 * s, 0.115 * s);
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.09 * s, 0.006 * s, 0.005 * s), ledMat);
      ledBar.position.set(0, 0.045 * s, 0.148 * s);
      vrGroup.add(visor, ledBar);
      headBone.add(vrGroup);
    }

    if (accList.includes("monocle")) {
      const monoGroup = new THREE.Group();
      monoGroup.name = "acc_monocle";
      const goldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#eab308"), metalness: 0.95, roughness: 0.15 });
      const lensMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#e0f2fe"), transparent: true, opacity: 0.45, roughness: 0.05 });
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.025 * s, 0.003 * s, 12, 32), goldMat);
      rim.position.set(0.042 * s, 0.048 * s, 0.098 * s);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.024 * s, 32), lensMat);
      lens.position.set(0.042 * s, 0.048 * s, 0.098 * s);
      monoGroup.add(rim, lens);
      headBone.add(monoGroup);
    }

    // --- 3D Facial Hair for Men Avatars ---
    if (accList.includes("facial_full_beard") || facialHairStyle === "full_beard") {
      const beardGroup = new THREE.Group();
      beardGroup.name = "acc_facial_full_beard";
      const bColor = facialHairColor || hairColor || "#d4af37";
      const beardMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(bColor), roughness: 0.85 });
      const jawBeard = new THREE.Mesh(new THREE.TorusGeometry(0.078 * s, 0.028 * s, 12, 32, Math.PI * 0.9), beardMat);
      jawBeard.rotation.x = Math.PI / 2 + 0.35;
      jawBeard.position.set(0, -0.045 * s, 0.045 * s);
      const chinTuft = new THREE.Mesh(new THREE.SphereGeometry(0.038 * s, 16, 16), beardMat);
      chinTuft.position.set(0, -0.068 * s, 0.088 * s);
      const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.065 * s, 0.015 * s, 0.02 * s), beardMat);
      mustache.position.set(0, -0.018 * s, 0.098 * s);
      beardGroup.add(jawBeard, chinTuft, mustache);
      headBone.add(beardGroup);
    }

    if (accList.includes("facial_stubble") || facialHairStyle === "stubble") {
      const stubbleGroup = new THREE.Group();
      stubbleGroup.name = "acc_facial_stubble";
      const sColor = facialHairColor || hairColor || "#d4af37";
      const stubbleMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(sColor), roughness: 0.95 });
      const jawBand = new THREE.Mesh(new THREE.TorusGeometry(0.076 * s, 0.012 * s, 8, 32, Math.PI * 0.85), stubbleMat);
      jawBand.rotation.x = Math.PI / 2 + 0.35;
      jawBand.position.set(0, -0.045 * s, 0.045 * s);
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.055 * s, 0.008 * s, 0.012 * s), stubbleMat);
      stache.position.set(0, -0.018 * s, 0.096 * s);
      stubbleGroup.add(jawBand, stache);
      headBone.add(stubbleGroup);
    }

    if (accList.includes("facial_goatee") || facialHairStyle === "goatee") {
      const goateeGroup = new THREE.Group();
      goateeGroup.name = "acc_facial_goatee";
      const gColor = facialHairColor || hairColor || "#d4af37";
      const goateeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(gColor), roughness: 0.85 });
      const chinTuft = new THREE.Mesh(new THREE.ConeGeometry(0.025 * s, 0.055 * s, 12), goateeMat);
      chinTuft.rotation.x = -Math.PI;
      chinTuft.position.set(0, -0.07 * s, 0.092 * s);
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.05 * s, 0.012 * s, 0.018 * s), goateeMat);
      stache.position.set(0, -0.018 * s, 0.098 * s);
      goateeGroup.add(chinTuft, stache);
      headBone.add(goateeGroup);
    }

    if (accList.includes("facial_mustache") || facialHairStyle === "mustache") {
      const mustGroup = new THREE.Group();
      mustGroup.name = "acc_facial_mustache";
      const mColor = facialHairColor || hairColor || "#d4af37";
      const mustMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(mColor), roughness: 0.85 });
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(new THREE.TorusGeometry(0.02 * s, 0.006 * s, 8, 16, Math.PI * 0.6), mustMat);
        wing.position.set(side * 0.022 * s, -0.018 * s, 0.098 * s);
        wing.rotation.z = side * 0.45;
        mustGroup.add(wing);
      });
      headBone.add(mustGroup);
    }

    if (accList.includes("facial_chinstrap") || facialHairStyle === "chinstrap") {
      const csGroup = new THREE.Group();
      csGroup.name = "acc_facial_chinstrap";
      const cColor = facialHairColor || hairColor || "#d4af37";
      const csMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(cColor), roughness: 0.85 });
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.078 * s, 0.012 * s, 12, 32, Math.PI * 0.85), csMat);
      strap.rotation.x = Math.PI / 2 + 0.35;
      strap.position.set(0, -0.048 * s, 0.045 * s);
      csGroup.add(strap);
      headBone.add(csGroup);
    }

    // --- Earrings & Piercings Styles ---
    if (accList.includes("silver_hoops")) {
      const shGroup = new THREE.Group();
      shGroup.name = "acc_silver_hoops";
      const silverMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#e2e8f0"), metalness: 0.95, roughness: 0.1 });
      [-1, 1].forEach((side) => {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.014 * s, 0.0025 * s, 12, 24), silverMat);
        hoop.position.set(side * 0.098 * s, 0.018 * s, 0.008 * s);
        shGroup.add(hoop);
      });
      headBone.add(shGroup);
    }

    if (accList.includes("gold_hoops")) {
      const ghGroup = new THREE.Group();
      ghGroup.name = "acc_gold_hoops";
      const goldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f59e0b"), metalness: 0.95, roughness: 0.15 });
      [-1, 1].forEach((side) => {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.013 * s, 0.0035 * s, 12, 24), goldMat);
        hoop.position.set(side * 0.098 * s, 0.018 * s, 0.008 * s);
        ghGroup.add(hoop);
      });
      headBone.add(ghGroup);
    }

    if (accList.includes("diamond_studs")) {
      const dsGroup = new THREE.Group();
      dsGroup.name = "acc_diamond_studs";
      const diaMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#e0f2fe"),
        emissive: new THREE.Color("#bae6fd"),
        emissiveIntensity: 0.8,
        roughness: 0.05,
        metalness: 0.1,
        transparent: true,
        opacity: 0.95,
      });
      const prongMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f1f5f9"), metalness: 0.95, roughness: 0.1 });
      [-1, 1].forEach((side) => {
        const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.0055 * s, 1), diaMat);
        stone.position.set(side * 0.098 * s, 0.018 * s, 0.008 * s);
        const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.004 * s, 0.004 * s, 0.003 * s, 6), prongMat);
        prong.rotation.z = Math.PI / 2;
        prong.position.set(side * 0.097 * s, 0.018 * s, 0.008 * s);
        dsGroup.add(stone, prong);
      });
      headBone.add(dsGroup);
    }

    if (accList.includes("cyber_studs")) {
      const studGroup = new THREE.Group();
      studGroup.name = "acc_cyber_studs";
      const ledMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#06b6d4"), emissive: new THREE.Color("#0891b2"), emissiveIntensity: 2.5 });
      [-1, 1].forEach((side) => {
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * s, 0.006 * s, 0.004 * s, 6), ledMat);
        stud.rotation.z = Math.PI / 2;
        stud.position.set(side * 0.098 * s, 0.02 * s, 0.008 * s);
        studGroup.add(stud);
      });
      headBone.add(studGroup);
    }

    if (accList.includes("crystal_dangle")) {
      const cdGroup = new THREE.Group();
      cdGroup.name = "acc_crystal_dangle";
      const gemMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#10b981"), emissive: new THREE.Color("#059669"), emissiveIntensity: 1.5 });
      [-1, 1].forEach((side) => {
        const drop = new THREE.Mesh(new THREE.ConeGeometry(0.006 * s, 0.025 * s, 6), gemMat);
        drop.rotation.x = Math.PI;
        drop.position.set(side * 0.098 * s, -0.008 * s, 0.008 * s);
        cdGroup.add(drop);
      });
      headBone.add(cdGroup);
    }

    if (accList.includes("elf_ears")) {
      const elfGroup = new THREE.Group();
      elfGroup.name = "acc_elf_ears";
      const skinMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#fed7aa"), roughness: 0.6 });
      [-1, 1].forEach((side) => {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.015 * s, 0.055 * s, 8), skinMat);
        tip.position.set(side * 0.105 * s, 0.055 * s, -0.035 * s);
        tip.rotation.z = -side * 0.65;
        tip.rotation.x = -0.3;
        elfGroup.add(tip);
      });
      headBone.add(elfGroup);
    }

    // --- Necklaces & Chains (Attached to neckBone) ---
    if (accList.includes("christian_cross_necklace") && neckBone) {
      const crossNeckGroup = new THREE.Group();
      crossNeckGroup.name = "acc_christian_cross_necklace";
      const goldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f59e0b"), metalness: 0.95, roughness: 0.15 });
      const chain = new THREE.Mesh(new THREE.TorusGeometry(0.108 * s, 0.0035 * s, 12, 48, Math.PI * 1.3), goldMat);
      chain.rotation.x = Math.PI / 2 + 0.35;
      chain.position.set(0, neckBone === headBone ? -0.12 * s : 0.01 * s, 0.02 * s);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.006 * s, 0.038 * s, 0.004 * s), goldMat);
      crossV.position.set(0, neckBone === headBone ? -0.21 * s : -0.08 * s, 0.075 * s);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.024 * s, 0.006 * s, 0.004 * s), goldMat);
      crossH.position.set(0, neckBone === headBone ? -0.20 * s : -0.07 * s, 0.075 * s);
      crossNeckGroup.add(chain, crossV, crossH);
      neckBone.add(crossNeckGroup);
    }

    if (accList.includes("gold_cuban_chain") && neckBone) {
      const chainGroup = new THREE.Group();
      chainGroup.name = "acc_gold_cuban_chain";
      const goldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f59e0b"), metalness: 0.95, roughness: 0.15 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105 * s, 0.01 * s, 12, 48, Math.PI * 1.3), goldMat);
      ring.rotation.x = Math.PI / 2 + 0.35;
      ring.position.set(0, neckBone === headBone ? -0.12 * s : 0.01 * s, 0.02 * s);
      chainGroup.add(ring);
      neckBone.add(chainGroup);
    }

    if (accList.includes("silver_rope_chain") && neckBone) {
      const ropeGroup = new THREE.Group();
      ropeGroup.name = "acc_silver_rope_chain";
      const silverMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#e2e8f0"), metalness: 0.95, roughness: 0.15 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11 * s, 0.007 * s, 12, 48, Math.PI * 1.3), silverMat);
      ring.rotation.x = Math.PI / 2 + 0.35;
      ring.position.set(0, neckBone === headBone ? -0.12 * s : 0.01 * s, 0.02 * s);
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.014 * s, 0.025 * s, 0.003 * s), silverMat);
      tag.position.set(0, neckBone === headBone ? -0.21 * s : -0.08 * s, 0.075 * s);
      ropeGroup.add(ring, tag);
      neckBone.add(ropeGroup);
    }

    if (accList.includes("pearl_necklace") && neckBone) {
      const pearlGroup = new THREE.Group();
      pearlGroup.name = "acc_pearl_necklace";
      const pearlMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#ffffff"), metalness: 0.2, roughness: 0.15 });
      for (let i = 0; i < 22; i++) {
        const angle = -Math.PI * 0.15 + (i / 21) * Math.PI * 1.3;
        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.007 * s, 16, 16), pearlMat);
        pearl.position.set(Math.cos(angle) * 0.095 * s, (neckBone === headBone ? -0.11 * s : 0.02 * s) - Math.sin(angle) * 0.02 * s, Math.sin(angle) * 0.095 * s);
        pearlGroup.add(pearl);
      }
      neckBone.add(pearlGroup);
    }

    if (accList.includes("cyber_choker") && neckBone) {
      const chkGroup = new THREE.Group();
      chkGroup.name = "acc_cyber_choker";
      const darkMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#09090b"), roughness: 0.4 });
      const ledMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#06b6d4"), emissive: new THREE.Color("#0891b2"), emissiveIntensity: 2.5 });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.082 * s, 0.085 * s, 0.02 * s, 32, 1, true), darkMat);
      band.position.set(0, neckBone === headBone ? -0.09 * s : 0.025 * s, 0);
      const node = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * s, 0.008 * s, 0.006 * s, 6), ledMat);
      node.rotation.x = Math.PI / 2;
      node.position.set(0, neckBone === headBone ? -0.09 * s : 0.025 * s, 0.085 * s);
      chkGroup.add(band, node);
      neckBone.add(chkGroup);
    }

    if (accList.includes("amulet_talisman") && neckBone) {
      const amGroup = new THREE.Group();
      amGroup.name = "acc_amulet_talisman";
      const cordMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#451a03"), roughness: 0.9 });
      const goldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#d97706"), metalness: 0.9, roughness: 0.2 });
      const gemMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#38bdf8"), emissive: new THREE.Color("#0284c7"), emissiveIntensity: 2.0 });
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.108 * s, 0.004 * s, 8, 32, Math.PI * 1.3), cordMat);
      cord.rotation.x = Math.PI / 2 + 0.35;
      cord.position.set(0, neckBone === headBone ? -0.12 * s : 0.01 * s, 0.02 * s);
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * s, 0.018 * s, 0.004 * s, 24), goldMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.set(0, neckBone === headBone ? -0.21 * s : -0.08 * s, 0.075 * s);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.007 * s, 12, 12), gemMat);
      gem.position.set(0, neckBone === headBone ? -0.21 * s : -0.08 * s, 0.078 * s);
      amGroup.add(cord, coin, gem);
      neckBone.add(amGroup);
    }

    // --- Rings & Jewelry (Attached to leftRingBone) ---
    if (accList.includes("diamond_engagement_ring") && leftRingBone) {
      const ringGroup = new THREE.Group();
      ringGroup.name = "acc_diamond_engagement_ring";
      const platMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f1f5f9"), metalness: 0.95, roughness: 0.1 });
      const diaMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#e0f2fe"),
        emissive: new THREE.Color("#bae6fd"),
        emissiveIntensity: 0.9,
        roughness: 0.05,
        metalness: 0.1,
        transparent: true,
        opacity: 0.95,
      });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.009 * s, 0.0018 * s, 16, 32), platMat);
      const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.0045 * s, 1), diaMat);
      stone.position.set(0, 0.0105 * s, 0);
      ringGroup.add(band, stone);
      const isHandRoot = !leftRingBone.name.toLowerCase().includes("ring");
      ringGroup.position.set(isHandRoot ? 0.04 * s : 0, isHandRoot ? -0.075 * s : 0.008 * s, isHandRoot ? 0.005 * s : 0);
      leftRingBone.add(ringGroup);
    }

    if (accList.includes("wedding_band_platinum") && leftRingBone) {
      const wbGroup = new THREE.Group();
      wbGroup.name = "acc_wedding_band_platinum";
      const platMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f1f5f9"), metalness: 0.95, roughness: 0.1 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.009 * s, 0.0022 * s, 16, 32), platMat);
      wbGroup.add(band);
      const isHandRoot = !leftRingBone.name.toLowerCase().includes("ring");
      wbGroup.position.set(isHandRoot ? 0.04 * s : 0, isHandRoot ? -0.075 * s : 0.008 * s, isHandRoot ? 0.005 * s : 0);
      leftRingBone.add(wbGroup);
    }

    if (accList.includes("wedding_band_gold") && leftRingBone) {
      const wbGoldGroup = new THREE.Group();
      wbGoldGroup.name = "acc_wedding_band_gold";
      const goldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f59e0b"), metalness: 0.95, roughness: 0.15 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.009 * s, 0.0022 * s, 16, 32), goldMat);
      wbGoldGroup.add(band);
      const isHandRoot = !leftRingBone.name.toLowerCase().includes("ring");
      wbGoldGroup.position.set(isHandRoot ? 0.04 * s : 0, isHandRoot ? -0.075 * s : 0.008 * s, isHandRoot ? 0.005 * s : 0);
      leftRingBone.add(wbGoldGroup);
    }

    // --- Auras & Crown Styles ---
    if (accList.includes("laurel_wreath")) {
      const wreathGroup = new THREE.Group();
      wreathGroup.name = "acc_laurel_wreath";
      const goldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#fbbf24"), metalness: 0.92, roughness: 0.2 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.098 * s, 0.0035 * s, 8, 32, Math.PI * 1.4), goldMat);
      ring.rotation.x = Math.PI / 2 + 0.25;
      ring.rotation.z = -Math.PI * 0.2;
      wreathGroup.add(ring);
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const angle = (Math.floor(i / 2) / 5) * Math.PI * 0.6;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.006 * s, 0.022 * s, 4), goldMat);
        leaf.position.set(side * Math.cos(angle) * 0.098 * s, 0.015 * s + Math.sin(angle) * 0.015 * s, Math.sin(angle) * 0.098 * s);
        leaf.rotation.z = -side * 0.5;
        wreathGroup.add(leaf);
      }
      wreathGroup.position.set(0, 0.11 * s, 0.02 * s);
      headBone.add(wreathGroup);
    }
  }, [vrm, glbScene, mayaUrl, accessories, clothingColor, hairColor, eyeColor, facialHairStyle, facialHairColor]);
  const startTimeRef = useRef(0);
  
  useEffect(() => {
    startTimeRef.current = performance.now();
  }, []);

  // Animation Loop (Breathing, Blinking, Head tracking, Lip-sync for VRM, GLB, and Procedural AI Orb)
  useFrame((state, delta) => {
    const clampedDelta = Math.min(delta, 0.05);
    const time = (performance.now() - startTimeRef.current) / 1000;

    // Smooth transition weight for 3D gesture & posing system
    const targetGestureWeight = activeGesture && activeGesture !== 'idle' ? 1.0 : 0.0;
    gestureWeightRef.current = THREE.MathUtils.lerp(
      gestureWeightRef.current,
      targetGestureWeight,
      Math.min(clampedDelta * 6.0, 0.4)
    );
    const gWeight = gestureWeightRef.current;

    // Compute live speech volume (talkValue in [0, 1.2])
    let talkValue = 0;
    if (isSpeaking && audioAnalyser) {
      const binCount = audioAnalyser.frequencyBinCount;
      if (!audioDataArrayRef.current || audioDataArrayRef.current.length !== binCount) {
        audioDataArrayRef.current = new Uint8Array(binCount);
      }
      const dataArray = audioDataArrayRef.current;
      audioAnalyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const average = sum / dataArray.length;
      if (average > 3.0) {
        talkValue = Math.min(average / 55.0, 1.2);
      }
    }

    if (talkValue < 0.05 && webrtcRmsRef.current > 0.01) {
      talkValue = Math.min(webrtcRmsRef.current * 5.0, 1.2);
      webrtcRmsRef.current = THREE.MathUtils.lerp(webrtcRmsRef.current, 0, 0.15);
    }

    if (talkValue < 0.05 && isSpeaking) {
      // Natural human speech syllabic rate (~4-6 syllables/sec) with harmonic modulation
      const syllablePulse = Math.sin(time * 14.0) * 0.42 + Math.cos(time * 7.0) * 0.28 + 0.35;
      talkValue = Math.max(0.12, Math.min(syllablePulse, 0.95));
    }

    // Natural blinking state calculation across all avatar styles
    let blinkVal = 0;
    blinkTimerRef.current += clampedDelta;
    if (!isBlinkingRef.current && blinkTimerRef.current >= nextBlinkRef.current) {
      isBlinkingRef.current = true;
      blinkProgressRef.current = 0;
    }

    if (isBlinkingRef.current) {
      blinkProgressRef.current += clampedDelta / blinkDurationRef.current;
      if (blinkProgressRef.current >= 1.0) {
        isBlinkingRef.current = false;
        blinkTimerRef.current = 0;
        nextBlinkRef.current = safeBlinkFrequency + (Math.random() - 0.5) * (safeBlinkFrequency * 0.8);
      } else {
        blinkVal = Math.sin(blinkProgressRef.current * Math.PI);
      }
    }

    // 1. PROCEDURAL AI ORB & QUANTUM TESSERACT ANIMATION
    if ((isProceduralOrb || isProceduralChronos) && orbGroupRef.current) {
      const pulseMultiplier = isProceduralChronos ? 0.45 : 0.38;
      const pulse = 1 + talkValue * pulseMultiplier + Math.sin(time * 2.4) * 0.04;
      if (orbInnerRef.current) {
        orbInnerRef.current.scale.setScalar(pulse);
        orbInnerRef.current.rotation.y = time * (0.8 + talkValue * 2.0);
        orbInnerRef.current.rotation.x = time * (isProceduralChronos ? 1.2 : 0.5);
        if (isProceduralChronos) orbInnerRef.current.rotation.z = time * 0.7;
      }
      if (orbShellRef.current) {
        orbShellRef.current.scale.setScalar(1 + talkValue * 0.22);
        orbShellRef.current.rotation.y = -time * 0.45 + state.pointer.x * 0.4;
        orbShellRef.current.rotation.x = time * 0.3 - state.pointer.y * 0.4;
        if (isProceduralChronos) orbShellRef.current.rotation.z = -time * 0.5;
      }
      if (orbRing1Ref.current) {
        orbRing1Ref.current.rotation.z = time * (1.1 + talkValue * 1.8);
        orbRing1Ref.current.rotation.x = Math.PI / 3 + Math.sin(time) * 0.15;
      }
      if (orbRing2Ref.current) {
        orbRing2Ref.current.rotation.y = -time * (0.9 + talkValue * 1.5);
        orbRing2Ref.current.rotation.z = Math.PI / 4 + Math.cos(time * 0.8) * 0.15;
      }
      if (orbRing3Ref.current) {
        orbRing3Ref.current.rotation.x = time * (0.7 + talkValue * 2.2);
        orbRing3Ref.current.scale.setScalar(1 + talkValue * 0.15);
      }
      orbGroupRef.current.position.y = 0.03 + Math.sin(time * 1.8) * 0.015;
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
          rightArm: root.getObjectByName("mixamorigRightArm") || root.getObjectByName("mixamorig:RightArm") || root.getObjectByName("RightArm"),
          rightForeArm: root.getObjectByName("mixamorigRightForeArm") || root.getObjectByName("mixamorig:RightForeArm") || root.getObjectByName("RightForeArm"),
          leftArm: root.getObjectByName("mixamorigLeftArm") || root.getObjectByName("mixamorig:LeftArm") || root.getObjectByName("LeftArm"),
          leftForeArm: root.getObjectByName("mixamorigLeftForeArm") || root.getObjectByName("mixamorig:LeftForeArm") || root.getObjectByName("LeftForeArm"),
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
        const spine = root.getObjectByName("mixamorig:Spine1") || root.getObjectByName("mixamorig:Spine");
        if (spine) {
          spine.rotation.x = Math.sin(time * 1.7) * 0.025 + (isSpeaking ? Math.sin(time * 6) * talkValue * 0.03 : 0);
          spine.rotation.z = Math.cos(time * 1.2) * 0.015;
        }
      }

      // Head tracking + speech nod on GLB head bones
      const headBone = glbHeadBoneRef.current;
      if (headBone) {
        // Natural human head look clamp (+/- 10 degrees)
        const targetLookX = Math.max(-0.16, Math.min(0.16, state.pointer.x * 0.14));
        const targetLookY = Math.max(-0.12, Math.min(0.12, state.pointer.y * 0.10));
        smoothedPointerRef.current.x = THREE.MathUtils.lerp(smoothedPointerRef.current.x, targetLookX, 0.06);
        smoothedPointerRef.current.y = THREE.MathUtils.lerp(smoothedPointerRef.current.y, targetLookY, 0.06);
        const nodOffset = (isSpeaking ? Math.sin(time * 8.5) * talkValue * 0.025 : 0) + (activeGesture === 'nod' ? gWeight * (Math.sin(time * 6.5) * 0.16 + 0.05) : 0);
        const tiltOffset = isSpeaking ? Math.cos(time * 4.2) * talkValue * 0.012 : 0;

        const headEuler = new THREE.Euler(
          -smoothedPointerRef.current.y + nodOffset + (bodyPose?.headPitch || 0),
          smoothedPointerRef.current.x + (bodyPose?.headYaw || 0),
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

      // Procedural gestures on GLB arm bones (Michelle, Marcus, etc.)
      const rightArm = root.getObjectByName("mixamorigRightArm") || root.getObjectByName("mixamorig:RightArm") || root.getObjectByName("RightArm");
      const rightForeArm = root.getObjectByName("mixamorigRightForeArm") || root.getObjectByName("mixamorig:RightForeArm") || root.getObjectByName("RightForeArm");
      const leftArm = root.getObjectByName("mixamorigLeftArm") || root.getObjectByName("mixamorig:LeftArm") || root.getObjectByName("LeftArm");
      const leftForeArm = root.getObjectByName("mixamorigLeftForeArm") || root.getObjectByName("mixamorig:LeftForeArm") || root.getObjectByName("LeftForeArm");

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
        if (activeGesture === 'wave' && rightArm && rightForeArm) {
          const waveOsc = Math.sin(time * 7.5) * 0.32;
          const rArmQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.5 * gWeight, -0.3 * gWeight, 0.4 * gWeight));
          const rForeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, waveOsc * gWeight, (-1.2 + waveOsc * 0.2) * gWeight));
          applyArmOffset(rightArm, 'rightArm', rArmQuat);
          applyArmOffset(rightForeArm, 'rightForeArm', rForeQuat);
        } else if (activeGesture === 'thinking' && rightArm && rightForeArm) {
          const rArmQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.95 * gWeight, 0.4 * gWeight, -0.45 * gWeight));
          const rForeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2 * gWeight, 0, -1.85 * gWeight));
          applyArmOffset(rightArm, 'rightArm', rArmQuat);
          applyArmOffset(rightForeArm, 'rightForeArm', rForeQuat);
          if (leftArm && leftForeArm) {
            const lArmQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.45 * gWeight, 0, 0.3 * gWeight));
            const lForeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 1.25 * gWeight));
            applyArmOffset(leftArm, 'leftArm', lArmQuat);
            applyArmOffset(leftForeArm, 'leftForeArm', lForeQuat);
          }
        } else if (activeGesture === 'hands_on_hips') {
          if (leftArm && leftForeArm) {
            const lArmQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25 * gWeight, -0.3 * gWeight, 0.55 * gWeight));
            const lForeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 1.35 * gWeight));
            applyArmOffset(leftArm, 'leftArm', lArmQuat);
            applyArmOffset(leftForeArm, 'leftForeArm', lForeQuat);
          }
          if (rightArm && rightForeArm) {
            const rArmQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25 * gWeight, 0.3 * gWeight, -0.55 * gWeight));
            const rForeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -1.35 * gWeight));
            applyArmOffset(rightArm, 'rightArm', rArmQuat);
            applyArmOffset(rightForeArm, 'rightForeArm', rForeQuat);
          }
        } else if (activeGesture === 'adjust_glasses' && rightArm && rightForeArm) {
          const rArmQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.25 * gWeight, 0.3 * gWeight, -0.35 * gWeight));
          const rForeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3 * gWeight, 0, -2.1 * gWeight));
          applyArmOffset(rightArm, 'rightArm', rArmQuat);
          applyArmOffset(rightForeArm, 'rightForeArm', rForeQuat);
        } else if (activeGesture === 'namaste_bow') {
          if (leftArm && leftForeArm) {
            const lArmQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.8 * gWeight, 0.3 * gWeight, 0.35 * gWeight));
            const lForeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2 * gWeight, 0, 1.55 * gWeight));
            applyArmOffset(leftArm, 'leftArm', lArmQuat);
            applyArmOffset(leftForeArm, 'leftForeArm', lForeQuat);
          }
          if (rightArm && rightForeArm) {
            const rArmQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.8 * gWeight, -0.3 * gWeight, -0.35 * gWeight));
            const rForeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2 * gWeight, 0, -1.55 * gWeight));
            applyArmOffset(rightArm, 'rightArm', rArmQuat);
            applyArmOffset(rightForeArm, 'rightForeArm', rForeQuat);
          }
        }
      } else if (glbGestureAppliedRef.current) {
        glbGestureAppliedRef.current = false;
        const restore = (bone: THREE.Object3D | undefined, key: string) => {
          const base = glbArmBaseQuatsRef.current[key];
          if (bone && base && !(mixerRef.current && glbAnimatedQuatBonesRef.current.has(bone.name))) {
            bone.quaternion.copy(base);
          }
        };
        restore(rightArm, 'rightArm');
        restore(rightForeArm, 'rightForeArm');
        restore(leftArm, 'leftArm');
        restore(leftForeArm, 'leftForeArm');
      }

      // Apply custom bodyPose offsets on GLB humanoid bones (arms, hands, legs, sit/stand)
      if (bodyPose) {
        if (leftArm && typeof bodyPose.leftArmRaise === 'number' && bodyPose.leftArmRaise !== 0) {
          applyArmOffset(leftArm, 'leftArm', new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -bodyPose.leftArmRaise)));
        }
        if (rightArm && typeof bodyPose.rightArmRaise === 'number' && bodyPose.rightArmRaise !== 0) {
          applyArmOffset(rightArm, 'rightArm', new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, bodyPose.rightArmRaise)));
        }
        const leftHand = root.getObjectByName("mixamorigLeftHand") || root.getObjectByName("mixamorig:LeftHand") || root.getObjectByName("LeftHand");
        const rightHand = root.getObjectByName("mixamorigRightHand") || root.getObjectByName("mixamorig:RightHand") || root.getObjectByName("RightHand");
        if (leftHand && typeof bodyPose.leftHandCurl === 'number') leftHand.rotation.x = bodyPose.leftHandCurl;
        if (rightHand && typeof bodyPose.rightHandCurl === 'number') rightHand.rotation.x = bodyPose.rightHandCurl;
        const lUpLeg = root.getObjectByName("mixamorigLeftUpLeg") || root.getObjectByName("mixamorig:LeftUpLeg") || root.getObjectByName("LeftUpLeg");
        const rUpLeg = root.getObjectByName("mixamorigRightUpLeg") || root.getObjectByName("mixamorig:RightUpLeg") || root.getObjectByName("RightUpLeg");
        const lLeg = root.getObjectByName("mixamorigLeftLeg") || root.getObjectByName("mixamorig:LeftLeg") || root.getObjectByName("LeftLeg");
        const rLeg = root.getObjectByName("mixamorigRightLeg") || root.getObjectByName("mixamorig:RightLeg") || root.getObjectByName("RightLeg");
        const isSitting = bodyPose.stance === 'sit';
        const spread = bodyPose.legSpread || 0;
        if (lUpLeg) { lUpLeg.rotation.x = isSitting ? -1.35 : 0; lUpLeg.rotation.z = spread; }
        if (rUpLeg) { rUpLeg.rotation.x = isSitting ? -1.35 : 0; rUpLeg.rotation.z = -spread; }
        if (lLeg) lLeg.rotation.x = isSitting ? 1.4 : 0;
        if (rLeg) rLeg.rotation.x = isSitting ? 1.4 : 0;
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

      // Morph targets on Expressive Robot or Facial GLBs (Realistic Marcus, Robot, etc.)
      if (glbMorphMeshesRef.current.length > 0) {
        glbMorphMeshesRef.current.forEach((mesh) => {
          const dict = mesh.morphTargetDictionary;
          const inf = mesh.morphTargetInfluences;
          if (!dict || !inf) return;
          // Ready Player Me & ARKit blendshapes (Marcus & 3D avatars)
          if (dict["jawOpen"] !== undefined) {
            const targetJaw = isSpeaking ? Math.min(talkValue * 0.85, 0.95) : 0;
            inf[dict["jawOpen"]] = THREE.MathUtils.lerp(inf[dict["jawOpen"]] || 0, targetJaw, 0.4);
          }
          if (dict["mouthOpen"] !== undefined) {
            const targetMouth = isSpeaking ? Math.min(talkValue * 0.95, 1.0) : 0;
            inf[dict["mouthOpen"]] = THREE.MathUtils.lerp(inf[dict["mouthOpen"]] || 0, targetMouth, 0.35);
          }
          if (dict["viseme_aa"] !== undefined) {
            const targetAa = isSpeaking ? Math.min(talkValue * 0.85, 0.9) : 0;
            inf[dict["viseme_aa"]] = THREE.MathUtils.lerp(inf[dict["viseme_aa"]] || 0, targetAa, 0.35);
          }
          if (dict["viseme_O"] !== undefined) {
            const targetO = isSpeaking ? Math.max(0, Math.sin(time * 9.0)) * talkValue * 0.45 : 0;
            inf[dict["viseme_O"]] = THREE.MathUtils.lerp(inf[dict["viseme_O"]] || 0, targetO, 0.3);
          }
          if (dict["viseme_E"] !== undefined) {
            const targetE = isSpeaking ? Math.max(0, Math.cos(time * 11.0)) * talkValue * 0.4 : 0;
            inf[dict["viseme_E"]] = THREE.MathUtils.lerp(inf[dict["viseme_E"]] || 0, targetE, 0.3);
          }
          if (dict["mouthFunnel"] !== undefined) {
            const targetFunnel = isSpeaking ? Math.max(0, Math.sin(time * 13.0)) * talkValue * 0.3 : 0;
            inf[dict["mouthFunnel"]] = THREE.MathUtils.lerp(inf[dict["mouthFunnel"]] || 0, targetFunnel, 0.3);
          }
          if (dict["mouthSmile"] !== undefined) {
            const targetSmile = emotion === "happy" ? 0.8 : safeSmileStrength * 0.6;
            inf[dict["mouthSmile"]] = THREE.MathUtils.lerp(inf[dict["mouthSmile"]] || 0, targetSmile, 0.1);
          }
          if (dict["eyeBlinkLeft"] !== undefined && dict["eyeBlinkRight"] !== undefined) {
            inf[dict["eyeBlinkLeft"]] = blinkVal;
            inf[dict["eyeBlinkRight"]] = blinkVal;
          }
          if (dict["Surprised"] !== undefined) {
            const targetVal = isSpeaking ? Math.min(talkValue * 0.75, 0.85) : emotion === "surprised" ? 0.8 : 0;
            inf[dict["Surprised"]] = THREE.MathUtils.lerp(inf[dict["Surprised"]] || 0, targetVal, 0.2);
          }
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
      const mouseX = state.pointer.x * 0.25;
      const mouseY = state.pointer.y * 0.2;

      // Base idle / breathing pose targets
      const idleLUA = { x: 0.08 + talkGesture, y: 0, z: sign * (1.18 + Math.sin(time * 1.5) * 0.012) };
      const idleRUA = { x: 0.08 - talkGesture, y: 0, z: -sign * (1.18 + Math.sin(time * 1.5) * 0.012) };
      const idleLLA = { x: 0, y: sign * 0.15, z: sign * (0.08 + (isSpeaking ? Math.abs(Math.sin(time * 3.2)) * 0.06 : 0)) };
      const idleRLA = { x: 0, y: -sign * 0.15, z: -sign * (0.08 + (isSpeaking ? Math.abs(Math.cos(time * 3.2)) * 0.06 : 0)) };
      const idleLH = { x: 0, y: 0, z: 0 };
      const idleRH = { x: 0, y: 0, z: 0 };
      const idleChest = { x: Math.sin(time * 1.5) * 0.01, y: 0, z: Math.sin(time * 1.5) * 0.01 };
      const idleSpine = { x: Math.sin(time * 1.5) * 0.015, y: 0, z: 0 };
      const idleHead = {
        x: THREE.MathUtils.lerp(head?.rotation.x || 0, -mouseY, 0.1),
        y: THREE.MathUtils.lerp(head?.rotation.y || 0, mouseX, 0.1),
        z: 0,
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

      // Smoothly blend each bone towards target based on gWeight
      if (leftUpperArm) {
        leftUpperArm.rotation.x = THREE.MathUtils.lerp(idleLUA.x, targetLUA.x, gWeight);
        leftUpperArm.rotation.y = THREE.MathUtils.lerp(idleLUA.y, targetLUA.y, gWeight);
        leftUpperArm.rotation.z = THREE.MathUtils.lerp(idleLUA.z, targetLUA.z, gWeight);
      }
      if (rightUpperArm) {
        rightUpperArm.rotation.x = THREE.MathUtils.lerp(idleRUA.x, targetRUA.x, gWeight);
        rightUpperArm.rotation.y = THREE.MathUtils.lerp(idleRUA.y, targetRUA.y, gWeight);
        rightUpperArm.rotation.z = THREE.MathUtils.lerp(idleRUA.z, targetRUA.z, gWeight);
      }
      if (leftLowerArm) {
        leftLowerArm.rotation.x = THREE.MathUtils.lerp(idleLLA.x, targetLLA.x, gWeight);
        leftLowerArm.rotation.y = THREE.MathUtils.lerp(idleLLA.y, targetLLA.y, gWeight);
        leftLowerArm.rotation.z = THREE.MathUtils.lerp(idleLLA.z, targetLLA.z, gWeight);
      }
      if (rightLowerArm) {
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
      if (head) {
        head.rotation.x = THREE.MathUtils.lerp(idleHead.x, targetHead.x, gWeight);
        head.rotation.y = THREE.MathUtils.lerp(idleHead.y, targetHead.y, gWeight);
        head.rotation.z = THREE.MathUtils.lerp(idleHead.z, targetHead.z, gWeight);
      }
      // Apply custom individual bodyPose offsets on VRM humanoid bones (arms, hands, face, legs, sit/stand)
      const bp = bodyPose;
      if (bp) {
        if (leftUpperArm && typeof bp.leftArmRaise === 'number') {
          leftUpperArm.rotation.z -= sign * bp.leftArmRaise;
        }
        if (rightUpperArm && typeof bp.rightArmRaise === 'number') {
          rightUpperArm.rotation.z += sign * bp.rightArmRaise;
        }
        if (leftHand && typeof bp.leftHandCurl === 'number') {
          leftHand.rotation.x += bp.leftHandCurl;
        }
        if (rightHand && typeof bp.rightHandCurl === 'number') {
          rightHand.rotation.x += bp.rightHandCurl;
        }
        if (head) {
          if (typeof bp.headPitch === 'number') head.rotation.x += bp.headPitch;
          if (typeof bp.headYaw === 'number') head.rotation.y += bp.headYaw;
        }
        const hips = currentVrm.humanoid.getNormalizedBoneNode("hips");
        const lUpLeg = currentVrm.humanoid.getNormalizedBoneNode("leftUpperLeg");
        const rUpLeg = currentVrm.humanoid.getNormalizedBoneNode("rightUpperLeg");
        const lLowLeg = currentVrm.humanoid.getNormalizedBoneNode("leftLowerLeg");
        const rLowLeg = currentVrm.humanoid.getNormalizedBoneNode("rightLowerLeg");
        const isSitting = bp.stance === 'sit';
        const spread = bp.legSpread || 0;
        if (hips) hips.position.y = isSitting ? -0.34 : 0;
        if (lUpLeg) {
          lUpLeg.rotation.x = isSitting ? -1.35 : 0;
          lUpLeg.rotation.z = sign * spread;
        }
        if (rUpLeg) {
          rUpLeg.rotation.x = isSitting ? -1.35 : 0;
          rUpLeg.rotation.z = -sign * spread;
        }
        if (lLowLeg) lLowLeg.rotation.x = isSitting ? 1.4 : 0;
        if (rLowLeg) rLowLeg.rotation.x = isSitting ? 1.4 : 0;
      }
    }

    // Dynamic Emotion Blendshapes (Smooth Lerp)
    let targetHappy = emotion === 'happy' ? 0.8 : (emotion === 'neutral' ? safeSmileStrength : 0.1);
    let targetSurprised = emotion === 'surprised' ? 0.7 : 0;
    let targetRelaxed = (emotion === 'thinking' || emotion === 'empathetic') ? 0.6 : 0;

    if (gWeight > 0.05) {
      if (activeGesture === 'wave' || activeGesture === 'nod' || activeGesture === 'hands_on_hips') {
        targetHappy = THREE.MathUtils.lerp(targetHappy, 0.85, gWeight);
      } else if (activeGesture === 'thinking' || activeGesture === 'adjust_glasses') {
        targetRelaxed = THREE.MathUtils.lerp(targetRelaxed, 0.8, gWeight);
      } else if (activeGesture === 'namaste_bow') {
        targetRelaxed = THREE.MathUtils.lerp(targetRelaxed, 0.85, gWeight);
        targetHappy = THREE.MathUtils.lerp(targetHappy, 0.4, gWeight);
      }
    }

    const currentHappy = currentVrm.expressionManager?.getValue("happy") || 0;
    const currentSurprised = currentVrm.expressionManager?.getValue("surprised") || 0;
    const currentRelaxed = currentVrm.expressionManager?.getValue("relaxed") || 0;

    currentVrm.expressionManager?.setValue("happy", THREE.MathUtils.lerp(currentHappy, targetHappy, 0.1));
    currentVrm.expressionManager?.setValue("surprised", THREE.MathUtils.lerp(currentSurprised, targetSurprised, 0.1));
    currentVrm.expressionManager?.setValue("relaxed", THREE.MathUtils.lerp(currentRelaxed, targetRelaxed, 0.1));

    // VRM Blinking
    currentVrm.expressionManager?.setValue("blink", blinkVal);

    // VRM Lip-sync
    if (talkValue > 0.01) {
      currentVrm.expressionManager?.setValue("aa", Math.min(talkValue * 1.1, 1.0));
      currentVrm.expressionManager?.setValue("ih", talkValue * 0.4 * Math.max(0, Math.cos(time * 10.0)));
      currentVrm.expressionManager?.setValue("ou", talkValue * 0.35 * Math.max(0, Math.sin(time * 8.0)));
      currentVrm.expressionManager?.setValue("oh", talkValue * 0.3 * Math.max(0, Math.sin(time * 12.0)));
    } else {
      const currentAa = currentVrm.expressionManager?.getValue("aa") || 0;
      if (currentAa > 0) {
        currentVrm.expressionManager?.setValue("aa", THREE.MathUtils.lerp(currentAa, 0, 0.2));
      }
      currentVrm.expressionManager?.setValue("ih", 0);
      currentVrm.expressionManager?.setValue("ou", 0);
      currentVrm.expressionManager?.setValue("oh", 0);
    }

    currentVrm.update(clampedDelta);
  });

  if (isProceduralOrb || isProceduralChronos) {
    const isChronos = isProceduralChronos;
    const coreHex = chronosCoreColor || (isChronos ? "#fbbf24" : "#00ffcc");
    const lineHex = chronosLineColor || (isChronos ? "#d946ef" : "#38bdf8");
    const ring1Hex = chronosLineColor || (isChronos ? "#fbbf24" : "#22d3ee");
    const ring2Hex = chronosLineColor || (isChronos ? "#8b5cf6" : "#818cf8");
    const ring3Hex = chronosLineColor || (isChronos ? "#ec4899" : "#34d399");
    return (
      <group ref={orbGroupRef} position={[0, 0.03, 0]}>
        {/* Core Geometry */}
        <mesh ref={orbInnerRef}>
          {isChronos ? (
            <octahedronGeometry args={[0.082, 0]} />
          ) : (
            <icosahedronGeometry args={[0.095, 4]} />
          )}
          <meshStandardMaterial
            color={coreHex}
            emissive={coreHex}
            emissiveIntensity={isSpeaking ? 2.4 : 1.1}
            roughness={0.15}
            metalness={0.85}
          />
        </mesh>
        {/* Outer Matrix Shell */}
        <mesh ref={orbShellRef}>
          {isChronos ? (
            <dodecahedronGeometry args={[0.138, 0]} />
          ) : (
            <icosahedronGeometry args={[0.14, 2]} />
          )}
          <meshStandardMaterial
            color={lineHex}
            emissive={lineHex}
            emissiveIntensity={0.7}
            wireframe
            transparent
            opacity={0.8}
          />
        </mesh>
        {/* Precessing Relativistic Rings */}
        <mesh ref={orbRing1Ref}>
          <torusGeometry args={[0.18, 0.0045, 16, 90]} />
          <meshStandardMaterial
            color={ring1Hex}
            emissive={ring1Hex}
            emissiveIntensity={1.3}
          />
        </mesh>
        <mesh ref={orbRing2Ref}>
          <torusGeometry args={[0.21, 0.0035, 16, 90]} />
          <meshStandardMaterial
            color={ring2Hex}
            emissive={ring2Hex}
            emissiveIntensity={1.1}
          />
        </mesh>
        <mesh ref={orbRing3Ref}>
          <torusGeometry args={[0.24, 0.0025, 16, 90]} />
          <meshStandardMaterial
            color={ring3Hex}
            emissive={ring3Hex}
            emissiveIntensity={1.0}
          />
        </mesh>
      </group>
    );
  }

  if (glbScene) {
    return <primitive object={glbScene} />;
  }

  return vrm ? <primitive object={vrm.scene} /> : null;
};

function RoomProps3D({
  stance,
  mode = 'none',
  whiteboardText,
  accentColor = '#22d3ee',
}: {
  stance?: 'stand' | 'sit';
  mode?: 'none' | 'study-desk' | 'cafe' | 'ielts-examiner';
  whiteboardText?: string;
  accentColor?: string;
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
    <group position={[0, -0.82, 0]}>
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
}: {
  url: string;
  isSpeaking: boolean;
}) {
  const { gl } = useThree();
  const [peerRoot, setPeerRoot] = useState<THREE.Object3D | null>(null);
  const peerRef = useRef<THREE.Object3D | null>(null);
  const peerVrmRef = useRef<VRM | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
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
            if (lu) lu.rotation.z = 1.15;
            if (ru) ru.rotation.z = -1.15;
            vrmInst.update(0);
            peerVrmRef.current = vrmInst;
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
      peerVrmRef.current.expressionManager?.setValue('aa', isSpeaking ? Math.abs(Math.sin(t * 10)) * 0.7 : 0);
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
  lowPowerMode,
  userTier = 'free',
  showWatermarkForTiers = ['free'],
  activeGesture = 'idle',
  onSelectAvatar,
  onOpenSettings,
}: VrmMayaProps) => {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [vrmKey, setVrmKey] = useState<number>(0);
  const [canvasKey, setCanvasKey] = useState<number>(0);
  const [orbitTarget, setOrbitTarget] = useState<[number, number, number]>([0, 0.55, 0]);
  const effectiveBackdropId = backdropId || getAvatarPresetById(mayaUrl)?.backdropId || 'hologram';

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);
  }, [mayaUrl]);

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
  }[effectiveBackdropId];

  return (
    <div className={`w-full h-full flex-1 relative flex items-center justify-center bg-gradient-to-b ${theme.bgGrad} overflow-hidden`}>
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
            <div className="absolute top-4 right-4 z-50">
              <button 
                onClick={() => store.enterAR()}
                className="bg-cyan-600/90 hover:bg-cyan-500 text-white px-4 py-2 rounded-full font-medium shadow-lg backdrop-blur-sm border border-cyan-400/30 transition-colors flex items-center gap-2 text-sm"
              >
                Enter AR
              </button>
            </div>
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
              dpr={[1, 2]}
              performance={{ min: 0.5 }}
              gl={{ powerPreference: "high-performance", antialias: true, preserveDrawingBuffer: false }}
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
              enableZoom={true} 
              maxDistance={6.0}
              minDistance={0.55}
              maxPolarAngle={Math.PI / 1.65} 
              minPolarAngle={Math.PI / 2.8}
              target={orbitTarget}
            />
            
            {/* Dynamic Cinematic Backdrop Lighting */}
            <ambientLight intensity={theme.ambientIntensity} />
            <directionalLight position={[2, 2, 2]} intensity={theme.directionalIntensity} color="#ffffff" />
            <directionalLight position={[-2, 1, 1]} intensity={1.2} color={theme.lightColor} />
            <directionalLight position={[0, -2, -1]} intensity={0.5} color={theme.secondLight} />
            <pointLight position={[0, 1.5, 0.5]} intensity={1.5} color={theme.lightColor} />
            <HolographicHUD color={chronosLineColor || theme.lightColor} />
            <RoomProps3D
              stance={bodyPose?.stance}
              mode={roomPropMode}
              whiteboardText={whiteboardText}
              accentColor={chronosLineColor || theme.lightColor}
            />

            <group position={peerAvatarUrl ? [-0.44, 0, 0] : [0, 0, 0]}>
              <VRMScene
                key={`${vrmKey}-${mayaUrl}`}
                mayaUrl={mayaUrl}
                isSpeaking={isSpeaking}
                audioAnalyser={audioAnalyser}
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
                lowPowerMode={lowPowerMode}
                activeGesture={activeGesture}
                onLoaded={() => setLoading(false)}
                onFrameFaceTarget={(faceY) => setOrbitTarget([0, faceY, 0])}
                onError={(msg) => {
                  setLoading(false);
                  setErrorMsg(msg);
                }}
              />
            </group>

            {peerAvatarUrl && (
              <group position={[0.48, 0, 0]}>
                <MultiplayerPeerScene url={peerAvatarUrl} isSpeaking={peerIsSpeaking} />
              </group>
            )}
              </XR>
            </Canvas>
            </WebGLErrorBoundary>
            {showWatermarkForTiers.includes(userTier) && (
              <div className="absolute bottom-14 right-4 z-10 pointer-events-none select-none px-2.5 py-1 rounded-md bg-black/45 border border-cyan-400/25 backdrop-blur-sm text-[11px] font-mono tracking-wider text-cyan-300/80 shadow-sm">
                Made with Maya Studio
              </div>
            )}
          </>
        )}
 
        {/* Floating Hologram Indicator badge */}
        {!errorMsg && !loading && (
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
            {peerAvatarUrl && peerSubtitle && (
              <div className="absolute top-16 right-4 max-w-xs z-20 px-3 py-2 rounded-xl bg-slate-950/85 border border-cyan-400/40 backdrop-blur-md text-xs shadow-xl">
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
