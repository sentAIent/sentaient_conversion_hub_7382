'use client';

import React, { useState } from 'react';
import { Shield, FileText, Mic, Settings, X, Download, Copy, Check, EyeOff, Sparkles, MessageSquare, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DEFAULT_MEETING_SETTINGS,
  generateStealthTeleprompterHints,
  evaluateMeetingSpeakingPermission,
  generateMeetingExecutiveSummary,
  exportMeetingMinutesAsMarkdown,
  type MeetingGovernanceSettings,
  type MeetingTranscriptLine,
  type StealthPromptHint,
} from '@/lib/meeting-copilot';

interface MeetingCopilotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeak?: (text: string) => void;
}

export default function MeetingCopilotModal({
  isOpen,
  onClose,
  onSpeak,
}: MeetingCopilotModalProps) {
  const [activeTab, setActiveTab] = useState<'teleprompter' | 'notes' | 'settings'>('teleprompter');
  const [settings, setSettings] = useState<MeetingGovernanceSettings>(DEFAULT_MEETING_SETTINGS);
  const [newAllowedTopic, setNewAllowedTopic] = useState('');
  const [newForbiddenTopic, setNewForbiddenTopic] = useState('');
  const [copied, setCopied] = useState(false);

  // Simulated live meeting transcript
  const [transcript, setTranscript] = useState<MeetingTranscriptLine[]>([
    { id: '1', timestamp: Date.now() - 45000, speaker: 'Client', text: 'We are evaluating whether your solution is too expensive compared to legacy vendors.' },
    { id: '2', timestamp: Date.now() - 25000, speaker: 'User', text: 'Maya runs client-side with 0 server GPU cost and 4.2x ROI.' },
    { id: '3', timestamp: Date.now() - 10000, speaker: 'Client', text: 'Maya, what is your security and compliance roadmap?' },
  ]);

  const [inputLine, setInputLine] = useState('');
  const [lastSpeechResult, setLastSpeechResult] = useState<{ allowed: boolean; reason: string; speech?: string } | null>(null);

  if (!isOpen) return null;

  const currentHints: StealthPromptHint[] = generateStealthTeleprompterHints(transcript.map((t) => t.text));
  const summary = generateMeetingExecutiveSummary(transcript);
  const minutesMarkdown = exportMeetingMinutesAsMarkdown(summary);

  const handleSimulateTranscript = () => {
    if (!inputLine.trim()) return;
    const newLine: MeetingTranscriptLine = {
      id: `line_${Date.now()}`,
      timestamp: Date.now(),
      speaker: 'Client',
      text: inputLine.trim(),
    };
    const updated = [...transcript, newLine];
    setTranscript(updated);
    setInputLine('');

    // Evaluate governance speaking permission
    const evaluation = evaluateMeetingSpeakingPermission(newLine.text, settings);
    setLastSpeechResult({
      allowed: evaluation.shouldSpeak,
      reason: evaluation.reason,
      speech: evaluation.suggestedSpeech,
    });

    if (evaluation.shouldSpeak && evaluation.suggestedSpeech) {
      setTimeout(() => {
        setTranscript((prev) => [
          ...prev,
          {
            id: `maya_${Date.now()}`,
            timestamp: Date.now(),
            speaker: 'Maya',
            text: evaluation.suggestedSpeech!,
          },
        ]);
        if (onSpeak) onSpeak(evaluation.suggestedSpeech!);
      }, 600);
    }
  };

  const handleCopyMinutes = () => {
    navigator.clipboard.writeText(minutesMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const addAllowed = () => {
    if (!newAllowedTopic.trim()) return;
    setSettings((prev) => ({ ...prev, allowedTopics: [...prev.allowedTopics, newAllowedTopic.trim()] }));
    setNewAllowedTopic('');
  };

  const removeAllowed = (idx: number) => {
    setSettings((prev) => ({ ...prev, allowedTopics: prev.allowedTopics.filter((_, i) => i !== idx) }));
  };

  const addForbidden = () => {
    if (!newForbiddenTopic.trim()) return;
    setSettings((prev) => ({ ...prev, forbiddenTopics: [...prev.forbiddenTopics, newForbiddenTopic.trim()] }));
    setNewForbiddenTopic('');
  };

  const removeForbidden = (idx: number) => {
    setSettings((prev) => ({ ...prev, forbiddenTopics: prev.forbiddenTopics.filter((_, i) => i !== idx) }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative flex flex-col w-full max-w-5xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <EyeOff className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Meeting Co-Pilot & Stealth Teleprompter</h2>
              <p className="text-xs text-zinc-400">Live unobtrusive prompting, automated meeting minutes, & strict speaking permissions</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-zinc-800 bg-zinc-900/30 px-6 gap-4">
          <button
            onClick={() => setActiveTab('teleprompter')}
            className={cn(
              'py-3 text-xs font-semibold border-b-2 transition flex items-center gap-2',
              activeTab === 'teleprompter' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'
            )}
          >
            <EyeOff className="w-4 h-4" /> Stealth Teleprompter & Live Dialogue
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={cn(
              'py-3 text-xs font-semibold border-b-2 transition flex items-center gap-2',
              activeTab === 'notes' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'
            )}
          >
            <FileText className="w-4 h-4" /> Automated Executive Minutes
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={cn(
              'py-3 text-xs font-semibold border-b-2 transition flex items-center gap-2',
              activeTab === 'settings' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'
            )}
          >
            <Settings className="w-4 h-4" /> Governance & Knowledge Limits
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'teleprompter' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Teleprompter Cue Cards Column */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    Live Teleprompter Cue Cards
                  </span>
                  <span className="text-[10px] text-cyan-400 font-mono">Invisible to Participants</span>
                </div>

                {currentHints.map((hint, idx) => (
                  <div key={idx} className="p-4 bg-zinc-900/70 border border-cyan-500/30 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wide">{hint.headline}</h4>
                      <span className="text-[10px] px-2 py-0.5 bg-cyan-950 text-cyan-400 rounded-full border border-cyan-800">
                        {hint.category}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-zinc-200">
                      {hint.bulletPoints.map((bp, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-1.5">
                          <span className="text-cyan-400 font-bold">•</span>
                          <span>{bp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                {lastSpeechResult && (
                  <div
                    className={cn(
                      'p-3 rounded-xl border text-xs',
                      lastSpeechResult.allowed
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                    )}
                  >
                    <div className="font-bold flex items-center gap-1.5 mb-1">
                      {lastSpeechResult.allowed ? (
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                      )}
                      <span>Governance Engine: {lastSpeechResult.allowed ? 'Speaking Authorized' : 'Speech Suppressed'}</span>
                    </div>
                    <p className="text-[11px] opacity-90">{lastSpeechResult.reason}</p>
                  </div>
                )}
              </div>

              {/* Live Meeting Dialogue Column */}
              <div className="lg:col-span-6 flex flex-col h-[400px] bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800 text-xs">
                  <span className="font-semibold text-white">Live Meeting Audio Stream</span>
                  <span className="text-[10px] text-zinc-500">Mode: {settings.speakMode}</span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 py-3 pr-1 text-xs">
                  {transcript.map((line) => (
                    <div
                      key={line.id}
                      className={cn(
                        'p-2.5 rounded-xl border max-w-[90%]',
                        line.speaker === 'Maya'
                          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-200 ml-auto'
                          : line.speaker === 'User'
                          ? 'bg-indigo-600/30 border-indigo-500/40 text-indigo-100 ml-auto'
                          : 'bg-zinc-900/80 border-zinc-800 text-zinc-300'
                      )}
                    >
                      <span className="font-bold text-[10px] uppercase block opacity-75 mb-0.5">{line.speaker}</span>
                      <p className="leading-relaxed">{line.text}</p>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                  <input
                    type="text"
                    value={inputLine}
                    onChange={(e) => setInputLine(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSimulateTranscript()}
                    placeholder="Simulate client asking: 'Maya, what is our security roadmap?'"
                    className="flex-1 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    onClick={handleSimulateTranscript}
                    className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-medium transition"
                  >
                    Simulate
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-4 max-w-3xl mx-auto">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Generated Executive Minutes</h3>
                <button
                  onClick={handleCopyMinutes}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-xl transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied to Clipboard' : 'Copy Markdown Minutes'}
                </button>
              </div>

              <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs space-y-4 font-mono text-zinc-300 whitespace-pre-wrap">
                {minutesMarkdown}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6 max-w-3xl mx-auto">
              {/* Speaking Mode */}
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
                  Speaking Permission Mode
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'silent_teleprompter', label: 'Silent Teleprompter', desc: 'Prompts on screen only; avatar never speaks' },
                    { id: 'speak_when_named', label: 'Speak When Addressed', desc: 'Responds only when explicitly called by name' },
                    { id: 'autonomous_interject', label: 'Autonomous Interject', desc: 'Speaks proactively when key data is needed' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setSettings({ ...settings, speakMode: mode.id as any })}
                      className={cn(
                        'p-3.5 rounded-xl border text-left transition',
                        settings.speakMode === mode.id
                          ? 'bg-cyan-500/10 border-cyan-500/50 text-white'
                          : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                      )}
                    >
                      <h4 className="text-xs font-bold text-white mb-1">{mode.label}</h4>
                      <p className="text-[10px] text-zinc-400 leading-normal">{mode.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Allowed Knowledge Topics */}
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
                  Allowed Knowledge Topics (Green-Lit for Maya to Discuss)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {settings.allowedTopics.map((topic, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-lg text-xs flex items-center gap-1.5"
                    >
                      {topic}
                      <button onClick={() => removeAllowed(i)} className="hover:text-emerald-100">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newAllowedTopic}
                    onChange={(e) => setNewAllowedTopic(e.target.value)}
                    placeholder="Add allowed subject (e.g. 'Pricing Calculator', 'HIPAA BAA')..."
                    className="flex-1 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500"
                  />
                  <button onClick={addAllowed} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs">
                    Add
                  </button>
                </div>
              </div>

              {/* Forbidden Knowledge Topics */}
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
                  Forbidden Knowledge Topics (Strictly Suppressed)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {settings.forbiddenTopics.map((topic, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-rose-500/10 text-rose-300 border border-rose-500/20 rounded-lg text-xs flex items-center gap-1.5"
                    >
                      {topic}
                      <button onClick={() => removeForbidden(i)} className="hover:text-rose-100">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newForbiddenTopic}
                    onChange={(e) => setNewForbiddenTopic(e.target.value)}
                    placeholder="Add restricted subject (e.g. 'Pending Acquisition', 'Personal Salaries')..."
                    className="flex-1 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-rose-500"
                  />
                  <button onClick={addForbidden} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs">
                    Add
                  </button>
                </div>
              </div>

              {/* Max Length Slider */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-zinc-400 uppercase tracking-wider">Max Answer Length Limit</span>
                  <span className="font-mono text-cyan-400">{settings.maxResponseSeconds} seconds</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  value={settings.maxResponseSeconds}
                  onChange={(e) => setSettings({ ...settings, maxResponseSeconds: Number(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
