import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';

export function BackcountryLodge() {
  const onsenPos = new THREE.Vector3(140, 16, -320);
  const saunaPos = new THREE.Vector3(152, 16.5, -315);
  const lodgePos = new THREE.Vector3(135, 17, -335);

  const steamParticlesRef = useRef();
  const [inOnsen, setInOnsen] = useState(false);
  const [inSauna, setInSauna] = useState(false);
  const soakCooldown = useRef(0);

  // Procedural steam particles for onsen
  const steamCount = 60;
  const steamGeo = new THREE.BufferGeometry();
  const steamPositions = new Float32Array(steamCount * 3);
  for (let i = 0; i < steamCount; i++) {
    steamPositions[i * 3] = (Math.random() - 0.5) * 6;
    steamPositions[i * 3 + 1] = Math.random() * 4;
    steamPositions[i * 3 + 2] = (Math.random() - 0.5) * 6;
  }
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));

  useFrame((state, delta) => {
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;

    // Animate steam particles rising
    if (steamParticlesRef.current) {
      const pos = steamParticlesRef.current.geometry.attributes.position.array;
      for (let i = 0; i < steamCount; i++) {
        pos[i * 3 + 1] += delta * 1.5;
        if (pos[i * 3 + 1] > 4.5) {
          pos[i * 3 + 1] = 0.2;
          pos[i * 3] = (Math.random() - 0.5) * 6;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
        }
      }
      steamParticlesRef.current.geometry.attributes.position.needsUpdate = true;
    }

    if (!player) return;
    const playerVec = new THREE.Vector3(player.x, player.y, player.z);

    // Distance to Onsen
    const distOnsen = playerVec.distanceTo(onsenPos);
    if (distOnsen < 5.0) {
      if (!inOnsen) {
        setInOnsen(true);
        window.isInOnsen = true;
        SoundEngine.playOnsenSoak?.();
        SoundEngine.triggerHaptic?.('light', 40);
        if (window.showBanner) window.showBanner('♨️ HAKUBA GEOTHERMAL ONSEN: MINERAL SOAK REGENERATING CORE WARMTH!');
        if (window.addPoints) window.addPoints(1000);
      }
      soakCooldown.current += delta;
      if (soakCooldown.current > 4.0) {
        soakCooldown.current = 0;
        SoundEngine.playOnsenSoak?.();
      }
    } else if (inOnsen && distOnsen >= 6.0) {
      setInOnsen(false);
      window.isInOnsen = false;
    }

    // Distance to Sauna
    const distSauna = playerVec.distanceTo(saunaPos);
    if (distSauna < 4.0) {
      if (!inSauna) {
        setInSauna(true);
        window.isInSauna = true;
        SoundEngine.playSaunaSteam?.();
        SoundEngine.triggerHaptic?.('medium', 60);
        if (window.showBanner) window.showBanner('🪵 SCANDINAVIAN BARREL SAUNA: 85°C DRY HEAT CLEARED ALL FATIGUE!');
      }
    } else if (inSauna && distSauna >= 5.0) {
      setInSauna(false);
      window.isInSauna = false;
    }
  });

  return (
    <group>
      {/* 1. Main Timber Log Sanctuary Lodge */}
      <group position={lodgePos.toArray()}>
        {/* Main Cabin Body */}
        <mesh position={[0, 4, 0]} castShadow receiveShadow>
          <boxGeometry args={[16, 8, 12]} />
          <meshStandardMaterial color="#451a03" roughness={0.9} metalness={0.1} />
        </mesh>

        {/* Timber Log Slats Facade */}
        {[-3, -1, 1, 3, 5, 7].map((y, idx) => (
          <mesh key={idx} position={[0, y, 6.1]}>
            <cylinderGeometry args={[0.35, 0.35, 16.4, 8]} rotation={[0, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#78350f" roughness={0.8} />
          </mesh>
        ))}

        {/* Gable Snow-Capped Roof */}
        <mesh position={[0, 9.5, 0]} rotation={[0, 0, 0]} castShadow>
          <coneGeometry args={[12, 5, 4]} rotation={[0, Math.PI / 4, 0]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.6} />
        </mesh>

        {/* Stone Fireplace Chimney & Smoke */}
        <mesh position={[6, 9, -2]} castShadow>
          <boxGeometry args={[2, 10, 2]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>

        {/* Warm Amber Windows with Interior Hearth Glow */}
        {[-4, 0, 4].map((x, idx) => (
          <mesh key={idx} position={[x, 3.5, 6.05]}>
            <planeGeometry args={[2, 2.5]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={1.8}
              roughness={0.2}
            />
          </mesh>
        ))}

        <pointLight position={[0, 4, 7]} color="#f59e0b" intensity={2.5} distance={20} />
      </group>

      {/* 2. Natural Geothermal Mineral Onsen Pool */}
      <group position={onsenPos.toArray()}>
        {/* Pool Rim Rocks */}
        <mesh position={[0, 0.2, 0]}>
          <torusGeometry args={[3.2, 0.6, 8, 16]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#475569" roughness={0.9} />
        </mesh>

        {/* Geothermal Mineral Water Surface */}
        <mesh position={[0, 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.1, 24]} />
          <meshStandardMaterial
            color="#06b6d4"
            emissive="#0891b2"
            emissiveIntensity={0.6}
            roughness={0.1}
            metalness={0.2}
            transparent
            opacity={0.85}
          />
        </mesh>

        {/* Rising Steam Particle Cloud */}
        <points ref={steamParticlesRef} geometry={steamGeo} position={[0, 0.4, 0]}>
          <pointsMaterial
            size={0.65}
            color="#f1f5f9"
            transparent
            opacity={0.45}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        <pointLight position={[0, 1.2, 0]} color="#22d3ee" intensity={1.8} distance={12} />
      </group>

      {/* 3. Scandinavian Wood-Fired Barrel Sauna */}
      <group position={saunaPos.toArray()} rotation={[0, Math.PI / 4, 0]}>
        {/* Cedar Barrel Cylinder */}
        <mesh position={[0, 2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[2, 2, 5, 20]} />
          <meshStandardMaterial color="#92400e" roughness={0.7} />
        </mesh>

        {/* Black Steel Hoop Straps */}
        {[-1.8, 0, 1.8].map((x, idx) => (
          <mesh key={idx} position={[x, 2, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[2.04, 0.06, 6, 24]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}

        {/* Glass Round Front Entry Door */}
        <mesh position={[2.52, 2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[1.6, 24]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={1.2}
            transparent
            opacity={0.65}
          />
        </mesh>

        {/* Volcanic Rock Stove Smoke Vent */}
        <mesh position={[-1.2, 4.3, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 1.4, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

export function BackcountryLodgeHUD({ isOpen, onClose }) {
  const [coreTemp, setCoreTemp] = useState(38.2);
  const [recoveryPct, setRecoveryPct] = useState(94);
  const [inOnsen, setInOnsen] = useState(false);
  const [inSauna, setInSauna] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setInOnsen(Boolean(window.isInOnsen));
        setInSauna(Boolean(window.isInSauna));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {/* Mini Active Recovery Widget (Visible when soaking) */}
      {(inOnsen || inSauna) && (
        <div style={{
          position: 'fixed',
          top: '90px',
          left: '24px',
          background: 'rgba(9, 14, 26, 0.88)',
          border: '2px solid #06b6d4',
          borderRadius: '12px',
          padding: '10px 16px',
          color: '#fff',
          fontFamily: 'monospace',
          zIndex: 99990,
          boxShadow: '0 0 25px rgba(6, 182, 212, 0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <span style={{ fontSize: '24px' }}>{inOnsen ? '♨️' : '🪵'}</span>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 900, color: '#38bdf8' }}>
              {inOnsen ? 'GEOTHERMAL ONSEN SOAK' : 'BARREL SAUNA RECOVERY'}
            </div>
            <div style={{ fontSize: '10px', color: '#cbd5e1' }}>
              CORE TEMP: <span style={{ color: '#f59e0b', fontWeight: 800 }}>{coreTemp}°C</span> • STAMINA BOOST <span style={{ color: '#10b981' }}>+25%</span>
            </div>
          </div>
        </div>
      )}

      {/* Full Backcountry Lodge Menu Modal */}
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
            background: 'linear-gradient(145deg, #1c130d, #0d0805)',
            border: '2px solid #d97706',
            borderRadius: '20px',
            width: '780px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 35px rgba(217, 119, 6, 0.3)',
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
              background: 'rgba(217, 119, 6, 0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '32px' }}>🏔️</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#fbbf24' }}>
                    HAKUBA HELI-LODGE & GEOTHERMAL ONSEN
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    Off-Grid Wilderness Sanctuary • Timber Hearth & Mineral Springs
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

            {/* Lodge Amenities Grid */}
            <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                {/* Onsen Card */}
                <div style={{
                  background: 'rgba(6, 182, 212, 0.08)',
                  border: '1px solid #0891b2',
                  borderRadius: '14px',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '26px' }}>♨️</span>
                      <div>
                        <div style={{ fontWeight: 900, fontSize: '15px', color: '#38bdf8' }}>Geothermal Mineral Onsen</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>42°C Volcanic Hot Spring</div>
                      </div>
                    </div>
                    <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '12px', lineHeight: '1.4' }}>
                      Submerge in steaming mineral-rich water surrounded by fresh snowbanks. Resets hypothermia meters and improves board base moisture absorption.
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      SoundEngine.playOnsenSoak?.();
                      if (window.showBanner) window.showBanner('♨️ MINERAL SOAK ACTIVATED: CORE WARMTH MAXIMIZED');
                    }}
                    style={{
                      marginTop: '16px',
                      background: '#0891b2',
                      border: 'none',
                      color: '#fff',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '11px',
                      cursor: 'pointer'
                    }}
                  >
                    SOAK IN ONSEN
                  </button>
                </div>

                {/* Sauna Card */}
                <div style={{
                  background: 'rgba(217, 119, 6, 0.08)',
                  border: '1px solid #d97706',
                  borderRadius: '14px',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '26px' }}>🪵</span>
                      <div>
                        <div style={{ fontWeight: 900, fontSize: '15px', color: '#fbbf24' }}>Barrel Sauna & Cold Plunge</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>85°C Scandinavian Cedar</div>
                      </div>
                    </div>
                    <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '12px', lineHeight: '1.4' }}>
                      Splash glacier meltwater across glowing volcanic rocks. Clears leg fatigue and supercharges carve spring elasticity for the next drop.
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      SoundEngine.playSaunaSteam?.();
                      if (window.showBanner) window.showBanner('🪵 VOLCANIC STEAM HIT: FATIGUE 100% CLEARED');
                    }}
                    style={{
                      marginTop: '16px',
                      background: '#d97706',
                      border: 'none',
                      color: '#fff',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '11px',
                      cursor: 'pointer'
                    }}
                  >
                    SPLASH VOLCANIC ROCKS
                  </button>
                </div>
              </div>

              {/* Fireside Hearth Map Room */}
              <div style={{
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '14px',
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <span style={{ fontSize: '32px' }}>☕</span>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: '15px', color: '#f8fafc' }}>Fireside Map Room & Hot Cider Lounge</div>
                    <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                      Review tomorrow's heli flight manifests and avalanche pit data over steaming spiced cider.
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 800 }}>TOMORROW'S FORECAST</div>
                  <div style={{ fontSize: '14px', fontWeight: 900, color: '#10b981' }}>+45CM CHAMPAGNE POWDER</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
