import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export const CATHEDRAL_PORTAL_POS = new THREE.Vector3(30, 18, 680);

export function SubterraneanIceCathedral({ playerPos, onCavernChange }) {
  const [inCavern, setInCavern] = useState(false);
  const crystalGlowRef = useRef();

  useFrame(({ clock }) => {
    if (!playerPos) return;
    const dist = playerPos.distanceTo(CATHEDRAL_PORTAL_POS);
    const inside = dist < 32;

    if (inside !== inCavern) {
      setInCavern(inside);
      soundEngine.setCavernReverb(inside);
      if (typeof window !== "undefined") {
        window.inIceCathedral = inside;
      }
      if (onCavernChange) onCavernChange(inside);
    }

    // Pulsing crystalline luminescence
    if (crystalGlowRef.current) {
      const time = clock.getElapsedTime();
      crystalGlowRef.current.intensity = 2.2 + Math.sin(time * 2) * 0.4;
    }
  });

  return (
    <group position={[CATHEDRAL_PORTAL_POS.x, CATHEDRAL_PORTAL_POS.y, CATHEDRAL_PORTAL_POS.z]}>
      {/* Cavern Arched Vault Entrance */}
      <mesh position={[0, 6, 0]}>
        <torusGeometry args={[14, 3.5, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#0284c7" roughness={0.2} metalness={0.4} />
      </mesh>

      {/* Massive Crystalline Stalactites hanging from roof */}
      {[-8, -4, 0, 4, 8].map((x, idx) => (
        <mesh key={idx} position={[x, 10, (idx % 2 === 0 ? -4 : 4)]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.2, 7.5, 8]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.6}
            roughness={0.15}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}

      {/* Frozen Glacial Waterfall Column */}
      <mesh position={[0, 4, -12]}>
        <cylinderGeometry args={[2.5, 4.5, 12, 12]} />
        <meshStandardMaterial
          color="#06b6d4"
          roughness={0.1}
          metalness={0.3}
          emissive="#0891b2"
          emissiveIntensity={0.4}
          transparent
          opacity={0.88}
        />
      </mesh>

      {/* Turquoise Subterranean Meltwater Pool Floor */}
      <mesh position={[0, -0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[18, 24]} />
        <meshStandardMaterial
          color="#0891b2"
          roughness={0.05}
          metalness={0.8}
        />
      </mesh>

      {/* Radiant Crystalline Light Source */}
      <pointLight ref={crystalGlowRef} position={[0, 5, 0]} color="#38bdf8" intensity={2.5} distance={45} />
    </group>
  );
}

// 2D Cavern HUD Overlay
export function IceCathedralHUD({ inCavern }) {
  const isIn = inCavern ?? (typeof window !== "undefined" && window.inIceCathedral);
  if (!isIn) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 20,
        right: 20,
        background: "rgba(8, 28, 54, 0.92)",
        backdropFilter: "blur(14px)",
        border: "1px solid #38bdf8",
        borderRadius: 14,
        padding: "12px 18px",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        boxShadow: "0 8px 30px rgba(2, 132, 199, 0.4)",
        zIndex: 100,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <span style={{ fontSize: 16 }}>🧊</span>
        <div style={{ fontSize: 12, fontWeight: 900, color: "#38bdf8" }}>
          SUBTERRANEAN ICE CATHEDRAL
        </div>
      </div>
      <div style={{ fontSize: 10, color: "#94a3b8" }}>
        Acoustic Space: <strong>4.8s Glacial Convolver Reverb</strong>
        <br />
        Depth: 45m beneath glacier • Ambient: -8°C
      </div>
    </div>
  );
}
