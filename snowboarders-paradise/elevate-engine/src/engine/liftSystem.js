// Pure Alpine Lift Network Simulation (Zero DOM/Three deps — Node-safe)
// Supports: Quad Chairlift, Panorama Glass Gondola, High-Span Peak Aerial Tram, and Surface Glacier T-Bar.
// Riders can board any lift and jump out mid-air at any time with their snowboard strapped on!

export const LIFT_TYPES = {
  CHAIRLIFT: {
    id: 'CHAIRLIFT',
    label: 'QUAD CHAIRLIFT',
    x: 44,
    laneOffset: 2.8,
    zMin: -760,
    zMax: 840,
    heightAboveSnow: 11.5,
    speed: 26,
    carrierCount: 14,
    seatOffsetY: -2.05,
    isSurface: false,
    poseMode: 'LIFT_SEAT',
  },
  GONDOLA: {
    id: 'GONDOLA',
    label: 'PANORAMA GONDOLA',
    x: -44,
    laneOffset: -2.8,
    zMin: -760,
    zMax: 840,
    heightAboveSnow: 15.5,
    speed: 32,
    carrierCount: 10,
    seatOffsetY: -2.45,
    isSurface: false,
    poseMode: 'LIFT_SEAT',
  },
  TRAM: {
    id: 'TRAM',
    label: 'PEAK AERIAL TRAM',
    x: 22,
    laneOffset: 0,
    zMin: -740,
    zMax: 860,
    heightAboveSnow: 26.0,
    speed: 38,
    carrierCount: 2,
    seatOffsetY: -3.2,
    isSurface: false,
    poseMode: 'LIFT_SEAT',
  },
  TBAR: {
    id: 'TBAR',
    label: 'GLACIER T-BAR',
    x: -24,
    laneOffset: 0,
    zMin: -180,
    zMax: 790,
    heightAboveSnow: 5.5,
    speed: 22,
    carrierCount: 12,
    seatOffsetY: -5.5,
    isSurface: true,
    poseMode: 'LIFT_TBAR',
  },
};

export const LIFT_ORDER = ['CHAIRLIFT', 'GONDOLA', 'TRAM', 'TBAR'];

export function getNextLiftType(currentTypeId = 'CHAIRLIFT') {
  const idx = LIFT_ORDER.indexOf(String(currentTypeId || '').toUpperCase());
  return LIFT_ORDER[(idx + 1) % LIFT_ORDER.length];
}

export function createLiftSystem(getHeightFn) {
  const carriersByType = {};
  const allCarriers = [];

  function syncCarrierTransform(c) {
    const def = LIFT_TYPES[c.type];
    const span = def.zMax - def.zMin;
    const z = def.zMin + c.t * span;
    const laneSign = def.id === 'TRAM' ? 0 : (c.dir > 0 ? 1 : -1);
    const x = def.x + (def.laneOffset !== 0 ? Math.abs(def.laneOffset) * laneSign : 0);
    const groundY = getHeightFn(x, z);
    const cableY = groundY + def.heightAboveSnow;
    c.x = x;
    c.y = cableY;
    c.z = z;
    c.seatY = def.isSurface ? groundY : cableY + def.seatOffsetY;
  }

  LIFT_ORDER.forEach((typeId) => {
    const def = LIFT_TYPES[typeId];
    const list = [];
    for (let i = 0; i < def.carrierCount; i++) {
      const isTram = typeId === 'TRAM';
      const carrier = {
        id: `${typeId}_${i}`,
        type: typeId,
        t: isTram ? (i === 0 ? 0.18 : 0.82) : i / def.carrierCount,
        dir: isTram ? (i === 0 ? 1 : -1) : (i % 2 === 0 ? 1 : -1),
        x: def.x,
        y: 0,
        z: def.zMin,
        seatY: 0,
      };
      syncCarrierTransform(carrier);
      list.push(carrier);
      allCarriers.push(carrier);
    }
    carriersByType[typeId] = list;
  });

  function step(dtRaw = 0.016, boostActive = false, activeRide = null) {
    const dt = Math.max(0, Math.min(0.1, dtRaw));
    for (let i = 0; i < allCarriers.length; i++) {
      const c = allCarriers[i];
      const def = LIFT_TYPES[c.type];
      const span = Math.max(1, def.zMax - def.zMin);
      const isPlayerCarrier = Boolean(activeRide && activeRide.carrierId === c.id);
      const spdMult = isPlayerCarrier && boostActive ? 1.9 : 1.0;
      const stepT = (def.speed * spdMult * dt) / span;

      if (c.type === 'TRAM') {
        c.t += stepT * c.dir;
        if (c.t >= 1) {
          c.t = 1;
          c.dir = -1;
        } else if (c.t <= 0) {
          c.t = 0;
          c.dir = 1;
        }
      } else {
        c.t = (c.t + stepT) % 1;
      }
      syncCarrierTransform(c);
    }
  }

  function findNearestBoardableCarrier(px, pz, maxDist = 18) {
    let best = null;
    let bestDist = maxDist;
    for (let i = 0; i < allCarriers.length; i++) {
      const c = allCarriers[i];
      if (c.type !== 'TRAM' && c.dir <= 0) continue;
      const d = Math.hypot(c.x - px, c.z - pz);
      if (d < bestDist) {
        bestDist = d;
        best = { carrier: c, liftDef: LIFT_TYPES[c.type], dist: d };
      }
    }
    if (best) return best;

    // Also allow boarding when standing within 20m of any lower boarding station
    for (const typeId of LIFT_ORDER) {
      const def = LIFT_TYPES[typeId];
      const dStation = Math.hypot(def.x - px, def.zMin - pz);
      if (dStation <= 20) {
        const list = carriersByType[typeId];
        let nearest = list[0];
        let minZ = Infinity;
        for (const c of list) {
          if (c.type !== 'TRAM' && c.dir <= 0) continue;
          const dz = Math.abs(c.z - def.zMin);
          if (dz < minZ) {
            minZ = dz;
            nearest = c;
          }
        }
        return { carrier: nearest, liftDef: def, dist: dStation };
      }
    }
    return null;
  }

  function boardLiftByType(typeId = 'CHAIRLIFT', currentZ = -700) {
    const id = LIFT_TYPES[String(typeId || '').toUpperCase()] ? String(typeId).toUpperCase() : 'CHAIRLIFT';
    const def = LIFT_TYPES[id];
    const span = def.zMax - def.zMin;
    const clampedZ = Math.max(def.zMin + 30, Math.min(def.zMax - 120, currentZ));
    const list = carriersByType[id];

    let chosen = list.find((c) => c.type === 'TRAM' || c.dir > 0) || list[0];
    let bestDz = Infinity;
    for (const c of list) {
      if (c.type !== 'TRAM' && c.dir <= 0) continue;
      const dz = Math.abs(c.z - clampedZ);
      if (dz < bestDz) {
        bestDz = dz;
        chosen = c;
      }
    }
    // Snap chosen uphill carrier right near rider elevation so boarding feels instant & uphill
    chosen.dir = 1;
    chosen.t = Math.max(0.02, Math.min(0.92, (clampedZ - def.zMin) / span));
    syncCarrierTransform(chosen);

    return {
      active: true,
      liftId: id,
      carrierId: chosen.id,
      carrier: chosen,
      liftDef: def,
    };
  }

  function getRidePose(activeRide) {
    if (!activeRide || !activeRide.carrier) return null;
    const c = activeRide.carrier;
    const def = activeRide.liftDef || LIFT_TYPES[c.type];
    const groundY = getHeightFn(c.x, c.z);
    const altitudeAboveSnow = Math.max(0, c.seatY - groundY);
    return {
      x: c.x,
      y: c.seatY,
      z: c.z,
      heading: 0, // Facing uphill (+Z)
      altitudeAboveSnow,
      progress01: Math.max(0, Math.min(1, c.t)),
      atSummit: c.t >= 0.985 && c.dir > 0,
      liftDef: def,
      carrier: c,
    };
  }

  function bailFromLift(activeRide, shredState, terrainHeightFn = getHeightFn) {
    const pose = getRidePose(activeRide);
    if (!pose) {
      return { shred: shredState, dropHeight: 0, liftLabel: '' };
    }
    const gY = terrainHeightFn(pose.x, pose.z);
    const inwardX = pose.x > 0 ? -7.5 : 7.5;
    const dropHeight = Math.max(0, pose.y - gY);
    const nextShred = {
      ...shredState,
      x: pose.x,
      y: Math.max(gY + 0.65, pose.y),
      z: pose.z,
      vx: inwardX,
      vy: pose.liftDef.isSurface ? 8.5 : 5.8,
      vz: -16.5,
      speed: Math.hypot(inwardX, -16.5),
      heading: Math.PI, // Facing downhill (-Z)
      pitch: 0,
      isAirborne: true,
      isGrinding: false,
      popCharge: 0,
      airTime: 0,
      airPoints: pose.liftDef.isSurface ? 250 : 600,
      butterType: null,
      butterTilt: 0,
      lastEvent: null,
    };
    return {
      shred: nextShred,
      dropHeight,
      liftLabel: pose.liftDef.label,
    };
  }

  return {
    step,
    findNearestBoardableCarrier,
    boardLiftByType,
    getRidePose,
    bailFromLift,
    getAllCarriers: () => allCarriers,
    getCarriersByType: (id) => carriersByType[id] || [],
  };
}
