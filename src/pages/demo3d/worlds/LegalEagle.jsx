import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { Float, Text, Instances, Instance } from '@react-three/drei';
import * as THREE from 'three';
import HologramGuide from '../components/HologramGuide';
import {
  EVAL_CLAUSES_META,
  CREATE_CLAUSES_META,
  computeEvaluationPhaseState,
  computeCreationPhaseState,
} from './legalEagleHelpers';

function makeCanvasTexture(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return { tex, canvas };
}

function disposeCanvasTex(bundle) {
  if (!bundle) return;
  bundle.tex?.dispose();
  if (bundle.canvas) {
    bundle.canvas.width = 0;
    bundle.canvas.height = 0;
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createSealTexture(label, sublabel, primaryHex, glowHex) {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 118);
    grad.addColorStop(0, `${glowHex}55`);
    grad.addColorStop(0.65, `${primaryHex}33`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = primaryHex;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 94, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = glowHex;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, 80, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#020617cc';
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = glowHex;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy - 10);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(sublabel, cx, cy + 20);
  });
}

// --- Background Archive Stream (Subtle Depth Layer) ---
const HighSpeedDocumentStream = () => {
  const documentCount = 24;
  const docRefs = useRef([]);

  const docBundle = useMemo(
    () =>
      makeCanvasTexture(256, 384, (ctx, w, h) => {
        ctx.fillStyle = '#020b1a';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#0c4a6e';
        ctx.lineWidth = 2;
        for (let i = 0; i < h; i += 24) {
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(w, i);
          ctx.stroke();
        }
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(20, 20, w - 40, 28);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('ARCHIVE // AUDIT', 32, 39);
        ctx.fillStyle = '#0ea5e955';
        for (let i = 0; i < 12; i += 1) {
          ctx.fillRect(20, 68 + i * 20, (w - 60) * (0.45 + ((i * 37) % 50) / 100), 8);
        }
      }),
    []
  );

  useEffect(() => () => disposeCanvasTex(docBundle), [docBundle]);

  const documentData = useMemo(
    () =>
      Array.from({ length: documentCount }).map((_, i) => ({
        x: 2400 - (i / documentCount) * 4800,
        y: (Math.random() - 0.5) * 260 + 20,
        z: -850 + Math.random() * 230,
        speed: 1200 + Math.random() * 400,
      })),
    [documentCount]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < documentData.length; i += 1) {
      const doc = documentData[i];
      const ref = docRefs.current[i];
      if (!ref) continue;

      doc.x -= doc.speed * dt;
      if (doc.x < -2400) {
        doc.x = 2400 + Math.random() * 300;
        doc.y = (Math.random() - 0.5) * 260 + 20;
      }
      ref.position.set(doc.x, doc.y, doc.z);
      ref.rotation.set(0, doc.x < 0 ? 0.25 : -0.25, 0);
      ref.color.set(doc.x < 0 ? '#10b981' : '#38bdf8');
    }
  });

  return (
    <Instances limit={documentCount} range={documentCount}>
      <planeGeometry args={[72, 110]} />
      <meshBasicMaterial
        map={docBundle.tex}
        side={THREE.DoubleSide}
        transparent
        opacity={0.36}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
      {documentData.map((data, i) => (
        <Instance key={i} ref={(el) => (docRefs.current[i] = el)} position={[data.x, data.y, data.z]} />
      ))}
    </Instances>
  );
};

// --- Corner Bracket Frame Helper ---
const FrameBrackets = ({ width, height, color, opacityRef }) => {
  const hw = width / 2;
  const hh = height / 2;
  const len = 24;
  const thick = 3;
  const corners = [
    [-hw, hh, 1, -1],
    [hw, hh, -1, -1],
    [-hw, -hh, 1, 1],
    [hw, -hh, -1, 1],
  ];

  return (
    <group position={[0, 0, 2.5]}>
      {corners.map(([cx, cy, sx, sy], idx) => (
        <group key={idx} position={[cx, cy, 0]}>
          <mesh position={[(sx * len) / 2, 0, 0]}>
            <planeGeometry args={[len, thick]} />
            <meshBasicMaterial ref={idx === 0 ? opacityRef : undefined} color={color} transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <mesh position={[0, (sy * len) / 2, 0]}>
            <planeGeometry args={[thick, len]} />
            <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// --- Left Workstation: Contract Evaluation Animation ---
const ContractEvaluationStage = ({ position, rotation, scale }) => {
  const groupRef = useRef();
  const docMatRef = useRef();
  const scanBarRef = useRef();
  const scanGlowRef = useRef();
  const clauseBarRefs = useRef([]);
  const clauseMatRefs = useRef([]);
  const warningReticleRef = useRef();
  const warningMatRef = useRef();
  const gaugeTickRefs = useRef([]);
  const sealRef = useRef();
  const sealMatRef = useRef();
  const sealRingRef = useRef();
  const sealRingMatRef = useRef();
  const cycleRef = useRef(0);

  const evalBundle = useMemo(
    () =>
      makeCanvasTexture(512, 640, (ctx, w, h) => {
        ctx.fillStyle = '#041022ee';
        drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 22);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Subtle blueprint grid
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.lineWidth = 1;
        for (let y = 40; y < h - 20; y += 32) {
          ctx.beginPath();
          ctx.moveTo(20, y);
          ctx.lineTo(w - 20, y);
          ctx.stroke();
        }

        // Header banner
        ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
        drawRoundedRect(ctx, 28, 28, w - 56, 78, 10);
        ctx.fill();
        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 21px sans-serif';
        ctx.fillText('MASTER SERVICES AGREEMENT', 46, 62);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 14px monospace';
        ctx.fillText('AI COMPLIANCE AUDIT  •  v4.2', 46, 88);

        // 5 clause rows matching EVAL_CLAUSES_META rowY
        const rows = [
          { y: 158, label: '§1  SCOPE OF SERVICES' },
          { y: 246, label: '§2  INDEMNIFICATION' },
          { y: 334, label: '§3  IP OWNERSHIP' },
          { y: 422, label: '§4  LIABILITY CAP' },
          { y: 510, label: '§5  TERMINATION' },
        ];
        rows.forEach((row) => {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          drawRoundedRect(ctx, 32, row.y, w - 64, 66, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 16px monospace';
          ctx.fillText(row.label, 48, row.y + 26);

          ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.fillRect(48, row.y + 39, w - 130, 6);
          ctx.fillRect(48, row.y + 50, w - 185, 5);
        });
      }),
    []
  );

  const sealBundle = useMemo(
    () => createSealTexture('AUDIT', 'PASSED 100%', '#10b981', '#6ee7b7'),
    []
  );

  const gaugeColors = useMemo(
    () => ({
      active: new THREE.Color('#38bdf8'),
      complete: new THREE.Color('#10b981'),
      dim: new THREE.Color('#1e293b'),
    }),
    []
  );

  useEffect(() => () => {
    disposeCanvasTex(evalBundle);
    disposeCanvasTex(sealBundle);
  }, [evalBundle, sealBundle]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    cycleRef.current = (cycleRef.current + dt / 8.8) % 1;
    const s = computeEvaluationPhaseState(cycleRef.current);

    if (groupRef.current) {
      groupRef.current.position.y = s.docOffsetY + Math.sin(state.clock.elapsedTime * 1.4) * 3.5;
    }
    if (docMatRef.current) {
      docMatRef.current.opacity = s.docOpacity;
    }

    // Cyan Laser Scan Beam sweeping vertically down the document
    const scanY = 92 - s.scanProgress * 202;
    const showScan = s.stage === 'scanning';
    if (scanBarRef.current) {
      scanBarRef.current.visible = showScan;
      scanBarRef.current.position.y = scanY;
    }
    if (scanGlowRef.current) {
      scanGlowRef.current.visible = showScan;
      scanGlowRef.current.position.y = scanY + 18;
    }

    // 5 Clause Highlight Bars
    for (let i = 0; i < s.clauseStates.length; i += 1) {
      const cState = s.clauseStates[i];
      const bar = clauseBarRefs.current[i];
      const mat = clauseMatRefs.current[i];
      if (!bar || !mat) continue;
      mat.color.set(cState.color);
      mat.opacity = cState.opacity * s.docOpacity;
      bar.scale.x = 1 + cState.pulse * 0.025;
    }

    // Orbiting warning diamond reticle over §2 INDEMNIFICATION during 'flagging'
    if (warningReticleRef.current && warningMatRef.current) {
      const showWarn = s.stage === 'flagging';
      warningReticleRef.current.visible = showWarn;
      if (showWarn) {
        warningReticleRef.current.rotation.z = state.clock.elapsedTime * 3.2;
        const pScale = 1 + Math.sin(state.clock.elapsedTime * 10) * 0.14;
        warningReticleRef.current.scale.setScalar(pScale);
        warningMatRef.current.opacity = 0.85 * s.docOpacity;
      }
    }

    // 16-segment Radial Audit Gauge ticks
    const litCount = Math.round(s.gaugeProgress * 16);
    const allDone = s.gaugeProgress >= 0.99;
    for (let i = 0; i < 16; i += 1) {
      const tickMat = gaugeTickRefs.current[i];
      if (!tickMat) continue;
      if (i < litCount) {
        tickMat.color.copy(allDone ? gaugeColors.complete : gaugeColors.active);
        tickMat.opacity = 0.95 * s.docOpacity;
      } else {
        tickMat.color.copy(gaugeColors.dim);
        tickMat.opacity = 0.35 * s.docOpacity;
      }
    }

    // Glowing Emerald AUDIT PASSED Seal + Pulse Ring
    if (sealRef.current && sealMatRef.current) {
      sealRef.current.visible = s.sealOpacity > 0.01;
      sealRef.current.scale.setScalar(s.sealScale);
      sealMatRef.current.opacity = s.sealOpacity;
    }
    if (sealRingRef.current && sealRingMatRef.current) {
      sealRingRef.current.visible = s.sealRingOpacity > 0.01;
      sealRingRef.current.scale.setScalar(s.sealRingScale);
      sealRingMatRef.current.opacity = s.sealRingOpacity;
    }
  });

  const gaugeTicks = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const angle = Math.PI / 2 - (i / 16) * Math.PI * 2;
        return {
          x: Math.cos(angle) * 20,
          y: Math.sin(angle) * 20,
          rotZ: angle,
        };
      }),
    []
  );

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <Text
        font="/fonts/Roboto.woff"
        fallbackFonts={[]}
        position={[0, 146, 8]}
        fontSize={16}
        color="#38bdf8"
        anchorX="center"
        anchorY="middle"
        outlineWidth={1.1}
        outlineColor="#020617"
        letterSpacing={0.1}
      >
        CONTRACT EVALUATION
      </Text>

      <group ref={groupRef}>
        {/* Main Holographic Contract Panel */}
        <mesh>
          <planeGeometry args={[195, 245]} />
          <meshBasicMaterial ref={docMatRef} map={evalBundle.tex} transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>

        <FrameBrackets width={205} height={255} color="#38bdf8" />

        {/* 5 Clause Status Highlight Bars */}
        {EVAL_CLAUSES_META.map((clause, i) => (
          <mesh
            key={clause.id}
            ref={(el) => (clauseBarRefs.current[i] = el)}
            position={[0, clause.rowY, 3]}
          >
            <planeGeometry args={[168, 22]} />
            <meshBasicMaterial
              ref={(el) => (clauseMatRefs.current[i] = el)}
              color="#38bdf8"
              transparent
              opacity={0.2}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}

        {/* Orbiting Warning Diamond Reticle on §2 Indemnification */}
        <mesh ref={warningReticleRef} position={[74, EVAL_CLAUSES_META[1].rowY, 7]} visible={false}>
          <ringGeometry args={[8, 12, 4]} />
          <meshBasicMaterial
            ref={warningMatRef}
            color="#fb7185"
            transparent
            opacity={0.9}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Cyan Laser Scan Beam + Glow Trail */}
        <mesh ref={scanBarRef} position={[0, 92, 6]}>
          <planeGeometry args={[194, 4.5]} />
          <meshBasicMaterial color="#a5f3fc" transparent opacity={0.98} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh ref={scanGlowRef} position={[0, 110, 5]}>
          <planeGeometry args={[192, 34]} />
          <meshBasicMaterial color="#0ea5e9" transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>

        {/* 16-Segment Floating Audit Gauge Ring */}
        <group position={[116, 86, 12]}>
          {gaugeTicks.map((tick, i) => (
            <mesh key={i} position={[tick.x, tick.y, 0]} rotation={[0, 0, tick.rotZ]}>
              <planeGeometry args={[5.5, 2.8]} />
              <meshBasicMaterial
                ref={(el) => (gaugeTickRefs.current[i] = el)}
                color="#1e293b"
                transparent
                opacity={0.4}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>

        {/* AUDIT PASSED Holographic Seal & Shockwave Ring */}
        <mesh ref={sealRingRef} position={[0, -10, 12]} visible={false}>
          <ringGeometry args={[36, 44, 32]} />
          <meshBasicMaterial
            ref={sealRingMatRef}
            color="#34d399"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh ref={sealRef} position={[0, -10, 13]} visible={false}>
          <planeGeometry args={[92, 92]} />
          <meshBasicMaterial ref={sealMatRef} map={sealBundle.tex} transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

// --- Right Workstation: Contract Creation Animation ---
const ContractCreationStage = ({ position, rotation, scale }) => {
  const groupRef = useRef();
  const docMatRef = useRef();
  const coreRef = useRef();
  const coreRingRef = useRef();
  const clauseRefs = useRef([]);
  const clauseMatRefs = useRef([]);
  const stylusDotRef = useRef();
  const stylusBeamRef = useRef();
  const sigLineRef = useRef();
  const sealRef = useRef();
  const sealMatRef = useRef();
  const sealRingRef = useRef();
  const sealRingMatRef = useRef();
  const cycleRef = useRef(0.22); // Complementary phase offset vs Evaluation

  const draftBundle = useMemo(
    () =>
      makeCanvasTexture(512, 640, (ctx, w, h) => {
        ctx.fillStyle = '#0f0722ee';
        drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 22);
        ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Drafting grid
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.14)';
        ctx.lineWidth = 1;
        for (let x = 32; x < w - 20; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 20);
          ctx.lineTo(x, h - 20);
          ctx.stroke();
        }
        for (let y = 32; y < h - 20; y += 32) {
          ctx.beginPath();
          ctx.moveTo(20, y);
          ctx.lineTo(w - 20, y);
          ctx.stroke();
        }

        // Header banner
        ctx.fillStyle = 'rgba(168, 85, 247, 0.26)';
        drawRoundedRect(ctx, 28, 28, w - 56, 72, 10);
        ctx.fill();
        ctx.fillStyle = '#f5d0fe';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText('AUTONOMOUS CONTRACT DRAFT', 44, 60);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('AI CLAUSE SYNTHESIS  •  LIVE', 44, 84);

        // Slot guides
        const slotYs = [148, 232, 316, 400, 484];
        slotYs.forEach((sy) => {
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, 34, sy, w - 68, 56, 8);
          ctx.stroke();
        });
        ctx.setLineDash([]);

        // Signature baseline
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(86, 594);
        ctx.lineTo(w - 86, 594);
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DIGITAL SIGNATURE BLOCK', w / 2, 614);
      }),
    []
  );

  const sealBundle = useMemo(
    () => createSealTexture('EXECUTED', 'VERIFIED', '#f59e0b', '#fde68a'),
    []
  );

  const sigResources = useMemo(() => {
    const pts = [];
    const segments = 64;
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const x = -56 + t * 112;
      const y =
        -100 +
        Math.sin(t * Math.PI * 5.2) * (10 - t * 4) +
        Math.cos(t * Math.PI * 11.5) * 3.5;
      pts.push(new THREE.Vector3(x, y, 7));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    geo.setDrawRange(0, 0);
    const mat = new THREE.LineBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.98,
    });
    const line = new THREE.Line(geo, mat);
    return { geo, mat, line, totalPts: pts.length };
  }, []);

  const clauseColors = useMemo(
    () => ['#a855f7', '#8b5cf6', '#c084fc', '#f59e0b', '#38bdf8'].map((hex) => new THREE.Color(hex)),
    []
  );

  useEffect(() => () => {
    disposeCanvasTex(draftBundle);
    disposeCanvasTex(sealBundle);
    sigResources.geo.dispose();
    sigResources.mat.dispose();
  }, [draftBundle, sealBundle, sigResources]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    cycleRef.current = (cycleRef.current + dt / 8.8) % 1;
    const s = computeCreationPhaseState(cycleRef.current);

    if (groupRef.current) {
      groupRef.current.position.y = s.docOffsetY + Math.sin(elapsed * 1.35 + 1.2) * 3.5;
    }
    if (docMatRef.current) {
      docMatRef.current.opacity = s.docOpacity;
    }

    // Rotate AI Synthesis Core
    if (coreRef.current) {
      coreRef.current.rotation.y = elapsed * 1.6;
      coreRef.current.rotation.x = Math.sin(elapsed * 1.1) * 0.4;
      const corePulse = 1 + Math.sin(elapsed * 5) * 0.08;
      coreRef.current.scale.setScalar(corePulse);
    }
    if (coreRingRef.current) {
      coreRingRef.current.rotation.z = -elapsed * 1.2;
    }

    // 5 Modular Clause Blocks flying from Synthesis Core into target rows
    for (let i = 0; i < s.clauses.length; i += 1) {
      const c = s.clauses[i];
      const mesh = clauseRefs.current[i];
      const mat = clauseMatRefs.current[i];
      if (!mesh || !mat) continue;

      if (c.flyProgress <= 0.005) {
        mesh.visible = false;
        continue;
      }

      mesh.visible = true;
      const startX = 122;
      const startY = 12;
      const curX = startX + (0 - startX) * c.flyProgress;
      const arcY = Math.sin(c.flyProgress * Math.PI) * 18;
      const curY = startY + (c.rowY - startY) * c.flyProgress + arcY;
      const widthScale = Math.max(0.08, 0.25 + c.revealProgress * 0.75);

      mesh.position.set(curX - (1 - widthScale) * 76 * c.flyProgress, curY, 4 + (1 - c.flyProgress) * 28);
      mesh.rotation.z = (1 - c.flyProgress) * 0.35;
      mesh.scale.set(widthScale, 0.7 + c.flyProgress * 0.3, 1);

      mat.color.copy(clauseColors[i]);
      mat.opacity = (c.active ? 0.88 : 0.62) * s.docOpacity;
    }

    // AI Drafting Stylus Laser Cursor & Beam
    if (stylusDotRef.current && stylusBeamRef.current) {
      stylusDotRef.current.visible = s.stylusVisible;
      stylusBeamRef.current.visible = s.stylusVisible;
      if (s.stylusVisible) {
        stylusDotRef.current.position.set(s.stylusX, s.stylusY, 8.5);
        stylusBeamRef.current.position.set(s.stylusX, s.stylusY + 18, 7.5);
      }
    }

    // Monotonic Vector Signature Draw
    const drawCount = Math.floor(s.signatureProgress * sigResources.totalPts);
    sigResources.geo.setDrawRange(0, drawCount);
    sigResources.mat.opacity = s.signatureProgress > 0.01 ? 0.98 * s.docOpacity : 0;

    // Golden EXECUTED Seal & Shockwave Ring
    if (sealRef.current && sealMatRef.current) {
      sealRef.current.visible = s.sealOpacity > 0.01;
      sealRef.current.scale.setScalar(s.sealScale);
      sealMatRef.current.opacity = s.sealOpacity;
    }
    if (sealRingRef.current && sealRingMatRef.current) {
      sealRingRef.current.visible = s.sealRingOpacity > 0.01;
      sealRingRef.current.scale.setScalar(s.sealRingScale);
      sealRingMatRef.current.opacity = s.sealRingOpacity;
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <Text
        font="/fonts/Roboto.woff"
        fallbackFonts={[]}
        position={[0, 146, 8]}
        fontSize={16}
        color="#c084fc"
        anchorX="center"
        anchorY="middle"
        outlineWidth={1.1}
        outlineColor="#020617"
        letterSpacing={0.1}
      >
        CONTRACT CREATION
      </Text>

      <group ref={groupRef}>
        {/* Holographic Drafting Sheet */}
        <mesh>
          <planeGeometry args={[195, 245]} />
          <meshBasicMaterial ref={docMatRef} map={draftBundle.tex} transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>

        <FrameBrackets width={205} height={255} color="#fbbf24" />

        {/* Small Rotating AI Synthesis Core beside the panel */}
        <group position={[122, 12, 16]}>
          <mesh ref={coreRef}>
            <octahedronGeometry args={[12, 0]} />
            <meshBasicMaterial color="#c084fc" wireframe transparent opacity={0.92} />
          </mesh>
          <mesh ref={coreRingRef}>
            <ringGeometry args={[16, 19, 24]} />
            <meshBasicMaterial
              color="#fbbf24"
              transparent
              opacity={0.75}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        {/* 5 Modular Animated Clause Blocks */}
        {CREATE_CLAUSES_META.map((clause, i) => (
          <mesh key={clause.id} ref={(el) => (clauseRefs.current[i] = el)} visible={false}>
            <planeGeometry args={[152, 18]} />
            <meshBasicMaterial
              ref={(el) => (clauseMatRefs.current[i] = el)}
              color="#a855f7"
              transparent
              opacity={0.72}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}

        {/* Golden/Violet AI Drafting Stylus */}
        <mesh ref={stylusDotRef} visible={false}>
          <circleGeometry args={[4.5, 16]} />
          <meshBasicMaterial color="#fde047" transparent opacity={0.98} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh ref={stylusBeamRef} visible={false}>
          <planeGeometry args={[2.2, 36]} />
          <meshBasicMaterial color="#e879f9" transparent opacity={0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>

        {/* Animated Vector Signature Line */}
        <primitive object={sigResources.line} ref={sigLineRef} />

        {/* Golden EXECUTED Seal & Shockwave Ring */}
        <mesh ref={sealRingRef} position={[0, -14, 12]} visible={false}>
          <ringGeometry args={[36, 44, 32]} />
          <meshBasicMaterial
            ref={sealRingMatRef}
            color="#fbbf24"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh ref={sealRef} position={[0, -14, 13]} visible={false}>
          <planeGeometry args={[92, 92]} />
          <meshBasicMaterial ref={sealMatRef} map={sealBundle.tex} transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

// --- Neural Conduit Curves linking AI Judge to Dual Workstations ---
const NeuralJudgeConduits = ({ xOffset }) => {
  const packetRefs = useRef([]);

  const conduits = useMemo(() => {
    const leftCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-40, 115, -520),
      new THREE.Vector3(-xOffset * 0.9, 65, -310),
      new THREE.Vector3(-xOffset, -15, -140)
    );
    const rightCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(40, 115, -520),
      new THREE.Vector3(xOffset * 0.9, 65, -310),
      new THREE.Vector3(xOffset, -15, -140)
    );

    const leftGeo = new THREE.BufferGeometry().setFromPoints(leftCurve.getPoints(36));
    const rightGeo = new THREE.BufferGeometry().setFromPoints(rightCurve.getPoints(36));
    const leftMat = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.35 });
    const rightMat = new THREE.LineBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.35 });

    return {
      leftCurve,
      rightCurve,
      leftGeo,
      rightGeo,
      leftMat,
      rightMat,
      leftLine: new THREE.Line(leftGeo, leftMat),
      rightLine: new THREE.Line(rightGeo, rightMat),
      scratch: new THREE.Vector3(),
    };
  }, [xOffset]);

  useEffect(() => () => {
    conduits.leftGeo.dispose();
    conduits.rightGeo.dispose();
    conduits.leftMat.dispose();
    conduits.rightMat.dispose();
  }, [conduits]);

  useFrame((state) => {
    const t = state.clock.elapsedTime * 0.55;
    for (let i = 0; i < 6; i += 1) {
      const mesh = packetRefs.current[i];
      if (!mesh) continue;
      const isLeft = i < 3;
      const curve = isLeft ? conduits.leftCurve : conduits.rightCurve;
      const u = (t + (i % 3) / 3) % 1;
      curve.getPoint(u, conduits.scratch);
      mesh.position.copy(conduits.scratch);
    }
  });

  return (
    <group>
      <primitive object={conduits.leftLine} />
      <primitive object={conduits.rightLine} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} ref={(el) => (packetRefs.current[i] = el)}>
          <sphereGeometry args={[5.5, 8, 8]} />
          <meshBasicMaterial
            color={i < 3 ? '#67e8f9' : '#fde047'}
            transparent
            opacity={0.92}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};

const CourtroomBackground = () => {
  const bgTex = useLoader(THREE.TextureLoader, '/legal_eagle_courtroom_bg.jpg');
  bgTex.colorSpace = THREE.SRGBColorSpace;

  return (
    <group position={[0, 40, -1250]}>
      {/* High-Resolution Futuristic Courtroom Panoramic Stage */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[4400, 2450]} />
        <meshBasicMaterial map={bgTex} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

const BrutalistOverlord = ({ logoTex }) => (
  <group position={[0, 195, -650]}>
    {/* AI Autonomous Judge Hologram (Floating Above Courtroom Bench) */}
    <Float speed={2} rotationIntensity={0.12} floatIntensity={0.35}>
      <mesh position={[0, 225, 0]}>
        <planeGeometry args={[260, 260]} />
        <meshBasicMaterial map={logoTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <Text font="/fonts/Roboto.woff" fallbackFonts={[]} position={[0, 8, 0]} fontSize={56} color="#a855f7" anchorX="center" anchorY="middle" outlineWidth={2.2} outlineColor="#1e1b4b">
        LEGAL EAGLE
      </Text>
      <Text font="/fonts/Roboto.woff" fallbackFonts={[]} position={[0, -115, 0]} fontSize={52} lineHeight={1.2} textAlign="center" color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={2.8} outlineColor="#020617" letterSpacing={0.08}>
        {'AUTONOMOUS CONTRACT\nAUDIT & LEGAL DEFENSE'}
      </Text>
    </Float>
  </group>
);

const LegalEagle = ({ position, rotation, visible }) => {
  const logoTex = useLoader(THREE.TextureLoader, '/legal_eagle_logo.png');
  logoTex.colorSpace = THREE.SRGBColorSpace;
  const { size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const isNarrow = aspect < 1.15;
  const xOffset = isNarrow ? 132 : 225;
  const stageScale = isNarrow ? 0.72 : 1.0;

  if (!visible) return null;

  return (
    <group visible={visible} position={position} rotation={rotation}>
      <ambientLight intensity={0.4} color="#0d1527" />
      <directionalLight position={[0, 1000, 800]} intensity={2.0} color="#00ffff" />
      <pointLight position={[0, 200, -500]} intensity={16} color="#f59e0b" distance={1920} />
      <pointLight position={[0, 400, -800]} intensity={18} color="#00ffff" distance={2160} />

      <CourtroomBackground />
      <BrutalistOverlord logoTex={logoTex} />
      <HighSpeedDocumentStream />

      {/* Dual Holographic Legal AI Workstations */}
      <NeuralJudgeConduits xOffset={xOffset} />
      <ContractEvaluationStage position={[-xOffset, -145, -140]} rotation={[0, 0.2, 0]} scale={stageScale} />
      <ContractCreationStage position={[xOffset, -145, -140]} rotation={[0, -0.2, 0]} scale={stageScale} />

      {/* Hologram Guide */}
      <HologramGuide appId="legaleagle" position={[200, 100, -200]} />
    </group>
  );
};

export default LegalEagle;
