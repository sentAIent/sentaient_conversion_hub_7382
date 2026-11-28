import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export function SplitboardTouring({ playerPos, onSummitTransition }) {
  const [isTouring, setIsTouring] = useState(false);
  const [heelRiser, setHeelRiser] = useState(0); // 0, 7, 13 deg
  const [climberHeartRate, setClimberHeartRate] = useState(132);
  const [elevationGained, setElevationGained] = useState(0);
  const startAltRef = useRef(null);
  const touringGroupRef = useRef();
  const leftSkiRef = useRef();
  const rightSkiRef = useRef();

  // Keyboard shortcut [O] to toggle splitboard touring mode
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      const key = e.key.toUpperCase();

      if (key === "O") {
        setIsTouring((prev) => {
          const next = !prev;
          soundEngine.playCarabinerSnap?.();
          soundEngine.playSkinningGlide();
          if (typeof window !== "undefined") {
            window.isSplitboardTouring = next;
            if (!next && elevationGained > 40 && onSummitTransition) {
              onSummitTransition();
            }
          }
          return next;
        });
      } else if (key === "H" && isTouring) {
        // Cycle heel risers: 0 -> 7 -> 13 -> 0
        setHeelRiser((prev) => (prev === 0 ? 7 : prev === 7 ? 13 : 0));
        soundEngine.playCarabinerSnap?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isTouring, elevationGained, onSummitTransition]);

  // Skinning stride animation loop
  useFrame(({ clock }) => {
    if (!playerPos || !isTouring) return;
    const time = clock.getElapsedTime();

    if (startAltRef.current === null) startAltRef.current = playerPos.y;
    setElevationGained(Math.max(0, playerPos.y - startAltRef.current));

    // Follow player
    if (touringGroupRef.current) {
      touringGroupRef.current.position.set(playerPos.x, playerPos.y, playerPos.z);
      touringGroupRef.current.rotation.y = window.playerCurrentRotY || 0;
    }

    // Alternating touring ski stride & pole swing
    if (leftSkiRef.current && rightSkiRef.current) {
      const stride = Math.sin(time * 4) * 0.35;
      leftSkiRef.current.position.z = stride;
      rightSkiRef.current.position.z = -stride;
    }

    // Dynamic heart rate scaling with climb rate
    setClimberHeartRate(Math.round(120 + heelRiser * 3.5 + Math.sin(time * 0.5) * 5));
  });

  if (!isTouring) return null;

  return (
    <group ref={touringGroupRef}>
      {/* Left Touring Ski with Mohair Skin */}
      <group ref={leftSkiRef} position={[-0.22, 0.05, 0]}>
        {/* Ski Plank */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.18, 0.04, 1.8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Mohair Climbing Skin (purple plush bottom) */}
        <mesh position={[0, -0.025, 0]}>
          <boxGeometry args={[0.17, 0.01, 1.76]} />
          <meshStandardMaterial color="#7c3aed" roughness={0.9} />
        </mesh>
        {/* Free-Heel Tech Pin Binding & Heel Riser */}
        <mesh position={[0, 0.04, -0.1]} rotation={[heelRiser * (Math.PI / 180), 0, 0]}>
          <boxGeometry args={[0.12, 0.05, 0.25]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.9} />
        </mesh>
        {/* Left Carbon Telescopic Touring Pole */}
        <mesh position={[-0.2, 0.6, 0.3]} rotation={[0.2, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 1.2, 8]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
      </group>

      {/* Right Touring Ski with Mohair Skin */}
      <group ref={rightSkiRef} position={[0.22, 0.05, 0]}>
        {/* Ski Plank */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.18, 0.04, 1.8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Mohair Climbing Skin */}
        <mesh position={[0, -0.025, 0]}>
          <boxGeometry args={[0.17, 0.01, 1.76]} />
          <meshStandardMaterial color="#7c3aed" roughness={0.9} />
        </mesh>
        {/* Free-Heel Tech Pin Binding & Heel Riser */}
        <mesh position={[0, 0.04, -0.1]} rotation={[heelRiser * (Math.PI / 180), 0, 0]}>
          <boxGeometry args={[0.12, 0.05, 0.25]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.9} />
        </mesh>
        {/* Right Carbon Telescopic Touring Pole */}
        <mesh position={[0.2, 0.6, 0.3]} rotation={[-0.2, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 1.2, 8]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
      </group>
    </group>
  );
}

// 2D Splitboard Touring HUD
export function SplitboardHUD({ isTouring, heelRiser = 0, heartRate = 132, elevationClimbed = 0, onToggleTouring }) {
  if (!isTouring) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 80,
        left: 20,
        background: "rgba(15, 23, 42, 0.94)",
        backdropFilter: "blur(14px)",
        border: "1px solid rgba(124, 58, 237, 0.5)",
        borderRadius: 16,
        padding: "16px 22px",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        minWidth: 280,
        boxShadow: "0 10px 30px rgba(124, 58, 237, 0.3)",
        zIndex: 100,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: "#a855f7", letterSpacing: "0.08em" }}>
          🎿 SPLITBOARD TOURING MODE
        </div>
        <span style={{ fontSize: 10, background: "#7c3aed", padding: "2px 6px", borderRadius: 4, fontWeight: 800 }}>
          SKINS ON
        </span>
      </div>

      <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 12 }}>
        "Earn Your Turns" human-powered uphill skinning.
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
        <div style={{ background: "rgba(255,255,255,0.05)", padding: 8, borderRadius: 8 }}>
          <div style={{ fontSize: 9, color: "#94a3b8" }}>HEEL RISER [H]</div>
          <div style={{ fontSize: 13, fontWeight: 900, color: "#38bdf8" }}>
            {heelRiser}° {heelRiser === 0 ? "(FLAT)" : heelRiser === 7 ? "(MED)" : "(STEEP)"}
          </div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.05)", padding: 8, borderRadius: 8 }}>
          <div style={{ fontSize: 9, color: "#94a3b8" }}>HEART RATE</div>
          <div style={{ fontSize: 13, fontWeight: 900, color: "#ef4444" }}>
            {heartRate} <span style={{ fontSize: 9 }}>BPM</span>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 9, color: "#94a3b8", marginBottom: 3 }}>
          VERTICAL GAIN: <strong style={{ color: "#10b981" }}>+{Math.round(elevationClimbed)}m</strong>
        </div>
        <div style={{ height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 3, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${Math.min(100, (elevationClimbed / 100) * 100)}%`,
              background: "#a855f7",
            }}
          />
        </div>
      </div>

      <button
        onClick={onToggleTouring}
        style={{
          width: "100%",
          padding: "10px",
          background: "linear-gradient(135deg, #7c3aed, #6d28d9)",
          border: "none",
          borderRadius: 8,
          color: "#ffffff",
          fontWeight: 900,
          fontSize: 11,
          cursor: "pointer",
        }}
      >
        STRIP SKINS & RIDE [O] (+5,000 PTS)
      </button>
    </div>
  );
}
