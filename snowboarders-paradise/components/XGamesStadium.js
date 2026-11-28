import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';

export function XGamesStadium() {
  const stadiumOrigin = new THREE.Vector3(-80, 14, -200);
  const [amplitudeFt, setAmplitudeFt] = useState(0);
  const [inPipe, setInPipe] = useState(false);
  const airHornCooldown = useRef(0);

  useFrame((state, delta) => {
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player) return;

    // Check if player is inside the SuperPipe zone
    // SuperPipe extends from Z = -110 to -290, X = -100 to -60
    const inSuperPipeZone = 
      player.x >= -100 && player.x <= -60 &&
      player.z >= -290 && player.z <= -110;

    if (inSuperPipeZone) {
      if (!inPipe) {
        setInPipe(true);
        window.isInSuperPipe = true;
        SoundEngine.playAirHorn?.();
        if (window.showBanner) window.showBanner('🏟️ X GAMES ASPEN: 22-FOOT SUPERPIPE DROP IN!');
      }

      // Calculate vertical height above pipe deck (deck is around Y = 16)
      const deckY = 16.0;
      if (player.y > deckY) {
        const heightMeters = player.y - deckY;
        const ft = Math.round(heightMeters * 3.28084);
        setAmplitudeFt(ft);
        window.pipeAmplitudeFt = ft;

        if (ft > 12 && airHornCooldown.current <= 0) {
          SoundEngine.playAirHorn?.();
          airHornCooldown.current = 6.0;
          if (window.showBanner) {
            window.showBanner(`🚀 MASSIVE PIPE AMPLITUDE: ${ft} FEET OUT OF THE PIPE!`);
          }
          if (window.addPoints) window.addPoints(ft * 150);
        }
      } else {
        setAmplitudeFt(0);
      }
    } else if (inPipe) {
      setInPipe(false);
      window.isInSuperPipe = false;
    }

    if (airHornCooldown.current > 0) airHornCooldown.current -= delta;
  });

  return (
    <group position={stadiumOrigin.toArray()}>
      {/* 1. Regulation 22-Foot Olympic Superpipe (180m length along Z) */}
      <group position={[0, 0, 0]}>
        {/* Left Pipe Wall (curved quarterpipe) */}
        <mesh position={[-12, 3.5, 0]} rotation={[0, 0, -0.3]} receiveShadow>
          <boxGeometry args={[8, 7, 180]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.1} />
        </mesh>

        {/* Right Pipe Wall */}
        <mesh position={[12, 3.5, 0]} rotation={[0, 0, 0.3]} receiveShadow>
          <boxGeometry args={[8, 7, 180]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.1} />
        </mesh>

        {/* Flat Bottom Transition */}
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[16, 0.4, 180]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>

        {/* Blue Ice Injected Coping Lines */}
        <mesh position={[-15.8, 6.8, 0]}>
          <boxGeometry args={[0.3, 0.2, 180]} />
          <meshStandardMaterial color="#0284c7" emissive="#0369a1" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[15.8, 6.8, 0]}>
          <boxGeometry args={[0.3, 0.2, 180]} />
          <meshStandardMaterial color="#0284c7" emissive="#0369a1" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* 2. Big Air Mega-Ramp (15m take-off kicker) at summit of stadium */}
      <group position={[0, 0, 95]}>
        {/* In-Run Drop Tower Scaffolding */}
        <mesh position={[0, 8, 25]} castShadow>
          <boxGeometry args={[12, 16, 4]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Mega Kicker Lips */}
        <mesh position={[0, 4, 10]} rotation={[0.4, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[14, 2, 22]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
        </mesh>

        {/* Safety Inflatable Airbag Landing Apron */}
        <mesh position={[0, 0.5, -20]} receiveShadow>
          <boxGeometry args={[22, 1.2, 35]} />
          <meshStandardMaterial color="#dc2626" roughness={0.7} />
        </mesh>
      </group>

      {/* 3. Four Massive Halogen Stadium Floodlight Stanchions */}
      {[
        [-24, 0, -70],
        [24, 0, -70],
        [-24, 0, 70],
        [24, 0, 70]
      ].map((pos, idx) => (
        <group key={idx} position={pos}>
          {/* Steel Truss Tower */}
          <mesh position={[0, 12, 0]} castShadow>
            <cylinderGeometry args={[0.6, 0.9, 24, 6]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
          </mesh>
          {/* Floodlight Bank Housing */}
          <mesh position={[0, 24, 0]}>
            <boxGeometry args={[6, 2.5, 1.5]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          {/* Bright Halogen Bulbs */}
          <mesh position={[0, 24, idx % 2 === 0 ? 0.8 : -0.8]}>
            <planeGeometry args={[5.5, 2]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#ffffff"
              emissiveIntensity={3.0}
            />
          </mesh>
          <pointLight
            position={[0, 23, 0]}
            color="#fffbeb"
            intensity={4.0}
            distance={50}
          />
        </group>
      ))}

      {/* 4. Giant Digital Jumbotron Screen */}
      <group position={[0, 18, -95]}>
        <mesh castShadow>
          <boxGeometry args={[20, 10, 1.2]} />
          <meshStandardMaterial color="#090d16" metalness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.62]}>
          <planeGeometry args={[19, 9]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={1.4}
          />
        </mesh>
      </group>
    </group>
  );
}

export function XGamesHUD({ isOpen, onClose }) {
  const [amplitude, setAmplitude] = useState(0);
  const [score, setScore] = useState(96.8);
  const [inPipe, setInPipe] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setInPipe(Boolean(window.isInSuperPipe));
        setAmplitude(window.pipeAmplitudeFt || 0);
      }
    }, 150);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {/* Live Superpipe Broadcast HUD (Visible when in pipe) */}
      {inPipe && (
        <div style={{
          position: 'fixed',
          top: '90px',
          right: '24px',
          background: 'rgba(9, 14, 26, 0.92)',
          border: '2px solid #ef4444',
          borderRadius: '12px',
          padding: '12px 18px',
          color: '#fff',
          fontFamily: 'monospace',
          zIndex: 99990,
          boxShadow: '0 0 30px rgba(239, 68, 68, 0.45)',
          minWidth: '220px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: '#f87171' }}>X GAMES ASPEN</span>
            <span style={{ fontSize: '9px', background: '#dc2626', padding: '2px 6px', borderRadius: '4px' }}>LIVE</span>
          </div>

          <div style={{ marginTop: '8px' }}>
            <div style={{ fontSize: '10px', color: '#94a3b8' }}>PIPE AMPLITUDE</div>
            <div style={{ fontSize: '26px', fontWeight: 900, color: amplitude > 10 ? '#f59e0b' : '#38bdf8' }}>
              {amplitude} <span style={{ fontSize: '14px', color: '#94a3b8' }}>FT OUT</span>
            </div>
          </div>

          <div style={{ marginTop: '6px', fontSize: '10px', color: '#10b981', fontWeight: 800 }}>
            CURRENT RUN SCORE: {score} / 100
          </div>
        </div>
      )}

      {/* X Games Modal */}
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
            background: 'linear-gradient(145deg, #180d0d, #0d0606)',
            border: '2px solid #ef4444',
            borderRadius: '20px',
            width: '760px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 35px rgba(239, 68, 68, 0.35)',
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
              background: 'rgba(239, 68, 68, 0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '32px' }}>🏟️</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#f87171' }}>
                    X GAMES ASPEN SUPERPIPE & BIG AIR STADIUM
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    Olympic 22-Foot Superpipe • 15m Mega-Kicker • Stadium Halogen Floodlights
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

            {/* Stadium Overview */}
            <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '12px',
                  padding: '16px'
                }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>SUPERPIPE SPECIFICATIONS</div>
                  <div style={{ fontSize: '16px', fontWeight: 900, color: '#f1f5f9', margin: '6px 0' }}>22-Foot Vertical Walls</div>
                  <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: '1.4' }}>
                    180 meters length, 82° vertical transitions with laser-injected ice coping. High amplitude rewarded with crowd cheers and stadium air horns.
                  </div>
                </div>

                <div style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '12px',
                  padding: '16px'
                }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>BIG AIR MEGA-RAMP</div>
                  <div style={{ fontSize: '16px', fontWeight: 900, color: '#f1f5f9', margin: '6px 0' }}>15-Meter Gap Kicker</div>
                  <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: '1.4' }}>
                    High-speed scaffold in-run with 38° landing transition and protective inflatable foam apron for quad-corks and 1980s.
                  </div>
                </div>
              </div>

              {/* Contest Rules */}
              <div style={{
                background: 'rgba(239, 68, 68, 0.05)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: '12px',
                padding: '16px'
              }}>
                <div style={{ fontWeight: 800, fontSize: '13px', color: '#f87171', marginBottom: '8px' }}>
                  CONTEST SCORING CRITERIA:
                </div>
                <div style={{ fontSize: '12px', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div>• <strong>Amplitude</strong>: Maintain 12+ feet above the deck on consecutive hits.</div>
                  <div>• <strong>Variety</strong>: Spin both directions (Frontside, Backside, Cab, Switch Backside).</div>
                  <div>• <strong>Technical Coping</strong>: Lock in Miller Flips and Andrecht handplants on the lip.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
