import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../components/ui/Header';
import Button from '../components/ui/Button';
import Icon from '../components/AppIcon';
import { useAuth } from '../contexts/AuthContext';
import { GDPRParser } from '../services/gdprParser';
import { MindmapGenerator } from '../services/mindmapGenerator';
import { GDPRZipParser } from '../services/gdprZipParser.js';
import WorkflowEditor from '../components/WorkflowEditor';
import GitHubRepoScanner from '../components/GitHubRepoScanner';
import AssetOptimizer3D from '../components/AssetOptimizer3D';
import AppInfraOrchestrator from '../components/AppInfraOrchestrator';
import RAGDocumentHub from '../components/RAGDocumentHub';
import RepolyzeBlogAutomator from '../components/RepolyzeBlogAutomator';
import EnterpriseIntegrationSuite from '../components/EnterpriseIntegrationSuite';
import DistributedComputeRouter from '../components/DistributedComputeRouter';
import GhostAutopilotAuditor from '../components/GhostAutopilotAuditor';
import AutonomousABEngine from '../components/AutonomousABEngine';
import ClientPortalWorkspace from '../components/ClientPortalWorkspace';
import RevenueRecoveryEngine from '../components/RevenueRecoveryEngine';
import MatrixWarRoom from '../components/MatrixWarRoom';
import OmnichannelBridge from '../components/OmnichannelBridge';
import PredictiveAttentionHeatmap from '../components/PredictiveAttentionHeatmap';
import SelfHealingSentry from '../components/SelfHealingSentry';
import PersonaPromptStudio from '../components/PersonaPromptStudio';
import CompetitorPricingRadar from '../components/CompetitorPricingRadar';
import ComplianceSentry from '../components/ComplianceSentry';
import B2BNegotiationEngine from '../components/B2BNegotiationEngine';
import PredictiveLTVAnalytics from '../components/PredictiveLTVAnalytics';
import VoiceDevPod from '../components/VoiceDevPod';
import UniversalMobileBridge from '../components/UniversalMobileBridge';
import FastlaneAutopilot from '../components/FastlaneAutopilot';
import AppStoreRejectionShield from '../components/AppStoreRejectionShield';
import InteractiveDeviceSimulator from '../components/InteractiveDeviceSimulator';
import AdversarialReviewHarness from '../components/AdversarialReviewHarness';
import AppStoreComplianceCockpit from '../components/AppStoreComplianceCockpit';
import UniversalSEOGeoEngine from '../components/UniversalSEOGeoEngine';
import SelfEvolvingStandardsRadar from '../components/SelfEvolvingStandardsRadar';
import ZeroMockDataRig from '../components/ZeroMockDataRig';
import GlobalLocalizationEngine from '../components/GlobalLocalizationEngine';
import CrashlyticsHotfixSentry from '../components/CrashlyticsHotfixSentry';
import CodeGraphViewer3D from '../components/CodeGraphViewer3D';
import LocalWebLLM from '../components/LocalWebLLM';
import QuantDataGrid from '../components/QuantDataGrid';
import VoiceAgent from '../components/VoiceAgent';
import LaunchReadinessChecklist from '../components/LaunchReadinessChecklist';
import StripePriceManager from '../components/StripePriceManager';
import GitForensicsSentry from '../components/GitForensicsSentry';
import CompetitiveAnalysisView from '../components/CompetitiveAnalysisView';

export default function AgentStudio({ initialSection = 'all' }) {
    const { currentUser } = useAuth();
    
    // Deployment & Config states
    const [activeClient, setActiveClient] = useState({ id: 'sentaient', name: 'sentAIent', domain: 'sentaient.com' });
    const [deploymentMode, setDeploymentMode] = useState('tauri');
    const [creditBalance, setCreditBalance] = useState(84.20);
    const [localVram, setLocalVram] = useState(72);
    
    // Simulation & Upload states
    const [runningTask, setRunningTask] = useState(false);
    const [taskStep, setTaskStep] = useState(0); 
    const [showFailoverPrompt, setShowFailoverPrompt] = useState(false);
    const [promptInput, setPromptInput] = useState('Build a dynamic port selection system with local SQLite vector caching and a visual canvas dashboard.');
    
    // Parser & Generator instances
    const parser = new GDPRParser();
    const generator = new MindmapGenerator();

    // Data states
    const [logs, setLogs] = useState([]);
    const [codeOutput, setCodeOutput] = useState('');
    const [cacheSavings, setCacheSavings] = useState({ hits: 24, creditsSaved: 18.40, compression: 67 });
    const [mindmapNodes, setMindmapNodes] = useState([]);
    const [mindmapConnections, setMindmapConnections] = useState([]);
    
    const fileInputRef = useRef(null);
    const [selectedNode, setSelectedNode] = useState(null);
    const [isDragOver, setIsDragOver] = useState(false);
    const [uploadedFile, setUploadedFile] = useState(null);
    const [activeSection, setActiveSection] = useState(initialSection || 'all');
    const [competitiveTargetId, setCompetitiveTargetId] = useState('matrix');

    // Dynamic Window-Fit Canvas states
    const DESIGN_CANVAS_WIDTH = 1740;
    const computeFitZoom = (viewportWidth) => {
        if (!viewportWidth) return 0.85;
        return Math.min(1.15, Math.max(0.28, Number(((viewportWidth - 32) / DESIGN_CANVAS_WIDTH).toFixed(3))));
    };

    const [autoFit, setAutoFit] = useState(true);
    const [zoom, setZoom] = useState(() =>
        typeof window !== 'undefined' ? computeFitZoom(window.innerWidth) : 0.85
    );
    const [panOffset, setPanOffset] = useState({ x: 0, y: 16 });
    const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const canvasRef = useRef(null);

    // Dynamically rescale UI on initial load and whenever the window resizes
    useEffect(() => {
        const updateScale = () => {
            if (!autoFit) return;
            const width = canvasRef.current?.clientWidth || window.innerWidth;
            setZoom(computeFitZoom(width));
            setPanOffset((prev) => ({ x: 0, y: prev.y }));
        };

        updateScale();
        window.addEventListener('resize', updateScale);

        let observer;
        if (typeof ResizeObserver !== 'undefined' && canvasRef.current) {
            observer = new ResizeObserver(updateScale);
            observer.observe(canvasRef.current);
        }

        return () => {
            window.removeEventListener('resize', updateScale);
            if (observer) observer.disconnect();
        };
    }, [autoFit]);

    // Card Positions (including generated mind map nodes)
    const [cardPositions, setCardPositions] = useState({
        controls: { x: 50, y: 50 },
        router: { x: 50, y: 430 },
        swarm: { x: 500, y: 50 },
        terminal: { x: 500, y: 350 },
        editor: { x: 980, y: 50 },
        preview: { x: 980, y: 470 },
        caching: { x: 50, y: 730 },
        instatic: { x: 1450, y: 50 },
        node_center: { x: 1500, y: 400 },
        node_coding: { x: 1850, y: 200 },
        node_strategy: { x: 1850, y: 600 },
        node_research: { x: 1200, y: 200 },
        node_daily: { x: 1200, y: 600 },
        node_gen_coding_0: { x: 2200, y: 100 },
        node_gen_coding_1: { x: 2200, y: 300 },
        node_gen_strategy_0: { x: 2200, y: 600 },
        node_gen_research_0: { x: 900, y: 150 },
        node_gen_daily_0: { x: 900, y: 650 },
        auditor: { x: 50, y: 920 },
        workflow: { x: 980, y: 730 },
        gitnexus: { x: 50, y: 1450 },
        webllm: { x: 500, y: 620 },
        quantGrid: { x: 1600, y: 50 },
        voiceAgent: { x: 980, y: 50 },
        gitnexusScanner: { x: 50, y: 1450 },
        optimizer3d: { x: 700, y: 1450 },
        infra: { x: 50, y: 1950 },
        ragHub: { x: 900, y: 1950 },
        blogAutomator: { x: 50, y: 2550 },
        enterpriseSuite: { x: 900, y: 2550 },
        computeRouter: { x: 50, y: 3100 },
        ghostAutopilot: { x: 900, y: 3100 },
        abEngine: { x: 50, y: 3650 },
        clientPortal: { x: 900, y: 3650 },
        revenueRecovery: { x: 50, y: 4200 },
        warRoom: { x: 900, y: 4200 },
        omnichannel: { x: 50, y: 4750 },
        attentionHeatmap: { x: 900, y: 4750 },
        healingSentry: { x: 50, y: 5300 },
        personaStudio: { x: 900, y: 5300 },
        pricingRadar: { x: 50, y: 5850 },
        complianceSentry: { x: 900, y: 5850 },
        b2bNegotiation: { x: 50, y: 6400 },
        predictiveLTV: { x: 900, y: 6400 },
        voiceDevPod: { x: 50, y: 6950 },
        mobileBridge: { x: 900, y: 6950 },
        fastlaneAutopilot: { x: 50, y: 7500 },
        rejectionShield: { x: 900, y: 7500 },
        deviceSimulator: { x: 50, y: 8050 },
        adversarialHarness: { x: 900, y: 8050 },
        complianceCockpit: { x: 50, y: 8600 },
        seoGeoEngine: { x: 900, y: 8600 },
        standardsRadar: { x: 50, y: 9150 },
        zeroMockRig: { x: 900, y: 9150 },
        localizationEngine: { x: 50, y: 9700 },
        crashlyticsSentry: { x: 900, y: 9700 },
        launchChecklists: { x: 50, y: 10250 }
    });

    const [activeDragCard, setActiveDragCard] = useState(null);
    const [cardDragStart, setCardDragStart] = useState({ x: 0, y: 0 });

    // Handle Card Dragging (scale-aware)
    const handleCardMouseDown = (e, cardKey) => {
        e.stopPropagation();
        if (e.target.closest('button, input, textarea, select, a, label')) return;
        const pos = cardPositions[cardKey] || { x: 0, y: 0 };
        setActiveDragCard(cardKey);
        setCardDragStart({
            x: e.clientX / zoom - pos.x,
            y: e.clientY / zoom - pos.y
        });
    };

    const handleCanvasMouseDown = (e) => {
        if (e.button === 0) { // Left click
            setIsDraggingCanvas(true);
            setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
        }
    };

    const handleMouseMove = (e) => {
        if (activeDragCard) {
            const newX = Math.round(e.clientX / zoom - cardDragStart.x);
            const newY = Math.round(e.clientY / zoom - cardDragStart.y);
            setCardPositions(prev => ({
                ...prev,
                [activeDragCard]: { x: newX, y: newY }
            }));
        } else if (isDraggingCanvas) {
            setPanOffset({
                x: Math.round(e.clientX - dragStart.x),
                y: Math.round(e.clientY - dragStart.y)
            });
        }
    };

    const handleMouseUp = () => {
        setIsDraggingCanvas(false);
        setActiveDragCard(null);
    };

    const handleZoom = (factor) => {
        setAutoFit(false);
        setZoom(prev => Math.min(1.5, Math.max(0.25, Number((prev + factor).toFixed(2)))));
    };

    const jumpToSection = (sectionTopY) => {
        const width = canvasRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1440);
        const fit = autoFit ? computeFitZoom(width) : zoom;
        if (autoFit) setZoom(fit);
        setPanOffset({ x: 0, y: Math.round(-sectionTopY * fit + 76) });
    };

    const resetCanvas = () => {
        const width = canvasRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1440);
        setAutoFit(true);
        setZoom(computeFitZoom(width));
        setPanOffset({ x: 0, y: 16 });
        setCardPositions({
            controls: { x: 50, y: 50 },
            router: { x: 50, y: 430 },
            swarm: { x: 500, y: 50 },
            terminal: { x: 500, y: 350 },
            editor: { x: 980, y: 50 },
            preview: { x: 980, y: 470 },
            caching: { x: 50, y: 730 },
            instatic: { x: 1450, y: 50 },
            node_center: { x: 1500, y: 400 },
            node_coding: { x: 1850, y: 200 },
            node_strategy: { x: 1850, y: 600 },
            node_research: { x: 1200, y: 200 },
            node_daily: { x: 1200, y: 600 },
            node_gen_coding_0: { x: 2200, y: 100 },
            node_gen_coding_1: { x: 2200, y: 300 },
            node_gen_strategy_0: { x: 2200, y: 600 },
            node_gen_research_0: { x: 900, y: 150 },
            node_gen_daily_0: { x: 900, y: 650 },
            auditor: { x: 50, y: 920 },
            workflow: { x: 980, y: 730 },
            gitnexus: { x: 50, y: 1450 },
            webllm: { x: 500, y: 620 },
            quantGrid: { x: 1600, y: 50 },
            voiceAgent: { x: 980, y: 50 },
            gitnexusScanner: { x: 50, y: 1450 },
            optimizer3d: { x: 700, y: 1450 },
            infra: { x: 50, y: 1950 },
            ragHub: { x: 900, y: 1950 },
            blogAutomator: { x: 50, y: 2550 },
            enterpriseSuite: { x: 900, y: 2550 },
            computeRouter: { x: 50, y: 3100 },
            ghostAutopilot: { x: 900, y: 3100 },
            abEngine: { x: 50, y: 3650 },
            clientPortal: { x: 900, y: 3650 },
            revenueRecovery: { x: 50, y: 4200 },
            warRoom: { x: 900, y: 4200 },
            omnichannel: { x: 50, y: 4750 },
            attentionHeatmap: { x: 900, y: 4750 },
            healingSentry: { x: 50, y: 5300 },
            personaStudio: { x: 900, y: 5300 },
            pricingRadar: { x: 50, y: 5850 },
            complianceSentry: { x: 900, y: 5850 },
            b2bNegotiation: { x: 50, y: 6400 },
            predictiveLTV: { x: 900, y: 6400 },
            voiceDevPod: { x: 50, y: 6950 },
            mobileBridge: { x: 900, y: 6950 },
            fastlaneAutopilot: { x: 50, y: 7500 },
            rejectionShield: { x: 900, y: 7500 },
            deviceSimulator: { x: 50, y: 8050 },
            adversarialHarness: { x: 900, y: 8050 },
            complianceCockpit: { x: 50, y: 8600 },
            seoGeoEngine: { x: 900, y: 8600 },
            standardsRadar: { x: 50, y: 9150 },
            zeroMockRig: { x: 900, y: 9150 },
            localizationEngine: { x: 50, y: 9700 },
            crashlyticsSentry: { x: 900, y: 9700 },
            launchChecklists: { x: 50, y: 10250 }
        });
    };

    // Process Real GDPR Zip File
    const processRealGDPRArchive = async (file) => {
        if (!file) return;
        setUploadedFile({ name: file.name, size: (file.size / (1024 * 1024)).toFixed(2) + ' MB' });
        
        // Well-designed URR Warning for large files
        if (file.size > 2000 * 1024 * 1024) {
            setLogs([{ 
                type: 'error', 
                text: '⚠️ Warning: This archive is over 2GB. Unzipping it entirely in the browser RAM might cause performance hiccups or freeze the tab. For massive archives, it is highly recommended to upload segmented exports (e.g. download your data in 1GB chunks from Facebook/Instagram).'
            }]);
            // Give user a moment to read warning before proceeding
            await new Promise(r => setTimeout(r, 4000));
        }

        setLogs([
            { type: 'system', text: `📥 Uploaded GDPR data archive: ${file.name}` },
            { type: 'system', text: '📦 Initializing local JSZip extraction engine...' }
        ]);

        try {
            const rawNodes = await GDPRZipParser.parseGDPRArchive(file, (msg) => {
                setLogs(prev => [...prev, { type: 'research', text: msg }]);
            });

            if (rawNodes.length > 0) {
                setLogs(prev => [
                    ...prev,
                    { type: 'system', text: '🧬 [MindmapGenerator] Categorizing and clustering extracted items by semantic themes...' }
                ]);

                // Small timeout to allow UI to render logs
                setTimeout(() => {
                    const map = generator.generateMindMap(rawNodes);
                    setMindmapNodes(map.nodes);
                    setMindmapConnections(map.connections);
                    setLogs(prev => [
                        ...prev,
                        { type: 'coding', text: `✅ [MindmapGenerator] Ingested ${rawNodes.length} nodes. Drawing cognitive mind map links.` }
                    ]);
                }, 1000);
            } else {
                setLogs(prev => [...prev, { type: 'system', text: '⚠️ No recognized Facebook or Instagram data found in this zip.' }]);
            }
        } catch (err) {
            setLogs(prev => [...prev, { type: 'error', text: `❌ Failed to parse archive: ${err.message}` }]);
        }
    };

    // Run TDD self-healing loop
    const handleRunAgent = () => {
        if (runningTask) return;
        setRunningTask(true);
        setTaskStep(1);
        setCodeOutput('');
        setLogs([
            { type: 'system', text: '🚀 Ephemeral Docker Sandbox initiated. Volume mounting workspace directories...' },
            { type: 'research', text: '🔎 [Feynman Researcher] Dispatched parallel crawlers to arXiv and Google Scholar...' },
        ]);

        setTimeout(() => {
            setLogs(prev => [
                ...prev,
                { type: 'verifier', text: '🛡️ [Feynman Verifier] Verifying citation sources... Grounding complete.' },
                { type: 'router', text: '🔀 [Model Router] Subtask routed to Gemini 1.5 Pro (Cloud).' }
            ]);
            setTaskStep(2);
        }, 1200);

        setTimeout(() => {
            setLogs(prev => [
                ...prev,
                { type: 'coding', text: '💻 [OpenHands Sandbox] Generating TDD coding files. Running initial unit tests...' },
                { type: 'error', text: '❌ [TDD Fail - RED] FAIL: PortFinder.spec.js > checks connection' },
                { type: 'error', text: '   TypeError: Cannot read properties of undefined (reading "port")' }
            ]);
            setCodeOutput(`// Buggy Port Prober code
export function probePort(server) {
    // BUG: Missing check if server is initialized
    return server.address().port;
}`);
            setTaskStep(3);
        }, 2500);

        setTimeout(() => {
            setLogs(prev => [
                ...prev,
                { type: 'system', text: '🔧 [Self-Healing Controller] TDD Test Failure caught. Diagnosis: Null server evaluation error.' },
                { type: 'coding', text: '💻 [Self-Healing Controller] Patching file with guard clauses...' }
            ]);
            setTaskStep(4);
        }, 4500);

        setTimeout(() => {
            setLogs(prev => [
                ...prev,
                { type: 'coding', text: '✅ [TDD Pass - GREEN] PASS: PortFinder.spec.js > checks connection' },
                { type: 'system', text: '🚀 Code compiled successfully.' }
            ]);
            setCodeOutput(`// Fixed Port Prober code
export function probePort(server) {
    if (!server || !server.address()) {
        return 3333; // Default fallback port
    }
    return server.address().port;
}`);
            setTaskStep(5);
            setRunningTask(false);
        }, 6500);
    };

    // ML Pipeline Training SSE connection
    const handleTrainLoRA = () => {
        if (runningTask) return;
        setRunningTask(true);
        setLogs([
            { type: 'system', text: '🧠 Connecting to local ML Bridge (port 3335)...' }
        ]);
        
        const eventSource = new EventSource('http://localhost:3335/api/train');
        
        eventSource.onmessage = (e) => {
            const data = JSON.parse(e.data);
            if (data.type === 'done') {
                setRunningTask(false);
                eventSource.close();
                setLogs(prev => [...prev, { type: 'system', text: `✅ Pipeline finished with code ${data.code}` }]);
            } else {
                // Split multi-line messages for nicer terminal rendering
                const lines = data.message.split('\n').filter(l => l.trim() !== '');
                setLogs(prev => [
                    ...prev, 
                    ...lines.map(line => ({ 
                        type: data.type === 'error' ? 'error' : 'coding', 
                        text: line 
                    }))
                ]);
            }
        };

        eventSource.onerror = (err) => {
            setLogs(prev => [...prev, { type: 'error', text: '❌ Connection to ML Bridge failed or was lost.' }]);
            setRunningTask(false);
            eventSource.close();
        };
    };

    // Drag-and-drop file upload handlers
    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = () => {
        setIsDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragOver(false);
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            processRealGDPRArchive(files[0]);
        }
    };

    const sectionTabs = [
        { id: 'all', label: 'All Modules' },
        { id: 'checklists', label: `${activeClient.name} Apps Checklists` },
        { id: 'competitive_analysis', label: 'Competitive Analysis & Pricing' },
        { id: 'git_forensics', label: 'Git Forensics & Self-Healing Agent' },
        { id: 'stripe_pricing', label: 'Stripe Pricing & Links' },
        { id: 'store_seo', label: 'Store Cockpit & SEO' },
        { id: 'mobile', label: 'Mobile & Simulators' },
        { id: 'data_hotfix', label: 'Data Rig & Hotfixes' },
        { id: 'ai_core', label: 'AI Core & WebGPU' },
        { id: 'infra_rag', label: 'Infra & RAG' },
        { id: 'autopilot_ab', label: 'Autopilot & Queues' },
        { id: 'revenue_b2b', label: 'Revenue, Omnichannel & B2B' },
    ];

    const showSec = (id) => activeSection === 'all' || activeSection === id;

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-[#0B0C10] via-[#12141A] to-[#1A1C24] text-slate-200 overflow-x-hidden">
            <Helmet>
                <title>Matrix Autonomous Engineering Lab | sentAIent.com</title>
            </Helmet>

            <div className="relative z-50">
                <Header />
            </div>
            <div className="h-14 sm:h-16 md:h-20" />

            {/* Sticky Responsive Section Filter Bar */}
            <div className="sticky top-11 sm:top-14 md:top-16 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
                <div className="w-full max-w-[1920px] mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 overflow-x-auto">
                    {sectionTabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveSection(tab.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
                                activeSection === tab.id
                                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-500/20'
                                    : 'bg-slate-900/80 text-slate-400 hover:text-slate-100 hover:bg-slate-800 border border-slate-800'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            <main
                ref={canvasRef}
                className="w-full max-w-[1920px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 space-y-10"
            >
                {/* DEDICATED SEPARATE VIEW: Competitive Market, Pricing Tiers & Feature Intelligence */}
                {activeSection === 'competitive_analysis' && (
                    <section className="space-y-4">
                        <CompetitiveAnalysisView
                            initialAppId={competitiveTargetId}
                            onOpenStripeStudio={() => setActiveSection('stripe_pricing')}
                        />
                    </section>
                )}

                {/* SECTION 1: Active Client Apps Launch Readiness Checklists */}
                {showSec('checklists') && (
                    <section className="space-y-4">
                        <LaunchReadinessChecklist
                            activeClient={activeClient}
                            onClientChange={setActiveClient}
                            onOpenGitForensics={() => setActiveSection('git_forensics')}
                            onOpenCompetitiveAnalysis={(appId) => {
                                if (appId) setCompetitiveTargetId(appId);
                                setActiveSection('competitive_analysis');
                            }}
                        />
                    </section>
                )}

                {/* SECTION 1A: Autonomous Git Forensics, Multi-Agent Collision Guard & Self-Healing Agent */}
                {showSec('git_forensics') && (
                    <section className="space-y-4">
                        <GitForensicsSentry />
                    </section>
                )}

                {/* SECTION 1B: Stripe API Price & Purchasing Link Studio */}
                {showSec('stripe_pricing') && (
                    <section className="space-y-4">
                        <StripePriceManager clientName={activeClient.name} />
                    </section>
                )}

                {/* SECTION 2: Store Cockpit & SEO */}
                {showSec('store_seo') && (
                    <section className="space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-pink-400 font-mono px-1">
                            App Store Submission, Pre-Flight &amp; Universal SEO / GEO
                        </h2>
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                            <div className="min-w-0 w-full"><AppStoreComplianceCockpit /></div>
                            <div className="min-w-0 w-full"><UniversalSEOGeoEngine /></div>
                            <div className="min-w-0 w-full"><AppStoreRejectionShield /></div>
                            <div className="min-w-0 w-full"><FastlaneAutopilot /></div>
                        </div>
                    </section>
                )}

                {/* SECTION 3: Mobile & Device Lab */}
                {showSec('mobile') && (
                    <section className="space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-400 font-mono px-1">
                            Mobile Runtime Bridge, Multi-Device Simulator, i18n &amp; Adversarial Review
                        </h2>
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                            <div className="min-w-0 w-full"><UniversalMobileBridge /></div>
                            <div className="min-w-0 w-full min-h-[540px] flex flex-col"><InteractiveDeviceSimulator /></div>
                            <div className="min-w-0 w-full"><GlobalLocalizationEngine /></div>
                            <div className="min-w-0 w-full"><AdversarialReviewHarness /></div>
                        </div>
                    </section>
                )}

                {/* SECTION 4: Data Rig, Standards Radar & Hotfixes */}
                {showSec('data_hotfix') && (
                    <section className="space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 font-mono px-1">
                            Zero-Mock Data Rig, Standards Radar, Crashlytics &amp; Compliance
                        </h2>
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                            <div className="min-w-0 w-full"><ZeroMockDataRig /></div>
                            <div className="min-w-0 w-full"><SelfEvolvingStandardsRadar /></div>
                            <div className="min-w-0 w-full"><CrashlyticsHotfixSentry /></div>
                            <div className="min-w-0 w-full"><ComplianceSentry /></div>
                        </div>
                    </section>
                )}

                {/* SECTION 5: AI Core, Swarm & Local WebGPU */}
                {showSec('ai_core') && (
                    <section className="space-y-6">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-400 font-mono px-1">
                            AI Core, Swarm Execution &amp; Local WebGPU Inference
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-start">
                            {/* Card 1: Controls & Uploader */}
                            <div className="w-full min-w-0 p-6 bg-slate-950/80 backdrop-blur border border-slate-800 rounded-2xl shadow-2xl space-y-4">
                                <div className="flex items-center gap-2 pb-2 border-b border-slate-900">
                                    <span className="text-lg">📦</span>
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-100">Swarm Input &amp; Controls</h3>
                                        <p className="text-[10px] text-slate-400">Ingest GDPR archives or set prompts</p>
                                    </div>
                                </div>

                                <input
                                    type="file"
                                    className="hidden"
                                    ref={fileInputRef}
                                    accept=".zip"
                                    onChange={(e) => {
                                        if (e.target.files.length > 0) processRealGDPRArchive(e.target.files[0]);
                                    }}
                                />
                                <div
                                    onDragOver={handleDragOver}
                                    onDragLeave={handleDragLeave}
                                    onDrop={handleDrop}
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`border border-dashed p-4 rounded-xl text-center cursor-pointer transition-colors ${
                                        isDragOver ? 'border-blue-500 bg-blue-500/5' : 'border-slate-800 hover:border-slate-700/60 bg-slate-900/10'
                                    }`}
                                >
                                    <Icon name="UploadCloud" size={24} className="text-slate-400 mx-auto mb-2" />
                                    <div className="text-xs font-semibold text-slate-300 break-words">
                                        {uploadedFile ? uploadedFile.name : 'Upload GDPR ZIP Archive'}
                                    </div>
                                    <p className="text-[10px] text-slate-500 mt-1">
                                        {uploadedFile ? `${uploadedFile.size} - Ready` : 'Drag folders or click to upload your Meta export'}
                                    </p>
                                </div>

                                <textarea
                                    value={promptInput}
                                    onChange={(e) => setPromptInput(e.target.value)}
                                    rows={2}
                                    className="w-full bg-slate-900/60 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500/50 resize-none font-sans"
                                />

                                <div className="flex justify-between items-center bg-slate-900/40 p-2 rounded-xl border border-slate-900">
                                    <span className="text-xs text-slate-400">Runtime Target</span>
                                    <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                                        <button onClick={() => setDeploymentMode('tauri')} className={`px-2 py-0.5 rounded text-[10px] font-semibold ${deploymentMode === 'tauri' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>Tauri</button>
                                        <button onClick={() => setDeploymentMode('web')} className={`px-2 py-0.5 rounded text-[10px] font-semibold ${deploymentMode === 'web' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>Web</button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 pt-1">
                                    <Button onClick={handleRunAgent} loading={runningTask} variant="default" size="sm" iconName="Play" className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs">
                                        Launch Swarm
                                    </Button>
                                    <Button onClick={() => fileInputRef.current?.click()} variant="outline" size="sm" iconName="Database" className="border-slate-800 hover:bg-slate-800/40 text-slate-300 text-xs">
                                        Parse Zip Archive
                                    </Button>
                                </div>
                                <Button onClick={handleTrainLoRA} disabled={runningTask} variant="outline" size="sm" iconName="Cpu" className="w-full mt-2 border-purple-500/50 hover:bg-purple-500/10 text-purple-400 text-xs">
                                    Train LoRA ML Model
                                </Button>
                            </div>

                            {/* Card 2, 7 & 3 */}
                            <div className="w-full min-w-0 space-y-6">
                                <div className="p-6 bg-slate-950/80 backdrop-blur border border-slate-800 rounded-2xl shadow-2xl space-y-4">
                                    <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-900">
                                        <Icon name="Shuffle" size={16} className="text-amber-400" />
                                        Model Router &amp; Credits
                                    </h3>
                                    <div className="space-y-3">
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-xs text-slate-400">
                                                <span>Local WebGPU / VRAM</span>
                                                <span>{localVram}%</span>
                                            </div>
                                            <div className="w-full bg-slate-900 rounded-full h-1.5 border border-slate-800">
                                                <div className="bg-blue-500 h-full rounded-full" style={{ width: `${localVram}%` }} />
                                            </div>
                                        </div>
                                        <div className="text-xs space-y-1.5 text-slate-400">
                                            <div className="flex justify-between p-2 bg-slate-900/30 rounded border border-slate-900">
                                                <span>Fast Tier</span>
                                                <span className="text-emerald-400 font-mono">qwen2.5-coder:7b</span>
                                            </div>
                                            <div className="flex justify-between p-2 bg-slate-900/30 rounded border border-slate-900">
                                                <span>Frontier Synthesis</span>
                                                <span className="text-blue-400 font-mono">gemini-2.5-pro</span>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                                            <div className="bg-slate-900/30 p-2.5 rounded-xl border border-slate-800 text-center">
                                                <span className="text-[10px] text-slate-500">CREDIT BALANCE</span>
                                                <div className="text-lg font-bold mt-0.5 text-slate-200">${creditBalance.toFixed(2)}</div>
                                            </div>
                                            <div className="bg-slate-900/30 p-2.5 rounded-xl border border-slate-800 text-center">
                                                <span className="text-[10px] text-slate-500">CACHE HITS</span>
                                                <div className="text-lg font-bold mt-0.5 text-emerald-400">{cacheSavings.hits}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 bg-slate-950/80 backdrop-blur border border-slate-800 rounded-2xl shadow-2xl space-y-4">
                                    <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-900">
                                        <Icon name="Network" size={16} className="text-blue-400" />
                                        Agent Swarm Monitor
                                    </h3>
                                    <div className="grid grid-cols-2 gap-3 text-center text-xs">
                                        <div className={`p-2.5 rounded-xl border ${taskStep === 1 ? 'border-amber-500 bg-amber-500/5 text-amber-400' : 'border-slate-800'}`}>
                                            <div className="font-semibold">Researcher Node</div>
                                            <span className="text-[10px] opacity-75">Feynman Scholar</span>
                                        </div>
                                        <div className={`p-2.5 rounded-xl border ${taskStep === 2 ? 'border-blue-500 bg-blue-500/5 text-blue-400' : 'border-slate-800'}`}>
                                            <div className="font-semibold">Verifier Node</div>
                                            <span className="text-[10px] opacity-75">Grounded Audit</span>
                                        </div>
                                        <div className={`p-2.5 rounded-xl border ${(taskStep === 3 || taskStep === 4) ? 'border-purple-500 bg-purple-500/5 text-purple-400' : 'border-slate-800'}`}>
                                            <div className="font-semibold">Coder Sandbox</div>
                                            <span className="text-[10px] opacity-75">Isolated Exec</span>
                                        </div>
                                        <div className={`p-2.5 rounded-xl border ${taskStep === 5 ? 'border-emerald-500 bg-emerald-500/5 text-emerald-400' : 'border-slate-800'}`}>
                                            <div className="font-semibold">Reviewer Node</div>
                                            <span className="text-[10px] opacity-75">TDD Checker</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Card 4, 5 & 6: Terminal, Editor & Preview */}
                            <div className="w-full min-w-0 p-6 bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl space-y-4">
                                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-900">
                                    <Icon name="Terminal" size={16} className="text-slate-400" />
                                    Execution Logs &amp; Patch Output
                                </h3>
                                <div className="max-h-44 overflow-y-auto bg-slate-900/30 p-3 rounded-xl border border-slate-800 font-mono text-xs space-y-1.5 text-slate-300">
                                    {logs.length === 0 ? (
                                        <div className="text-slate-500 italic">Waiting for swarm or archive triggers...</div>
                                    ) : (
                                        logs.map((log, i) => (
                                            <div key={i} className={`break-words ${
                                                log.type === 'error' ? 'text-rose-400' :
                                                log.type === 'system' ? 'text-slate-400' :
                                                log.type === 'coding' ? 'text-emerald-400' :
                                                'text-blue-400'
                                            }`}>
                                                {log.text}
                                            </div>
                                        ))
                                    )}
                                </div>
                                <div className="max-h-44 overflow-auto bg-slate-900/30 p-3 rounded-xl border border-slate-800 font-mono text-xs text-emerald-400 whitespace-pre-wrap break-words">
                                    {codeOutput ? <code>{codeOutput}</code> : <span className="text-slate-500 italic">No patch output yet.</span>}
                                </div>
                                {taskStep === 5 && (
                                    <div className="w-full text-center p-3 border border-emerald-500/20 bg-emerald-500/5 rounded-xl">
                                        <span className="text-xs font-semibold text-emerald-400">FixedPortFinder Module Compiled Successfully</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Mindmap Nodes Grid (when GDPR zip parsed) */}
                        {mindmapNodes.length > 0 && (
                            <div className="p-5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3">
                                <h3 className="text-sm font-bold text-slate-100">Generated Knowledge Graph Nodes ({mindmapNodes.length})</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                    {mindmapNodes.map((node) => (
                                        <button
                                            key={node.id}
                                            onClick={() => setSelectedNode(node)}
                                            className="text-left p-4 rounded-xl border border-slate-800 bg-slate-900/70 hover:border-cyan-500/50 transition-colors space-y-1.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[10px] font-mono uppercase text-cyan-400">{node.type}</span>
                                                {node.count && <span className="text-[10px] text-blue-400">{node.count} sources</span>}
                                            </div>
                                            <h4 className="text-xs font-bold text-slate-100 break-words">{node.label}</h4>
                                            <p className="text-xs text-slate-400 break-words">{node.summary}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                            <div className="w-full min-w-0 min-h-[480px] p-5 bg-slate-950/80 border border-slate-800 rounded-2xl flex flex-col space-y-3">
                                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-900">
                                    <Icon name="Cpu" size={16} className="text-indigo-400" />
                                    Local WebGPU LLM (Zero Server)
                                </h3>
                                <div className="flex-1 min-h-[400px] rounded-xl overflow-hidden border border-slate-800">
                                    <LocalWebLLM />
                                </div>
                            </div>

                            <div className="w-full min-w-0 min-h-[480px] p-5 bg-slate-950/80 border border-slate-800 rounded-2xl flex flex-col space-y-3">
                                <h3 className="text-sm font-bold text-slate-100 flex items-center justify-between pb-2 border-b border-slate-900">
                                    <span className="flex items-center gap-2">
                                        <Icon name="Activity" size={16} className="text-emerald-400" />
                                        Enterprise Quant Grid
                                    </span>
                                    <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">RxDB Offline-First</span>
                                </h3>
                                <div className="flex-1 min-h-[400px] rounded-xl overflow-hidden border border-slate-800">
                                    <QuantDataGrid />
                                </div>
                            </div>

                            <div className="w-full min-w-0 h-[500px] p-5 bg-slate-950/80 border border-slate-800 rounded-2xl flex flex-col space-y-3">
                                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-900">
                                    <Icon name="GitBranch" size={16} className="text-pink-400" />
                                    Agent Orchestration (LangGraph + Mem0)
                                </h3>
                                <div className="flex-1 rounded-xl overflow-hidden border border-slate-800">
                                    <WorkflowEditor />
                                </div>
                            </div>

                            <div className="w-full min-w-0 h-[500px] p-5 bg-slate-950/80 border border-slate-800 rounded-2xl flex flex-col space-y-3">
                                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-900">
                                    <Icon name="Box" size={16} className="text-cyan-400" />
                                    GitNexus 3D Architecture Map
                                </h3>
                                <div className="flex-1 rounded-xl overflow-hidden border border-slate-800 relative">
                                    <CodeGraphViewer3D />
                                </div>
                            </div>

                            <div className="w-full min-w-0 p-5 bg-slate-950/80 border border-slate-800 rounded-2xl">
                                <VoiceAgent />
                            </div>

                            <div className="w-full min-w-0 p-6 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-4">
                                <h3 className="text-sm font-bold text-slate-100 flex items-center justify-between pb-2 border-b border-slate-900">
                                    <span className="flex items-center gap-2">
                                        <Icon name="Database" size={16} className="text-cyan-400" />
                                        Instatic CMS Engine
                                    </span>
                                    <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">Bun + SQLite</span>
                                </h3>
                                <div className="text-xs space-y-2 text-slate-400">
                                    <div className="flex justify-between p-2.5 bg-slate-900/30 rounded-xl border border-slate-900">
                                        <span>Visual Pages Generated</span>
                                        <span className="text-slate-200 font-mono">index, pricing, dashboard</span>
                                    </div>
                                    <div className="flex justify-between p-2.5 bg-slate-900/30 rounded-xl border border-slate-900">
                                        <span>QuickJS-WASM Sandbox</span>
                                        <span className="text-cyan-400 font-mono">Isolated Worker active</span>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <Button
                                        onClick={() => setLogs(prev => [...prev, { type: 'coding', text: '✓ Instatic: Synchronized visual pages to SQLite.' }])}
                                        variant="default"
                                        size="sm"
                                        className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg"
                                    >
                                        Visual Page Sync
                                    </Button>
                                    <Button
                                        onClick={() => setLogs(prev => [...prev, { type: 'research', text: '🔎 Instatic: Mounted QuickJS-WASM plugins.' }])}
                                        variant="outline"
                                        size="sm"
                                        className="flex-1 border-slate-800 text-slate-300 hover:bg-slate-900 rounded-lg text-xs"
                                    >
                                        Mount SDK Sandbox
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* SECTION 6: Infra, GitNexus & RAG */}
                {showSec('infra_rag') && (
                    <section className="space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400 font-mono px-1">
                            GitNexus Scanner, 3D Optimizer, Infra Orchestrator &amp; Enterprise RAG
                        </h2>
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                            <div className="min-w-0 w-full"><GitHubRepoScanner /></div>
                            <div className="min-w-0 w-full"><AssetOptimizer3D /></div>
                            <div className="min-w-0 w-full"><AppInfraOrchestrator /></div>
                            <div className="min-w-0 w-full"><RAGDocumentHub /></div>
                            <div className="min-w-0 w-full"><RepolyzeBlogAutomator /></div>
                            <div className="min-w-0 w-full"><EnterpriseIntegrationSuite /></div>
                        </div>
                    </section>
                )}

                {/* SECTION 7: Autopilot, Distributed Compute & A/B */}
                {showSec('autopilot_ab') && (
                    <section className="space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-400 font-mono px-1">
                            Distributed Compute Router, Ghost Autopilot, A/B Engine &amp; Client Portal
                        </h2>
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                            <div className="min-w-0 w-full"><DistributedComputeRouter /></div>
                            <div className="min-w-0 w-full"><GhostAutopilotAuditor /></div>
                            <div className="min-w-0 w-full"><AutonomousABEngine /></div>
                            <div className="min-w-0 w-full"><ClientPortalWorkspace /></div>
                        </div>
                    </section>
                )}

                {/* SECTION 8: Revenue, War Room, Omnichannel & B2B */}
                {showSec('revenue_b2b') && (
                    <section className="space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 font-mono px-1">
                            Revenue Recovery, War Room, Omnichannel, B2B &amp; Voice DevPod
                        </h2>
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                            <div className="min-w-0 w-full"><RevenueRecoveryEngine /></div>
                            <div className="min-w-0 w-full"><MatrixWarRoom /></div>
                            <div className="min-w-0 w-full"><OmnichannelBridge /></div>
                            <div className="min-w-0 w-full"><PredictiveAttentionHeatmap /></div>
                            <div className="min-w-0 w-full"><SelfHealingSentry /></div>
                            <div className="min-w-0 w-full"><PersonaPromptStudio /></div>
                            <div className="min-w-0 w-full"><CompetitorPricingRadar /></div>
                            <div className="min-w-0 w-full"><B2BNegotiationEngine /></div>
                            <div className="min-w-0 w-full"><PredictiveLTVAnalytics /></div>
                            <div className="min-w-0 w-full"><VoiceDevPod /></div>
                        </div>
                    </section>
                )}

                {/* Selected Mind Map Node details modal */}
                <AnimatePresence>
                    {selectedNode && (
                        <div className="fixed inset-0 z-50 flex items-center justify-end">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setSelectedNode(null)}
                                className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
                            />

                            <motion.div
                                initial={{ x: '100%' }}
                                animate={{ x: 0 }}
                                exit={{ x: '100%' }}
                                className="relative w-full max-w-md h-full bg-slate-950 border-l border-slate-800 p-6 shadow-2xl z-10 flex flex-col justify-between"
                            >
                                <div className="space-y-6 overflow-y-auto">
                                    <div className="flex items-center justify-between pb-3 border-b border-slate-900">
                                        <h3 className="text-sm font-bold text-slate-100">{selectedNode.label}</h3>
                                        <button onClick={() => setSelectedNode(null)} className="p-1 text-slate-500 hover:text-slate-300">
                                            <Icon name="X" size={16} />
                                        </button>
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Summary</h4>
                                        <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/40 p-3 rounded-xl border border-slate-900">
                                            {selectedNode.summary}
                                        </p>
                                    </div>

                                    {selectedNode.details && (
                                        <div className="space-y-2">
                                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Generated Strategic Steps</h4>
                                            <div className="text-xs text-emerald-400 font-mono bg-slate-900/40 p-3 rounded-xl border border-slate-900 whitespace-pre-wrap">
                                                {selectedNode.details}
                                            </div>
                                        </div>
                                    )}

                                    {selectedNode.sources && (
                                        <div className="space-y-2">
                                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Originating Data Sources</h4>
                                            <ul className="space-y-1.5">
                                                {selectedNode.sources.map((src, i) => (
                                                    <li key={i} className="text-xs text-slate-300 bg-slate-900/60 p-2 rounded-lg border border-slate-800 flex items-center gap-2 break-all">
                                                        <span className="text-blue-400">🔗</span>
                                                        {src}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>

                                <div className="pt-4 border-t border-slate-900 flex justify-end">
                                    <Button onClick={() => setSelectedNode(null)} variant="default" size="sm" className="bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800">
                                        Close Panel
                                    </Button>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>
            </main>
        </div>
    );
}
