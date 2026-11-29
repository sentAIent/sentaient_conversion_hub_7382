import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';

export function MountainGuideMode() {
  const [activeTour, setActiveTour] = useState(false);
  const [safetyBeaconPos, setSafetyBeaconPos] = useState(null);

  // 3 NPC Clients following the guide
  const clientsRef = useRef([
    { name: 'Elena R. (Advanced)', pos: new THREE.Vector3(12, 20, 20), color: '#38bdf8', status: 'HOLDING_RIDGE' },
    { name: 'Marcus T. (Intermediate)', pos: new THREE.Vector3(16, 20, 24), color: '#fbbf24', status: 'HOLDING_RIDGE' },
    { name: 'Kenji S. (Freerider)', pos: new THREE.Vector3(20, 20, 28), color: '#a855f7', status: 'HOLDING_RIDGE' }
  ]);

  useEffect(() => {
    window.mountainGuideOps = {
      isGuiding: activeTour,
      startTour: () => setActiveTour(true),
      endTour: () => setActiveTour(false),
      dropIslandOfSafety: (pos) => setSafetyBeaconPos(pos)
    };
  }, [activeTour]);

  useFrame((state, delta) => {
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player || !activeTour) return;

    // Move clients smoothly toward guide or island of safety
    clientsRef.current.forEach((client, idx) => {
      const target = safetyBeaconPos || new THREE.Vector3(player.x + 6 + idx * 4, player.y, player.z + 12 + idx * 4);
      client.pos.lerp(target, delta * 1.2);
    });
  });

  return (
    <group>
      {/* 1. Client NPC Avatars */}
      {activeTour && clientsRef.current.map((client, idx) => (
        <group key={idx} position={client.pos.toArray()}>
          {/* Client Snowboarder Body */}
          <mesh position={[0, 1, 0]} castShadow>
            <boxGeometry args={[0.6, 1.4, 0.4]} />
            <meshStandardMaterial color={client.color} roughness={0.7} />
          </mesh>
          {/* Avalanche Airbag Pack on Client Back */}
          <mesh position={[0, 1.1, -0.3]}>
            <boxGeometry args={[0.45, 0.6, 0.25]} />
            <meshStandardMaterial color="#ea580c" />
          </mesh>
          {/* Snowboard under feet */}
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[0.3, 0.05, 1.6]} />
            <meshStandardMaterial color="#0284c7" />
          </mesh>
        </group>
      ))}

      {/* 2. Illuminated "Island of Safety" Waypoint Ring */}
      {safetyBeaconPos && (
        <group position={safetyBeaconPos.toArray()}>
          <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.8, 3.2, 32]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#059669"
              emissiveIntensity={2.0}
              side={THREE.DoubleSide}
            />
          </mesh>
          <pointLight color="#10b981" intensity={2.5} distance={15} />
        </group>
      )}
    </group>
  );
}

export function MountainGuideHUD({ isOpen, onClose }) {
  const [isGuiding, setIsGuiding] = useState(false);
  const [accumulatedCash, setAccumulatedCash] = useState(0);
  const [safetyRating, setSafetyRating] = useState(98);
  const [clients, setClients] = useState([
    { name: 'Elena R.', skill: 'Expert', heartRate: 128, tip: '$180' },
    { name: 'Marcus T.', skill: 'Intermediate', heartRate: 144, tip: '$160' },
    { name: 'Kenji S.', skill: 'Freeride Pro', heartRate: 132, tip: '$160' }
  ]);

  const baseDayRate = 850;
  const totalTips = 500;
  const totalPayout = baseDayRate + totalTips;

  const handleStartTour = () => {
    setIsGuiding(true);
    if (window.mountainGuideOps && window.mountainGuideOps.startTour) {
      window.mountainGuideOps.startTour();
    }
    SoundEngine.triggerHaptic?.('medium', 60);
    if (window.showBanner) {
      window.showBanner('🏔️ AMGA LEAD GUIDE TOUR ACTIVE: 3 CLIENT FREERIDERS FLANKING!');
    }
  };

  const handleDropSafetyIsland = () => {
    if (typeof window !== 'undefined' && window.playerWorldPos) {
      const p = window.playerWorldPos;
      const beaconPos = new THREE.Vector3(p.x, p.y, p.z);
      if (window.mountainGuideOps && window.mountainGuideOps.dropIslandOfSafety) {
        window.mountainGuideOps.dropIslandOfSafety(beaconPos);
      }
      SoundEngine.triggerHaptic?.('light', 40);
      if (window.showBanner) {
        window.showBanner('🛡️ ISLAND OF SAFETY DEPLOYED: CLIENTS HOLDING SAFE RIDGE KNOL!');
      }
      if (window.addPoints) window.addPoints(1500);
    }
  };

  const handleCompleteTourAndCollectPayout = () => {
    setIsGuiding(false);
    if (window.mountainGuideOps && window.mountainGuideOps.endTour) {
      window.mountainGuideOps.endTour();
    }
    // Pay the rider!
    SoundEngine.playCashPayout?.();
    SoundEngine.triggerHaptic?.('heavy', 120);
    if (typeof window !== 'undefined') {
      window.playerMoney = (window.playerMoney || 2500) + totalPayout;
    }
    setAccumulatedCash(prev => prev + totalPayout);
    if (window.showBanner) {
      window.showBanner(`💵 GUIDE PAYOUT COLLECTED: +$${totalPayout} (Base: $${baseDayRate} + Client Tips: $${totalTips})!`);
    }
    if (window.addPoints) window.addPoints(5000);
  };

  return (
    <>
      {/* Active Guide Widget (Always visible when leading a tour) */}
      {isGuiding && (
        <div style={{
          position: 'fixed',
          top: '90px',
          left: '24px',
          background: 'rgba(9, 14, 26, 0.92)',
          border: '2px solid #10b981',
          borderRadius: '12px',
          padding: '12px 18px',
          color: '#fff',
          fontFamily: 'monospace',
          zIndex: 99990,
          boxShadow: '0 0 25px rgba(16, 185, 129, 0.4)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: '#34d399' }}>AMGA LEAD GUIDE ON DUTY</span>
            <span style={{ fontSize: '10px', color: '#fbbf24', fontWeight: 800 }}>EST. PAY: $${totalPayout}</span>
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
            <button
              onClick={handleDropSafetyIsland}
              style={{
                background: '#059669',
                border: 'none',
                color: '#fff',
                padding: '6px 12px',
                borderRadius: '6px',
                fontWeight: 900,
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              DROP SAFETY ISLAND
            </button>
            <button
              onClick={handleCompleteTourAndCollectPayout}
              style={{
                background: '#d97706',
                border: 'none',
                color: '#fff',
                padding: '6px 12px',
                borderRadius: '6px',
                fontWeight: 900,
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              FINISH TOUR & COLLECT
            </button>
          </div>
        </div>
      )}

      {/* AMGA Guide Modal */}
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
            background: 'linear-gradient(145deg, #091a18, #040d0c)',
            border: '2px solid #10b981',
            borderRadius: '20px',
            width: '780px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 35px rgba(16, 185, 129, 0.35)',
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
              background: 'rgba(16, 185, 129, 0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '32px' }}>💵</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#34d399' }}>
                    AMGA MOUNTAIN GUIDE OPERATIONS & PAYOUTS
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    AIARE Level 2 Avalanche Protocol • Client Safety • Direct Day-Rate Compensation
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

            {/* Compensation & Roster Overview */}
            <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Earnings Card */}
              <div style={{
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid #10b981',
                borderRadius: '14px',
                padding: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>EXPEDITION GUIDE COMPENSATION</div>
                  <div style={{ fontSize: '28px', fontWeight: 900, color: '#34d399', margin: '4px 0' }}>
                    $${totalPayout} <span style={{ fontSize: '14px', color: '#cbd5e1' }}>/ DAY TOUR</span>
                  </div>
                  <div style={{ fontSize: '11px', color: '#a7f3d0' }}>
                    $${baseDayRate} Base Day-Rate + $${totalTips} Client Safety Gratuity Tips
                  </div>
                </div>

                {!isGuiding ? (
                  <button
                    onClick={handleStartTour}
                    style={{
                      background: '#10b981',
                      border: 'none',
                      color: '#022c22',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      fontWeight: 900,
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    START GUIDED TOUR
                  </button>
                ) : (
                  <button
                    onClick={handleCompleteTourAndCollectPayout}
                    style={{
                      background: '#f59e0b',
                      border: 'none',
                      color: '#000',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      fontWeight: 900,
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    COMPLETE & COLLECT $${totalPayout}
                  </button>
                )}
              </div>

              {/* Client Roster List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#94a3b8' }}>ASSIGNED CLIENT EXPEDITION ROSTER</div>
                {clients.map((client, idx) => (
                  <div key={idx} style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: '10px',
                    padding: '14px 18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '14px', color: '#f8fafc' }}>{client.name}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                        Experience: {client.skill} • Heart Rate: {client.heartRate} BPM
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '12px', fontWeight: 900, color: '#fbbf24' }}>Pledged Tip: {client.tip}</div>
                      <div style={{ fontSize: '10px', color: '#34d399' }}>AIARE BEACON LOCKED</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
