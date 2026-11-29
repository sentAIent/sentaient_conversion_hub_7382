"use client";

import React from 'react';
import { Mic, MicOff, Volume2, Sparkles } from 'lucide-react';
import { useVoiceCfo } from '@/hooks/useVoiceCfo';

interface VoiceCfoBarProps {
  onTranscriptSubmitted: (text: string) => void;
}

export default function VoiceCfoBar({ onTranscriptSubmitted }: VoiceCfoBarProps) {
  const { isListening, isSupported, transcript, isSpeaking, startListening, stopListening } = useVoiceCfo((finalText) => {
    if (finalText.trim()) {
      onTranscriptSubmitted(finalText);
    }
  });

  if (!isSupported) return null;

  return (
    <div className="flex items-center space-x-2 bg-gray-900/90 border border-gray-750 px-3 py-1.5 rounded-full text-xs shadow-lg backdrop-blur-md">
      <button
        type="button"
        onClick={isListening ? stopListening : startListening}
        className={`p-1.5 rounded-full transition-all ${
          isListening
            ? 'bg-rose-600 text-white animate-pulse'
            : 'bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white'
        }`}
        title={isListening ? 'Stop listening' : 'Speak to Autonomous CFO'}
      >
        {isListening ? <MicOff size={13} /> : <Mic size={13} />}
      </button>

      <div className="flex items-center space-x-1.5 text-gray-300">
        {isListening ? (
          <div className="flex items-center space-x-1 text-blue-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
            <span className="truncate max-w-[140px] text-[11px] font-mono">
              {transcript || 'Listening...'}
            </span>
          </div>
        ) : isSpeaking ? (
          <div className="flex items-center space-x-1 text-emerald-400">
            <Volume2 size={13} className="animate-bounce" />
            <span className="text-[11px]">Synthesizing briefing...</span>
          </div>
        ) : (
          <span className="text-[11px] text-gray-400">Voice Copilot</span>
        )}
      </div>
    </div>
  );
}
