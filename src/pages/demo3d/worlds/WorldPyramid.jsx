import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Sparkles, Float, Text } from '@react-three/drei';
import * as THREE from 'three';

// ===========================================================================
// WORLD PYRAMID: Sculptural Cyber-Egyptian Monument
// Stepped Obsidian-Glass Pyramid, Levitating Separated Capstone, Suspended
// Quantum Singularity Core, 4 Energy-Conduit Guardian Pylons, and an Inclined
// 14-Node Jewel Orbital Ring — zero HUD text clutter.
// ===========================================================================

const MONUMENT_ORIGIN = [0, -90, -650];
const CORE_LOCAL_Y = 85;
const CAPSTONE_LOCAL_Y = 195;
const PLAZA_Y = -400;

const PYRAMID_TIERS = [
  { y: -232, botR: 320, topR: 266, h: 86, accent: '#fbbf24' },
  { y: -144, botR: 254, topR: 204, h: 76, accent: '#22d3ee' },
  { y: -68, botR: 192, topR: 146, h: 66, accent: '#c084fc' },
  { y: -2, botR: 136, topR: 96, h: 56, accent: '#fbbf24' },
];

const GUARDIAN_PYLONS = [
  { key: 'amber', pos: [-520, PLAZA_Y, -470], color: '#f59e0b', note: 440.0 },
  { key: 'cyan', pos: [520, PLAZA_Y, -470], color: '#38bdf8', note: 493.88 },
  { key: 'violet', pos: [-640, PLAZA_Y, -830], color: '#c084fc', note: 587.33 },
  { key: 'emerald', pos: [640, PLAZA_Y, -830], color: '#34d399', note: 659.25 },
];

const ORBITAL_JEWELS = [
  '#60a5fa', '#f59e0b', '#10b981', '#14b8a6', '#06b6d4', '#a855f7', '#0ea5e9',
  '#f43f5e', '#f97316', '#2dd4bf', '#34d399', '#ec4899', '#3b82f6', '#c084fc',
];

function computeBeamTransform(fromVec, toVec) {
  const dir = new THREE.Vector3().subVectors(toVec, fromVec);
  const length = dir.length();
  const midpoint = new THREE.Vector3().addVectors(fromVec, toVec).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize()
  );
  return { midpoint, length, quat };
}

export default function WorldPyramid({ position, visible }) {
  const coreGroupRef = useRef();
  const gyroARef = useRef();
  const gyroBRef = useRef();
  const gyroCRef = useRef();
  const capstoneRef = useRef();
  const waveGroupRef = useRef();
  const orbitalRingRef = useRef();
  const crystalRefs = useRef([]);
  const beamMatRefs = useRef([]);
  const surgeRef = useRef(0);

  const [apexHovered, setApexHovered] = useState(false);
  const [hoveredPylon, setHoveredPylon] = useState(null);

  const logoTex = useLoader(THREE.TextureLoader, '/pyramid_logo_final.png');
  logoTex.colorSpace = THREE.SRGBColorSpace;

  const playChime = (freq = 440, duration = 0.38, type = 'sine') => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.055, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Autoplay suppressed until user gesture
    }
  };

  // Memoize clean architectural edge geometries (no diagonal wireframe triangles)
  const edgeGeometries = useMemo(() => {
    const tierEdges = PYRAMID_TIERS.map((tier) => {
      const g = new THREE.CylinderGeometry(tier.topR + 0.6, tier.botR + 0.6, tier.h + 0.4, 4);
      const edges = new THREE.EdgesGeometry(g, 15);
      g.dispose();
      return edges;
    });

    const capBase = new THREE.CylinderGeometry(0, 112.5, 130.5, 4);
    const capstoneEdges = new THREE.EdgesGeometry(capBase, 15);
    capBase.dispose();

    const pylonBase = new THREE.CylinderGeometry(14.4, 34.4, 240.4, 4);
    const pylonEdges = new THREE.EdgesGeometry(pylonBase, 15);
    pylonBase.dispose();

    return { tierEdges, capstoneEdges, pylonEdges };
  }, []);

  const apexBeamMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#7dd3fc') },
          uOpacity: { value: 0.36 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform vec3 uColor;
          uniform float uOpacity;
          void main() {
            float fade = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.85) * smoothstep(0.0, 0.08, vUv.y);
            gl_FragColor = vec4(uColor, fade * uOpacity);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  useEffect(() => {
    return () => {
      edgeGeometries.tierEdges.forEach((g) => g.dispose());
      edgeGeometries.capstoneEdges.dispose();
      edgeGeometries.pylonEdges.dispose();
      apexBeamMaterial.dispose();
    };
  }, [edgeGeometries, apexBeamMaterial]);

  // Precompute plasma conduit transforms from each guardian pylon crystal to the Quantum Core
  const pylonBeams = useMemo(() => {
    const coreWorld = new THREE.Vector3(
      MONUMENT_ORIGIN[0],
      MONUMENT_ORIGIN[1] + CORE_LOCAL_Y,
      MONUMENT_ORIGIN[2]
    );
    return GUARDIAN_PYLONS.map((p) => {
      const crystalTip = new THREE.Vector3(p.pos[0], p.pos[1] + 298, p.pos[2]);
      return { ...p, ...computeBeamTransform(crystalTip, coreWorld) };
    });
  }, []);

  useFrame((state, delta) => {
    if (!visible) return;
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (surgeRef.current > 0) {
      surgeRef.current = Math.max(0, surgeRef.current - dt * 0.9);
    }
    const surge = surgeRef.current;

    // 1. Suspended Quantum Singularity Core & precision astrolabe gyros
    if (coreGroupRef.current) {
      const pulse = 1.0 + Math.sin(t * (2.6 + surge * 5.0)) * (0.06 + surge * 0.08);
      coreGroupRef.current.scale.setScalar(pulse);
      coreGroupRef.current.position.y = CORE_LOCAL_Y + Math.sin(t * 1.1) * 5;
      coreGroupRef.current.rotation.y = t * (0.4 + surge * 1.2);
    }
    if (gyroARef.current) {
      gyroARef.current.rotation.z = t * (0.55 + surge * 1.4);
      gyroARef.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.4) * 0.12;
    }
    if (gyroBRef.current) {
      gyroBRef.current.rotation.y = -t * (0.42 + surge * 1.1);
      gyroBRef.current.rotation.z = Math.PI / 4;
    }
    if (gyroCRef.current) {
      gyroCRef.current.rotation.x = t * (0.35 + surge * 0.9);
      gyroCRef.current.rotation.y = Math.PI / 2;
    }

    // 2. Levitating Separated Apex Capstone
    if (capstoneRef.current) {
      capstoneRef.current.position.y = CAPSTONE_LOCAL_Y + Math.sin(t * 1.05) * 10;
      capstoneRef.current.rotation.y = t * (0.14 + surge * 0.6);
      const targetScale = apexHovered ? 1.07 : 1.0;
      const cur = capstoneRef.current.scale.x;
      const next = THREE.MathUtils.lerp(cur, targetScale, 0.12);
      capstoneRef.current.scale.setScalar(next);
    }

    // 3. Tapered apex beam & expanding concentric wave rings
    apexBeamMaterial.uniforms.uOpacity.value = apexHovered ? 0.56 : (0.34 + surge * 0.25);
    if (waveGroupRef.current) {
      const count = waveGroupRef.current.children.length;
      waveGroupRef.current.children.forEach((ring, idx) => {
        const progress = (t * (0.55 + surge * 0.5) + idx / count) % 1.0;
        const s = 1.0 + progress * 3.8;
        ring.scale.setScalar(s);
        if (ring.material) {
          ring.material.opacity = Math.pow(1.0 - progress, 1.35) * (0.55 + surge * 0.35);
        }
      });
    }

    // 4. Guardian pylon crystals & energy conduit beams
    crystalRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.rotation.y = t * (0.9 + (hoveredPylon === GUARDIAN_PYLONS[i].key ? 1.2 : 0)) + i;
      mesh.position.y = 298 + Math.sin(t * 1.7 + i * 1.5) * 9;
    });
    beamMatRefs.current.forEach((mat, i) => {
      if (!mat) return;
      const isHot = hoveredPylon === GUARDIAN_PYLONS[i].key;
      mat.opacity = Math.min(0.9, 0.28 + Math.sin(t * 3.2 + i * 1.3) * 0.1 + surge * 0.35 + (isHot ? 0.3 : 0));
    });

    // 5. Inclined 14-node jewel orbital ring
    if (orbitalRingRef.current) {
      orbitalRingRef.current.rotation.y = t * (0.14 + surge * 0.35);
    }
  });

  if (!visible) return null;

  return (
    <group position={position}>
      {/* Clean 5-Light Cyber-Egyptian Rig */}
      <ambientLight intensity={0.42} color="#120c29" />
      <directionalLight position={[650, 950, 450]} intensity={3.2} color="#7dd3fc" />
      <directionalLight position={[-650, 750, -350]} intensity={2.4} color="#c084fc" />
      <pointLight
        position={[MONUMENT_ORIGIN[0], MONUMENT_ORIGIN[1] + CORE_LOCAL_Y, MONUMENT_ORIGIN[2]]}
        intensity={26}
        distance={1400}
        color="#22d3ee"
      />
      <pointLight
        position={[MONUMENT_ORIGIN[0], MONUMENT_ORIGIN[1] + CAPSTONE_LOCAL_Y + 40, MONUMENT_ORIGIN[2]]}
        intensity={apexHovered ? 24 : 16}
        distance={1100}
        color="#fbbf24"
      />

      {/* Sacred Obsidian Reflective Plaza */}
      <mesh position={[0, PLAZA_Y, -650]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4800, 4800]} />
        <meshStandardMaterial color="#03020a" roughness={0.14} metalness={0.92} />
      </mesh>
      <gridHelper args={[2400, 24, '#6d28d9', '#171535']} position={[0, PLAZA_Y + 1, -650]} />

      {/* Concentric Electrum & Violet Mandala Floor Inlays */}
      {[
        { inner: 336, outer: 342, color: '#fbbf24', opacity: 0.7 },
        { inner: 516, outer: 522, color: '#38bdf8', opacity: 0.48 },
        { inner: 734, outer: 742, color: '#a855f7', opacity: 0.36 },
      ].map((r, i) => (
        <mesh key={i} position={[0, PLAZA_Y + 2 + i * 0.2, -650]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r.inner, r.outer, 96]} />
          <meshBasicMaterial
            color={r.color}
            transparent
            opacity={r.opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Lean Atmospheric Quantum Dust */}
      <Sparkles count={320} scale={[1700, 760, 1700]} size={11} speed={0.35} opacity={0.62} color="#38bdf8" position={[0, 60, -650]} />
      <Sparkles count={180} scale={[1200, 560, 1200]} size={13} speed={0.3} opacity={0.68} color="#fbbf24" position={[0, 140, -650]} />

      {/* ------------------------------------------------------------- */}
      {/* 1. MONUMENTAL STEPPED CYBER-PYRAMID & SEPARATED CAPSTONE      */}
      {/* ------------------------------------------------------------- */}
      <group position={MONUMENT_ORIGIN}>
        {/* Stepped Obsidian & Electrum Pedestal Base */}
        <group position={[0, -310, 0]}>
          <mesh position={[0, 11, 0]}>
            <boxGeometry args={[540, 22, 540]} />
            <meshStandardMaterial color="#070712" roughness={0.18} metalness={0.92} />
          </mesh>
          <mesh position={[0, 30, 0]}>
            <boxGeometry args={[470, 16, 470]} />
            <meshStandardMaterial color="#0b0b1d" roughness={0.14} metalness={0.94} />
          </mesh>
          <mesh position={[0, 39.5, 0]}>
            <boxGeometry args={[474, 3, 474]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={2.2} metalness={0.9} />
          </mesh>
        </group>

        {/* 4 Stepped Obsidian-Glass Frustum Tiers with Clean Edge Ribs */}
        {PYRAMID_TIERS.map((tier, idx) => (
          <group key={idx} position={[0, tier.y, 0]}>
            <mesh rotation={[0, Math.PI / 4, 0]}>
              <cylinderGeometry args={[tier.topR, tier.botR, tier.h, 4]} />
              <meshStandardMaterial
                color="#0d0f2a"
                emissive="#4c1d95"
                emissiveIntensity={0.34 + idx * 0.08}
                roughness={0.16}
                metalness={0.9}
                transparent
                opacity={0.86}
              />
            </mesh>
            <lineSegments geometry={edgeGeometries.tierEdges[idx]} rotation={[0, Math.PI / 4, 0]}>
              <lineBasicMaterial color={idx % 2 === 0 ? '#7dd3fc' : '#c084fc'} transparent opacity={0.85} />
            </lineSegments>
            {/* Glowing tier collar trim */}
            <mesh position={[0, tier.h * 0.5, 0]} rotation={[0, Math.PI / 4, 0]}>
              <cylinderGeometry args={[tier.topR + 2.5, tier.topR + 2.5, 3.2, 4, 1, true]} />
              <meshBasicMaterial color={tier.accent} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}

        {/* Suspended Quantum Singularity Core (Inside Open Architectural Gap) */}
        <group ref={coreGroupRef} position={[0, CORE_LOCAL_Y, 0]}>
          <mesh>
            <icosahedronGeometry args={[32, 1]} />
            <meshStandardMaterial
              color="#3b0764"
              emissive="#a855f7"
              emissiveIntensity={2.4}
              roughness={0.12}
              metalness={0.85}
              transparent
              opacity={0.82}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[17, 24, 24]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
        </group>

        {/* 3 Counter-Rotating Precision Astrolabe Gyro Rings */}
        <group position={[0, CORE_LOCAL_Y, 0]}>
          <mesh ref={gyroARef}>
            <torusGeometry args={[54, 2.0, 12, 72]} />
            <meshBasicMaterial color="#22d3ee" />
          </mesh>
          <mesh ref={gyroBRef}>
            <torusGeometry args={[68, 1.8, 12, 72]} />
            <meshBasicMaterial color="#fbbf24" />
          </mesh>
          <mesh ref={gyroCRef}>
            <torusGeometry args={[82, 1.5, 12, 72]} />
            <meshBasicMaterial color="#c084fc" />
          </mesh>
        </group>

        {/* Levitating Interactive Crystalline Apex Capstone */}
        <group
          ref={capstoneRef}
          position={[0, CAPSTONE_LOCAL_Y, 0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            setApexHovered(true);
            document.body.style.cursor = 'pointer';
            playChime(523.25, 0.25, 'sine');
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setApexHovered(false);
            document.body.style.cursor = 'auto';
          }}
          onClick={(e) => {
            e.stopPropagation();
            surgeRef.current = 1.0;
            playChime(329.63, 0.55, 'triangle');
            playChime(659.25, 0.45, 'sine');
          }}
        >
          <mesh rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[0, 112, 130, 4]} />
            <meshStandardMaterial
              color={apexHovered ? '#312e81' : '#17153b'}
              emissive={apexHovered ? '#d946ef' : '#6366f1'}
              emissiveIntensity={apexHovered ? 1.5 : 0.78}
              roughness={0.1}
              metalness={0.92}
              transparent
              opacity={0.78}
            />
          </mesh>
          <lineSegments geometry={edgeGeometries.capstoneEdges} rotation={[0, Math.PI / 4, 0]}>
            <lineBasicMaterial color={apexHovered ? '#fef08a' : '#7dd3fc'} />
          </lineSegments>
          {/* Electrum capstone base frame */}
          <mesh position={[0, -64.5, 0]} rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[113, 113, 4.5, 4, 1, true]} />
            <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} />
          </mesh>
        </group>

        {/* Skyward Tapered Apex Beam (thins and fades before reaching PYRAMID text) */}
        <mesh position={[0, CAPSTONE_LOCAL_Y + 65 + 89, 0]} material={apexBeamMaterial}>
          <cylinderGeometry args={[0.15, 2.8, 178, 16, 1, true]} />
        </mesh>
        <group ref={waveGroupRef} position={[0, CAPSTONE_LOCAL_Y + 65, 0]}>
          {[0, 1, 2].map((w) => (
            <mesh key={w} rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[28, 31.5, 64]} />
              <meshBasicMaterial
                color={w === 0 ? '#22d3ee' : w === 1 ? '#c084fc' : '#fbbf24'}
                transparent
                opacity={0.5}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* ------------------------------------------------------------- */}
      {/* 2. 4 SCULPTURAL GUARDIAN PYLONS & ENERGY CONDUITS (ZERO TEXT) */}
      {/* ------------------------------------------------------------- */}
      {pylonBeams.map((pylon, idx) => {
        const isHot = hoveredPylon === pylon.key;
        return (
          <group key={pylon.key}>
            <group
              position={pylon.pos}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredPylon(pylon.key);
                document.body.style.cursor = 'pointer';
                playChime(pylon.note, 0.22, 'sine');
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                setHoveredPylon(null);
                document.body.style.cursor = 'auto';
              }}
              onClick={(e) => {
                e.stopPropagation();
                surgeRef.current = 0.85;
                playChime(pylon.note * 1.25, 0.4, 'triangle');
              }}
            >
              {/* Tapered Obsidian Pylon Shaft */}
              <mesh position={[0, 120, 0]} rotation={[0, Math.PI / 4, 0]}>
                <cylinderGeometry args={[14, 34, 240, 4]} />
                <meshStandardMaterial
                  color={isHot ? '#1e1b4b' : '#090a1a'}
                  emissive={pylon.color}
                  emissiveIntensity={isHot ? 0.55 : 0.16}
                  roughness={0.2}
                  metalness={0.92}
                />
              </mesh>
              <lineSegments
                position={[0, 120, 0]}
                geometry={edgeGeometries.pylonEdges}
                rotation={[0, Math.PI / 4, 0]}
              >
                <lineBasicMaterial color={pylon.color} transparent opacity={isHot ? 1.0 : 0.6} />
              </lineSegments>
              {/* Pylon Collar Ring */}
              <mesh position={[0, 242, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[24, 2.2, 8, 32]} />
                <meshBasicMaterial color={pylon.color} />
              </mesh>
              {/* Levitating Crystal Prism */}
              <mesh
                ref={(el) => { crystalRefs.current[idx] = el; }}
                position={[0, 298, 0]}
              >
                <octahedronGeometry args={[20, 0]} />
                <meshStandardMaterial
                  color={pylon.color}
                  emissive={pylon.color}
                  emissiveIntensity={isHot ? 3.2 : 1.9}
                  roughness={0.12}
                  metalness={0.85}
                />
              </mesh>
            </group>

            {/* Translucent Energy Conduit Beam into the Quantum Core */}
            <mesh position={pylon.midpoint} quaternion={pylon.quat}>
              <cylinderGeometry args={[2.2, 3.8, pylon.length, 8, 1, true]} />
              <meshBasicMaterial
                ref={(el) => { beamMatRefs.current[idx] = el; }}
                color={pylon.color}
                transparent
                opacity={0.3}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })}

      {/* ------------------------------------------------------------- */}
      {/* 3. INCLINED 14-NODE JEWEL ORBITAL RING (ZERO TEXT)            */}
      {/* ------------------------------------------------------------- */}
      <group position={[0, -45, -650]} rotation={[0.22, 0, -0.08]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[480, 1.4, 12, 120]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.62} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[506, 0.9, 12, 120]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.45} />
        </mesh>
        <group ref={orbitalRingRef}>
          {ORBITAL_JEWELS.map((color, idx) => {
            const angle = (idx / ORBITAL_JEWELS.length) * Math.PI * 2;
            const r = idx % 2 === 0 ? 480 : 506;
            return (
              <mesh
                key={idx}
                position={[Math.cos(angle) * r, Math.sin(idx * 0.9) * 14, Math.sin(angle) * r]}
              >
                <octahedronGeometry args={[12, 0]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={1.9}
                  roughness={0.18}
                  metalness={0.85}
                />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* ------------------------------------------------------------- */}
      {/* 4. MINIMAL HERO EMBLEM, TITLE & SINGLE SUBTITLE (2 <Text>)    */}
      {/* ------------------------------------------------------------- */}
      <group position={[0, 355, -450]}>
        <Float speed={1.8} rotationIntensity={0.05} floatIntensity={0.32}>
          <mesh position={[0, 96, 0]}>
            <planeGeometry args={[104, 104]} />
            <meshBasicMaterial
              map={logoTex}
              transparent
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </Float>

        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, 2, 0]}
          fontSize={68}
          color="#e0f2fe"
          outlineWidth={2.5}
          outlineColor="#6d28d9"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.18}
        >
          PYRAMID
        </Text>

        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, -48, 0]}
          fontSize={14}
          color="#38bdf8"
          outlineWidth={1}
          outlineColor="#050712"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.22}
        >
          AUTONOMOUS PROFIT &amp; OPERATIONS ENGINE
        </Text>
      </group>
    </group>
  );
}
