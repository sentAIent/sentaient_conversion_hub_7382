import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { SoundEngine } from './SoundEngine';

export const DOG_BREEDS = [
  {
    id: 'doberman',
    name: 'Doberman Pinscher',
    role: 'Athletic Guard & Wildlife Deterrent',
    scale: 1.0,
    bodyColor: '#0f172a', // Sleek black
    chestColor: '#92400e', // Rust tan markings
    collarColor: '#dc2626',
    earType: 'pricked',
    tailType: 'docked',
    snoutType: 'sleek',
    hasKeg: false,
    topSpeed: 34,
    scentRadius: 20,
    desc: 'Sleek aerodynamic protector whose fierce bark intimidates wild fauna.'
  },
  {
    id: 'german_shepherd',
    name: 'German Shepherd',
    role: 'Alpine Patrol K-9 Tracker',
    scale: 1.05,
    bodyColor: '#1e293b', // Black saddle
    chestColor: '#b45309', // Rich tan
    collarColor: '#3b82f6',
    earType: 'pricked',
    tailType: 'long',
    snoutType: 'medium',
    hasKeg: false,
    topSpeed: 31,
    scentRadius: 26,
    desc: 'Loyal mountain patrol veteran with acute scent tracking for buried gear.'
  },
  {
    id: 'malinois',
    name: 'Belgian Malinois',
    role: 'Tactical Search & High-Speed Pursuit',
    scale: 0.95,
    bodyColor: '#d97706', // Warm fawn
    chestColor: '#1e293b', // Black mask
    collarColor: '#ef4444',
    earType: 'pricked',
    tailType: 'long',
    snoutType: 'sleek',
    hasKeg: false,
    topSpeed: 36,
    scentRadius: 22,
    desc: 'Ultra-agile military canine tuned to keep pace with turbo snowmobiles.'
  },
  {
    id: 'golden_retriever',
    name: 'Golden Retriever',
    role: 'Rapid Trench Excavator & Morale Booster',
    scale: 1.02,
    bodyColor: '#f59e0b', // Warm golden
    chestColor: '#fef3c7',
    collarColor: '#10b981',
    earType: 'floppy',
    tailType: 'plume',
    snoutType: 'medium',
    hasKeg: false,
    topSpeed: 29,
    scentRadius: 24,
    desc: 'Joyful retriever that rapidly digs through snow banks with boundless enthusiasm.'
  },
  {
    id: 'cane_corso',
    name: 'Cane Corso',
    role: 'Big-Mountain Alpha Guardian',
    scale: 1.14,
    bodyColor: '#334155', // Slate charcoal
    chestColor: '#1e293b',
    collarColor: '#475569',
    earType: 'pricked',
    tailType: 'docked',
    snoutType: 'broad',
    hasKeg: false,
    topSpeed: 30,
    scentRadius: 21,
    desc: 'Muscular Italian mastiff whose deep chest bark deters mountain predators.'
  },
  {
    id: 'bullmastiff',
    name: 'Bullmastiff',
    role: 'Deep-Powder Snow Bulldozer',
    scale: 1.18,
    bodyColor: '#b45309', // Fawn brindle
    chestColor: '#0f172a', // Black muzzle
    collarColor: '#ea580c',
    earType: 'floppy',
    tailType: 'long',
    snoutType: 'broad',
    hasKeg: false,
    topSpeed: 27,
    scentRadius: 23,
    desc: 'Heavyweight powerhouse that plows direct tracks through waist-deep powder.'
  },
  {
    id: 'akita',
    name: 'Akita Inu',
    role: 'Sub-Zero Blizzard & Spindrift Specialist',
    scale: 1.08,
    bodyColor: '#ea580c', // Japanese red-fawn
    chestColor: '#ffffff', // Urajiro white
    collarColor: '#dc2626',
    earType: 'pricked',
    tailType: 'curled',
    snoutType: 'bear',
    hasKeg: false,
    topSpeed: 28,
    scentRadius: 22,
    desc: 'Dense double-coated northern breed that charges fearlessly through whiteout spindrift.'
  },
  {
    id: 'keeshond',
    name: 'Keeshond',
    role: 'Cold-Weather Agile Scout & Flare Tracker',
    scale: 0.88,
    bodyColor: '#64748b', // Silver-grey ruff
    chestColor: '#f1f5f9',
    collarColor: '#8b5cf6',
    earType: 'pricked',
    tailType: 'curled',
    snoutType: 'spitz',
    hasKeg: false,
    topSpeed: 30,
    scentRadius: 20,
    desc: 'Compact lion-maned spitz with spectacles markings, navigating frozen technical crags.'
  },
  {
    id: 'saint_bernard',
    name: 'Saint Bernard',
    role: 'Avalanche Deep Digger & Keg Warmer',
    scale: 1.2,
    bodyColor: '#92400e', // Russet red
    chestColor: '#ffffff',
    collarColor: '#b45309', // Swiss wood brandy keg
    earType: 'floppy',
    tailType: 'long',
    snoutType: 'broad',
    hasKeg: true,
    topSpeed: 28,
    scentRadius: 25,
    desc: 'Classic Swiss Alps rescue titan with wooden rum barrel collar and heavy digging power.'
  },
  {
    id: 'bernese',
    name: 'Bernese Mountain Dog',
    role: 'Alpine Pack Dog & Freeride Trail Guide',
    scale: 1.14,
    bodyColor: '#090d16', // Jet black
    chestColor: '#ffffff', // White chest blaze & rust markings
    collarColor: '#b45309',
    earType: 'floppy',
    tailType: 'plume',
    snoutType: 'medium',
    hasKeg: false,
    topSpeed: 28,
    scentRadius: 24,
    desc: 'Majestic tricolor mountain canine with thick cold-shield coat and surefooted agility.'
  }
];

if (typeof window !== 'undefined') {
  window.activeDogBreed = 'saint_bernard';
  window.dogCompanionPos = { x: 0, y: 0, z: 0 };
}

export function RescueDog() {
  const [breedId, setBreedId] = useState('saint_bernard');
  const dogRef = useRef();
  const legFrontLeft = useRef();
  const legFrontRight = useRef();
  const legBackLeft = useRef();
  const legBackRight = useRef();
  const tailRef = useRef();
  const headRef = useRef();

  const dogPos = useRef({ x: 4, y: 0, z: 890 });
  const barkCooldown = useRef(0);
  const digTimer = useRef(0);

  const cfg = useMemo(() => DOG_BREEDS.find(b => b.id === breedId) || DOG_BREEDS[0], [breedId]);

  // Sync global breed changes
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined' && window.activeDogBreed && window.activeDogBreed !== breedId) {
        setBreedId(window.activeDogBreed);
      }
    }, 200);
    return () => clearInterval(timer);
  }, [breedId]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player || !dogRef.current) return;

    // Check if player is riding a snowmobile: Dog hops onto rear deck!
    if (window.playerRidingSnowmobile) {
      dogPos.current.x = player.x;
      dogPos.current.y = player.y + 0.5;
      dogPos.current.z = player.z + 1.2;
      dogRef.current.position.set(dogPos.current.x, dogPos.current.y, dogPos.current.z);
      dogRef.current.rotation.y = player.rotationY || 0;
      if (tailRef.current) tailRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 12) * 0.4;
      return;
    }

    // Companion target position (trotting 3m to the side and slightly behind rider)
    const targetX = player.x + 3.2;
    const targetZ = player.z + 2.5;
    const dx = targetX - dogPos.current.x;
    const dz = targetZ - dogPos.current.z;
    const distToRider = Math.hypot(dx, dz);

    // Scent Detection: Check if buried loot is nearby
    let nearLoot = null;
    if (window.droppedLoot && window.droppedLoot.length > 0) {
      window.droppedLoot.forEach((item) => {
        const ld = Math.hypot(dogPos.current.x - item.position[0], dogPos.current.z - item.position[2]);
        if (ld < cfg.scentRadius) {
          nearLoot = item;
        }
      });
    }

    // AI Direction determination
    let moveTargetX = targetX;
    let moveTargetZ = targetZ;

    if (nearLoot) {
      moveTargetX = nearLoot.position[0];
      moveTargetZ = nearLoot.position[2];
      const distToLoot = Math.hypot(dogPos.current.x - nearLoot.position[0], dogPos.current.z - nearLoot.position[2]);
      if (distToLoot < 2.0) {
        // Digging at snow!
        digTimer.current += dt;
        if (digTimer.current > 0.4) {
          digTimer.current = 0;
          SoundEngine.playDogDig();
          SoundEngine.triggerHaptic('light', 60);
        }
      }
      if (barkCooldown.current <= 0) {
        SoundEngine.playDogBark(cfg.id);
        barkCooldown.current = 4.0;
      }
    }

    if (barkCooldown.current > 0) barkCooldown.current -= dt;

    // Movement Physics
    const chaseDx = moveTargetX - dogPos.current.x;
    const chaseDz = moveTargetZ - dogPos.current.z;
    const chaseDist = Math.hypot(chaseDx, chaseDz);

    if (chaseDist > 1.2) {
      const speed = Math.min(cfg.topSpeed, Math.max(player.speed || 15, 14) + chaseDist * 1.5);
      dogPos.current.x += (chaseDx / chaseDist) * speed * dt;
      dogPos.current.z += (chaseDz / chaseDist) * speed * dt;
      dogRef.current.rotation.y = Math.atan2(chaseDx, chaseDz);

      // Running Leg Trot Animation
      const legCycle = Math.sin(state.clock.elapsedTime * 16);
      if (legFrontLeft.current) legFrontLeft.current.rotation.x = legCycle * 0.6;
      if (legFrontRight.current) legFrontRight.current.rotation.x = -legCycle * 0.6;
      if (legBackLeft.current) legBackLeft.current.rotation.x = -legCycle * 0.6;
      if (legBackRight.current) legBackRight.current.rotation.x = legCycle * 0.6;
    } else {
      // Idle sitting / tail wagging
      if (legFrontLeft.current) legFrontLeft.current.rotation.x = 0;
      if (legFrontRight.current) legFrontRight.current.rotation.x = 0;
    }

    const groundY = getTerrainHeight(dogPos.current.x, dogPos.current.z);
    dogPos.current.y = groundY;
    dogRef.current.position.set(dogPos.current.x, dogPos.current.y, dogPos.current.z);

    // Tail Wagging
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 10) * 0.5;
    }

    if (typeof window !== 'undefined') {
      window.dogCompanionPos = dogPos.current;
    }
  });

  return (
    <group ref={dogRef} scale={[cfg.scale, cfg.scale, cfg.scale]}>
      {/* 1. Main Dog Body Torso */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.35, 0.38, 0.85]} />
        <meshStandardMaterial color={cfg.bodyColor} roughness={0.7} />
      </mesh>

      {/* Chest Underbelly Fluff */}
      <mesh position={[0, 0.42, 0.15]}>
        <boxGeometry args={[0.32, 0.3, 0.5]} />
        <meshStandardMaterial color={cfg.chestColor} roughness={0.8} />
      </mesh>

      {/* 2. Head & Snout */}
      <group ref={headRef} position={[0, 0.68, 0.4]}>
        <mesh castShadow>
          <boxGeometry args={[
            cfg.snoutType === 'broad' ? 0.34 : 0.28,
            0.28,
            cfg.snoutType === 'bear' ? 0.34 : 0.32
          ]} />
          <meshStandardMaterial color={cfg.bodyColor} roughness={0.7} />
        </mesh>
        {/* Snout Muzzle */}
        <mesh position={[0, -0.06, cfg.snoutType === 'sleek' ? 0.25 : 0.22]}>
          <boxGeometry args={[
            cfg.snoutType === 'broad' ? 0.22 : cfg.snoutType === 'sleek' ? 0.14 : 0.18,
            cfg.snoutType === 'broad' ? 0.18 : 0.15,
            cfg.snoutType === 'sleek' ? 0.28 : 0.22
          ]} />
          <meshStandardMaterial color={cfg.chestColor} roughness={0.6} />
        </mesh>
        {/* Black Nose */}
        <mesh position={[0, -0.02, cfg.snoutType === 'sleek' ? 0.39 : 0.34]}>
          <sphereGeometry args={[0.042, 6, 6]} />
          <meshStandardMaterial color="#020617" />
        </mesh>
        {/* Left & Right Ears */}
        {cfg.earType === 'pricked' ? (
          <>
            <mesh position={[-0.12, 0.22, 0.02]} rotation={[0, 0, 0.15]}>
              <coneGeometry args={[0.065, 0.2, 4]} />
              <meshStandardMaterial color={cfg.bodyColor} />
            </mesh>
            <mesh position={[0.12, 0.22, 0.02]} rotation={[0, 0, -0.15]}>
              <coneGeometry args={[0.065, 0.2, 4]} />
              <meshStandardMaterial color={cfg.bodyColor} />
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[-0.16, 0.1, 0.05]} rotation={[0, 0, -0.4]}>
              <boxGeometry args={[0.06, 0.22, 0.12]} />
              <meshStandardMaterial color={cfg.bodyColor} />
            </mesh>
            <mesh position={[0.16, 0.1, 0.05]} rotation={[0, 0, 0.4]}>
              <boxGeometry args={[0.06, 0.22, 0.12]} />
              <meshStandardMaterial color={cfg.bodyColor} />
            </mesh>
          </>
        )}
      </group>

      {/* 3. Collar / Harness */}
      <mesh position={[0, 0.55, 0.32]}>
        <torusGeometry args={[0.2, 0.04, 8, 16]} />
        <meshStandardMaterial color={cfg.collarColor} />
      </mesh>

      {/* Swiss Brandy Barrel for Saint Bernard */}
      {cfg.hasKeg && (
        <group position={[0, 0.35, 0.4]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.22, 12]} />
          <meshStandardMaterial color="#78350f" metalness={0.2} roughness={0.6} />
        </group>
      )}

      {/* 4. 4 Animated Running Legs */}
      <mesh ref={legFrontLeft} position={[-0.14, 0.22, 0.3]} castShadow>
        <boxGeometry args={[0.1, 0.44, 0.12]} />
        <meshStandardMaterial color={cfg.bodyColor} />
      </mesh>
      <mesh ref={legFrontRight} position={[0.14, 0.22, 0.3]} castShadow>
        <boxGeometry args={[0.1, 0.44, 0.12]} />
        <meshStandardMaterial color={cfg.bodyColor} />
      </mesh>
      <mesh ref={legBackLeft} position={[-0.14, 0.22, -0.3]} castShadow>
        <boxGeometry args={[0.1, 0.44, 0.12]} />
        <meshStandardMaterial color={cfg.bodyColor} />
      </mesh>
      <mesh ref={legBackRight} position={[0.14, 0.22, -0.3]} castShadow>
        <boxGeometry args={[0.1, 0.44, 0.12]} />
        <meshStandardMaterial color={cfg.bodyColor} />
      </mesh>

      {/* 5. Wagging Tail */}
      <group ref={tailRef} position={[0, 0.55, -0.42]}>
        {cfg.tailType === 'docked' ? (
          <mesh rotation={[-0.5, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.14, 6]} />
            <meshStandardMaterial color={cfg.bodyColor} />
          </mesh>
        ) : cfg.tailType === 'curled' ? (
          <mesh rotation={[0.4, 0, 0]} position={[0, 0.12, 0.05]}>
            <torusGeometry args={[0.12, 0.045, 8, 12, Math.PI * 1.5]} />
            <meshStandardMaterial color={cfg.bodyColor} />
          </mesh>
        ) : (
          <mesh rotation={[-0.4, 0, 0]}>
            <cylinderGeometry args={[0.035, cfg.tailType === 'plume' ? 0.08 : 0.055, 0.38, 6]} />
            <meshStandardMaterial color={cfg.bodyColor} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/**
 * 2D HUD for Dog Breed Switching and Interaction
 */
export function RescueDogHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentBreed, setCurrentBreed] = useState('saint_bernard');

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'k' || e.key === 'K') {
        setIsOpen(prev => !prev);
      }
      if (e.key === 'j' || e.key === 'J') {
        // Pet the dog!
        SoundEngine.playDogBark(currentBreed);
        SoundEngine.triggerHaptic('medium', 120);
        if (window.setNotification) window.setNotification("🐕 Good dog! Pet companion (+100 Love)");
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentBreed]);

  const selectBreed = (id) => {
    setCurrentBreed(id);
    if (typeof window !== 'undefined') {
      window.activeDogBreed = id;
    }
    SoundEngine.playDogBark(id);
    setIsOpen(false);
  };

  return (
    <>
      {isOpen && (
        <div style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 99999,
          background: 'rgba(15, 23, 42, 0.96)',
          border: '2px solid #f59e0b',
          borderRadius: '20px',
          padding: '24px',
          width: '580px',
          maxWidth: '92vw',
          maxHeight: '82vh',
          overflowY: 'auto',
          color: '#ffffff',
          boxShadow: '0 0 40px rgba(245, 158, 11, 0.5)',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#f59e0b' }}>
              🐕 ALPINE RESCUE DOG COMPANION QUIVER
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
          <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '18px' }}>
            Choose your loyal mountain rescue companion. Each breed features specialized agility, digging speed, scent tracking, and rides on your hijacked snowmobiles!
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {DOG_BREEDS.map((breed) => (
              <div
                key={breed.id}
                style={{
                  background: currentBreed === breed.id ? 'rgba(245, 158, 11, 0.2)' : 'rgba(30, 41, 59, 0.8)',
                  border: currentBreed === breed.id ? '2px solid #f59e0b' : '1px solid #475569',
                  borderRadius: '12px',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 900, color: '#ffffff' }}>
                    {breed.name} <span style={{ fontSize: '11px', color: '#38bdf8' }}>• {breed.role}</span>
                  </div>
                  <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
                    {breed.desc}
                  </div>
                </div>
                <button
                  onClick={() => selectBreed(breed.id)}
                  style={{
                    background: currentBreed === breed.id ? '#10b981' : '#f59e0b',
                    border: 'none',
                    color: '#ffffff',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontWeight: 900,
                    fontSize: '11px',
                    cursor: 'pointer'
                  }}
                >
                  {currentBreed === breed.id ? 'ACTIVE' : 'SELECT'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Dog Launcher Button */}
      <button
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed',
          bottom: '172px',
          right: '24px',
          zIndex: 99996,
          background: 'linear-gradient(135deg, #d97706, #b45309)',
          border: '2px solid #fbbf24',
          color: '#fff',
          padding: '8px 18px',
          borderRadius: '12px',
          fontWeight: 900,
          fontSize: '12px',
          cursor: 'pointer',
          boxShadow: '0 0 20px rgba(245, 158, 11, 0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        <span>🐕</span>
        <span>[K] RESCUE DOG</span>
      </button>
    </>
  );
}
