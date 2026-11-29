import React, { useState, useEffect } from "react";
import { soundEngine } from "./SoundEngine";

export const SAMPLE_CHAT_STREAM = [
  { user: "@pow_slayer", msg: "THAT CLIFF DROP WAS INSANE!! 😱🔥", gift: "🔥" },
  { user: "@chamonix_rider", msg: "Cleanest stomp of the season 🐐", gift: "🐐" },
  { user: "@alaska_heli", msg: "Watch out for the sluff wave behind you!", gift: "⚠️" },
  { user: "@snow_queen", msg: "140 km/h on that couloir line?! 🚀🚀", gift: "🚀" },
  { user: "@shred_zen", msg: "Binaural beats in the background are so vibey ✨", gift: "🎧" },
];

export function IcebreakerLiveHUD({ currentSpeed = 0, currentCombo = 1, onCameraChange }) {
  const [isLive, setIsLive] = useState(false);
  const [viewers, setViewers] = useState(14280);
  const [chatMessages, setChatMessages] = useState(SAMPLE_CHAT_STREAM.slice(0, 3));
  const [hypeMeter, setHypeMeter] = useState(45);
  const [activeCam, setActiveCam] = useState("CHASE");

  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => {
      const randomMsg = SAMPLE_CHAT_STREAM[Math.floor(Math.random() * SAMPLE_CHAT_STREAM.length)];
      setChatMessages((prev) => [...prev.slice(-3), { ...randomMsg, id: Date.now() }]);
      setViewers((v) => v + Math.floor(Math.random() * 40 - 15));
    }, 3200);
    return () => clearInterval(interval);
  }, [isLive]);

  useEffect(() => {
    if (!isLive) return;
    if (currentSpeed > 60 || currentCombo > 2) {
      setHypeMeter((h) => {
        const next = Math.min(100, h + 8);
        if (next === 100) {
          soundEngine.playStreamHypeCheer();
          if (typeof window !== "undefined" && window.addPoints) {
            window.addPoints(5000);
          }
        }
        return next;
      });
    } else {
      setHypeMeter((h) => Math.max(20, h - 1));
    }
  }, [isLive, currentSpeed, currentCombo]);

  const toggleLive = () => {
    setIsLive((prev) => {
      const next = !prev;
      soundEngine.playPhotoFinishShutter?.();
      if (next) soundEngine.playStreamHypeCheer();
      return next;
    });
  };

  const selectCamera = (cam) => {
    setActiveCam(cam);
    soundEngine.playCarabinerSnap?.();
    if (onCameraChange) onCameraChange(cam);
    if (typeof window !== "undefined") {
      window.activeDroneCamMode = cam;
    }
  };

  if (!isLive) {
    return (
      <button
        onClick={toggleLive}
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          background: "linear-gradient(135deg, #e11d48, #be123c)",
          border: "none",
          borderRadius: 24,
          padding: "8px 16px",
          color: "#ffffff",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: 11,
          fontWeight: 900,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 8,
          boxShadow: "0 4px 16px rgba(225, 29, 72, 0.4)",
          zIndex: 100,
        }}
      >
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#fff" }} />
        <span>GO LIVE ON ICEBREAKER</span>
      </button>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        top: 20,
        left: 20,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        fontFamily: "system-ui, -apple-system, sans-serif",
        zIndex: 100,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          background: "rgba(15, 23, 42, 0.92)",
          backdropFilter: "blur(14px)",
          border: "1px solid rgba(225, 29, 72, 0.5)",
          borderRadius: 24,
          padding: "6px 16px",
          color: "#f8fafc",
          boxShadow: "0 4px 20px rgba(225, 29, 72, 0.3)",
        }}
      >
        <span
          style={{
            background: "#e11d48",
            padding: "2px 8px",
            borderRadius: 12,
            fontSize: 10,
            fontWeight: 900,
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#fff" }} />
          LIVE
        </span>
        <span style={{ fontSize: 11, fontWeight: 800, color: "#cbd5e1" }}>
          👁️ {viewers.toLocaleString()} VIEWERS
        </span>
        <button
          onClick={toggleLive}
          style={{
            background: "rgba(255,255,255,0.1)",
            border: "none",
            color: "#94a3b8",
            borderRadius: 6,
            padding: "2px 6px",
            fontSize: 10,
            cursor: "pointer",
          }}
        >
          END
        </button>
      </div>

      <div
        style={{
          display: "flex",
          gap: 6,
          background: "rgba(15, 23, 42, 0.85)",
          padding: 6,
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        {[
          { id: "CHASE", name: "🎥 CHASE" },
          { id: "ORBIT", name: "🔄 ORBIT" },
          { id: "LOW_SPRAY", name: "❄️ LOW SPRAY" },
          { id: "BIRDS_EYE", name: "🦅 BIRD EYE" },
        ].map((cam) => (
          <button
            key={cam.id}
            onClick={() => selectCamera(cam.id)}
            style={{
              padding: "4px 8px",
              background: activeCam === cam.id ? "#0284c7" : "transparent",
              border: "none",
              borderRadius: 6,
              color: activeCam === cam.id ? "#fff" : "#94a3b8",
              fontSize: 10,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            {cam.name}
          </button>
        ))}
      </div>

      <div
        style={{
          background: "rgba(15, 23, 42, 0.88)",
          padding: "8px 12px",
          borderRadius: 12,
          border: "1px solid rgba(245, 158, 11, 0.4)",
          width: 240,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "#94a3b8", marginBottom: 3 }}>
          <span>AUDIENCE HYPE METER</span>
          <span style={{ color: "#facc15", fontWeight: 800 }}>{hypeMeter}% {hypeMeter >= 100 ? "⚡ OVERDRIVE x2.5!" : ""}</span>
        </div>
        <div style={{ height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 3, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: hypeMeter + "%",
              background: hypeMeter >= 100 ? "linear-gradient(90deg, #f59e0b, #e11d48)" : "#f59e0b",
              transition: "width 0.2s ease",
            }}
          />
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 4,
          width: 260,
        }}
      >
        {chatMessages.map((item, idx) => (
          <div
            key={idx}
            style={{
              background: "rgba(3, 7, 18, 0.75)",
              backdropFilter: "blur(10px)",
              padding: "4px 10px",
              borderRadius: 8,
              fontSize: 10,
              color: "#f8fafc",
              borderLeft: "3px solid #38bdf8",
            }}
          >
            <span style={{ fontWeight: 800, color: "#38bdf8" }}>{item.user}: </span>
            <span>{item.msg}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
