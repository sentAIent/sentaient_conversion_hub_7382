import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { SoundEngine } from './SoundEngine';

// Global DJ state
if (typeof window !== 'undefined') {
  window.activeDJStyle = null;
  window.nearDJBooth = false;
}

export function BaseVillage() {
  const [djStyle, setDjStyle] = useState('OFF');
  const djBobRef = useRef();
  const vinylLeftRef = useRef();
  const vinylRightRef = useRef();
  const crowdCooldown = useRef(0);

  // 1. Olympic 22-Foot Halfpipe Geometry & Coping Rails
  // Centered at X = -35, spanning Z = -840 to Z = -960 (120 meters long)
  const pipeX = -35;
  const pipeZStart = -840;
  const pipeZEnd = -960;
  const pipeLength = 120;
  const pipeRadius = 10; // 22-foot transition radius (~6.7m depth)

  // 6 Stadium Floodlight Towers flanking the Superpipe
  const stadiumLights = useMemo(() => [
    { x: pipeX - 16, z: -850 },
    { x: pipeX + 16, z: -850 },
    { x: pipeX - 16, z: -900 },
    { x: pipeX + 16, z: -900 },
    { x: pipeX - 16, z: -950 },
    { x: pipeX + 16, z: -950 },
  ], []);

  // 3 Swiss Timber Chalets around the Plaza
  const chalets = useMemo(() => [
    { id: 'chalet_1', x: 22, z: -960, rotY: 0.3, label: 'THE MATTERHORN TAVERN' },
    { id: 'chalet_2', x: 50, z: -980, rotY: -0.4, label: 'APRES-SKI CLUB BLIZZARD' },
    { id: 'chalet_3', x: 38, z: -1030, rotY: 3.14, label: 'SWISS FONDUE HUT' },
  ], []);

  // 2 Firepits in the Plaza
  const firepits = useMemo(() => [
    { x: 34, z: -975 },
    { x: 44, z: -995 },
  ], []);

  // Cycle DJ Tracks
  const cycleDJTrack = () => {
    const styles = ['OFF', 'LOFI', 'SYNTHWAVE', 'DNB', 'TECHNO'];
    const curIdx = styles.indexOf(djStyle);
    const nextStyle = styles[(curIdx + 1) % styles.length];
    setDjStyle(nextStyle);
    window.activeDJStyle = nextStyle;
    if (nextStyle === 'OFF') {
      SoundEngine.stopDJTrack();
    } else {
      SoundEngine.startDJTrack(nextStyle);
    }
  };

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 't' || e.key === 'T') {
        if (window.nearDJBooth) {
          cycleDJTrack();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [djStyle]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;

    // DJ turntable spin & DJ headbob animation
    if (djStyle !== 'OFF') {
      if (vinylLeftRef.current) vinylLeftRef.current.rotation.y += dt * 5.0;
      if (vinylRightRef.current) vinylRightRef.current.rotation.y += dt * 5.0;
      if (djBobRef.current) {
        djBobRef.current.position.y = 1.35 + Math.sin(state.clock.elapsedTime * 8) * 0.08;
        djBobRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 4) * 0.1;
      }
    }

    if (!player) return;

    // Proximity to DJ stage (X=30, Z=-920)
    const distToDJ = Math.hypot(player.x - 30, player.z - (-920));
    window.nearDJBooth = distToDJ < 12.0;

    // Superpipe amplitude physics check
    if (player.z <= pipeZStart && player.z >= pipeZEnd && Math.abs(player.x - pipeX) < 12.0) {
      const offsetFromCenter = Math.abs(player.x - pipeX);
      // When rider hits the steep vertical transition (7.5m - 9.8m from center)
      if (offsetFromCenter > 7.5 && player.isAirborne) {
        if (crowdCooldown.current <= 0) {
          SoundEngine.playCrowdCheer(3.0);
          SoundEngine.triggerHaptic('heavy', 200);
          if (window.addTrickScore) window.addTrickScore(2000, "SUPERPIPE MASSIVE AIR!");
          crowdCooldown.current = 4.0;
        }
      }
    }

    if (crowdCooldown.current > 0) {
      crowdCooldown.current -= dt;
    }
  });

  return (
    <group name="BaseVillage">
      {/* ========================================================= */}
      {/* 1. OLYMPIC 22-FOOT COMPETITION SUPERPIPE                 */}
      {/* ========================================================= */}
      <group position={[pipeX, getTerrainHeight(pipeX, (pipeZStart + pipeZEnd) * 0.5), (pipeZStart + pipeZEnd) * 0.5]}>
        {/* Carved Superpipe Snow U-Trough */}
        <mesh position={[0, -2.5, 0]} rotation={[0, 0, 0]} receiveShadow>
          <cylinderGeometry args={[pipeRadius, pipeRadius, pipeLength, 32, 1, true, Math.PI * 0.9, Math.PI * 1.2]} />
          <meshStandardMaterial color="#f0f9ff" roughness={0.3} metalness={0.1} side={THREE.DoubleSide} />
        </mesh>

        {/* Blue Ice Coping Rails along Left and Right Lips */}
        <mesh position={[-pipeRadius + 0.5, 5.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, pipeLength, 12]} />
          <meshStandardMaterial color="#0284c7" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[pipeRadius - 0.5, 5.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, pipeLength, 12]} />
          <meshStandardMaterial color="#0284c7" metalness={0.9} roughness={0.1} />
        </mesh>

        {/* Superpipe Event Banners & Podium Start Arch */}
        <group position={[0, 5.5, pipeLength * 0.5]}>
          <mesh castShadow>
            <boxGeometry args={[22, 1.2, 0.4]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <mesh position={[0, 0, 0.25]}>
            <planeGeometry args={[18, 0.9]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        </group>
      </group>

      {/* 6 Stadium Floodlight Pylons */}
      {stadiumLights.map((sl, idx) => {
        const groundY = getTerrainHeight(sl.x, sl.z);
        return (
          <group key={`stadium_${idx}`} position={[sl.x, groundY, sl.z]}>
            {/* Pylon Column */}
            <mesh position={[0, 11, 0]} castShadow>
              <cylinderGeometry args={[0.35, 0.6, 22, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.8} />
            </mesh>
            {/* Floodlight Head Bank */}
            <mesh position={[0, 22.5, 0]} rotation={[0.4, sl.x > pipeX ? -0.4 : 0.4, 0]}>
              <boxGeometry args={[3.2, 1.8, 0.8]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            {/* Glowing Emissive Bulb Panel */}
            <mesh position={[0, 22.5, 0.45]} rotation={[0.4, sl.x > pipeX ? -0.4 : 0.4, 0]}>
              <planeGeometry args={[2.8, 1.4]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            {/* Real Three.js Stadium Spot Lighting */}
            <pointLight position={[0, 22, 0]} color="#f8fafc" intensity={2.8} distance={60} decay={2} />
          </group>
        );
      })}

      {/* ========================================================= */}
      {/* 2. APRES-SKI SWISS CHALET PLAZA                           */}
      {/* ========================================================= */}
      {chalets.map((ch) => {
        const groundY = getTerrainHeight(ch.x, ch.z);
        return (
          <group key={ch.id} position={[ch.x, groundY, ch.z]} rotation={[0, ch.rotY, 0]}>
            {/* Heavy Timber Stone Base Foundation */}
            <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[14, 3, 11]} />
              <meshStandardMaterial color="#475569" roughness={0.9} />
            </mesh>
            {/* Wood Log Chalet Body */}
            <mesh position={[0, 5.0, 0]} castShadow receiveShadow>
              <boxGeometry args={[13.5, 4.2, 10.5]} />
              <meshStandardMaterial color="#78350f" roughness={0.85} />
            </mesh>
            {/* Steep Alpine Gable Snow Roof */}
            <mesh position={[0, 8.2, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
              <boxGeometry args={[9.5, 9.5, 12]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
            </mesh>
            {/* Stone Chimney with Smoke */}
            <mesh position={[4, 9.5, 2]}>
              <boxGeometry args={[1.2, 4.5, 1.2]} />
              <meshStandardMaterial color="#334155" roughness={0.9} />
            </mesh>
            {/* Warm Glowing Tavern Windows */}
            {[-4, 0, 4].map((wx, wIdx) => (
              <mesh key={`win_${wIdx}`} position={[wx, 4.8, 5.32]}>
                <planeGeometry args={[1.6, 1.8]} />
                <meshBasicMaterial color="#f59e0b" />
              </mesh>
            ))}
            {/* Warm Porch Lantern */}
            <pointLight position={[0, 3.8, 6.0]} color="#f97316" intensity={1.5} distance={15} />
          </group>
        );
      })}

      {/* Cobblestone Firepits */}
      {firepits.map((fp, fIdx) => {
        const groundY = getTerrainHeight(fp.x, fp.z);
        return (
          <group key={`fp_${fIdx}`} position={[fp.x, groundY, fp.z]}>
            {/* Stone Ring */}
            <mesh position={[0, 0.3, 0]} receiveShadow>
              <cylinderGeometry args={[2.0, 2.2, 0.6, 16]} />
              <meshStandardMaterial color="#475569" roughness={0.95} />
            </mesh>
            {/* Burning Embers / Logs */}
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[1.5, 1.5, 0.3, 12]} />
              <meshStandardMaterial color="#b45309" roughness={0.8} />
            </mesh>
            {/* Flickering Fire Flame Mesh */}
            <mesh position={[0, 1.0, 0]}>
              <coneGeometry args={[0.9, 1.4, 8]} />
              <meshBasicMaterial color="#ea580c" />
            </mesh>
            {/* Fire Light */}
            <pointLight position={[0, 1.2, 0]} color="#f97316" intensity={2.5} distance={16} decay={2} />
          </group>
        );
      })}

      {/* ========================================================= */}
      {/* 3. INTERACTIVE DJ TURNTABLE BOOTH & DANCE FLOOR           */}
      {/* ========================================================= */}
      <group position={[30, getTerrainHeight(30, -920), -920]}>
        {/* Raised Timber Stage Deck */}
        <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[10, 1.6, 8]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>

        {/* DJ Table Console */}
        <mesh position={[0, 2.1, 0]} castShadow>
          <boxGeometry args={[4.2, 1.0, 1.4]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} />
        </mesh>

        {/* Left Spinning Vinyl Turntable */}
        <mesh ref={vinylLeftRef} position={[-1.1, 2.65, 0]}>
          <cylinderGeometry args={[0.55, 0.55, 0.04, 24]} />
          <meshStandardMaterial color="#020617" roughness={0.1} metalness={0.9} />
        </mesh>

        {/* Right Spinning Vinyl Turntable */}
        <mesh ref={vinylRightRef} position={[1.1, 2.65, 0]}>
          <cylinderGeometry args={[0.55, 0.55, 0.04, 24]} />
          <meshStandardMaterial color="#020617" roughness={0.1} metalness={0.9} />
        </mesh>

        {/* Center DJ Mixer Console with Faders */}
        <mesh position={[0, 2.64, 0]}>
          <boxGeometry args={[0.9, 0.05, 0.8]} />
          <meshStandardMaterial color="#334155" metalness={0.8} />
        </mesh>

        {/* Neon Stage Backdrop Equalizer Screen */}
        <mesh position={[0, 4.2, -3.8]}>
          <planeGeometry args={[9, 4]} />
          <meshBasicMaterial color={djStyle === 'OFF' ? '#0f172a' : djStyle === 'SYNTHWAVE' ? '#ec4899' : djStyle === 'TECHNO' ? '#22c55e' : '#38bdf8'} />
        </mesh>

        {/* Dual Stacked PA Sound Monitor Speakers */}
        <mesh position={[-3.6, 2.6, 0]} castShadow>
          <boxGeometry args={[1.2, 2.2, 1.2]} />
          <meshStandardMaterial color="#090d16" />
        </mesh>
        <mesh position={[3.6, 2.6, 0]} castShadow>
          <boxGeometry args={[1.2, 2.2, 1.2]} />
          <meshStandardMaterial color="#090d16" />
        </mesh>

        {/* Animated DJ Character Figure */}
        <group ref={djBobRef} position={[0, 1.35, -0.7]}>
          {/* Torso */}
          <mesh position={[0, 1.2, 0]}>
            <boxGeometry args={[0.6, 0.8, 0.4]} />
            <meshStandardMaterial color="#e11d48" />
          </mesh>
          {/* Head */}
          <mesh position={[0, 1.8, 0]}>
            <sphereGeometry args={[0.22, 10, 10]} />
            <meshStandardMaterial color="#f87171" />
          </mesh>
          {/* Over-Ear Headphones */}
          <mesh position={[0, 1.8, 0]}>
            <torusGeometry args={[0.26, 0.04, 8, 16]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.8} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * 2D HUD Prompt for DJ Booth Track Switching
 */
export function BaseVillageHUD() {
  const [nearDJ, setNearDJ] = useState(false);
  const [activeStyle, setActiveStyle] = useState('OFF');

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setNearDJ(Boolean(window.nearDJBooth));
        setActiveStyle(window.activeDJStyle || 'OFF');
      }
    }, 100);
    return () => clearInterval(timer);
  }, []);

  if (!nearDJ) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '120px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 99998,
      background: 'rgba(15, 23, 42, 0.92)',
      border: '2px solid #ec4899',
      borderRadius: '14px',
      padding: '10px 24px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '6px',
      boxShadow: '0 0 25px rgba(236, 72, 153, 0.5)',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      color: '#ffffff'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 900, color: '#ec4899' }}>
        <span>🎧</span>
        <span>BASE VILLAGE DJ STAGE (TRACK: {activeStyle})</span>
      </div>
      <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
        PRESS <b style={{ color: '#f43f5e' }}>[T]</b> TO CYCLE GENRES (LO-FI / SYNTHWAVE / DNB / TECHNO / OFF)
      </div>
    </div>
  );
}
