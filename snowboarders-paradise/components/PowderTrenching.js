import React, { useRef, useState, useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export function PowderTrenching({ playerPos, speedKmh = 0, isCarving = false }) {
  const [trenches, setTrenches] = useState([]);
  const sprayParticlesRef = useRef();
  const sluffParticlesRef = useRef();
  const sluffPositionsRef = useRef(null);
  const sluffVelocitiesRef = useRef(null);

  // Procedural spray particle geometry
  const sprayGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 50;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 0.8;
      pos[i * 3 + 1] = Math.random() * 1.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  // 120-Particle Loose Snow Sluff Cascade Geometry
  const sluffCount = 120;
  const sluffGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(sluffCount * 3);
    const vel = new Float32Array(sluffCount * 3);
    for (let i = 0; i < sluffCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 3.0;
      pos[i * 3 + 1] = Math.random() * 0.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 3.0;
      vel[i * 3] = (Math.random() - 0.5) * 2.0;
      vel[i * 3 + 1] = -2.0 - Math.random() * 4.0;
      vel[i * 3 + 2] = -6.0 - Math.random() * 10.0;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    sluffPositionsRef.current = pos;
    sluffVelocitiesRef.current = vel;
    return geo;
  }, []);

  // Drop physical trench points and simulate dynamic snow sluff cascade
  useFrame(({ clock }, delta) => {
    const p = playerPos || (typeof window !== "undefined" ? window.playerWorldPos : null);
    if (!p) return;
    const dt = Math.min(delta, 0.05);

    // Dynamic Snowpack Condition Classification by Elevation & Aspect
    if (typeof window !== "undefined") {
      if (p.y > 650) {
        window.snowpackCondition = "Champagne Powder (Bottomless)";
      } else if (p.y > 350) {
        window.snowpackCondition = "Windpack Slab & Sun Crust";
      } else if (Math.abs(p.x) > 40) {
        window.snowpackCondition = "Glacier Blue Ice (Steep Couloir)";
      } else {
        window.snowpackCondition = "Spring Corn (Granular Velvet)";
      }
    }

    if (isCarving && speedKmh > 32) {
      setTrenches((prev) => {
        const last = prev[prev.length - 1];
        if (!last || p.distanceTo(last.pos) > 2.5) {
          const newPoint = {
            id: Date.now(),
            pos: p.clone ? p.clone() : new THREE.Vector3(p.x, p.y, p.z),
            rotY: (typeof window !== "undefined" && window.playerCurrentRotY) || 0,
          };
          const updated = [...prev.slice(-40), newPoint];
          return updated;
        }
        return prev;
      });

      if (typeof window !== "undefined") {
        window.isInPowderTrench = true;
      }
    } else {
      if (typeof window !== "undefined") {
        window.isInPowderTrench = false;
      }
    }

    // Animate powder roost spray
    if (sprayParticlesRef.current && isCarving) {
      sprayParticlesRef.current.position.set(p.x, p.y + 0.3, p.z);
      const pos = sprayParticlesRef.current.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + 0.05;
        if (y > 2.5) y = 0.2;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    // Animate cascading snow sluff wave tumbling down slope behind player
    if (sluffParticlesRef.current && sluffPositionsRef.current) {
      const isSteepCarve = isCarving && speedKmh > 36;
      if (isSteepCarve && Math.random() < 0.12) {
        soundEngine.playSluffCascade?.(Math.min(1.0, speedKmh / 65));
      }

      sluffParticlesRef.current.position.set(p.x, p.y + 0.2, p.z + 1.2);
      const pos = sluffParticlesRef.current.geometry.attributes.position;
      const vels = sluffVelocitiesRef.current;
      for (let i = 0; i < pos.count; i++) {
        let px = pos.getX(i) + vels[i * 3] * dt;
        let py = pos.getY(i) + vels[i * 3 + 1] * dt;
        let pz = pos.getZ(i) + vels[i * 3 + 2] * dt;

        // Reset sluff particle cycle
        if (pz < -12.0 || py < -6.0) {
          px = (Math.random() - 0.5) * 2.5;
          py = Math.random() * 0.5;
          pz = 0;
        }
        pos.setXYZ(i, px, py, pz);
      }
      pos.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 3D Physical Carved Trenches & Banked Berms */}
      {trenches.map((t) => (
        <group key={t.id} position={[t.pos.x, t.pos.y - 0.15, t.pos.z]} rotation={[0, t.rotY, 0]}>
          {/* Carved Deep Rut Bottom */}
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[0.5, 0.2, 2.6]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
          </mesh>

          {/* Left Raised Berm Wall */}
          <mesh position={[-0.4, 0.1, 0]}>
            <boxGeometry args={[0.3, 0.25, 2.6]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.95} />
          </mesh>

          {/* Right Raised Berm Wall */}
          <mesh position={[0.4, 0.1, 0]}>
            <boxGeometry args={[0.3, 0.25, 2.6]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.95} />
          </mesh>
        </group>
      ))}

      {/* Roosting Powder Spray Particles */}
      <points ref={sprayParticlesRef} geometry={sprayGeo}>
        <pointsMaterial
          color="#ffffff"
          size={0.18}
          transparent
          opacity={isCarving && speedKmh > 32 ? 0.8 : 0}
        />
      </points>

      {/* Cascading Powder Sluff Avalanche Wave */}
      <points ref={sluffParticlesRef} geometry={sluffGeo}>
        <pointsMaterial
          color="#f8fafc"
          size={0.28}
          transparent
          opacity={isCarving && speedKmh > 32 ? 0.75 : 0}
        />
      </points>
    </group>
  );
}
