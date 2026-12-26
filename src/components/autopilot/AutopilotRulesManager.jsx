import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Lock,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  evaluateRulesClient,
  saveRulesConfigClient,
} from '../../services/autopilotPlannerApi';
import { useAutopilotAccess } from '../../utils/autopilotAccess';

const CATEGORIES = [
  { id: 'all', label: 'All Rules' },
  { id: 'hard_block', label: 'Hard Blocks' },
  { id: 'prompt_instruction', label: 'AI Instructions' },
  { id: 'visual_theme', label: 'Theme & Visual' },
  { id: 'data_grounding', label: 'Data & Facts' },
  { id: 'channel_boundary', label: 'Channel Limits' },
  { id: 'approval_routing', label: 'Approval Routing' },
];

const SEVERITY_COLORS = {
  critical: 'bg-rose-500/20 border-rose-400/40 text-rose-200',
  high: 'bg-amber-500/20 border-amber-400/40 text-amber-200',
  medium: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200',
  low: 'bg-slate-800 border-slate-700 text-slate-300',
};

export default function AutopilotRulesManager({
  rules = [],
  variableDefinitions = [],
  suggestionTemplates = [],
  brandProfiles = {},
  onUpdateRules,
  isAdmin: isAdminProp,
  onCreateMyBrand,
}) {
  const access = useAutopilotAccess();
  const isAdmin = isAdminProp ?? access.isAdmin;
  const isInternalBrand = access.isInternalBrand;

  const customBrandKeys = useMemo(
    () => Object.keys(brandProfiles).filter((k) => !isInternalBrand(brandProfiles[k] || k)),
    [brandProfiles, isInternalBrand]
  );

  const isRuleEditable = (rule) => {
    if (isAdmin) return true;
    if (rule?.ownerScope === 'client') return true;
    const brandCond = (rule?.conditions || []).find((c) => c.variable === 'brand');
    if (brandCond && brandCond.value && !isInternalBrand(String(Array.isArray(brandCond.value) ? brandCond.value[0] : brandCond.value))) {
      return true;
    }
    return false;
  };

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  // New / Custom Rule Builder State
  const [draftName, setDraftName] = useState('');
  const [draftCategory, setDraftCategory] = useState('prompt_instruction');
  const [draftSeverity, setDraftSeverity] = useState('high');
  const [draftPriority, setDraftPriority] = useState(85);
  const [draftConditions, setDraftConditions] = useState([
    { variable: 'brand', operator: 'eq', value: customBrandKeys[0] || (isAdmin ? 'sentaient' : '') },
  ]);
  const [draftInstruction, setDraftInstruction] = useState('');
  const [draftForbidden, setDraftForbidden] = useState('');
  const [draftDisclaimer, setDraftDisclaimer] = useState('');
  const [draftEscalate, setDraftEscalate] = useState(false);

  // Live Rule Sandbox Tester
  const brandKeys = Object.keys(brandProfiles);
  const [testBrand, setTestBrand] = useState(brandKeys[0] || 'sentaient');
  const [testPlatform, setTestPlatform] = useState('linkedin');
  const [testCopy, setTestCopy] = useState(
    'Sign up free today for guaranteed profits with SentAIent live in your browser!'
  );

  const persistRules = async (nextRules, msg) => {
    onUpdateRules(nextRules);
    setSaving(true);
    const res = await saveRulesConfigClient(nextRules, { isAdmin });
    setSaving(false);
    setStatusMsg(
      msg ||
        (res.persistedRemote
          ? 'Rules synced to Supabase & browser.'
          : isAdmin
          ? 'Rules saved locally (apply Supabase migration for remote sync).'
          : 'Your custom client brand rule was saved locally.')
    );
  };

  const handleToggleRule = (id) => {
    const target = rules.find((r) => r.id === id);
    if (!target || !isRuleEditable(target)) return;
    const next = rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
    persistRules(next, 'Rule status updated.');
  };

  const handleDeleteRule = (id) => {
    const target = rules.find((r) => r.id === id);
    if (!target || !isRuleEditable(target)) return;
    const next = rules.filter((r) => r.id !== id);
    persistRules(next, 'Rule removed.');
  };

  const handleAddTemplate = (tpl) => {
    if (!isAdmin && customBrandKeys.length === 0) {
      setStatusMsg('Create your own custom brand first to enable template rules for your brand.');
      return;
    }
    const scopedId = isAdmin ? tpl.id : `${tpl.id}_${customBrandKeys[0]}`;
    if (rules.some((r) => r.id === scopedId)) {
      setStatusMsg(`Template "${tpl.name}" is already in your active rules.`);
      return;
    }
    const baseConditions = Array.isArray(tpl.conditions) ? tpl.conditions : [];
    const nextConditions = isAdmin
      ? baseConditions
      : [
          { variable: 'brand', operator: 'eq', value: customBrandKeys[0] },
          ...baseConditions.filter((c) => c.variable !== 'brand'),
        ];
    const next = [
      {
        ...tpl,
        id: scopedId,
        ownerScope: isAdmin ? 'internal' : 'client',
        conditions: nextConditions,
        enabled: true,
        priority: 82,
      },
      ...rules,
    ];
    persistRules(next, isAdmin ? `Activated best-practice rule "${tpl.name}".` : `Activated "${tpl.name}" for your brand "${customBrandKeys[0]}".`);
  };

  const handleCreateRule = (e) => {
    e.preventDefault();
    if (!draftName.trim() || !draftInstruction.trim()) return;
    if (!isAdmin && customBrandKeys.length === 0) {
      setStatusMsg('Create your own custom brand first before adding rules.');
      return;
    }
    const finalConditions = isAdmin
      ? draftConditions.filter((c) => c.variable && c.value)
      : [
          { variable: 'brand', operator: 'eq', value: customBrandKeys[0] },
          ...draftConditions.filter((c) => c.variable && c.variable !== 'brand' && c.value),
        ];
    const newRule = {
      id: `rule_custom_${Date.now().toString(36)}`,
      ownerScope: isAdmin ? 'internal' : 'client',
      name: draftName.trim(),
      description: `Custom conditional rule for ${finalConditions.map((c) => `${c.variable} ${c.operator} ${c.value}`).join(' & ')}`,
      category: draftCategory,
      severity: draftSeverity,
      enabled: true,
      priority: Number(draftPriority) || 85,
      conditions: finalConditions,
      actions: {
        promptInstruction: draftInstruction.trim(),
        forbiddenTerms: draftForbidden
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        requiredDisclaimer: draftDisclaimer.trim() || undefined,
        escalateApproval: draftEscalate,
      },
    };
    persistRules([newRule, ...rules], `Created rule "${newRule.name}".`);
    setDraftName('');
    setDraftInstruction('');
    setDraftForbidden('');
    setDraftDisclaimer('');
  };

  const filteredRules = useMemo(() => {
    return rules.filter((r) => categoryFilter === 'all' || r.category === categoryFilter);
  }, [rules, categoryFilter]);

  const sandboxResult = useMemo(() => {
    return evaluateRulesClient({
      rules,
      brandProfile: brandProfiles[testBrand] || null,
      context: { brand: testBrand, platform: testPlatform },
      draftText: testCopy,
    });
  }, [rules, brandProfiles, testBrand, testPlatform, testCopy]);

  return (
    <div className="space-y-6">
      {/* Header + Category Pills */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase">
              <ShieldCheck className="w-4 h-4" /> AI Content Governance &amp; Conditional Rules Engine
            </div>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              Rules, Instructions &amp; Variable Conditions ({rules.filter((r) => r.enabled).length}/{rules.length} Active)
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryFilter(c.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  categoryFilter === c.id
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {statusMsg && (
          <div className="text-xs text-emerald-300 flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="w-4 h-4" /> {saving ? 'Saving...' : statusMsg}
          </div>
        )}

        {!isAdmin && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              SentAIent&apos;s global rules are read-only demo data. You can create and manage custom rules scoped to your own brand(s).
            </span>
            {customBrandKeys.length === 0 && onCreateMyBrand && (
              <button
                type="button"
                onClick={onCreateMyBrand}
                className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-100 font-bold cursor-pointer"
              >
                + Create My Brand to Add Rules
              </button>
            )}
          </div>
        )}

        {/* Active Rules Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filteredRules.map((rule) => {
            const editable = isRuleEditable(rule);
            return (
            <div
              key={rule.id}
              className={`rounded-2xl p-4 border transition space-y-2.5 ${
                rule.enabled
                  ? 'bg-slate-950/90 border-slate-700'
                  : 'bg-slate-950/40 border-slate-800/60 opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border ${SEVERITY_COLORS[rule.severity] || SEVERITY_COLORS.medium}`}>
                      {rule.severity}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-mono text-slate-300">
                      {rule.category} • P{rule.priority || 50}
                    </span>
                    {!editable && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300 inline-flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" /> Demo (Read-Only)
                      </span>
                    )}
                    {rule.actions?.escalateApproval && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-[10px] font-mono text-amber-200">
                        Triggers Approval
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-extrabold text-white">{rule.name}</h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={!editable}
                    onClick={() => handleToggleRule(rule.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      rule.enabled
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {rule.enabled ? 'Enabled' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    disabled={!editable}
                    onClick={() => handleDeleteRule(rule.id)}
                    aria-label="Delete rule"
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-800 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {rule.description && <p className="text-xs text-slate-400">{rule.description}</p>}

              <div className="flex flex-wrap gap-1.5">
                {(rule.conditions || []).map((c, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-400/35 text-[11px] font-mono text-indigo-200"
                  >
                    IF {c.variable} {c.operator} {Array.isArray(c.value) ? c.value.join(', ') : c.value}
                  </span>
                ))}
              </div>

              {rule.actions?.promptInstruction && (
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-200">
                  <span className="font-mono text-[10px] text-cyan-300 uppercase block mb-0.5">Instruction</span>
                  {rule.actions.promptInstruction}
                </div>
              )}

              {(rule.actions?.forbiddenTerms?.length > 0 || rule.actions?.requiredDisclaimer) && (
                <div className="text-[11px] text-slate-400 space-y-1">
                  {rule.actions?.forbiddenTerms?.length > 0 && (
                    <div>
                      Blocked phrases:{' '}
                      <span className="text-rose-300">{rule.actions.forbiddenTerms.join(', ')}</span>
                    </div>
                  )}
                  {rule.actions?.requiredDisclaimer && (
                    <div>
                      Auto-disclaimer:{' '}
                      <span className="text-emerald-300">{rule.actions.requiredDisclaimer}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
            );
          })}
        </div>
      </section>

      {/* Create Conditional Rule + Best-Practice Suggestion Templates */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <form
          onSubmit={handleCreateRule}
          className="xl:col-span-7 rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase">
            <Sliders className="w-4 h-4" /> Add Custom Variable-Condition Rule
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="sm:col-span-2 space-y-1">
              <span className="text-slate-300 font-semibold block">Rule Name</span>
              <input
                type="text"
                required
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="e.g., Client Q1 Promo Pricing Verification"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Severity</span>
              <select
                value={draftSeverity}
                onChange={(e) => setDraftSeverity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Category</span>
              <select
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Priority (1-100)</span>
              <input
                type="number"
                min={1}
                max={100}
                value={draftPriority}
                onChange={(e) => setDraftPriority(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
          </div>

          {/* Condition Builder */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-indigo-300 uppercase">IF Variable Conditions (AND)</span>
              <button
                type="button"
                onClick={() =>
                  setDraftConditions((prev) => [
                    ...prev,
                    { variable: 'platform', operator: 'eq', value: 'linkedin' },
                  ])
                }
                className="px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Condition
              </button>
            </div>

            {draftConditions.map((cond, idx) => {
              const varMeta = variableDefinitions.find((v) => v.key === cond.variable);
              return (
                <div key={idx} className="grid grid-cols-12 gap-2 text-xs">
                  <select
                    value={cond.variable}
                    onChange={(e) =>
                      setDraftConditions((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, variable: e.target.value } : c))
                      )
                    }
                    className="col-span-5 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    {variableDefinitions.map((v) => (
                      <option key={v.key} value={v.key}>
                        {v.label} ({v.key})
                      </option>
                    ))}
                  </select>

                  <select
                    value={cond.operator}
                    onChange={(e) =>
                      setDraftConditions((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, operator: e.target.value } : c))
                      )
                    }
                    className="col-span-3 px-2 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                  >
                    {['eq', 'neq', 'in', 'not_in', 'contains'].map((op) => (
                      <option key={op} value={op}>
                        {op}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={Array.isArray(cond.value) ? cond.value.join(',') : cond.value}
                    onChange={(e) =>
                      setDraftConditions((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, value: e.target.value } : c))
                      )
                    }
                    placeholder={varMeta?.options?.slice(0, 3).join(', ') || 'value'}
                    className="col-span-3 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />

                  <button
                    type="button"
                    onClick={() => setDraftConditions((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>

          <label className="space-y-1 text-xs block">
            <span className="text-slate-300 font-semibold block">THEN AI Instruction / Enforcement</span>
            <textarea
              required
              rows={2}
              value={draftInstruction}
              onChange={(e) => setDraftInstruction(e.target.value)}
              placeholder="Write exact rule for AI generation and compliance checks..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Forbidden Phrases (comma-separated)</span>
              <input
                type="text"
                value={draftForbidden}
                onChange={(e) => setDraftForbidden(e.target.value)}
                placeholder="sign up free, guaranteed win"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Required Auto-Disclaimer (optional)</span>
              <input
                type="text"
                value={draftDisclaimer}
                onChange={(e) => setDraftDisclaimer(e.target.value)}
                placeholder="Informational insights only."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={draftEscalate}
                onChange={(e) => setDraftEscalate(e.target.checked)}
                className="rounded border-slate-600 bg-slate-950"
              />
              Require Human / Client Approval when rule triggers
            </label>
            <button
              type="submit"
              disabled={!isAdmin && customBrandKeys.length === 0}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {!isAdmin && customBrandKeys.length === 0 ? 'Create Your Brand First' : '+ Add Rule & Save'}
            </button>
          </div>
        </form>

        {/* Suggested Best-Practice Templates + Interactive Rule Sandbox */}
        <div className="xl:col-span-5 space-y-5">
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300 uppercase">
              <Sparkles className="w-4 h-4" /> Suggested Best-Practice Rules (1-Click Add)
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {suggestionTemplates.map((tpl) => {
                const installed = rules.some((r) => r.id === tpl.id);
                return (
                  <div
                    key={tpl.id}
                    className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="font-bold text-white">{tpl.name}</div>
                      <div className="text-slate-400 text-[11px]">{tpl.description}</div>
                    </div>
                    <button
                      type="button"
                      disabled={installed}
                      onClick={() => handleAddTemplate(tpl)}
                      className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-bold shrink-0 cursor-pointer disabled:opacity-40"
                    >
                      {installed ? 'Active' : '+ Enable'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Compliance Sandbox */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-300 uppercase">
              <FlaskConical className="w-4 h-4" /> Live Rule Compliance Sandbox
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <select
                value={testBrand}
                onChange={(e) => setTestBrand(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                {brandKeys.map((k) => (
                  <option key={k} value={k}>
                    {brandProfiles[k]?.name || k}
                  </option>
                ))}
              </select>
              <select
                value={testPlatform}
                onChange={(e) => setTestPlatform(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                {['linkedin', 'instagram', 'facebook', 'youtube', 'x'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              value={testCopy}
              onChange={(e) => setTestCopy(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            />

            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-cyan-300">
                  Matched Rules: {sandboxResult.matchedRules.length}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    sandboxResult.violations.length > 0
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {sandboxResult.violations.length > 0
                    ? `${sandboxResult.violations.length} Violations Found`
                    : 'Compliant'}
                </span>
              </div>
              {sandboxResult.violations.length > 0 && (
                <div className="flex items-start gap-1.5 text-rose-300 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    Blocked phrases: {sandboxResult.violations.map((v) => `"${v.term}"`).join(', ')}
                  </span>
                </div>
              )}
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-400 block">
                  Sanitized &amp; Disclaimer Output
                </span>
                <p className="text-slate-200 whitespace-pre-wrap mt-0.5">{sandboxResult.sanitizedText}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
