import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { getTerrainHeight, getTerrainNormal } from './Terrain';
import { getZoneConfig } from './ZoneData';
import { getBoardConfig } from './BoardQuiver';
import { getGameMode, toggleGameMode, GAME_MODES } from './GameModeManager';

export function TopoMinimap({ 
  zoneId = 'alaska', 
  escortMode = 'OFF', 
  skyMode = 'DAY',
  activeBoardId = 'swallowtail',
  gameMode = 'FREESTYLE',
  binauralActive = false,
  onToggleEscort = null,
  onToggleSky = null,
  onToggleAvalanche = null,
  onSelectZone = null,
  onToggleReplay = null,
  onCycleBoard = null,
  onToggleGameMode = null,
  onToggleBuilder = null,
  onToggleCareer = null,
  onToggleBinaural = null
}) {
  const [telemetry, setTelemetry] = useState({
    elevationM: 1788,
    elevationFt: 5866,
    speedKmh: 0,
    speedMph: 0,
    gradeDeg: 42,
    gradePercent: 90,
    progress: 0,
    ghostProgress: 0,
    splitDelta: null,
    avalancheDist: null,
    isAirborne: false,
    score: 0,
    boardId: activeBoardId,
    peers: [],
  });

  const [activeSplit, setActiveSplit] = useState(null);
  const [showControls, setShowControls] = useState(false);

  const cfg = getZoneConfig(zoneId);

  useEffect(() => {
    let animId;
    let lastGate = null;

    const update = () => {
      if (typeof window !== 'undefined') {
        const player = window.playerWorldPos;
        const ghost = window.ghostWorldPos;
        const avState = window.avalancheState;

        if (player) {
          const runLength = 1550;
          const prog = Math.max(0, Math.min(1, (700 - player.z) / runLength));
          const ghostProg = ghost ? Math.max(0, Math.min(1, (700 - ghost.z) / runLength)) : 0;

          // Steepness grade from terrain normal
          const norm = getTerrainNormal(player.x, player.z);
          const slopeMag = Math.hypot(norm.x, norm.z);
          const gradeDeg = Math.round(Math.asin(Math.min(0.99, slopeMag)) * (180 / Math.PI));
          const gradePct = Math.round(Math.tan(gradeDeg * (Math.PI / 180)) * 100);

          // Elevation scaling
          const baseElev = parseInt(cfg.elevation, 10) || 1800;
          const elevM = Math.round(baseElev + (player.y - 180) * 0.8);
          const elevFt = Math.round(elevM * 3.28084);

          // Speed
          const speed = player.speed || 0;
          const speedKmh = Math.round(speed * 3.6);
          const speedMph = Math.round(speed * 2.237);

          // Check if new split passed
          if (window.lastSplitDelta !== undefined && window.lastGatePassed !== lastGate) {
            lastGate = window.lastGatePassed;
            setActiveSplit({
              gate: lastGate,
              delta: window.lastSplitDelta,
              splitData: window.lastGateSplit || null,
            });
            setTimeout(() => {
              setActiveSplit(null);
            }, 3800);
          }

          setTelemetry({
            elevationM: elevM,
            elevationFt: elevFt,
            speedKmh,
            speedMph,
            gradeDeg,
            gradePercent: gradePct,
            progress: prog,
            ghostProgress: ghostProg,
            splitDelta: window.lastSplitDelta,
            avalancheDist: avState && avState.active ? Math.round(avState.dist) : null,
            isAirborne: player.isAirborne,
            score: window.totalScore || 0,
            boardId: (typeof window !== 'undefined' && window.activeBoardId) ? window.activeBoardId : activeBoardId,
            skiersKO: window.skiersKO || 0,
            skiersBuried: window.skiersBuried || 0,
            gearLooted: window.gearLooted || 0,
            chainsLooted: window.chainsLooted || 0,
            goldChainsLooted: window.goldChainsLooted || 0,
            silverChainsLooted: window.silverChainsLooted || 0,
            alpineCash: window.alpineCash || 0,
            wantedStars: window.wantedStars || 0,
            isMounted: Boolean(window.playerRidingSnowmobile),
            lastLootCollected: window.lastLootCollected || null,
            gameMode: getGameMode(),
          });
        }
      }
      animId = requestAnimationFrame(update);
    };

    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [zoneId, cfg]);

  // Elevation Profile points (normalized 0 to 1 across run)
  const profileSvgW = 260;
  const profileSvgH = 60;
  const playerSvgX = Math.round(telemetry.progress * profileSvgW);
  const ghostSvgX = Math.round(telemetry.ghostProgress * profileSvgW);

  // Approximate mountain descent curve
  // Summit (Z=700, Y high) -> Cliff 0 (Z=600) -> Cliff 1 (Z=50) -> Cliff 2 (Z=-460) -> Base (Z=-850)
  const cliff0X = Math.round(((700 - 600) / 1550) * profileSvgW);
  const cliff1X = Math.round(((700 - 50) / 1550) * profileSvgW);
  const cliff2X = Math.round(((700 - -460) / 1550) * profileSvgW);

  return (
    <View pointerEvents="box-none" style={styles.hudContainer}>
      {/* 1. TOP HEADER: ZONE, CONDITIONS & SCORE */}
      <View pointerEvents="box-none" style={styles.topHeader}>
        <View style={styles.zoneBadge}>
          <Text style={[styles.zoneFlag, { color: cfg.zoneType === 'RESORT' ? '#38bdf8' : '#f59e0b' }]}>
            {cfg.zoneType === 'RESORT' ? '🚡 RESORT GONDOLA' : '🚁 100% HELI-OP BACKCOUNTRY'} • {cfg.continent}
          </Text>
          <Text style={styles.zoneTitle}>{cfg.name}</Text>
          <Text style={styles.zoneSubtitle}>{cfg.country} • {cfg.snowType}</Text>
        </View>

        {/* Unified Glass Stat Cluster (Board, Mode, Cash, Score) */}
        <View pointerEvents="box-none" style={styles.unifiedStatCluster}>
          {/* Board Quiver Badge */}
          {(() => {
            const bCfg = getBoardConfig(telemetry.boardId);
            return (
              <TouchableOpacity 
                activeOpacity={0.8}
                onPress={onCycleBoard}
                style={[styles.boardBadge, { borderColor: bCfg.colorAccent || '#38bdf8' }]}
              >
                <Text style={[styles.boardArchetype, { color: bCfg.colorAccent || '#38bdf8' }]}>
                  🏂 {bCfg.name.toUpperCase()}
                </Text>
                <Text style={styles.boardSpecs}>
                  {bCfg.length} • {bCfg.flexRating}
                </Text>
              </TouchableOpacity>
            );
          })()}

          {/* Game Mode Selector Badge */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onToggleGameMode}
            style={[styles.modeBadge, { borderColor: telemetry.gameMode === GAME_MODES.RACE ? '#f59e0b' : '#38bdf8' }]}
          >
            <Text style={[styles.modeTitle, { color: telemetry.gameMode === GAME_MODES.RACE ? '#f59e0b' : '#38bdf8' }]}>
              {telemetry.gameMode === GAME_MODES.RACE ? '🏁 RACE' : '🏂 FREESTYLE'}
            </Text>
            <Text style={styles.modeSub}>
              {telemetry.gameMode === GAME_MODES.RACE ? 'TIME SPLITS' : 'COMBOS & TRICKS'}
            </Text>
          </TouchableOpacity>

          {/* Alpine Cash & Score Cluster */}
          <View style={styles.scoreBadge}>
            <Text style={styles.scoreLabel}>💰 ${(telemetry.alpineCash || 0).toLocaleString()} • {telemetry.score.toLocaleString()} PTS</Text>
            {telemetry.gameMode === GAME_MODES.FREESTYLE && (telemetry.skiersKO > 0 || (telemetry.chainsLooted || 0) > 0) && (
              <Text style={styles.combatInline}>
                🥊 {telemetry.skiersKO} KO • ⛓️ {telemetry.chainsLooted || 0}
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Wanted Heat Stars Banner */}
      {(telemetry.wantedStars || 0) > 0 && (
        <View style={{
          position: 'absolute',
          top: 70,
          right: 20,
          backgroundColor: 'rgba(239, 68, 68, 0.92)',
          paddingHorizontal: 14,
          paddingVertical: 6,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: '#fca5a5',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6
        }}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13, letterSpacing: 1 }}>
            🚨 WANTED LEVEL: {'⭐'.repeat(Math.min(5, telemetry.wantedStars))}
          </Text>
        </View>
      )}

      {/* 2. SPLIT-TIME GATE BANNER */}
      {activeSplit && (
        <View style={[
          styles.splitBanner,
          {
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
            borderColor: (activeSplit.splitData && activeSplit.splitData.mode === 'RACE') ? (activeSplit.delta <= 0 ? '#22c55e' : '#ef4444') : ((activeSplit.splitData?.trickDelta || 0) >= 0 ? '#38bdf8' : '#ef4444'),
            borderWidth: 2,
          }
        ]}>
          {activeSplit.splitData && activeSplit.splitData.mode === 'RACE' ? (
            <View style={{ alignItems: 'center' }}>
              <Text style={[styles.splitText, { color: activeSplit.delta <= 0 ? '#4ade80' : '#f87171' }]}>
                🏁 {activeSplit.gate.toUpperCase()} RACE SPLIT: {activeSplit.delta <= 0 ? '' : '+'}{activeSplit.delta.toFixed(2)}s {activeSplit.delta <= 0 ? '▲ AHEAD OF GHOST' : '▼ BEHIND GHOST'}
              </Text>
              <Text style={styles.splitSubText}>
                SPEED: {activeSplit.splitData.playerSpeedKmh} km/h vs GHOST {activeSplit.splitData.ghostSpeedKmh} km/h
              </Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <Text style={[styles.splitText, { color: (activeSplit.splitData?.trickDelta || 0) >= 0 ? '#38bdf8' : '#f87171' }]}>
                🏂 {activeSplit.gate.toUpperCase()} FREESTYLE SPLIT: {(activeSplit.splitData?.trickDelta || 0) >= 0 ? '+' : ''}{activeSplit.splitData?.trickDelta || 0} TRICK PTS {(activeSplit.splitData?.trickDelta || 0) >= 0 ? '▲ AHEAD' : '▼ BEHIND'}
              </Text>
              <Text style={styles.splitSubText}>
                🥊 BURIED: {activeSplit.splitData?.playerBurials || 0} vs GHOST ({activeSplit.splitData?.ghostBurials || 0}) • 🎒 LOOT: {activeSplit.splitData?.playerLoot || 0} • ⛓️ CHAINS: {activeSplit.splitData?.playerChains || 0} vs GHOST ({activeSplit.splitData?.ghostChains || 0}) • ⏱️ {activeSplit.delta <= 0 ? '' : '+'}{activeSplit.delta.toFixed(2)}s
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Dynamic Loot Snatch Notification */}
      {telemetry.lastLootCollected && (Date.now() - telemetry.lastLootCollected.time < 2200) && (
        <View style={[
          styles.lootNotification,
          telemetry.lastLootCollected.isGold ? styles.lootNotificationGold : (telemetry.lastLootCollected.isChain ? styles.lootNotificationChain : null)
        ]}>
          <Text style={[styles.lootNotifText, telemetry.lastLootCollected.isGold && { color: '#fbbf24' }]}>
            {telemetry.lastLootCollected.isGold ? '✨ 18K SOLID GOLD ROPE CHAIN SNATCHED! ' : (telemetry.lastLootCollected.isChain ? '⛓️ STERLING SILVER CHAIN TAKEN! ' : '🎁 LOOT PICKUP: ')}
            +{telemetry.lastLootCollected.pts.toLocaleString()} PTS ({telemetry.lastLootCollected.name})
          </Text>
        </View>
      )}

      {/* 3. AVALANCHE CHASE ACTIVE WARNING */}
      {telemetry.avalancheDist !== null && (
        <View style={styles.avalancheWarning}>
          <Text style={styles.avalancheWarningText}>
            ⚠️ SLAB AVALANCHE CHASE: {telemetry.avalancheDist}M BEHIND! TUCK & OUTRUN!
          </Text>
        </View>
      )}

      {/* 4. BOTTOM GPS TOPO PROFILE & TELEMETRY CLUSTER */}
      <View pointerEvents="box-none" style={styles.bottomCluster}>
        {/* Telemetry Gauge Cards */}
        <View style={styles.telemetryRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>SPEED</Text>
            <Text style={styles.statVal}>{telemetry.speedKmh} <Text style={styles.statUnit}>km/h</Text></Text>
            <Text style={styles.statSub}>{telemetry.speedMph} mph</Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>SLOPE GRADE</Text>
            <Text style={styles.statVal}>{telemetry.gradeDeg}° <Text style={styles.statUnit}>pitch</Text></Text>
            <Text style={styles.statSub}>{telemetry.gradePercent}% slope</Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>ALTITUDE</Text>
            <Text style={styles.statVal}>{telemetry.elevationM} <Text style={styles.statUnit}>m</Text></Text>
            <Text style={styles.statSub}>{telemetry.elevationFt} ft</Text>
          </View>
        </View>

        {/* SVG Topo Elevation Profile & Fall-line Tracker */}
        <View style={styles.topoCard}>
          <View style={styles.topoHeader}>
            <Text style={styles.topoTitle}>FALL-LINE ELEVATION PROFILE</Text>
            <Text style={styles.topoProgress}>{Math.round(telemetry.progress * 100)}% DESCENDED</Text>
          </View>

          {/* 2D Elevation Profile SVG */}
          <View style={{ width: profileSvgW, height: profileSvgH, position: 'relative' }}>
            <svg width={profileSvgW} height={profileSvgH} style={{ overflow: 'visible' }}>
              <defs>
                <linearGradient id="topoGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity="0.1" />
                </linearGradient>
              </defs>

              {/* Slope profile line */}
              <path
                d={`M 0 10 Q ${cliff0X} 14, ${cliff1X * 0.7} 26 Q ${cliff1X} 38, ${cliff2X * 0.8} 44 Q ${cliff2X} 52, ${profileSvgW} 56 L ${profileSvgW} 60 L 0 60 Z`}
                fill="url(#topoGrad)"
                stroke="#38bdf8"
                strokeWidth="2"
              />

              {/* Cliff Hazard Drop Lines */}
              <line x1={cliff0X} y1="10" x2={cliff0X} y2="58" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="2,2" />
              <line x1={cliff1X} y1="18" x2={cliff1X} y2="58" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="2,2" />
              <line x1={cliff2X} y1="36" x2={cliff2X} y2="58" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="2,2" />

              {/* Ghost Marker */}
              {telemetry.ghostProgress > 0 && (
                <circle cx={ghostSvgX} cy="32" r="4.5" fill="#a855f7" stroke="#ffffff" strokeWidth="1" />
              )}

              {/* Remote & Freerider Peer Markers */}
              {telemetry.peers && telemetry.peers.map((peer, idx) => {
                const pz = peer.z !== undefined ? peer.z : (peer.pos ? peer.pos.z : 0);
                const pProg = Math.max(0, Math.min(1, (700 - pz) / 1550));
                const pSvgX = Math.round(pProg * profileSvgW);
                const isSim = peer.id && String(peer.id).startsWith('sim_');
                return (
                  <circle
                    key={peer.id || idx}
                    cx={pSvgX}
                    cy={isSim ? 34 : 26}
                    r={3.5}
                    fill={isSim ? '#38bdf8' : '#22c55e'}
                    stroke="#ffffff"
                    strokeWidth="1"
                    opacity="0.85"
                  />
                );
              })}

              {/* Player Current Marker (Pulsing Cyan) */}
              <circle cx={playerSvgX} cy="30" r="6" fill="#00ffff" stroke="#ffffff" strokeWidth="2" />
            </svg>
          </View>

          {/* Cliff Drop Labels */}
          <View style={styles.cliffLegend}>
            <Text style={styles.cliffText}>Summit</Text>
            <Text style={[styles.cliffText, { color: '#ef4444' }]}>Cliff 0</Text>
            <Text style={[styles.cliffText, { color: '#f59e0b' }]}>Cliff 1 (50m)</Text>
            <Text style={[styles.cliffText, { color: '#ef4444' }]}>Cliff 2 (80m)</Text>
            <Text style={styles.cliffText}>Lodge</Text>
          </View>
        </View>

        {/* Minimal Controls Toggle & Expandable Bar */}
        <View style={{ marginTop: 4, alignItems: 'flex-start' }}>
          <TouchableOpacity 
            activeOpacity={0.8}
            onPress={() => setShowControls(p => !p)}
            style={styles.controlsToggleBtn}
          >
            <Text style={styles.controlsToggleText}>
              ⌨️ {showControls ? 'HIDE CONTROLS' : 'CONTROLS / KEYBINDS'}
            </Text>
          </TouchableOpacity>

          {showControls && (
            <View style={styles.controlsBar}>
              <Text style={styles.controlItem}>[SPACE] POP / STOMP</Text>
              <Text style={styles.controlItem}>[SHIFT/J]+DIR GRABS</Text>
              <TouchableOpacity activeOpacity={0.7} onPress={onToggleEscort}>
                <Text style={[styles.controlItem, { color: escortMode !== 'OFF' ? '#38bdf8' : '#cbd5e1' }]}>[H] ESCORT: {escortMode}</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={onToggleSky}>
                <Text style={[styles.controlItem, { color: skyMode === 'NIGHT' ? '#a855f7' : (skyMode === 'ALPENGLOW' ? '#f97316' : '#cbd5e1') }]}>[L] SKY: {skyMode}</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={onToggleAvalanche}>
                <Text style={[styles.controlItem, { color: '#ef4444' }]}>[V] AVALANCHE</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={onToggleReplay}>
                <Text style={[styles.controlItem, { color: '#facc15' }]}>[P] REPLAY THEATER</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={onCycleBoard}>
                <Text style={[styles.controlItem, { color: '#38bdf8' }]}>[B] QUIVER</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={onToggleGameMode}>
                <Text style={[styles.controlItem, { color: telemetry.gameMode === GAME_MODES.RACE ? '#f59e0b' : '#38bdf8' }]}>
                  [G] {telemetry.gameMode}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={onToggleBuilder}>
                <Text style={[styles.controlItem, { color: '#a855f7' }]}>[C] BUILDER</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={onToggleCareer}>
                <Text style={[styles.controlItem, { color: '#ec4899' }]}>[J] CONTRACTS</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={onToggleBinaural}>
                <Text style={[styles.controlItem, { color: binauralActive ? '#22c55e' : '#cbd5e1' }]}>
                  [K] BINAURAL: {binauralActive ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hudContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'box-none',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: 68,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    pointerEvents: 'box-none',
  },
  zoneBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    maxWidth: 380,
  },
  zoneFlag: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  zoneTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  zoneSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  boardBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  boardArchetype: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  boardSpecs: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  boardAction: {
    color: '#94a3b8',
    fontSize: 9,
    fontWeight: '800',
    marginTop: 3,
    letterSpacing: 0.5,
  },
  modeBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  modeTitle: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  modeSub: {
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  modeAction: {
    color: '#94a3b8',
    fontSize: 9,
    fontWeight: '800',
    marginTop: 3,
    letterSpacing: 0.5,
  },
  combatBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(236, 72, 153, 0.45)',
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  combatStat: {
    color: '#f472b6',
    fontSize: 11,
    fontWeight: '800',
  },
  splitSubText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  scoreBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(234, 179, 8, 0.4)',
    alignItems: 'flex-end',
  },
  scoreLabel: {
    color: '#eab308',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  scoreValue: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
  },
  splitBanner: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    marginTop: 10,
  },
  splitText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1.0,
  },
  lootNotification: {
    alignSelf: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    paddingVertical: 7,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#38bdf8',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  lootNotificationGold: {
    borderColor: '#f59e0b',
    backgroundColor: 'rgba(30, 20, 5, 0.94)',
  },
  lootNotificationChain: {
    borderColor: '#e2e8f0',
    backgroundColor: 'rgba(25, 30, 45, 0.94)',
  },
  lootNotifText: {
    color: '#38bdf8',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  avalancheWarning: {
    alignSelf: 'center',
    backgroundColor: 'rgba(220, 38, 38, 0.92)',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fca5a5',
    marginTop: 8,
  },
  avalancheWarningText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  bottomCluster: {
    alignSelf: 'flex-start',
    pointerEvents: 'box-none',
  },
  telemetryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  statBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    minWidth: 84,
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  statVal: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  statUnit: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  statSub: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 1,
  },
  topoCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    width: 284,
    marginBottom: 8,
  },
  topoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  topoTitle: {
    color: '#38bdf8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  topoProgress: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  cliffLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  cliffText: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '700',
  },
  controlsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    maxWidth: 580,
    marginTop: 6,
  },
  controlItem: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
  },
  unifiedStatCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    pointerEvents: 'box-none',
  },
  combatInline: {
    color: '#f472b6',
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
  },
  controlsToggleBtn: {
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  controlsToggleText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
