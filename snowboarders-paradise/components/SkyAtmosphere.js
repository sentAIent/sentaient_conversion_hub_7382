import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Sparkles } from '@react-three/drei';
import { getActiveZoneId, getZoneConfig } from './ZoneData';
import {
  getCinemaPreset,
  normalizeCinemaMode,
  buildRidgedMountainGeometry,
} from '../services/alpineVisuals';

export function SkyAtmosphere({ mode = 'RED_BULL_CINEMA', zoneId }) {
  const activeId = zoneId || getActiveZoneId();
  const cfg = useMemo(() => getZoneConfig(activeId), [activeId]);
  const normalizedMode = normalizeCinemaMode(mode);
  const preset = useMemo(() => getCinemaPreset(normalizedMode, cfg), [normalizedMode, cfg]);

  const modeInt = useMemo(() => {
    if (normalizedMode === 'ALPENGLOW') return 1;
    if (normalizedMode === 'NIGHT') return 2;
    if (normalizedMode === 'STORM_NOIR') return 3;
    return 0;
  }, [normalizedMode]);

  // Shadow-tracking key sun light ref so crisp shadows follow the rider down the 2000m mountain
  const sunLightRef = useRef();
  const sunTargetRef = useRef();
  const sunOffsetVec = useMemo(() => new THREE.Vector3(...preset.sunPosition).normalize().multiplyScalar(220), [preset]);

  useEffect(() => {
    if (sunLightRef.current && sunTargetRef.current) {
      sunLightRef.current.target = sunTargetRef.current;
    }
  }, []);

  useFrame(() => {
    const sun = sunLightRef.current;
    const target = sunTargetRef.current;
    if (!sun || !target) return;
    if (sun.target !== target) sun.target = target;
    const p = (typeof window !== 'undefined' && window.playerWorldPos) ? window.playerWorldPos : null;
    if (p) {
      target.position.set(p.x, p.y, p.z);
      target.updateMatrixWorld();
      sun.position.set(p.x + sunOffsetVec.x, p.y + Math.max(90, sunOffsetVec.y), p.z + sunOffsetVec.z);
    }
  });

  // Procedural alpine sky dome shader supporting all 5 cinema presets + high-altitude cirrus cloud wisps
  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uMode: { value: modeInt },
        uSunPosition: { value: new THREE.Vector3(...preset.sunPosition).normalize() },
        uZenithColor: { value: new THREE.Color(preset.zenithColor) },
        uHorizonColor: { value: new THREE.Color(preset.horizonColor) },
        uCloudColor: { value: new THREE.Color(preset.cloudColor) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPosition;
        uniform vec3 uSunPosition;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uCloudColor;
        uniform int uMode;

        float skyHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float skyNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = skyHash(i);
          float b = skyHash(i + vec2(1.0, 0.0));
          float c = skyHash(i + vec2(0.0, 1.0));
          float d = skyHash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float cirrusFbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 4; i++) {
            v += amp * skyNoise(p);
            p *= 2.05;
            amp *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldPosition - vec3(0.0, 400.0, -200.0));
          float h = dir.y;
          vec3 sky;

          if (uMode == 1) {
            // ALPENGLOW / FOURTH PHASE GOLDEN HOUR
            vec3 zenithColor   = vec3(0.07, 0.03, 0.20);
            vec3 midSkyColor   = vec3(0.62, 0.17, 0.39);
            vec3 lowerSkyColor = vec3(0.94, 0.42, 0.24);
            vec3 horizonColor  = vec3(1.00, 0.68, 0.34);
            vec3 snowHazeColor = vec3(0.26, 0.11, 0.30);

            if (h > 0.25) sky = mix(midSkyColor, zenithColor, clamp((h - 0.25) / 0.75, 0.0, 1.0));
            else if (h > 0.08) sky = mix(lowerSkyColor, midSkyColor, clamp((h - 0.08) / 0.17, 0.0, 1.0));
            else if (h > 0.0) sky = mix(horizonColor, lowerSkyColor, clamp(h / 0.08, 0.0, 1.0));
            else sky = mix(snowHazeColor, horizonColor, clamp((h + 0.35) / 0.35, 0.0, 1.0));

            float sunDot = max(0.0, dot(dir, uSunPosition));
            float corona = pow(sunDot, 5.0) * 0.65 + pow(sunDot, 28.0) * 0.95;
            float sunDisc = smoothstep(0.996, 0.9996, sunDot) * 3.2;
            sky += vec3(1.0, 0.48, 0.24) * corona + vec3(1.0, 0.93, 0.78) * sunDisc;

          } else if (uMode == 2) {
            // ARCTIC AURORA NIGHT
            vec3 zenithColor   = vec3(0.01, 0.02, 0.06);
            vec3 midSkyColor   = vec3(0.03, 0.07, 0.18);
            vec3 lowerSkyColor = vec3(0.06, 0.15, 0.28);
            vec3 horizonColor  = vec3(0.08, 0.22, 0.35);
            vec3 snowHazeColor = vec3(0.02, 0.05, 0.12);

            if (h > 0.25) sky = mix(midSkyColor, zenithColor, clamp((h - 0.25) / 0.75, 0.0, 1.0));
            else if (h > 0.08) sky = mix(lowerSkyColor, midSkyColor, clamp((h - 0.08) / 0.17, 0.0, 1.0));
            else if (h > 0.0) sky = mix(horizonColor, lowerSkyColor, clamp(h / 0.08, 0.0, 1.0));
            else sky = mix(snowHazeColor, horizonColor, clamp((h + 0.35) / 0.35, 0.0, 1.0));

            // Flowing emerald/cyan polar aurora ribbons
            if (h > 0.06 && h < 0.52) {
              float wave = sin(dir.x * 11.0 + dir.z * 5.0) * 0.5 + 0.5;
              float curtain = smoothstep(0.06, 0.22, h) * smoothstep(0.52, 0.26, h);
              float shimmer = cirrusFbm(vec2(dir.x * 6.0, h * 10.0));
              vec3 auroraCol = mix(vec3(0.08, 0.78, 0.52), vec3(0.14, 0.58, 0.95), wave);
              sky += auroraCol * curtain * shimmer * 0.65;
            }

            // Crisp moon
            float moonDot = max(0.0, dot(dir, uSunPosition));
            float moonCorona = pow(moonDot, 14.0) * 0.28;
            float moonDisc = smoothstep(0.997, 0.9998, moonDot) * 2.0;
            sky += vec3(0.75, 0.88, 1.0) * (moonCorona + moonDisc);

          } else if (uMode == 3) {
            // ALASKA STORM NOIR (overcast dramatic clouds)
            vec3 overcast = mix(uHorizonColor, uZenithColor, clamp(h * 1.4, 0.0, 1.0));
            float stormClouds = cirrusFbm(dir.xz / max(0.18, abs(h) + 0.18) * 2.2);
            sky = mix(overcast * 0.78, overcast * 1.18, stormClouds);

          } else {
            // RED BULL CINEMA & BLUEBIRD 4K (Rayleigh alpine sky)
            vec3 midSkyColor   = mix(uZenithColor, uHorizonColor, 0.45);
            vec3 lowerSkyColor = mix(midSkyColor, uHorizonColor, 0.68);
            vec3 snowHazeColor = mix(uHorizonColor, vec3(0.22, 0.36, 0.58), 0.42);

            if (h > 0.25) sky = mix(midSkyColor, uZenithColor, clamp((h - 0.25) / 0.75, 0.0, 1.0));
            else if (h > 0.08) sky = mix(lowerSkyColor, midSkyColor, clamp((h - 0.08) / 0.17, 0.0, 1.0));
            else if (h > 0.0) sky = mix(uHorizonColor, lowerSkyColor, clamp(h / 0.08, 0.0, 1.0));
            else sky = mix(snowHazeColor, uHorizonColor, clamp((h + 0.35) / 0.35, 0.0, 1.0));

            // Atmospheric Rayleigh horizon band + crisp alpine sun corona
            float sunDot = max(0.0, dot(dir, uSunPosition));
            float wideCorona = pow(sunDot, 5.0) * 0.42;
            float tightCorona = pow(sunDot, 32.0) * 0.85;
            float sunDisc = smoothstep(0.995, 0.9996, sunDot) * 3.0;
            sky += vec3(1.0, 0.94, 0.82) * (wideCorona + tightCorona) + vec3(1.0, 1.0, 0.98) * sunDisc;
          }

          // Subtle high-altitude cirrus cloud wisps on daytime/alpenglow skies
          if (uMode != 2 && h > 0.04) {
            vec2 cloudUV = dir.xz / (h + 0.18) * 1.4;
            float clouds = cirrusFbm(cloudUV * vec2(1.0, 2.2));
            float cloudMask = smoothstep(0.52, 0.82, clouds) * smoothstep(0.04, 0.20, h) * smoothstep(0.95, 0.35, h);
            float opacity = (uMode == 3) ? 0.52 : 0.28;
            sky = mix(sky, uCloudColor, cloudMask * opacity);
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
    });
  }, [modeInt, preset]);

  // Procedurally sculpted jagged alpine horizon massifs (Art of Flight panoramic ring)
  const mountainMassifs = useMemo(() => {
    const configs = [
      { pos: [0, -180, -3700], rotY: 0.05, w: 3400, d: 1800, h: 1650, seed: 1 },
      { pos: [-2200, -190, -3100], rotY: 0.48, w: 3000, d: 1700, h: 1800, seed: 2 },
      { pos: [2300, -190, -3050], rotY: -0.45, w: 3100, d: 1700, h: 1700, seed: 3 },
      { pos: [-3550, -210, -900], rotY: 1.25, w: 3000, d: 1700, h: 1500, seed: 4 },
      { pos: [3550, -210, -850], rotY: -1.25, w: 3100, d: 1700, h: 1550, seed: 5 },
      { pos: [-2500, -220, 1700], rotY: 2.35, w: 2900, d: 1600, h: 1400, seed: 6 },
      { pos: [2600, -220, 1800], rotY: -2.35, w: 2900, d: 1600, h: 1450, seed: 7 },
      { pos: [0, -230, 3450], rotY: Math.PI, w: 3400, d: 1800, h: 1350, seed: 8 },
    ];
    return configs.map((c) => ({
      ...c,
      geometry: buildRidgedMountainGeometry(c.w, c.d, c.h, c.seed),
    }));
  }, []);

  useEffect(() => {
    return () => {
      mountainMassifs.forEach((m) => m.geometry?.dispose?.());
    };
  }, [mountainMassifs]);

  return (
    <group>
      {/* Exponential Aerial Perspective Fog */}
      <fogExp2 attach="fog" args={[preset.fogColor, preset.fogDensity]} />

      {/* Immersive Sky Dome */}
      <mesh position={[0, 400, -200]} material={skyMaterial}>
        <sphereGeometry args={[14000, 40, 28]} />
      </mesh>

      {/* Panoramic Jagged Ridged Alpine Horizon Massifs */}
      <group>
        {mountainMassifs.map((m, idx) => (
          <mesh
            key={`massif-${idx}`}
            position={m.pos}
            rotation={[0, m.rotY, 0]}
            geometry={m.geometry}
          >
            <meshStandardMaterial
              vertexColors
              roughness={0.86}
              metalness={0.04}
              color={normalizedMode === 'ALPENGLOW' ? '#ffd6cb' : (normalizedMode === 'NIGHT' ? '#64748b' : '#f1f5f9')}
            />
          </mesh>
        ))}
      </group>

      {/* Layered Soft Valley Cloud Sea Inversion */}
      <group position={[0, -480, -3200]}>
        {[
          { pos: [-1800, 0, -400], scale: [1200, 95, 700] },
          { pos: [1650, 40, -700], scale: [1300, 110, 750] },
          { pos: [0, -25, -1100], scale: [1600, 120, 850] },
          { pos: [-600, 60, -1400], scale: [1100, 85, 650] },
        ].map((c, i) => (
          <mesh key={`cloud-${i}`} position={c.pos} scale={c.scale}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshStandardMaterial
              color={preset.cloudColor}
              roughness={0.96}
              transparent
              opacity={normalizedMode === 'NIGHT' ? 0.38 : 0.58}
            />
          </mesh>
        ))}
      </group>

      {/* Physically Grounded 3-Point Alpine Lighting + Player-Tracking Shadows */}
      <hemisphereLight
        args={[preset.hemiSkyColor, preset.hemiGroundColor, preset.hemiIntensity]}
      />
      <ambientLight intensity={normalizedMode === 'NIGHT' ? 0.14 : 0.18} color={preset.hemiSkyColor} />

      <object3D ref={sunTargetRef} position={[0, 540, 900]} />
      <directionalLight
        ref={sunLightRef}
        position={preset.sunPosition}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-95}
        shadow-camera-right={95}
        shadow-camera-top={95}
        shadow-camera-bottom={-95}
        shadow-camera-near={10}
        shadow-camera-far={650}
        shadow-bias={-0.00035}
        shadow-normalBias={0.04}
      />

      {/* Rim Backlight for Backlit Alaskan Spine & Powder Plume Highlights */}
      <directionalLight
        position={[850, 480, -850]}
        intensity={preset.rimIntensity}
        color={preset.rimColor}
      />

      {/* Floating Diamond-Dust Ice Crystals / Alpine Starlight */}
      <Sparkles
        count={normalizedMode === 'STORM_NOIR' ? 950 : 700}
        scale={[3200, 2400, 4000]}
        size={normalizedMode === 'NIGHT' ? 9 : 6.5}
        speed={normalizedMode === 'STORM_NOIR' ? 7.5 : 3.0}
        opacity={normalizedMode === 'NIGHT' ? 0.78 : (normalizedMode === 'STORM_NOIR' ? 0.65 : 0.48)}
        color={normalizedMode === 'ALPENGLOW' ? '#fed7aa' : (normalizedMode === 'NIGHT' ? '#67e8f9' : '#ffffff')}
        position={[0, 850, -200]}
      />
    </group>
  );
}
