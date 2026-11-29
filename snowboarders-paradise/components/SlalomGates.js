import React, { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';
import { getGameMode, GAME_MODES } from './GameModeManager';

export const SLALOM_GATES = [
  { id: 'gate_1', color: 'blue', x: -18, z: 610, width: 14 },
  { id: 'gate_2', color: 'red',  x: 18,  z: 535, width: 14 },
  { id: 'gate_3', color: 'blue', x: -22, z: 440, width: 14 },
  { id: 'gate_4', color: 'red',  x: 24,  z: 360, width: 15 },
  { id: 'gate_5', color: 'blue', x: -16, z: 270, width: 15 },
  { id: 'gate_6', color: 'red',  x: 20,  z: 175, width: 15 },
  { id: 'gate_7', color: 'blue', x: -24, z: 75,  width: 16 },
  { id: 'gate_8', color: 'red',  x: 22,  z: -170, width: 16 },
  { id: 'gate_9', color: 'blue', x: -18, z: -295, width: 16 },
  { id: 'gate_10', color: 'red', x: 18,  z: -420, width: 16 },
  { id: 'gate_11', color: 'blue', x: 0,  z: -720, width: 18 },
];

export function SlalomGates({ onGatePass = null }) {
  const [clearedGates, setClearedGates] = useState({});

  const gatesWithHeight = useMemo(() => {
    return SLALOM_GATES.map((g) => {
      const y = getTerrainHeight(g.x, g.z);
      return { ...g, y };
    });
  }, []);

  useFrame(() => {
    const player = (typeof window !== 'undefined' && window.playerWorldPos)
      ? window.playerWorldPos
      : null;
    if (!player) return;

    gatesWithHeight.forEach((gate) => {
      if (clearedGates[gate.id]) return;

      // Check if player crossed through gate threshold
      const dz = Math.abs(player.z - gate.z);
      const dx = Math.abs(player.x - gate.x);

      if (dz < 4.0 && dx <= gate.width * 0.55) {
        // Player successfully carved between gate poles!
        setClearedGates((prev) => ({ ...prev, [gate.id]: true }));
        soundEngine.playGateChime();

        let splitSecs = null;
        if (typeof window !== 'undefined') {
          window.lastGatePassed = gate.id;
          window.gateScore = (window.gateScore || 0) + 150;
          const mode = getGameMode();

          if (window.ghostWorldPos) {
            splitSecs = (player.z - window.ghostWorldPos.z) / 40.0;
            window.lastSplitDelta = splitSecs;

            if (mode === GAME_MODES.RACE) {
              window.lastGateSplit = {
                gate: gate.id,
                mode: 'RACE',
                deltaSecs: splitSecs,
                playerSpeedKmh: Math.round((player.speed || 0) * 3.6),
                ghostSpeedKmh: Math.round((window.ghostWorldPos.speed || 0) * 3.6),
              };
            } else {
              // Freestyle Mode: Compare Speed, Tricks, Skiers Knocked Out, Skiers Buried, and Gear Looted
              const trickDelta = (window.totalScore || 0) - (window.ghostWorldPos.trickPts || 0);
              const koDelta = (window.skiersKO || 0) - (window.ghostWorldPos.skiersKO || 0);
              const burialDelta = (window.skiersBuried || 0) - (window.ghostWorldPos.skiersBuried || 0);
              const lootDelta = (window.gearLooted || 0) - (window.ghostWorldPos.gearLooted || 0);

              window.lastGateSplit = {
                gate: gate.id,
                mode: 'FREESTYLE',
                deltaSecs: splitSecs,
                trickDelta,
                playerTricks: window.totalScore || 0,
                ghostTricks: window.ghostWorldPos.trickPts || 0,
                koDelta,
                playerKOs: window.skiersKO || 0,
                ghostKOs: window.ghostWorldPos.skiersKO || 0,
                burialDelta,
                playerBurials: window.skiersBuried || 0,
                ghostBurials: window.ghostWorldPos.skiersBuried || 0,
                lootDelta,
                playerLoot: window.gearLooted || 0,
                ghostLoot: window.ghostWorldPos.gearLooted || 0,
                chainDelta: (window.chainsLooted || 0) - (window.ghostWorldPos.chainsLooted || 0),
                playerChains: window.chainsLooted || 0,
                ghostChains: window.ghostWorldPos.chainsLooted || 0,
                playerGoldChains: window.goldChainsLooted || 0,
                ghostGoldChains: window.ghostWorldPos.goldChainsLooted || 0,
              };
            }
          }
        }

        if (onGatePass) {
          onGatePass({ id: gate.id, score: 150, splitSecs, adrenalineBoost: 12 });
        }
      }
    });
  });

  return (
    <group>
      {gatesWithHeight.map((gate) => {
        const isCleared = clearedGates[gate.id];
        const halfW = gate.width * 0.5;
        const poleColor = isCleared ? '#22c55e' : (gate.color === 'red' ? '#ef4444' : '#0284c7');
        const flagColor = isCleared ? '#4ade80' : (gate.color === 'red' ? '#f87171' : '#38bdf8');

        return (
          <group key={gate.id} position={[gate.x, gate.y, gate.z]}>
            {/* Left and Right Flexible Slalom Poles */}
            {[-halfW, halfW].map((pX, idx) => (
              <group key={idx} position={[pX, 0, 0]}>
                {/* Ground Snow Mount */}
                <mesh position={[0, 0.4, 0]}>
                  <cylinderGeometry args={[0.9, 1.2, 0.8, 10]} />
                  <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
                </mesh>

                {/* Flexible Carbon Poly Pole */}
                <mesh position={[0, 4.5, 0]}>
                  <cylinderGeometry args={[0.25, 0.28, 8.5, 8]} />
                  <meshStandardMaterial color={poleColor} roughness={0.3} metalness={0.8} />
                </mesh>

                {/* High-Vis Cloth Flag */}
                <mesh position={[idx === 0 ? 1.6 : -1.6, 6.8, 0]}>
                  <boxGeometry args={[2.8, 2.2, 0.1]} />
                  <meshStandardMaterial color={flagColor} roughness={0.7} />
                </mesh>
              </group>
            ))}

            {/* Glowing Gate Base Line */}
            <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[gate.width, 1.2]} />
              <meshBasicMaterial 
                color={isCleared ? '#22c55e' : (gate.color === 'red' ? '#ef4444' : '#0284c7')} 
                transparent 
                opacity={isCleared ? 0.8 : 0.45} 
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
