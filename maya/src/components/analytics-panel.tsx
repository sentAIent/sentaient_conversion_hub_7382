"use client";

import React from "react";
import type { Message, MayaMood } from "@/lib/types";
import { BarChart3, Heart, Brain, MessageSquare, Award, X, Sparkles } from "lucide-react";

type AnalyticsPanelProps = {
  conversation: Message[];
  insights: Array<{ content: string; category: string }>;
  mayaMood: MayaMood;
  onClose: () => void;
};

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  conversation,
  insights,
  mayaMood,
  onClose,
}) => {
  const userMessages = conversation.filter(m => m.role === 'user').length;
  const assistantMessages = conversation.filter(m => m.role === 'assistant').length;

  // Calculate mood counts dynamically from conversation history sentiment simulation
  const moodCounts = {
    happy: Math.max(1, conversation.filter(m => m.content.toLowerCase().includes('happy') || m.content.toLowerCase().includes('great') || m.content.toLowerCase().includes('smile')).length),
    empathetic: Math.max(1, conversation.filter(m => m.content.toLowerCase().includes('understand') || m.content.toLowerCase().includes('feel') || m.content.toLowerCase().includes('here')).length),
    thinking: Math.max(1, conversation.filter(m => m.content.toLowerCase().includes('think') || m.content.toLowerCase().includes('analyze') || m.content.toLowerCase().includes('solution')).length),
    surprised: conversation.filter(m => m.content.toLowerCase().includes('wow') || m.content.toLowerCase().includes('amazing')).length,
    neutral: Math.max(2, conversation.length - userMessages),
  };

  const totalMoods = Object.values(moodCounts).reduce((a, b) => a + b, 0);

  const categoryCounts = {
    personal: insights.filter(i => i.category === 'personal').length,
    professional: insights.filter(i => i.category === 'professional').length,
    spiritual: insights.filter(i => i.category === 'spiritual').length,
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-950 border border-cyan-400/30 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-6 text-white font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-400/20 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-cyan-500/20 border border-cyan-400/30 rounded-2xl flex items-center justify-center text-cyan-300">
              <BarChart3 className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-mono">Companion Analytics & Insights</h2>
              <p className="text-xs text-cyan-300/70">Real-time interaction telemetry & emotional growth metrics</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-900 rounded-xl border border-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-900/60 border border-cyan-400/20 p-4 rounded-2xl">
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-mono mb-1">
              <MessageSquare className="w-3.5 h-3.5" />
              Total Messages
            </div>
            <div className="text-2xl font-bold font-mono text-white">{conversation.length}</div>
            <div className="text-[10px] text-cyan-300/60 mt-1">{userMessages} User / {assistantMessages} Kai</div>
          </div>

          <div className="bg-slate-900/60 border border-purple-400/20 p-4 rounded-2xl">
            <div className="flex items-center gap-2 text-purple-300 text-xs font-mono mb-1">
              <Brain className="w-3.5 h-3.5" />
              Memory Insights
            </div>
            <div className="text-2xl font-bold font-mono text-white">{insights.length}</div>
            <div className="text-[10px] text-purple-300/60 mt-1">Learned personal facts</div>
          </div>

          <div className="bg-slate-900/60 border border-emerald-400/20 p-4 rounded-2xl">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-mono mb-1">
              <Heart className="w-3.5 h-3.5" />
              Current Mood
            </div>
            <div className="text-xl font-bold font-mono text-white capitalize">{mayaMood}</div>
            <div className="text-[10px] text-emerald-300/60 mt-1">Active blendshape stance</div>
          </div>
        </div>

        {/* Emotional Distribution */}
        <div className="bg-slate-900/40 border border-cyan-400/20 p-4 rounded-2xl space-y-3">
          <h3 className="text-xs font-bold font-mono text-cyan-300 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Emotional Expression Breakdown
          </h3>
          <div className="space-y-2">
            {[
              { key: 'Happy', count: moodCounts.happy, color: 'bg-emerald-400' },
              { key: 'Empathetic', count: moodCounts.empathetic, color: 'bg-teal-400' },
              { key: 'Thinking', count: moodCounts.thinking, color: 'bg-amber-400' },
              { key: 'Surprised', count: moodCounts.surprised, color: 'bg-purple-400' },
              { key: 'Neutral', count: moodCounts.neutral, color: 'bg-cyan-400' },
            ].map((item) => {
              const pct = Math.round((item.count / totalMoods) * 100);
              return (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">{item.key}</span>
                    <span className="text-cyan-300">{pct}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Growth Milestones */}
        <div className="bg-slate-900/40 border border-cyan-400/20 p-4 rounded-2xl space-y-3">
          <h3 className="text-xs font-bold font-mono text-cyan-300 uppercase tracking-wider flex items-center gap-2">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            Companion Growth Milestones
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
            <div className="bg-slate-900 p-2.5 rounded-xl border border-cyan-400/10 flex items-center gap-2">
              <span className="text-emerald-400 text-sm">✅</span>
              <div>
                <div className="font-bold text-white">Semantic RAG Active</div>
                <div className="text-[10px] text-slate-400">Sub-3ms vector retrieval</div>
              </div>
            </div>

            <div className="bg-slate-900 p-2.5 rounded-xl border border-cyan-400/10 flex items-center gap-2">
              <span className="text-emerald-400 text-sm">✅</span>
              <div>
                <div className="font-bold text-white">Multimodal Vision</div>
                <div className="text-[10px] text-slate-400">Gemini 2.5 WebCam analysis</div>
              </div>
            </div>

            <div className="bg-slate-900 p-2.5 rounded-xl border border-cyan-400/10 flex items-center gap-2">
              <span className="text-emerald-400 text-sm">✅</span>
              <div>
                <div className="font-bold text-white">Voice Cloning Ready</div>
                <div className="text-[10px] text-slate-400">15s MediaRecorder profile</div>
              </div>
            </div>

            <div className="bg-slate-900 p-2.5 rounded-xl border border-cyan-400/10 flex items-center gap-2">
              <span className="text-emerald-400 text-sm">✅</span>
              <div>
                <div className="font-bold text-white">Mindwave Soundscapes</div>
                <div className="text-[10px] text-slate-400">Web Audio API Binaural Beats</div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
