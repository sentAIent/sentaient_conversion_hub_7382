"use client";

import React, { useState, useEffect } from "react";
import { Heart, Star, Sparkles, Smile } from "lucide-react";

type EmotionBadgeProps = {
  emotion: 'neutral' | 'happy' | 'thinking' | 'surprised' | 'empathetic';
  conversationTurnCount: number;
};

export default function EmotionBadge({ emotion, conversationTurnCount = 0 }: EmotionBadgeProps) {
  const [affectionPoints, setAffectionPoints] = useState(120);

  // Dynamically calculate level & connection progress based on turns and points
  useEffect(() => {
    // Increment affection XP points per conversation turn
    if (conversationTurnCount > 0) {
      setAffectionPoints(120 + conversationTurnCount * 15);
    }
  }, [conversationTurnCount]);

  const level = Math.floor(affectionPoints / 100) + 1;
  const currentLevelXp = affectionPoints % 100;
  const nextLevelXp = 100;
  const progressPercent = Math.min(100, Math.max(5, (currentLevelXp / nextLevelXp) * 100));

  const emotionLabels = {
    neutral: { text: "Attentive", color: "text-cyan-400 border-cyan-400/30 bg-cyan-400/5" },
    happy: { text: "Joyful", color: "text-emerald-400 border-emerald-400/30 bg-emerald-400/5" },
    thinking: { text: "Reflective", color: "text-amber-400 border-amber-400/30 bg-amber-400/5" },
    surprised: { text: "Amazed", color: "text-purple-400 border-purple-400/30 bg-purple-400/5" },
    empathetic: { text: "Empathetic", color: "text-rose-400 border-rose-400/30 bg-rose-400/5" },
  }[emotion] || { text: "Attentive", color: "text-cyan-400 border-cyan-400/30 bg-cyan-400/5" };

  return (
    <div className="absolute top-4 right-4 bg-slate-950/80 backdrop-blur-md rounded-xl p-3 border border-cyan-400/20 shadow-xl shadow-cyan-500/5 w-44 font-mono text-[10px] space-y-2 select-none z-10">
      {/* Level and Mood headers */}
      <div className="flex items-center justify-between text-[11px] font-bold text-white">
        <span className="flex items-center gap-1 text-cyan-300">
          <Star className="w-3.5 h-3.5 fill-cyan-400/20 text-cyan-400" />
          LVL {level}
        </span>
        <span className={`px-2 py-0.5 rounded border ${emotionLabels.color} text-[9px] uppercase tracking-wider font-semibold`}>
          {emotionLabels.text}
        </span>
      </div>

      {/* Progress Bar (Affection Level) */}
      <div className="space-y-1">
        <div className="flex justify-between text-slate-400 text-[9px]">
          <span>Connection Points</span>
          <span className="font-bold text-white">{currentLevelXp}/{nextLevelXp} XP</span>
        </div>
        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-cyan-400/10">
          <div 
            className="h-full bg-gradient-to-r from-cyan-400 to-teal-500 transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Connection Milestones Status indicator */}
      <div className="flex items-center gap-1 text-rose-300 font-semibold mt-1">
        <Heart className="w-3 h-3 text-rose-400 fill-rose-500/20 animate-pulse" />
        <span>Affection Matrix: Active</span>
      </div>
    </div>
  );
}
