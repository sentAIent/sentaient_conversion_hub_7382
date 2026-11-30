import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Sparkles } from '@react-three/drei';
import { getActiveZoneId, getZoneConfig } from './ZoneData';

export function SkyAtmosphere({ mode = 'DAY', zoneId }) {
  const activeId = zoneId || getActiveZoneId();
  const cfg = getZoneConfig(activeId);
  const modeInt = mode === 'ALPENGLOW' ? 1 : (mode === 'NIGHT' ? 2 : 0);

  // Procedural alpine sky dome shader material supporting DAY, ALPENGLOW, and NIGHT
  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uMode: { value: modeInt },
        uSunPosition: { value: new THREE.Vector3(-0.4, 0.8, 0.45).normalize() },
        uZenithColor: { value: new THREE.Color(cfg.skyZenith || "#040c24") },
        uHorizonColor: { value: new THREE.Color(cfg.skyHorizon || "#85c5fa") },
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
        uniform int uMode;

        void main() {
          vec3 dir = normalize(vWorldPosition - vec3(0.0, 400.0, -200.0));
          float h = dir.y;
          vec3 sky;

          if (uMode == 1) {
            // ALPENGLOW GOLDEN HOUR
            vec3 zenithColor   = vec3(0.07, 0.03, 0.20);
            vec3 midSkyColor   = vec3(0.65, 0.16, 0.38);
            vec3 lowerSkyColor = vec3(0.92, 0.38, 0.24);
            vec3 horizonColor  = vec3(0.98, 0.65, 0.32);
            vec3 snowHazeColor = vec3(0.25, 0.09, 0.30);

            if (h > 0.25) {
              float t = clamp((h - 0.25) / 0.75, 0.0, 1.0);
              sky = mix(midSkyColor, zenithColor, t);
            } else if (h > 0.08) {
              float t = clamp((h - 0.08) / 0.17, 0.0, 1.0);
              sky = mix(lowerSkyColor, midSkyColor, t);
            } else if (h > 0.0) {
              float t = clamp(h / 0.08, 0.0, 1.0);
              sky = mix(horizonColor, lowerSkyColor, t);
            } else {
              float t = clamp((h + 0.35) / 0.35, 0.0, 1.0);
              sky = mix(snowHazeColor, horizonColor, t);
            }

            float sunDot = max(0.0, dot(dir, normalize(vec3(-0.55, 0.24, 0.65))));
            float corona = pow(sunDot, 5.0) * 0.55 + pow(sunDot, 24.0) * 0.85;
            float sunDisc = smoothstep(0.996, 0.9996, sunDot) * 3.0;
            sky += vec3(1.0, 0.45, 0.25) * corona + vec3(1.0, 0.92, 0.75) * sunDisc;

          } else if (uMode == 2) {
            // ARCTIC AURORA NIGHT
            vec3 zenithColor   = vec3(0.01, 0.02, 0.06);
            vec3 midSkyColor   = vec3(0.03, 0.07, 0.18);
            vec3 lowerSkyColor = vec3(0.06, 0.15, 0.28);
            vec3 horizonColor  = vec3(0.08, 0.22, 0.35);
            vec3 snowHazeColor = vec3(0.02, 0.05, 0.12);

            if (h > 0.25) {
              float t = clamp((h - 0.25) / 0.75, 0.0, 1.0);
              sky = mix(midSkyColor, zenithColor, t);
            } else if (h > 0.08) {
              float t = clamp((h - 0.08) / 0.17, 0.0, 1.0);
              sky = mix(lowerSkyColor, midSkyColor, t);
            } else if (h > 0.0) {
              float t = clamp(h / 0.08, 0.0, 1.0);
              sky = mix(horizonColor, lowerSkyColor, t);
            } else {
              float t = clamp((h + 0.35) / 0.35, 0.0, 1.0);
              sky = mix(snowHazeColor, horizonColor, t);
            }

            // Polar aurora shimmer curtain on northern valley
            if (dir.z < -0.2 && h > 0.05 && h < 0.45) {
              float wave = sin(dir.x * 12.0 + dir.y * 8.0) * 0.5 + 0.5;
              float band = sin(h * 15.0) * 0.5 + 0.5;
              sky += vec3(0.08, 0.65, 0.42) * (wave * band * 0.45);
            }

            // Cold Moon
            float moonDot = max(0.0, dot(dir, normalize(vec3(0.35, 0.75, -0.55))));
            float moonCorona = pow(moonDot, 12.0) * 0.25;
            float moonDisc = smoothstep(0.997, 0.9998, moonDot) * 1.8;
            sky += vec3(0.75, 0.88, 1.0) * (moonCorona + moonDisc);

          } else {
            // BLUEBIRD DAY (Customized by Alpine Zone)
            vec3 zenithColor   = uZenithColor;
            vec3 horizonColor  = uHorizonColor;
            vec3 midSkyColor   = mix(zenithColor, horizonColor, 0.48);
            vec3 lowerSkyColor = mix(midSkyColor, horizonColor, 0.65);
            vec3 snowHazeColor = mix(horizonColor, vec3(0.18, 0.32, 0.55), 0.5);

            if (h > 0.25) {
              float t = clamp((h - 0.25) / 0.75, 0.0, 1.0);
              sky = mix(midSkyColor, zenithColor, t);
            } else if (h > 0.08) {
              float t = clamp((h - 0.08) / 0.17, 0.0, 1.0);
              sky = mix(lowerSkyColor, midSkyColor, t);
            } else if (h > 0.0) {
              float t = clamp(h / 0.08, 0.0, 1.0);
              sky = mix(horizonColor, lowerSkyColor, t);
            } else {
              float t = clamp((h + 0.35) / 0.35, 0.0, 1.0);
              sky = mix(snowHazeColor, horizonColor, t);
            }

            float sunDot = max(0.0, dot(dir, uSunPosition));
            float wideCorona = pow(sunDot, 5.0) * 0.38;
            float tightCorona = pow(sunDot, 28.0) * 0.75;
            float sunDisc = smoothstep(0.995, 0.9995, sunDot) * 2.8;

            vec3 warmCorona = vec3(1.0, 0.95, 0.82);
            vec3 whiteCore  = vec3(1.0, 1.0, 0.98);
            sky += warmCorona * (wideCorona + tightCorona) + whiteCore * sunDisc;
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
    });
  }, [modeInt, activeId]);

  // Lighting parameters based on active atmospheric mode & active zone
  const lights = useMemo(() => {
    if (mode === 'ALPENGLOW') {
      return {
        ambientColor: '#f472b6',
        ambientIntensity: 0.52,
        sunColor: '#fb923c',
        sunIntensity: 2.1,
        sunPosition: [-1200, 750, 600],
        bounceColor: '#fda4af',
        bounceIntensity: 0.42,
        rimColor: '#e879f9',
        rimIntensity: 0.55,
      };
    } else if (mode === 'NIGHT') {
      return {
        ambientColor: '#1e293b',
        ambientIntensity: 0.28,
        sunColor: '#93c5fd',
        sunIntensity: 0.65,
        sunPosition: [600, 1800, -800],
        bounceColor: '#0f172a',
        bounceIntensity: 0.25,
        rimColor: '#38bdf8',
        rimIntensity: 0.35,
      };
    }
    return {
      ambientColor: cfg.snowShadow || '#e0f2fe',
      ambientIntensity: 0.72,
      sunColor: cfg.sunColor || '#fffbeb',
      sunIntensity: cfg.sunIntensity || 1.65,
      sunPosition: [-900, 2600, 750],
      bounceColor: cfg.snowSunlit || '#f0f9ff',
      bounceIntensity: 0.48,
      rimColor: cfg.iceTint || '#bae6fd',
      rimIntensity: 0.65,
    };
  }, [mode, activeId]);

  return (
    <group>
      {/* Immersive Sky Dome */}
      <mesh position={[0, 400, -200]} material={skyMaterial}>
        <sphereGeometry args={[14000, 32, 24]} />
      </mesh>

      {/* Majestic Panoramic Alpine Mountain Ridges and Jagged Peaks */}
      <group position={[0, -200, 0]}>
        {[
          // Distant Massive Horizon Peaks (North, South, East, West)
          { pos: [0, 450, -3600], scale: [2200, 1400, 1600], rotY: 0.1, color: mode === 'ALPENGLOW' ? '#fda4af' : (mode === 'NIGHT' ? '#1e293b' : '#cbd5e1') },
          { pos: [-1800, 520, -3200], scale: [1800, 1650, 1400], rotY: -0.3, color: mode === 'ALPENGLOW' ? '#f472b6' : (mode === 'NIGHT' ? '#0f172a' : '#94a3b8') },
          { pos: [1900, 480, -3300], scale: [1900, 1500, 1500], rotY: 0.4, color: mode === 'ALPENGLOW' ? '#fb923c' : (mode === 'NIGHT' ? '#0f172a' : '#94a3b8') },
          { pos: [-3400, 380, -1800], scale: [2000, 1300, 1800], rotY: 0.7, color: mode === 'ALPENGLOW' ? '#e879f9' : (mode === 'NIGHT' ? '#1e293b' : '#cbd5e1') },
          { pos: [3400, 410, -1700], scale: [2100, 1350, 1800], rotY: -0.6, color: mode === 'ALPENGLOW' ? '#f43f5e' : (mode === 'NIGHT' ? '#1e293b' : '#cbd5e1') },
          { pos: [-2400, 360, 1200], scale: [1900, 1250, 1600], rotY: 1.2, color: mode === 'ALPENGLOW' ? '#c084fc' : (mode === 'NIGHT' ? '#0f172a' : '#94a3b8') },
          { pos: [2500, 390, 1400], scale: [2000, 1300, 1600], rotY: -1.1, color: mode === 'ALPENGLOW' ? '#fb7185' : (mode === 'NIGHT' ? '#0f172a' : '#94a3b8') },
          { pos: [0, 350, 3200], scale: [2400, 1200, 1800], rotY: 0.0, color: mode === 'ALPENGLOW' ? '#e2e8f0' : (mode === 'NIGHT' ? '#1e293b' : '#cbd5e1') },
        ].map((peak, idx) => (
          <group key={`alpine-peak-${idx}`} position={peak.pos} rotation={[0, peak.rotY, 0]}>
            {/* Rock massif pyramid base */}
            <mesh scale={peak.scale}>
              <coneGeometry args={[1, 1, 5]} />
              <meshStandardMaterial 
                color={peak.color} 
                roughness={0.88} 
                metalness={0.05} 
                flatShading={true}
              />
            </mesh>
            {/* Snowcap glacier summit */}
            <mesh position={[0, peak.scale[1] * 0.28, 0]} scale={[peak.scale[0] * 0.58, peak.scale[1] * 0.45, peak.scale[2] * 0.58]}>
              <coneGeometry args={[1, 1, 5]} />
              <meshStandardMaterial 
                color={mode === 'ALPENGLOW' ? '#fff1f2' : (mode === 'NIGHT' ? '#93c5fd' : '#ffffff')} 
                roughness={0.5} 
                metalness={0.1}
                flatShading={true}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Distant Valley Basin Cloud Sea */}
      <group position={[0, -500, -3200]}>
        {[
          { pos: [-1600, 0, -600], scale: [800, 80, 500] },
          { pos: [1400, 40, -800], scale: [900, 90, 600] },
          { pos: [0, -30, -1200], scale: [1200, 100, 700] },
        ].map((c, i) => (
          <mesh key={i} position={c.pos} scale={c.scale}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial 
              color={mode === 'ALPENGLOW' ? '#c084fc' : (mode === 'NIGHT' ? '#1e293b' : '#94a3b8')} 
              roughness={0.95} 
              transparent 
              opacity={0.65} 
            />
          </mesh>
        ))}
      </group>

      {/* Dynamic Alpine Lighting */}
      <ambientLight intensity={lights.ambientIntensity} color={lights.ambientColor} />
      <directionalLight
        position={lights.sunPosition}
        intensity={lights.sunIntensity}
        color={lights.sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={50}
        shadow-camera-far={4500}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[0, -600, 0]} intensity={lights.bounceIntensity} color={lights.bounceColor} />
      <directionalLight position={[800, 450, -800]} intensity={lights.rimIntensity} color={lights.rimColor} />

      {/* Airborne Powder Crystals / Starlight */}
      <Sparkles
        count={650}
        scale={[3200, 2400, 4000]}
        size={mode === 'NIGHT' ? 9 : 7}
        speed={3.2}
        opacity={mode === 'NIGHT' ? 0.75 : 0.52}
        color={mode === 'ALPENGLOW' ? '#fed7aa' : (mode === 'NIGHT' ? '#67e8f9' : '#ffffff')}
        position={[0, 850, -200]}
      />
    </group>
  );
}
