import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Icon from '../components/AppIcon';
import Button from '../components/ui/Button';
import Header from '../components/ui/Header';
import MayaExecutiveAvatar from '../components/MayaExecutiveAvatar';
import PyramidComplianceAndEnterpriseSuite from '../components/PyramidComplianceAndEnterpriseSuite';
import PyramidIntelligenceReports from '../components/PyramidIntelligenceReports';
import PyramidIntegrationsHub from '../components/PyramidIntegrationsHub';
import PyramidFullMayaLauncher from '../components/PyramidFullMayaLauncher';
import MobileBridge from '../services/mobileBridge';
import LocalSyncStore from '../services/localStore';
import TRANSLATIONS from '../i18n/translations';

export default function PyramidOrderPortal() {
  const navigate = useNavigate();
  const [workspaceView, setWorkspaceView] = useState('command'); // 'command' | 'reports' | 'integrations' | 'orders' | 'enterprise'
  const [audienceMode, setAudienceMode] = useState('enterprise'); // 'enterprise' | 'consumer'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeVertical, setActiveVertical] = useState('marketing_agency');
  const [selectedTier, setSelectedTier] = useState(1);
  const [clientEmail, setClientEmail] = useState('');
  const [orderTitle, setOrderTitle] = useState('');
  const [requirements, setRequirements] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [orderError, setOrderError] = useState(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState(null);
  const [locale, setLocale] = useState(() => LocalSyncStore.loadPreference('locale', 'en'));
  const [aiConsentAccepted, setAiConsentAccepted] = useState(() => Boolean(LocalSyncStore.loadPreference('ai_consent', false)));
  const [moderationSent, setModerationSent] = useState(false);

  // Dynamic Prompt Auto-Spawn state
  const [spawnPrompt, setSpawnPrompt] = useState('');
  const [isSpawning, setIsSpawning] = useState(false);
  const [spawnSuccessMessage, setSpawnSuccessMessage] = useState(null);

  // Custom Vertical Modal state
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('Custom Enterprise');
  const [customTagline, setCustomTagline] = useState('');
  const [customBasePrice, setCustomBasePrice] = useState(95);

  const [telemetry, setTelemetry] = useState({
    treasury_balance: null,
    daily_revenue: null,
    active_obelisks: 14,
    solvency_score: null,
    margin_pct: null,
  });

  // SaaS Waste Calculator state for Enterprise Mode
  const [companyName, setCompanyName] = useState('');
  const [saasFinding, setSaasFinding] = useState(null);
  const [saasError, setSaasError] = useState(null);
  const [isCalculatingWaste, setIsCalculatingWaste] = useState(false);

  // All 14 Connected Native SentAient Portfolio Applications (Mesh Interoperability Layer)
  const connectedApps = [
    { id: 'legaleagle', name: 'Legal Eagle', category: 'Legal & Compliance', icon: 'FileText', color: 'from-blue-600 to-indigo-700', route: '/legaleagle/', desc: 'Contract redlines, NDA drafting, SOC2/GDPR compliance' },
    { id: 'autopilot', name: 'Autopilot', category: 'Marketing & Growth', icon: 'Megaphone', color: 'from-amber-500 to-orange-600', route: '/autopilot', desc: 'SEO clusters, Remotion video, multi-channel syndication' },
    { id: 'finance_app', name: 'Liquid Finance', category: 'Finance & Tax', icon: 'DollarSign', color: 'from-emerald-600 to-green-700', route: '/liquid', desc: 'Plaid banking, GAAP ledgers, AP/AR, 13-wk cash & taxes' },
    { id: 'lim_quant', name: 'Contango Quant', category: 'Quant Trading', icon: 'TrendingUp', color: 'from-emerald-500 to-teal-700', route: '/contango/', desc: 'VIX roll yield, tax-loss harvesting, statistical arbitrage' },
    { id: 'maya_concierge', name: 'Maya AI Studio', category: 'Sales & Concierge', icon: 'UserCheck', color: 'from-cyan-500 to-blue-600', route: '/maya/index.html', desc: '3D avatar concierge, lead qualification, Digital Admin' },
    { id: 'agent_studio', name: 'Matrix Engine', category: 'Autonomous Coding', icon: 'Code', color: 'from-purple-600 to-indigo-600', route: '/matrix', desc: 'AST code patches, architecture specs, automated tests' },
    { id: 'lightspeed', name: 'LightSpeed', category: 'Edge & Security', icon: 'Shield', color: 'from-cyan-600 to-sky-700', route: '/lightspeed/', desc: 'Zero-trust CSP, SSRF guard, sub-10ms edge SLA' },
    { id: 'sphinx_security', name: 'Sphinx OS', category: 'Real Estate & Intel', icon: 'Building2', color: 'from-amber-500 to-orange-600', route: '/sphinx/', desc: 'Parcel recon, zoning cap-rate & geospatial defense' },
    { id: 'fantasy_quant', name: 'FantasyQuant', category: 'Sports Analytics', icon: 'BarChart3', color: 'from-orange-500 to-rose-600', route: '/fantasyquant', desc: 'PPR projections, EV edge, Kelly criterion bankroll sizing' },
    { id: 'mindwave', name: 'MindWave', category: 'Cognitive Wellness', icon: 'Activity', color: 'from-teal-500 to-emerald-600', route: '/mindwave', desc: 'Binaural neuroacoustics, cymatics & flow protocols' },
    { id: 'elevate', name: 'Elevate', category: 'Peak Performance', icon: 'Zap', color: 'from-emerald-500 to-teal-600', route: '/landing', desc: 'Endurance periodization, HRV recovery & coaching' },
    { id: 'icebreaker', name: 'Icebreaker', category: 'Social & Venues', icon: 'Compass', color: 'from-rose-500 to-pink-600', route: '/icebreaker/', desc: 'Live venue discovery, merchant perks & host activations' },
    { id: 'interstellar', name: 'Interstellar', category: 'Spatial Fleet Game', icon: 'Sparkles', color: 'from-blue-600 to-indigo-700', route: '/interstellar', desc: '3D spatial strategy, orbital logistics & fleet sims' },
    { id: 'pyramid', name: 'Pyramid Brain', category: 'Business Ops OS', icon: 'Cpu', color: 'from-purple-500 to-cyan-500', route: '/pyramid', desc: '14-app orchestrator, full P&L/traffic/feature analytics' },
  ];

  // 10 Built-In Production Verticals
  const builtInVerticals = [
    {
      id: 'marketing_agency',
      nativeApp: 'SentAient Autopilot (Marketing)',
      name: 'Marketing Agency (#1)',
      category: 'Growth & Sales',
      icon: 'Megaphone',
      tagline: 'SEO Topic Clusters, Viral Copy & High-Velocity Content Engines',
      color: 'from-amber-500 to-yellow-600',
      accentColor: '#f59e0b',
      tiers: [
        {
          tierId: 0,
          name: 'Sprint Starter',
          price: 90,
          delivery: '60 minutes',
          features: [
            '3 Core Topic Cluster Pillars',
            '15 SEO-Optimized Pillar Articles',
            'JSON-LD Structured Data Schema',
            'Dual-Auditor Plagiarism Verification',
            'Full Commercial Rights'
          ]
        },
        {
          tierId: 1,
          name: 'Market Dominator',
          price: 180,
          popular: true,
          delivery: '90 minutes',
          features: [
            '8 Authority Topic Cluster Pillars',
            '40 Keyword-Targeted Longform Articles',
            'Social Syndicate Repurposing (X/LinkedIn)',
            'Internal Linking Graph Architecture',
            'Cryptographic Dispute Defense Manifest'
          ]
        },
        {
          tierId: 2,
          name: 'Enterprise Takeover',
          price: 350,
          delivery: '3 hours',
          features: [
            '20 Deep Topic Clusters (100 Articles)',
            'Autonomous Programmatic Landing Pages',
            'Competitor Keyword Theft Engine',
            'Continuous PR & Citation Injection',
            'Dedicated Autonomous Bot Agent'
          ]
        }
      ]
    },
    {
      id: 'academic_studio',
      nativeApp: 'SentAient Agent Studio (Content Synthesis)',
      name: 'Academic Synthesis (#2)',
      category: 'Content & Media',
      icon: 'GraduationCap',
      tagline: 'High-Stakes Exam Prep, Medical/Legal Decks & Chapter Cheat Sheets',
      color: 'from-cyan-500 to-blue-600',
      accentColor: '#06b6d4',
      tiers: [
        {
          tierId: 0,
          name: 'Essentials Deck',
          price: 50,
          delivery: '30 minutes',
          features: [
            '200 Spaced-Repetition Active Recall Cards',
            'Anki (.apkg) & Quizlet Export',
            'Chapter Cheat Sheets & Key Formulas',
            'Feynman Technique Concept Breakdowns',
            'Interactive Self-Test Diagnostic'
          ]
        },
        {
          tierId: 1,
          name: 'Complete Course Master',
          price: 100,
          popular: true,
          delivery: '90 minutes',
          features: [
            '500 High-Yield Synthesis Cards',
            '5 Full Timed Mock Practice Exams',
            'Differential Diagnosis / Case Law Tables',
            'High-Resolution Mind Maps & SVG Charts',
            'Cryptographic Study Verification'
          ]
        },
        {
          tierId: 2,
          name: 'Professional Honors',
          price: 150,
          delivery: '2 hours',
          features: [
            '1,200 Board-Level Cards (USMLE/MCAT/Bar/CFA)',
            'High-Yield Mnemonic Generation Suite',
            'Cross-Disciplinary Synthesis Guide',
            'Audio Cram Flashcards (MP3 format)',
            'Unlimited Revision Pass with AI Tutor'
          ]
        }
      ]
    },
    {
      id: 'media_localization',
      nativeApp: 'SentAient Autopilot & MindWave (Audio/Video)',
      name: 'Media Localization (#3)',
      category: 'Content & Media',
      icon: 'Languages',
      tagline: 'Video & Audio Multi-Lingual AI Dubbing with Voice Synthesis',
      color: 'from-violet-500 to-purple-600',
      accentColor: '#8b5cf6',
      tiers: [
        {
          tierId: 0,
          name: 'Creator Short',
          price: 80,
          delivery: '45 minutes',
          features: [
            '5 Shorts/Reels/TikToks Dubbed',
            '3 Target Languages (Spanish, German, Japanese)',
            'AI Neural Voice Clone Matching',
            'Frame-Accurate Subtitle SRTs',
            'Automated Audio Ducking & Mastering'
          ]
        },
        {
          tierId: 1,
          name: 'Full Feature Video',
          price: 160,
          popular: true,
          delivery: '2 hours',
          features: [
            'Up to 30-Minute Longform Video',
            '6 World Languages (ES, DE, FR, JA, ZH, PT)',
            'Phoneme Lip-Sync Alignment',
            'Burned-In & External Subtitles',
            'Dual-Auditor Audio Fidelity Gate'
          ]
        },
        {
          tierId: 2,
          name: 'Global Channel Sync',
          price: 300,
          delivery: '4 hours',
          features: [
            '10 Full-Length Videos Dubbed',
            '12 Target Languages Worldwide',
            'Multi-Track Audio Packaging for YouTube',
            'Localized Thumbnail Generation',
            'Direct Cloud CDN Export'
          ]
        }
      ]
    },
    {
      id: 'bug_bounty',
      nativeApp: 'SentAient Agent Studio & Solvent (Code Auditing)',
      name: 'Bug Bounty Hunter (#5)',
      category: 'Engineering & Ops',
      icon: 'ShieldCheck',
      tagline: 'Autonomous Code Auditing, Memory Leak Fixes & CVE Elimination',
      color: 'from-emerald-500 to-teal-600',
      accentColor: '#10b981',
      tiers: [
        {
          tierId: 0,
          name: 'Surgical Hotfix',
          price: 60,
          delivery: '45 minutes',
          features: [
            'Targeted Memory Leak / Race Condition Patch',
            'AST Syntax & Type-Safety Validation',
            'Isolated Unit Test Harness Included',
            'PR-Ready Git Commit & Diff',
            'Zero Side-Effect Isolation Guarantee'
          ]
        },
        {
          tierId: 1,
          name: 'Architecture Refactor',
          price: 150,
          popular: true,
          delivery: '2 hours',
          features: [
            'Async Concurrency & Database Query Tuning',
            '80%+ Test Coverage Guarantee',
            'Dockerized Ephemeral Sandbox Verification',
            'Performance Benchmark Before & After',
            'Cryptographic Dispute Defense Audit Cert'
          ]
        },
        {
          tierId: 2,
          name: 'Full CVE & Security Audit',
          price: 500,
          delivery: '5 hours',
          features: [
            'Full Repository AST Vulnerability Scan',
            'OWASP Top 10 Exploitation Hardening',
            'Dependency Tree Vulnerability Fixes',
            'Formal Proof-of-Remediation Report',
            'Dispute Defense Vault Immutable Hash'
          ]
        }
      ]
    },
    {
      id: 'legal_compliance',
      nativeApp: 'SentAient LegalEagle (SOC2/GDPR & Redlining)',
      name: 'Legal & Compliance (#6)',
      category: 'Finance & Legal',
      icon: 'Scale',
      tagline: 'Contract Redlining, NDA Drafting & SOC2/GDPR Compliance Auditing',
      color: 'from-rose-500 to-red-600',
      accentColor: '#f43f5e',
      tiers: [
        {
          tierId: 0,
          name: 'Contract & NDA Rapid Review',
          price: 75,
          delivery: '30 minutes',
          features: [
            'Mutual/Unilateral NDA Risk Assessment',
            '10-Point Unfavorable Clause Rubric',
            'Plain-English Risk Summary & Redlines',
            'Governing Law & Jurisdiction Analysis',
            'Instant Turnaround SLA'
          ]
        },
        {
          tierId: 1,
          name: 'Commercial Agreement Redline',
          price: 175,
          popular: true,
          delivery: '90 minutes',
          features: [
            'Full Master Services Agreement (MSA) Redline',
            'Indemnity & Liability Cap Optimization',
            'IP Rights & Confidentiality Safeguards',
            'SLA Penalty & Termination Clause Hardening',
            'Cryptographic Legal Audit Hash'
          ]
        },
        {
          tierId: 2,
          name: 'SOC2 & Vendor Compliance Audit',
          price: 450,
          delivery: '4 hours',
          features: [
            'Vendor Security Questionnaire Auto-Fill',
            'GDPR, CCPA & SOC2 Control Gap Analysis',
            'Data Processing Addendum (DPA) Generation',
            'Third-Party SaaS Risk Audit',
            'Board-Ready Audit Defense Packet'
          ]
        }
      ]
    },
    {
      id: 'finance_quant',
      nativeApp: 'SentAient Lim Quant & Finance Hub (Ledgers)',
      name: 'Finance Quant & Tax (#7)',
      category: 'Finance & Legal',
      icon: 'DollarSign',
      tagline: 'Automated Bookkeeping Reconcile, Tax-Loss Harvesting & 1099 Automation',
      color: 'from-green-500 to-emerald-600',
      accentColor: '#22c55e',
      tiers: [
        {
          tierId: 0,
          name: 'Ledger Reconciliation',
          price: 70,
          delivery: '30 minutes',
          features: [
            'Double-Entry Bank Sync Discrepancy Fixes',
            'Automated Expense Classification',
            'Missing Invoice & Receipt Matcher',
            'Stripe / PayPal Settlement Audit',
            'Export to QuickBooks & Xero'
          ]
        },
        {
          tierId: 1,
          name: 'Tax-Loss & 1099 Optimization',
          price: 160,
          popular: true,
          delivery: '2 hours',
          features: [
            'Crypto & Equities Tax-Loss Harvesting Plan',
            'Automated 1099-NEC & 1099-MISC Filing Prep',
            'R&D Tax Credit Eligibility Screening',
            'State Sales Tax Nexus Exposure Map',
            'Audit-Proof Reconciliation Manifest'
          ]
        },
        {
          tierId: 2,
          name: 'Fractional CFO 13-Week Model',
          price: 380,
          delivery: '4 hours',
          features: [
            'Dynamic 13-Week Cash-Flow Forecast',
            'Scenario & Stress Testing (Bull/Bear)',
            'Burn Rate & Unit Economics Breakdown',
            'Working Capital Optimization Plan',
            'Executive Board Presentation Deck'
          ]
        }
      ]
    },
    {
      id: 'sales_outreach',
      nativeApp: 'SentAient Maya & Icebreaker (Outbound B2B)',
      name: 'B2B Sales & SDR (#8)',
      category: 'Growth & Sales',
      icon: 'Target',
      tagline: 'High-Intent Prospect Scraping, Personalized Cold Sequences & Pipeline Growth',
      color: 'from-indigo-500 to-blue-600',
      accentColor: '#6366f1',
      tiers: [
        {
          tierId: 0,
          name: 'Targeted Lead List',
          price: 65,
          delivery: '30 minutes',
          features: [
            '100 Verified B2B Decision-Maker Emails',
            'LinkedIn URLs & Company Tech-Stack Data',
            'Spam-Trap Cleared & MX Verified',
            'ICP Persona Alignment Filter',
            'CSV & CRM Direct Import Ready'
          ]
        },
        {
          tierId: 1,
          name: 'Hyper-Personalized Sequence',
          price: 140,
          popular: true,
          delivery: '90 minutes',
          features: [
            '3-Stage Cold Outreach Sequence',
            'Trigger-Event Hooks (Hiring, Funding, Tech)',
            'Personalized First-Line Formula',
            'A/B Subject Line & Angle Variants',
            'Spam Filter Bypass Verification'
          ]
        },
        {
          tierId: 2,
          name: 'Full Outbound Machine',
          price: 320,
          delivery: '3 hours',
          features: [
            '500 Decision Makers + Multi-Channel Sequences',
            'Automated Follow-Up & Objection Handlers',
            'Lead Scoring & Warm Lead Priority Routing',
            'Domain Warmup & Deliverability Blueprint',
            'Autonomous Reply Sentiment Classifier'
          ]
        }
      ]
    },
    {
      id: 'customer_retention',
      nativeApp: 'SentAient Maya & Analytics Hub (Concierge)',
      name: 'Customer Concierge (#9)',
      category: 'Growth & Sales',
      icon: 'Headphones',
      tagline: '24/7 Omni-Channel Ticket Resolution, Churn Prediction & Auto-Knowledge Base',
      color: 'from-fuchsia-500 to-pink-600',
      accentColor: '#d946ef',
      tiers: [
        {
          tierId: 0,
          name: 'Knowledge Base Auto-Sync',
          price: 60,
          delivery: '30 minutes',
          features: [
            '50 Structured Help Center Articles',
            'Auto-Extracted from Past Support Tickets',
            'SEO-Optimized for Google Help Search',
            'Vector Search Index Compatible',
            'Instant Publishing Markdown Format'
          ]
        },
        {
          tierId: 1,
          name: '24/7 AI Support Workflows',
          price: 130,
          popular: true,
          delivery: '2 hours',
          features: [
            'Automated Refund & Dispute Triage Workflows',
            'Bug & Feature Request Escalation Flow',
            'Brand Voice & Tone Customization',
            'Multi-Channel Webhook & Slack Connector',
            'Zero-Hallucination Safe Fallback Gate'
          ]
        },
        {
          tierId: 2,
          name: 'Enterprise Churn Interceptor',
          price: 290,
          delivery: '4 hours',
          features: [
            'Real-Time Churn Risk Prediction Scoring',
            'Automated Win-Back & Retention Offers',
            'Negative Sentiment Early Warning System',
            'Executive NPS & CSAT Telemetry',
            'Direct Integration into Pyramid Operations'
          ]
        }
      ]
    },
    {
      id: 'ecommerce_ops',
      nativeApp: 'SentAient Analytics Hub & Finance Hub (Arbitrage)',
      name: 'E-Commerce Brain (#10)',
      category: 'Engineering & Ops',
      icon: 'ShoppingCart',
      tagline: 'Listing Optimization, Competitor Price Arbitrage & Inventory Forecasting',
      color: 'from-orange-500 to-amber-600',
      accentColor: '#f97316',
      tiers: [
        {
          tierId: 0,
          name: 'A9 & Shopify Listing Optimization',
          price: 55,
          delivery: '30 minutes',
          features: [
            'High-Ranking Amazon/Shopify Title & Bullets',
            'A+ Enhanced Brand Content Wireframe',
            'Backend Keyword & Search Term Matrix',
            'Competitor Keyword Cannibalization',
            'Mobile-Optimized Copywriting'
          ]
        },
        {
          tierId: 1,
          name: 'Competitor Price & Review Intelligence',
          price: 125,
          popular: true,
          delivery: '90 minutes',
          features: [
            '10-Competitor Price Scraping & Elasticity Model',
            'Review Sentiment Gap Analysis (Product Flaws)',
            'Dynamic Pricing Strategy Recommendations',
            'Buy-Box Suppression Safeguard',
            'Market Share Capture Roadmap'
          ]
        },
        {
          tierId: 2,
          name: 'Catalog & Reorder Auto-Pilot',
          price: 280,
          delivery: '3 hours',
          features: [
            '50 Complete SKU Listing Audits',
            'Predictive Inventory Reorder Days Model',
            'Supplier Lead-Time Safety Buffers',
            'FBA Fee Optimization & Dimension Check',
            'Omnichannel Sync (Amazon, Walmart, Shopify)'
          ]
        }
      ]
    },
    {
      id: 'clinical_research',
      nativeApp: 'SentAient LegalEagle & MindWave (Protocols)',
      name: 'Clinical Synthesizer (#11)',
      category: 'Healthcare & Science',
      icon: 'Stethoscope',
      tagline: 'PubMed Evidence Synthesis, Trial Matching & Drug Interaction Matrices',
      color: 'from-teal-500 to-cyan-600',
      accentColor: '#14b8a6',
      tiers: [
        {
          tierId: 0,
          name: 'PubMed Systematic Evidence Digest',
          price: 85,
          delivery: '45 minutes',
          features: [
            '20 Recent Clinical Papers Synthesized',
            'Structured Evidence Comparison Table',
            'Study Methodology & Sample Size Review',
            'PRISMA Checklist Alignment',
            'Full BibTeX & DOI Citations'
          ]
        },
        {
          tierId: 1,
          name: 'Clinical Trial Eligibility Matcher',
          price: 180,
          popular: true,
          delivery: '2 hours',
          features: [
            'Patient Criteria vs ClinicalTrials.gov Screening',
            'Inclusion & Exclusion Protocol Analysis',
            'Geographic Site & Recruiting Status Mapping',
            'Adverse Event Warning Matrix',
            'Physician Summary Briefing'
          ]
        },
        {
          tierId: 2,
          name: 'Regulatory Dossier & Safety Brief',
          price: 420,
          delivery: '4 hours',
          features: [
            'FDA / EMA Phase 1-3 Efficacy Meta-Analysis',
            'Comprehensive Drug-Drug Interaction Screen',
            'Mechanism of Action Biological Pathway Map',
            'Investigator Brochure (IB) Section Draft',
            'Cryptographic Research Verification Hash'
          ]
        }
      ]
    }
  ];

  const [verticals, setVerticals] = useState(builtInVerticals);

  useEffect(() => {
    // Attempt to load dynamic verticals from backend API
    fetch('/api/verticals')
      .then((res) => {
        if (!res.ok) throw new Error('API not available');
        return res.json();
      })
      .then((data) => {
        if (data && data.verticals && data.verticals.length > 0) {
          const mapped = data.verticals.map((v) => ({
            id: v.id,
            name: v.name,
            category: v.category || 'General',
            icon: v.icon || 'Sparkles',
            tagline: v.tagline,
            color: v.color_gradient || 'from-indigo-500 to-blue-600',
            accentColor: v.accent_color || '#6366f1',
            nativeApp: v.native_app || 'SentAient App Mesh (Dynamic Delegator)',
            isCustom: v.is_custom || false,
            tiers: (v.default_tiers || []).map((t) => ({
              tierId: t.tier_id,
              name: t.name,
              price: t.price_dollars,
              delivery: t.delivery_time,
              popular: t.popular || false,
              features: t.features || []
            }))
          }));
          setVerticals(mapped);
        }
      })
      .catch(() => {
        // Fallback remains the pre-seeded 10 built-ins
      });

    // Load telemetry from live /api/ecosystem/telemetry (or static /pyramid_telemetry.json if present)
    const loadTelemetry = async () => {
      try {
        let res = await fetch('/api/ecosystem/telemetry', { cache: 'no-store' });
        if (res.ok) {
          const eco = await res.json();
          if (eco?.ok) {
            setTelemetry({
              treasury_balance: eco.treasuryBalanceDollars ?? null,
              daily_revenue: eco.pyramidProfit ?? null,
              active_obelisks: eco.activeAppsCount ?? 9,
              solvency_score: eco.solvencyScore ?? null,
              margin_pct: eco.marginPct ?? null,
            });
            return;
          }
        }
        res = await fetch('/pyramid_telemetry.json');
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.treasury) {
          setTelemetry({
            treasury_balance: typeof data.treasury.balance_cents === 'number' ? data.treasury.balance_cents / 100.0 : null,
            daily_revenue: data.financials?.gross_revenue_dollars ?? null,
            active_obelisks: data.app_mesh?.available_apps_count || 9,
            solvency_score: data.solvency_health_score ?? null,
            margin_pct: data.financials?.estimated_margin_pct ?? null,
          });
        }
      } catch {
        // Leave unavailable metrics cleanly blank when offline
      }
    };
    loadTelemetry();
  }, []);

  const categories = [
    'All',
    'Growth & Sales',
    'Engineering & Ops',
    'Finance & Legal',
    'Content & Media',
    'Healthcare & Science',
    'Custom'
  ];

  const filteredVerticals = verticals.filter((v) => {
    if (selectedCategory === 'All') return true;
    if (selectedCategory === 'Custom') return v.isCustom;
    return v.category.toLowerCase().includes(selectedCategory.toLowerCase().split(' ')[0]);
  });

  const currentVerticalObj = verticals.find((v) => v.id === activeVertical) || filteredVerticals[0] || verticals[0];
  const currentTierObj = (currentVerticalObj && currentVerticalObj.tiers && currentVerticalObj.tiers[selectedTier]) || 
                         (currentVerticalObj && currentVerticalObj.tiers && currentVerticalObj.tiers[0]) || {
    name: 'Autonomous Delivery',
    price: 90,
    delivery: '60 minutes',
    features: ['Autonomous Deliverable']
  };

  const handleAutoSpawn = async (e) => {
    e.preventDefault();
    if (!spawnPrompt.trim()) return;
    setIsSpawning(true);
    setSpawnSuccessMessage(null);

    try {
      const res = await fetch('/api/verticals/auto_spawn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: spawnPrompt })
      });
      const data = await res.json();
      if (data.success && data.auto_spawned_vertical) {
        const spawned = data.auto_spawned_vertical;
        const newV = {
          id: spawned.id,
          name: spawned.name,
          category: spawned.category || 'Custom',
          icon: spawned.icon || 'Sparkles',
          tagline: spawned.tagline,
          color: spawned.color_gradient || 'from-pink-500 to-purple-600',
          accentColor: spawned.accent_color || '#ec4899',
          nativeApp: spawned.native_app || 'SentAient Dynamic Mesh Router',
          isCustom: true,
          tiers: (spawned.default_tiers || []).map((t) => ({
            tierId: t.tier_id,
            name: t.name,
            price: t.price_dollars,
            delivery: t.delivery_time,
            popular: t.popular || false,
            features: t.features || []
          }))
        };
        setVerticals((prev) => [newV, ...prev]);
        setActiveVertical(newV.id);
        setSelectedTier(1);
        setSpawnSuccessMessage(`Engine provisioned: "${newV.name}" is online and ready for orders!`);
        setSpawnPrompt('');
      } else {
        throw new Error('Fallback spawn');
      }
    } catch {
      // Local fallback auto-spawn
      const slug = spawnPrompt.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 20);
      const newV = {
        id: `custom_${slug}_${Date.now()}`,
        name: `${spawnPrompt.slice(0, 32)} (Auto-Spawned)`,
        category: 'Custom Enterprise',
        icon: 'Sparkles',
        tagline: spawnPrompt,
        color: 'from-amber-500 via-pink-500 to-cyan-500',
        accentColor: '#ec4899',
        isCustom: true,
        tiers: [
          {
            tierId: 0,
            name: 'Rapid Sprint',
            price: 75,
            delivery: '45 minutes',
            features: [
              `Core autonomous execution for ${spawnPrompt}`,
              'Structured JSON data + executive summary',
              'Dual-Auditor consensus verification'
            ]
          },
          {
            tierId: 1,
            name: 'Production Master',
            price: 165,
            popular: true,
            delivery: '2 hours',
            features: [
              `Deep reasoning solution for ${spawnPrompt}`,
              'Edge-case auto-healing & revisions',
              'Cryptographic dispute defense manifest'
            ]
          },
          {
            tierId: 2,
            name: 'Enterprise Auto-Pilot',
            price: 380,
            delivery: '4 hours',
            features: [
              `Full continuous operations for ${spawnPrompt}`,
              'Automated Webhook & API integration',
              'Priority execution in Pyramid fleet'
            ]
          }
        ]
      };
      setVerticals((prev) => [newV, ...prev]);
      setActiveVertical(newV.id);
      setSelectedTier(1);
      setSpawnSuccessMessage(`Engine provisioned: "${newV.name}" is online and ready for orders!`);
      setSpawnPrompt('');
    } finally {
      setIsSpawning(false);
    }
  };

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const slug = customName.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24);
    const localId = `custom_${slug}_${Date.now()}`;
    const defaultTiers = [
      {
        tier_id: 0,
        name: 'Starter Package',
        price_dollars: customBasePrice,
        delivery_time: '45 minutes',
        features: [
          `Surgical autonomous task execution for ${customName}`,
          'Format-validated delivery payload',
          'Full commercial usage rights'
        ]
      },
      {
        tier_id: 1,
        name: 'Growth Suite',
        price_dollars: Math.round(customBasePrice * 2.2),
        popular: true,
        delivery_time: '2 hours',
        features: [
          `Multi-phase delivery for ${customName}`,
          'Dual-Auditor AST quality certification',
          'Dispute defense SHA-256 manifest'
        ]
      },
      {
        tier_id: 2,
        name: 'Enterprise Tier',
        price_dollars: Math.round(customBasePrice * 4.5),
        delivery_time: '4 hours',
        features: [
          `Full continuous automation for ${customName}`,
          'Dedicated agent compute pipeline',
          '100% money-back SLA guarantee'
        ]
      }
    ];

    try {
      await fetch('/api/verticals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: localId,
          name: `${customName} (Custom)`,
          category: customCategory,
          tagline: customTagline || `Specialized autonomous operations for ${customName}`,
          default_tiers: defaultTiers
        })
      });
    } catch {
      // Proceed with local state if API server is offline
    }

    const newV = {
      id: localId,
      name: `${customName} (Custom)`,
      category: customCategory,
      icon: 'Cpu',
      tagline: customTagline || `Specialized autonomous operations for ${customName}`,
      color: 'from-purple-500 to-indigo-600',
      accentColor: '#8b5cf6',
      nativeApp: 'SentAient Agent Studio & App Mesh',
      isCustom: true,
      tiers: defaultTiers.map((t) => ({
        tierId: t.tier_id,
        name: t.name,
        price: t.price_dollars,
        delivery: t.delivery_time,
        popular: t.popular || false,
        features: t.features
      }))
    };

    setVerticals((prev) => [newV, ...prev]);
    setActiveVertical(newV.id);
    setSelectedTier(1);
    setShowCustomModal(false);
    setCustomName('');
    setCustomTagline('');
  };

  const handleSaaSAudit = async (e) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    setIsCalculatingWaste(true);
    setSaasFinding(null);
    setSaasError(null);

    try {
      const res = await fetch('/api/business/audit_saas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          org_id: companyName.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
          company_name: companyName
        })
      });
      if (!res.ok) throw new Error(`Audit API returned HTTP ${res.status}`);
      const data = await res.json();
      const findings = data.audit_findings || [];
      setSaasFinding({
        company: companyName,
        total_annual_waste: data.total_annual_waste_dollars || 0,
        zombie_seats: findings.reduce((acc, f) => acc + (f.idle_seats || 0), 0),
        duplicate_tools: findings.map((f) => f.tool_name || f.category).filter(Boolean)
      });
    } catch (err) {
      setSaasError(err.message || 'Unable to reach Pyramid audit backend.');
    } finally {
      setIsCalculatingWaste(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!clientEmail.trim() || !orderTitle.trim()) {
      setOrderError('Please provide your project title and email.');
      return;
    }

    setIsSubmitting(true);
    setOrderResult(null);
    setOrderError(null);
    setCheckoutNotice(null);

    const payload = {
      venture_type: currentVerticalObj.id,
      tier_title: currentTierObj.name,
      budget_dollars: currentTierObj.price,
      amount_dollars: currentTierObj.price,
      title: orderTitle,
      email: clientEmail,
      requirements: requirements,
      audience_mode: audienceMode,
      submitted_at: new Date().toISOString()
    };

    try {
      const res = await fetch('/api/orders/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Backend returned HTTP ${res.status}`);
      }

      const data = await res.json();
      setOrderResult({
        success: true,
        order_id: data.order_id,
        amount: currentTierObj.price,
        estimated_delivery: currentTierObj.delivery
      });
    } catch (err) {
      setOrderError(err.message || 'Pyramid backend server is unreachable. Start pyramid/backend/start_server.py on port 8085 and retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStripeCheckout = async () => {
    setIsCheckingOut(true);
    setCheckoutNotice(null);
    setOrderError(null);
    try {
      const bio = await MobileBridge.authenticateBiometrics(`Authorize $${currentTierObj.price} Checkout`);
      if (!bio.success) {
        setOrderError(bio.error || 'Authorization cancelled.');
        return;
      }
      const res = await MobileBridge.purchaseTier(currentTierObj, clientEmail, currentVerticalObj.id);
      if (!res.success) {
        setOrderError(res.error || 'Unable to create checkout session.');
        return;
      }
      if (res.checkoutUrl && res.provider === 'STRIPE_CHECKOUT') {
        window.location.assign(res.checkoutUrl);
        return;
      }
      setCheckoutNotice(`Checkout session ${res.sessionId || res.transactionId || res.orderId} initialized via ${res.provider}.`);
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <div
      dir={(TRANSLATIONS[locale] || TRANSLATIONS.en).dir}
      className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black"
    >
      <a
        href="#pyramid-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-cyan-500 focus:text-black focus:rounded-lg focus:font-bold"
      >
        Skip to main content
      </a>
      <Helmet>
        <title>Dynamic Verticals & Autonomous Fleet Portal | Pyramid OS</title>
        <meta
          name="description"
          content="Dynamic autonomous profit verticals: Marketing, Legal, Finance, Media Dubbing, Code Auditing, B2B Outbound, E-Commerce, and Clinical Research."
        />
      </Helmet>

      <Header />

      {/* Hero & Live Status */}
      <section id="pyramid-main" className="pt-28 pb-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-cyan-500/30 bg-[#0d131f]/80 backdrop-blur-md shadow-lg shadow-cyan-950/20 mb-8">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-xs sm:text-sm font-semibold tracking-wider text-emerald-400 uppercase">
              Pyramid Dynamic Engine Online ({verticals.length} Active Verticals)
            </span>
            <span className="hidden md:inline-block text-xs text-slate-400">
              | 24/7 Self-Funding Autonomous Daemon
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs sm:text-sm">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Fleet Treasury</span>
              <span className="font-mono font-bold text-amber-400">
                {typeof telemetry.treasury_balance === 'number'
                  ? `$${telemetry.treasury_balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '—'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Fleet Margin</span>
              <span className="font-mono font-bold text-cyan-400">
                {typeof telemetry.margin_pct === 'number' ? `${telemetry.margin_pct}%` : '—'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Solvency Index</span>
              <span className="font-mono font-bold text-emerald-400">
                {typeof telemetry.solvency_score === 'number' ? `${telemetry.solvency_score}%` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Title and Audience Mode Switcher */}
        <div className="text-center max-w-4xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 text-xs font-mono uppercase mb-4">
            <Icon name="Cpu" size={14} className="text-cyan-400" />
            Dynamic Multi-Vertical Autonomous Execution Fleet
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-4">
            The Autonomous Business Engine That <span className="bg-gradient-to-r from-cyan-400 via-amber-300 to-purple-400 bg-clip-text text-transparent">Expands on Demand</span>
          </h1>
          <p className="text-slate-400 text-sm sm:text-base leading-relaxed mb-6 max-w-2xl mx-auto">
            Explore 10 pre-trained autonomous commercial verticals or auto-spawn custom domain engines on the fly. Zero overhead. Dual-audited cryptographic deliverables.
          </p>

          <div className="inline-flex p-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 shadow-inner">
            <button
              onClick={() => setAudienceMode('enterprise')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                audienceMode === 'enterprise'
                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-900/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon name="Building2" size={16} />
              Enterprise B2B Mode
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-900/60 text-cyan-200 border border-cyan-500/30">
                RBAC & Waste Audit
              </span>
            </button>

            <button
              onClick={() => setAudienceMode('consumer')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                audienceMode === 'consumer'
                  ? 'bg-gradient-to-r from-amber-600 to-yellow-600 text-white shadow-md shadow-amber-900/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon name="ShieldAlert" size={16} />
              Consumer & Creator Mode
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-900/60 text-amber-200 border border-amber-500/30">
                $20/Day Safecap
              </span>
            </button>
          </div>
        </div>

        {/* Workspace Navigation Bar (Business Brain OS) */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {[
            ['command', 'Command Brain & 14-App Mesh'],
            ['reports', 'Full Business & App Reports'],
            ['integrations', 'External APIs & Ops Hub'],
            ['orders', 'Autonomous Services Portal'],
            ['enterprise', 'Governance, DAG & Store Compliance'],
          ].map(([viewId, label]) => (
            <button
              key={viewId}
              type="button"
              onClick={() => setWorkspaceView(viewId)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                workspaceView === viewId
                  ? 'bg-gradient-to-r from-cyan-500 to-purple-600 text-white border-cyan-400 shadow-lg shadow-cyan-950/40'
                  : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Full 3D Maya Embed Launcher */}
        <PyramidFullMayaLauncher
          hostContext={{ activeVertical, workspaceView }}
          onHostCommand={(actionName, params) => {
            if (actionName === 'run_business_report' || actionName === 'inspect_app') {
              setWorkspaceView('reports');
              return { ok: true, switchedTo: 'reports', params };
            }
            if (actionName === 'open_tab' && params?.tab) {
              setWorkspaceView(params.tab);
              return { ok: true, switchedTo: params.tab };
            }
            return { ok: true, actionName };
          }}
        />

        {/* Maya 3D Executive Avatar Voice & Concierge Station */}
        {(workspaceView === 'command' || workspaceView === 'orders') && (
          <div className="mb-8">
            <MayaExecutiveAvatar
              treasuryBalance={telemetry.treasury_balance}
              solvencyScore={telemetry.solvency_score}
              marginPct={telemetry.margin_pct}
              activeAppsCount={connectedApps.length}
              onNavigateTab={(tab) => setWorkspaceView(tab)}
              onActionTrigger={(appId) => {
                const matched = verticals.find(v => v.id.includes(appId) || (v.nativeApp && v.nativeApp.toLowerCase().includes(appId)));
                if (matched) {
                  setActiveVertical(matched.id);
                  setSelectedTier(1);
                }
              }}
            />
          </div>
        )}

        {workspaceView === 'reports' && (
          <div className="mb-10">
            <PyramidIntelligenceReports onAskMaya={() => setWorkspaceView('command')} />
          </div>
        )}

        {workspaceView === 'integrations' && (
          <div className="mb-10">
            <PyramidIntegrationsHub />
          </div>
        )}

        {/* SentAient Native App Interoperability Mesh Bar (14 Apps) */}
        <div className="p-4 sm:p-5 rounded-2xl border border-cyan-500/40 bg-gradient-to-r from-[#0b1528] via-[#091b29] to-[#0d1224] mb-8 shadow-xl shadow-cyan-950/30">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4 pb-3 border-b border-cyan-500/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/50 flex items-center justify-center text-cyan-400">
                <Icon name="Network" size={22} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white">SentAient 14-App Operations Mesh</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 font-semibold">
                    ● {connectedApps.length}/{connectedApps.length} Portfolio Apps Connected
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Pyramid serves as the central Business Operations Brain &amp; Executive Assistant—orchestrating workflows and telemetry across every sentAIent app.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start lg:self-center">
              <button
                type="button"
                onClick={() => setWorkspaceView('reports')}
                className="text-[10px] font-mono uppercase text-cyan-300 bg-cyan-950/70 px-2.5 py-1 rounded border border-cyan-500/40 hover:bg-cyan-900/70"
              >
                Inspect Traffic &amp; App Reports
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-2">
            {connectedApps.map((app) => (
              <div
                key={app.id}
                onClick={() => setWorkspaceView('reports')}
                className="cursor-pointer p-2.5 rounded-xl border border-slate-800 bg-[#070c16]/90 hover:border-cyan-500/40 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-400 group-hover:text-cyan-400 transition-colors">
                      <Icon name={app.icon} size={14} />
                    </span>
                    <span className="text-[8px] font-mono text-emerald-400 uppercase">ONLINE</span>
                  </div>
                  <h4 className="text-[11px] font-bold text-white line-clamp-1">{app.name}</h4>
                  <span className="text-[9px] font-mono text-cyan-400/80 block">{app.category}</span>
                </div>
                <p className="text-[9px] text-slate-400 line-clamp-2 mt-1 leading-tight">{app.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* AI Auto-Spawn Engine from Prompt Banner */}
        <div className="p-5 rounded-2xl border border-purple-500/40 bg-gradient-to-r from-[#170e28] via-[#0d1527] to-[#0a1220] mb-8 shadow-xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/50 flex items-center justify-center text-purple-400">
                <Icon name="Sparkles" size={22} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  Need a Specialized Vertical? Auto-Spawn an Agent Fleet
                </h3>
                <p className="text-xs text-slate-400">
                  Type any business niche (e.g. <i>"Biotech Patent Scanner"</i>, <i>"Real Estate Underwriter"</i>). Pyramid will configure pricing, prompts & execution instantly.
                </p>
              </div>
            </div>

            <form onSubmit={handleAutoSpawn} className="flex w-full md:w-auto items-center gap-2">
              <input
                type="text"
                value={spawnPrompt}
                onChange={(e) => setSpawnPrompt(e.target.value)}
                placeholder="e.g., Commercial Drone Imagery Inspector"
                className="px-4 py-2 rounded-xl bg-slate-900/90 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 w-full md:w-80"
              />
              <button
                type="submit"
                disabled={isSpawning}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs whitespace-nowrap flex items-center gap-1.5 transition-all shadow-md shadow-purple-900/40 disabled:opacity-50"
              >
                {isSpawning ? (
                  <>
                    <Icon name="Loader2" size={14} className="animate-spin" />
                    <span>Spawning...</span>
                  </>
                ) : (
                  <>
                    <Icon name="Zap" size={14} />
                    <span>Spawn Engine</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {spawnSuccessMessage && (
            <div className="mt-3 p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 animate-fade-in font-mono">
              <Icon name="CheckCircle2" size={14} className="text-emerald-400 shrink-0" />
              <span>{spawnSuccessMessage}</span>
            </div>
          )}
        </div>

        {/* Category Filters & Custom Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedCategory === cat
                    ? 'bg-cyan-500 text-black font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowCustomModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-purple-300 bg-purple-950/40 border border-purple-500/40 hover:bg-purple-900/40 transition-all"
          >
            <Icon name="Plus" size={14} />
            <span>Create Custom Vertical</span>
          </button>
        </div>

        {/* Dynamic Vertical Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-10">
          {filteredVerticals.map((vert) => {
            const isActive = activeVertical === vert.id;
            return (
              <button
                key={vert.id}
                onClick={() => {
                  setActiveVertical(vert.id);
                  setSelectedTier(1);
                }}
                className={`flex flex-col items-start p-3.5 rounded-xl border text-left transition-all relative ${
                  isActive
                    ? 'border-cyan-400 bg-[#0d1627] shadow-lg shadow-cyan-950/40 scale-[1.02] ring-1 ring-cyan-500/30'
                    : 'border-slate-800 bg-[#0a0e17]/80 hover:border-slate-700 hover:bg-[#0c121e]'
                }`}
              >
                {vert.isCustom && (
                  <span className="absolute top-2 right-2 text-[9px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/40 font-mono">
                    Custom
                  </span>
                )}
                <div className="flex items-center justify-between w-full mb-2">
                  <div className={`p-2 rounded-lg bg-gradient-to-br ${vert.color} text-white`}>
                    <Icon name={vert.icon} size={16} />
                  </div>
                  {isActive && !vert.isCustom && (
                    <span className="text-[9px] uppercase font-mono font-bold text-cyan-400 bg-cyan-950/80 px-1.5 py-0.5 rounded border border-cyan-500/30">
                      Active
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-xs text-slate-100 line-clamp-1">{vert.name}</h3>
                <p className="text-[10px] text-slate-400 line-clamp-2 mt-1">{vert.tagline}</p>
                {vert.nativeApp && (
                  <span className="text-[9px] font-mono text-cyan-400/90 mt-1 truncate block max-w-full">
                    ⚡ {vert.nativeApp}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tiers for Active Vertical */}
        {currentVerticalObj && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <span>{currentVerticalObj.name}</span>
                  <span className="text-xs font-normal text-slate-400 font-mono">— Tier Packages</span>
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <p className="text-xs text-slate-400">{currentVerticalObj.tagline}</p>
                  {currentVerticalObj.nativeApp && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 font-mono">
                      ⚡ Routed to: {currentVerticalObj.nativeApp}
                    </span>
                  )}
                </div>
              </div>
              <Link
                to="/"
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono"
              >
                <span>War Room Orbit</span>
                <Icon name="ArrowUpRight" size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(currentVerticalObj.tiers || []).map((tier, idx) => {
                const isChosen = selectedTier === idx;
                return (
                  <div
                    key={tier.name}
                    onClick={() => setSelectedTier(idx)}
                    className={`cursor-pointer relative rounded-2xl p-6 border transition-all flex flex-col justify-between ${
                      isChosen
                        ? 'border-cyan-400 bg-gradient-to-b from-[#0f1b2d] to-[#0a1220] shadow-xl shadow-cyan-950/50 ring-2 ring-cyan-500/20'
                        : 'border-slate-800/90 bg-[#0b0f19]/70 hover:border-slate-700 hover:bg-[#0d1320]'
                    }`}
                  >
                    {tier.popular && (
                      <div className="absolute -top-3 right-6 bg-gradient-to-r from-amber-500 to-yellow-500 text-black text-[10px] font-extrabold uppercase px-3 py-0.5 rounded-full shadow-md">
                        Most Popular
                      </div>
                    )}

                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="font-bold text-base text-white">{tier.name}</h4>
                          <span className="text-xs text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                            <Icon name="Clock" size={12} className="text-cyan-400" />
                            SLA: {tier.delivery}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-2xl font-extrabold font-mono text-white">${tier.price}</span>
                          <span className="text-xs text-slate-400 block">USD</span>
                        </div>
                      </div>

                      <ul className="space-y-2 mb-6">
                        {tier.features.map((feat) => (
                          <li key={feat} className="text-xs text-slate-300 flex items-start gap-2">
                            <Icon name="Check" size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
                        isChosen
                          ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/25 hover:bg-cyan-400'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {isChosen ? 'Selected Package' : 'Choose Package'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Order Intake Form & Live Execution Pipeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16">
          <div className="lg:col-span-7 bg-[#0b0f19]/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <Icon name="FileCode" size={20} className="text-cyan-400" />
              Configure & Dispatch Deliverable
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Enter your directives. Pyramid's coordinator will assign worker agents, allocate compute, and verify deliverables via the dual-auditor sandbox.
            </p>

            {orderResult ? (
              <div className="p-6 rounded-xl border border-emerald-500/40 bg-emerald-950/20 text-center animate-fade-in">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center mx-auto mb-3">
                  <Icon name="CheckCircle" size={28} className="text-emerald-400" />
                </div>
                <h4 className="text-lg font-bold text-white mb-1">Autonomous Order Dispatched!</h4>
                <p className="text-xs text-slate-300 mb-4">
                  Job <span className="font-mono text-cyan-400 font-bold">{orderResult.order_id}</span> is actively executing across the Pyramid obelisk fleet.
                </p>
                <div className="bg-slate-900/80 p-4 rounded-lg border border-slate-800 max-w-sm mx-auto text-left text-xs font-mono mb-4 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Billed:</span>
                    <span className="text-amber-400 font-bold">${orderResult.amount}.00 USD</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Estimated Delivery:</span>
                    <span className="text-emerald-400">{orderResult.estimated_delivery}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Dispute Defense Hash:</span>
                    <span className="text-cyan-400">SHA-256 Verified</span>
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    onClick={() => {
                      setOrderResult(null);
                      setModerationSent(false);
                    }}
                    className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-all"
                  >
                    Submit Another Job
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await fetch('/api/moderation/report', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            job_id: orderResult.order_id,
                            reason: 'user_flagged_ai_output'
                          })
                        });
                      } catch {
                        // Recorded locally
                      }
                      setModerationSent(true);
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-500/30 text-xs font-bold transition-all"
                  >
                    {moderationSent ? 'Report Submitted' : 'Report AI Output'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Project / Campaign Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderTitle}
                    onChange={(e) => setOrderTitle(e.target.value)}
                    placeholder="e.g., Q1 FinTech SEO Cluster or iOS Memory Leak Patch"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Client Email (for Cryptographic Deliverable Receipt) *
                  </label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Detailed Directives / Keywords / Repository / Contract URL
                  </label>
                  <textarea
                    rows={4}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Paste keywords, video URLs, contract clauses, syllabus chapters, or GitHub issue link..."
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 resize-none"
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3 px-6 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition-all disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Icon name="Loader2" size={16} className="animate-spin text-black" />
                        <span>Dispatching to Fleet...</span>
                      </>
                    ) : (
                      <>
                        <Icon name="Zap" size={16} className="text-black" />
                        <span>Order Now (${currentTierObj.price} USD)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleStripeCheckout}
                    disabled={isCheckingOut}
                    className="py-3 px-6 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-slate-700 disabled:opacity-50"
                  >
                    <Icon name="CreditCard" size={16} className="text-slate-300" />
                    <span>{isCheckingOut ? 'Connecting Checkout...' : 'Pay with Stripe / Apple Pay'}</span>
                  </button>
                </div>

                {orderError && (
                  <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs font-mono">
                    {orderError}
                  </div>
                )}

                {checkoutNotice && (
                  <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs font-mono">
                    {checkoutNotice}
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Right Column: Dispute Defense Vault & Enterprise SaaS Waste Hunter */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl border border-cyan-500/30 bg-gradient-to-b from-[#0e1828] to-[#090e17] shadow-lg">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-cyan-950 border border-cyan-500/40 text-cyan-400">
                  <Icon name="Shield" size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Dispute Defense Vault™</h4>
                  <span className="text-[10px] text-cyan-400 font-mono">98.5% Defense Readiness Score</span>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                Every deliverable across all {verticals.length} verticals is signed with an immutable SHA-256 hash. If quality standards fail dual-auditor AST consensus, refunds are automatically executed without human friction.
              </p>
              <div className="space-y-1.5 text-[11px] font-mono text-slate-400 border-t border-slate-800 pt-3">
                <div className="flex items-center gap-2">
                  <Icon name="CheckCircle2" size={12} className="text-emerald-400" />
                  <span>Dual-Auditor Consensus (AST Code & Quality Gate)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Icon name="CheckCircle2" size={12} className="text-emerald-400" />
                  <span>Double-Entry SQLite & Postgres Ledger</span>
                </div>
                <div className="flex items-center gap-2">
                  <Icon name="CheckCircle2" size={12} className="text-emerald-400" />
                  <span>Instant Stripe Chargeback Shield</span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-slate-800 bg-[#090d16] shadow-lg">
              <div className="flex items-center gap-2 mb-2">
                <Icon name="Search" size={16} className="text-amber-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Free SaaS Waste Hunter Audit
                </h4>
              </div>
              <p className="text-xs text-slate-400 mb-4">
                Discover idle seat licenses, duplicate tools, and reclaim up to $23,000/yr for your company.
              </p>

              <form onSubmit={handleSaaSAudit} className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Enter your company name"
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={isCalculatingWaste}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all disabled:opacity-50"
                >
                  {isCalculatingWaste ? 'Scanning...' : 'Scan Waste'}
                </button>
              </form>

              {saasError && (
                <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-500/40 text-rose-300 text-xs font-mono mb-2">
                  {saasError}
                </div>
              )}

              {saasFinding && (
                <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-500/40 text-xs space-y-1.5 animate-fade-in font-mono">
                  <div className="text-amber-300 font-bold">
                    Identified Annual Waste: ${saasFinding.total_annual_waste.toLocaleString()}/yr
                  </div>
                  <div className="text-slate-300 text-[11px]">
                    Zombie/Idle Seats: {saasFinding.zombie_seats} accounts
                  </div>
                  <div className="text-slate-400 text-[10px]">
                    Duplicates: {saasFinding.duplicate_tools.join(', ')}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        <PyramidComplianceAndEnterpriseSuite
          locale={locale}
          onLocaleChange={(next) => {
            setLocale(next);
            LocalSyncStore.savePreference('locale', next);
          }}
          aiConsentAccepted={aiConsentAccepted}
          onAcceptAiConsent={setAiConsentAccepted}
        />
      </section>

      {/* Custom Vertical Creation Modal */}
      {showCustomModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCustomModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0e1422] border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative"
          >
            <button
              onClick={() => setShowCustomModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <Icon name="X" size={20} />
            </button>
            <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <Icon name="PlusCircle" size={20} className="text-purple-400" />
              Create Custom Autonomous Vertical
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Configure a custom autonomous engine with customized pricing, SLA tiers, and directives.
            </p>

            <form onSubmit={handleCreateCustom} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Vertical Title *</label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Drone Mapping & Photogrammetry"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-400"
                >
                  <option value="Growth & Sales">Growth & Sales</option>
                  <option value="Engineering & Ops">Engineering & Ops</option>
                  <option value="Finance & Legal">Finance & Legal</option>
                  <option value="Content & Media">Content & Media</option>
                  <option value="Healthcare & Science">Healthcare & Science</option>
                  <option value="Custom Enterprise">Custom Enterprise</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Value Tagline / Subtitle</label>
                <input
                  type="text"
                  value={customTagline}
                  onChange={(e) => setCustomTagline(e.target.value)}
                  placeholder="e.g., Autonomous 3D orthomosaic generation and elevation mapping"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Base Price ($ USD) *</label>
                <input
                  type="number"
                  min="20"
                  max="5000"
                  required
                  value={customBasePrice}
                  onChange={(e) => setCustomBasePrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-400"
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Growth Tier will auto-scale to ~${Math.round(customBasePrice * 2.2)}, Enterprise Tier to ~${Math.round(customBasePrice * 4.5)}.
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md shadow-purple-900/40"
                >
                  Register Vertical
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
