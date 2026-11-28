// Pilotable Eurocopter AS350 B3 Helicopter & Mountain Airlift Ops
// Full flight stick physics, cyclic/collective controls, Turbomeca turbine audio,
// cockpit avionics HUD, and 3 high-alpine airlift missions (VIP drop, Medevac, Sling-load).

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.playerPilotingHeli = false;
  window.mountedHeliPos = null;
  window.heliAirspeed = 0;
  window.heliAltitude = 0;
  window.heliPitch = 0;
  window.heliRoll = 0;
  window.heliActiveMission = 'Needle Peak VIP Drop';
  window.isFLIRActive = false;
  window.heliWinchLength = 0;
  window.heliHasVictim = false;
}

export function HelicopterPilot({ active = true }) {
  const [heli, setHeli] = useState({
    x: 0,
    y: 120,
    z: 850,
    vx: 0,
    vy: 0,
    vz: 0,
    rotY: Math.PI,
    pitch: 0,
    roll: 0,
    rotorAngle: 0,
    tailRotorAngle: 0,
    collective: 0.5,
    isMounted: false,
    missionIndex: 0,
    winchLength: 0,
    hasVictim: false,
  });

  const keysPressed = useRef({});
  const heliGroupRef = useRef();

  const missions = useMemo(
    () => [
      {
        id: 'vip_drop',
        name: 'Needle Peak VIP Drop',
        targetX: -120,
        targetZ: 980,
        reward: 2500,
        desc: 'Fly VIP freeriders to the razor ridge of Needle Peak.',
      },
      {
        id: 'medevac',
        name: 'Avalanche Medevac',
        targetX: -65,
        targetZ: 780,
        reward: 3500,
        desc: 'Hover over the avalanche debris to winch rescue the injured rider.',
      },
      {
        id: 'sling_load',
        name: 'Sling-Load Cargo Supply',
        targetX: 110,
        targetZ: -350,
        reward: 2000,
        desc: 'Transport heavy weather station supplies suspended on sling cable.',
      },
    ],
    []
  );

  const toggleHeliPilot = (forceAnytime = false) => {
    if (typeof window === 'undefined') return;
    const playerPos = window.playerWorldPos || window.playerCurrentPos;

    if (heli.isMounted) {
      // Dismount helicopter
      window.playerPilotingHeli = false;
      window.mountedHeliPos = null;
      soundEngine.updateHelicopterTurbineAudio?.(0, 0, false);
      soundEngine.playSnowmobileMount?.();
      setHeli((prev) => ({ ...prev, isMounted: false }));
      if (window.showBanner) window.showBanner('🪂 HELI DISMOUNTED: DROPPED ONTO POWDER SLOPE!');
      return;
    }

    if (!playerPos) return;
    const spawnY = Math.max(playerPos.y + 8.0, getTerrainHeight(playerPos.x, playerPos.z) + 8.0);
    window.playerPilotingHeli = true;
    window.mountedHeliPos = { x: playerPos.x, y: spawnY, z: playerPos.z };
    soundEngine.updateHelicopterTurbineAudio?.(1.0, 1.0, true);
    soundEngine.playSnowmobileMount?.();
    if (window.onTrickLanded) {
      window.onTrickLanded('EUROCOPTER B3 ANYTIME TAKEOVER! 🚁', 1500);
    }
    setHeli((prev) => ({
      ...prev,
      x: playerPos.x,
      y: spawnY,
      z: playerPos.z,
      isMounted: true,
      collective: 0.58,
      vx: 0,
      vy: 0,
      vz: 0,
    }));
  };

  useEffect(() => {
    window.takeOverHelicopterAnytime = () => toggleHeliPilot(true);
    return () => {
      delete window.takeOverHelicopterAnytime;
    };
  }, [heli]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      keysPressed.current[k] = true;
      if (k === 'h') {
        toggleHeliPilot(true);
      } else if (k === 'f' && heli.isMounted) {
        window.isFLIRActive = !window.isFLIRActive;
        soundEngine.playFLIRToggle?.(window.isFLIRActive);
        if (window.showBanner) {
          window.showBanner(window.isFLIRActive ? '🟢 FLIR THERMAL IMAGING ACTIVE [F]' : 'FLIR THERMAL DEACTIVATED [F]');
        }
      }
    };
    const onKeyUp = (e) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }
  }, [heli]);

  useFrame((_, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.1);
    const keys = keysPressed.current;

    setHeli((prev) => {
      let { x, y, z, vx, vy, vz, rotY, pitch, roll, rotorAngle, tailRotorAngle, collective, isMounted, missionIndex, winchLength = 0, hasVictim = false } = prev;
      rotorAngle += dt * 38;
      tailRotorAngle += dt * 55;

      const groundY = getTerrainHeight(x, z);

      if (isMounted) {
        // FLIGHT CONTROLS
        const forward = keys['w'] || keys['arrowup'];
        const back = keys['s'] || keys['arrowdown'];
        const left = keys['a'] || keys['arrowleft'];
        const right = keys['d'] || keys['arrowright'];
        const climb = keys[' '] || keys['space'];
        const descend = keys['shift'] || keys['c'];

        // Collective altitude control
        if (climb) collective = Math.min(1.0, collective + dt * 0.8);
        else if (descend) collective = Math.max(0.1, collective - dt * 0.8);
        else collective = THREE.MathUtils.lerp(collective, 0.5, dt * 1.5);

        // Cyclic Pitch (Forward / Aft tilt)
        const targetPitch = forward ? 0.32 : back ? -0.25 : 0;
        pitch = THREE.MathUtils.lerp(pitch, targetPitch, dt * 3.5);

        // Tail Rotor Yaw
        if (left) rotY += dt * 1.5;
        if (right) rotY -= dt * 1.5;

        // Cyclic Roll (Banking tilt)
        const targetRoll = right ? 0.28 : left ? -0.28 : 0;
        roll = THREE.MathUtils.lerp(roll, targetRoll, dt * 4.0);

        // Thrust vector calculation
        const liftForce = collective * 45; // m/s2
        const forwardThrust = Math.sin(pitch) * 55;

        // Vertical physics
        vy += (liftForce - 9.8) * dt;
        vy *= 0.94; // Air damping
        y += vy * dt;

        // Ground collision & landing skids
        if (y < groundY + 2.2) {
          y = groundY + 2.2;
          vy = Math.max(0, vy);
        }

        // Horizontal aerodynamics
        const forwardX = Math.sin(rotY);
        const forwardZ = Math.cos(rotY);

        vx += forwardX * forwardThrust * dt;
        vz += forwardZ * forwardThrust * dt;

        // Drag
        vx *= 0.97;
        vz *= 0.97;

        x += vx * dt;
        z += vz * dt;

        const currentAirspeed = Math.hypot(vx, vz) * 3.6; // km/h
        const altitudeAGL = Math.max(0, y - groundY);

        // High-Angle Rescue Winch Cable Controls (J = Lower Winch, K = Reel Up)
        const winchDn = keys['j'];
        const winchUp = keys['k'];
        if (winchDn) {
          winchLength = Math.min(30, winchLength + dt * 10);
          soundEngine.playWinchMotor?.(true);
        } else if (winchUp) {
          winchLength = Math.max(0, winchLength - dt * 10);
          soundEngine.playWinchMotor?.(false);
        }
        window.heliWinchLength = Math.round(winchLength);

        // SAR Winch Hoist Rescue Target Logic
        const basketY = y - 1.2 - winchLength;
        const victimTargetX = -65;
        const victimTargetZ = 780;
        const victimGroundY = getTerrainHeight(victimTargetX, victimTargetZ);
        const distToVictim = Math.hypot(victimTargetX - x, victimTargetZ - z);
        const basketDistToVictim = Math.abs(basketY - (victimGroundY + 0.6));

        if (!hasVictim && distToVictim < 16 && basketDistToVictim < 5.0 && winchLength > 3.0) {
          hasVictim = true;
          window.heliHasVictim = true;
          soundEngine.playCarabinerSnap?.();
          soundEngine.triggerHaptic?.('heavy', 200);
          if (window.showBanner) {
            window.showBanner('🏥 VICTIM SECURED IN RESCUE BASKET! HOIST UP [K] & FLY TO BASE CLINIC');
          }
        }

        // Base Clinic Trauma Pad delivery (Z < -750, altitude < 16)
        if (hasVictim && z < -750 && altitudeAGL < 16) {
          hasVictim = false;
          window.heliHasVictim = false;
          soundEngine.playHighFive?.();
          soundEngine.playCashRegister?.();
          if (window.onTrickLanded) {
            window.onTrickLanded('🏥 HIGH-ANGLE MEDEVAC RESCUE COMPLETE! +3,500 PTS', 3500);
          }
        }

        // Export to global HUD telemetry
        window.mountedHeliPos = { x, y, z };
        window.heliAirspeed = Math.round(currentAirspeed);
        window.heliAltitude = Math.round(altitudeAGL);
        window.heliPitch = pitch;
        window.heliRoll = roll;

        // Player camera tracking in Player.js
        window.playerCurrentPos = window.playerCurrentPos || {};
        window.playerCurrentPos.x = x;
        window.playerCurrentPos.y = y;
        window.playerCurrentPos.z = z;
        window.playerCurrentRotY = rotY;

        soundEngine.updateHelicopterTurbineAudio(collective, currentAirspeed, true);

        // Mission Waypoint Proximity Check
        const currentMission = missions[missionIndex];
        if (currentMission) {
          window.heliActiveMission = currentMission.name;
          const distToTarget = Math.hypot(currentMission.targetX - x, currentMission.targetZ - z);
          if (distToTarget < 18 && altitudeAGL < 25 && currentAirspeed < 30) {
            // Objective Completed!
            soundEngine.playHighFive();
            soundEngine.playOverdriveSurge();
            if (typeof window !== 'undefined') {
              window.totalScore = (window.totalScore || 0) + currentMission.reward;
              if (window.onTrickLanded) {
                window.onTrickLanded(`AIRLIFT MISSION COMPLETE: ${currentMission.name}! 🏆`, currentMission.reward);
              }
            }
            missionIndex = (missionIndex + 1) % missions.length;
          }
        }

        return { ...prev, x, y, z, vx, vy, vz, rotY, pitch, roll, rotorAngle, tailRotorAngle, collective, missionIndex, winchLength, hasVictim };
      } else {
        // Parked on ground helipad
        y = groundY + 2.2;
        pitch = 0;
        roll = 0;
        return { ...prev, y, pitch, roll, rotorAngle, tailRotorAngle };
      }
    });
  });

  return (
    <>
    <group
      ref={heliGroupRef}
      position={[heli.x, heli.y, heli.z]}
      rotation={[heli.pitch, heli.rotY, heli.roll]}
    >
      {/* EUROCOPTER AS350 B3 Procedural 3D Model */}
      {/* Main Streamlined Fuselage Cab */}
      <mesh position={[0, 0, 0.4]}>
        <boxGeometry args={[1.9, 1.8, 3.8]} />
        <meshStandardMaterial color="#f5c000" roughness={0.3} metalness={0.4} />
      </mesh>

      {/* Aerodynamic Cockpit Glass Bubble Canopy */}
      <mesh position={[0, 0.2, 1.8]}>
        <sphereGeometry args={[1.05, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#0b1a26"
          roughness={0.1}
          metalness={0.8}
          transparent
          opacity={0.82}
        />
      </mesh>

      {/* Jet Turbine Cowling & Exhaust Scoop */}
      <mesh position={[0, 1.1, -0.6]}>
        <boxGeometry args={[1.3, 0.7, 2.0]} />
        <meshStandardMaterial color="#1f2329" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Main Rotor Mast & Swashplate */}
      <mesh position={[0, 1.6, -0.4]}>
        <cylinderGeometry args={[0.08, 0.08, 0.6, 8]} />
        <meshStandardMaterial color="#444444" metalness={0.9} />
      </mesh>

      {/* Main 3-Blade Composite Rotor Assembly */}
      <group position={[0, 1.9, -0.4]} rotation={[0, heli.rotorAngle, 0]}>
        <mesh>
          <cylinderGeometry args={[0.28, 0.28, 0.1, 12]} />
          <meshStandardMaterial color="#222222" metalness={0.9} />
        </mesh>
        {/* 3 Carbon-Fiber Rotor Blades */}
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle, idx) => (
          <group key={idx} rotation={[0, angle, 0]}>
            <mesh position={[0, 0, 3.2]}>
              <boxGeometry args={[0.26, 0.03, 6.2]} />
              <meshStandardMaterial color="#111111" roughness={0.4} />
            </mesh>
            {/* High-visibility yellow blade tips */}
            <mesh position={[0, 0, 6.2]}>
              <boxGeometry args={[0.28, 0.04, 0.6]} />
              <meshStandardMaterial color="#ffdd00" emissive="#ffbb00" emissiveIntensity={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Long Tail Boom */}
      <group position={[0, 0.4, -3.2]}>
        <mesh position={[0, 0, -2.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.38, 4.8, 8]} />
          <meshStandardMaterial color="#f5c000" metalness={0.3} />
        </mesh>
        {/* Vertical Stabilizer Fin */}
        <mesh position={[0, 0.8, -4.8]}>
          <boxGeometry args={[0.08, 1.6, 0.9]} />
          <meshStandardMaterial color="#1f2329" />
        </mesh>
        {/* Tail Rotor Blade */}
        <group position={[0.24, 0.8, -4.8]} rotation={[heli.tailRotorAngle, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.04, 1.4, 0.15]} />
            <meshStandardMaterial color="#ff2200" />
          </mesh>
        </group>
      </group>

      {/* Tubular Landing Skids with Alpine Snow Bearpaws */}
      <group position={[0, -0.9, 0]}>
        {/* Left Skid Tube */}
        <mesh position={[-1.25, -0.2, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 4.4, 8]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#333333" metalness={0.9} />
        </mesh>
        {/* Left Skid Struts */}
        <mesh position={[-1.0, 0.4, 0.9]} rotation={[0, 0, -0.45]}>
          <cylinderGeometry args={[0.05, 0.05, 1.1, 8]} />
          <meshStandardMaterial color="#333333" metalness={0.9} />
        </mesh>
        <mesh position={[-1.0, 0.4, -0.9]} rotation={[0, 0, -0.45]}>
          <cylinderGeometry args={[0.05, 0.05, 1.1, 8]} />
          <meshStandardMaterial color="#333333" metalness={0.9} />
        </mesh>

        {/* Right Skid Tube */}
        <mesh position={[1.25, -0.2, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 4.4, 8]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#333333" metalness={0.9} />
        </mesh>
        {/* Right Skid Struts */}
        <mesh position={[1.0, 0.4, 0.9]} rotation={[0, 0, 0.45]}>
          <cylinderGeometry args={[0.05, 0.05, 1.1, 8]} />
          <meshStandardMaterial color="#333333" metalness={0.9} />
        </mesh>
        <mesh position={[1.0, 0.4, -0.9]} rotation={[0, 0, 0.45]}>
          <cylinderGeometry args={[0.05, 0.05, 1.1, 8]} />
          <meshStandardMaterial color="#333333" metalness={0.9} />
        </mesh>
      </group>

      {/* Starboard Rescue Winch Hoist Arm & Cable */}
      <group position={[1.35, 0.5, 0.4]}>
        <mesh position={[0.2, 0.4, 0]} rotation={[0, 0, -0.2]}>
          <boxGeometry args={[0.6, 0.1, 0.1]} />
          <meshStandardMaterial color="#f97316" metalness={0.8} />
        </mesh>
        <mesh position={[0.5, 0.4, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.18, 10]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#111111" />
        </mesh>
        {/* Dynamic Steel Rescue Cable */}
        {heli.winchLength > 0.3 && (
          <mesh position={[0.5, 0.4 - heli.winchLength / 2, 0]}>
            <cylinderGeometry args={[0.012, 0.012, heli.winchLength, 6]} />
            <meshStandardMaterial color="#cccccc" metalness={0.9} />
          </mesh>
        )}
        {/* Titanium Stokes Rescue Basket */}
        <group position={[0.5, 0.4 - heli.winchLength, 0]}>
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[0.85, 0.3, 2.0]} />
            <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0, -0.05, 0]}>
            <boxGeometry args={[0.78, 0.18, 1.9]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          {heli.hasVictim && (
            <group position={[0, 0.1, 0]}>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.42, 0.2, 1.4]} />
                <meshStandardMaterial color="#38bdf8" />
              </mesh>
              <mesh position={[0, 0.06, 0]}>
                <boxGeometry args={[0.45, 0.12, 1.1]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.8} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* High-Intensity Night Searchlight */}
      <spotLight
        position={[0, -0.6, 1.8]}
        target-position={[0, -20, 25]}
        color="#ffffff"
        intensity={3.0}
        angle={0.55}
        distance={75}
      />
    </group>

    {/* Stranded Backcountry Mountaineer on Avalanche Cliff Ridge */}
    {!heli.hasVictim && (
      <group position={[-65, getTerrainHeight(-65, 780), 780]}>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[0.5, 0.9, 0.35]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        <mesh position={[0, 1.05, 0]}>
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshStandardMaterial color="#fbbf24" />
        </mesh>
        <pointLight color="#ff4500" intensity={3.5} distance={35} />
        <mesh position={[0.25, 1.2, 0]}>
          <boxGeometry args={[0.1, 0.45, 0.1]} />
          <meshStandardMaterial color="#ff4500" emissive="#ff2200" emissiveIntensity={2.5} />
        </mesh>
      </group>
    )}
    </>
  );
}

// 2D Overlay HUD Component for Cockpit Avionics & Mission Waypoint
export function HelicopterCockpitHUD() {
  const [isMounted, setIsMounted] = useState(false);
  const [airspeed, setAirspeed] = useState(0);
  const [altitude, setAltitude] = useState(0);
  const [missionName, setMissionName] = useState('');
  const [showPrompt, setShowPrompt] = useState(false);
  const [isFLIR, setIsFLIR] = useState(false);
  const [winchLen, setWinchLen] = useState(0);
  const [hasVictim, setHasVictim] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      const mounted = Boolean(window.playerPilotingHeli);
      setIsMounted(mounted);
      setAirspeed(window.heliAirspeed || 0);
      setAltitude(window.heliAltitude || 0);
      setMissionName(window.heliActiveMission || 'Needle Peak VIP Drop');
      setIsFLIR(Boolean(window.isFLIRActive));
      setWinchLen(window.heliWinchLength || 0);
      setHasVictim(Boolean(window.heliHasVictim));

      const p = window.playerCurrentPos;
      if (!mounted && p) {
        setShowPrompt(Math.hypot(0 - p.x, 850 - p.z) < 9.0);
      } else {
        setShowPrompt(false);
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  if (!isMounted && !showPrompt) return null;

  if (showPrompt && !isMounted) {
    return (
      <View style={styles.promptContainer}>
        <View style={styles.promptBadge}>
          <Text style={styles.promptKey}>[H]</Text>
          <Text style={styles.promptText}>PILOT EUROCOPTER B3 AIRLIFT</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      {/* Full-Screen FLIR Thermal Night/Whiteout Overlay */}
      {isFLIR && (
        <View style={styles.flirOverlay} pointerEvents="none">
          <View style={styles.flirScanlines} />
          <View style={styles.flirHeaderRow}>
            <Text style={styles.flirModeText}>🟢 FLIR SYSTEM: WFOV THERMAL (30Hz FLIR-9X)</Text>
            <Text style={styles.flirTempText}>AMB: -18.4°C • SENSOR GAIN: HIGH</Text>
          </View>
          <View style={styles.flirCenterCrosshair}>
            <View style={styles.flirBox} />
            <Text style={styles.flirTargetText}>TARGET LOCK: STRANDED MOUNTAINEER (36.8°C)</Text>
          </View>
          <View style={styles.flirFooterRow}>
            <Text style={styles.flirFooterText}>HOT-SPOT ISOLATION: ACTIVE • SENSOR CALIBRATED</Text>
          </View>
        </View>
      )}

      {/* Primary Cockpit Glass Avionics HUD */}
      <View style={styles.cockpitHUDContainer} pointerEvents="box-none">
        <View style={[styles.avionicsGlass, isFLIR && styles.avionicsGlassFLIR]}>
          {/* Top Header Bar */}
          <View style={styles.avionicsHeader}>
            <Text style={[styles.heliModel, isFLIR && { color: '#10b981' }]}>EUROCOPTER AS350 B3 SAR</Text>
            <View style={[styles.rotorRpmBadge, isFLIR && { backgroundColor: '#10b981' }]}>
              <Text style={styles.rotorRpmText}>ROTOR 100%</Text>
            </View>
          </View>

          {/* Primary Flight Display (Airspeed, Artificial Horizon, Altimeter) */}
          <View style={styles.flightDisplayRow}>
            {/* Airspeed Ladder */}
            <View style={styles.tapeBox}>
              <Text style={styles.tapeValue}>{airspeed}</Text>
              <Text style={styles.tapeUnit}>KM/H</Text>
            </View>

            {/* Center Artificial Horizon & Pitch Ladder */}
            <View style={styles.horizonCenter}>
              <View style={styles.pitchLadderLine} />
              <View style={styles.crosshair} />
              <Text style={styles.collectiveHint}>SPACE: LIFT • SHIFT: FLARE</Text>
            </View>

            {/* Altitude Radar Altimeter */}
            <View style={styles.tapeBox}>
              <Text style={styles.tapeValue}>{altitude}m</Text>
              <Text style={styles.tapeUnit}>AGL ALT</Text>
            </View>
          </View>

          {/* SAR Rescue Winch Telemetry Strip */}
          <View style={styles.winchTelemetryRow}>
            <Text style={styles.winchText}>WINCH HOIST: {winchLen}m / 30m</Text>
            <Text style={[styles.winchStatus, hasVictim && styles.winchSecured]}>
              {hasVictim ? '🏥 VICTIM IN BASKET (FLY TO CLINIC)' : 'RESCUE BASKET: EMPTY'}
            </Text>
          </View>

          {/* Mission & Controls Bar */}
          <View style={styles.missionCard}>
            <Text style={styles.missionHeader}>ACTIVE SAR OP: {missionName}</Text>
            <View style={styles.controlButtonsRow}>
              <TouchableOpacity
                style={[styles.hudActionButton, isFLIR && styles.hudActionButtonActive]}
                onPress={() => {
                  window.isFLIRActive = !window.isFLIRActive;
                  soundEngine.playFLIRToggle?.(window.isFLIRActive);
                }}
              >
                <Text style={styles.hudActionText}>[F] {isFLIR ? 'FLIR ON' : 'FLIR OFF'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.hudActionButton}
                onPress={() => {
                  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j' }));
                  setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'j' })), 250);
                }}
              >
                <Text style={styles.hudActionText}>[J] WINCH DN</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.hudActionButton}
                onPress={() => {
                  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k' }));
                  setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'k' })), 250);
                }}
              >
                <Text style={styles.hudActionText}>[K] HOIST UP</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.hudActionButton, { borderColor: '#ef4444' }]}
                onPress={() => {
                  if (typeof window !== 'undefined' && window.takeOverHelicopterAnytime) {
                    window.takeOverHelicopterAnytime();
                  }
                }}
              >
                <Text style={[styles.hudActionText, { color: '#ef4444' }]}>[H] DISMOUNT</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  promptContainer: {
    position: 'absolute',
    bottom: 160,
    alignSelf: 'center',
    zIndex: 999,
  },
  promptBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 192, 0, 0.95)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  promptKey: {
    color: '#000',
    backgroundColor: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginRight: 10,
  },
  promptText: {
    color: '#1a1d24',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
  cockpitHUDContainer: {
    position: 'absolute',
    top: 25,
    alignSelf: 'center',
    zIndex: 970,
  },
  avionicsGlass: {
    width: 380,
    backgroundColor: 'rgba(10, 18, 26, 0.92)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 2,
    borderColor: '#00e5ff',
    shadowColor: '#00e5ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  avionicsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 229, 255, 0.2)',
    paddingBottom: 6,
  },
  heliModel: {
    color: '#00e5ff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  rotorRpmBadge: {
    backgroundColor: '#00cc66',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  rotorRpmText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
  },
  flightDisplayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 10,
  },
  tapeBox: {
    width: 75,
    backgroundColor: '#050c12',
    borderRadius: 6,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#00e5ff',
  },
  tapeValue: {
    color: '#00e5ff',
    fontSize: 20,
    fontWeight: '900',
    fontFamily: 'monospace',
  },
  tapeUnit: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 8,
    fontWeight: '700',
  },
  horizonCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pitchLadderLine: {
    width: 80,
    height: 2,
    backgroundColor: '#ffdd00',
    marginBottom: 6,
  },
  crosshair: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#ffdd00',
    marginBottom: 6,
  },
  collectiveHint: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 8,
    fontWeight: '600',
  },
  missionCard: {
    backgroundColor: 'rgba(245, 192, 0, 0.12)',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#f5c000',
  },
  missionHeader: {
    color: '#f5c000',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  missionTitle: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  missionHint: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 9,
    fontWeight: '600',
    marginTop: 2,
  },
  avionicsGlassFLIR: {
    borderColor: '#10b981',
    shadowColor: '#10b981',
  },
  winchTelemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(2, 6, 23, 0.7)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.5)',
  },
  winchText: {
    color: '#f97316',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  winchStatus: {
    color: '#94a3b8',
    fontSize: 8,
    fontWeight: '700',
  },
  winchSecured: {
    color: '#10b981',
    fontWeight: '900',
  },
  controlButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 6,
  },
  hudActionButton: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderRadius: 5,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#06b6d4',
    alignItems: 'center',
  },
  hudActionButtonActive: {
    backgroundColor: '#065f46',
    borderColor: '#10b981',
  },
  hudActionText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  flirOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(6, 78, 59, 0.18)',
    borderWidth: 8,
    borderColor: '#064e3b',
    zIndex: 960,
    pointerEvents: 'none',
    justifyContent: 'space-between',
    padding: 24,
  },
  flirScanlines: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.25,
  },
  flirHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(2, 44, 34, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  flirModeText: {
    color: '#10b981',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  flirTempText: {
    color: '#a7f3d0',
    fontSize: 10,
    fontWeight: '700',
  },
  flirCenterCrosshair: {
    alignSelf: 'center',
    alignItems: 'center',
  },
  flirBox: {
    width: 90,
    height: 90,
    borderWidth: 2,
    borderColor: '#10b981',
    borderRadius: 4,
    marginBottom: 6,
  },
  flirTargetText: {
    color: '#10b981',
    backgroundColor: 'rgba(2, 44, 34, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  flirFooterRow: {
    alignSelf: 'center',
    backgroundColor: 'rgba(2, 44, 34, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  flirFooterText: {
    color: '#a7f3d0',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
