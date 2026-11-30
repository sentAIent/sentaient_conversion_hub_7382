import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export const WILDLIFE_TARGETS = [
  { id: "ibex", name: "Alpine Capra Ibex", pos: new THREE.Vector3(110, 160, 380), rarity: "EPIC", points: 2500, behavior: "Crag Lookout" },
  { id: "chamois", name: "Pyrenean Chamois Herd", pos: new THREE.Vector3(-70, 40, 120), rarity: "RARE", points: 1500, behavior: "Bounding Snow" },
  { id: "eagle", name: "Golden Aquila Eagle", pos: new THREE.Vector3(0, 190, 500), rarity: "LEGENDARY", points: 3500, behavior: "Circling Thermal" },
  { id: "leopard", name: "Ghost Snow Leopard", pos: new THREE.Vector3(-130, 145, 620), rarity: "MYTHIC", points: 5000, behavior: "Ridge Stalker" },
];

export function WildlifeSafari({ playerPos, onPhotoCaptured }) {
  const [animals] = useState(WILDLIFE_TARGETS);
  const eagleRef = useRef();

  // Eagle thermal circling flight
  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    if (eagleRef.current) {
      const radius = 35;
      eagleRef.current.position.x = Math.sin(time * 0.4) * radius;
      eagleRef.current.position.z = 500 + Math.cos(time * 0.4) * radius;
      eagleRef.current.position.y = 190 + Math.sin(time * 0.8) * 8;
      eagleRef.current.rotation.y = time * 0.4 + Math.PI / 2;
    }
  });

  return (
    <group>
      {/* 1. Alpine Ibex perched on crag */}
      <group position={[110, 160, 380]}>
        {/* Torso & Legs */}
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[0.9, 0.8, 1.8]} />
          <meshStandardMaterial color="#78350f" roughness={0.8} />
        </mesh>
        {/* Curved Horns */}
        <mesh position={[0, 1.6, 0.7]} rotation={[-0.4, 0, 0]}>
          <torusGeometry args={[0.6, 0.08, 8, 16, Math.PI * 0.8]} />
          <meshStandardMaterial color="#451a03" roughness={0.7} />
        </mesh>
      </group>

      {/* 2. Chamois Herd */}
      <group position={[-70, 40, 120]}>
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[0.7, 0.7, 1.5]} />
          <meshStandardMaterial color="#92400e" roughness={0.8} />
        </mesh>
        <mesh position={[2.5, 0.7, -1.5]}>
          <boxGeometry args={[0.7, 0.7, 1.5]} />
          <meshStandardMaterial color="#92400e" roughness={0.8} />
        </mesh>
      </group>

      {/* 3. Circling Golden Eagle */}
      <group ref={eagleRef} position={[0, 190, 500]}>
        {/* Fuselage & Head */}
        <mesh position={[0, 0, 0]}>
          <coneGeometry args={[0.3, 1.6, 6]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#451a03" />
        </mesh>
        {/* 2.4m Wingspan */}
        <mesh position={[0, 0, -0.2]}>
          <boxGeometry args={[4.2, 0.05, 0.9]} />
          <meshStandardMaterial color="#291203" roughness={0.7} />
        </mesh>
      </group>

      {/* 4. Elusive Snow Leopard */}
      <group position={[-130, 145, 620]}>
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[0.8, 0.6, 2.0]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
        </mesh>
        {/* Long balancing tail */}
        <mesh position={[0, 0.6, -1.6]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.08, 1.6, 8]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      </group>
    </group>
  );
}

// 2D Telephoto Viewfinder HUD & Multi-Platform Photo Studio
export function WildlifePhotoHUD({ playerPos, onPhotoSave }) {
  const [isOpen, setIsOpen] = useState(false);
  const [focalLength, setFocalLength] = useState(200); // 24mm to 400mm
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [selectedPlatform, setSelectedPlatform] = useState("icebreaker");
  const [exportNotice, setExportNotice] = useState("");

  // Keybind [Shift + C] or dock action to toggle camera viewfinder
  useEffect(() => {
    window.toggleWildlifeCamera = () => setIsOpen((prev) => !prev);
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key.toUpperCase() === "C" && e.shiftKey) {
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      delete window.toggleWildlifeCamera;
    };
  }, []);

  const takeSnapshot = () => {
    soundEngine.playSLRCameraClick();

    // Find nearest wildlife target
    let nearest = WILDLIFE_TARGETS[0];
    let minD = Infinity;
    if (playerPos) {
      WILDLIFE_TARGETS.forEach((target) => {
        const d = playerPos.distanceTo(target.pos);
        if (d < minD) {
          minD = d;
          nearest = target;
        }
      });
    }

    const snapshot = {
      id: Date.now(),
      subject: nearest.name,
      rarity: nearest.rarity,
      points: nearest.points,
      focalLength,
      shutter: "1/2000s",
      iso: "ISO 200",
      altitude: playerPos ? Math.round(playerPos.y + 1200) : 2450,
      timestamp: new Date().toLocaleTimeString(),
    };

    setCapturedPhoto(snapshot);
    if (typeof window !== "undefined" && window.addPoints) {
      window.addPoints(nearest.points);
    }
    if (onPhotoSave) onPhotoSave(snapshot);
  };

  const handleShare = (plat) => {
    soundEngine.playPhotoFinishShutter?.();
    if (plat === "icebreaker") {
      setExportNotice("📸 Published photo to your Icebreaker Wildlife Feed! Ranked in Featured Nature Gallery.");
    } else {
      setExportNotice(`🚀 Photo card exported for ${plat.toUpperCase()} with EXIF telemetry stamps!`);
    }
    setTimeout(() => setExportNotice(""), 4000);
  };

  if (!isOpen && !capturedPhoto) return null;

  return (
    <>
      {/* 400mm SLR Viewfinder Overlay */}
      {isOpen && !capturedPhoto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "auto",
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: 24,
            fontFamily: "monospace",
            color: "#f8fafc",
            background: "rgba(0,0,0,0.15)",
          }}
        >
          {/* Top Camera Status */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ background: "rgba(0,0,0,0.7)", padding: "6px 14px", borderRadius: 8, fontSize: 13 }}>
              <span>📷 400MM TELEPHOTO WILDLIFE SAFARI</span>
            </div>
            <div style={{ background: "rgba(0,0,0,0.7)", padding: "6px 14px", borderRadius: 8, display: "flex", gap: 14, fontSize: 12 }}>
              <span>{focalLength}mm</span>
              <span>f/2.8</span>
              <span>1/2000s</span>
              <span>ISO 200</span>
              <span>RAW + JPEG</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: "rgba(0,0,0,0.7)", border: "none", color: "#fff", padding: "6px 12px", borderRadius: 8, cursor: "pointer" }}
            >
              CLOSE [C]
            </button>
          </div>

          {/* Viewfinder Center Crosshairs & Rule-of-Thirds Grid */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: "60vw",
              height: "60vh",
              border: "1px dashed rgba(255,255,255,0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "none",
            }}
          >
            {/* Center Focus Brackets */}
            <div
              style={{
                width: 90,
                height: 90,
                border: "2px solid #ef4444",
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div style={{ width: 8, height: 8, background: "#ef4444", borderRadius: "50%" }} />
            </div>
          </div>

          {/* Bottom Shutter Controls */}
          <div style={{ display: "flex", justifyContent: "center", gap: 20, alignItems: "center" }}>
            {/* Zoom Slider */}
            <div style={{ background: "rgba(0,0,0,0.7)", padding: "10px 18px", borderRadius: 12, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 11 }}>24mm</span>
              <input
                type="range"
                min="24"
                max="400"
                value={focalLength}
                onChange={(e) => setFocalLength(Number(e.target.value))}
                style={{ cursor: "pointer" }}
              />
              <span style={{ fontSize: 11 }}>400mm</span>
            </div>

            {/* Shutter Button */}
            <button
              onClick={takeSnapshot}
              style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                background: "#ffffff",
                border: "4px solid #ef4444",
                boxShadow: "0 0 20px rgba(239, 68, 68, 0.6)",
                cursor: "pointer",
                fontWeight: 900,
                fontSize: 10,
                color: "#0f172a",
              }}
            >
              SNAP
            </button>
          </div>
        </div>
      )}

      {/* Captured Photo Review & Multi-Platform Share Modal */}
      {capturedPhoto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(3, 7, 18, 0.88)",
            backdropFilter: "blur(16px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            fontFamily: "system-ui, -apple-system, sans-serif",
          }}
        >
          <div
            style={{
              background: "#0f172a",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: 16,
              width: "90%",
              maxWidth: 640,
              padding: 24,
              color: "#f8fafc",
              boxShadow: "0 25px 60px rgba(0,0,0,0.8)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#38bdf8" }}>
                  📸 WILDLIFE SAFARI PHOTO CAPTURED
                </h3>
                <div style={{ fontSize: 11, color: "#94a3b8" }}>
                  Subject: <strong style={{ color: "#facc15" }}>{capturedPhoto.subject}</strong> ({capturedPhoto.rarity}) • +{capturedPhoto.points} PTS
                </div>
              </div>
              <button
                onClick={() => setCapturedPhoto(null)}
                style={{ background: "transparent", border: "none", color: "#94a3b8", fontSize: 20, cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            {/* Photo Card Preview */}
            <div
              style={{
                width: "100%",
                height: 240,
                background: "linear-gradient(135deg, #1e293b, #0f172a)",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.1)",
                position: "relative",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                padding: 16,
                marginBottom: 16,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 11, background: "#0284c7", padding: "3px 8px", borderRadius: 4, fontWeight: 800 }}>
                  🧊 ICEBREAKER SAFARI GALLERY
                </span>
                <span style={{ fontSize: 11, color: "#38bdf8" }}>{capturedPhoto.timestamp}</span>
              </div>

              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 900, color: "#ffffff" }}>
                  {capturedPhoto.subject}
                </div>
                <div style={{ fontSize: 12, color: "#facc15", marginTop: 4 }}>
                  ALT: {capturedPhoto.altitude}m • {capturedPhoto.focalLength}mm • {capturedPhoto.shutter}
                </div>
              </div>

              <div style={{ fontSize: 10, color: "#94a3b8", display: "flex", justifyContent: "space-between" }}>
                <span>Photographed by @travisrice</span>
                <span>#Icebreaker #WildlifeSafari #SnowboardersParadise</span>
              </div>
            </div>

            {/* Social Share Buttons */}
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              {[
                { id: "icebreaker", name: "🧊 Icebreaker (Direct)" },
                { id: "instagram", name: "📸 Instagram" },
                { id: "x", name: "🐦 X/Twitter" },
                { id: "tiktok", name: "🎵 TikTok" },
              ].map((plat) => (
                <button
                  key={plat.id}
                  onClick={() => {
                    setSelectedPlatform(plat.id);
                    handleShare(plat.id);
                  }}
                  style={{
                    flex: 1,
                    padding: "10px",
                    background: selectedPlatform === plat.id ? "#0284c7" : "rgba(255,255,255,0.06)",
                    border: `1px solid ${selectedPlatform === plat.id ? "#38bdf8" : "rgba(255,255,255,0.1)"}`,
                    borderRadius: 8,
                    color: "#ffffff",
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  {plat.name}
                </button>
              ))}
            </div>

            {exportNotice && (
              <div style={{ padding: "8px 12px", background: "rgba(16, 185, 129, 0.2)", border: "1px solid #10b981", borderRadius: 8, color: "#6ee7b7", fontSize: 11, textAlign: "center" }}>
                {exportNotice}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
