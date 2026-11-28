// Dynamic Extreme Weather & Night Stadium Lighting Engine
// Glacial crevasses, high-altitude blizzard squalls, stadium floodlights, and celebratory fireworks

import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

// 1. GLACIAL CREVASSES (Deep ice chasms across steep pitches)
export function GlacialCrevasses() {
  const crevasses = useMemo(() => [
    { z: 350, width: 75, depth: 16, crackWidth: 3.5, seed: 1.1 },
    { z: -120, width: 80, depth: 22, crackWidth: 4.2, seed: 2.3 },
    { z: -380, width: 70, depth: 18, crackWidth: 3.8, seed: 3.7 },
  ], []);

  // Check player collision with crevasse hazard
  useFrame(() => {
    if (typeof window === 'undefined' || !window.playerWorldPos) return;
    const player = window.playerWorldPos;

    for (const c of crevasses) {
      if (Math.abs(player.z - c.z) < c.crackWidth * 0.6 && Math.abs(player.x) < c.width * 0.5) {
        if (!player.isAirborne) {
          // Player hit or crossed the open crevasse on the ground!
          if (!window.lastCrevasseHit || Date.now() - window.lastCrevasseHit > 3000) {
            window.lastCrevasseHit = Date.now();
            soundEngine.playSnowBurial();
            if (window.totalScore) window.totalScore = Math.max(0, window.totalScore - 500);
          }
        }
      }
    }
  });

  return (
    <group name="GlacialCrevasses">
      {crevasses.map((c, idx) => {
        const segments = 16;
        const halfW = c.width * 0.5;
        const pts = [];

        for (let i = 0; i <= segments; i++) {
          const u = i / segments;
          const x = -halfW + u * c.width;
          const jitterZ = Math.sin(i * 1.7 + c.seed) * 1.5;
          const y = getTerrainHeight(x, c.z + jitterZ);
          pts.push({ x, y, z: c.z + jitterZ });
        }

        return (
          <group key={"crevasse_" + idx}>
            {/* Deep dark crevasse chasm volume */}
            {pts.slice(0, pts.length - 1).map((pt, segIdx) => {
              const nextPt = pts[segIdx + 1];
              const midX = (pt.x + nextPt.x) * 0.5;
              const midY = (pt.y + nextPt.y) * 0.5;
              const midZ = (pt.z + nextPt.z) * 0.5;
              const dx = nextPt.x - pt.x;
              const dz = nextPt.z - pt.z;
              const len = Math.hypot(dx, dz);
              const angle = Math.atan2(dz, dx);

              return (
                <group key={"seg_" + segIdx} position={[midX, midY - c.depth * 0.45, midZ]} rotation={[0, -angle, 0]}>
                  {/* Black abyss interior */}
                  <mesh position={[0, -c.depth * 0.4, 0]}>
                    <boxGeometry args={[len, c.depth, c.crackWidth * 0.9]} />
                    <meshBasicMaterial color="#020617" />
                  </mesh>

                  {/* Glowing blue glacial ice lip */}
                  <mesh position={[0, c.depth * 0.1, 0]}>
                    <boxGeometry args={[len, 2.5, c.crackWidth]} />
                    <meshStandardMaterial
                      color="#0284c7"
                      emissive="#0369a1"
                      emissiveIntensity={0.65}
                      roughness={0.15}
                      metalness={0.8}
                      transparent
                      opacity={0.88}
                    />
                  </mesh>

                  {/* Hazard warning flags on borders */}
                  {segIdx === 0 || segIdx === pts.length - 2 ? (
                    <group position={[0, c.depth * 0.45 + 1.2, 0]}>
                      <mesh position={[0, 1.2, 0]}>
                        <cylinderGeometry args={[0.06, 0.06, 2.4, 6]} />
                        <meshStandardMaterial color="#f97316" roughness={0.7} />
                      </mesh>
                      <mesh position={[0.4, 2.0, 0]}>
                        <boxGeometry args={[0.8, 0.45, 0.02]} />
                        <meshBasicMaterial color="#ef4444" />
                      </mesh>
                    </group>
                  ) : null}
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

// 2. NIGHT STADIUM FLOODLIGHTS (Towering halogen light towers for night stadium runs)
export function NightStadiumFloodlights({ active = false }) {
  const towers = useMemo(() => {
    return [
      { x: -34, z: -620, rotY: 0.35 },
      { x: 34, z: -620, rotY: -0.35 },
      { x: -36, z: -770, rotY: 0.45 },
      { x: 36, z: -770, rotY: -0.45 },
    ].map((t) => ({
      ...t,
      y: getTerrainHeight(t.x, t.z),
    }));
  }, []);

  return (
    <group name="NightStadiumFloodlights">
      {towers.map((tower, idx) => (
        <group key={"tower_" + idx} position={[tower.x, tower.y, tower.z]} rotation={[0, tower.rotY, 0]}>
          {/* Concrete Footing */}
          <mesh position={[0, 1.0, 0]}>
            <cylinderGeometry args={[2.2, 2.6, 2.0, 8]} />
            <meshStandardMaterial color="#475569" roughness={0.9} />
          </mesh>

          {/* Steel Lattice Tower Mast (28m high) */}
          <mesh position={[0, 15, 0]}>
            <cylinderGeometry args={[0.7, 1.4, 28, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} wireframe={false} />
          </mesh>

          {/* Stanchion Rings */}
          {[-8, -4, 0, 4, 8].map((yOff) => (
            <mesh key={"ring_" + yOff} position={[0, 15 + yOff, 0]}>
              <ringGeometry args={[0.9, 1.2, 6]} />
              <meshStandardMaterial color="#64748b" side={THREE.DoubleSide} />
            </mesh>
          ))}

          {/* Upper Lighting Crosshead Platform */}
          <group position={[0, 29, 0]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[8.5, 0.4, 2.0]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.7, 0]}>
              <boxGeometry args={[8.5, 1.0, 2.0]} />
              <meshStandardMaterial color="#64748b" wireframe={true} />
            </mesh>

            {/* 4 Halogen Floodlight Luminaires */}
            {[-3.2, -1.1, 1.1, 3.2].map((xOff, lIdx) => (
              <group key={"lamp_" + lIdx} position={[xOff, 0.8, 0.6]} rotation={[0.45, 0, 0]}>
                {/* Lamp Enclosure */}
                <mesh position={[0, 0, 0]}>
                  <boxGeometry args={[1.4, 1.1, 1.0]} />
                  <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.1} />
                </mesh>

                {/* Glowing Halogen Lens Face */}
                <mesh position={[0, 0, 0.52]}>
                  <planeGeometry args={[1.3, 1.0]} />
                  <meshBasicMaterial
                    color={active ? "#fef08a" : "#475569"}
                  />
                </mesh>

                {/* Active Halogen Beam Light & Volumetric Cone */}
                {active && (
                  <group>
                    <spotLight
                      position={[0, 0, 1.0]}
                      intensity={2.8}
                      distance={90}
                      angle={Math.PI / 6}
                      penumbra={0.6}
                      color="#fef08a"
                    />

                    {/* Semi-transparent volumetric halogen dust beam cone */}
                    <mesh position={[0, -14, 14]} rotation={[-0.8, 0, 0]}>
                      <cylinderGeometry args={[0.6, 12, 32, 12, 1, true]} />
                      <meshBasicMaterial
                        color="#fef08a"
                        transparent
                        opacity={0.06}
                        side={THREE.DoubleSide}
                        depthWrite={false}
                      />
                    </mesh>
                  </group>
                )}
              </group>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

// 3. BLIZZARD SQUALL (High-velocity horizontal alpine snow squall particles)
export function BlizzardSquall() {
  const count = 350;
  const geomRef = useRef();

  const [positions, velocities] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 60;
      pos[i * 3 + 1] = Math.random() * 25;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 60;

      vel[i * 3 + 0] = -12 - Math.random() * 15; // Strong crosswind
      vel[i * 3 + 1] = -4 - Math.random() * 6;  // Fast downward fall
      vel[i * 3 + 2] = -8 - Math.random() * 10; // Downhill rush
    }
    return [pos, vel];
  }, [count]);

  useFrame((_, delta) => {
    if (!geomRef.current) return;
    const dt = Math.min(delta, 0.05);
    const pArray = geomRef.current.attributes.position.array;
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    const cx = player ? player.x : 0;
    const cy = player ? player.y : 0;
    const cz = player ? player.z : 0;

    for (let i = 0; i < count; i++) {
      pArray[i * 3 + 0] += velocities[i * 3 + 0] * dt;
      pArray[i * 3 + 1] += velocities[i * 3 + 1] * dt;
      pArray[i * 3 + 2] += velocities[i * 3 + 2] * dt;

      // Wrap around player view volume
      if (pArray[i * 3 + 1] < cy - 2 || pArray[i * 3 + 0] < cx - 35 || pArray[i * 3 + 2] < cz - 35) {
        pArray[i * 3 + 0] = cx + 25 + Math.random() * 15;
        pArray[i * 3 + 1] = cy + 15 + Math.random() * 10;
        pArray[i * 3 + 2] = cz + 25 + Math.random() * 15;
      }
    }
    geomRef.current.attributes.position.needsUpdate = true;
  });

  return (
    <points>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.45}
        color="#e0f2fe"
        transparent
        opacity={0.7}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

// 4. CELEBRATORY FIREWORKS (Cliff Stomp & Finish Gate Pyrotechnics)
export function CelebratoryFireworks() {
  const [particles, setParticles] = useState([]);
  const lastTriggerRef = useRef(0);

  useEffect(() => {
    const triggerBurst = (x, y, z, color) => {
      const pList = [];
      const colors = [color || '#38bdf8', '#ec4899', '#facc15', '#4ade80', '#a855f7'];
      for (let i = 0; i < 48; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const speed = 12 + Math.random() * 18;
        pList.push({
          x,
          y,
          z,
          vx: Math.sin(phi) * Math.cos(theta) * speed,
          vy: Math.abs(Math.cos(phi)) * speed + 5,
          vz: Math.sin(phi) * Math.sin(theta) * speed,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1.0,
        });
      }
      setParticles((prev) => [...prev, ...pList]);
    };

    // Watch for cliff stomps or gate triggers
    const interval = setInterval(() => {
      if (typeof window === 'undefined' || !window.playerWorldPos) return;
      const player = window.playerWorldPos;

      // Cliff 1 (Z~50) or Cliff 2 (Z~ -460) stomp
      if (player.lastStompTime && player.lastStompTime > lastTriggerRef.current) {
        lastTriggerRef.current = player.lastStompTime;
        triggerBurst(player.x, player.y + 6, player.z, '#f59e0b');
      }

      // Slalom Gate Split celebration
      if (window.lastGateSplit && window.lastGateSplit.time > lastTriggerRef.current) {
        lastTriggerRef.current = window.lastGateSplit.time;
        triggerBurst(player.x, player.y + 8, player.z, '#38bdf8');
      }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  useFrame((_, delta) => {
    if (particles.length === 0) return;
    const dt = Math.min(delta, 0.05);

    setParticles((prev) =>
      prev
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt,
          y: p.y + p.vy * dt,
          z: p.z + p.vz * dt,
          vy: p.vy - 16 * dt, // gravity
          life: p.life - dt * 0.75,
        }))
        .filter((p) => p.life > 0)
    );
  });

  if (particles.length === 0) return null;

  return (
    <group name="CelebratoryFireworks">
      {particles.map((p, idx) => (
        <mesh key={"fw_" + idx} position={[p.x, p.y, p.z]}>
          <sphereGeometry args={[0.18, 6, 6]} />
          <meshBasicMaterial color={p.color} transparent opacity={p.life} />
        </mesh>
      ))}
    </group>
  );
}

// 5. AVALANCHE MORTAR BATTERIES & TUMBLING SNOW BOULDERS
export function AvalancheMortars() {
  const flashRef1 = useRef();
  const flashRef2 = useRef();
  const [boulders, setBoulders] = useState([]);
  const lastShotRef = useRef(0);

  const guns = useMemo(() => [
    { pos: [-52, getTerrainHeight(-52, 90), 90], rotY: Math.PI * 0.35 },
    { pos: [54, getTerrainHeight(54, -280), -280], rotY: -Math.PI * 0.4 }
  ], []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;

    // Fire mortar every 12 seconds
    if (time - lastShotRef.current > 12.0) {
      lastShotRef.current = time;
      const gunIdx = Math.random() > 0.5 ? 0 : 1;
      const gun = guns[gunIdx];

      soundEngine.playMortarExplosion();

      // Trigger muzzle flash
      const ref = gunIdx === 0 ? flashRef1 : flashRef2;
      if (ref.current) {
        ref.current.intensity = 8.0;
        setTimeout(() => { if (ref.current) ref.current.intensity = 0; }, 250);
      }

      // Launch 3 rolling snow boulders down mountain
      const newBoulders = [];
      for (let i = 0; i < 3; i++) {
        newBoulders.push({
          id: Math.random(),
          x: gun.pos[0] + (Math.random() - 0.5) * 10,
          y: gun.pos[1] + 4,
          z: gun.pos[2] + (gunIdx === 0 ? -10 : -20),
          vx: (Math.random() - 0.5) * 8,
          vz: -18 - Math.random() * 12,
          radius: 1.2 + Math.random() * 0.6,
          rot: 0,
          life: 14.0
        });
      }
      setBoulders(prev => [...prev.slice(-6), ...newBoulders]);
    }

    // Update tumbling boulders physics
    if (boulders.length > 0) {
      const dt = Math.min(delta, 0.05);
      setBoulders(prev => prev.map(b => {
        const nextX = b.x + b.vx * dt;
        const nextZ = b.z + b.vz * dt;
        const groundY = getTerrainHeight(nextX, nextZ);
        const nextY = groundY + b.radius;

        // Player collision
        if (typeof window !== 'undefined' && window.playerWorldPos) {
          const p = window.playerWorldPos;
          const dist = Math.hypot(p.x - nextX, p.z - nextZ);
          if (dist < b.radius + 1.2) {
            soundEngine.playSnowBurial();
            if (window.totalScore) window.totalScore = Math.max(0, window.totalScore - 300);
          }
        }

        return {
          ...b,
          x: nextX,
          y: nextY,
          z: nextZ,
          rot: b.rot + dt * 6,
          life: b.life - dt
        };
      }).filter(b => b.life > 0));
    }
  });

  return (
    <group name="AvalancheMortars">
      {/* 3D Mortar Howitzer Guns */}
      {guns.map((g, idx) => (
        <group key={"mortar_" + idx} position={g.pos} rotation={[0, g.rotY, 0]}>
          {/* Steel carriage stand */}
          <mesh position={[0, 0.6, 0]} castShadow>
            <boxGeometry args={[1.8, 1.2, 2.2]} />
            <meshStandardMaterial color="#2d3748" metalness={0.8} roughness={0.4} />
          </mesh>
          {/* Olive green cannon barrel angled at 45 degrees */}
          <mesh position={[0, 1.5, 0.6]} rotation={[-Math.PI * 0.3, 0, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.45, 3.2, 12]} />
            <meshStandardMaterial color="#365314" metalness={0.7} roughness={0.5} />
          </mesh>
          {/* Muzzle Flash PointLight */}
          <pointLight
            ref={idx === 0 ? flashRef1 : flashRef2}
            position={[0, 2.8, 1.8]}
            color="#f97316"
            intensity={0}
            distance={45}
          />
        </group>
      ))}

      {/* Tumbling Snow Boulders */}
      {boulders.map((b) => (
        <mesh key={b.id} position={[b.x, b.y, b.z]} rotation={[b.rot, b.rot * 0.7, 0]} castShadow>
          <dodecahedronGeometry args={[b.radius, 1]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.9} metalness={0.1} />
        </mesh>
      ))}
    </group>
  );
}

// 6. DESTRUCTIBLE SLATTED WOODEN BOUNDARY FENCES
export function DestructibleFences() {
  const [fences, setFences] = useState([
    { id: 1, x: -16, z: 210, width: 14, shattered: false, pieces: [] },
    { id: 2, x: 18, z: -90, width: 16, shattered: false, pieces: [] },
    { id: 3, x: -14, z: -350, width: 14, shattered: false, pieces: [] }
  ]);

  useFrame((_, delta) => {
    if (typeof window === 'undefined' || !window.playerWorldPos) return;
    const player = window.playerWorldPos;
    const speed = player.speed || 0;

    fences.forEach(fence => {
      if (!fence.shattered) {
        const dx = Math.abs(player.x - fence.x);
        const dz = Math.abs(player.z - fence.z);
        if (dz < 1.8 && dx < fence.width * 0.55) {
          // Break fence on impact!
          soundEngine.playFenceShatter();
          if (window.totalScore) window.totalScore += 400;
          if (typeof window.addOverdrivePoints === 'function') {
            window.addOverdrivePoints(12);
          } else if (typeof window.overdriveMeter !== 'undefined') {
            window.overdriveMeter = Math.min(100, window.overdriveMeter + 12);
          }

          // Generate exploding splinter planks
          const shatteredPieces = [];
          for (let i = 0; i < 8; i++) {
            shatteredPieces.push({
              x: fence.x + (Math.random() - 0.5) * fence.width,
              y: getTerrainHeight(fence.x, fence.z) + 1 + Math.random() * 1.5,
              z: fence.z,
              vx: (Math.random() - 0.5) * 10,
              vy: 4 + Math.random() * 6,
              vz: -8 - Math.random() * 8,
              rotX: Math.random() * 6,
              rotY: Math.random() * 6,
              life: 4.0
            });
          }

          setFences(prev => prev.map(f => f.id === fence.id ? { ...f, shattered: true, pieces: shatteredPieces } : f));
        }
      }
    });

    // Update splintered pieces physics
    const dt = Math.min(delta, 0.05);
    setFences(prev => prev.map(f => {
      if (!f.shattered || f.pieces.length === 0) return f;
      const updatedPieces = f.pieces.map(p => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        z: p.z + p.vz * dt,
        vy: p.vy - 18 * dt, // gravity
        rotX: p.rotX + dt * 8,
        rotY: p.rotY + dt * 8,
        life: p.life - dt
      })).filter(p => p.life > 0);
      return { ...f, pieces: updatedPieces };
    }));
  });

  return (
    <group name="DestructibleFences">
      {fences.map(fence => {
        const y = getTerrainHeight(fence.x, fence.z);
        if (!fence.shattered) {
          return (
            <group key={fence.id} position={[fence.x, y, fence.z]}>
              {/* Wooden Fence Posts */}
              {[-fence.width * 0.45, 0, fence.width * 0.45].map((px, i) => (
                <mesh key={i} position={[px, 1.1, 0]} castShadow>
                  <cylinderGeometry args={[0.12, 0.14, 2.2, 6]} />
                  <meshStandardMaterial color="#78350f" roughness={0.9} />
                </mesh>
              ))}
              {/* Orange Warning Slats */}
              {[0.6, 1.2, 1.8].map((py, i) => (
                <mesh key={i} position={[0, py, 0]} castShadow>
                  <boxGeometry args={[fence.width, 0.25, 0.08]} />
                  <meshStandardMaterial color={i % 2 === 0 ? "#ea580c" : "#f97316"} roughness={0.8} />
                </mesh>
              ))}
            </group>
          );
        } else {
          return (
            <group key={fence.id}>
              {fence.pieces.map((p, idx) => (
                <mesh key={idx} position={[p.x, p.y, p.z]} rotation={[p.rotX, p.rotY, 0]}>
                  <boxGeometry args={[1.4, 0.22, 0.08]} />
                  <meshStandardMaterial color="#ea580c" roughness={0.8} />
                </mesh>
              ))}
            </group>
          );
        }
      })}
    </group>
  );
}

// 7. MASTER EXTREME WEATHER & HAZARDS COMPONENT
export function ExtremeWeather({ skyMode = 'DAY' }) {
  const isNightOrAlpenglow = skyMode === 'NIGHT' || skyMode === 'ALPENGLOW';

  return (
    <group name="ExtremeWeatherMaster">
      {/* 3 Glacial Crevasse Chasms */}
      <GlacialCrevasses />

      {/* High-Velocity Alpine Blizzard Squall Particles */}
      <BlizzardSquall />

      {/* 4 Lower-Mountain Stadium Halogen Floodlight Masts */}
      <NightStadiumFloodlights active={isNightOrAlpenglow} />

      {/* Celebratory Stomp & Gate Fireworks */}
      <CelebratoryFireworks />

      {/* Avalanche Howitzer Mortars & Rolling Boulders */}
      <AvalancheMortars />

      {/* Destructible Orange Ski Boundary Fences */}
      <DestructibleFences />
    </group>
  );
}
