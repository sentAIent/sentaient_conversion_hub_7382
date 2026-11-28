import React, { useState, useEffect } from 'react';
import { soundEngine } from './SoundEngine';

export const MOUNTAIN_WEBCAMS = [
  { id: 'summit', name: 'High Summit Mast (3,880m)', status: 'LIVE • -14°C • Bluebird' },
  { id: 'plaza', name: 'Base Village Gondola Plaza', status: 'LIVE • -2°C • 120cm Base' },
  { id: 'stake', name: 'Glacier Snow Stake 24h Gauge', status: 'LIVE • 18" Fresh Powder' },
  { id: 'pass', name: 'High Alpine Road Pass Plow', status: 'LIVE • Gates Open' },
];

export function MountainWebcams() {
  return null; // Logic in HUD
}

export function MountainWebcamsHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCam, setActiveCam] = useState(0);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'w' || e.key === 'W') {
        // Toggle Webcams & Snowphone
        setIsOpen(prev => {
          const next = !prev;
          if (next) soundEngine.playSnowphoneHiss();
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const playSnowphoneReport = () => {
    soundEngine.playSnowphoneHiss();
    if (window.setNotification) {
      window.setNotification("📼 SNOWPHONE REPORT: 'Good morning riders! 18 inches of dry champagne powder overnight. All upper bowls and spines are open!'");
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
      width: '460px',
      boxShadow: '0 0 40px rgba(56, 189, 248, 0.45)',
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 8px #22c55e' }} />
          <div style={{ fontSize: '15px', fontWeight: 900, color: '#38bdf8', letterSpacing: '1px' }}>
            MOUNTAIN WEBCAMS & SNOWPHONE [W]
          </div>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '6px' }}>
        Morning mountain cameras and classic ski patrol condition voice broadcast.
      </div>

      {/* 4 Webcam Feeds */}
      <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {MOUNTAIN_WEBCAMS.map((cam, idx) => (
          <button
            key={cam.id}
            onClick={() => setActiveCam(idx)}
            style={{
              background: activeCam === idx ? '#0284c7' : '#1e293b',
              border: activeCam === idx ? '1px solid #38bdf8' : '1px solid #334155',
              borderRadius: '8px',
              padding: '10px 12px',
              color: '#fff',
              textAlign: 'left',
              cursor: 'pointer'
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 800 }}>CAM 0{idx + 1}</div>
            <div style={{ fontSize: '10px', color: '#e0f2fe' }}>{cam.name}</div>
            <div style={{ fontSize: '9px', color: '#fef08a', marginTop: '4px' }}>{cam.status}</div>
          </button>
        ))}
      </div>

      {/* Snowphone Player */}
      <div style={{
        marginTop: '14px',
        background: '#1e293b',
        borderRadius: '10px',
        padding: '12px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#f59e0b' }}>📼 MORNING SNOWPHONE (1995 TAPE FEED)</div>
          <div style={{ fontSize: '10px', color: '#94a3b8' }}>Ski Patrol 06:30 Daily Snow Report</div>
        </div>
        <button
          onClick={playSnowphoneReport}
          style={{
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            border: 'none',
            color: '#0f172a',
            padding: '6px 14px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 900,
            cursor: 'pointer'
          }}
        >
          ▶ LISTEN
        </button>
      </div>
    </div>
  );
}
