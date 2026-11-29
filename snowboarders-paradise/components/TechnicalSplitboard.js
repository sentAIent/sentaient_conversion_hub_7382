import React, { useState, useEffect } from 'react';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isSplitboardTouringMode = false;
  window.heelLifterAngle = 0; // 0, 8, 12 degrees
}

export function TechnicalSplitboard() {
  return null; // Logic in HUD & Player physics hooks
}

export function TechnicalSplitboardHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSkinning, setIsSkinning] = useState(false);
  const [heelAngle, setHeelAngle] = useState(0);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 't' || e.key === 'T') {
        setIsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const toggleSkinningMode = () => {
    setIsSkinning(prev => {
      const next = !prev;
      if (typeof window !== 'undefined') window.isSplitboardTouringMode = next;
      if (next) {
        soundEngine.playBindingClick();
        soundEngine.playSkiPoleStep();
        if (window.setNotification) {
          window.setNotification("🎿 SPLITBOARD UNLATCHED: Mohair climbing skins engaged! Uphill touring mode active");
        }
      } else {
        soundEngine.playSkinRip();
        soundEngine.playBindingClick();
        if (window.setNotification) {
          window.setNotification("🏂 SKINS RIPPED & BOARD REASSEMBLED! Dropping into untouched powder line");
        }
      }
      return next;
    });
  };

  const cycleHeelLifter = () => {
    const angles = [0, 8, 12];
    const nextIdx = (angles.indexOf(heelAngle) + 1) % angles.length;
    const nextAngle = angles[nextIdx];
    setHeelAngle(nextAngle);
    if (typeof window !== 'undefined') window.heelLifterAngle = nextAngle;
    soundEngine.playBindingClick();
    if (window.setNotification) {
      window.setNotification(`🪜 HEEL LIFTER SET: ${nextAngle}° riser angle for steep switchbacks`);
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
      border: '2px solid #a855f7',
      borderRadius: '16px',
      padding: '24px 32px',
      color: '#f8fafc',
      fontFamily: 'monospace',
      width: '450px',
      boxShadow: '0 0 40px rgba(168, 85, 247, 0.45)',
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '15px', fontWeight: 900, color: '#a855f7', letterSpacing: '1px' }}>
          🎿 TECHNICAL SPLITBOARD TOURING [T]
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '6px' }}>
        Switch between downhill solid snowboard and uphill touring skis with mohair skins.
      </div>

      <div style={{
        marginTop: '12px',
        background: '#1e293b',
        borderRadius: '10px',
        padding: '12px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        fontSize: '12px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Current Configuration:</span>
          <span style={{ color: isSkinning ? '#22c55e' : '#38bdf8', fontWeight: 800 }}>
            {isSkinning ? 'UPHILL TOURING SKIS (SKINS ON)' : 'DOWNHILL SOLID SNOWBOARD'}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Heel Lifter Wire:</span>
          <span style={{ color: '#f59e0b', fontWeight: 800 }}>{heelAngle}° RISER</span>
        </div>
      </div>

      <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
        <button
          onClick={toggleSkinningMode}
          style={{
            flex: 1,
            background: isSkinning ? '#0284c7' : '#a855f7',
            border: 'none',
            color: '#fff',
            padding: '10px',
            borderRadius: '8px',
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          {isSkinning ? '🏂 RIP SKINS & REASSEMBLE BOARD' : '🎿 SPLIT BOARD & ATTACH SKINS'}
        </button>
        <button
          onClick={cycleHeelLifter}
          style={{
            background: '#334155',
            border: 'none',
            color: '#fff',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          🪜 {heelAngle}° RISER
        </button>
      </div>
    </div>
  );
}
