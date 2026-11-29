import React, { useState, useEffect } from "react";
import { soundEngine } from "./SoundEngine";

export const SAMPLE_ICEBREAKER_POSTS = [
  {
    id: 1,
    author: "@travisrice",
    avatar: "🏂",
    title: "Razor Edge Couloir Plunge stomped clean! 🚀",
    type: "REEL",
    stats: "3,500 pts • 142 km/h • The Razor Edge",
    likes: 1420,
    tags: ["#NaturalSelection", "#RazorEdge", "#SnowboardersParadise"],
  },
  {
    id: 2,
    author: "@chamonix_guide",
    avatar: "🔥",
    title: "Descente aux Flambeaux midnight descent under parachute flare! 🏔️",
    type: "PHOTO",
    stats: "Torchlight Run • 2,840m Altitude",
    likes: 980,
    tags: ["#Flambeaux", "#NightRider", "#Icebreaker"],
  },
  {
    id: 3,
    author: "@alpine_safari",
    avatar: "🦅",
    title: "Golden Eagle soaring thermals at 2,400m altitude captured on 400mm!",
    type: "SAFARI",
    stats: "Legendary Fauna • 3,500 pts",
    likes: 2150,
    tags: ["#WildlifeSafari", "#NationalGeographic", "#GoldenEagle"],
  },
];

export const COMMUNITY_PARK_BLUEPRINTS = [
  { id: "alaska_megaline", name: "Apex Pro Kicker Line", creator: "@park_shaper", kickers: 4, rails: 6, difficulty: "EXPERT" },
  { id: "laax_superpipe", name: "Crap Sogn Gion 22ft Superpipe", creator: "@laax_local", kickers: 2, rails: 8, difficulty: "PRO" },
  { id: "whistler_rails", name: "Blackcomb Street Rail Stairset", creator: "@rail_king", kickers: 1, rails: 12, difficulty: "HARD" },
];

export function IcebreakerHub({ onImportPark, onChallengeGhost }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("FEED"); // "FEED", "LEADERBOARD", "PARKS", "GHOSTS"
  const [likedPosts, setLikedPosts] = useState({});
  const [importNotice, setImportNotice] = useState("");

  // Keyboard shortcut [TAB] to toggle Icebreaker phone
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key === "Tab") {
        e.preventDefault();
        setIsOpen((prev) => {
          const next = !prev;
          soundEngine.playCarabinerSnap?.();
          return next;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const toggleLike = (id) => {
    soundEngine.playPhotoFinishShutter?.();
    setLikedPosts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleImport = (park) => {
    soundEngine.playCarabinerSnap?.();
    setImportNotice(`✅ "${park.name}" imported into live terrain!`);
    if (onImportPark) onImportPark(park);
    setTimeout(() => setImportNotice(""), 3500);
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(3, 7, 18, 0.75)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Virtual Rugged Smartphone Device Shell */}
      <div
        style={{
          width: 380,
          height: 680,
          background: "#090d16",
          borderRadius: 36,
          border: "4px solid #1e293b",
          boxShadow: "0 25px 60px rgba(0,0,0,0.9), 0 0 30px rgba(2, 132, 199, 0.3)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          color: "#f8fafc",
          position: "relative",
        }}
      >
        {/* Phone Top Notch / Status Bar */}
        <div
          style={{
            height: 36,
            background: "#0f172a",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 18px",
            fontSize: 11,
            color: "#94a3b8",
            borderBottom: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <span>9:41</span>
          <div style={{ width: 80, height: 16, background: "#020617", borderRadius: 8 }} />
          <span>5G 98% 🔋</span>
        </div>

        {/* Icebreaker Header */}
        <div
          style={{
            padding: "12px 18px",
            background: "linear-gradient(135deg, #0284c7, #0f172a)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 20 }}>🧊</span>
            <span style={{ fontWeight: 900, fontSize: 16, letterSpacing: "0.05em", color: "#ffffff" }}>
              ICEBREAKER
            </span>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            style={{
              background: "rgba(255,255,255,0.1)",
              border: "none",
              color: "#fff",
              borderRadius: 6,
              padding: "4px 8px",
              cursor: "pointer",
              fontSize: 11,
            }}
          >
            ✕ [TAB]
          </button>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: "flex", background: "#0f172a", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          {[
            { id: "FEED", label: "📱 FEED" },
            { id: "LEADERBOARD", label: "🏆 RANKS" },
            { id: "PARKS", label: "🔨 PARKS" },
            { id: "GHOSTS", label: "👻 DUELS" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                padding: "10px 0",
                background: "transparent",
                border: "none",
                borderBottom: activeTab === tab.id ? "2px solid #38bdf8" : "none",
                color: activeTab === tab.id ? "#38bdf8" : "#94a3b8",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
          {importNotice && (
            <div style={{ marginBottom: 10, padding: 8, background: "rgba(16, 185, 129, 0.2)", border: "1px solid #10b981", borderRadius: 8, color: "#6ee7b7", fontSize: 11, textAlign: "center" }}>
              {importNotice}
            </div>
          )}

          {activeTab === "FEED" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {SAMPLE_ICEBREAKER_POSTS.map((post) => {
                const isLiked = likedPosts[post.id];
                return (
                  <div
                    key={post.id}
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 14,
                      padding: 12,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 800 }}>
                        <span>{post.avatar}</span>
                        <span>{post.author}</span>
                      </div>
                      <span style={{ fontSize: 9, background: "#0284c7", padding: "2px 6px", borderRadius: 4, fontWeight: 700 }}>
                        {post.type}
                      </span>
                    </div>

                    <div style={{ fontSize: 12, fontWeight: 700, color: "#f8fafc", marginBottom: 4 }}>
                      {post.title}
                    </div>

                    <div style={{ fontSize: 10, color: "#38bdf8", marginBottom: 8 }}>
                      {post.stats}
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: 8 }}>
                      <button
                        onClick={() => toggleLike(post.id)}
                        style={{
                          background: isLiked ? "rgba(239, 68, 68, 0.25)" : "transparent",
                          border: "none",
                          color: isLiked ? "#ef4444" : "#94a3b8",
                          fontSize: 11,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          fontWeight: 700,
                        }}
                      >
                        <span>{isLiked ? "❤️" : "🤍"}</span>
                        <span>{post.likes + (isLiked ? 1 : 0)}</span>
                      </button>

                      <div style={{ fontSize: 9, color: "#64748b" }}>
                        {post.tags.join(" ")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "LEADERBOARD" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                { rank: "1", name: "Travis Rice", speed: "168 KM/H", score: "98.4 PTS" },
                { rank: "2", name: "Austen Sweetin", speed: "154 KM/H", score: "96.1 PTS" },
                { rank: "3", name: "Elena Hight", speed: "148 KM/H", score: "94.8 PTS" },
                { rank: "4", name: "You (Player)", speed: "142 KM/H", score: "92.5 PTS" },
              ].map((row) => (
                <div
                  key={row.rank}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: row.rank === "4" ? "rgba(56, 189, 248, 0.15)" : "rgba(255,255,255,0.04)",
                    border: row.rank === "4" ? "1px solid #38bdf8" : "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontWeight: 900, color: row.rank === "1" ? "#facc15" : "#94a3b8" }}>#{row.rank}</span>
                    <span style={{ fontWeight: 800, fontSize: 12 }}>{row.name}</span>
                  </div>
                  <div style={{ textAlign: "right", fontSize: 11 }}>
                    <div style={{ color: "#38bdf8", fontWeight: 800 }}>{row.score}</div>
                    <div style={{ color: "#64748b", fontSize: 9 }}>{row.speed}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "PARKS" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 10, color: "#94a3b8", marginBottom: 2 }}>
                COMMUNITY TERRAIN BLUEPRINTS:
              </div>
              {COMMUNITY_PARK_BLUEPRINTS.map((bp) => (
                <div
                  key={bp.id}
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 12,
                    padding: 12,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ fontWeight: 800, fontSize: 12 }}>{bp.name}</div>
                    <span style={{ fontSize: 9, background: "#334155", padding: "2px 6px", borderRadius: 4 }}>
                      {bp.difficulty}
                    </span>
                  </div>
                  <div style={{ fontSize: 10, color: "#64748b", margin: "4px 0 8px" }}>
                    By {bp.creator} • {bp.kickers} Kickers, {bp.rails} Rails
                  </div>
                  <button
                    onClick={() => handleImport(bp)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      background: "linear-gradient(135deg, #0284c7, #2563eb)",
                      border: "none",
                      borderRadius: 8,
                      color: "#fff",
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    ⬇️ 1-CLICK IMPORT TO LIVE MOUNTAIN
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === "GHOSTS" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 10, color: "#94a3b8" }}>CHALLENGE ACTIVE GHOST RIDERS:</div>
              <div style={{ background: "rgba(255,255,255,0.04)", padding: 12, borderRadius: 12 }}>
                <div style={{ fontWeight: 800, fontSize: 12 }}>Travis Rice - Razor Couloir Sprint</div>
                <div style={{ fontSize: 10, color: "#38bdf8", margin: "4px 0 8px" }}>Time: 1:12.44 • Split: -0.42s</div>
                <button
                  onClick={() => {
                    soundEngine.playCarabinerSnap?.();
                    if (onChallengeGhost) onChallengeGhost();
                    setIsOpen(false);
                  }}
                  style={{
                    width: "100%",
                    padding: "8px",
                    background: "#e11d48",
                    border: "none",
                    borderRadius: 8,
                    color: "#fff",
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  ⚔️ RACE GHOST RECORD [Y]
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
