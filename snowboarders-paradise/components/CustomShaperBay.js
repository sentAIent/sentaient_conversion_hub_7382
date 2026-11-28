import React, { useState, useEffect, useRef } from 'react';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.customShapedBoard = {
    rockerProfile: 'Camber/Rocker Hybrid',
    noseRocker: 15, // mm
    tailRocker: 10, // mm
    sidecutRadius: 7.8, // meters
    taper: 12, // mm
    flexIndex: 7, // 1 to 10
    coreMaterial: 'Bamboo / Paulownia Wood & Carbon Stringers',
    dampingSidewalls: 'Cork & Seamless Urethane',
    // Dynamic physics multipliers
    turnMult: 1.15,
    speedMult: 1.2,
    powderFloat: 1.35,
    edgeHold: 1.25,
  };
}

export function CustomShaperBayHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState(window.customShapedBoard);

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

  const updateConfig = (key, val) => {
    const next = { ...config, [key]: val };
    // Recalculate physics multipliers dynamically
    next.turnMult = (10.0 / next.sidecutRadius) * 0.9;
    next.powderFloat = 1.0 + (next.noseRocker / 30);
    next.speedMult = 1.0 + (next.flexIndex / 35);
    next.edgeHold = 1.0 + (next.flexIndex / 30);

    setConfig(next);
    if (typeof window !== 'undefined') {
      window.customShapedBoard = next;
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
      border: '2px solid #f59e0b',
      borderRadius: '16px',
      padding: '24px 32px',
      color: '#f8fafc',
      fontFamily: 'monospace',
      width: '460px',
      boxShadow: '0 0 40px rgba(245, 158, 11, 0.45)',
      pointerEvents: 'auto',
      display: 'flex',
      flexDirection: 'column',
      gap: '14px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '15px', fontWeight: 900, color: '#f59e0b', letterSpacing: '1px' }}>
          🪵 CUSTOM SNOWBOARD SHAPER WORKSHOP
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <div style={{ fontSize: '11px', color: '#94a3b8' }}>
        Craft bespoke geometries, camber profiles, and exotic carbon cores. Board dynamics immediately modify mountain physics.
      </div>

      {/* Sliders */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Nose Float Rocker:</span>
            <span style={{ color: '#38bdf8' }}>{config.noseRocker} mm</span>
          </div>
          <input
            type="range"
            min="0"
            max="30"
            value={config.noseRocker}
            onChange={(e) => updateConfig('noseRocker', parseFloat(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Sidecut Turning Radius:</span>
            <span style={{ color: '#22c55e' }}>{config.sidecutRadius.toFixed(1)} m</span>
          </div>
          <input
            type="range"
            min="6.0"
            max="11.0"
            step="0.2"
            value={config.sidecutRadius}
            onChange={(e) => updateConfig('sidecutRadius', parseFloat(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Core Stiffness Flex Index (1-10):</span>
            <span style={{ color: '#eab308' }}>{config.flexIndex} / 10</span>
          </div>
          <input
            type="range"
            min="1"
            max="10"
            value={config.flexIndex}
            onChange={(e) => updateConfig('flexIndex', parseInt(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {/* Dynamic Physics Matrix */}
      <div style={{
        background: '#1e293b',
        borderRadius: '8px',
        padding: '10px 14px',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '6px',
        fontSize: '11px'
      }}>
        <div>Powder Float: <span style={{ color: '#38bdf8' }}>+{( (config.powderFloat - 1) * 100 ).toFixed(0)}%</span></div>
        <div>Turn Snap: <span style={{ color: '#22c55e' }}>+{( (config.turnMult - 1) * 100 ).toFixed(0)}%</span></div>
        <div>Ice Edge Grip: <span style={{ color: '#eab308' }}>+{( (config.edgeHold - 1) * 100 ).toFixed(0)}%</span></div>
        <div>Speed Glide: <span style={{ color: '#ec4899' }}>+{( (config.speedMult - 1) * 100 ).toFixed(0)}%</span></div>
      </div>

      <button
        onClick={() => {
          soundEngine.playSnowShovel();
          setIsOpen(false);
          if (window.setNotification) {
            window.setNotification("🏂 CUSTOM BOARD LAMINATED & MOUNTED! Board physics live on mountain");
          }
        }}
        style={{
          background: 'linear-gradient(135deg, #f59e0b, #d97706)',
          border: 'none',
          color: '#0f172a',
          fontWeight: 900,
          padding: '10px',
          borderRadius: '8px',
          cursor: 'pointer',
          letterSpacing: '1px'
        }}
      >
        TEST RIDE CUSTOM SHAPE ON MOUNTAIN [U]
      </button>
    </div>
  );
}
