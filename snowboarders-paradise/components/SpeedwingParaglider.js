import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export function SpeedwingParaglider({ playerRef, isDeployed, speedKmh = 0, onToggleDeploy }) {
  const wingGroupRef = useRef();
  const [bankingAngle, setBankingAngle] = useState(0);
  const [gForce, setGForce] = useState(1.0);

  // Keyboard shortcut [K] to toggle speedwing canopy
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key.toUpperCase() === "K") {
        if (onToggleDeploy) onToggleDeploy();
        soundEngine.playWhoosh?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onToggleDeploy]);

  // Audio update loop
  useEffect(() => {
    soundEngine.updateSpeedwingAudio(speedKmh, isDeployed, gForce);
    return () => {
      soundEngine.updateSpeedwingAudio(0, false, 1.0);
    };
  }, [speedKmh, isDeployed, gForce]);

  useFrame(({ clock }, delta) => {
    if (!isDeployed || !wingGroupRef.current) return;
    const time = clock.getElapsedTime();

    // Procedural banking and wing flutter
    const steer = window.playerSteerInput || 0; // -1 to 1 from carving
    const targetBank = steer * 0.45;
    wingGroupRef.current.rotation.z = THREE.MathUtils.lerp(wingGroupRef.current.rotation.z, targetBank, delta * 8);

    // Pitch flare on braking / jumping
    const isJumping = window.isPlayerInAir || false;
    const targetPitch = isJumping ? -0.15 : 0.1;
    wingGroupRef.current.rotation.x = THREE.MathUtils.lerp(wingGroupRef.current.rotation.x, targetPitch, delta * 6);

    // Realistic sail billow and vibration at high speeds
    const flutter = Math.sin(time * 24) * (speedKmh / 200) * 0.03;
    wingGroupRef.current.position.y = 2.4 + flutter;

    // Calculate approximate G-force from turning and speed
    const calculatedG = 1.0 + Math.abs(steer) * (speedKmh / 80) * 0.8;
    setGForce(calculatedG);
  });

  if (!isDeployed) return null;

  return (
    <group ref={wingGroupRef} position={[0, 2.4, -0.2]}>
      {/* 8-Cell Ram-Air Canopy - Elliptical Dihedral Arch */}
      {[-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map((xOffset, idx) => {
        // Curve downward towards wingtips
        const arcY = -Math.pow(xOffset / 3.8, 2) * 0.65;
        const rollZ = -(xOffset / 3.8) * 0.25;
        const cellColor = idx % 2 === 0 ? "#06b6d4" : "#f97316";

        return (
          <group key={idx} position={[xOffset, arcY, 0]} rotation={[0, 0, rollZ]}>
            {/* Upper Airfoil Surface */}
            <mesh position={[0, 0.1, 0]}>
              <boxGeometry args={[0.92, 0.08, 1.6]} />
              <meshStandardMaterial
                color={cellColor}
                roughness={0.4}
                metalness={0.1}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Ram-Air Cell Open Intake Leading Edge */}
            <mesh position={[0, 0, -0.75]}>
              <boxGeometry args={[0.88, 0.14, 0.08]} />
              <meshStandardMaterial color="#0f172a" roughness={0.9} />
            </mesh>

            {/* Trailing Edge Mini-Ribs */}
            <mesh position={[0, 0, 0.75]}>
              <boxGeometry args={[0.9, 0.02, 0.1]} />
              <meshStandardMaterial color="#0284c7" />
            </mesh>
          </group>
        );
      })}

      {/* Suspension Lines (Kevlar A, B, C cascade down to pilot harness) */}
      <line>
        <bufferGeometry
          attach="geometry"
          onUpdate={(geo) => {
            const points = [
              // Left side lines to harness
              new THREE.Vector3(-3.2, -0.5, 0),
              new THREE.Vector3(-0.35, -2.2, 0),
              new THREE.Vector3(-1.8, -0.2, 0),
              new THREE.Vector3(-0.35, -2.2, 0),
              new THREE.Vector3(-0.6, 0.0, 0),
              new THREE.Vector3(-0.35, -2.2, 0),

              // Right side lines to harness
              new THREE.Vector3(3.2, -0.5, 0),
              new THREE.Vector3(0.35, -2.2, 0),
              new THREE.Vector3(1.8, -0.2, 0),
              new THREE.Vector3(0.35, -2.2, 0),
              new THREE.Vector3(0.6, 0.0, 0),
              new THREE.Vector3(0.35, -2.2, 0),
            ];
            geo.setFromPoints(points);
          }}
        />
        <lineBasicMaterial attach="material" color="#e2e8f0" transparent opacity={0.65} />
      </line>

      {/* Brake Toggles & Control Handles */}
      <mesh position={[-0.4, -1.8, -0.15]}>
        <cylinderGeometry args={[0.03, 0.03, 0.25, 8]} />
        <meshStandardMaterial color="#ef4444" />
      </mesh>
      <mesh position={[0.4, -1.8, -0.15]}>
        <cylinderGeometry args={[0.03, 0.03, 0.25, 8]} />
        <meshStandardMaterial color="#22c55e" />
      </mesh>
    </group>
  );
}

// 2D HUD Telemetry Overlay
export function SpeedwingHUD({ isDeployed, speedKmh = 0, onToggle }) {
  if (!isDeployed) return null;

  const glideRatio = speedKmh > 30 ? (4.2 + (speedKmh % 10) * 0.06).toFixed(1) : "1.2";
  const liftForce = ((Math.pow(speedKmh, 2) * 0.012) / 9.8).toFixed(1);

  return (
    <div
      style={{
        position: "absolute",
        top: 20,
        left: "50%",
        transform: "translateX(-50%)",
        background: "rgba(8, 14, 26, 0.85)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(6, 182, 212, 0.45)",
        borderRadius: 14,
        padding: "10px 24px",
        display: "flex",
        alignItems: "center",
        gap: 28,
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        boxShadow: "0 8px 30px rgba(6, 182, 212, 0.25)",
        zIndex: 100,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: "#06b6d4",
            boxShadow: "0 0 10px #06b6d4",
            animation: "pulse 1.5s infinite",
          }}
        />
        <div>
          <div style={{ fontSize: 10, color: "#64748b", fontWeight: 700, letterSpacing: "0.08em" }}>
            SPEEDRIDER CANOPY
          </div>
          <div style={{ fontSize: 14, fontWeight: 900, color: "#06b6d4" }}>
            8m² RAM-AIR DEPLOYED
          </div>
        </div>
      </div>

      <div style={{ borderLeft: "1px solid rgba(255,255,255,0.1)", paddingLeft: 16 }}>
        <div style={{ fontSize: 10, color: "#64748b" }}>AIRSPEED</div>
        <div style={{ fontSize: 18, fontWeight: 900, color: speedKmh > 100 ? "#f97316" : "#f8fafc" }}>
          {Math.round(speedKmh)} <span style={{ fontSize: 11, fontWeight: 500 }}>KM/H</span>
        </div>
      </div>

      <div style={{ borderLeft: "1px solid rgba(255,255,255,0.1)", paddingLeft: 16 }}>
        <div style={{ fontSize: 10, color: "#64748b" }}>GLIDE RATIO</div>
        <div style={{ fontSize: 16, fontWeight: 800, color: "#38bdf8" }}>
          {glideRatio} : 1
        </div>
      </div>

      <div style={{ borderLeft: "1px solid rgba(255,255,255,0.1)", paddingLeft: 16 }}>
        <div style={{ fontSize: 10, color: "#64748b" }}>LIFT FACTOR</div>
        <div style={{ fontSize: 16, fontWeight: 800, color: "#10b981" }}>
          {liftForce} G
        </div>
      </div>

      <button
        onClick={onToggle}
        style={{
          background: "rgba(239, 68, 68, 0.2)",
          border: "1px solid rgba(239, 68, 68, 0.5)",
          color: "#fca5a5",
          padding: "6px 12px",
          borderRadius: 8,
          fontSize: 11,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        PACK WING [K]
      </button>
    </div>
  );
}
