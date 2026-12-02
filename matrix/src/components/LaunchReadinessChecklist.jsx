import React, { useState, useEffect, useRef } from 'react';
import {
    ClipboardCheck,
    RefreshCw,
    Download,
    CheckCircle2,
    XCircle,
    Layers,
    Globe,
    Smartphone,
    ShieldCheck,
    Trophy,
    ChevronDown,
    Building2,
    Plus,
    CheckSquare,
    GitBranch,
    HardDrive,
    Settings2,
    ArrowUpDown,
    Copy,
    Check,
    Wrench,
    Sparkles,
} from 'lucide-react';
import { useDynamicPaneHeight } from '../hooks/useDynamicPaneHeight';

function StatusBar({ percentage }) {
    const color =
        percentage >= 80
            ? 'bg-emerald-500'
            : percentage >= 50
            ? 'bg-amber-500'
            : 'bg-red-500';
    return (
        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
                className={`h-full ${color} transition-all duration-500`}
                style={{ width: `${Math.max(0, Math.min(100, percentage))}%` }}
            />
        </div>
    );
}

const INITIAL_SENTAIENT_TARGETS = [
    { id: 'sentaient-web', name: 'sentaient.com (Main WebApp / Website / 3D Hub)', shortName: 'sentaient.com', dir: '.', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: '.', type: 'Flagship Web + Mobile' },
    { id: 'matrix', name: 'Matrix (Autonomous Engineering Lab)', shortName: 'Matrix', dir: 'matrix', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'matrix', type: 'WebApp / AI Dev Lab' },
    { id: 'autopilot', name: 'AutoPilot (Marketing Studio — Web + Mobile)', shortName: 'AutoPilot', dir: 'autopilot', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'autopilot', type: 'Web + Mobile Suite' },
    { id: 'fantasy-quant', name: 'FantasyQuant (Sports Quant — Web + Mobile)', shortName: 'FantasyQuant', dir: 'fantasy-quant', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'fantasy-quant', type: 'Web + Mobile Suite' },
    { id: 'pyramid', name: 'Pyramid (Autonomous Profit Engine)', shortName: 'Pyramid', dir: 'pyramid', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'pyramid', type: 'AI Executive App' },
    { id: 'liquid', name: 'Liquid (Autonomous Accounting, Tax & Crypto)', shortName: 'Liquid', dir: 'finance_app', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'finance_app', type: 'FinTech + Web3 App' },
    { id: 'contango', name: 'Contango (Algorithmic Trading & Quant)', shortName: 'Contango', dir: 'lim_clone', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'lim_clone', type: 'Quant Trading Suite' },
    { id: 'icebreaker', name: 'Icebreaker (Social & Merchant Suite)', shortName: 'Icebreaker', dir: 'icebreaker', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'icebreaker', type: 'Web + Mobile Suite' },
    { id: 'maya', name: 'Maya (Empathetic AI Avatar)', shortName: 'Maya', dir: 'maya', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'maya', type: 'AI Companion' },
    { id: 'legaleagle', name: 'Legal Eagle (AI Contract Defense)', shortName: 'Legal Eagle', dir: 'legaleagle', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'legaleagle', type: 'LegalTech App' },
    { id: 'lightspeed', name: 'LightSpeed (Autonomous AI CTO & Cloud)', shortName: 'LightSpeed', dir: 'lightspeed', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'lightspeed', type: 'Cloud / Infra App' },
    { id: 'sphinx', name: 'Sphinx (Global Threat & Asset Intel)', shortName: 'Sphinx', dir: 'sphinx', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'sphinx', type: 'Security / Intel App' },
    { id: 'elevate', name: 'Elevate (3D Freeride Snowboard & Mountain)', shortName: 'Elevate', dir: 'snowboarders-paradise', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'snowboarders-paradise', type: '3D Sports + Companion' },
    { id: 'mindwave', name: 'MindWave (Brainwave & Sound Healing)', shortName: 'MindWave', dir: 'mindwave', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'mindwave', type: 'Wellness + Audio App' },
    { id: 'interstellar', name: 'Interstellar (Galactic Strategy Game)', shortName: 'Interstellar', dir: 'interstellar', githubRepo: 'sentAIent/sentaient_conversion_hub_7382', githubSubdir: 'interstellar', type: '3D WebGL Game' },
];

export default function LaunchReadinessChecklist({ activeClient, onClientChange, onOpenGitForensics, onOpenCompetitiveAnalysis }) {
    const [clients, setClients] = useState([
        { id: 'sentaient', name: 'sentAIent', domain: 'sentaient.com', targetCount: INITIAL_SENTAIENT_TARGETS.length, targets: INITIAL_SENTAIENT_TARGETS },
    ]);
    const [clientId, setClientId] = useState(activeClient?.id || 'sentaient');
    const [scanSource, setScanSource] = useState('github'); // 'github' | 'local'
    const [githubStatus, setGithubStatus] = useState(null);
    const [showGithubModal, setShowGithubModal] = useState(false);
    const [ghTokenInput, setGhTokenInput] = useState('');
    const [ghOrgInput, setGhOrgInput] = useState('sentAIent');
    const [importUnmatchedRepos, setImportUnmatchedRepos] = useState(false);
    const [isSyncingGithub, setIsSyncingGithub] = useState(false);
    const [editingTargetRepo, setEditingTargetRepo] = useState(false);
    const [targetRepoDraft, setTargetRepoDraft] = useState({ githubRepo: '', githubSubdir: '.', githubBranch: '', dir: '' });
    const [portfolio, setPortfolio] = useState(null);
    const [selectedAppId, setSelectedAppId] = useState('matrix');
    const [appSortBy, setAppSortBy] = useState('default');
    const rightChecklistPaneRef = useRef(null);
    const splitPaneRef = useRef(null);
    const [checkedScanIds, setCheckedScanIds] = useState(() => INITIAL_SENTAIENT_TARGETS.map((t) => t.id));
    const [scanDropdownOpen, setScanDropdownOpen] = useState(false);
    const [showClientModal, setShowClientModal] = useState(false);
    const [newClientForm, setNewClientForm] = useState({ name: '', domain: '', githubOrg: '', initialDir: '.' });
    const [newAppForm, setNewAppForm] = useState({ name: '', githubRepo: '', dir: '.', type: 'Web + Mobile App', benchmarkCategory: 'sentaient-web' });
    const [showMissingOnly, setShowMissingOnly] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [lastScanSummary, setLastScanSummary] = useState(null);
    const [error, setError] = useState(null);
    const [copiedKey, setCopiedKey] = useState(null);
    const [isAutoFixing, setIsAutoFixing] = useState(false);
    const [autoFixReport, setAutoFixReport] = useState(null);
    const [isBatchFixing, setIsBatchFixing] = useState(false);
    const [batchFixReport, setBatchFixReport] = useState(null);
    const [isCreatingPr, setIsCreatingPr] = useState(false);
    const [prReport, setPrReport] = useState(null);
    const splitPaneStyle = useDynamicPaneHeight(
        splitPaneRef,
        { breakpoint: 1280, minHeight: 380, bottomGap: 24 },
        [portfolio?.apps?.length, showGithubModal, showClientModal, autoFixReport, batchFixReport, prReport, error]
    );

    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setScanDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const fetchClientsList = async () => {
        try {
            const res = await fetch('/api/matrix/clients');
            if (!res.ok) return;
            const data = await res.json();
            if (Array.isArray(data.clients) && data.clients.length > 0) {
                setClients(data.clients);
            }
        } catch {}
    };

    const fetchGithubStatus = async () => {
        try {
            const res = await fetch('/api/matrix/github/status');
            if (res.ok) setGithubStatus(await res.json());
        } catch {}
    };

    const runEvaluation = async ({ overrideClientId, targetIds = null, overrideScanSource = null } = {}) => {
        const effectiveClientId = overrideClientId || clientId;
        const effectiveSource = overrideScanSource || scanSource;
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/evaluate-portfolio', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientId: effectiveClientId,
                    targetIds: Array.isArray(targetIds) && targetIds.length > 0 ? targetIds : null,
                    scanSource: effectiveSource,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

            setPortfolio((prev) => {
                // If partial re-scan on the same client, merge updated apps into existing state
                if (prev && prev.clientId === data.clientId && data.isPartialScan && Array.isArray(prev.apps)) {
                    const updatedMap = new Map(data.apps.map((a) => [a.id, a]));
                    const mergedApps = prev.apps.map((existing) => updatedMap.get(existing.id) || existing);
                    // Append any newly registered apps not previously in prev.apps
                    for (const incoming of data.apps) {
                        if (!mergedApps.some((m) => m.id === incoming.id)) {
                            mergedApps.push(incoming);
                        }
                    }
                    const avg = mergedApps.length > 0
                        ? Math.round(mergedApps.reduce((s, a) => s + a.overallPercentage, 0) / mergedApps.length)
                        : 0;
                    return {
                        ...data,
                        apps: mergedApps,
                        averagePercentage: avg,
                    };
                }
                return data;
            });

            if (onClientChange && data.clientName) {
                onClientChange({
                    id: data.clientId,
                    name: data.clientName,
                    domain: data.clientDomain,
                });
            }

            // Initialize checkbox selection on first load or client switch
            if (!targetIds && Array.isArray(data.availableTargets)) {
                const allIds = data.availableTargets.map((t) => t.id);
                setCheckedScanIds(allIds);
                if (!data.apps.some((a) => a.id === selectedAppId) && data.apps[0]) {
                    setSelectedAppId(data.apps[0].id);
                }
            }

            const srcLabel = effectiveSource === 'github' ? 'GitHub' : 'Local Disk';
            setLastScanSummary(
                targetIds && targetIds.length < (data.totalTargets || data.apps.length)
                    ? `${srcLabel}: Re-scanned ${data.apps.length} target${data.apps.length === 1 ? '' : 's'} at ${new Date(data.evaluatedAt).toLocaleTimeString()}`
                    : `${srcLabel}: Scanned all ${data.apps.length} ${data.clientName} targets at ${new Date(data.evaluatedAt).toLocaleTimeString()}`
            );
        } catch (err) {
            setError(`Matrix Backend unreachable (${err.message}). Start it via: npm run matrix:server`);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchClientsList();
        fetchGithubStatus();
        runEvaluation({ overrideClientId: clientId, overrideScanSource: scanSource });
    }, []);

    const handleToggleScanSource = (nextSource) => {
        if (nextSource === scanSource) return;
        setScanSource(nextSource);
        runEvaluation({ overrideClientId: clientId, targetIds: checkedScanIds, overrideScanSource: nextSource });
    };

    const handleSaveGithubToken = async (e) => {
        e.preventDefault();
        setIsSyncingGithub(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/github/credentials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: ghTokenInput }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Invalid GitHub token');
            setGithubStatus((prev) => ({ ...(prev || {}), ...data }));
            setGhTokenInput('');
            setLastScanSummary(`Connected GitHub API Token (@${data.apiUser})`);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsSyncingGithub(false);
        }
    };

    const handleDiscoverGithubRepos = async () => {
        setIsSyncingGithub(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/github/discover', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    orgOrUser: ghOrgInput || 'sentAIent',
                    clientId,
                    importUnmatched: importUnmatchedRepos,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'GitHub discovery failed');
            await fetchClientsList();
            setLastScanSummary(
                `Discovered ${data.repos?.length || 0} GitHub repos (${data.matchedCount} matched standalone app repos${data.importedCount ? `, ${data.importedCount} imported` : ''})`
            );
            setShowGithubModal(false);
            await runEvaluation({ overrideClientId: clientId, targetIds: checkedScanIds, overrideScanSource: 'github' });
        } catch (err) {
            setError(err.message);
        } finally {
            setIsSyncingGithub(false);
        }
    };

    const handleAttestCheck = async (targetId, attestationKey, status) => {
        let reason = '';
        if (status === 'na') {
            reason = window.prompt('One-line N/A reason (required by Store Compliance Playbook):', 'N/A. web-only or not applicable to this app');
            if (!reason || !reason.trim()) return;
        }
        try {
            const res = await fetch('/api/matrix/readiness/attest', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientId,
                    targetId,
                    checks: { [attestationKey]: { status, reason } },
                }),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            await runEvaluation({ overrideClientId: clientId, targetIds: [targetId] });
        } catch (err) {
            setError(`Attestation save failed: ${err.message}`);
        }
    };

    const handleRunTierAAutoFix = async (targetId, dryRun = true) => {
        if (!targetId) return;
        setIsAutoFixing(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/readiness/autofix', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clientId, targetId, dryRun }),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
                throw new Error(data.error || `HTTP ${res.status}`);
            }
            setAutoFixReport(data);
            if (!dryRun) {
                await runEvaluation({ overrideClientId: clientId, targetIds: [targetId] });
            }
        } catch (err) {
            setError(`Tier A auto-fix failed: ${err.message}`);
        } finally {
            setIsAutoFixing(false);
        }
    };

    const handleBatchAutoFix = async (dryRun = true) => {
        setIsBatchFixing(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/readiness/autofix-batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientId,
                    targetIds: checkedScanIds.length > 0 ? checkedScanIds : undefined,
                    dryRun,
                }),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
                throw new Error(data.error || `HTTP ${res.status}`);
            }
            setBatchFixReport(data);
            if (!dryRun) {
                await runEvaluation({
                    overrideClientId: clientId,
                    targetIds: checkedScanIds.length > 0 ? checkedScanIds : undefined,
                });
            }
        } catch (err) {
            setError(`Batch Tier A auto-fix failed: ${err.message}`);
        } finally {
            setIsBatchFixing(false);
        }
    };

    const handleTierAGitHubPR = async (targetId, dryRun = true) => {
        if (!targetId) return;
        setIsCreatingPr(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/readiness/autofix-pr', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clientId, targetId, dryRun }),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
                throw new Error(data.error || `HTTP ${res.status}`);
            }
            setPrReport(data);
        } catch (err) {
            setError(`GitHub PR (Tier A) failed: ${err.message}`);
        } finally {
            setIsCreatingPr(false);
        }
    };

    const buildAgentFixPrompt = (targetApp = activeApp) => {
        if (!targetApp) return '';
        const codeGaps = [];
        const consoleGaps = [];
        for (const sec of targetApp.sections || []) {
            const missing = (sec.items || []).filter((i) => !i.done);
            if (missing.length === 0) continue;
            const codeItems = missing.filter((i) => !i.attestationKey);
            const attestItems = missing.filter((i) => Boolean(i.attestationKey));
            if (codeItems.length > 0) {
                codeGaps.push(`### ${sec.title}\n${codeItems.map((i) => `- [ ] **${i.label}** — ${i.detail}${i.hint ? ` (Hint: ${i.hint})` : ''}`).join('\n')}`);
            }
            if (attestItems.length > 0) {
                consoleGaps.push(...attestItems.map((i) => `- [ ] **${i.label}** — ${i.hint || i.detail}`));
            }
        }
        return [
            `Fix the remaining production & store readiness gaps for **${targetApp.name}** (\`${targetApp.id}\`).`,
            `- Workspace Path: \`/${targetApp.dir === '.' ? '' : targetApp.dir}\``,
            targetApp.githubRepo ? `- GitHub Repo: \`${targetApp.githubRepo}\` (${targetApp.githubSubdir || '.'})` : null,
            `- Current Score: ${targetApp.overallPercentage}% (${targetApp.doneCount}/${targetApp.totalCount} passing)`,
            '',
            '## Tier B — Code & Architecture Gaps to Implement',
            codeGaps.length > 0 ? codeGaps.join('\n\n') : '_All code/architecture checks are already passing!_',
            '',
            consoleGaps.length > 0 ? `## Tier C — Store Console Attestations (Requires Manual Console Action)\n${consoleGaps.join('\n')}` : null,
            '',
            '## Requirements',
            '1. Implement real, production-grade code (zero mock/placeholder data or TODOs).',
            '2. Keep changes surgical and preserve existing behavior.',
            '3. Run the relevant unit tests and build/typecheck after edits and report exact results.',
        ]
            .filter((line) => line !== null)
            .join('\n');
    };

    const handleSaveTargetRepoMapping = async (e) => {
        e.preventDefault();
        if (!activeApp) return;
        setError(null);
        try {
            const res = await fetch('/api/matrix/clients/update-target', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientId,
                    targetId: activeApp.id,
                    ...targetRepoDraft,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to update repo mapping');
            setEditingTargetRepo(false);
            await fetchClientsList();
            await runEvaluation({ overrideClientId: clientId, targetIds: [activeApp.id] });
        } catch (err) {
            setError(err.message);
        }
    };

    const handleSwitchClient = (nextClientId, sourceClients = clients) => {
        setClientId(nextClientId);
        const foundClient = sourceClients.find((c) => c.id === nextClientId);
        if (foundClient?.targets?.length) {
            setCheckedScanIds(foundClient.targets.map((t) => t.id));
        }
        setPortfolio(null);
        runEvaluation({ overrideClientId: nextClientId, targetIds: null });
    };

    const handleCreateClient = async (e) => {
        e.preventDefault();
        setError(null);
        try {
            const res = await fetch('/api/matrix/clients', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newClientForm),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to create client workspace');
            setClients(data.clients);
            setNewClientForm({ name: '', domain: '', initialDir: '.' });
            setShowClientModal(false);
            handleSwitchClient(data.client.id, data.clients);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleAddAppToClient = async (e) => {
        e.preventDefault();
        setError(null);
        try {
            const res = await fetch('/api/matrix/clients/add-app', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clientId, ...newAppForm }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to register app');
            setNewAppForm({ name: '', dir: '', type: 'Web + Mobile App', benchmarkCategory: 'sentaient-web' });
            setShowClientModal(false);
            await fetchClientsList();
            await runEvaluation({ overrideClientId: clientId, targetIds: null });
            setSelectedAppId(data.target.id);
        } catch (err) {
            setError(err.message);
        }
    };

    const activeClientRecord = clients.find((c) => c.id === clientId);
    const clientName = portfolio?.clientName || activeClientRecord?.name || activeClient?.name || 'sentAIent';
    const clientDomain = portfolio?.clientDomain || activeClientRecord?.domain || activeClient?.domain || 'sentaient.com';
    const availableTargets =
        (portfolio?.availableTargets?.length ? portfolio.availableTargets : null) ||
        (activeClientRecord?.targets?.length ? activeClientRecord.targets : null) ||
        (portfolio?.apps?.length
            ? portfolio.apps.map((a) => ({
                  id: a.id,
                  name: a.name,
                  shortName: a.name.split(' (')[0],
                  dir: a.dir,
                  type: a.type,
              }))
            : clientId === 'sentaient'
            ? INITIAL_SENTAIENT_TARGETS
            : []);
    const totalTargetCount = portfolio?.totalTargets || availableTargets.length || 0;

    const appScoreMap = new Map((portfolio?.apps || []).map((a) => [a.id, a]));

    const sortAppEntries = (items, mode) => {
        if (!Array.isArray(items) || mode === 'default') return items || [];
        return [...items].sort((a, b) => {
            const appA = a.overallPercentage !== undefined ? a : appScoreMap.get(a.id);
            const appB = b.overallPercentage !== undefined ? b : appScoreMap.get(b.id);
            const pctA = appA?.overallPercentage ?? -1;
            const pctB = appB?.overallPercentage ?? -1;
            const missA = appA ? (appA.totalCount - appA.doneCount) : -1;
            const missB = appB ? (appB.totalCount - appB.doneCount) : -1;
            const nameA = (a.shortName || a.name || '').toLowerCase();
            const nameB = (b.shortName || b.name || '').toLowerCase();
            const typeA = (a.type || '').toLowerCase();
            const typeB = (b.type || '').toLowerCase();

            if (mode === 'pct-desc') return pctB - pctA || nameA.localeCompare(nameB);
            if (mode === 'pct-asc') return pctA - pctB || nameA.localeCompare(nameB);
            if (mode === 'name-asc') return nameA.localeCompare(nameB);
            if (mode === 'name-desc') return nameB.localeCompare(nameA);
            if (mode === 'missing-desc') return missB - missA || nameA.localeCompare(nameB);
            if (mode === 'type-asc') return typeA.localeCompare(typeB) || pctB - pctA || nameA.localeCompare(nameB);
            return 0;
        });
    };

    const sortedApps = sortAppEntries(portfolio?.apps || [], appSortBy);
    const sortedAvailableTargets = sortAppEntries(availableTargets, appSortBy);

    const activeApp = portfolio?.apps?.find((a) => a.id === selectedAppId) || sortedApps[0] || portfolio?.apps?.[0];
    const activeAppShortName = activeApp ? activeApp.name.split(' (')[0] : 'App';

    const toggleScanTarget = (id) => {
        setCheckedScanIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const getRescanButtonLabel = () => {
        if (isLoading) {
            const count = checkedScanIds.length || totalTargetCount;
            return `Scanning ${count} ${count === 1 ? 'App' : 'Targets'}...`;
        }
        if (checkedScanIds.length === 0) return 'Select App(s) to Scan';
        if (checkedScanIds.length === totalTargetCount) return `Re-Scan All ${clientName} Apps (${totalTargetCount})`;
        if (checkedScanIds.length === 1) {
            const single = availableTargets.find((t) => t.id === checkedScanIds[0]);
            return `Re-Scan ${single ? single.shortName : '1 App'}`;
        }
        return `Re-Scan Selected (${checkedScanIds.length})`;
    };

    const downloadMarkdownFile = (filename, content) => {
        const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    };

    const copyTextWithFeedback = async (key, content) => {
        if (!content) return;
        try {
            await navigator.clipboard?.writeText(content);
            setCopiedKey(key);
            setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 2000);
        } catch {}
    };

    const buildSingleSectionMarkdown = (targetApp, sec, missingOnly = false) => {
        if (!portfolio || !targetApp || !sec) return '';
        const items = missingOnly ? sec.items.filter((i) => !i.done) : sec.items;
        const lines = [
            `# ${clientName} — ${targetApp.name} — ${sec.title}${missingOnly ? ' (Missing Items Only)' : ''}`,
            `Evaluated: ${portfolio.evaluatedAt}`,
            `Workspace Path: /${targetApp.dir === '.' ? '' : targetApp.dir}`,
            `Category Readiness: ${sec.percentage}% (${sec.doneCount}/${sec.totalCount} checks passing)`,
            '',
            `### ${sec.title} (${sec.percentage}%)`,
        ];

        if (sec.categoryName && sec.competitors?.length) {
            lines.push(`> **Category**: ${sec.categoryName}`);
            lines.push(`> **Benchmarked vs. Top Category Apps**: ${sec.competitors.join(' • ')}`);
        }

        for (const item of items) {
            lines.push(`- [${item.done ? 'x' : ' '}] ${item.label} — ${item.detail}`);
        }
        return lines.join('\n');
    };

    const handleExportSingleSection = (targetApp, sec, missingOnly = false) => {
        const md = buildSingleSectionMarkdown(targetApp, sec, missingOnly);
        if (!md) return;
        const suffix = missingOnly ? '-missing' : '';
        downloadMarkdownFile(`${targetApp.id}-${sec.id}${suffix}.md`, md);
    };

    const buildSingleAppMarkdown = (targetApp = activeApp, missingOnly = false) => {
        if (!portfolio || !targetApp) return '';
        const lines = [
            `# ${clientName} — ${targetApp.name} — Launch Readiness Report${missingOnly ? ' (Missing Items Only)' : ''}`,
            `Evaluated: ${portfolio.evaluatedAt}`,
            `Workspace Path: /${targetApp.dir === '.' ? '' : targetApp.dir}`,
            `Target Type: ${targetApp.type}`,
            `Overall Readiness: ${targetApp.overallPercentage}% (${targetApp.doneCount}/${targetApp.totalCount} checks passing)`,
            '',
            '| Section | Completion | Passing |',
            '|---|---|---|',
            ...targetApp.sections.map((s) => `| ${s.title} | ${s.percentage}% | ${s.doneCount}/${s.totalCount} |`),
            '',
            `## ${targetApp.name} — ${targetApp.overallPercentage}%`,
        ];

        for (const sec of targetApp.sections) {
            const items = missingOnly ? sec.items.filter((i) => !i.done) : sec.items;
            if (missingOnly && items.length === 0) continue;
            lines.push(`### ${sec.title} (${sec.percentage}%)`);
            if (sec.categoryName && sec.competitors?.length) {
                lines.push(`> **Category**: ${sec.categoryName}`);
                lines.push(`> **Benchmarked vs. Top Category Apps**: ${sec.competitors.join(' • ')}`);
            }
            for (const item of items) {
                lines.push(`- [${item.done ? 'x' : ' '}] ${item.label} — ${item.detail}`);
            }
            lines.push('');
        }
        return lines.join('\n');
    };

    const handleExportSingleApp = (targetApp = activeApp, missingOnly = false) => {
        const md = buildSingleAppMarkdown(targetApp, missingOnly);
        if (!md) return;
        const suffix = missingOnly ? '-missing-checks' : '-launch-readiness';
        downloadMarkdownFile(`${targetApp.id}${suffix}.md`, md);
    };

    const buildAllAppsMarkdown = () => {
        if (!portfolio) return '';
        const lines = [
            `# ${clientName} Apps & ${clientDomain} Launch Readiness Report`,
            `Client Workspace: ${clientName} (${clientDomain})`,
            `Evaluated: ${portfolio.evaluatedAt}`,
            `Portfolio Average: ${portfolio.averagePercentage}% (${portfolio.apps.length} targets)`,
            '',
            '| Target | Type | Completion |',
            '|---|---|---|',
            ...sortedApps.map((a) => `| ${a.name} | ${a.type} | ${a.overallPercentage}% (${a.doneCount}/${a.totalCount}) |`),
            '',
        ];

        for (const app of sortedApps) {
            lines.push(`## ${app.name} — ${app.overallPercentage}%`);
            for (const sec of app.sections) {
                lines.push(`### ${sec.title} (${sec.percentage}%)`);
                if (sec.categoryName && sec.competitors?.length) {
                    lines.push(`> **Category**: ${sec.categoryName}`);
                    lines.push(`> **Benchmarked vs. Top Category Apps**: ${sec.competitors.join(' • ')}`);
                }
                for (const item of sec.items) {
                    lines.push(`- [${item.done ? 'x' : ' '}] ${item.label} — ${item.detail}`);
                }
                lines.push('');
            }
        }
        return lines.join('\n');
    };

    const handleExportMarkdown = () => {
        const md = buildAllAppsMarkdown();
        if (!md) return;
        downloadMarkdownFile(`${clientId}-apps-launch-readiness-report.md`, md);
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl font-sans text-slate-200 shadow-2xl">
            {/* Responsive Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-slate-800 bg-slate-900/90 backdrop-blur rounded-t-2xl flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 shrink-0">
                        <ClipboardCheck size={18} />
                    </div>
                    <div className="min-w-0">
                        <h3 className="font-bold text-sm sm:text-base text-slate-100 flex flex-wrap items-center gap-2">
                            <span>{clientName} Apps Launch Readiness Checklists</span>
                            {portfolio && (
                                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                                    {clientName} Avg: {portfolio.averagePercentage}%
                                </span>
                            )}
                            {lastScanSummary && (
                                <span className="text-[11px] font-mono text-slate-400">
                                    • {lastScanSummary}
                                </span>
                            )}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Live {scanSource === 'github' ? 'GitHub Remote' : 'Local Disk'} Audit ({activeApp?.totalCount || 81} Checks/App): App Store • Google Play • DB/RLS • AI Routing • WebApp • Website • SEO/GEO • Legal • DevOps • Competitor Benchmark
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Dual-Mode Scan Source Toggle: GitHub vs Local Disk */}
                    <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-700 text-xs">
                        <button
                            type="button"
                            onClick={() => handleToggleScanSource('github')}
                            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1.5 transition-colors ${
                                scanSource === 'github'
                                    ? 'bg-indigo-600 text-white shadow'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            <GitBranch size={12} />
                            <span>GitHub</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleToggleScanSource('local')}
                            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1.5 transition-colors ${
                                scanSource === 'local'
                                    ? 'bg-cyan-600 text-white shadow'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            <HardDrive size={12} />
                            <span>Local Disk</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowGithubModal((v) => !v)}
                            title="Configure GitHub token or auto-discover GitHub repositories"
                            className="px-2 py-1 text-slate-400 hover:text-indigo-300 border-l border-slate-800 ml-0.5"
                        >
                            <Settings2 size={12} />
                        </button>
                    </div>
                    {/* Dynamic Client Workspace Selector */}
                    <div className="flex items-center gap-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1">
                        <Building2 size={13} className="text-indigo-400 shrink-0" />
                        <span className="text-[11px] text-slate-400">Client:</span>
                        <select
                            value={clientId}
                            onChange={(e) => handleSwitchClient(e.target.value)}
                            className="bg-transparent text-xs font-bold text-slate-100 focus:outline-none cursor-pointer"
                        >
                            {clients.map((c) => (
                                <option key={c.id} value={c.id} className="bg-slate-900 text-slate-100">
                                    {c.name} ({c.targetCount})
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={() => setShowClientModal((v) => !v)}
                            title="Add new client workspace or register an app directory"
                            className="ml-1 p-0.5 rounded hover:bg-slate-800 text-cyan-400"
                        >
                            <Plus size={13} />
                        </button>
                    </div>

                    {/* Filter All vs Missing */}
                    <button
                        onClick={() => setShowMissingOnly((v) => !v)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            showMissingOnly
                                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        }`}
                    >
                        {showMissingOnly ? 'Showing: Missing Only' : `Filter: All ${activeApp?.totalCount || 81} Checks`}
                    </button>

                    {/* Export + Copy ALL for Active Client */}
                    <button
                        onClick={handleExportMarkdown}
                        disabled={!portfolio}
                        title={`Export full readiness report across all ${clientName} Apps`}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/50 text-emerald-200 flex items-center gap-1.5 disabled:opacity-40"
                    >
                        <Layers size={13} className="text-emerald-400" />
                        <span>Export ALL {clientName} Apps (.md)</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => copyTextWithFeedback('all_apps', buildAllAppsMarkdown())}
                        disabled={!portfolio}
                        title={`Copy full readiness report across all ${clientName} Apps`}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5 disabled:opacity-40"
                    >
                        {copiedKey === 'all_apps' ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} className="text-cyan-400" />}
                        <span>{copiedKey === 'all_apps' ? 'Copied!' : 'Copy ALL'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleBatchAutoFix(true)}
                        disabled={isBatchFixing || isLoading}
                        title="Preview & apply Tier A config auto-fixes across all checked local apps"
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/40 text-emerald-200 flex items-center gap-1.5 disabled:opacity-40"
                    >
                        <Wrench size={13} className={isBatchFixing ? 'animate-spin text-emerald-400' : 'text-emerald-400'} />
                        <span>{isBatchFixing ? 'Scanning Batch...' : 'Batch Auto-Fix Local Apps'}</span>
                    </button>

                    {onOpenGitForensics && (
                        <button
                            type="button"
                            onClick={onOpenGitForensics}
                            title="Inspect Git commit clobbers, enforce pre-commit shield, and surgically restore deleted files"
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/50 text-indigo-200 flex items-center gap-1.5"
                        >
                            <ShieldCheck size={13} className="text-indigo-400" />
                            <span>Git Forensics &amp; Self-Heal</span>
                        </button>
                    )}

                    {onOpenCompetitiveAnalysis && (
                        <button
                            type="button"
                            onClick={() => onOpenCompetitiveAnalysis(activeApp?.id || 'matrix')}
                            title="Open dedicated Competitive Market, Pricing Tiers & Feature Matrix view"
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 flex items-center gap-1.5"
                        >
                            <Trophy size={13} className="text-amber-400" />
                            <span>Competitor Pricing &amp; Matrix</span>
                        </button>
                    )}

                    {/* Multi-Select Checkbox Dropdown + Selective Re-Scan */}
                    <div className="relative flex items-center" ref={dropdownRef}>
                        <button
                            type="button"
                            onClick={() => setScanDropdownOpen((o) => !o)}
                            className="px-3 py-1.5 rounded-l-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-r-0 border-slate-700 text-slate-200 flex items-center gap-1.5"
                        >
                            <CheckSquare size={13} className="text-cyan-400" />
                            <span>
                                {checkedScanIds.length === totalTargetCount
                                    ? `All ${clientName} Apps (${totalTargetCount})`
                                    : `${checkedScanIds.length} of ${totalTargetCount} Checked`}
                            </span>
                            <ChevronDown size={13} className={`transition-transform ${scanDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setScanDropdownOpen(false);
                                runEvaluation({ overrideClientId: clientId, targetIds: checkedScanIds });
                            }}
                            disabled={isLoading || checkedScanIds.length === 0}
                            className="px-3.5 py-1.5 rounded-r-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white flex items-center gap-1.5 disabled:opacity-50"
                        >
                            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
                            <span>{getRescanButtonLabel()}</span>
                        </button>

                        {scanDropdownOpen && (
                            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl z-50 p-3 space-y-2.5">
                                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                                    <span className="text-xs font-bold text-slate-100">
                                        {clientName} Apps Checklist ({checkedScanIds.length}/{availableTargets.length})
                                    </span>
                                    <div className="flex items-center gap-1.5 text-[11px]">
                                        <button
                                            type="button"
                                            onClick={() => setCheckedScanIds(availableTargets.map((t) => t.id))}
                                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold"
                                        >
                                            Check All
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCheckedScanIds([])}
                                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                                        >
                                            Uncheck All
                                        </button>
                                        {activeApp && (
                                            <button
                                                type="button"
                                                onClick={() => setCheckedScanIds([activeApp.id])}
                                                className="px-2 py-0.5 rounded bg-indigo-600/30 hover:bg-indigo-600/40 text-indigo-200 font-semibold"
                                            >
                                                Only {activeAppShortName}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80">
                                    <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                                        <ArrowUpDown size={11} className="text-cyan-400" /> Sort:
                                    </span>
                                    <select
                                        value={appSortBy}
                                        onChange={(e) => setAppSortBy(e.target.value)}
                                        aria-label={`Sort ${clientName} Apps`}
                                        className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-200 focus:outline-none focus:border-cyan-500"
                                    >
                                        <option value="default">Default Order</option>
                                        <option value="pct-desc">% Complete (High → Low)</option>
                                        <option value="pct-asc">% Complete (Low → High)</option>
                                        <option value="name-asc">Alphabetical (A → Z)</option>
                                        <option value="name-desc">Alphabetical (Z → A)</option>
                                        <option value="missing-desc">Missing Checks (Most → Least)</option>
                                        <option value="type-asc">Category / Type (A → Z)</option>
                                    </select>
                                </div>

                                <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/70 pr-1">
                                    {sortedAvailableTargets.map((target) => {
                                        const isChecked = checkedScanIds.includes(target.id);
                                        const scoreInfo = appScoreMap.get(target.id);
                                        return (
                                            <label
                                                key={target.id}
                                                className={`flex items-start gap-2.5 py-2 px-2 rounded-lg cursor-pointer transition-colors ${
                                                    isChecked
                                                        ? 'bg-cyan-500/10 text-slate-100'
                                                        : 'hover:bg-slate-900 text-slate-400'
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => toggleScanTarget(target.id)}
                                                    className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-cyan-500 accent-cyan-500 cursor-pointer shrink-0 mt-0.5"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span className="text-xs font-semibold break-words leading-snug">
                                                            {target.name}
                                                        </span>
                                                        {scoreInfo && (
                                                            <span className="text-[11px] font-mono font-bold text-cyan-300 shrink-0">
                                                                {scoreInfo.overallPercentage}%
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-[10px] font-mono text-slate-500">
                                                        /{target.dir === '.' ? '' : target.dir} • {target.type}
                                                    </div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>

                                <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-mono text-slate-400">
                                        {checkedScanIds.length} selected
                                    </span>
                                    <button
                                        type="button"
                                        disabled={isLoading || checkedScanIds.length === 0}
                                        onClick={() => {
                                            setScanDropdownOpen(false);
                                            runEvaluation({ overrideClientId: clientId, targetIds: checkedScanIds });
                                        }}
                                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-40 flex items-center gap-1.5"
                                    >
                                        <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
                                        <span>Scan {checkedScanIds.length} Now</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* GitHub Credentials & Auto-Discovery Drawer */}
            {showGithubModal && (
                <div className="m-4 p-4 bg-slate-900/90 border border-indigo-500/40 rounded-xl grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <form onSubmit={handleSaveGithubToken} className="space-y-2.5 p-3 bg-slate-950/70 rounded-xl border border-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                                <GitBranch size={13} /> GitHub Authentication Status
                            </h4>
                            <span className="text-[11px] font-mono text-emerald-400">
                                {githubStatus?.apiUser
                                    ? `Token @${githubStatus.apiUser}`
                                    : githubStatus?.sshAuthenticated
                                    ? `SSH @${githubStatus.sshUser}`
                                    : 'Public HTTPS Only'}
                            </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                            SSH keys work automatically for cloning/scanning private repos. Add an optional GitHub Personal Access Token (`repo` scope, stored in gitignored `.env.local`) to list &amp; auto-discover private org/user repos in 1 click.
                        </p>
                        <div className="flex gap-2">
                            <input
                                type="password"
                                required
                                value={ghTokenInput}
                                onChange={(e) => setGhTokenInput(e.target.value)}
                                placeholder={githubStatus?.maskedToken || 'ghp_... or github_pat_...'}
                                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                            />
                            <button
                                type="submit"
                                disabled={isSyncingGithub}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white"
                            >
                                Save Token
                            </button>
                        </div>
                    </form>

                    <div className="space-y-2.5 p-3 bg-slate-950/70 rounded-xl border border-slate-800">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                            Auto-Discover &amp; Bind Standalone GitHub Repos
                        </h4>
                        <p className="text-[11px] text-slate-400">
                            Queries GitHub for all repos under this org/user and automatically binds standalone repos (e.g. `autopilot`, `snowboarders-paradise`, `sphinx`, `mindwave`, `legaleagle`, `lightspeed`, `liquid`) to {clientName} Apps.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="text"
                                value={ghOrgInput}
                                onChange={(e) => setGhOrgInput(e.target.value)}
                                placeholder="GitHub Org or Username (e.g. sentAIent)"
                                className="flex-1 min-w-[180px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                            />
                            <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={importUnmatchedRepos}
                                    onChange={(e) => setImportUnmatchedRepos(e.target.checked)}
                                    className="rounded border-slate-600 bg-slate-900 accent-cyan-500"
                                />
                                <span>Import new repos too</span>
                            </label>
                            <button
                                type="button"
                                disabled={isSyncingGithub}
                                onClick={handleDiscoverGithubRepos}
                                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white"
                            >
                                {isSyncingGithub ? 'Syncing GitHub...' : 'Auto-Discover Repos'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Client & App Onboarding Drawer (Multi-Tenant User/Client Support) */}
            {showClientModal && (
                <div className="m-4 p-4 bg-slate-900/90 border border-indigo-500/30 rounded-xl grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <form onSubmit={handleCreateClient} className="space-y-2.5 p-3 bg-slate-950/70 rounded-xl border border-slate-800">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                            1. Onboard New Client / User Workspace
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                                required
                                value={newClientForm.name}
                                onChange={(e) => setNewClientForm({ ...newClientForm, name: e.target.value })}
                                placeholder="Client Name (e.g. Acme AI)"
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                            />
                            <input
                                value={newClientForm.domain}
                                onChange={(e) => setNewClientForm({ ...newClientForm, domain: e.target.value })}
                                placeholder="Domain (e.g. acme.ai)"
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                            />
                            <input
                                value={newClientForm.initialDir}
                                onChange={(e) => setNewClientForm({ ...newClientForm, initialDir: e.target.value })}
                                placeholder="Root Dir (e.g. clients/acme)"
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                            />
                        </div>
                        <button type="submit" className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white">
                            Create Client Workspace
                        </button>
                    </form>

                    <form onSubmit={handleAddAppToClient} className="space-y-2.5 p-3 bg-slate-950/70 rounded-xl border border-slate-800">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                            2. Register App / Repo into "{clientName} Apps"
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                            <input
                                required
                                value={newAppForm.name}
                                onChange={(e) => setNewAppForm({ ...newAppForm, name: e.target.value })}
                                placeholder="App Name"
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                            />
                            <input
                                value={newAppForm.githubRepo}
                                onChange={(e) => setNewAppForm({ ...newAppForm, githubRepo: e.target.value })}
                                placeholder="GitHub (owner/repo — optional)"
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                            />
                            <input
                                value={newAppForm.dir}
                                onChange={(e) => setNewAppForm({ ...newAppForm, dir: e.target.value })}
                                placeholder="Local Dir (if not using GitHub)"
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                            />
                            <select
                                value={newAppForm.benchmarkCategory}
                                onChange={(e) => setNewAppForm({ ...newAppForm, benchmarkCategory: e.target.value })}
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200"
                            >
                                <option value="sentaient-web">SaaS / 3D Web Hub</option>
                                <option value="matrix">AI Dev / Engineering</option>
                                <option value="autopilot">Marketing / AdTech</option>
                                <option value="fantasy-quant">Sports Quant / Betting</option>
                                <option value="pyramid">Enterprise AI Ops</option>
                                <option value="liquid">FinTech / Accounting / Web3</option>
                                <option value="contango">Algo Trading / Quant</option>
                                <option value="icebreaker">Social / Local Perks</option>
                                <option value="maya">3D Voice AI Companion</option>
                                <option value="legaleagle">LegalTech / Contracts</option>
                                <option value="lightspeed">Cloud / Infra / FinOps</option>
                                <option value="sphinx">Geospatial / Threat Intel</option>
                                <option value="elevate">3D Sports / Companion</option>
                                <option value="mindwave">Wellness / Neuro-Audio</option>
                                <option value="interstellar">3D Strategy Game</option>
                            </select>
                        </div>
                        <div className="flex items-center justify-between">
                            <button type="submit" className="px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white">
                                Add App to {clientName}
                            </button>
                            <button type="button" onClick={() => setShowClientModal(false)} className="text-xs text-slate-400 hover:text-slate-200">
                                Close
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {error && (
                <div className="m-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 font-mono break-words">
                    {error}
                </div>
            )}

            {batchFixReport && (
                <div className="m-4 p-3.5 bg-emerald-950/35 border border-emerald-500/40 rounded-xl text-xs space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-emerald-200 flex items-center gap-1.5">
                            <Wrench size={14} className="text-emerald-400" />
                            <span>
                                {batchFixReport.dryRun
                                    ? `Batch Tier A Dry-Run Preview (${batchFixReport.summary?.targetsProcessed || 0} apps): ${batchFixReport.summary?.totalFixed || 0} configs will be created/updated`
                                    : `Batch Tier A Complete (${batchFixReport.summary?.targetsProcessed || 0} apps): ${batchFixReport.summary?.totalFixed || 0} fixed, ${batchFixReport.summary?.totalAlreadyOk || 0} already OK`}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            {batchFixReport.dryRun && (batchFixReport.summary?.totalFixed || 0) > 0 && (
                                <button
                                    type="button"
                                    onClick={() => handleBatchAutoFix(false)}
                                    disabled={isBatchFixing}
                                    className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] disabled:opacity-40"
                                >
                                    {isBatchFixing ? 'Applying...' : `Apply ${batchFixReport.summary.totalFixed} Batch Fixes`}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setBatchFixReport(null)}
                                className="text-slate-400 hover:text-white text-[11px] px-2 py-0.5 rounded bg-slate-900/70 border border-slate-700"
                            >
                                {batchFixReport.dryRun ? 'Cancel' : 'Dismiss'}
                            </button>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-1">
                        {(batchFixReport.results || []).map((r) => (
                            <div key={r.targetId} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-slate-950/75 border border-slate-800">
                                <span className="text-slate-200 font-semibold truncate" title={r.error || r.name}>{r.shortName || r.name}</span>
                                {r.ok ? (
                                    <span className="text-[10px] font-mono text-emerald-300 shrink-0">
                                        {r.summary?.fixed || 0} {batchFixReport.dryRun ? 'pending' : 'fixed'} • {r.summary?.alreadyOk || 0} ok
                                    </span>
                                ) : (
                                    <span className="text-[10px] font-mono text-amber-300 shrink-0">missing dir</span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div
                ref={splitPaneRef}
                data-testid="readiness-split-pane"
                style={splitPaneStyle}
                className="flex flex-col xl:flex-row xl:overflow-hidden bg-[#0a0d14] rounded-b-2xl"
            >
                {/* App Selector Panel (Independent Left Scrollbar) */}
                <div className="w-full xl:w-[clamp(250px,22vw,340px)] xl:shrink-0 xl:h-full xl:min-h-0 flex flex-col overflow-hidden border-b xl:border-b-0 xl:border-r border-slate-800 p-4 bg-slate-950/60 xl:rounded-bl-2xl">
                    <div className="shrink-0 space-y-2.5 pb-2.5 mb-2.5 border-b border-slate-800/80">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                <Layers size={12} /> {clientName} Apps ({sortedApps.length})
                            </div>
                            <div className="flex items-center gap-1">
                                <ArrowUpDown size={11} className="text-cyan-400 shrink-0" />
                                <select
                                    value={appSortBy}
                                    onChange={(e) => setAppSortBy(e.target.value)}
                                    aria-label={`Sort ${clientName} Apps list`}
                                    className="bg-slate-900 border border-slate-700 hover:border-slate-600 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                                >
                                    <option value="default">Default Order</option>
                                    <option value="pct-desc">% Complete (High → Low)</option>
                                    <option value="pct-asc">% Complete (Low → High)</option>
                                    <option value="name-asc">Alphabetical (A → Z)</option>
                                    <option value="name-desc">Alphabetical (Z → A)</option>
                                    <option value="missing-desc">Missing Checks (Most)</option>
                                    <option value="type-asc">Category / Type (A → Z)</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-1">
                            {[
                                { id: 'pct-desc', label: '% High→Low' },
                                { id: 'pct-asc', label: '% Low→High' },
                                { id: 'name-asc', label: 'A→Z' },
                                { id: 'name-desc', label: 'Z→A' },
                                { id: 'type-asc', label: 'Type' },
                            ].map((opt) => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setAppSortBy((cur) => (cur === opt.id ? 'default' : opt.id))}
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border transition-colors ${
                                        appSortBy === opt.id
                                            ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200'
                                            : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex-1 min-h-0 max-h-[min(42dvh,360px)] xl:max-h-none overflow-y-auto overscroll-contain pr-1.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-1 gap-2 [scrollbar-width:thin] [scrollbar-color:#334155_#0f172a] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-900/70 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-700 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-cyan-500/60">
                        {sortedApps.map((app) => (
                            <button
                                key={app.id}
                                onClick={() => {
                                    setSelectedAppId(app.id);
                                    rightChecklistPaneRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className={`w-full text-left p-3 rounded-xl border transition-all space-y-2 ${
                                    activeApp?.id === app.id
                                        ? 'bg-cyan-500/10 border-cyan-500/50 shadow-md shadow-cyan-950/40'
                                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-xs font-bold text-slate-100 leading-snug break-words">
                                        {app.name}
                                    </span>
                                    <span className="text-xs font-mono font-bold text-cyan-300 shrink-0">
                                        {app.overallPercentage}%
                                    </span>
                                </div>
                                <StatusBar percentage={app.overallPercentage} />
                                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono gap-2">
                                    <span className="break-words">{app.type}</span>
                                    <span className="shrink-0">{app.doneCount}/{app.totalCount}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Main Detailed Section Checklists (Independent Right Scrollbar) */}
                <div
                    ref={rightChecklistPaneRef}
                    className="flex-1 min-w-0 xl:h-full xl:min-h-0 xl:overflow-y-auto p-4 sm:p-6 pb-16 space-y-5 [scrollbar-width:thin] [scrollbar-color:#334155_#0a0d14] [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-track]:bg-slate-950 [&::-webkit-scrollbar-thumb]:bg-slate-700 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-cyan-500/60"
                >
                    {activeApp ? (
                        <>
                            <div className="p-4 sm:p-5 bg-slate-900/70 border border-slate-800 rounded-xl space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <h4 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 break-words">
                                            {activeApp.id.endsWith('-web') ? (
                                                <Globe size={18} className="text-cyan-400 shrink-0" />
                                            ) : (
                                                <Smartphone size={18} className="text-indigo-400 shrink-0" />
                                            )}
                                            <span>{activeApp.name}</span>
                                        </h4>
                                        <div className="text-xs text-slate-400 font-mono mt-1 flex flex-wrap items-center gap-2 break-words">
                                            <span>Client: {clientName}</span>
                                            <span>•</span>
                                            {activeApp.scanMeta?.mode === 'github' ? (
                                                <span className="text-indigo-300">
                                                    GitHub: {activeApp.scanMeta.repo}
                                                    {activeApp.scanMeta.subdir && activeApp.scanMeta.subdir !== '.' ? `/${activeApp.scanMeta.subdir}` : ''}
                                                    {activeApp.scanMeta.commitSha ? ` @ ${activeApp.scanMeta.commitSha}` : ''}
                                                    {activeApp.scanMeta.localUnpushedPct ? ` (Local Disk has uncommitted ${activeApp.scanMeta.localUnpushedPct}%)` : ''}
                                                </span>
                                            ) : activeApp.scanMeta?.mode === 'local-unpushed' ? (
                                                <span className="text-cyan-300">
                                                    Local Workspace (/{activeApp.dir === '.' ? '' : activeApp.dir}) — unpushed to {activeApp.scanMeta.repo}@{activeApp.scanMeta.commitSha}
                                                </span>
                                            ) : activeApp.scanMeta?.mode === 'local-fallback' ? (
                                                <span className="text-amber-300">
                                                    Local Fallback (/{activeApp.dir === '.' ? '' : activeApp.dir}) — {activeApp.scanMeta.warning}
                                                </span>
                                            ) : (
                                                <span className="text-cyan-300">
                                                    Local Disk: /{activeApp.dir === '.' ? '' : activeApp.dir}
                                                </span>
                                            )}
                                            <span>•</span>
                                            <span>{activeApp.doneCount} of {activeApp.totalCount} checks passing</span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setTargetRepoDraft({
                                                        githubRepo: activeApp.githubRepo || '',
                                                        githubSubdir: activeApp.githubSubdir || '.',
                                                        githubBranch: activeApp.githubBranch || '',
                                                        dir: activeApp.dir || '.',
                                                    });
                                                    setEditingTargetRepo((v) => !v);
                                                }}
                                                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px]"
                                            >
                                                Set Repo / Path
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => handleRunTierAAutoFix(activeApp.id, true)}
                                            disabled={isAutoFixing || isLoading}
                                            title="Preview Tier A config fixes (dry-run) before applying cleanly to disk"
                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 flex items-center gap-1.5 transition-colors disabled:opacity-40"
                                        >
                                            <Wrench size={12} className={isAutoFixing ? 'animate-spin' : ''} />
                                            <span>{isAutoFixing ? 'Previewing...' : 'Auto-Fix Configs (Tier A)'}</span>
                                        </button>
                                        {activeApp.githubRepo && (
                                            <button
                                                type="button"
                                                onClick={() => handleTierAGitHubPR(activeApp.id, true)}
                                                disabled={isCreatingPr || isLoading}
                                                title="Preview & open a remote GitHub Pull Request with missing Tier A configs"
                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 flex items-center gap-1.5 transition-colors disabled:opacity-40"
                                            >
                                                <GitBranch size={12} className={isCreatingPr ? 'animate-spin' : ''} />
                                                <span>{isCreatingPr ? 'Preparing PR...' : 'GitHub PR (Tier A)'}</span>
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => copyTextWithFeedback(`fixprompt_${activeApp.id}`, buildAgentFixPrompt(activeApp))}
                                            title="Copy structured AI coding prompt for remaining Tier B code gaps"
                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 flex items-center gap-1.5 transition-colors"
                                        >
                                            {copiedKey === `fixprompt_${activeApp.id}` ? <Check size={12} className="text-emerald-400" /> : <Sparkles size={12} className="text-amber-300" />}
                                            <span>{copiedKey === `fixprompt_${activeApp.id}` ? 'Prompt Copied!' : 'Copy Fix Prompt (Tier B)'}</span>
                                        </button>
                                        <button
                                            onClick={() => runEvaluation({ overrideClientId: clientId, targetIds: [activeApp.id] })}
                                            disabled={isLoading}
                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 flex items-center gap-1.5 transition-colors disabled:opacity-40"
                                        >
                                            <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
                                            <span>Re-Scan {activeAppShortName}</span>
                                        </button>
                                        <button
                                            onClick={() => handleExportSingleApp(activeApp, showMissingOnly)}
                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 flex items-center gap-1.5 transition-colors"
                                        >
                                            <Download size={12} /> Export {activeAppShortName} (.md)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => copyTextWithFeedback(`app_${activeApp.id}`, buildSingleAppMarkdown(activeApp, showMissingOnly))}
                                            title={`Copy ${activeAppShortName} readiness report`}
                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5 transition-colors"
                                        >
                                            {copiedKey === `app_${activeApp.id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} className="text-cyan-400" />}
                                            <span>{copiedKey === `app_${activeApp.id}` ? 'Copied!' : `Copy ${activeAppShortName}`}</span>
                                        </button>
                                        <div className="text-left sm:text-right pl-1">
                                            <div className="text-2xl sm:text-3xl font-bold font-mono text-cyan-400">
                                                {activeApp.overallPercentage}%
                                            </div>
                                            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Overall Readiness</div>
                                        </div>
                                    </div>
                                </div>
                                <StatusBar percentage={activeApp.overallPercentage} />

                                {prReport && prReport.targetId === activeApp.id && (
                                    <div className="p-3 rounded-xl bg-indigo-950/35 border border-indigo-500/40 text-xs space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="font-semibold text-indigo-200 flex items-center gap-1.5">
                                                <GitBranch size={13} className="text-indigo-400" />
                                                <span>
                                                    {prReport.dryRun
                                                        ? `GitHub PR Preview (${prReport.repo} -> ${prReport.branch}): ${(prReport.files || []).length} Tier A files ready`
                                                        : prReport.prUrl
                                                        ? `Opened PR #${prReport.prNumber} on ${prReport.repo} (${(prReport.filesCommitted || []).length} committed)`
                                                        : prReport.detail || `Branch ${prReport.branch} checked`}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {prReport.dryRun ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTierAGitHubPR(activeApp.id, false)}
                                                        disabled={isCreatingPr}
                                                        className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] disabled:opacity-40"
                                                    >
                                                        {isCreatingPr ? 'Opening PR...' : 'Open Pull Request Now'}
                                                    </button>
                                                ) : prReport.prUrl ? (
                                                    <a
                                                        href={prReport.prUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px]"
                                                    >
                                                        View PR #{prReport.prNumber}
                                                    </a>
                                                ) : null}
                                                <button
                                                    type="button"
                                                    onClick={() => setPrReport(null)}
                                                    className="text-slate-400 hover:text-white text-[11px] px-1.5 py-0.5 rounded bg-slate-900/60 border border-slate-700"
                                                >
                                                    {prReport.dryRun ? 'Cancel' : 'Dismiss'}
                                                </button>
                                            </div>
                                        </div>
                                        {prReport.dryRun && prReport.files && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {prReport.files.map((f) => (
                                                    <span key={f.id} className="px-2 py-0.5 rounded bg-slate-950/75 border border-slate-800 text-[10px] font-mono text-indigo-300">
                                                        {f.path}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {autoFixReport && autoFixReport.targetId === activeApp.id && (
                                    <div className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/35 text-xs space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="font-semibold text-emerald-200 flex items-center gap-1.5">
                                                <Wrench size={13} className="text-emerald-400" />
                                                <span>
                                                    {autoFixReport.dryRun
                                                        ? `Tier A Dry-Run Preview: ${autoFixReport.summary?.fixed || 0} will be created/updated, ${autoFixReport.summary?.alreadyOk || 0} already OK, ${autoFixReport.summary?.skipped || 0} skipped`
                                                        : `Tier A Auto-Fix Complete: ${autoFixReport.summary?.fixed || 0} fixed, ${autoFixReport.summary?.alreadyOk || 0} already OK, ${autoFixReport.summary?.skipped || 0} skipped`}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {autoFixReport.dryRun && (autoFixReport.summary?.fixed || 0) > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRunTierAAutoFix(activeApp.id, false)}
                                                        disabled={isAutoFixing}
                                                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] disabled:opacity-40"
                                                    >
                                                        {isAutoFixing ? 'Applying...' : `Apply ${autoFixReport.summary.fixed} Fixes Now`}
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => setAutoFixReport(null)}
                                                    className="text-slate-400 hover:text-white text-[11px] px-1.5 py-0.5 rounded bg-slate-900/60 border border-slate-700"
                                                >
                                                    {autoFixReport.dryRun ? 'Cancel' : 'Dismiss'}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                                            {(autoFixReport.results || []).map((r) => (
                                                <div key={r.id} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-950/70 border border-slate-800/80">
                                                    <span className="text-slate-200 truncate" title={r.detail}>{r.label}</span>
                                                    <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                                        r.status === 'fixed'
                                                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                                            : r.status === 'already_ok'
                                                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/25'
                                                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                                                    }`}>
                                                        {r.status === 'fixed' && autoFixReport.dryRun ? 'will fix' : r.status === 'already_ok' ? 'ok' : r.status}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {editingTargetRepo && (
                                    <form onSubmit={handleSaveTargetRepoMapping} className="pt-2 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 items-end">
                                        <div className="lg:col-span-2">
                                            <label className="text-[10px] text-slate-400 uppercase block mb-0.5">GitHub Repo (owner/repo or URL)</label>
                                            <input
                                                type="text"
                                                value={targetRepoDraft.githubRepo}
                                                onChange={(e) => setTargetRepoDraft({ ...targetRepoDraft, githubRepo: e.target.value })}
                                                placeholder="e.g. sentAIent/autopilot"
                                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] text-slate-400 uppercase block mb-0.5">GitHub Subdir (`.` for root)</label>
                                            <input
                                                type="text"
                                                value={targetRepoDraft.githubSubdir}
                                                onChange={(e) => setTargetRepoDraft({ ...targetRepoDraft, githubSubdir: e.target.value })}
                                                placeholder="."
                                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] text-slate-400 uppercase block mb-0.5">Local Dir Fallback</label>
                                            <input
                                                type="text"
                                                value={targetRepoDraft.dir}
                                                onChange={(e) => setTargetRepoDraft({ ...targetRepoDraft, dir: e.target.value })}
                                                placeholder="autopilot"
                                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                                            />
                                        </div>
                                        <div className="flex gap-1.5">
                                            <button type="submit" className="flex-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white">
                                                Save &amp; Scan
                                            </button>
                                            <button type="button" onClick={() => setEditingTargetRepo(false)} className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-800 text-slate-300">
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4 items-start">
                                {activeApp.sections.map((sec) => {
                                    const visibleItems = showMissingOnly ? sec.items.filter((i) => !i.done) : sec.items;
                                    if (showMissingOnly && visibleItems.length === 0) return null;
                                    const isBenchmark = Boolean(sec.competitors?.length);
                                    return (
                                        <div
                                            key={sec.id}
                                            className={`bg-slate-900/60 border rounded-xl overflow-hidden flex flex-col ${
                                                isBenchmark
                                                    ? 'border-purple-500/40 md:col-span-2 2xl:col-span-3 shadow-lg shadow-purple-950/20'
                                                    : 'border-slate-800'
                                            }`}
                                        >
                                            <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 space-y-2.5">
                                                <div className="flex items-start justify-between gap-2 text-xs">
                                                    <span className="font-bold text-slate-100 flex items-start gap-1.5 leading-snug">
                                                        {isBenchmark ? (
                                                            <Trophy size={14} className="text-amber-400 shrink-0 mt-0.5" />
                                                        ) : (
                                                            <ShieldCheck size={14} className="text-cyan-400 shrink-0 mt-0.5" />
                                                        )}
                                                        <span>{sec.title}</span>
                                                    </span>
                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <span className="font-mono font-bold text-cyan-300">
                                                            {sec.percentage}% ({sec.doneCount}/{sec.totalCount})
                                                        </span>
                                                        <button
                                                            onClick={() => handleExportSingleSection(activeApp, sec, showMissingOnly)}
                                                            title={`Export ${activeAppShortName} — ${sec.title} (.md)`}
                                                            className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1 transition-colors"
                                                        >
                                                            <Download size={11} />
                                                            <span>Export</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => copyTextWithFeedback(`sec_${activeApp.id}_${sec.id}`, buildSingleSectionMarkdown(activeApp, sec, showMissingOnly))}
                                                            title={`Copy ${activeAppShortName} — ${sec.title}`}
                                                            className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1 transition-colors"
                                                        >
                                                            {copiedKey === `sec_${activeApp.id}_${sec.id}` ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} className="text-cyan-400" />}
                                                            <span>{copiedKey === `sec_${activeApp.id}_${sec.id}` ? 'Copied' : 'Copy'}</span>
                                                        </button>
                                                    </div>
                                                </div>
                                                {isBenchmark && (
                                                    <div className="p-2.5 rounded-lg bg-purple-950/30 border border-purple-500/25 space-y-1.5">
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div className="text-[11px] text-purple-200 font-semibold break-words">
                                                                Vertical: <span className="text-slate-200 font-normal">{sec.categoryName}</span>
                                                            </div>
                                                            {onOpenCompetitiveAnalysis && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => onOpenCompetitiveAnalysis(activeApp.id)}
                                                                    className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 shrink-0"
                                                                >
                                                                    Full Pricing &amp; Feature Analysis →
                                                                </button>
                                                            )}
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                                                                Compiled Top Apps:
                                                            </span>
                                                            {sec.competitors.map((comp, cIdx) => (
                                                                <span
                                                                    key={cIdx}
                                                                    className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-950/80 border border-purple-500/30 text-purple-200"
                                                                >
                                                                    {comp}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                                <StatusBar percentage={sec.percentage} />
                                            </div>
                                            <div className={`p-3.5 text-xs ${isBenchmark ? 'grid grid-cols-1 lg:grid-cols-2 gap-3' : 'space-y-2.5'}`}>
                                                {visibleItems.map((item, idx) => (
                                                    <div key={idx} className="flex items-start gap-2.5">
                                                        {item.done ? (
                                                            <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                                                        ) : (
                                                            <XCircle size={14} className="text-red-400 shrink-0 mt-0.5" />
                                                        )}
                                                        <div className="min-w-0 flex-1">
                                                            <div className={`${item.done ? 'text-slate-200 font-medium' : 'text-amber-200/90 font-medium'} leading-snug break-words`}>
                                                                {item.label}
                                                            </div>
                                                            <div className="text-[11px] font-mono text-slate-400 mt-0.5 break-words leading-relaxed">
                                                                {item.detail}
                                                            </div>
                                                            {item.attestationKey && (
                                                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleAttestCheck(activeApp.id, item.attestationKey, 'passed')}
                                                                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                                                                            item.attestationStatus === 'passed'
                                                                                ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                                                                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-emerald-500/50'
                                                                        }`}
                                                                    >
                                                                        ✓ Attest Pass
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleAttestCheck(activeApp.id, item.attestationKey, 'na')}
                                                                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                                                                            item.attestationStatus === 'na'
                                                                                ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                                                                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-500/50'
                                                                        }`}
                                                                    >
                                                                        N/A (w/ Reason)
                                                                    </button>
                                                                    {item.attestationStatus !== 'pending' && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleAttestCheck(activeApp.id, item.attestationKey, 'pending')}
                                                                            className="px-2 py-0.5 rounded text-[10px] font-mono border bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                                                                        >
                                                                            Reset
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <div className="py-16 flex items-center justify-center text-xs text-slate-400">
                            {isLoading ? `Evaluating ${clientName} Apps...` : 'Select an app to view its checklist.'}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
