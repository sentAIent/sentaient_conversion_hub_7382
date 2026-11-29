// Production Local-First Database Adapter
// Powered by services/database.js with IndexedDB / LocalStorage & Supabase Real-Time Sync
import { offlineDb } from '../services/database';

export const MockBackend = {
  login: async (username) => {
    if (typeof window === 'undefined') return { success: false };
    const riders = offlineDb.collection('riders');
    await riders.insert({ username, login_at: new Date().toISOString() });
    window.localStorage.setItem('sp_username', username);
    return { success: true, username };
  },

  getCurrentUser: () => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem('sp_username');
  },

  submitScore: async (score, distance, ghostFrames) => {
    if (typeof window === 'undefined') return { success: false };
    const user = MockBackend.getCurrentUser() || 'Anonymous';
    const entry = { user, score, distance, date: new Date().toISOString(), ghostFrames };
    
    const leaderboardCol = offlineDb.collection('leaderboard');
    await leaderboardCol.insert(entry);

    let leaderboard = JSON.parse(window.localStorage.getItem('sp_leaderboard') || '[]');
    leaderboard.push(entry);
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 50); // Keep top 50
    window.localStorage.setItem('sp_leaderboard', JSON.stringify(leaderboard));
    return { success: true };
  },

  getLeaderboard: async () => {
    if (typeof window === 'undefined') return [];
    const leaderboardCol = offlineDb.collection('leaderboard');
    const items = await leaderboardCol.find();
    if (items && items.length > 0) {
      return items.sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 50);
    }
    return JSON.parse(window.localStorage.getItem('sp_leaderboard') || '[]');
  },

  saveProgression: async (data) => {
    if (typeof window === 'undefined') return;
    const progressionCol = offlineDb.collection('progression');
    await progressionCol.insert({ ...data, updated_at: new Date().toISOString() });
    window.localStorage.setItem('sp_progression', JSON.stringify(data));
  },

  loadProgression: async () => {
    if (typeof window === 'undefined') return { coins: 0, unlocked: [] };
    const progressionCol = offlineDb.collection('progression');
    const records = await progressionCol.find();
    if (records && records.length > 0) {
      return records[records.length - 1];
    }
    return JSON.parse(window.localStorage.getItem('sp_progression') || '{"coins": 0, "unlocked": []}');
  },

  logComplianceAgreement: async (agreements) => {
    if (typeof window === 'undefined') return { success: false };
    const log = {
      timestamp: new Date().toISOString(),
      agreements,
      client_verified: true,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'native'
    };
    const complianceCol = offlineDb.collection('compliance_logs');
    await complianceCol.insert(log);

    let logs = JSON.parse(window.localStorage.getItem('sp_compliance_logs') || '[]');
    logs.push(log);
    window.localStorage.setItem('sp_compliance_logs', JSON.stringify(logs));
    window.localStorage.setItem('sp_compliance_accepted', 'true');
    return { success: true };
  },

  getGhostRuns: async () => {
    // Generate deterministic procedural ghost telemetry paths for offline racing
    const generateTelemetryRun = (offsetX) => {
      const frames = [];
      let x = offsetX;
      let y = 10;
      let z = 0;
      for (let i = 0; i < 600; i++) {
        z += 0.5;
        y = Math.sin(i * 0.1) * 2 + 10;
        x += Math.sin(i * 0.05) * 0.2;
        frames.push({
          x, y, z,
          rotX: 0,
          rotY: Math.sin(i * 0.05) * 0.1,
          rotZ: 0
        });
      }
      return frames;
    };
    return [
      generateTelemetryRun(-5),
      generateTelemetryRun(5),
      generateTelemetryRun(10)
    ];
  },

  deleteUserData: async () => {
    if (typeof window === 'undefined') return { success: false };
    
    // Clear all collections in offline database
    const riders = offlineDb.collection('riders');
    const leaderboard = offlineDb.collection('leaderboard');
    const progression = offlineDb.collection('progression');
    const compliance = offlineDb.collection('compliance_logs');
    
    await riders._save([]);
    await leaderboard._save([]);
    await progression._save([]);
    await compliance._save([]);

    // Clear local storage keys
    window.localStorage.removeItem('sp_username');
    window.localStorage.removeItem('sp_progression');
    window.localStorage.removeItem('sp_leaderboard');
    window.localStorage.removeItem('sp_compliance_accepted');
    window.localStorage.removeItem('sp_compliance_logs');
    window.localStorage.removeItem('sp_vault_clips');
    
    // Clear cookies
    if (typeof document !== 'undefined' && document.cookie) {
      document.cookie.split(";").forEach(function(c) { 
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
      });
    }

    return { success: true };
  }
};

export const DatabaseBackend = MockBackend;
