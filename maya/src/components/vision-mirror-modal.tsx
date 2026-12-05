'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Camera, Eye, Smile, Activity, AlertCircle, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { analyzeVideoFramePixels, type VisionEmotionFrame } from '@/lib/vision-emotion';

interface VisionMirrorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFrameUpdate?: (frame: VisionEmotionFrame) => void;
}

export default function VisionMirrorModal({
  isOpen,
  onClose,
  onFrameUpdate,
}: VisionMirrorModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<VisionEmotionFrame | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        setStream(null);
      }
      return;
    }

    let active = true;

    async function startCamera() {
      try {
        const userStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false,
        });
        if (!active) {
          userStream.getTracks().forEach((t) => t.stop());
          return;
        }
        setStream(userStream);
        if (videoRef.current) {
          videoRef.current.srcObject = userStream;
          videoRef.current.play().catch(() => {});
        }
      } catch (err: any) {
        console.error('Camera vision error:', err);
        setCameraError(err.message || 'Could not access webcam.');
      }
    }

    startCamera();

    const interval = setInterval(() => {
      if (videoRef.current && canvasRef.current) {
        const frame = analyzeVideoFramePixels(videoRef.current, canvasRef.current);
        setTelemetry(frame);
        onFrameUpdate?.(frame);
      }
    }, 600);

    return () => {
      active = false;
      clearInterval(interval);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-teal-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-teal-500/20 bg-slate-950/50">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-teal-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-white font-mono">
              Bi-Directional Vision & Emotion Mirror
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video Viewport with HUD Overlay */}
        <div className="relative aspect-video w-full bg-black overflow-hidden flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover -scale-x-100"
          />
          <canvas ref={canvasRef} width={160} height={120} className="hidden" />

          {cameraError ? (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-rose-400 text-xs">
              {cameraError}
            </div>
          ) : (
            <>
              {/* Center Facial Tracking Box */}
              <div className="absolute inset-x-[25%] inset-y-[15%] border-2 border-dashed border-teal-400/40 rounded-2xl pointer-events-none animate-pulse flex flex-col justify-between p-2">
                <span className="text-[9px] font-mono text-teal-400/80 uppercase">
                  [Face Detection: {telemetry?.faceDetected ? 'LOCKED' : 'SEARCHING'}]
                </span>
                <span className="text-[9px] font-mono text-teal-400/80 uppercase text-right">
                  Engage: {telemetry?.attentionScore || 0}%
                </span>
              </div>
            </>
          )}
        </div>

        {/* Telemetry Footer */}
        {telemetry && (
          <div className="p-3.5 bg-slate-950/90 border-t border-teal-500/20 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">EXPRESSION:</span>
              <span className="text-teal-300 font-bold capitalize">
                {telemetry.primaryExpression}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-teal-950/20 border border-teal-500/20 text-[11px] text-teal-200">
              💡 Maya's Observation: "{telemetry.companionReactionSuggestion}"
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
