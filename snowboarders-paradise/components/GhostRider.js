import React, { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { getGameMode, GAME_MODES } from './GameModeManager';

export function GhostRider({ active = true }) {
  const ghostGroupRef = useRef();
  const currentRunRef = useRef([]);
  const recordTimerRef = useRef(0);
  const replayIndexRef = useRef(0);
  const currentModeRef = useRef(getGameMode());

  // Generate benchmark runs for both modes
  const generateBenchmarkRun = (mode) => {
    const run = [];
    let curZ = 640;
    let curX = 0;
    let t = 0;
    let cumTrick = 0;
    let cumKOs = 0;
    let cumBurials = 0;
    let cumLoot = 0;

    const tricks = ['METHOD AIR 360', 'JAPAN AIR', 'STALEFISH 540', 'RODEO 720', 'TAIL GRAB', 'CORK 900'];

    while (curZ > -850) {
      curZ -= mode === GAME_MODES.RACE ? 4.8 : 3.6;
      t += 0.08;
      curX = Math.sin(t * 1.3) * (mode === GAME_MODES.RACE ? 16 : 24);
      const curY = getTerrainHeight(curX, curZ) + 1.2;

      let curTrick = null;
      if (mode === GAME_MODES.FREESTYLE) {
        if (Math.sin(t * 2.5) > 0.7) {
          curTrick = tricks[Math.floor((t * 2) % tricks.length)];
          cumTrick += 150;
        }
        if (curZ < 400 && curZ > 390) cumKOs = 1;
        if (curZ < 200 && curZ > 190) { cumKOs = 2; cumBurials = 1; cumLoot = 2; }
        if (curZ < -200 && curZ > -210) { cumKOs = 3; cumBurials = 2; cumLoot = 4; }
      }

      run.push({
        x: curX,
        y: curY,
        z: curZ,
        rotY: Math.cos(t * 1.3) * 0.35,
        speed: mode === GAME_MODES.RACE ? 26 : 20,
        trickPts: cumTrick,
        skiersKO: cumKOs,
        skiersBuried: cumBurials,
        gearLooted: cumLoot,
        chainsLooted: Math.floor(cumLoot * 0.6),
        goldChainsLooted: Math.floor(cumLoot * 0.2),
        currentTrick: curTrick,
      });
    }
    return run;
  };

  const [recordedRun, setRecordedRun] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const modeKey = getGameMode() === GAME_MODES.RACE ? 'snowboard_best_ghost_race' : 'snowboard_best_ghost_freestyle';
        const saved = window.localStorage.getItem(modeKey);
        if (saved) return JSON.parse(saved);
      }
    } catch (_) {}
    return generateBenchmarkRun(getGameMode());
  });

  // Switch ghost data if game mode changes
  useEffect(() => {
    const checkMode = setInterval(() => {
      const mode = getGameMode();
      if (mode !== currentModeRef.current) {
        currentModeRef.current = mode;
        replayIndexRef.current = 0;
        currentRunRef.current = [];
        try {
          const modeKey = mode === GAME_MODES.RACE ? 'snowboard_best_ghost_race' : 'snowboard_best_ghost_freestyle';
          const saved = window.localStorage.getItem(modeKey);
          if (saved) {
            setRecordedRun(JSON.parse(saved));
            return;
          }
        } catch (_) {}
        setRecordedRun(generateBenchmarkRun(mode));
      }
    }, 400);
    return () => clearInterval(checkMode);
  }, []);

  const [activeGhostTrick, setActiveGhostTrick] = useState(null);

  useFrame((_, delta) => {
    if (!active || !ghostGroupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const mode = getGameMode();

    const player = (typeof window !== 'undefined' && window.playerWorldPos)
      ? window.playerWorldPos
      : null;

    // 1. Record Player Run every 100ms for active mode
    if (player) {
      recordTimerRef.current += dt;
      if (recordTimerRef.current >= 0.1) {
        recordTimerRef.current = 0;
        currentRunRef.current.push({
          x: player.x,
          y: player.y,
          z: player.z,
          rotY: player.rotationY || 0,
          speed: player.speed || 0,
          trickPts: window.totalScore || 0,
          skiersKO: window.skiersKO || 0,
          skiersBuried: window.skiersBuried || 0,
          gearLooted: window.gearLooted || 0,
          chainsLooted: window.chainsLooted || 0,
          goldChainsLooted: window.goldChainsLooted || 0,
          currentTrick: player.currentTrick || null,
        });

        // Save on finish
        if (player.z <= -800 && currentRunRef.current.length > 50) {
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              const modeKey = mode === GAME_MODES.RACE ? 'snowboard_best_ghost_race' : 'snowboard_best_ghost_freestyle';
              window.localStorage.setItem(modeKey, JSON.stringify(currentRunRef.current));
            }
          } catch (_) {}
        }
      }
    }

    // 2. Playback Ghost Run
    if (recordedRun && recordedRun.length > 0) {
      replayIndexRef.current = (replayIndexRef.current + 1) % recordedRun.length;
      const pt = recordedRun[replayIndexRef.current];
      if (pt) {
        ghostGroupRef.current.position.set(pt.x, pt.y, pt.z);
        ghostGroupRef.current.rotation.y = pt.rotY || 0;
        ghostGroupRef.current.visible = true;

        setActiveGhostTrick(mode === GAME_MODES.FREESTYLE ? pt.currentTrick : null);

        if (typeof window !== 'undefined') {
          window.ghostWorldPos = {
            x: pt.x,
            y: pt.y,
            z: pt.z,
            rotY: pt.rotY || 0,
            speed: pt.speed || 20,
            progress: replayIndexRef.current / recordedRun.length,
            mode,
            trickPts: pt.trickPts || 0,
            skiersKO: pt.skiersKO || 0,
            skiersBuried: pt.skiersBuried || 0,
            gearLooted: pt.gearLooted || 0,
            chainsLooted: pt.chainsLooted || 0,
            goldChainsLooted: pt.goldChainsLooted || 0,
            currentTrick: pt.currentTrick || null,
          };
        }
      }
    } else {
      ghostGroupRef.current.visible = false;
    }
  });

  const isRaceMode = currentModeRef.current === GAME_MODES.RACE;
  const ghostAuraColor = isRaceMode ? '#f59e0b' : '#38bdf8'; // Gold for Race, Cyan for Freestyle

  return (
    <group ref={ghostGroupRef} visible={false}>
      {/* Holographic Ghost Snowboard Deck */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[4.5, 0.4, 18]} />
        <meshBasicMaterial color={ghostAuraColor} wireframe transparent opacity={0.65} />
      </mesh>

      {/* Holographic Ghost Rider Silhouette */}
      <group position={[0, 1.2, 0]}>
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[1.4, 1.8, 8, 8]} />
          <meshBasicMaterial color={isRaceMode ? '#b45309' : '#0284c7'} wireframe transparent opacity={0.4} />
        </mesh>
        <mesh position={[0, 9.8, 0]}>
          <sphereGeometry args={[1.5, 10, 10]} />
          <meshBasicMaterial color={ghostAuraColor} transparent opacity={0.65} />
        </mesh>
        <mesh position={[-3.2, 5.5, 0]} rotation={[0, 0, 0.4]}>
          <cylinderGeometry args={[0.45, 0.5, 6, 6]} />
          <meshBasicMaterial color={ghostAuraColor} wireframe transparent opacity={0.5} />
        </mesh>
        <mesh position={[3.2, 5.5, 0]} rotation={[0, 0, -0.4]}>
          <cylinderGeometry args={[0.45, 0.5, 6, 6]} />
          <meshBasicMaterial color={ghostAuraColor} wireframe transparent opacity={0.5} />
        </mesh>
      </group>

      {/* Ghost Neon Aura Ring */}
      <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3, 5, 16]} />
        <meshBasicMaterial color={ghostAuraColor} transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* Freestyle Ghost Floating Trick Banner */}
      {activeGhostTrick && (
        <Html center position={[0, 13, 0]}>
          <div style={{
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid #38bdf8',
            borderRadius: '6px',
            padding: '2px 8px',
            color: '#38bdf8',
            fontSize: '11px',
            fontWeight: '900',
            letterSpacing: '0.8px',
            whiteSpace: 'nowrap',
            textShadow: '0 0 6px rgba(56, 189, 248, 0.8)',
          }}>
            👻 GHOST: {activeGhostTrick}
          </div>
        </Html>
      )}
    </group>
  );
}

