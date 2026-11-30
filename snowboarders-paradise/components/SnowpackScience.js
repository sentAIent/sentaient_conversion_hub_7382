import React, { useState, useEffect } from "react";
import { soundEngine } from "./SoundEngine";

export const SNOW_CRYSTAL_TYPES = [
  {
    id: "stellar",
    name: "Stellar Dendrite (Cold-Smoke Powder)",
    temp: "-18°C",
    aspect: "North Shaded Couloir",
    stability: "STABLE (GOOD BONDING)",
    snowType: "Champagne Powder",
    frictionMod: 0.8,
    symbol: "❄️",
  },
  {
    id: "graupel",
    name: "Graupel (Styrofoam Pellet Snow)",
    temp: "-6°C",
    aspect: "Windward Bowl",
    stability: "MODERATE (BALL-BEARING LAYER)",
    snowType: "Dense Powder",
    frictionMod: 0.95,
    symbol: "⚪",
  },
  {
    id: "hoar",
    name: "Surface Hoar (Feathery Frost Needles)",
    temp: "-12°C",
    aspect: "Cold Valley Floor",
    stability: "CRITICAL WEAK LAYER",
    snowType: "Persistent Slab Hazard",
    frictionMod: 1.1,
    symbol: "💠",
  },
  {
    id: "corn",
    name: "Rounded Poly-Crystalline Corn",
    temp: "+2°C",
    aspect: "South Sunlit Apron",
    stability: "HIGH CONSOLIDATION",
    snowType: "Hero Spring Corn",
    frictionMod: 0.88,
    symbol: "💎",
  },
];

export function SnowpackScience({ playerPos }) {
  const [activeSnowpack, setActiveSnowpack] = useState(SNOW_CRYSTAL_TYPES[0]);

  // Determine current micro-climate from rider position
  useEffect(() => {
    if (!playerPos) return;
    const isNorth = playerPos.z > 200;
    const isHigh = playerPos.y > 100;
    const isSunny = playerPos.x > 50;

    let snow = SNOW_CRYSTAL_TYPES[0]; // default stellar
    if (isNorth && isHigh) snow = SNOW_CRYSTAL_TYPES[0]; // Champagne
    else if (!isNorth && isSunny) snow = SNOW_CRYSTAL_TYPES[3]; // Corn
    else if (playerPos.z < 0) snow = SNOW_CRYSTAL_TYPES[1]; // Graupel
    else snow = SNOW_CRYSTAL_TYPES[2]; // Hoar

    setActiveSnowpack(snow);
    if (typeof window !== "undefined") {
      window.currentSnowpack = snow;
    }
  }, [playerPos]);

  return null;
}

// 2D 10x Optical Crystal Loupe Field HUD Overlay
export function SnowCrystalLoupeHUD({ currentSnowpack }) {
  const [isOpen, setIsOpen] = useState(false);
  const snow = currentSnowpack || (typeof window !== "undefined" && window.currentSnowpack) || SNOW_CRYSTAL_TYPES[0];

  // Keybind [Shift + L] or dock action to toggle 10x field loupe magnifier
  useEffect(() => {
    window.toggleSnowLoupe = () => setIsOpen((prev) => !prev);
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key.toUpperCase() === "L" && e.shiftKey) {
        setIsOpen((prev) => {
          const next = !prev;
          soundEngine.playCarabinerSnap?.();
          return next;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      delete window.toggleSnowLoupe;
    };
  }, []);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(3, 7, 18, 0.82)",
        backdropFilter: "blur(14px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          width: 360,
          background: "#0f172a",
          border: "2px solid #38bdf8",
          borderRadius: 24,
          padding: 24,
          color: "#f8fafc",
          boxShadow: "0 25px 60px rgba(0,0,0,0.8), 0 0 30px rgba(56, 189, 248, 0.3)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 20 }}>🔬</span>
            <span style={{ fontWeight: 900, fontSize: 13, color: "#38bdf8" }}>
              10X FIELD CRYSTAL LOUPE
            </span>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            style={{ background: "transparent", border: "none", color: "#94a3b8", fontSize: 18, cursor: "pointer" }}
          >
            ✕ [L]
          </button>
        </div>

        {/* Circular Magnifier View of Snow Crystal */}
        <div
          style={{
            width: 180,
            height: 180,
            borderRadius: "50%",
            margin: "0 auto 16px",
            background: "radial-gradient(circle, #1e293b 40%, #020617 100%)",
            border: "4px solid #38bdf8",
            boxShadow: "inset 0 0 20px rgba(56, 189, 248, 0.4)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div style={{ fontSize: 56, textShadow: "0 0 20px #38bdf8" }}>{snow.symbol}</div>
          <div style={{ fontSize: 11, fontWeight: 900, color: "#38bdf8", marginTop: 4 }}>
            10X MAGNIFICATION
          </div>
        </div>

        {/* Metamorphism Details */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 11, marginBottom: 14 }}>
          <div>
            <strong style={{ color: "#94a3b8" }}>CRYSTAL HABIT:</strong> {snow.name}
          </div>
          <div>
            <strong style={{ color: "#94a3b8" }}>MICRO-CLIMATE:</strong> {snow.aspect} ({snow.temp})
          </div>
          <div>
            <strong style={{ color: "#94a3b8" }}>SNOWPACK BONDING:</strong>{" "}
            <span style={{ color: snow.stability.includes("CRITICAL") ? "#ef4444" : "#10b981", fontWeight: 800 }}>
              {snow.stability}
            </span>
          </div>
          <div>
            <strong style={{ color: "#94a3b8" }}>RIDE FEEL:</strong> {snow.snowType}
          </div>
        </div>

        <button
          onClick={() => setIsOpen(false)}
          style={{
            width: "100%",
            padding: 10,
            background: "#0284c7",
            border: "none",
            borderRadius: 8,
            color: "#fff",
            fontWeight: 800,
            fontSize: 11,
            cursor: "pointer",
          }}
        >
          RETURN TO MOUNTAIN
        </button>
      </div>
    </div>
  );
}
