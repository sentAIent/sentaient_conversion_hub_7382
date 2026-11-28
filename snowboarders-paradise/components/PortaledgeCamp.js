import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

// Portaledge Location on cliff face
export const PORTALEDGE_POS = new THREE.Vector3(-140, 138, 450);
export const ANCHOR_BOLT_POS = new THREE.Vector3(-140, 158, 448);

export function PortaledgeCamp({ playerPos, onEnterBivouac, onCouloirPlunge }) {
  const ledgeRef = useRef();
  const stoveRef = useRef();
  const steamParticlesRef = useRef();
  const [isNear, setIsNear] = useState(false);
  const [inBivouac, setInBivouac] = useState(false);
  const [stoveActive, setStoveActive] = useState(true);
  const [winchRopeY, setWinchRopeY] = useState(0); // Rappel offset

  // Proximity detection
  useFrame(({ clock }) => {
    if (!playerPos) return;
    const dist = playerPos.distanceTo(PORTALEDGE_POS);
    const near = dist < 12;
    if (near !== isNear) {
      setIsNear(near);
      if (typeof window !== "undefined") {
        window.nearPortaledge = near;
      }
    }

    // Subtle ledge sway in alpine wind
    if (ledgeRef.current) {
      const time = clock.getElapsedTime();
      ledgeRef.current.rotation.z = Math.sin(time * 0.8) * 0.015;
      ledgeRef.current.rotation.x = Math.cos(time * 0.6) * 0.012;
    }

    // Animate stove steam
    if (steamParticlesRef.current && stoveActive) {
      const time = clock.getElapsedTime();
      const pos = steamParticlesRef.current.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i);
        y += 0.04;
        if (y > 2.0) y = 0.1;
        pos.setY(i, y);
        pos.setX(i, Math.sin(time * 3 + i) * 0.1);
      }
      pos.needsUpdate = true;
    }
  });

  // Global keybind listener for Portaledge interaction
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toUpperCase();
      if (!isNear) return;

      if (key === "B") {
        // Toggle bivouac rest
        setInBivouac((prev) => {
          const next = !prev;
          soundEngine.playCarabinerSnap();
          if (next) soundEngine.playHearthFire?.();
          if (typeof window !== "undefined") {
            window.inPortaledgeBivouac = next;
          }
          if (onEnterBivouac) onEnterBivouac(next);
          return next;
        });
      } else if (key === "H") {
        // Ignite / boil Jetboil stove
        setStoveActive((prev) => {
          const next = !prev;
          if (next) soundEngine.playJetboilStove(3.0);
          return next;
        });
      } else if (key === "Q") {
        // Winch ascend rope
        setWinchRopeY((prev) => Math.min(prev + 1.5, 20));
        soundEngine.playCarabinerSnap();
      } else if (key === "E") {
        // Rappel descend rope
        setWinchRopeY((prev) => {
          const next = Math.max(prev - 1.5, -45);
          soundEngine.playCarabinerSnap();
          if (next <= -44 && onCouloirPlunge) {
            onCouloirPlunge();
          }
          return next;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isNear, onEnterBivouac, onCouloirPlunge]);

  // Procedural steam geometry
  const steamGeo = React.useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 30;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 0.15;
      positions[i * 3 + 1] = Math.random() * 1.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.15;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  return (
    <group position={[PORTALEDGE_POS.x, PORTALEDGE_POS.y, PORTALEDGE_POS.z]}>
      {/* Dynamic Kernmantle Haul Lines from top rock anchor down to ledge */}
      <line>
        <bufferGeometry
          attach="geometry"
          onUpdate={(geo) => {
            geo.setFromPoints([
              new THREE.Vector3(0, 20, -2),
              new THREE.Vector3(0, 1.8, 0),
            ]);
          }}
        />
        <lineBasicMaterial attach="material" color="#f59e0b" linewidth={3} />
      </line>

      {/* Main suspension webbing bridle lines */}
      <line>
        <bufferGeometry
          attach="geometry"
          onUpdate={(geo) => {
            geo.setFromPoints([
              new THREE.Vector3(-1.6, 0.1, -0.9),
              new THREE.Vector3(0, 1.8, 0),
              new THREE.Vector3(1.6, 0.1, -0.9),
              new THREE.Vector3(0, 1.8, 0),
              new THREE.Vector3(1.6, 0.1, 0.9),
              new THREE.Vector3(0, 1.8, 0),
              new THREE.Vector3(-1.6, 0.1, 0.9),
              new THREE.Vector3(0, 1.8, 0),
            ]);
          }}
        />
        <lineBasicMaterial attach="material" color="#ef4444" linewidth={2} />
      </line>

      {/* Hanging Rappel Rope dropped down the couloir */}
      <line>
        <bufferGeometry
          attach="geometry"
          onUpdate={(geo) => {
            geo.setFromPoints([
              new THREE.Vector3(1.2, 0, 0.6),
              new THREE.Vector3(1.2, -60, 2.0),
            ]);
          }}
        />
        <lineBasicMaterial attach="material" color="#38bdf8" linewidth={2} />
      </line>

      {/* Rappel Climber / Carabiner Rig */}
      <mesh position={[1.2, winchRopeY, 0.6]}>
        <torusGeometry args={[0.22, 0.05, 8, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Swaying Portaledge Assembly */}
      <group ref={ledgeRef}>
        {/* Anodized Aluminum Outer Tube Frame */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[3.2, 0.1, 1.8]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Ripstop Nylon Cot Platform Bed */}
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[3.0, 0.04, 1.6]} />
          <meshStandardMaterial color="#0284c7" roughness={0.8} />
        </mesh>

        {/* Half-drawn Storm Fly (Weather Cover Canopy) */}
        <mesh position={[-0.4, 0.8, -0.2]} rotation={[0, 0, -0.3]}>
          <boxGeometry args={[2.2, 0.03, 1.7]} />
          <meshStandardMaterial color="#e11d48" roughness={0.6} side={THREE.DoubleSide} />
        </mesh>

        {/* Dual Sleeping Bags / Thermal Pads */}
        <mesh position={[-0.6, 0.15, 0]}>
          <capsuleGeometry args={[0.3, 1.8, 8, 12]} />
          <meshStandardMaterial color="#10b981" roughness={0.7} />
        </mesh>
        <mesh position={[0.6, 0.15, 0]}>
          <capsuleGeometry args={[0.3, 1.8, 8, 12]} />
          <meshStandardMaterial color="#f97316" roughness={0.7} />
        </mesh>

        {/* Hanging Jetboil Micro-Stove System */}
        <group ref={stoveRef} position={[1.1, 0.6, -0.4]}>
          {/* Hanging Wire */}
          <line>
            <bufferGeometry
              attach="geometry"
              onUpdate={(geo) => {
                geo.setFromPoints([new THREE.Vector3(0, 0.8, 0), new THREE.Vector3(0, 0, 0)]);
              }}
            />
            <lineBasicMaterial attach="material" color="#cbd5e1" />
          </line>
          {/* Isobutane Fuel Canister */}
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.2, 16]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Burner & Insulated FluxRing Pot */}
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.35, 16]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
          </mesh>
          {/* Flame Glow */}
          {stoveActive && (
            <pointLight position={[0, -0.05, 0]} intensity={1.5} distance={2.5} color="#38bdf8" />
          )}
          {/* Steam Particles */}
          <points ref={steamParticlesRef} geometry={steamGeo} position={[0, 0.3, 0]}>
            <pointsMaterial
              color="#ffffff"
              size={0.12}
              transparent
              opacity={stoveActive ? 0.65 : 0}
            />
          </points>
        </group>

        {/* Bolted Anchor Plate on Cliff */}
        <mesh position={[0, 20, -2.1]}>
          <boxGeometry args={[0.8, 0.4, 0.1]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

// 2D HUD Component
export function PortaledgeHUD({ isNear, inBivouac, stoveActive, onPlunge }) {
  if (!isNear && !inBivouac) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 80,
        right: 20,
        background: "rgba(15, 23, 42, 0.88)",
        backdropFilter: "blur(10px)",
        border: "1px solid rgba(245, 158, 11, 0.4)",
        borderRadius: 12,
        padding: "16px 20px",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        minWidth: 280,
        boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
        zIndex: 100,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <div style={{ fontWeight: 800, fontSize: 13, letterSpacing: "0.08em", color: "#f59e0b", textTransform: "uppercase" }}>
          ⛺ CLIFFSIDE PORTALEDGE BIVOUAC
        </div>
        <span style={{ fontSize: 11, background: inBivouac ? "#10b981" : "#e11d48", padding: "2px 6px", borderRadius: 4, fontWeight: 700 }}>
          {inBivouac ? "RESTING" : "ON ROCK"}
        </span>
      </div>

      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 12, lineHeight: 1.4 }}>
        Location: <strong>The Razor Edge</strong> (Alt: 2,840m)
        <br />
        Suspended over 450m vertical abyss.
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
        <div style={{ background: "rgba(255,255,255,0.05)", padding: 8, borderRadius: 6 }}>
          <div style={{ fontSize: 10, color: "#64748b" }}>STOVE STATUS</div>
          <div style={{ fontSize: 12, fontWeight: 700, color: stoveActive ? "#38bdf8" : "#94a3b8" }}>
            {stoveActive ? "🔥 Boiling (88°C)" : "Off"}
          </div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.05)", padding: 8, borderRadius: 6 }}>
          <div style={{ fontSize: 10, color: "#64748b" }}>DYNAMIC ANCHOR</div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#10b981" }}>
            24 kN RATED
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 11, color: "#cbd5e1" }}>
        <div><kbd style={{ background: "#334155", padding: "2px 5px", borderRadius: 4 }}>B</kbd> Enter / Exit Bivouac Cot</div>
        <div><kbd style={{ background: "#334155", padding: "2px 5px", borderRadius: 4 }}>H</kbd> Ignite Jetboil Micro-Stove</div>
        <div><kbd style={{ background: "#334155", padding: "2px 5px", borderRadius: 4 }}>Q</kbd> / <kbd style={{ background: "#334155", padding: "2px 5px", borderRadius: 4 }}>E</kbd> Winch / Rappel Rope</div>
      </div>

      <button
        onClick={() => {
          soundEngine.playWhoosh?.();
          if (onPlunge) onPlunge();
        }}
        style={{
          marginTop: 14,
          width: "100%",
          padding: "10px",
          background: "linear-gradient(135deg, #e11d48, #be123c)",
          border: "none",
          borderRadius: 8,
          color: "#ffffff",
          fontWeight: 800,
          fontSize: 12,
          letterSpacing: "0.05em",
          cursor: "pointer",
          boxShadow: "0 4px 12px rgba(225, 29, 72, 0.4)",
        }}
      >
        ⚡ PLUNGE INTO RAZOR COULOIR (+3,500 PTS)
      </button>
    </div>
  );
}
