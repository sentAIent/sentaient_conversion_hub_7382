// ELEVATE: Shredders × Extreme Cinema × GTA Mountain Anarchy
// Ultra-light Vanilla Three.js Engine (Capacitor-ready for iOS & Android, instant WebGL2 on Desktop/Laptop)

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { getHeight, getNormal, WORLD_BOUNDS, getActiveZone, getNextZoneId } from './engine/noiseTerrain.js';
import { createShredState, stepShredPhysics, stepSnowbikePhysics } from './engine/shredPhysics.js';
import {
  createAnarchyState,
  toggleUnstrap,
  setWeapon,
  triggerAttack,
  triggerDodge,
  triggerParryStart,
  findLockTarget,
  findDownedTarget,
  resolveHit,
  registerHitLanded,
  tickAnarchy,
  HEAT_TIERS,
} from './engine/anarchyEngine.js';
import { createAlpineWorld, LIGHTING_PRESETS } from './engine/alpineWorld.js';
import { createCharacterRig, createGhostRig, createSnowboardMesh, createSnowbikeMesh, animateCharacterRig, BOARD_STYLES } from './engine/characterRig.js';
import { createParticleFX } from './engine/particleFX.js';
import { createAudioEngine } from './engine/audioEngine.js';
import { createNPCsAndVehicles } from './engine/npcAndVehicles.js';
import { createReplaySystem } from './engine/replaySystem.js';
import { SHOP_ITEMS, loadShopState, saveShopState, addBankPoints, buyOrEquipItem, getEquippedLoadout } from './engine/shopCatalog.js';
import { EVENT_MODES, EXTREME_GATES, getNextEventMode, createEventState, startEvent, stepEvent, createGhostRecorder } from './engine/eventEngine.js';
import { loadLeaderboards, saveLeaderboards, submitScore, loadBestGhost, saveBestGhost, mergeLeaderboards, encodeChallengeCode, decodeChallengeCode, syncLeaderboardsCloud } from './engine/leaderboardStore.js';
import { getNextLiftType } from './engine/liftSystem.js';
import { createAvalancheState, startAvalanche, stepAvalanche } from './engine/avalancheEngine.js';

// ── Adaptive Quality Tiering (Desktop Locked 60 FPS / Laptop High / Mobile 60fps) ──
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth <= 820;
const QUALITY = isMobile
  ? { label: 'MOBILE', dpr: Math.min(window.devicePixelRatio || 1, 1.25), shadow: 1024, bloom: false, particles: 700 }
  : (window.devicePixelRatio > 1.5
    ? { label: 'ULTRA', dpr: Math.min(window.devicePixelRatio, 1.5), shadow: 1024, bloom: true, particles: 1600 }
    : { label: 'HIGH', dpr: Math.min(window.devicePixelRatio || 1, 1.35), shadow: 1024, bloom: true, particles: 1300 });
let dynamicDpr = QUALITY.dpr;

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(dynamicDpr);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = LIGHTING_PRESETS[0].exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 22000);

// Post-processing (ACES + half-res UnrealBloomPass for locked 60 FPS + OutputPass)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth * 0.5)), Math.max(1, Math.floor(window.innerHeight * 0.5))),
  LIGHTING_PRESETS[0].bloomStrength,
  0.42,
  LIGHTING_PRESETS[0].bloomThreshold
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
if (QUALITY.bloom) composer.addPass(bloomPass);
composer.addPass(outputPass);

// World, FX, Audio & Entities
const world = createAlpineWorld(scene, renderer, QUALITY.shadow);
const fx = createParticleFX(scene, QUALITY.particles);
const audio = createAudioEngine();
const entities = createNPCsAndVehicles(scene);

// Player Sculpted Ultra-Baggy Core Freeride Rig (Bone/chalk oversized shell, obsidian drop-shoulders & baggy cargos)
let boardStyleIdx = 0;
const playerRig = createCharacterRig({
  jacketColor: 0xede9df,
  accentColor: 0x111827,
  pantsColor: 0x18181b,
  helmetColor: 0x0f172a,
  goggleColor: 0xf59e0b,
  isSkier: false,
  isPlayer: true,
  boardStyle: BOARD_STYLES[0],
});
scene.add(playerRig.root);

// Dropped snowboard planted upright in the powder when fighting with Fists / Ski Pole
let droppedBoard = createSnowboardMesh(BOARD_STYLES[0].topColor, BOARD_STYLES[0].accentColor, BOARD_STYLES[0]);
droppedBoard.visible = false;
scene.add(droppedBoard);

// Parked Snowbike when dismounting to brawl in Mountain Anarchy
let parkedSnowbike = createSnowbikeMesh(0x38bdf8);
parkedSnowbike.visible = false;
scene.add(parkedSnowbike);

// Translucent holographic Ghost Rider for Ghost Racing
const ghostRig = createGhostRig(BOARD_STYLES[0]);
scene.add(ghostRig.root);

// Optional riding equipment ('SNOWBOARD' default | 'SNOWBIKE' optional)
let equipment = 'SNOWBOARD';
let preferredStance = 'REGULAR';
let shopState = loadShopState();
let shopOpen = false;
let shopTab = 'kits';
let lastTrackedPoints = 0;
let lastButterType = null;
let lastShopSaveAt = 0;

// Extreme Pro Events, Leaderboards & Ghost Racing
let eventState = createEventState('FREERIDE');
let avalanche = createAvalancheState();
let lastAvalancheCrestAt = 0;
let leaderboards = loadLeaderboards();
let ranksOpen = false;
let rankTab = 'shred';
let ghostEnabled = true;
const ghostRecorder = createGhostRecorder(0.1);
let activeGhostData = loadBestGhost('CHUGACH');
let lastEventScoreRef = 0;
let lastAnarchyScoreSubmitted = 0;

// Extreme Photo Mode
let photoMode = false;
let photoOrbitYaw = 0.72;
let photoOrbitPitch = 0.25;
let photoDragging = false;
let photoLastX = 0;
let photoLastY = 0;

// Instant 360° Extreme Slow-Mo Replay buffer
const replay = createReplaySystem(360);
let replayOrbitYaw = 0.65;
let replayOrbitPitch = 0.28;
let replayDragging = false;
let replayLastX = 0;
let replayLastY = 0;

function applyEquippedLoadout() {
  const loadout = getEquippedLoadout(shopState);
  playerRig.applyLoadout(loadout);
  const st = BOARD_STYLES.find((b) => b.id === loadout.deck.id) || BOARD_STYLES[0];
  boardStyleIdx = BOARD_STYLES.indexOf(st);
  const boardVis = droppedBoard.visible;
  scene.remove(droppedBoard);
  droppedBoard = createSnowboardMesh(st.topColor, st.accentColor, st);
  droppedBoard.visible = boardVis;
  scene.add(droppedBoard);

  const bikeVis = parkedSnowbike.visible;
  scene.remove(parkedSnowbike);
  parkedSnowbike = createSnowbikeMesh(loadout.bike.color);
  parkedSnowbike.visible = bikeVis;
  scene.add(parkedSnowbike);
}
applyEquippedLoadout();

function cycleBoardStyle() {
  boardStyleIdx = (boardStyleIdx + 1) % BOARD_STYLES.length;
  const st = BOARD_STYLES[boardStyleIdx];
  playerRig.setBoardStyle(st);
  const vis = droppedBoard.visible;
  scene.remove(droppedBoard);
  droppedBoard = createSnowboardMesh(st.topColor, st.accentColor, st);
  droppedBoard.visible = vis;
  scene.add(droppedBoard);
  showCallout('DECK QUIVER', st.label, '', 1.25);
}

// Simulation State
let shred = createShredState(0, WORLD_BOUNDS.summitZ, getHeight(0, WORLD_BOUNDS.summitZ));
let anarchy = createAnarchyState();
let mountedSled = null;
let activeLiftRide = null;
let skyIdx = 0;
const CAM_MODES = ['FOLLOW', 'LOW GIMBAL', 'FPV DRONE'];
let camIdx = 0;

let swingTimer = 0;
let swingTotal = 0.3;
let swingKind = 'LIGHT';
let swingAnim = '';
let hitStopTimer = 0;
let combatSlowMoTimer = 0;
let screenShake = 0;
let calloutTimer = 0;
let brawlCamYaw = Math.PI;
let grabbedNpc = null;
let lockedNpc = null;

// 3D GTA Target Lock-On Reticle Ring beneath locked hostile NPC
const lockReticle = new THREE.Mesh(
  new THREE.RingGeometry(0.68, 0.92, 24),
  new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
);
lockReticle.rotation.x = -Math.PI / 2;
lockReticle.visible = false;
scene.add(lockReticle);
let timeElapsed = 0;
let lastFrame = performance.now();
let fpsAccum = 0;
let fpsFrames = 0;
let fpsValue = 60;

// Input State
const input = { left: false, right: false, forward: false, backward: false, jump: false, grab: false, block: false };
let queuedAttack = null;
let lastSnowballAt = 0;

// DOM Refs
const el = {
  zoneLabel: document.getElementById('zone-label'),
  zoneBtnLabel: document.getElementById('zone-btn-label'),
  liftHud: document.getElementById('lift-hud'),
  liftName: document.getElementById('lift-name'),
  liftStats: document.getElementById('lift-stats'),
  btnLift: document.getElementById('btn-lift'),
  eventBtnLabel: document.getElementById('event-btn-label'),
  eventHud: document.getElementById('event-hud'),
  eventModeLbl: document.getElementById('event-mode-lbl'),
  eventTimer: document.getElementById('event-timer'),
  eventProgress: document.getElementById('event-progress'),
  eventScore: document.getElementById('event-score'),
  bossBar: document.getElementById('boss-bar'),
  bossFill: document.getElementById('boss-fill'),
  bossHpText: document.getElementById('boss-hp-text'),
  btnMusic: document.getElementById('btn-music'),
  btnPhoto: document.getElementById('btn-photo'),
  photoBar: document.getElementById('photo-bar'),
  photoFov: document.getElementById('photo-fov'),
  photoSun: document.getElementById('photo-sun'),
  photoHudToggle: document.getElementById('photo-hud-toggle'),
  ranksModal: document.getElementById('ranks-modal'),
  ranksZoneLbl: document.getElementById('ranks-zone-lbl'),
  ranksList: document.getElementById('ranks-list'),
  ranksSyncBadge: document.getElementById('ranks-sync-badge'),
  ranksShareMsg: document.getElementById('ranks-share-msg'),
  avalancheHud: document.getElementById('avalanche-hud'),
  avMargin: document.getElementById('av-margin'),
  avBuried: document.getElementById('av-buried'),
  rankTabs: Array.from(document.querySelectorAll('.rank-tab')),
  btnGhostToggle: document.getElementById('btn-ghost-toggle'),
  skyLabel: document.getElementById('sky-label'),
  btnEquip: document.getElementById('btn-equip'),
  equipLabel: document.getElementById('equip-label'),
  camLabel: document.getElementById('cam-label'),
  btnReplay: document.getElementById('btn-replay'),
  replayBar: document.getElementById('replay-bar'),
  replayPlay: document.getElementById('replay-play'),
  replayScrubber: document.getElementById('replay-scrubber'),
  replaySpds: Array.from(document.querySelectorAll('.replay-spd')),
  shopModal: document.getElementById('shop-modal'),
  shopBank: document.getElementById('shop-bank'),
  shopGrid: document.getElementById('shop-grid'),
  shopTabs: Array.from(document.querySelectorAll('.shop-tab')),
  unstrapLabel: document.getElementById('unstrap-label'),
  btnUnstrap: document.getElementById('btn-unstrap'),
  wantedPanel: document.getElementById('wanted-panel'),
  stars: Array.from(document.querySelectorAll('#stars-row .star')),
  heatTier: document.getElementById('heat-tier'),
  anarchyScore: document.getElementById('anarchy-score-val'),
  koStreak: document.getElementById('ko-streak-badge'),
  callout: document.getElementById('center-callout'),
  calloutKicker: document.getElementById('callout-kicker'),
  calloutTitle: document.getElementById('callout-title'),
  calloutSub: document.getElementById('callout-sub'),
  popWrap: document.getElementById('pop-meter-wrap'),
  popFill: document.getElementById('pop-meter-fill'),
  brawlFeed: document.getElementById('brawl-feed'),
  speed: document.getElementById('hud-speed'),
  score: document.getElementById('hud-score'),
  mult: document.getElementById('hud-mult'),
  ko: document.getElementById('hud-ko'),
  controlsRide: document.getElementById('controls-ride'),
  controlsFight: document.getElementById('controls-fight'),
  perfBadge: document.getElementById('perf-badge'),
  anarchyHud: document.getElementById('anarchy-hud'),
  hpFill: document.getElementById('hp-fill'),
  hpText: document.getElementById('hp-text'),
  stamFill: document.getElementById('stam-fill'),
  stamText: document.getElementById('stam-text'),
  rageFill: document.getElementById('rage-fill'),
  rageText: document.getElementById('rage-text'),
  weaponBtns: Array.from(document.querySelectorAll('.weapon-btn')),
  btnGrapple: document.getElementById('btn-grapple'),
  btnFinisher: document.getElementById('btn-finisher'),
  hijackPrompt: document.getElementById('hijack-prompt'),
  wastedOverlay: document.getElementById('wasted-overlay'),
  wastedTimer: document.getElementById('wasted-timer'),
  flash: document.getElementById('screen-flash'),
};

function flashScreen(color = 'rgba(255,255,255,0.28)', dur = 160) {
  el.flash.style.background = color;
  el.flash.style.opacity = '1';
  setTimeout(() => { el.flash.style.opacity = '0'; }, dur);
}

function showCallout(kicker, title, sub = '', dur = 1.65) {
  el.calloutKicker.textContent = kicker;
  el.calloutTitle.textContent = title;
  el.calloutSub.textContent = sub;
  el.callout.classList.remove('hidden');
  calloutTimer = dur;
}

function shortSkyLabel(label) {
  return String(label || 'GOLDEN')
    .replace('EXTREME ', '')
    .replace(' 4K', '')
    .replace('STORM ', '')
    .replace('NORTHERN ', '');
}

function cycleLighting() {
  skyIdx = (skyIdx + 1) % LIGHTING_PRESETS.length;
  const p = LIGHTING_PRESETS[skyIdx];
  world.applyLightingPreset(p);
  bloomPass.strength = p.bloomStrength;
  bloomPass.threshold = p.bloomThreshold;
  el.skyLabel.textContent = `${shortSkyLabel(p.label)} [L]`;
  showCallout('CINEMA GRADE', p.label, '', 1.2);
}

function cycleCamera() {
  camIdx = (camIdx + 1) % CAM_MODES.length;
  if (el.camLabel) el.camLabel.textContent = `${CAM_MODES[camIdx]} [C]`;
  showCallout('CAMERA', CAM_MODES[camIdx], '', 0.9);
}

function formatMMSS(sec) {
  const s = Math.max(0, Math.ceil(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function startEventMode(modeId) {
  const targetMode = modeId || getNextEventMode(eventState.mode);
  if (replay.isActive()) exitReplay();
  if (photoMode) togglePhotoMode(false);
  if (targetMode === 'SUPERPIPE_JAM' && getActiveZone().id !== 'ASPEN_PARK') {
    switchZone('ASPEN_PARK');
  } else if (targetMode === 'EXTREME_RUN' && getActiveZone().id === 'ASPEN_PARK') {
    switchZone('CHUGACH');
  }
  eventState = startEvent(targetMode);
  lastEventScoreRef = shred.score;
  ghostRecorder.reset();
  activeGhostData = loadBestGhost(getActiveZone().id);
  if (el.eventBtnLabel) el.eventBtnLabel.textContent = `${EVENT_MODES[eventState.mode].shortLabel} [N]`;

  if (eventState.active) {
    if (anarchy.isUnstrapped) anarchy = toggleUnstrap(anarchy, shred, shred.heading);
    if (eventState.mode === 'AVALANCHE') {
      if (getActiveZone().id !== 'CHUGACH') switchZone('CHUGACH');
      avalanche = startAvalanche(920);
      eventState = startEvent('AVALANCHE');
      shred = createShredState(0, 850, getHeight(0, 850));
      shred.stance = preferredStance;
      camPosInit = false;
      world.setEventGates([], 0);
      audio.playSlam();
      showCallout('🏔️ AVALANCHE!', 'OUTRUN THE WALL!', 'Reach Base Village alive!', 2.4);
    } else {
      avalanche = createAvalancheState();
      shred = createShredState(0, eventState.mode === 'SUPERPIPE_JAM' ? 545 : WORLD_BOUNDS.summitZ, getHeight(0, eventState.mode === 'SUPERPIPE_JAM' ? 545 : WORLD_BOUNDS.summitZ));
      shred.stance = preferredStance;
      camPosInit = false;
      world.setEventGates(eventState.mode === 'EXTREME_RUN' ? EXTREME_GATES : [], 0);
      audio.playCrowdCheer();
      showCallout('PRO EVENT', EVENT_MODES[eventState.mode].label, eventState.mode === 'EXTREME_RUN' ? 'Hit all 6 Gates before time runs out!' : 'Send the 22ft Superpipe · 1.5× Hype!', 2.1);
    }
  } else {
    avalanche = createAvalancheState();
    world.setEventGates([], 0);
    ghostRig.root.visible = false;
    showCallout('MODE', 'FREERIDE', 'Explore the mountain!', 1.2);
  }
  syncHUD();
}

function triggerAvalanche() {
  startEventMode('AVALANCHE');
}

function throwNearestProp() {
  if (!anarchy.isUnstrapped) return false;
  const p = entities.findNearestProp(shred.x, shred.z, 4.8);
  if (!p) return false;
  const dir = lockedNpc
    ? { x: lockedNpc.x - shred.x, z: lockedNpc.z - shred.z }
    : { x: Math.sin(shred.heading), z: Math.cos(shred.heading) };
  const len = Math.hypot(dir.x, dir.z) || 1;
  entities.throwProp(p, { x: shred.x, y: shred.y, z: shred.z }, dir.x / len, dir.z / len, fx, audio);
  showCallout('PROP THROW', p.kind, 'INCOMING!', 1.0);
  return true;
}

function renderRanks() {
  const z = getActiveZone();
  el.ranksZoneLbl.textContent = z.label;
  el.btnGhostToggle.textContent = ghostEnabled ? '👻 GHOST: ON' : '👻 GHOST: OFF';
  el.rankTabs.forEach((t) => t.classList.toggle('active', t.dataset.rankTab === rankTab));
  const list = leaderboards[z.id]?.[rankTab] || [];
  el.ranksList.innerHTML = list.map((entry, idx) => `
    <div class="rank-row ${entry.name === 'YOU' ? 'rank-you' : ''}">
      <span class="rank-num">#${idx + 1}</span>
      <span class="rank-name">${entry.name}</span>
      <span class="rank-detail">${entry.detail || ''}</span>
      <span class="rank-score">${Number(entry.score || 0).toLocaleString()}</span>
    </div>
  `).join('');
}

function toggleRanks(forceState) {
  ranksOpen = typeof forceState === 'boolean' ? forceState : !ranksOpen;
  el.ranksModal.classList.toggle('hidden', !ranksOpen);
  if (ranksOpen) renderRanks();
}

function toggleGhost() {
  ghostEnabled = !ghostEnabled;
  if (!ghostEnabled) ghostRig.root.visible = false;
  if (ranksOpen) renderRanks();
  showCallout('GHOST RACING', ghostEnabled ? 'ENABLED' : 'HIDDEN', '', 1.0);
}

function toggleMusic() {
  const on = audio.toggleMusic();
  el.btnMusic.classList.toggle('active', on);
  showCallout('SOUNDTRACK', on ? 'ON · 118 BPM' : 'MUTED', 'Extreme Freeride Synth', 1.1);
}

function togglePhotoMode(forceState) {
  photoMode = typeof forceState === 'boolean' ? forceState : !photoMode;
  document.body.classList.toggle('photo-mode', photoMode);
  document.body.classList.remove('photo-hud-hidden');
  el.photoBar.classList.toggle('hidden', !photoMode);
  el.btnPhoto.classList.toggle('active', photoMode);
  if (photoMode) {
    if (replay.isActive()) exitReplay();
    photoOrbitYaw = shred.heading + 0.65;
    photoOrbitPitch = 0.25;
    el.photoFov.value = String(Math.round(camera.fov));
    el.photoSun.value = String(Math.round(world.getCurrentPreset().azimuth));
    showCallout('EXTREME PHOTO', 'DRAG TO ORBIT', '', 0.8);
  } else {
    camera.fov = 60;
    camera.updateProjectionMatrix();
    camPosInit = false;
  }
}

function snapPhotoPNG() {
  try {
    composer.render();
    const link = document.createElement('a');
    link.download = `elevate-${getActiveZone().id.toLowerCase()}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    audio.playPop();
  } catch {}
}

function switchZone(zoneId) {
  const nextId = zoneId || getNextZoneId();
  world.rebuildForZone(nextId);
  entities.resetForZone();
  const z = getActiveZone();
  if (el.zoneLabel) el.zoneLabel.textContent = z.label;
  if (el.zoneBtnLabel) el.zoneBtnLabel.textContent = `${z.shortLabel} [Z]`;
  activeGhostData = loadBestGhost(z.id);
  world.setEventGates([], 0);
  if (eventState.active) {
    eventState = createEventState('FREERIDE');
    if (el.eventBtnLabel) el.eventBtnLabel.textContent = 'EVENT [N]';
  }
  if (mountedSled) { mountedSled.mounted = false; mountedSled = null; }
  if (activeLiftRide) { activeLiftRide = null; el.liftHud.classList.add('hidden'); el.btnLift.classList.remove('active'); }
  if (replay.isActive()) exitReplay();
  shred = createShredState(0, WORLD_BOUNDS.summitZ, getHeight(0, WORLD_BOUNDS.summitZ));
  shred.stance = preferredStance;
  lastTrackedPoints = shred.score + anarchy.score;
  if (anarchy.isUnstrapped) anarchy = toggleUnstrap(anarchy, shred, shred.heading);
  camPosInit = false;
  showCallout('MOUNTAIN ZONE', z.label, nextId === 'ASPEN_PARK' ? '22ft Olympic Superpipe Ahead!' : 'DROP IN!', 2.0);
  syncHUD();
}

function toggleStance() {
  preferredStance = preferredStance === 'REGULAR' ? 'GOOFY' : 'REGULAR';
  shred.stance = preferredStance;
  if (!anarchy.isUnstrapped && !shred.isAirborne && !activeLiftRide && equipment === 'SNOWBOARD') {
    fx.emitPowderSpray(shred.x, shred.y, shred.z, shred.heading, 0.85, 6);
    audio.playGrind();
  }
  showCallout('STANCE', preferredStance, shred.isSwitch ? '180° Revert — SWITCH' : '180° Board Revert', 1.2);
}

function jumpToVillage() {
  if (mountedSled) { mountedSled.mounted = false; mountedSled = null; }
  if (activeLiftRide) { activeLiftRide = null; el.liftHud.classList.add('hidden'); el.btnLift.classList.remove('active'); }
  if (replay.isActive()) exitReplay();
  shred.x = 0;
  shred.z = WORLD_BOUNDS.villageZ + 15;
  shred.y = getHeight(shred.x, shred.z);
  shred.vx = 0;
  shred.vy = 0;
  shred.vz = 0;
  shred.speed = 0;
  shred.isAirborne = false;
  shred.heading = Math.PI;
  camPosInit = false;
  showCallout('BASE VILLAGE', 'APRÈS-SKI PLAZA', 'Chalets · Chairlift · Crowd [F] Brawl!', 2.0);
  syncHUD();
}

function enterReplay() {
  if (!replay.enter()) {
    showCallout('REPLAY', 'RIDE FIRST', 'Need frames to scrub!', 1.1);
    return;
  }
  el.replayBar.classList.remove('hidden');
  el.replayPlay.textContent = '⏸';
  el.btnReplay.classList.add('active');
  showCallout('EXTREME REPLAY', '360° SLOW-MO CAM', 'Drag canvas to orbit · P to exit', 1.4);
}

function exitReplay() {
  replay.exit();
  el.replayBar.classList.add('hidden');
  el.btnReplay.classList.remove('active');
  camPosInit = false;
}

function toggleReplay() {
  if (replay.isActive()) exitReplay();
  else enterReplay();
}

function renderShop() {
  el.shopBank.textContent = (shopState.bank || 0).toLocaleString();
  el.shopTabs.forEach((t) => t.classList.toggle('active', t.dataset.shopTab === shopTab));
  const items = SHOP_ITEMS[shopTab] || [];
  const owned = shopState.owned?.[shopTab] || [];
  const equippedId = shopState.equipped?.[shopTab];
  el.shopGrid.innerHTML = items.map((it) => {
    const isEquipped = equippedId === it.id;
    const isOwned = owned.includes(it.id) || it.price === 0;
    const canAfford = (shopState.bank || 0) >= it.price;
    const btnText = isEquipped ? '✓ EQUIPPED' : (isOwned ? 'EQUIP' : `${it.price.toLocaleString()} PTS`);
    const btnCls = isEquipped ? 'is-equipped' : (!isOwned && !canAfford ? 'is-locked' : '');
    return `
      <div class="shop-item ${isEquipped ? 'equipped' : ''}">
        <div class="shop-swatch" style="background:${it.swatch}"></div>
        <div class="shop-item-name">${it.name}</div>
        <button class="shop-action-btn ${btnCls}" data-buy-cat="${shopTab}" data-buy-id="${it.id}">${btnText}</button>
      </div>
    `;
  }).join('');
  el.shopGrid.querySelectorAll('.shop-action-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      handleBuyOrEquip(btn.dataset.buyCat, btn.dataset.buyId);
    });
  });
}

function handleBuyOrEquip(cat, id) {
  const res = buyOrEquipItem(shopState, cat, id);
  if (!res.ok) {
    if (res.reason === 'INSUFFICIENT_FUNDS') {
      showCallout('SHOP', 'NEED MORE PTS', `Need ${res.item.price.toLocaleString()} PTS`, 1.3);
    }
    return false;
  }
  shopState = res.state;
  saveShopState(shopState);
  applyEquippedLoadout();
  renderShop();
  audio.playPop();
  showCallout(res.action === 'BOUGHT' ? 'UNLOCKED!' : 'EQUIPPED', res.item.name, '', 1.25);
  return true;
}

function toggleShop(forceState) {
  shopOpen = typeof forceState === 'boolean' ? forceState : !shopOpen;
  el.shopModal.classList.toggle('hidden', !shopOpen);
  if (shopOpen) renderShop();
}

function setEquipment(nextEquip) {
  equipment = nextEquip === 'SNOWBIKE' ? 'SNOWBIKE' : 'SNOWBOARD';
  const isBike = equipment === 'SNOWBIKE';
  if (el.btnEquip) {
    el.btnEquip.classList.toggle('equip-bike', isBike);
    el.btnEquip.innerHTML = isBike
      ? '🏍️ <span id="equip-label">SNOWBIKE [V]</span>'
      : '🏂 <span id="equip-label">BOARD [V]</span>';
  }
  showCallout(
    'EQUIPMENT',
    isBike ? '450CC SNOWBIKE' : 'FREERIDE SNOWBOARD',
    isBike ? 'WASD Throttle (Climbs Uphill!) · Shift Tricks' : 'Carve · Pop · Grab · Stomp',
    1.7
  );
  audio.playPop();
}

function toggleEquipment() {
  setEquipment(equipment === 'SNOWBIKE' ? 'SNOWBOARD' : 'SNOWBIKE');
}

function doToggleUnstrap() {
  if (mountedSled) {
    mountedSled.mounted = false;
    mountedSled = null;
  }
  anarchy = toggleUnstrap(anarchy, { x: shred.x, y: shred.y, z: shred.z }, shred.heading);
  audio.playUnstrap(anarchy.isUnstrapped);
  if (anarchy.isUnstrapped) {
    brawlCamYaw = shred.heading;
    showCallout('GTA MODE', 'MOUNTAIN ANARCHY', 'WASD Move · Click Combo · X Grab · SPACE Dodge · Q Counter', 2.2);
    flashScreen('rgba(245, 158, 11, 0.24)', 180);
  } else {
    if (grabbedNpc) { grabbedNpc.isGrabbed = false; grabbedNpc = null; }
    lockReticle.visible = false;
    showCallout('FREERIDE', 'STRAPPED IN', 'Carve · Pop · Grab · Stomp', 1.4);
  }
  syncHUD();
}

function resetToSummit() {
  if (mountedSled) { mountedSled.mounted = false; mountedSled = null; }
  if (activeLiftRide) { activeLiftRide = null; el.liftHud.classList.add('hidden'); el.btnLift.classList.remove('active'); }
  if (replay.isActive()) exitReplay();
  shred = createShredState(0, WORLD_BOUNDS.summitZ, getHeight(0, WORLD_BOUNDS.summitZ));
  shred.stance = preferredStance;
  if (anarchy.isUnstrapped) anarchy = toggleUnstrap(anarchy, shred, shred.heading);
  camPosInit = false;
  showCallout('HELI DROP', getActiveZone().label, 'DROP IN!', 1.5);
  syncHUD();
}

function boardLift(typeId = 'CHAIRLIFT') {
  if (replay.isActive()) exitReplay();
  if (photoMode) togglePhotoMode(false);
  if (mountedSled) { mountedSled.mounted = false; mountedSled = null; }
  if (anarchy.isUnstrapped) anarchy = toggleUnstrap(anarchy, shred, shred.heading);
  equipment = 'SNOWBOARD';
  activeLiftRide = world.liftSystem.boardLiftByType(typeId, shred.z);
  el.liftHud.classList.remove('hidden');
  el.liftName.textContent = activeLiftRide.liftDef.label;
  el.btnLift.classList.add('active');
  audio.playPop();
  camPosInit = false;
  showCallout('LIFT BOARDED', activeLiftRide.liftDef.label, 'Press SPACE anytime to Jump Out & Shred!', 2.0);
  syncHUD();
}

function cycleOrBoardLift() {
  if (!activeLiftRide) {
    boardLift('CHAIRLIFT');
  } else {
    boardLift(getNextLiftType(activeLiftRide.liftId));
  }
}

function jumpOutOfLift() {
  if (!activeLiftRide) return;
  const res = world.liftSystem.bailFromLift(activeLiftRide, shred, getHeight);
  shred = res.shred;
  activeLiftRide = null;
  if (anarchy.isUnstrapped) anarchy = toggleUnstrap(anarchy, shred, shred.heading);
  el.liftHud.classList.add('hidden');
  el.btnLift.classList.remove('active');
  audio.playPop();
  fx.emitBurst(shred.x, shred.y + 0.5, shred.z, 0x38bdf8, 18, true);
  camPosInit = false;
  showCallout(
    res.dropHeight > 8 ? '🚁 HUGE LIFT DROP!' : 'LIFT BAIL!',
    `${Math.round(res.dropHeight)}m DROP — STOMP IT!`,
    'Hold SHIFT to Grab · WASD to Spin!',
    2.0
  );
  syncHUD();
}

function tryHijackSled() {
  if (activeLiftRide) {
    jumpOutOfLift();
    return;
  }
  if (mountedSled) {
    mountedSled.mounted = false;
    mountedSled = null;
    shred.x += Math.cos(shred.heading) * 2.2;
    shred.z -= Math.sin(shred.heading) * 2.2;
    shred.y = getHeight(shred.x, shred.z);
    showCallout('DISMOUNT', 'BACK ON BOARD', '', 1.1);
    return;
  }
  const sled = entities.findNearestHijackableSled(shred.x, shred.z, 6.0);
  if (sled) {
    mountedSled = sled;
    sled.mounted = true;
    if (anarchy.isUnstrapped) anarchy = toggleUnstrap(anarchy, shred, shred.heading);
    showCallout('HIJACKED!', sled.isSnowcat ? 'PISTENBULLY SNOWCAT' : 'SKI-DOO PATROL SLED', 'WASD to rip · E to bail', 1.8);
    flashScreen('rgba(56, 189, 248, 0.25)', 180);
    audio.playPop();
    return;
  }
  const nearLift = world.liftSystem.findNearestBoardableCarrier(shred.x, shred.z, 18);
  if (nearLift) {
    boardLift(nearLift.liftDef.id);
  }
}

function fireSnowball() {
  const now = performance.now();
  if (now - lastSnowballAt < 280) return;
  lastSnowballAt = now;
  const fxDir = Math.sin(shred.heading);
  const fzDir = Math.cos(shred.heading);
  entities.spawnSnowball(shred.x, shred.y + 1.5, shred.z, fxDir, fzDir);
  audio.playPop();
}

function doDodge() {
  if (!anarchy.isUnstrapped) return;
  let dx = 0;
  let dz = 0;
  if (input.forward || input.backward || input.left || input.right) {
    const camFx = Math.sin(brawlCamYaw);
    const camFz = Math.cos(brawlCamYaw);
    const camRx = Math.cos(brawlCamYaw);
    const camRz = -Math.sin(brawlCamYaw);
    const fAmt = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const rAmt = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    dx = camFx * fAmt + camRx * rAmt;
    dz = camFz * fAmt + camRz * rAmt;
  } else {
    dx = Math.sin(shred.heading);
    dz = Math.cos(shred.heading);
  }
  const res = triggerDodge(anarchy, dx, dz);
  if (!res.ok) return;
  anarchy = res.state;
  shred.heading = Math.atan2(res.state.dodgeDirX, res.state.dodgeDirZ);
  audio.playWhoosh();
  fx.emitPowderSpray(shred.x, shred.y, shred.z, shred.heading, 0.85, 6);
}

function doPowerbombSlam() {
  if (!grabbedNpc) return false;
  const victim = grabbedNpc;
  grabbedNpc = null;
  anarchy = { ...anarchy, grabbedNpcId: null, grabTimer: 0 };
  swingTimer = 0.55;
  swingTotal = 0.55;
  swingAnim = 'SUPLEX_SLAM';
  combatSlowMoTimer = 0.35;
  screenShake = 0.85;
  entities.slamGrabbedNpc(victim, { x: shred.x, y: shred.y, z: shred.z }, fx, audio, (o, isKo) => {
    anarchy = registerHitLanded(anarchy, { pts: 380, label: 'POWERBOMB SLAM' }, isKo, o.faction);
  });
  showCallout('💥 POWERBOMB!', 'ALPINE SLAM!', 'SHOCKWAVE LAUNCH!', 1.5);
  flashScreen('rgba(250, 204, 21, 0.28)', 180);
  syncHUD();
  return true;
}

function doGrappleOrThrow() {
  if (!anarchy.isUnstrapped) return;
  if (grabbedNpc) {
    const targetDir = lockedNpc
      ? { x: lockedNpc.x - shred.x, z: lockedNpc.z - shred.z }
      : { x: Math.sin(shred.heading), z: Math.cos(shred.heading) };
    const len = Math.hypot(targetDir.x, targetDir.z) || 1;
    const victim = grabbedNpc;
    grabbedNpc = null;
    anarchy = { ...anarchy, grabbedNpcId: null, grabTimer: 0 };
    swingTimer = 0.35;
    swingTotal = 0.35;
    swingAnim = 'UPPERCUT';
    entities.throwGrabbedNpc(victim, targetDir.x / len, targetDir.z / len, fx, audio);
    showCallout('YEETED!', 'BOWLING THROW!', 'DOMINO INCOMING!', 1.25);
    syncHUD();
    return;
  }
  const grabbed = entities.grabNearestHostile(shred.x, shred.z, 4.4);
  if (grabbed) {
    grabbedNpc = grabbed;
    anarchy = { ...anarchy, grabbedNpcId: grabbed.id, grabTimer: 3.5 };
    audio.playPop();
    showCallout('GRABBED!', grabbed.faction, '[X] THROW · [SHIFT] POWERBOMB SLAM!', 1.5);
    syncHUD();
    return;
  }
  if (shred.speed > 9.5) {
    executePlayerAttack('SPEAR');
    return;
  }
  throwNearestProp();
}

function doFinisher() {
  if (!anarchy.isUnstrapped) return false;
  const res = triggerAttack(anarchy, 'FINISHER');
  if (!res.ok) {
    showCallout('FINISHER', 'NEED 60% RAGE', `Current: ${Math.round(anarchy.rage)}%`, 1.0);
    return false;
  }
  anarchy = res.state;
  swingTimer = res.spec.cd;
  swingTotal = res.spec.cd;
  swingKind = res.spec.kind;
  swingAnim = 'FINISHER';
  combatSlowMoTimer = 0.55;
  screenShake = 1.0;
  audio.playSlam();
  audio.playCrowdCheer();
  fx.emitStompCrater(shred.x, shred.y, shred.z, 2.8);
  fx.emitBurst(shred.x, shred.y + 0.5, shred.z, 0x22d3ee, 36, true);
  flashScreen('rgba(56, 189, 248, 0.38)', 220);

  for (const n of entities.npcs) {
    const h = resolveHit(
      { x: shred.x, y: shred.y, z: shred.z, rotY: shred.heading, rage: 100 },
      n,
      res.spec
    );
    if (h.hit) {
      n.hp = h.remainingHp;
      n.vx = h.kb.x;
      n.vy = h.kb.y;
      n.vz = h.kb.z;
      n.airborne = true;
      n.knockdownTimer = 1.8;
      n.ragVelX = 11 + Math.random() * 8;
      n.ragVelZ = (Math.random() - 0.5) * 12;
      if (h.ko) {
        n.knockedOut = true;
        entities.spawnYardSale(n);
        audio.playKO();
      }
      anarchy = registerHitLanded(anarchy, res.spec, h.ko, n.faction);
    }
  }
  showCallout('⚡ 1000× AURA', 'SUPERNOVA!', 'TOTAL MOUNTAIN ANNIHILATION!', 2.0);
  saveShopState(shopState);
  syncHUD();
  return true;
}

function doPerfectCounter(attackerNpc) {
  if (!attackerNpc) return;
  const res = triggerAttack(anarchy, 'COUNTER');
  if (!res.ok) return;
  anarchy = res.state;
  const dx = attackerNpc.x - shred.x;
  const dz = attackerNpc.z - shred.z;
  const dist = Math.hypot(dx, dz) || 1;
  shred.heading = Math.atan2(dx, dz);
  swingTimer = res.spec.cd;
  swingTotal = res.spec.cd;
  swingKind = res.spec.kind;
  swingAnim = res.spec.anim;
  combatSlowMoTimer = 0.42;
  screenShake = 0.7;
  audio.playCounter();
  const h = resolveHit({ x: shred.x, y: shred.y, z: shred.z, rotY: shred.heading, rage: 100 }, attackerNpc, res.spec);
  if (h.hit) {
    attackerNpc.hp = h.remainingHp;
    attackerNpc.vx = h.kb.x;
    attackerNpc.vy = h.kb.y;
    attackerNpc.vz = h.kb.z;
    attackerNpc.airborne = true;
    attackerNpc.knockdownTimer = 1.5;
    attackerNpc.ragVelX = 12;
    if (h.ko) {
      attackerNpc.knockedOut = true;
      entities.spawnYardSale(attackerNpc);
      audio.playKO();
    }
    anarchy = registerHitLanded(anarchy, res.spec, h.ko, attackerNpc.faction);
  }
  fx.emitBurst(attackerNpc.x, attackerNpc.y + 1.1, attackerNpc.z, 0xfacc15, 26, true);
  flashScreen('rgba(250, 204, 21, 0.3)', 180);
  showCallout('⚡ PERFECT COUNTER!', attackerNpc.faction, '+420 PTS', 1.4);
  syncHUD();
}

function executePlayerAttack(kind = 'LIGHT') {
  if (!anarchy.isUnstrapped) return;
  if (grabbedNpc) {
    if (kind === 'HEAVY') doPowerbombSlam();
    else doGrappleOrThrow();
    return;
  }
  // Auto-upgrade to Ground-and-Pound Stomp on downed skiers, OR Flying Dropkick while sprinting!
  const downed = kind === 'LIGHT' || kind === 'HEAVY'
    ? findDownedTarget({ x: shred.x, z: shred.z }, entities.npcs, 3.6)
    : null;
  const effectiveKind = downed
    ? 'STOMP'
    : (kind === 'SPEAR' ? 'SPEAR' : ((kind === 'HEAVY' && shred.speed > 9.5) ? 'DROPKICK' : kind));
  const res = triggerAttack(anarchy, effectiveKind);
  if (!res.ok) return;
  anarchy = res.state;
  swingTimer = res.spec.cd;
  swingTotal = res.spec.cd;
  swingKind = res.spec.kind;
  swingAnim = res.spec.anim || 'JAB';

  // Magnetic target snap & gap-closing lunge toward locked enemy!
  if (lockedNpc && !lockedNpc.knockedOut) {
    const dx = lockedNpc.x - shred.x;
    const dz = lockedNpc.z - shred.z;
    const dist = Math.hypot(dx, dz) || 1;
    shred.heading = Math.atan2(dx, dz);
    const snap = Math.min(3.0, Math.max(0, dist - 1.9));
    shred.x += (dx / dist) * snap;
    shred.z += (dz / dist) * snap;
  } else {
    const fxDir = Math.sin(shred.heading);
    const fzDir = Math.cos(shred.heading);
    const lunge = res.spec.kind === 'DROPKICK' ? 2.4 : (res.spec.kind === 'HEAVY' ? 1.25 : 0.65);
    shred.x += fxDir * lunge;
    shred.z += fzDir * lunge;
  }
  shred.y = getHeight(shred.x, shred.z);

  if (res.spec.weapon === 'SNOWBOARD') audio.playBoardSmash();
  else if (res.spec.kind === 'STOMP') { audio.playSlam(); fx.emitStompCrater(shred.x, shred.y, shred.z, 1.8); combatSlowMoTimer = 0.32; }
  else if (res.spec.anim === 'KICK' || res.spec.anim === 'DROPKICK' || res.spec.anim === 'SPEAR') audio.playKick();
  else audio.playPunch(res.spec.kind === 'HEAVY' || res.spec.anim === 'UPPERCUT');

  let hitAny = false;
  for (const n of entities.npcs) {
    if (n.faction === 'RIDER') continue; // Never hit friendly snowboarders!
    const h = resolveHit(
      { x: shred.x, y: shred.y, z: shred.z, rotY: shred.heading, rage: anarchy.rage },
      n,
      res.spec
    );
    if (h.hit) {
      hitAny = true;
      n.hp = h.remainingHp;
      n.staggerTimer = 0.55;
      n.windupTimer = 0;
      n.vx = h.kb.x;
      n.vy = h.kb.y;
      n.vz = h.kb.z;
      n.airborne = h.kb.y >= 7.5 || h.ko;
      n.knockdownTimer = h.kb.y >= 8.5 ? 1.35 : 0;
      n.ragVelX = 8 + Math.random() * 8;
      n.ragVelZ = (Math.random() - 0.5) * 10;
      if (h.ko) {
        n.knockedOut = true;
        entities.spawnYardSale(n);
        audio.playKO();
        fx.emitBurst(n.x, n.y + 1.0, n.z, 0xfacc15, 24, true);
        flashScreen('rgba(250, 204, 21, 0.22)', 140);
        if (res.spec.kind === 'DROPKICK') combatSlowMoTimer = 0.35;
        saveShopState(shopState);
      } else {
        fx.emitBurst(n.x, n.y + 1.1, n.z, 0x38bdf8, 12, true);
      }
      anarchy = registerHitLanded(anarchy, res.spec, h.ko, n.faction);
      if (world.trackBuffer) { world.trackBuffer.stamp(n.x, n.z, 1.1, 0.6, 0.5); world.markTrackDirty(); }
    }
  }
  if (hitAny) {
    screenShake = res.spec.kind === 'HEAVY' || res.spec.kind === 'DROPKICK' ? 0.6 : 0.28;
    hitStopTimer = res.spec.hitStop;
    showCallout(
      anarchy.comboHits > 1 ? `${anarchy.comboHits} HIT COMBO` : res.spec.weapon,
      res.spec.label,
      anarchy.koStreak > 0 ? `KO ×${anarchy.koStreak}` : '',
      1.05
    );
  }
}

let lastFeedSig = '';
function syncHUD() {
  el.unstrapLabel.textContent = anarchy.isUnstrapped ? 'STRAP IN [F]' : 'UNSTRAP [F]';
  el.btnUnstrap.classList.toggle('active', anarchy.isUnstrapped);
  el.controlsRide.classList.toggle('hidden', anarchy.isUnstrapped);
  el.controlsFight.classList.toggle('hidden', !anarchy.isUnstrapped);
  el.anarchyHud.classList.toggle('hidden', !anarchy.isUnstrapped);

  const showWanted = anarchy.isUnstrapped || anarchy.wantedStars > 0;
  el.wantedPanel.classList.toggle('hidden', !showWanted);
  el.stars.forEach((s, i) => s.classList.toggle('lit', i < anarchy.wantedStars));
  el.heatTier.textContent = HEAT_TIERS[Math.min(5, anarchy.wantedStars)];
  el.anarchyScore.textContent = (anarchy.score || 0).toLocaleString();
  el.koStreak.textContent = `KO ×${anarchy.koStreak}`;
  el.koStreak.classList.toggle('hidden', anarchy.koStreak <= 0);

  el.hpFill.style.width = `${Math.max(0, (anarchy.hp / anarchy.maxHp) * 100)}%`;
  el.hpFill.classList.toggle('low', anarchy.hp < 30);
  el.hpText.textContent = anarchy.hp >= 99.95 ? '100' : anarchy.hp.toFixed(1);
  el.stamFill.style.width = `${Math.max(0, (anarchy.stamina / anarchy.maxStamina) * 100)}%`;
  el.stamText.textContent = String(Math.round(anarchy.stamina));
  el.rageFill.style.width = `${Math.max(0, anarchy.rage)}%`;
  el.rageText.textContent = String(Math.round(anarchy.rage));

  el.weaponBtns.forEach((b) => b.classList.toggle('active', b.dataset.weapon === anarchy.weapon));
  if (el.btnGrapple) el.btnGrapple.textContent = grabbedNpc ? 'THROW [X]' : 'GRAB [X]';
  if (el.btnFinisher) el.btnFinisher.classList.toggle('ready', (anarchy.rage || 0) >= 60);

  const sig = (anarchy.feed || []).map((f) => f.id).join('|');
  if (sig !== lastFeedSig) {
    lastFeedSig = sig;
    el.brawlFeed.innerHTML = (anarchy.feed || [])
      .slice(0, 4)
      .map((f, i) => `<div class="feed-line" style="opacity:${Math.max(0.42, 1 - i * 0.18)}">${f.text}</div>`)
      .join('');
  }

  el.wastedOverlay.classList.toggle('hidden', anarchy.status !== 'WASTED');
  if (anarchy.status === 'WASTED') {
    el.wastedTimer.textContent = `ALPINE MEDEVAC IN ${anarchy.wastedTimer.toFixed(1)}s`;
  }
}

// ── Event Bindings ──
window.addEventListener('keydown', (e) => {
  audio.unlock();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'w' || k === 'arrowup') input.forward = true;
  if (k === 's' || k === 'arrowdown') input.backward = true;
  if (k === 'a' || k === 'arrowleft') input.left = true;
  if (k === 'd' || k === 'arrowright') input.right = true;
  if (k === ' ') {
    if (anarchy.isUnstrapped && !e.repeat) doDodge();
    else input.jump = true;
  }
  if (k === 'shift') {
    input.grab = true;
    if (anarchy.isUnstrapped) queuedAttack = 'HEAVY';
  }
  if (k === 'q') {
    if (anarchy.isUnstrapped && !e.repeat) anarchy = triggerParryStart(anarchy);
    input.block = true;
  }
  if (k === 'x' && !e.repeat) doGrappleOrThrow();
  if (k === 'm') queuedAttack = 'LIGHT';
  if (k === 't') {
    if (!(anarchy.isUnstrapped && throwNearestProp())) fireSnowball();
  }
  if (k === 'f' && !e.repeat) doToggleUnstrap();
  if (k === 'l' && !e.repeat) cycleLighting();
  if (k === 'c' && !e.repeat) cycleCamera();
  if (k === 'v' && !e.repeat) toggleEquipment();
  if (k === 'b' && !e.repeat) {
    if (anarchy.isUnstrapped) doFinisher();
    else cycleBoardStyle();
  }
  if (k === 'z' && !e.repeat) switchZone();
  if (k === 'h' && !e.repeat) cycleOrBoardLift();
  if (k === 'g' && !e.repeat) toggleStance();
  if (k === 'p' && !e.repeat) toggleReplay();
  if (k === 'o' && !e.repeat) togglePhotoMode();
  if (k === 'k' && !e.repeat) toggleShop();
  if (k === 'y' && !e.repeat) toggleRanks();
  if (k === 'n' && !e.repeat) startEventMode();
  if (k === 'u' && !e.repeat) toggleMusic();
  if (k === 'j' && !e.repeat) jumpToVillage();
  if (k === 'r' && !e.repeat) resetToSummit();
  if (k === 'e' && !e.repeat) tryHijackSled();
  if (k === '1') { anarchy = setWeapon(anarchy, 'FISTS'); syncHUD(); }
  if (k === '2') { anarchy = setWeapon(anarchy, 'SNOWBOARD'); syncHUD(); }
  if (k === '3') { anarchy = setWeapon(anarchy, 'SKI_POLE'); syncHUD(); }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'w' || k === 'arrowup') input.forward = false;
  if (k === 's' || k === 'arrowdown') input.backward = false;
  if (k === 'a' || k === 'arrowleft') input.left = false;
  if (k === 'd' || k === 'arrowright') input.right = false;
  if (k === ' ') input.jump = false;
  if (k === 'shift') input.grab = false;
  if (k === 'q') input.block = false;
});

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (photoMode) {
    photoDragging = true;
    photoLastX = e.clientX;
    photoLastY = e.clientY;
    return;
  }
  if (replay.isActive()) {
    replayDragging = true;
    replayLastX = e.clientX;
    replayLastY = e.clientY;
    return;
  }
  if (!anarchy.isUnstrapped) return;
  queuedAttack = e.button === 2 ? 'HEAVY' : 'LIGHT';
});
window.addEventListener('pointermove', (e) => {
  if (photoDragging && photoMode) {
    const dx = e.clientX - photoLastX;
    const dy = e.clientY - photoLastY;
    photoLastX = e.clientX;
    photoLastY = e.clientY;
    photoOrbitYaw -= dx * 0.008;
    photoOrbitPitch = THREE.MathUtils.clamp(photoOrbitPitch + dy * 0.006, 0.04, 1.15);
    return;
  }
  if (!replayDragging || !replay.isActive()) return;
  const dx = e.clientX - replayLastX;
  const dy = e.clientY - replayLastY;
  replayLastX = e.clientX;
  replayLastY = e.clientY;
  replayOrbitYaw -= dx * 0.008;
  replayOrbitPitch = THREE.MathUtils.clamp(replayOrbitPitch + dy * 0.006, 0.05, 1.15);
});
window.addEventListener('pointerup', () => { replayDragging = false; photoDragging = false; });
canvas.addEventListener('contextmenu', (e) => { if (anarchy.isUnstrapped) e.preventDefault(); });

document.getElementById('btn-zone').addEventListener('click', () => switchZone());
document.getElementById('btn-event').addEventListener('click', () => startEventMode());
document.getElementById('btn-sky').addEventListener('click', cycleLighting);
document.getElementById('btn-equip').addEventListener('click', toggleEquipment);
document.getElementById('btn-lift').addEventListener('click', cycleOrBoardLift);
document.getElementById('btn-lift-jump').addEventListener('click', jumpOutOfLift);
document.getElementById('btn-lift-next').addEventListener('click', cycleOrBoardLift);
document.getElementById('btn-cam').addEventListener('click', cycleCamera);
document.getElementById('btn-replay').addEventListener('click', toggleReplay);
document.getElementById('btn-photo').addEventListener('click', () => togglePhotoMode());
document.getElementById('btn-shop').addEventListener('click', () => toggleShop());
document.getElementById('btn-ranks').addEventListener('click', () => toggleRanks());
document.getElementById('btn-music').addEventListener('click', toggleMusic);
document.getElementById('btn-unstrap').addEventListener('click', doToggleUnstrap);
document.getElementById('btn-reset').addEventListener('click', resetToSummit);

el.photoFov.addEventListener('input', (e) => {
  camera.fov = Number(e.target.value);
  camera.updateProjectionMatrix();
});
el.photoSun.addEventListener('input', (e) => {
  world.setSunAzimuth(Number(e.target.value));
});
el.photoHudToggle.addEventListener('click', () => {
  document.body.classList.toggle('photo-hud-hidden');
  el.photoHudToggle.textContent = document.body.classList.contains('photo-hud-hidden') ? 'SHOW HUD' : 'HIDE HUD';
});
document.getElementById('photo-snap').addEventListener('click', snapPhotoPNG);
document.getElementById('photo-exit').addEventListener('click', () => togglePhotoMode(false));

document.getElementById('ranks-close').addEventListener('click', () => toggleRanks(false));
document.getElementById('ranks-backdrop').addEventListener('click', () => toggleRanks(false));
el.btnGhostToggle.addEventListener('click', toggleGhost);
el.rankTabs.forEach((t) => t.addEventListener('click', () => {
  rankTab = t.dataset.rankTab;
  renderRanks();
}));
document.getElementById('btn-copy-code').addEventListener('click', async () => {
  const code = encodeChallengeCode(leaderboards, getActiveZone().id);
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(code);
  } catch {}
  el.ranksShareMsg.textContent = `Copied challenge code (${code.slice(0, 22)}…)`;
});
document.getElementById('btn-import-code').addEventListener('click', () => {
  const raw = window.prompt('Paste Elevate Challenge Code (ELV-...):');
  if (!raw) return;
  const decoded = decodeChallengeCode(raw);
  if (!decoded) {
    el.ranksShareMsg.textContent = 'Invalid challenge code.';
    return;
  }
  leaderboards = mergeLeaderboards(leaderboards, decoded);
  saveLeaderboards(leaderboards);
  renderRanks();
  el.ranksShareMsg.textContent = 'Challenge scores merged!';
});

el.replayPlay.addEventListener('click', () => {
  const playing = replay.togglePlay();
  el.replayPlay.textContent = playing ? '⏸' : '▶';
});
el.replaySpds.forEach((btn) => btn.addEventListener('click', () => {
  const spd = Number(btn.dataset.spd);
  replay.setSpeed(spd);
  el.replaySpds.forEach((b) => b.classList.toggle('active', b === btn));
}));
el.replayScrubber.addEventListener('input', (e) => {
  replay.setScrub(Number(e.target.value) / 100);
});
document.getElementById('replay-exit').addEventListener('click', exitReplay);

document.getElementById('shop-close').addEventListener('click', () => toggleShop(false));
document.getElementById('shop-backdrop').addEventListener('click', () => toggleShop(false));
el.shopTabs.forEach((t) => t.addEventListener('click', () => {
  shopTab = t.dataset.shopTab;
  renderShop();
}));
el.weaponBtns.forEach((b) => b.addEventListener('click', () => {
  anarchy = setWeapon(anarchy, b.dataset.weapon);
  syncHUD();
}));
document.getElementById('btn-punch').addEventListener('click', () => { queuedAttack = 'LIGHT'; });
document.getElementById('btn-smash').addEventListener('click', () => { queuedAttack = 'HEAVY'; });
document.getElementById('btn-grapple').addEventListener('click', doGrappleOrThrow);
document.getElementById('btn-dodge').addEventListener('click', doDodge);
document.getElementById('btn-block').addEventListener('pointerdown', () => {
  if (anarchy.isUnstrapped) anarchy = triggerParryStart(anarchy);
  input.block = true;
});
document.getElementById('btn-block').addEventListener('pointerup', () => { input.block = false; });
document.getElementById('btn-finisher').addEventListener('click', doFinisher);

// Mobile Touch Joystick & Action Buttons
const stick = document.getElementById('touch-stick');
const knob = document.getElementById('touch-knob');
let stickOrigin = null;
stick.addEventListener('touchstart', (e) => {
  audio.unlock();
  const t = e.touches[0];
  stickOrigin = { x: t.clientX, y: t.clientY };
});
stick.addEventListener('touchmove', (e) => {
  if (!stickOrigin) return;
  const t = e.touches[0];
  const dx = t.clientX - stickOrigin.x;
  const dy = t.clientY - stickOrigin.y;
  const mag = Math.hypot(dx, dy);
  const maxR = 38;
  const cx = mag > maxR ? (dx / mag) * maxR : dx;
  const cy = mag > maxR ? (dy / mag) * maxR : dy;
  knob.style.transform = `translate(calc(-50% + ${cx}px), calc(-50% + ${cy}px))`;
  input.left = cx < -10;
  input.right = cx > 10;
  input.forward = cy < -10;
  input.backward = cy > 10;
});
stick.addEventListener('touchend', () => {
  stickOrigin = null;
  knob.style.transform = 'translate(-50%, -50%)';
  input.left = input.right = input.forward = input.backward = false;
});
document.getElementById('tb-pop').addEventListener('touchstart', () => { input.jump = true; });
document.getElementById('tb-pop').addEventListener('touchend', () => { input.jump = false; });
document.getElementById('tb-grab').addEventListener('touchstart', () => { input.grab = true; });
document.getElementById('tb-grab').addEventListener('touchend', () => { input.grab = false; });
document.getElementById('tb-fight').addEventListener('click', () => {
  if (!anarchy.isUnstrapped) doToggleUnstrap();
  else queuedAttack = 'LIGHT';
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(Math.max(1, Math.floor(window.innerWidth * 0.5)), Math.max(1, Math.floor(window.innerHeight * 0.5)));
});

// Camera Spring Vectors
const idealCam = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
const smoothLook = new THREE.Vector3();
let camPosInit = false;

const terrainAdapter = { getHeight, getNormal };

// Main Simulation Loop
function tick(now) {
  requestAnimationFrame(tick);
  const rawDt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  timeElapsed += rawDt;

  // Hit-stop micro freeze-frame & GTA combat slow-mo scaling!
  if (combatSlowMoTimer > 0) combatSlowMoTimer = Math.max(0, combatSlowMoTimer - rawDt);
  const dt = hitStopTimer > 0 ? rawDt * 0.14 : (combatSlowMoTimer > 0 ? rawDt * 0.28 : rawDt);
  if (hitStopTimer > 0) hitStopTimer = Math.max(0, hitStopTimer - rawDt);

  // Extreme Freeze-Frame Photo Mode Loop
  if (photoMode) {
    const dist = 5.6;
    idealCam.set(
      shred.x + Math.sin(photoOrbitYaw) * Math.cos(photoOrbitPitch) * dist,
      shred.y + 1.3 + Math.sin(photoOrbitPitch) * dist,
      shred.z + Math.cos(photoOrbitYaw) * Math.cos(photoOrbitPitch) * dist
    );
    const camGround = getHeight(idealCam.x, idealCam.z);
    if (idealCam.y < camGround + 0.65) idealCam.y = camGround + 0.65;
    camera.position.lerp(idealCam, Math.min(1, rawDt * 14));
    camera.lookAt(shred.x, shred.y + 1.0, shred.z);
    composer.render();
    return;
  }

  // Instant Extreme 360° Slow-Mo Replay Loop
  if (replay.isActive()) {
    const f = replay.step(rawDt);
    const rs = replay.getState();
    if (f) {
      playerRig.root.position.set(f.x, f.y, f.z);
      playerRig.root.rotation.set(f.pitch || 0, f.heading || Math.PI, 0);
      animateCharacterRig(playerRig, {
        mode: f.mode || 'RIDE',
        showUnderGear: f.mode !== 'BRAWL',
        time: timeElapsed,
        isAirborne: Boolean(f.isAirborne),
        lean: f.lean || 0,
        popCharge: f.popCharge || 0,
        grab: Boolean(f.grab),
        stance: f.stance || 'REGULAR',
        isSwitch: Boolean(f.isSwitch),
        butterTilt: f.butterTilt || 0,
      }, rawDt);
      const dist = 6.2;
      idealCam.set(
        f.x + Math.sin(replayOrbitYaw) * Math.cos(replayOrbitPitch) * dist,
        f.y + 1.2 + Math.sin(replayOrbitPitch) * dist,
        f.z + Math.cos(replayOrbitYaw) * Math.cos(replayOrbitPitch) * dist
      );
      const camGround = getHeight(idealCam.x, idealCam.z);
      if (idealCam.y < camGround + 0.8) idealCam.y = camGround + 0.8;
      camera.position.lerp(idealCam, Math.min(1, rawDt * 12));
      camera.lookAt(f.x, f.y + 0.9, f.z);
    }
    el.replayScrubber.value = String(Math.round(rs.progress * 100));
    fpsAccum += rawDt;
    fpsFrames++;
    if (fpsAccum >= 0.5) {
      fpsValue = Math.round(fpsFrames / fpsAccum);
      el.perfBadge.innerHTML = `FPS ${fpsValue} · <span id="quality-tier">${QUALITY.label}</span>`;
      fpsAccum = 0;
      fpsFrames = 0;
    }
    composer.render();
    return;
  }

  // Tick HTML5 Gamepad if connected
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = pads && Array.from(pads).find((p) => p && p.connected);
  if (pad) {
    input.left = pad.axes[0] < -0.22;
    input.right = pad.axes[0] > 0.22;
    input.forward = pad.axes[1] < -0.22;
    input.backward = pad.axes[1] > 0.22;
    input.jump = Boolean(pad.buttons[0]?.pressed);
    input.grab = Boolean(pad.buttons[1]?.pressed);
    if (pad.buttons[2]?.pressed) queuedAttack = 'LIGHT';
    if (pad.buttons[3]?.pressed) doToggleUnstrap();
  }

  // Advance Anarchy timers
  anarchy = tickAnarchy(anarchy, dt);
  if (swingTimer > 0) swingTimer = Math.max(0, swingTimer - rawDt);

  if (activeLiftRide) {
    // ── Riding Alpine Chairlift / Gondola / Peak Tram / Glacier T-Bar (jump out anytime with SPACE!) ──
    if (input.jump) {
      input.jump = false;
      jumpOutOfLift();
    } else {
      world.update(dt, timeElapsed, shred, input.forward, activeLiftRide);
      const pose = world.liftSystem.getRidePose(activeLiftRide);
      if (pose) {
        shred.x = pose.x;
        shred.y = pose.y;
        shred.z = pose.z;
        shred.heading = pose.heading;
        shred.speed = pose.liftDef.speed * (input.forward ? 1.9 : 1.0);
        droppedBoard.visible = false;
        parkedSnowbike.visible = false;
        if (playerRig.auraRing) playerRig.auraRing.visible = false;
        playerRig.root.position.set(pose.x, pose.y, pose.z);
        playerRig.root.rotation.set(0, pose.heading, 0);
        animateCharacterRig(playerRig, {
          mode: pose.liftDef.poseMode,
          showUnderGear: true,
          stance: preferredStance,
          time: timeElapsed,
        }, dt);
        el.liftName.textContent = pose.liftDef.label;
        el.liftStats.textContent = `${Math.round(pose.altitudeAboveSnow)}m HIGH · ${Math.round(pose.progress01 * 100)}% TO SUMMIT`;
        if (pose.atSummit) jumpOutOfLift();
      }
    }
  } else if (mountedSled) {
    // ── Hijacked Ski-Doo Patrol Snowmobile Driving ──
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    shred.heading += steer * 2.4 * dt;
    const throttle = (input.forward ? 1 : 0) - (input.backward ? 0.65 : 0);
    mountedSled.speed = THREE.MathUtils.lerp(mountedSled.speed, throttle * 38, dt * 3.5);
    shred.speed = Math.abs(mountedSled.speed);
    shred.x += Math.sin(shred.heading) * mountedSled.speed * dt;
    shred.z += Math.cos(shred.heading) * mountedSled.speed * dt;
    shred.x = THREE.MathUtils.clamp(shred.x, WORLD_BOUNDS.minX + 10, WORLD_BOUNDS.maxX - 10);
    shred.y = getHeight(shred.x, shred.z);
    mountedSled.x = shred.x;
    mountedSled.y = shred.y;
    mountedSled.z = shred.z;
    mountedSled.rotY = shred.heading;
    mountedSled.group.position.set(shred.x, shred.y, shred.z);
    mountedSled.group.rotation.y = shred.heading;
    playerRig.root.position.set(shred.x, shred.y + 0.45, shred.z);
    playerRig.root.rotation.set(0, shred.heading, 0);
    droppedBoard.visible = false;
    animateCharacterRig(playerRig, { mode: 'BRAWL', showUnderGear: false, time: timeElapsed, moveAmount: 0 }, dt);
    if (world.trackBuffer) world.trackBuffer.stamp(shred.x, shred.z, 1.0, 0.72, 0.55);
    if (shred.speed > 8) fx.emitPowderSpray(shred.x, shred.y, shred.z, shred.heading, 0.9, 5);
    if (mountedSled.isSnowcat && shred.speed > 6) {
      const vx = Math.sin(shred.heading) * mountedSled.speed;
      const vz = Math.cos(shred.heading) * mountedSled.speed;
      entities.plowNPCs(shred.x, shred.z, vx, vz, fx, audio, (victim) => {
        anarchy = {
          ...anarchy,
          koCount: anarchy.koCount + 1,
          koStreak: anarchy.koStreak + 1,
          score: anarchy.score + 500,
          feed: [{ id: `cat-${Date.now()}`, text: `SNOWCAT PLOWED ${victim.faction} +500!` }, ...(anarchy.feed || [])].slice(0, 5),
        };
      });
    }
  } else if (anarchy.isUnstrapped) {
    // ── True GTA 3rd-Person Camera-Relative Mountain Anarchy Brawl Mode ──
    anarchy.isBlocking = input.block;
    lockedNpc = findLockTarget({ x: shred.x, z: shred.z }, shred.heading, entities.npcs, 14);
    if (grabbedNpc && (grabbedNpc.knockedOut || !anarchy.grabbedNpcId)) {
      grabbedNpc.isGrabbed = false;
      grabbedNpc = null;
    }
    if (queuedAttack) {
      executePlayerAttack(queuedAttack);
      queuedAttack = null;
    }

    let moveAmt = 0;
    if ((anarchy.dodgeTimer || 0) > 0 && anarchy.status !== 'WASTED') {
      // Acrobatic GTA combat dodge roll!
      const rollSpd = 18.5;
      shred.x = THREE.MathUtils.clamp(shred.x + anarchy.dodgeDirX * rollSpd * dt, WORLD_BOUNDS.minX + 10, WORLD_BOUNDS.maxX - 10);
      shred.z = THREE.MathUtils.clamp(shred.z + anarchy.dodgeDirZ * rollSpd * dt, WORLD_BOUNDS.minZ + 10, WORLD_BOUNDS.maxZ - 10);
      shred.speed = rollSpd;
      moveAmt = 1;
    } else if (anarchy.status !== 'WASTED') {
      const fAmt = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
      const rAmt = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (fAmt !== 0 || rAmt !== 0) {
        const camFx = Math.sin(brawlCamYaw);
        const camFz = Math.cos(brawlCamYaw);
        const camRx = Math.cos(brawlCamYaw);
        const camRz = -Math.sin(brawlCamYaw);
        const mx = camFx * fAmt + camRx * rAmt;
        const mz = camFz * fAmt + camRz * rAmt;
        const mLen = Math.hypot(mx, mz) || 1;
        const spd = anarchy.isBlocking ? 6.5 : (input.grab ? 14.5 : 11.5);
        shred.x = THREE.MathUtils.clamp(shred.x + (mx / mLen) * spd * dt, WORLD_BOUNDS.minX + 10, WORLD_BOUNDS.maxX - 10);
        shred.z = THREE.MathUtils.clamp(shred.z + (mz / mLen) * spd * dt, WORLD_BOUNDS.minZ + 10, WORLD_BOUNDS.maxZ - 10);
        shred.speed = spd;
        const targetYaw = Math.atan2(mx, mz);
        let diff = targetYaw - shred.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        shred.heading += diff * Math.min(1, dt * 12);
        moveAmt = 1;
      } else {
        shred.speed = 0;
        if (lockedNpc && !lockedNpc.knockedOut) {
          const targetYaw = Math.atan2(lockedNpc.x - shred.x, lockedNpc.z - shred.z);
          let diff = targetYaw - shred.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          shred.heading += diff * Math.min(1, dt * 6);
        }
      }
    }
    shred.y = getHeight(shred.x, shred.z);

    // Position grabbed enemy cleanly overhead
    if (grabbedNpc) {
      grabbedNpc.x = shred.x + Math.sin(shred.heading) * 0.45;
      grabbedNpc.y = shred.y + 1.55;
      grabbedNpc.z = shred.z + Math.cos(shred.heading) * 0.45;
      grabbedNpc.rig.root.position.set(grabbedNpc.x, grabbedNpc.y, grabbedNpc.z);
      grabbedNpc.rig.root.rotation.set(0, shred.heading, 0);
    }

    // Update 3D GTA Lock-On Reticle beneath target
    if (lockedNpc && !lockedNpc.knockedOut) {
      lockReticle.visible = true;
      lockReticle.position.set(lockedNpc.x, getHeight(lockedNpc.x, lockedNpc.z) + 0.12, lockedNpc.z);
      const rp = 1 + Math.sin(timeElapsed * 8) * 0.1;
      lockReticle.scale.setScalar(rp);
    } else {
      lockReticle.visible = false;
    }

    playerRig.root.position.set(shred.x, shred.y, shred.z);
    playerRig.root.rotation.set(0, shred.heading, 0);
    const activeAnim = (anarchy.dodgeTimer || 0) > 0
      ? 'DODGE'
      : (grabbedNpc ? 'GRAB_HOLD' : (swingTimer > 0 ? swingAnim : ''));
    animateCharacterRig(playerRig, {
      mode: 'BRAWL',
      showUnderGear: false,
      weapon: anarchy.weapon,
      time: timeElapsed,
      moveAmount: moveAmt,
      swingPhase: swingTimer > 0 ? 1 - swingTimer / Math.max(0.05, swingTotal) : 0,
      dodgePhase: (anarchy.dodgeTimer || 0) > 0 ? 1 - anarchy.dodgeTimer / 0.34 : 0,
      attackAnim: activeAnim,
      attackKind: swingKind,
      comboStep: anarchy.comboStep,
      isBlocking: anarchy.isBlocking,
      wasted: anarchy.status === 'WASTED',
    }, dt);

    // Show parked snowbike OR planted snowboard depending on active equipment
    if (equipment === 'SNOWBIKE') {
      droppedBoard.visible = false;
      parkedSnowbike.visible = Boolean(anarchy.droppedBoardPos);
      if (anarchy.droppedBoardPos) {
        const db = anarchy.droppedBoardPos;
        parkedSnowbike.position.set(db.x, getHeight(db.x, db.z), db.z);
        parkedSnowbike.rotation.set(0, db.rotY, 0.14);
      }
    } else {
      parkedSnowbike.visible = false;
      const showDropped = anarchy.weapon !== 'SNOWBOARD' && anarchy.droppedBoardPos;
      droppedBoard.visible = Boolean(showDropped);
      if (showDropped) {
        const db = anarchy.droppedBoardPos;
        droppedBoard.position.set(db.x, getHeight(db.x, db.z) + 0.65, db.z);
        droppedBoard.rotation.set(Math.PI * 0.44, db.rotY, 0.14);
      }
    }
    if (playerRig.auraRing) {
      playerRig.auraRing.visible = true;
      const pulse = 1 + Math.sin(timeElapsed * 4.5) * 0.08;
      playerRig.auraRing.scale.setScalar(pulse);
      const sn = getNormal(shred.x, shred.z);
      const upVec = new THREE.Vector3(0, 1, 0);
      const slopeNorm = new THREE.Vector3(sn.x, sn.y, sn.z).normalize();
      const alignQ = new THREE.Quaternion().setFromUnitVectors(upVec, slopeNorm);
      const flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
      playerRig.auraRing.quaternion.copy(alignQ).multiply(flatQ);
      playerRig.auraRing.position.y = 0.09;
    }
    if (world.trackBuffer && moveAmt > 0.1) world.trackBuffer.stamp(shred.x, shred.z, 0.48, 0.35, 0.25);
  } else {
    // ── Shredders-Feel Freeride Snowboarding OR Optional 450cc Snowbike Mode ──
    lockReticle.visible = false;
    if (playerRig.auraRing) playerRig.auraRing.visible = false;
    droppedBoard.visible = false;
    parkedSnowbike.visible = false;
    const isBike = equipment === 'SNOWBIKE';
    shred = isBike
      ? stepSnowbikePhysics(shred, input, terrainAdapter, dt)
      : stepShredPhysics(shred, input, terrainAdapter, world.getRails(), dt);

    // Keep rider safely inside mountain cirque bounds
    shred.x = THREE.MathUtils.clamp(shred.x, WORLD_BOUNDS.minX + 12, WORLD_BOUNDS.maxX - 12);
    if (shred.z < WORLD_BOUNDS.minZ + 20) {
      shred.z = WORLD_BOUNDS.summitZ;
      shred.x = 0;
      shred.y = getHeight(0, shred.z);
      camPosInit = false;
    }

    const norm = getNormal(shred.x, shred.z);
    playerRig.root.position.set(shred.x, shred.y, shred.z);
    if (shred.isAirborne) {
      playerRig.root.rotation.set(shred.pitch, shred.heading, 0);
    } else {
      playerRig.root.rotation.set(-norm.z * 0.38, shred.heading, norm.x * 0.38);
    }
    animateCharacterRig(playerRig, {
      mode: isBike ? 'SNOWBIKE' : 'RIDE',
      showUnderGear: true,
      time: timeElapsed,
      isAirborne: shred.isAirborne,
      lean: shred.leanAngle,
      popCharge: shred.popCharge,
      grab: Boolean(shred.activeGrab),
      stance: shred.stance,
      isSwitch: shred.isSwitch,
      butterTilt: shred.butterTilt,
      pitch: 0,
    }, dt);

    if (shred.butterType && shred.butterType !== lastButterType && !shred.isAirborne) {
      lastButterType = shred.butterType;
      showCallout('BUTTER', shred.butterType, shred.isSwitch ? 'SWITCH PRESS' : 'STEEZY PRESS', 1.1);
    } else if (!shred.butterType) {
      lastButterType = null;
    }

    if (shred.isGrinding) {
      fx.emitSparks(shred.x, shred.y, shred.z, shred.heading, 6);
    }

    // Live GPU powder trench carving + low edge-only mist!
    if (!shred.isAirborne && shred.speed > 5) {
      const sideX = Math.cos(shred.heading);
      const sideZ = -Math.sin(shred.heading);
      if (world.trackBuffer) {
        if (isBike) {
          world.trackBuffer.stamp(shred.x, shred.z, 0.72, 0.65, 0.45);
        } else {
          world.trackBuffer.stamp(shred.x + sideX * 0.25, shred.z + sideZ * 0.25, 0.65, 0.55 + shred.slashIntensity * 0.3, 0.45 + shred.slashIntensity * 0.25);
          world.trackBuffer.stamp(shred.x - sideX * 0.25, shred.z - sideZ * 0.25, 0.65, 0.55 + shred.slashIntensity * 0.3, 0.45 + shred.slashIntensity * 0.25);
        }
      }
      if (shred.slashIntensity > 0.55 || input.backward) {
        const leanDir = Math.sign(shred.leanAngle || shred.turnRate || 1);
        fx.emitPowderSpray(shred.x, shred.y, shred.z, shred.heading, Math.min(0.95, shred.slashIntensity * 0.65), 3, leanDir);
      }
    }

    // Handle Trick / Stomp / Grind Events
    if (shred.lastEvent) {
      const ev = shred.lastEvent;
      if (ev.type === 'POP') {
        audio.playPop();
        fx.emitPowderSpray(shred.x, shred.y, shred.z, shred.heading, 1.1, 14);
      } else if (ev.type === 'GRIND_START') {
        audio.playGrind();
        showCallout('RAIL', ev.label, `FLOW x${shred.flowMultiplier.toFixed(1)}`, 1.2);
      } else if (ev.type === 'STOMP') {
        const perfect = ev.quality === 'PERFECT';
        audio.playStomp(perfect);
        fx.emitBurst(shred.x, shred.y + 0.2, shred.z, perfect ? 0x38bdf8 : 0xe0f2fe, perfect ? 26 : 16, perfect);
        fx.emitStompCrater(shred.x, shred.y, shred.z, ev.impact || (perfect ? 1.25 : 0.9));
        screenShake = perfect ? 0.32 : 0.16;
        showCallout(perfect ? '🌟 PERFECT STOMP' : 'CLEAN LANDING', ev.trick, `+${ev.points.toLocaleString()} PTS`, 1.85);
        saveShopState(shopState);
      } else if (ev.type === 'SKETCHY') {
        audio.playPunch(false);
        fx.emitStompCrater(shred.x, shred.y, shred.z, ev.impact || 1.1);
        screenShake = 0.4;
        showCallout('SKETCHY', ev.trick, 'FLOW RESET', 1.2);
      }
    }

    // Cinema letterbox bars during big air or WASTED
    document.body.classList.toggle('cinema-bars', shred.isAirborne && shred.airTime > 0.55 || anarchy.status === 'WASTED');

    // Ollie pop charge bar
    el.popWrap.classList.toggle('hidden', shred.popCharge <= 0.02);
    el.popFill.style.width = `${Math.round(shred.popCharge * 100)}%`;
  }

  // Record frame into Instant Replay ring buffer
  replay.record({
    x: shred.x,
    y: shred.y,
    z: shred.z,
    heading: shred.heading,
    pitch: shred.pitch,
    lean: shred.leanAngle,
    isAirborne: shred.isAirborne,
    grab: Boolean(shred.activeGrab),
    stance: shred.stance,
    isSwitch: shred.isSwitch,
    butterTilt: shred.butterTilt,
    popCharge: shred.popCharge,
    mode: anarchy.isUnstrapped ? 'BRAWL' : (equipment === 'SNOWBIKE' ? 'SNOWBIKE' : 'RIDE'),
  });

  // Advance Extreme Timed Events + Ghost Racing playback/recording
  if (eventState.active) {
    const scoreDelta = Math.max(0, shred.score - lastEventScoreRef);
    lastEventScoreRef = shred.score;
    const trickPts = shred.lastEvent?.type === 'STOMP' ? shred.lastEvent.points : 0;
    const evRes = stepEvent(eventState, { x: shred.x, z: shred.z }, scoreDelta, dt, trickPts);
    eventState = evRes.state;
    if (evRes.event) {
      if (evRes.event.type === 'GATE_PASS') {
        audio.playCrowdCheer();
        world.setEventGates(EXTREME_GATES, eventState.gateIndex);
        showCallout(`GATE ${evRes.event.gateNum}/6`, 'CLEARED!', `+${evRes.event.bonus} BONUS`, 1.15);
      } else if (evRes.event.type === 'GATE_MISS') {
        world.setEventGates(EXTREME_GATES, eventState.gateIndex);
      } else if (evRes.event.type === 'EVENT_FINISH') {
        audio.playCrowdCheer();
        world.setEventGates([], 0);
        const zId = getActiveZone().id;
        const sub = submitScore(leaderboards, {
          zone: zId,
          category: 'shred',
          name: 'YOU',
          score: eventState.runScore,
          detail: eventState.mode === 'EXTREME_RUN' ? `${eventState.gatesPassed}/6 GATES` : 'PIPE JAM',
        });
        leaderboards = sub.boards;
        saveLeaderboards(leaderboards);
        saveBestGhost(zId, eventState.runScore, ghostRecorder.getFrames());
        activeGhostData = loadBestGhost(zId);
        if (eventState.bestTrick > 0) {
          const ts = submitScore(leaderboards, { zone: zId, category: 'trick', name: 'YOU', score: eventState.bestTrick, detail: 'PRO RUN' });
          leaderboards = ts.boards;
          saveLeaderboards(leaderboards);
        }
        showCallout(sub.isNewRecord ? '🏆 NEW RECORD!' : 'EVENT FINISH', `${eventState.runScore.toLocaleString()} PTS`, sub.rank > 0 ? `Rank #${sub.rank} · Check [Y]` : '', 3.0);
        if (el.eventBtnLabel) el.eventBtnLabel.textContent = 'EVENT [N]';
      }
    }
    ghostRecorder.sample(eventState.elapsed, {
      x: shred.x, y: shred.y, z: shred.z, heading: shred.heading, pitch: shred.pitch,
    });
    const showGhost = ghostEnabled && activeGhostData.frames && activeGhostData.frames.length > 1;
    ghostRig.root.visible = Boolean(showGhost);
    if (showGhost) {
      const gp = ghostRecorder.evaluateAt(activeGhostData.frames, eventState.elapsed);
      if (gp) {
        ghostRig.root.position.set(gp.x, gp.y, gp.z);
        ghostRig.root.rotation.set(gp.pitch || 0, gp.heading || Math.PI, 0);
      }
    }
    el.eventHud.classList.remove('hidden');
    el.eventModeLbl.textContent = EVENT_MODES[eventState.mode].label;
    el.eventTimer.textContent = formatMMSS(eventState.timeLeft);
    el.eventProgress.textContent = eventState.mode === 'EXTREME_RUN'
      ? `GATES ${eventState.gatesPassed}/${eventState.totalGates}`
      : `HYPE ${Math.round(eventState.crowdHype)}%`;
    el.eventScore.textContent = `${eventState.runScore.toLocaleString()} PTS`;
  } else {
    el.eventHud.classList.add('hidden');
    ghostRig.root.visible = false;
  }

  // Persist high Anarchy score into Leaderboards automatically
  if (anarchy.score > lastAnarchyScoreSubmitted && anarchy.koCount > 0) {
    lastAnarchyScoreSubmitted = anarchy.score;
    const asub = submitScore(leaderboards, {
      zone: getActiveZone().id,
      category: 'anarchy',
      name: 'YOU',
      score: anarchy.score,
      detail: `${anarchy.koCount} KO`,
    });
    leaderboards = asub.boards;
    saveLeaderboards(leaderboards);
  }

  // Update 5★ Ski Patrol Chief Boss Health Bar
  const chief = entities.getChiefStatus();
  el.bossBar.classList.toggle('hidden', !chief.active);
  if (chief.active) {
    el.bossFill.style.width = `${Math.max(0, (chief.hp / chief.maxHp) * 100)}%`;
    el.bossHpText.textContent = `${chief.hp} / ${chief.maxHp}`;
  }

  // Feed newly earned Shred & Anarchy points into Drip & Quiver Shop bank
  const totalPts = (shred.score || 0) + (anarchy.score || 0);
  if (totalPts > lastTrackedPoints) {
    shopState = addBankPoints(shopState, totalPts - lastTrackedPoints);
    lastTrackedPoints = totalPts;
    if (timeElapsed - lastShopSaveAt > 3.0) {
      saveShopState(shopState);
      lastShopSaveAt = timeElapsed;
    }
  }

  // Update World, Avalanche Escape, NPCs, Snowmobiles, FX & Procedural Audio
  if (avalanche.active) {
    const avRes = stepAvalanche(avalanche, shred, entities.npcs, dt);
    avalanche = avRes.state;
    if (avRes.caughtNpcs.length > 0) {
      avRes.caughtNpcs.forEach((cn) => entities.buryNpcInAvalanche(cn, fx, audio));
    }
    if (avRes.playerCrested && timeElapsed - lastAvalancheCrestAt > 0.6) {
      lastAvalancheCrestAt = timeElapsed;
      shred.vz = Math.min(shred.vz, -34);
      shred.speed = Math.max(shred.speed, 34);
      screenShake = Math.max(screenShake, 0.65);
      showCallout('🌊 SURFING!', 'AVALANCHE CREST BOOST!', '', 0.9);
    }
    if (avRes.survivedNow) {
      shred.score += 2500;
      const sub = submitScore(leaderboards, {
        zone: getActiveZone().id,
        category: 'shred',
        name: 'YOU',
        score: shred.score,
        detail: `AVALANCHE (${avalanche.buriedCount} BURIED)`,
      });
      leaderboards = sub.boards;
      saveLeaderboards(leaderboards);
      audio.playCrowdCheer();
      showCallout('🏆 AVALANCHE SURVIVED!', '+2,500 PTS', `${avalanche.buriedCount} skiers buried!`, 3.0);
    }
    const prox = Math.max(0, Math.min(1, 1 - Math.abs(avalanche.marginMeters) / 140));
    audio.updateAvalanche(prox);
    el.avalancheHud.classList.remove('hidden');
    el.avMargin.textContent = avalanche.marginMeters >= 0
      ? `WALL ${Math.round(avalanche.marginMeters)}m BEHIND`
      : `SURFING CREST!`;
    el.avBuried.textContent = `BURIED ${avalanche.buriedCount}`;
  } else {
    audio.updateAvalanche(0);
    el.avalancheHud.classList.add('hidden');
  }
  world.updateAvalancheVisual(avalanche, timeElapsed, dt);

  if (!activeLiftRide) world.update(dt, timeElapsed, shred, false, null);
  entities.update({
    dt,
    elapsed: timeElapsed,
    camera,
    playerPos: { x: shred.x, y: shred.y, z: shred.z },
    anarchyState: anarchy,
    setAnarchyState: (next) => { anarchy = next; },
    fx,
    audio,
    trackBuffer: world.trackBuffer,
    heliPos: world.getHeliPosition(),
    onPerfectCounter: doPerfectCounter,
  });
  fx.update(dt, shred);
  audio.update(shred.speed, shred.isAirborne, shred.slashIntensity, anarchy.wantedStars, timeElapsed, equipment === 'SNOWBIKE' && !anarchy.isUnstrapped && !mountedSled);

  // Camera Director (Extreme Follow / Low Gimbal / FPV Drone / GTA Brawl Over-the-Shoulder)
  const fxDir = Math.sin(shred.heading);
  const fzDir = Math.cos(shred.heading);
  const rxDir = Math.cos(shred.heading);
  const rzDir = -Math.sin(shred.heading);

  if (activeLiftRide) {
    // Smooth scenic panoramic Lift Cam framing rider sitting in lift with valley unfolding below
    const isTbar = activeLiftRide.liftDef.isSurface;
    idealCam.set(shred.x + (shred.x > 0 ? -9.5 : 9.5), shred.y + (isTbar ? 3.2 : 4.2), shred.z - (isTbar ? 6.5 : 9.2));
    lookTarget.set(shred.x, shred.y + 0.4, shred.z + 4.5);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 64, dt * 3);
  } else if (anarchy.isUnstrapped) {
    if (anarchy.status === 'WASTED') {
      const a = timeElapsed * 0.7;
      idealCam.set(shred.x + Math.sin(a) * 6.5, shred.y + 4.4, shred.z + Math.cos(a) * 6.5);
      lookTarget.set(shred.x, shred.y + 0.6, shred.z);
    } else {
      const cFx = Math.sin(brawlCamYaw);
      const cFz = Math.cos(brawlCamYaw);
      const cRx = Math.cos(brawlCamYaw);
      const cRz = -Math.sin(brawlCamYaw);
      idealCam.set(shred.x - cFx * 5.2 + cRx * 1.1, shred.y + 2.55, shred.z - cFz * 5.2 + cRz * 1.1);
      lookTarget.set(shred.x + cFx * 3.8 + cRx * 0.2, shred.y + 1.25, shred.z + cFz * 3.8 + cRz * 0.2);
    }
    camera.fov = THREE.MathUtils.lerp(camera.fov, combatSlowMoTimer > 0 ? 46 : 56, dt * 7);
  } else {
    const mode = CAM_MODES[camIdx];
    const spdRatio = Math.min(1, shred.speed / 44);
    if (mode === 'LOW GIMBAL') {
      idealCam.set(shred.x - fxDir * 4.3 + rxDir * 0.9, shred.y + 1.35, shred.z - fzDir * 4.3 + rzDir * 0.9);
      lookTarget.set(shred.x + fxDir * 7, shred.y + 0.7, shred.z + fzDir * 7);
    } else if (mode === 'FPV DRONE') {
      idealCam.set(shred.x - fxDir * 6.4 + rxDir * Math.sin(timeElapsed * 1.2) * 1.8, shred.y + 3.2, shred.z - fzDir * 6.4);
      lookTarget.set(shred.x + fxDir * 5, shred.y + 0.4, shred.z + fzDir * 5);
    } else {
      // Extreme Hero Follow Cam — crisp side-offset framing the sideways snowboard stance, boots in bindings & deck!
      const pullBack = (equipment === 'SNOWBIKE' ? 6.9 : 5.9) + spdRatio * 1.1;
      const sideOff = equipment === 'SNOWBIKE' ? 0.95 : 1.05;
      idealCam.set(shred.x - fxDir * pullBack + rxDir * sideOff, shred.y + 3.25 + spdRatio * 0.3, shred.z - fzDir * pullBack + rzDir * sideOff);
      lookTarget.set(shred.x + fxDir * 5.8, shred.y + 0.62, shred.z + fzDir * 5.8);
    }
    camera.fov = THREE.MathUtils.lerp(camera.fov, 58 + spdRatio * 16, dt * 3.5);
  }
  camera.updateProjectionMatrix();

  // Keep camera above terrain surface
  const camGround = getHeight(idealCam.x, idealCam.z);
  if (idealCam.y < camGround + 1.1) idealCam.y = camGround + 1.1;

  if (!camPosInit) {
    camera.position.copy(idealCam);
    smoothLook.copy(lookTarget);
    camPosInit = true;
  } else {
    camera.position.lerp(idealCam, Math.min(1, dt * (anarchy.isUnstrapped ? 11 : 7.5)));
    smoothLook.lerp(lookTarget, Math.min(1, dt * 10));
  }
  camera.lookAt(smoothLook);

  if (screenShake > 0) {
    screenShake = Math.max(0, screenShake - rawDt * 2.4);
    camera.position.x += (Math.random() - 0.5) * screenShake * 0.55;
    camera.position.y += (Math.random() - 0.5) * screenShake * 0.55;
  }

  // Hijack / Lift Boarding / Throwable Prop prompt check
  const nearSled = !mountedSled && !activeLiftRide && entities.findNearestHijackableSled(shred.x, shred.z, 6.0);
  const nearLift = !mountedSled && !activeLiftRide && !nearSled && world.liftSystem.findNearestBoardableCarrier(shred.x, shred.z, 18);
  const nearProp = anarchy.isUnstrapped && !grabbedNpc && entities.findNearestProp(shred.x, shred.z, 4.6);
  if (nearProp) {
    el.hijackPrompt.innerHTML = `Press <kbd>T</kbd> or <kbd>X</kbd> to hurl ${nearProp.kind}`;
    el.hijackPrompt.classList.remove('hidden');
  } else if (nearSled) {
    el.hijackPrompt.innerHTML = `Press <kbd>E</kbd> to hijack ${nearSled.isSnowcat ? 'PistenBully Snowcat' : 'Ski-Doo Patrol Sled'}`;
    el.hijackPrompt.classList.remove('hidden');
  } else if (nearLift) {
    el.hijackPrompt.innerHTML = `Press <kbd>E</kbd> to board ${nearLift.liftDef.label}`;
    el.hijackPrompt.classList.remove('hidden');
  } else {
    el.hijackPrompt.classList.add('hidden');
  }

  // Center callout timer
  if (calloutTimer > 0) {
    calloutTimer -= rawDt;
    if (calloutTimer <= 0) el.callout.classList.add('hidden');
  }

  // Telemetry & HUD Sync (lightweight direct DOM writes)
  el.speed.textContent = String(Math.round(shred.speed * 3.6));
  el.score.textContent = (shred.score + anarchy.score).toLocaleString();
  el.mult.textContent = `x${shred.flowMultiplier.toFixed(1)}`;
  el.ko.textContent = String(anarchy.koCount);
  syncHUD();

  // FPS counter + Live Adaptive DPR Scaler (locks smooth 60 FPS across hardware)
  fpsAccum += rawDt;
  fpsFrames++;
  if (fpsAccum >= 0.5) {
    fpsValue = Math.round(fpsFrames / fpsAccum);
    if (fpsValue < 40 && dynamicDpr > 0.85) {
      dynamicDpr = Math.max(0.85, +(dynamicDpr - 0.15).toFixed(2));
      renderer.setPixelRatio(dynamicDpr);
    } else if (fpsValue >= 56 && dynamicDpr < QUALITY.dpr) {
      dynamicDpr = Math.min(QUALITY.dpr, +(dynamicDpr + 0.1).toFixed(2));
      renderer.setPixelRatio(dynamicDpr);
    }
    el.perfBadge.innerHTML = `FPS ${fpsValue} · <span id="quality-tier">${QUALITY.label}</span>`;
    fpsAccum = 0;
    fpsFrames = 0;
  }

  composer.render();
}

// Clean Debug / Inspection Handle for live verification
window.__ELEVATE__ = {
  getState: () => ({
    fps: fpsValue,
    quality: QUALITY.label,
    zone: getActiveZone().id,
    preset: world.getCurrentPreset().id,
    equipment,
    stance: shred.stance,
    isSwitch: Boolean(shred.isSwitch),
    replayActive: replay.isActive(),
    photoMode,
    musicEnabled: audio.isMusicEnabled(),
    ghostEnabled,
    eventMode: eventState.mode,
    eventActive: eventState.active,
    liftState: activeLiftRide ? world.liftSystem.getRidePose(activeLiftRide) : null,
    shopBank: shopState.bank,
    cameraMode: CAM_MODES[camIdx],
    shred: { x: +shred.x.toFixed(1), y: +shred.y.toFixed(1), z: +shred.z.toFixed(1), speedKmh: Math.round(shred.speed * 3.6), score: shred.score, isAirborne: shred.isAirborne },
    anarchy: { isUnstrapped: anarchy.isUnstrapped, weapon: anarchy.weapon, hp: Math.round(anarchy.hp), wantedStars: anarchy.wantedStars, koCount: anarchy.koCount, score: anarchy.score, status: anarchy.status },
    chief: entities.getChiefStatus(),
    npcCount: entities.npcs.length,
    koNpcs: entities.npcs.filter((n) => n.knockedOut).length,
    debrisCount: entities.debris.length,
  }),
  getEventState: () => eventState,
  getLeaderboards: () => leaderboards,
  startEvent: startEventMode,
  boardLift,
  cycleOrBoardLift,
  jumpOutOfLift,
  togglePhotoMode,
  toggleRanks,
  toggleMusic,
  toggleGhost,
  switchZone,
  toggleStance,
  toggleReplay,
  toggleShop,
  jumpToVillage,
  buyOrEquip: handleBuyOrEquip,
  cycleLighting,
  cycleCamera,
  cycleBoardStyle,
  toggleEquipment,
  setEquipment,
  toggleUnstrap: doToggleUnstrap,
  setWeapon: (w) => { anarchy = setWeapon(anarchy, w); syncHUD(); },
  getCombatState: () => ({
    comboStep: anarchy.comboStep,
    comboHits: anarchy.comboHits,
    rage: Math.round(anarchy.rage),
    dodging: (anarchy.dodgeTimer || 0) > 0,
    grabbing: Boolean(grabbedNpc),
    lockedId: lockedNpc ? lockedNpc.id : null,
    slowMo: combatSlowMoTimer > 0,
  }),
  dodge: doDodge,
  grappleOrThrow: doGrappleOrThrow,
  powerbombSlam: doPowerbombSlam,
  triggerFinisher: doFinisher,
  triggerAvalanche,
  throwNearestProp,
  getAvalancheState: () => avalanche,
  getPerfState: () => ({ fps: fpsValue, dpr: dynamicDpr, quality: QUALITY.label }),
  attack: (k = 'LIGHT') => executePlayerAttack(k),
  reset: resetToSummit,
};

// Non-blocking cloud leaderboard sync attempt (falls back cleanly to local storage + challenge codes)
syncLeaderboardsCloud(leaderboards, import.meta.env?.VITE_LEADERBOARD_URL || '').then((res) => {
  if (res.synced) {
    leaderboards = res.boards;
    if (el.ranksSyncBadge) el.ranksSyncBadge.textContent = 'CLOUD SYNCED';
  }
});

// Frame 1 intro callout
showCallout('CHUGACH MASSIF · ALASKA', 'ELEVATE', 'Press F anytime to Unstrap & Fight', 2.4);
syncHUD();
requestAnimationFrame(tick);
