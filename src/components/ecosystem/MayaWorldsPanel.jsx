import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
import { MAYA_AVATAR_PRESETS, MAYA_VOICES, getMayaAvatarPreset } from '../../services/mayaEngine';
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
} from '../../services/mayaWorlds';
import {
  EXAMPLE_NL_PROMPTS,
  PERSONALITY_BLUEPRINT_PRESETS,
  QUICK_PERSONALITY_TWEAK_CHIPS,
  architectPersonalityWithAI,
  buildInCharacterPreviewLine,
} from '../../services/mayaPersonalityArchitect';

const CONFLICT_STYLE_OPTIONS = [
  { id: 'collaborative_bridge', label: 'Collaborative Bridge' },
  { id: 'gentle_reframe', label: 'Gentle Reframe' },
  { id: 'socratic_challenge', label: 'Socratic Challenge' },
  { id: 'direct_sparring', label: 'Direct Sparring' },
];

const EMPTY_PERSON_FORM = {
  id: null,
  name: '',
  roleTitle: '',
  companyName: '',
  department: '',
  roleArchetype: 'specific_company_role',
  avatarUrl: '/avatars/everyday/everyday-barista.glb',
  thumbnailUrl: '/avatars/thumbs/everyday-barista.png',
  voiceName: 'Aoede',
  wardrobePresetId: 'smart_casual',
  humanActionPresetId: 'natural_conversational',
  defaultExpression: 'happy',
  defaultPose: 'relaxed',
  knowledgeDomains: 'Product Strategy, Communication',
  skills: 'Clear Explanation, Active Listening',
  expertiseLevel: 'senior',
  mentalModels: 'First principles, Concrete examples',
  personalityTraits: 'Warm, Grounded',
  signaturePhrases: '',
  avoidances: '',
  backstory: '',
  audienceCalibration: 'Adapt depth dynamically to match the listener.',
  teachingMethod: 'story_analogy',
  customSyllabus: '',
  greeting: '',
  revisionHistory: [],
  psychology: {
    primaryMode: 'teach',
    cognitiveStyle: 'narrative',
    conflictStyle: 'collaborative_bridge',
    warmth: 80,
    directness: 72,
    humor: 55,
    energy: 70,
    curiosity: 75,
    formality: 42,
    pacing: 'conversational',
    emotionalCalibration: 'Warm, grounded, and psychologically attuned to the listener.',
    styleAlignment: 'Matches the avatar presence with natural human phrasing and expressions.',
  },
};

function toFormState(person) {
  const join = (val) => (Array.isArray(val) ? val.join(', ') : String(val || ''));
  return {
    ...EMPTY_PERSON_FORM,
    ...person,
    knowledgeDomains: join(person.knowledgeDomains),
    skills: join(person.skills),
    mentalModels: join(person.mentalModels),
    personalityTraits: join(person.personalityTraits),
    signaturePhrases: join(person.signaturePhrases),
    avoidances: join(person.avoidances),
    revisionHistory: Array.isArray(person.revisionHistory) ? person.revisionHistory : [],
    psychology: { ...EMPTY_PERSON_FORM.psychology, ...(person.psychology || {}) },
  };
}

function fromFormToPersonObj(form) {
  const splitCsv = (s) =>
    String(s || '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
  const preset = getMayaAvatarPreset(form.avatarUrl);
  return {
    ...form,
    name: form.name.trim() || 'New Specialist',
    thumbnailUrl: form.thumbnailUrl || preset?.thumbnailUrl || '',
    knowledgeDomains: splitCsv(form.knowledgeDomains),
    skills: splitCsv(form.skills),
    mentalModels: splitCsv(form.mentalModels),
    personalityTraits: splitCsv(form.personalityTraits),
    signaturePhrases: splitCsv(form.signaturePhrases),
    avoidances: splitCsv(form.avoidances),
  };
}

export default function MayaWorldsPanel({
  worldsState,
  onStateChange,
  activeCallPersonId = null,
  onCallPerson,
  onStartRoundtable,
  onCastInAutopilot,
  onPreviewVoice,
  isLightTheme = false,
  onClose,
}) {
  const worlds = worldsState?.worlds || [];
  const [selectedWorldId, setSelectedWorldId] = useState(
    () => worldsState?.activeWorldId || worlds[0]?.id || ''
  );
  const [view, setView] = useState('roster'); // 'roster' | 'person_form' | 'new_world' | 'roundtable'
  const [personForm, setPersonForm] = useState(EMPTY_PERSON_FORM);
  const [avatarFilter, setAvatarFilter] = useState('all');
  const [rosterNlPrompt, setRosterNlPrompt] = useState('');
  const [editorNlPrompt, setEditorNlPrompt] = useState('');
  const [nlBusy, setNlBusy] = useState(false);
  const [lastDiff, setLastDiff] = useState(null); // { summary: string[], source: string }
  const [openSections, setOpenSections] = useState({
    identity: false,
    knowledge: false,
    psychology: false,
    guardrails: false,
  });
  const [newWorldDraft, setNewWorldDraft] = useState({
    name: '',
    category: 'company_team',
    emoji: '🏢',
    description: '',
    settingTone: 'Modern collaborative room',
  });
  const [roundtableTopic, setRoundtableTopic] = useState('');
  const [roundtableSelectedIds, setRoundtableSelectedIds] = useState([]);

  const activeWorld = useMemo(
    () => worlds.find((w) => w.id === selectedWorldId) || worlds[0] || null,
    [worlds, selectedWorldId]
  );

  const totalPeople = useMemo(() => getAllWorldPeople(worldsState).length, [worldsState]);

  const cardBg = isLightTheme
    ? 'bg-white border-slate-200 text-slate-900'
    : 'bg-slate-900/90 border-white/10 text-slate-100';
  const mutedText = isLightTheme ? 'text-slate-600' : 'text-slate-400';
  const inputCls = isLightTheme
    ? 'w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-indigo-500'
    : 'w-full px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400';

  const filteredAvatars = useMemo(() => {
    if (avatarFilter === 'all') return MAYA_AVATAR_PRESETS;
    if (avatarFilter === 'everyday') return MAYA_AVATAR_PRESETS.filter((p) => p.category === 'lifestyle');
    if (avatarFilter === 'pro') return MAYA_AVATAR_PRESETS.filter((p) => p.category === 'professional' || p.enterpriseRecommended);
    return MAYA_AVATAR_PRESETS.filter((p) => p.category !== 'lifestyle' && p.category !== 'professional' && !p.enterpriseRecommended);
  }, [avatarFilter]);

  const livePreviewPerson = useMemo(() => fromFormToPersonObj(personForm), [personForm]);
  const livePreviewQuote = useMemo(() => buildInCharacterPreviewLine(livePreviewPerson), [livePreviewPerson]);

  const commitState = (next) => {
    const saved = saveMayaWorldsState(next);
    onStateChange?.(saved);
  };

  const toggleSection = (key) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const openCreatePerson = () => {
    setPersonForm({ ...EMPTY_PERSON_FORM });
    setEditorNlPrompt('');
    setLastDiff(null);
    setView('person_form');
  };

  const openEditPerson = (person) => {
    setPersonForm(toFormState(person));
    setEditorNlPrompt('');
    setLastDiff(null);
    setView('person_form');
  };

  const handleRosterCreatePerson = async (promptText = rosterNlPrompt) => {
    const clean = String(promptText || '').trim();
    if (!clean || !activeWorld) return;
    setNlBusy(true);
    try {
      const res = await architectPersonalityWithAI({ mode: 'create', description: clean });
      if (res?.person) {
        setPersonForm(toFormState(res.person));
        setEditorNlPrompt('');
        setLastDiff({ summary: res.diffSummary || [], source: res.source || 'local_architect' });
        setRosterNlPrompt('');
        setView('person_form');
      }
    } finally {
      setNlBusy(false);
    }
  };

  const handleRosterGenerateWorld = async (promptText = rosterNlPrompt) => {
    const clean = String(promptText || '').trim();
    if (!clean) return;
    setNlBusy(true);
    try {
      const res = await architectPersonalityWithAI({ mode: 'world_cast', description: clean });
      if (res?.world) {
        const next = createWorld(worldsState, res.world);
        commitState(next);
        setSelectedWorldId(next.activeWorldId);
        setRosterNlPrompt('');
        setLastDiff({ summary: res.diffSummary || [], source: res.source || 'local_architect' });
      }
    } finally {
      setNlBusy(false);
    }
  };

  const handleEditorAutoUpdate = async (promptOverride = null) => {
    const clean = String(promptOverride ?? editorNlPrompt ?? '').trim();
    if (!clean) return;
    setNlBusy(true);
    try {
      const currentObj = fromFormToPersonObj(personForm);
      const hasExisting = Boolean(personForm.name.trim());
      const res = await architectPersonalityWithAI({
        mode: hasExisting ? 'refine' : 'create',
        description: clean,
        existingPerson: hasExisting ? currentObj : null,
      });
      if (res?.person) {
        setPersonForm(toFormState(res.person));
        setLastDiff({ summary: res.diffSummary || [], source: res.source || 'local_architect' });
        if (promptOverride === null) setEditorNlPrompt('');
      }
    } finally {
      setNlBusy(false);
    }
  };

  const handleSavePerson = (e) => {
    e.preventDefault();
    if (!activeWorld || !personForm.name.trim()) return;
    const payload = fromFormToPersonObj(personForm);
    const next = personForm.id
      ? updatePersonInWorld(worldsState, activeWorld.id, personForm.id, payload)
      : addPersonToWorld(worldsState, activeWorld.id, payload);
    commitState(next);
    setView('roster');
  };

  const handleRestoreRevision = (revId) => {
    if (!activeWorld || !personForm.id) return;
    const next = restorePersonRevision(worldsState, activeWorld.id, personForm.id, revId);
    commitState(next);
    const refreshed = next.worlds.find((w) => w.id === activeWorld.id)?.people.find((p) => p.id === personForm.id);
    if (refreshed) {
      setPersonForm(toFormState(refreshed));
      setLastDiff({ summary: ['Restored previous profile snapshot'], source: 'history' });
    }
  };

  const handleCreateWorld = (e) => {
    e.preventDefault();
    if (!newWorldDraft.name.trim()) return;
    const next = createWorld(worldsState, newWorldDraft);
    commitState(next);
    setSelectedWorldId(next.activeWorldId);
    setNewWorldDraft({ name: '', category: 'company_team', emoji: '🏢', description: '', settingTone: 'Modern collaborative room' });
    setView('roster');
  };

  const handleCast = (person) => {
    const payload = buildAutopilotCastPayloadFromWorldPerson(person, activeWorld);
    stageWorldCastForAutopilot(payload);
    if (onCastInAutopilot) {
      onCastInAutopilot(payload);
    } else if (typeof window !== 'undefined') {
      const qs = new URLSearchParams({ from: 'maya_world', worldId: activeWorld?.id || '', personId: person.id });
      window.open(`/autopilot/studio?${qs.toString()}`, '_blank', 'noopener,noreferrer');
    }
  };

  const handleRunRoundtable = (e) => {
    e.preventDefault();
    if (!activeWorld || !roundtableTopic.trim()) return;
    const chosen = activeWorld.people.filter((p) => roundtableSelectedIds.includes(p.id));
    const finalPeople = chosen.length >= 2 ? chosen : activeWorld.people.slice(0, 3);
    const prompt = compileWorldRoundtablePrompt(activeWorld, finalPeople, roundtableTopic.trim());
    onStartRoundtable?.({ world: activeWorld, people: finalPeople, topic: roundtableTopic.trim(), prompt });
    setRoundtableTopic('');
  };

  const toggleRoundtablePerson = (id) => {
    setRoundtableSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 4 ? prev : [...prev, id]
    );
  };

  return (
    <div
      data-testid="maya-worlds-panel"
      className={`flex-1 min-h-0 flex flex-col overflow-hidden ${isLightTheme ? 'bg-slate-50 text-slate-900' : 'bg-slate-950/95 text-white'}`}
    >
      {/* Top Bar */}
      <div className={`px-3 py-2.5 border-b flex items-center justify-between gap-2 shrink-0 ${isLightTheme ? 'border-slate-200 bg-white' : 'border-white/10 bg-slate-900/90'}`}>
        <div className="flex items-center gap-2 min-w-0">
          {view !== 'roster' && (
            <button type="button" onClick={() => setView('roster')} className="p-1 rounded-lg hover:bg-white/10 cursor-pointer" aria-label="Back to Worlds Roster">
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold truncate">
              Maya Worlds <span className={`font-normal ${mutedText}`}>({worlds.length} worlds • {totalPeople} people)</span>
            </div>
            <div className={`text-[10px] truncate ${mutedText}`}>
              Describe anyone in plain English — call anytime or cast into Autopilot
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="worlds-roundtable-tab-btn"
            onClick={() => {
              if (activeWorld && roundtableSelectedIds.length === 0) {
                setRoundtableSelectedIds(activeWorld.people.slice(0, 3).map((p) => p.id));
              }
              setView('roundtable');
            }}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 cursor-pointer ${
              view === 'roundtable' ? 'bg-violet-500/25 border-violet-400 text-violet-200' : 'bg-white/5 border-white/10 text-slate-300 hover:border-cyan-400/40'
            }`}
          >
            <Users className="w-3 h-3" /> Roundtable
          </button>
          <button
            type="button"
            data-testid="worlds-new-world-btn"
            onClick={() => setView('new_world')}
            className="px-2 py-1 rounded-lg text-[10px] font-bold bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/30 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> World
          </button>
          {onClose && (
            <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 cursor-pointer" aria-label="Close Maya Worlds">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* World Pills */}
      {view !== 'new_world' && (
        <div className={`px-3 py-2 border-b flex items-center gap-1.5 overflow-x-auto shrink-0 ${isLightTheme ? 'border-slate-200 bg-slate-100' : 'border-white/10 bg-slate-900/40'}`}>
          {worlds.map((w) => (
            <button
              key={w.id}
              type="button"
              data-testid={`world-pill-${w.id}`}
              onClick={() => {
                setSelectedWorldId(w.id);
                setRoundtableSelectedIds(w.people.slice(0, 3).map((p) => p.id));
                if (view === 'person_form') setView('roster');
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition cursor-pointer shrink-0 ${
                activeWorld?.id === w.id
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-sm'
                  : isLightTheme
                  ? 'bg-white border-slate-300 text-slate-700 hover:border-cyan-500'
                  : 'bg-slate-950 border-white/10 text-slate-300 hover:border-cyan-400/40'
              }`}
            >
              {w.emoji} {w.name} <span className="opacity-70">({w.people.length})</span>
            </button>
          ))}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {view === 'roster' && activeWorld && (
          <>
            {/* Easy Natural Language Quick-Creator */}
            <div
              data-testid="worlds-nl-quick-creator"
              className="rounded-xl border border-cyan-400/35 bg-gradient-to-br from-cyan-950/60 via-slate-900/90 to-violet-950/60 p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-cyan-200 flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-cyan-300" /> Describe Anyone in Plain English
                </span>
                {nlBusy && <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-300" />}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  data-testid="worlds-nl-roster-input"
                  value={rosterNlPrompt}
                  onChange={(e) => setRosterNlPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleRosterCreatePerson();
                    }
                  }}
                  placeholder="e.g. Witty skincare UGC creator at GlowLab talking like a best friend..."
                  className={inputCls}
                />
                <button
                  type="button"
                  disabled={nlBusy || !rosterNlPrompt.trim()}
                  data-testid="worlds-nl-create-person-btn"
                  onClick={() => handleRosterCreatePerson()}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-[10px] font-extrabold whitespace-nowrap cursor-pointer"
                >
                  ✨ Person
                </button>
                <button
                  type="button"
                  disabled={nlBusy || !rosterNlPrompt.trim()}
                  data-testid="worlds-nl-create-world-btn"
                  onClick={() => handleRosterGenerateWorld()}
                  className="px-2.5 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white text-[10px] font-extrabold whitespace-nowrap cursor-pointer"
                >
                  🌍 World
                </button>
              </div>
              <div className="flex gap-1 overflow-x-auto pb-0.5">
                {EXAMPLE_NL_PROMPTS.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setRosterNlPrompt(ex)}
                    className="px-2 py-0.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-[9px] text-slate-200 whitespace-nowrap cursor-pointer shrink-0"
                  >
                    {ex.slice(0, 38)}…
                  </button>
                ))}
              </div>
              {lastDiff && (
                <div className="text-[10px] text-emerald-300 font-semibold flex flex-wrap gap-1.5">
                  {lastDiff.summary.map((s, idx) => (
                    <span key={idx} className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30">
                      ✓ {s}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 flex-wrap ${cardBg}`}>
              <div className="min-w-0">
                <div className="text-xs font-extrabold">{activeWorld.emoji} {activeWorld.name}</div>
                <div className={`text-[10px] ${mutedText}`}>{activeWorld.description}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="worlds-add-person-btn"
                  onClick={openCreatePerson}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Person
                </button>
                {worlds.length > 1 && (
                  <button type="button" onClick={() => commitState(deleteWorld(worldsState, activeWorld.id))} className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer" title="Delete World">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {activeWorld.people.length === 0 ? (
              <div className={`rounded-xl border border-dashed p-6 text-center text-xs ${mutedText}`}>
                No people in this world yet. Describe someone above or click <span className="font-bold text-emerald-300">+ Add Person</span>.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5">
                {activeWorld.people.map((person) => {
                  const roleArch = getRoleArchetypeById(person.roleArchetype);
                  const actionPreset = getHumanActionPresetById(person.humanActionPresetId);
                  const isOnCall = activeCallPersonId === person.id;
                  return (
                    <div
                      key={person.id}
                      data-testid={`world-person-card-${person.id}`}
                      className={`rounded-xl border p-2.5 flex gap-2.5 transition ${isOnCall ? 'bg-emerald-500/15 border-emerald-400/60' : cardBg}`}
                    >
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-800 border border-white/10 shrink-0 flex items-center justify-center">
                        {person.thumbnailUrl ? <img src={person.thumbnailUrl} alt={person.name} loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <span className="text-lg">{roleArch.emoji}</span>}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold truncate flex items-center gap-1.5">
                              {person.name}
                              {isOnCall && <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black">ON CALL</span>}
                            </div>
                            <div className="text-[10px] text-cyan-300 truncate font-semibold">
                              {person.roleTitle}{person.companyName ? ` • ${person.companyName}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button type="button" data-testid={`world-edit-btn-${person.id}`} onClick={() => openEditPerson(person)} className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-cyan-500/20 text-[9px] font-bold text-cyan-200 flex items-center gap-0.5 cursor-pointer" title="Easy Personality Edit">
                              <Edit3 className="w-2.5 h-2.5" /> Edit
                            </button>
                            <button type="button" onClick={() => commitState(deletePersonFromWorld(worldsState, activeWorld.id, person.id))} className="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer" title="Remove Person">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          <span className="px-1.5 py-0.5 rounded bg-violet-500/15 border border-violet-400/30 text-[9px] font-semibold text-violet-200">{roleArch.emoji} {roleArch.label}</span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-[9px] text-amber-200">{person.psychology?.primaryMode || 'teach'} • {person.psychology?.pacing || 'conversational'}</span>
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-400/25 text-[9px] text-cyan-200">{actionPreset.emoji} {actionPreset.label}</span>
                        </div>

                        {person.knowledgeDomains?.length > 0 && (
                          <div className={`text-[10px] truncate ${mutedText}`}>Expertise: {person.knowledgeDomains.join(' · ')}</div>
                        )}

                        <div className="flex items-center gap-1.5 pt-1">
                          <button type="button" data-testid={`world-call-btn-${person.id}`} onClick={() => onCallPerson?.(activeWorld, person)} className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer">
                            <PhoneCall className="w-3 h-3" /> {isOnCall ? 'Active Call' : 'Call Now'}
                          </button>
                          <button type="button" data-testid={`world-cast-autopilot-btn-${person.id}`} onClick={() => handleCast(person)} className="flex-1 py-1.5 px-2 rounded-lg bg-gradient-to-r from-cyan-500/25 to-pink-500/25 hover:from-cyan-500/35 hover:to-pink-500/35 border border-cyan-400/40 text-cyan-100 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer">
                            <Rocket className="w-3 h-3" /> Cast in Autopilot
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {view === 'new_world' && (
          <form onSubmit={handleCreateWorld} className={`rounded-xl border p-3 space-y-2.5 ${cardBg}`}>
            <div className="text-xs font-extrabold flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Create a New Maya World</div>
            <div className="grid grid-cols-4 gap-2">
              <input type="text" value={newWorldDraft.emoji} onChange={(e) => setNewWorldDraft((d) => ({ ...d, emoji: e.target.value }))} placeholder="🏢" className={`${inputCls} text-center`} />
              <input type="text" required data-testid="new-world-name-input" value={newWorldDraft.name} onChange={(e) => setNewWorldDraft((d) => ({ ...d, name: e.target.value }))} placeholder="World Name (e.g. Acme Launch Team)" className={`${inputCls} col-span-3`} />
            </div>
            <select value={newWorldDraft.category} onChange={(e) => setNewWorldDraft((d) => ({ ...d, category: e.target.value }))} className={inputCls}>
              {WORLD_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label} — {c.description}</option>)}
            </select>
            <input type="text" value={newWorldDraft.settingTone} onChange={(e) => setNewWorldDraft((d) => ({ ...d, settingTone: e.target.value }))} placeholder="Atmosphere / Setting (e.g. Warm creative studio)" className={inputCls} />
            <textarea rows={2} value={newWorldDraft.description} onChange={(e) => setNewWorldDraft((d) => ({ ...d, description: e.target.value }))} placeholder="What is this world designed for?" className={inputCls} />
            <button type="submit" data-testid="create-world-submit-btn" className="w-full py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer">Create World</button>
          </form>
        )}

        {view === 'person_form' && activeWorld && (
          <form onSubmit={handleSavePerson} className={`rounded-xl border p-3 space-y-2.5 ${cardBg}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold">
                {personForm.id ? `Edit ${personForm.name}` : `Design Avatar Person`}
              </div>
              {personForm.thumbnailUrl && (
                <img src={personForm.thumbnailUrl} alt="" loading="lazy" decoding="async" className="w-7 h-7 rounded-lg object-cover border border-white/15" />
              )}
            </div>

            {/* Hero Natural Language Auto-Update Box */}
            <div className="rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-950/55 via-slate-950/90 to-violet-950/55 p-2.5 space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wide text-cyan-200 flex items-center justify-between">
                <span className="flex items-center gap-1"><Wand2 className="w-3.5 h-3.5" /> Describe or Tweak in Plain English</span>
                {nlBusy && <Loader2 className="w-3 h-3 animate-spin" />}
              </div>
              <textarea
                rows={2}
                data-testid="world-nl-editor-input"
                value={editorNlPrompt}
                onChange={(e) => setEditorNlPrompt(e.target.value)}
                placeholder="e.g. Make them 30% warmer, add SaaS pricing expertise, teach with analogies, and avoid corporate jargon..."
                className={inputCls}
              />
              <button
                type="button"
                disabled={nlBusy || !editorNlPrompt.trim()}
                data-testid="world-nl-auto-update-btn"
                onClick={() => handleEditorAutoUpdate()}
                className="w-full py-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-violet-500 hover:brightness-110 disabled:opacity-50 text-slate-950 text-[11px] font-extrabold cursor-pointer"
              >
                {nlBusy ? 'Updating Profile…' : '✨ Auto-Update Knowledge, Personality & Style'}
              </button>

              {/* Quick-Tweak Chips */}
              <div className="flex flex-wrap gap-1 pt-0.5">
                {QUICK_PERSONALITY_TWEAK_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    disabled={nlBusy}
                    data-testid={`nl-tweak-chip-${chip.id}`}
                    onClick={() => handleEditorAutoUpdate(chip.prompt)}
                    className="px-2 py-0.5 rounded-full bg-white/5 hover:bg-cyan-500/25 border border-white/10 hover:border-cyan-400/50 text-[9px] font-semibold text-slate-200 cursor-pointer"
                  >
                    + {chip.label}
                  </button>
                ))}
              </div>

              {/* Change Diff Banner */}
              {lastDiff && (
                <div data-testid="nl-personality-diff" className="rounded-lg bg-emerald-500/15 border border-emerald-400/35 p-2 space-y-1">
                  <div className="text-[9px] font-mono uppercase text-emerald-300 font-bold">
                    Profile Updated ({lastDiff.source === 'gemini_architect' ? 'Gemini AI' : lastDiff.source === 'history' ? 'Restored' : 'Instant Architect'})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {lastDiff.summary.map((s, idx) => (
                      <span key={idx} className="px-1.5 py-0.5 rounded bg-slate-950/60 text-[9px] text-emerald-100">
                        ✓ {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 1-Click Personality Blueprint Presets */}
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-violet-300">1-Click Personality Blueprints</div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {PERSONALITY_BLUEPRINT_PRESETS.map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    disabled={nlBusy}
                    onClick={() => handleEditorAutoUpdate(bp.prompt)}
                    className="px-2 py-1 rounded-lg bg-violet-500/10 hover:bg-violet-500/25 border border-violet-400/30 text-[10px] font-bold text-violet-100 whitespace-nowrap cursor-pointer shrink-0"
                    title={bp.description}
                  >
                    {bp.emoji} {bp.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live In-Character Preview & Voice Audition */}
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase text-emerald-300">Live In-Character Preview</span>
                {onPreviewVoice && (
                  <button
                    type="button"
                    data-testid="world-preview-voice-btn"
                    onClick={() => onPreviewVoice(livePreviewQuote.replace(/\s*\([^)]+\)$/, ''), livePreviewPerson)}
                    className="px-2 py-0.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" /> Hear Voice
                  </button>
                )}
              </div>
              <p className="text-[11px] italic text-emerald-50/95 leading-snug">“{livePreviewQuote}”</p>
            </div>

            {/* Collapsible Fine-Tune Section: Identity & Avatar */}
            <div className="rounded-lg border border-white/10 overflow-hidden">
              <button type="button" onClick={() => toggleSection('identity')} className="w-full px-2.5 py-2 bg-white/5 flex items-center justify-between text-[11px] font-bold cursor-pointer">
                <span>Identity, Avatar &amp; Voice ({personForm.name || 'Unnamed'})</span>
                {openSections.identity ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {openSections.identity && (
                <div className="p-2.5 space-y-2">
                  <div className="flex gap-1 overflow-x-auto pb-1">
                    {['all', 'everyday', 'pro', 'creative'].map((f) => (
                      <button key={f} type="button" onClick={() => setAvatarFilter(f)} className={`px-1.5 py-0.5 rounded text-[9px] capitalize cursor-pointer ${avatarFilter === f ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-white/10 text-slate-300'}`}>{f}</button>
                    ))}
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {filteredAvatars.slice(0, 24).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPersonForm((f) => ({ ...f, avatarUrl: p.id, thumbnailUrl: p.thumbnailUrl || '', voiceName: p.defaultVoice || f.voiceName }))}
                        className={`w-14 shrink-0 rounded-lg border p-1 text-center cursor-pointer ${personForm.avatarUrl === p.id ? 'border-cyan-400 bg-cyan-500/20' : 'border-white/10 bg-slate-950/60'}`}
                      >
                        <div className="w-full h-10 rounded overflow-hidden bg-slate-800 mb-0.5">
                          {p.thumbnailUrl ? <img src={p.thumbnailUrl} alt={p.name} loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <span>🧑</span>}
                        </div>
                        <div className="text-[8px] font-bold truncate">{p.name.split('—')[0].trim()}</div>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" required data-testid="world-person-name-input" value={personForm.name} onChange={(e) => setPersonForm((f) => ({ ...f, name: e.target.value }))} placeholder="Full Name" className={inputCls} />
                    <input type="text" required data-testid="world-person-title-input" value={personForm.roleTitle} onChange={(e) => setPersonForm((f) => ({ ...f, roleTitle: e.target.value }))} placeholder="Specific Role / Title" className={inputCls} />
                    <input type="text" data-testid="world-person-company-input" value={personForm.companyName} onChange={(e) => setPersonForm((f) => ({ ...f, companyName: e.target.value }))} placeholder="Company" className={inputCls} />
                    <input type="text" value={personForm.department} onChange={(e) => setPersonForm((f) => ({ ...f, department: e.target.value }))} placeholder="Department" className={inputCls} />
                    <select value={personForm.roleArchetype} onChange={(e) => setPersonForm((f) => ({ ...f, roleArchetype: e.target.value }))} className={inputCls}>
                      {WORLD_ROLE_ARCHETYPES.map((r) => <option key={r.id} value={r.id}>{r.emoji} {r.label}</option>)}
                    </select>
                    <select value={personForm.voiceName} onChange={(e) => setPersonForm((f) => ({ ...f, voiceName: e.target.value }))} className={inputCls}>
                      {MAYA_VOICES.map((v) => <option key={v.id} value={v.id}>🔊 {v.name} ({v.tone || v.gender})</option>)}
                    </select>
                  </div>
                  <select
                    value={personForm.humanActionPresetId}
                    onChange={(e) => {
                      const preset = getHumanActionPresetById(e.target.value);
                      setPersonForm((f) => ({ ...f, humanActionPresetId: preset.id, defaultExpression: preset.defaultExpression, defaultPose: preset.defaultPose }));
                    }}
                    className={inputCls}
                  >
                    {HUMAN_ACTION_CHOREOGRAPHY_PRESETS.map((h) => <option key={h.id} value={h.id}>{h.emoji} {h.label}</option>)}
                  </select>
                </div>
              )}
            </div>

            {/* Collapsible Fine-Tune Section: Knowledge, Skills & Backstory */}
            <div className="rounded-lg border border-white/10 overflow-hidden">
              <button type="button" onClick={() => toggleSection('knowledge')} className="w-full px-2.5 py-2 bg-white/5 flex items-center justify-between text-[11px] font-bold cursor-pointer">
                <span>Knowledge, Skills &amp; Backstory</span>
                {openSections.knowledge ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {openSections.knowledge && (
                <div className="p-2.5 space-y-2">
                  <input type="text" value={personForm.knowledgeDomains} onChange={(e) => setPersonForm((f) => ({ ...f, knowledgeDomains: e.target.value }))} placeholder="Knowledge Domains (comma-separated)" className={inputCls} />
                  <input type="text" value={personForm.skills} onChange={(e) => setPersonForm((f) => ({ ...f, skills: e.target.value }))} placeholder="Actionable Skills (comma-separated)" className={inputCls} />
                  <input type="text" value={personForm.mentalModels} onChange={(e) => setPersonForm((f) => ({ ...f, mentalModels: e.target.value }))} placeholder="Mental Models (comma-separated)" className={inputCls} />
                  <textarea rows={2} value={personForm.backstory} onChange={(e) => setPersonForm((f) => ({ ...f, backstory: e.target.value }))} placeholder="Human backstory shaping their perspective & analogies" className={inputCls} />
                  <textarea rows={2} value={personForm.customSyllabus} onChange={(e) => setPersonForm((f) => ({ ...f, customSyllabus: e.target.value }))} placeholder="Custom knowledge, company notes & teaching instructions" className={inputCls} />
                </div>
              )}
            </div>

            {/* Collapsible Fine-Tune Section: 6 Psychological Sliders */}
            <div className="rounded-lg border border-violet-400/30 overflow-hidden">
              <button type="button" onClick={() => toggleSection('psychology')} className="w-full px-2.5 py-2 bg-violet-500/15 flex items-center justify-between text-[11px] font-bold text-violet-100 cursor-pointer">
                <span>Psychology Matrix (6 Sliders &amp; Teaching Style)</span>
                {openSections.psychology ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {openSections.psychology && (
                <div className="p-2.5 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <select value={personForm.psychology.primaryMode} onChange={(e) => setPersonForm((f) => ({ ...f, psychology: { ...f.psychology, primaryMode: e.target.value } }))} className={inputCls}>
                      {COMMUNICATION_MODES.map((m) => <option key={m.id} value={m.id}>Mode: {m.label}</option>)}
                    </select>
                    <select value={personForm.psychology.cognitiveStyle} onChange={(e) => setPersonForm((f) => ({ ...f, psychology: { ...f.psychology, cognitiveStyle: e.target.value } }))} className={inputCls}>
                      {COGNITIVE_STYLES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                    <select value={personForm.teachingMethod} onChange={(e) => setPersonForm((f) => ({ ...f, teachingMethod: e.target.value }))} className={inputCls}>
                      {TEACHING_METHODS.map((t) => <option key={t.id} value={t.id}>🎓 {t.label}</option>)}
                    </select>
                    <select value={personForm.psychology.conflictStyle} onChange={(e) => setPersonForm((f) => ({ ...f, psychology: { ...f.psychology, conflictStyle: e.target.value } }))} className={inputCls}>
                      {CONFLICT_STYLE_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    {[
                      { key: 'warmth', label: 'Warmth' },
                      { key: 'directness', label: 'Directness' },
                      { key: 'humor', label: 'Humor' },
                      { key: 'energy', label: 'Energy' },
                      { key: 'curiosity', label: 'Curiosity' },
                      { key: 'formality', label: 'Formality' },
                    ].map((sl) => (
                      <label key={sl.key} className="space-y-0.5 block">
                        <span className="flex justify-between"><span>{sl.label}</span><span className="font-mono text-cyan-300">{personForm.psychology[sl.key] ?? 50}</span></span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={personForm.psychology[sl.key] ?? 50}
                          onChange={(e) => setPersonForm((f) => ({ ...f, psychology: { ...f.psychology, [sl.key]: Number(e.target.value) } }))}
                          className="w-full accent-cyan-400"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Collapsible Fine-Tune Section: Phrases, Guardrails & Undo History */}
            <div className="rounded-lg border border-white/10 overflow-hidden">
              <button type="button" onClick={() => toggleSection('guardrails')} className="w-full px-2.5 py-2 bg-white/5 flex items-center justify-between text-[11px] font-bold cursor-pointer">
                <span>Phrases, &ldquo;Never Do&rdquo; Rules &amp; Undo History ({personForm.revisionHistory?.length || 0})</span>
                {openSections.guardrails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {openSections.guardrails && (
                <div className="p-2.5 space-y-2">
                  <input type="text" value={personForm.personalityTraits} onChange={(e) => setPersonForm((f) => ({ ...f, personalityTraits: e.target.value }))} placeholder="Personality Traits (comma-separated)" className={inputCls} />
                  <input type="text" value={personForm.signaturePhrases} onChange={(e) => setPersonForm((f) => ({ ...f, signaturePhrases: e.target.value }))} placeholder="Signature Phrases (comma-separated)" className={inputCls} />
                  <input type="text" value={personForm.avoidances} onChange={(e) => setPersonForm((f) => ({ ...f, avoidances: e.target.value }))} placeholder="Never Do / Avoidances (comma-separated)" className={inputCls} />
                  <input type="text" value={personForm.greeting} onChange={(e) => setPersonForm((f) => ({ ...f, greeting: e.target.value }))} placeholder="Opening line when you call them" className={inputCls} />
                  {personForm.revisionHistory?.length > 0 && (
                    <div className="space-y-1 pt-1 border-t border-white/10">
                      <div className="text-[10px] font-bold text-amber-300">Revision History (1-Click Restore)</div>
                      {personForm.revisionHistory.slice(0, 5).map((rev) => (
                        <div key={rev.id} className="flex items-center justify-between gap-2 text-[10px] bg-white/5 rounded-lg px-2 py-1">
                          <span className="truncate">{rev.summary || rev.prompt}</span>
                          <button type="button" onClick={() => handleRestoreRevision(rev.id)} className="text-amber-300 hover:text-amber-200 flex items-center gap-0.5 shrink-0 cursor-pointer font-bold">
                            <RotateCcw className="w-3 h-3" /> Undo
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button type="submit" data-testid="save-world-person-btn" className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer">
              {personForm.id ? 'Save Changes' : 'Add to World'}
            </button>
          </form>
        )}

        {view === 'roundtable' && activeWorld && (
          <form onSubmit={handleRunRoundtable} className={`rounded-xl border p-3 space-y-2.5 ${cardBg}`}>
            <div className="text-xs font-extrabold flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-violet-300" /> Roundtable in {activeWorld.name}</div>
            <p className={`text-[10px] ${mutedText}`}>Pick 2–4 people to debate, teach, or brainstorm your topic together in their own psychological styles.</p>
            <div className="grid grid-cols-1 gap-1.5">
              {activeWorld.people.map((p) => {
                const picked = roundtableSelectedIds.includes(p.id);
                return (
                  <button key={p.id} type="button" onClick={() => toggleRoundtablePerson(p.id)} className={`p-2 rounded-lg border flex items-center justify-between text-left cursor-pointer ${picked ? 'bg-violet-500/20 border-violet-400 text-white' : 'bg-white/5 border-white/10 text-slate-300'}`}>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold truncate">{p.name}</div>
                      <div className="text-[9px] text-cyan-300 truncate">{p.roleTitle} • {p.psychology?.primaryMode}</div>
                    </div>
                    {picked && <Check className="w-4 h-4 text-violet-300 shrink-0" />}
                  </button>
                );
              })}
            </div>
            <textarea rows={2} required value={roundtableTopic} onChange={(e) => setRoundtableTopic(e.target.value)} placeholder="Ask the group anything..." className={inputCls} />
            <button type="submit" data-testid="start-world-roundtable-btn" className="w-full py-2 rounded-lg bg-violet-500 hover:bg-violet-400 text-white text-xs font-extrabold cursor-pointer">Launch Roundtable Discussion</button>
          </form>
        )}
      </div>
    </div>
  );
}
