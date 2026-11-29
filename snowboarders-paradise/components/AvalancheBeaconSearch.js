import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export const BURIED_VICTIM_POS = new THREE.Vector3(45, 24, 210);

export function AvalancheBeaconSearch({ playerPos, onRescueComplete }) {
  const [beaconSearching, setBeaconSearching] = useState(false);
  const [probeMode, setProbeMode] = useState(false);
  const [shoveling, setShoveling] = useState(false);
  const [excavationProgress, setExcavationProgress] = useState(0);
  const [probeHit, setProbeHit] = useState(false);
  const [distanceMeters, setDistanceMeters] = useState(45.0);
  const [oxygenTime, setOxygenTime] = useState(120); // 120s survival clock

  // Keybind listeners: [X] Search mode, [P] Probe Strike, [ENTER] Shovel
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      const key = e.key.toUpperCase();

      if (key === "X") {
        setBeaconSearching((prev) => {
          const next = !prev;
          soundEngine.playCarabinerSnap?.();
          return next;
        });
      } else if (key === "P" && beaconSearching) {
        // Deploy carbon probe strike
        const isClose = distanceMeters < 2.5;
        soundEngine.playProbeStrike(isClose);
        setProbeMode(true);
        if (isClose) {
          setProbeHit(true);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [beaconSearching, distanceMeters]);

  // Audio beacon pulses
  useEffect(() => {
    if (!beaconSearching) return;
    const interval = setInterval(() => {
      soundEngine.updateBeaconAudio(distanceMeters, true);
    }, Math.max(120, distanceMeters * 25));
    return () => clearInterval(interval);
  }, [beaconSearching, distanceMeters]);

  // Oxygen survival countdown
  useEffect(() => {
    if (!beaconSearching || excavationProgress >= 100) return;
    const timer = setInterval(() => {
      setOxygenTime((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [beaconSearching, excavationProgress]);

  // Distance computation
  useFrame(() => {
    if (!playerPos) return;
    const d = playerPos.distanceTo(BURIED_VICTIM_POS);
    setDistanceMeters(d);

    // Rapid Shoveling progress if probe struck target
    if (shoveling && probeHit) {
      setExcavationProgress((p) => {
        const next = p + 1.2;
        if (next >= 100 && onRescueComplete) {
          soundEngine.playCarabinerSnap?.();
          onRescueComplete();
        }
        return Math.min(100, next);
      });
    }
  });

  return (
    <group position={[BURIED_VICTIM_POS.x, BURIED_VICTIM_POS.y, BURIED_VICTIM_POS.z]}>
      {/* Buried Debris Mound */}
      <mesh position={[0, -0.4, 0]}>
        <sphereGeometry args={[2.8, 12, 10]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
      </mesh>

      {/* Carbon Probe Rod Sticking Out If Hit */}
      {probeHit && (
        <mesh position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 2.8, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.2} />
        </mesh>
      )}

      {/* Buried Victim Beacon Pulsing Aura (subtle) */}
      <pointLight color="#38bdf8" intensity={beaconSearching ? 1.0 : 0.1} distance={6} />
    </group>
  );
}

// 2D Beacon Search HUD
export function BeaconSearchHUD({
  isSearching,
  distanceMeters = 45,
  probeHit = false,
  oxygenTime = 120,
  excavation = 0,
  onToggleSearch,
  onProbeStrike,
  onShovel,
}) {
  if (!isSearching) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 80,
        left: 20,
        background: "rgba(10, 15, 29, 0.94)",
        backdropFilter: "blur(14px)",
        border: "2px solid #ef4444",
        borderRadius: 16,
        padding: "16px 22px",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        minWidth: 300,
        boxShadow: "0 10px 35px rgba(239, 68, 68, 0.35)",
        zIndex: 100,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: "#ef4444", letterSpacing: "0.08em" }}>
          🚨 457 kHz AVALANCHE TRANSCEIVER
        </div>
        <span style={{ fontSize: 11, fontWeight: 800, color: oxygenTime > 30 ? "#facc15" : "#ef4444" }}>
          O₂: {oxygenTime}s
        </span>
      </div>

      {/* Main Distance Display */}
      <div style={{ textAlign: "center", margin: "10px 0" }}>
        <div style={{ fontSize: 9, color: "#94a3b8" }}>FLUX-LINE DISTANCE</div>
        <div style={{ fontSize: 32, fontWeight: 900, color: distanceMeters < 2 ? "#10b981" : "#f8fafc" }}>
          {distanceMeters.toFixed(1)} <span style={{ fontSize: 14 }}>METERS</span>
        </div>
      </div>

      {/* Directional Flux Arrows */}
      <div style={{ display: "flex", justifyContent: "center", gap: 12, fontSize: 18, marginBottom: 12 }}>
        <span>↖️</span>
        <span style={{ color: "#ef4444", fontWeight: 900 }}>⬆️</span>
        <span>↗️</span>
      </div>

      {/* Carbon Probe Strike & Shoveling */}
      {distanceMeters < 2.5 && (
        <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 8, marginBottom: 10 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: probeHit ? "#10b981" : "#facc15" }}>
            {probeHit ? "🎯 PROBE STRIKE CONFIRMED!" : "⚡ WITHIN 2M: STRIKE PROBE [P]"}
          </div>

          {probeHit && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 9, color: "#94a3b8", marginBottom: 3 }}>EXCAVATION: {Math.round(excavation)}%</div>
              <div style={{ height: 6, background: "rgba(255,255,255,0.2)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${excavation}%`, background: "#10b981" }} />
              </div>
              <button
                onClick={() => {
                  soundEngine.playSnowShovelScrape();
                  if (onShovel) onShovel();
                }}
                style={{
                  marginTop: 8,
                  width: "100%",
                  padding: "8px",
                  background: "#10b981",
                  border: "none",
                  borderRadius: 6,
                  color: "#ffffff",
                  fontWeight: 900,
                  fontSize: 11,
                  cursor: "pointer",
                }}
              >
                SHOVEL SNOW ⛏️
              </button>
            </div>
          )}
        </div>
      )}

      <button
        onClick={onToggleSearch}
        style={{
          width: "100%",
          padding: "8px",
          background: "rgba(255,255,255,0.08)",
          border: "1px solid rgba(255,255,255,0.15)",
          borderRadius: 8,
          color: "#cbd5e1",
          fontSize: 10,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        SWITCH TO TRANSMIT (SEND) [X]
      </button>
    </div>
  );
}
