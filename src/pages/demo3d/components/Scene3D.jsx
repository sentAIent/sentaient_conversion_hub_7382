import React, { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles, ScrollControls, Scroll, useScroll } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CameraController, TimelineManager } from '../TimelineManager';
import { useWaypointControls } from '../navigation/WaypointNavigator';
import { WORLDS_DATA } from './MiniWorldsHub';
import analytics from '../../../services/ComprehensiveAnalytics';
import { useAutoTour } from '../navigation/useAutoTour';
import SentaientLogoSideCard from './SentaientLogoSideCard';
import { isSafePerformanceMode, isUltraLowMemoryDevice } from '../../../utils/devicePerformance';
import { emitWorldEntered, normalizeWorldWidgetId } from '../../../services/worldWidgetCoordinator';

const WORLD_BRAND_LOGO_RE = /(sentaient_logo_final|cloveh2o_logo|mindwave-ring-logo|mindwave-lotus-clean|icebreaker_logo|interstellar_logo_final|elevate_logo_final|fantasyquant_wizard_bright|sphinx_logo_final|maya_logo_final|legal_eagle_logo|lightspeed_logo_gold|liquid_logo_gold|contango_quant_logo_new|pyramid_logo_final|matrix_logo_bright|autopilot_logo)\.png/i;

const _wlVC = new THREE.Vector3();
const _wlVR = new THREE.Vector3();
const _wlVB = new THREE.Vector3();

function isObjectChainVisible(obj) {
  let cur = obj;
  while (cur) {
    if (cur.visible === false) return false;
    cur = cur.parent;
  }
  return true;
}

/**
 * Ensures returning to a visible tab immediately invalidates R3F after frameloop='never'.
 */
const TabVisibilityBridge = ({ isTabVisible }) => {
  const { invalidate } = useThree();
  useEffect(() => {
    if (isTabVisible) {
      invalidate();
    }
  }, [isTabVisible, invalidate]);
  return null;
};

/**
 * Forces R3F WebGL canvas & viewport to match the full screen on mobile/tablet Chrome,
 * preventing top-left quadrant rendering after initial mount, orientation change, or address-bar resize.
 */
const CanvasViewportGuard = () => {
  const { gl, camera, size, invalidate } = useThree();

  useEffect(() => {
    const syncViewport = () => {
      const dom = gl?.domElement;
      if (!dom) return;
      dom.style.position = 'absolute';
      dom.style.top = '0';
      dom.style.left = '0';
      dom.style.width = '100%';
      dom.style.height = '100%';
      dom.style.display = 'block';

      const parent = dom.parentElement;
      const rect = parent?.getBoundingClientRect?.();
      const targetW = Math.max(1, Math.round(rect?.width || window.innerWidth || size.width || 1));
      const targetH = Math.max(1, Math.round(rect?.height || window.innerHeight || size.height || 1));

      if (typeof gl.setSize === 'function') {
        gl.setSize(targetW, targetH, false);
      }
      if (typeof gl.setViewport === 'function') {
        gl.setViewport(0, 0, targetW, targetH);
      }
      if (camera && camera.isPerspectiveCamera) {
        const nextAspect = targetW / targetH;
        if (!Number.isFinite(camera.aspect) || Math.abs(camera.aspect - nextAspect) > 0.001) {
          camera.aspect = nextAspect;
          camera.updateProjectionMatrix();
        }
      }
      invalidate();
    };

    syncViewport();
    const t1 = window.setTimeout(syncViewport, 150);
    const t2 = window.setTimeout(syncViewport, 600);
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
    };
  }, [gl, camera, size.width, size.height, invalidate]);

  return null;
};

/**
 * Fires GlobalPageTint's lockstep redraw callback right after camera & logo projections update
 * in the same R3F useFrame tick, eliminating scroll/zoom cutout flutter.
 */
const TintFrameSync = () => {
  useFrame(() => {
    window.__sentaientTintState?.onWebGLFrame?.();
  });
  return null;
};

/**
 * Projects mounted 3D world brand logos to screen-space affine transforms for GlobalPageTint cutouts.
 */
const WorldLogoMaskTracker = () => {
  const { scene, camera, gl, size } = useThree();
  const canvasRectRef = useRef({
    left: 0,
    top: 0,
    width: size.width || 1280,
    height: size.height || 900,
  });
  const cachedMeshesRef = useRef([]);
  const lastScanMsRef = useRef(-10000);

  useEffect(() => {
    const syncRect = () => {
      if (gl?.domElement) {
        const r = gl.domElement.getBoundingClientRect();
        canvasRectRef.current = {
          left: r.left,
          top: r.top,
          width: r.width || size.width || window.innerWidth || 1280,
          height: r.height || size.height || window.innerHeight || 900,
        };
      } else {
        canvasRectRef.current = {
          left: 0,
          top: 0,
          width: size.width || 1280,
          height: size.height || 900,
        };
      }
    };
    const onVis = () => {
      if (!document.hidden) syncRect();
    };
    syncRect();
    window.addEventListener('resize', syncRect);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cachedMeshesRef.current = [];
      window.removeEventListener('resize', syncRect);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [gl, size.width, size.height]);

  useFrame(() => {
    if (typeof window === 'undefined') return;
    const tintState = window.__sentaientTintState;
    if (!tintState?.active) return;
    const store = tintState.worldLogoMasks;
    if (!store) return;

    if (window.__sentaientRingMask?.visible) {
      store.count = 0;
      return;
    }

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const scanIntervalMs = isSafePerformanceMode() ? 1000 : 800;
    if (cachedMeshesRef.current.length === 0 || nowMs - lastScanMsRef.current >= scanIntervalMs) {
      lastScanMsRef.current = nowMs;
      const found = [];
      scene.traverse((obj) => {
        if (!obj || !obj.isMesh || obj.geometry?.type !== 'PlaneGeometry') return;
        const img = obj.material?.map?.image;
        const rawSrc = img?.currentSrc || img?.src || '';
        if (!rawSrc || !WORLD_BRAND_LOGO_RE.test(rawSrc)) return;
        let pathname = rawSrc;
        try {
          pathname = new URL(rawSrc, window.location.origin).pathname;
        } catch {
          // keep rawSrc
        }
        found.push({
          mesh: obj,
          logoUrl: pathname,
          bold: /sentaient_logo_final/i.test(pathname),
        });
      });
      cachedMeshesRef.current = found;
    }

    const rect = canvasRectRef.current;
    const items = store.items || (store.items = []);
    const list = cachedMeshesRef.current;
    let outIdx = 0;

    for (let i = 0; i < list.length; i += 1) {
      const { mesh, logoUrl, bold } = list[i];
      if (!mesh || !mesh.parent || !isObjectChainVisible(mesh)) continue;

      mesh.updateWorldMatrix(true, false);
      const mat = mesh.matrixWorld;
      const pw = mesh.geometry?.parameters?.width ?? 1;
      const ph = mesh.geometry?.parameters?.height ?? 1;

      _wlVC.set(0, 0, 0).applyMatrix4(mat).project(camera);
      if (_wlVC.z < -1 || _wlVC.z > 1) continue;

      const cx = rect.left + (_wlVC.x + 1) * 0.5 * rect.width;
      const cy = rect.top + (1 - _wlVC.y) * 0.5 * rect.height;
      if (
        !Number.isFinite(cx) ||
        !Number.isFinite(cy) ||
        cx < -rect.width ||
        cx > rect.width * 2 ||
        cy < -rect.height ||
        cy > rect.height * 2
      ) {
        continue;
      }

      _wlVR.set(pw * 0.5, 0, 0).applyMatrix4(mat).project(camera);
      _wlVB.set(0, -ph * 0.5, 0).applyMatrix4(mat).project(camera);

      const rx = rect.left + (_wlVR.x + 1) * 0.5 * rect.width;
      const ry = rect.top + (1 - _wlVR.y) * 0.5 * rect.height;
      const bx = rect.left + (_wlVB.x + 1) * 0.5 * rect.width;
      const by = rect.top + (1 - _wlVB.y) * 0.5 * rect.height;

      const a = (rx - cx) * 2;
      const b = (ry - cy) * 2;
      const c = (bx - cx) * 2;
      const d = (by - cy) * 2;
      if (Math.hypot(a, b) < 1 || Math.hypot(c, d) < 1 || !Number.isFinite(a) || !Number.isFinite(d)) {
        continue;
      }

      const slot =
        items[outIdx] ||
        (items[outIdx] = { a: 0, b: 0, c: 0, d: 0, cx: 0, cy: 0, logoUrl: '', bold: false });
      slot.a = a;
      slot.b = b;
      slot.c = c;
      slot.d = d;
      slot.cx = cx;
      slot.cy = cy;
      slot.logoUrl = logoUrl;
      slot.bold = bold;
      outIdx += 1;
    }

    store.count = outIdx;
  });

  return null;
};

const isLightHexColor = (hex) => {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
};

const WORLD_ROUTES = {
  'MindWave': '/mindwave.html',
  'Icebreaker': '/icebreaker',
  'Interstellar': '/interstellar-game/',
  'Legal Eagle': '/legaleagle/',
  'Autopilot': '/autopilot',
  'CloveH2O': 'https://cloveh2o.com',
  'FantasyQuant': '/fantasyquant',
  'Contango': '/contango/',
  'Sentaient': '/agent-studio',
  'Elevate': null,
  'Sphinx': '/sphinx/',
  'Liquid': '/liquid',
  'Maya': null,
  'Pyramid': '/pyramid',
  'PyRAmid': '/pyramid',
  'Matrix': '/matrix',
  'LightSpeed': '/lightspeed/'
};

const WORLD_CONFIG = {
  'MindWave': {
    category: 'NEURAL FREQUENCIES & AUDIO LAB',
    index: '01 / 16',
    posStyle: { bottom: '18px', left: '18px', top: 'auto', right: 'auto', transform: 'none' },
    tags: ['Binaural Engine', 'Theta States', 'Sound Healing']
  },
  'Icebreaker': {
    category: 'AUTHENTIC SOCIAL CONNECTION OS',
    index: '02 / 16',
    posStyle: { bottom: '40px', left: '44px', top: 'auto', right: 'auto', transform: 'none' },
    tags: ['Real-World Match', 'Dynamic Hangouts', 'Zero Catfishing']
  },
  'Interstellar': {
    category: 'GALACTIC STRATEGY & DEEP-SPACE RTS',
    index: '03 / 16',
    posStyle: { bottom: '76px', right: '18px', top: 'auto', left: 'auto', transform: 'none' },
    tags: ['Starfleet Fleet', 'Planetary Conquest', 'Warp Telemetry']
  },
  'Legal Eagle': {
    category: 'AUTONOMOUS AI LEGAL COUNSEL',
    index: '04 / 16',
    posStyle: { bottom: '18px', left: '18px', top: 'auto', right: 'auto', transform: 'none' },
    tags: ['Liability Audit', 'Automated Defense', 'Risk Mitigation']
  },
  'Autopilot': {
    category: 'ENTERPRISE SOCIAL MARKETING AGENT',
    index: '05 / 16',
    posStyle: { bottom: '76px', right: '18px', top: 'auto', left: 'auto', transform: 'none' },
    tags: ['Omnichannel Sync', 'Predictive Virality', 'Audience Scaling']
  },
  'CloveH2O': {
    category: 'BOTANICAL WELLNESS & FUNCTIONAL HYDRATION',
    index: '15 / 16',
    posStyle: { bottom: '76px', right: '18px', top: 'auto', left: 'auto', transform: 'none' },
    tags: ['Organic Clove Extract', 'Bioactive Eugenol', 'Antioxidant Powerhouse', 'Digestive Vitality']
  },
  'FantasyQuant': {
    category: 'QUANTITATIVE SPORTS INTELLIGENCE',
    index: '06 / 16',
    posStyle: { bottom: '18px', left: '18px', top: 'auto', right: 'auto', transform: 'none' },
    tags: ['Algorithmic Edge', 'Odds Arbitrage', 'Simulation Engine']
  },
  'Contango': {
    category: 'HIGH-FREQUENCY MARKET INTELLIGENCE',
    index: '07 / 16',
    posStyle: { bottom: '18px', left: '18px', top: 'auto', right: 'auto', transform: 'none' },
    tags: ['Order Book Micro', 'Volatility Trading', 'Macro Liquidity']
  },
  'Sentaient': {
    category: 'AUTONOMOUS AI VENTURE STUDIO & MULTI-INDUSTRY LAB',
    index: '16 / 16',
    posStyle: { bottom: '76px', right: '18px', top: 'auto', left: 'auto', transform: 'none' },
    tags: ['Multi-Industry AI', 'FinTech & Quant', 'LegalTech Defense', 'BioTech & Wellness', 'Autonomous CTO']
  },
  'Elevate': {
    category: 'BIG-MOUNTAIN SNOWBOARD GAME & ALPINE HUB',
    index: '08 / 16',
    posStyle: { top: '76px', right: '18px', bottom: 'auto', left: 'auto', transform: 'none' },
    tags: ['3D Snowboard Game', 'Live Mountain Weather', 'Avalanche Safety Radar', 'Gear Optimization']
  },
  'Sphinx': {
    category: 'GLOBAL THREAT & DISASTER DEFENSE',
    index: '09 / 16',
    posStyle: { bottom: '18px', left: '18px', top: 'auto', right: 'auto', transform: 'none' },
    tags: ['Disaster Radar', 'Geopolitical Intel', 'Perimeter Home Sec']
  },
  'Liquid': {
    category: 'FINANCIAL INTELLIGENCE, AUTONOMOUS ACCOUNTING & TAX REPORTING, AND CRYPTO TOKEN MINTING',
    index: '10 / 16',
    posStyle: { bottom: '76px', right: '18px', top: 'auto', left: 'auto', transform: 'none' },
    tags: ['Automated Tax Audit', 'Live P&L Ledger', 'Smart Token Mint']
  },
  'Maya': {
    category: 'EMPATHETIC AI AVATAR & 24/7 CONCIERGE',
    index: '11 / 16',
    posStyle: { bottom: '18px', left: '18px', top: 'auto', right: 'auto', transform: 'none' },
    tags: ['Conversational Sales', 'Active Habit Coach', 'Deep Learning Companion']
  },
  'Pyramid': {
    category: 'AUTONOMOUS PROFIT ENGINE',
    index: '12 / 16',
    posStyle: { bottom: '18px', left: '18px', top: 'auto', right: 'auto', transform: 'none' },
    tags: ['Market Arbitrage', 'Strategic Execution', 'Self-Operating Venture']
  },
  'PyRAmid': {
    category: 'AUTONOMOUS PROFIT ENGINE',
    index: '12 / 16',
    posStyle: { bottom: '18px', left: '18px', top: 'auto', right: 'auto', transform: 'none' },
    tags: ['Market Arbitrage', 'Strategic Execution', 'Self-Operating Venture']
  },
  'Matrix': {
    category: 'AUTONOMOUS AI SOFTWARE ENGINEERING LAB',
    index: '13 / 16',
    posStyle: { bottom: '76px', right: '18px', top: 'auto', left: 'auto', transform: 'none' },
    tags: ['Production Code Gen', 'Full-Stack Architecture', 'Autonomous Debugging', 'Deep Tech Research']
  },
  'LightSpeed': {
    category: 'AUTONOMOUS AI CTO & CYBERSECURITY',
    index: '14 / 16',
    posStyle: { top: '76px', right: '18px', bottom: 'auto', left: 'auto', transform: 'none' },
    tags: ['99.999% SLA Uptime', 'Self-Healing Cloud', 'Sub-10ms Global Edge']
  },
};

// --- HTML Overlays (Stations) ---
const HTMLStations = () => {
  const scroll = useScroll();
  const tour = useAutoTour();
  const [isCardCollapsed, setIsCardCollapsed] = useState(false);
  const backRef = useRef();
  const overlayRef = useRef();
  const cardRef = useRef();
  const hubTourRef = useRef();
  const mobileHintRef = useRef();
  const logoImgRef = useRef();
  const statusDotRef = useRef();
  const categoryRef = useRef();
  const indexRef = useRef();
  const titleRef = useRef();
  const summaryRef = useRef();
  const descRef = useRef();
  const tagsRef = useRef();
  const enterAppBtnRef = useRef();
  const comingSoonRef = useRef();
  const tryLiveBtnRef = useRef();
  
  // Keep track of the currently active world to avoid redundant DOM updates
  const activeWorldRef = useRef(null);
  const emittedWorldIdRef = useRef(null);

  useWaypointControls(scroll);

  // Clean up any stale or orphaned duplicate portals from previous renders/HMR & re-apply card layout on resize/rotate
  useEffect(() => {
    const existingPortals = document.querySelectorAll('.demo3d-portal-root');
    if (existingPortals.length > 1) {
      for (let i = 0; i < existingPortals.length - 1; i++) {
        existingPortals[i].remove();
      }
    }
    const handleResize = () => { activeWorldRef.current = null; };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (emittedWorldIdRef.current !== null) {
        emittedWorldIdRef.current = null;
        emitWorldEntered(null);
      }
    };
  }, []);

  useFrame(() => {
    const progress = (window._isTransitActive && window._warpProgress !== undefined) ? window._warpProgress : scroll.offset;
    const tz = typeof window !== 'undefined' ? window._toroidalZoom : null;
    const hubZoomedIn = Boolean(tz && tz.mode === 'hub' && tz.current > 0.25);
    const sentaientZoomedIn = Boolean(tz && tz.mode === 'sentaient' && tz.current > 0.45);

    // Back button visibility
    if (backRef.current) {
        const show = progress > 0.008 || hubZoomedIn;
        backRef.current.style.opacity = show ? '1' : '0';
        backRef.current.style.pointerEvents = show ? 'auto' : 'none';
        backRef.current.style.transform = show ? 'translateY(0px)' : 'translateY(-10px)';
    }

    // Hub Auto Tour Launcher & Mobile Scroll Hint visibility
    const showHub = progress < 0.008 && !hubZoomedIn && !tour.isActive;
    if (hubTourRef.current) {
        hubTourRef.current.style.opacity = showHub ? '1' : '0';
        hubTourRef.current.style.pointerEvents = showHub ? 'auto' : 'none';
        hubTourRef.current.style.transform = showHub ? 'translate(-50%, 0)' : 'translate(-50%, 15px)';
    }
    if (mobileHintRef.current) {
        mobileHintRef.current.style.opacity = showHub ? '1' : '0';
        mobileHintRef.current.style.transform = showHub ? 'translate(-50%, 0)' : 'translate(-50%, 10px)';
    }

    // World overlay visibility and content
    if (overlayRef.current) {
        // Dossier card MUST NOT show during wormhole transit or in the Home Hub
        const isWarping = window._isTransitActive;
        const inHub = progress < 0.0315;
        const inSentaientCloseUp = progress >= 0.9885 || sentaientZoomedIn;
        
        let world = null;
        if (!isWarping && !inHub && !inSentaientCloseUp) {
          // Find matching world at current arrival position
          world = WORLDS_DATA.find(w => Math.abs(progress - w.p) <= 0.018);
        }
        
        if (world) {
            // We have arrived inside a world
            overlayRef.current.style.opacity = '1';
            overlayRef.current.style.pointerEvents = 'auto';
            
            // Only update DOM if the world changed
            if (activeWorldRef.current !== world.name) {
                activeWorldRef.current = world.name;
                const nextWorldId = normalizeWorldWidgetId(world.name);
                if (emittedWorldIdRef.current !== nextWorldId) {
                  emittedWorldIdRef.current = nextWorldId;
                  emitWorldEntered(world.name);
                }
                const conf = WORLD_CONFIG[world.name] || {
                  category: 'AUTONOMOUS WORLD EXPERIENCE',
                  index: 'SYSTEM',
                  posStyle: { bottom: '76px', right: '18px', top: 'auto', left: 'auto', transform: 'none' },
                  tags: ['AI Autonomous', 'Real-Time Telemetry', 'Cloud Sync']
                };

                const winW = typeof window !== 'undefined' ? window.innerWidth : 1440;
                const isPhone = winW < 768;
                const isTablet = winW >= 768 && winW < 1200;

                if (isPhone) {
                  // On phones: full-width compact bottom dock so all info & controls fit without scrolling while keeping upper 60%+ clear for the 3D world
                  overlayRef.current.style.removeProperty('top');
                  overlayRef.current.style.removeProperty('right');
                  overlayRef.current.style.bottom = '8px';
                  overlayRef.current.style.left = '50%';
                  overlayRef.current.style.transform = 'translateX(-50%)';
                  if (cardRef.current) {
                    cardRef.current.style.maxWidth = 'calc(100vw - 16px)';
                    cardRef.current.style.width = 'calc(100vw - 16px)';
                    cardRef.current.style.padding = '8px 11px';
                    cardRef.current.style.maxHeight = 'calc(100dvh - 80px)';
                  }
                  if (titleRef.current) {
                    titleRef.current.style.fontSize = '1.1rem';
                    titleRef.current.style.margin = '0 0 2px 0';
                  }
                  if (summaryRef.current) {
                    summaryRef.current.style.fontSize = '11px';
                    summaryRef.current.style.margin = '0 0 2px 0';
                    summaryRef.current.style.lineHeight = '1.28';
                  }
                  if (descRef.current) {
                    descRef.current.style.fontSize = '10px';
                    descRef.current.style.margin = '0 0 5px 0';
                    descRef.current.style.lineHeight = '1.3';
                  }
                  if (tagsRef.current) {
                    tagsRef.current.style.marginBottom = '5px';
                  }
                } else if (isTablet) {
                  // On tablets: compact card tucked into bottom corners out of the way of world animations
                  overlayRef.current.style.removeProperty('top');
                  const useRight = conf.posStyle.right && conf.posStyle.right !== 'auto';
                  if (useRight) {
                    overlayRef.current.style.removeProperty('left');
                    overlayRef.current.style.right = '14px';
                    overlayRef.current.style.bottom = '14px';
                  } else {
                    overlayRef.current.style.removeProperty('right');
                    overlayRef.current.style.left = '14px';
                    overlayRef.current.style.bottom = '14px';
                  }
                  overlayRef.current.style.transform = 'none';
                  if (cardRef.current) {
                    cardRef.current.style.maxWidth = '270px';
                    cardRef.current.style.width = '270px';
                    cardRef.current.style.padding = '9px 11px';
                    cardRef.current.style.maxHeight = 'calc(100dvh - 90px)';
                  }
                  if (titleRef.current) {
                    titleRef.current.style.fontSize = '1.08rem';
                    titleRef.current.style.margin = '0 0 2px 0';
                  }
                  if (summaryRef.current) {
                    summaryRef.current.style.fontSize = '11px';
                    summaryRef.current.style.margin = '0 0 3px 0';
                    summaryRef.current.style.lineHeight = '1.3';
                  }
                  if (descRef.current) {
                    descRef.current.style.fontSize = '10px';
                    descRef.current.style.margin = '0 0 6px 0';
                    descRef.current.style.lineHeight = '1.32';
                  }
                  if (tagsRef.current) {
                    tagsRef.current.style.marginBottom = '6px';
                  }
                } else {
                  if (cardRef.current) {
                    cardRef.current.style.maxWidth = conf.cardStyle?.maxWidth || '360px';
                    cardRef.current.style.width = conf.cardStyle?.width || 'calc(100vw - 64px)';
                    cardRef.current.style.padding = conf.cardStyle?.padding || '18px 20px';
                    cardRef.current.style.maxHeight = 'calc(100dvh - 110px)';
                  }
                  if (titleRef.current) {
                    titleRef.current.style.fontSize = '1.35rem';
                    titleRef.current.style.margin = '1px 0 3px 0';
                  }
                  if (summaryRef.current) {
                    summaryRef.current.style.fontSize = '12px';
                    summaryRef.current.style.margin = '0 0 4px 0';
                    summaryRef.current.style.lineHeight = '1.35';
                  }
                  if (descRef.current) {
                    descRef.current.style.fontSize = '11px';
                    descRef.current.style.margin = '0 0 8px 0';
                    descRef.current.style.lineHeight = '1.4';
                  }
                  if (tagsRef.current) {
                    tagsRef.current.style.marginBottom = '8px';
                  }
                  // Apply unique off-to-the-side position cleanly with property removal
                  if (conf.posStyle.top && conf.posStyle.top !== 'auto') {
                    overlayRef.current.style.top = conf.posStyle.top;
                    overlayRef.current.style.removeProperty('bottom');
                  } else {
                    overlayRef.current.style.removeProperty('top');
                    overlayRef.current.style.bottom = conf.posStyle.bottom || '40px';
                  }

                  if (conf.posStyle.left && conf.posStyle.left !== 'auto') {
                    overlayRef.current.style.left = conf.posStyle.left;
                    overlayRef.current.style.removeProperty('right');
                  } else {
                    overlayRef.current.style.removeProperty('left');
                    overlayRef.current.style.right = conf.posStyle.right || '44px';
                  }

                  overlayRef.current.style.transform = conf.posStyle.transform || 'none';
                }

                // Update Logo
                if (logoImgRef.current) {
                  if (world.logoUrl) {
                    logoImgRef.current.src = world.logoUrl;
                    logoImgRef.current.style.display = 'block';
                  } else {
                    logoImgRef.current.style.display = 'none';
                  }
                }

                // Update Status Dot & Category
                if (statusDotRef.current) {
                  statusDotRef.current.style.background = world.color || '#38bdf8';
                  statusDotRef.current.style.boxShadow = `0 0 10px ${world.color || '#38bdf8'}`;
                }
                if (categoryRef.current) {
                  categoryRef.current.innerText = conf.category;
                  categoryRef.current.style.color = world.color || '#38bdf8';
                }
                if (indexRef.current) {
                  indexRef.current.innerText = conf.index;
                }

                // Update Title
                if (titleRef.current) {
                    titleRef.current.innerText = world.name;
                }

                // Update Summary
                if (summaryRef.current) {
                    summaryRef.current.innerText = world.summary || '';
                }

                // Update Description
                if (descRef.current) {
                  descRef.current.innerText = world.description || '';
                }

                // Update Superpower Pills
                if (tagsRef.current) {
                  const compactPill = isPhone || isTablet;
                  tagsRef.current.innerHTML = conf.tags.map(tag => (
                    `<span style="
                      display: inline-flex;
                      align-items: center;
                      gap: 4px;
                      padding: ${compactPill ? '2px 6px' : '3px 8px'};
                      border-radius: 6px;
                      background: rgba(255, 255, 255, 0.05);
                      border: 1px solid rgba(255, 255, 255, 0.1);
                      font-size: ${compactPill ? '9px' : '10px'};
                      font-weight: 600;
                      letter-spacing: 0.03em;
                      color: #cbd5e1;
                      font-family: 'Inter', sans-serif;
                    ">
                      <span style="color: ${world.color || '#38bdf8'}; font-size: 8px;">◈</span>
                      ${tag}
                    </span>`
                  )).join('');
                }

                // Update Card Accent (preserve responsive width/padding set above)
                if (cardRef.current) {
                  cardRef.current.style.borderTop = `2px solid ${world.color || '#38bdf8'}`;
                  cardRef.current.style.boxShadow = `0 24px 60px rgba(0, 0, 0, 0.9), 0 0 35px ${world.color || '#38bdf8'}22`;
                }

                if (tryLiveBtnRef.current) {
                  tryLiveBtnRef.current.style.display = world.name === 'CloveH2O' ? 'none' : 'inline-flex';
                  tryLiveBtnRef.current.style.padding = (isPhone || isTablet) ? '6px 10px' : '8px 12px';
                }

                // Update Enter App Button or Coming Soon Badge
                if (enterAppBtnRef.current) {
                  const targetUrl = world.appUrl || WORLD_ROUTES[world.name];
                  const btnPad = (isPhone || isTablet) ? '7px 10px' : '9px 14px';
                  if (targetUrl) {
                    enterAppBtnRef.current.href = targetUrl;
                    enterAppBtnRef.current.target = targetUrl.startsWith('http') ? '_blank' : '_self';
                    enterAppBtnRef.current.style.display = 'inline-flex';
                    enterAppBtnRef.current.style.padding = btnPad;
                    enterAppBtnRef.current.style.background = `linear-gradient(135deg, ${world.color || '#38bdf8'}ee, ${world.color || '#38bdf8'}99)`;
                    enterAppBtnRef.current.style.color = isLightHexColor(world.color) ? '#050a18' : '#ffffff';
                    enterAppBtnRef.current.style.boxShadow = `0 4px 16px ${world.color || '#38bdf8'}44`;
                    if (comingSoonRef.current) comingSoonRef.current.style.display = 'none';
                  } else {
                    enterAppBtnRef.current.style.display = 'none';
                    if (comingSoonRef.current) {
                      comingSoonRef.current.style.display = 'inline-flex';
                      comingSoonRef.current.style.padding = btnPad;
                      comingSoonRef.current.style.borderColor = `${world.color || '#38bdf8'}77`;
                      comingSoonRef.current.style.background = `linear-gradient(135deg, ${world.color || '#38bdf8'}26, ${world.color || '#38bdf8'}10)`;
                      comingSoonRef.current.style.boxShadow = `0 0 18px ${world.color || '#38bdf8'}26`;
                    }
                  }
                }
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new Event('sentaient:exempt-sync'));
                }
            }
        } else {
            // We are between worlds or in the hub
            overlayRef.current.style.opacity = '0';
            overlayRef.current.style.pointerEvents = 'none';
            if (activeWorldRef.current !== null) {
              activeWorldRef.current = null;
              if (emittedWorldIdRef.current !== null) {
                emittedWorldIdRef.current = null;
                emitWorldEntered(null);
              }
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('sentaient:exempt-sync'));
              }
            }
        }
    }
  });

  const handleBack = (e) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (window._toroidalZoom?.mode === 'hub' && (window._currentProgress ?? 0) < 0.008) {
      window._toroidalZoom.target = 0;
      window._toroidalZoom.overscrollDown = 0;
      window._toroidalZoom.overscrollUp = 0;
      return;
    }
    tour.stopTour();
    if (window.clearActiveWorldPause) window.clearActiveWorldPause();
    ['icebreakerCaveLocked', 'icebreakerThawLocked', 'icebreakerTextLocked', 'mindwaveLocked', 'interstellarLocked', 'autopilotLocked', 'contangoLocked', 'swarmLocked', 'orbitalLocked'].forEach(k => { window[k] = false; });
    if (window.directTeleportTo) {
      window.directTeleportTo(0, 1350);
    } else if (window._goToStation) {
      window._goToStation(0, 1350);
    } else if (scroll.el) {
      window._cancelWarp = true;
      window._warpProgress = undefined;
      window._snapCamera = true;
      scroll.el.style.overflow = 'auto';
      scroll.el.scrollTop = 0;
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="demo3d-portal-root" style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100dvh', pointerEvents: 'none', zIndex: 40 }}>
      
      {/* Dynamic Unique Position Side Dossier Card */}
      <div 
        ref={overlayRef} 
        style={{ 
          position: 'absolute',
          opacity: 0, 
          transition: 'opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          pointerEvents: 'none',
          zIndex: 85
        }}
      >
        <div 
          ref={cardRef}
          className="demo3d-side-dossier-card"
          style={{
            maxWidth: '310px',
            width: 'calc(100vw - 48px)',
            maxHeight: 'calc(100dvh - 110px)',
            overflowY: 'auto',
            padding: '12px 14px',
            background: 'linear-gradient(145deg, rgba(8, 14, 28, 0.84) 0%, rgba(4, 7, 18, 0.95) 100%)',
            backdropFilter: 'blur(24px) saturate(185%)',
            WebkitBackdropFilter: 'blur(24px) saturate(185%)',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderTop: '2px solid #38bdf8',
            boxShadow: '0 18px 44px rgba(0, 0, 0, 0.85), 0 0 28px rgba(56, 189, 248, 0.2)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            textAlign: 'left',
            pointerEvents: 'auto'
          }}
        >
          {/* Header Row: Logo, Category Badge, Index & Collapse Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '8px', marginBottom: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', minWidth: 0 }}>
              <img 
                ref={logoImgRef} 
                src="" 
                alt="Logo" 
                data-tint-exempt="world-card-logo"
                style={{ 
                  height: '24px', 
                  maxWidth: '96px', 
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.7))',
                  flexShrink: 0
                }} 
              />
              <div style={{
                display: isCardCollapsed ? 'none' : 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '2px 7px',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                fontSize: '8.5px',
                fontWeight: 800,
                letterSpacing: '0.07em',
                lineHeight: 1.25,
                textTransform: 'uppercase',
                whiteSpace: 'normal',
                minWidth: 0
              }}>
                <span ref={statusDotRef} style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#60A9FF', boxShadow: '0 0 8px #60A9FF', flexShrink: 0 }}></span>
                <span ref={categoryRef} style={{ color: '#60A9FF' }}>Category</span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              <span ref={indexRef} style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace' }}>EXP // 01</span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsCardCollapsed((prev) => !prev);
                }}
                title={isCardCollapsed ? 'Expand world info' : 'Minimize card to see more of the world'}
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '6px',
                  border: '1px solid rgba(255,255,255,0.18)',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#e2e8f0',
                  fontSize: '12px',
                  fontWeight: 700,
                  lineHeight: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                {isCardCollapsed ? '+' : '−'}
              </button>
            </div>
          </div>

          {/* World Title */}
          <h1 ref={titleRef} style={{
            fontFamily: "'Space Grotesk', 'Inter', -apple-system, sans-serif",
            fontSize: isCardCollapsed ? '1.1rem' : '1.35rem',
            fontWeight: 800,
            letterSpacing: '-0.025em',
            margin: isCardCollapsed ? '0 0 6px 0' : '1px 0 3px 0',
            lineHeight: 1.15,
            color: '#ffffff'
          }}>
            World Name
          </h1>

          {/* Collapsible Details Body */}
          <div style={{ display: isCardCollapsed ? 'none' : 'block', width: '100%' }}>
            {/* Value Proposition Headline */}
            <h2 ref={summaryRef} style={{
              fontFamily: "'Inter', -apple-system, sans-serif",
              fontSize: '12px',
              fontWeight: 700,
              color: '#f8fafc',
              margin: '0 0 4px 0',
              lineHeight: 1.35,
              letterSpacing: '-0.01em'
            }}>
              Summary
            </h2>

            {/* System Capability Narrative */}
            <p ref={descRef} style={{
              fontFamily: "'Inter', -apple-system, sans-serif",
              fontSize: '11px',
              color: '#94a3b8',
              margin: '0 0 8px 0',
              lineHeight: 1.4,
              fontWeight: 400
            }}>
              Description
            </p>

            {/* Capability Superpower Badges */}
            <div ref={tagsRef} style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '4px',
              marginBottom: '8px'
            }}>
            </div>
          </div>

          {/* Action Bar */}
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '7px', paddingTop: '7px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
            
            {/* Primary Action: Enter App */}
            <a
              ref={enterAppBtnRef}
              href="#"
              onClick={(e) => {
                e.stopPropagation();
                if (activeWorldRef.current) {
                  const target = e.currentTarget.getAttribute('href') || WORLD_ROUTES[activeWorldRef.current] || '/';
                  analytics.trackFeature(activeWorldRef.current, 'enter_experience_clicked', { target });
                }
              }}
              style={{
                width: '100%',
                padding: '9px 14px',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                fontFamily: "'Space Grotesk', 'Inter', sans-serif",
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                textDecoration: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
                boxSizing: 'border-box'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px) scale(1.01)';
                e.currentTarget.style.filter = 'brightness(1.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.filter = 'none';
              }}
            >
              <span>ENTER APP</span>
              <span style={{ fontSize: '12px' }}>➔</span>
            </a>

            {/* Coming Soon Badge when world app is not yet live */}
            <div
              ref={comingSoonRef}
              style={{
                display: 'none',
                width: '100%',
                padding: '9px 14px',
                borderRadius: '8px',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.15), rgba(56, 189, 248, 0.06))',
                color: '#e0f2fe',
                fontFamily: "'Space Grotesk', 'Inter', sans-serif",
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxSizing: 'border-box',
                pointerEvents: 'none'
              }}
            >
              <span>COMING SOON</span>
            </div>

            {/* 10-Second Interactive Sandbox Trigger */}
            <button
              ref={tryLiveBtnRef}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (activeWorldRef.current && window._openEcosystemSandbox) {
                  window._openEcosystemSandbox(activeWorldRef.current);
                }
              }}
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                background: 'rgba(56, 189, 248, 0.14)',
                color: '#7dd3fc',
                fontFamily: "'Space Grotesk', 'Inter', sans-serif",
                fontSize: '10.5px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                boxSizing: 'border-box'
              }}
            >
              <span>⚡ TRY LIVE SANDBOX</span>
            </button>

            {/* Auto Tour Progression Bar: Back Button + Continue Button + Seconds Adjuster */}
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', width: '100%', gap: '5px', minWidth: 0 }}>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    tour.prevWorld();
                  }}
                  style={{
                    flex: '1 1 auto',
                    minWidth: 0,
                    padding: '7px 8px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    background: 'rgba(255, 255, 255, 0.08)',
                    color: '#ffffff',
                    fontFamily: "'Space Grotesk', 'Inter', sans-serif",
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
                  title="Go back to the previous world"
                >
                  <span>← BACK</span>
                </button>

                {tour.isActive && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      tour.togglePause();
                    }}
                    style={{
                      flex: '1 1 auto',
                      minWidth: 0,
                      padding: '7px 9px',
                      borderRadius: '8px',
                      border: tour.isPaused
                        ? '1px solid rgba(16, 185, 129, 0.9)'
                        : '1px solid rgba(251, 191, 36, 0.9)',
                      background: tour.isPaused
                        ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.35), rgba(5, 150, 105, 0.25))'
                        : 'linear-gradient(135deg, rgba(245, 158, 11, 0.38), rgba(217, 119, 6, 0.25))',
                      color: tour.isPaused ? '#6ee7b7' : '#fde68a',
                      boxShadow: tour.isPaused
                        ? '0 0 16px rgba(16, 185, 129, 0.4)'
                        : '0 0 16px rgba(245, 158, 11, 0.42)',
                      fontFamily: "'Space Grotesk', 'Inter', sans-serif",
                      fontSize: '10px',
                      fontWeight: 900,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.04)';
                      e.currentTarget.style.filter = 'brightness(1.15)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1.0)';
                      e.currentTarget.style.filter = 'none';
                    }}
                    title={tour.isPaused ? 'Resume Auto Tour' : 'Pause Auto Tour'}
                  >
                    <span>{tour.isPaused ? '▶' : '⏸'}</span>
                    <span>{tour.isPaused ? 'RESUME' : 'PAUSE'}</span>
                  </button>
                )}

                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    tour.nextWorld();
                  }}
                  style={{
                    flex: '1.2 1 auto',
                    minWidth: 0,
                    padding: '7px 9px',
                    borderRadius: '8px',
                    border: tour.isActive ? '1px solid rgba(56, 189, 248, 0.7)' : '1px solid rgba(255, 255, 255, 0.2)',
                    background: tour.isActive 
                      ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.35) 0%, rgba(16, 185, 129, 0.25) 100%)' 
                      : 'rgba(255, 255, 255, 0.08)',
                    color: '#ffffff',
                    fontFamily: "'Space Grotesk', 'Inter', sans-serif",
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px',
                    whiteSpace: 'nowrap',
                    boxShadow: tour.isActive ? '0 0 16px rgba(56, 189, 248, 0.3)' : 'none',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
                  title="Advance to the next world"
                >
                  <span style={{ color: '#38bdf8', fontSize: '10px' }}>▶</span>
                  <span>
                    {tour.isActive && !tour.isPaused
                      ? `NEXT (${tour.remainingSeconds}s) →`
                      : 'NEXT →'}
                  </span>
                </button>
              </div>

              {/* Seconds Adjuster Stepper + Scroll to Fly + Exit Tour aligned left */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', flexWrap: 'wrap' }}>
                <div 
                  style={{ 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    gap: '3px', 
                    padding: '3px 6px',
                    borderRadius: '8px',
                    background: 'rgba(0, 0, 0, 0.55)',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    fontFamily: "'Space Grotesk', monospace",
                    fontSize: '10px',
                    flexShrink: 0
                  }}
                  title="Adjust seconds spent in each world before moving forward"
                >
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      tour.adjustSeconds(-1);
                    }}
                    aria-label="Decrease seconds"
                    style={{
                      width: '20px',
                      height: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '4px',
                      border: 'none',
                      background: 'rgba(255, 255, 255, 0.08)',
                      color: '#94a3b8',
                      cursor: 'pointer',
                      fontWeight: 900,
                      fontSize: '12px',
                      lineHeight: 1,
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.22)'; e.currentTarget.style.color = '#fff'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.color = '#94a3b8'; }}
                  >
                    −
                  </button>

                  <span style={{ minWidth: '32px', textAlign: 'center', fontWeight: 800, color: '#38bdf8', padding: '0 2px' }}>
                    {tour.seconds}s
                  </span>

                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      tour.adjustSeconds(1);
                    }}
                    aria-label="Increase seconds"
                    style={{
                      width: '20px',
                      height: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '4px',
                      border: 'none',
                      background: 'rgba(255, 255, 255, 0.08)',
                      color: '#94a3b8',
                      cursor: 'pointer',
                      fontWeight: 900,
                      fontSize: '12px',
                      lineHeight: 1,
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.22)'; e.currentTarget.style.color = '#fff'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.color = '#94a3b8'; }}
                  >
                    +
                  </button>
                </div>

                {!tour.isActive && (
                  <span style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.45)', fontWeight: 600, letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>SCROLL TO FLY ↓</span>
                )}

                {tour.isActive && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      tour.stopTour();
                    }}
                    style={{
                      padding: '7px 11px',
                      borderRadius: '8px',
                      border: '1px solid rgba(244, 63, 94, 0.45)',
                      background: 'rgba(244, 63, 94, 0.12)',
                      color: '#fda4af',
                      fontFamily: "'Space Grotesk', 'Inter', sans-serif",
                      fontSize: '9.5px',
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.2s ease',
                      flexShrink: 0
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(244, 63, 94, 0.28)';
                      e.currentTarget.style.color = '#fff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(244, 63, 94, 0.12)';
                      e.currentTarget.style.color = '#fda4af';
                    }}
                    title="Exit Auto Tour and remain in this world"
                  >
                    <span style={{ fontSize: '11px', lineHeight: 1 }}>✕</span>
                    <span>EXIT TOUR</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Home Hub Auto Tour Floating Launcher Bar */}
      <div 
        ref={hubTourRef}
        className="demo3d-hub-tour-bar demo3d-autotour-bar-pulse"
        style={{
          position: 'fixed',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 90,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          maxWidth: 'calc(100vw - 16px)',
          padding: '6px 12px',
          whiteSpace: 'nowrap',
          borderRadius: '9999px',
          background: 'linear-gradient(135deg, rgba(8, 14, 28, 0.92) 0%, rgba(3, 7, 18, 0.97) 100%)',
          backdropFilter: 'blur(24px) saturate(190%)',
          WebkitBackdropFilter: 'blur(24px) saturate(190%)',
          pointerEvents: 'auto',
          transition: 'opacity 0.35s ease, transform 0.35s ease'
        }}
      >
        <button
          className="demo3d-autotour-attention"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            tour.startTour(1);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'transparent',
            color: '#ffffff',
            fontFamily: "'Space Grotesk', 'Inter', sans-serif",
            fontSize: '11.5px',
            fontWeight: 800,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.03)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
        >
          <span aria-hidden="true" className="demo3d-autotour-glow-bg" />
          <span style={{ 
            position: 'relative',
            zIndex: 1,
            width: '26px', 
            height: '26px', 
            borderRadius: '50%', 
            background: 'linear-gradient(135deg, #0ea5e9, #10b981)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            boxShadow: '0 0 14px rgba(56, 189, 248, 0.65)'
          }}>
            <span style={{ color: '#fff', fontSize: '11px', marginLeft: '1px' }}>▶</span>
          </span>
          <span style={{ position: 'relative', zIndex: 1 }}>
            <span className="demo3d-hub-tour-start-prefix">START </span>
            <span>AUTO TOUR</span>
          </span>
        </button>

        <div style={{ width: '1px', height: '18px', background: 'rgba(255, 255, 255, 0.18)' }} />

        {/* Seconds Adjuster on Hub */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span className="demo3d-hub-tour-pause-label" style={{ fontSize: '9.5px', color: 'rgba(255, 255, 255, 0.6)', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, letterSpacing: '0.05em' }}>
            PAUSE:
          </span>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              tour.adjustSeconds(-1);
            }}
            aria-label="Decrease seconds"
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '4px',
              border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(255,255,255,0.06)',
              color: '#94a3b8',
              cursor: 'pointer',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            −
          </button>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', minWidth: '28px', textAlign: 'center', fontFamily: 'monospace' }}>
            {tour.seconds}s
          </span>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              tour.adjustSeconds(1);
            }}
            aria-label="Increase seconds"
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '4px',
              border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(255,255,255,0.06)',
              color: '#94a3b8',
              cursor: 'pointer',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            +
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Scroll Direction Hint */}
      <div
        ref={mobileHintRef}
        className="demo3d-mobile-scroll-hint"
        data-testid="mobile-scroll-hint"
        aria-live="polite"
      >
        <span className="demo3d-scroll-hint-arrow">↑</span>
        <span>Scroll up: Forward</span>
        <span className="demo3d-scroll-hint-sep">•</span>
        <span className="demo3d-scroll-hint-arrow">↓</span>
        <span>Scroll down: Back</span>
      </div>

      {/* Toroidal Field Showcase Controls (Home Hub & SentAIent World Close-Up) */}
      {tour.isActive && (tour.isToroidalShowcase || tour.isSentaientToroidalShowcase) && !tour.isTransit && (
        <div
          style={{
            position: 'fixed',
            bottom: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 92,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            maxWidth: 'calc(100vw - 24px)',
            padding: '6px 12px',
            borderRadius: '9999px',
            background: 'linear-gradient(135deg, rgba(8, 14, 28, 0.94) 0%, rgba(3, 7, 18, 0.98) 100%)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(56, 189, 248, 0.5)',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.85), 0 0 20px rgba(56, 189, 248, 0.25)',
            pointerEvents: 'auto',
            whiteSpace: 'nowrap',
          }}
        >
          <span
            style={{
              fontFamily: "'Space Grotesk', 'Inter', sans-serif",
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              color: '#38bdf8',
              textTransform: 'uppercase',
            }}
          >
            TOROIDAL CORE
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              tour.togglePause();
            }}
            style={{
              padding: '5px 10px',
              borderRadius: '9999px',
              border: tour.isPaused
                ? '1px solid rgba(16, 185, 129, 0.85)'
                : '1px solid rgba(251, 191, 36, 0.85)',
              background: tour.isPaused ? 'rgba(16, 185, 129, 0.22)' : 'rgba(245, 158, 11, 0.22)',
              color: tour.isPaused ? '#6ee7b7' : '#fde68a',
              fontFamily: "'Space Grotesk', 'Inter', sans-serif",
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.05em',
              cursor: 'pointer',
            }}
          >
            {tour.isPaused ? '▶ RESUME' : '⏸ PAUSE'}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              tour.nextWorld();
            }}
            style={{
              padding: '5px 10px',
              borderRadius: '9999px',
              border: '1px solid rgba(56, 189, 248, 0.75)',
              background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.35), rgba(16, 185, 129, 0.25))',
              color: '#ffffff',
              fontFamily: "'Space Grotesk', 'Inter', sans-serif",
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.05em',
              cursor: 'pointer',
            }}
          >
            {tour.isSentaientToroidalShowcase
              ? (tour.isPaused ? 'HOME HUB →' : `HOME HUB (${tour.remainingSeconds}s) →`)
              : (tour.isPaused ? 'MINDWAVE →' : `MINDWAVE (${tour.remainingSeconds}s) →`)}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              tour.stopTour();
            }}
            title="Exit Auto Tour"
            style={{
              padding: '5px 9px',
              borderRadius: '9999px',
              border: '1px solid rgba(244, 63, 94, 0.5)',
              background: 'rgba(244, 63, 94, 0.14)',
              color: '#fda4af',
              fontFamily: "'Space Grotesk', 'Inter', sans-serif",
              fontSize: '10px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ✕ EXIT
          </button>
        </div>
      )}

    </div>,
    document.body
  );
};

const Scene3D = () => {
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const [isMayaOverlayOpen, setIsMayaOverlayOpen] = useState(() =>
    typeof window !== 'undefined'
      ? Boolean(window.__sentaientMayaOpen || window.__sentaientMayaExpanded)
      : false
  );
  const [safeMode, setSafeMode] = useState(() => isSafePerformanceMode());
  const [webglContextLost, setWebglContextLost] = useState(false);
  const canvasCleanupRef = useRef(null);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVis = () => setIsTabVisible(!document.hidden);
    const onMayaExpanded = (ev) =>
      setIsMayaOverlayOpen(Boolean(ev?.detail?.open || ev?.detail?.expanded));
    const onSafeModeChange = (ev) => {
      setSafeMode(typeof ev?.detail?.enabled === 'boolean' ? ev.detail.enabled : isSafePerformanceMode());
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('sentaient:maya-expanded-change', onMayaExpanded);
    window.addEventListener('sentaient:safe-mode-change', onSafeModeChange);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('sentaient:maya-expanded-change', onMayaExpanded);
      window.removeEventListener('sentaient:safe-mode-change', onSafeModeChange);
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  const isSceneActive = isTabVisible && !isMayaOverlayOpen;
  const ultraLowMem = isUltraLowMemoryDevice();
  const canvasDpr = safeMode ? [1, 1.35] : [1, 1.5];

  return (
    <>
    <Canvas 
      frameloop={isSceneActive ? 'always' : 'never'}
      camera={{ fov: 55, near: 2, far: 25000, position: [0, 0, 1210] }}
      dpr={canvasDpr} 
      resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
      gl={{ antialias: false, alpha: true, powerPreference: safeMode ? 'default' : 'high-performance' }}
      onCreated={({ gl }) => {
        canvasCleanupRef.current?.();
        const canvas = gl?.domElement;
        if (!canvas) return;
        const onContextLost = (e) => {
          e.preventDefault();
          setWebglContextLost(true);
        };
        const onContextRestored = () => {
          setWebglContextLost(false);
        };
        canvas.addEventListener('webglcontextlost', onContextLost, false);
        canvas.addEventListener('webglcontextrestored', onContextRestored, false);
        canvasCleanupRef.current = () => {
          canvas.removeEventListener('webglcontextlost', onContextLost, false);
          canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
        };
      }}
    >
      {/* Background color removed for transparency */}
      
      <ScrollControls pages={50} damping={0.2} distance={1.2}>
        
        {/* The 3D World */}
        <TabVisibilityBridge isTabVisible={isSceneActive} />
        <CanvasViewportGuard />
        <React.Suspense fallback={null}>
          <CameraController />
          <TimelineManager />
        </React.Suspense>
        <WorldLogoMaskTracker />
        <TintFrameSync />
        <Sparkles position={[0, 0, 1120]} count={safeMode ? 180 : 450} scale={200} size={4} speed={0.8} opacity={0.5} color="#00ff44" />

        {/* The HTML UI Layer */}
        <Scroll html style={{ width: '100%', height: '100%', pointerEvents: 'none' }}>
          <HTMLStations />
        </Scroll>

      </ScrollControls>
      
      {/* Bypass multi-pass float16 Bloom in Safe Mode, ultra-low-memory devices, or lost WebGL context */}
      {!safeMode && !ultraLowMem && !webglContextLost && (
        <EffectComposer disableNormalPass multisampling={0}>
          <Bloom 
            luminanceThreshold={0.90} 
            mipmapBlur 
            intensity={0.88}
            resolutionScale={1}
            levels={8}
          />
        </EffectComposer>
      )}
    </Canvas>
    {/* Ultra-smooth CSS Vignette: zero WebGL draw calls & zero GPU fill-rate cost */}
    <div className="pointer-events-none fixed inset-0 z-[5]" style={{ background: 'radial-gradient(ellipse at center, transparent 65%, rgba(0,0,0,0.55) 100%)' }} />
    <SentaientLogoSideCard />
    </>
  );
};

export default Scene3D;
