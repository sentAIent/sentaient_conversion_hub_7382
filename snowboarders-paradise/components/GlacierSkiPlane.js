import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';

export function GlacierSkiPlane() {
  const runwayOrigin = new THREE.Vector3(110, 24, 660);
  const [flightPhase, setFlightPhase] = useState('IDLE'); // 'IDLE', 'BOARDED', 'TAXI', 'AIRBORNE', 'LANDING'
  const [planeProgress, setPlaneProgress] = useState(0); // 0 to 1

  const planeRef = useRef();
  const leftPropRef = useRef();
  const rightPropRef = useRef();
  const windsockRef = useRef();

  // Attach to window.activeTransit when flying
  useEffect(() => {
    if (flightPhase === 'AIRBORNE' || flightPhase === 'BOARDED' || flightPhase === 'TAXI') {
      window.activeTransit = {
        type: 'SKI_PLANE',
        label: 'GLACIER SKI-PLANE',
        isActive: true,
        skip: () => {
          // Fast-forward to final landing sequence
          setFlightPhase('LANDING');
          setPlaneProgress(0.92);
          SoundEngine.playSkiPlaneLanding?.();
        }
      };
    } else if (flightPhase === 'IDLE') {
      if (window.activeTransit && window.activeTransit.type === 'SKI_PLANE') {
        window.activeTransit = null;
      }
    }
  }, [flightPhase]);

  // Global start flight helper
  useEffect(() => {
    window.startGlacierFlight = () => {
      setFlightPhase('BOARDED');
      setPlaneProgress(0);
      SoundEngine.playSkiPlaneTakeoff?.();
      SoundEngine.triggerHaptic?.('heavy', 80);
      if (window.showBanner) {
        window.showBanner('🛩️ DHC-6 TWIN OTTER GLACIER SKI-PLANE: SPOOLING TURBOPROPS FOR TAKEOFF!');
      }
      setTimeout(() => {
        setFlightPhase('AIRBORNE');
      }, 2000);
    };
  }, []);

  useFrame((state, delta) => {
    // Spin propellers
    if (leftPropRef.current) leftPropRef.current.rotation.z += delta * 45;
    if (rightPropRef.current) rightPropRef.current.rotation.z += delta * 45;

    // Windsock gentle sway
    if (windsockRef.current) {
      windsockRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 2) * 0.15 + 0.3;
    }

    if (!planeRef.current) return;

    if (flightPhase === 'AIRBORNE') {
      setPlaneProgress(p => {
        const next = p + delta * 0.05; // 20s full scenic flight
        if (next >= 0.92) {
          setFlightPhase('LANDING');
          SoundEngine.playSkiPlaneLanding?.();
          return 0.92;
        }
        return next;
      });

      // Flight trajectory: climbs out along +Z, loops around summits, descends to opposite glacier
      const t = planeProgress;
      const x = runwayOrigin.x + Math.sin(t * Math.PI) * 120;
      const y = runwayOrigin.y + Math.sin(t * Math.PI) * 90 + 5;
      const z = runwayOrigin.z - t * 450;
      planeRef.current.position.set(x, y, z);
      planeRef.current.rotation.set(-0.15 + Math.sin(t * Math.PI) * 0.25, Math.sin(t * Math.PI) * 0.4, 0);

      // Lock player camera position if flying
      if (typeof window !== 'undefined' && window.playerWorldPos) {
        window.playerWorldPos.x = x;
        window.playerWorldPos.y = y;
        window.playerWorldPos.z = z;
      }
    } else if (flightPhase === 'LANDING') {
      setPlaneProgress(p => {
        const next = p + delta * 0.04;
        if (next >= 1.0) {
          setFlightPhase('IDLE');
          if (window.showBanner) {
            window.showBanner('🏔️ GLACIER TOUCHDOWN COMPLETE: UNLOADED AT HIGH SUMMIT BASIN!');
          }
          if (window.addPoints) window.addPoints(3500);
          return 0;
        }
        return next;
      });

      const t = planeProgress;
      const x = runwayOrigin.x;
      const y = runwayOrigin.y + (1 - t) * 15;
      const z = runwayOrigin.z - 450 - (t - 0.92) * 60;
      planeRef.current.position.set(x, y, z);
      planeRef.current.rotation.set(0.05, 0, 0);
    } else if (flightPhase === 'IDLE') {
      planeRef.current.position.set(runwayOrigin.x, runwayOrigin.y + 1.2, runwayOrigin.z);
      planeRef.current.rotation.set(0, Math.PI, 0);
    }
  });

  return (
    <group>
      {/* 1. Glacier Snow Runway Strip (Z = 450 to 750, X = 110) */}
      <group position={[runwayOrigin.x, runwayOrigin.y - 0.2, runwayOrigin.z - 50]}>
        {/* Compacted Snow Landing Strip Surface */}
        <mesh receiveShadow>
          <boxGeometry args={[24, 0.4, 280]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.1} />
        </mesh>

        {/* Orange Runway Boundary Markers & Cones */}
        {[-12, 12].map((x, sideIdx) =>
          [-120, -80, -40, 0, 40, 80, 120].map((z, coneIdx) => (
            <mesh key={`${sideIdx}_${coneIdx}`} position={[x, 0.4, z]}>
              <coneGeometry args={[0.3, 0.7, 8]} />
              <meshStandardMaterial color="#ea580c" />
            </mesh>
          ))
        )}

        {/* High-Altitude Orange Windsock */}
        <group position={[15, 0, 120]}>
          {/* Mast Pole */}
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 8, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} />
          </mesh>
          {/* Swiveling Windsock Cone */}
          <group ref={windsockRef} position={[0, 7.8, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.45, 2.2, 12]} />
              <meshStandardMaterial color="#f97316" />
            </mesh>
          </group>
        </group>
      </group>

      {/* 2. DHC-6 Twin Otter Aircraft Model */}
      <group ref={planeRef}>
        {/* Fuselage Cabin */}
        <mesh castShadow>
          <boxGeometry args={[2.6, 2.8, 14]} />
          <meshStandardMaterial color="#0284c7" roughness={0.3} metalness={0.5} />
        </mesh>

        {/* Nose Cone Radome */}
        <mesh position={[0, -0.1, 7.8]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[1.25, 2.2, 16]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>

        {/* High-Mounted Wings */}
        <mesh position={[0, 1.3, 0]} castShadow>
          <boxGeometry args={[21, 0.25, 2.6]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>

        {/* Twin Turboprop Engine Nacelles */}
        {[-4.2, 4.2].map((x, idx) => (
          <group key={idx} position={[x, 1.2, 0.5]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.55, 0.55, 3.2, 12]} rotation={[Math.PI / 2, 0, 0]} />
              <meshStandardMaterial color="#334155" metalness={0.8} />
            </mesh>
            {/* 3-Blade Propeller */}
            <group
              ref={idx === 0 ? leftPropRef : rightPropRef}
              position={[0, 0, 1.65]}
            >
              {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((angle, bladeIdx) => (
                <mesh key={bladeIdx} rotation={[0, 0, angle]}>
                  <boxGeometry args={[0.14, 2.1, 0.02]} />
                  <meshStandardMaterial color="#020617" />
                </mesh>
              ))}
            </group>
          </group>
        ))}

        {/* Vertical Tail Fin & Rudder */}
        <mesh position={[0, 2.4, -6.2]} rotation={[-0.3, 0, 0]} castShadow>
          <boxGeometry args={[0.2, 3.4, 2.4]} />
          <meshStandardMaterial color="#ea580c" />
        </mesh>

        {/* Horizontal Stabilizers */}
        <mesh position={[0, 2.6, -6.6]}>
          <boxGeometry args={[6.5, 0.15, 1.4]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>

        {/* Hydraulic Snow Skis on Landing Gear */}
        {[-1.6, 1.6].map((x, idx) => (
          <group key={idx} position={[x, -1.8, 0.4]}>
            {/* Gear Strut */}
            <mesh position={[0, 0.6, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 1.2, 8]} />
              <meshStandardMaterial color="#475569" />
            </mesh>
            {/* Wide Aluminum Powder Ski with Curved Tip */}
            <mesh position={[0, -0.1, 0.2]} castShadow>
              <boxGeometry args={[0.65, 0.1, 4.2]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
            </mesh>
          </group>
        ))}

        {/* Steerable Nose Ski */}
        <group position={[0, -1.8, 5.2]}>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 1.2, 8]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
          <mesh position={[0, -0.1, 0.1]} castShadow>
            <boxGeometry args={[0.55, 0.1, 3.2]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function SkiPlaneHUD({ isOpen, onClose }) {
  const [inTransit, setInTransit] = useState(false);
  const [altFt, setAltFt] = useState(11400);
  const [airspeedKts, setAirspeedKts] = useState(135);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined' && window.activeTransit) {
        setInTransit(window.activeTransit.type === 'SKI_PLANE');
      } else {
        setInTransit(false);
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  const handleBoardFlight = () => {
    if (window.startGlacierFlight) {
      window.startGlacierFlight();
    }
    if (onClose) onClose();
  };

  return (
    <>
      {/* Live Flight Telemetry Overlay during flight */}
      {inTransit && (
        <div style={{
          position: 'fixed',
          top: '90px',
          left: '24px',
          background: 'rgba(9, 14, 26, 0.94)',
          border: '2px solid #0284c7',
          borderRadius: '12px',
          padding: '12px 18px',
          color: '#fff',
          fontFamily: 'monospace',
          zIndex: 99990,
          boxShadow: '0 0 25px rgba(2, 132, 199, 0.4)',
          minWidth: '220px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: '#38bdf8' }}>DHC-6 TWIN OTTER</span>
            <span style={{ fontSize: '9px', background: '#0284c7', padding: '2px 6px', borderRadius: '4px' }}>AIRBORNE</span>
          </div>

          <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '9px', color: '#94a3b8' }}>ALTITUDE</div>
              <div style={{ fontSize: '15px', fontWeight: 900, color: '#f8fafc' }}>{altFt} FT</div>
            </div>
            <div>
              <div style={{ fontSize: '9px', color: '#94a3b8' }}>AIRSPEED</div>
              <div style={{ fontSize: '15px', fontWeight: 900, color: '#f8fafc' }}>{airspeedKts} KTS</div>
            </div>
          </div>
        </div>
      )}

      {/* Flight Departure Modal */}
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
            background: 'linear-gradient(145deg, #091524, #040912)',
            border: '2px solid #0284c7',
            borderRadius: '20px',
            width: '740px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 35px rgba(2, 132, 199, 0.35)',
            color: '#fff',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '20px 28px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(2, 132, 199, 0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '32px' }}>🛩️</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#38bdf8' }}>
                    GLACIER SKI-PLANE TRANSIT OPERATIONS
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    DHC-6 Twin Otter • Retractable Wheel-Skis • Remote Mountain Air Drops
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

            <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{
                background: 'rgba(2, 132, 199, 0.08)',
                border: '1px solid #0284c7',
                borderRadius: '14px',
                padding: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>SCHEDULED EXPEDITION FLIGHT</div>
                  <div style={{ fontSize: '18px', fontWeight: 900, color: '#f8fafc', margin: '4px 0' }}>
                    GLACIER STRIP TO HIGH PEAK COULOIRS
                  </div>
                  <div style={{ fontSize: '11px', color: '#38bdf8' }}>
                    Twin-turboprop snow runway takeoff over seracs with instant skip support.
                  </div>
                </div>

                <button
                  onClick={handleBoardFlight}
                  style={{
                    background: '#0284c7',
                    border: 'none',
                    color: '#fff',
                    padding: '12px 24px',
                    borderRadius: '10px',
                    fontWeight: 900,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  BOARD SKI-PLANE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
