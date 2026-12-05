"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Excalidraw doesn't support SSR, so we must load it dynamically
const Excalidraw = dynamic(
  () => import("@excalidraw/excalidraw").then((mod) => mod.Excalidraw),
  { ssr: false }
);

interface WhiteboardPanelProps {
  onClose: () => void;
}

export default function WhiteboardPanel({ onClose }: WhiteboardPanelProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="absolute inset-0 z-[60] bg-slate-900/95 backdrop-blur-md flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/20">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="text-purple-400">🎨</span> Collaborative Whiteboard
          </h2>
          <p className="text-sm text-gray-400">Draw ideas with your AI Companion</p>
        </div>
        <button 
          onClick={onClose}
          className="p-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-full transition-colors"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 w-full h-full relative">
        {mounted ? (
          <Excalidraw theme="dark" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            Loading Whiteboard...
          </div>
        )}
      </div>
    </div>
  );
}
