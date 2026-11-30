import React, { useState, useEffect } from "react";
import { soundEngine } from "./SoundEngine";

export const DECADE_ERAS = [
  {
    id: "1970s",
    name: "1970s: The Snurfer",
    board: "Solid Wood Plank + Yellow Rope Lanyard",
    apparel: "Wool Flannel & Denim",
    filter: "sepia(0.65) contrast(1.15) saturate(0.85) brightness(0.95)",
    physics: { speedMult: 0.82, turnRate: 0.75, float: 1.3 },
    description: "No bindings! Hold the nose rope lanyard and surf down pure untracked powder.",
  },
  {
    id: "1980s",
    name: "1980s: Neon Freestyle",
    board: "Sims/Burton Swallowtail + High-Backs",
    apparel: "Fluorescent Magenta & Cyan One-Piece Suit",
    filter: "contrast(1.3) saturate(1.7) hue-rotate(15deg)",
    physics: { speedMult: 1.0, turnRate: 1.15, float: 1.0 },
    description: "The dawn of halfpipes, grab tricks, and eye-searing fluorescent outerwear.",
  },
  {
    id: "1990s",
    name: "1990s: Baggy Street Park",
    board: "Symmetrical Twin-Tip Camber",
    apparel: "XXL Baggy Cargo Snowpants & Hoodie",
    filter: "contrast(1.1) saturate(0.9) brightness(0.9)",
    physics: { speedMult: 1.05, turnRate: 1.25, float: 0.95 },
    description: "Raw street rails, 50-50 grinds, baggy stance, and hip-hop/grunge culture.",
  },
  {
    id: "2020s",
    name: "2020s: Carbon Big-Mountain",
    board: "Ultralight Carbon Fiber 3D-Contoured Splitboard",
    apparel: "3-Layer GORE-TEX Pro Avalanche Tech Shell",
    filter: "none",
    physics: { speedMult: 1.2, turnRate: 1.35, float: 1.2 },
    description: "Aerodynamic carbon-composite precision, backcountry split-boarding, 100+ km/h.",
  },
];

export function DecadesTimeWarp({ onEraChange }) {
  const [currentEraIndex, setCurrentEraIndex] = useState(3); // Default 2020s
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const selectEra = (index) => {
    const era = DECADE_ERAS[index];
    setCurrentEraIndex(index);
    soundEngine.playDecadeTheme?.(era.id);
    if (typeof window !== "undefined") {
      window.currentSnowboardEra = era;
      // Apply CSS visual filter to Canvas wrapper for vintage era aesthetic
      const canvas = document.querySelector("canvas");
      if (canvas) {
        canvas.style.filter = era.filter;
      }
    }
    if (onEraChange) onEraChange(era);
  };

  // Keyboard shortcut [N] to cycle era or toggle menu
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key.toUpperCase() === "N") {
        setCurrentEraIndex((prev) => {
          const next = (prev + 1) % DECADE_ERAS.length;
          selectEra(next);
          return next;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return null; // Logic & global state carrier
}

// 2D HUD Era Selector Component
export function DecadesTimeWarpHUD({ currentEra, onSelectEra }) {
  const [isOpen, setIsOpen] = useState(false);
  const activeEra = currentEra || DECADE_ERAS[3];

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 70,
        right: 20,
        fontFamily: "system-ui, -apple-system, sans-serif",
        zIndex: 100,
      }}
    >
      {/* Era Pill Toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          background: "rgba(15, 23, 42, 0.88)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(168, 85, 247, 0.45)",
          borderRadius: 24,
          padding: "8px 16px",
          color: "#f8fafc",
          display: "flex",
          alignItems: "center",
          gap: 10,
          cursor: "pointer",
          boxShadow: "0 4px 18px rgba(168, 85, 247, 0.3)",
        }}
      >
        <span style={{ fontSize: 16 }}>⏳</span>
        <span style={{ fontSize: 12, fontWeight: 800, color: "#c084fc" }}>
          {activeEra.id} ERA
        </span>
        <span style={{ fontSize: 10, color: "#94a3b8" }}>[N]</span>
      </button>

      {/* Expanded Era Selector Modal */}
      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: 48,
            right: 0,
            width: 320,
            background: "rgba(15, 23, 42, 0.95)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(168, 85, 247, 0.4)",
            borderRadius: 14,
            padding: 16,
            color: "#f8fafc",
            boxShadow: "0 14px 40px rgba(0,0,0,0.7)",
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 900, color: "#c084fc", marginBottom: 10, letterSpacing: "0.05em" }}>
            DECADES TIME WARP (1970 - 2020)
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {DECADE_ERAS.map((era, idx) => {
              const isSelected = era.id === activeEra.id;
              return (
                <div
                  key={era.id}
                  onClick={() => {
                    if (onSelectEra) onSelectEra(idx);
                    setIsOpen(false);
                  }}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    background: isSelected ? "rgba(168, 85, 247, 0.25)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${isSelected ? "#c084fc" : "rgba(255,255,255,0.08)"}`,
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 800, fontSize: 12, color: isSelected ? "#f3e8ff" : "#e2e8f0" }}>
                      {era.name}
                    </span>
                    {isSelected && <span style={{ fontSize: 11, color: "#c084fc", fontWeight: 800 }}>ACTIVE</span>}
                  </div>
                  <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 3 }}>
                    🛹 {era.board}
                  </div>
                  <div style={{ fontSize: 9, color: "#64748b", marginTop: 2 }}>
                    {era.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
