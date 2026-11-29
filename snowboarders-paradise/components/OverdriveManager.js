import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';

// Global Overdrive State
if (typeof window !== 'undefined') {
  if (typeof window.overdriveMeter === 'undefined') {
    window.overdriveMeter = 0; // 0 to 100
  }
  if (typeof window.isOverdriveActive === 'undefined') {
    window.isOverdriveActive = false;
  }
  if (typeof window.overdriveTimer === 'undefined') {
    window.overdriveTimer = 0;
  }
}

export const UBER_TRICKS = [
  { name: 'THE FLYING SWISS', points: 4500, key: '1 / [U+J]' },
  { name: 'SNOWBOARD GUILLOTINE', points: 5000, key: '2 / [U+K]' },
  { name: 'MATRIX FLOAT', points: 6000, key: '3 / [U+L]' }
];

export function addOverdrivePoints(points) {
  if (typeof window === 'undefined') return;
  if (window.isOverdriveActive) return; // Already maxed and active

  window.overdriveMeter = Math.min(100, (window.overdriveMeter || 0) + points);
  if (window.overdriveMeter >= 100 && !window.isOverdriveActive) {
    activateOverdrive();
  }
}

export function activateOverdrive() {
  if (typeof window === 'undefined') return;
  window.isOverdriveActive = true;
  window.overdriveTimer = 15.0; // 15 seconds duration
  SoundEngine.playOverdriveSurge();
}

/**
 * 3D Overdrive Trail & Aura FX mounted inside the Canvas
 */
export function OverdriveManager() {
  const trailPointsRef = useRef([]);
  const lineMeshRef = useRef();
  const auraRef = useRef();

  useFrame((state, delta) => {
    // Decay timer when active
    if (window.isOverdriveActive) {
      window.overdriveTimer = Math.max(0, (window.overdriveTimer || 0) - delta);
      window.overdriveMeter = (window.overdriveTimer / 15.0) * 100;
      if (window.overdriveTimer <= 0) {
        window.isOverdriveActive = false;
        window.overdriveMeter = 0;
      }
    }

    // Follow player position if active
    if (window.isOverdriveActive && window.playerPos) {
      if (auraRef.current) {
        auraRef.current.position.set(window.playerPos.x, window.playerPos.y + 0.5, window.playerPos.z);
        auraRef.current.rotation.y += delta * 4;
        const scale = 1.0 + Math.sin(state.clock.elapsedTime * 12) * 0.15;
        auraRef.current.scale.set(scale, scale, scale);
      }
    }
  });

  return (
    <group>
      {/* Radiant Electric Blue / Magenta Aura Ring when in Overdrive */}
      <mesh ref={auraRef} visible={Boolean(typeof window !== 'undefined' && window.isOverdriveActive)}>
        <torusGeometry args={[1.6, 0.08, 8, 24]} />
        <meshBasicMaterial color="#06b6d4" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

/**
 * 2D Flaming SSX Tricky Adrenaline Bar HUD
 */
export function OverdriveHUD() {
  const [meter, setMeter] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [activeUberTrick, setActiveUberTrick] = useState(null);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window !== 'undefined') {
        setMeter(window.overdriveMeter || 0);
        setIsActive(Boolean(window.isOverdriveActive));
        setActiveUberTrick(window.currentUberTrick || null);
      }
    }, 60);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{
      position: 'fixed',
      bottom: '36px',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      zIndex: 9999,
      pointerEvents: 'none',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Active Uber Trick Announcement Banner */}
      {activeUberTrick && (
        <div style={{
          marginBottom: '10px',
          background: 'linear-gradient(90deg, #ec4899, #8b5cf6, #06b6d4)',
          color: '#ffffff',
          padding: '6px 24px',
          borderRadius: '999px',
          fontWeight: 900,
          fontSize: '18px',
          letterSpacing: '2px',
          boxShadow: '0 0 25px rgba(236, 72, 153, 0.8)',
          textShadow: '0 2px 4px rgba(0,0,0,0.5)',
          animation: 'pulse 0.5s infinite alternate'
        }}>
          🔥 UBER TRICK: {activeUberTrick} 🔥
        </div>
      )}

      {/* Main SSX Adrenaline Meter Bar */}
      <div style={{
        width: '380px',
        maxWidth: '85vw',
        background: 'rgba(15, 23, 42, 0.85)',
        border: isActive ? '2px solid #ec4899' : '1px solid rgba(255,255,255,0.2)',
        borderRadius: '12px',
        padding: '6px 12px 10px',
        boxShadow: isActive ? '0 0 30px rgba(236, 72, 153, 0.6), inset 0 0 15px rgba(236, 72, 153, 0.4)' : '0 4px 20px rgba(0,0,0,0.5)',
        backdropFilter: 'blur(8px)',
        transition: 'all 0.3s ease'
      }}>
        {/* Label and Status */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '4px'
        }}>
          <span style={{
            fontSize: '11px',
            fontWeight: 900,
            letterSpacing: '1.5px',
            color: isActive ? '#f43f5e' : '#38bdf8',
            textTransform: 'uppercase'
          }}>
            {isActive ? '⚡ SSX OVERDRIVE ACTIVATED (1.5x Multiplier) ⚡' : 'ADRENALINE FLOW METER'}
          </span>
          <span style={{
            fontSize: '12px',
            fontWeight: 800,
            color: isActive ? '#fb7185' : '#94a3b8'
          }}>
            {isActive ? `${Math.ceil(window.overdriveTimer || 0)}s` : `${Math.round(meter)}%`}
          </span>
        </div>

        {/* Progress Fill Container */}
        <div style={{
          width: '100%',
          height: '14px',
          background: 'rgba(0,0,0,0.6)',
          borderRadius: '7px',
          overflow: 'hidden',
          position: 'relative'
        }}>
          <div style={{
            width: `${meter}%`,
            height: '100%',
            background: isActive
              ? 'linear-gradient(90deg, #f43f5e, #ec4899, #a855f7, #06b6d4)'
              : 'linear-gradient(90deg, #0284c7, #38bdf8, #818cf8)',
            borderRadius: '7px',
            transition: 'width 0.1s linear',
            boxShadow: isActive ? '0 0 15px #f43f5e' : 'none'
          }} />
        </div>

        {/* Uber Trick Hints when Active */}
        {isActive && (
          <div style={{
            display: 'flex',
            justifyContent: 'space-around',
            marginTop: '6px',
            fontSize: '9px',
            fontWeight: 700,
            color: '#e2e8f0',
            letterSpacing: '0.5px'
          }}>
            <span>[1] FLYING SWISS (+4.5k)</span>
            <span>•</span>
            <span>[2] GUILLOTINE (+5.0k)</span>
            <span>•</span>
            <span>[3] MATRIX FLOAT (+6.0k)</span>
          </div>
        )}
      </div>
    </div>
  );
}
