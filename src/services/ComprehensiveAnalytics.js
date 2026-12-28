/**
 * Comprehensive Analytics & Telemetry Engine for sentAIent
 * 
 * Features:
 * 1. Total Site Visit Duration (Persistent session, heartbeat, unload/visibility flush)
 * 2. 3D World Dwell Time (Exact seconds spent in each of the 16 worlds)
 * 3. App Dwell Time & In-App Feature Usage (Clicks, controls, audio toggles, tool usage)
 * 4. Inferred Engagement & Satisfaction (Dwell depth, interaction density, rage click detection)
 * 5. Error & Crash Telemetry (Exceptions, unhandled rejections, WebGL context loss + breadcrumbs)
 * 6. Explicit User Feedback (Ratings, liked features, suggestions for improvement)
 * 7. Daily Rollup Generator & Email Dispatcher to bleonard@sentaient.com
 */

import { getAuthHeaders } from '../utils/authToken.js';
import { getOrCreateAbAssignment, aggregateAbExperiments } from './abExperiments.js';
import {
  aggregateMindWaveEmbedEvents,
  loadLocalMindWaveEmbedEvents,
} from '../mindwave/embedAnalytics.js';
import {
  aggregateMayaEmbedEvents,
  loadLocalMayaEmbedEvents,
} from './mayaEmbedAnalytics.js';
import {
  aggregateSphinxEmbedEvents,
  loadLocalSphinxEmbedEvents,
} from '../sphinx/embedAnalytics.js';

const STORAGE_KEYS = {
  SESSION_ID: 'sentaient_analytics_session_id',
  VISITOR_ID: 'sentaient_analytics_visitor_id',
  SESSIONS: 'sentaient_analytics_sessions',
  WORLD_DWELL: 'sentaient_analytics_world_dwell',
  APP_DWELL: 'sentaient_analytics_app_dwell',
  PAGE_USAGE: 'sentaient_analytics_page_usage',
  FEATURE_USAGE: 'sentaient_analytics_feature_usage',
  ERRORS: 'sentaient_analytics_errors',
  FEEDBACK: 'sentaient_analytics_feedback',
  FAVORITE_VOTES: 'sentaient_favorite_votes_v1',
  AB_EVENTS: 'sentaient_analytics_ab_events',
  SETTINGS: 'sentaient_analytics_settings'
};

const DEFAULT_RECIPIENT = 'bleonard@sentaient.com';

class ComprehensiveAnalytics {
  constructor() {
    this.sessionId = this._getOrCreateSessionId();
    this.visitorId = this._getOrCreateVisitorId();
    this.sessionStartTime = Date.now();
    this.lastActiveTime = Date.now();
    
    // Active dwell tracking
    this.currentWorld = null;
    this.worldStartTime = null;
    this.currentApp = null;
    this.appStartTime = null;
    
    // Breadcrumbs for error investigation (last 10 user actions)
    this.breadcrumbs = [];
    
    // Rage click tracking (detects user frustration)
    this.clickHistory = [];
    this._lastServerSync = 0;

    this._initSessionRecord();
    this._setupGlobalListeners();
    this._startHeartbeat();
  }

  // --- Identifier Management ---
  _getOrCreateVisitorId() {
    try {
      let vid = localStorage.getItem(STORAGE_KEYS.VISITOR_ID);
      if (!vid) {
        vid = 'v_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
        localStorage.setItem(STORAGE_KEYS.VISITOR_ID, vid);
      }
      return vid;
    } catch {
      return 'v_temp_' + Date.now();
    }
  }

  _getOrCreateSessionId() {
    try {
      let sid = sessionStorage.getItem(STORAGE_KEYS.SESSION_ID);
      if (!sid) {
        sid = 's_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
        sessionStorage.setItem(STORAGE_KEYS.SESSION_ID, sid);
      }
      return sid;
    } catch {
      return 's_temp_' + Date.now();
    }
  }

  _initSessionRecord() {
    const signals = this._collectAudienceSignals();
    const abAssignment = getOrCreateAbAssignment();
    const session = {
      sessionId: this.sessionId,
      visitorId: this.visitorId,
      startTime: this.sessionStartTime,
      lastSeen: Date.now(),
      totalDurationSeconds: 0,
      entryPath: typeof window !== 'undefined' ? (window.location?.pathname || '/') : '/',
      referrer: typeof document !== 'undefined' ? document.referrer || 'Direct' : 'Direct',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      deviceType: this._getDeviceType(),
      screenResolution: (typeof window !== 'undefined' && window.screen) ? `${window.screen.width}x${window.screen.height}` : 'unknown',
      demographics: signals.demographics,
      technographics: signals.technographics,
      firmographics: {
        emailDomain: null,
        accountType: 'Unknown',
        companySize: null,
        industry: null,
        roleInterest: null,
        teamScale: null,
        selectedStack: null,
      },
      behavioral: {
        maxScrollDepthPct: 0,
        pagesVisited: [typeof window !== 'undefined' ? window.location.pathname : '/'],
        intentEvents: [],
        intentScore: 20,
        intentTier: 'Cold',
        inferredPersona: 'Explorer',
        experiments: abAssignment,
      },
      worldsVisited: {},
      appsVisited: {},
      featuresUsed: {},
      rageClicksDetected: 0,
      engagementScore: 50 // baseline
    };
    this._updateSessionInStore(session);
    this.trackPageVisit(session.entryPath, 'pyramid');
    if (typeof window !== 'undefined') {
      try {
        const expKey = `sentaient_ab_exposed_${this.sessionId}`;
        if (!sessionStorage.getItem(expKey)) {
          sessionStorage.setItem(expKey, '1');
          this._postToEndpoint('/.netlify/functions/analytics-ingest', {
            type: 'experiment_exposure',
            payload: {
              sessionId: this.sessionId,
              visitorId: this.visitorId,
              ...abAssignment,
            },
          });
        }
      } catch {}
      setTimeout(() => this._syncSessionToServer(true), 1500);
    }
  }

  trackPageVisit(pathname, appName = 'Global', durationSeconds = 1) {
    if (typeof window === 'undefined') return;
    try {
      const path = String(pathname || window.location?.pathname || '/');
      const pages = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAGE_USAGE) || '{}');
      if (!pages[path]) {
        pages[path] = { path, app: appName, visits: 0, totalSeconds: 0, avgSeconds: 0, maxScrollPct: 0, rageClicks: 0 };
      }
      pages[path].visits += 1;
      pages[path].totalSeconds += Math.max(0, Number(durationSeconds) || 0);
      pages[path].avgSeconds = Math.round(pages[path].totalSeconds / Math.max(1, pages[path].visits));
      pages[path].lastVisited = Date.now();
      localStorage.setItem(STORAGE_KEYS.PAGE_USAGE, JSON.stringify(pages));
    } catch {}
  }

  _collectAudienceSignals() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return { demographics: {}, technographics: {} };
    }
    const tz = (() => {
      try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; }
    })();
    const params = new URLSearchParams(window?.location?.search || '');
    const utm = {
      source: params.get('utm_source') || null,
      medium: params.get('utm_medium') || null,
      campaign: params.get('utm_campaign') || null,
      term: params.get('utm_term') || null,
      content: params.get('utm_content') || null,
    };
    const ref = ((typeof document !== 'undefined' ? document.referrer : '') || '').toLowerCase();
    let acquisitionChannel = 'Direct';
    if (utm.source || utm.campaign) acquisitionChannel = 'Paid / Campaign';
    else if (/perplexity|chatgpt|openai|claude|anthropic|copilot|you\.com/.test(ref)) acquisitionChannel = 'AI Search (GEO)';
    else if (/google|bing|duckduckgo|yahoo/.test(ref)) acquisitionChannel = 'Organic Search';
    else if (/linkedin|twitter|x\.com|reddit|youtube|instagram|facebook|tiktok/.test(ref)) acquisitionChannel = 'Social';
    else if (ref) acquisitionChannel = 'Referral';

    const ua = navigator.userAgent || '';
    const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) && !/Chrome\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : 'Other';
    const os = /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Other';

    let webgl2 = false;
    let gpuRenderer = null;
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (gl) {
        webgl2 = Boolean(c.getContext('webgl2'));
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) gpuRenderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
      }
    } catch {}

    return {
      demographics: {
        locale: navigator.language || 'en-US',
        languages: (navigator.languages || [navigator.language || 'en-US']).slice(0, 4),
        timezone: tz,
        regionHint: tz.split('/')[0] || 'Unknown',
        utm,
        acquisitionChannel,
      },
      technographics: {
        browser,
        os,
        cores: navigator.hardwareConcurrency || null,
        memoryGb: navigator.deviceMemory || null,
        connectionType: navigator.connection?.effectiveType || 'unknown',
        dpr: window.devicePixelRatio || 1,
        touchPoints: navigator.maxTouchPoints || 0,
        webgl2,
        webgpu: Boolean(navigator.gpu),
        gpuRenderer,
        pwaStandalone: Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches),
      },
    };
  }

  _getDeviceType() {
    if (typeof navigator === 'undefined') return 'Desktop';
    const ua = navigator.userAgent;
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
      return /iPad|Tablet/i.test(ua) ? 'Tablet' : 'Mobile';
    }
    return 'Desktop';
  }

  _setupGlobalListeners() {
    if (typeof window === 'undefined') return;

    // Flush & record duration on tab visibility change or unload
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this._flushCurrentDwells();
      } else {
        this.lastActiveTime = Date.now();
      }
    });

    window.addEventListener('beforeunload', () => {
      this._flushCurrentDwells();
    });

    // Detect rage clicks (3+ clicks within 700ms on the same area)
    window.addEventListener('click', (e) => {
      this.lastActiveTime = Date.now();
      const now = Date.now();
      const click = { x: e.clientX, y: e.clientY, time: now, target: e.target ? (e.target.tagName + (e.target.className ? '.' + e.target.className.toString().split(' ')[0] : '')) : '' };
      
      this._addBreadcrumb('click', { target: click.target, x: click.x, y: click.y });
      
      this.clickHistory.push(click);
      // Keep only recent clicks within 1.2s
      this.clickHistory = this.clickHistory.filter(c => now - c.time < 1200);
      
      if (this.clickHistory.length >= 3) {
        const recent = this.clickHistory.slice(-3);
        const maxDist = Math.max(
          Math.hypot(recent[0].x - recent[1].x, recent[0].y - recent[1].y),
          Math.hypot(recent[1].x - recent[2].x, recent[1].y - recent[2].y)
        );
        if (maxDist < 40) {
          this.trackRageClick(click.target);
          this.clickHistory = []; // reset
        }
      }
    });

    // Track max scroll depth for behavioral intent
    window.addEventListener('scroll', () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.round((window.scrollY / maxScroll) * 100));
      const session = this.getCurrentSession();
      if (session?.behavioral && pct > (session.behavioral.maxScrollDepthPct || 0)) {
        session.behavioral.maxScrollDepthPct = pct;
        this._recomputeIntent(session);
        this._updateSessionInStore(session);
      }
    }, { passive: true });

    // Error & Crash Listener: unhandled exceptions
    window.addEventListener('error', (event) => {
      this.trackError({
        type: 'uncaught_exception',
        message: event.message || 'Script error',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack || null
      });
    });

    // Error & Crash Listener: unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      this.trackError({
        type: 'unhandled_promise_rejection',
        message: typeof reason === 'string' ? reason : (reason?.message || 'Promise rejection'),
        stack: reason?.stack || String(reason)
      });
    });
  }

  _startHeartbeat() {
    if (typeof window === 'undefined') return;
    const timer = setInterval(() => {
      this._heartbeat();
    }, 5000); // every 5 seconds
    if (typeof timer?.unref === 'function') timer.unref();
  }

  _heartbeat() {
    const now = Date.now();
    // Only increment duration if user was active within last 2 minutes
    if (now - this.lastActiveTime < 120000) {
      const session = this.getCurrentSession();
      if (session) {
        session.totalDurationSeconds = Math.round((now - this.sessionStartTime) / 1000);
        session.lastSeen = now;
        session.engagementScore = this._computeEngagementScore(session);
        this._updateSessionInStore(session);
        this._syncSessionToServer(false);
      }
    }
  }

  _addBreadcrumb(action, data = {}) {
    this.breadcrumbs.push({
      time: new Date().toISOString(),
      action,
      world: this.currentWorld,
      app: this.currentApp,
      data
    });
    if (this.breadcrumbs.length > 12) {
      this.breadcrumbs.shift();
    }
  }

  // --- 3D World Dwell Tracking ---
  startWorldDwell(worldName) {
    if (!worldName) return;
    if (this.currentWorld === worldName) return; // already in this world
    
    // Close previous world if any
    if (this.currentWorld && this.worldStartTime) {
      this.endWorldDwell();
    }
    
    this.currentWorld = worldName;
    this.worldStartTime = Date.now();
    this._addBreadcrumb('enter_world', { world: worldName });
  }

  endWorldDwell() {
    if (!this.currentWorld || !this.worldStartTime) return;
    const durationSec = Math.max(1, Math.round((Date.now() - this.worldStartTime) / 1000));
    const worldName = this.currentWorld;
    
    this._recordWorldDuration(worldName, durationSec);
    this._addBreadcrumb('exit_world', { world: worldName, durationSec });
    this._syncSessionToServer(false);

    this.currentWorld = null;
    this.worldStartTime = null;
  }

  _recordWorldDuration(worldName, seconds) {
    try {
      // 1. Update in active session
      const session = this.getCurrentSession();
      if (session) {
        session.worldsVisited[worldName] = (session.worldsVisited[worldName] || 0) + seconds;
        this._updateSessionInStore(session);
      }

      // 2. Update aggregate world dwell store
      const allDwells = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORLD_DWELL) || '{}');
      if (!allDwells[worldName]) {
        allDwells[worldName] = { totalSeconds: 0, visitCount: 0, avgSeconds: 0 };
      }
      allDwells[worldName].totalSeconds += seconds;
      allDwells[worldName].visitCount += 1;
      allDwells[worldName].avgSeconds = Math.round(allDwells[worldName].totalSeconds / allDwells[worldName].visitCount);
      allDwells[worldName].lastVisited = Date.now();
      localStorage.setItem(STORAGE_KEYS.WORLD_DWELL, JSON.stringify(allDwells));
    } catch (e) {
      console.warn('[Analytics] Failed to record world duration', e);
    }
  }

  // --- App / Page Dwell Tracking ---
  startAppDwell(appName) {
    if (!appName) return;
    if (this.currentApp === appName) return;
    
    if (this.currentApp && this.appStartTime) {
      this.endAppDwell();
    }
    
    this.currentApp = appName;
    this.appStartTime = Date.now();
    this._addBreadcrumb('enter_app', { app: appName });
  }

  endAppDwell() {
    if (!this.currentApp || !this.appStartTime) return;
    const durationSec = Math.max(1, Math.round((Date.now() - this.appStartTime) / 1000));
    const appName = this.currentApp;
    
    this._recordAppDuration(appName, durationSec);
    this._addBreadcrumb('exit_app', { app: appName, durationSec });
    this._syncSessionToServer(false);

    this.currentApp = null;
    this.appStartTime = null;
  }

  _recordAppDuration(appName, seconds) {
    try {
      const session = this.getCurrentSession();
      if (session) {
        session.appsVisited[appName] = (session.appsVisited[appName] || 0) + seconds;
        this._updateSessionInStore(session);
      }

      const allApps = JSON.parse(localStorage.getItem(STORAGE_KEYS.APP_DWELL) || '{}');
      if (!allApps[appName]) {
        allApps[appName] = { totalSeconds: 0, visitCount: 0, avgSeconds: 0 };
      }
      allApps[appName].totalSeconds += seconds;
      allApps[appName].visitCount += 1;
      allApps[appName].avgSeconds = Math.round(allApps[appName].totalSeconds / allApps[appName].visitCount);
      allApps[appName].lastVisited = Date.now();
      localStorage.setItem(STORAGE_KEYS.APP_DWELL, JSON.stringify(allApps));
    } catch (e) {
      console.warn('[Analytics] Failed to record app duration', e);
    }
  }

  // --- In-App Feature Usage Tracking ---
  trackFeature(appName, featureName, metadata = {}) {
    try {
      const targetApp = appName || this.currentApp || this.currentWorld || 'Global';
      const key = `${targetApp}::${featureName}`;
      
      this._addBreadcrumb('use_feature', { app: targetApp, feature: featureName, ...metadata });
      
      // 1. Session store
      const session = this.getCurrentSession();
      if (session) {
        session.featuresUsed[key] = (session.featuresUsed[key] || 0) + 1;
        this._updateSessionInStore(session);
      }

      // 2. Global feature store
      const features = JSON.parse(localStorage.getItem(STORAGE_KEYS.FEATURE_USAGE) || '{}');
      if (!features[key]) {
        features[key] = { app: targetApp, feature: featureName, count: 0, lastUsed: 0 };
      }
      features[key].count += 1;
      features[key].lastUsed = Date.now();
      localStorage.setItem(STORAGE_KEYS.FEATURE_USAGE, JSON.stringify(features));
    } catch (e) {
      console.warn('[Analytics] Failed to track feature', e);
    }
  }

  // --- Friction & Rage Click Tracking ---
  trackRageClick(elementIdentifier) {
    try {
      const session = this.getCurrentSession();
      if (session) {
        session.rageClicksDetected = (session.rageClicksDetected || 0) + 1;
        this._updateSessionInStore(session);
      }
      this.trackError({
        type: 'user_friction_rage_click',
        message: `Rapid repeated clicks on ${elementIdentifier}`,
        filename: window.location.pathname,
        isWarning: true
      });
    } catch {}
  }

  // --- Error & Crash Incident Telemetry ---
  trackError(errorDetails) {
    try {
      const errorEntry = {
        id: 'err_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toISOString(),
        world: this.currentWorld || 'N/A',
        app: this.currentApp || window?.location?.pathname || 'N/A',
        type: errorDetails.type || 'error',
        message: errorDetails.message || 'Unknown error',
        filename: errorDetails.filename || 'unknown',
        lineno: errorDetails.lineno || 0,
        stack: errorDetails.stack || null,
        isWarning: !!errorDetails.isWarning,
        breadcrumbs: [...this.breadcrumbs],
        sessionId: this.sessionId,
        device: this._getDeviceType()
      };

      const errors = JSON.parse(localStorage.getItem(STORAGE_KEYS.ERRORS) || '[]');
      errors.unshift(errorEntry);
      // Keep last 150 errors
      if (errors.length > 150) errors.pop();
      localStorage.setItem(STORAGE_KEYS.ERRORS, JSON.stringify(errors));

      // Attempt to send to Netlify ingest endpoint asynchronously
      this._postToEndpoint('/.netlify/functions/analytics-ingest', { type: 'error_incident', payload: errorEntry });
    } catch (e) {
      console.warn('[Analytics] Failed to track error incident', e);
    }
  }

  // --- Explicit User Feedback Collection ---
  submitFeedback({ rating, liked, suggestions, appName, worldName, email, preferredReward, rewardCode, favoriteVotes }) {
    try {
      const storedVotes = favoriteVotes || this.getFavoriteVotes();
      const feedbackEntry = {
        id: 'fb_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toISOString(),
        rating: Number(rating) || 5, // 1 - 5
        liked: liked || '',
        suggestions: suggestions || '',
        app: appName || this.currentApp || 'General',
        world: worldName || this.currentWorld || 'General',
        userEmail: email || null,
        preferredReward: preferredReward || null,
        rewardCode: rewardCode || null,
        favoriteVotes: storedVotes,
        sessionId: this.sessionId,
        timeOnSiteSeconds: Math.round((Date.now() - this.sessionStartTime) / 1000)
      };

      const allFeedback = JSON.parse(localStorage.getItem(STORAGE_KEYS.FEEDBACK) || '[]');
      allFeedback.unshift(feedbackEntry);
      if (allFeedback.length > 200) allFeedback.pop();
      localStorage.setItem(STORAGE_KEYS.FEEDBACK, JSON.stringify(allFeedback));

      this._addBreadcrumb('submitted_feedback', { rating, liked, suggestions });
      this._postToEndpoint('/.netlify/functions/analytics-ingest', { type: 'user_feedback', payload: feedbackEntry });
      
      return { success: true, entry: feedbackEntry };
    } catch (e) {
      console.warn('[Analytics] Failed to save feedback', e);
      return { success: false, error: e.message };
    }
  }

  // --- Individual Quick Votes (Tint Color, Background, Ecosystem App) ---
  getFavoriteVotes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.FAVORITE_VOTES);
      const parsed = raw ? JSON.parse(raw) : null;
      return {
        tintColor: parsed?.tintColor || null,
        background: parsed?.background || null,
        app: parsed?.app || null,
      };
    } catch {
      return { tintColor: null, background: null, app: null };
    }
  }

  submitFavoriteVote({ category, value, label, appName, worldName }) {
    const validCategories = ['tintColor', 'background', 'app'];
    if (!validCategories.includes(category) || !value) {
      return { success: false, error: 'Invalid vote category or value' };
    }
    try {
      const current = this.getFavoriteVotes();
      const voteEntry = {
        id: 'vote_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toISOString(),
        category,
        value: String(value),
        label: String(label || value),
        appName: appName || this.currentApp || 'General',
        worldName: worldName || this.currentWorld || 'General',
        sessionId: this.sessionId,
        visitorId: this.visitorId,
        path: typeof window !== 'undefined' ? window.location.pathname : '/',
      };
      const updated = {
        ...current,
        [category]: {
          value: voteEntry.value,
          label: voteEntry.label,
          timestamp: voteEntry.timestamp,
        },
      };
      localStorage.setItem(STORAGE_KEYS.FAVORITE_VOTES, JSON.stringify(updated));
      this._addBreadcrumb('submitted_favorite_vote', { category, value: voteEntry.value });
      this._postToEndpoint('/.netlify/functions/analytics-ingest', {
        type: 'favorite_vote',
        payload: voteEntry,
      });
      return { success: true, entry: voteEntry, votes: updated };
    } catch (e) {
      console.warn('[Analytics] Failed to save favorite vote', e);
      return { success: false, error: e.message };
    }
  }

  // --- Multivariate A/B Experiment Telemetry ---
  _recordAbEvent(type, payload) {
    try {
      const entry = {
        id: 'ab_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toISOString(),
        type,
        sessionId: this.sessionId,
        visitorId: this.visitorId,
        ...payload,
        experiments: getOrCreateAbAssignment(),
      };
      if (typeof localStorage !== 'undefined') {
        const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.AB_EVENTS) || '[]');
        list.unshift(entry);
        if (list.length > 300) list.pop();
        localStorage.setItem(STORAGE_KEYS.AB_EVENTS, JSON.stringify(list));
      }
      this._addBreadcrumb(type, payload);
      this._postToEndpoint('/.netlify/functions/analytics-ingest', { type, payload: entry });
      return entry;
    } catch {
      return null;
    }
  }

  trackExperimentOverride(factor, fromValue, toValue) {
    return this._recordAbEvent('experiment_override', {
      factor: String(factor || ''),
      fromValue: fromValue == null ? null : String(fromValue),
      toValue: toValue == null ? null : String(toValue),
    });
  }

  trackAutoTourEvent(eventName, details = {}) {
    return this._recordAbEvent('auto_tour_metric', {
      eventName: String(eventName || ''),
      ...details,
    });
  }

  // --- Inferred Engagement Score Calculation (0-100) ---
  _computeEngagementScore(session) {
    let score = 50;
    // Dwell time factor (+ up to 30 pts)
    const duration = session.totalDurationSeconds || 0;
    if (duration > 300) score += 30; // 5+ min
    else if (duration > 120) score += 20; // 2+ min
    else if (duration > 45) score += 10;
    else if (duration < 10) score -= 15; // bounce

    // Worlds visited (+ up to 15 pts)
    const worldsCount = Object.keys(session.worldsVisited || {}).length;
    score += Math.min(worldsCount * 4, 15);

    // Feature usage (+ up to 15 pts)
    const featuresCount = Object.values(session.featuresUsed || {}).reduce((a, b) => a + b, 0);
    score += Math.min(featuresCount * 3, 15);

    // Friction penalty
    if (session.rageClicksDetected > 0) {
      score -= Math.min(session.rageClicksDetected * 8, 25);
    }

    return Math.max(0, Math.min(100, score));
  }

  _flushCurrentDwells() {
    if (this.currentWorld && this.worldStartTime) {
      const dur = Math.max(1, Math.round((Date.now() - this.worldStartTime) / 1000));
      this._recordWorldDuration(this.currentWorld, dur);
      this.worldStartTime = Date.now(); // reset start so not double-counted
    }
    if (this.currentApp && this.appStartTime) {
      const dur = Math.max(1, Math.round((Date.now() - this.appStartTime) / 1000));
      this._recordAppDuration(this.currentApp, dur);
      this.appStartTime = Date.now();
    }
    this._syncSessionToServer(true, true);
  }

  // --- Storage & Sync Utilities ---
  getCurrentSession() {
    try {
      const sessions = JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSIONS) || '{}');
      return sessions[this.sessionId] || null;
    } catch {
      return null;
    }
  }

  _updateSessionInStore(session) {
    try {
      const sessions = JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSIONS) || '{}');
      sessions[session.sessionId] = session;
      
      // Keep only last 50 sessions to conserve localStorage
      const keys = Object.keys(sessions);
      if (keys.length > 50) {
        delete sessions[keys[0]];
      }
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    } catch (e) {
      console.warn('[Analytics] Failed to save session store', e);
    }
  }

  _isLocalDev() {
    return (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    );
  }

  _syncSessionToServer(force = false, useBeacon = false) {
    if (this._isLocalDev()) return;
    const now = Date.now();
    if (!force && now - (this._lastServerSync || 0) < 25000) return;
    const session = this.getCurrentSession();
    if (!session) return;
    this._lastServerSync = now;
    this._postToEndpoint('/.netlify/functions/analytics-ingest', { type: 'session_sync', payload: session }, useBeacon);
  }

  _postToEndpoint(url, data, useBeacon = false) {
    if (typeof fetch === 'undefined') return;
    if (this._isLocalDev()) return;
    try {
      const bodyStr = JSON.stringify(data);
      if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([bodyStr], { type: 'application/json' });
        if (navigator.sendBeacon(url, blob)) return;
      }
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: true
      }).catch(() => {
        // Silently catch endpoint unavailability
      });
    } catch {}
  }

  // --- Firmographic & High-Intent Tracking ---
  _recomputeIntent(session) {
    if (!session) return;
    const b = session.behavioral || (session.behavioral = { maxScrollDepthPct: 0, pagesVisited: [], intentEvents: [], intentScore: 20, intentTier: 'Cold', inferredPersona: 'Explorer' });
    const f = session.firmographics || {};
    const intentWeights = {
      maya_query: 10,
      sandbox_opened: 15,
      enter_experience_clicked: 15,
      passport_activated: 20,
      assessment_completed: 25,
      stack_selected: 25,
      checkout_initiated: 35,
    };
    let score = 20 + Math.min(15, Math.round((b.maxScrollDepthPct || 0) * 0.15));
    score += Math.min(15, Object.keys(session.worldsVisited || {}).length * 3);
    if (f.accountType === 'Corporate') score += 10;
    for (const ev of (b.intentEvents || [])) {
      score += intentWeights[ev.name] || 5;
    }
    score = Math.min(100, score);
    b.intentScore = score;
    b.intentTier = score >= 70 ? 'Hot' : score >= 35 ? 'Warm' : 'Cold';

    const role = String(f.roleInterest || f.selectedStack || '').toLowerCase();
    const worldsStr = Object.keys(session.worldsVisited || {}).join(' ').toLowerCase();
    if (role.includes('real-estate') || worldsStr.includes('sphinx')) b.inferredPersona = 'Real Estate & Geospatial Buyer';
    else if (role.includes('quant') || worldsStr.includes('contango') || worldsStr.includes('liquid')) b.inferredPersona = 'Quant & Finance Trader';
    else if (role.includes('enterprise-infra') || worldsStr.includes('lightspeed') || worldsStr.includes('matrix')) b.inferredPersona = 'AI CTO & Infrastructure';
    else if (role.includes('autonomous-founder') || worldsStr.includes('pyramid') || worldsStr.includes('autopilot')) b.inferredPersona = 'Autonomous Founder';
  }

  enrichFirmographics(fields = {}) {
    const session = this.getCurrentSession();
    if (!session) return;
    const f = session.firmographics || (session.firmographics = {});
    if (fields.email && String(fields.email).includes('@')) {
      const domain = String(fields.email).split('@')[1].toLowerCase();
      f.emailDomain = domain;
      const freeDomains = new Set(['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'proton.me', 'protonmail.com', 'aol.com']);
      f.accountType = freeDomains.has(domain) ? 'Personal' : 'Corporate';
    }
    ['companySize', 'industry', 'roleInterest', 'teamScale', 'selectedStack'].forEach((k) => {
      if (fields[k]) f[k] = fields[k];
    });
    this._recomputeIntent(session);
    this._updateSessionInStore(session);
    this._syncSessionToServer(true);
  }

  trackIntent(eventName, metadata = {}) {
    const session = this.getCurrentSession();
    if (!session) return;
    const b = session.behavioral || (session.behavioral = { maxScrollDepthPct: 0, pagesVisited: [], intentEvents: [], intentScore: 20, intentTier: 'Cold', inferredPersona: 'Explorer' });
    const path = typeof window !== 'undefined' ? window.location.pathname : '/';
    if (!b.pagesVisited.includes(path)) b.pagesVisited.push(path);
    b.intentEvents = [{ name: eventName, metadata, ts: Date.now() }, ...(b.intentEvents || [])].slice(0, 30);
    this._recomputeIntent(session);
    this._updateSessionInStore(session);
    this._addBreadcrumb('intent', { eventName, ...metadata });
    this._syncSessionToServer(true);
    this._postToEndpoint('/.netlify/functions/analytics-ingest', {
      type: 'intent_event',
      payload: {
        sessionId: this.sessionId,
        visitorId: this.visitorId,
        appName: metadata?.appId || this.currentApp || this.currentWorld || 'Global',
        path,
        eventName,
        metadata,
        intentScore: session.behavioral.intentScore,
        intentTier: session.behavioral.intentTier,
        inferredPersona: session.behavioral.inferredPersona,
      },
    });
  }

  _normalizeFeedbackEntry(item, defaultApp = 'Global') {
    if (!item || typeof item !== 'object') return null;
    const parsedRating = Number(item.rating);
    const rating = Number.isFinite(parsedRating)
      ? Math.max(1, Math.min(5, parsedRating))
      : 5;
    const liked = item.liked ?? item.favorite ?? '';
    const suggestions = item.suggestions ?? item.improvements ?? '';
    const timestamp = item.timestamp || item.submittedAt || new Date().toISOString();
    const id = item.id || `${timestamp}|${liked}|${suggestions}`;
    return {
      ...item,
      id,
      app: item.app || defaultApp,
      rating,
      liked,
      suggestions,
      timestamp,
    };
  }

  _mergeFeedbackLists(primary = [], secondary = []) {
    const merged = [];
    const seen = new Set();
    for (const raw of [...(Array.isArray(primary) ? primary : []), ...(Array.isArray(secondary) ? secondary : [])]) {
      const normalized = this._normalizeFeedbackEntry(raw, raw?.app || 'Global');
      if (!normalized) continue;
      const dedupeKey = normalized.id || `${normalized.timestamp}|${normalized.liked}|${normalized.suggestions}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      merged.push(normalized);
    }
    return merged.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());
  }

  _getMergedLocalFeedback() {
    let coreFeedback = [];
    let mindwaveFeedback = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.FEEDBACK) || '[]');
      if (Array.isArray(parsed)) {
        coreFeedback = parsed.map((item) => this._normalizeFeedbackEntry(item, 'Global')).filter(Boolean);
      }
    } catch {}
    try {
      const parsedMw = JSON.parse(localStorage.getItem('mindwave_feedback_submissions') || '[]');
      if (Array.isArray(parsedMw)) {
        mindwaveFeedback = parsedMw.map((item) => this._normalizeFeedbackEntry(item, 'MindWave')).filter(Boolean);
      }
    } catch {}
    return this._mergeFeedbackLists(coreFeedback, mindwaveFeedback);
  }

  async fetchRemoteAnalyticsData() {
    const localData = this.getAllAnalyticsData();
    if (typeof fetch === 'undefined' || this._isLocalDev()) {
      return { ...localData, dataSource: 'local' };
    }
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/.netlify/functions/analytics-ingest', { method: 'GET', headers });
      if (!res.ok) return { ...localData, dataSource: 'local' };
      const remote = await res.json();
      const hasRemoteData =
        remote &&
        remote.source === 'supabase' &&
        ((Array.isArray(remote.sessions) && remote.sessions.length > 0) ||
          (Array.isArray(remote.feedback) && remote.feedback.length > 0) ||
          (Array.isArray(remote.errors) && remote.errors.length > 0) ||
          (remote.mindwaveEmbed?.totalEvents || 0) > 0 ||
          (remote.sphinxEmbed?.totalEvents || 0) > 0 ||
          (remote.mayaEmbed?.totalEvents || 0) > 0);
      if (hasRemoteData) {
        const mergedFeedback = this._mergeFeedbackLists(remote.feedback || [], localData.feedback || []);
        const mergedCsat = mergedFeedback.length > 0
          ? (mergedFeedback.reduce((acc, f) => acc + (Number(f.rating) || 5), 0) / mergedFeedback.length).toFixed(1)
          : (remote.kpis?.csatScore || localData.kpis?.csatScore || '5.0');
        const resolvedMindWaveEmbed =
          remote.mindwaveEmbed?.totalEvents > 0
            ? remote.mindwaveEmbed
            : localData.mindwaveEmbed;
        const resolvedSphinxEmbed =
          remote.sphinxEmbed?.totalEvents > 0
            ? remote.sphinxEmbed
            : localData.sphinxEmbed;
        const resolvedMayaEmbed =
          remote.mayaEmbed?.totalEvents > 0
            ? remote.mayaEmbed
            : localData.mayaEmbed;
        return {
          ...localData,
          ...remote,
          feedback: mergedFeedback,
          mindwaveEmbed: resolvedMindWaveEmbed,
          sphinxEmbed: resolvedSphinxEmbed,
          mayaEmbed: resolvedMayaEmbed,
          abExperiments: remote.abExperiments || localData.abExperiments,
          favoriteVotes: remote.favoriteVotes || localData.favoriteVotes,
          kpis: {
            ...(localData.kpis || {}),
            ...(remote.kpis || {}),
            totalFeedback: mergedFeedback.length,
            csatScore: mergedCsat,
            mindwavePlays: resolvedMindWaveEmbed?.totalPlays || 0,
            mindwaveListenSeconds: resolvedMindWaveEmbed?.totalListenSeconds || 0,
            mindwaveActiveHosts: resolvedMindWaveEmbed?.uniqueHosts || 0,
            sphinxOpens: resolvedSphinxEmbed?.totalOpens || 0,
            sphinxProfileSaves: resolvedSphinxEmbed?.profileSaves || 0,
            sphinxActiveHosts: resolvedSphinxEmbed?.uniqueHosts || 0,
            mayaEmbedImpressions: resolvedMayaEmbed?.totalImpressions || 0,
            mayaEmbedOpens: resolvedMayaEmbed?.totalOpens || 0,
            mayaEmbedTurns: resolvedMayaEmbed?.totalTurns || 0,
            mayaEmbedActiveSeconds: resolvedMayaEmbed?.totalActiveSeconds || 0,
            mayaEmbedActiveHosts: resolvedMayaEmbed?.uniqueHosts || 0,
            mayaEmbedLeads: resolvedMayaEmbed?.totalLeads || 0,
          },
          settings: localData.settings,
          dataSource: 'supabase',
        };
      }
    } catch {}
    return { ...localData, dataSource: 'local' };
  }

  // --- Data Getter for Admin Dashboard ---
  getAllAnalyticsData() {
    try {
      const sessions = Object.values(JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSIONS) || '{}'));
      const worlds = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORLD_DWELL) || '{}');
      const apps = JSON.parse(localStorage.getItem(STORAGE_KEYS.APP_DWELL) || '{}');
      const pages = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAGE_USAGE) || '{}');
      const features = JSON.parse(localStorage.getItem(STORAGE_KEYS.FEATURE_USAGE) || '{}');
      const errors = JSON.parse(localStorage.getItem(STORAGE_KEYS.ERRORS) || '[]');
      const feedback = this._getMergedLocalFeedback();
      const abEvents = JSON.parse(localStorage.getItem(STORAGE_KEYS.AB_EVENTS) || '[]');
      const abExperiments = aggregateAbExperiments(sessions, abEvents, feedback);
      const mindwaveEmbed = aggregateMindWaveEmbedEvents(loadLocalMindWaveEmbedEvents());
      const sphinxEmbed = aggregateSphinxEmbedEvents(loadLocalSphinxEmbedEvents());
      const mayaEmbed = aggregateMayaEmbedEvents(loadLocalMayaEmbedEvents());
      const localVoteMap = this.getFavoriteVotes();
      const favoriteVotes = {
        tintColor: localVoteMap.tintColor ? { [localVoteMap.tintColor.label || localVoteMap.tintColor.value]: 1 } : {},
        background: localVoteMap.background ? { [localVoteMap.background.label || localVoteMap.background.value]: 1 } : {},
        app: localVoteMap.app ? { [localVoteMap.app.label || localVoteMap.app.value]: 1 } : {},
      };
      const settings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || JSON.stringify({ recipientEmail: DEFAULT_RECIPIENT }));

      // Derive local page & mayaByApp rollups from sessions/features
      const mayaByApp = {};
      for (const s of sessions) {
        const visited = s.behavioral?.pagesVisited || [s.entryPath || '/'];
        for (const p of visited) {
          if (!pages[p]) {
            pages[p] = { path: p, app: 'Global', visits: 0, totalSeconds: 0, avgSeconds: 0, maxScrollPct: 0, rageClicks: 0 };
          }
          pages[p].visits = Math.max(pages[p].visits, 1);
          pages[p].maxScrollPct = Math.max(pages[p].maxScrollPct || 0, s.behavioral?.maxScrollDepthPct || 0);
          pages[p].rageClicks += s.rageClicksDetected || 0;
        }
      }
      for (const f of Object.values(features)) {
        if (/maya/i.test(f.feature || '')) {
          const mApp = String(f.app || 'sentaient').toLowerCase();
          if (!mayaByApp[mApp]) mayaByApp[mApp] = { turns: 0, avgLatencyMs: 0, topics: [] };
          mayaByApp[mApp].turns += f.count || 1;
        }
      }

      // Compute aggregated KPIs
      const totalVisitors = sessions.length || 1;
      const totalSecondsOnSite = sessions.reduce((acc, s) => acc + (s.totalDurationSeconds || 0), 0);
      const avgSecondsOnSite = Math.round(totalSecondsOnSite / totalVisitors);

      // Inferred satisfaction
      const avgEngagement = Math.round(sessions.reduce((acc, s) => acc + (s.engagementScore || 50), 0) / totalVisitors);

      // CSAT from feedback
      const avgCsat = feedback.length > 0 
        ? (feedback.reduce((acc, f) => acc + (Number(f.rating) || 5), 0) / feedback.length).toFixed(1) 
        : '5.0';

      const countBy = (arr, fn) => {
        const map = {};
        for (const item of arr) {
          const key = fn(item) || 'Unknown';
          map[key] = (map[key] || 0) + 1;
        }
        return Object.entries(map).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
      };

      const avgIntentScore = Math.round(sessions.reduce((acc, s) => acc + (s.behavioral?.intentScore || 20), 0) / totalVisitors);
      const highIntentSessions = sessions.filter((s) => (s.behavioral?.intentScore || 0) >= 70).length;
      const corporateAccounts = sessions.filter((s) => s.firmographics?.accountType === 'Corporate').length;

      return {
        kpis: {
          totalSessions: totalVisitors,
          totalSecondsOnSite,
          avgSecondsOnSite,
          avgEngagementScore: avgEngagement,
          csatScore: avgCsat,
          totalErrors: errors.length,
          totalFeedback: feedback.length,
          avgIntentScore,
          highIntentSessions,
          corporateAccounts,
          mindwavePlays: mindwaveEmbed.totalPlays,
          mindwaveListenSeconds: mindwaveEmbed.totalListenSeconds,
          mindwaveActiveHosts: mindwaveEmbed.uniqueHosts,
          sphinxOpens: sphinxEmbed.totalOpens,
          sphinxProfileSaves: sphinxEmbed.profileSaves,
          sphinxActiveHosts: sphinxEmbed.uniqueHosts,
          mayaEmbedImpressions: mayaEmbed.totalImpressions,
          mayaEmbedOpens: mayaEmbed.totalOpens,
          mayaEmbedTurns: mayaEmbed.totalTurns,
          mayaEmbedActiveSeconds: mayaEmbed.totalActiveSeconds,
          mayaEmbedActiveHosts: mayaEmbed.uniqueHosts,
          mayaEmbedLeads: mayaEmbed.totalLeads,
        },
        audience: {
          byChannel: countBy(sessions, (s) => s.demographics?.acquisitionChannel || 'Direct'),
          byTimezone: countBy(sessions, (s) => s.demographics?.timezone || 'Unknown').slice(0, 8),
          byLocale: countBy(sessions, (s) => s.demographics?.locale || 'en-US'),
          byPersona: countBy(sessions, (s) => s.behavioral?.inferredPersona || 'Explorer'),
          byIntentTier: countBy(sessions, (s) => s.behavioral?.intentTier || 'Cold'),
          byIndustry: countBy(sessions.filter((s) => s.firmographics?.industry), (s) => s.firmographics.industry),
          byStack: countBy(sessions.filter((s) => s.firmographics?.selectedStack), (s) => s.firmographics.selectedStack),
          byBrowser: countBy(sessions, (s) => s.technographics?.browser || 'Other'),
          byOS: countBy(sessions, (s) => s.technographics?.os || 'Other'),
          webgpuCount: sessions.filter((s) => s.technographics?.webgpu).length,
          webgl2Count: sessions.filter((s) => s.technographics?.webgl2).length,
        },
        sessions,
        worlds,
        apps,
        pages,
        features,
        mayaByApp,
        mindwaveEmbed,
        sphinxEmbed,
        mayaEmbed,
        abExperiments,
        favoriteVotes,
        errors,
        feedback,
        settings
      };
    } catch (e) {
      console.error('[Analytics] Error aggregating analytics data', e);
      return {
        kpis: {},
        sessions: [],
        worlds: {},
        apps: {},
        features: {},
        mindwaveEmbed: aggregateMindWaveEmbedEvents([]),
        sphinxEmbed: aggregateSphinxEmbedEvents([]),
        mayaEmbed: aggregateMayaEmbedEvents([]),
        abExperiments: aggregateAbExperiments([], [], []),
        favoriteVotes: { tintColor: {}, background: {}, app: {} },
        errors: [],
        feedback: [],
        settings: { recipientEmail: DEFAULT_RECIPIENT },
      };
    }
  }

  // --- Daily Digest Email Generator & Dispatcher ---
  generateDailyEmailHtml(recipient = DEFAULT_RECIPIENT) {
    const data = this.getAllAnalyticsData();
    const { kpis, worlds, apps, features, errors, feedback, mindwaveEmbed = {}, mayaEmbed = {} } = data;

    // Top worlds sorted by dwell time
    const topWorlds = Object.entries(worlds)
      .sort((a, b) => b[1].totalSeconds - a[1].totalSeconds)
      .slice(0, 5);

    // Top apps sorted by dwell time
    const topApps = Object.entries(apps)
      .sort((a, b) => b[1].totalSeconds - a[1].totalSeconds)
      .slice(0, 5);

    // Top features
    const topFeatures = Object.values(features)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Recent feedback
    const recentFeedback = feedback.slice(0, 5);

    // Recent errors
    const recentErrors = errors.slice(0, 5);

    const formatTime = (secs) => {
      if (!secs) return '0s';
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return m > 0 ? `${m}m ${s}s` : `${s}s`;
    };

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>sentAIent Daily Analytics Digest</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #080c16; color: #f1f5f9; margin: 0; padding: 24px; }
    .card { background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 20px; margin-bottom: 20px; }
    h1 { color: #38bdf8; font-size: 24px; margin-top: 0; }
    h2 { color: #94a3b8; font-size: 16px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #334155; padding-bottom: 8px; margin-top: 0; }
    .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
    .kpi-box { background: #1e293b; border-radius: 8px; padding: 14px; text-align: center; }
    .kpi-value { font-size: 26px; font-weight: 800; color: #38bdf8; }
    .kpi-label { font-size: 11px; text-transform: uppercase; color: #94a3b8; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { text-align: left; font-size: 11px; color: #64748b; padding: 6px 8px; border-bottom: 1px solid #334155; text-transform: uppercase; }
    td { font-size: 13px; padding: 8px; border-bottom: 1px solid #1e293b; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; background: #0369a1; color: #e0f2fe; }
    .badge-error { background: #991b1b; color: #fee2e2; }
    .badge-success { background: #065f46; color: #d1fae5; }
    .quote-box { background: #1e293b; border-left: 3px solid #38bdf8; padding: 10px 14px; margin-bottom: 10px; border-radius: 0 8px 8px 0; font-size: 13px; }
  </style>
</head>
<body>
  <div style="max-width: 680px; margin: 0 auto;">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
      <h1>sentAIent // Daily Analytics Digest</h1>
      <span style="font-size: 12px; color: #64748b;">${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
    </div>

    <!-- KPI Cards -->
    <div class="kpi-grid">
      <div class="kpi-box">
        <div class="kpi-value">${kpis.totalSessions || 0}</div>
        <div class="kpi-label">Total Visits</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-value">${formatTime(kpis.avgSecondsOnSite)}</div>
        <div class="kpi-label">Avg Time on Site</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-value" style="color: #10b981;">${kpis.csatScore} ★</div>
        <div class="kpi-label">User CSAT Score</div>
      </div>
    </div>

    <!-- 3D World Dwell Time Breakdown -->
    <div class="card">
      <h2>3D Worlds // Dwell Time Leaderboard</h2>
      <table>
        <thead>
          <tr><th>World Name</th><th>Total Time</th><th>Visits</th><th>Avg Time / Visit</th></tr>
        </thead>
        <tbody>
          ${topWorlds.length > 0 ? topWorlds.map(([name, stat]) => `
            <tr>
              <td style="font-weight: 600; color: #f8fafc;">${name}</td>
              <td style="color: #38bdf8;">${formatTime(stat.totalSeconds)}</td>
              <td>${stat.visitCount}</td>
              <td>${formatTime(stat.avgSeconds)}</td>
            </tr>
          `).join('') : '<tr><td colspan="4" style="color: #64748b; text-align: center;">No 3D world dwell recorded yet today</td></tr>'}
        </tbody>
      </table>
    </div>

    <!-- App Dwell & Feature Usage -->
    <div class="card">
      <h2>App Usage & Feature Engagement</h2>
      <table>
        <thead>
          <tr><th>App / Feature</th><th>Category</th><th>Engagement Count</th></tr>
        </thead>
        <tbody>
          ${topFeatures.length > 0 ? topFeatures.map(f => `
            <tr>
              <td style="font-weight: 600; color: #f8fafc;">${f.feature}</td>
              <td><span class="badge">${f.app}</span></td>
              <td style="color: #38bdf8; font-weight: 700;">${f.count} actions</td>
            </tr>
          `).join('') : '<tr><td colspan="3" style="color: #64748b; text-align: center;">No in-app feature actions recorded yet today</td></tr>'}
        </tbody>
      </table>
    </div>

    ${(mindwaveEmbed.totalEvents || 0) > 0 ? `
    <div class="card">
      <h2>MindWave Embed Usage</h2>
      <table>
        <thead>
          <tr><th>Impressions</th><th>Opens</th><th>Plays</th><th>Listen Time</th><th>Host Domains</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${mindwaveEmbed.totalImpressions || 0}</td>
            <td>${mindwaveEmbed.totalOpens || 0} (${mindwaveEmbed.totalFullscreenOpens || 0} fullscreen)</td>
            <td>${mindwaveEmbed.totalPlays || 0}</td>
            <td style="color: #38bdf8; font-weight: 700;">${formatTime(mindwaveEmbed.totalListenSeconds)}</td>
            <td>${mindwaveEmbed.uniqueHosts || 0}</td>
          </tr>
        </tbody>
      </table>
    </div>
    ` : ''}

    ${(mayaEmbed.totalEvents || 0) > 0 ? `
    <div class="card">
      <h2>Maya Embed Usage</h2>
      <table>
        <thead>
          <tr><th>Impressions</th><th>Opens (Rate)</th><th>Lotus Minimizes</th><th>Turns (Avg Latency)</th><th>Active Time</th><th>Hosts</th><th>Leads</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${mayaEmbed.totalImpressions || 0}</td>
            <td>${mayaEmbed.totalOpens || 0} (${mayaEmbed.openRatePct || 0}%)</td>
            <td>${mayaEmbed.totalMinimizes || 0}</td>
            <td>${mayaEmbed.totalTurns || 0} (${mayaEmbed.avgLatencyMs || 0}ms)</td>
            <td style="color: #a855f7; font-weight: 700;">${formatTime(mayaEmbed.totalActiveSeconds)}</td>
            <td>${mayaEmbed.uniqueHosts || 0}</td>
            <td style="color: #10b981; font-weight: 700;">${mayaEmbed.totalLeads || 0}</td>
          </tr>
        </tbody>
      </table>
      ${Array.isArray(mayaEmbed.byHostDomain) && mayaEmbed.byHostDomain.length > 0 ? `
      <table style="margin-top: 10px;">
        <thead>
          <tr><th>Domain</th><th>App</th><th>Impressions</th><th>Opens</th><th>Turns</th><th>Active Time</th></tr>
        </thead>
        <tbody>
          ${mayaEmbed.byHostDomain.slice(0, 5).map((h) => `
            <tr>
              <td style="font-weight: 600; color: #f8fafc;">${h.domain}</td>
              <td>${h.appId}</td>
              <td>${h.impressions}</td>
              <td>${h.opens}</td>
              <td>${h.turns}</td>
              <td style="color: #38bdf8;">${formatTime(h.activeSeconds)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ` : ''}
    </div>
    ` : ''}

    <!-- User Feedback & Suggestions -->
    <div class="card">
      <h2>User Feedback & Improvement Suggestions</h2>
      ${recentFeedback.length > 0 ? recentFeedback.map(fb => `
        <div class="quote-box">
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span style="color: #facc15; font-weight: 700;">${'★'.repeat(fb.rating)}${'☆'.repeat(5 - fb.rating)} (${fb.app || 'App'})</span>
            <span style="font-size: 11px; color: #64748b;">${new Date(fb.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          ${fb.liked ? `<p style="margin: 4px 0 2px 0;"><strong>What they liked:</strong> ${fb.liked}</p>` : ''}
          ${fb.suggestions ? `<p style="margin: 2px 0 0 0; color: #38bdf8;"><strong>Suggestion:</strong> ${fb.suggestions}</p>` : ''}
        </div>
      `).join('') : '<p style="color: #64748b; font-size: 13px;">No explicit user feedback submitted today.</p>'}
    </div>

    <!-- Broken Features & Error Incident Alert -->
    <div class="card" style="border-color: ${recentErrors.length > 0 ? '#7f1d1d' : '#1e293b'};">
      <h2 style="color: ${recentErrors.length > 0 ? '#f87171' : '#94a3b8'};">Incident & Error Log (${recentErrors.length} detected)</h2>
      ${recentErrors.length > 0 ? recentErrors.map(err => `
        <div style="background: #18121f; border-left: 3px solid #ef4444; padding: 8px 12px; margin-bottom: 8px; border-radius: 0 6px 6px 0; font-size: 12px;">
          <div style="display: flex; justify-content: space-between; font-weight: 700; color: #fca5a5;">
            <span>[${err.world || err.app || 'Global'}] ${err.type}</span>
            <span style="font-size: 10px; color: #94a3b8;">${new Date(err.timestamp).toLocaleTimeString()}</span>
          </div>
          <div style="color: #cbd5e1; margin-top: 3px; font-family: monospace;">${err.message}</div>
        </div>
      `).join('') : '<p style="color: #10b981; font-size: 13px;">✓ Zero crash incidents or broken features reported today.</p>'}
    </div>

    <div style="text-align: center; color: #475569; font-size: 11px; margin-top: 24px;">
      sentAIent Autonomous Analytics Platform • Sent to ${recipient} • Generated Automatically
    </div>
  </div>
</body>
</html>
    `;
  }

  // --- Dispatch Email ---
  async sendDailyDigest(recipient = DEFAULT_RECIPIENT) {
    const html = this.generateDailyEmailHtml(recipient);

    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({ recipientEmail: recipient }));
    } catch {}

    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/.netlify/functions/daily-analytics-digest', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        recipient,
        html,
        subject: `sentAIent Daily Analytics Digest — ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      throw new Error(data.error || `Digest dispatch failed (HTTP ${res.status})`);
    }
    return { success: true, ...data };
  }
}

// Singleton export
export const analytics = new ComprehensiveAnalytics();
export default analytics;
