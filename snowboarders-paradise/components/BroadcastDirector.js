import React, { useState, useEffect } from 'react';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isBroadcastCamActive = false;
  window.broadcastCamIndex = 0;
}

export const BROADCAST_CAMERAS = [
  { id: 'cable', name: 'Cable-Cam Overhead Wire Sweep', icon: '📹' },
  { id: 'tower', name: 'Long-Lens Slopestyle Tower Zoom', icon: '🔭' },
  { id: 'cineflex', name: 'Helicopter Cineflex 4K Gyro', icon: '🚁' },
  { id: 'crowd', name: 'Crowd Arena Rail Spectator POV', icon: '👥' },
  { id: 'fisheye', name: 'Low-Angle Powder Spray Fisheye', icon: '🐟' },
  { id: 'fpv_orbit', name: 'Acrobatic FPV 360° Orbit Drone', icon: '🛸' },
];

export function BroadcastDirector() {
  return null; // Logic in HUD & Player camera updates
}

export function BroadcastDirectorHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [camIdx, setCamIdx] = useState(0);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'v' || e.key === 'V') {
        setIsOpen(prev => {
          const next = !prev;
          if (next) soundEngine.playBroadcastBeep();
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const switchCam = (idx) => {
    setCamIdx(idx);
    soundEngine.playCameraShutter();
    if (typeof window !== 'undefined') {
      window.isBroadcastCamActive = true;
      window.broadcastCamIndex = idx;
    }
    if (window.setNotification) {
      window.setNotification(`📺 BROADCAST CAM SWITCHED: Feed ${idx + 1} • ${BROADCAST_CAMERAS[idx].name}`);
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
      border: '2px solid #ef4444',
      borderRadius: '16px',
      padding: '24px 32px',
      color: '#f8fafc',
      fontFamily: 'monospace',
      width: '460px',
      boxShadow: '0 0 40px rgba(239, 68, 68, 0.45)',
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 10px #ef4444' }} />
          <div style={{ fontSize: '15px', fontWeight: 900, color: '#ef4444', letterSpacing: '1px' }}>
            LIVE TV BROADCAST DIRECTOR [V]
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
        Switch between 6 professional televised broadcast camera feeds in real time.
      </div>

      {/* Camera Selection Grid */}
      <div style={{ marginTop: '14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {BROADCAST_CAMERAS.map((cam, idx) => (
          <button
            key={cam.id}
            onClick={() => switchCam(idx)}
            style={{
              background: camIdx === idx ? 'linear-gradient(135deg, #ef4444, #dc2626)' : '#1e293b',
              border: camIdx === idx ? '1px solid #fca5a5' : '1px solid #334155',
              borderRadius: '8px',
              padding: '10px 12px',
              color: '#fff',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              textAlign: 'left',
              cursor: 'pointer'
            }}
          >
            <div style={{ fontSize: '16px' }}>{cam.icon}</div>
            <div style={{ fontSize: '11px', fontWeight: 800 }}>FEED 0{idx + 1}</div>
            <div style={{ fontSize: '10px', color: camIdx === idx ? '#fee2e2' : '#94a3b8' }}>{cam.name}</div>
          </button>
        ))}
      </div>

      <div style={{ marginTop: '12px', textAlign: 'center', fontSize: '11px', color: '#64748b' }}>
        On-Air Lower-Third Graphics & Speed Radar Active
      </div>
    </div>
  );
}
