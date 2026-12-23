import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import * as THREE from 'three';
import { isSafePerformanceMode } from '../../../utils/devicePerformance';

// ============================================================================
// CAPTIVATING 3D MATHEMATICAL HORN/DIPOLE TOROIDAL FIELD
// Inspired by physical magnetic dipole fields, sacred toroidal geometry,
// and tokamak fusion vortex dynamics.
//
// Key Features:
// 1. Parametric Horn/Dipole Torus (tight central vortex funnel pinch, oblate profile)
// 2. Dipole Meridian Flux Arcs (glowing from white-hot core to sapphire perimeter)
// 3. Toroidal Latitude Wireframe Rings (horizontal cross-sectional contour rings)
// 4. Counter-Twisting Helical Spirals (Villarceau diamond interference lattice)
// 5. Luminous Central Singularity Ring (waist accelerator ring inside the throat)
// 6. Circulating Plasma Flux Particles (accelerating through the core funnel)
// ============================================================================

const _coreVC = new THREE.Vector3();
const _coreVR = new THREE.Vector3();
const _coreVB = new THREE.Vector3();
const _logoMvMat = new THREE.Matrix4();
const _logoView = new THREE.Vector3();
const _logoNdc = new THREE.Vector3();

const DEFAULT_ECOSYSTEM_LOGO_URLS = [
  '/cloveh2o_logo.png',
  '/mindwave-ring-logo.png',
  '/icebreaker_logo.png',
  '/interstellar_logo_final.png',
  '/elevate_logo_final.png',
  '/fantasyquant_wizard_bright.png',
  '/sphinx_logo_final.png',
  '/maya_logo_final.png',
  '/legal_eagle_logo.png',
  '/lightspeed_logo_gold.png',
  '/liquid_logo_gold.png',
  '/assets/images/contango_quant_logo_new.png',
  '/pyramid_logo_final.png',
  '/matrix_logo_bright.png',
  '/autopilot_logo.png',
];

const LOGO_ATLAS_VERTEX_SHADER = `
  attribute float aLogoIndex;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uViewportHeight;
  varying float vLogoIndex;
  void main() {
    vLogoIndex = aLogoIndex;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float rawSize = (uSize * uPixelRatio) * ((uViewportHeight * 0.5) / max(1.0, -mvPosition.z));
    gl_PointSize = clamp(rawSize, 2.0, 96.0 * uPixelRatio);
  }
`;

const LOGO_ATLAS_FRAGMENT_SHADER = `
  uniform sampler2D uAtlas;
  uniform float uOpacity;
  varying float vLogoIndex;
  void main() {
    float idx = floor(vLogoIndex + 0.5);
    float col = mod(idx, 4.0);
    float row = floor(idx / 4.0);
    float pad = 0.012;
    vec2 innerUv = pad + gl_PointCoord * (1.0 - 2.0 * pad);
    vec2 atlasUv = vec2((col + innerUv.x) * 0.25, (row + innerUv.y) * 0.25);
    vec4 texColor = texture2D(uAtlas, atlasUv);
    if (texColor.a < 0.08) discard;
    gl_FragColor = vec4(texColor.rgb, texColor.a * uOpacity);
    #include <colorspace_fragment>
  }
`;

/**
 * Builds a single-draw-call point-sprite ShaderMaterial sampling from the 4x4 logo texture atlas.
 */
function createLogoAtlasMaterial(atlasTex, size, opacity) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTex },
      uSize: { value: size },
      uPixelRatio: { value: 1 },
      uViewportHeight: { value: 900 },
      uOpacity: { value: opacity },
    },
    vertexShader: LOGO_ATLAS_VERTEX_SHADER,
    fragmentShader: LOGO_ATLAS_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    toneMapped: false,
  });
}

export default function ToroidalSentaientCore({
  visible = true,
  dynamicRadius = 300,
  itemScale = 1.0,
  corePosition = [0, 0, 0],
  appPositions = [],
  logoUrls = DEFAULT_ECOSYSTEM_LOGO_URLS,
  hoveredWorld = null,
  onClick,
  onEmblemHover,
  shouldShowRef,
  canvasRectRef,
  showEmblem = true,
  showLotus = true,
  showTagline = true,
  showSynapses = true,
  particleSizeScale = 1.0,
  maskOwnerId = 'hub',
}) {
  const coreGroupRef = useRef();
  const tiltedGroupRef = useRef();
  const fieldAssemblyRef = useRef();
  const spiralsGroupRef = useRef();
  const counterSpiralsGroupRef = useRef();
  const cycloneRef = useRef();
  const orbitalLogosRef = useRef();
  const fluxLogosRef = useRef();
  const emblemRef = useRef();
  const emblemMeshRef = useRef();
  const taglineRef = useRef();
  const taglineTextRef = useRef();
  const lotusRef = useRef();
  const lotusMeshRef = useRef();
  const lotusScaleRef = useRef(1);
  const fluxFrameAccRef = useRef(0);
  const lastMaskProjectMsRef = useRef(0);
  const [lotusHovered, setLotusHovered] = useState(false);

  const isLowMemDevice = useMemo(() => isSafePerformanceMode(), []);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, []);

  // Load official high-res sentAIent emblem and Maya lotus with crisp mobile filtering
  const { gl, size, camera } = useThree();
  const internalCanvasRectRef = useRef({
    left: 0,
    top: 0,
    width: size?.width || 1280,
    height: size?.height || 900,
  });

  useEffect(() => {
    if (canvasRectRef || typeof window === 'undefined') return undefined;
    const syncRect = () => {
      if (gl?.domElement) {
        const r = gl.domElement.getBoundingClientRect();
        internalCanvasRectRef.current = {
          left: r.left,
          top: r.top,
          width: r.width || size?.width || window.innerWidth || 1280,
          height: r.height || size?.height || window.innerHeight || 900,
        };
      } else {
        internalCanvasRectRef.current = {
          left: 0,
          top: 0,
          width: size?.width || 1280,
          height: size?.height || 900,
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
      window.removeEventListener('resize', syncRect);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [canvasRectRef, gl, size?.width, size?.height]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const clearIfOwned = () => {
      const tMasks = window.__sentaientTintState?.toroidalLogoMasks;
      if (tMasks && tMasks.ownerId === maskOwnerId) {
        tMasks.count = 0;
      }
    };
    if (!visible) {
      clearIfOwned();
    }
    return clearIfOwned;
  }, [visible, maskOwnerId]);

  const logoTex = useLoader(THREE.TextureLoader, '/sentaient_logo_final.png');
  const lotusTex = useLoader(THREE.TextureLoader, '/maya_logo_final.png');
  logoTex.colorSpace = THREE.SRGBColorSpace;
  lotusTex.colorSpace = THREE.SRGBColorSpace;
  useEffect(() => {
    const maxAniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    for (const tex of [logoTex, lotusTex]) {
      if (!tex) continue;
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
    }
  }, [logoTex, lotusTex, gl]);

  // Soft holographic backing glow texture + 4x4 aspect-preserving logo atlas for toroidal particles
  const activeLogoUrls = useMemo(
    () =>
      Array.isArray(logoUrls) && logoUrls.length > 0
        ? logoUrls.slice(0, 15)
        : DEFAULT_ECOSYSTEM_LOGO_URLS,
    [logoUrls]
  );

  const glowTex = useMemo(() => {
    if (typeof document === 'undefined') return null;

    const gCanvas = document.createElement('canvas');
    gCanvas.width = 128;
    gCanvas.height = 128;
    const gCtx = gCanvas.getContext('2d');
    const grad = gCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.25, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.50, 'rgba(255, 255, 255, 0.60)');
    grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    gCtx.fillStyle = grad;
    gCtx.fillRect(0, 0, 128, 128);

    return new THREE.CanvasTexture(gCanvas);
  }, []);

  useEffect(() => {
    return () => {
      glowTex?.dispose?.();
    };
  }, [glowTex]);

  const logoAtlasTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }, []);

  useEffect(() => {
    if (!logoAtlasTex || typeof document === 'undefined') return undefined;
    let cancelled = false;
    const canvas = logoAtlasTex.image;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    ctx.clearRect(0, 0, 512, 512);
    const cellSize = 128;
    const innerPad = Math.round(cellSize * 0.06);
    const maxDraw = cellSize - innerPad * 2;

    activeLogoUrls.forEach((url, idx) => {
      if (idx >= 16) return;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (cancelled) return;
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const natW = img.naturalWidth || maxDraw;
        const natH = img.naturalHeight || maxDraw;
        const aspect = natW / (natH || 1);
        let drawW = maxDraw;
        let drawH = maxDraw;
        if (aspect >= 1) {
          drawH = maxDraw / aspect;
        } else {
          drawW = maxDraw * aspect;
        }
        const cellX = col * cellSize;
        const cellY = row * cellSize;
        const drawX = cellX + (cellSize - drawW) * 0.5;
        const drawY = cellY + (cellSize - drawH) * 0.5;
        ctx.clearRect(cellX, cellY, cellSize, cellSize);
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        logoAtlasTex.needsUpdate = true;
      };
      img.src = url;
    });

    return () => {
      cancelled = true;
    };
  }, [logoAtlasTex, activeLogoUrls]);

  useEffect(() => {
    return () => {
      logoAtlasTex?.dispose?.();
    };
  }, [logoAtlasTex]);

  const { orbitalLogoMaterial, fluxLogoMaterial } = useMemo(() => {
    return {
      orbitalLogoMaterial: createLogoAtlasMaterial(logoAtlasTex, 11.0 * particleSizeScale, 0.98),
      fluxLogoMaterial: createLogoAtlasMaterial(logoAtlasTex, 9.5 * particleSizeScale, 0.94),
    };
  }, [logoAtlasTex, particleSizeScale]);

  useEffect(() => {
    const pixelRatio = gl?.getPixelRatio ? gl.getPixelRatio() : 1;
    const viewportHeight = size?.height || 900;
    for (const mat of [orbitalLogoMaterial, fluxLogoMaterial]) {
      mat.uniforms.uPixelRatio.value = pixelRatio;
      mat.uniforms.uViewportHeight.value = viewportHeight;
    }
  }, [gl, size?.height, orbitalLogoMaterial, fluxLogoMaterial]);

  useEffect(() => {
    return () => {
      orbitalLogoMaterial.dispose();
      fluxLogoMaterial.dispose();
    };
  }, [orbitalLogoMaterial, fluxLogoMaterial]);

  // --------------------------------------------------------------------------
  // 1. HORN / DIPOLE TORUS PARAMETRIC SCALING
  // Dynamically scaled in lockstep with dynamicRadius for perfect clearance
  // --------------------------------------------------------------------------
  const maxOuterR = Math.max(70, Math.min(125, dynamicRadius * 0.50)) * 1.04;
  const neckR = 6.0 * 1.04; // tight central hourglass vortex throat
  const R0 = (maxOuterR + neckR) / 2; // major circle center
  const r0 = (maxOuterR - neckR) / 2; // minor circle radius
  const H0 = maxOuterR * 0.38;        // oblate height
  const emblemBaseY = maxOuterR * 0.70 + 15;
  const taglineBaseY = -(maxOuterR * 0.62 + 6);
  const lotusBaseY = 0;
  const lotusZ = 0;
  const torusTilt = 0.20;
  const torusMaxY = R0 * Math.sin(torusTilt) + Math.hypot(r0 * Math.sin(torusTilt), H0 * Math.cos(torusTilt));

  // Parametric evaluation function: returns [x, y, z] for any poloidal (u) and azimuthal (v)
  const evalFieldPoint = (u, v) => {
    const r = R0 + r0 * Math.cos(u);
    const z = H0 * Math.sin(u);
    return [r * Math.cos(v), r * Math.sin(v), z];
  };

  // --------------------------------------------------------------------------
  // 2. TRANSLUCENT ETHEREAL HORN TORUS SURFACE (Smooth Plasma Sheath)
  // --------------------------------------------------------------------------
  const hornTorusSurfaceGeo = useMemo(() => {
    const Nu = 44;
    const Nv = 56;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= Nu; i++) {
      const u = (i / Nu) * Math.PI * 2 - Math.PI;
      const r = R0 + r0 * Math.cos(u);
      const z = H0 * Math.sin(u);

      // Normal in the (r, z) plane
      const nR = H0 * Math.cos(u);
      const nZ = r0 * Math.sin(u);
      const nLen = Math.hypot(nR, nZ) || 1;
      const unitNR = nR / nLen;
      const unitNZ = nZ / nLen;

      for (let j = 0; j <= Nv; j++) {
        const v = (j / Nv) * Math.PI * 2;
        const cosV = Math.cos(v);
        const sinV = Math.sin(v);

        positions.push(r * cosV, r * sinV, z);
        normals.push(unitNR * cosV, unitNR * sinV, unitNZ);
        uvs.push(j / Nv, i / Nu);
      }
    }

    for (let i = 0; i < Nu; i++) {
      for (let j = 0; j < Nv; j++) {
        const a = i * (Nv + 1) + j;
        const b = (i + 1) * (Nv + 1) + j;
        const c = (i + 1) * (Nv + 1) + (j + 1);
        const d = i * (Nv + 1) + (j + 1);

        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return geo;
  }, [R0, r0, H0]);

  // --------------------------------------------------------------------------
  // 3. DIPOLE MERIDIAN FLUX ARCS (Image 2 - Glowing Poloidal Field Lines)
  // --------------------------------------------------------------------------
  const { meridianGeometry } = useMemo(() => {
    const numMeridians = 32;
    const numStepsU = 48;
    const positions = [];
    const colors = [];

    const coreColor = new THREE.Color('#ffffff');      // White-hot core
    const throatColor = new THREE.Color('#00ffff');    // Laser cyan
    const shoulderColor = new THREE.Color('#00a2ff');  // Electric azure
    const rimColor = new THREE.Color('#0055ff');       // Deep sapphire blue

    for (let m = 0; m < numMeridians; m++) {
      const v = (m / numMeridians) * Math.PI * 2;
      for (let s = 0; s < numStepsU; s++) {
        const u1 = (s / numStepsU) * Math.PI * 2 - Math.PI;
        const u2 = ((s + 1) / numStepsU) * Math.PI * 2 - Math.PI;

        const [x1, y1, z1] = evalFieldPoint(u1, v);
        const [x2, y2, z2] = evalFieldPoint(u2, v);

        positions.push(x1, y1, z1, x2, y2, z2);

        // Core proximity factor: 1.0 at throat (|u| = PI), 0.0 at outer equator (u = 0)
        const t1 = Math.abs(u1) / Math.PI;
        const t2 = Math.abs(u2) / Math.PI;

        const c1 = new THREE.Color();
        if (t1 > 0.75) {
          c1.lerpColors(throatColor, coreColor, (t1 - 0.75) / 0.25);
        } else if (t1 > 0.35) {
          c1.lerpColors(shoulderColor, throatColor, (t1 - 0.35) / 0.40);
        } else {
          c1.lerpColors(rimColor, shoulderColor, t1 / 0.35);
        }

        const c2 = new THREE.Color();
        if (t2 > 0.75) {
          c2.lerpColors(throatColor, coreColor, (t2 - 0.75) / 0.25);
        } else if (t2 > 0.35) {
          c2.lerpColors(shoulderColor, throatColor, (t2 - 0.35) / 0.40);
        } else {
          c2.lerpColors(rimColor, shoulderColor, t2 / 0.35);
        }

        colors.push(c1.r, c1.g, c1.b, c2.r, c2.g, c2.b);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return { meridianGeometry: geo };
  }, [R0, r0, H0]);

  // --------------------------------------------------------------------------
  // 4. TOROIDAL LATITUDE WIREFRAME RINGS (Image 1 - Concentric Parallel Rings)
  // --------------------------------------------------------------------------
  const latitudeGeometry = useMemo(() => {
    const numRings = 18;
    const numStepsV = 52;
    const positions = [];

    for (let r = 1; r < numRings; r++) {
      const u = (r / numRings) * Math.PI * 2 - Math.PI;
      for (let s = 0; s < numStepsV; s++) {
        const v1 = (s / numStepsV) * Math.PI * 2;
        const v2 = ((s + 1) / numStepsV) * Math.PI * 2;

        const [x1, y1, z1] = evalFieldPoint(u, v1);
        const [x2, y2, z2] = evalFieldPoint(u, v2);

        positions.push(x1, y1, z1, x2, y2, z2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, [R0, r0, H0]);

  // --------------------------------------------------------------------------
  // 5. DUAL COUNTER-TWISTING HELICAL SPIRALS (Image 3 - Villarceau Diamond Mesh)
  // --------------------------------------------------------------------------
  const { cwSpiralGeometry, ccwSpiralGeometry } = useMemo(() => {
    const numSpirals = 16;
    const numStepsU = 52;
    const cwPositions = [];
    const ccwPositions = [];
    const cwColors = [];
    const ccwColors = [];

    const cyan = new THREE.Color('#00ffff');
    const gold = new THREE.Color('#ffaa00');
    const violet = new THREE.Color('#b355ff');

    for (let s = 0; s < numSpirals; s++) {
      const vBase = (s / numSpirals) * Math.PI * 2;
      for (let step = 0; step < numStepsU; step++) {
        const u1 = (step / numStepsU) * Math.PI * 2 - Math.PI;
        const u2 = ((step + 1) / numStepsU) * Math.PI * 2 - Math.PI;

        // Clockwise spiral winding
        const [x1A, y1A, z1A] = evalFieldPoint(u1, vBase + 2.0 * u1);
        const [x2A, y2A, z2A] = evalFieldPoint(u2, vBase + 2.0 * u2);
        cwPositions.push(x1A, y1A, z1A, x2A, y2A, z2A);

        const colA = (s % 2 === 0) ? cyan : gold;
        cwColors.push(colA.r, colA.g, colA.b, colA.r, colA.g, colA.b);

        // Counter-clockwise spiral winding
        const [x1B, y1B, z1B] = evalFieldPoint(u1, vBase - 2.0 * u1);
        const [x2B, y2B, z2B] = evalFieldPoint(u2, vBase - 2.0 * u2);
        ccwPositions.push(x1B, y1B, z1B, x2B, y2B, z2B);

        const colB = (s % 2 === 0) ? violet : cyan;
        ccwColors.push(colB.r, colB.g, colB.b, colB.r, colB.g, colB.b);
      }
    }

    const geoCW = new THREE.BufferGeometry();
    geoCW.setAttribute('position', new THREE.Float32BufferAttribute(cwPositions, 3));
    geoCW.setAttribute('color', new THREE.Float32BufferAttribute(cwColors, 3));

    const geoCCW = new THREE.BufferGeometry();
    geoCCW.setAttribute('position', new THREE.Float32BufferAttribute(ccwPositions, 3));
    geoCCW.setAttribute('color', new THREE.Float32BufferAttribute(ccwColors, 3));

    return { cwSpiralGeometry: geoCW, ccwSpiralGeometry: geoCCW };
  }, [R0, r0, H0]);

  // --------------------------------------------------------------------------
  // 6. CIRCULATING PLASMA FLUX LOGOS (19 copies each of all 15 ecosystem logos)
  // --------------------------------------------------------------------------
  const fluxLogos = useMemo(() => {
    const logoCount = activeLogoUrls.length;
    const perLogo = isLowMemDevice ? 12 : 19;
    const count = logoCount * perLogo;
    const pData = [];
    const positions = new Float32Array(count * 3);
    const logoIndices = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const u = (Math.random() * 2 - 1) * Math.PI;
      const v = Math.random() * Math.PI * 2;
      const speed = 0.55 + Math.random() * 0.65;
      const spiralOffset = (Math.random() - 0.5) * 1.5;

      pData.push({ u, v, speed, spiralOffset });

      const r = R0 + r0 * Math.cos(u);
      const z = H0 * Math.sin(u);
      positions[i * 3] = r * Math.cos(v);
      positions[i * 3 + 1] = r * Math.sin(v);
      positions[i * 3 + 2] = z;
      logoIndices[i] = i % logoCount;
    }

    return { count, data: pData, initPositions: positions, logoIndices };
  }, [R0, r0, H0, activeLogoUrls, isLowMemDevice]);

  // --------------------------------------------------------------------------
  // 7. MEMOIZED SYNAPSE BEAMS (Connecting Core to Perimeter Apps)
  // --------------------------------------------------------------------------
  const synapseGeometry = useMemo(() => {
    const positions = [];
    const sourceDist = maxOuterR;
    const maxEndDist = Math.max(sourceDist, dynamicRadius - (52 * itemScale));
    appPositions.forEach(app => {
      const angle = Math.atan2(app.y, app.x);
      const sx = Math.cos(angle) * sourceDist;
      const sy = Math.sin(angle) * sourceDist;
      const ex = Math.cos(angle) * maxEndDist;
      const ey = Math.sin(angle) * maxEndDist;
      positions.push(sx, sy, 0, ex, ey, 0);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, [appPositions, maxOuterR, dynamicRadius, itemScale]);

  // --------------------------------------------------------------------------
  // 7A. SEGMENTED EQUATORIAL ACCELERATOR RING (Active High-Visibility Rotation)
  // --------------------------------------------------------------------------
  const acceleratorRingGeometry = useMemo(() => {
    const numSegments = 36;
    const positions = [];
    const colors = [];
    const cBright = new THREE.Color('#ffdd33');
    const cDim = new THREE.Color('#ff5500');
    const rIn = maxOuterR - 3.2;
    const rOut = maxOuterR + 3.2;

    for (let i = 0; i < numSegments; i++) {
      const a1 = (i / numSegments) * Math.PI * 2;
      const a2 = ((i + 0.65) / numSegments) * Math.PI * 2;
      const c = (i % 2 === 0) ? cBright : cDim;

      const nSteps = 4;
      for (let s = 0; s < nSteps; s++) {
        const t1 = a1 + (s / nSteps) * (a2 - a1);
        const t2 = a1 + ((s + 1) / nSteps) * (a2 - a1);

        positions.push(
          rIn * Math.cos(t1), rIn * Math.sin(t1), 0,
          rOut * Math.cos(t1), rOut * Math.sin(t1), 0,
          rOut * Math.cos(t1), rOut * Math.sin(t1), 0,
          rOut * Math.cos(t2), rOut * Math.sin(t2), 0,
          rIn * Math.cos(t1), rIn * Math.sin(t1), 0,
          rIn * Math.cos(t2), rIn * Math.sin(t2), 0
        );
        for (let k = 0; k < 6; k++) {
          colors.push(c.r, c.g, c.b);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geo;
  }, [maxOuterR]);

  // --------------------------------------------------------------------------
  // 7B. CENTRAL CYCLONE HELIX VORTEX (Vertical Swirling Funnel in Throat)
  // --------------------------------------------------------------------------
  const cycloneHelixGeometry = useMemo(() => {
    const numStrands = 8;
    const steps = 36;
    const positions = [];
    const colors = [];
    const cCyan = new THREE.Color('#00ffff');
    const cWhite = new THREE.Color('#ffffff');

    for (let s = 0; s < numStrands; s++) {
      const vOffset = (s / numStrands) * Math.PI * 2;
      for (let i = 0; i < steps; i++) {
        const p1 = (i / steps) * 2 - 1;
        const p2 = ((i + 1) / steps) * 2 - 1;

        const z1 = p1 * (H0 * 0.95);
        const z2 = p2 * (H0 * 0.95);

        const rad1 = neckR + 16.0 * (p1 * p1);
        const rad2 = neckR + 16.0 * (p2 * p2);

        const a1 = vOffset + p1 * Math.PI * 2.8;
        const a2 = vOffset + p2 * Math.PI * 2.8;

        positions.push(
          rad1 * Math.cos(a1), rad1 * Math.sin(a1), z1,
          rad2 * Math.cos(a2), rad2 * Math.sin(a2), z2
        );

        const col1 = (Math.abs(p1) < 0.25) ? cWhite : cCyan;
        const col2 = (Math.abs(p2) < 0.25) ? cWhite : cCyan;
        colors.push(col1.r, col1.g, col1.b, col2.r, col2.g, col2.b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geo;
  }, [H0, neckR]);

  // --------------------------------------------------------------------------
  // 7C. ORBITAL ACCELERATOR LOGOS (1 each of all 15 ecosystem logos)
  // --------------------------------------------------------------------------
  const orbitalLogos = useMemo(() => {
    const count = activeLogoUrls.length;
    const angles = [];
    const pos = new Float32Array(count * 3);
    const logoIndices = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      angles.push(a);
      pos[i * 3] = maxOuterR * Math.cos(a);
      pos[i * 3 + 1] = maxOuterR * Math.sin(a);
      pos[i * 3 + 2] = 0;
      logoIndices[i] = i;
    }

    return { count, angles, initPositions: pos, logoIndices };
  }, [maxOuterR, activeLogoUrls]);

  // --------------------------------------------------------------------------
  // 8. 60-120FPS ZERO-ALLOCATION KINETIC ANIMATION LOOP
  // --------------------------------------------------------------------------
  useFrame((state, delta) => {
    if (!visible) return;
    const t = state.clock.getElapsedTime();

    // Side profile: vertical cyclone in the center, horizontal toroidal equator
    if (tiltedGroupRef.current) {
      tiltedGroupRef.current.rotation.x = (Math.PI / 2) - 0.20;
      tiltedGroupRef.current.rotation.y = 0;
    }

    // Steady field rotation around magnetic dipole axis (energetic spin)
    if (fieldAssemblyRef.current) {
      fieldAssemblyRef.current.rotation.z = t * 0.42;
    }

    // Swirling vertical cyclone funnel core
    if (cycloneRef.current) {
      cycloneRef.current.rotation.z = t * 1.35;
    }

    // Counter-twisting kinetic spiral waves
    if (spiralsGroupRef.current) {
      spiralsGroupRef.current.rotation.z = t * 0.55;
    }
    if (counterSpiralsGroupRef.current) {
      counterSpiralsGroupRef.current.rotation.z = -t * 0.55;
    }

    // High-speed orbital ecosystem logos racing around the equatorial ring
    const updatePhotons = (pointsObj, angles, count) => {
      if (!pointsObj) return;
      const pArr = pointsObj.geometry.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const a = angles[i] + t * 0.95;
        pArr[i * 3] = maxOuterR * Math.cos(a);
        pArr[i * 3 + 1] = maxOuterR * Math.sin(a);
        pArr[i * 3 + 2] = 0;
      }
      pointsObj.geometry.attributes.position.needsUpdate = true;
    };
    updatePhotons(orbitalLogosRef.current, orbitalLogos.angles, orbitalLogos.count);

    // Upright emblem floating above the toroidal field
    if (emblemRef.current) {
      emblemRef.current.position.y = emblemBaseY + Math.sin(t * 1.6) * 3;
    }

    // Tagline floating gracefully below the toroidal field
    if (taglineRef.current) {
      taglineRef.current.position.y = taglineBaseY + Math.sin(t * 1.6 + Math.PI) * 2.0;
    }

    // Maya lotus emblem breathing gently at the center of the toroidal field
    if (lotusRef.current) {
      lotusRef.current.position.y = lotusBaseY + Math.sin(t * 1.6 + Math.PI) * 1.5;
      const targetScale = lotusHovered ? 1.14 : 1.0;
      lotusScaleRef.current += (targetScale - lotusScaleRef.current) * Math.min(1, delta * 12);
      lotusRef.current.scale.setScalar(lotusScaleRef.current);
    }

    // Fluid circulation of plasma flux ecosystem logos through the vortex funnel
    const updatePlasmaFlux = (pointsObj, group, stepDelta = delta) => {
      if (!pointsObj) return;
      const posAttr = pointsObj.geometry.attributes.position;
      const arr = posAttr.array;

      for (let i = 0; i < group.count; i++) {
        const p = group.data[i];
        const accelFactor = 1.0 + 1.8 * Math.pow((1.0 - Math.cos(p.u)) * 0.5, 2);
        p.u += stepDelta * p.speed * 0.9 * accelFactor;

        if (p.u > Math.PI) p.u -= Math.PI * 2;

        const currentV = p.v + p.spiralOffset * p.u + t * 0.15;
        const r = R0 + r0 * Math.cos(p.u);
        const z = H0 * Math.sin(p.u);

        arr[i * 3] = r * Math.cos(currentV);
        arr[i * 3 + 1] = r * Math.sin(currentV);
        arr[i * 3 + 2] = z;
      }
      posAttr.needsUpdate = true;
    };
    if (isLowMemDevice) {
      fluxFrameAccRef.current += delta;
      if (fluxFrameAccRef.current >= 0.042) {
        const stepDt = Math.min(fluxFrameAccRef.current, 0.1);
        fluxFrameAccRef.current = 0;
        updatePlasmaFlux(fluxLogosRef.current, fluxLogos, stepDt);
      }
    } else {
      updatePlasmaFlux(fluxLogosRef.current, fluxLogos, delta);
    }

    const tintState = typeof window !== 'undefined' ? window.__sentaientTintState : null;
    const isShowing = shouldShowRef ? Boolean(shouldShowRef.current) : Boolean(visible);
    const activeRect = canvasRectRef?.current || internalCanvasRectRef.current || {
      left: 0,
      top: 0,
      width: typeof window !== 'undefined' ? window.innerWidth : 1280,
      height: typeof window !== 'undefined' ? window.innerHeight : 900,
    };

    if (isShowing && tintState?.active) {
      const tMasks = tintState.toroidalLogoMasks || (
        tintState.toroidalLogoMasks = { ownerId: null, count: 0, items: [], updatedAt: 0 }
      );
      const isHubEllipticalCovered = maskOwnerId === 'hub' && Boolean(shouldShowRef?.current);
      const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();

      if (isHubEllipticalCovered) {
        tMasks.ownerId = maskOwnerId;
        tMasks.count = 0;
        tMasks.updatedAt = nowPerf;
      } else {
        lastMaskProjectMsRef.current = nowPerf;
        const items = tMasks.items || (tMasks.items = []);
        const pixelRatio = gl?.getPixelRatio ? gl.getPixelRatio() : 1;
        const viewportHeight = size?.height || activeRect.height || 900;
        let outIdx = 0;

      const appendPointsSprites = (pointsObj) => {
        if (!pointsObj || !pointsObj.visible) return;
        const posAttr = pointsObj.geometry?.attributes?.position;
        const idxAttr = pointsObj.geometry?.attributes?.aLogoIndex;
        const uSize = pointsObj.material?.uniforms?.uSize?.value;
        if (!posAttr || !idxAttr || !Number.isFinite(uSize)) return;
        const posArr = posAttr.array;
        const idxArr = idxAttr.array;
        const spriteCount = posAttr.count;
        const minCssSize = 2.0 / Math.max(1, pixelRatio);

        pointsObj.updateWorldMatrix(true, false);
        _logoMvMat.multiplyMatrices(camera.matrixWorldInverse, pointsObj.matrixWorld);

        for (let i = 0; i < spriteCount; i += 1) {
          _logoView.set(posArr[i * 3], posArr[i * 3 + 1], posArr[i * 3 + 2]).applyMatrix4(_logoMvMat);
          if (_logoView.z >= -0.5) continue;
          _logoNdc.copy(_logoView).applyMatrix4(camera.projectionMatrix);
          if (
            _logoNdc.z < -1 ||
            _logoNdc.z > 1 ||
            _logoNdc.x < -1.15 ||
            _logoNdc.x > 1.15 ||
            _logoNdc.y < -1.15 ||
            _logoNdc.y > 1.15
          ) {
            continue;
          }
          const cx = activeRect.left + (_logoNdc.x + 1) * 0.5 * activeRect.width;
          const cy = activeRect.top + (1 - _logoNdc.y) * 0.5 * activeRect.height;
          if (!Number.isFinite(cx) || !Number.isFinite(cy)) continue;
          const rawCssSize = uSize * ((viewportHeight * 0.5) / Math.max(1.0, -_logoView.z));
          const cssSize = Math.max(minCssSize, Math.min(96.0, rawCssSize));
          const logoUrl = activeLogoUrls[Math.round(idxArr[i])];
          if (!logoUrl) continue;

          let slot = items[outIdx];
          if (!slot) {
            slot = { cx: 0, cy: 0, size: 0, logoUrl: '', padScale: 0.96 };
            items[outIdx] = slot;
          }
          slot.cx = cx;
          slot.cy = cy;
          slot.size = cssSize;
          slot.logoUrl = logoUrl;
          slot.padScale = 0.96;
          outIdx += 1;
        }
      };

      appendPointsSprites(orbitalLogosRef.current);
      appendPointsSprites(fluxLogosRef.current);

      if (showLotus && lotusMeshRef.current) {
        lotusMeshRef.current.updateWorldMatrix(true, false);
        const lMat = lotusMeshRef.current.matrixWorld;
        _coreVC.set(0, 0, 0).applyMatrix4(lMat).project(camera);
        if (_coreVC.z >= -1 && _coreVC.z <= 1) {
          _coreVR.set(0.5, 0, 0).applyMatrix4(lMat).project(camera);
          _coreVB.set(0, -0.5, 0).applyMatrix4(lMat).project(camera);
          const cx = activeRect.left + (_coreVC.x + 1) * 0.5 * activeRect.width;
          const cy = activeRect.top + (1 - _coreVC.y) * 0.5 * activeRect.height;
          const rxPx = activeRect.left + (_coreVR.x + 1) * 0.5 * activeRect.width;
          const ryPx = activeRect.top + (1 - _coreVR.y) * 0.5 * activeRect.height;
          const bxPx = activeRect.left + (_coreVB.x + 1) * 0.5 * activeRect.width;
          const byPx = activeRect.top + (1 - _coreVB.y) * 0.5 * activeRect.height;
          const widthPx = Math.hypot(rxPx - cx, ryPx - cy) * 2;
          const heightPx = Math.hypot(bxPx - cx, byPx - cy) * 2;
          const lotusSize = Math.max(widthPx, heightPx);
          if (Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(lotusSize) && lotusSize > 1.5) {
            let slot = items[outIdx];
            if (!slot) {
              slot = { cx: 0, cy: 0, size: 0, logoUrl: '', padScale: 1.04 };
              items[outIdx] = slot;
            }
            slot.cx = cx;
            slot.cy = cy;
            slot.size = lotusSize;
            slot.logoUrl = '/maya_logo_final.png';
            slot.padScale = 1.04;
            outIdx += 1;
          }
        }
      }

        tMasks.ownerId = maskOwnerId;
        tMasks.count = outIdx;
        tMasks.updatedAt = nowPerf;
      }
    }

    if (
      shouldShowRef?.current &&
      tintState?.active &&
      tintState.coreCutouts
    ) {
      const cutouts = tintState.coreCutouts;
      const rect = activeRect;

      if (coreGroupRef.current) {
        coreGroupRef.current.updateWorldMatrix(true, false);
        const cMat = coreGroupRef.current.matrixWorld;
        _coreVC.set(0, 0, 0).applyMatrix4(cMat).project(camera);
        _coreVR.set(maxOuterR * 1.03, 0, 0).applyMatrix4(cMat).project(camera);
        _coreVB.set(0, torusMaxY * 1.06, 0).applyMatrix4(cMat).project(camera);

        const cx = rect.left + (_coreVC.x + 1) * 0.5 * rect.width;
        const cy = rect.top + (1 - _coreVC.y) * 0.5 * rect.height;
        const rxPx = rect.left + (_coreVR.x + 1) * 0.5 * rect.width;
        const topPx = rect.top + (1 - _coreVB.y) * 0.5 * rect.height;
        const rx = Math.abs(rxPx - cx);
        const ry = Math.abs(cy - topPx);

        const tEntry = cutouts.torus || (cutouts.torus = { cx: 0, cy: 0, rx: 0, ry: 0, visible: false });
        const validTorus =
          _coreVC.z >= -1 &&
          _coreVC.z <= 1 &&
          Number.isFinite(cx) &&
          Number.isFinite(cy) &&
          rx > 4 &&
          ry > 4 &&
          rx < rect.width * 2.2 &&
          ry < rect.height * 2.2;
        tEntry.visible = validTorus;
        if (validTorus) {
          tEntry.cx = cx;
          tEntry.cy = cy;
          tEntry.rx = rx;
          tEntry.ry = ry;
        }
      }

      if (emblemMeshRef.current) {
        emblemMeshRef.current.updateWorldMatrix(true, false);
        const eMat = emblemMeshRef.current.matrixWorld;
        _coreVC.set(0, 0, 0).applyMatrix4(eMat).project(camera);
        _coreVR.set(0.5, 0, 0).applyMatrix4(eMat).project(camera);
        _coreVB.set(0, -0.5, 0).applyMatrix4(eMat).project(camera);

        const cx = rect.left + (_coreVC.x + 1) * 0.5 * rect.width;
        const cy = rect.top + (1 - _coreVC.y) * 0.5 * rect.height;
        const rx = rect.left + (_coreVR.x + 1) * 0.5 * rect.width;
        const ry = rect.top + (1 - _coreVR.y) * 0.5 * rect.height;
        const bx = rect.left + (_coreVB.x + 1) * 0.5 * rect.width;
        const by = rect.top + (1 - _coreVB.y) * 0.5 * rect.height;

        const a = (rx - cx) * 2;
        const b = (ry - cy) * 2;
        const c = (bx - cx) * 2;
        const d = (by - cy) * 2;
        const lenAB = Math.hypot(a, b);
        const lenCD = Math.hypot(c, d);

        const eEntry = cutouts.emblem || (cutouts.emblem = { a: 0, b: 0, c: 0, d: 0, cx: 0, cy: 0, logoUrl: '/sentaient_logo_final.png', visible: false });
        const validEmblem =
          _coreVC.z >= -1 &&
          _coreVC.z <= 1 &&
          lenAB >= 0.75 &&
          lenCD >= 0.75 &&
          lenAB < rect.width * 2.2 &&
          lenCD < rect.height * 2.2 &&
          Number.isFinite(a) &&
          Number.isFinite(d);
        eEntry.visible = validEmblem;
        if (validEmblem) {
          eEntry.a = a;
          eEntry.b = b;
          eEntry.c = c;
          eEntry.d = d;
          eEntry.cx = cx;
          eEntry.cy = cy;
          eEntry.logoUrl = '/sentaient_logo_final.png';
        }
      }

      const tagTextObj = taglineTextRef.current;
      const bb = tagTextObj?.geometry?.boundingBox;
      if (tagTextObj && bb && bb.max.x > bb.min.x && bb.max.y > bb.min.y) {
        tagTextObj.updateWorldMatrix(true, false);
        const tMat = tagTextObj.matrixWorld;
        const midX = (bb.min.x + bb.max.x) * 0.5;
        const midY = (bb.min.y + bb.max.y) * 0.5;
        _coreVC.set(midX, midY, 0).applyMatrix4(tMat).project(camera);
        _coreVR.set(bb.max.x, midY, 0).applyMatrix4(tMat).project(camera);
        _coreVB.set(midX, bb.max.y, 0).applyMatrix4(tMat).project(camera);

        const cx = rect.left + (_coreVC.x + 1) * 0.5 * rect.width;
        const cy = rect.top + (1 - _coreVC.y) * 0.5 * rect.height;
        const rxPx = rect.left + (_coreVR.x + 1) * 0.5 * rect.width;
        const topPx = rect.top + (1 - _coreVB.y) * 0.5 * rect.height;
        const width = Math.abs(rxPx - cx) * 2;
        const height = Math.abs(cy - topPx) * 2;

        const tagEntry = cutouts.tagline || (cutouts.tagline = { cx: 0, cy: 0, width: 0, height: 0, visible: false });
        const validTag =
          _coreVC.z >= -1 &&
          _coreVC.z <= 1 &&
          Number.isFinite(cx) &&
          Number.isFinite(cy) &&
          width > 10 &&
          height > 4 &&
          width < rect.width * 2.2 &&
          height < rect.height * 1.2;
        tagEntry.visible = validTag;
        if (validTag) {
          tagEntry.cx = cx;
          tagEntry.cy = cy;
          tagEntry.width = width;
          tagEntry.height = height;
        }
      } else if (taglineRef.current) {
        taglineRef.current.updateWorldMatrix(true, false);
        const tMat = taglineRef.current.matrixWorld;
        _coreVC.set(0, 0, 0).applyMatrix4(tMat).project(camera);
        _coreVR.set(emblemW * 0.72, 0, 0).applyMatrix4(tMat).project(camera);
        _coreVB.set(0, emblemW * 0.052, 0).applyMatrix4(tMat).project(camera);

        const cx = rect.left + (_coreVC.x + 1) * 0.5 * rect.width;
        const cy = rect.top + (1 - _coreVC.y) * 0.5 * rect.height;
        const rxPx = rect.left + (_coreVR.x + 1) * 0.5 * rect.width;
        const topPx = rect.top + (1 - _coreVB.y) * 0.5 * rect.height;
        const width = Math.abs(rxPx - cx) * 2;
        const height = Math.abs(cy - topPx) * 2;

        const tagEntry = cutouts.tagline || (cutouts.tagline = { cx: 0, cy: 0, width: 0, height: 0, visible: false });
        const validTag =
          _coreVC.z >= -1 &&
          _coreVC.z <= 1 &&
          Number.isFinite(cx) &&
          Number.isFinite(cy) &&
          width > 10 &&
          height > 4 &&
          width < rect.width * 2.2 &&
          height < rect.height * 1.2;
        tagEntry.visible = validTag;
        if (validTag) {
          tagEntry.cx = cx;
          tagEntry.cy = cy;
          tagEntry.width = width;
          tagEntry.height = height;
        }
      }
    }
  });

  // Native aspect ratio of /sentaient_logo_final.png (840 x 156 = 5.385 : 1)
  const emblemW = 140 * itemScale * 1.3;
  const emblemH = emblemW / (840 / 156);

  // Match visual size of MayaLauncherButton lotus (w-9 h-9 / sm:w-10 sm:h-10 => 36px / 40px)
  const targetLotusPx = (size?.width || 1280) >= 640 ? 40 : 36;
  const fovDeg = camera?.fov || 55;
  const lotusDist = Math.max(200, 10 - (-500 + (corePosition?.[2] || 0) + lotusZ * itemScale));
  const visibleHAtLotus = 2 * Math.tan((fovDeg * Math.PI) / 360) * lotusDist;
  const lotusH =
    ((targetLotusPx / Math.max(320, size?.height || 900)) * visibleHAtLotus) /
    Math.max(0.25, itemScale);
  const lotusW = lotusH * (599 / 490);

  return (
    <group ref={coreGroupRef} position={corePosition} scale={itemScale}>

      {/* ------------------------------------------------------------------ */}
      {/* A. SENTAIENT LOGO (Floating gracefully ABOVE the Toroidal Field)   */}
      {/* ------------------------------------------------------------------ */}
      {showEmblem && (
      <group
        ref={emblemRef}
        position={[0, emblemBaseY, 20]}
      >
        {/* Holographic Backing Glow Aura for Central Logo */}
        {glowTex && (
          <group position={[0, 0, -2]}>
            {/* Subtle SentAIent Electric Cyan Halo */}
            <mesh scale={[emblemW * 1.25, emblemH * 1.8, 1]}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={glowTex}
                color="#00e5ff"
                transparent
                opacity={0.12}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            {/* Soft Ambient Sapphire Bloom */}
            <mesh scale={[emblemW * 1.6, emblemH * 2.4, 1]}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={glowTex}
                color="#0055ff"
                transparent
                opacity={0.075}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}

        <mesh
          ref={emblemMeshRef}
          position={[0, 0, 0]}
          scale={[emblemW, emblemH, 1]}
          onClick={onClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onEmblemHover?.();
          }}
          onPointerOut={(e) => { e.stopPropagation(); document.body.style.cursor = 'auto'; }}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={logoTex}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      </group>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* A2. MAYA LOTUS (Centered inside the heart of the Toroidal Field)   */}
      {/* ------------------------------------------------------------------ */}
      {showLotus && (
      <group
        ref={lotusRef}
        position={[0, lotusBaseY, lotusZ]}
      >
        {glowTex && (
          <>
            <mesh
              position={[0, 0, -1.5]}
              renderOrder={10}
              scale={[
                lotusW * (lotusHovered ? 2.55 : 2.15),
                lotusH * (lotusHovered ? 2.55 : 2.15),
                1,
              ]}
            >
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={glowTex}
                color="#9333EA"
                transparent
                opacity={lotusHovered ? 0.34 : 0.22}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            <mesh
              position={[0, 0, -1]}
              renderOrder={11}
              scale={[
                lotusW * (lotusHovered ? 1.85 : 1.55),
                lotusH * (lotusHovered ? 1.85 : 1.55),
                1,
              ]}
            >
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={glowTex}
                color="#C084FC"
                transparent
                opacity={lotusHovered ? 0.44 : 0.28}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </>
        )}
        <mesh
          ref={lotusMeshRef}
          position={[0, 0, 0]}
          renderOrder={12}
          scale={[lotusW, lotusH, 1]}
          onClick={(e) => {
            e.stopPropagation();
            if (typeof window !== 'undefined' && typeof window._openMayaConcierge === 'function') {
              window._openMayaConcierge();
            }
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setLotusHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setLotusHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={lotusTex}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>

        {lotusHovered && (
          <Html
            center
            position={[0, -(lotusH * 0.85 + 6), 4]}
            style={{ pointerEvents: 'none', zIndex: 99999 }}
          >
            <div style={{ position: 'relative', display: 'inline-flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none' }}>
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  transform: 'rotate(45deg)',
                  marginBottom: '-4px',
                  background: 'linear-gradient(135deg, rgba(14, 24, 52, 0.96), rgba(9, 15, 34, 0.96))',
                  borderTop: '1px solid rgba(216, 180, 254, 0.72)',
                  borderLeft: '1px solid rgba(216, 180, 254, 0.72)',
                  zIndex: 1,
                }}
              />
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '6px 12px',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, rgba(13, 23, 50, 0.92), rgba(6, 11, 26, 0.96))',
                  backdropFilter: 'blur(14px)',
                  WebkitBackdropFilter: 'blur(14px)',
                  border: '1px solid rgba(216, 180, 254, 0.65)',
                  boxShadow:
                    'inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 10px 28px rgba(0, 0, 0, 0.65), 0 0 22px rgba(216, 180, 254, 0.35)',
                  whiteSpace: 'nowrap',
                  fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '9999px',
                    backgroundColor: '#D8B4FE',
                    boxShadow: '0 0 8px rgba(216, 180, 254, 0.95)',
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                    color: '#ffffff',
                  }}
                >
                  Ask Maya
                </span>
                <span
                  style={{
                    width: '1px',
                    height: '10px',
                    backgroundColor: 'rgba(255, 255, 255, 0.18)',
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: '9.5px',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: '#D8B4FE',
                  }}
                >
                  AI Guide
                </span>
              </div>
            </div>
          </Html>
        )}
      </group>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* A3. SENTAIENT TAGLINE (Floating gracefully BELOW Toroidal Field)   */}
      {/* ------------------------------------------------------------------ */}
      {showTagline && (
      <group
        ref={taglineRef}
        position={[0, taglineBaseY, 20]}
      >
        {glowTex && (
          <mesh
            position={[0, 0, -2]}
            scale={[emblemW * 1.35, emblemH * 1.15, 1]}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={glowTex}
              color="#60A9FF"
              transparent
              opacity={0.14}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}
        <Text
          ref={taglineTextRef}
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, 0, 0]}
          fontSize={emblemW * 0.082}
          fontWeight="bold"
          letterSpacing={0.08}
          color="#60A9FF"
          outlineWidth={0.2875}
          outlineOpacity={1}
          outlineColor="#FFFFFF"
          anchorX="center"
          anchorY="middle"
          toneMapped={false}
        >
          Autonomous AI App Ecosystem
        </Text>
      </group>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* B. VOLUMETRIC DIRECTIONAL POINT LIGHTS FOR 3D CURVATURE HIGHLIGHTS */}
      {/* ------------------------------------------------------------------ */}
      <pointLight position={[70, 90, 80]} intensity={20} distance={380} color="#00ffff" />
      <pointLight position={[-70, -90, 70]} intensity={16} distance={320} color="#0088ff" />
      <pointLight position={[0, 0, 0]} intensity={25} distance={150} color="#00e5ff" />

      {/* ------------------------------------------------------------------ */}
      {/* C. 3D TOROIDAL FIELD (Side profile: vertical cyclone in the center)*/}
      {/* ------------------------------------------------------------------ */}
      <group ref={tiltedGroupRef} rotation={[(Math.PI / 2) - 0.20, 0, 0]}>

        {/* 1. Translucent Plasma Sheath (Custom Horn Torus Parametric Mesh) */}
        <mesh geometry={hornTorusSurfaceGeo}>
          <meshStandardMaterial
            color="#021438"
            emissive="#0033aa"
            emissiveIntensity={1.9}
            roughness={0.14}
            metalness={0.86}
            transparent
            opacity={0.18}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* 2. Rotating Primary Field Assembly */}
        <group ref={fieldAssemblyRef}>

          {/* Dipole Meridian Flux Arcs (Image 2 - Glowing vertical loops) */}
          <lineSegments geometry={meridianGeometry}>
            <lineBasicMaterial
              vertexColors
              transparent
              opacity={0.88}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>

          {/* Toroidal Latitude Rings (Image 1 - Concentric horizontal circles) */}
          <lineSegments geometry={latitudeGeometry}>
            <lineBasicMaterial
              color="#00d9ff"
              transparent
              opacity={0.32}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>

          {/* Central Singularity Tokamak Ring (Image 2 - Glowing Hot Waist Ring) */}
          <mesh position={[0, 0, 0]}>
            <torusGeometry args={[neckR + 3.5 * 1.04, 1.8 * 1.04, 16, 48]} />
            <meshBasicMaterial
              color="#ff2277"
              transparent
              opacity={0.95}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <torusGeometry args={[neckR + 6.0 * 1.04, 1.0 * 1.04, 14, 48]} />
            <meshBasicMaterial
              color="#00ffff"
              transparent
              opacity={0.80}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* Central Cyclone Helical Vortex Funnel (Swirling 3D Cyclone in Throat) */}
          <group ref={cycloneRef}>
            <lineSegments geometry={cycloneHelixGeometry}>
              <lineBasicMaterial
                vertexColors
                transparent
                opacity={0.88}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </lineSegments>
          </group>

          {/* Central Singularity Spindle Core Beam */}
          <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[2.5 * 1.04, 7.5 * 1.04, H0 * 1.9, 20, 1, true]} />
            <meshBasicMaterial
              color="#00e5ff"
              transparent
              opacity={0.55}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* Segmented Equatorial Accelerator Rim (High-Visibility Rotating Ring with 36 Teeth) */}
          <lineSegments geometry={acceleratorRingGeometry}>
            <lineBasicMaterial
              vertexColors
              transparent
              opacity={0.94}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>

          {/* Luminous Equatorial Waveguide Ring Backing */}
          <mesh position={[0, 0, 0]}>
            <ringGeometry args={[maxOuterR - 1.5, maxOuterR + 1.5, 64]} />
            <meshBasicMaterial
              color="#ffaa00"
              side={THREE.DoubleSide}
              transparent
              opacity={0.55}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* High-Velocity Orbital Accelerator Logos: 1 each of all 15 Ecosystem Logos */}
          <points ref={orbitalLogosRef} material={orbitalLogoMaterial}>
            <bufferGeometry key={orbitalLogos.count}>
              <bufferAttribute
                attach="attributes-position"
                count={orbitalLogos.count}
                array={orbitalLogos.initPositions}
                itemSize={3}
              />
              <bufferAttribute
                attach="attributes-aLogoIndex"
                count={orbitalLogos.count}
                array={orbitalLogos.logoIndices}
                itemSize={1}
              />
            </bufferGeometry>
          </points>
        </group>

        {/* 3. Counter-Twisting Helical Spirals (Image 3 - Diamond Interference Mesh) */}
        <group ref={spiralsGroupRef}>
          <lineSegments geometry={cwSpiralGeometry}>
            <lineBasicMaterial
              vertexColors
              transparent
              opacity={0.75}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>
        </group>
        <group ref={counterSpiralsGroupRef}>
          <lineSegments geometry={ccwSpiralGeometry}>
            <lineBasicMaterial
              vertexColors
              transparent
              opacity={0.70}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>
        </group>

        {/* 4. Circulating Plasma Flux Logos (19 each of all 15 Ecosystem Logos) */}
        <points ref={fluxLogosRef} material={fluxLogoMaterial}>
          <bufferGeometry key={fluxLogos.count}>
            <bufferAttribute
              attach="attributes-position"
              count={fluxLogos.count}
              array={fluxLogos.initPositions}
              itemSize={3}
            />
            <bufferAttribute
              attach="attributes-aLogoIndex"
              count={fluxLogos.count}
              array={fluxLogos.logoIndices}
              itemSize={1}
            />
          </bufferGeometry>
        </points>
      </group>

      {/* ------------------------------------------------------------------ */}
      {/* D. CENTRAL CORE SINGULARITY (Luminous spark in the vortex throat)  */}
      {/* ------------------------------------------------------------------ */}
      <group position={[0, 0, -2.5]} renderOrder={8}>
        {/* Core Singularity White Spark */}
        <mesh scale={0.166}>
          <sphereGeometry args={[25, 12, 12]} />
          <meshBasicMaterial color="#ffffff" depthWrite={false} />
        </mesh>
      </group>

      {/* ------------------------------------------------------------------ */}
      {/* E. MEMOIZED SYNAPSE BEAMS (Linking Core to Perimeter Apps)         */}
      {/* ------------------------------------------------------------------ */}
      {showSynapses && appPositions.length > 0 && (
      <group position={[0, 0, 0]} renderOrder={5}>
        <lineSegments geometry={synapseGeometry}>
          <lineBasicMaterial
            color="#0088ff"
            transparent
            opacity={0.25}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      </group>
      )}
    </group>
  );
}
