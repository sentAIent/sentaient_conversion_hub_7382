import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight, getTerrainNormal } from './Terrain';
import { LootManager } from './LootManager';
import { soundEngine } from './SoundEngine';
import { recordSkierKO, recordSkierBurial } from './GameModeManager';
import { getActiveZoneId, getZoneChainDistribution } from './ZoneData';
import {
  getAnarchyRuntime,
  setAnarchyRuntime,
  selectAnarchyTarget,
  applyDamageToPlayer,
  addBrawlFeedEvent,
} from '../services/anarchyCombatEngine';

// Global reference for player to check collisions & anarchy combat
if (typeof window !== 'undefined') {
  window.npcList = [];
}

export function NPCs() {
  // Generate 21 NPCs: 12 skiers, 6 rival snowboarders, 3 Ski Patrol enforcers
  const [npcs] = useState(() => {
    const colors = ['#ef4444', '#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2'];
    const pantColors = ['#0f172a', '#1e293b', '#334155', '#172554'];
    const zoneId = getActiveZoneId();
    const chainDist = getZoneChainDistribution(zoneId);

    const regulars = Array.from({ length: 18 }).map((_, i) => {
      const isSkier = i % 3 !== 0; // 12 skiers, 6 snowboarders
      return {
        id: i,
        x: (Math.random() - 0.5) * 75,
        z: 860 - i * 48 + Math.random() * 20,
        speed: 10 + Math.random() * 11,
        isSkier,
        faction: isSkier ? 'SKIER' : 'RIDER',
        skierColor: colors[i % colors.length],
        pantsColor: pantColors[i % pantColors.length],
        goggleColor: isSkier ? '#38bdf8' : '#f59e0b',
        chainType: isSkier ? chainDist.rollChainType() : null,
        hp: 100,
        maxHp: 100,
        isBrawling: false,
        attackCooldown: 0.4 + Math.random() * 0.5,
        swingTimer: 0,
        staggerTimer: 0,
        knockedOut: false,
        isBuried: false,
        hasDroppedLoot: false,
        knockoutVelocity: new THREE.Vector3(),
        knockoutRotation: new THREE.Vector3(),
      };
    });

    // Dedicated Ski Patrol enforcers who swarm the player during Mountain Anarchy
    const patrol = Array.from({ length: 3 }).map((_, i) => ({
      id: 100 + i,
      x: (i - 1) * 18,
      z: 845 - i * 26,
      speed: 15,
      isSkier: true,
      faction: 'PATROL',
      skierColor: '#dc2626',
      pantsColor: '#111827',
      goggleColor: '#fde047',
      chainType: 'gold_chain',
      hp: 130,
      maxHp: 130,
      isBrawling: false,
      attackCooldown: 0.35,
      swingTimer: 0,
      staggerTimer: 0,
      knockedOut: false,
      isBuried: false,
      hasDroppedLoot: false,
      knockoutVelocity: new THREE.Vector3(),
      knockoutRotation: new THREE.Vector3(),
    }));

    return [...regulars, ...patrol];
  });

  useEffect(() => {
    window.npcList = npcs;
    return () => { window.npcList = []; };
  }, [npcs]);

  return (
    <group name="npcs_and_skiers_root">
      {npcs.map((npc) => (
        <NPC key={npc.id} data={npc} />
      ))}
      <LootManager />
      <ProjectileManager />
      <BrawlImpactBursts />
    </group>
  );
}

// 3D punch/snowboard-smash shock ring & powder burst manager
function BrawlImpactBursts() {
  const [bursts, setBursts] = useState([]);
  const burstsRef = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.spawnBrawlImpact = (x, y, z, color = '#38bdf8') => {
      burstsRef.current = [
        ...burstsRef.current.slice(-12),
        { id: `${Date.now()}-${Math.random()}`, x, y, z, color, age: 0 },
      ];
      setBursts([...burstsRef.current]);
    };
    return () => { delete window.spawnBrawlImpact; };
  }, []);

  useFrame((_, delta) => {
    if (burstsRef.current.length === 0) return;
    const dt = Math.min(delta, 0.05);
    let changed = false;
    burstsRef.current.forEach((b) => {
      b.age += dt;
      changed = true;
    });
    const next = burstsRef.current.filter((b) => b.age < 0.42);
    if (next.length !== burstsRef.current.length) {
      burstsRef.current = next;
      setBursts([...next]);
    } else if (changed && next.length > 0) {
      setBursts([...next]);
    }
  });

  return (
    <group name="brawl_impact_bursts">
      {bursts.map((b) => {
        const t = b.age / 0.42;
        const scale = 0.6 + t * 2.8;
        const opacity = Math.max(0, 1 - t);
        return (
          <group key={b.id} position={[b.x, b.y, b.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[scale, scale, 1]}>
              <ringGeometry args={[0.35, 0.58, 16]} />
              <meshBasicMaterial color={b.color} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <mesh scale={[scale * 0.55, scale * 0.55, scale * 0.55]}>
              <sphereGeometry args={[0.5, 8, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={opacity * 0.65} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function ProjectileManager() {
  const [projectiles, setProjectiles] = useState([]);

  useEffect(() => {
    window.projectiles = [];
    const interval = setInterval(() => {
      setProjectiles([...(window.projectiles || [])]);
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

      // Check hits against skiers/riders/patrol
      (window.npcList || []).forEach((npc) => {
        if (!npc.knockedOut && Math.hypot(npc.x - p.x, npc.z - p.z) < 3.2) {
          npc.hp = (npc.hp ?? 100) - 55;
          npc.staggerTimer = 0.4;
          if (npc.hp <= 0) {
            npc.knockedOut = true;
            npc.knockoutVelocity.set(p.vx * 0.6, 16, p.vz * 0.6);
            npc.knockoutRotation.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
            recordSkierKO(350);
          }
          soundEngine.playSmackdownHit?.();
          if (window.spawnBrawlImpact) {
            window.spawnBrawlImpact(npc.x, getTerrainHeight(npc.x, npc.z) + 1.1, npc.z, '#e0f2fe');
          }
          p.dead = true;
        }
      });

      if (getTerrainHeight(p.x, p.z) > p.y) p.dead = true;
    });
    window.projectiles = window.projectiles.filter((p) => !p.dead);
  });

  return (
    <group>
      {projectiles.map((p) => (
        <mesh key={p.id} position={[p.x, p.y, p.z]}>
          <sphereGeometry args={[0.35, 8, 8]} />
          <meshStandardMaterial color="#f8fafc" emissive="#38bdf8" emissiveIntensity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function NPC({ data }) {
  const ref = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const hpBarGroupRef = useRef();
  const hpBarFillRef = useRef();

  useFrame((state, delta) => {
    if (!ref.current) return;

    const dt = Math.min(delta, 0.1) * (window.timeScale || 1.0);
    const groundY = getTerrainHeight(data.x, data.z);

    // Check if player is slashing nearby a downed skier to bury them in powder
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (player && data.knockedOut && !data.isBuried) {
      const pDist = Math.hypot(player.x - data.x, player.z - data.z);
      if (pDist < 4.0 && (player.speed || 0) > 5) {
        data.isBuried = true;
        soundEngine.playSnowBurial?.();
        recordSkierBurial(500);
      }
    }

    if (data.knockedOut) {
      if (hpBarGroupRef.current) hpBarGroupRef.current.visible = false;
      if (!data.hasDroppedLoot) {
        data.hasDroppedLoot = true;
        window.droppedLoot = window.droppedLoot || [];

        if (data.isSkier) {
          window.droppedLoot.push({ id: Math.random().toString(), position: [data.x - 0.7, 0, data.z], type: 'skis' });
          window.droppedLoot.push({ id: Math.random().toString(), position: [data.x + 0.7, 0, data.z], type: 'poles' });
          if (Math.random() > 0.4) {
            window.droppedLoot.push({ id: Math.random().toString(), position: [data.x, 0, data.z + 0.6], type: 'goggles' });
          }
          if (data.chainType) {
            window.droppedLoot.push({
              id: Math.random().toString(),
              position: [data.x, 0.35, data.z - 0.4],
              type: data.chainType,
            });
          }
        } else {
          window.droppedLoot.push({ id: Math.random().toString(), position: [data.x, 0, data.z], type: 'helmet' });
        }
      }

      // Ragdoll physics
      data.knockoutVelocity.y -= 28 * dt;
      data.x += data.knockoutVelocity.x * delta;
      ref.current.position.y += data.knockoutVelocity.y * delta;
      data.z += data.knockoutVelocity.z * delta;

      if (ref.current.position.y <= groundY + 0.15) {
        ref.current.position.y = groundY + 0.15;
        data.knockoutVelocity.y = 0;
        data.knockoutVelocity.x *= 0.65;
        data.knockoutVelocity.z *= 0.65;

        if (!data.isBuried && Math.abs(data.knockoutVelocity.x) < 1.0 && Math.abs(data.knockoutVelocity.z) < 1.0) {
          data.isBuried = true;
          soundEngine.playSnowBurial?.();
          recordSkierBurial(500);
        }
      }

      ref.current.position.x = data.x;
      ref.current.position.z = data.z;

      if (!data.isBuried) {
        ref.current.rotation.x += data.knockoutRotation.x * dt;
        ref.current.rotation.y += data.knockoutRotation.y * dt;
        ref.current.rotation.z += data.knockoutRotation.z * dt;
      } else {
        ref.current.rotation.set(0, 0, 0);
      }
      return;
    }

    // ─── Free-For-All Mountain Anarchy Brawl AI ───
    const anarchy = getAnarchyRuntime();
    const isAnarchy = Boolean(anarchy && anarchy.isUnstrapped && anarchy.status !== 'WASTED');
    const target = isAnarchy
      ? selectAnarchyTarget(data, player, true, window.npcList || [], 60)
      : null;

    if (data.staggerTimer > 0) data.staggerTimer = Math.max(0, data.staggerTimer - dt);
    if (data.attackCooldown > 0) data.attackCooldown = Math.max(0, data.attackCooldown - dt);
    if (data.swingTimer > 0) data.swingTimer = Math.max(0, data.swingTimer - dt);

    if (target) {
      data.isBrawling = true;
      const dx = target.x - data.x;
      const dz = target.z - data.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const desiredRotY = Math.atan2(dx, dz);

      // Move toward opponent when outside punch reach
      if (data.staggerTimer <= 0 && dist > 2.6) {
        const chaseSpeed = data.faction === 'PATROL' ? 10.5 : 8.4;
        data.x += (dx / dist) * chaseSpeed * dt;
        data.z += (dz / dist) * chaseSpeed * dt;
      }

      // Throw punches / pole strikes in range
      if (data.staggerTimer <= 0 && dist <= 3.1 && data.attackCooldown <= 0) {
        data.attackCooldown = data.faction === 'PATROL' ? 0.95 : 1.15 + Math.random() * 0.45;
        data.swingTimer = 0.3;

        if (target.kind === 'PLAYER') {
          const dmg = data.faction === 'PATROL' ? 16 : 11;
          const label = data.faction === 'PATROL' ? 'SKI PATROL' : (data.isSkier ? 'RIVAL SKIER' : 'RIVAL RIDER');
          const nextAnarchy = applyDamageToPlayer(getAnarchyRuntime(), dmg, label);
          setAnarchyRuntime(nextAnarchy, true);
          soundEngine.playPunch?.(0);
          if (window.spawnBrawlImpact) {
            window.spawnBrawlImpact(target.x, getTerrainHeight(target.x, target.z) + 1.2, target.z, '#ef4444');
          }
        } else if (target.npc && !target.npc.knockedOut) {
          // True FFA: NPCs damage and KO each other!
          const other = target.npc;
          other.hp = (other.hp ?? 100) - (data.faction === 'PATROL' ? 28 : 22);
          other.staggerTimer = 0.32;
          if (other.hp <= 0) {
            other.knockedOut = true;
            other.knockoutVelocity.set((dx / dist) * 14, 14, (dz / dist) * 14);
            other.knockoutRotation.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
            const attackerName = data.faction === 'PATROL' ? 'PATROL' : (data.isSkier ? 'SKIER' : 'RIDER');
            const victimName = other.isSkier ? 'SKIER' : 'RIDER';
            setAnarchyRuntime(addBrawlFeedEvent(getAnarchyRuntime(), `${attackerName} KO'D ${victimName}!`), true);
            if (window.spawnBrawlImpact) {
              window.spawnBrawlImpact(other.x, getTerrainHeight(other.x, other.z) + 1.1, other.z, '#f59e0b');
            }
          }
        }
      }

      const ny = getTerrainHeight(data.x, data.z);
      ref.current.position.set(data.x, ny + 0.45, data.z);
      ref.current.rotation.set(data.staggerTimer > 0 ? -0.25 : 0, desiredRotY, 0);

      // Articulated brawl limb animations
      const stride = dist > 2.6 ? Math.sin(state.clock.elapsedTime * 11 + data.id) * 0.55 : 0;
      const punch = data.swingTimer > 0 ? Math.sin((data.swingTimer / 0.3) * Math.PI) * 1.65 : 0;
      if (leftLegRef.current) leftLegRef.current.rotation.x = stride;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -stride;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -stride * 0.6 - 0.5;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.5 - punch;

      // Overhead 3D HP bar visible only when actively brawling
      if (hpBarGroupRef.current && hpBarFillRef.current) {
        hpBarGroupRef.current.visible = true;
        hpBarGroupRef.current.lookAt(state.camera.position);
        const ratio = Math.max(0.05, Math.min(1, (data.hp ?? 100) / (data.maxHp || 100)));
        hpBarFillRef.current.scale.x = ratio;
        hpBarFillRef.current.position.x = -(1 - ratio) * 0.48;
      }
      return;
    }

    // ─── Normal Downhill Alpine Cruising ───
    data.isBrawling = false;
    if (hpBarGroupRef.current) hpBarGroupRef.current.visible = false;
    if (leftLegRef.current) leftLegRef.current.rotation.x = 0.12;
    if (rightLegRef.current) rightLegRef.current.rotation.x = 0.12;
    if (leftArmRef.current) leftArmRef.current.rotation.x = 0.25;
    if (rightArmRef.current) rightArmRef.current.rotation.x = 0.25;

    if (!data.strafePhase) data.strafePhase = Math.random() * Math.PI * 2;
    data.x += Math.sin(Date.now() / 900 + data.strafePhase) * 4.2 * dt;
    data.z -= data.speed * dt;

    ref.current.position.set(data.x, groundY + 0.45, data.z);
    const normal = getTerrainNormal(data.x, data.z);
    const normalVec = new THREE.Vector3(normal.x, normal.y, normal.z);
    const forward = new THREE.Vector3(0, 0, -1);
    const m = new THREE.Matrix4();
    const right = new THREE.Vector3().crossVectors(forward, normalVec).normalize();
    const newForward = new THREE.Vector3().crossVectors(normalVec, right).normalize();
    m.makeBasis(right, normalVec, newForward);
    ref.current.quaternion.setFromRotationMatrix(m);

    if (data.z < -950) {
      data.z = 880;
    }
  });

  // Render Snow Mound if buried
  if (data.isBuried) {
    return (
      <group ref={ref} position={[data.x, getTerrainHeight(data.x, data.z), data.z]}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <sphereGeometry args={[1.4, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
        </mesh>
        <mesh position={[-0.35, 0.85, 0]} rotation={[0.35, 0, 0.45]} castShadow>
          <boxGeometry args={[0.12, 1.6, 0.04]} />
          <meshStandardMaterial color={data.skierColor} metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0.35, 0.85, 0]} rotation={[0.35, 0, -0.45]} castShadow>
          <boxGeometry args={[0.12, 1.6, 0.04]} />
          <meshStandardMaterial color={data.skierColor} metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.9, -0.25]} rotation={[-0.3, 0.2, 0.2]}>
          <cylinderGeometry args={[0.02, 0.02, 1.5, 6]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} />
        </mesh>
      </group>
    );
  }

  const jacketColor = data.knockedOut ? '#991b1b' : data.skierColor;
  const isPatrol = data.faction === 'PATROL';

  return (
    <group ref={ref}>
      {/* Ground Contact Shadow */}
      <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.9, 1.9]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* Overhead 3D HP Bar (shown only while actively brawling) */}
      <group ref={hpBarGroupRef} position={[0, 2.35, 0]} visible={false}>
        <mesh>
          <planeGeometry args={[1.05, 0.14]} />
          <meshBasicMaterial color="#0f172a" side={THREE.DoubleSide} />
        </mesh>
        <mesh ref={hpBarFillRef} position={[0, 0, 0.01]}>
          <planeGeometry args={[0.96, 0.09]} />
          <meshBasicMaterial color={isPatrol ? '#ef4444' : '#38bdf8'} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Skis or Snowboard under boots (hidden/detached while brawling on foot) */}
      {!data.isBrawling && (
        data.isSkier ? (
          <group position={[0, -0.4, 0]}>
            <mesh position={[-0.22, 0, 0]} castShadow>
              <boxGeometry args={[0.13, 0.04, 1.95]} />
              <meshStandardMaterial color={jacketColor} metalness={0.55} roughness={0.35} />
            </mesh>
            <mesh position={[0.22, 0, 0]} castShadow>
              <boxGeometry args={[0.13, 0.04, 1.95]} />
              <meshStandardMaterial color={jacketColor} metalness={0.55} roughness={0.35} />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, -0.4, 0]} rotation={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.42, 0.05, 1.75]} />
            <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.35} />
          </mesh>
        )
      )}

      {/* Articulated Realistic Alpine Rider Rig */}
      <group position={[0, -0.4, 0]}>
        {/* Legs & Boots */}
        <group ref={leftLegRef} position={[-0.17, 0.72, 0]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.095, 0.68, 8]} />
            <meshStandardMaterial color={data.pantsColor || '#1e293b'} roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.66, 0.06]} castShadow>
            <boxGeometry args={[0.16, 0.14, 0.28]} />
            <meshStandardMaterial color="#0b0f19" roughness={0.6} />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.17, 0.72, 0]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.095, 0.68, 8]} />
            <meshStandardMaterial color={data.pantsColor || '#1e293b'} roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.66, 0.06]} castShadow>
            <boxGeometry args={[0.16, 0.14, 0.28]} />
            <meshStandardMaterial color="#0b0f19" roughness={0.6} />
          </mesh>
        </group>

        {/* Insulated Gore-Tex Jacket Torso */}
        <mesh position={[0, 1.12, 0]} castShadow>
          <boxGeometry args={[0.56, 0.76, 0.36]} />
          <meshStandardMaterial color={jacketColor} roughness={0.62} metalness={0.08} />
        </mesh>

        {/* Ski Patrol Cross Emblem */}
        {isPatrol && (
          <group position={[0, 1.16, 0.19]}>
            <mesh>
              <boxGeometry args={[0.26, 0.08, 0.02]} />
              <meshStandardMaterial color="#ffffff" emissive="#fef2f2" emissiveIntensity={0.25} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.08, 0.26, 0.02]} />
              <meshStandardMaterial color="#ffffff" emissive="#fef2f2" emissiveIntensity={0.25} />
            </mesh>
          </group>
        )}

        {/* Backcountry Backpack */}
        <mesh position={[0, 1.12, -0.24]} castShadow>
          <boxGeometry args={[0.38, 0.56, 0.16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.85} />
        </mesh>

        {/* Articulated Left Arm */}
        <group ref={leftArmRef} position={[-0.36, 1.38, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.075, 0.56, 8]} />
            <meshStandardMaterial color={jacketColor} roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.58, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color="#111827" roughness={0.8} />
          </mesh>
        </group>

        {/* Articulated Right Arm (+ Ski Pole for skiers) */}
        <group ref={rightArmRef} position={[0.36, 1.38, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.075, 0.56, 8]} />
            <meshStandardMaterial color={jacketColor} roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.58, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color="#111827" roughness={0.8} />
          </mesh>
          {data.isSkier && !data.knockedOut && (
            <mesh position={[0, -0.62, 0.45]} rotation={[Math.PI * 0.42, 0, 0]}>
              <cylinderGeometry args={[0.018, 0.014, 1.35, 6]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
            </mesh>
          )}
        </group>

        {/* Helmet & Reflective Mirrored Ski Goggles */}
        <mesh position={[0, 1.72, 0]} castShadow>
          <sphereGeometry args={[0.24, 12, 12]} />
          <meshStandardMaterial color={isPatrol ? '#111827' : '#e2e8f0'} roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position={[0, 1.74, 0.19]}>
          <boxGeometry args={[0.28, 0.11, 0.12]} />
          <meshStandardMaterial
            color={data.goggleColor || '#38bdf8'}
            metalness={0.95}
            roughness={0.08}
            emissive={data.goggleColor || '#38bdf8'}
            emissiveIntensity={0.22}
          />
        </mesh>

        {/* Neck Chain (Gold or Silver lootable drip!) */}
        {data.chainType && !data.knockedOut && (
          <mesh position={[0, 1.48, 0.14]} rotation={[0.5, 0, 0]}>
            <torusGeometry args={[0.15, 0.024, 8, 18]} />
            <meshStandardMaterial
              color={data.chainType === 'gold_chain' ? '#f59e0b' : '#e2e8f0'}
              emissive={data.chainType === 'gold_chain' ? '#fbbf24' : '#94a3b8'}
              emissiveIntensity={data.chainType === 'gold_chain' ? 0.65 : 0.3}
              metalness={0.96}
              roughness={0.12}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}
