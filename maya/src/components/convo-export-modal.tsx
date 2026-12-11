"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Message } from "@/lib/types";
import {
  FileVideo,
  FileAudio,
  FileText,
  Download,
  CheckSquare,
  Square,
  Loader2,
  Play,
  Sparkles,
  Film
} from "lucide-react";
import { cn } from "@/lib/utils";
import { mergeAudioDataUrisToWavBlob, triggerBlobDownload } from "@/lib/video-recorder";

type ConvoExportModalProps = {
  isOpen: boolean;
  onClose: () => void;
  conversation: Message[];
  onExportVideoAndAudio: (selectedMessages: Message[], selectedIndices: number[]) => Promise<void>;
  onSynthesizeMissingAudio: (text: string) => Promise<string | null>;
  isExportingVideo: boolean;
  exportProgressText: string;
  onOpenContentStudio?: () => void;
};

export function ConvoExportModal({
  isOpen,
  onClose,
  conversation,
  onExportVideoAndAudio,
  onSynthesizeMissingAudio,
  isExportingVideo,
  exportProgressText,
  onOpenContentStudio,
}: ConvoExportModalProps) {
  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    conversation.map((_, idx) => idx)
  );
  const [isExportingAudio, setIsExportingAudio] = useState(false);

  // Sync selection when modal opens with new messages
  React.useEffect(() => {
    if (isOpen) {
      setSelectedIndices(conversation.map((_, idx) => idx));
    }
  }, [isOpen, conversation.length]);

  const toggleIndex = (idx: number) => {
    setSelectedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const selectAll = () => setSelectedIndices(conversation.map((_, idx) => idx));
  const selectNone = () => setSelectedIndices([]);
  const selectAssistantOnly = () =>
    setSelectedIndices(
      conversation
        .map((m, idx) => (m.role === "assistant" ? idx : -1))
        .filter((idx) => idx !== -1)
    );

  const selectedMessages = selectedIndices.map((i) => conversation[i]).filter(Boolean);
  const selectedAssistantMessages = selectedMessages.filter((m) => m.role === "assistant");

  const handleExportTranscript = () => {
    if (selectedMessages.length === 0) return;
    const isWhole = selectedMessages.length === conversation.length;
    const header = `# Maya Studio — ${isWhole ? "Full Conversation" : "Selected Conversation Excerpt"}\nExported: ${new Date().toLocaleString()}\nTurns: ${selectedMessages.length}\n\n---\n\n`;
    const body = selectedMessages
      .map((m) => `### ${m.role === "user" ? "🧑 User" : "✨ Maya"}\n${m.content}\n`)
      .join("\n");
    const blob = new Blob([header + body], { type: "text/markdown" });
    triggerBlobDownload(
      blob,
      `maya_convo_${isWhole ? "full" : "part"}_${new Date().toISOString().slice(0, 10)}.md`
    );
  };

  const handleExportAudioOnly = async () => {
    if (selectedAssistantMessages.length === 0) return;
    setIsExportingAudio(true);
    try {
      const uris: string[] = [];
      for (const msg of selectedAssistantMessages) {
        if (msg.audioDataUri) {
          uris.push(msg.audioDataUri);
        } else {
          const generated = await onSynthesizeMissingAudio(msg.content);
          if (generated) {
            msg.audioDataUri = generated;
            uris.push(generated);
          }
        }
      }
      const wavBlob = await mergeAudioDataUrisToWavBlob(uris);
      const isWhole = selectedMessages.length === conversation.length;
      triggerBlobDownload(
        wavBlob,
        `maya_audio_${isWhole ? "full" : "part"}_${new Date().toISOString().slice(0, 10)}.wav`
      );
    } finally {
      setIsExportingAudio(false);
    }
  };

  const handleExportVideo = async () => {
    if (selectedMessages.length === 0) return;
    await onExportVideoAndAudio(selectedMessages, selectedIndices);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isExportingVideo && !open && onClose()}>
      <DialogContent className="sm:max-w-[680px] bg-slate-950 border border-cyan-400/30 text-white shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-cyan-300 font-mono">
            <Film className="w-5 h-5 text-cyan-400" />
            Export Conversation (Video, Audio & Transcript)
          </DialogTitle>
          <DialogDescription className="text-slate-400 text-xs">
            Export the entire conversation or select specific turns to render as a synchronized 3D Avatar Video + Voice Audio clip (.webm), concatenated Voice Audio (.wav), or Markdown transcript.
          </DialogDescription>
        </DialogHeader>

        {/* Quick Selection Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/80 border border-cyan-400/20 rounded-xl px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-cyan-300 font-mono font-semibold">
              Selected: {selectedMessages.length} / {conversation.length} turns
            </span>
            <span className="text-slate-500">
              ({selectedAssistantMessages.length} spoken Maya responses)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={selectAll}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-400/30 font-mono text-[11px] transition-colors"
            >
              Whole Convo
            </button>
            <button
              type="button"
              onClick={selectAssistantOnly}
              className="px-2.5 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-400/30 font-mono text-[11px] transition-colors"
            >
              Maya Responses Only
            </button>
            <button
              type="button"
              onClick={selectNone}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-mono text-[11px] transition-colors"
            >
              Clear Selection
            </button>
          </div>
        </div>

        {/* Turn Selector List */}
        <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
          {conversation.map((msg, idx) => {
            const isSelected = selectedIndices.includes(idx);
            return (
              <div
                key={idx}
                onClick={() => !isExportingVideo && toggleIndex(idx)}
                className={cn(
                  "p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3",
                  isSelected
                    ? "bg-cyan-950/40 border-cyan-400/40 shadow-sm"
                    : "bg-slate-900/40 border-slate-800 opacity-60 hover:opacity-90"
                )}
              >
                <div className="pt-0.5 text-cyan-400">
                  {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={cn(
                        "text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold",
                        msg.role === "user"
                          ? "bg-teal-500/20 text-teal-300 border border-teal-500/30"
                          : "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                      )}
                    >
                      Turn #{idx + 1} • {msg.role === "user" ? "User" : "Maya (Avatar + Voice)"}
                    </span>
                    {msg.role === "assistant" && (
                      <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                        {msg.audioDataUri ? "🔊 Audio Cached" : "⚡ Auto-Synthesize on Export"}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-200 line-clamp-2 leading-relaxed">{msg.content}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Progress Status during 3D Avatar Video + Audio Render */}
        {isExportingVideo && (
          <div className="bg-cyan-500/10 border border-cyan-400/40 rounded-xl p-3 flex items-center gap-3 text-cyan-200 text-xs font-mono">
            <Loader2 className="w-5 h-5 text-cyan-400 animate-spin shrink-0" />
            <div className="flex-1">
              <div className="font-bold text-cyan-300">Rendering 3D Avatar Video & Synchronized Voice...</div>
              <div className="text-[11px] opacity-80 mt-0.5">{exportProgressText}</div>
            </div>
          </div>
        )}

        {onOpenContentStudio && (
          <div className="bg-gradient-to-r from-cyan-950/60 to-emerald-950/50 border border-cyan-400/35 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-cyan-100">
              <strong className="font-mono text-cyan-300 block">Publish Directly to Social, Website, Blog, Email &amp; SMS</strong>
              <span className="text-[11px] text-slate-300">Auto-format any conversation or flagged insight in Content Creation Studio.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenContentStudio();
              }}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold text-xs flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Open Content Studio
            </button>
          </div>
        )}

        {/* Export Format Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-cyan-400/20">
          <Button
            onClick={handleExportVideo}
            disabled={selectedAssistantMessages.length === 0 || isExportingVideo || isExportingAudio}
            className="bg-gradient-to-r from-cyan-500 to-teal-600 hover:from-cyan-400 hover:to-teal-500 text-slate-950 font-bold flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25"
          >
            {isExportingVideo ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileVideo className="w-4 h-4" />
            )}
            Avatar Video + Audio
          </Button>

          <Button
            onClick={handleExportAudioOnly}
            disabled={selectedAssistantMessages.length === 0 || isExportingVideo || isExportingAudio}
            variant="outline"
            className="border-cyan-400/40 text-cyan-300 hover:bg-cyan-500/20 flex items-center justify-center gap-2"
          >
            {isExportingAudio ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileAudio className="w-4 h-4" />
            )}
            Voice Audio (.WAV)
          </Button>

          <Button
            onClick={handleExportTranscript}
            disabled={selectedMessages.length === 0 || isExportingVideo}
            variant="outline"
            className="border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Transcript (.MD)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
