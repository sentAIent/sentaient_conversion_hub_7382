// Shredders-Style Tactile Freeride Snowboard Physics & Trick Engine
// Pure deterministic simulation — separates board heading from velocity vector for authentic
// carving edge-bite, tail-whip powder slashing, charged ollies, directional grabs, rail grinds & stomps.

export const GRAB_DEFS = {
  NEUTRAL: { name: 'INDY AIR', mult: 1.8, pts: 420, pose: { pitch: 0.14, roll: -0.22, yaw: 0.08 } },
  LEFT:    { name: 'METHOD AIR', mult: 2.5, pts: 620, pose: { pitch: 0.28, roll: -0.46, yaw: 0.22 } },
  RIGHT:   { name: 'STALEFISH', mult: 2.2, pts: 540, pose: { pitch: -0.2, roll: 0.42, yaw: -0.18 } },
  UP:      { name: 'JAPAN AIR', mult: 2.8, pts: 700, pose: { pitch: -0.45, roll: -0.32, yaw: 0.14 } },
  DOWN:    { name: 'TAIL GRAB', mult: 2.0, pts: 480, pose: { pitch: 0.48, roll: 0.1, yaw: 0 } },
};

export function createShredState(spawnX = 0, spawnZ = 880, spawnY = 400) {
  return {
    x: spawnX,
    y: spawnY,
    z: spawnZ,
    vx: 0,
    vy: 0,
    vz: -10,
    heading: Math.PI, // Facing downhill (-Z)
    turnRate: 0,
    pitch: 0, // Flip angle
    leanAngle: 0, // Visual carve lean
    boardFlex: 0,
    carveAngle: 0,
    slashIntensity: 0,
    speed: 10,
    isAirborne: false,
    isGrinding: false,
    popCharge: 0,
    wasJumpHeld: false,
    activeGrab: null,
    grabPose: { pitch: 0, roll: 0, yaw: 0 },
    spinAccumDeg: 0,
    flipAccumDeg: 0,
    airPoints: 0,
    flowMultiplier: 1.0,
    score: 0,
    airTime: 0,
    stance: 'REGULAR', // 'REGULAR' | 'GOOFY'
    isSwitch: false,
    butterType: null,
    butterTilt: 0,
    lastEvent: null,
  };
}

function normalizeAngleDiff(rad) {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function stepShredPhysics(state, input, terrainFn, rails = [], dtRaw = 0.016) {
  const dt = Math.max(0.001, Math.min(dtRaw, 0.05));
  const next = { ...state, lastEvent: null };

  const left = Boolean(input.left);
  const right = Boolean(input.right);
  const up = Boolean(input.forward);
  const down = Boolean(input.backward);
  const jump = Boolean(input.jump);
  const grab = Boolean(input.grab);

  const groundY = terrainFn.getHeight(next.x, next.z);
  const n = terrainFn.getNormal(next.x, next.z);

  // Smooth board flex & lean decay
  next.boardFlex *= Math.max(0, 1 - dt * 7);

  // ── Charged Ollie Pop (hold Space to load, release to pop!) ──
  if (jump && !next.isAirborne && !next.isGrinding) {
    next.popCharge = Math.min(1.0, next.popCharge + dt * 2.2);
    next.boardFlex = -0.35 * next.popCharge;
  } else if (!jump && next.wasJumpHeld && !next.isAirborne) {
    const popImpulse = 11.5 + next.popCharge * 12.5;
    next.vy = Math.max(next.vy, 0) + popImpulse;
    next.isAirborne = true;
    next.isGrinding = false;
    next.y = groundY + 0.55;
    next.boardFlex = -0.65;
    next.popCharge = 0;
    next.airTime = 0;
    next.lastEvent = { type: 'POP', impulse: popImpulse };
  } else if (!jump && next.isGrinding && next.wasJumpHeld) {
    next.vy = 13.5;
    next.isGrinding = false;
    next.isAirborne = true;
    next.lastEvent = { type: 'POP', impulse: 13.5 };
  }
  next.wasJumpHeld = jump;

  // ── Analytical Rail Grinding ──
  let hitRail = null;
  if (Array.isArray(rails)) {
    for (let i = 0; i < rails.length; i++) {
      const r = rails[i];
      const dx = next.x - r.x;
      const dz = next.z - r.z;
      const along = dx * r.tx + dz * r.tz;
      if (Math.abs(along) <= r.halfLen) {
        const perp = Math.abs(dx * -r.tz + dz * r.tx);
        const railY = r.y + along * r.slope;
        if (perp < 1.35 && Math.abs(next.y - railY) < 1.8 && (next.isAirborne || next.isGrinding)) {
          hitRail = { rail: r, railY, along };
          break;
        }
      }
    }
  }

  if (hitRail) {
    if (!next.isGrinding) {
      next.lastEvent = { type: 'GRIND_START', label: '50-50 RAIL GRIND' };
    }
    next.isGrinding = true;
    next.isAirborne = false;
    next.y = hitRail.railY + 0.48;
    const gSpeed = Math.max(Math.hypot(next.vx, next.vz), 22);
    next.vx = hitRail.rail.tx * gSpeed;
    next.vz = hitRail.rail.tz * gSpeed;
    next.vy = 0;
    next.heading = Math.atan2(hitRail.rail.tx, hitRail.rail.tz);
    next.airPoints += dt * 520;
    next.flowMultiplier = Math.min(8.0, next.flowMultiplier + dt * 1.8);
    next.slashIntensity = 0;
  } else if (next.isGrinding) {
    next.isGrinding = false;
    next.isAirborne = true;
    next.vy = Math.max(next.vy, 7.5);
    next.lastEvent = { type: 'GRIND_END' };
  }

  // ── Airborne Physics & Tricks ──
  if (next.isAirborne) {
    next.airTime += dt;
    next.vy -= 29.0 * dt; // Grounded Shredders-feel gravity
    next.y += next.vy * dt;
    next.slashIntensity *= 0.85;
    next.leanAngle *= 0.92;

    // Air spin & flip control (short 0.16s grace window so holding W to tuck over rollers never triggers accidental frontflips!)
    if (left || right) {
      const spinDelta = (left ? 1 : -1) * 4.4 * dt;
      next.heading += spinDelta;
      next.spinAccumDeg += Math.abs(spinDelta) * (180 / Math.PI);
      next.airPoints += dt * 320;
      next.flowMultiplier = Math.min(8.0, next.flowMultiplier + dt * 0.9);
    }
    if ((up || down) && next.airTime > 0.16) {
      const flipDelta = (up ? 5.6 : -5.6) * dt;
      next.pitch += flipDelta;
      next.flipAccumDeg += Math.abs(flipDelta) * (180 / Math.PI);
      next.airPoints += dt * 380;
      next.flowMultiplier = Math.min(8.0, next.flowMultiplier + dt * 1.0);
    }

    // Directional Grab
    if (grab) {
      const key = left ? 'LEFT' : right ? 'RIGHT' : up ? 'UP' : down ? 'DOWN' : 'NEUTRAL';
      const g = GRAB_DEFS[key];
      next.activeGrab = g.name;
      next.grabPose = { ...g.pose };
      next.airPoints += dt * g.pts;
      next.flowMultiplier = Math.min(8.0, next.flowMultiplier + dt * g.mult * 0.65);
    } else {
      next.grabPose = {
        pitch: next.grabPose.pitch * 0.82,
        roll: next.grabPose.roll * 0.82,
        yaw: next.grabPose.yaw * 0.82,
      };
    }

    // Landing Detection & Stomp Alignment Scoring
    if (next.y <= groundY + 0.08) {
      next.y = groundY;
      next.isAirborne = false;

      const downhillLen = Math.hypot(n.x, n.z);
      let headingErrorDeg = 0;
      if (downhillLen > 0.05) {
        const dx = n.x / downhillLen;
        const dz = n.z / downhillLen;
        const fx = Math.sin(next.heading);
        const fz = Math.cos(next.heading);
        const dot = Math.max(-1, Math.min(1, fx * dx + fz * dz));
        const rawDeg = Math.acos(dot) * (180 / Math.PI);
        headingErrorDeg = Math.min(rawDeg, Math.abs(180 - rawDeg)); // Regular or Switch!
      }
      const flipErrorDeg = Math.abs(normalizeAngleDiff(next.pitch)) * (180 / Math.PI);
      const impact = Math.min(1.6, Math.abs(next.vy) / 18);
      next.boardFlex = 0.72 * impact;

      const halfSpins = Math.round(next.spinAccumDeg / 180);
      const spins = Math.floor(next.spinAccumDeg / 180) * 180;
      const flips = Math.floor(next.flipAccumDeg / 300);
      const trickParts = [];
      if (next.isSwitch) trickParts.push('SWITCH');
      if (next.activeGrab) trickParts.push(next.activeGrab);
      if (flips >= 1) trickParts.push(flips >= 2 ? 'DOUBLE FLIP' : 'BACKFLIP');
      if (spins >= 180) trickParts.push(`${spins}°`);
      const hadTrick = trickParts.length > 0 || next.airPoints > 90;

      if (hadTrick && headingErrorDeg <= 28 && flipErrorDeg <= 32) {
        const earned = Math.round(next.airPoints * next.flowMultiplier * 1.5);
        next.score += earned;
        next.vx *= 1.18;
        next.vz *= 1.18;
        if (halfSpins % 2 === 1) next.isSwitch = !next.isSwitch;
        next.lastEvent = {
          type: 'STOMP',
          quality: 'PERFECT',
          trick: trickParts.join(' · ') || 'BIG AIR',
          points: earned,
          mult: next.flowMultiplier,
          impact,
          landedSwitch: next.isSwitch,
        };
      } else if (hadTrick && headingErrorDeg <= 56 && flipErrorDeg <= 58) {
        const earned = Math.round(next.airPoints * next.flowMultiplier);
        next.score += earned;
        if (halfSpins % 2 === 1) next.isSwitch = !next.isSwitch;
        next.lastEvent = {
          type: 'STOMP',
          quality: 'CLEAN',
          trick: trickParts.join(' · ') || 'CLEAN AIR',
          points: earned,
          mult: next.flowMultiplier,
          impact,
          landedSwitch: next.isSwitch,
        };
      } else if (hadTrick) {
        // Sketchy revert scrubs speed & flow
        next.vx *= 0.42;
        next.vz *= 0.42;
        next.flowMultiplier = 1.0;
        next.lastEvent = {
          type: 'SKETCHY',
          quality: 'SKETCHY',
          trick: 'EDGE CATCH',
          points: 0,
          impact,
        };
      } else {
        next.lastEvent = { type: 'TOUCHDOWN', impact };
      }

      next.vy = 0;
      next.pitch = 0;
      next.spinAccumDeg = 0;
      next.flipAccumDeg = 0;
      next.airPoints = 0;
      next.activeGrab = null;
      next.grabPose = { pitch: 0, roll: 0, yaw: 0 };
      if (!hadTrick) next.flowMultiplier = Math.max(1.0, next.flowMultiplier * 0.92);
    }
  } else if (!next.isGrinding) {
    // ── Ground Carving & Tail-Whip Slashing Physics ──
    const targetTurn = (left ? 1 : 0) - (right ? 1 : 0);
    const turnSpeed = 2.75 * (down ? 1.25 : 1.0);
    next.turnRate += (targetTurn * turnSpeed - next.turnRate) * Math.min(1, dt * 8.5);
    next.heading += next.turnRate * dt;

    // Recover pitch smoothly on snow
    next.pitch = normalizeAngleDiff(next.pitch) * Math.max(0, 1 - dt * 12);

    const fwdX = Math.sin(next.heading);
    const fwdZ = Math.cos(next.heading);

    // Downhill gravity projection along slope normal (for n = (-dh/dx, 1, -dh/dz), +n.xz points downhill!)
    const gravAccel = 34.0;
    next.vx += n.x * gravAccel * dt;
    next.vz += n.z * gravAccel * dt;

    // Tucking pumps extra downhill speed
    if (up) {
      next.vx += fwdX * 13.5 * dt;
      next.vz += fwdZ * 13.5 * dt;
    }

    // Separate heading vs velocity for real edge-carve vs powder-slash feel
    const curSpeed = Math.hypot(next.vx, next.vz);
    if (curSpeed > 0.2) {
      const vnX = next.vx / curSpeed;
      const vnZ = next.vz / curSpeed;
      const alignment = Math.abs(vnX * fwdX + vnZ * fwdZ);
      const skid = 1 - alignment;
      next.carveAngle = Math.acos(Math.max(-1, Math.min(1, alignment)));

      // Carve edge bites hard into snow and bends trajectory smoothly
      const edgeGrip = (down ? 8.2 : 5.8) * dt;
      const idealVx = fwdX * curSpeed;
      const idealVz = fwdZ * curSpeed;
      next.vx += (idealVx - next.vx) * Math.min(1, edgeGrip);
      next.vz += (idealVz - next.vz) * Math.min(1, edgeGrip);

      // Braking/skid scrub + aerodynamic drag
      const drag = (up ? 0.14 : 0.28) + (down ? 1.35 : 0) + skid * 1.15;
      const damp = Math.max(0, 1 - drag * dt);
      next.vx *= damp;
      next.vz *= damp;

      // Dynamic lean & rooster-tail powder slash intensity
      const targetLean = -next.turnRate * Math.min(1.0, curSpeed / 22) * 0.44;
      next.leanAngle += (targetLean - next.leanAngle) * Math.min(1, dt * 10);
      next.slashIntensity = Math.min(1.5, skid * 3.8 + (Math.abs(next.turnRate) * curSpeed) / 48 + (down ? 0.85 : 0));
    } else {
      next.slashIntensity = 0;
      next.leanAngle *= 0.9;
    }

    // Clamp terminal velocity (~165 km/h max)
    const speedAfter = Math.hypot(next.vx, next.vz);
    const maxSpeed = 46.0;
    if (speedAfter > maxSpeed) {
      next.vx = (next.vx / speedAfter) * maxSpeed;
      next.vz = (next.vz / speedAfter) * maxSpeed;
    }
    next.speed = Math.min(speedAfter, maxSpeed);

    // Gentle carving flow points + Ground Nose/Tail Butter Presses (Shift + W/S!)
    if (grab && next.speed > 5 && (up || down)) {
      const targetTilt = up ? 0.34 : -0.34;
      next.butterTilt += (targetTilt - next.butterTilt) * Math.min(1, dt * 12);
      next.butterType = up ? 'NOSE PRESS' : 'TAIL PRESS';
      next.boardFlex = up ? 0.55 : -0.55;
      const spinning = left || right;
      const rate = spinning ? 260 : 180;
      next.score += Math.round(rate * dt * next.flowMultiplier);
      next.flowMultiplier = Math.min(8.0, next.flowMultiplier + dt * (spinning ? 0.85 : 0.45));
      if (spinning) next.butterType = up ? 'NOSE BUTTER SPIN' : 'TAIL BUTTER SPIN';
    } else {
      next.butterType = null;
      next.butterTilt *= Math.max(0, 1 - dt * 10);
      if (next.slashIntensity > 0.45 && next.speed > 10) {
        next.score += Math.round(next.slashIntensity * 14 * dt * next.flowMultiplier);
      }
    }

    // Launch naturally off sharp kicker lips / cliffs
    const prevGround = groundY;
    next.x += next.vx * dt;
    next.z += next.vz * dt;
    const nextGround = terrainFn.getHeight(next.x, next.z);
    const slopeVy = (nextGround - prevGround) / dt;

    if (nextGround < prevGround - 0.85 && next.speed > 12) {
      next.isAirborne = true;
      next.vy = Math.max(-4, Math.min(14, slopeVy * 0.55));
      next.y = prevGround + 0.1;
      next.airTime = 0;
    } else {
      next.y = nextGround;
      next.vy = Math.max(-8, Math.min(18, slopeVy));
    }
    return next;
  }

  // Advance horizontal motion during air / grind
  next.x += next.vx * dt;
  next.z += next.vz * dt;
  next.speed = Math.hypot(next.vx, next.vz);

  return next;
}

// ── Optional Backcountry Snowbike (Timbersled / SnowMX 450cc) Physics & Moto Freestyle Tricks ──
export const MOTO_TRICKS = {
  NEUTRAL: { name: 'MOTO WHIP', mult: 2.0, pts: 520 },
  LEFT:    { name: 'NAC-NAC', mult: 2.4, pts: 640 },
  RIGHT:   { name: 'CAN-CAN', mult: 2.3, pts: 600 },
  UP:      { name: 'SUPERMAN SEAT GRAB', mult: 3.0, pts: 820 },
  DOWN:    { name: 'HEEL CLICKER', mult: 2.6, pts: 700 },
};

export function stepSnowbikePhysics(state, input, terrainFn, dtRaw = 0.016) {
  const dt = Math.max(0.001, Math.min(dtRaw, 0.05));
  const next = { ...state, lastEvent: null };

  const left = Boolean(input.left);
  const right = Boolean(input.right);
  const up = Boolean(input.forward);
  const down = Boolean(input.backward);
  const jump = Boolean(input.jump);
  const grab = Boolean(input.grab);

  const groundY = terrainFn.getHeight(next.x, next.z);
  const n = terrainFn.getNormal(next.x, next.z);
  next.boardFlex *= Math.max(0, 1 - dt * 7);

  // Suspension preload & rear-track wheelie pop
  if (jump && !next.isAirborne) {
    next.popCharge = Math.min(1.0, next.popCharge + dt * 2.4);
  } else if (!jump && next.wasJumpHeld && !next.isAirborne) {
    const popImpulse = 13.5 + next.popCharge * 13.5;
    next.vy = Math.max(next.vy, 0) + popImpulse;
    next.isAirborne = true;
    next.y = groundY + 0.55;
    next.popCharge = 0;
    next.airTime = 0;
    next.lastEvent = { type: 'POP', impulse: popImpulse };
  }
  next.wasJumpHeld = jump;

  if (next.isAirborne) {
    next.airTime += dt;
    next.vy -= 27.5 * dt;
    next.y += next.vy * dt;
    next.slashIntensity *= 0.85;
    next.leanAngle *= 0.92;

    if (left || right) {
      const spinDelta = (left ? 1 : -1) * 3.8 * dt;
      next.heading += spinDelta;
      next.spinAccumDeg += Math.abs(spinDelta) * (180 / Math.PI);
      next.airPoints += dt * 360;
      next.flowMultiplier = Math.min(8.0, next.flowMultiplier + dt * 0.95);
    }
    if ((up || down) && next.airTime > 0.16) {
      const flipDelta = (up ? 5.2 : -5.2) * dt;
      next.pitch += flipDelta;
      next.flipAccumDeg += Math.abs(flipDelta) * (180 / Math.PI);
      next.airPoints += dt * 420;
      next.flowMultiplier = Math.min(8.0, next.flowMultiplier + dt * 1.05);
    }
    if (grab) {
      const key = left ? 'LEFT' : right ? 'RIGHT' : up ? 'UP' : down ? 'DOWN' : 'NEUTRAL';
      const tDef = MOTO_TRICKS[key];
      next.activeGrab = tDef.name;
      next.airPoints += dt * tDef.pts;
      next.flowMultiplier = Math.min(8.0, next.flowMultiplier + dt * tDef.mult * 0.65);
    }

    if (next.y <= groundY + 0.08) {
      next.y = groundY;
      next.isAirborne = false;
      const flipErrorDeg = Math.abs(normalizeAngleDiff(next.pitch)) * (180 / Math.PI);
      const impact = Math.min(1.6, Math.abs(next.vy) / 18);
      const spins = Math.floor(next.spinAccumDeg / 180) * 180;
      const flips = Math.floor(next.flipAccumDeg / 300);
      const parts = [];
      if (next.activeGrab) parts.push(next.activeGrab);
      if (flips >= 1) parts.push(flips >= 2 ? 'DOUBLE BACKFLIP' : 'MOTO BACKFLIP');
      if (spins >= 180) parts.push(`${spins}°`);
      const hadTrick = parts.length > 0 || next.airPoints > 90;

      if (hadTrick && flipErrorDeg <= 36) {
        const earned = Math.round(next.airPoints * next.flowMultiplier * 1.45);
        next.score += earned;
        next.lastEvent = { type: 'STOMP', quality: 'PERFECT', trick: parts.join(' · ') || 'BIG MOTO AIR', points: earned, mult: next.flowMultiplier, impact };
      } else if (hadTrick) {
        const earned = Math.round(next.airPoints * next.flowMultiplier);
        next.score += earned;
        next.lastEvent = { type: 'STOMP', quality: 'CLEAN', trick: parts.join(' · ') || 'CLEAN AIR', points: earned, mult: next.flowMultiplier, impact };
      } else {
        next.lastEvent = { type: 'TOUCHDOWN', impact };
      }

      next.vy = 0;
      next.pitch = 0;
      next.spinAccumDeg = 0;
      next.flipAccumDeg = 0;
      next.airPoints = 0;
      next.activeGrab = null;
    }
  } else {
    // 450cc Motorized Snowbike Drive — Climbs uphill effortlessly OR rips 187 km/h downhill!
    const targetTurn = (left ? 1 : 0) - (right ? 1 : 0);
    next.turnRate += (targetTurn * 2.4 - next.turnRate) * Math.min(1, dt * 8.5);
    next.heading += next.turnRate * dt;
    next.pitch = normalizeAngleDiff(next.pitch) * Math.max(0, 1 - dt * 12);

    const fwdX = Math.sin(next.heading);
    const fwdZ = Math.cos(next.heading);

    // Downhill gravity still pulls along slope (+n.xz points downhill)
    next.vx += n.x * 26.0 * dt;
    next.vz += n.z * 26.0 * dt;

    // 450cc paddle-track engine thrust overcomes steep slopes!
    if (up) {
      next.vx += fwdX * 42.0 * dt;
      next.vz += fwdZ * 42.0 * dt;
    } else if (down) {
      next.vx -= fwdX * 26.0 * dt;
      next.vz -= fwdZ * 26.0 * dt;
    }

    const curSpeed = Math.hypot(next.vx, next.vz);
    if (curSpeed > 0.2) {
      const vnX = next.vx / curSpeed;
      const vnZ = next.vz / curSpeed;
      const alignment = Math.abs(vnX * fwdX + vnZ * fwdZ);
      const skid = 1 - alignment;
      const grip = 7.4 * dt;
      const dirSign = (vnX * fwdX + vnZ * fwdZ) >= 0 ? 1 : -1;
      next.vx += (fwdX * curSpeed * dirSign - next.vx) * Math.min(1, grip);
      next.vz += (fwdZ * curSpeed * dirSign - next.vz) * Math.min(1, grip);

      const drag = (up ? 0.35 : 0.72) + skid * 0.9;
      const damp = Math.max(0, 1 - drag * dt);
      next.vx *= damp;
      next.vz *= damp;

      const targetLean = -next.turnRate * Math.min(1.0, curSpeed / 20) * 0.54;
      next.leanAngle += (targetLean - next.leanAngle) * Math.min(1, dt * 9.5);
      next.slashIntensity = Math.min(1.4, skid * 3.2 + (Math.abs(next.turnRate) * curSpeed) / 48 + (down ? 0.7 : 0));
    } else {
      next.slashIntensity = 0;
      next.leanAngle *= 0.9;
    }

    const speedAfter = Math.hypot(next.vx, next.vz);
    const maxSpeed = 52.0; // ~187 km/h 450cc peak!
    if (speedAfter > maxSpeed) {
      next.vx = (next.vx / speedAfter) * maxSpeed;
      next.vz = (next.vz / speedAfter) * maxSpeed;
    }
    next.speed = Math.min(speedAfter, maxSpeed);

    const prevGround = groundY;
    next.x += next.vx * dt;
    next.z += next.vz * dt;
    const nextGround = terrainFn.getHeight(next.x, next.z);
    const slopeVy = (nextGround - prevGround) / dt;

    if (nextGround < prevGround - 0.95 && next.speed > 13) {
      next.isAirborne = true;
      next.vy = Math.max(-3, Math.min(15, slopeVy * 0.6));
      next.y = prevGround + 0.1;
      next.airTime = 0;
    } else {
      next.y = nextGround;
      next.vy = Math.max(-8, Math.min(18, slopeVy));
    }
    return next;
  }

  next.x += next.vx * dt;
  next.z += next.vz * dt;
  next.speed = Math.hypot(next.vx, next.vz);
  return next;
}
