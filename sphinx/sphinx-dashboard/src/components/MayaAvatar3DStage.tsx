"use client";

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MayaState, mayaVoiceController } from '../lib/maya/mayaJarvisEngine';

export type MayaAvatarModelId = 'maya' | 'michelle' | 'marcus';
export type MayaAvatarRenderStyle = 'realistic' | 'hologram';
export type MayaAvatarPose = 'relaxed' | 'briefing' | 'confident' | 'wave';

interface MayaAvatar3DStageProps {
  mayaState: MayaState;
  avatarModel?: MayaAvatarModelId;
  renderStyle?: MayaAvatarRenderStyle;
  pose?: MayaAvatarPose;
  outfitColor?: string;
  hairColor?: string;
  showGlasses?: boolean;
  className?: string;
}

const MODEL_FILES: Record<MayaAvatarModelId, string> = {
  maya: 'maya-holo.glb',
  michelle: 'realistic-michelle.glb',
  marcus: 'realistic-male.glb',
};

function resolveAssetPath(fileName: string): string {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/sphinx')) {
    return `/sphinx/avatars/${fileName}`;
  }
  return `/avatars/${fileName}`;
}

function findBone(root: THREE.Object3D, suffix: string): THREE.Object3D | null {
  let match: THREE.Object3D | null = null;
  const target = suffix.toLowerCase();
  root.traverse((node) => {
    if (match || !node.name) return;
    const n = node.name.toLowerCase();
    if (n === target || n.endsWith(':' + target) || n.endsWith('_' + target)) {
      match = node;
    }
  });
  return match;
}

export const MayaAvatar3DStage: React.FC<MayaAvatar3DStageProps> = ({
  mayaState,
  avatarModel = 'maya',
  renderStyle = 'realistic',
  pose = 'relaxed',
  outfitColor = '#0ea5e9',
  hairColor = '#2b1b12',
  showGlasses = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  // Mutable live refs read at 60fps inside animation loop without recreating WebGL scene
  const mayaStateRef = useRef<MayaState>(mayaState);
  mayaStateRef.current = mayaState;

  const poseRef = useRef<MayaAvatarPose>(pose);
  poseRef.current = pose;

  const renderStyleRef = useRef<MayaAvatarRenderStyle>(renderStyle);
  renderStyleRef.current = renderStyle;

  const appearanceRef = useRef({ outfitColor, hairColor, showGlasses });
  appearanceRef.current = { outfitColor, hairColor, showGlasses };

  const audioLevelRef = useRef<number>(0);
  const pointerOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const applyAppearanceFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return mayaVoiceController.subscribeAudioLevel((lvl) => {
      audioLevelRef.current = lvl;
    });
  }, []);

  useEffect(() => {
    applyAppearanceFnRef.current?.();
  }, [renderStyle, outfitColor, hairColor, showGlasses]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId: number | null = null;
    setLoadStatus('loading');

    const width = Math.max(220, container.clientWidth || 360);
    const height = Math.max(170, container.clientHeight || 220);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      setLoadStatus('error');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) setLoadStatus('error');
    };
    const onContextRestored = () => {
      if (!disposed) setLoadStatus('ready');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.05, 50);

    // 3-Point Studio Lighting for Realistic Human Render
    const hemiLight = new THREE.HemisphereLight('#e0f2fe', '#0f172a', 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.8);
    keyLight.position.set(1.2, 2.2, 2.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#38bdf8', 0.85);
    fillLight.position.set(-2.0, 1.4, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#818cf8', 1.25);
    rimLight.position.set(0.0, 2.2, -2.2);
    scene.add(rimLight);

    // Resize observer to keep canvas crisp when container resizes
    const handleResize = () => {
      if (disposed || !container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(150, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(container);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerOffsetRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
    };
    container.addEventListener('pointermove', handlePointerMove);

    let rootModel: THREE.Object3D | null = null;
    const morphMeshes: Array<{ mesh: THREE.Mesh; dict: Record<string, number> }> = [];
    const customMaterials: Array<{
      mesh: THREE.Mesh;
      meshName: string;
      realisticMat: THREE.Material | THREE.Material[];
      hologramMat: THREE.MeshBasicMaterial;
    }> = [];

    const holoUniforms = {
      uTime: { value: 0 },
      uHoloShadow: { value: new THREE.Color('#082f49') },
      uHoloColor: { value: new THREE.Color('#22d3ee') },
      uRimColor: { value: new THREE.Color('#e0f2fe') },
    };

    interface RigBones {
      head: THREE.Object3D | null;
      headBaseQ: THREE.Quaternion | null;
      neck: THREE.Object3D | null;
      neckBaseQ: THREE.Quaternion | null;
      spine2: THREE.Object3D | null;
      spine2BaseQ: THREE.Quaternion | null;
      lArm: THREE.Object3D | null;
      lArmBaseQ: THREE.Quaternion | null;
      rArm: THREE.Object3D | null;
      rArmBaseQ: THREE.Quaternion | null;
      lForeArm: THREE.Object3D | null;
      lForeArmBaseQ: THREE.Quaternion | null;
      rForeArm: THREE.Object3D | null;
      rForeArmBaseQ: THREE.Quaternion | null;
      isMixamo: boolean;
    }

    let bones: RigBones = {
      head: null,
      headBaseQ: null,
      neck: null,
      neckBaseQ: null,
      spine2: null,
      spine2BaseQ: null,
      lArm: null,
      lArmBaseQ: null,
      rArm: null,
      rArmBaseQ: null,
      lForeArm: null,
      lForeArmBaseQ: null,
      rForeArm: null,
      rForeArmBaseQ: null,
      isMixamo: false,
    };

    const applyAppearance = () => {
      if (!rootModel) return;
      const { outfitColor: oCol, hairColor: hCol, showGlasses: glassesOn } = appearanceRef.current;
      const style = renderStyleRef.current;

      for (const entry of customMaterials) {
        const lower = entry.meshName.toLowerCase();
        if (lower.includes('glasses')) {
          entry.mesh.visible = glassesOn;
        }
        if (style === 'hologram') {
          entry.mesh.material = entry.hologramMat;
        } else {
          entry.mesh.material = entry.realisticMat;
          const mats = Array.isArray(entry.realisticMat)
            ? entry.realisticMat
            : [entry.realisticMat];
          for (const m of mats) {
            if (m instanceof THREE.MeshStandardMaterial) {
              if (lower.includes('outfit_top') || lower === 'ch03_body') {
                m.color.set(oCol);
              } else if (lower.includes('hair')) {
                m.color.set(hCol);
              }
            }
          }
        }
      }
    };
    applyAppearanceFnRef.current = applyAppearance;

    const loader = new GLTFLoader();
    const modelUrl = resolveAssetPath(MODEL_FILES[avatarModel] || MODEL_FILES.maya);

    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        rootModel = model;

        // Normalize bounding box height to ~1.75 units standing at y=0
        const rawBox = new THREE.Box3().setFromObject(model);
        const rawSize = new THREE.Vector3();
        rawBox.getSize(rawSize);
        const rawCenter = new THREE.Vector3();
        rawBox.getCenter(rawCenter);
        const targetHeight = 1.75;
        const scaleFactor = rawSize.y > 0.01 ? targetHeight / rawSize.y : 1;
        model.scale.setScalar(scaleFactor);
        model.position.set(
          -rawCenter.x * scaleFactor,
          -rawBox.min.y * scaleFactor,
          -rawCenter.z * scaleFactor
        );

        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.frustumCulled = false;
            const meshName = mesh.name || '';
            const lower = meshName.toLowerCase();

            // Record ARKit / Ready Player Me morph target meshes
            if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
              morphMeshes.push({ mesh, dict: mesh.morphTargetDictionary });
            }

            // Clone realistic material so we can tint hair & outfit safely without shared mutation
            const origMat = mesh.material;
            const realisticMat = Array.isArray(origMat)
              ? origMat.map((m) => m.clone())
              : origMat
                ? origMat.clone()
                : new THREE.MeshStandardMaterial({ color: '#cbd5e1' });

            const firstOrig = Array.isArray(origMat) ? origMat[0] : origMat;
            const origMap = (firstOrig as THREE.MeshStandardMaterial)?.map || null;

            const holoMat = new THREE.MeshBasicMaterial({
              map: origMap,
              color: '#ffffff',
              transparent: true,
              opacity: 0.92,
              depthWrite: true,
              side: THREE.FrontSide,
            });
            holoMat.customProgramCacheKey = () =>
              lower.includes('eye') ? 'maya-stage-holo-eye-v1' : 'maya-stage-holo-body-v1';
            holoMat.onBeforeCompile = (shader) => {
              shader.uniforms.uTime = holoUniforms.uTime;
              shader.uniforms.uHoloShadow = holoUniforms.uHoloShadow;
              shader.uniforms.uHoloColor = holoUniforms.uHoloColor;
              shader.uniforms.uRimColor = holoUniforms.uRimColor;

              shader.vertexShader =
                `
                varying vec3 vHoloWorldPos;
                varying vec3 vHoloNormal;
                varying vec3 vHoloViewDir;
              ` +
                shader.vertexShader.replace(
                  '#include <project_vertex>',
                  `
                  #include <project_vertex>
                  vHoloWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
                  vHoloNormal = normalize(transformedNormal + vec3(0.0, 0.0, 0.0001));
                  vHoloViewDir = normalize(-mvPosition.xyz + vec3(0.0, 0.0, 0.0001));
                  `
                );

              shader.fragmentShader =
                `
                uniform float uTime;
                uniform vec3 uHoloShadow;
                uniform vec3 uHoloColor;
                uniform vec3 uRimColor;
                varying vec3 vHoloWorldPos;
                varying vec3 vHoloNormal;
                varying vec3 vHoloViewDir;
              ` +
                shader.fragmentShader.replace(
                  '#include <dithering_fragment>',
                  `
                  #include <dithering_fragment>
                  vec3 viewDir = normalize(vHoloViewDir + vec3(0.0, 0.0, 0.0001));
                  vec3 norm = normalize(vHoloNormal + vec3(0.0, 0.0, 0.0001));
                  float ndotv = clamp(abs(dot(viewDir, norm)), 0.0, 1.0);
                  float fresnel = pow(1.0 - ndotv, 1.9);
                  float scanWave = sin(vHoloWorldPos.y * 55.0 - uTime * 5.0) * 0.5 + 0.5;
                  float scanMod = 0.55 + 0.55 * pow(scanWave, 2.0);
                  float lum = clamp(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
                  vec3 holoCore = mix(uHoloShadow, uHoloColor * 0.9, lum * 0.85 + 0.12);
                  vec3 finalColor = mix(holoCore * scanMod, uRimColor * 1.9, fresnel * 0.88);
                  gl_FragColor = vec4(finalColor, clamp(0.66 + fresnel * 0.34, 0.5, 0.98));
                  `
                );
            };

            customMaterials.push({ mesh, meshName, realisticMat, hologramMat: holoMat });
          }
        });

        // Resolve rig bones and save bind quaternions BEFORE relaxing arms
        const isMixamo = Boolean(findBone(model, 'mixamorig:LeftArm'));
        const head = findBone(model, 'Head');
        const neck = findBone(model, 'Neck');
        const spine2 = findBone(model, 'Spine2');
        const lArm = findBone(model, 'LeftArm');
        const rArm = findBone(model, 'RightArm');
        const lForeArm = findBone(model, 'LeftForeArm');
        const rForeArm = findBone(model, 'RightForeArm');

        bones = {
          head,
          headBaseQ: head ? head.quaternion.clone() : null,
          neck,
          neckBaseQ: neck ? neck.quaternion.clone() : null,
          spine2,
          spine2BaseQ: spine2 ? spine2.quaternion.clone() : null,
          lArm,
          lArmBaseQ: lArm ? lArm.quaternion.clone() : null,
          rArm,
          rArmBaseQ: rArm ? rArm.quaternion.clone() : null,
          lForeArm,
          lForeArmBaseQ: lForeArm ? lForeArm.quaternion.clone() : null,
          rForeArm,
          rForeArmBaseQ: rForeArm ? rForeArm.quaternion.clone() : null,
          isMixamo,
        };

        // Frame camera on portrait head & upper chest
        const headWorld = new THREE.Vector3(0, 1.48, 0);
        if (head) {
          model.updateMatrixWorld(true);
          head.getWorldPosition(headWorld);
        }
        const focusY = headWorld.y - 0.06;
        camera.position.set(0, focusY + 0.03, 1.05);
        camera.lookAt(0, focusY, 0);

        scene.add(model);
        applyAppearance();
        setLoadStatus('ready');
      },
      undefined,
      () => {
        if (!disposed) setLoadStatus('error');
      }
    );

    // Smooth animation state variables
    let smoothMouth = 0;
    let nextBlinkAt = 2.5;
    let lastClockTime = 0;
    const tmpEuler = new THREE.Euler();
    const tmpQuat = new THREE.Quaternion();
    const targetQuat = new THREE.Quaternion();
    const clock = new THREE.Clock();

    const setMorph = (name: string, val: number, lerpRate = 0.35) => {
      for (const entry of morphMeshes) {
        const idx = entry.dict[name];
        if (idx !== undefined && entry.mesh.morphTargetInfluences) {
          const cur = entry.mesh.morphTargetInfluences[idx] || 0;
          entry.mesh.morphTargetInfluences[idx] = cur + (val - cur) * lerpRate;
        }
      }
    };

    let lastRenderMs = 0;

    const animate = (now: number = 0) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

      const state = mayaStateRef.current;
      if (state === 'standby' && now - lastRenderMs < 33) return;
      lastRenderMs = now;

      const t = clock.getElapsedTime();
      const dt = Math.min(0.1, t - lastClockTime);
      lastClockTime = t;
      holoUniforms.uTime.value = t;

      const curPose = poseRef.current;
      const rawLvl = state === 'speaking' || state === 'alert' ? audioLevelRef.current : 0;
      smoothMouth += (rawLvl - smoothMouth) * Math.min(1, dt * 22 + 0.18);

      // Update hologram palette per live Maya state
      if (renderStyleRef.current === 'hologram') {
        if (state === 'alert') {
          holoUniforms.uHoloColor.value.set('#ef4444');
          holoUniforms.uRimColor.value.set('#fecaca');
        } else if (state === 'listening') {
          holoUniforms.uHoloColor.value.set('#10b981');
          holoUniforms.uRimColor.value.set('#d1fae5');
        } else if (state === 'thinking') {
          holoUniforms.uHoloColor.value.set('#f59e0b');
          holoUniforms.uRimColor.value.set('#fef3c7');
        } else if (state === 'speaking') {
          holoUniforms.uHoloColor.value.set('#818cf8');
          holoUniforms.uRimColor.value.set('#e0e7ff');
        } else {
          holoUniforms.uHoloColor.value.set('#22d3ee');
          holoUniforms.uRimColor.value.set('#e0f2fe');
        }
      }

      if (rootModel) {
        // 1. ARKit Lip-Sync & Facial Expressions
        const jawAmt = Math.min(0.85, smoothMouth * 0.9);
        const aaAmt = Math.min(0.75, smoothMouth * (0.55 + 0.35 * Math.sin(t * 14)));
        const ohAmt = Math.min(0.65, smoothMouth * (0.4 + 0.4 * Math.cos(t * 11)));
        const eeAmt = Math.min(0.55, smoothMouth * (0.35 + 0.35 * Math.sin(t * 17 + 1.1)));

        setMorph('jawOpen', jawAmt, 0.48);
        setMorph('mouthOpen', jawAmt * 0.85, 0.48);
        setMorph('viseme_aa', aaAmt, 0.45);
        setMorph('viseme_O', ohAmt, 0.42);
        setMorph('viseme_E', eeAmt, 0.42);

        // Warm empathetic smile (relaxes while opening mouth wide)
        const baseSmile = state === 'alert' ? 0.02 : 0.24;
        const smileAmt = Math.max(0.02, baseSmile - jawAmt * 0.18);
        setMorph('mouthSmile', smileAmt, 0.14);
        setMorph('mouthSmileLeft', smileAmt, 0.14);
        setMorph('mouthSmileRight', smileAmt, 0.14);

        // Brow engagement while listening / thinking / speaking
        const browUp = state === 'listening' ? 0.28 : state === 'speaking' ? 0.15 + smoothMouth * 0.15 : 0.05;
        setMorph('browInnerUp', browUp, 0.12);

        // Natural eye blinking
        let blinkVal = 0;
        if (t >= nextBlinkAt) {
          const elapsedBlink = t - nextBlinkAt;
          if (elapsedBlink < 0.16) {
            blinkVal = Math.sin((elapsedBlink / 0.16) * Math.PI);
          } else {
            nextBlinkAt = t + 3.2 + Math.random() * 2.8;
          }
        }
        setMorph('eyeBlinkLeft', blinkVal, 0.7);
        setMorph('eyeBlinkRight', blinkVal, 0.7);

        // 2. Natural Relaxed & Dynamic Arm Posing (ZERO T-Pose!)
        const downRotX = bones.isMixamo ? 1.16 : 0.56;
        const talkGesture = state === 'speaking' ? Math.sin(t * 4.2) * (0.04 + smoothMouth * 0.12) : 0;

        if (bones.lArm && bones.lArmBaseQ) {
          let lx = downRotX;
          let lz = 0.05;
          if (curPose === 'briefing') {
            lx = downRotX - 0.18 + talkGesture * 0.8;
            lz = -0.06;
          } else if (curPose === 'confident') {
            lx = downRotX + 0.06;
            lz = 0.14;
          }
          tmpEuler.set(lx + Math.sin(t * 1.4) * 0.02, 0, lz);
          tmpQuat.setFromEuler(tmpEuler);
          targetQuat.copy(bones.lArmBaseQ).multiply(tmpQuat);
          bones.lArm.quaternion.slerp(targetQuat, 0.12);
        }

        if (bones.rArm && bones.rArmBaseQ) {
          let rx = downRotX;
          let rz = -0.05;
          if (curPose === 'briefing') {
            rx = downRotX - 0.22 - talkGesture * 0.8;
            rz = 0.08;
          } else if (curPose === 'confident') {
            rx = downRotX + 0.06;
            rz = -0.14;
          } else if (curPose === 'wave') {
            rx = bones.isMixamo ? -0.35 : -0.45;
            rz = -0.45 + Math.sin(t * 5.0) * 0.18;
          }
          tmpEuler.set(rx + Math.sin(t * 1.4) * 0.02, 0, rz);
          tmpQuat.setFromEuler(tmpEuler);
          targetQuat.copy(bones.rArmBaseQ).multiply(tmpQuat);
          bones.rArm.quaternion.slerp(targetQuat, 0.12);
        }

        if (bones.lForeArm && bones.lForeArmBaseQ) {
          const flex = curPose === 'briefing' ? 0.35 + talkGesture : curPose === 'confident' ? 0.45 : 0.12;
          tmpEuler.set(0, 0, flex);
          tmpQuat.setFromEuler(tmpEuler);
          targetQuat.copy(bones.lForeArmBaseQ).multiply(tmpQuat);
          bones.lForeArm.quaternion.slerp(targetQuat, 0.12);
        }

        if (bones.rForeArm && bones.rForeArmBaseQ) {
          const flex =
            curPose === 'wave'
              ? -0.95 + Math.sin(t * 5.0) * 0.22
              : curPose === 'briefing'
                ? -0.38 - talkGesture
                : curPose === 'confident'
                  ? -0.45
                  : -0.12;
          tmpEuler.set(0, 0, flex);
          tmpQuat.setFromEuler(tmpEuler);
          targetQuat.copy(bones.rForeArmBaseQ).multiply(tmpQuat);
          bones.rForeArm.quaternion.slerp(targetQuat, 0.12);
        }

        // 3. Breathing + Pointer-Responsive Head Motion
        if (bones.spine2 && bones.spine2BaseQ) {
          tmpEuler.set(Math.sin(t * 1.45) * 0.02, 0, 0);
          tmpQuat.setFromEuler(tmpEuler);
          targetQuat.copy(bones.spine2BaseQ).multiply(tmpQuat);
          bones.spine2.quaternion.slerp(targetQuat, 0.15);
        }

        if (bones.head && bones.headBaseQ) {
          const lookX = pointerOffsetRef.current.x * 0.16;
          const lookY = pointerOffsetRef.current.y * 0.1;
          const nod =
            state === 'speaking'
              ? Math.sin(t * 3.1) * 0.035 + smoothMouth * 0.04
              : state === 'listening'
                ? -0.05
                : Math.sin(t * 0.9) * 0.025;
          const turn = Math.sin(t * 0.5) * 0.045 + lookX;
          tmpEuler.set(nod + lookY, turn, state === 'listening' ? 0.04 : 0);
          tmpQuat.setFromEuler(tmpEuler);
          targetQuat.copy(bones.headBaseQ).multiply(tmpQuat);
          bones.head.quaternion.slerp(targetQuat, 0.1);
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      applyAppearanceFnRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro?.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            if (!m) continue;
            const std = m as THREE.MeshStandardMaterial;
            std.map?.dispose();
            m.dispose();
          }
        }
      });
      for (const entry of customMaterials) {
        entry.hologramMat.dispose();
      }
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [avatarModel]);

  return (
    <div className={`relative w-full h-full select-none ${className}`}>
      <div ref={containerRef} className="w-full h-full" />

      {loadStatus === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040914]/70 text-cyan-300 text-[10px] font-mono gap-1.5 pointer-events-none">
          <div className="w-7 h-7 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
          <span>INITIALIZING MAYA 3D...</span>
        </div>
      )}

      {loadStatus === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-cyan-950/60 to-[#040914] p-3 text-center">
          <img
            src={
              typeof window !== 'undefined' && window.location.pathname.startsWith('/sphinx')
                ? '/sphinx/maya_logo_final.png'
                : '/maya_logo_final.png'
            }
            alt="Maya Avatar"
            className="w-16 h-16 rounded-full object-cover border border-cyan-400/60 shadow-[0_0_20px_rgba(34,211,238,0.4)] mb-1.5"
          />
          <span className="text-[10px] text-cyan-200 font-bold">Maya Portrait Mode</span>
        </div>
      )}
    </div>
  );
};
