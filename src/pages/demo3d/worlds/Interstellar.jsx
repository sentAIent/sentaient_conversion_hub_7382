import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useScroll, Text } from '@react-three/drei';
import * as THREE from 'three';
import HologramGuide from '../components/HologramGuide';
import {
  DEFAULT_ARENA_BOUNDS,
  buildStarfighterGeometry,
  clampDelta,
  computeArenaReturnForce,
} from './interstellarHelpers';

const NUM_BLUE = 28;
const NUM_RED = 28;
const NUM_FIGHTERS = NUM_BLUE + NUM_RED;
const NUM_LASERS = 120;
const TRAIL_SEGMENTS = 8;
const TRAIL_POINTS = TRAIL_SEGMENTS + 1;
const TOTAL_TRAIL_INSTANCES = NUM_FIGHTERS * TRAIL_SEGMENTS;
const NUM_EXPLOSIONS = 16;
const SPARKS_PER_EXPLOSION = 8;
const TOTAL_SPARKS = NUM_EXPLOSIONS * SPARKS_PER_EXPLOSION;
const NUM_BROADSIDE_BOLTS = 12;

const StarfieldBackdrop = () => {
  const { geo, mat } = useMemo(() => {
    const count = 600;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#dbeafe'),
      new THREE.Color('#93c5fd'),
      new THREE.Color('#ffffff'),
      new THREE.Color('#fde68a'),
    ];

    for (let i = 0; i < count; i += 1) {
      const r = 1400 + Math.random() * 2000;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      const bright = 0.6 + Math.random() * 0.4;
      colors[i * 3] = c.r * bright;
      colors[i * 3 + 1] = c.g * bright;
      colors[i * 3 + 2] = c.b * bright;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const m = new THREE.PointsMaterial({
      size: 16,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { geo: g, mat: m };
  }, []);

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);

  return <points geometry={geo} material={mat} />;
};

const SpaceStation = ({ position }) => {
  const stationRef = useRef();

  useFrame((state, delta) => {
    if (stationRef.current) {
      const dt = clampDelta(delta);
      stationRef.current.rotation.z -= dt * 0.1;
      stationRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.1) * 0.1;
    }
  });

  return (
    <group position={position} ref={stationRef} scale={[1, 1, 1]} rotation={[Math.PI / 4, Math.PI / 4, 0]}>
      {/* Central Hub */}
      <mesh>
        <cylinderGeometry args={[150, 150, 300, 32]} />
        <meshStandardMaterial color="#223344" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Main Ring */}
      <mesh>
        <torusGeometry args={[400, 40, 24, 64]} />
        <meshStandardMaterial color="#16293d" metalness={0.85} roughness={0.3} />
      </mesh>
      {/* Spokes connecting Hub to Ring */}
      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((angle, i) => (
        <mesh key={i} position={[Math.cos(angle) * 200, 0, Math.sin(angle) * 200]} rotation={[0, -angle, Math.PI / 2]}>
          <cylinderGeometry args={[20, 20, 300, 12]} />
          <meshStandardMaterial color="#223344" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
      {/* Glowing Docking Bays on Ring */}
      {[0, Math.PI / 4, Math.PI / 2, Math.PI * 0.75, Math.PI, Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75].map((angle, i) => (
        <mesh key={`dock-${i}`} position={[Math.cos(angle) * 400, 0, Math.sin(angle) * 400]} rotation={[Math.PI / 2, 0, -angle]}>
          <boxGeometry args={[60, 60, 90]} />
          <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={1.8} />
        </mesh>
      ))}
    </group>
  );
};

const CapitalShip = ({ position }) => {
  const shipRef = useRef();
  const broadsideRef = useRef();

  const resources = useMemo(() => {
    const hullGeo = buildStarfighterGeometry('bulwark');
    const boltGeo = new THREE.CylinderGeometry(1.4, 2.2, 72, 6);
    boltGeo.rotateX(Math.PI / 2);
    const dummy = new THREE.Object3D();
    const bolts = Array.from({ length: NUM_BROADSIDE_BOLTS }, () => ({
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      life: 0,
    }));
    const lookTarget = new THREE.Vector3();
    const color = new THREE.Color('#38f2ff');
    return { hullGeo, boltGeo, dummy, bolts, lookTarget, color };
  }, []);

  useEffect(() => () => {
    resources.hullGeo.dispose();
    resources.boltGeo.dispose();
  }, [resources]);

  useFrame((state, delta) => {
    const dt = clampDelta(delta);
    const t = state.clock.elapsedTime;
    if (shipRef.current) {
      shipRef.current.position.y = position[1] + Math.sin(t * 0.25) * 28;
      shipRef.current.rotation.y += dt * 0.06;
      shipRef.current.rotation.z = Math.sin(t * 0.18) * 0.06;
    }

    if (!broadsideRef.current || !shipRef.current) return;

    const { bolts, dummy, lookTarget, color } = resources;
    if (Math.random() < dt * 2.2) {
      const slot = bolts.find((b) => !b.active);
      if (slot) {
        const side = Math.random() < 0.5 ? -1 : 1;
        slot.active = true;
        slot.life = 1.1;
        slot.pos.set(
          shipRef.current.position.x + side * 120,
          shipRef.current.position.y + (Math.random() - 0.5) * 30,
          shipRef.current.position.z + (Math.random() - 0.5) * 60
        );
        slot.vel.set(side * (650 + Math.random() * 250), (Math.random() - 0.5) * 180, 420 + Math.random() * 260);
      }
    }

    for (let i = 0; i < bolts.length; i += 1) {
      const bolt = bolts[i];
      if (bolt.active) {
        bolt.pos.addScaledVector(bolt.vel, dt);
        bolt.life -= dt;
        if (bolt.life <= 0) {
          bolt.active = false;
        }
        dummy.position.copy(bolt.pos);
        lookTarget.copy(bolt.pos).add(bolt.vel);
        dummy.lookAt(lookTarget);
        dummy.scale.set(1, 1, 1);
      } else {
        dummy.position.set(0, 9999, 0);
        dummy.scale.set(0, 0, 0);
      }
      dummy.updateMatrix();
      broadsideRef.current.setMatrixAt(i, dummy.matrix);
      broadsideRef.current.setColorAt(i, color);
    }

    broadsideRef.current.instanceMatrix.needsUpdate = true;
    if (broadsideRef.current.instanceColor) broadsideRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <group position={position} ref={shipRef} scale={[125, 125, 125]}>
        <mesh geometry={resources.hullGeo}>
          <meshStandardMaterial
            color="#102544"
            emissive="#072244"
            emissiveIntensity={0.45}
            metalness={0.78}
            roughness={0.22}
          />
        </mesh>
        {/* Bridge Visor Glow */}
        <mesh position={[0, 0.78, 0.22]}>
          <boxGeometry args={[0.58, 0.06, 0.06]} />
          <meshBasicMaterial color="#38f2ff" />
        </mesh>
        {/* Triple Rear Engine Glows */}
        <pointLight position={[0, 0, 1.85]} intensity={40} color="#00ffff" distance={160} />
        <mesh position={[0, -0.02, 1.78]}>
          <sphereGeometry args={[0.24, 12, 12]} />
          <meshBasicMaterial color="#67e8f9" />
        </mesh>
        <mesh position={[0.76, -0.02, 1.7]}>
          <sphereGeometry args={[0.18, 10, 10]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <mesh position={[-0.76, -0.02, 1.7]}>
          <sphereGeometry args={[0.18, 10, 10]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      </group>

      {/* Defensive Capital Broadside Bolts */}
      <instancedMesh ref={broadsideRef} args={[resources.boltGeo, null, NUM_BROADSIDE_BOLTS]} frustumCulled={false}>
        <meshBasicMaterial transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
    </group>
  );
};

const FighterSwarm = ({ position }) => {
  const meshRefBlue = useRef();
  const meshRefRed = useRef();
  const thrusterBlueRef = useRef();
  const thrusterRedRef = useRef();
  const laserMeshRef = useRef();
  const trailMeshRef = useRef();
  const explosionCoreMeshRef = useRef();
  const explosionRingMeshRef = useRef();
  const sparkMeshRef = useRef();

  const res = useMemo(() => {
    const blueGeo = buildStarfighterGeometry('interceptor');
    const redGeo = buildStarfighterGeometry('viper');

    const thrusterGeo = new THREE.ConeGeometry(0.16, 1.3, 6);
    thrusterGeo.rotateX(Math.PI / 2); // Tip points toward +Z (behind tail)
    thrusterGeo.translate(0, 0, 1.48);

    const laserGeo = new THREE.CylinderGeometry(0.85, 1.25, 44, 6);
    laserGeo.rotateX(Math.PI / 2);

    const trailGeo = new THREE.CylinderGeometry(0.32, 0.72, 1, 5);
    trailGeo.rotateX(Math.PI / 2);

    const coreGeo = new THREE.SphereGeometry(1, 10, 10);
    const ringGeo = new THREE.RingGeometry(0.72, 1.0, 24);
    const sparkGeo = new THREE.BoxGeometry(0.85, 0.85, 9.0);

    const spawnInArena = (outPos, outVel) => {
      outPos.set(
        (Math.random() - 0.5) * 1140,
        -190 + Math.random() * 300,
        -460 + Math.random() * 760
      );
      outVel
        .set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 2)
        .normalize()
        .multiplyScalar(220 + Math.random() * 140);
    };

    const fighters = Array.from({ length: NUM_FIGHTERS }, (_, i) => {
      const isRed = i >= NUM_BLUE;
      const pos = new THREE.Vector3();
      const vel = new THREE.Vector3();
      spawnInArena(pos, vel);

      const trailPoints = Array.from({ length: TRAIL_POINTS }, () => pos.clone());
      return {
        pos,
        vel,
        targetPos: new THREE.Vector3(),
        targetIdx: -1,
        retargetTimer: Math.random() * 1.6,
        fireCooldown: Math.random() * 0.9,
        bankAngle: 0,
        team: isRed ? 1 : 0,
        meshIndex: isRed ? i - NUM_BLUE : i,
        health: 100,
        state: 0,
        respawnTimer: 0,
        hitFlash: 0,
        trailPoints,
        trailHead: 0,
        trailCount: 1,
        trailSampleAccum: 0,
      };
    });

    const lasers = Array.from({ length: NUM_LASERS }, () => ({
      active: false,
      team: 0,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      color: new THREE.Color(),
      life: 0,
    }));

    const explosions = Array.from({ length: NUM_EXPLOSIONS }, () => ({
      active: false,
      kind: 'destroy', // 'destroy' | 'shield'
      pos: new THREE.Vector3(),
      age: 0,
      duration: 0.65,
      tiltX: 0,
      tiltY: 0,
      sparkDirs: Array.from({ length: SPARKS_PER_EXPLOSION }, () =>
        new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize()
      ),
      sparkSpeeds: Array.from({ length: SPARKS_PER_EXPLOSION }, () => 180 + Math.random() * 240),
    }));

    // Scratch objects — zero allocations inside useFrame
    const dummy = new THREE.Object3D();
    const toTarget = new THREE.Vector3();
    const toTargetNorm = new THREE.Vector3();
    const steerForce = new THREE.Vector3();
    const arenaForce = new THREE.Vector3();
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const crossVec = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const midPos = new THREE.Vector3();
    const prevPt = new THREE.Vector3();
    const currPt = new THREE.Vector3();
    const sparkPos = new THREE.Vector3();
    const tmpColor = new THREE.Color();
    const blueBase = new THREE.Color('#38bdf8');
    const redBase = new THREE.Color('#f43f5e');
    const hitWhite = new THREE.Color('#ffffff');
    const blueLaser = new THREE.Color('#4cf5ff');
    const redLaser = new THREE.Color('#ff5522');
    const blueTrail = new THREE.Color('#0ea5e9');
    const redTrail = new THREE.Color('#ff5a1f');
    const coreHot = new THREE.Color('#fffbeb');
    const coreMid = new THREE.Color('#fb923c');
    const coreEmber = new THREE.Color('#dc2626');
    const shieldCyan = new THREE.Color('#7dd3fc');
    const shieldGold = new THREE.Color('#fde047');

    const triggerExplosion = (pos, kind = 'destroy', team = 0) => {
      let slot = explosions.find((ex) => !ex.active);
      if (!slot) {
        slot = explosions.reduce((oldest, curr) => (curr.age > oldest.age ? curr : oldest), explosions[0]);
      }
      slot.active = true;
      slot.kind = kind;
      slot.pos.copy(pos);
      slot.age = 0;
      slot.duration = kind === 'destroy' ? 0.68 : 0.26;
      slot.tiltX = Math.random() * Math.PI;
      slot.tiltY = Math.random() * Math.PI;
      slot.team = team;
    };

    const spawnLaser = (startPos, dir, team) => {
      const bolt = lasers.find((l) => !l.active);
      if (!bolt) return;
      bolt.active = true;
      bolt.team = team;
      bolt.pos.copy(startPos);
      bolt.vel.copy(dir).multiplyScalar(1950);
      bolt.color.copy(team === 0 ? blueLaser : redLaser);
      bolt.life = 0.72;
    };

    return {
      blueGeo,
      redGeo,
      thrusterGeo,
      laserGeo,
      trailGeo,
      coreGeo,
      ringGeo,
      sparkGeo,
      fighters,
      lasers,
      explosions,
      spawnInArena,
      triggerExplosion,
      spawnLaser,
      dummy,
      toTarget,
      toTargetNorm,
      steerForce,
      arenaForce,
      fwd,
      right,
      worldUp,
      crossVec,
      lookTarget,
      midPos,
      prevPt,
      currPt,
      sparkPos,
      tmpColor,
      blueBase,
      redBase,
      hitWhite,
      blueTrail,
      redTrail,
      coreHot,
      coreMid,
      coreEmber,
      shieldCyan,
      shieldGold,
    };
  }, []);

  useEffect(() => () => {
    res.blueGeo.dispose();
    res.redGeo.dispose();
    res.thrusterGeo.dispose();
    res.laserGeo.dispose();
    res.trailGeo.dispose();
    res.coreGeo.dispose();
    res.ringGeo.dispose();
    res.sparkGeo.dispose();
  }, [res]);

  useFrame((state, delta) => {
    if (
      !meshRefBlue.current ||
      !meshRefRed.current ||
      !thrusterBlueRef.current ||
      !thrusterRedRef.current ||
      !laserMeshRef.current ||
      !trailMeshRef.current ||
      !explosionCoreMeshRef.current ||
      !explosionRingMeshRef.current ||
      !sparkMeshRef.current
    ) {
      return;
    }

    const dt = clampDelta(delta);
    const t = state.clock.elapsedTime;
    const {
      fighters,
      lasers,
      explosions,
      spawnInArena,
      triggerExplosion,
      spawnLaser,
      dummy,
      toTarget,
      toTargetNorm,
      steerForce,
      arenaForce,
      fwd,
      right,
      worldUp,
      crossVec,
      lookTarget,
      midPos,
      prevPt,
      currPt,
      sparkPos,
      tmpColor,
      blueBase,
      redBase,
      hitWhite,
      blueTrail,
      redTrail,
      coreHot,
      coreMid,
      coreEmber,
      shieldCyan,
      shieldGold,
    } = res;

    let trailCursor = 0;

    // 1. Update Fighters, Afterburners & Tapered Contrails
    for (let i = 0; i < fighters.length; i += 1) {
      const f = fighters[i];
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt * 5);

      if (f.state === 0) {
        f.retargetTimer -= dt;
        f.fireCooldown -= dt;

        if (f.retargetTimer <= 0 || f.targetIdx < 0 || fighters[f.targetIdx]?.state !== 0) {
          // Pick an enemy fighter
          const baseIdx = f.team === 0 ? NUM_BLUE : 0;
          const teamSize = f.team === 0 ? NUM_RED : NUM_BLUE;
          const pick = baseIdx + Math.floor(Math.random() * teamSize);
          f.targetIdx = fighters[pick]?.state === 0 ? pick : -1;
          f.retargetTimer = 1.4 + Math.random() * 1.8;
        }

        if (f.targetIdx >= 0) {
          f.targetPos.copy(fighters[f.targetIdx].pos);
        } else {
          f.targetPos.set(
            Math.sin(t * 0.4 + i) * 420,
            Math.cos(t * 0.35 + i * 0.7) * 90 - 40,
            Math.sin(t * 0.25 + i * 1.3) * 320
          );
        }

        toTarget.subVectors(f.targetPos, f.pos);
        const dist = toTarget.length();
        if (dist > 1e-4) {
          toTargetNorm.copy(toTarget).divideScalar(dist);
        } else {
          toTargetNorm.set(0, 0, -1);
        }

        // Steering force + arena containment
        steerForce.copy(toTargetNorm).multiplyScalar(430);
        // Gentle orbital weaving so head-on passes curve dramatically
        steerForce.x += Math.sin(t * 1.4 + i * 1.7) * 95;
        steerForce.y += Math.cos(t * 1.2 + i * 2.1) * 55;
        computeArenaReturnForce(f.pos, arenaForce, DEFAULT_ARENA_BOUNDS);
        steerForce.add(arenaForce);

        f.vel.addScaledVector(steerForce, dt);
        const speed = f.vel.length();
        if (speed < 190) {
          if (speed > 1e-3) f.vel.multiplyScalar(190 / speed);
          else f.vel.set(0, 0, -190);
        } else if (speed > 430) {
          f.vel.multiplyScalar(430 / speed);
        }
        f.pos.addScaledVector(f.vel, dt);

        // Compute heading axes
        fwd.copy(f.vel).normalize();
        right.crossVectors(fwd, worldUp);
        if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
        else right.normalize();

        // Paired wingtip lasers when enemy is in forward cone
        if (f.fireCooldown <= 0 && dist > 120 && dist < 760 && fwd.dot(toTargetNorm) > 0.86) {
          f.fireCooldown = 0.55 + Math.random() * 0.75;
          // Left wingtip bolt
          midPos.copy(f.pos).addScaledVector(right, -26).addScaledVector(fwd, 12);
          spawnLaser(midPos, toTargetNorm, f.team);
          // Right wingtip bolt
          midPos.copy(f.pos).addScaledVector(right, 26).addScaledVector(fwd, 12);
          spawnLaser(midPos, toTargetNorm, f.team);
        }

        // Smooth aerodynamic banking roll from lateral turn rate
        crossVec.crossVectors(steerForce, fwd);
        const desiredBank = Math.max(-0.95, Math.min(0.95, crossVec.y * 0.0022));
        f.bankAngle += (desiredBank - f.bankAngle) * Math.min(1, dt * 6);

        // Update ring-buffered trail points (zero allocations)
        f.trailSampleAccum += dt;
        if (f.trailSampleAccum >= 0.032) {
          f.trailSampleAccum = 0;
          f.trailHead = (f.trailHead + 1) % TRAIL_POINTS;
          f.trailPoints[f.trailHead].copy(f.pos);
          if (f.trailCount < TRAIL_POINTS) f.trailCount += 1;
        }

        // Orient fighter nose (-Z) along velocity + bank
        dummy.position.copy(f.pos);
        lookTarget.copy(f.pos).add(f.vel);
        dummy.lookAt(lookTarget);
        dummy.rotateY(Math.PI);
        dummy.rotateZ(f.bankAngle);
        dummy.scale.set(28, 28, 28);
        dummy.updateMatrix();

        if (f.team === 0) {
          meshRefBlue.current.setMatrixAt(f.meshIndex, dummy.matrix);
          tmpColor.copy(blueBase).lerp(hitWhite, f.hitFlash);
          meshRefBlue.current.setColorAt(f.meshIndex, tmpColor);
        } else {
          meshRefRed.current.setMatrixAt(f.meshIndex, dummy.matrix);
          tmpColor.copy(redBase).lerp(hitWhite, f.hitFlash);
          meshRefRed.current.setColorAt(f.meshIndex, tmpColor);
        }

        // Pulsing afterburner cone attached cleanly to tail
        const pulse = 0.85 + 0.35 * Math.sin(t * 28 + i * 2.3);
        dummy.scale.set(28, 28, 28 * pulse);
        dummy.updateMatrix();
        if (f.team === 0) {
          thrusterBlueRef.current.setMatrixAt(f.meshIndex, dummy.matrix);
        } else {
          thrusterRedRef.current.setMatrixAt(f.meshIndex, dummy.matrix);
        }

        // Continuous tapered contrail segments
        const segCount = Math.max(0, f.trailCount - 1);
        for (let s = 0; s < segCount; s += 1) {
          const idxCurr = (f.trailHead - s + TRAIL_POINTS) % TRAIL_POINTS;
          const idxPrev = (f.trailHead - s - 1 + TRAIL_POINTS) % TRAIL_POINTS;
          currPt.copy(s === 0 ? f.pos : f.trailPoints[idxCurr]);
          prevPt.copy(f.trailPoints[idxPrev]);

          const segLen = currPt.distanceTo(prevPt);
          if (segLen < 0.5 || segLen > 240) continue;

          midPos.addVectors(currPt, prevPt).multiplyScalar(0.5);
          dummy.position.copy(midPos);
          dummy.lookAt(currPt);
          const taper = (1 - s / TRAIL_SEGMENTS) * 4.2;
          dummy.scale.set(taper, taper, segLen * 1.05);
          dummy.updateMatrix();

          trailMeshRef.current.setMatrixAt(trailCursor, dummy.matrix);
          const fade = 0.9 - (s / TRAIL_SEGMENTS) * 0.72;
          tmpColor.copy(f.team === 0 ? blueTrail : redTrail).multiplyScalar(fade);
          trailMeshRef.current.setColorAt(trailCursor, tmpColor);
          trailCursor += 1;
        }
      } else {
        // Destroyed — hide ship & afterburner while waiting to respawn
        dummy.position.set(0, 9999, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        if (f.team === 0) {
          meshRefBlue.current.setMatrixAt(f.meshIndex, dummy.matrix);
          thrusterBlueRef.current.setMatrixAt(f.meshIndex, dummy.matrix);
        } else {
          meshRefRed.current.setMatrixAt(f.meshIndex, dummy.matrix);
          thrusterRedRef.current.setMatrixAt(f.meshIndex, dummy.matrix);
        }

        f.respawnTimer -= dt;
        if (f.respawnTimer <= 0) {
          f.state = 0;
          f.health = 100;
          f.hitFlash = 0;
          spawnInArena(f.pos, f.vel);
          f.trailHead = 0;
          f.trailCount = 1;
          for (let k = 0; k < TRAIL_POINTS; k += 1) {
            f.trailPoints[k].copy(f.pos);
          }
        }
      }
    }

    // Hide unused trail segments
    for (let i = trailCursor; i < TOTAL_TRAIL_INSTANCES; i += 1) {
      dummy.position.set(0, 9999, 0);
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      trailMeshRef.current.setMatrixAt(i, dummy.matrix);
    }

    // 2. Update Lasers & Hit Detection
    for (let i = 0; i < lasers.length; i += 1) {
      const laser = lasers[i];
      if (laser.active) {
        laser.pos.addScaledVector(laser.vel, dt);
        laser.life -= dt;

        for (let j = 0; j < fighters.length; j += 1) {
          const f = fighters[j];
          if (f.state === 0 && f.team !== laser.team) {
            if (laser.pos.distanceToSquared(f.pos) < 42 * 42) {
              f.health -= 50;
              f.hitFlash = 1.0;
              laser.active = false;
              if (f.health <= 0) {
                f.state = 1;
                f.respawnTimer = 1.15;
                triggerExplosion(f.pos, 'destroy', f.team);
              } else {
                triggerExplosion(laser.pos, 'shield', f.team);
              }
              break;
            }
          }
        }

        if (laser.life <= 0) laser.active = false;

        dummy.position.copy(laser.pos);
        lookTarget.copy(laser.pos).add(laser.vel);
        dummy.lookAt(lookTarget);
        dummy.scale.set(1, 1, 1);
      } else {
        dummy.position.set(0, 9999, 0);
        dummy.scale.set(0, 0, 0);
      }
      dummy.updateMatrix();
      laserMeshRef.current.setMatrixAt(i, dummy.matrix);
      laserMeshRef.current.setColorAt(i, laser.color);
    }

    // 3. Update Multi-Stage Explosions, Shockwave Rings & Sparks
    let sparkCursor = 0;
    for (let i = 0; i < NUM_EXPLOSIONS; i += 1) {
      const ex = explosions[i];
      if (ex.active) {
        ex.age += dt;
        const p = ex.age / ex.duration;
        if (p >= 1) {
          ex.active = false;
        } else {
          const isDestroy = ex.kind === 'destroy';
          // Core sphere
          const coreScale = isDestroy
            ? 14 + Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.5) * 44
            : 8 + p * 22;
          dummy.position.copy(ex.pos);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(coreScale * (1 - p * 0.55));
          dummy.updateMatrix();
          explosionCoreMeshRef.current.setMatrixAt(i, dummy.matrix);

          if (isDestroy) {
            if (p < 0.35) tmpColor.copy(coreHot).lerp(coreMid, p / 0.35);
            else tmpColor.copy(coreMid).lerp(coreEmber, (p - 0.35) / 0.65);
            tmpColor.multiplyScalar(Math.max(0, 1 - p * 0.9));
          } else {
            tmpColor.copy(ex.team === 0 ? shieldCyan : shieldGold).multiplyScalar(1 - p);
          }
          explosionCoreMeshRef.current.setColorAt(i, tmpColor);

          // Shockwave ring
          const ringScale = isDestroy ? 12 + p * 98 : 10 + p * 36;
          dummy.position.copy(ex.pos);
          dummy.rotation.set(ex.tiltX, ex.tiltY, p * 1.2);
          dummy.scale.setScalar(ringScale);
          dummy.updateMatrix();
          explosionRingMeshRef.current.setMatrixAt(i, dummy.matrix);
          tmpColor
            .copy(isDestroy ? coreMid : (ex.team === 0 ? shieldCyan : shieldGold))
            .multiplyScalar(Math.max(0, (1 - p) * 1.15));
          explosionRingMeshRef.current.setColorAt(i, tmpColor);

          // Streaking spark shards
          const sparkFade = Math.max(0, 1 - p);
          for (let s = 0; s < SPARKS_PER_EXPLOSION; s += 1) {
            const dist = ex.sparkSpeeds[s] * ex.age * (isDestroy ? 1.0 : 0.45);
            sparkPos.copy(ex.pos).addScaledVector(ex.sparkDirs[s], dist);
            dummy.position.copy(sparkPos);
            lookTarget.copy(sparkPos).add(ex.sparkDirs[s]);
            dummy.lookAt(lookTarget);
            const sScale = (isDestroy ? 1.6 : 0.9) * sparkFade;
            dummy.scale.set(sScale, sScale, sScale * (isDestroy ? 2.4 : 1.1));
            dummy.updateMatrix();
            sparkMeshRef.current.setMatrixAt(sparkCursor, dummy.matrix);
            tmpColor
              .copy(isDestroy ? coreHot : (ex.team === 0 ? shieldCyan : shieldGold))
              .multiplyScalar(sparkFade * 1.2);
            sparkMeshRef.current.setColorAt(sparkCursor, tmpColor);
            sparkCursor += 1;
          }
          continue;
        }
      }

      // Hide inactive explosion slot
      dummy.position.set(0, 9999, 0);
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      explosionCoreMeshRef.current.setMatrixAt(i, dummy.matrix);
      explosionRingMeshRef.current.setMatrixAt(i, dummy.matrix);
      for (let s = 0; s < SPARKS_PER_EXPLOSION; s += 1) {
        sparkMeshRef.current.setMatrixAt(sparkCursor, dummy.matrix);
        sparkCursor += 1;
      }
    }

    meshRefBlue.current.instanceMatrix.needsUpdate = true;
    if (meshRefBlue.current.instanceColor) meshRefBlue.current.instanceColor.needsUpdate = true;

    meshRefRed.current.instanceMatrix.needsUpdate = true;
    if (meshRefRed.current.instanceColor) meshRefRed.current.instanceColor.needsUpdate = true;

    thrusterBlueRef.current.instanceMatrix.needsUpdate = true;
    thrusterRedRef.current.instanceMatrix.needsUpdate = true;

    trailMeshRef.current.instanceMatrix.needsUpdate = true;
    if (trailMeshRef.current.instanceColor) trailMeshRef.current.instanceColor.needsUpdate = true;

    laserMeshRef.current.instanceMatrix.needsUpdate = true;
    if (laserMeshRef.current.instanceColor) laserMeshRef.current.instanceColor.needsUpdate = true;

    explosionCoreMeshRef.current.instanceMatrix.needsUpdate = true;
    if (explosionCoreMeshRef.current.instanceColor) explosionCoreMeshRef.current.instanceColor.needsUpdate = true;

    explosionRingMeshRef.current.instanceMatrix.needsUpdate = true;
    if (explosionRingMeshRef.current.instanceColor) explosionRingMeshRef.current.instanceColor.needsUpdate = true;

    sparkMeshRef.current.instanceMatrix.needsUpdate = true;
    if (sparkMeshRef.current.instanceColor) sparkMeshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <group position={position}>
      {/* Sculpted Starfighter Squadrons */}
      <instancedMesh ref={meshRefBlue} args={[res.blueGeo, null, NUM_BLUE]} frustumCulled={false}>
        <meshStandardMaterial
          metalness={0.62}
          roughness={0.26}
          emissive="#075985"
          emissiveIntensity={0.45}
        />
      </instancedMesh>

      <instancedMesh ref={meshRefRed} args={[res.redGeo, null, NUM_RED]} frustumCulled={false}>
        <meshStandardMaterial
          metalness={0.62}
          roughness={0.26}
          emissive="#7f1d1d"
          emissiveIntensity={0.45}
        />
      </instancedMesh>

      {/* Afterburner Thruster Glows */}
      <instancedMesh ref={thrusterBlueRef} args={[res.thrusterGeo, null, NUM_BLUE]} frustumCulled={false}>
        <meshBasicMaterial color="#38f2ff" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>

      <instancedMesh ref={thrusterRedRef} args={[res.thrusterGeo, null, NUM_RED]} frustumCulled={false}>
        <meshBasicMaterial color="#ff6b2b" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>

      {/* Paired Wingtip Laser Bolts */}
      <instancedMesh ref={laserMeshRef} args={[res.laserGeo, null, NUM_LASERS]} frustumCulled={false}>
        <meshBasicMaterial transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>

      {/* Continuous Tapered Ion Contrails */}
      <instancedMesh ref={trailMeshRef} args={[res.trailGeo, null, TOTAL_TRAIL_INSTANCES]} frustumCulled={false}>
        <meshBasicMaterial transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>

      {/* Multi-Stage Explosions & Shield Hit Flashes */}
      <instancedMesh ref={explosionCoreMeshRef} args={[res.coreGeo, null, NUM_EXPLOSIONS]} frustumCulled={false}>
        <meshBasicMaterial transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>

      <instancedMesh ref={explosionRingMeshRef} args={[res.ringGeo, null, NUM_EXPLOSIONS]} frustumCulled={false}>
        <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>

      <instancedMesh ref={sparkMeshRef} args={[res.sparkGeo, null, TOTAL_SPARKS]} frustumCulled={false}>
        <meshBasicMaterial transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
    </group>
  );
};

// --- Main World ---
const Interstellar = ({ position, rotation, visible }) => {
  const logoTex = useLoader(THREE.TextureLoader, '/interstellar_logo_final.png');
  logoTex.colorSpace = THREE.SRGBColorSpace;

  const scroll = useScroll();
  const lockRef = useRef({ triggered: false });

  useFrame(() => {
    if (!visible) return;
    if (scroll && scroll.offset >= 0.20 && scroll.offset <= 0.22 && !lockRef.current.triggered && !window.interstellarLocked) {
      window.interstellarLocked = true;
      lockRef.current.triggered = true;
      setTimeout(() => {
        window.interstellarLocked = false;
      }, 1500);
    }
  });

  if (!visible) return null;

  return (
    <group visible={visible} position={position} rotation={rotation}>
      {/* Dramatic Space Lighting */}
      <ambientLight intensity={0.28} />
      <hemisphereLight args={['#7dd3fc', '#1e1b4b', 0.55]} />
      <directionalLight position={[1000, 500, -1000]} intensity={2.2} color="#ffffff" />
      <pointLight position={[-1000, -500, -500]} intensity={1.6} color="#0066ff" />
      <pointLight position={[1000, 500, 1000]} intensity={1.2} color="#ff4422" />

      {/* Deep Space Background Void & Starfield Parallax */}
      <mesh rotation={[0, -Math.PI / 2, 0]}>
        <sphereGeometry args={[4000, 32, 32]} />
        <meshBasicMaterial color="#020510" side={THREE.BackSide} />
      </mesh>
      <StarfieldBackdrop />

      {/* Center everything near Z=0 so the camera at Z=800 sees it clearly */}
      <SpaceStation position={[0, -200, -800]} />
      <CapitalShip position={[0, -120, -160]} />
      <FighterSwarm position={[0, -40, 0]} />

      {/* Title & Logo Hologram - elevated high above starfleet */}
      <group position={[0, 260, 200]}>
        <mesh position={[0, 85, 0]}>
          <planeGeometry args={[180, 180]} />
          <meshBasicMaterial map={logoTex} transparent depthWrite={false} />
        </mesh>
        <Text font="/fonts/Roboto.woff" fallbackFonts={[]} position={[0, -35, 0]} fontSize={56} color="#ff8800" anchorX="center" anchorY="middle" outlineWidth={2.2} outlineColor="#550000">
          INTERSTELLAR
        </Text>
        <Text font="/fonts/Roboto.woff" fallbackFonts={[]} position={[0, -105, 0]} fontSize={44} color="#00d2ff" anchorX="center" anchorY="middle" outlineWidth={1.8} outlineColor="#020617">
          Build your space empire
        </Text>
      </group>

      {/* Hologram Guide */}
      <HologramGuide appId="interstellar" position={[-150, 100, 200]} />
    </group>
  );
};

export default Interstellar;
