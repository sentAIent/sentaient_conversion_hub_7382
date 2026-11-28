'use client';

import React, { useEffect, useRef } from 'react';

interface StadiumWebGLProps {
  crosswindMph: number;
  headwindMph: number;
}

/**
 * Hardware-Accelerated WebGL 3D Ball-Flight & Wind Shear Trajectory Pipeline
 * Renders parabolic 3D pass arc deflection under crosswind shear using WebGL shaders.
 */
export default function StadiumWebGLCanvas({ crosswindMph, headwindMph }: StadiumWebGLProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl');
    if (!gl) return;

    const vsSource = `
      attribute vec3 aPos;
      void main() {
        gl_Position = vec4(aPos.x, aPos.y, aPos.z * 0.5, 1.0);
        gl_PointSize = 4.0;
      }
    `;
    const fsSource = `
      precision mediump float;
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vsSource);
    const fs = compile(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.02, 0.04, 0.09, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // Build ideal pass arc vs wind-sheared 3D trajectory vertices
    const buildArc = (drift: number, drag: number) => {
      const pts: number[] = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const x = -0.85 + t * 1.7 * (1 + drag * 0.008);
        const y = -0.55 + Math.sin(t * Math.PI) * 1.15;
        const z = drift * t * t * 0.04;
        pts.push(x, y - z, z);
      }
      return new Float32Array(pts);
    };

    const aPos = gl.getAttribLocation(prog, 'aPos');
    const uColor = gl.getUniformLocation(prog, 'uColor');
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

    // Zero-wind reference arc (emerald)
    const ideal = buildArc(0, 0);
    gl.bufferData(gl.ARRAY_BUFFER, ideal, gl.STATIC_DRAW);
    gl.uniform3f(uColor, 0.2, 0.83, 0.6);
    gl.drawArrays(gl.LINE_STRIP, 0, ideal.length / 3);

    // Wind-sheared arc (cyan/red)
    const sheared = buildArc(crosswindMph, headwindMph);
    gl.bufferData(gl.ARRAY_BUFFER, sheared, gl.STATIC_DRAW);
    gl.uniform3f(uColor, crosswindMph > 14 ? 0.96 : 0.22, 0.45, 0.35);
    gl.drawArrays(gl.LINE_STRIP, 0, sheared.length / 3);
  }, [crosswindMph, headwindMph]);

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2">
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
        <span>3D WebGL Trajectory Shader (Ideal vs. {crosswindMph} mph Crosswind Drift)</span>
        <span className="text-emerald-400">Emerald = Ideal · Coral = Wind-Sheared</span>
      </div>
      <canvas
        ref={canvasRef}
        width={640}
        height={180}
        aria-label="3D WebGL Pass Flight Wind Trajectory Visualization"
        className="w-full h-36 rounded-xl bg-slate-950"
      />
    </div>
  );
}
