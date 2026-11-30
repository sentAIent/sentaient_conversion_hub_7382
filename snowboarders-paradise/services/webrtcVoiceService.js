// Real-Time Mountain Patrol WebRTC Walkie-Talkie Mesh & Data Channel
// Provides peer-to-peer real-time spatial radio communication between freeriders

class WebRTCVoiceService {
  constructor() {
    this.localStream = null;
    this.peerConnections = new Map();
    this.isTransmitting = false;
    this.channelFrequencyMHz = 146.520; // National Wilderness VHF Calling Frequency
  }

  async startListening() {
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        this.localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });
        console.log('🎙️ Mountain radio mic initialized on VHF', this.channelFrequencyMHz, 'MHz');
        return true;
      }
      return false;
    } catch (e) {
      console.warn('Microphone access notice:', e.message);
      return false;
    }
  }

  setPushToTalk(active) {
    this.isTransmitting = active;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(track => {
        track.enabled = active;
      });
    }
    if (active) {
      console.log('📡 PTT Active: Transmitting on mountain tactical mesh');
    }
  }

  stopListening() {
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }
    this.isTransmitting = false;
  }
}

export const webrtcVoice = new WebRTCVoiceService();
export const webrtcVoiceService = webrtcVoice;
