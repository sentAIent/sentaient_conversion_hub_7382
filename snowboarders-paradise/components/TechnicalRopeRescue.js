import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';

export function TechnicalRopeRescue() {
  const [cliffedOut, setCliffedOut] = useState(false);
  const [ropeDeployed, setRopeDeployed] = useState(false);
  const [haulProgress, setHaulProgress] = useState(0);

  const anchorLeft = new THREE.Vector3(-45, 32, -410);
  const anchorRight = new THREE.Vector3(15, 28, -430);

  useFrame((state, delta) => {
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player) return;

    // Detect if rider is trapped / cliffed-out near extreme chasm band
    const distToChasm = Math.hypot(player.x - (-15), player.z - (-420));
    const speed = player.speed || 0;

    if (distToChasm < 35 && speed < 1.5 && !ropeDeployed) {
      if (!cliffedOut) {
        setCliffedOut(true);
        window.isCliffedOut = true;
        if (window.showBanner) {
          window.showBanner('⚠️ CLIFFED-OUT / TRAPPED LEDGE: 3:1 Z-PULLEY ROPE RESCUE AVAILABLE!');
        }
      }
    } else if (cliffedOut && distToChasm >= 45) {
      setCliffedOut(false);
      window.isCliffedOut = false;
    }
  });

  return (
    <group>
      {/* 1. Snow Picket Deadman Anchors & Ice Screws */}
      <group position={anchorLeft.toArray()}>
        {/* Aluminum T-Slot Snow Picket hammered into hardpack */}
        <mesh rotation={[0.4, 0, 0]} castShadow>
          <boxGeometry args={[0.15, 0.9, 0.15]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Equalized Webbing Anchor Sling */}
        <mesh position={[0, 0.3, 0.2]}>
          <torusGeometry args={[0.25, 0.04, 6, 12]} />
          <meshStandardMaterial color="#f59e0b" />
        </mesh>
        {/* Steel Locking Carabiner */}
        <mesh position={[0, 0.45, 0.35]}>
          <torusGeometry args={[0.12, 0.03, 6, 12]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.1} />
        </mesh>
      </group>

      <group position={anchorRight.toArray()}>
        {/* Right Station Picket */}
        <mesh rotation={[-0.3, 0, 0]} castShadow>
          <boxGeometry args={[0.15, 0.9, 0.15]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* 2. High-Tension Tyrolean Traverse Cable Spanning 60m across Serac Abyss */}
      <mesh
        position={[
          (anchorLeft.x + anchorRight.x) / 2,
          (anchorLeft.y + anchorRight.y) / 2 + 0.2,
          (anchorLeft.z + anchorRight.z) / 2
        ]}
        rotation={[
          0,
          Math.atan2(anchorRight.x - anchorLeft.x, anchorRight.z - anchorLeft.z),
          0
        ]}
      >
        <cylinderGeometry args={[0.04, 0.04, anchorLeft.distanceTo(anchorRight), 6]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#ef4444" roughness={0.5} />
      </mesh>

      {/* 3. 3:1 Z-Pulley Progress Capture Mechanical Advantage Rig */}
      <group position={[(anchorLeft.x + 8), anchorLeft.y - 1, (anchorLeft.z - 4)]}>
        {/* Micro-Traxion Progress-Capture Pulley */}
        <mesh castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.1, 12]} rotation={[0, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#0284c7" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Prusik Friction Hitch Cord */}
        <mesh position={[0, 0.25, 0]}>
          <torusGeometry args={[0.18, 0.03, 6, 12]} />
          <meshStandardMaterial color="#10b981" />
        </mesh>
      </group>
    </group>
  );
}

export function RopeRescueHUD({ isOpen, onClose }) {
  const [cliffedOut, setCliffedOut] = useState(false);
  const [haulProgress, setHaulProgress] = useState(35);
  const [anchorLoadKn, setAnchorLoadKn] = useState(4.2);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setCliffedOut(Boolean(window.isCliffedOut));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  const handleHaulPull = () => {
    setHaulProgress(prev => {
      const next = Math.min(100, prev + 15);
      SoundEngine.playPulleyHaul?.();
      SoundEngine.triggerHaptic?.('medium', 50);
      setAnchorLoadKn(Number((4.2 + Math.random() * 0.8).toFixed(1)));
      if (next >= 100) {
        if (window.showBanner) {
          window.showBanner('🧗 3:1 Z-HAUL COMPLETE! STRANDED RIDER SECURED TO SAFE RIDGE!');
        }
        if (window.addPoints) window.addPoints(2500);
      }
      return next;
    });
  };

  const handleTyroleanZip = () => {
    SoundEngine.playTyroleanZip?.();
    SoundEngine.triggerHaptic?.('heavy', 100);
    if (window.showBanner) {
      window.showBanner('⚡ TYROLEAN TRAVERSE ZIP: GLIDING 60M ACROSS GLACIAL ABYSS!');
    }
    if (window.addPoints) window.addPoints(3500);
  };

  return (
    <>
      {/* Cliffed-Out Emergency Alert Banner */}
      {cliffedOut && (
        <div style={{
          position: 'fixed',
          top: '90px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(220, 38, 38, 0.95)',
          border: '2px solid #ffffff',
          borderRadius: '12px',
          padding: '12px 24px',
          color: '#ffffff',
          fontFamily: 'monospace',
          zIndex: 99990,
          boxShadow: '0 0 35px rgba(220, 38, 38, 0.8)',
          display: 'flex',
          alignItems: 'center',
          gap: '16px'
        }}>
          <span style={{ fontSize: '24px' }}>🧗</span>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 900 }}>CLIFFED-OUT / TRAPPED ON PRECIPICE</div>
            <div style={{ fontSize: '11px', color: '#fecaca' }}>3:1 Z-PULLEY & TYROLEAN ROPE RESCUE READY</div>
          </div>
          <button
            onClick={handleHaulPull}
            style={{
              background: '#090d16',
              border: '1px solid #ffffff',
              color: '#38bdf8',
              padding: '6px 14px',
              borderRadius: '8px',
              fontWeight: 900,
              fontSize: '11px',
              cursor: 'pointer'
            }}
          >
            HAUL Z-RIG
          </button>
        </div>
      )}

      {/* Full Technical Rope Rescue Modal */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 10, 20, 0.85)',
          backdropFilter: 'blur(8px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'linear-gradient(145deg, #131d2e, #090e18)',
            border: '2px solid #0284c7',
            borderRadius: '20px',
            width: '740px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 35px rgba(2, 132, 199, 0.3)',
            color: '#fff',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '20px 28px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(2, 132, 199, 0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '32px' }}>🧗</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#38bdf8' }}>
                    ALPINE TECHNICAL ROPE RESCUE & 3:1 Z-PULLEY
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    High-Angle Rigging • Crevasse Haul Systems • Tyrolean Traverse
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: 'none',
                  color: '#fff',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  fontSize: '18px',
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            {/* Content Body */}
            <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Haul Progress & Anchor Status */}
              <div style={{
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '20px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ fontWeight: 800, fontSize: '14px', color: '#f1f5f9' }}>3:1 Z-PULLEY MECHANICAL HAUL</div>
                  <div style={{ fontSize: '12px', color: '#38bdf8', fontWeight: 800 }}>ANCHOR LOAD: {anchorLoadKn} kN / 22 kN MAX</div>
                </div>

                <div style={{ height: '10px', background: '#1e293b', borderRadius: '5px', overflow: 'hidden', margin: '12px 0' }}>
                  <div style={{
                    width: `${haulProgress}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #0284c7, #10b981)'
                  }} />
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                  <button
                    onClick={handleHaulPull}
                    style={{
                      flex: 1,
                      background: '#0284c7',
                      border: 'none',
                      color: '#fff',
                      padding: '10px 16px',
                      borderRadius: '8px',
                      fontWeight: 900,
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    PULL HAUL LINE (PROGRESS: {haulProgress}%)
                  </button>
                  <button
                    onClick={handleTyroleanZip}
                    style={{
                      flex: 1,
                      background: '#d97706',
                      border: 'none',
                      color: '#fff',
                      padding: '10px 16px',
                      borderRadius: '8px',
                      fontWeight: 900,
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    ZIP TYROLEAN HIGH-LINE
                  </button>
                </div>
              </div>

              {/* Technical Rigging Specs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '14px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>RIGGING CONFIGURATION</div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#f1f5f9', marginTop: '4px' }}>Z-Drag Mechanical Advantage</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                    T-slot aluminum snow deadman with equalized cordlette, Petzl Micro-Traxion capture cam, and 6mm tandem prusiks.
                  </div>
                </div>

                <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '14px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>TYROLEAN SPECIFICATIONS</div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#f1f5f9', marginTop: '4px' }}>60m Glacial Span</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                    11mm static kernmantle line tensioned with inline Radium release hitch across 100m bottomless serac abyss.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
