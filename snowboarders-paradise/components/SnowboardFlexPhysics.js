import React, { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export function SnowboardFlexPhysics() {
  const leftSprayRef = useRef();
  const rightSprayRef = useRef();
  const prevCarveRoll = useRef(0);
  const wasAirborne = useRef(false);
  const biteAudioCooldown = useRef(0);

  // Twin rooster tail snow spray particle geometry
  const sprayCount = 120;
  const { leftSprayGeo, rightSprayGeo, sprayData } = useMemo(() => {
    const leftGeo = new THREE.BufferGeometry();
    const rightGeo = new THREE.BufferGeometry();
    const lPos = new Float32Array(sprayCount * 3);
    const rPos = new Float32Array(sprayCount * 3);
    const data = [];

    for (let i = 0; i < sprayCount; i++) {
      lPos[i * 3] = (Math.random() - 0.5) * 0.4;
      lPos[i * 3 + 1] = Math.random() * 0.2;
      lPos[i * 3 + 2] = (Math.random() - 0.5) * 0.4;

      rPos[i * 3] = (Math.random() - 0.5) * 0.4;
      rPos[i * 3 + 1] = Math.random() * 0.2;
      rPos[i * 3 + 2] = (Math.random() - 0.5) * 0.4;

      data.push({
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 5,
        vz: -(4 + Math.random() * 8),
        life: Math.random(),
        maxLife: 0.4 + Math.random() * 0.3,
      });
    }

    leftGeo.setAttribute("position", new THREE.BufferAttribute(lPos, 3));
    rightGeo.setAttribute("position", new THREE.BufferAttribute(rPos, 3));
    return { leftSprayGeo: leftGeo, rightSprayGeo: rightGeo, sprayData: data };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    if (typeof window === "undefined" || !window.playerWorldPos) return;

    const pPos = window.playerWorldPos;
    const speed = pPos.speed || 0;
    const isAirborne = pPos.isAirborne || false;
    const rotY = pPos.rotationY || 0;

    // Detect hard landing rebound pop
    if (wasAirborne.current && !isAirborne && speed > 8) {
      soundEngine.playBoardFlexPop?.();
      if (typeof window !== "undefined") {
        window.boardReboundFlex = 0.85;
      }
    }
    wasAirborne.current = isAirborne;

    // Edge carve lateral G-force and pressure
    const carveRoll = THREE.MathUtils.lerp(prevCarveRoll.current, (window.playerCarveRoll || 0), dt * 8);
    prevCarveRoll.current = carveRoll;
    const carveIntensity = Math.abs(carveRoll) * Math.min(speed / 15, 2.0);

    // Audio trigger on firm edge bite
    biteAudioCooldown.current = Math.max(0, biteAudioCooldown.current - dt);
    if (!isAirborne && carveIntensity > 0.65 && biteAudioCooldown.current <= 0) {
      soundEngine.playEdgeCarveBite?.(Math.min(carveIntensity, 1.5));
      biteAudioCooldown.current = 0.3;
    }

    // Publish dynamic board flex state for SnowboardModel
    const rebound = window.boardReboundFlex || 0;
    if (rebound > 0) {
      window.boardReboundFlex = Math.max(0, rebound - dt * 4);
    }
    const dynamicFlex = (carveIntensity * 0.4) + rebound;
    window.activeBoardFlex = dynamicFlex;

    // Position rooster tail emitters at snowboard edges
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);

    if (leftSprayRef.current && rightSprayRef.current) {
      // Left edge offset (-X relative to board)
      const lOffset = -0.32;
      const rOffset = 0.32;

      leftSprayRef.current.position.set(
        pPos.x + cosR * lOffset,
        pPos.y + 0.05,
        pPos.z - sinR * lOffset
      );

      rightSprayRef.current.position.set(
        pPos.x + cosR * rOffset,
        pPos.y + 0.05,
        pPos.z - sinR * rOffset
      );

      // Animate spray particles
      const lAttr = leftSprayRef.current.geometry.attributes.position;
      const rAttr = rightSprayRef.current.geometry.attributes.position;
      const visible = !isAirborne && speed > 5;
      leftSprayRef.current.visible = visible;
      rightSprayRef.current.visible = visible;

      if (visible) {
        for (let i = 0; i < sprayCount; i++) {
          const sd = sprayData[i];
          sd.life += dt;
          if (sd.life > sd.maxLife) {
            sd.life = 0;
            // Spawn at edge
            lAttr.setXYZ(i, (Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.3);
            rAttr.setXYZ(i, (Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.3);
          } else {
            const spreadMult = carveIntensity * 1.5 + 0.8;
            lAttr.setXYZ(
              i,
              lAttr.getX(i) + (sd.vx * spreadMult - 1.2) * dt,
              lAttr.getY(i) + sd.vy * dt,
              lAttr.getZ(i) + sd.vz * dt
            );
            rAttr.setXYZ(
              i,
              rAttr.getX(i) + (sd.vx * spreadMult + 1.2) * dt,
              rAttr.getY(i) + sd.vy * dt,
              rAttr.getZ(i) + sd.vz * dt
            );
          }
        }
        lAttr.needsUpdate = true;
        rAttr.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      {/* Left Edge Rooster Tail Spray */}
      <points ref={leftSprayRef} geometry={leftSprayGeo}>
        <pointsMaterial
          size={0.16}
          color="#e0f2fe"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Right Edge Rooster Tail Spray */}
      <points ref={rightSprayRef} geometry={rightSprayGeo}>
        <pointsMaterial
          size={0.16}
          color="#e0f2fe"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
