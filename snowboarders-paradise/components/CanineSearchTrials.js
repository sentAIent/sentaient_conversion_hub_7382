import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

// Buried Relic Sites
export const RELIC_SITES = [
  { id: "watch", name: "1954 Vintage Swiss Chronometer", pos: new THREE.Vector3(80, 52, 340), points: 1500, found: false },
  { id: "axe", name: "Hand-Forged Titanium Ice-Axe", pos: new THREE.Vector3(-60, 95, 520), points: 2500, found: false },
  { id: "badge", name: "1980 Innsbruck Ski Patrol Brass Badge", pos: new THREE.Vector3(20, 25, 110), points: 1200, found: false },
  { id: "snurfer", name: "1974 Snurfer Gold Lanyard Buckle", pos: new THREE.Vector3(-95, 120, 610), points: 3000, found: false },
];

export function CanineSearchTrials({ playerPos, onRelicExcavated }) {
  const [relics, setRelics] = useState(RELIC_SITES);
  const [dogCommand, setDogCommand] = useState("HEEL"); // "SEARCH", "HEEL", "EXCAVATE"
  const [activeRelicNear, setActiveRelicNear] = useState(null);
  const [excavatingProgress, setExcavatingProgress] = useState(0);

  // Export trial state and command cycle
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.cycleCanineSearchCommand = () => {
        soundEngine.playDogWhistle?.();
        setDogCommand((prev) => (prev === "HEEL" ? "SEARCH" : prev === "SEARCH" ? "EXCAVATE" : "HEEL"));
      };
    }
  }, []);

  // Distance tracking
  useFrame(() => {
    const p = playerPos || (typeof window !== "undefined" && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null);
    if (!p) return;
    let closest = null;
    let minD = Infinity;

    relics.forEach((r) => {
      if (r.found) return;
      const d = p.distanceTo(r.pos);
      if (d < minD) {
        minD = d;
        if (d < 15) closest = r;
      }
    });

    setActiveRelicNear(closest);

    if (typeof window !== "undefined") {
      window.canineSearchState = {
        nearbyRelic: closest,
        progress: excavatingProgress,
        command: dogCommand,
      };
    }

    // Excavation progress when in EXCAVATE mode
    if (closest && dogCommand === "EXCAVATE") {
      setExcavatingProgress((p) => {
        const next = p + 0.8;
        if (next >= 100) {
          // Relic recovered!
          setRelics((list) =>
            list.map((item) => (item.id === closest.id ? { ...item, found: true } : item))
          );
          soundEngine.playCarabinerSnap?.();
          if (onRelicExcavated) onRelicExcavated(closest);
          return 0;
        }
        return next;
      });
    } else if (!closest) {
      setExcavatingProgress(0);
    }
  });

  return (
    <group>
      {/* Scent Particle Cones radiating from unexcavated relics */}
      {relics.map((r) => {
        if (r.found) return null;
        return (
          <group key={r.id} position={[r.pos.x, r.pos.y, r.pos.z]}>
            {/* Buried Scent Beacon Marker */}
            <mesh position={[0, 0.4, 0]}>
              <sphereGeometry args={[0.3, 12, 12]} />
              <meshStandardMaterial
                color="#eab308"
                emissive="#eab308"
                emissiveIntensity={0.8}
                transparent
                opacity={0.7}
              />
            </mesh>
            <pointLight position={[0, 1, 0]} color="#eab308" intensity={1.5} distance={8} />
          </group>
        );
      })}
    </group>
  );
}

// 2D Canine Trials HUD Overlay
export function CanineTrialsHUD({
  dogBreed = "Saint Bernard",
  command = "HEEL",
  nearbyRelic = null,
  excavateProgress = 0,
  foundRelics = [],
  onWhistle,
}) {
  if (!nearbyRelic && command === "HEEL" && foundRelics.length === 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 24,
        right: 24,
        background: "rgba(15, 23, 42, 0.9)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(234, 179, 8, 0.4)",
        borderRadius: 14,
        padding: "14px 18px",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        minWidth: 260,
        boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
        zIndex: 100,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: "#eab308", letterSpacing: "0.08em" }}>
          🐕 CANINE SEARCH & EXCAVATION
        </div>
        <span style={{ fontSize: 9, background: "#334155", padding: "2px 6px", borderRadius: 4 }}>
          {dogBreed}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: "#94a3b8" }}>WHISTLE STATUS:</span>
        <button
          onClick={() => {
            soundEngine.playDogWhistle?.();
            if (onWhistle) onWhistle();
          }}
          style={{
            background: "#eab308",
            border: "none",
            borderRadius: 6,
            color: "#0f172a",
            fontWeight: 800,
            fontSize: 10,
            padding: "4px 8px",
            cursor: "pointer",
          }}
        >
          WHISTLE [Z] ({command})
        </button>
      </div>

      {nearbyRelic ? (
        <div style={{ background: "rgba(234, 179, 8, 0.15)", border: "1px solid #eab308", borderRadius: 8, padding: 8, marginBottom: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#fef08a" }}>
            ✨ SCENT DETECTED: {nearbyRelic.name}
          </div>
          <div style={{ fontSize: 10, color: "#ca8a04", marginTop: 2 }}>
            Reward: +{nearbyRelic.points} pts
          </div>
          {command === "EXCAVATE" && (
            <div style={{ marginTop: 6 }}>
              <div style={{ height: 6, background: "rgba(255,255,255,0.2)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${excavateProgress}%`, background: "#eab308" }} />
              </div>
              <div style={{ fontSize: 9, color: "#fef08a", marginTop: 3, textAlign: "right" }}>
                Excavating snow: {Math.round(excavateProgress)}%
              </div>
            </div>
          )}
        </div>
      ) : (
        <div style={{ fontSize: 10, color: "#64748b", marginBottom: 8 }}>
          No scent in immediate range. Press [Z] to order dog to cast for scent.
        </div>
      )}

      {foundRelics.length > 0 && (
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 8, fontSize: 10, color: "#94a3b8" }}>
          EXCAVATED RELICS ({foundRelics.length}):
          <div style={{ color: "#38bdf8", fontWeight: 700, marginTop: 2 }}>
            {foundRelics.map((r) => r.name).join(", ")}
          </div>
        </div>
      )}
    </div>
  );
}
