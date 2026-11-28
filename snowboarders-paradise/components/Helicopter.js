import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';

export function Helicopter({ position = [-72, -108, -985], state = 'landed' }) {
  const heliGroupRef = useRef();
  const heliRotorRef = useRef();
  const heliRotorBlurRef = useRef();
  const heliTailRotorRef = useRef();
  const heliStrobeRef = useRef();
  const spotlightRef = useRef();
  const spotTargetRef = useRef();

  useFrame((stateObj, delta) => {
    const rawTime = stateObj.clock.getElapsedTime();

    // Rotors spin continuously
    if (heliRotorRef.current) heliRotorRef.current.rotation.y = rawTime * 45;
    if (heliRotorBlurRef.current) heliRotorBlurRef.current.rotation.z = rawTime * 45;
    if (heliTailRotorRef.current) heliTailRotorRef.current.rotation.x = rawTime * 55;

    // Strobe beacon flashes
    if (heliStrobeRef.current) {
      heliStrobeRef.current.visible = Math.floor(rawTime * 4) % 2 === 0;
    }

    if (heliGroupRef.current) {
      if (state === 'follow_escort') {
        // High-altitude overhead spotlight escort tracking the rider down the mountain
        const target = (typeof window !== 'undefined' && window.playerWorldPos)
          ? window.playerWorldPos
          : { x: 0, y: 1780, z: 650, rotationY: 0 };

        const desiredX = target.x - Math.sin(target.rotationY + 0.35) * 52;
        const desiredZ = target.z + Math.cos(target.rotationY + 0.35) * 52;
        const groundY = getTerrainHeight(desiredX, desiredZ);
        const desiredY = Math.max(target.y + 60, groundY + 55) + Math.sin(rawTime * 1.8) * 1.5;

        heliGroupRef.current.position.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), Math.min(delta * 4.5, 0.2));
        heliGroupRef.current.rotation.set(0.18, target.rotationY + 0.15, -0.12);

        // Enforce hard terrain floor at heli's actual current location so it never clips underground during lerp
        const currentGroundY = getTerrainHeight(heliGroupRef.current.position.x, heliGroupRef.current.position.z);
        if (heliGroupRef.current.position.y < currentGroundY + 50) {
          heliGroupRef.current.position.y = currentGroundY + 50;
        }

        // Aim searchlight cone down the mountain slope ahead of the rider
        if (spotTargetRef.current && spotlightRef.current) {
          const aheadX = target.x - Math.sin(target.rotationY) * 50;
          const aheadZ = target.z - Math.cos(target.rotationY) * 50;
          const aheadY = getTerrainHeight(aheadX, aheadZ);
          spotTargetRef.current.position.set(aheadX, aheadY, aheadZ);
          spotlightRef.current.target = spotTargetRef.current;
        }
      } else if (state === 'hover_peak') {
        // Hovering high above and to the left flank of the summit drop-in, completely clear of rider path
        const hx = position[0] !== undefined ? position[0] : -160;
        const hz = position[2] !== undefined ? position[2] : 720;
        const groundY = getTerrainHeight(hx, hz);
        const targetBaseY = position[1] !== undefined ? position[1] : 1920;
        const safeY = Math.max(targetBaseY, groundY + 85);
        const hy = safeY + Math.sin(rawTime * 2.0) * 2.5;
        heliGroupRef.current.position.set(hx, hy, hz);
        heliGroupRef.current.rotation.set(0.08, 0.65, -0.06);
      } else {
        // Parked at helipad with skids resting flush on the snow surface
        const gx = position[0];
        const gz = position[2];
        const groundY = getTerrainHeight(gx, gz);
        const landY = position[1] !== undefined ? position[1] : (groundY + 27);
        heliGroupRef.current.position.set(gx, landY, gz);
        heliGroupRef.current.rotation.set(0, 0.45, 0);
      }
    }
  });

  return (
    <group>
      {/* 3D target for helicopter searchlight beam */}
      <object3D ref={spotTargetRef} position={[0, 1780, 600]} />

      <group ref={heliGroupRef} position={position} scale={1.5}>
        {/* Powerful downward searchlight illuminating the snow */}
        <spotLight
          ref={spotlightRef}
          position={[0, -10, 24]}
          color="#fef9c3"
          intensity={state === 'follow_escort' ? 38 : (state === 'hover_peak' ? 16 : 0)}
          distance={380}
          angle={Math.PI / 4.2}
          penumbra={0.4}
          castShadow
        />

        {/* Searchlight lens glow emitter */}
        <mesh position={[0, -11, 24]}>
          <cylinderGeometry args={[2.5, 2.5, 1.2, 16]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>

        {/* Main Fuselage Body */}
        <mesh position={[0, 0, 0]}>
          <capsuleGeometry args={[16, 42, 16, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.2} />
        </mesh>
      {/* High-Vis Orange Cabin Band */}
      <mesh position={[0, 2, 0]}>
        <boxGeometry args={[33, 10, 43]} />
        <meshStandardMaterial color="#f97316" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Cockpit Canopy Windshield */}
      <mesh position={[0, 3, 18]} rotation={[0.35, 0, 0]}>
        <sphereGeometry args={[14.5, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color="#0284c7" metalness={0.95} roughness={0.1} transparent opacity={0.7} />
      </mesh>
      {/* Jet Turbine Intake & Exhaust Cowling */}
      <mesh position={[0, 16, -6]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[10, 12, 34, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 16, -24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[6, 7, 8, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.95} roughness={0.1} />
      </mesh>

      {/* Tail Boom */}
      <mesh position={[0, 7, -65]} rotation={[-Math.PI / 2 + 0.05, 0, 0]}>
        <cylinderGeometry args={[3.5, 7, 85, 12]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} />
      </mesh>
      <mesh position={[0, 11, -95]}>
        <boxGeometry args={[44, 2, 10]} />
        <meshStandardMaterial color="#f97316" />
      </mesh>
      <mesh position={[0, 26, -108]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[3, 34, 18]} />
        <meshStandardMaterial color="#f97316" />
      </mesh>

      {/* Landing Skids */}
      {[-15, 15].map((sx, i) => (
        <group key={i} position={[sx, -18, 0]}>
          <mesh position={[0, 0, -5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.5, 1.5, 68, 12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.15} />
          </mesh>
          <mesh position={[0, 5, 29]} rotation={[0.6, 0, 0]}>
            <cylinderGeometry args={[1.5, 1.5, 14, 12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.15} />
          </mesh>
          <mesh position={[(i === 0 ? 7 : -7), 9, 14]} rotation={[0, 0, (i === 0 ? -0.4 : 0.4)]}>
            <cylinderGeometry args={[1.2, 1.2, 20, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.9} />
          </mesh>
          <mesh position={[(i === 0 ? 7 : -7), 9, -20]} rotation={[0, 0, (i === 0 ? -0.4 : 0.4)]}>
            <cylinderGeometry args={[1.2, 1.2, 20, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Raised 4-Blade Main Rotor Assembly */}
      <group position={[0, 16, -6]}>
        <mesh position={[0, 9, 0]}>
          <cylinderGeometry args={[4.2, 7.5, 18, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 24, 0]}>
          <cylinderGeometry args={[3.2, 4.0, 18, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.95} />
        </mesh>
        <group ref={heliRotorRef}>
          <mesh position={[0, 36, 0]}>
            <cylinderGeometry args={[6.5, 7.5, 3.5, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.9} />
          </mesh>
          {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((ang, i) => (
            <group key={i} rotation={[0, ang, 0]} position={[0, 36, 0]}>
              <mesh position={[46, 0, 0]}>
                <boxGeometry args={[78, 1.2, 5.5]} />
                <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[88, 0, 0]}>
                <boxGeometry args={[6, 1.25, 5.7]} />
                <meshStandardMaterial color="#eab308" />
              </mesh>
            </group>
          ))}
        </group>
        {/* Semi-transparent Rotor Blur Disc */}
        <mesh ref={heliRotorBlurRef} position={[0, 36, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[8, 92, 32]} />
          <meshBasicMaterial color="#cbd5e1" transparent opacity={0.18} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Tail Rotor */}
      <group position={[4, 38, -112]}>
        <group ref={heliTailRotorRef}>
          <mesh>
            <boxGeometry args={[1.2, 28, 4]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[1.2, 28, 4]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        </group>
      </group>

      {/* FAA Red Anti-Collision Strobe Beacon */}
      <group ref={heliStrobeRef} position={[0, 44, -108]}>
        <mesh>
          <sphereGeometry args={[2, 12, 12]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <pointLight color="#ef4444" intensity={8} distance={150} />
      </group>
      </group>
    </group>
  );
}

export function HelicopterHUD({ isBackcountry = false, onDropPeak }) {
  const [canExtract, setCanExtract] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window !== 'undefined' && window.playerWorldPos) {
        // At the bottom runout in backcountry
        setCanExtract(isBackcountry && window.playerWorldPos.z < -760);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [isBackcountry]);

  if (!canExtract) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '100px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 99999,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      pointerEvents: 'auto',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <button
        onClick={() => {
          if (onDropPeak) onDropPeak();
        }}
        style={{
          background: 'linear-gradient(135deg, #f59e0b, #d97706)',
          border: '2px solid #fbbf24',
          color: '#000',
          padding: '12px 28px',
          borderRadius: '12px',
          fontWeight: 900,
          fontSize: '15px',
          letterSpacing: '1px',
          cursor: 'pointer',
          boxShadow: '0 0 30px rgba(245, 158, 11, 0.7)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}
      >
        <span>🚁</span>
        <span>[H] HELI EXTRACTION: RETURN TO PEAK SPINE DROP</span>
      </button>
    </div>
  );
}
