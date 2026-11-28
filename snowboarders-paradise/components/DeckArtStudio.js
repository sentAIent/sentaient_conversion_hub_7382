import React, { useState, useEffect, useRef } from 'react';
import { SoundEngine } from './SoundEngine';
import { getBoardConfig, getActiveBoardId } from './BoardQuiver';

export const TOPSHEET_FINISHES = [
  { id: 'carbon', name: 'Raw Weave Carbon Fiber', colorTop: '#09090b', colorAccent: '#38bdf8', metalness: 0.9, roughness: 0.2 },
  { id: 'sakura', name: 'Japanese Sakura Blossom', colorTop: '#fda4af', colorAccent: '#f43f5e', metalness: 0.2, roughness: 0.6 },
  { id: 'gold_leaf', name: '24K Solid Gold Leaf Flake', colorTop: '#eab308', colorAccent: '#fef08a', metalness: 0.95, roughness: 0.1 },
  { id: 'camo', name: 'Matte Arctic Snow Camo', colorTop: '#e2e8f0', colorAccent: '#334155', metalness: 0.1, roughness: 0.8 },
  { id: 'prismatic', name: 'Holographic Oil-Slick Iris', colorTop: '#06b6d4', colorAccent: '#ec4899', metalness: 0.85, roughness: 0.15 },
  { id: 'topo', name: 'Zermatt Topographic Contours', colorTop: '#1e293b', colorAccent: '#22c55e', metalness: 0.4, roughness: 0.5 },
];

export const SPONSOR_STICKERS = [
  { id: 'redbull', name: 'Red Bull Energy', icon: '🐂', color: '#ef4444' },
  { id: 'burton', name: 'Burton Snowboards', icon: '🏔️', color: '#38bdf8' },
  { id: 'oakley', name: 'Oakley Optics', icon: '🕶️', color: '#ffffff' },
  { id: 'ssx', name: 'SSX Tricky Flame', icon: '🔥', color: '#f97316' },
  { id: 'patrol', name: 'Ski Patrol Warning', icon: '⭐', color: '#eab308' },
  { id: 'blackmarket', name: 'Black Market Pawn', icon: '☠️', color: '#a855f7' },
  { id: 'yeti', name: 'Yeti Claw Slash', icon: '🐾', color: '#06b6d4' },
  { id: 'chain', name: '18K Gold Rope Chain', icon: '⛓️', color: '#fbbf24' },
];

if (typeof window !== 'undefined') {
  window.customDeckFinish = null;
  window.slappedStickers = [];
}

export function DeckArtStudioHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeFinish, setActiveFinish] = useState(TOPSHEET_FINISHES[0]);
  const [stickers, setStickers] = useState([
    { id: 'stk_1', stickerId: 'redbull', x: 0, y: -0.8, rot: 0.1, scale: 1.0 },
    { id: 'stk_2', stickerId: 'ssx', x: 0, y: 0.6, rot: -0.2, scale: 1.1 },
  ]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'c' || e.key === 'C') {
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const selectFinish = (finish) => {
    setActiveFinish(finish);
    if (typeof window !== 'undefined') {
      window.customDeckFinish = finish;
    }
    SoundEngine.triggerHaptic('medium', 100);
  };

  const addSticker = (stkDef) => {
    const newSticker = {
      id: 'stk_' + Math.random().toString(),
      stickerId: stkDef.id,
      x: (Math.random() - 0.5) * 0.4,
      y: (Math.random() - 0.5) * 1.8,
      rot: (Math.random() - 0.5) * 0.6,
      scale: 1.0,
    };
    const updated = [...stickers, newSticker];
    setStickers(updated);
    if (typeof window !== 'undefined') {
      window.slappedStickers = updated;
    }
    SoundEngine.triggerHaptic('light', 80);
    SoundEngine.playPop();
  };

  const clearStickers = () => {
    setStickers([]);
    if (typeof window !== 'undefined') {
      window.slappedStickers = [];
    }
  };

  return (
    <>
      {isOpen && (
        <div style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 99999,
          background: 'rgba(15, 23, 42, 0.96)',
          border: '2px solid #ec4899',
          borderRadius: '20px',
          padding: '24px',
          width: '600px',
          maxWidth: '92vw',
          color: '#ffffff',
          boxShadow: '0 0 40px rgba(236, 72, 153, 0.5)',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#ec4899' }}>
              🎨 CUSTOM BOARD DECK ART & STICKER SLAP STUDIO
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
          <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '16px' }}>
            Design custom topsheets, apply exotic carbon/gold/sakura finishes, and slap authentic sponsor vinyl stickers across your deck quiver!
          </p>

          {/* 1. Topsheet Material Finishes */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#f8fafc', marginBottom: '8px' }}>
              🛹 TOPSHEET & CORE FINISHES
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {TOPSHEET_FINISHES.map((f) => (
                <button
                  key={f.id}
                  onClick={() => selectFinish(f)}
                  style={{
                    background: activeFinish.id === f.id ? 'rgba(236, 72, 153, 0.25)' : 'rgba(30, 41, 59, 0.7)',
                    border: activeFinish.id === f.id ? '2px solid #ec4899' : '1px solid #475569',
                    borderRadius: '10px',
                    padding: '8px',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: f.colorTop, border: '1px solid #ffffff' }} />
                  <span>{f.name.split(' ')[0]} {f.name.split(' ')[1]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Interactive Sponsor Sticker Slap Quiver */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#f8fafc' }}>
                🏷️ SLAP UNLOCKED SPONSOR & FACTION STICKERS ({stickers.length} Active)
              </div>
              <button
                onClick={clearStickers}
                style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
              >
                CLEAR ALL
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
              {SPONSOR_STICKERS.map((stk) => (
                <button
                  key={stk.id}
                  onClick={() => addSticker(stk)}
                  style={{
                    background: 'rgba(30, 41, 59, 0.8)',
                    border: '1px solid #475569',
                    borderRadius: '10px',
                    padding: '8px 6px',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <span style={{ fontSize: '20px' }}>{stk.icon}</span>
                  <span style={{ fontSize: '10px', color: '#cbd5e1' }}>{stk.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Close & Apply */}
          <button
            onClick={() => setIsOpen(false)}
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, #ec4899, #db2777)',
              border: 'none',
              color: '#fff',
              padding: '10px',
              borderRadius: '12px',
              fontWeight: 900,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            APPLY CUSTOM ART TO BOARD QUIVER
          </button>
        </div>
      )}

      {/* Floating Art Studio Button */}
      <button
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed',
          bottom: '220px',
          right: '24px',
          zIndex: 99996,
          background: 'linear-gradient(135deg, #ec4899, #be185d)',
          border: '2px solid #f472b6',
          color: '#fff',
          padding: '8px 18px',
          borderRadius: '12px',
          fontWeight: 900,
          fontSize: '12px',
          cursor: 'pointer',
          boxShadow: '0 0 20px rgba(236, 72, 153, 0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        <span>🎨</span>
        <span>[C] DECK ART STUDIO</span>
      </button>
    </>
  );
}
