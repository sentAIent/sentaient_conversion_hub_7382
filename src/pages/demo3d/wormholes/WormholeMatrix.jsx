import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { loadUserPreferences, USER_PREFS_EVENT } from '../../../services/userPreferences';
import { computeHubRingLayout } from '../components/MiniWorldsHub';

const matrixVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MODE_INDEX = {
  vortex: 0,
  nebula: 1,
  prism: 2,
  warp: 3,
  plasma: 4,
};

const MODE_ROT_SPEED = {
  0: 0.08,
  1: 0.035,
  2: -0.05,
  3: 0.02,
  4: 0.06,
};

function resolveInitialMode(prefs) {
  if (prefs?.hubBackgroundMode && typeof prefs.hubBackgroundMode === 'string') {
    return prefs.hubBackgroundMode;
  }
  return prefs?.hubBackgroundVortex === false ? 'void' : 'warp';
}

const matrixFragmentShader = `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uFromMode;
  uniform float uToMode;
  uniform float uBlend;
  varying vec2 vUv;

  const float TAU = 6.28318530718;

  float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
  }

  float hexDist(vec2 p) {
      p = abs(p);
      float c = dot(p, normalize(vec2(1.0, 1.7320508)));
      return max(c, p.x);
  }

  vec3 designVortex(vec2 uv, float t) {
    // Create active rotational swirl around the wormhole cylinder circumference
    float rotOffset = t * 0.06;
    float columns = 54.0;
    vec2 gridId = vec2(floor((uv.x + rotOffset) * columns), uv.y);

    // Vary falling stream speed per column
    float speed = random(vec2(gridId.x, 0.0)) * 0.45 + 0.25;
    float offset = t * speed;

    // Add cascading grid lines
    float yPos = fract(uv.y * 18.0 + offset);
    float glow = smoothstep(0.12, 0.88, yPos);

    // Abstract characters logic (dots/dashes/energy packets)
    float ch = step(0.48, random(floor(vec2(uv.x + rotOffset, uv.y) * vec2(columns, 18.0) + vec2(0.0, offset))));

    // Saturated SentAIent electric blue, laser cyan, and deep space sapphire
    vec3 electricBlue = vec3(0.06, 0.58, 1.0);    // #0f94ff
    vec3 vividCyan = vec3(0.15, 0.92, 1.0);       // #26ebff
    vec3 royalSapphire = vec3(0.015, 0.10, 0.45); // Deep pure sapphire backing

    vec3 streamColor = mix(electricBlue, vividCyan, ch * 0.60);
    vec3 color = streamColor * glow * ch * 2.2;

    // Deep saturated edge glow with clamped math (100% safe from macOS GPU driver NaN resets)
    float edgeDist = clamp(1.0 - abs(uv.x - 0.5) * 2.0, 0.0, 1.0);
    float edgeGlow = edgeDist * edgeDist * 0.40;
    color += royalSapphire * edgeGlow * (glow * 0.7 + 0.3);
    return color;
  }

  vec3 designNebula(vec2 uv, float t) {
    float angle = uv.y * TAU;
    float d = uv.x * 14.0 - t * 0.42;

    float w1 = sin(angle * 2.0 + sin(d * 0.65 - t * 0.3) * 1.45 + d * 0.38);
    float w2 = cos(angle * 3.0 - cos(d * 0.52 + t * 0.25) * 1.35 + d * 0.62);
    float w3 = sin(angle * 5.0 + w1 * 1.15 - w2 * 0.85 + d * 0.45 - t * 0.38);

    float aurora = clamp(0.5 + 0.32 * w1 + 0.22 * w2 + 0.18 * w3, 0.0, 1.0);
    float ribbon = pow(clamp(aurora, 0.0, 1.0), 1.85);
    float ridge = pow(clamp(1.0 - abs(w1 + w2 * 0.45) * 0.75, 0.0, 1.0), 4.0);

    vec3 deepSapphire = vec3(0.015, 0.07, 0.24);   // Deep midnight SentAIent blue
    vec3 sentaientBlue = vec3(0.376, 0.663, 1.0);  // #60a9ff
    vec3 iceSky = vec3(0.68, 0.86, 1.0);           // #addbff bright sky highlight

    float edgeDist = clamp(1.0 - abs(uv.x - 0.5) * 2.0, 0.0, 1.0);
    float radial = 0.32 + 0.68 * edgeDist * edgeDist;

    vec3 color = mix(deepSapphire, sentaientBlue, ribbon) * radial * 1.15;
    color += mix(sentaientBlue, iceSky, clamp(0.5 + 0.5 * w3, 0.0, 1.0)) * ridge * 0.95 * radial;

    // Seamless integer-wrapped twinkling stardust
    float starCol = mod(floor(uv.y * 48.0), 48.0);
    float starRow = floor(uv.x * 36.0 - t * 0.12);
    float starHash = random(vec2(starCol, starRow));
    vec2 starUv = vec2(fract(uv.y * 48.0) - 0.5, fract(uv.x * 36.0 - t * 0.12) - 0.5);
    float starSpot = smoothstep(0.16, 0.0, length(starUv));
    float twinkle = 0.45 + 0.55 * sin(t * 3.2 + starHash * TAU);
    color += mix(iceSky, vec3(0.90, 0.96, 1.0), starHash) * starSpot * step(0.86, starHash) * twinkle * 1.8;

    return color;
  }

  vec3 designPrism(vec2 uv, float t) {
    vec2 p = vec2(uv.y * 24.0, (uv.x * 40.0 + t * 0.85) * 1.1547005);
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    vec2 id = p - gv;

    float hd = hexDist(gv);
    float border = smoothstep(0.42, 0.495, hd);
    float glowEdge = smoothstep(0.32, 0.50, hd);

    float pulse = 0.5 + 0.5 * sin(uv.x * 46.0 + t * 2.8);
    float pulseBoost = pow(clamp(pulse, 0.0, 1.0), 2.2);

    float wrappedX = mod(floor(id.x * 2.0 + 0.5), 48.0);
    float cellRand = random(vec2(wrappedX, floor(id.y + 0.5)));
    float sparkle = step(0.80, cellRand) * (0.45 + 0.55 * sin(t * 2.4 + cellRand * TAU));
    float cellFill = smoothstep(0.46, 0.05, hd) * sparkle;

    vec3 emerald = vec3(0.06, 0.85, 0.58);
    vec3 laserCyan = vec3(0.04, 0.82, 0.98);
    vec3 deepTeal = vec3(0.01, 0.14, 0.18);

    float hueMix = clamp(0.5 + 0.5 * sin(uv.y * TAU * 2.0 + uv.x * 8.0 + t * 0.9), 0.0, 1.0);
    vec3 lineColor = mix(emerald, laserCyan, hueMix);

    float edgeDist = clamp(1.0 - abs(uv.x - 0.5) * 2.0, 0.0, 1.0);
    float radial = 0.4 + 0.6 * edgeDist;

    vec3 color = deepTeal * radial * 0.9;
    color += lineColor * border * (0.95 + 1.05 * pulseBoost) * radial;
    color += lineColor * glowEdge * 0.28 * (0.6 + 0.4 * pulseBoost) * radial;
    color += mix(emerald, laserCyan, cellRand) * cellFill * 0.85 * radial;
    return color;
  }

  vec3 designWarp(vec2 uv, float t) {
    vec3 iceBlue = vec3(0.76, 0.90, 1.0);          // #c2e5ff starlight highlight
    vec3 sentaientBlue = vec3(0.376, 0.663, 1.0);  // #60a9ff primary warp streaks
    vec3 deepSapphire = vec3(0.015, 0.075, 0.26);  // Deep SentAIent sapphire backing

    // Primary warp streak layer (72 seamless columns)
    float cols1 = 72.0;
    float c1 = mod(floor(uv.y * cols1), cols1);
    float h1 = random(vec2(c1, 1.7));
    float sp1 = 0.55 + h1 * 1.45;
    float fx1 = fract(uv.y * cols1);
    float lineMask1 = smoothstep(0.32, 0.0, abs(fx1 - 0.5));
    float fy1 = 1.0 - fract(uv.x * 3.6 + t * sp1 + h1 * 7.0);
    float streak1 = smoothstep(0.0, 0.82, fy1) * smoothstep(1.0, 0.88, fy1);
    float head1 = smoothstep(0.76, 0.90, fy1) * smoothstep(1.0, 0.91, fy1);
    vec3 col1 = mix(sentaientBlue, iceBlue, step(0.62, h1));
    vec3 layer1 = col1 * lineMask1 * (streak1 * 1.05 + head1 * 1.85) * step(0.34, h1);

    // Secondary high-density streak layer (128 seamless columns)
    float cols2 = 128.0;
    float c2 = mod(floor(uv.y * cols2), cols2);
    float h2 = random(vec2(c2, 9.3));
    float sp2 = 0.95 + h2 * 2.1;
    float fx2 = fract(uv.y * cols2);
    float lineMask2 = smoothstep(0.28, 0.0, abs(fx2 - 0.5));
    float fy2 = 1.0 - fract(uv.x * 6.0 + t * sp2 + h2 * 13.0);
    float streak2 = smoothstep(0.2, 0.88, fy2) * smoothstep(1.0, 0.92, fy2);
    vec3 col2 = mix(sentaientBlue, iceBlue, step(0.78, h2));
    vec3 layer2 = col2 * lineMask2 * streak2 * 0.95 * step(0.56, h2);

    float edgeDist = clamp(1.0 - abs(uv.x - 0.5) * 2.0, 0.0, 1.0);
    float radial = 0.35 + 0.65 * edgeDist;

    vec3 color = deepSapphire * (0.42 + 0.58 * edgeDist * edgeDist);
    color += (layer1 + layer2) * radial;
    return color;
  }

  vec3 designPlasma(vec2 uv, float t) {
    float angle = uv.y * TAU;
    float d = uv.x * 16.0;

    float waveA = sin(angle * 3.0 + d * 0.85 - t * 1.35);
    float waveB = cos(angle * 4.0 - d * 1.05 + t * 1.10);
    float waveC = sin(angle * 7.0 + waveA * 1.25 + waveB * 1.15 - t * 0.75 + d * 0.55);

    float inter = clamp(0.5 + 0.25 * waveA + 0.25 * waveB + 0.25 * waveC, 0.0, 1.0);
    float caustic = pow(clamp(1.0 - abs(waveA * waveB + waveC * 0.35), 0.0, 1.0), 3.6);
    float glowField = pow(inter, 1.65);

    vec3 deepCobalt = vec3(0.02, 0.08, 0.26);      // Deep SentAIent cobalt
    vec3 sentaientBlue = vec3(0.376, 0.663, 1.0);  // #60a9ff
    vec3 brightSky = vec3(0.72, 0.88, 1.0);        // #b8e0ff caustic ridges

    float edgeDist = clamp(1.0 - abs(uv.x - 0.5) * 2.0, 0.0, 1.0);
    float radial = 0.35 + 0.65 * edgeDist * edgeDist;

    vec3 color = mix(deepCobalt, sentaientBlue, glowField) * radial * 1.08;
    color += mix(sentaientBlue, brightSky, clamp(0.5 + 0.5 * waveC, 0.0, 1.0)) * caustic * 1.35 * radial;
    return color;
  }

  vec3 evalDesign(int m, vec2 uv, float t) {
    if (m == 1) return designNebula(uv, t);
    if (m == 2) return designPrism(uv, t);
    if (m == 3) return designWarp(uv, t);
    if (m == 4) return designPlasma(uv, t);
    return designVortex(uv, t);
  }

  void main() {
    int fromIdx = int(floor(uFromMode + 0.5));
    int toIdx = int(floor(uToMode + 0.5));
    vec3 color = evalDesign(toIdx, vUv, uTime);
    if (uBlend < 0.999 && fromIdx != toIdx) {
      vec3 prevColor = evalDesign(fromIdx, vUv, uTime);
      float k = smoothstep(0.0, 1.0, clamp(uBlend, 0.0, 1.0));
      color = mix(prevColor, color, k);
    }
    gl_FragColor = vec4(color, uOpacity);
  }
`;

const WormholeMatrix = ({ cameraZ = 1120, startZ = 1210, endZ = 10, visible = true }) => {
  const { size } = useThree();
  const meshRef = useRef();
  const materialRef = useRef();
  const { hubCenterY, ringInnerR } = computeHubRingLayout(size?.width || 1280, size?.height || 900);
  const tiltX = Math.atan2(hubCenterY, 510);
  const nearLocalZ = startZ - cameraZ;
  const farDist = Math.max(200, cameraZ - endZ);
  const hubRayDist = Math.hypot(hubCenterY, 510);
  const tunnelRadius = Math.max(160, ringInnerR * (farDist / hubRayDist));
  const [bgMode, setBgMode] = useState(() => resolveInitialMode(loadUserPreferences()));
  const initialIdx = MODE_INDEX[bgMode] ?? 0;
  const isInitialActive = visible && bgMode !== 'void';

  const fromModeRef = useRef(initialIdx);
  const toModeRef = useRef(initialIdx);
  const blendRef = useRef(1.0);
  const rotSpeedRef = useRef(isInitialActive ? (MODE_ROT_SPEED[initialIdx] ?? 0.08) : 0.0);
  const rotAccRef = useRef(0);
  const speedRef = useRef(isInitialActive ? 1.0 : 0.0);
  const opacityRef = useRef(isInitialActive ? 1.0 : 0.0);
  const timeAccRef = useRef(0);

  useEffect(() => {
    const syncBgMode = (prefs) => {
      const nextPrefs = prefs || loadUserPreferences();
      setBgMode(resolveInitialMode(nextPrefs));
    };
    const onPrefs = (ev) => syncBgMode(ev?.detail);
    const onStorage = () => syncBgMode();
    window.addEventListener(USER_PREFS_EVENT, onPrefs);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(USER_PREFS_EVENT, onPrefs);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    if (bgMode === 'void') return;
    const nextIdx = MODE_INDEX[bgMode] ?? 0;
    if (nextIdx === toModeRef.current && blendRef.current >= 0.999) return;
    if (opacityRef.current <= 0.02) {
      fromModeRef.current = nextIdx;
      toModeRef.current = nextIdx;
      blendRef.current = 1.0;
    } else {
      fromModeRef.current = toModeRef.current;
      toModeRef.current = nextIdx;
      blendRef.current = 0.0;
    }
  }, [bgMode]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uOpacity: { value: isInitialActive ? 1.0 : 0.0 },
    uFromMode: { value: initialIdx },
    uToMode: { value: initialIdx },
    uBlend: { value: 1.0 },
  }), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetOn = Boolean(visible && bgMode !== 'void');
    const targetVal = targetOn ? 1.0 : 0.0;
    const targetRotSpeed = targetOn ? (MODE_ROT_SPEED[toModeRef.current] ?? 0.08) : 0.0;

    speedRef.current += (targetVal - speedRef.current) * Math.min(1, dt * 3.8);
    opacityRef.current += (targetVal - opacityRef.current) * Math.min(1, dt * 4.2);
    rotSpeedRef.current += (targetRotSpeed - rotSpeedRef.current) * Math.min(1, dt * 3.2);
    if (blendRef.current < 1.0) {
      blendRef.current = Math.min(1.0, blendRef.current + dt * 2.4);
    }

    const isMeshVisible = opacityRef.current > 0.005;
    if (meshRef.current) {
      meshRef.current.visible = isMeshVisible;
      if (isMeshVisible) {
        timeAccRef.current += dt * speedRef.current;
        rotAccRef.current += dt * rotSpeedRef.current;
        meshRef.current.rotation.z = rotAccRef.current;
      }
    }

    if (materialRef.current && isMeshVisible) {
      materialRef.current.uniforms.uTime.value = timeAccRef.current;
      materialRef.current.uniforms.uOpacity.value = opacityRef.current;
      materialRef.current.uniforms.uFromMode.value = fromModeRef.current;
      materialRef.current.uniforms.uToMode.value = toModeRef.current;
      materialRef.current.uniforms.uBlend.value = blendRef.current;
    }
  });

  const path = useMemo(() => {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, nearLocalZ),
      new THREE.Vector3(0, 0, -farDist),
    ]);
  }, [nearLocalZ, farDist]);

  return (
    <group position={[0, 0, cameraZ]} rotation={[tiltX, 0, 0]}>
      <mesh ref={meshRef}>
        {/* Straight, wobble-free tunnel aligned to camera->Hub center ray & flush with Inner Electric Blue Rim */}
        <tubeGeometry args={[path, 4, tunnelRadius, 36, false]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={matrixVertexShader}
          fragmentShader={matrixFragmentShader}
          uniforms={uniforms}
          side={THREE.BackSide}
          transparent={true}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
};

export default WormholeMatrix;
