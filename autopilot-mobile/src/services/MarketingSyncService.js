/**
 * MarketingSyncService.js
 * Synchronizes mobile app with SentAIent Marketing & Growth Studio backend.
 * Provides 432Hz/528Hz binaural soundscapes, custom neural voice profiles,
 * and mobile-ready video marketing assets.
 */

const SYNC_API_ENDPOINT = 'http://localhost:3000/api/sync/mobile';

// Embedded zero-latency fallback presets
const FALLBACK_BINAURAL_PRESETS = [
  {
    id: 'alpha_flow_432',
    name: 'Alpha Flow & Focused Clarity',
    carrierHz: 432,
    differentialHz: 10,
    brainwaveState: 'alpha',
    targetState: 'Flow state, deep focus, cognitive relaxation',
    chladniModes: { n: 3, m: 5 }
  },
  {
    id: 'theta_creative_432',
    name: 'Theta Lucid Meditation',
    carrierHz: 432,
    differentialHz: 6,
    brainwaveState: 'theta',
    targetState: 'Subconscious openness, high creativity, lucid calm',
    chladniModes: { n: 2, m: 4 }
  },
  {
    id: 'gamma_peak_528',
    name: 'Gamma Peak Problem Solving',
    carrierHz: 528,
    differentialHz: 40,
    brainwaveState: 'gamma',
    targetState: 'High-speed cognitive binding and peak alertness',
    chladniModes: { n: 5, m: 7 }
  },
  {
    id: 'delta_restorative_432',
    name: 'Delta Deep Slumber',
    carrierHz: 432,
    differentialHz: 2.5,
    brainwaveState: 'delta',
    targetState: 'Restorative non-REM sleep and physical regeneration',
    chladniModes: { n: 1, m: 2 }
  }
];

class MarketingSyncService {
  constructor() {
    this.cache = {
      binauralPresets: FALLBACK_BINAURAL_PRESETS,
      voiceProfiles: [],
      featuredAssets: [],
      lastSyncedAt: null
    };
  }

  async fetchLatestSyncData() {
    try {
      const response = await fetch(SYNC_API_ENDPOINT, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.success) {
        this.cache.binauralPresets = data.binauralPresets || FALLBACK_BINAURAL_PRESETS;
        this.cache.voiceProfiles = data.voiceProfiles || [];
        this.cache.featuredAssets = data.featuredAssets || [];
        this.cache.lastSyncedAt = data.timestamp || new Date().toISOString();
        console.log('[MarketingSyncService] Synced presets and voices successfully.');
      }
    } catch (err) {
      console.warn('[MarketingSyncService] Offline fallback active:', err.message);
    }
    return this.cache;
  }

  getBinauralPresets() {
    return this.cache.binauralPresets;
  }

  getVoiceProfiles() {
    return this.cache.voiceProfiles;
  }

  getFeaturedAssets() {
    return this.cache.featuredAssets;
  }

  getLastSyncedAt() {
    return this.cache.lastSyncedAt;
  }
}

export const marketingSync = new MarketingSyncService();
export default marketingSync;
