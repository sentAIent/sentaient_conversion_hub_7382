import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { socket } from './socket';
import { RemotePlayer } from './RemotePlayer';
import { getTerrainHeight } from './Terrain';

// 3 Expert Freeriders that populate the mountain lines
const INITIAL_FREERIDERS = [
  { id: 'sim_kai', name: 'KAI // PRO', boardId: 'swallowtail', speed: 22, xCenter: -12, xAmp: 9, xFreq: 0.75, z: 850, zStart: 950, trickTimer: 4 },
  { id: 'sim_elena', name: 'ELENA // SPEED', boardId: 'gun', speed: 28, xCenter: 5, xAmp: 6, xFreq: 0.5, z: 650, zStart: 900, trickTimer: 7 },
  { id: 'sim_marcus', name: 'MARCUS // FREESTYLE', boardId: 'twin', speed: 19, xCenter: 14, xAmp: 11, xFreq: 1.1, z: 980, zStart: 1000, trickTimer: 2 },
];

const FREERIDER_TRICKS = ['METHOD AIR 540', 'RODEO 720', 'CORK 900', 'INDY NOSEBONE', 'TAIL TAP 360', 'SUPERMAN AIR'];

export function MultiplayerManager() {
  const [socketPlayers, setSocketPlayers] = useState({});
  const broadcastPeersRef = useRef({});
  const freeridersRef = useRef(INITIAL_FREERIDERS.map(f => ({ ...f })));
  const [, setRenderTrigger] = useState(0);

  // Unique local session ID
  const sessionId = useMemo(() => 'local_' + Math.random().toString(36).substring(2, 8), []);
  const broadcastChannelRef = useRef(null);
  const lastBroadcastRef = useRef(0);

  useEffect(() => {
    // 1. Socket.IO Listeners
    const handleGameState = (state) => {
      if (!state || !state.players) return;
      const others = { ...state.players };
      if (socket && socket.id) {
        delete others[socket.id];
      }
      setSocketPlayers(others);
    };

    if (socket) {
      socket.on('game_state', handleGameState);
    }

    // 2. Cross-tab BroadcastChannel
    try {
      if (typeof window !== 'undefined' && window.BroadcastChannel) {
        const bc = new BroadcastChannel('snowboard_mountain_session');
        broadcastChannelRef.current = bc;

        bc.onmessage = (event) => {
          const { type, senderId, data } = event.data || {};
          if (type === 'PLAYER_STATE' && senderId !== sessionId && data) {
            broadcastPeersRef.current[senderId] = {
              ...data,
              lastSeen: Date.now(),
            };
          } else if (type === 'PLAYER_LEAVE' && senderId) {
            delete broadcastPeersRef.current[senderId];
          }
        };

        window.addEventListener('beforeunload', () => {
          try {
            bc.postMessage({ type: 'PLAYER_LEAVE', senderId: sessionId });
          } catch (_) {}
        });
      }
    } catch (e) {
      console.warn('BroadcastChannel not available:', e);
    }

    return () => {
      if (socket) {
        socket.off('game_state', handleGameState);
      }
      if (broadcastChannelRef.current) {
        try {
          broadcastChannelRef.current.postMessage({ type: 'PLAYER_LEAVE', senderId: sessionId });
          broadcastChannelRef.current.close();
        } catch (_) {}
      }
    };
  }, [sessionId]);

  // Frame Loop: Update freeriders, broadcast local player, prune dead peers
  useFrame((state, delta) => {
    const now = Date.now();
    const dt = Math.min(delta, 0.05);
    const time = state.clock.getElapsedTime();

    // 1. Update Simulated Freeriders
    const freeriders = freeridersRef.current;
    for (let i = 0; i < freeriders.length; i++) {
      const rider = freeriders[i];
      rider.z -= rider.speed * dt;
      if (rider.z < -850) {
        rider.z = rider.zStart;
        rider.xCenter = (Math.random() - 0.5) * 24;
      }

      // Smooth sinusoidal carve
      const prevX = rider.x || rider.xCenter;
      const prevZ = rider.z + rider.speed * dt;
      rider.x = rider.xCenter + Math.sin(time * rider.xFreq + i * 2) * rider.xAmp;
      rider.y = getTerrainHeight(rider.x, rider.z) + 0.35;

      // Heading rotation
      const dx = rider.x - prevX;
      const dz = rider.z - prevZ;
      rider.rotationY = Math.atan2(dx, dz);
      rider.flex = Math.sin(time * 3.5 + i) * 0.22;

      // Periodic Trick Shoutout
      rider.trickTimer -= dt;
      if (rider.trickTimer <= 0) {
        rider.trickDisplay = FREERIDER_TRICKS[Math.floor(Math.random() * FREERIDER_TRICKS.length)];
        rider.trickTimer = 6 + Math.random() * 8; // Trick every 6-14s
      } else if (rider.trickTimer < rider.trickTimer - 2.5) {
        rider.trickDisplay = null;
      }
    }

    // 2. Broadcast local player to other tabs
    if (broadcastChannelRef.current && now - lastBroadcastRef.current > 50) {
      lastBroadcastRef.current = now;
      if (typeof window !== 'undefined' && window.playerWorldPos) {
        const p = window.playerWorldPos;
        try {
          broadcastChannelRef.current.postMessage({
            type: 'PLAYER_STATE',
            senderId: sessionId,
            data: {
              id: sessionId,
              name: window.playerName || 'RIDER 1',
              x: p.x,
              y: p.y,
              z: p.z,
              rotationY: p.rotationY,
              flex: p.flex || 0,
              boardId: p.boardId || 'swallowtail',
              trickDisplay: window.currentTrickDisplay || null,
            },
          });
        } catch (_) {}
      }
    }

    // 3. Prune stale BroadcastChannel peers (older than 3.5s)
    const peers = broadcastPeersRef.current;
    let peersChanged = false;
    for (const pid in peers) {
      if (now - peers[pid].lastSeen > 3500) {
        delete peers[pid];
        peersChanged = true;
      }
    }

    // 4. Assemble All Active Remote Players for Global Awareness
    const allPeers = [
      ...freeriders,
      ...Object.values(peers),
      ...Object.values(socketPlayers),
    ];

    if (typeof window !== 'undefined') {
      window.multiplayerPeers = allPeers;
    }
  });

  // Collect remote players for rendering
  const allActivePlayers = [
    ...freeridersRef.current,
    ...Object.values(broadcastPeersRef.current),
    ...Object.values(socketPlayers),
  ];

  return (
    <group name="multiplayer_session_root">
      {allActivePlayers.map((player) => (
        <RemotePlayer key={player.id} data={player} />
      ))}
    </group>
  );
}

