import React, { useMemo, useRef, useEffect } from 'react';
import { RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';
import { getZoneConfig } from './ZoneData';
import {
  getCinemaPreset,
  createSnowNormalTexture,
  createSnowRoughnessTexture,
} from '../services/alpineVisuals';

// Seeded for determinism so terrain and raycast match
function seededRandom() {
  let seed = 12345;
  return () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };
}
const noise2D = createNoise2D(seededRandom());

export function getTerrainHeight(x, z) {
  // Steeper downhill slope
  let slope = z * 0.6; 
  
  // Carve out a massive "canyon / halfpipe" in the center (U-shape)
  const dist = Math.abs(x);
  const canyonWall = Math.pow(dist / 100, 4) * 15; // Flat in middle, steep at edges
  
  // Fractal Brownian Motion (fBm) for realistic alpine terrain
  let e = 1.00 * noise2D(x * 0.001, z * 0.001)
        + 0.50 * noise2D(x * 0.002, z * 0.002)
        + 0.25 * noise2D(x * 0.004, z * 0.004)
        + 0.13 * noise2D(x * 0.008, z * 0.008)
        + 0.06 * noise2D(x * 0.016, z * 0.016);
  
  // Exponentiate the noise to create sharp alpine peaks and wide, flat valleys
  let macro = Math.pow(Math.abs(e), 1.2) * Math.sign(e) * 120;
  
  // Sharp cliffs / ledges (optional, but keep them subtle)
  let cliffNoise = noise2D(x * 0.006, z * 0.006);
  let t = (cliffNoise * 3) % 1.0;
  if (t < 0) t += 1.0;
  let step = Math.floor(cliffNoise * 3);
  let smoothed = step + (t * t * (3 - 2 * t)); 
  let ledges = smoothed * 15; // Reduced cliff size so they look like natural rock shelves

  // Micro-details (snow drifts and small kickers)
  let kickers = Math.abs(noise2D(x * 0.04, z * 0.04)) * 5;
  
  return slope + canyonWall + macro + ledges + kickers;
}

export function getTerrainNormal(x, z) {
  // Approximate normal by sampling neighbors
  const eps = 0.5;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  
  const normal = new THREE.Vector3(hL - hR, 2 * eps, hU - hD).normalize();
  return normal;
}

function buildTerrainGeometry(segX, segZ, zoneCfg) {
  const geo = new THREE.PlaneGeometry(500, 2000, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getTerrainHeight(x, z));
  }
  geo.computeVertexNormals();

  // Rich Travis Rice / Shredders alpine vertex coloring:
  // granite cliff striations, glacial blue-ice shelves, cool shaded snow, and sunlit blower crests
  const colors = new Float32Array(pos.count * 3);
  const rockDark = new THREE.Color(zoneCfg?.rockDark || '#0f172a');
  const rockMid = new THREE.Color(zoneCfg?.rockMid || '#334155');
  const iceTint = new THREE.Color(zoneCfg?.iceTint || '#0284c7');
  const snowShadow = new THREE.Color(zoneCfg?.snowShadow || '#94a3b8');
  const snowMid = new THREE.Color(zoneCfg?.snowMid || '#dbeafe');
  const snowSunlit = new THREE.Color(zoneCfg?.snowSunlit || '#f8fafc');
  const normalAttr = geo.attributes.normal;
  const color = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = normalAttr.getY(i);
    const strata = 0.5 + 0.5 * Math.sin(y * 0.22 + noise2D(x * 0.02, z * 0.02) * 3.0);
    const icePatch = noise2D(x * 0.014, z * 0.014);

    if (ny < 0.62) {
      // Exposed dark jagged alpine granite rock walls
      color.copy(rockDark).lerp(rockMid, strata * 0.72);
    } else if (ny < 0.76) {
      // Mixed granite strata, wind-scoured blue glacier ice, and snow clinging to ledges
      const t = (ny - 0.62) / 0.14;
      color.copy(rockMid).lerp(snowShadow, t);
      if (icePatch > 0.35) {
        color.lerp(iceTint, 0.28 * (1 - t));
      }
    } else if (ny < 0.89) {
      const t = (ny - 0.76) / 0.13;
      color.copy(snowShadow).lerp(snowMid, t);
      if (icePatch > 0.55) {
        color.lerp(iceTint, 0.18);
      }
    } else {
      const t = Math.min(1, (ny - 0.89) / 0.11);
      color.copy(snowMid).lerp(snowSunlit, t);
    }

    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export function Terrain({ zoneId = 'alaska', skyMode = 'RED_BULL_CINEMA' }) {
  const zoneCfg = useMemo(() => getZoneConfig(zoneId), [zoneId]);
  const cinemaPreset = useMemo(() => getCinemaPreset(skyMode, zoneCfg), [skyMode, zoneCfg]);

  // High-detail visual terrain mesh (separate from lightweight physics trimesh)
  const visualGeometry = useMemo(() => buildTerrainGeometry(96, 320, zoneCfg), [zoneCfg]);
  const colliderGeometry = useMemo(() => buildTerrainGeometry(48, 160, zoneCfg), [zoneCfg]);

  // Procedural PBR snow normal + roughness maps (cached, zero external requests)
  const snowNormalMap = useMemo(() => createSnowNormalTexture(512), []);
  const snowRoughnessMap = useMemo(() => createSnowRoughnessTexture(512), []);

  // Shader uniform refs updated when sky/zone changes (prevents recompiling material)
  const shaderUniformsRef = useRef({
    uSparkleIntensity: { value: cinemaPreset.sparkleIntensity },
    uSunDir: { value: new THREE.Vector3(...cinemaPreset.sunPosition).normalize() },
    uBackscatterColor: { value: new THREE.Color(cinemaPreset.backscatterColor) },
  });

  useEffect(() => {
    const u = shaderUniformsRef.current;
    u.uSparkleIntensity.value = cinemaPreset.sparkleIntensity;
    u.uSunDir.value.set(...cinemaPreset.sunPosition).normalize();
    u.uBackscatterColor.value.set(cinemaPreset.backscatterColor);
  }, [cinemaPreset]);

  const terrainMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      normalMap: snowNormalMap || undefined,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: snowRoughnessMap || undefined,
      roughness: 0.78,
      metalness: 0.04,
      envMapIntensity: 0.7,
    });

    // Inject diamond-dust snow crystal sparkles & subsurface glacier backscatter (Art of Flight / Shredders feel)
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSparkleIntensity = shaderUniformsRef.current.uSparkleIntensity;
      shader.uniforms.uSunDir = shaderUniformsRef.current.uSunDir;
      shader.uniforms.uBackscatterColor = shaderUniformsRef.current.uBackscatterColor;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vAlpineWorldPos;
           varying vec3 vAlpineWorldNormal;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
           vAlpineWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vAlpineWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vAlpineWorldPos;
           varying vec3 vAlpineWorldNormal;
           uniform float uSparkleIntensity;
           uniform vec3 uSunDir;
           uniform vec3 uBackscatterColor;

           float alpineCrystalHash(vec2 p) {
             return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
           }`
        )
        .replace(
          '#include <dithering_fragment>',
          `
           vec3 aViewDir = normalize(cameraPosition - vAlpineWorldPos);
           float snowMask = smoothstep(0.68, 0.90, vAlpineWorldNormal.y);

           // View-dependent diamond-dust snow crystal sparkle
           vec2 cell = floor(vAlpineWorldPos.xz * 6.5);
           float hCell = alpineCrystalHash(cell);
           vec3 randTilt = normalize(vec3(hCell - 0.5, 0.85, alpineCrystalHash(cell + 19.3) - 0.5));
           vec3 halfVec = normalize(uSunDir + aViewDir);
           float glint = pow(max(0.0, dot(randTilt, halfVec)), 48.0);
           float distFade = clamp(1.0 - length(cameraPosition - vAlpineWorldPos) / 190.0, 0.0, 1.0);
           gl_FragColor.rgb += vec3(1.0, 0.98, 0.95) * glint * snowMask * uSparkleIntensity * distFade * 1.45;

           // Subsurface glacier-blue shadow wrap & backlit ridge rim (The Fourth Phase look)
           float ndl = dot(vAlpineWorldNormal, uSunDir);
           float backRim = pow(clamp(dot(aViewDir, -uSunDir), 0.0, 1.0), 3.0) * (1.0 - smoothstep(0.2, 0.85, abs(ndl)));
           float shadowWrap = smoothstep(0.25, -0.45, ndl) * 0.14;
           gl_FragColor.rgb += uBackscatterColor * snowMask * (shadowWrap + backRim * 0.28);

           #include <dithering_fragment>`
        );
    };

    return mat;
  }, [snowNormalMap, snowRoughnessMap]);

  useEffect(() => {
    return () => {
      terrainMaterial.dispose();
    };
  }, [terrainMaterial]);

  return (
    <group>
      {/* Lightweight Physics Trimesh (fast Rapier BVH) */}
      <RigidBody type="fixed" colliders="trimesh" friction={0.1} restitution={0.0}>
        <mesh geometry={colliderGeometry} visible={false}>
          <meshBasicMaterial />
        </mesh>
      </RigidBody>

      {/* High-Detail PBR Alpine Visual Terrain */}
      <mesh geometry={visualGeometry} material={terrainMaterial} receiveShadow />
    </group>
  );
}
