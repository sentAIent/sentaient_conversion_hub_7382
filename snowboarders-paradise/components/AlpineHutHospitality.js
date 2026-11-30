import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

export function AlpineHutHospitality() {
  const hutPos = useMemo(() => ({ x: -25, z: 380 }), []);
  const groundY = getTerrainHeight(hutPos.x, hutPos.z);

  return (
    <group position={[hutPos.x, groundY, hutPos.z]}>
      {/* 1. Swiss Alpine Granite & Timber Mountain Refuge (Cabane) */}
      <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.5, 4.4, 9.5]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>
      {/* Pitched Snow-Loaded Timber Roof */}
      <mesh position={[0, 4.8, 0]} rotation={[0, 0, 0]}>
        <coneGeometry args={[6.2, 2.2, 4]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </mesh>
      {/* High-Altitude Chimney Pipe with Warm Embers */}
      <mesh position={[2.2, 5.8, 1.2]}>
        <cylinderGeometry args={[0.25, 0.25, 1.8, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} />
      </mesh>
      {/* Cozy Warm Amber Window Glow */}
      <mesh position={[0, 2.2, 4.8]}>
        <planeGeometry args={[1.6, 1.2]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>
      <pointLight position={[0, 2.2, 5.0]} color="#f59e0b" intensity={3.0} distance={15} />

      {/* 2. Cast-Iron Fondue Cauldron on Porch Table */}
      <group position={[2.8, 0.8, 4.2]}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.35, 0.25, 0.4, 10]} />
          <meshStandardMaterial color="#111111" metalness={0.9} />
        </mesh>
        {/* Bubbling Gruyère Cheese Surface */}
        <mesh position={[0, 0.58, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.32, 12]} />
          <meshStandardMaterial color="#fef08a" roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

// 2D Alpine Hut Hospitality HUD
export function AlpineHutHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [guestEntries, setGuestEntries] = useState([
    { name: 'Jeremy Jones', msg: 'First tracks down the spines at 06:00. Untouched blower.' },
    { name: 'Travis Rice', msg: 'Pillows are stacked on the leeward ridge. Massive pop.' },
  ]);
  const [customMsg, setCustomMsg] = useState('');

  useEffect(() => {
    window.toggleAlpineHut = () => setIsOpen(prev => !prev);
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if ((e.key === 'h' || e.key === 'H') && e.shiftKey) {
        // Toggle Refuge HUD
        setIsOpen(prev => {
          const next = !prev;
          if (next) soundEngine.playFondueBubble();
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      delete window.toggleAlpineHut;
    };
  }, []);

  const feastFondue = () => {
    soundEngine.playFondueBubble();
    if (typeof window !== 'undefined' && window.playerWaxBuff) {
      window.playerWaxBuff.staminaRecovery = 2.0;
    }
    if (window.setNotification) {
      window.setNotification("🫕 FONDUE FEAST CONSUMED: 100% Core warmth restored! +200% Stamina regeneration buff active");
    }
  };

  const signRegister = () => {
    if (!customMsg.trim()) return;
    soundEngine.playGuestbookPen();
    setGuestEntries(prev => [...prev, { name: 'Pro Rider', msg: customMsg }]);
    setCustomMsg('');
    if (window.setNotification) {
      window.setNotification("📖 SUMMIT LOGBOOK SIGNED: Historic callsign preserved in high refuge register");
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
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '15px', fontWeight: 900, color: '#f59e0b', letterSpacing: '1px' }}>
          🏔️ CABANE DE HAUTE COIRE REFUGE [H]
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '6px' }}>
        Historic 2,850m Swiss stone refuge. Hearth hospitality, hot Gruyère fondue, and summit logbook.
      </div>

      <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
        <button
          onClick={feastFondue}
          style={{
            flex: 1,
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
          🫕 FEAST ON FONDUE & SPICED WINE
        </button>
      </div>

      {/* Guest Logbook */}
      <div style={{ marginTop: '14px', background: '#1e293b', borderRadius: '10px', padding: '12px' }}>
        <div style={{ fontSize: '11px', fontWeight: 800, color: '#f59e0b' }}>LEATHER-BOUND SUMMIT LOGBOOK</div>
        <div style={{ maxHeight: '110px', overflowY: 'auto', marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {guestEntries.map((e, idx) => (
            <div key={idx} style={{ fontSize: '11px', borderBottom: '1px solid #334155', paddingBottom: '3px' }}>
              <span style={{ color: '#38bdf8', fontWeight: 700 }}>{e.name}: </span>
              <span style={{ color: '#cbd5e1' }}>"{e.msg}"</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '8px', display: 'flex', gap: '6px' }}>
          <input
            type="text"
            placeholder="Sign logbook with message..."
            value={customMsg}
            onChange={(e) => setCustomMsg(e.target.value)}
            style={{
              flex: 1,
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '6px',
              padding: '6px 10px',
              color: '#fff',
              fontSize: '11px'
            }}
          />
          <button
            onClick={signRegister}
            style={{
              background: '#0284c7',
              border: 'none',
              color: '#fff',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            SIGN
          </button>
        </div>
      </div>
    </div>
  );
}
