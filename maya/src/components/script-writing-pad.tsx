'use client';

import React, { useRef, useState } from 'react';
import { Eraser, Check } from 'lucide-react';
import { STROKE_ORDER_GUIDES } from '@/lib/ocr-and-strokes';

interface ScriptWritingPadProps {
  targetGlyph: string;
  transliteration: string;
}

export default function ScriptWritingPad({
  targetGlyph,
  transliteration,
}: ScriptWritingPadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [showStrokeGuide, setShowStrokeGuide] = useState(false);
  const [activeGuideIdx, setActiveGuideIdx] = useState(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const { x, y } = getPos(e);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (drawingRef.current) {
      drawingRef.current = false;
      setStrokeCount((c) => c + 1);
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setStrokeCount(0);
    setCompleted(false);
  };

  return (
    <div className="p-3 rounded-xl bg-slate-950/80 border border-cyan-500/30 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-cyan-300 font-semibold">
          Writing Practice: <span className="text-white text-sm font-bold">{targetGlyph}</span> ({transliteration})
        </span>
        <span className="text-[11px] font-mono text-slate-400">Strokes: {strokeCount}</span>
      </div>
      <div className="relative rounded-lg border border-slate-800 bg-slate-900/90 overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center text-5xl font-bold text-slate-700/35 pointer-events-none select-none">
          {targetGlyph.split(' ')[0]}
        </div>
        <canvas
          ref={canvasRef}
          width={320}
          height={120}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full h-28 touch-none cursor-crosshair relative z-10"
        />
      </div>
      <div className="flex items-center justify-between">
        <button
          onClick={handleClear}
          className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 text-[11px] flex items-center gap-1 cursor-pointer"
        >
          <Eraser className="w-3 h-3" /> Clear
        </button>
        <button
          type="button"
          onClick={() => setShowStrokeGuide((v) => !v)}
          className="px-2.5 py-1 rounded bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[11px] cursor-pointer"
        >
          {showStrokeGuide ? 'Hide Stroke Guide' : 'Stroke Order Guide'}
        </button>
        <button
          onClick={() => setCompleted(strokeCount > 0)}
          disabled={strokeCount === 0}
          className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
        >
          <Check className="w-3 h-3" /> {completed ? 'Stroke Logged ✓' : 'Complete Trace'}
        </button>
      </div>
      {showStrokeGuide && (
        <div className="pt-2 border-t border-slate-800 space-y-2 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1">
              {STROKE_ORDER_GUIDES.map((g, idx) => (
                <button
                  key={g.char}
                  type="button"
                  onClick={() => { setActiveGuideIdx(idx); setActiveStepIdx(0); }}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    activeGuideIdx === idx ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {g.char} ({g.lang.toUpperCase()})
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setActiveStepIdx((s) => (s + 1) % STROKE_ORDER_GUIDES[activeGuideIdx].strokes.length)
              }
              className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 cursor-pointer"
            >
              Next Stroke →
            </button>
          </div>
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 100 100" className="w-16 h-16 bg-slate-900 rounded border border-slate-800 shrink-0">
              {STROKE_ORDER_GUIDES[activeGuideIdx].strokes.map((st, idx) => (
                <path
                  key={idx}
                  d={st.path}
                  fill="none"
                  stroke={idx === activeStepIdx ? '#22d3ee' : idx < activeStepIdx ? '#64748b' : '#1e293b'}
                  strokeWidth={idx === activeStepIdx ? 6 : 4}
                  strokeLinecap="round"
                />
              ))}
            </svg>
            <div className="text-slate-300 space-y-0.5">
              <div className="font-bold text-white">
                {STROKE_ORDER_GUIDES[activeGuideIdx].char} — {STROKE_ORDER_GUIDES[activeGuideIdx].reading} ({STROKE_ORDER_GUIDES[activeGuideIdx].meaning})
              </div>
              <div className="text-cyan-300">
                {STROKE_ORDER_GUIDES[activeGuideIdx].strokes[activeStepIdx].stepLabel}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
