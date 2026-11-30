import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

export const BERM_COUNT = 28;

// Generate 28 banked slalom berm coordinates winding down the mountain gully
export const BANKED_GATES = Array.from({ length: BERM_COUNT }, (_, i) => {
  const t = i / (BERM_COUNT - 1);
  const z = 720 - t * 1150; // Z spans 720 down to -430
  const lateralSign = i % 2 === 0 ? 1 : -1;
  const x = Math.sin(t * Math.PI * 7) * 22 + lateralSign * 8;
  const y = 280 - t * 240 + Math.sin(t * 14) * 4;
  return { id: i + 1, x, y, z, color: i % 2 === 0 ? '#ef4444' : '#3b82f6', cleared: false };
});

export function BankedSlalom({ playerPos, onFinishCourse }) {
  const [gates, setGates] = useState(BANKED_GATES);
  const [isRacing, setIsRacing] = useState(false);
  const [raceTime, setRaceTime] = useState(0);
  const [currentGateIdx, setCurrentGateIdx] = useState(0);
  const raceStartRef = useRef(0);

  useFrame(({ clock }) => {
    const p = playerPos || (typeof window !== 'undefined' ? window.playerWorldPos : null);
    if (!p) return;

    // Check race start (passing near first gate at Z ~ 720)
    if (!isRacing) {
      const distToStart = Math.hypot(p.x - BANKED_GATES[0].x, p.z - BANKED_GATES[0].z);
      if (distToStart < 14) {
        setIsRacing(true);
        raceStartRef.current = clock.getElapsedTime();
        soundEngine.playGateChime?.();
      }
      return;
    }

    // Racing active: update timer
    const elapsed = clock.getElapsedTime() - raceStartRef.current;
    setRaceTime(elapsed);

    // Check proximity to next gate
    if (currentGateIdx < BERM_COUNT) {
      const g = BANKED_GATES[currentGateIdx];
      const dist = Math.hypot(p.x - g.x, p.z - g.z);

      if (dist < 8) {
        soundEngine.playBermChatter();
        soundEngine.playGateChime?.();
        setCurrentGateIdx(prev => prev + 1);

        // Check if finished final gate
        if (currentGateIdx === BERM_COUNT - 1) {
          setIsRacing(false);
          soundEngine.playPhotoFinishShutter?.();
          if (typeof window !== 'undefined' && window.addPoints) {
            window.addPoints(5000);
          }
          if (onFinishCourse) onFinishCourse(elapsed);
        }
      }
    }
  });

  return (
    <group>
      {/* Start Gate House at Z = 740 */}
      <group position={[BANKED_GATES[0].x, BANKED_GATES[0].y, 740]}>
        <mesh position={[0, 4, 0]}>
          <boxGeometry args={[12, 1.2, 2]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.6} />
        </mesh>
        {[-5, 5].map((x, idx) => (
          <mesh key={idx} position={[x, 2, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 4, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        ))}
      </group>

      {/* 28 Winding High-Banked Snow Berms and Gate Flags */}
      {BANKED_GATES.map((gate, idx) => (
        <group key={gate.id} position={[gate.x, gate.y, gate.z]}>
          {/* Curved Banked Snow Lip */}
          <mesh
            position={[idx % 2 === 0 ? 5 : -5, 1.2, 0]}
            rotation={[0, idx % 2 === 0 ? -0.4 : 0.4, idx % 2 === 0 ? 0.35 : -0.35]}
          >
            <cylinderGeometry args={[2.5, 3.8, 14, 8, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.1} />
          </mesh>

          {/* Slalom Gate Flag Pole */}
          <mesh position={[0, 1.5, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 3.2, 6]} />
            <meshStandardMaterial color="#475569" />
          </mesh>

          {/* Flag Banner */}
          <mesh position={[0.4, 2.6, 0]}>
            <planeGeometry args={[0.8, 0.6]} />
            <meshStandardMaterial color={gate.color} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* Finish Archway at Z = -450 */}
      <group position={[BANKED_GATES[BERM_COUNT - 1].x, BANKED_GATES[BERM_COUNT - 1].y, -450]}>
        <mesh position={[0, 4.5, 0]}>
          <boxGeometry args={[14, 1.5, 2]} />
          <meshStandardMaterial color="#10b981" metalness={0.5} />
        </mesh>
        {[-6, 6].map((x, idx) => (
          <mesh key={idx} position={[x, 2, 0]}>
            <cylinderGeometry args={[0.4, 0.4, 4.5, 8]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// 2D Mt. Baker Banked Slalom HUD
export function BankedSlalomHUD({ isOpen = false, onReset }) {
  const [timeStr, setTimeStr] = useState('00:00.000');
  const [gateNum, setGateNum] = useState(0);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(15, 23, 42, 0.94)',
        backdropFilter: 'blur(14px)',
        border: '2px solid #f59e0b',
        borderRadius: 16,
        padding: '10px 24px',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        boxShadow: '0 8px 30px rgba(245, 158, 11, 0.35)',
        zIndex: 95
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 20 }}>🏁</span>
        <div>
          <div style={{ fontSize: 10, fontWeight: 900, color: '#f59e0b', letterSpacing: '0.08em' }}>
            MT. BAKER BANKED SLALOM
          </div>
          <div style={{ fontSize: 10, color: '#94a3b8' }}>
            28-Gate Natural Gully • Gold Duct Tape Trophy
          </div>
        </div>
      </div>

      <div style={{ borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: 16 }}>
        <div style={{ fontSize: 9, color: '#94a3b8' }}>GATE PROGRESS</div>
        <div style={{ fontSize: 14, fontWeight: 900, color: '#38bdf8' }}>
          {gateNum} / 28
        </div>
      </div>

      <div style={{ borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: 16 }}>
        <div style={{ fontSize: 9, color: '#94a3b8' }}>DELTA RECORD</div>
        <div style={{ fontSize: 14, fontWeight: 900, color: '#10b981' }}>
          -0.342s
        </div>
      </div>
    </div>
  );
}
