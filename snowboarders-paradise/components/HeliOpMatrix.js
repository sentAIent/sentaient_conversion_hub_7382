import React, { useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from './SoundEngine';

export const HELI_DROPS = [
  { id: 'spine_wall', name: 'The Spine Wall', region: 'Alaska Apex', alt: 3850, slope: 56, risk: 'HIGH', pos: { x: -80, y: 560, z: 820 } },
  { id: 'cosmiques', name: 'Couloir des Cosmiques', region: 'Chamonix Aiguille', alt: 3600, slope: 54, risk: 'EXTREME', pos: { x: 60, y: 510, z: 790 } },
  { id: 'sharks_fin', name: "The Shark's Fin", region: 'Himalayas Apex', alt: 4400, slope: 58, risk: 'EXTREME', pos: { x: 0, y: 620, z: 920 } },
  { id: 'widowmaker', name: 'Widowmaker Peak', region: 'Whistler Alpine', alt: 2900, slope: 50, risk: 'MODERATE', pos: { x: -120, y: 460, z: 680 } },
  { id: 'corbets', name: "Corbet's Abyss", region: 'Jackson Hole', alt: 3180, slope: 55, risk: 'HIGH', pos: { x: 90, y: 480, z: 730 } },
  { id: 'matterhorn_face', name: 'Matterhorn North Face', region: 'Zermatt Glacier', alt: 4150, slope: 57, risk: 'EXTREME', pos: { x: -50, y: 590, z: 850 } },
  { id: 'yotei_rim', name: 'Yotei Crater Rim', region: 'Hokkaido Volcano', alt: 1898, slope: 46, risk: 'LOW', pos: { x: 40, y: 420, z: 640 } },
  { id: 'andes_ridge', name: 'Andes Razor Ridge', region: 'Portillo Crest', alt: 3350, slope: 52, risk: 'HIGH', pos: { x: -100, y: 530, z: 810 } },
  { id: 'dolomite_sella', name: 'Sella Couloir', region: 'Cortina Dolomites', alt: 2950, slope: 51, risk: 'MODERATE', pos: { x: 110, y: 450, z: 700 } },
  { id: 'fjord_spine', name: 'Fjord Spine Plunge', region: 'Norway Arctic', alt: 1450, slope: 53, risk: 'HIGH', pos: { x: -70, y: 490, z: 760 } },
  { id: 'southern_alps', name: 'Southern Alps Ridge', region: 'Treble Cone NZ', alt: 2088, slope: 49, risk: 'MODERATE', pos: { x: 30, y: 470, z: 720 } },
  { id: 'baker_plunge', name: 'Mt. Baker Peak Plunge', region: 'Cascade Range', alt: 3286, slope: 52, risk: 'HIGH', pos: { x: 0, y: 540, z: 800 } }
];

export function HeliOpMatrix({ onExecuteDrop }) {
  // 3D Scene helper if needed (markers/flags)
  return null;
}

// 2D Tactical Heli-Op Matrix Modal
export function HeliDropHUD({ isOpen = false, onClose = () => {}, onSelectDrop = () => {} }) {
  const [selectedId, setSelectedId] = useState('spine_wall');
  const [countdown, setCountdown] = useState(null);

  if (!isOpen) return null;

  const currentDrop = HELI_DROPS.find(d => d.id === selectedId) || HELI_DROPS[0];

  const handleTriggerDrop = () => {
    soundEngine.playHeliRidgeWash();
    soundEngine.playFWTStartBeeps?.();
    setCountdown(3);

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setCountdown(null);
          // Teleport player
          if (typeof window !== 'undefined' && window.playerWorldPos) {
            window.playerWorldPos.x = currentDrop.pos.x;
            window.playerWorldPos.y = currentDrop.pos.y;
            window.playerWorldPos.z = currentDrop.pos.z;
            if (window.addPoints) window.addPoints(3500);
          }
          onSelectDrop(currentDrop);
          onClose();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(3, 7, 18, 0.88)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      <div
        style={{
          width: 760,
          maxWidth: '94vw',
          maxHeight: '90vh',
          backgroundColor: '#0a0a0c',
          border: '2px solid #ef4444',
          borderRadius: 24,
          padding: 24,
          color: '#f8fafc',
          boxShadow: '0 25px 60px rgba(0,0,0,0.9), 0 0 35px rgba(239, 68, 68, 0.35)',
          overflowY: 'auto'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 24 }}>🚁</span>
            <div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#ef4444', letterSpacing: '0.05em' }}>
                EUROCOPTER B3 HELI-OP SUMMIT MATRIX
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                12 Remote Backcountry Peak Drops • Extreme One-Skid Ridge Hover Access
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              fontSize: 22,
              cursor: 'pointer'
            }}
          >
            ✕
          </button>
        </div>

        {/* Drop Details Banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(15, 23, 42, 0.8))',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: 16,
            padding: 16,
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <div style={{ fontSize: 18, fontWeight: 900, color: '#ffffff' }}>
              {currentDrop.name}
            </div>
            <div style={{ fontSize: 12, color: '#38bdf8', fontWeight: 700 }}>
              {currentDrop.region} • {currentDrop.alt}m Elevation
            </div>
          </div>

          <div style={{ display: 'flex', gap: 14 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>SLOPE GRADIENT</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#f59e0b' }}>{currentDrop.slope}°</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>AVALANCHE RISK</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: currentDrop.risk === 'EXTREME' ? '#ef4444' : '#f59e0b' }}>
                {currentDrop.risk}
              </div>
            </div>
          </div>
        </div>

        {/* 12-Drop Coordinates Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            marginBottom: 18
          }}
        >
          {HELI_DROPS.map((drop) => {
            const isActive = selectedId === drop.id;
            return (
              <div
                key={drop.id}
                onClick={() => setSelectedId(drop.id)}
                style={{
                  background: isActive ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255,255,255,0.04)',
                  border: '1px solid ' + (isActive ? '#ef4444' : 'rgba(255,255,255,0.1)'),
                  borderRadius: 10,
                  padding: 10,
                  cursor: 'pointer'
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 900, color: '#fff', marginBottom: 2 }}>
                  {drop.name}
                </div>
                <div style={{ fontSize: 10, color: '#38bdf8' }}>
                  {drop.region}
                </div>
                <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 4 }}>
                  {drop.alt}m • {drop.slope}° Pitch
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Button / Countdown */}
        <button
          onClick={handleTriggerDrop}
          disabled={countdown !== null}
          style={{
            width: '100%',
            padding: 14,
            borderRadius: 12,
            border: 'none',
            background: countdown ? '#334155' : 'linear-gradient(135deg, #ef4444, #b91c1c)',
            color: '#ffffff',
            fontWeight: 900,
            fontSize: 13,
            cursor: countdown ? 'default' : 'pointer',
            boxShadow: '0 6px 20px rgba(239, 68, 68, 0.4)'
          }}
        >
          {countdown !== null
            ? `ROTOR WASH CLEARING: DROPPING IN ${countdown}...`
            : `INITIATE ONE-SKID RIDGE DROP: ${currentDrop.name.toUpperCase()} (+3,500 PTS)`}
        </button>
      </div>
    </div>
  );
}
