import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { SoundEngine } from './SoundEngine';

export function AlpineWildlife() {
  const eagleGroupRef = useRef();
  const eagleWingLeft = useRef();
  const eagleWingRight = useRef();
  const marmotWhistleTimer = useRef(0);
  const eagleScreechTimer = useRef(12.0);
  const eagleTowActive = useRef(false);
  const eagleTowTimer = useRef(0);

  // 4 Cliff Perches for Alpine Ibex / Bighorn Rams
  const ibexList = useMemo(() => [
    { id: 'ibex_1', x: -35, z: 420, rotY: 0.8 },
    { id: 'ibex_2', x: 42, z: 180, rotY: -1.2 },
    { id: 'ibex_3', x: -44, z: -140, rotY: 2.2 },
    { id: 'ibex_4', x: 32, z: -380, rotY: -0.4 },
  ], []);

  // Ptarmigan Snow Flocks (burst into flight when rider carves close)
  const ptarmiganFlocks = useMemo(() => [
    { id: 'pt_1', x: -12, z: 490, airborne: false, flyY: 0 },
    { id: 'pt_2', x: 26, z: 210, airborne: false, flyY: 0 },
    { id: 'pt_3', x: -18, z: -60, airborne: false, flyY: 0 },
    { id: 'pt_4', x: 15, z: -320, airborne: false, flyY: 0 },
  ], []);

  // Rare Alpine Snow Leopard stalking high glacier couloir
  const leopardPos = useMemo(() => ({ x: 55, z: 310, spotted: false }), []);

  // 6 Snow Burrows for Alpine Marmots
  const marmotBurrows = useMemo(() => [
    { id: 'mb_1', x: -16, z: 580 },
    { id: 'mb_2', x: 24, z: 350 },
    { id: 'mb_3', x: -28, z: 120 },
    { id: 'mb_4', x: 18, z: -80 },
    { id: 'mb_5', x: -32, z: -280 },
    { id: 'mb_6', x: 20, z: -520 },
  ], []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;

    // 1. Soaring Golden Eagle Thermals
    if (eagleGroupRef.current) {
      const eagleTime = state.clock.elapsedTime * 0.45;
      const eagleRadius = 45;
      const ex = Math.sin(eagleTime) * eagleRadius;
      const ez = Math.cos(eagleTime) * eagleRadius + 50;
      const ey = getTerrainHeight(ex, ez) + 38;

      eagleGroupRef.current.position.set(ex, ey, ez);
      eagleGroupRef.current.rotation.y = eagleTime + Math.PI / 2;

      // Gentle wing soaring and bank
      const flap = Math.sin(state.clock.elapsedTime * 4) * 0.15;
      if (eagleWingLeft.current) eagleWingLeft.current.rotation.z = flap;
      if (eagleWingRight.current) eagleWingRight.current.rotation.z = -flap;

      // Eagle Screech
      eagleScreechTimer.current -= dt;
      if (eagleScreechTimer.current <= 0) {
        eagleScreechTimer.current = 18.0;
        SoundEngine.playEagleScreech();
      }

      // Check Eagle Grapple Tow
      if (player && player.isAirborne) {
        const distToEagle = Math.hypot(player.x - ex, player.y - ey, player.z - ez);
        if (distToEagle < 5.0 && !eagleTowActive.current) {
          eagleTowActive.current = true;
          eagleTowTimer.current = 4.5;
          SoundEngine.playEagleScreech();
          SoundEngine.triggerHaptic('heavy', 250);
          if (window.setNotification) window.setNotification("🦅 EAGLE GLIDER TOW ATTACHED! Soaring across canyon");
        }
      }

      if (eagleTowActive.current && player) {
        eagleTowTimer.current -= dt;
        player.x = ex;
        player.y = ey - 2.5;
        player.z = ez;
        player.speed = 35;
        if (eagleTowTimer.current <= 0) {
          eagleTowActive.current = false;
          player.isAirborne = true;
          if (window.addTrickScore) window.addTrickScore(5000, "EAGLE APEX LAUNCH!");
        }
      }
    }

    if (!player) return;

    // 2. Secret "RAM VAULT" Combo Check
    ibexList.forEach((ibex) => {
      const ibexY = getTerrainHeight(ibex.x, ibex.z);
      const d = Math.hypot(player.x - ibex.x, player.z - ibex.z);
      if (d < 3.2 && player.isAirborne && Math.abs(player.y - (ibexY + 1.8)) < 2.0) {
        if (!ibex.vaulted) {
          ibex.vaulted = true;
          SoundEngine.playPop();
          SoundEngine.playCrowdCheer(2.5);
          SoundEngine.triggerHaptic('heavy', 250);
          if (window.addTrickScore) window.addTrickScore(3500, "🏆 SECRET: RAM VAULT!");
          setTimeout(() => { ibex.vaulted = false; }, 8000);
        }
      }
    });

    // 3. Ptarmigan Flocks: Startle and explode into flight when carving close
    ptarmiganFlocks.forEach((pt) => {
      const d = Math.hypot(player.x - pt.x, player.z - pt.z);
      if (d < 12.0 && !pt.airborne) {
        pt.airborne = true;
        SoundEngine.playPtarmiganBurst();
        if (window.setNotification) window.setNotification("🕊️ PTARMIGAN FLOCK FLURRY: Startled from powder bank!");
      }
      if (pt.airborne) {
        pt.flyY += dt * 8.5;
        pt.x += (Math.sin(state.clock.elapsedTime * 6 + pt.z) * 1.5) * dt;
        if (pt.flyY > 35) {
          pt.airborne = false;
          pt.flyY = 0;
        }
      }
    });

    // 4. Rare Alpine Snow Leopard Discovery Encounter
    const distToLeopard = Math.hypot(player.x - leopardPos.x, player.z - leopardPos.z);
    if (distToLeopard < 16.0 && !leopardPos.spotted) {
      leopardPos.spotted = true;
      SoundEngine.playLeopardRoar();
      if (window.addTrickScore) window.addTrickScore(7500, "🐾 DISCOVERY: RARE SNOW LEOPARD!");
      if (window.setNotification) window.setNotification("🐆 RARE ALPINE ENCOUNTER: Snow Leopard spotted in high couloir! (+7,500 pts)");
    }

    // 5. Alpine Marmot Whistle Alerts
    marmotWhistleTimer.current -= dt;
    if (marmotWhistleTimer.current <= 0) {
      const isAvalanche = typeof window !== 'undefined' && Boolean(window.avalancheActive);
      const wanted = typeof window !== 'undefined' ? window.wantedStars || 0 : 0;
      if (isAvalanche || wanted >= 2) {
        SoundEngine.playMarmotWhistle();
        marmotWhistleTimer.current = 6.0;
        if (window.setNotification) window.setNotification("⚠️ MARMOT ALARM WHISTLE: Hazard approaching!");
      }
    }
  });

  return (
    <group name="AlpineWildlife">
      {/* 1. Alpine Ibex / Bighorn Rams on Cliff Crags */}
      {ibexList.map((ibex) => {
        const y = getTerrainHeight(ibex.x, ibex.z);
        return (
          <group key={ibex.id} position={[ibex.x, y, ibex.z]} rotation={[0, ibex.rotY, 0]}>
            {/* Rocky Pinnacle Pedestal */}
            <mesh position={[0, 0.4, 0]} receiveShadow>
              <dodecahedronGeometry args={[1.4, 1]} />
              <meshStandardMaterial color="#475569" roughness={0.9} />
            </mesh>

            {/* Ibex Body Torso */}
            <mesh position={[0, 1.2, 0]} castShadow>
              <boxGeometry args={[0.55, 0.7, 1.2]} />
              <meshStandardMaterial color="#78350f" roughness={0.8} />
            </mesh>

            {/* Ibex Head */}
            <group position={[0, 1.8, 0.6]}>
              <mesh castShadow>
                <boxGeometry args={[0.35, 0.4, 0.45]} />
                <meshStandardMaterial color="#92400e" roughness={0.8} />
              </mesh>
              {/* Massive Swept-Back Curved Ribbed Horns */}
              <mesh position={[-0.18, 0.45, -0.2]} rotation={[-0.6, 0, -0.2]}>
                <cylinderGeometry args={[0.06, 0.12, 1.5, 8]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
              </mesh>
              <mesh position={[0.18, 0.45, -0.2]} rotation={[-0.6, 0, 0.2]}>
                <cylinderGeometry args={[0.06, 0.12, 1.5, 8]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
              </mesh>
            </group>

            {/* 4 Sturdy Hooves & Legs */}
            {[-0.2, 0.2].map((lx, lIdx) => (
              <React.Fragment key={`legs_${lIdx}`}>
                <mesh position={[lx, 0.6, 0.4]} castShadow>
                  <boxGeometry args={[0.12, 0.7, 0.14]} />
                  <meshStandardMaterial color="#451a03" />
                </mesh>
                <mesh position={[lx, 0.6, -0.4]} castShadow>
                  <boxGeometry args={[0.12, 0.7, 0.14]} />
                  <meshStandardMaterial color="#451a03" />
                </mesh>
              </React.Fragment>
            ))}
          </group>
        );
      })}

      {/* 2. Soaring Golden Eagle */}
      <group ref={eagleGroupRef} position={[0, 120, 0]}>
        {/* Eagle Body */}
        <mesh castShadow>
          <boxGeometry args={[0.6, 0.4, 1.4]} />
          <meshStandardMaterial color="#451a03" roughness={0.6} />
        </mesh>
        {/* Raptor Head & Hooked Yellow Beak */}
        <mesh position={[0, 0.2, 0.8]}>
          <coneGeometry args={[0.22, 0.5, 6]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#eab308" />
        </mesh>
        {/* Left Wing */}
        <group ref={eagleWingLeft} position={[-0.3, 0.1, 0]}>
          <mesh position={[-1.8, 0, 0]} rotation={[0, 0, -0.1]}>
            <boxGeometry args={[3.4, 0.06, 0.9]} />
            <meshStandardMaterial color="#78350f" roughness={0.5} />
          </mesh>
        </group>
        {/* Right Wing */}
        <group ref={eagleWingRight} position={[0.3, 0.1, 0]}>
          <mesh position={[1.8, 0, 0]} rotation={[0, 0, 0.1]}>
            <boxGeometry args={[3.4, 0.06, 0.9]} />
            <meshStandardMaterial color="#78350f" roughness={0.5} />
          </mesh>
        </group>
        {/* Fanned Tail */}
        <mesh position={[0, 0.1, -0.9]} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[1.2, 0.05, 0.8]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      </group>

      {/* 3. Alpine Snow Marmots & Burrows */}
      {marmotBurrows.map((mb) => {
        const y = getTerrainHeight(mb.x, mb.z);
        return (
          <group key={mb.id} position={[mb.x, y, mb.z]}>
            {/* Snow Burrow Mound */}
            <mesh position={[0, 0.2, 0]} receiveShadow>
              <sphereGeometry args={[1.1, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
            </mesh>
            {/* Burrow Entrance Hole */}
            <mesh position={[0, 0.2, 0.5]} rotation={[-Math.PI / 4, 0, 0]}>
              <circleGeometry args={[0.35, 12]} />
              <meshBasicMaterial color="#020617" />
            </mesh>
            {/* Chubby Marmot Popping Out */}
            <group position={[0, 0.55, 0.1]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.18, 0.22, 0.6, 8]} />
                <meshStandardMaterial color="#78350f" roughness={0.8} />
              </mesh>
              {/* Marmot Head */}
              <mesh position={[0, 0.38, 0]}>
                <sphereGeometry args={[0.15, 8, 8]} />
                <meshStandardMaterial color="#92400e" />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* 4. White Camouflage Snow Ptarmigan Flocks */}
      {ptarmiganFlocks.map((pt) => {
        const groundY = getTerrainHeight(pt.x, pt.z);
        const y = groundY + (pt.airborne ? pt.flyY : 0.25);
        return (
          <group key={pt.id} position={[pt.x, y, pt.z]}>
            {/* Ptarmigan Body */}
            <mesh castShadow>
              <sphereGeometry args={[0.25, 8, 8]} />
              <meshStandardMaterial color="#ffffff" roughness={0.9} />
            </mesh>
            {/* Feathered Wings */}
            <mesh position={[0.22, 0.05, 0]}>
              <boxGeometry args={[0.35, 0.04, 0.22]} />
              <meshStandardMaterial color="#f1f5f9" />
            </mesh>
            <mesh position={[-0.22, 0.05, 0]}>
              <boxGeometry args={[0.35, 0.04, 0.22]} />
              <meshStandardMaterial color="#f1f5f9" />
            </mesh>
          </group>
        );
      })}

      {/* 5. Rare Snow Leopard (Ghost of the Mountain) */}
      <group position={[leopardPos.x, getTerrainHeight(leopardPos.x, leopardPos.z) + 0.6, leopardPos.z]}>
        {/* Sleek Feline Body */}
        <mesh castShadow>
          <boxGeometry args={[0.6, 0.55, 1.6]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
        </mesh>
        {/* Head with Piercing Amber Eyes */}
        <mesh position={[0, 0.35, 0.9]}>
          <boxGeometry args={[0.42, 0.38, 0.42]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
        <mesh position={[0.12, 0.45, 1.1]}>
          <sphereGeometry args={[0.06, 6, 6]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
        <mesh position={[-0.12, 0.45, 1.1]}>
          <sphereGeometry args={[0.06, 6, 6]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
        {/* Long Thick Fur Tail */}
        <mesh position={[0, 0.2, -1.2]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.07, 1.2, 8]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
      </group>
    </group>
  );
}
