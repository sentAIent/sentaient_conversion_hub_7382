import React, { useState, useEffect } from "react";
import { soundEngine } from "./SoundEngine";

export const VHF_CHANNELS = [
  { freq: "155.850 MHz", name: "CH-1: MOUNTAIN OPS", role: "Base Lodge Dispatch" },
  { freq: "122.800 MHz", name: "CH-2: HELISKI CTAF", role: "Airspace & Heli Pilot Escort" },
  { freq: "160.200 MHz", name: "CH-3: AVALANCHE CONTROL", role: "Bomb Tram & Avalauncher" },
  { freq: "151.625 MHz", name: "CH-4: SKI PATROL & K9", role: "Rescue & Medical Response" },
];

export const RADIO_DISPATCH_MESSAGES = [
  "Base to Heliski-1: Wind shear picking up on Razor Edge, 32 knots from NW.",
  "Avalanche Safety: Avalauncher shot fired on East Bowl, loose wet slide confirmed safe.",
  "Patrol-4: Rescue dog team deployed at sector 7, beacon grid search ongoing.",
  "Snowcat Groomer: PistenBully 600 finishing corduroy pass on Lower Glade.",
  "Heli-1 to Base: Snowboarder spotted entering couloir plunge, standing by for sling assist.",
];

export function VHFRadioScanner({ onCallHeli, onCallGroomer, onCallAvalauncher }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeChannelIdx, setActiveChannelIdx] = useState(0);
  const [recentChatter, setRecentChatter] = useState(RADIO_DISPATCH_MESSAGES[0]);
  const [dispatchStatus, setDispatchStatus] = useState("");

  // Keyboard shortcut [R] to toggle radio scanner
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key.toUpperCase() === "R") {
        setIsOpen((prev) => {
          const next = !prev;
          soundEngine.playVHFSquelch();
          return next;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Periodic random radio dispatch chatter
  useEffect(() => {
    const interval = setInterval(() => {
      if (isOpen) {
        soundEngine.playVHFSquelch();
        const randomMsg = RADIO_DISPATCH_MESSAGES[Math.floor(Math.random() * RADIO_DISPATCH_MESSAGES.length)];
        setRecentChatter(randomMsg);
      }
    }, 18000);
    return () => clearInterval(interval);
  }, [isOpen]);

  const triggerDispatch = (actionType) => {
    soundEngine.playVHFSquelch();
    if (actionType === "HELI") {
      setDispatchStatus("🚁 Eurocopter B3 dispatched to your coordinates!");
      if (onCallHeli) onCallHeli();
    } else if (actionType === "GROOMER") {
      setDispatchStatus("🚜 PistenBully 600 dispatched for corduroy grooming!");
      if (onCallGroomer) onCallGroomer();
    } else if (actionType === "AVALAUNCHER") {
      setDispatchStatus("💥 Avalauncher safety round inbound on East Bowl!");
      if (onCallAvalauncher) onCallAvalauncher();
    }
    setTimeout(() => setDispatchStatus(""), 4500);
  };

  if (!isOpen) return null;

  const currentChannel = VHF_CHANNELS[activeChannelIdx];

  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        width: 320,
        background: "rgba(15, 23, 42, 0.95)",
        backdropFilter: "blur(14px)",
        border: "2px solid #0284c7",
        borderRadius: 20,
        padding: 18,
        color: "#f8fafc",
        fontFamily: "monospace",
        boxShadow: "0 15px 40px rgba(0,0,0,0.8), 0 0 25px rgba(2, 132, 199, 0.3)",
        zIndex: 9999,
      }}
    >
      {/* Top Walkie-Talkie Antenna & Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 18 }}>📻</span>
          <span style={{ fontWeight: 900, fontSize: 12, color: "#38bdf8" }}>
            VHF TACTICAL SCANNER
          </span>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: "transparent", border: "none", color: "#94a3b8", fontSize: 16, cursor: "pointer" }}
        >
          ✕ [R]
        </button>
      </div>

      {/* LCD Frequency Display */}
      <div
        style={{
          background: "#022c22",
          border: "2px solid #059669",
          borderRadius: 8,
          padding: "10px 14px",
          color: "#34d399",
          marginBottom: 12,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10 }}>
          <span>FM NARROW</span>
          <span>SQL: 03</span>
        </div>
        <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: "0.08em", margin: "4px 0" }}>
          {currentChannel.freq}
        </div>
        <div style={{ fontSize: 10, color: "#6ee7b7" }}>{currentChannel.name}</div>
      </div>

      {/* Channel Switcher */}
      <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
        {VHF_CHANNELS.map((ch, idx) => (
          <button
            key={ch.freq}
            onClick={() => {
              setActiveChannelIdx(idx);
              soundEngine.playVHFSquelch();
            }}
            style={{
              flex: 1,
              padding: "6px 0",
              background: activeChannelIdx === idx ? "#0284c7" : "rgba(255,255,255,0.06)",
              border: `1px solid ${activeChannelIdx === idx ? "#38bdf8" : "rgba(255,255,255,0.1)"}`,
              borderRadius: 6,
              color: "#fff",
              fontSize: 10,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            CH-{idx + 1}
          </button>
        ))}
      </div>

      {/* Incoming Live Chatter Monitor */}
      <div
        style={{
          background: "rgba(0,0,0,0.5)",
          borderRadius: 8,
          padding: 10,
          fontSize: 10,
          color: "#cbd5e1",
          marginBottom: 14,
          lineHeight: 1.4,
        }}
      >
        <div style={{ color: "#38bdf8", fontWeight: 800, marginBottom: 2 }}>⚡ INCOMING RADIO CHATTER:</div>
        "{recentChatter}"
      </div>

      {/* Tactical Dispatch Request Actions */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <button
          onClick={() => triggerDispatch("HELI")}
          style={{
            padding: 8,
            background: "linear-gradient(135deg, #0284c7, #0369a1)",
            border: "none",
            borderRadius: 6,
            color: "#fff",
            fontWeight: 800,
            fontSize: 10,
            cursor: "pointer",
          }}
        >
          🚁 CALL HELI AIRLIFT PICKUP
        </button>

        <button
          onClick={() => triggerDispatch("GROOMER")}
          style={{
            padding: 8,
            background: "linear-gradient(135deg, #dc2626, #b91c1c)",
            border: "none",
            borderRadius: 6,
            color: "#fff",
            fontWeight: 800,
            fontSize: 10,
            cursor: "pointer",
          }}
        >
          🚜 CALL PISTENBULLY GROOMER
        </button>

        <button
          onClick={() => triggerDispatch("AVALAUNCHER")}
          style={{
            padding: 8,
            background: "linear-gradient(135deg, #f59e0b, #d97706)",
            border: "none",
            borderRadius: 6,
            color: "#fff",
            fontWeight: 800,
            fontSize: 10,
            cursor: "pointer",
          }}
        >
          💥 CALL AVALAUNCHER BOMB STRIKE
        </button>
      </div>

      {dispatchStatus && (
        <div style={{ marginTop: 10, padding: 6, background: "rgba(16, 185, 129, 0.2)", border: "1px solid #10b981", borderRadius: 6, color: "#6ee7b7", fontSize: 10, textAlign: "center" }}>
          {dispatchStatus}
        </div>
      )}
    </div>
  );
}
