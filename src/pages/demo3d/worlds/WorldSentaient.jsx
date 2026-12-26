import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { Sparkles, useScroll } from '@react-three/drei';
import * as THREE from 'three';
import ToroidalSentaientCore from '../components/ToroidalSentaientCore';
import { WORLDS_DATA } from '../components/MiniWorldsHub';
import {
  SENTAIENT_LOGO_CARD_EVENT,
  SENTAIENT_LOGO_CARD_CLOSED_EVENT,
} from '../components/SentaientLogoSideCard';

// ===========================================================================
// WORLD SENTAIENT: Monumental Home-Page Toroidal Field Nexus &
// 3D Quantum Atomic Constellation of all 15 Ecosystem App Logos
// ===========================================================================

const CENTER = [0, 10, -550];
const BASE_RX = 650;
const BASE_RZ = 430;

const ORBIT_PLANES = [
  { color: '#00E5FF', euler: [0.24, 0.0, 0.59], speed: 0.22 },
  { color: '#A855F7', euler: [-0.24, 0.0, -0.59], speed: -0.19 },
  { color: '#FBBF24', euler: [0.38, 0.0, 0.10], speed: 0.26 },
];

const PHOTONS_PER_ORBIT = 12;
const TOTAL_PHOTONS = ORBIT_PLANES.length * PHOTONS_PER_ORBIT;
const TRACK_SEGMENTS = 128;
const _tmpVec = new THREE.Vector3();

function createRadialGlowTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.55)');
  grad.addColorStop(0.68, 'rgba(255, 255, 255, 0.16)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function navigateToWorldByName(name) {
  if (typeof window === 'undefined') return;
  const lower = String(name || '').toLowerCase();
  const stations = window.STATIONS;
  if (Array.isArray(stations)) {
    const idx = stations.findIndex(
      (s) =>
        String(s?.name || '').toLowerCase() === lower ||
        String(s?.id || '').toLowerCase() === lower.replace(/\s+/g, '')
    );
    if (idx !== -1) {
      if (typeof window.directTeleportTo === 'function') {
        window.directTeleportTo(idx);
      } else if (typeof window._goToStation === 'function') {
        window._goToStation(idx, 1350);
      }
    }
  }
}

export default function WorldSentaient({ position, rotation, visible }) {
  const { gl, size, camera } = useThree();
  const [hoveredIdx, setHoveredIdx] = useState(-1);
  const [activeCardName, setActiveCardName] = useState(null);
  const nodeRefs = useRef([]);
  const nodeScaleRefs = useRef([]);
  const logoPosCacheRef = useRef([]);
  const photonsRef = useRef();
  const conduitsRef = useRef();

  const sentaientWorldData = useMemo(
    () => WORLDS_DATA.find((w) => w.name === 'Sentaient') || null,
    []
  );

  const openSideCard = (world) => {
    setActiveCardName(world?.name || null);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SENTAIENT_LOGO_CARD_EVENT, { detail: { world: world || null } }));
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onClosed = () => setActiveCardName(null);
    window.addEventListener(SENTAIENT_LOGO_CARD_CLOSED_EVENT, onClosed);
    return () => {
      window.removeEventListener(SENTAIENT_LOGO_CARD_CLOSED_EVENT, onClosed);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(SENTAIENT_LOGO_CARD_EVENT, { detail: { world: null } }));
      }
    };
  }, []);

  const ecosystemWorlds = useMemo(
    () => WORLDS_DATA.filter((w) => w.name !== 'Sentaient' && Boolean(w.logoUrl)),
    []
  );
  const ecosystemLogoUrls = useMemo(
    () => ecosystemWorlds.map((w) => w.logoUrl),
    [ecosystemWorlds]
  );

  const logoTextures = useLoader(THREE.TextureLoader, ecosystemLogoUrls);

  useEffect(() => {
    const maxAniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    const list = Array.isArray(logoTextures) ? logoTextures : [logoTextures];
    for (const tex of list) {
      if (!tex) continue;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
    }
  }, [logoTextures, gl]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, []);

  const glowTex = useMemo(() => createRadialGlowTexture(), []);
  useEffect(() => {
    return () => {
      glowTex?.dispose?.();
    };
  }, [glowTex]);

  const aspect = (size?.width || 1280) / Math.max(1, size?.height || 900);
  const orbitScale = aspect < 1.1 ? Math.max(0.58, aspect * 0.85) : 1.0;
  const rx = BASE_RX * orbitScale;
  const rz = BASE_RZ * orbitScale;
  const torusScale = 2.45 * orbitScale;

  // Precompute orbit matrices and per-logo orbital assignments (5 logos on each of the 3 planes)
  const orbitMatrices = useMemo(() => {
    return ORBIT_PLANES.map((plane) => {
      const m = new THREE.Matrix4();
      m.makeRotationFromEuler(new THREE.Euler(plane.euler[0], plane.euler[1], plane.euler[2]));
      return m;
    });
  }, []);

  const logoAssignments = useMemo(() => {
    const countPerOrbit = Math.ceil(ecosystemWorlds.length / ORBIT_PLANES.length);
    return ecosystemWorlds.map((w, idx) => {
      const orbitIdx = idx % ORBIT_PLANES.length;
      const slot = Math.floor(idx / ORBIT_PLANES.length);
      const baseAngle = (slot / countPerOrbit) * Math.PI * 2 + orbitIdx * 0.65;
      return {
        world: w,
        orbitIdx,
        slot,
        baseAngle,
      };
    });
  }, [ecosystemWorlds]);

  // 3 closed smooth 3D elliptical orbital tracks
  const trackGeometries = useMemo(() => {
    return ORBIT_PLANES.map((_, orbitIdx) => {
      const mat = orbitMatrices[orbitIdx];
      const positions = new Float32Array(TRACK_SEGMENTS * 3);
      for (let i = 0; i < TRACK_SEGMENTS; i += 1) {
        const a = (i / TRACK_SEGMENTS) * Math.PI * 2;
        _tmpVec.set(Math.cos(a) * rx, 0, Math.sin(a) * rz).applyMatrix4(mat);
        positions[i * 3] = CENTER[0] + _tmpVec.x;
        positions[i * 3 + 1] = CENTER[1] + _tmpVec.y;
        positions[i * 3 + 2] = CENTER[2] + _tmpVec.z;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      return geo;
    });
  }, [orbitMatrices, rx, rz]);

  useEffect(() => {
    return () => {
      trackGeometries.forEach((g) => g.dispose());
    };
  }, [trackGeometries]);

  // Single <points> geometry for 36 racing quantum photons (12 per orbit)
  const photonGeometry = useMemo(() => {
    const positions = new Float32Array(TOTAL_PHOTONS * 3);
    const colors = new Float32Array(TOTAL_PHOTONS * 3);
    const col = new THREE.Color();
    let ptr = 0;
    for (let o = 0; o < ORBIT_PLANES.length; o += 1) {
      col.set(ORBIT_PLANES[o].color);
      for (let k = 0; k < PHOTONS_PER_ORBIT; k += 1) {
        colors[ptr * 3] = col.r;
        colors[ptr * 3 + 1] = col.g;
        colors[ptr * 3 + 2] = col.b;
        ptr += 1;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      photonGeometry.dispose();
    };
  }, [photonGeometry]);

  // Single <lineSegments> geometry for 30 dynamic quantum conduits (15 radial + 15 inter-orbit chords)
  const conduitData = useMemo(() => {
    const numLogos = logoAssignments.length;
    const totalSegments = numLogos * 2;
    const positions = new Float32Array(totalSegments * 2 * 3);
    const colors = new Float32Array(totalSegments * 2 * 3);
    const cA = new THREE.Color();
    const cB = new THREE.Color();

    // Group logo indices per orbit for chord links
    const byOrbit = ORBIT_PLANES.map(() => []);
    for (let i = 0; i < numLogos; i += 1) {
      byOrbit[logoAssignments[i].orbitIdx].push(i);
    }
    const chordPairs = [];
    for (let o = 0; o < byOrbit.length; o += 1) {
      const group = byOrbit[o];
      for (let k = 0; k < group.length; k += 1) {
        chordPairs.push([group[k], group[(k + 1) % group.length]]);
      }
    }

    // Radial conduits: core (soft cyan/brand) -> logo (brand color)
    let vPtr = 0;
    for (let i = 0; i < numLogos; i += 1) {
      const planeColor = ORBIT_PLANES[logoAssignments[i].orbitIdx].color;
      cA.set(planeColor);
      cB.set(logoAssignments[i].world.color || planeColor);
      colors[vPtr * 3] = cA.r * 0.55;
      colors[vPtr * 3 + 1] = cA.g * 0.55;
      colors[vPtr * 3 + 2] = cA.b * 0.55;
      vPtr += 1;
      colors[vPtr * 3] = cB.r;
      colors[vPtr * 3 + 1] = cB.g;
      colors[vPtr * 3 + 2] = cB.b;
      vPtr += 1;
    }

    // Inter-orbit chord threads
    for (let i = 0; i < chordPairs.length; i += 1) {
      const [idxA, idxB] = chordPairs[i];
      const planeColor = ORBIT_PLANES[logoAssignments[idxA].orbitIdx].color;
      cA.set(logoAssignments[idxA].world.color || planeColor);
      cB.set(logoAssignments[idxB].world.color || planeColor);
      colors[vPtr * 3] = cA.r * 0.85;
      colors[vPtr * 3 + 1] = cA.g * 0.85;
      colors[vPtr * 3 + 2] = cA.b * 0.85;
      vPtr += 1;
      colors[vPtr * 3] = cB.r * 0.85;
      colors[vPtr * 3 + 1] = cB.g * 0.85;
      colors[vPtr * 3 + 2] = cB.b * 0.85;
      vPtr += 1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return { geo, chordPairs };
  }, [logoAssignments]);

  useEffect(() => {
    return () => {
      conduitData.geo.dispose();
    };
  }, [conduitData]);

  useFrame((state, delta) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const numLogos = logoAssignments.length;

    // 1. Update 15 billboarded logo positions along their 3 tilted 3D atomic ellipses
    const posCache = logoPosCacheRef.current;
    for (let i = 0; i < numLogos; i += 1) {
      const { orbitIdx, baseAngle } = logoAssignments[i];
      const plane = ORBIT_PLANES[orbitIdx];
      const angle = baseAngle + t * plane.speed;
      _tmpVec.set(Math.cos(angle) * rx, 0, Math.sin(angle) * rz).applyMatrix4(orbitMatrices[orbitIdx]);

      const px = CENTER[0] + _tmpVec.x;
      const py = CENTER[1] + _tmpVec.y + Math.sin(t * 1.9 + i * 0.8) * 6;
      const pz = CENTER[2] + _tmpVec.z;

      let entry = posCache[i];
      if (!entry) {
        entry = { x: px, y: py, z: pz };
        posCache[i] = entry;
      } else {
        entry.x = px;
        entry.y = py;
        entry.z = pz;
      }

      const node = nodeRefs.current[i];
      if (node) {
        node.position.set(px, py, pz);
        node.quaternion.copy(camera.quaternion);
        const targetScale = hoveredIdx === i ? 1.28 : 1.0;
        const curScale = nodeScaleRefs.current[i] ?? 1.0;
        const nextScale = curScale + (targetScale - curScale) * Math.min(1, dt * 11);
        nodeScaleRefs.current[i] = nextScale;
        node.scale.setScalar(nextScale);
      }
    }

    // 2. Update 36 racing quantum photons (3.2x orbital speed)
    if (photonsRef.current) {
      const pAttr = photonsRef.current.geometry.attributes.position;
      const pArr = pAttr.array;
      let ptr = 0;
      for (let o = 0; o < ORBIT_PLANES.length; o += 1) {
        const plane = ORBIT_PLANES[o];
        const mat = orbitMatrices[o];
        for (let k = 0; k < PHOTONS_PER_ORBIT; k += 1) {
          const a = (k / PHOTONS_PER_ORBIT) * Math.PI * 2 + t * plane.speed * 3.2;
          _tmpVec.set(Math.cos(a) * rx, 0, Math.sin(a) * rz).applyMatrix4(mat);
          pArr[ptr * 3] = CENTER[0] + _tmpVec.x;
          pArr[ptr * 3 + 1] = CENTER[1] + _tmpVec.y;
          pArr[ptr * 3 + 2] = CENTER[2] + _tmpVec.z;
          ptr += 1;
        }
      }
      pAttr.needsUpdate = true;
    }

    // 3. Update 30 dynamic quantum conduits (15 radial + 15 chord threads)
    if (conduitsRef.current) {
      const cAttr = conduitsRef.current.geometry.attributes.position;
      const cArr = cAttr.array;
      let fPtr = 0;
      for (let i = 0; i < numLogos; i += 1) {
        const p = posCache[i];
        cArr[fPtr++] = CENTER[0];
        cArr[fPtr++] = CENTER[1];
        cArr[fPtr++] = CENTER[2];
        cArr[fPtr++] = p.x;
        cArr[fPtr++] = p.y;
        cArr[fPtr++] = p.z;
      }
      const pairs = conduitData.chordPairs;
      for (let i = 0; i < pairs.length; i += 1) {
        const pA = posCache[pairs[i][0]];
        const pB = posCache[pairs[i][1]];
        cArr[fPtr++] = pA.x;
        cArr[fPtr++] = pA.y;
        cArr[fPtr++] = pA.z;
        cArr[fPtr++] = pB.x;
        cArr[fPtr++] = pB.y;
        cArr[fPtr++] = pB.z;
      }
      cAttr.needsUpdate = true;
    }
  });

  const scroll = useScroll();
  const curP =
    window._isTransitActive && window._warpProgress !== undefined
      ? window._warpProgress
      : window._currentProgress !== undefined
        ? window._currentProgress
        : scroll
          ? scroll.offset
          : 0.966;

  const isWorldShown = Boolean(visible && curP >= 0.935 && curP <= 0.999);

  useEffect(() => {
    if (!isWorldShown) {
      setActiveCardName(null);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(SENTAIENT_LOGO_CARD_EVENT, { detail: { world: null } }));
      }
    }
  }, [isWorldShown]);

  if (!isWorldShown) return null;

  const baseLogoUnit = 66 * orbitScale;

  return (
    <group position={position} rotation={rotation}>
      {/* SentAIent Signature Lighting: Electric Azure, Cyan & Solar Gold */}
      <ambientLight intensity={0.48} color="#0c1626" />
      <directionalLight position={[700, 800, -200]} intensity={3.2} color="#60a9ff" />
      <directionalLight position={[-700, 700, 300]} intensity={2.2} color="#38bdf8" />
      <pointLight position={[0, 10, -550]} intensity={28} distance={1800} color="#60a9ff" />
      <pointLight position={[0, 140, -550]} intensity={22} distance={1500} color="#38bdf8" />
      <pointLight position={[0, -120, -550]} intensity={16} distance={1200} color="#fbbf24" />

      {/* Lightweight Cosmic Starfield */}
      <Sparkles count={380} scale={[2400, 1100, 2400]} size={10} speed={0.35} opacity={0.62} color="#60a9ff" position={[0, 40, -550]} />
      <Sparkles count={220} scale={[1600, 850, 1600]} size={12} speed={0.42} opacity={0.58} color="#00e5ff" position={[0, 40, -550]} />
      <Sparkles count={140} scale={[1200, 650, 1200]} size={13} speed={0.28} opacity={0.65} color="#fbbf24" position={[0, 80, -550]} />

      {/* Deep Obsidian Reflective Stage Floor lowered well beneath the tilted 3D orbits */}
      <mesh position={[0, -460, -550]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5200, 5200]} />
        <meshStandardMaterial color="#040812" roughness={0.14} metalness={0.92} />
      </mesh>
      <mesh position={[0, -458, -550]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2400, 2400, 32, 32]} />
        <meshBasicMaterial color="#60a9ff" wireframe transparent opacity={0.08} />
      </mesh>
      <group position={[0, -456, -550]} rotation={[-Math.PI / 2, 0, 0]}>
        {[260, 480, 720].map((radius, idx) => (
          <mesh key={radius}>
            <ringGeometry args={[radius, radius + 2.5, 96]} />
            <meshBasicMaterial
              color={idx === 1 ? '#fbbf24' : '#60a9ff'}
              transparent
              opacity={0.26 - idx * 0.06}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Monumental Home-Page Toroidal Field (exact core + 300 circulating 15-logo particles + centered Maya lotus + crown emblem) */}
      <group position={CENTER} scale={torusScale}>
        <ToroidalSentaientCore
          visible={visible}
          dynamicRadius={260}
          itemScale={1.0}
          corePosition={[0, 0, 0]}
          logoUrls={ecosystemLogoUrls}
          particleSizeScale={torusScale}
          showEmblem={true}
          showLotus={true}
          showTagline={false}
          showSynapses={false}
          maskOwnerId="sentaient"
          onClick={() => window._flyToSentaientToroidal?.()}
          onEmblemHover={() => {
            if (sentaientWorldData) openSideCard(sentaientWorldData);
          }}
        />
      </group>

      {/* 3 Crisscrossing Tilted 3D Quantum Atomic Orbital Tracks */}
      {trackGeometries.map((geo, idx) => (
        <lineLoop key={ORBIT_PLANES[idx].color} geometry={geo}>
          <lineBasicMaterial
            color={ORBIT_PLANES[idx].color}
            transparent
            opacity={0.42}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineLoop>
      ))}

      {/* 36 Racing Quantum Photons Along the 3 Orbital Planes */}
      <points ref={photonsRef} geometry={photonGeometry} frustumCulled={false}>
        <pointsMaterial
          size={16 * orbitScale}
          vertexColors
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* 30 Dynamic Quantum Conduits (15 Radial Core Links + 15 Inter-Orbit Chord Threads) */}
      <lineSegments ref={conduitsRef} geometry={conduitData.geo} frustumCulled={false}>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.24}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>

      {/* 15 Interactive Billboarded Ecosystem App Logos in 3D Atomic Constellation */}
      {logoAssignments.map(({ world, orbitIdx }, idx) => {
        const sx = Array.isArray(world.logoScale) ? world.logoScale[0] : world.logoScale || 1;
        const sy = Array.isArray(world.logoScale) ? world.logoScale[1] : world.logoScale || 1;
        const w = baseLogoUnit * sx;
        const h = baseLogoUnit * sy;
        const maxDim = Math.max(w, h);
        const tex = Array.isArray(logoTextures) ? logoTextures[idx] : logoTextures;
        const auraColor = world.glowColor || world.color || ORBIT_PLANES[orbitIdx].color;
        const isHovered = hoveredIdx === idx;
        const isCardActive = activeCardName === world.name;
        const isHighlighted = isHovered || isCardActive;

        return (
          <group
            key={world.name}
            ref={(el) => {
              nodeRefs.current[idx] = el;
            }}
            position={CENTER}
          >
            {glowTex && (
              <mesh position={[0, 0, -2]} scale={[maxDim * (isHighlighted ? 2.2 : 1.75), maxDim * (isHighlighted ? 2.2 : 1.75), 1]}>
                <planeGeometry args={[1, 1]} />
                <meshBasicMaterial
                  map={glowTex}
                  color={auraColor}
                  transparent
                  opacity={isHighlighted ? 0.58 : 0.30}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            )}
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                openSideCard(null);
                navigateToWorldByName(world.name);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredIdx(idx);
                openSideCard(world);
                if (typeof document !== 'undefined') {
                  document.body.style.cursor = 'pointer';
                }
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                setHoveredIdx((prev) => (prev === idx ? -1 : prev));
                if (typeof document !== 'undefined') {
                  document.body.style.cursor = 'auto';
                }
              }}
            >
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial
                map={tex}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
