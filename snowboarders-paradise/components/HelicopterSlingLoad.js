import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export function HelicopterSlingLoad({ heliPos, heliRotY = 0, heliVelocity = { x: 0, y: 0, z: 0 } }) {
  const [cargoType, setCargoType] = useState("SNOWCAT"); // "NONE", "SNOWCAT", "SNOWMOBILE"
  const [isHooked, setIsHooked] = useState(false);
  const cableGroupRef = useRef();
  const cargoMeshRef = useRef();
  const [cableSwingAngle, setCableSwingAngle] = useState({ x: 0, z: 0 });

  // Hook toggle [SPACE] or global event
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key === " " && window.playerPilotingHeli) {
        setIsHooked((prev) => {
          const next = !prev;
          soundEngine.playCarabinerSnap?.();
          soundEngine.playSlingCableStrain?.();
          if (typeof window !== "undefined") {
            window.heliHasSlingCargo = next;
            window.heliSlingType = next ? cargoType : "NONE";
          }
          return next;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cargoType]);

  // Cable pendulum physics
  useFrame(({ clock }, delta) => {
    if (!heliPos || !cableGroupRef.current) return;
    const time = clock.getElapsedTime();

    // Position cable top at heli belly hook
    cableGroupRef.current.position.set(heliPos.x, heliPos.y - 1.2, heliPos.z);

    // Calculate aerodynamic swing drag from velocity
    const vx = heliVelocity.x || 0;
    const vz = heliVelocity.z || 0;
    const targetSwingX = THREE.MathUtils.clamp(-vz * 0.04, -0.4, 0.4);
    const targetSwingZ = THREE.MathUtils.clamp(vx * 0.04, -0.4, 0.4);

    const swingX = THREE.MathUtils.lerp(cableSwingAngle.x, targetSwingX, delta * 4);
    const swingZ = THREE.MathUtils.lerp(cableSwingAngle.z, targetSwingZ, delta * 4);
    setCableSwingAngle({ x: swingX, z: swingZ });

    cableGroupRef.current.rotation.x = swingX + Math.sin(time * 3) * 0.02;
    cableGroupRef.current.rotation.z = swingZ + Math.cos(time * 2.8) * 0.02;

    if (isHooked && typeof window !== "undefined") {
      window.mountedSlingCargoPos = {
        x: heliPos.x,
        y: heliPos.y - 16,
        z: heliPos.z,
      };
    }
  });

  return (
    <group ref={cableGroupRef}>
      {/* 50-Foot (15m) High-Tensile Steel Wire Cable */}
      <line>
        <bufferGeometry
          attach="geometry"
          onUpdate={(geo) => {
            geo.setFromPoints([
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(0, -15, 0),
            ]);
          }}
        />
        <lineBasicMaterial attach="material" color="#cbd5e1" linewidth={3} />
      </line>

      {/* 4-Leg Heavy Rigging Bridle */}
      <line>
        <bufferGeometry
          attach="geometry"
          onUpdate={(geo) => {
            geo.setFromPoints([
              new THREE.Vector3(-1.8, -16.5, -2.5),
              new THREE.Vector3(0, -15, 0),
              new THREE.Vector3(1.8, -16.5, -2.5),
              new THREE.Vector3(0, -15, 0),
              new THREE.Vector3(1.8, -16.5, 2.5),
              new THREE.Vector3(0, -15, 0),
              new THREE.Vector3(-1.8, -16.5, 2.5),
              new THREE.Vector3(0, -15, 0),
            ]);
          }}
        />
        <lineBasicMaterial attach="material" color="#f59e0b" linewidth={2} />
      </line>

      {/* Heavy-Lift Swivel Release Hook */}
      <mesh position={[0, -15, 0]}>
        <cylinderGeometry args={[0.2, 0.25, 0.6, 12]} />
        <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Suspended Heavy Machinery Cargo */}
      {isHooked && (
        <group ref={cargoMeshRef} position={[0, -17.5, 0]}>
          {cargoType === "SNOWCAT" ? (
            /* PistenBully 600 Snowcat (10.5 tons) */
            <group scale={[0.85, 0.85, 0.85]}>
              {/* Red Chassis Cab */}
              <mesh position={[0, 1.2, 0]}>
                <boxGeometry args={[3.2, 2.0, 4.8]} />
                <meshStandardMaterial color="#dc2626" roughness={0.4} metalness={0.5} />
              </mesh>
              {/* Dual Caterpillar Tracks */}
              <mesh position={[-1.7, 0, 0]}>
                <boxGeometry args={[0.8, 1.0, 5.2]} />
                <meshStandardMaterial color="#1e293b" metalness={0.8} />
              </mesh>
              <mesh position={[1.7, 0, 0]}>
                <boxGeometry args={[0.8, 1.0, 5.2]} />
                <meshStandardMaterial color="#1e293b" metalness={0.8} />
              </mesh>
              {/* Front Hydraulic 12-Way Blade */}
              <mesh position={[0, 0.2, 3.2]}>
                <boxGeometry args={[4.4, 0.8, 0.4]} />
                <meshStandardMaterial color="#facc15" />
              </mesh>
            </group>
          ) : (
            /* Mountain Rescue Snowmobile (260 kg) */
            <group scale={[0.9, 0.9, 0.9]}>
              <mesh position={[0, 0.5, 0]}>
                <boxGeometry args={[1.2, 0.8, 2.4]} />
                <meshStandardMaterial color="#0284c7" />
              </mesh>
              <mesh position={[-0.5, 0, 1.0]}>
                <boxGeometry args={[0.25, 0.1, 1.4]} />
                <meshStandardMaterial color="#64748b" />
              </mesh>
              <mesh position={[0.5, 0, 1.0]}>
                <boxGeometry args={[0.25, 0.1, 1.4]} />
                <meshStandardMaterial color="#64748b" />
              </mesh>
            </group>
          )}
        </group>
      )}
    </group>
  );
}

// 2D Helicopter Sling-Load Cockpit HUD Overlay
export function HeliSlingHUD({ isHooked, cargoType = "SNOWCAT", onToggleHook, onCycleCargo }) {
  if (typeof window === "undefined" || !window.playerPilotingHeli) return null;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 90,
        right: 24,
        background: "rgba(15, 23, 42, 0.92)",
        backdropFilter: "blur(14px)",
        border: "1px solid rgba(234, 179, 8, 0.5)",
        borderRadius: 14,
        padding: "16px 20px",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        minWidth: 280,
        boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
        zIndex: 100,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: "#facc15", letterSpacing: "0.08em" }}>
          🚁 AS350 B3 SLING-LOAD AVIONICS
        </div>
        <span
          style={{
            fontSize: 10,
            padding: "2px 8px",
            borderRadius: 4,
            fontWeight: 800,
            background: isHooked ? "#10b981" : "#e11d48",
          }}
        >
          {isHooked ? "CARGO HOOKED" : "HOOK OPEN"}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
        <div style={{ background: "rgba(255,255,255,0.05)", padding: 8, borderRadius: 6 }}>
          <div style={{ fontSize: 9, color: "#94a3b8" }}>SLING PAYLOAD</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#38bdf8" }}>
            {cargoType === "SNOWCAT" ? "🚜 PistenBully 600" : "🏍️ Ski-Doo Sled"}
          </div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.05)", padding: 8, borderRadius: 6 }}>
          <div style={{ fontSize: 9, color: "#94a3b8" }}>LOAD WEIGHT</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#facc15" }}>
            {cargoType === "SNOWCAT" ? "10,500 KG" : "260 KG"}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={onToggleHook}
          style={{
            flex: 1,
            padding: "10px",
            background: isHooked ? "#ef4444" : "#10b981",
            border: "none",
            borderRadius: 8,
            color: "#ffffff",
            fontWeight: 800,
            fontSize: 11,
            cursor: "pointer",
          }}
        >
          {isHooked ? "RELEASE CARGO [SPACE]" : "ATTACH SLING [SPACE]"}
        </button>

        <button
          onClick={onCycleCargo}
          style={{
            padding: "10px 14px",
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 8,
            color: "#cbd5e1",
            fontWeight: 700,
            fontSize: 11,
            cursor: "pointer",
          }}
        >
          CYCLE
        </button>
      </div>
    </div>
  );
}
