export interface VoiceRoomSession {
  roomId: string;
  peerConnection: RTCPeerConnection | null;
  connected: boolean;
  disconnect: () => void;
}

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
];

/**
 * Initializes a WebRTC peer-to-peer proximity voice session for live venue audio rooms.
 */
export async function createProximityVoiceSession(roomId: string): Promise<VoiceRoomSession> {
  if (typeof RTCPeerConnection === 'undefined') {
    return { roomId, peerConnection: null, connected: false, disconnect: () => {} };
  }

  const pc = new RTCPeerConnection({ iceServers: DEFAULT_ICE_SERVERS });
  let localStream: MediaStream | null = null;

  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream!));
    } catch {
      // Microphone permission denied or unavailable in headless environment
    }
  }

  return {
    roomId,
    peerConnection: pc,
    connected: true,
    disconnect: () => {
      localStream?.getTracks().forEach((t) => t.stop());
      pc.close();
    },
  };
}
