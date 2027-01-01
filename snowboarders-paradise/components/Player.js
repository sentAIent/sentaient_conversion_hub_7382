import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations, useKeyboardControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight, getTerrainNormal } from './Terrain';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { soundEngine } from './SoundEngine';
import { getNearestRail } from './Rails';
import { getBoardConfig, getActiveBoardId, SnowboardModel } from './BoardQuiver';
import { recordSkierKO } from './GameModeManager';
import { createPowderSpriteTexture } from '../services/alpineVisuals';
import {
  getAnarchyRuntime,
  setAnarchyRuntime,
  computePlayerAttack,
  resolveMeleeHit,
  registerPlayerHitSuccess,
  tickAnarchyTimers,
} from '../services/anarchyCombatEngine';

export function Player() {
  const bodyRef = useRef();
  const modelRef = useRef();
  const boardGroupRef = useRef();
  const boardRef = useRef();
  const flipGroupRef = useRef();
  const particlesRef = useRef();
  const weaponRef = useRef();
  const handBoardRef = useRef();
  const skiPoleRef = useRef();
  const droppedBoardRef = useRef();
  const anarchyClickQueue = useRef(null);
  const powderSpriteTex = useMemo(() => createPowderSpriteTexture(128), []);
  
  // Safe load the local Soldier model as the player avatar
  const { scene, animations } = useGLTF("/models/Soldier.glb");
  const { actions } = useAnimations(animations, modelRef);

  
  const [, getKeys] = useKeyboardControls();
  
  // Reusable vectors to prevent GC pressure
  const idealCamPos = useMemo(() => new THREE.Vector3(), []);
  const lookAtPos = useMemo(() => new THREE.Vector3(), []);
  const velocity = useMemo(() => new THREE.Vector3(0, 0, -20), []);
  
  // Start player safely at the mountain peak terrain height
  const initialSpawnY = getTerrainHeight(0, 900) + 0.5;
  const currentPos = useMemo(() => new THREE.Vector3(0, initialSpawnY, 900), [initialSpawnY]);
  
  const [comboDisplay, setComboDisplay] = useState(null);
  const comboTimeout = useRef(null);

  const activeBoardId = (typeof window !== 'undefined' && window.activeBoardId) ? window.activeBoardId : getActiveBoardId();

  // State flags
  const stateRef = useRef({
    isAirborne: false,
    verticalVelocity: 0,
    rotationY: Math.PI, // Facing -Z
    flipX: 0,
    trickMultiplier: 1,
    sprayIntensity: 0,
    camY: initialSpawnY,
    cameraInitialized: false,
  });

  // Bulletproof volumetric powder plume geometry + per-particle velocity
  const particleCount = 140;
  const { particlesGeo, particleVels } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const vels = [];
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 0.8;
      pos[i * 3 + 1] = Math.random() * 0.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
      vels.push({
        vx: (Math.random() - 0.5) * 4.5,
        vy: 1.8 + Math.random() * 4.2,
        vz: (Math.random() - 0.5) * 4.5,
        life: Math.random(),
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { particlesGeo: geo, particleVels: vels };
  }, []);

  // Expose click/HUD combat action triggers for GTA unstrapped fighting
  useEffect(() => {
    const onPointerDown = (e) => {
      if (typeof window === 'undefined') return;
      const a = getAnarchyRuntime();
      if (!a.isUnstrapped || a.status === 'WASTED') return;
      // Ignore clicks on UI buttons/overlays (only canvas clicks)
      if (e.target && e.target.tagName !== 'CANVAS') return;
      anarchyClickQueue.current = e.button === 2 ? 'HEAVY' : 'LIGHT';
    };
    const onContextMenu = (e) => {
      const a = getAnarchyRuntime();
      if (a.isUnstrapped && e.target && e.target.tagName === 'CANVAS') {
        e.preventDefault();
      }
    };
    if (typeof window !== 'undefined') {
      window.triggerAnarchyAttack = (kind = 'LIGHT') => {
        anarchyClickQueue.current = kind;
      };
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('contextmenu', onContextMenu);
      return () => {
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('contextmenu', onContextMenu);
        delete window.triggerAnarchyAttack;
      };
    }
  }, []);

  useEffect(() => {
    if (actions && actions['Idle']) {
      actions['Idle'].reset().play();
      stateRef.current.currentAnimation = 'Idle';
    } else if (actions && actions['TPose']) {
      actions['TPose'].reset().play();
      stateRef.current.currentAnimation = 'TPose';
    }
  }, [actions]);

  // Sync outerwear jacket tint from Pro Closet
  useEffect(() => {
    const applyOuterwear = () => {
      if (typeof window !== 'undefined' && window.playerOuterwearColor && scene) {
        scene.traverse((child) => {
          if (child.isMesh && child.material && child.material.color) {
            child.material = child.material.clone();
            child.material.color.set(window.playerOuterwearColor);
          }
        });
      }
    };
    applyOuterwear();
    window.addEventListener('outerwearChanged', applyOuterwear);
    return () => window.removeEventListener('outerwearChanged', applyOuterwear);
  }, [scene]);

  useFrame((state, delta) => {
    if (!bodyRef.current || !modelRef.current) return;
    
    // Cap delta to prevent massive physics explosions on tab switch
    const dt = Math.min(delta, 0.1);

    // If player is driving / mounted on a snowmobile, follow snowmobile and hide foot board
    if (typeof window !== 'undefined' && window.playerRidingSnowmobile && window.mountedSnowmobilePos) {
      if (boardGroupRef.current) boardGroupRef.current.visible = false;
      currentPos.set(window.mountedSnowmobilePos.x, window.mountedSnowmobilePos.y + 0.6, window.mountedSnowmobilePos.z);
      stateRef.current.rotationY = window.mountedSnowmobileRot || 0;
      modelRef.current.rotation.y = stateRef.current.rotationY;
      bodyRef.current.setNextKinematicTranslation(currentPos);
      
      const dist = 7.5;
      const height = 3.2;
      idealCamPos.set(
        currentPos.x - Math.sin(stateRef.current.rotationY) * dist,
        currentPos.y + height,
        currentPos.z - Math.cos(stateRef.current.rotationY) * dist
      );
      lookAtPos.set(currentPos.x, currentPos.y + 1.2, currentPos.z);
      state.camera.position.lerp(idealCamPos, dt * 6);
      state.camera.lookAt(lookAtPos);
      return;
    } else {
      if (boardGroupRef.current) boardGroupRef.current.visible = true;
    }

    // If player is riding inside a resort gondola cabin
    if (typeof window !== 'undefined' && window.playerRidingGondola && window.mountedGondolaPos) {
      currentPos.set(window.mountedGondolaPos.x, window.mountedGondolaPos.y, window.mountedGondolaPos.z);
      stateRef.current.rotationY = Math.PI;
      modelRef.current.rotation.y = stateRef.current.rotationY;
      bodyRef.current.setNextKinematicTranslation(currentPos);
      if (boardGroupRef.current) boardGroupRef.current.visible = true;

      // Panoramic tourist camera tracking
      idealCamPos.set(currentPos.x - 3.5, currentPos.y + 2.0, currentPos.z + 5.5);
      lookAtPos.set(currentPos.x, currentPos.y + 0.5, currentPos.z - 20);
      state.camera.position.lerp(idealCamPos, dt * 4);
      state.camera.lookAt(lookAtPos);
      return;
    }

    // If player is driving a PistenBully 600 Heavy Snowcat Groomer
    if (typeof window !== 'undefined' && window.playerRidingSnowcat && window.mountedSnowcatPos) {
      if (boardGroupRef.current) boardGroupRef.current.visible = false;
      currentPos.set(window.mountedSnowcatPos.x, window.mountedSnowcatPos.y + 1.2, window.mountedSnowcatPos.z);
      stateRef.current.rotationY = window.mountedSnowcatRot || 0;
      modelRef.current.rotation.y = stateRef.current.rotationY;
      bodyRef.current.setNextKinematicTranslation(currentPos);

      const dist = 9.5;
      const height = 4.5;
      idealCamPos.set(
        currentPos.x - Math.sin(stateRef.current.rotationY) * dist,
        currentPos.y + height,
        currentPos.z - Math.cos(stateRef.current.rotationY) * dist
      );
      lookAtPos.set(currentPos.x, currentPos.y + 1.5, currentPos.z);
      state.camera.position.lerp(idealCamPos, dt * 5);
      state.camera.lookAt(lookAtPos);
      return;
    }

    // If player is piloting Eurocopter B3 Helicopter
    if (typeof window !== 'undefined' && window.playerPilotingHeli && window.mountedHeliPos) {
      if (boardGroupRef.current) boardGroupRef.current.visible = false;
      currentPos.set(window.mountedHeliPos.x, window.mountedHeliPos.y, window.mountedHeliPos.z);
      stateRef.current.rotationY = window.playerCurrentRotY || 0;
      modelRef.current.rotation.y = stateRef.current.rotationY;
      bodyRef.current.setNextKinematicTranslation(currentPos);

      // Trailing cockpit chase camera
      const dist = 14.0;
      const height = 4.0;
      idealCamPos.set(
        currentPos.x - Math.sin(stateRef.current.rotationY) * dist,
        currentPos.y + height,
        currentPos.z - Math.cos(stateRef.current.rotationY) * dist
      );
      lookAtPos.set(currentPos.x, currentPos.y + 0.5, currentPos.z + 5);
      state.camera.position.lerp(idealCamPos, dt * 6);
      state.camera.lookAt(lookAtPos);
      return;
    }

    const rawKeys = getKeys();
    const gp = (typeof window !== 'undefined' && window.gamepadState) ? window.gamepadState : {};
    const left = Boolean(rawKeys.left || gp.left);
    const right = Boolean(rawKeys.right || gp.right);
    const forward = Boolean(rawKeys.forward || gp.forward);
    const backward = Boolean(rawKeys.backward || gp.backward);
    const jump = Boolean(rawKeys.jump || gp.jump);
    const grab = Boolean(rawKeys.grab || gp.grab);
    const melee = Boolean(rawKeys.melee || gp.melee);
    const throwProjectile = Boolean(rawKeys.throwProjectile || gp.throwProjectile);
    const nitro = Boolean(rawKeys.nitro || gp.nitro);
    const dodge = Boolean(rawKeys.dodge || gp.dodge);
    const { uber1, uber2, uber3 } = rawKeys;
    const st = stateRef.current;
    const activeBoardId = (typeof window !== 'undefined' && window.activeBoardId) ? window.activeBoardId : getActiveBoardId();
    const boardCfg = getBoardConfig(activeBoardId);

    // ─── GTA-Style Unstrap & Mountain Anarchy On-Foot Free-For-All Mode ───
    let anarchy = getAnarchyRuntime();
    const prevStatus = anarchy.status;
    anarchy = tickAnarchyTimers(anarchy, dt);
    if (anarchy.status !== prevStatus || (anarchy.isUnstrapped && Math.floor(state.clock.elapsedTime * 10) !== st.lastAnarchyNotify)) {
      st.lastAnarchyNotify = Math.floor(state.clock.elapsedTime * 10);
      setAnarchyRuntime(anarchy, true);
    } else if (anarchy !== getAnarchyRuntime()) {
      setAnarchyRuntime(anarchy, false);
    }

    if (anarchy.isUnstrapped) {
      // Sync dropped snowboard upright in snow when not wielding it as a weapon
      const showDropped = anarchy.weaponMode !== 'SNOWBOARD' && anarchy.droppedBoardPos;
      if (droppedBoardRef.current) {
        droppedBoardRef.current.visible = Boolean(showDropped);
        if (showDropped) {
          const db = anarchy.droppedBoardPos;
          const dbGround = getTerrainHeight(db.x, db.z);
          droppedBoardRef.current.position.set(db.x - currentPos.x, dbGround - currentPos.y + 0.65, db.z - currentPos.z);
          droppedBoardRef.current.rotation.set(Math.PI / 2 - 0.18, db.rotY || 0, 0.12);
        }
      }
      if (boardGroupRef.current) boardGroupRef.current.visible = false;
      if (handBoardRef.current) handBoardRef.current.visible = anarchy.weaponMode === 'SNOWBOARD';
      if (skiPoleRef.current) skiPoleRef.current.visible = anarchy.weaponMode === 'SKI_POLE';
      if (weaponRef.current) weaponRef.current.visible = false;

      if (anarchy.status === 'WASTED') {
        // Dramatic slow-mo collapse pose during WASTED timer
        modelRef.current.rotation.x = THREE.MathUtils.lerp(modelRef.current.rotation.x, -Math.PI * 0.45, dt * 5);
        bodyRef.current.setNextKinematicTranslation(currentPos);
        const orbitAngle = state.clock.elapsedTime * 0.8;
        idealCamPos.set(
          currentPos.x + Math.sin(orbitAngle) * 6.5,
          currentPos.y + 4.5,
          currentPos.z + Math.cos(orbitAngle) * 6.5
        );
        lookAtPos.set(currentPos.x, currentPos.y + 0.4, currentPos.z);
        state.camera.position.lerp(idealCamPos, dt * 4);
        state.camera.lookAt(lookAtPos);
        if (typeof window !== 'undefined') {
          window.playerWorldPos = {
            ...(window.playerWorldPos || {}),
            x: currentPos.x,
            y: currentPos.y,
            z: currentPos.z,
            rotationY: st.rotationY,
            speed: 0,
            isUnstrapped: true,
            weaponMode: anarchy.weaponMode,
            hp: 0,
            wantedStars: anarchy.wantedStars,
          };
        }
        return;
      }

      modelRef.current.rotation.x = THREE.MathUtils.lerp(modelRef.current.rotation.x, 0, dt * 10);

      // Update block/dodge stance
      if (anarchy.isBlocking !== dodge) {
        anarchy = { ...anarchy, isBlocking: dodge };
        setAnarchyRuntime(anarchy, true);
      }

      // 360° On-Foot Slope Movement (can run uphill, strafe, sprint into crowds!)
      const turnInput = (left ? 1 : 0) - (right ? 1 : 0);
      st.rotationY += turnInput * 3.4 * dt;

      const fwdX = Math.sin(st.rotationY);
      const fwdZ = Math.cos(st.rotationY);
      const moveInput = (forward ? 1 : 0) - (backward ? 1 : 0);
      const runSpeed = jump ? 20.5 : (dodge ? 9.0 : 14.0);
      const moveSpeed = moveInput * runSpeed;

      currentPos.x += fwdX * moveSpeed * dt;
      currentPos.z += fwdZ * moveSpeed * dt;
      const footGround = getTerrainHeight(currentPos.x, currentPos.z);
      currentPos.y = THREE.MathUtils.lerp(currentPos.y, footGround + 0.5, Math.min(1, dt * 16));
      if (st.velocity) st.velocity.set(fwdX * moveSpeed, 0, fwdZ * moveSpeed);

      // Animation toggle (Run vs Idle)
      const targetFootAnim = Math.abs(moveInput) > 0.05 ? 'Run' : 'Idle';
      if (st.currentAnimation !== targetFootAnim) {
        if (actions && actions[targetFootAnim] && actions[st.currentAnimation]) {
          actions[st.currentAnimation].fadeOut(0.15);
          actions[targetFootAnim].reset().fadeIn(0.15).play();
        } else if (actions && actions[targetFootAnim]) {
          actions[targetFootAnim].reset().fadeIn(0.15).play();
        }
        st.currentAnimation = targetFootAnim;
      }

      // Combat Attack Input (Light: M / Left-Click | Heavy: Shift / Right-Click)
      let requestedAttack = anarchyClickQueue.current;
      anarchyClickQueue.current = null;
      if (!requestedAttack && melee) requestedAttack = 'LIGHT';
      if (!requestedAttack && grab) requestedAttack = 'HEAVY';

      if (requestedAttack) {
        const res = computePlayerAttack(anarchy, requestedAttack);
        if (res.performed && res.attackSpec) {
          anarchy = res.nextState;
          setAnarchyRuntime(anarchy, true);
          st.brawlSwingTimer = res.attackSpec.cooldown;
          st.brawlSwingTotal = res.attackSpec.cooldown;
          st.brawlSwingKind = res.attackSpec.kind;
          st.brawlSwingWeapon = res.attackSpec.weapon;
          // Forward lunge step on punch/smash for crisp GTA impact feel
          currentPos.x += fwdX * (res.attackSpec.kind === 'HEAVY' ? 1.05 : 0.45);
          currentPos.z += fwdZ * (res.attackSpec.kind === 'HEAVY' ? 1.05 : 0.45);
          soundEngine.playPunch?.(anarchy.comboStep || 0);

          // Resolve hits against all active NPCs
          if (typeof window !== 'undefined' && Array.isArray(window.npcList)) {
            let landedAny = false;
            window.npcList.forEach((npc) => {
              const hit = resolveMeleeHit(
                { x: currentPos.x, y: currentPos.y, z: currentPos.z, rotY: st.rotationY, rage: anarchy.rage },
                npc,
                res.attackSpec
              );
              if (hit.hit) {
                landedAny = true;
                npc.hp = hit.remainingHp;
                npc.staggerTimer = 0.45;
                npc.isBrawling = true;
                if (hit.ko) {
                  npc.knockedOut = true;
                  npc.knockoutVelocity.set(hit.knockback.x, hit.knockback.y, hit.knockback.z);
                  npc.knockoutRotation.set(Math.random() * 12, Math.random() * 12, Math.random() * 12);
                  soundEngine.playSmackdownHit?.();
                  recordSkierKO(res.attackSpec.score + 200);
                } else {
                  npc.x += hit.knockback.x * 0.08;
                  npc.z += hit.knockback.z * 0.08;
                  soundEngine.playSmackdownHit?.();
                }

                // Trigger 3D powder/impact burst at contact point
                if (typeof window !== 'undefined' && window.spawnBrawlImpact) {
                  window.spawnBrawlImpact(npc.x, getTerrainHeight(npc.x, npc.z) + 1.1, npc.z, hit.ko ? '#f59e0b' : '#38bdf8');
                }

                const targetName = npc.faction === 'PATROL' ? 'SKI PATROL' : (npc.isSkier ? 'SKIER' : 'RIDER');
                anarchy = registerPlayerHitSuccess(anarchy, res.attackSpec, hit.ko, targetName);
                setAnarchyRuntime(anarchy, true);
              }
            });

            if (landedAny) {
              st.cameraShake = res.attackSpec.kind === 'HEAVY' ? 0.55 : 0.25;
              setComboDisplay(`${res.attackSpec.label}! x${anarchy.comboHits}`);
              if (comboTimeout.current) clearTimeout(comboTimeout.current);
              comboTimeout.current = setTimeout(() => setComboDisplay(null), 1500);
              if (res.attackSpec.hitStopMs > 0 && typeof window !== 'undefined') {
                window.timeScale = 0.25;
                setTimeout(() => { window.timeScale = 1.0; }, res.attackSpec.hitStopMs);
              }
            }
          }
        }
      }

      // Animate held weapons (Snowboard smash arc / Ski pole thrust / Fists lunge)
      if (st.brawlSwingTimer > 0) {
        st.brawlSwingTimer = Math.max(0, st.brawlSwingTimer - dt);
        const p = 1 - st.brawlSwingTimer / Math.max(0.05, st.brawlSwingTotal || 0.3);
        const arc = Math.sin(p * Math.PI);
        if (handBoardRef.current && anarchy.weaponMode === 'SNOWBOARD') {
          handBoardRef.current.rotation.y = -0.8 + arc * (st.brawlSwingKind === 'HEAVY' ? 2.6 : 1.7);
          handBoardRef.current.rotation.z = st.brawlSwingKind === 'HEAVY' ? 0.25 + arc * 0.65 : 0.1;
        }
        if (skiPoleRef.current && anarchy.weaponMode === 'SKI_POLE') {
          skiPoleRef.current.position.z = 0.35 + arc * 0.95;
          skiPoleRef.current.rotation.x = Math.PI * 0.48 - arc * 0.35;
        }
        modelRef.current.rotation.y = st.rotationY + arc * (st.brawlSwingKind === 'HEAVY' ? 0.55 : 0.28);
      } else {
        if (handBoardRef.current) {
          handBoardRef.current.rotation.set(0.15, -0.4, 0.2);
        }
        if (skiPoleRef.current) {
          skiPoleRef.current.position.set(0.45, 0.95, 0.35);
          skiPoleRef.current.rotation.set(Math.PI * 0.42, 0, 0);
        }
        modelRef.current.rotation.y = st.rotationY;
      }

      // Allow snowball throw even while brawling
      if (throwProjectile && !st.isThrowing) {
        st.isThrowing = true;
        if (!window.projectiles) window.projectiles = [];
        window.projectiles.push({
          id: Math.random().toString(),
          x: currentPos.x,
          y: currentPos.y + 1.8,
          z: currentPos.z,
          vx: fwdX * 70,
          vy: 10,
          vz: fwdZ * 70,
          dead: false,
        });
        setTimeout(() => { st.isThrowing = false; }, 280);
      }

      bodyRef.current.setNextKinematicTranslation(currentPos);

      // GTA Over-the-Shoulder Brawl Camera
      const rightX = Math.cos(st.rotationY);
      const rightZ = -Math.sin(st.rotationY);
      st.camY = THREE.MathUtils.lerp(st.camY, currentPos.y, dt * 8);
      state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, 52, dt * 5);
      state.camera.updateProjectionMatrix();

      idealCamPos.set(
        currentPos.x - fwdX * 4.8 + rightX * 1.15,
        st.camY + 2.4,
        currentPos.z - fwdZ * 4.8 + rightZ * 1.15
      );
      lookAtPos.set(
        currentPos.x + fwdX * 3.2 + rightX * 0.2,
        st.camY + 1.1,
        currentPos.z + fwdZ * 3.2 + rightZ * 0.2
      );
      state.camera.position.lerp(idealCamPos, dt * 10);
      state.camera.lookAt(lookAtPos);
      if (st.cameraShake && st.cameraShake > 0) {
        st.cameraShake = Math.max(0, st.cameraShake - dt * 2.5);
        state.camera.position.x += (Math.random() - 0.5) * st.cameraShake * 0.7;
        state.camera.position.y += (Math.random() - 0.5) * st.cameraShake * 0.7;
      }

      if (typeof window !== 'undefined') {
        window.playerCurrentSpeed = Math.abs(moveSpeed) * 3.6;
        window.playerIsAirborne = false;
        window.playerWorldPos = {
          x: currentPos.x,
          y: currentPos.y,
          z: currentPos.z,
          rotationY: st.rotationY,
          speed: Math.abs(moveSpeed),
          isAirborne: false,
          isGrinding: false,
          isUnstrapped: true,
          weaponMode: anarchy.weaponMode,
          hp: anarchy.hp,
          wantedStars: anarchy.wantedStars,
          trickMultiplier: 1,
          score: window.totalScore || 0,
          skiersKO: window.skiersKO || 0,
          skiersBuried: window.skiersBuried || 0,
          gearLooted: window.gearLooted || 0,
        };
      }
      return;
    }

    // Strapped in: hide hand weapons & dropped board
    if (handBoardRef.current) handBoardRef.current.visible = false;
    if (skiPoleRef.current) skiPoleRef.current.visible = false;
    if (droppedBoardRef.current) droppedBoardRef.current.visible = false;
    if (boardGroupRef.current) boardGroupRef.current.visible = true;
    modelRef.current.rotation.x = 0;
    
    // Smooth procedural board flex decay
    st.boardFlex = THREE.MathUtils.lerp(st.boardFlex || 0, 0, dt * 6);
    
    // --- Physics State ---
    if (st.velocity === undefined) {
        st.velocity = new THREE.Vector3(0, 0, -20);
        st.popCharge = 0;
        st.wasJumping = false;
        st.isTucking = false;
    }

    const terrainY = getTerrainHeight(currentPos.x, currentPos.z);
    const normal = getTerrainNormal(currentPos.x, currentPos.z);
    
    // --- Pop Mechanics (Shredders style) ---
    // Hold jump to charge, release to pop
    if (jump && !st.isAirborne) {
        st.popCharge = Math.min(st.popCharge + dt * 2, 1.0); // max 1 second charge
    } else if (!jump && st.wasJumping && !st.isAirborne) {
        // Released jump! POP!
        st.isAirborne = true;
        soundEngine.playPop();
        st.boardFlex = -0.55; // Reverse flex on pop
        // Pop strength depends on charge (min 10, max 25)
        const popForce = 10 + (st.popCharge * 15);
        st.verticalVelocity = Math.max(st.verticalVelocity, 0) + popForce;
        currentPos.y = terrainY + 0.6; // Slightly above the new grounded offset
        st.popCharge = 0;
    }
    st.wasJumping = jump;
    st.isTucking = forward; // 'W' to tuck

    // --- Airborne vs Grounded Physics ---
    if (st.isAirborne) {
        if (typeof window !== 'undefined' && window.isSpeedwingActive) {
            st.verticalVelocity = THREE.MathUtils.lerp(st.verticalVelocity, -2.2, dt * 3.5);
            const speedwingSpeed = 42.0;
            const forwardX = Math.sin(st.rotationY) * speedwingSpeed;
            const forwardZ = Math.cos(st.rotationY) * speedwingSpeed;
            st.velocity.set(forwardX, 0, forwardZ);
        } else if (typeof window !== 'undefined' && window.isWingsuitActive) {
            st.verticalVelocity = THREE.MathUtils.lerp(st.verticalVelocity, -3.5, dt * 4.0);
            const glideSpeed = 36.0;
            const forwardX = Math.sin(st.rotationY) * glideSpeed;
            const forwardZ = Math.cos(st.rotationY) * glideSpeed;
            st.velocity.set(forwardX, 0, forwardZ);
        } else {
            st.verticalVelocity -= 40 * dt; // Gravity
        }
        currentPos.y += st.verticalVelocity * dt;

        if (currentPos.y <= terrainY + 0.5) {
            // Landed
            st.isAirborne = false;
            currentPos.y = terrainY + 0.5;

            // Landing Alignment Detection (The Stomp Mechanic)
            const downhillX = -normal.x;
            const downhillZ = -normal.z;
            const downhillLen = Math.hypot(downhillX, downhillZ);
            let headingError = 0;
            if (downhillLen > 0.05) {
                const normDx = downhillX / downhillLen;
                const normDz = downhillZ / downhillLen;
                const boardDx = Math.sin(st.rotationY);
                const boardDz = Math.cos(st.rotationY);
                const dot = Math.max(-1, Math.min(1, boardDx * normDx + boardDz * normDz));
                const angleDeg = Math.acos(dot) * (180 / Math.PI);
                headingError = Math.min(angleDeg, Math.abs(180 - angleDeg)); // Regular or Switch
            }

            let normalizedFlip = st.flipX % (Math.PI * 2);
            if (normalizedFlip > Math.PI) normalizedFlip -= Math.PI * 2;
            if (normalizedFlip < -Math.PI) normalizedFlip += Math.PI * 2;
            const flipError = Math.abs(normalizedFlip) * (180 / Math.PI);

            const landingImpact = Math.min(2.0, Math.abs(st.verticalVelocity) / 25);
            st.boardFlex = 0.65 * landingImpact; // Visual board bends up under impact
            const hadAirTrick = (st.airPoints || 0) > 20 || st.trickMultiplier > 1.2 || (st.spinDeg || 0) > 90 || (st.flipDeg || 0) > 90;

            if (headingError <= 22 && flipError <= 26 && hadAirTrick) {
                // PERFECT STOMP!
                st.trickMultiplier = (st.trickMultiplier || 1) * 1.5;
                st.velocity.multiplyScalar(1.25);
                soundEngine.playPerfectLanding();
                soundEngine.playStomp(1.4 * landingImpact);
                const trickPts = Math.round((st.airPoints || 120) * st.trickMultiplier);
                if (typeof window !== 'undefined') {
                    window.totalScore = (window.totalScore || 0) + trickPts;
                    if (window.onTrickLanded) window.onTrickLanded(comboDisplay || "PERFECT STOMP", trickPts);
                }
                setComboDisplay(`🌟 PERFECT STOMP! +${trickPts} pts (x${st.trickMultiplier.toFixed(1)})`);
                st.cameraShake = 0.35;
            } else if (headingError <= 45 && flipError <= 42) {
                // CLEAN LANDING
                soundEngine.playStomp(1.0 * landingImpact);
                soundEngine.triggerHaptic(landingImpact > 1.2 ? 'heavy' : 'medium', 160);
                if (hadAirTrick) {
                    const trickPts = Math.round((st.airPoints || 60) * st.trickMultiplier);
                    if (typeof window !== 'undefined') {
                        window.totalScore = (window.totalScore || 0) + trickPts;
                        if (window.onTrickLanded) window.onTrickLanded(comboDisplay || "CLEAN AIR", trickPts);
                    }
                    setComboDisplay(`CLEAN LANDING! +${trickPts} pts (x${st.trickMultiplier.toFixed(1)})`);
                }
            } else if (hadAirTrick && (headingError > 45 || flipError > 42)) {
                // EDGE CATCH / SKETCHY LANDING
                st.trickMultiplier = 1.0;
                st.velocity.multiplyScalar(0.35);
                soundEngine.playEdgeCatch();
                soundEngine.triggerHaptic('heavy', 240);
                setComboDisplay(`⚠️ EDGE CATCH! Speed Lost`);
                st.cameraShake = 0.5;
                if (landingImpact > 1.8 && typeof window !== 'undefined' && window.triggerMedevac) {
                    window.triggerMedevac();
                }
            } else {
                soundEngine.playStomp(0.8 * landingImpact);
                soundEngine.triggerHaptic('light', 80);
                if (landingImpact > 1.8 && typeof window !== 'undefined' && window.triggerMedevac) {
                    window.triggerMedevac();
                }
            }

            if (comboTimeout.current) clearTimeout(comboTimeout.current);
            comboTimeout.current = setTimeout(() => setComboDisplay(null), 2500);

            // Reset trick tracking accumulators
            st.airPoints = 0;
            st.spinDeg = 0;
            st.flipDeg = 0;
            st.grabPose = null;
            st.activeGrab = null;
            st.trickMultiplier = 1;
        }
    } else {
        // Grounded
        const expectedY = currentPos.y;
        if (terrainY + 0.5 < expectedY - 0.5) { // If terrain drops sharply beneath us
            st.isAirborne = true; // Dropped off a cliff/kicker
        } else {
            st.verticalVelocity = ((terrainY + 0.5) - expectedY) / dt;
            currentPos.y = terrainY + 0.5;
        }
    }

    // --- Rail & Fallen Log & Overhead Cable Grinding ---
    const railHit = getNearestRail(currentPos.x, currentPos.y, currentPos.z, 3.8);
    const cableHit = window.cableGrindHit;
    const activeHit = railHit || cableHit;

    if (activeHit && (st.isAirborne || Math.abs(currentPos.y - (activeHit.railY !== undefined ? activeHit.railY : activeHit.y)) < 2.5)) {
        const hitY = activeHit.railY !== undefined ? activeHit.railY : activeHit.y;
        if (!st.isGrinding) {
            st.isGrinding = true;
            soundEngine.playGrindLand();
            soundEngine.triggerHaptic('medium', 120);
        }
        st.isAirborne = false;
        currentPos.y = hitY + 0.5;
        if (cableHit && activeHit.x !== undefined) {
            currentPos.x = THREE.MathUtils.lerp(currentPos.x, activeHit.x, dt * 8);
        }
        const grindSpeed = Math.max(st.velocity ? st.velocity.length() : 0, 26);
        const tangent = activeHit.tangent || new THREE.Vector3(0, 0, activeHit.dir || 1);
        st.velocity.copy(tangent).multiplyScalar(grindSpeed);
        st.trickMultiplier += dt * 3.0;
        st.airPoints = (st.airPoints || 0) + dt * 450;
        setComboDisplay(cableHit ? `MID-AIR CABLE 50-50 x${st.trickMultiplier.toFixed(1)}` : `50-50 RAIL GRIND x${st.trickMultiplier.toFixed(1)}`);
        if (activeHit.isEnd) {
            st.isGrinding = false;
            st.isAirborne = true;
            st.verticalVelocity = 14;
            soundEngine.playGrindDismount();
        }
    } else if (st.isGrinding) {
        st.isGrinding = false;
        soundEngine.playGrindDismount();
    }

    // --- Carving & Momentum (Shredders style) ---
    // Smooth steering instead of instant snapping
    const targetTurn = left ? 3.5 : (right ? -3.5 : 0);
    st.turnSpeed = THREE.MathUtils.lerp(st.turnSpeed || 0, targetTurn, dt * 5);
    
    if (st.isAirborne) {
        // --- Advanced Trick & Directional Grab System ---
        st.sprayIntensity = THREE.MathUtils.lerp(st.sprayIntensity, 0, dt * 10);
        let currentGrabName = null;
        let grabBonus = 1.0;

        if (grab) {
            if (left) {
                currentGrabName = "METHOD AIR";
                grabBonus = 2.5;
                st.grabPose = { roll: -0.4, pitch: 0.25, yaw: 0.2 };
            } else if (right) {
                currentGrabName = "STALEFISH";
                grabBonus = 2.2;
                st.grabPose = { roll: 0.4, pitch: -0.2, yaw: -0.2 };
            } else if (forward) {
                currentGrabName = "JAPAN AIR";
                grabBonus = 2.8;
                st.grabPose = { roll: -0.3, pitch: -0.45, yaw: 0.1 };
            } else if (backward) {
                currentGrabName = "TAIL GRAB";
                grabBonus = 2.0;
                st.grabPose = { roll: 0.1, pitch: 0.5, yaw: 0 };
            } else {
                currentGrabName = "INDY AIR";
                grabBonus = 1.8;
                st.grabPose = { roll: -0.2, pitch: 0.15, yaw: 0 };
            }
            st.trickMultiplier += dt * 2.5 * grabBonus;
            st.airPoints = (st.airPoints || 0) + dt * 450 * grabBonus;
            st.activeGrab = currentGrabName;
        } else {
            st.grabPose = null;
        }

        // SSX Overdrive Super Uber Tricks Execution
        if (typeof window !== 'undefined' && window.isOverdriveActive) {
            if (uber1) {
                st.activeGrab = "THE FLYING SWISS";
                window.currentUberTrick = "THE FLYING SWISS";
                st.trickMultiplier += dt * 4.0;
                st.airPoints = (st.airPoints || 0) + dt * 2500;
                st.grabPose = { roll: -0.8, pitch: 0.9, yaw: 0.6 };
            } else if (uber2) {
                st.activeGrab = "SNOWBOARD GUILLOTINE";
                window.currentUberTrick = "SNOWBOARD GUILLOTINE";
                st.trickMultiplier += dt * 4.5;
                st.airPoints = (st.airPoints || 0) + dt * 3000;
                st.grabPose = { roll: 0.9, pitch: 0.0, yaw: -0.9 };
            } else if (uber3) {
                st.activeGrab = "MATRIX FLOAT";
                window.currentUberTrick = "MATRIX FLOAT";
                st.trickMultiplier += dt * 5.0;
                st.airPoints = (st.airPoints || 0) + dt * 3500;
                st.grabPose = { roll: 0.0, pitch: -0.9, yaw: 0.0 };
            }
        }

        // Spins (Helicopters) & Flips with Board Quiver Modifiers
        if (left || right) {
            const spinDelta = (left ? 1 : -1) * 3.8 * dt * (boardCfg.spinMult || 1.0);
            st.rotationY += spinDelta;
            st.spinDeg = (st.spinDeg || 0) + Math.abs(spinDelta) * (180 / Math.PI);
            st.trickMultiplier += dt * 1.5;
            st.airPoints = (st.airPoints || 0) + dt * 300;
        }

        if (forward || backward) {
            const flipDelta = (forward ? 5.5 : -5.5) * dt * (boardCfg.flipMult || 1.0);
            st.flipX += flipDelta;
            st.flipDeg = (st.flipDeg || 0) + Math.abs(flipDelta) * (180 / Math.PI);
            st.trickMultiplier += dt * 1.8;
            st.airPoints = (st.airPoints || 0) + dt * 350;
        }

        // Live trick announcement string
        const totalSpin180 = Math.floor((st.spinDeg || 0) / 180) * 180;
        const totalFlip180 = Math.floor((st.flipDeg || 0) / 360) * 360;
        const parts = [];
        if (st.activeGrab) parts.push(st.activeGrab);
        if (totalFlip180 >= 360) parts.push(totalFlip180 >= 720 ? "DOUBLE BACKFLIP" : "BACKFLIP");
        if (totalSpin180 >= 180) parts.push(`${totalSpin180}°`);
        if (parts.length > 0) {
            setComboDisplay(`${parts.join(' ')} x${st.trickMultiplier.toFixed(1)}`);
        }
    } else {
        // Ground Carving
        st.rotationY += st.turnSpeed * dt;
        
        // Normalize flipX to shortest path to 0 to prevent violent unwinding
        st.flipX = st.flipX % (Math.PI * 2);
        if (st.flipX > Math.PI) st.flipX -= Math.PI * 2;
        if (st.flipX < -Math.PI) st.flipX += Math.PI * 2;
        st.flipX = THREE.MathUtils.lerp(st.flipX, 0, dt * 10);
        
        const boardDir = new THREE.Vector3(Math.sin(st.rotationY), 0, Math.cos(st.rotationY)).normalize();
        
        // Lower gravity for more realistic, slightly floatier speed build-up
        const gravityForce = 45; 
        const slopeForce = new THREE.Vector3(-normal.x, 0, -normal.z).multiplyScalar(gravityForce * dt);
        st.velocity.add(slopeForce);

        const slopeGradient = Math.hypot(normal.x, normal.z);
        const isFlat = slopeGradient < 0.15; // Treat as flat ground if slope is very shallow
        const speed = st.velocity.length();

        let targetAnimation = 'Idle';

        if (isFlat || speed < 36) {
            // Flat Ground & Low-Speed Butter Trick Mechanics
            if (forward && (left || right)) {
                // Tripod 360 Nose Butter Spin
                st.isButter = true;
                st.butterType = 'TRIPOD 360 NOSE BUTTER';
                st.boardFlex = 0.55;
                st.rotationY += (left ? 6.5 : -6.5) * dt;
                st.trickMultiplier += dt * 2.2;
                st.airPoints = (st.airPoints || 0) + dt * 450;
                setComboDisplay(`TRIPOD 360 BUTTER SPIN x${st.trickMultiplier.toFixed(1)}`);
                soundEngine.playButterSlide();
            } else if (backward && (left || right)) {
                // Tripod 360 Tail Press Spin
                st.isButter = true;
                st.butterType = 'TRIPOD 360 TAIL BUTTER';
                st.boardFlex = -0.55;
                st.rotationY += (left ? 6.5 : -6.5) * dt;
                st.trickMultiplier += dt * 2.2;
                st.airPoints = (st.airPoints || 0) + dt * 450;
                setComboDisplay(`TRIPOD 360 TAIL BUTTER x${st.trickMultiplier.toFixed(1)}`);
                soundEngine.playButterSlide();
            } else if (forward && speed > 4) {
                // Nose Butter Press
                st.isButter = true;
                st.butterType = 'NOSE BUTTER';
                st.boardFlex = 0.45;
                st.trickMultiplier += dt * 1.5;
                st.airPoints = (st.airPoints || 0) + dt * 280;
                setComboDisplay(`NOSE BUTTER PRESS x${st.trickMultiplier.toFixed(1)}`);
                soundEngine.playButterSlide();
            } else if (backward && speed > 4) {
                // Tail Press
                st.isButter = true;
                st.butterType = 'TAIL PRESS';
                st.boardFlex = -0.45;
                st.trickMultiplier += dt * 1.5;
                st.airPoints = (st.airPoints || 0) + dt * 280;
                setComboDisplay(`TAIL PRESS x${st.trickMultiplier.toFixed(1)}`);
                soundEngine.playButterSlide();
            } else {
                st.isButter = false;
                st.butterType = null;
                if (forward && speed < 30) {
                    targetAnimation = 'Run'; // Push with back foot
                    st.velocity.add(boardDir.clone().multiplyScalar(40 * dt));
                }
            }
        } else {
            st.isButter = false;
            st.butterType = null;
            // Downhill mechanics
            if (forward) {
                st.velocity.add(boardDir.clone().multiplyScalar(20 * dt));
            } else if (!left && !right) {
                st.autoCarvePhase = (st.autoCarvePhase || 0) + dt * speed * 0.05;
                st.rotationY += Math.sin(st.autoCarvePhase) * 0.3 * dt;
            }
        }

        // Apply animation state changes safely
        if (st.currentAnimation !== targetAnimation) {
            if (actions && actions[targetAnimation] && actions[st.currentAnimation]) {
                actions[st.currentAnimation].fadeOut(0.2);
                actions[targetAnimation].reset().fadeIn(0.2).play();
            } else if (actions && actions[targetAnimation]) {
                actions[targetAnimation].reset().fadeIn(0.2).play();
            }
            st.currentAnimation = targetAnimation;
        }

        // Friction and Drag
        let dragCoefficient = st.isTucking ? 0.1 : 0.6; // Reduced friction so you don't lose speed instantly
        if (backward) dragCoefficient = 3.0; // Braking/Snowplow
        if (typeof window !== 'undefined' && window.isInIceCavern) {
            dragCoefficient = 0.02; // Frictionless blue ice slide!
            st.velocity.add(boardDir.clone().multiplyScalar(32 * dt)); // Downhill cavern thrust
        }

        // Corduroy Groomed Track Speed & Carving Boost (+40%)
        let onCorduroy = false;
        if (typeof window !== 'undefined' && window.corduroyTracks && window.corduroyTracks.length > 0) {
            for (let i = window.corduroyTracks.length - 1; i >= Math.max(0, window.corduroyTracks.length - 40); i--) {
                const tr = window.corduroyTracks[i];
                if (Math.hypot(tr.x - currentPos.x, tr.z - currentPos.z) < 3.2) {
                    onCorduroy = true;
                    break;
                }
            }
        }
        if (onCorduroy) {
            dragCoefficient *= 0.58; // +40% speed boost & smooth glide
            st.velocity.add(boardDir.clone().multiplyScalar(16 * dt));
            if (!st.wasOnCorduroy) {
                soundEngine.playCorduroyCarve();
                st.wasOnCorduroy = true;
            }
        } else {
            st.wasOnCorduroy = false;
        }

        // Synchronized Freeride Train Slipstream Drafting (+25 km/h surge, zero drag)
        if (typeof window !== 'undefined' && window.isInFreerideSlipstream) {
            dragCoefficient = 0.0;
            st.velocity.add(boardDir.clone().multiplyScalar(28 * dt));
            st.trickMultiplier += dt * 1.5;
            setComboDisplay(`TRAIN DRAFT SURGE! x${st.trickMultiplier.toFixed(1)}`);
        }

        // Hot Wax Tuning Compound Buff
        if (typeof window !== 'undefined' && window.playerWaxBuff) {
            dragCoefficient /= (window.playerWaxBuff.speed || 1.0);
        }

        // Decades Time Warp Era Board Physics (1970s Snurfer to 2020s Carbon)
        if (typeof window !== 'undefined' && window.currentSnowboardEra && window.currentSnowboardEra.physics) {
            dragCoefficient /= (window.currentSnowboardEra.physics.speedMult || 1.0);
        }

        // Banked Powder Trench Edge Acceleration Boost ("First Tracks")
        if (typeof window !== 'undefined' && window.isInPowderTrench) {
            dragCoefficient = 0.02;
            st.velocity.add(boardDir.clone().multiplyScalar(14 * dt));
        }

        // Splitboard Touring Uphill Skinning Pace
        if (typeof window !== 'undefined' && window.isSplitboardTouring) {
            dragCoefficient = 0.35;
            // Allow steady uphill forward skinning glide
            if (forward) {
                st.velocity.add(boardDir.clone().multiplyScalar(8 * dt));
            }
        }

        // Snowpack Metamorphism Aspect & Crystal Science (Champagne to Corn)
        if (typeof window !== 'undefined' && window.currentSnowpack && window.currentSnowpack.frictionMod) {
            dragCoefficient *= window.currentSnowpack.frictionMod;
        }

        // Base Chalet Hot-Wax Tuning Glide
        if (typeof window !== 'undefined' && window.currentWaxConfig && window.currentWaxConfig.frictionMod) {
            dragCoefficient *= window.currentWaxConfig.frictionMod;
        }

        // Spring Pond Skim Hydroplane Glide
        if (typeof window !== 'undefined' && window.isPlayerPondSkimming) {
            dragCoefficient = 0.01;
            st.velocity.add(boardDir.clone().multiplyScalar(18 * dt));
        }

        // Custom Snowboard Shaper Core & Camber Dynamics
        if (typeof window !== 'undefined' && window.customShapedBoard) {
            const shaper = window.customShapedBoard;
            if (shaper.speedMult) dragCoefficient /= shaper.speedMult;
            if (shaper.powderFloat && typeof window !== 'undefined' && window.snowpackCondition && window.snowpackCondition.includes('Powder')) {
                st.velocity.add(boardDir.clone().multiplyScalar(6 * (shaper.powderFloat - 1) * dt));
            }
        }

        // NOS Nitro Rocket Boost
        if (st.nitroCooldown) st.nitroCooldown -= dt;
        if (nitro && (!st.nitroCooldown || st.nitroCooldown <= 0) && typeof window !== 'undefined' && (window.playerNitroCharges || 0) > 0) {
            window.playerNitroCharges -= 1;
            st.nitroCooldown = 2.5;
            soundEngine.playOverdriveSurge();
            st.velocity.add(boardDir.clone().multiplyScalar(48));
            st.cameraShake = 0.6;
            setComboDisplay(`🚀 NOS NITRO BOOST! 160+ KM/H (${window.playerNitroCharges} LEFT)`);
        }

        // Carving: Vector projection to simulate edge bite
        // We lerp the actual velocity towards the direction the board is facing
        // The sharper the angle between velocity and board, the more speed is lost to "skidding" friction
        const finalSpeed = st.velocity.length();
        const idealVelocity = boardDir.clone().multiplyScalar(finalSpeed);
        
        // Tungsten Edges perk upgrade (+35% edge grip & acceleration)
        const hasTungsten = typeof window !== 'undefined' && window.hasTungstenEdges;
        const waxGrip = (typeof window !== 'undefined' && window.playerWaxBuff && window.playerWaxBuff.grip) ? window.playerWaxBuff.grip : 1.0;
        const edgeGrip = (hasTungsten ? 9.5 : 6.0) * waxGrip * dt;
        st.velocity.lerp(idealVelocity, edgeGrip);
        if (hasTungsten && (left || right)) {
            st.velocity.add(boardDir.clone().multiplyScalar(16 * dt));
        }
        
        // Apply framerate-independent drag
        const dragFactor = Math.max(0, 1.0 - dragCoefficient * dt);
        st.velocity.multiplyScalar(dragFactor);

        // Visual spray intensity based on how much we are "skidding" (velocity vs board dir)
        const skidAmount = 1.0 - Math.abs(st.velocity.clone().normalize().dot(boardDir));
        const targetSpray = skidAmount * 5.0 + (backward ? 1.0 : 0.0);
        st.sprayIntensity = THREE.MathUtils.lerp(st.sprayIntensity, targetSpray, dt * 5);
    }

    // Apply velocity to position
    currentPos.x += st.velocity.x * dt;
    currentPos.z += st.velocity.z * dt;
    if (!st.isAirborne) {
        currentPos.y = getTerrainHeight(currentPos.x, currentPos.z) + 0.5;
    }

    // --- Melee Combat & Trick Strikes ---
    if (melee && !st.isSwinging) {
        st.isSwinging = true;
        st.swingTimer = 0.3; // Swing lasts 0.3s
    }

    if (st.isSwinging) {
        st.swingTimer -= dt;
        if (st.swingTimer <= 0) st.isSwinging = false;
        
        // Weapon swing animation
        if (weaponRef.current) {
            weaponRef.current.visible = true; // Show when swinging
            // Rapidly swing the bat down and across
            weaponRef.current.rotation.z = Math.PI / 4 - Math.sin(st.swingTimer * 10) * 2;
            weaponRef.current.rotation.x = Math.sin(st.swingTimer * 10) * 1.5;
        }

        // Hit Detection against NPCs
        if (window.npcList) {
            window.npcList.forEach(npc => {
                if (!npc.knockedOut) {
                    const dist = Math.hypot(npc.x - currentPos.x, npc.z - currentPos.z);
                    if (dist < 4) { // Hit radius
                        npc.knockedOut = true;
                        soundEngine.playSmackdownHit();
                        recordSkierKO(350);
                        // Apply ragdoll force away from player
                        npc.knockoutVelocity.set(
                            (npc.x - currentPos.x) * 10,
                            20, // pop up
                            (npc.z - currentPos.z) * 10 - 20
                        );
                        npc.knockoutRotation.set(Math.random()*10, Math.random()*10, Math.random()*10);

                        // Trick Strike logic!
                        if (st.isAirborne && st.trickMultiplier > 1.2) {
                            window.timeScale = 0.2; // Slow-mo!
                            setTimeout(() => { window.timeScale = 1.0; }, 500); // Wait 500ms real-time
                            st.trickMultiplier += 5.0; // Massive combo
                            setComboDisplay(`TRICK STRIKE! x${st.trickMultiplier.toFixed(1)}`);
                        } else {
                            st.trickMultiplier += 1.0;
                            setComboDisplay(`Smash!`);
                        }
                        if (comboTimeout.current) clearTimeout(comboTimeout.current);
                        comboTimeout.current = setTimeout(() => setComboDisplay(null), 2000);
                    }
                }
            });
        }
    } else {
        if (weaponRef.current) {
            weaponRef.current.visible = false; // Hide otherwise
            weaponRef.current.rotation.set(0, 0, Math.PI / 4); // Reset to idle resting position
        }
    }

    if (throwProjectile && !st.isThrowing) {
        st.isThrowing = true;
        if (!window.projectiles) window.projectiles = [];
        window.projectiles.push({
            id: Math.random().toString(),
            x: currentPos.x,
            y: currentPos.y + 2,
            z: currentPos.z,
            vx: Math.sin(st.rotationY) * 80,
            vy: Math.max(st.verticalVelocity, 0) + 10,
            vz: Math.cos(st.rotationY) * 80,
            dead: false
        });
        setTimeout(() => { st.isThrowing = false; }, 300); // cooldown
    }

    // Apply strictly to Kinematic body
    bodyRef.current.setNextKinematicTranslation(currentPos);
    
    // --- Model Alignment & Animations ---
    const flipQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), st.flipX);
    
    if (!st.isAirborne) {
        const up = new THREE.Vector3(0, 1, 0);
        const normal = getTerrainNormal(currentPos.x, currentPos.z);
        // Align board to slope
        const alignQuat = new THREE.Quaternion().setFromUnitVectors(up, normal);
        // Add yaw steering
        const yawQuat = new THREE.Quaternion().setFromAxisAngle(up, st.rotationY);
        
        // Board group aligns to terrain + yaw (NO FLIP for shadow/particles)
        if (boardGroupRef.current) {
            const finalQuat = alignQuat.multiply(yawQuat);
            boardGroupRef.current.quaternion.slerp(finalQuat, dt * 10);
            
            // Rider stays upright (yaw + flip only), preventing face-plants into the snow on steep slopes
            if (modelRef.current) {
                modelRef.current.quaternion.slerp(yawQuat.clone().multiply(flipQuat), dt * 10);
            }
        }
    } else {
        // When airborne, just use yaw
        const up = new THREE.Vector3(0, 1, 0);
        const yawQuat = new THREE.Quaternion().setFromAxisAngle(up, st.rotationY);
        const finalAirQuat = yawQuat.clone().multiply(flipQuat);
        
        if (modelRef.current) {
            modelRef.current.quaternion.slerp(finalAirQuat, dt * 5);
        }
        
        if (boardGroupRef.current) {
            boardGroupRef.current.quaternion.slerp(yawQuat, dt * 5); // Shadow stays flat
        }
    }

    // Apply flip and grab bone-out tweak to the visual board and bindings ONLY
    if (flipGroupRef.current) {
        if (st.grabPose) {
            const grabEuler = new THREE.Euler(st.flipX + st.grabPose.pitch, st.grabPose.yaw, st.grabPose.roll);
            const grabQuat = new THREE.Quaternion().setFromEuler(grabEuler);
            flipGroupRef.current.quaternion.slerp(grabQuat, dt * 15);
        } else if (st.isButter) {
            const butterPitch = (st.boardFlex || 0) * 0.75;
            const butterEuler = new THREE.Euler(butterPitch, 0, 0);
            const butterQuat = new THREE.Quaternion().setFromEuler(butterEuler);
            flipGroupRef.current.quaternion.slerp(butterQuat, dt * 15);
        } else {
            flipGroupRef.current.quaternion.slerp(flipQuat, dt * 10);
        }
    }

    // --- Volumetric Travis Rice Powder Rooster-Tail Spray ---
    if (particlesRef.current && particlesRef.current.geometry.attributes.position) {
        const pArr = particlesRef.current.geometry.attributes.position.array;
        const intensity = Math.max(0.15, st.sprayIntensity || 0);
        for (let i = 0; i < particleCount; i++) {
            const pv = particleVels[i];
            pv.life += dt * (1.2 + intensity * 0.45);
            pArr[i * 3] += pv.vx * dt * (0.4 + intensity * 0.55);
            pArr[i * 3 + 1] += pv.vy * dt * (0.5 + intensity * 0.65);
            pArr[i * 3 + 2] += pv.vz * dt * (0.4 + intensity * 0.55);
            pv.vy -= 5.8 * dt;
            if (pv.life > 1.0 || pArr[i * 3 + 1] < -0.2) {
                pv.life = 0;
                pv.vx = (Math.random() - 0.5) * (2.6 + intensity * 1.4);
                pv.vy = 1.6 + Math.random() * (2.4 + intensity * 1.6);
                pv.vz = (Math.random() - 0.5) * 2.2 - 1.4;
                pArr[i * 3] = (Math.random() - 0.5) * 0.7;
                pArr[i * 3 + 1] = 0.05;
                pArr[i * 3 + 2] = (Math.random() - 0.5) * 0.7;
            }
        }
        particlesRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // --- Dynamic Smooth Camera (Fixes jumpy graphics) ---
    const currentSpeed = st.velocity ? st.velocity.length() : 0;
    if (typeof window !== 'undefined') {
        window.playerCurrentSpeed = currentSpeed * 3.6;
        window.playerIsAirborne = Boolean(st.isAirborne);
    }
    const speedRatio = Math.min(currentSpeed / 60, 1.0); // Cap FOV expansion
    state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, 60 + (speedRatio * 15), dt * 2);
    state.camera.updateProjectionMatrix();

    // Smooth the camera Y separately to absorb terrain bumps, giving a much smoother cinematic feel
    st.camY = THREE.MathUtils.lerp(st.camY, currentPos.y, dt * 5); // Was 10

    // Keep camera behind the player relative to their facing direction
    const forwardX = Math.sin(st.rotationY);
    const forwardZ = Math.cos(st.rotationY);
    
    // Autonomous Follow-Cam Drone Cinematography Suite or Standard Chase
    if (typeof window !== 'undefined' && window.isCinemaActive) {
      const droneMode = window.cinemaMode || 'GIMBAL_LOW';
      if (droneMode === 'GIMBAL_LOW') {
        // Ultra-low follow right above board edge
        idealCamPos.set(
          currentPos.x - forwardX * 4.2,
          currentPos.y + 0.9,
          currentPos.z - forwardZ * 4.2
        );
        lookAtPos.set(currentPos.x + forwardX * 7, currentPos.y + 0.5, currentPos.z + forwardZ * 7);
      } else if (droneMode === 'FPV_CHASE') {
        // High-speed acrobatic diving chaser drone
        idealCamPos.set(
          currentPos.x - forwardX * 5.8 + Math.cos(st.rotationY) * 2.0,
          currentPos.y + 2.5,
          currentPos.z - forwardZ * 5.8 - Math.sin(st.rotationY) * 2.0
        );
        lookAtPos.set(currentPos.x + forwardX * 2, currentPos.y + 0.6, currentPos.z + forwardZ * 2);
      } else if (droneMode === 'CABLE_CAM') {
        // High wire traverse tracking big jumps
        idealCamPos.set(currentPos.x + 8.5, currentPos.y + 6.5, currentPos.z - 3.5);
        lookAtPos.set(currentPos.x, currentPos.y + 0.4, currentPos.z);
      } else if (droneMode === 'BULLET_TIME') {
        // 360° Matrix freeze-orbit revolution
        const orbitAngle = state.clock.getElapsedTime() * 2.8;
        idealCamPos.set(
          currentPos.x + Math.sin(orbitAngle) * 5.2,
          currentPos.y + 1.8,
          currentPos.z + Math.cos(orbitAngle) * 5.2
        );
        lookAtPos.set(currentPos.x, currentPos.y + 0.7, currentPos.z);
      }
    } else {
      idealCamPos.set(
        currentPos.x - forwardX * 7, // pull slightly further back for speed feel
        st.camY + 3.5, 
        currentPos.z - forwardZ * 7
      );
      lookAtPos.set(
        currentPos.x + forwardX * 10, 
        st.camY - 1, 
        currentPos.z + forwardZ * 10
      );
    }
    
    // Snap camera immediately on first frame, then elastic drag
    if (!st.cameraInitialized) {
      state.camera.position.copy(idealCamPos);
      state.camera.lookAt(lookAtPos);
      st.cameraInitialized = true;
    } else {
      state.camera.position.lerp(idealCamPos, dt * 8);
      state.camera.lookAt(lookAtPos);
    }

    // Screen Shake Pulse (Stomps, Edge Catches, Avalanche proximity)
    if (st.cameraShake && st.cameraShake > 0) {
        st.cameraShake = Math.max(0, st.cameraShake - dt * 2.5);
        state.camera.position.x += (Math.random() - 0.5) * st.cameraShake * 0.9;
        state.camera.position.y += (Math.random() - 0.5) * st.cameraShake * 0.9;
    }

    // --- Audio Overhaul: Continuous Web Audio Synthesis Update ---
    const avDist = (typeof window !== 'undefined' && window.avalancheState && window.avalancheState.active)
        ? Math.abs(currentPos.z - window.avalancheState.z)
        : null;
    soundEngine.updateContinuous({
        speed: currentSpeed,
        isAirborne: st.isAirborne,
        isBraking: backward,
        carveRoll: st.turnSpeed * 0.08,
        isGrinding: st.isGrinding,
        isBoosting: forward && !st.isAirborne,
        avalancheDist: avDist,
        droneActive: typeof window !== 'undefined' && window.escortMode === 'DRONE',
        timeScale: typeof window !== 'undefined' ? (window.timeScale || 1.0) : 1.0,
    });

    // --- Broadcast Global Player Position for Drone, Heli, Ghost, and HUD ---
    if (typeof window !== 'undefined') {
        window.playerWorldPos = {
            x: currentPos.x,
            y: currentPos.y,
            z: currentPos.z,
            rotationY: st.rotationY,
            speed: currentSpeed,
            isAirborne: st.isAirborne,
            isGrinding: st.isGrinding,
            trickMultiplier: st.trickMultiplier,
            score: window.totalScore || 0,
            flex: st.boardFlex || 0,
            boardId: activeBoardId,
            skiersKO: window.skiersKO || 0,
            skiersBuried: window.skiersBuried || 0,
            gearLooted: window.gearLooted || 0,
            currentTrick: (st.isAirborne && st.activeGrab) ? `${st.activeGrab.toUpperCase()}` : null,
        };

        // Auto-trigger Avalanche on Cliff 1 (Z~50) or Cliff 2 (Z~-460) heavy drops if enabled
        if (!window.avalancheTriggered && (currentPos.z <= 60 && currentPos.z >= 40) && st.isAirborne && Math.abs(st.verticalVelocity) > 18) {
            if (window.triggerAvalanche) {
                window.triggerAvalanche();
            }
        }
    }
    
    // Infinite Mountain Loop - reset if falling off the Z=-1000 edge or way below terrain
    if (currentPos.y < terrainY - 40 || currentPos.z < -1000) {
       currentPos.set(0, initialSpawnY, 900);
       st.rotationY = Math.PI;
       st.camY = initialSpawnY;
       st.verticalVelocity = 0;
       st.isAirborne = false;
       st.cameraInitialized = false;
       bodyRef.current.setNextKinematicTranslation(currentPos);
    }
  });

  return (
    <RigidBody ref={bodyRef} type="kinematicPosition" colliders={false} position={[0, initialSpawnY, 900]}>
      <CuboidCollider args={[0.5, 1, 0.5]} position={[0, 0.5, 0]} />
      {/* Soldier Avatar (Yaw only) */}
      <group ref={modelRef}>
        {/* Render Soldier model if scene is loaded */}
        {scene ? (
          <primitive object={scene} scale={[0.8, 0.8, 0.8]} position={[0, -0.45, 0]} rotation={[0, 1.57, 0]} />
        ) : (
          /* Procedural Stylized Rider Mesh Fallback */
          <group position={[0, -0.45, 0]}>
            {/* Torso / Snowboard Jacket */}
            <mesh position={[0, 0.85, 0]} castShadow>
              <cylinderGeometry args={[0.26, 0.22, 0.7, 12]} />
              <meshStandardMaterial color="#0284c7" roughness={0.5} />
            </mesh>
            {/* Head & Beanie */}
            <mesh position={[0, 1.35, 0]} castShadow>
              <sphereGeometry args={[0.2, 16, 16]} />
              <meshStandardMaterial color="#ea580c" roughness={0.6} />
            </mesh>
            {/* Reflective Goggles */}
            <mesh position={[0.14, 1.37, 0]}>
              <boxGeometry args={[0.1, 0.08, 0.22]} />
              <meshStandardMaterial color="#38bdf8" metalness={0.9} roughness={0.1} />
            </mesh>
            {/* Snowboard Pants / Legs */}
            <mesh position={[0, 0.35, 0.12]} castShadow>
              <cylinderGeometry args={[0.1, 0.12, 0.65, 8]} />
              <meshStandardMaterial color="#1e293b" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.35, -0.12]} castShadow>
              <cylinderGeometry args={[0.1, 0.12, 0.65, 8]} />
              <meshStandardMaterial color="#1e293b" roughness={0.7} />
            </mesh>
          </group>
        )}
        {/* Weapon (Tree Branch / Bat) attached to rider */}
        <group ref={weaponRef} position={[0.4, 0.5, 0]} rotation={[0, 0, Math.PI / 4]}>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.06, 0.1, 1.8]} /> {/* Bigger, heavier club */}
            <meshStandardMaterial color="#8b5a2b" roughness={0.9} />
          </mesh>
        </group>

        {/* Handheld Snowboard Weapon (GTA Anarchy Mode — Weapon 2) */}
        <group ref={handBoardRef} visible={false} position={[0.55, 0.85, 0.45]} rotation={[0.15, -0.4, 0.2]}>
          <group rotation={[Math.PI * 0.5, 0, 0]} scale={[0.92, 0.92, 0.92]}>
            <SnowboardModel archetype={activeBoardId} flexAmount={0} />
          </group>
        </group>

        {/* Handheld Aluminum Ski Pole Weapon (GTA Anarchy Mode — Weapon 3) */}
        <group ref={skiPoleRef} visible={false} position={[0.45, 0.95, 0.35]} rotation={[Math.PI * 0.42, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.025, 0.018, 1.9, 8]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[0, -0.82, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.025, 10]} />
            <meshStandardMaterial color="#ef4444" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.82, 0]}>
            <cylinderGeometry args={[0.04, 0.036, 0.22, 8]} />
            <meshStandardMaterial color="#111827" roughness={0.8} />
          </mesh>
        </group>
      </group>

      {/* Dropped Snowboard Planted Upright in the Powder (while brawling with Fists or Ski Pole) */}
      <group ref={droppedBoardRef} visible={false}>
        <SnowboardModel archetype={activeBoardId} flexAmount={0} />
      </group>

      {/* Board and Particles (Yaw + Pitch/Roll for terrain) */}
      <group ref={boardGroupRef}>
        <group ref={flipGroupRef}>
          {/* Parametric 3D Snowboard with Archetype Profiles and Dynamic Procedural Flex */}
          <SnowboardModel archetype={activeBoardId} flexAmount={stateRef.current.boardFlex || 0} />
        </group>
        
        {/* Volumetric Travis Rice Powder Rooster-Tail Spray */}
        <points ref={particlesRef} geometry={particlesGeo} position={[0, -0.35, 0.45]}>
            <pointsMaterial
              map={powderSpriteTex || undefined}
              size={powderSpriteTex ? 1.55 : 0.35}
              color="#f0f9ff"
              transparent
              opacity={0.72}
              depthWrite={false}
              sizeAttenuation
            />
        </points>
      </group>

      {/* Floating Trick Combo UI (Always mounted to prevent React crashes) */}
      <Html center position={[0, 2.5, 0]}>
            <div style={{ 
                color: '#00ffff', 
                fontSize: '24px', 
                fontWeight: 'bold', 
                textShadow: '0 0 10px #00ffff', 
                whiteSpace: 'nowrap', 
                pointerEvents: 'none',
                opacity: comboDisplay ? 1 : 0,
                transition: 'opacity 0.2s'
            }}>
                {comboDisplay || ''}
            </div>
        </Html>
    </RigidBody>
  );
}

useGLTF.preload("/models/Soldier.glb");
