import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export function AvalancheAirbag({ playerPos, slopeGradient = 48, speedKmh = 0 }) {
  const [isInflated, setIsInflated] = useState(false);
  const [sluffMass, setSluffMass] = useState(0);
  const airbagGroupRef = useRef();
  const leftBalloonRef = useRef();
  const rightBalloonRef = useRef();
  const sluffParticlesRef = useRef();

  // Keyboard shortcut [U] to deploy airbag
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key.toUpperCase() === "U") {
        setIsInflated((prev) => {
          if (!prev) {
            soundEngine.playAirbagDetonation();
            if (typeof window !== "undefined") {
              window.playerAirbagInflated = true;
              if (window.addPoints) window.addPoints(2500);
            }
            return true;
          }
          return prev;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Frame loop for sluff wave generation & airbag balloon expansion
  useFrame(({ clock }, delta) => {
    if (!playerPos) return;

    // Follow player position
    if (airbagGroupRef.current) {
      airbagGroupRef.current.position.set(playerPos.x, playerPos.y + 1.1, playerPos.z);
      airbagGroupRef.current.rotation.y = window.playerCurrentRotY || 0;
    }

    // Sluff accumulation when carving on steep slopes (>42 deg)
    if (slopeGradient > 42 && speedKmh > 30) {
      setSluffMass((prev) => Math.min(100, prev + delta * 20));
    } else {
      setSluffMass((prev) => Math.max(0, prev - delta * 15));
    }

    // Balloon inflation scale animation
    if (isInflated) {
      if (leftBalloonRef.current && rightBalloonRef.current) {
        const targetScale = 1.0;
        leftBalloonRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 8);
        rightBalloonRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 8);
      }
    }

    // Animate moving sluff snow cascade behind rider
    if (sluffParticlesRef.current && sluffMass > 15) {
      sluffParticlesRef.current.position.set(playerPos.x, playerPos.y - 0.2, playerPos.z + 2.0);
      const pos = sluffParticlesRef.current.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let z = pos.getZ(i) + 0.15;
        let y = pos.getY(i) - 0.04;
        if (z > 6.0 || y < -1.0) {
          pos.setZ(i, (Math.random() - 0.5) * 1.5);
          pos.setY(i, 0.2);
          pos.setX(i, (Math.random() - 0.5) * 2.5);
        } else {
          pos.setZ(i, z);
          pos.setY(i, y);
        }
      }
      pos.needsUpdate = true;
    }
  });

  // Procedural sluff particles geometry
  const sluffGeo = React.useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 60;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 2.5;
      pos[i * 3 + 1] = Math.random() * 0.4;
      pos[i * 3 + 2] = Math.random() * 4.0;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  return (
    <group>
      {/* Airbag Backpack Shell Mounted on Rider */}
      <group ref={airbagGroupRef}>
        <mesh position={[0, -0.2, -0.22]}>
          <boxGeometry args={[0.35, 0.5, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.8} />
        </mesh>

        {/* Trigger Handle on Left Shoulder Strap */}
        <mesh position={[-0.18, 0.1, 0.12]}>
          <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
          <meshStandardMaterial color="#f97316" metalness={0.8} />
        </mesh>

        {/* Dual High-Visibility Neon-Orange Airbag Balloons */}
        {isInflated && (
          <group>
            {/* Left 75L Wing Balloon */}
            <mesh ref={leftBalloonRef} position={[-0.55, 0.35, -0.1]} scale={[0.1, 0.1, 0.1]}>
              <sphereGeometry args={[0.45, 16, 16]} />
              <meshStandardMaterial
                color="#f97316"
                roughness={0.4}
                emissive="#ea580c"
                emissiveIntensity={0.6}
              />
            </mesh>

            {/* Right 75L Wing Balloon */}
            <mesh ref={rightBalloonRef} position={[0.55, 0.35, -0.1]} scale={[0.1, 0.1, 0.1]}>
              <sphereGeometry args={[0.45, 16, 16]} />
              <meshStandardMaterial
                color="#f97316"
                roughness={0.4}
                emissive="#ea580c"
                emissiveIntensity={0.6}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* Cascading Sluff Wave Snow Particles */}
      <points ref={sluffParticlesRef} geometry={sluffGeo}>
        <pointsMaterial
          color="#f8fafc"
          size={0.24}
          transparent
          opacity={sluffMass > 15 ? 0.75 : 0}
        />
      </points>
    </group>
  );
}

// 2D Avalanche Airbag Pack HUD
export function AirbagHUD({ isInflated, sluffThreat = 0, onDeploy }) {
  if (!isInflated && sluffThreat <= 50) return null;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 80,
        left: 20,
        background: "rgba(15, 23, 42, 0.92)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(249, 115, 22, 0.45)",
        borderRadius: 14,
        padding: "12px 18px",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        minWidth: 260,
        boxShadow: "0 8px 30px rgba(249, 115, 22, 0.25)",
        zIndex: 100,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: "#f97316", letterSpacing: "0.08em" }}>
          🎈 BCA FLOAT 32 AIRBAG PACK
        </div>
        <span
          style={{
            fontSize: 9,
            background: isInflated ? "#10b981" : "#334155",
            padding: "2px 6px",
            borderRadius: 4,
            fontWeight: 800,
          }}
        >
          {isInflated ? "DEPLOYED (150L)" : "ARMED (2700 PSI)"}
        </span>
      </div>

      {/* Sluff Wave Threat Meter */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#94a3b8", marginBottom: 3 }}>
          <span>SLUFF WAVE CASCADE</span>
          <span style={{ color: sluffThreat > 60 ? "#ef4444" : "#facc15", fontWeight: 700 }}>
            {Math.round(sluffThreat)}%
          </span>
        </div>
        <div style={{ height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 3, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${sluffThreat}%`,
              background: sluffThreat > 60 ? "#ef4444" : "#f59e0b",
              transition: "width 0.2s ease",
            }}
          />
        </div>
      </div>

      <button
        onClick={onDeploy}
        disabled={isInflated}
        style={{
          width: "100%",
          padding: "8px",
          background: isInflated ? "#334155" : "linear-gradient(135deg, #f97316, #ea580c)",
          border: "none",
          borderRadius: 8,
          color: "#ffffff",
          fontWeight: 900,
          fontSize: 11,
          cursor: isInflated ? "default" : "pointer",
          boxShadow: isInflated ? "none" : "0 3px 12px rgba(234, 88, 12, 0.4)",
        }}
      >
        {isInflated ? "✅ DUAL AIRBAGS INFLATED" : "PULL AIRBAG TRIGGER [U]"}
      </button>
    </div>
  );
}
