import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

// Crevasse Chasm Center Coordinates
export const CREVASSE_POS = new THREE.Vector3(-50, 48, 720);

export function GlacialCrevasse({ playerPos, onClimbStateChange, onCrevasseEscape }) {
  const [inChasm, setInChasm] = useState(false);
  const [bridgeCollapsed, setBridgeCollapsed] = useState(false);
  const bridgeRef = useRef();
  const [climbDepth, setClimbDepth] = useState(16); // 16m deep
  const [stamina, setStamina] = useState(100);
  const [lastAxe, setLastAxe] = useState("none"); // "left" or "right"

  // Detect if player is in crevasse bounds
  useFrame(() => {
    const p = playerPos || (typeof window !== "undefined" ? window.playerWorldPos : null);
    if (!p) return;
    const dx = Math.abs(p.x - CREVASSE_POS.x);
    const dz = Math.abs(p.z - CREVASSE_POS.z);

    // Chasm footprint: 14m wide X, 40m long Z
    const inside = dx < 8 && dz < 20;

    if (inside !== inChasm) {
      setInChasm(inside);
      if (inside) {
        soundEngine.playIceCrevasseCreak?.();
        if (!bridgeCollapsed) setBridgeCollapsed(true);
        if (typeof window !== "undefined") {
          window.inGlacialCrevasse = true;
        }
        if (onClimbStateChange) onClimbStateChange(true);
      } else {
        if (typeof window !== "undefined") {
          window.inGlacialCrevasse = false;
        }
        if (onClimbStateChange) onClimbStateChange(false);
      }
    }

    if (typeof window !== "undefined") {
      window.crevasseState = { inChasm: inside, depth: climbDepth, stamina };
    }
  });

  // Alternating Ice-Axe Climbing listener [J] / [K]
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!inChasm) return;
      const key = e.key.toUpperCase();

      if (key === "J" && lastAxe !== "left") {
        // Strike Left Axe
        soundEngine.playIceAxeStrike?.();
        setLastAxe("left");
        setClimbDepth((prev) => {
          const next = Math.max(0, prev - 1.2);
          if (next === 0 && onCrevasseEscape) {
            onCrevasseEscape();
          }
          return next;
        });
        setStamina((prev) => Math.max(5, prev - 4));
      } else if (key === "K" && lastAxe !== "right") {
        // Strike Right Axe
        soundEngine.playIceAxeStrike?.();
        setLastAxe("right");
        setClimbDepth((prev) => {
          const next = Math.max(0, prev - 1.2);
          if (next === 0 && onCrevasseEscape) {
            onCrevasseEscape();
          }
          return next;
        });
        setStamina((prev) => Math.max(5, prev - 4));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [inChasm, lastAxe, onCrevasseEscape]);

  // Slowly regenerate stamina when resting between strikes
  useEffect(() => {
    if (!inChasm) return;
    const interval = setInterval(() => {
      setStamina((prev) => Math.min(100, prev + 2));
    }, 400);
    return () => clearInterval(interval);
  }, [inChasm]);

  return (
    <group position={[CREVASSE_POS.x, CREVASSE_POS.y, CREVASSE_POS.z]}>
      {/* Deep Blue Ice Chasm Void */}
      {/* Left Glacier Wall */}
      <mesh position={[-6, -8, 0]}>
        <boxGeometry args={[4, 20, 44]} />
        <meshStandardMaterial
          color="#0369a1"
          roughness={0.2}
          metalness={0.3}
          emissive="#0284c7"
          emissiveIntensity={0.15}
        />
      </mesh>

      {/* Right Glacier Wall */}
      <mesh position={[6, -8, 0]}>
        <boxGeometry args={[4, 20, 44]} />
        <meshStandardMaterial
          color="#0284c7"
          roughness={0.2}
          metalness={0.3}
          emissive="#0369a1"
          emissiveIntensity={0.15}
        />
      </mesh>

      {/* Chasm Abyss Floor */}
      <mesh position={[0, -18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 44]} />
        <meshBasicMaterial color="#021c38" />
      </mesh>

      {/* Collapsing Snow Bridge */}
      {!bridgeCollapsed ? (
        <mesh ref={bridgeRef} position={[0, 0.2, 0]}>
          <boxGeometry args={[8.5, 0.4, 6]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.9} />
        </mesh>
      ) : (
        <group position={[0, -14, 0]}>
          {/* Shattered ice/snow chunks at bottom */}
          <mesh position={[-1.5, 0, -1]}>
            <dodecahedronGeometry args={[1.5, 0]} />
            <meshStandardMaterial color="#93c5fd" roughness={0.5} />
          </mesh>
          <mesh position={[2, 0, 1.2]}>
            <dodecahedronGeometry args={[1.8, 0]} />
            <meshStandardMaterial color="#60a5fa" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* Deep Interior Blue Crystalline Light */}
      <pointLight position={[0, -10, 0]} color="#38bdf8" intensity={2.5} distance={25} />
    </group>
  );
}

// 2D Crevasse Climbing HUD
export function CrevasseClimbHUD({ inChasm, depth = 16, stamina = 100, lastAxe = "none" }) {
  if (!inChasm) return null;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 80,
        left: "50%",
        transform: "translateX(-50%)",
        background: "rgba(3, 15, 38, 0.92)",
        backdropFilter: "blur(14px)",
        border: "1px solid #38bdf8",
        borderRadius: 16,
        padding: "16px 28px",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        textAlign: "center",
        boxShadow: "0 12px 35px rgba(2, 132, 199, 0.4)",
        zIndex: 100,
        minWidth: 320,
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 800, color: "#38bdf8", letterSpacing: "0.1em" }}>
        ⚠️ GLACIAL CREVASSE CHASM ESCAPE
      </div>
      <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4, color: "#ffffff" }}>
        DEPTH REMAINING: {depth.toFixed(1)}m
      </div>

      {/* Stamina Meter */}
      <div style={{ marginTop: 10, marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#94a3b8", marginBottom: 3 }}>
          <span>CLIMBER STAMINA</span>
          <span>{Math.round(stamina)}%</span>
        </div>
        <div style={{ height: 8, background: "rgba(255,255,255,0.1)", borderRadius: 4, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${stamina}%`,
              background: stamina > 30 ? "#10b981" : "#ef4444",
              transition: "width 0.2s ease",
            }}
          />
        </div>
      </div>

      {/* Alternating Ice Axe Prompts */}
      <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 8 }}>
        <div
          style={{
            padding: "8px 16px",
            background: lastAxe === "left" ? "rgba(56, 189, 248, 0.3)" : "rgba(255,255,255,0.06)",
            border: `1px solid ${lastAxe === "left" ? "#38bdf8" : "rgba(255,255,255,0.15)"}`,
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 800,
            color: lastAxe === "left" ? "#38bdf8" : "#f8fafc",
          }}
        >
          ⛏️ LEFT AXE [J]
        </div>
        <div
          style={{
            padding: "8px 16px",
            background: lastAxe === "right" ? "rgba(56, 189, 248, 0.3)" : "rgba(255,255,255,0.06)",
            border: `1px solid ${lastAxe === "right" ? "#38bdf8" : "rgba(255,255,255,0.15)"}`,
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 800,
            color: lastAxe === "right" ? "#38bdf8" : "#f8fafc",
          }}
        >
          ⛏️ RIGHT AXE [K]
        </div>
      </div>
      <div style={{ fontSize: 10, color: "#64748b", marginTop: 8 }}>
        Alternate strikes to climb out of the abyss.
      </div>
    </div>
  );
}
