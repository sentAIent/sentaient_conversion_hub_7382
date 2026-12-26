import React, { useRef, useState } from 'react';
import {
  Download,
  Loader2,
  Lock,
  Mic,
  Palette,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { getAuthHeaders } from '../../utils/authToken';
import { useAutopilotAccess } from '../../utils/autopilotAccess';

const ARCHETYPE_OPTIONS = [
  { id: 'cinematic_action_poster', label: 'Cinematic Action Poster', polarity: 'CINEMA' },
  { id: 'game_hud_keyart', label: 'Game HUD Key Art', polarity: 'KEYART' },
  { id: 'editorial_magazine_cover', label: 'Editorial Magazine Cover', polarity: 'CINEMA' },
  { id: 'editorial_ivory_magazine', label: 'Editorial Ivory Magazine', polarity: 'LIGHT' },
  { id: 'swiss_color_flood', label: 'Swiss Color Flood', polarity: 'COLOR' },
  { id: 'sculptural_data_poster', label: 'Sculptural Data Poster', polarity: 'DARK' },
  { id: 'split_editorial_diptych', label: 'Split Editorial Diptych', polarity: 'HYBRID' },
  { id: 'monolith_hardware_frame', label: 'Monolith Hardware Frame', polarity: 'DARK' },
  { id: 'bold_manifesto_quote', label: 'Bold Manifesto Quote', polarity: 'LIGHT' },
  { id: 'comparison_vs_card', label: 'Comparison VS Card', polarity: 'LIGHT' },
  { id: 'bento_feature_grid', label: 'Bento Feature Grid', polarity: 'HYBRID' },
];

const VOICE_OPTIONS = ['Aoede', 'Charon', 'Fenrir', 'Kore', 'Puck', 'Leda'];

const ALERT_CHANNELS = [
  { id: 'telegram', label: 'Telegram' },
  { id: 'email', label: 'Email' },
  { id: 'sms', label: 'SMS' },
  { id: 'slack', label: 'Slack' },
  { id: 'discord', label: 'Discord' },
  { id: 'in_app', label: 'In-App' },
];

export default function AutopilotAdvancedControls({
  config,
  updateCreative,
  updatePublishing,
  onImportConfig,
  onNotify,
  activeSection = 'all',
  isAdmin: isAdminProp,
}) {
  const access = useAutopilotAccess();
  const isAdmin = isAdminProp ?? access.isAdmin;
  const fileRef = useRef(null);
  const [runSource, setRunSource] = useState('auto');
  const [runPlacements, setRunPlacements] = useState('auto');
  const [runDryRun, setRunDryRun] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [triggerResult, setTriggerResult] = useState(null);

  const cc = config.creativeControls || {};
  const pc = config.publishingControls || {};
  const showCreative = activeSection === 'all' || activeSection === 'creative';
  const showAutomation = activeSection === 'all' || activeSection === 'automation';

  const toggleArchetype = (id) => {
    const cur = Array.isArray(cc.enabledArchetypes) && cc.enabledArchetypes.length > 0
      ? cc.enabledArchetypes
      : ARCHETYPE_OPTIONS.map((a) => a.id);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    if (next.length === 0) return;
    updateCreative({ enabledArchetypes: next });
  };

  const toggleAlertChannel = (id) => {
    const cur = Array.isArray(pc.alertChannels) ? pc.alertChannels : ['telegram', 'email', 'sms'];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    if (next.length === 0) return;
    updatePublishing({ alertChannels: next });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `autopilot-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.({ type: 'ok', text: 'Exported full Autopilot configuration JSON.' });
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Invalid JSON object.');
      }
      onImportConfig?.(parsed);
      onNotify?.({ type: 'ok', text: `Imported "${file.name}" into draft — click Save Settings to persist live.` });
    } catch (err) {
      onNotify?.({ type: 'error', text: `Import failed: ${err.message}` });
    } finally {
      e.target.value = '';
    }
  };

  const handleTriggerNow = async () => {
    if (!isAdmin) return;
    setTriggering(true);
    setTriggerResult(null);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/autopilot-planner', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'trigger_publish_now',
          source: runSource,
          igPlacements: runPlacements,
          minScore: config.minQualityScore || 80,
          platforms: config.platforms || ['instagram', 'facebook', 'linkedin', 'telegram'],
          dryRun: runDryRun,
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.previewOnly) {
        setTriggerResult({
          kind: 'warn',
          text: data.message || 'Preview Mode blocks live runs until subscribed.',
        });
      } else if (data?.triggered) {
        setTriggerResult({
          kind: 'ok',
          text: `Dispatched live GitHub Actions run (${runSource}, ${runPlacements}${runDryRun ? ', dry-run' : ''}).`,
          url: data.workflowUrl,
        });
      } else {
        setTriggerResult({
          kind: 'warn',
          text: data?.hint || 'Direct GitHub trigger is not configured on this server.',
          cli: data?.cliCommand,
        });
      }
    } catch {
      setTriggerResult({ kind: 'error', text: 'Could not reach /api/autopilot-planner.' });
    } finally {
      setTriggering(false);
    }
  };

  return (
    <div className="space-y-5">
      {showCreative && (
        <section className="rounded-2xl bg-slate-900/90 border border-cyan-500/25 p-4 sm:p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-cyan-300">
              <Palette className="w-4 h-4" /> Creative Studio, Voice &amp; Copy Governance
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Fine-tune visual archetypes, carousel depth, Reel voiceover persona, AI creativity, hashtags, emojis, CTAs, and Visual QA gates.
            </p>
          </div>

          {/* Visual Archetypes */}
          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase text-slate-400">
              Enabled Visual Archetypes (Grid Anti-Repeat Rotation)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {ARCHETYPE_OPTIONS.map((arch) => {
                const list = Array.isArray(cc.enabledArchetypes) ? cc.enabledArchetypes : ARCHETYPE_OPTIONS.map((a) => a.id);
                const active = list.includes(arch.id);
                return (
                  <button
                    key={arch.id}
                    type="button"
                    onClick={() => toggleArchetype(arch.id)}
                    className={`px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-400/60 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'
                    }`}
                  >
                    <span className="text-xs font-bold">{active ? '✓ ' : ''}{arch.label}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-[9px] font-mono text-cyan-300 border border-slate-700">
                      {arch.polarity}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Layout, Format & Voice Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Default Post Format</span>
              <select
                value={cc.defaultPostFormat || 'auto'}
                onChange={(e) => updateCreative({ defaultPostFormat: e.target.value })}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option className="bg-slate-950 text-white" value="auto">Auto Rotate (All 6 Formats)</option>
                <option className="bg-slate-950 text-white" value="editorial_carousel">Editorial Carousel (4–5 Slides)</option>
                <option className="bg-slate-950 text-white" value="editorial_poster">Editorial Hero Poster</option>
                <option className="bg-slate-950 text-white" value="editorial_motion_reel">9:16 Motion Reel (Video)</option>
                <option className="bg-slate-950 text-white" value="product_demo_reel">9:16 Inside-App Demo Reel (Video)</option>
                <option className="bg-slate-950 text-white" value="data_stat_card">Data / Comparison Card</option>
                <option className="bg-slate-950 text-white" value="visual_bento_showcase">Visual Bento Grid Showcase</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Carousel Slides</span>
              <select
                value={Number(cc.carouselSlideCount || 5)}
                onChange={(e) => updateCreative({ carouselSlideCount: Number(e.target.value) })}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option className="bg-slate-950 text-white" value={3}>3 Slides (Concise)</option>
                <option className="bg-slate-950 text-white" value={4}>4 Slides (Balanced)</option>
                <option className="bg-slate-950 text-white" value={5}>5 Slides (Full Story)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <Mic className="w-3 h-3 text-cyan-300" /> Reel Voice Persona
              </span>
              <select
                value={cc.voicePersona || 'Aoede'}
                onChange={(e) => updateCreative({ voicePersona: e.target.value })}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option className="bg-slate-950 text-white" key={v} value={v}>{v}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Anti-Repeat Window</span>
              <input
                type="number"
                min={1}
                max={5}
                value={Number(cc.antiRepeatWindow || 3)}
                onChange={(e) => updateCreative({ antiRepeatWindow: Math.max(1, Math.min(5, Number(e.target.value) || 3)) })}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
              />
            </label>
          </div>

          {/* Copy Governance & AI Tuning */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Max Hashtags ({cc.maxHashtags ?? 4})</span>
              <input
                type="range"
                min={0}
                max={10}
                value={Number(cc.maxHashtags ?? 4)}
                onChange={(e) => updateCreative({ maxHashtags: Number(e.target.value) })}
                className="w-full accent-cyan-400"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">
                Creativity ({Number(cc.creativityTemperature ?? 0.45).toFixed(2)})
              </span>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={Number(cc.creativityTemperature ?? 0.45)}
                onChange={(e) => updateCreative({ creativityTemperature: Number(e.target.value) })}
                className="w-full accent-emerald-400"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Emoji Policy</span>
              <select
                value={cc.emojiPolicy || 'minimal'}
                onChange={(e) => updateCreative({ emojiPolicy: e.target.value })}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option className="bg-slate-950 text-white" value="none">None (Executive Clean)</option>
                <option className="bg-slate-950 text-white" value="minimal">Minimal (Curated Accents)</option>
                <option className="bg-slate-950 text-white" value="expressive">Expressive (Social Energy)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">CTA Style</span>
              <select
                value={cc.ctaStyle || 'brand_url'}
                onChange={(e) => updateCreative({ ctaStyle: e.target.value })}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option className="bg-slate-950 text-white" value="brand_url">Direct Brand URL</option>
                <option className="bg-slate-950 text-white" value="question_prompt">Question / Comment Prompt</option>
                <option className="bg-slate-950 text-white" value="save_and_share">Save &amp; Share Prompt</option>
                <option className="bg-slate-950 text-white" value="subtle">Subtle Editorial Close</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              { key: 'aiCreativeDirector', title: 'AI Creative Director (Gemini)', desc: 'Enable live LLM headline & slide crafting (off = deterministic only).' },
              { key: 'autoGenerateBackgrounds', title: 'Auto-Generate Unique AI Backdrops', desc: 'Generates fresh zero-text art per post (falls back to rotated brand gallery when quota is limited); logos stay locked.' },
              { key: 'includeReelVoiceover', title: 'Neural Reel Voiceover', desc: 'Synthesize spoken narration on 9:16 editorial motion Reels.' },
              { key: 'alternateLightDarkPolarity', title: 'Alternate Light / Dark Grid', desc: 'Prevents back-to-back dark thumbnails on Instagram profiles.' },
              { key: 'stripUnverifiedFreeClaims', title: 'Strip Unverified "Free" Claims', desc: 'Blocks generic "sign up free" wording unless explicitly authorized.' },
              { key: 'appendUtmTracking', title: 'Append UTM Tracking Links', desc: 'Tags outbound URLs with platform, brand, and campaign parameters.' },
              { key: 'autoRetryOnQaFail', title: 'Auto-Retry Alternate Layout on QA Fail', desc: 'Automatically re-renders with a clean alternate archetype if QA < min.' },
            ].map((item) => (
              <label
                key={item.key}
                className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 flex items-start gap-2.5 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={cc[item.key] !== false}
                  onChange={(e) => updateCreative({ [item.key]: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-cyan-400"
                />
                <span className="space-y-0.5">
                  <span className="block text-xs font-bold text-white">{item.title}</span>
                  <span className="block text-[10px] text-slate-400 leading-snug">{item.desc}</span>
                </span>
              </label>
            ))}
          </div>

          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-xs font-mono text-emerald-300 font-bold whitespace-nowrap">
              Visual QA Min Score: {Number(cc.visualQaMinScore ?? 88)}/100
            </span>
            <input
              type="range"
              min={70}
              max={98}
              value={Number(cc.visualQaMinScore ?? 88)}
              onChange={(e) => updateCreative({ visualQaMinScore: Number(e.target.value) })}
              className="flex-1 accent-emerald-400"
            />
          </div>
        </section>
      )}

      {showAutomation && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Publishing, Approval & Alerts */}
          <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-emerald-300">
              <ShieldCheck className="w-4 h-4" /> Publishing Policy, Transport &amp; Alerts
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Approval Policy</span>
                <select
                  value={pc.approvalMode || 'auto_publish'}
                  onChange={(e) => updatePublishing({ approvalMode: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option className="bg-slate-950 text-white" value="auto_publish">Auto-Publish on Schedule</option>
                  <option className="bg-slate-950 text-white" value="require_approval_all">Require Approval (All Posts)</option>
                  <option className="bg-slate-950 text-white" value="require_approval_new_only">Approve New Posts Only</option>
                  <option className="bg-slate-950 text-white" value="dry_run_only">Dry-Run Simulation Only</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Publisher Transport</span>
                <select
                  value={pc.publisherTransport || 'direct_first'}
                  onChange={(e) => updatePublishing({ publisherTransport: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option className="bg-slate-950 text-white" value="direct_first">Direct Official APIs First ($0)</option>
                  <option className="bg-slate-950 text-white" value="direct_only">Direct APIs Only (No Fallback)</option>
                  <option className="bg-slate-950 text-white" value="upload_post_only">Upload-Post Only</option>
                </select>
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-[10px] font-mono uppercase text-slate-400">Instagram Reel Grid Behavior</span>
                <select
                  value={pc.reelShareToFeedMode || 'auto_clean_grid'}
                  onChange={(e) => updatePublishing({ reelShareToFeedMode: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option className="bg-slate-950 text-white" value="auto_clean_grid">Clean Grid (Reels Tab When Post Enabled)</option>
                  <option className="bg-slate-950 text-white" value="always_share">Always Share Reel to Feed Grid</option>
                  <option className="bg-slate-950 text-white" value="reels_tab_only">Always Reels Tab Only</option>
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase text-slate-400">Notification &amp; Approval Alert Channels</span>
              <div className="flex flex-wrap gap-1.5">
                {ALERT_CHANNELS.map((ch) => {
                  const active = (pc.alertChannels || ['telegram', 'email', 'sms']).includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleAlertChannel(ch.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'
                      }`}
                    >
                      {active ? '✓ ' : ''}{ch.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { key: 'crosspostDefaultIgAccounts', label: 'Cross-post @sentaient.ai/.sai' },
                { key: 'autoRespondComments', label: 'Auto-Reply Comments' },
                { key: 'autoRunPerformanceEval', label: 'Auto Performance Evals' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 flex items-center gap-2 text-[11px] font-bold text-slate-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={pc[item.key] !== false}
                    onChange={(e) => updatePublishing({ [item.key]: e.target.checked })}
                    className="w-3.5 h-3.5 accent-emerald-400"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Instant Actions & Portability */}
          <section className="rounded-2xl bg-slate-900/90 border border-indigo-500/30 p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-indigo-300">
              <Sparkles className="w-4 h-4" /> Instant Run Control &amp; Config Backup
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Run Source</span>
                <select
                  value={runSource}
                  onChange={(e) => setRunSource(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option className="bg-slate-950 text-white" value="auto">Auto (Obeys Hybrid Mix)</option>
                  <option className="bg-slate-950 text-white" value="library">Top-Rated Library Item</option>
                  <option className="bg-slate-950 text-white" value="new">Fresh Brand-New Post</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">IG Placements Override</span>
                <select
                  value={runPlacements}
                  onChange={(e) => setRunPlacements(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option className="bg-slate-950 text-white" value="auto">Use Saved Setting</option>
                  <option className="bg-slate-950 text-white" value="post,story">Post + Story</option>
                  <option className="bg-slate-950 text-white" value="post,story,reel">All 3 (Post + Story + Reel)</option>
                  <option className="bg-slate-950 text-white" value="story,reel">Story + Reel</option>
                  <option className="bg-slate-950 text-white" value="post">Post Only</option>
                  <option className="bg-slate-950 text-white" value="story">Story Only</option>
                  <option className="bg-slate-950 text-white" value="reel">Reel Only</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={runDryRun}
                  onChange={(e) => setRunDryRun(e.target.checked)}
                  className="w-4 h-4 accent-cyan-400"
                />
                Dry-Run Simulation (No Live Post)
              </label>

              <button
                type="button"
                onClick={handleTriggerNow}
                disabled={!isAdmin || triggering}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-indigo-400 to-cyan-400 text-slate-950 hover:brightness-110 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {!isAdmin ? <Lock className="w-3.5 h-3.5" /> : triggering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : runDryRun ? <Play className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                {!isAdmin ? 'Admin Only — Publish Locked' : runDryRun ? 'Run Simulation Now' : 'Publish 1 Post Now'}
              </button>
            </div>

            {triggerResult && (
              <div
                className={`rounded-xl p-3 text-xs space-y-1.5 border ${
                  triggerResult.kind === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                    : triggerResult.kind === 'error'
                    ? 'bg-rose-500/10 border-rose-400/40 text-rose-200'
                    : 'bg-amber-500/10 border-amber-400/40 text-amber-200'
                }`}
              >
                <p>{triggerResult.text}</p>
                {triggerResult.url && (
                  <a href={triggerResult.url} target="_blank" rel="noreferrer" className="underline text-cyan-300 font-mono">
                    Open GitHub Actions Run →
                  </a>
                )}
                {triggerResult.cli && (
                  <pre className="p-2 rounded bg-slate-950 text-[10px] font-mono text-slate-300 overflow-x-auto">{triggerResult.cli}</pre>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-950 border border-slate-700 text-slate-200 hover:border-cyan-400/50 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export Full Config JSON
              </button>
              <button
                type="button"
                disabled={!isAdmin}
                onClick={() => fileRef.current?.click()}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-950 border border-slate-700 text-slate-200 hover:border-emerald-400/50 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAdmin ? <Upload className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />} Import Config JSON
              </button>
              <input ref={fileRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
