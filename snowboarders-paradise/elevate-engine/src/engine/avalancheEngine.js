// Pure Dynamic Avalanche Escape Simulation Engine (Zero DOM/Three deps — Node-safe)
// Rolling canyon-wide powder wall that buries hostile skiers/patrol and lets snowboarders surf the crest!

export function createAvalancheState() {
  return {
    active: false,
    frontZ: 930,
    speed: 24,
    maxSpeed: 36,
    width: 150,
    height: 28,
    elapsed: 0,
    buriedCount: 0,
    survived: false,
    marginMeters: 999,
  };
}

export function startAvalanche(startZ = 920) {
  return {
    active: true,
    frontZ: startZ,
    speed: 25,
    maxSpeed: 36,
    width: 150,
    height: 28,
    elapsed: 0,
    buriedCount: 0,
    survived: false,
    marginMeters: 999,
  };
}

export function stepAvalanche(state, playerPos, npcs = [], dtRaw = 0.016) {
  if (!state || !state.active) {
    return { state, caughtNpcs: [], playerCrested: false, survivedNow: false };
  }
  const dt = Math.max(0, Math.min(0.1, dtRaw));
  const next = { ...state };
  next.elapsed = +(next.elapsed + dt).toFixed(4);
  next.speed = Math.min(next.maxSpeed, +(next.speed + dt * 0.65).toFixed(3));
  next.frontZ = +(next.frontZ - next.speed * dt).toFixed(3);
  next.marginMeters = +(next.frontZ - (playerPos?.z ?? 0)).toFixed(1);

  const caughtNpcs = [];
  const halfW = next.width * 0.5;
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (!n || n.knockedOut || n.faction === 'RIDER') continue;
    if (n.z >= next.frontZ - 6 && Math.abs(n.x) <= halfW) {
      caughtNpcs.push(n);
      next.buriedCount += 1;
    }
  }

  const playerCrested = Boolean(
    playerPos &&
    playerPos.z >= next.frontZ - 4 &&
    playerPos.z <= next.frontZ + 18 &&
    Math.abs(playerPos.x || 0) <= halfW
  );

  const reachedVillage = Boolean(playerPos && playerPos.z <= -730);
  const passedValley = next.frontZ <= -860;
  let survivedNow = false;
  if (reachedVillage || passedValley) {
    next.active = false;
    next.survived = true;
    survivedNow = true;
  }

  return { state: next, caughtNpcs, playerCrested, survivedNow };
}
