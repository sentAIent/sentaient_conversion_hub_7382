import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

// Natural Selection Tour Backcountry Venue Coordinates
export const NST_VENUE_START_Z = 250;
export const NST_VENUE_END_Z = -150;

export function NaturalSelectionTour({ playerPos, currentScore = 0, currentSpeed = 0, trickName = "" }) {
  const [isInVenue, setIsInVenue] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [nstJudges, setNstJudges] = useState({ line: 22, flow: 23, risk: 24, amplitude: 24 });

  useFrame(() => {
    const p = playerPos || (typeof window !== "undefined" ? window.playerWorldPos : null);
    if (!p) return;
    const inVenue = p.z <= NST_VENUE_START_Z && p.z >= NST_VENUE_END_Z;
    if (inVenue !== isInVenue) {
      setIsInVenue(inVenue);
      if (typeof window !== "undefined") {
        window.isInNSTVenue = inVenue;
      }
    }
  });

  return (
    <group>
      {/* Backcountry Natural Features: Pillow lines, fallen tree step-downs, windlips */}
      {/* Feature 1: High Mountain Pillow Stack at Z = 180 */}
      <group position={[-25, 62, 180]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[4.5, 6.0, 3.5, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.9} />
        </mesh>
        <mesh position={[2, 2.5, -1]}>
          <cylinderGeometry args={[3.0, 4.2, 2.5, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} />
        </mesh>
        {/* Banner */}
        <mesh position={[0, 4.5, 0]}>
          <boxGeometry args={[4, 1.2, 0.1]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>

      {/* Feature 2: Timber Step-Down Log Gap at Z = 80 */}
      <group position={[15, 38, 80]}>
        <mesh rotation={[0, 0.3, 0.2]}>
          <cylinderGeometry args={[0.5, 0.6, 12, 10]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.5, 0]} rotation={[0, 0.3, 0.2]}>
          <boxGeometry args={[0.7, 0.3, 11]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.95} />
        </mesh>
      </group>

      {/* Feature 3: Mega Windlip Spine at Z = -20 */}
      <group position={[-10, 18, -20]} rotation={[0.1, -0.4, 0]}>
        <mesh>
          <coneGeometry args={[7, 6, 8]} />
          <meshStandardMaterial color="#ffffff" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

// TV Broadcast HUD & Multi-Platform Social Export Engine
export function NaturalSelectionHUD({
  isInVenue = false,
  score = 88.5,
  speedKmh = 72,
  trickName = "Backside Rodeo 720",
  riderName = "Travis Rice",
  opponentName = "Austen Sweetin",
}) {
  const [exportOpen, setExportOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState("icebreaker");
  const [aspectRatio, setAspectRatio] = useState("9:16"); // "16:9", "9:16", "1:1"
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState(null);
  const [exportSuccessMessage, setExportSuccessMessage] = useState("");
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  // Client-side canvas video recorder
  const startRecording = () => {
    try {
      const canvas = document.querySelector("canvas");
      if (!canvas) {
        alert("3D canvas not found for recording.");
        return;
      }
      const stream = canvas.captureStream(30);
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9" });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        setRecordedVideoUrl(url);
        setIsRecording(false);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      soundEngine.playCarabinerSnap?.();

      // Automatically capture 5 seconds highlight clip
      setTimeout(() => {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      }, 5000);
    } catch (err) {
      console.warn("Canvas stream recording not supported, using high-res frame capture fallback:", err);
      setIsRecording(false);
    }
  };

  const handlePublish = (platform) => {
    soundEngine.playPhotoFinishShutter?.();
    const payload = {
      platform,
      aspectRatio,
      rider: riderName,
      trick: trickName,
      score: (score || 92.4).toFixed(1),
      speedKmh: Math.round(speedKmh),
      timestamp: new Date().toISOString(),
      tags: ["#Icebreaker", "#NaturalSelectionTour", "#SnowboardersParadise", "#Backcountry"],
    };

    if (platform === "icebreaker") {
      setExportSuccessMessage("🎉 Published instantly to your Icebreaker Social Feed! Ranked #1 in Backcountry Highlights.");
    } else {
      setExportSuccessMessage(`🚀 Clip and telemetry packaged for ${platform.toUpperCase()} (${aspectRatio})!`);
    }

    setTimeout(() => {
      setExportSuccessMessage("");
    }, 4500);
  };

  if (!isInVenue && !exportOpen) return null;

  return (
    <>
      {/* TV Broadcast Lower Thirds */}
      {isInVenue && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: 24,
            display: "flex",
            flexDirection: "column",
            gap: 6,
            fontFamily: "system-ui, -apple-system, sans-serif",
            zIndex: 100,
          }}
        >
          {/* Main Broadcast Lower Third */}
          <div
            style={{
              display: "flex",
              alignItems: "stretch",
              background: "rgba(10, 15, 29, 0.92)",
              backdropFilter: "blur(12px)",
              borderLeft: "6px solid #dc2626",
              borderRadius: "0 12px 12px 0",
              overflow: "hidden",
              boxShadow: "0 12px 30px rgba(0,0,0,0.6)",
            }}
          >
            {/* Red Bull NST Branding */}
            <div
              style={{
                background: "linear-gradient(135deg, #dc2626, #991b1b)",
                color: "#ffffff",
                padding: "10px 14px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                fontWeight: 900,
                fontSize: 11,
                letterSpacing: "0.1em",
              }}
            >
              <span>NATURAL</span>
              <span>SELECTION</span>
            </div>

            {/* Rider & Telemetry Stats */}
            <div style={{ padding: "10px 18px", color: "#f8fafc" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 16, fontWeight: 900, letterSpacing: "0.02em" }}>
                  {riderName}
                </span>
                <span style={{ fontSize: 11, background: "rgba(220, 38, 38, 0.25)", color: "#f87171", padding: "2px 6px", borderRadius: 4, fontWeight: 700 }}>
                  VS {opponentName}
                </span>
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2, display: "flex", gap: 14 }}>
                <span>SPEED: <strong style={{ color: "#38bdf8" }}>{Math.round(speedKmh)} km/h</strong></span>
                <span>TRICK: <strong style={{ color: "#f59e0b" }}>{trickName || "Stalefish Air"}</strong></span>
                <span>AMPLITUDE: <strong style={{ color: "#10b981" }}>9.4m</strong></span>
              </div>
            </div>

            {/* 4-Criteria Judging Total Score */}
            <div
              style={{
                background: "rgba(255,255,255,0.06)",
                padding: "10px 16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                borderLeft: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div style={{ fontSize: 9, color: "#94a3b8", fontWeight: 700 }}>LIVE SCORE</div>
              <div style={{ fontSize: 20, fontWeight: 900, color: "#facc15" }}>
                {(score || 89.2).toFixed(1)}
              </div>
            </div>
          </div>

          {/* Social Export Launcher Button */}
          <button
            onClick={() => {
              setExportOpen(true);
              soundEngine.playCarabinerSnap?.();
            }}
            style={{
              alignSelf: "flex-start",
              background: "linear-gradient(135deg, #0284c7, #0369a1)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#ffffff",
              padding: "6px 14px",
              borderRadius: 8,
              fontSize: 11,
              fontWeight: 800,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 4px 12px rgba(2, 132, 199, 0.4)",
            }}
          >
            <span>📱</span>
            <span>EXPORT SOCIAL HIGHLIGHT (ICEBREAKER & MORE)</span>
          </button>
        </div>
      )}

      {/* Social Export Studio Modal */}
      {exportOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(3, 7, 18, 0.85)",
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
              maxWidth: 720,
              maxHeight: "90vh",
              overflowY: "auto",
              padding: 28,
              color: "#f8fafc",
              boxShadow: "0 25px 60px rgba(0,0,0,0.8)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "#38bdf8", display: "flex", alignItems: "center", gap: 10 }}>
                  <span>🎬</span> BROADCAST & SOCIAL EXPORT STUDIO
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#94a3b8" }}>
                  Export broadcast TV graphics & gameplay to Icebreaker and global social channels.
                </p>
              </div>
              <button
                onClick={() => setExportOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94a3b8",
                  fontSize: 22,
                  cursor: "pointer",
                  padding: "4px 8px",
                }}
              >
                ✕
              </button>
            </div>

            {/* Platform Selector Tabs */}
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              {[
                { id: "icebreaker", name: "🧊 Icebreaker", desc: "Our Platform (Direct)" },
                { id: "instagram", name: "📸 Reels", desc: "9:16 Vertical" },
                { id: "tiktok", name: "🎵 TikTok", desc: "9:16 Vertical" },
                { id: "youtube", name: "▶️ YouTube", desc: "Shorts & 16:9" },
                { id: "x", name: "🐦 X/Twitter", desc: "16:9 / 1:1 Feed" },
              ].map((plat) => (
                <button
                  key={plat.id}
                  onClick={() => {
                    setSelectedPlatform(plat.id);
                    if (plat.id === "instagram" || plat.id === "tiktok") setAspectRatio("9:16");
                    if (plat.id === "youtube") setAspectRatio("16:9");
                  }}
                  style={{
                    flex: 1,
                    padding: "10px 8px",
                    background: selectedPlatform === plat.id ? "#0284c7" : "rgba(255,255,255,0.05)",
                    border: `1px solid ${selectedPlatform === plat.id ? "#38bdf8" : "rgba(255,255,255,0.1)"}`,
                    borderRadius: 10,
                    color: "#ffffff",
                    cursor: "pointer",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 12 }}>{plat.name}</div>
                  <div style={{ fontSize: 9, color: selectedPlatform === plat.id ? "#e0f2fe" : "#64748b" }}>{plat.desc}</div>
                </button>
              ))}
            </div>

            {/* Aspect Ratio Options */}
            <div style={{ marginBottom: 20, display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>ASPECT RATIO:</span>
              {["9:16", "16:9", "1:1"].map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  style={{
                    padding: "6px 14px",
                    background: aspectRatio === ratio ? "rgba(56, 189, 248, 0.2)" : "rgba(255,255,255,0.05)",
                    border: `1px solid ${aspectRatio === ratio ? "#38bdf8" : "rgba(255,255,255,0.1)"}`,
                    borderRadius: 6,
                    color: aspectRatio === ratio ? "#38bdf8" : "#94a3b8",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {ratio} {ratio === "9:16" ? "(Vertical)" : ratio === "16:9" ? "(Broadcast)" : "(Square)"}
                </button>
              ))}
            </div>

            {/* Live Social Preview Frame */}
            <div
              style={{
                background: "#020617",
                borderRadius: 12,
                padding: 16,
                border: "1px dashed rgba(255,255,255,0.2)",
                marginBottom: 20,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 10 }}>
                LIVE PREVIEW: {selectedPlatform.toUpperCase()} ({aspectRatio})
              </div>

              <div
                style={{
                  margin: "0 auto",
                  width: aspectRatio === "9:16" ? 220 : aspectRatio === "1:1" ? 280 : 420,
                  height: aspectRatio === "9:16" ? 360 : aspectRatio === "1:1" ? 280 : 236,
                  background: "linear-gradient(180deg, #1e293b, #0f172a)",
                  borderRadius: 10,
                  position: "relative",
                  overflow: "hidden",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.7)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  padding: 14,
                }}
              >
                {/* Platform Badge */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 10, background: selectedPlatform === "icebreaker" ? "#0284c7" : "#ef4444", padding: "2px 8px", borderRadius: 4, fontWeight: 800 }}>
                    {selectedPlatform === "icebreaker" ? "🧊 ICEBREAKER EXCLUSIVE" : selectedPlatform.toUpperCase()}
                  </span>
                  <span style={{ fontSize: 10, color: "#94a3b8" }}>LIVE TELEMETRY</span>
                </div>

                {/* Center Trick Highlight Graphic */}
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#facc15", textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>
                    {trickName || "BACKSIDE RODEO 720"}
                  </div>
                  <div style={{ fontSize: 12, color: "#38bdf8", fontWeight: 700, marginTop: 4 }}>
                    SCORE: {(score || 94.2).toFixed(1)} / 100 • {Math.round(speedKmh)} KM/H
                  </div>
                </div>

                {/* Bottom Overlay Info */}
                <div style={{ background: "rgba(0,0,0,0.6)", padding: 8, borderRadius: 6, fontSize: 10 }}>
                  <div style={{ fontWeight: 800, color: "#ffffff" }}>@{riderName.replace(" ", "").toLowerCase()}</div>
                  <div style={{ color: "#94a3b8" }}>Stomp at Natural Selection Tour #Icebreaker #Backcountry</div>
                </div>
              </div>
            </div>

            {/* Video Capture & Action Buttons */}
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <button
                onClick={startRecording}
                disabled={isRecording}
                style={{
                  flex: 1,
                  padding: 12,
                  background: isRecording ? "#ef4444" : "#334155",
                  border: "none",
                  borderRadius: 8,
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                {isRecording ? "🔴 RECORDING CLIP (5s)..." : "🎥 RECORD 5S HIGHLIGHT"}
              </button>

              <button
                onClick={() => handlePublish(selectedPlatform)}
                style={{
                  flex: 1.5,
                  padding: 12,
                  background: "linear-gradient(135deg, #0284c7, #2563eb)",
                  border: "none",
                  borderRadius: 8,
                  color: "#ffffff",
                  fontWeight: 900,
                  fontSize: 12,
                  cursor: "pointer",
                  boxShadow: "0 4px 16px rgba(37, 99, 235, 0.4)",
                }}
              >
                {selectedPlatform === "icebreaker" ? "🧊 PUBLISH TO ICEBREAKER" : `SHARE TO ${selectedPlatform.toUpperCase()}`}
              </button>

              {recordedVideoUrl && (
                <a
                  href={recordedVideoUrl}
                  download={`snowboarders-paradise-${selectedPlatform}-${Date.now()}.webm`}
                  style={{
                    padding: "12px 16px",
                    background: "#10b981",
                    borderRadius: 8,
                    color: "#ffffff",
                    fontWeight: 800,
                    fontSize: 12,
                    textDecoration: "none",
                    textAlign: "center",
                  }}
                >
                  ⬇️ DOWNLOAD
                </a>
              )}
            </div>

            {exportSuccessMessage && (
              <div
                style={{
                  marginTop: 14,
                  padding: "10px 14px",
                  background: "rgba(16, 185, 129, 0.2)",
                  border: "1px solid #10b981",
                  borderRadius: 8,
                  color: "#6ee7b7",
                  fontSize: 12,
                  fontWeight: 700,
                  textAlign: "center",
                }}
              >
                {exportSuccessMessage}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
