import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const mindwaveVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const mindwaveFragmentShader = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uFade;
  uniform float uLengthScale;

  float rand(vec2 co) {
    return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    float angle = vUv.x * 6.2831853;

    // Counter-rotating helical neural plasma ribbons spiraling down the funnel
    float helixA = sin(angle * 6.0 + vUv.y * 22.0 * uLengthScale - uTime * 5.0) * 0.5 + 0.5;
    float helixB = sin(angle * 4.0 - vUv.y * 18.0 * uLengthScale - uTime * 4.0) * 0.5 + 0.5;
    float plasmaRibbons = pow(helixA, 2.2) * 0.75 + pow(helixB, 2.6) * 0.65;

    // Pulsing longitudinal harmonic waves rushing from toroidal throat into MindWave
    float waveRings = pow(sin(vUv.y * 42.0 * uLengthScale - uTime * 9.0) * 0.5 + 0.5, 4.0);

    // High-speed EEG frequency streaks
    float numStreaks = 180.0;
    float streakId = floor(vUv.x * numStreaks);
    float offset = rand(vec2(streakId, 1.0)) * 50.0;
    float speed = 16.0 + rand(vec2(streakId, 2.0)) * 22.0;
    float waveOsc = sin(vUv.x * 24.0 + uTime * 4.0) * (0.04 / max(1.0, uLengthScale));
    float y = fract((vUv.y + waveOsc) * 5.0 * uLengthScale + uTime * speed + offset);
    float streakIntensity = smoothstep(0.80, 0.96, y) * (1.0 - smoothstep(0.96, 1.0, y));
    streakIntensity *= step(0.32, rand(vec2(streakId, 3.0)));

    // Toroidal Cyan/Gold at entry (+Y, vUv.y -> 1.0) shifting to MindWave Theta Violet & Magenta (-Y, vUv.y -> 0.0)
    vec3 deepTheta = vec3(0.03, 0.015, 0.10);
    vec3 cyanPulse = vec3(0.0, 0.94, 1.0);       // #00f0ff
    vec3 solarGold = vec3(0.98, 0.75, 0.14);     // #fbbf24
    vec3 violetGlow = vec3(0.66, 0.33, 0.97);    // #a855f7
    vec3 magentaPulse = vec3(0.95, 0.15, 0.85);  // #f426d9

    vec3 throatColor = mix(cyanPulse, solarGold, helixB * 0.45);
    vec3 mindwaveColor = mix(violetGlow, magentaPulse, sin(uTime * 2.0 + vUv.x * 6.2831853) * 0.5 + 0.5);
    vec3 baseGrad = mix(mindwaveColor, throatColor, smoothstep(0.15, 0.92, vUv.y));

    vec3 finalColor = deepTheta
      + baseGrad * (plasmaRibbons * 1.15 + waveRings * 0.85)
      + mix(cyanPulse, magentaPulse, 1.0 - vUv.y) * streakIntensity * 3.0;

    float exitMargin = 0.10 / max(1.0, uLengthScale * 0.65);
    float entryMargin = 0.12 / max(1.0, uLengthScale * 0.65);
    float mouthMask = smoothstep(0.0, exitMargin, vUv.y) * (1.0 - smoothstep(1.0 - entryMargin, 1.0, vUv.y));
    float energyDensity = clamp(0.18 + plasmaRibbons * 0.42 + waveRings * 0.30 + streakIntensity * 0.75, 0.0, 1.0);
    gl_FragColor = vec4(finalColor, mouthMask * energyDensity * uFade);
  }
`;

const WormholeMindWave = ({
  position = [0, 4, -130],
  rotation = [Math.PI / 2, 0, 0],
  length = 1480,
  radius = 185,
  visible = true
}) => {
  const lengthScale = Math.max(1.0, length / 370.0);
  const materialRef = useRef();
  const filamentMatRef = useRef();
  const photonMatRef = useRef();
  const ringMatRefs = useRef([]);
  const ringsRef = useRef();
  const filamentsRef = useRef();
  const photonsRef = useRef();

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uFade: { value: 1.0 },
    uLengthScale: { value: lengthScale },
  }), []);

  // Soft circular glow texture so streaming quantum photons render as smooth orbs (not squares)
  const photonTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.70, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Scaled tapered accelerator rings from Toroidal throat (+Y, narrow) to MindWave exit (-Y, wide)
  const ringConfigs = useMemo(() => {
    const count = Math.max(12, Math.round(12 * lengthScale * 0.5));
    const items = [];
    for (let i = 0; i < count; i++) {
      const frac = i / (count - 1); // 0 = MindWave exit (-Y), 1 = Toroidal entry (+Y)
      const yPos = (-0.46 + frac * 0.92) * length;
      const r = THREE.MathUtils.lerp(radius * 1.12, radius * 0.54, frac) * 0.95;
      const palette = i % 3 === 0 ? ['#38bdf8', '#0284c7'] : (i % 3 === 1 ? ['#a855f7', '#7e22ce'] : ['#fbbf24', '#d97706']);
      items.push({ yPos, r, tube: Math.max(1.2, r * 0.013), color: palette[0], emissive: palette[1] });
    }
    return items;
  }, [length, radius, lengthScale]);

  // 6 helical plasma filaments hugging the tapered funnel interior
  const filamentGeo = useMemo(() => {
    const numStrands = 6;
    const steps = Math.max(48, Math.round(48 * lengthScale));
    const positions = [];
    const colors = [];
    const cCyan = new THREE.Color('#00f0ff');
    const cGold = new THREE.Color('#fbbf24');
    const cViolet = new THREE.Color('#a855f7');

    for (let s = 0; s < numStrands; s++) {
      const baseAngle = (s / numStrands) * Math.PI * 2;
      for (let i = 0; i < steps; i++) {
        const f1 = i / steps;
        const f2 = (i + 1) / steps;
        const y1 = (-0.48 + f1 * 0.96) * length;
        const y2 = (-0.48 + f2 * 0.96) * length;
        const r1 = THREE.MathUtils.lerp(radius * 1.10, radius * 0.52, f1) * 0.90;
        const r2 = THREE.MathUtils.lerp(radius * 1.10, radius * 0.52, f2) * 0.90;
        const a1 = baseAngle + f1 * Math.PI * 5.0 * lengthScale;
        const a2 = baseAngle + f2 * Math.PI * 5.0 * lengthScale;

        positions.push(
          r1 * Math.cos(a1), y1, r1 * Math.sin(a1),
          r2 * Math.cos(a2), y2, r2 * Math.sin(a2)
        );

        const col1 = new THREE.Color().lerpColors(s % 2 === 0 ? cViolet : cCyan, cGold, f1 * 0.65);
        const col2 = new THREE.Color().lerpColors(s % 2 === 0 ? cViolet : cCyan, cGold, f2 * 0.65);
        colors.push(col1.r, col1.g, col1.b, col2.r, col2.g, col2.b);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geo;
  }, [length, radius, lengthScale]);

  // Scaled streaming quantum photons racing from MindWave toward Toroidal entry (+Y)
  const photonData = useMemo(() => {
    const count = Math.min(600, Math.round(220 * Math.sqrt(lengthScale) * 1.2));
    const seeds = [];
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#00f0ff'),
      new THREE.Color('#a855f7'),
      new THREE.Color('#f426d9'),
      new THREE.Color('#fbbf24'),
    ];

    for (let i = 0; i < count; i++) {
      const tNorm = Math.random();
      const baseAngle = Math.random() * Math.PI * 2;
      const radFactor = 0.62 + Math.random() * 0.30;
      const speed = 0.35 + Math.random() * 0.65;
      seeds.push({ tNorm, baseAngle, radFactor, speed });

      const r = THREE.MathUtils.lerp(radius * 1.05, radius * 0.50, tNorm) * radFactor;
      const y = (tNorm - 0.5) * length;
      positions[i * 3] = r * Math.cos(baseAngle);
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = r * Math.sin(baseAngle);

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    return { count, seeds, initPositions: positions, colors };
  }, [length, radius, lengthScale]);

  useEffect(() => {
    return () => {
      filamentGeo.dispose();
    };
  }, [filamentGeo]);

  useEffect(() => {
    return () => {
      photonTex?.dispose?.();
    };
  }, [photonTex]);

  useFrame((state, delta) => {
    if (!visible) return;
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    const curP = (typeof window !== 'undefined' && window._isTransitActive && window._warpProgress !== undefined)
      ? window._warpProgress
      : (typeof window !== 'undefined' && window._currentProgress !== undefined ? window._currentProgress : 0.024);
    const fadeIn = THREE.MathUtils.smoothstep(curP, 0.0172, 0.0202);
    const fadeOut = 1.0 - THREE.MathUtils.smoothstep(curP, 0.0305, 0.0332);
    const fade = fadeIn * fadeOut;

    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = t;
      materialRef.current.uniforms.uFade.value = fade;
      materialRef.current.uniforms.uLengthScale.value = lengthScale;
    }
    if (filamentMatRef.current) {
      filamentMatRef.current.opacity = 0.85 * fade;
    }
    if (photonMatRef.current) {
      photonMatRef.current.opacity = 0.9 * fade;
    }
    const rMats = ringMatRefs.current;
    for (let i = 0; i < rMats.length; i++) {
      if (rMats[i]) rMats[i].opacity = 0.58 * fade;
    }
    if (ringsRef.current) {
      ringsRef.current.rotation.y = t * 0.85;
    }
    if (filamentsRef.current) {
      filamentsRef.current.rotation.y = -t * 0.70;
    }
    if (photonsRef.current) {
      const posAttr = photonsRef.current.geometry.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < photonData.count; i++) {
        const s = photonData.seeds[i];
        s.tNorm = (s.tNorm + (dt * s.speed) / lengthScale) % 1.0;
        const r = THREE.MathUtils.lerp(radius * 1.05, radius * 0.50, s.tNorm) * s.radFactor;
        const y = (s.tNorm - 0.5) * length;
        const a = s.baseAngle + s.tNorm * 8.0 * lengthScale + t * 1.5;
        arr[i * 3] = r * Math.cos(a);
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = r * Math.sin(a);
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <group position={position} rotation={rotation} visible={visible}>
      {/* Tapered Toroidal -> MindWave Plasma Conduit (+Y = Toroidal entry narrow, -Y = MindWave exit wide) */}
      <mesh>
        <cylinderGeometry args={[radius * 0.55, radius * 1.15, length, 64, 64, true]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={mindwaveVertexShader}
          fragmentShader={mindwaveFragmentShader}
          uniforms={uniforms}
          side={THREE.DoubleSide}
          transparent={true}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* 6 Helical Quantum Energy Filaments */}
      <group ref={filamentsRef}>
        <lineSegments geometry={filamentGeo}>
          <lineBasicMaterial
            ref={filamentMatRef}
            vertexColors
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      </group>

      {/* 12 Tapered Counter-Rotating Luminous Accelerator Rings */}
      <group ref={ringsRef}>
        {ringConfigs.map((rc, idx) => (
          <mesh key={idx} position={[0, rc.yPos, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[rc.r, rc.tube, 14, 56]} />
            <meshStandardMaterial
              ref={(el) => { ringMatRefs.current[idx] = el; }}
              color={rc.color}
              emissive={rc.emissive}
              emissiveIntensity={1.65}
              roughness={0.08}
              metalness={0.94}
              transparent
              opacity={0.58}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* 220 Streaming Quantum Photons */}
      <points ref={photonsRef}>
        <bufferGeometry key={photonData.count}>
          <bufferAttribute
            attach="attributes-position"
            count={photonData.count}
            array={photonData.initPositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={photonData.count}
            array={photonData.colors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          ref={photonMatRef}
          map={photonTex}
          alphaTest={0.01}
          size={9.5}
          vertexColors
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
};

export default WormholeMindWave;
