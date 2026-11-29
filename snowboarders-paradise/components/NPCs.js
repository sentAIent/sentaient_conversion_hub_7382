import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight, getTerrainNormal } from './Terrain';
import { LootManager } from './LootManager';
import { soundEngine } from './SoundEngine';
import { recordSkierKO, recordSkierBurial } from './GameModeManager';
import { getActiveZoneId, getZoneChainDistribution } from './ZoneData';

// Global reference for player to check collisions
window.npcList = [];

export function NPCs() {
  // Generate 18 NPCs ahead of the player (75% skiers, 25% snowboarders)
  const [npcs] = useState(() => {
    const colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'];
    const zoneId = getActiveZoneId();
    const chainDist = getZoneChainDistribution(zoneId);

    return Array.from({ length: 18 }).map((_, i) => {
      const isSkier = i % 4 !== 0;
      return {
        id: i,
        x: (Math.random() - 0.5) * 85,
        z: 750 - i * 85 + Math.random() * 35,
        speed: 11 + Math.random() * 12,
        isSkier,
        skierColor: colors[i % colors.length],
        chainType: isSkier ? chainDist.rollChainType() : null,
        knockedOut: false,
        isBuried: false,
        hasDroppedLoot: false,
        knockoutVelocity: new THREE.Vector3(),
        knockoutRotation: new THREE.Vector3(),
      };
    });
  });

  useEffect(() => {
    window.npcList = npcs;
    return () => { window.npcList = []; };
  }, [npcs]);

  return (
    <group name="npcs_and_skiers_root">
      {npcs.map(npc => (
        <NPC key={npc.id} data={npc} />
      ))}
      <LootManager />
      <ProjectileManager />
    </group>
  );
}

function ProjectileManager() {
  const [projectiles, setProjectiles] = useState([]);
  
  useEffect(() => {
    window.projectiles = [];
    const interval = setInterval(() => {
      setProjectiles([...window.projectiles]);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  useFrame((_, delta) => {
    if (!window.projectiles) window.projectiles = [];
    window.projectiles.forEach((p) => {
       p.x += p.vx * delta;
       p.y += p.vy * delta;
       p.z += p.vz * delta;
       p.vy -= 15 * delta;

       // Check hits against skiers
       window.npcList.forEach(npc => {
          if (!npc.knockedOut && Math.hypot(npc.x - p.x, npc.z - p.z) < 3.2) {
             npc.knockedOut = true;
             npc.knockoutVelocity.set(p.vx * 0.6, 16, p.vz * 0.6);
             npc.knockoutRotation.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
             soundEngine.playSmackdownHit();
             recordSkierKO(350);
             p.dead = true;
          }
       });

       if (getTerrainHeight(p.x, p.z) > p.y) p.dead = true;
    });
    window.projectiles = window.projectiles.filter(p => !p.dead);
  });

  return (
    <group>
      {projectiles.map(p => (
        <mesh key={p.id} position={[p.x, p.y, p.z]}>
           <sphereGeometry args={[0.35, 8, 8]} />
           <meshStandardMaterial color="#f8fafc" emissive="#38bdf8" />
        </mesh>
      ))}
    </group>
  );
}

function NPC({ data }) {
  const ref = useRef();
  
  useFrame((_, delta) => {
    if (!ref.current) return;
    
    delta = Math.min(delta, 0.1) * (window.timeScale || 1.0);
    const groundY = getTerrainHeight(data.x, data.z);
    
    // Check if player is slashing nearby a downed skier to bury them in powder
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (player && data.knockedOut && !data.isBuried) {
      const pDist = Math.hypot(player.x - data.x, player.z - data.z);
      if (pDist < 4.0 && player.speed > 5) {
        data.isBuried = true;
        soundEngine.playSnowBurial();
        recordSkierBurial(500);
      }
    }

    if (data.knockedOut) {
      if (!data.hasDroppedLoot) {
        data.hasDroppedLoot = true;
        window.droppedLoot = window.droppedLoot || [];
        
        // Drop Skier Gear (Skis, Poles, Goggles, and Neck Chain)
        if (data.isSkier) {
          window.droppedLoot.push({ id: Math.random().toString(), position: [data.x - 0.7, 0, data.z], type: 'skis' });
          window.droppedLoot.push({ id: Math.random().toString(), position: [data.x + 0.7, 0, data.z], type: 'poles' });
          if (Math.random() > 0.4) {
            window.droppedLoot.push({ id: Math.random().toString(), position: [data.x, 0, data.z + 0.6], type: 'goggles' });
          }
          // Snatch the gold or silver chain right off their neck!
          if (data.chainType) {
            window.droppedLoot.push({ 
              id: Math.random().toString(), 
              position: [data.x, 0.35, data.z - 0.4], 
              type: data.chainType // 'gold_chain' or 'silver_chain'
            });
          }
        } else {
          window.droppedLoot.push({ id: Math.random().toString(), position: [data.x, 0, data.z], type: 'helmet' });
        }
      }

      // Ragdoll physics
      data.knockoutVelocity.y -= 28 * delta;
      data.x += data.knockoutVelocity.x * delta;
      ref.current.position.y += data.knockoutVelocity.y * delta;
      data.z += data.knockoutVelocity.z * delta;
      
      if (ref.current.position.y <= groundY + 0.15) {
        ref.current.position.y = groundY + 0.15;
        data.knockoutVelocity.y = 0;
        data.knockoutVelocity.x *= 0.65;
        data.knockoutVelocity.z *= 0.65;

        // Auto-bury when tumbling to a stop on the snowpack
        if (!data.isBuried && Math.abs(data.knockoutVelocity.x) < 1.0 && Math.abs(data.knockoutVelocity.z) < 1.0) {
          data.isBuried = true;
          soundEngine.playSnowBurial();
          recordSkierBurial(500);
        }
      }
      
      ref.current.position.x = data.x;
      ref.current.position.z = data.z;
      
      if (!data.isBuried) {
        ref.current.rotation.x += data.knockoutRotation.x * delta;
        ref.current.rotation.y += data.knockoutRotation.y * delta;
        ref.current.rotation.z += data.knockoutRotation.z * delta;
      } else {
        ref.current.rotation.set(0, 0, 0);
      }
    } else {
      // Active Skier / Snowboarder traversing downhill
      if (!data.strafePhase) data.strafePhase = Math.random() * Math.PI * 2;
      data.x += Math.sin(Date.now() / 900 + data.strafePhase) * 4.2 * delta;
      data.z -= data.speed * delta;
      
      ref.current.position.set(data.x, groundY, data.z);
      
      const normal = getTerrainNormal(data.x, data.z);
      const normalVec = new THREE.Vector3(normal.x, normal.y, normal.z);
      const forward = new THREE.Vector3(0, 0, -1);
      
      const m = new THREE.Matrix4();
      const right = new THREE.Vector3().crossVectors(forward, normalVec).normalize();
      const newForward = new THREE.Vector3().crossVectors(normalVec, right).normalize();
      m.makeBasis(right, normalVec, newForward);
      
      ref.current.quaternion.setFromRotationMatrix(m);
      
      if (data.z < -950) {
        data.z = 850;
      }
    }
  });

  // Render Snow Mound if buried, otherwise render Skier/Rider avatar
  if (data.isBuried) {
    return (
      <group ref={ref} position={[data.x, getTerrainHeight(data.x, data.z), data.z]}>
        {/* Soft Powder Snow Mound Dome */}
        <mesh position={[0, 0.35, 0]}>
          <sphereGeometry args={[1.4, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
        </mesh>

        {/* Crossed Skis sticking out of the powder */}
        <mesh position={[-0.35, 0.85, 0]} rotation={[0.35, 0, 0.45]}>
          <boxGeometry args={[0.12, 1.6, 0.04]} />
          <meshStandardMaterial color={data.skierColor} metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0.35, 0.85, 0]} rotation={[0.35, 0, -0.45]}>
          <boxGeometry args={[0.12, 1.6, 0.04]} />
          <meshStandardMaterial color={data.skierColor} metalness={0.5} roughness={0.4} />
        </mesh>

        {/* Ski Poles protruding upward */}
        <mesh position={[0, 0.9, -0.25]} rotation={[-0.3, 0.2, 0.2]}>
          <cylinderGeometry args={[0.02, 0.02, 1.5, 6]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={ref}>
      {/* Ground Contact Shadow */}
      <mesh position={[0, -0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.2, 2.2]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      
      {/* Skier Twin Skis or Snowboard */}
      {data.isSkier ? (
        <group position={[0, -0.4, 0]}>
          <mesh position={[-0.22, 0, 0]}>
            <boxGeometry args={[0.13, 0.04, 1.9]} />
            <meshStandardMaterial color={data.skierColor} metalness={0.6} />
          </mesh>
          <mesh position={[0.22, 0, 0]}>
            <boxGeometry args={[0.13, 0.04, 1.9]} />
            <meshStandardMaterial color={data.skierColor} metalness={0.6} />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, -0.4, 0]}>
          <boxGeometry args={[0.42, 0.05, 1.8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      )}

      {/* Skier Avatar Body & Poles */}
      <group position={[0, 0.6, 0]}>
         {/* Jacket Torso */}
         <mesh castShadow>
             <boxGeometry args={[0.6, 1.4, 0.55]} />
             <meshStandardMaterial color={data.knockedOut ? "#ef4444" : data.skierColor} roughness={0.7} />
         </mesh>
         {/* Head & Beanie */}
         <mesh position={[0, 1.05, 0]}>
           <sphereGeometry args={[0.3, 10, 10]} />
           <meshStandardMaterial color="#f8fafc" roughness={0.5} />
         </mesh>

         {/* Skier Neck Chain (Gold or Silver) */}
         {data.chainType && !data.knockedOut && (
           <mesh position={[0, 0.78, 0.14]} rotation={[0.5, 0, 0]}>
             <torusGeometry args={[0.18, 0.026, 8, 20]} />
             <meshStandardMaterial
               color={data.chainType === 'gold_chain' ? '#f59e0b' : '#e2e8f0'}
               emissive={data.chainType === 'gold_chain' ? '#fbbf24' : '#94a3b8'}
               emissiveIntensity={data.chainType === 'gold_chain' ? 0.7 : 0.35}
               metalness={0.96}
               roughness={0.12}
             />
           </mesh>
         )}

         {/* Dual Ski Poles if active skier */}
         {data.isSkier && !data.knockedOut && (
           <group>
             <mesh position={[-0.45, 0, 0.2]} rotation={[0.3, 0, 0.2]}>
               <cylinderGeometry args={[0.02, 0.02, 1.4, 6]} />
               <meshStandardMaterial color="#cbd5e1" metalness={0.8} />
             </mesh>
             <mesh position={[0.45, 0, 0.2]} rotation={[0.3, 0, -0.2]}>
               <cylinderGeometry args={[0.02, 0.02, 1.4, 6]} />
               <meshStandardMaterial color="#cbd5e1" metalness={0.8} />
             </mesh>
           </group>
         )}
      </group>
    </group>
  );
}

