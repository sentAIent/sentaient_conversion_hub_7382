import React, { useState, useEffect } from 'react';
import { soundEngine } from './SoundEngine';

export function ProInvitationalCareer() {
  return null; // Logic in HUD & scoring hooks
}

export function ProInvitationalHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeEvent, setActiveEvent] = useState('Olympic Slopestyle Finals');
  const [scorecard, setScorecard] = useState({
    amplitude: 9.4,
    difficulty: 9.6,
    execution: 9.2,
    variety: 9.5,
    switchProgression: 9.3,
    total: 94.0,
  });

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'i' || e.key === 'I') {
        setIsOpen(prev => {
          const next = !prev;
          if (next) soundEngine.playCrowdCheerFanfare();
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      zIndex: 999999,
      background: 'rgba(15, 23, 42, 0.96)',
      border: '2px solid #eab308',
      borderRadius: '16px',
      padding: '24px 32px',
      color: '#f8fafc',
      fontFamily: 'monospace',
      width: '450px',
      boxShadow: '0 0 40px rgba(234, 179, 8, 0.45)',
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '15px', fontWeight: 900, color: '#eab308', letterSpacing: '1px' }}>
          🥇 OLYMPIC & X GAMES PRO INVITATIONAL [I]
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <div style={{ fontSize: '12px', color: '#38bdf8', marginTop: '4px' }}>
        Current Event: {activeEvent}
      </div>

      {/* 5-Judge Breakdown Matrix */}
      <div style={{
        marginTop: '12px',
        background: '#1e293b',
        borderRadius: '8px',
        padding: '12px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        fontSize: '12px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Amplitude (Air Time & Height):</span>
          <span style={{ color: '#22c55e' }}>{scorecard.amplitude} / 10.0</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Trick Technical Difficulty:</span>
          <span style={{ color: '#38bdf8' }}>{scorecard.difficulty} / 10.0</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Execution & Bone-Out Grabs:</span>
          <span style={{ color: '#f59e0b' }}>{scorecard.execution} / 10.0</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Line Variety & Flow:</span>
          <span style={{ color: '#a855f7' }}>{scorecard.variety} / 10.0</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Switch Stance Progression:</span>
          <span style={{ color: '#ec4899' }}>{scorecard.switchProgression} / 10.0</span>
        </div>
        <div style={{
          marginTop: '6px',
          paddingTop: '6px',
          borderTop: '1px solid #334155',
          display: 'flex',
          justifyContent: 'space-between',
          fontWeight: 900,
          fontSize: '14px'
        }}>
          <span>FINAL OFFICIAL SCORE:</span>
          <span style={{ color: '#eab308' }}>{scorecard.total.toFixed(1)} / 100.0 (GOLD RANK)</span>
        </div>
      </div>

      <button
        onClick={() => {
          soundEngine.playJudgeGavel();
          soundEngine.playCrowdCheerFanfare();
          if (window.setNotification) {
            window.setNotification("🏆 GOLD MEDAL SECURED! +15,000 pts awarded & Pro contract unlocked");
          }
          if (window.addTrickScore) window.addTrickScore(15000, "🥇 OLYMPIC GOLD CHAMPION");
          setIsOpen(false);
        }}
        style={{
          marginTop: '14px',
          background: 'linear-gradient(135deg, #eab308, #ca8a04)',
          border: 'none',
          color: '#0f172a',
          fontWeight: 900,
          padding: '10px',
          borderRadius: '8px',
          cursor: 'pointer',
          width: '100%',
          letterSpacing: '1px'
        }}
      >
        LOCK IN OFFICIAL SCORE & PODIUM ANTHEM
      </button>
    </div>
  );
}
