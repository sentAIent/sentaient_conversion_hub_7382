"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Globe,
  Loader2,
  MessageSquare,
  PhoneCall,
  Plus,
  Rocket,
  RotateCcw,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  Wand2,
  X,
} from "lucide-react";
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from "@/lib/avatar-presets";
import {
  COGNITIVE_STYLES,
  COMMUNICATION_MODES,
  HUMAN_ACTION_CHOREOGRAPHY_PRESETS,
  TEACHING_METHODS,
  WORLD_CATEGORIES,
  WORLD_ROLE_ARCHETYPES,
  addPersonToWorld,
  buildAutopilotCastPayloadFromWorldPerson,
  compileWorldRoundtablePrompt,
  createWorld,
  deletePersonFromWorld,
  deleteWorld,
  getAllWorldPeople,
  getHumanActionPresetById,
  getRoleArchetypeById,
  restorePersonRevision,
  saveMayaWorldsState,
  stageWorldCastForAutopilot,
  updatePersonInWorld,
  type AutopilotWorldCastPayload,
  type ConflictStyleId,
  type MayaWorld,
  type MayaWorldsState,
  type WorldPerson,
  type WorldPersonRevision,
} from "@/lib/maya-worlds";
import {
  EXAMPLE_NL_PROMPTS,
  PERSONALITY_BLUEPRINT_PRESETS,
  QUICK_PERSONALITY_TWEAK_CHIPS,
  architectPersonalityWithAI,
  buildInCharacterPreviewLine,
  type PersonalitySynthesisResult,
  type WorldCastSynthesisResult,
} from "@/lib/maya-personality-architect";

const VOICE_OPTIONS = [
  "Aoede", "Leda", "Kore", "Zephyr", "Puck", "Charon", "Fenrir", "Orus",
  "Algenib", "Erinome", "Sadaltager", "Despina", "Laomedeia", "Iapetus",
  "Sulafat", "Achird", "Umbriel", "Vindemiatrix",
];

type MayaWorldsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  worldsState: MayaWorldsState;
  onStateChange: (next: MayaWorldsState) => void;
  activeCallPersonId?: string | null;
  onCallPerson: (world: MayaWorld, person: WorldPerson) => void;
  onStartRoundtable: (payload: { world: MayaWorld; people: WorldPerson[]; topic: string; prompt: string }) => void;
  onCastInAutopilot?: (payload: AutopilotWorldCastPayload) => void;
  onPreviewVoice?: (sampleText: string, person: WorldPerson) => void;
};

const EMPTY_FORM = {
  id: "",
  name: "",
  roleTitle: "",
  companyName: "",
  department: "",
  roleArchetype: "specific_company_role" as WorldPerson["roleArchetype"],
  avatarUrl: "/avatars/everyday/everyday-barista.glb",
  thumbnailUrl: "/avatars/thumbs/everyday-barista.png",
  voiceName: "Aoede",
  wardrobePresetId: "smart_casual",
  humanActionPresetId: "natural_conversational",
  defaultExpression: "happy",
  defaultPose: "relaxed",
  knowledgeDomains: "Product Strategy, Communication",
  skills: "Clear Explanation, Active Listening",
  expertiseLevel: "senior" as WorldPerson["expertiseLevel"],
  mentalModels: "First principles, Concrete examples",
  personalityTraits: "Warm, Grounded",
  signaturePhrases: "",
  avoidances: "",
  backstory: "",
  audienceCalibration: "Adapt depth dynamically to match the listener.",
  teachingMethod: "story_analogy" as WorldPerson["teachingMethod"],
  customSyllabus: "",
  greeting: "",
  revisionHistory: [] as WorldPersonRevision[],
  primaryMode: "teach" as WorldPerson["psychology"]["primaryMode"],
  cognitiveStyle: "narrative" as WorldPerson["psychology"]["cognitiveStyle"],
  conflictStyle: "collaborative_bridge" as ConflictStyleId,
  warmth: 80,
  directness: 72,
  humor: 55,
  energy: 70,
  curiosity: 75,
  formality: 42,
  pacing: "conversational" as WorldPerson["psychology"]["pacing"],
  emotionalCalibration: "Warm, grounded, and psychologically attuned to the listener.",
  styleAlignment: "Matches the avatar presence with natural human phrasing and expressions.",
};

function personToForm(p: WorldPerson) {
  return {
    id: p.id,
    name: p.name,
    roleTitle: p.roleTitle,
    companyName: p.companyName,
    department: p.department,
    roleArchetype: p.roleArchetype,
    avatarUrl: p.avatarUrl,
    thumbnailUrl: p.thumbnailUrl,
    voiceName: p.voiceName,
    wardrobePresetId: p.wardrobePresetId,
    humanActionPresetId: p.humanActionPresetId,
    defaultExpression: p.defaultExpression,
    defaultPose: p.defaultPose,
    knowledgeDomains: (p.knowledgeDomains || []).join(", "),
    skills: (p.skills || []).join(", "),
    expertiseLevel: p.expertiseLevel,
    mentalModels: (p.mentalModels || []).join(", "),
    personalityTraits: (p.personalityTraits || []).join(", "),
    signaturePhrases: (p.signaturePhrases || []).join(", "),
    avoidances: (p.avoidances || []).join(", "),
    backstory: p.backstory || "",
    audienceCalibration: p.audienceCalibration || "",
    teachingMethod: p.teachingMethod,
    customSyllabus: p.customSyllabus,
    greeting: p.greeting,
    revisionHistory: Array.isArray(p.revisionHistory) ? p.revisionHistory : [],
    primaryMode: p.psychology.primaryMode,
    cognitiveStyle: p.psychology.cognitiveStyle,
    conflictStyle: (p.psychology.conflictStyle || "collaborative_bridge") as ConflictStyleId,
    warmth: p.psychology.warmth,
    directness: p.psychology.directness,
    humor: p.psychology.humor,
    energy: p.psychology.energy,
    curiosity: p.psychology.curiosity ?? 72,
    formality: p.psychology.formality ?? 45,
    pacing: p.psychology.pacing,
    emotionalCalibration: p.psychology.emotionalCalibration,
    styleAlignment: p.psychology.styleAlignment,
  };
}

function formToPerson(form: typeof EMPTY_FORM): WorldPerson {
  const splitCsv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
  const preset = getAvatarPresetById(form.avatarUrl);
  return {
    id: form.id || `wp_${Date.now()}`,
    name: form.name.trim() || "New Specialist",
    roleTitle: form.roleTitle.trim() || "Specialist",
    companyName: form.companyName.trim(),
    department: form.department.trim(),
    roleArchetype: form.roleArchetype,
    avatarUrl: form.avatarUrl,
    thumbnailUrl: form.thumbnailUrl || preset?.thumbnailUrl || "",
    voiceName: form.voiceName,
    wardrobePresetId: form.wardrobePresetId,
    humanActionPresetId: form.humanActionPresetId,
    defaultExpression: form.defaultExpression,
    defaultPose: form.defaultPose,
    knowledgeDomains: splitCsv(form.knowledgeDomains),
    skills: splitCsv(form.skills),
    expertiseLevel: form.expertiseLevel,
    mentalModels: splitCsv(form.mentalModels),
    personalityTraits: splitCsv(form.personalityTraits),
    signaturePhrases: splitCsv(form.signaturePhrases),
    avoidances: splitCsv(form.avoidances),
    backstory: form.backstory,
    audienceCalibration: form.audienceCalibration,
    teachingMethod: form.teachingMethod,
    customSyllabus: form.customSyllabus,
    greeting: form.greeting,
    revisionHistory: form.revisionHistory,
    psychology: {
      primaryMode: form.primaryMode,
      cognitiveStyle: form.cognitiveStyle,
      conflictStyle: form.conflictStyle,
      warmth: form.warmth,
      directness: form.directness,
      humor: form.humor,
      energy: form.energy,
      curiosity: form.curiosity,
      formality: form.formality,
      pacing: form.pacing,
      emotionalCalibration: form.emotionalCalibration,
      styleAlignment: form.styleAlignment,
    },
    callCount: 0,
    lastCalledAt: null,
  };
}

export default function MayaWorldsModal({
  isOpen,
  onClose,
  worldsState,
  onStateChange,
  activeCallPersonId = null,
  onCallPerson,
  onStartRoundtable,
  onCastInAutopilot,
  onPreviewVoice,
}: MayaWorldsModalProps) {
  const worlds = worldsState?.worlds || [];
  const [selectedWorldId, setSelectedWorldId] = useState<string>(worldsState?.activeWorldId || worlds[0]?.id || "");
  const [view, setView] = useState<"roster" | "person_form" | "new_world" | "roundtable">("roster");
  const [form, setForm] = useState(EMPTY_FORM);
  const [rosterNlPrompt, setRosterNlPrompt] = useState("");
  const [editorNlPrompt, setEditorNlPrompt] = useState("");
  const [nlBusy, setNlBusy] = useState(false);
  const [lastDiff, setLastDiff] = useState<{ summary: string[]; source: string } | null>(null);
  const [openSections, setOpenSections] = useState({ identity: false, knowledge: false, psychology: false, guardrails: false });
  const [newWorldName, setNewWorldName] = useState("");
  const [newWorldCategory, setNewWorldCategory] = useState<MayaWorld["category"]>("company_team");
  const [newWorldDesc, setNewWorldDesc] = useState("");
  const [newWorldEmoji, setNewWorldEmoji] = useState("🏢");
  const [roundtableTopic, setRoundtableTopic] = useState("");
  const [roundtableIds, setRoundtableIds] = useState<string[]>([]);

  const activeWorld = useMemo(() => worlds.find((w) => w.id === selectedWorldId) || worlds[0] || null, [worlds, selectedWorldId]);
  const totalPeople = useMemo(() => getAllWorldPeople(worldsState).length, [worldsState]);
  const previewPerson = useMemo(() => formToPerson(form), [form]);
  const previewQuote = useMemo(() => buildInCharacterPreviewLine(previewPerson), [previewPerson]);

  if (!isOpen) return null;

  const commit = (next: MayaWorldsState) => onStateChange(saveMayaWorldsState(next));
  const toggleSec = (k: keyof typeof openSections) => setOpenSections((s) => ({ ...s, [k]: !s[k] }));

  const openCreatePerson = () => {
    setForm({ ...EMPTY_FORM });
    setEditorNlPrompt("");
    setLastDiff(null);
    setView("person_form");
  };

  const openEditPerson = (person: WorldPerson) => {
    setForm(personToForm(person));
    setEditorNlPrompt("");
    setLastDiff(null);
    setView("person_form");
  };

  const handleRosterCreatePerson = async () => {
    const clean = rosterNlPrompt.trim();
    if (!clean || !activeWorld) return;
    setNlBusy(true);
    try {
      const res = (await architectPersonalityWithAI({ mode: "create", description: clean })) as PersonalitySynthesisResult;
      if (res?.person) {
        setForm(personToForm(res.person));
        setLastDiff({ summary: res.diffSummary, source: res.source });
        setRosterNlPrompt("");
        setView("person_form");
      }
    } finally {
      setNlBusy(false);
    }
  };

  const handleRosterCreateWorld = async () => {
    const clean = rosterNlPrompt.trim();
    if (!clean) return;
    setNlBusy(true);
    try {
      const res = (await architectPersonalityWithAI({ mode: "world_cast", description: clean })) as WorldCastSynthesisResult;
      if (res?.world) {
        const next = createWorld(worldsState, res.world);
        commit(next);
        setSelectedWorldId(next.activeWorldId);
        setLastDiff({ summary: res.diffSummary, source: res.source });
        setRosterNlPrompt("");
      }
    } finally {
      setNlBusy(false);
    }
  };

  const handleEditorAutoUpdate = async (override?: string) => {
    const clean = String(override ?? editorNlPrompt ?? "").trim();
    if (!clean) return;
    setNlBusy(true);
    try {
      const hasExisting = Boolean(form.name.trim());
      const res = (await architectPersonalityWithAI({
        mode: hasExisting ? "refine" : "create",
        description: clean,
        existingPerson: hasExisting ? formToPerson(form) : null,
      })) as PersonalitySynthesisResult;
      if (res?.person) {
        setForm(personToForm(res.person));
        setLastDiff({ summary: res.diffSummary, source: res.source });
        if (override === undefined) setEditorNlPrompt("");
      }
    } finally {
      setNlBusy(false);
    }
  };

  const handleSavePerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorld || !form.name.trim()) return;
    const payload = formToPerson(form) as unknown as Partial<WorldPerson> & Record<string, unknown>;
    const next = form.id
      ? updatePersonInWorld(worldsState, activeWorld.id, form.id, payload)
      : addPersonToWorld(worldsState, activeWorld.id, payload);
    commit(next);
    setView("roster");
  };

  const handleRestoreRev = (revId: string) => {
    if (!activeWorld || !form.id) return;
    const next = restorePersonRevision(worldsState, activeWorld.id, form.id, revId);
    commit(next);
    const refreshed = next.worlds.find((w) => w.id === activeWorld.id)?.people.find((p) => p.id === form.id);
    if (refreshed) {
      setForm(personToForm(refreshed));
      setLastDiff({ summary: ["Restored previous profile snapshot"], source: "history" });
    }
  };

  const handleCreateWorld = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorldName.trim()) return;
    const next = createWorld(worldsState, { name: newWorldName.trim(), category: newWorldCategory, emoji: newWorldEmoji || "🌍", description: newWorldDesc.trim() });
    commit(next);
    setSelectedWorldId(next.activeWorldId);
    setNewWorldName("");
    setNewWorldDesc("");
    setView("roster");
  };

  const handleCast = (person: WorldPerson) => {
    const payload = buildAutopilotCastPayloadFromWorldPerson(person, activeWorld);
    stageWorldCastForAutopilot(payload);
    if (onCastInAutopilot) onCastInAutopilot(payload);
    else if (typeof window !== "undefined") {
      window.open(`/autopilot/studio?from=maya_world&worldId=${encodeURIComponent(activeWorld?.id || "")}&personId=${encodeURIComponent(person.id)}`, "_blank", "noopener,noreferrer");
    }
  };

  const handleRunRoundtable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorld || !roundtableTopic.trim()) return;
    const chosen = activeWorld.people.filter((p) => roundtableIds.includes(p.id));
    const participants = chosen.length >= 2 ? chosen : activeWorld.people.slice(0, 3);
    const prompt = compileWorldRoundtablePrompt(activeWorld, participants, roundtableTopic.trim());
    onStartRoundtable({ world: activeWorld, people: participants, topic: roundtableTopic.trim(), prompt });
    setRoundtableTopic("");
    onClose();
  };

  const inputCls = "w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400";

  return (
    <div data-testid="maya-studio-worlds-modal" className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl bg-slate-950 border border-cyan-400/35 shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/10 bg-slate-900/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {view !== "roster" && (
              <button type="button" onClick={() => setView("roster")} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer"><ArrowLeft className="w-4 h-4" /></button>
            )}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center shrink-0"><Globe className="w-5 h-5 text-white" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold truncate">Maya Worlds <span className="text-xs font-normal text-slate-400">({worlds.length} worlds • {totalPeople} people)</span></h2>
              <p className="text-xs text-cyan-300/80 truncate">Type a plain-English description to build or reshape anyone — call anytime or cast into Autopilot</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={() => { if (activeWorld && roundtableIds.length === 0) setRoundtableIds(activeWorld.people.slice(0, 3).map((p) => p.id)); setView("roundtable"); }} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-violet-500/20 border border-violet-400/40 text-violet-200 hover:bg-violet-500/30 flex items-center gap-1.5 cursor-pointer"><Users className="w-3.5 h-3.5" /> Roundtable</button>
            <button type="button" onClick={() => setView("new_world")} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/30 flex items-center gap-1.5 cursor-pointer"><Plus className="w-3.5 h-3.5" /> New World</button>
            <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 text-slate-300 cursor-pointer" aria-label="Close Maya Worlds"><X className="w-5 h-5" /></button>
          </div>
        </div>

        {/* World Selector */}
        {view !== "new_world" && (
          <div className="px-5 py-2.5 border-b border-white/10 bg-slate-900/50 flex items-center gap-2 overflow-x-auto shrink-0">
            {worlds.map((w) => (
              <button key={w.id} type="button" onClick={() => { setSelectedWorldId(w.id); setRoundtableIds(w.people.slice(0, 3).map((p) => p.id)); if (view === "person_form") setView("roster"); }} className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer shrink-0 ${activeWorld?.id === w.id ? "bg-cyan-500 text-slate-950 border-cyan-300" : "bg-slate-950 border-white/10 text-slate-300 hover:border-cyan-400/40"}`}>
                {w.emoji} {w.name} ({w.people.length})
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          {view === "roster" && activeWorld && (
            <>
              <div className="rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-cyan-950/60 via-slate-900 to-violet-950/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-cyan-200 flex items-center gap-1.5"><Wand2 className="w-4 h-4 text-cyan-300" /> Describe Anyone (or a Full World) in Plain English</span>
                  {nlBusy && <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input value={rosterNlPrompt} onChange={(e) => setRosterNlPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleRosterCreatePerson(); } }} placeholder="e.g. Build a 4-person launch team for PeakCoffee with a CEO, CFO, TikTok UGC creator, and UX designer..." className={inputCls} />
                  <button type="button" disabled={nlBusy || !rosterNlPrompt.trim()} onClick={handleRosterCreatePerson} className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold whitespace-nowrap cursor-pointer">✨ Create Person</button>
                  <button type="button" disabled={nlBusy || !rosterNlPrompt.trim()} onClick={handleRosterCreateWorld} className="px-4 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer">🌍 Generate World</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLE_NL_PROMPTS.map((ex, i) => (
                    <button key={i} type="button" onClick={() => setRosterNlPrompt(ex)} className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] text-slate-200 cursor-pointer">{ex}</button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900/80 border border-white/10 p-4">
                <div>
                  <h3 className="text-sm font-extrabold">{activeWorld.emoji} {activeWorld.name}</h3>
                  <p className="text-xs text-slate-400">{activeWorld.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" data-testid="studio-worlds-add-person-btn" onClick={openCreatePerson} className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"><Plus className="w-4 h-4" /> Add Avatar Person</button>
                  {worlds.length > 1 && <button type="button" onClick={() => commit(deleteWorld(worldsState, activeWorld.id))} className="p-2 rounded-xl border border-white/10 text-slate-400 hover:text-rose-400 cursor-pointer" title="Delete World"><Trash2 className="w-4 h-4" /></button>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {activeWorld.people.map((person) => {
                  const roleArch = getRoleArchetypeById(person.roleArchetype);
                  const actionPreset = getHumanActionPresetById(person.humanActionPresetId);
                  const isOnCall = activeCallPersonId === person.id;
                  return (
                    <div key={person.id} className={`rounded-2xl border p-3.5 flex gap-3 ${isOnCall ? "bg-emerald-500/15 border-emerald-400/60" : "bg-slate-900/85 border-white/10"}`}>
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-800 border border-white/10 shrink-0 flex items-center justify-center">
                        {person.thumbnailUrl ? <img src={person.thumbnailUrl} alt={person.name} loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <span className="text-xl">{roleArch.emoji}</span>}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold truncate flex items-center gap-1.5">{person.name}{isOnCall && <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black">ON CALL</span>}</div>
                            <div className="text-xs text-cyan-300 font-semibold truncate">{person.roleTitle}{person.companyName ? ` • ${person.companyName}` : ""}</div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button type="button" onClick={() => openEditPerson(person)} className="px-2 py-1 rounded-lg bg-white/5 hover:bg-cyan-500/20 text-[10px] font-bold text-cyan-200 flex items-center gap-1 cursor-pointer"><Edit3 className="w-3 h-3" /> Edit</button>
                            <button type="button" onClick={() => commit(deletePersonFromWorld(worldsState, activeWorld.id, person.id))} className="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <span className="px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/30 text-[10px] text-violet-200">{roleArch.emoji} {roleArch.label}</span>
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-[10px] text-amber-200">{person.psychology.primaryMode} • {person.psychology.pacing}</span>
                          <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-400/25 text-[10px] text-cyan-200">{actionPreset.emoji} {actionPreset.label}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">Expertise: {person.knowledgeDomains.join(" · ")}</div>
                        <div className="flex gap-2 pt-1">
                          <button type="button" onClick={() => { onCallPerson(activeWorld, person); onClose(); }} className="flex-1 py-1.5 px-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"><PhoneCall className="w-3.5 h-3.5" /> {isOnCall ? "Active Call" : "Call Now"}</button>
                          <button type="button" onClick={() => handleCast(person)} className="flex-1 py-1.5 px-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-100 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"><Rocket className="w-3.5 h-3.5" /> Cast in Autopilot</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {view === "new_world" && (
            <form onSubmit={handleCreateWorld} className="max-w-xl mx-auto rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-3">
              <div className="text-sm font-extrabold flex items-center gap-2"><Sparkles className="w-4 h-4 text-cyan-400" /> Create a New Maya World</div>
              <div className="grid grid-cols-5 gap-2">
                <input value={newWorldEmoji} onChange={(e) => setNewWorldEmoji(e.target.value)} className={`${inputCls} text-center`} />
                <input required value={newWorldName} onChange={(e) => setNewWorldName(e.target.value)} placeholder="World Name" className={`${inputCls} col-span-4`} />
              </div>
              <select value={newWorldCategory} onChange={(e) => setNewWorldCategory(e.target.value as MayaWorld["category"])} className={inputCls}>
                {WORLD_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label} — {c.description}</option>)}
              </select>
              <textarea rows={3} value={newWorldDesc} onChange={(e) => setNewWorldDesc(e.target.value)} placeholder="Describe who lives in this world..." className={inputCls} />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer">Create World</button>
            </form>
          )}

          {view === "person_form" && activeWorld && (
            <form onSubmit={handleSavePerson} className="rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-extrabold">{form.id ? `Edit ${form.name}` : `Add Avatar Person to ${activeWorld.name}`}</div>
                {form.thumbnailUrl && <img src={form.thumbnailUrl} alt="" loading="lazy" decoding="async" className="w-9 h-9 rounded-xl object-cover border border-white/15" />}
              </div>

              {/* Hero NL Editor */}
              <div className="rounded-2xl border border-cyan-400/40 bg-gradient-to-br from-cyan-950/60 via-slate-950 to-violet-950/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-cyan-200 uppercase">
                  <span className="flex items-center gap-1.5"><Wand2 className="w-4 h-4" /> Describe or Tweak in Plain English</span>
                  {nlBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                </div>
                <textarea rows={2} value={editorNlPrompt} onChange={(e) => setEditorNlPrompt(e.target.value)} placeholder="e.g. Make them 30% warmer, add SaaS pricing expertise, teach with analogies, zero jargon..." className={inputCls} />
                <button type="button" disabled={nlBusy || !editorNlPrompt.trim()} onClick={() => handleEditorAutoUpdate()} className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 hover:brightness-110 disabled:opacity-50 text-slate-950 text-xs font-extrabold cursor-pointer">
                  {nlBusy ? "Updating Profile…" : "✨ Auto-Update Knowledge, Skills, Personality & Style"}
                </button>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PERSONALITY_TWEAK_CHIPS.map((chip) => (
                    <button key={chip.id} type="button" disabled={nlBusy} onClick={() => handleEditorAutoUpdate(chip.prompt)} className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-cyan-500/25 border border-white/10 text-[10px] font-semibold text-slate-200 cursor-pointer">
                      + {chip.label}
                    </button>
                  ))}
                </div>
                {lastDiff && (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 p-2.5 flex flex-wrap gap-1.5 text-[10px] text-emerald-100">
                    {lastDiff.summary.map((s, idx) => <span key={idx} className="px-2 py-0.5 rounded bg-slate-950/60">✓ {s}</span>)}
                  </div>
                )}
              </div>

              {/* 12 Blueprints */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {PERSONALITY_BLUEPRINT_PRESETS.map((bp) => (
                  <button key={bp.id} type="button" disabled={nlBusy} onClick={() => handleEditorAutoUpdate(bp.prompt)} className="px-2.5 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/35 text-xs font-bold text-violet-100 whitespace-nowrap cursor-pointer shrink-0">
                    {bp.emoji} {bp.label}
                  </button>
                ))}
              </div>

              {/* Live In-Character Preview */}
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-emerald-300">Live In-Character Preview</span>
                  {onPreviewVoice && (
                    <button type="button" onClick={() => onPreviewVoice(previewQuote.replace(/\s*\([^)]+\)$/, ""), previewPerson)} className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer">
                      <Volume2 className="w-3 h-3" /> Hear Voice
                    </button>
                  )}
                </div>
                <p className="text-xs italic text-emerald-50">“{previewQuote}”</p>
              </div>

              {/* Collapsible Fine-Tune Accordions */}
              <div className="rounded-xl border border-white/10 overflow-hidden">
                <button type="button" onClick={() => toggleSec("identity")} className="w-full px-3 py-2.5 bg-white/5 flex items-center justify-between text-xs font-bold cursor-pointer">
                  <span>Identity, Avatar &amp; Voice ({form.name || "Unnamed"})</span>
                  {openSections.identity ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openSections.identity && (
                  <div className="p-3 space-y-2.5">
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {AVATAR_PRESET_OPTIONS.slice(0, 24).map((p) => (
                        <button key={p.id} type="button" onClick={() => setForm((f) => ({ ...f, avatarUrl: p.id, thumbnailUrl: p.thumbnailUrl || "", voiceName: p.defaultVoice || f.voiceName }))} className={`w-16 shrink-0 rounded-xl border p-1 text-center cursor-pointer ${form.avatarUrl === p.id ? "border-cyan-400 bg-cyan-500/20" : "border-white/10 bg-slate-950"}`}>
                          <div className="w-full h-11 rounded overflow-hidden bg-slate-800 mb-0.5">{p.thumbnailUrl ? <img src={p.thumbnailUrl} alt={p.name} loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <span>🧑</span>}</div>
                          <div className="text-[9px] font-bold truncate">{p.name.split("—")[0].trim()}</div>
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Full Name" className={inputCls} />
                      <input required value={form.roleTitle} onChange={(e) => setForm((f) => ({ ...f, roleTitle: e.target.value }))} placeholder="Specific Role / Title" className={inputCls} />
                      <input value={form.companyName} onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))} placeholder="Company Name" className={inputCls} />
                      <input value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} placeholder="Department" className={inputCls} />
                      <select value={form.roleArchetype} onChange={(e) => setForm((f) => ({ ...f, roleArchetype: e.target.value as WorldPerson["roleArchetype"] }))} className={inputCls}>
                        {WORLD_ROLE_ARCHETYPES.map((r) => <option key={r.id} value={r.id}>{r.emoji} {r.label}</option>)}
                      </select>
                      <select value={form.voiceName} onChange={(e) => setForm((f) => ({ ...f, voiceName: e.target.value }))} className={inputCls}>
                        {VOICE_OPTIONS.map((v) => <option key={v} value={v}>🔊 {v}</option>)}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-white/10 overflow-hidden">
                <button type="button" onClick={() => toggleSec("knowledge")} className="w-full px-3 py-2.5 bg-white/5 flex items-center justify-between text-xs font-bold cursor-pointer">
                  <span>Knowledge, Skills, Mental Models &amp; Backstory</span>
                  {openSections.knowledge ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openSections.knowledge && (
                  <div className="p-3 space-y-2">
                    <input value={form.knowledgeDomains} onChange={(e) => setForm((f) => ({ ...f, knowledgeDomains: e.target.value }))} placeholder="Knowledge Domains (comma-separated)" className={inputCls} />
                    <input value={form.skills} onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))} placeholder="Actionable Skills (comma-separated)" className={inputCls} />
                    <input value={form.mentalModels} onChange={(e) => setForm((f) => ({ ...f, mentalModels: e.target.value }))} placeholder="Mental Models (comma-separated)" className={inputCls} />
                    <textarea rows={2} value={form.backstory} onChange={(e) => setForm((f) => ({ ...f, backstory: e.target.value }))} placeholder="Backstory" className={inputCls} />
                    <textarea rows={2} value={form.customSyllabus} onChange={(e) => setForm((f) => ({ ...f, customSyllabus: e.target.value }))} placeholder="Custom knowledge & company instructions" className={inputCls} />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-violet-400/30 overflow-hidden">
                <button type="button" onClick={() => toggleSec("psychology")} className="w-full px-3 py-2.5 bg-violet-500/15 flex items-center justify-between text-xs font-bold text-violet-100 cursor-pointer">
                  <span>Psychology Matrix (6 Sliders &amp; Teaching Style)</span>
                  {openSections.psychology ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openSections.psychology && (
                  <div className="p-3 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select value={form.primaryMode} onChange={(e) => setForm((f) => ({ ...f, primaryMode: e.target.value as WorldPerson["psychology"]["primaryMode"] }))} className={inputCls}>
                        {COMMUNICATION_MODES.map((m) => <option key={m.id} value={m.id}>Mode: {m.label}</option>)}
                      </select>
                      <select value={form.cognitiveStyle} onChange={(e) => setForm((f) => ({ ...f, cognitiveStyle: e.target.value as WorldPerson["psychology"]["cognitiveStyle"] }))} className={inputCls}>
                        {COGNITIVE_STYLES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                      </select>
                      <select value={form.teachingMethod} onChange={(e) => setForm((f) => ({ ...f, teachingMethod: e.target.value as WorldPerson["teachingMethod"] }))} className={inputCls}>
                        {TEACHING_METHODS.map((t) => <option key={t.id} value={t.id}>🎓 {t.label}</option>)}
                      </select>
                      <select value={form.humanActionPresetId} onChange={(e) => { const pr = getHumanActionPresetById(e.target.value); setForm((f) => ({ ...f, humanActionPresetId: pr.id, defaultExpression: pr.defaultExpression, defaultPose: pr.defaultPose })); }} className={inputCls}>
                        {HUMAN_ACTION_CHOREOGRAPHY_PRESETS.map((h) => <option key={h.id} value={h.id}>{h.emoji} {h.label}</option>)}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[11px]">
                      {([["warmth", "Warmth"], ["directness", "Directness"], ["humor", "Humor"], ["energy", "Energy"], ["curiosity", "Curiosity"], ["formality", "Formality"]] as const).map(([key, label]) => (
                        <label key={key} className="space-y-1">
                          <span className="flex justify-between"><span>{label}</span><span className="font-mono text-cyan-300">{form[key]}</span></span>
                          <input type="range" min={0} max={100} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: Number(e.target.value) }))} className="w-full accent-cyan-400" />
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-white/10 overflow-hidden">
                <button type="button" onClick={() => toggleSec("guardrails")} className="w-full px-3 py-2.5 bg-white/5 flex items-center justify-between text-xs font-bold cursor-pointer">
                  <span>Phrases, &ldquo;Never Do&rdquo; Rules &amp; Undo History ({form.revisionHistory.length})</span>
                  {openSections.guardrails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openSections.guardrails && (
                  <div className="p-3 space-y-2">
                    <input value={form.personalityTraits} onChange={(e) => setForm((f) => ({ ...f, personalityTraits: e.target.value }))} placeholder="Personality Traits" className={inputCls} />
                    <input value={form.signaturePhrases} onChange={(e) => setForm((f) => ({ ...f, signaturePhrases: e.target.value }))} placeholder="Signature Phrases" className={inputCls} />
                    <input value={form.avoidances} onChange={(e) => setForm((f) => ({ ...f, avoidances: e.target.value }))} placeholder="Never Do / Avoidances" className={inputCls} />
                    <input value={form.greeting} onChange={(e) => setForm((f) => ({ ...f, greeting: e.target.value }))} placeholder="Opening Greeting" className={inputCls} />
                    {form.revisionHistory.length > 0 && (
                      <div className="space-y-1 pt-2 border-t border-white/10">
                        {form.revisionHistory.slice(0, 5).map((rev) => (
                          <div key={rev.id} className="flex items-center justify-between gap-2 text-[11px] bg-white/5 rounded-lg px-2.5 py-1.5">
                            <span className="truncate">{rev.summary || rev.prompt}</span>
                            <button type="button" onClick={() => handleRestoreRev(rev.id)} className="text-amber-300 hover:text-amber-200 flex items-center gap-1 font-bold shrink-0 cursor-pointer"><RotateCcw className="w-3 h-3" /> Undo</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer">{form.id ? "Save Changes" : "Add Person to World"}</button>
            </form>
          )}

          {view === "roundtable" && activeWorld && (
            <form onSubmit={handleRunRoundtable} className="max-w-2xl mx-auto rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-3">
              <div className="text-sm font-extrabold flex items-center gap-2"><MessageSquare className="w-4 h-4 text-violet-300" /> World Roundtable — {activeWorld.name}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeWorld.people.map((p) => {
                  const picked = roundtableIds.includes(p.id);
                  return (
                    <button key={p.id} type="button" onClick={() => setRoundtableIds((prev) => (prev.includes(p.id) ? prev.filter((x) => x !== p.id) : prev.length >= 4 ? prev : [...prev, p.id]))} className={`p-2.5 rounded-xl border flex items-center justify-between text-left cursor-pointer ${picked ? "bg-violet-500/20 border-violet-400" : "bg-slate-950 border-white/10"}`}>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{p.name}</div>
                        <div className="text-[10px] text-cyan-300 truncate">{p.roleTitle}</div>
                      </div>
                      {picked && <Check className="w-4 h-4 text-violet-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <textarea required rows={3} value={roundtableTopic} onChange={(e) => setRoundtableTopic(e.target.value)} placeholder="Ask the roundtable anything..." className={inputCls} />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white text-xs font-extrabold cursor-pointer">Start Roundtable Discussion</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
