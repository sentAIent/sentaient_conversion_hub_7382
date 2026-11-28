// Ski Patrol Pursuit & Snowmobile Hijacking Engine ("Grand Theft Snowmobile")
// Features 3D procedural Ski-Doo snowmobiles, patrol drivers, wanted level stars, hijacking combat,
// driving physics with rear-rack snowboard mount, and seamless mount/dismount.

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight, getTerrainNormal } from './Terrain';
import { soundEngine } from './SoundEngine';
import { SnowboardModel, getActiveBoardId } from './BoardQuiver';

// Global patrol and vehicle references
if (typeof window !== 'undefined') {
  window.wantedStars = window.wantedStars || 0;
  window.playerRidingSnowmobile = false;
  window.snowmobilesList = [];
}

export function SnowmobileManager({ active = true }) {
  const [snowmobiles, setSnowmobiles] = useState(() => [
    {
      id: 'patrol_sled_1',
      x: -18,
      z: 550,
      y: 0,
      speed: 0,
      targetSpeed: 18,
      rotY: Math.PI,
      hasDriver: true,
      driverKnockedOut: false,
      isPlayerMounted: false,
      strobePhase: 0,
    },
    {
      id: 'patrol_sled_2',
      x: 18,
      z: 320,
      y: 0,
      speed: 0,
      targetSpeed: 22,
      rotY: Math.PI,
      hasDriver: true,
      driverKnockedOut: false,
      isPlayerMounted: false,
      strobePhase: Math.PI,
    },
    {
      id: 'patrol_sled_3',
      x: 0,
      z: -160,
      y: 0,
      speed: 0,
      targetSpeed: 24,
      rotY: Math.PI,
      hasDriver: true,
      driverKnockedOut: false,
      isPlayerMounted: false,
      strobePhase: 1.5,
    },
  ]);

  const keysPressed = useRef({});
  const lastCombatCheck = useRef(0);
  const heatDecayTimer = useRef(0);

  // Keyboard handler for vehicle steering and mount/dismount
  useEffect(() => {
    const onKeyDown = (e) => {
      keysPressed.current[e.key.toLowerCase()] = true;
      if (e.key === 'e' || e.key === 'E') {
        toggleMountDismount();
      }
    };
    const onKeyUp = (e) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.triggerSnowmobileMount = () => toggleMountDismount(true);
      window.triggerSnowmobileDismount = () => toggleMountDismount(false);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }
  }, [snowmobiles]);

  // Handle Mount / Dismount
  const toggleMountDismount = (forceMount = null) => {
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player) return;

    if (window.playerRidingSnowmobile) {
      // Dismount: jump off snowmobile back to snowboard
      window.playerRidingSnowmobile = false;
      soundEngine.playGrindDismount();

      setSnowmobiles((prev) =>
        prev.map((s) => (s.isPlayerMounted ? { ...s, isPlayerMounted: false, speed: 0 } : s))
      );
      return;
    }

    // Try to mount nearest empty/hijacked snowmobile within 4.5m
    let nearest = null;
    let minDist = 4.5;
    for (const s of snowmobiles) {
      const d = Math.hypot(s.x - player.x, s.z - player.z);
      if (d < minDist && (!s.hasDriver || s.driverKnockedOut)) {
        minDist = d;
        nearest = s;
      }
    }

    if (nearest) {
      window.playerRidingSnowmobile = true;
      soundEngine.playGateChime();

      setSnowmobiles((prev) =>
        prev.map((s) =>
          s.id === nearest.id ? { ...s, isPlayerMounted: true, hasDriver: false } : s
        )
      );
    }
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player) return;

    // Check wanted heat generation from skier smackdowns and chains
    const totalCrimes = (window.skiersKO || 0) * 0.5 + (window.skiersBuried || 0) * 1.0 + (window.silverChainsLooted || 0) * 1.0 + (window.goldChainsLooted || 0) * 2.0;
    const computedStars = Math.min(5, Math.floor(totalCrimes));
    if (computedStars > (window.wantedStars || 0)) {
      window.wantedStars = computedStars;
    }

    // Decay wanted stars if out of sight
    heatDecayTimer.current += dt;
    if (heatDecayTimer.current >= 12.0) {
      heatDecayTimer.current = 0;
      if (window.wantedStars > 0) window.wantedStars = Math.max(0, window.wantedStars - 1);
    }

    // Check melee attacks against patrol drivers
    const now = Date.now();
    if (now - lastCombatCheck.current > 120) {
      lastCombatCheck.current = now;

      // Projectiles or player melee swing hitting patrol driver
      snowmobiles.forEach((sled) => {
        if (sled.hasDriver && !sled.driverKnockedOut) {
          const distToPlayer = Math.hypot(sled.x - player.x, sled.z - player.z);
          // If player swings melee while close
          if (distToPlayer < 3.8 && (player.isSwinging || (keysPressed.current['m'] && distToPlayer < 3.2))) {
            sled.driverKnockedOut = true;
            sled.hasDriver = false;
            sled.speed *= 0.2;
            soundEngine.playSmackdownHit();
            // Drop loot from patrol driver
            if (window.droppedLoot) {
              window.droppedLoot.push({
                id: Math.random().toString(),
                position: [sled.x, 0.4, sled.z - 1.2],
                type: 'silver_chain',
              });
            }
          }
        }
      });
    }

    // Update each snowmobile physics
    let mountedSled = null;

    setSnowmobiles((prev) =>
      prev.map((sled) => {
        const updated = { ...sled };
        updated.y = getTerrainHeight(updated.x, updated.z);

        if (updated.isPlayerMounted) {
          mountedSled = updated;

          // Player controls the snowmobile
          const keys = keysPressed.current;
          const isAccelerating = keys['w'] || keys['arrowup'];
          const isReversing = keys['s'] || keys['arrowdown'];
          const isSteeringLeft = keys['a'] || keys['arrowleft'];
          const isSteeringRight = keys['d'] || keys['arrowright'];
          const isHandbraking = keys[' '];
          const isBoosting = keys['shift'] || keys['n'];

          const maxSpeed = isBoosting ? 42 : 32; // ~150 km/h with turbo boost
          const accel = isBoosting ? 26 : 18;

          if (isAccelerating) {
            updated.speed = Math.min(maxSpeed, updated.speed + accel * dt);
          } else if (isReversing) {
            updated.speed = Math.max(-10, updated.speed - 12 * dt);
          } else {
            updated.speed = THREE.MathUtils.lerp(updated.speed, 0, dt * (isHandbraking ? 4.5 : 1.2));
          }

          if (isSteeringLeft) {
            updated.rotY += 2.2 * dt * (updated.speed >= 0 ? 1 : -1);
          }
          if (isSteeringRight) {
            updated.rotY -= 2.2 * dt * (updated.speed >= 0 ? 1 : -1);
          }

          // Advance position along forward vector
          updated.x -= Math.sin(updated.rotY) * updated.speed * dt;
          updated.z -= Math.cos(updated.rotY) * updated.speed * dt;

          // Sync player's position and camera to snowmobile
          player.x = updated.x;
          player.y = updated.y + 0.65;
          player.z = updated.z;
          player.rotationY = updated.rotY;
          player.speed = Math.abs(updated.speed);

          // Update audio
          soundEngine.updateSnowmobileEngine({
            speed: Math.abs(updated.speed) * 3.6,
            isMounted: true,
            isBoosting,
          });

          // Reset if reached base of mountain
          if (updated.z < -950) {
            updated.z = 800;
          }
        } else if (updated.hasDriver && !updated.driverKnockedOut) {
          // Ski Patrol Pursuit AI
          const wanted = window.wantedStars || 0;
          const distToPlayer = Math.hypot(updated.x - player.x, updated.z - player.z);

          if (wanted >= 2 && distToPlayer < 90) {
            // Chase the player!
            const targetAngle = Math.atan2(updated.x - player.x, updated.z - player.z);
            updated.rotY = THREE.MathUtils.lerp(updated.rotY, targetAngle, dt * 2.5);
            updated.speed = THREE.MathUtils.lerp(updated.speed, 26, dt * 2.0);
          } else {
            // Patrol cruise down the mountain
            updated.speed = THREE.MathUtils.lerp(updated.speed, 14, dt * 1.5);
          }

          updated.x -= Math.sin(updated.rotY) * updated.speed * dt;
          updated.z -= Math.cos(updated.rotY) * updated.speed * dt;

          if (updated.z < -950) {
            updated.z = 800;
          }
        } else {
          // Idle abandoned sled decelerating to stop
          updated.speed = THREE.MathUtils.lerp(updated.speed, 0, dt * 3.0);
          updated.x -= Math.sin(updated.rotY) * updated.speed * dt;
          updated.z -= Math.cos(updated.rotY) * updated.speed * dt;
        }

        return updated;
      })
    );

    // If player is not riding, shut down engine sound
    if (!window.playerRidingSnowmobile) {
      soundEngine.updateSnowmobileEngine({ isMounted: false });
    }

    // Line-of-sight evasion in Glacial Ice Caves (Z in [150, 350], |X| < 14) or deep pine glades (|X| > 55)
    if (typeof window !== 'undefined' && window.wantedStars > 0 && player) {
      const inIceCaves = (player.z <= 350 && player.z >= 150 && Math.abs(player.x) < 14) || window.isInIceCavern;
      const inGlades = Math.abs(player.x) > 55;
      if (inIceCaves || inGlades) {
        heatDecayTimer.current = (heatDecayTimer.current || 0) + dt;
        if (heatDecayTimer.current > 4.0) {
          window.wantedStars = 0;
          heatDecayTimer.current = 0;
          soundEngine.updatePatrolSirenLoop(false);
          if (window.setNotification) window.setNotification("⭐️ EVADED! Ski Patrol lost suspect in the glades");
        }
      } else {
        heatDecayTimer.current = 0;
      }
    }

    // Siren loop update based on Wanted heat level
    if (typeof window !== 'undefined') {
      const wanted = window.wantedStars || 0;
      if (wanted >= 4) {
        soundEngine.updatePatrolSirenLoop(true, 0.25);
      } else {
        soundEngine.updatePatrolSirenLoop(false);
      }
    }

    if (typeof window !== 'undefined') {
      window.snowmobilesList = snowmobiles;
    }
  });

  return (
    <group name="snowmobile_manager_root">
      {snowmobiles.map((sled) => (
        <SnowmobileMesh key={sled.id} sled={sled} />
      ))}
      <SkiPatrolChopper />
      <SkiPatrolRoadblocks />
    </group>
  );
}

// 3D Procedural Ski-Doo Snowmobile Model
function SnowmobileMesh({ sled }) {
  const meshRef = useRef();
  const strobeRef = useRef();
  const normal = getTerrainNormal(sled.x, sled.z);

  useFrame((state) => {
    if (!meshRef.current) return;
    // Align snowmobile to terrain slope
    meshRef.current.position.set(sled.x, sled.y + 0.35, sled.z);
    meshRef.current.rotation.y = sled.rotY;

    // Red & Blue Emergency Strobe Flashing
    if (strobeRef.current && sled.hasDriver && !sled.driverKnockedOut) {
      const flash = Math.sin(state.clock.getElapsedTime() * 12 + sled.strobePhase) > 0;
      strobeRef.current.material.color.set(flash ? '#ef4444' : '#3b82f6');
      strobeRef.current.material.emissive.set(flash ? '#ef4444' : '#3b82f6');
    }
  });

  const activeBoard = getActiveBoardId();

  return (
    <group ref={meshRef}>
      {/* 1. Main Aerodynamic Chassis Cowl (Ski Patrol Red) */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[1.1, 0.6, 2.6]} />
        <meshStandardMaterial color="#dc2626" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* White Ski Patrol Cross Insignia */}
      <mesh position={[0, 0.76, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.45, 0.45]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* 2. Polycarbonate Windshield */}
      <mesh position={[0, 0.95, 0.45]} rotation={[-0.45, 0, 0]}>
        <planeGeometry args={[0.9, 0.55]} />
        <meshStandardMaterial color="#38bdf8" transparent opacity={0.5} roughness={0.1} />
      </mesh>

      {/* 3. Handlebars & Grips */}
      <group position={[0, 0.9, 0.15]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.9, 8]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} />
        </mesh>
      </group>

      {/* 4. High-Intensity Projector Headlight */}
      <mesh position={[0, 0.6, 1.32]}>
        <sphereGeometry args={[0.15, 12, 12]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>

      {/* Forward Headlight Beam Spotlight */}
      <spotLight
        position={[0, 0.6, 1.4]}
        target-position={[0, -2, 18]}
        color="#fef08a"
        intensity={sled.isPlayerMounted || (sled.hasDriver && !sled.driverKnockedOut) ? 2.5 : 0}
        distance={60}
        angle={Math.PI / 5}
        penumbra={0.5}
      />

      {/* 5. Emergency Red/Blue Pursuit Strobe Bar */}
      {sled.hasDriver && !sled.driverKnockedOut && (
        <mesh ref={strobeRef} position={[0, 1.15, 0.1]}>
          <boxGeometry args={[0.5, 0.1, 0.12]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.5} />
        </mesh>
      )}

      {/* 6. Front Twin Steerable Ski Blades with Shock Struts */}
      {[-0.45, 0.45].map((xOff, idx) => (
        <group key={"ski_" + idx} position={[xOff, -0.2, 0.7]}>
          {/* Shock strut */}
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.5, 6]} />
            <meshStandardMaterial color="#475569" metalness={0.9} />
          </mesh>
          {/* Carbon/Steel Ski Blade */}
          <mesh position={[0, 0, 0.15]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.14, 0.03, 1.5]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} />
          </mesh>
        </group>
      ))}

      {/* 7. Rear Rubberized Caterpillar Drive Track */}
      <mesh position={[0, -0.15, -0.6]}>
        <boxGeometry args={[0.65, 0.28, 1.6]} />
        <meshStandardMaterial color="#1e293b" roughness={0.95} />
      </mesh>

      {/* 8. Rear Aluminum Cargo Rack */}
      <group position={[0, 0.55, -1.05]}>
        <mesh>
          <boxGeometry args={[0.9, 0.15, 0.6]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.2} wireframe={true} />
        </mesh>

        {/* --- MOUNTED SNOWBOARD ON REAR RACK --- */}
        {/* When the player hijacks & drives the snowmobile, their active board is strapped to the back! */}
        {sled.isPlayerMounted && (
          <group position={[0, 0.18, 0]} rotation={[0.15, Math.PI / 2, 0]} scale={[0.85, 0.85, 0.85]}>
            <SnowboardModel archetype={activeBoard} flexAmount={0} />
            {/* Dual Yellow Tension Hold-Down Straps */}
            {[-0.3, 0.3].map((sX, sIdx) => (
              <mesh key={"strap_" + sIdx} position={[sX, 0.06, 0]}>
                <boxGeometry args={[0.04, 0.08, 0.32]} />
                <meshBasicMaterial color="#facc15" />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* 9. Ski Patrol Driver (Rendered if not hijacked) */}
      {sled.hasDriver && !sled.driverKnockedOut && (
        <group position={[0, 0.85, -0.15]}>
          {/* Red Ski Patrol Torso */}
          <mesh>
            <boxGeometry args={[0.55, 0.8, 0.4]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.8} />
          </mesh>
          {/* Helmet & Goggles */}
          <mesh position={[0, 0.6, 0]}>
            <sphereGeometry args={[0.22, 10, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.6, 0.18]}>
            <boxGeometry args={[0.3, 0.1, 0.1]} />
            <meshStandardMaterial color="#0284c7" metalness={0.9} />
          </mesh>
        </group>
      )}

      {/* 10. Floating Holographic Hijack Prompt if empty & nearby */}
      {!sled.hasDriver && !sled.isPlayerMounted && (
        <group position={[0, 1.6, 0]}>
          <mesh>
            <planeGeometry args={[2.2, 0.45]} />
            <meshBasicMaterial color="#0284c7" transparent opacity={0.8} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// 3D Ski Patrol Level 4/5 Interceptor Pursuit Chopper
function SkiPatrolChopper() {
  const groupRef = useRef();
  const rotorRef = useRef();
  const strobeRef = useRef();
  const netRef = useRef();
  const netFallProg = useRef(0);
  const [active, setActive] = useState(false);

  useFrame((state, delta) => {
    const wanted = typeof window !== 'undefined' ? window.wantedStars || 0 : 0;
    const isPursuing = wanted >= 4;
    if (active !== isPursuing) setActive(isPursuing);
    if (!isPursuing || !groupRef.current) return;

    const player = window.playerWorldPos;
    if (!player) return;

    const targetX = player.x + Math.sin(state.clock.elapsedTime * 0.8) * 6;
    const groundY = getTerrainHeight(targetX, player.z + 14);
    const targetY = groundY + 28;
    const targetZ = player.z + 14;

    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, delta * 2.0);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, delta * 2.0);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, delta * 2.0);

    groupRef.current.lookAt(player.x, player.y, player.z);

    if (rotorRef.current) {
      rotorRef.current.rotation.y += delta * 42.0;
    }

    if (strobeRef.current) {
      const flash = Math.sin(state.clock.elapsedTime * 16) > 0;
      strobeRef.current.material.color.set(flash ? '#ef4444' : '#3b82f6');
      strobeRef.current.material.emissive.set(flash ? '#ef4444' : '#3b82f6');
    }

    if (wanted >= 5 && netRef.current) {
      netFallProg.current += delta * 0.35;
      if (netFallProg.current >= 1.0) {
        netFallProg.current = 0;
        const distToGround = Math.hypot(player.x - groupRef.current.position.x, player.z - groupRef.current.position.z);
        if (distToGround < 5.0) {
          player.isSnared = true;
          if (window.setNotification) window.setNotification("⚠️ SNOW NET HIT! Speed cut by 60%");
          setTimeout(() => { if (player) player.isSnared = false; }, 2500);
        }
      }
      const netY = THREE.MathUtils.lerp(groupRef.current.position.y - 2, player.y, netFallProg.current);
      netRef.current.position.set(player.x, netY, player.z);
      netRef.current.visible = true;
    } else if (netRef.current) {
      netRef.current.visible = false;
    }
  });

  if (!active) return null;

  return (
    <group ref={groupRef} position={[0, 100, 0]}>
      <mesh castShadow>
        <boxGeometry args={[2.2, 2.0, 5.5]} />
        <meshStandardMaterial color="#dc2626" metalness={0.7} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.2, 3.2]} rotation={[0.4, 0, 0]}>
        <sphereGeometry args={[1.2, 12, 12]} />
        <meshPhysicalMaterial color="#38bdf8" transmission={0.9} transparent opacity={0.8} />
      </mesh>
      <mesh position={[0, 0.4, -4.5]}>
        <cylinderGeometry args={[0.3, 0.5, 4.5, 8]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 1.2, -6.6]}>
        <boxGeometry args={[0.1, 1.6, 0.8]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
      <mesh position={[-1.2, -1.3, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 5.0, 6]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#0f172a" metalness={0.9} />
      </mesh>
      <mesh position={[1.2, -1.3, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 5.0, 6]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#0f172a" metalness={0.9} />
      </mesh>
      <group position={[0, 1.3, 0]} ref={rotorRef}>
        <mesh>
          <cylinderGeometry args={[0.12, 0.12, 0.6, 8]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[8.8, 0.06, 0.35]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} />
        </mesh>
      </group>
      <mesh ref={strobeRef} position={[0, -1.1, 1.5]}>
        <sphereGeometry args={[0.3, 8, 8]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={3} />
      </mesh>
      <group position={[0, -1.2, 2.5]} rotation={[0.55, 0, 0]}>
        <mesh>
          <coneGeometry args={[4.5, 24, 16, 1, true]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.18} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={netRef}>
        <mesh>
          <sphereGeometry args={[1.5, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" wireframe />
        </mesh>
      </group>
    </group>
  );
}

// 3D Ski Patrol Timber Roadblocks at Z = -100 and Z = -450
function SkiPatrolRoadblocks() {
  const [shattered, setShattered] = useState({ r1: false, r2: false });

  useFrame(() => {
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player) return;

    if (!shattered.r1 && Math.abs(player.z - (-100)) < 3.0 && Math.abs(player.x) < 12) {
      setShattered(prev => ({ ...prev, r1: true }));
      soundEngine.playBoulderImpact();
      soundEngine.triggerHaptic('heavy', 250);
      if (window.addTrickScore) window.addTrickScore(500, "BARRICADE SMASH!");
    }
    if (!shattered.r2 && Math.abs(player.z - (-450)) < 3.0 && Math.abs(player.x) < 12) {
      setShattered(prev => ({ ...prev, r2: true }));
      soundEngine.playBoulderImpact();
      soundEngine.triggerHaptic('heavy', 250);
      if (window.addTrickScore) window.addTrickScore(500, "BARRICADE SMASH!");
    }
  });

  const roadblocks = [
    { id: 'rb_1', z: -100, isShattered: shattered.r1 },
    { id: 'rb_2', z: -450, isShattered: shattered.r2 },
  ];

  return (
    <group name="SkiPatrolRoadblocks">
      {roadblocks.map((rb) => {
        const y = getTerrainHeight(0, rb.z);
        return (
          <group key={rb.id} position={[0, y, rb.z]}>
            <group position={[-11, 0, 0]} rotation={[0, 0.6, 0]}>
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[1.1, 0.6, 2.4]} />
                <meshStandardMaterial color="#dc2626" />
              </mesh>
              <mesh position={[0, 0.9, 0]}>
                <sphereGeometry args={[0.2, 8, 8]} />
                <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={2} />
              </mesh>
            </group>

            <group position={[11, 0, 0]} rotation={[0, -0.6, 0]}>
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[1.1, 0.6, 2.4]} />
                <meshStandardMaterial color="#dc2626" />
              </mesh>
              <mesh position={[0, 0.9, 0]}>
                <sphereGeometry args={[0.2, 8, 8]} />
                <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2} />
              </mesh>
            </group>

            {!rb.isShattered ? (
              <group position={[0, 0.8, 0]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[16, 0.45, 0.25]} />
                  <meshStandardMaterial color="#f59e0b" roughness={0.7} />
                </mesh>
                {[-6, 0, 6].map((postX) => (
                  <mesh key={`post_${postX}`} position={[postX, -0.4, 0]}>
                    <boxGeometry args={[0.3, 0.9, 0.8]} />
                    <meshStandardMaterial color="#78350f" roughness={0.9} />
                  </mesh>
                ))}
              </group>
            ) : (
              <group position={[0, 0.1, 0]}>
                {[-4, -1, 2, 5].map((plankX, pIdx) => (
                  <mesh key={`plank_${pIdx}`} position={[plankX, 0.1, (pIdx % 2) * 1.5 - 0.75]} rotation={[0, pIdx, 0.2]}>
                    <boxGeometry args={[2.5, 0.2, 0.15]} />
                    <meshStandardMaterial color="#78350f" />
                  </mesh>
                ))}
              </group>
            )}

            {[-8, -3, 3, 8].map((fx, fIdx) => (
              <group key={`flare_${fIdx}`} position={[fx, 0.1, 1.5]}>
                <mesh>
                  <cylinderGeometry args={[0.06, 0.06, 0.4, 6]} />
                  <meshStandardMaterial color="#dc2626" />
                </mesh>
                <mesh position={[0, 0.25, 0]}>
                  <sphereGeometry args={[0.15, 8, 8]} />
                  <meshBasicMaterial color="#fbbf24" />
                </mesh>
                <pointLight color="#f97316" intensity={1.8} distance={8} decay={2} />
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}

// 2D HUD Wanted Stars & Snowmobile Telemetry Overlay
export function SnowmobileHUD({ isMounted = false, wantedStars = 0, onDismount = null }) {
  const starsArray = [1, 2, 3, 4, 5];

  return (
    <View style={hudStyles.container} pointerEvents="box-none">
      {/* Wanted Stars Badge (Grand Theft Alpine) */}
      {wantedStars > 0 && (
        <View style={hudStyles.wantedBadge}>
          <Text style={hudStyles.wantedTitle}>SKI PATROL PURSUIT</Text>
          <View style={hudStyles.starsRow}>
            {starsArray.map((star) => (
              <Text key={star} style={[hudStyles.starIcon, star <= wantedStars && hudStyles.starActive]}>
                ★
              </Text>
            ))}
          </View>
          <Text style={hudStyles.wantedSub}>
            {wantedStars >= 4 ? 'MAXIMUM PURSUIT • CHOPPER ACTIVE' : (wantedStars >= 2 ? 'SKI-DOO PURSUIT UNITS DISPATCHED' : 'PATROL WARNING')}
          </Text>
        </View>
      )}

      {/* Active Snowmobile Vehicle Driving Dashboard */}
      {isMounted && (
        <View style={hudStyles.vehicleDashboard}>
          <View style={hudStyles.dashHeader}>
            <Text style={hudStyles.vehicleTitle}>🏍️ SKI-DOO SUMMIT 850</Text>
            <TouchableOpacity style={hudStyles.dismountBtn} onPress={onDismount}>
              <Text style={hudStyles.dismountText}>DISMOUNT [E]</Text>
            </TouchableOpacity>
          </View>
          <Text style={hudStyles.dashControls}>
            [W/S] THROTTLE / REVERSE • [A/D] STEER SKIS • [SPACE] DRIFT • [SHIFT] NITRO
          </Text>
          <Text style={hudStyles.boardStowed}>
            🏂 SNOWBOARD STOWED SECURELY ON REAR CARGO RACK
          </Text>
        </View>
      )}
    </View>
  );
}

const hudStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 70,
    alignSelf: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  wantedBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    borderColor: '#ef4444',
    borderWidth: 2,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    marginBottom: 8,
  },
  wantedTitle: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 4,
    marginVertical: 2,
  },
  starIcon: {
    color: '#475569',
    fontSize: 22,
  },
  starActive: {
    color: '#ef4444',
  },
  wantedSub: {
    color: '#cbd5e1',
    fontSize: 9,
    fontWeight: '700',
  },
  vehicleDashboard: {
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    borderColor: '#38bdf8',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  dashHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 4,
  },
  vehicleTitle: {
    color: '#38bdf8',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  dismountBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.85)',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  dismountText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
  },
  dashControls: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '700',
  },
  boardStowed: {
    color: '#4ade80',
    fontSize: 10,
    fontWeight: '800',
    marginTop: 4,
  },
});
