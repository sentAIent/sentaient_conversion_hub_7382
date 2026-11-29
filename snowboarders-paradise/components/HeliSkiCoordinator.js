import React, { useState, useEffect } from 'react';
import { soundEngine } from './SoundEngine';

export const HELI_DROP_ZONES = [
  { id: 'sphinx', name: 'The Sphinx Knife-Edge Ridge', alt: '3,920m', slope: '52° Couloir', difficulty: 'EXTREME' },
  { id: 'silver', name: 'Silver King Avalanche Cirque', alt: '3,650m', slope: '46° Powder Bowl', difficulty: 'PRO' },
  { id: 'shark', name: 'Shark Fin Hanging Glacier', alt: '3,800m', slope: '49° Sérac Spine', difficulty: 'EXPERT' },
];

export function HeliSkiCoordinator() {
  return null; // Logic in HUD & player teleportation
}

export function HeliSkiDropHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedZone, setSelectedZone] = useState(HELI_DROP_ZONES[0]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'h' || e.key === 'H') {
        setIsOpen(prev => {
          const next = !prev;
          if (next) {
            soundEngine.playPilotRadioComms();
            soundEngine.playHeliSpoolDown();
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const confirmDrop = () => {
    soundEngine.playPilotRadioComms();
    soundEngine.playHeliSpoolDown();
    const player = window.playerWorldPos;
    if (player) {
      // Teleport to extreme drop coordinate
      player.x = 25;
      player.z = 760;
      player.y = 850;
      player.speed = 45;
      player.isAirborne = true;
    }
    if (window.setNotification) {
      window.setNotification(`🚁 HELI-DROP CLEARED: "3, 2, 1, DROP!" Touchdown on ${selectedZone.name} (${selectedZone.alt})`);
    }
    setIsOpen(false);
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
      border: '2px solid #eab308',
      borderRadius: '16px',
      padding: '24px 32px',
      color: '#f8fafc',
      fontFamily: 'monospace',
      width: '460px',
      boxShadow: '0 0 40px rgba(234, 179, 8, 0.45)',
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '15px', fontWeight: 900, color: '#eab308', letterSpacing: '1px' }}>
          🚁 HELI-SKI TACTICAL PEAK DROP [H]
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '6px' }}>
        Aviation charter helicopter drop directly onto razor-sharp summit cornices.
      </div>

      {/* LZ Select List */}
      <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {HELI_DROP_ZONES.map((zone) => (
          <button
            key={zone.id}
            onClick={() => setSelectedZone(zone)}
            style={{
              background: selectedZone.id === zone.id ? '#0284c7' : '#1e293b',
              border: selectedZone.id === zone.id ? '1px solid #38bdf8' : '1px solid #334155',
              borderRadius: '8px',
              padding: '10px 14px',
              color: '#fff',
              textAlign: 'left',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: 'pointer'
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: '12px' }}>{zone.name}</div>
              <div style={{ fontSize: '10px', color: '#cbd5e1' }}>{zone.alt} • {zone.slope}</div>
            </div>
            <div style={{ color: '#ef4444', fontWeight: 900, fontSize: '11px' }}>{zone.difficulty}</div>
          </button>
        ))}
      </div>

      <button
        onClick={confirmDrop}
        style={{
          marginTop: '16px',
          background: 'linear-gradient(135deg, #eab308, #ca8a04)',
          border: 'none',
          color: '#0f172a',
          fontWeight: 900,
          padding: '12px',
          borderRadius: '8px',
          cursor: 'pointer',
          width: '100%',
          letterSpacing: '1px'
        }}
      >
        REQUEST IMMEDIATE RIDGETOP SKID DROP [H]
      </button>
    </div>
  );
}
