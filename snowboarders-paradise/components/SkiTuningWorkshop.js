import React, { useState, useEffect } from 'react';
import { soundEngine } from './SoundEngine';

export function SkiTuningWorkshop() {
  return null; // Logic in HUD & Player board physics
}

export function SkiTuningLabHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [edgeAngle, setEdgeAngle] = useState(88); // 87 to 90 degrees
  const [baseStructure, setBaseStructure] = useState('Linear Cold Dry');

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'u' || e.key === 'U') {
        setIsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const fileEdges = () => {
    soundEngine.playEdgeFileRasp();
    if (typeof window !== 'undefined' && window.customShapedBoard) {
      window.customShapedBoard.edgeHold = 1.0 + (91 - edgeAngle) * 0.12;
    }
    if (window.setNotification) {
      window.setNotification(`🔪 EDGES BEVELED TO ${edgeAngle}°: Razor bite tuned for hardpack ice`);
    }
  };

  const hotWaxIron = () => {
    soundEngine.playWaxIronHiss();
    soundEngine.playScraperShave();
    if (typeof window !== 'undefined' && window.playerWaxBuff) {
      window.playerWaxBuff.speed = 1.35; // +35% glide speed
    }
    if (window.setNotification) {
      window.setNotification("🔥 BASE IRONED & SCRAPED: +35% Glide speed buff active for next run");
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      zIndex: 999999,
      background: 'rgba(15, 23, 42, 0.96)',
      border: '2px solid #38bdf8',
      borderRadius: '16px',
      padding: '24px 32px',
      color: '#f8fafc',
      fontFamily: 'monospace',
      width: '450px',
      boxShadow: '0 0 40px rgba(56, 189, 248, 0.45)',
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '15px', fontWeight: 900, color: '#38bdf8', letterSpacing: '1px' }}>
          🛠️ WINTERSTEIGER SKI TUNING WORKSHOP [U]
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '6px' }}>
        Precision ceramic edge beveling and hot hydrocarbon wax ironing.
      </div>

      {/* Edge Angle Slider */}
      <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
          <span>Side Edge Bevel Angle:</span>
          <span style={{ color: '#22c55e', fontWeight: 800 }}>{edgeAngle}° (Racer Bite)</span>
        </div>
        <input
          type="range"
          min="87"
          max="90"
          value={edgeAngle}
          onChange={(e) => setEdgeAngle(parseInt(e.target.value))}
          style={{ width: '100%' }}
        />
        <button
          onClick={fileEdges}
          style={{
            background: '#0284c7',
            border: 'none',
            color: '#fff',
            padding: '8px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          FILE & DEBURR EDGES WITH CERAMIC STONE
        </button>
      </div>

      {/* Waxing & Scraping */}
      <div style={{ marginTop: '14px', borderTop: '1px solid #334155', paddingTop: '12px' }}>
        <div style={{ fontSize: '12px', fontWeight: 800, color: '#f59e0b', marginBottom: '8px' }}>
          HOT WAX IRON & PLEXI SCRAPER
        </div>
        <button
          onClick={hotWaxIron}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            border: 'none',
            color: '#0f172a',
            padding: '10px',
            borderRadius: '8px',
            fontSize: '11px',
            fontWeight: 900,
            cursor: 'pointer'
          }}
        >
          IRON HOT WAX & SCRAPE SHAVINGS (+35% SPEED)
        </button>
      </div>
    </div>
  );
}
