import fs from 'node:fs';
import path from 'node:path';

// Strict source-code-only scanner (excludes .md, .json, lockfiles, dist, build, node_modules)
// so roadmap docs or generic JSON keys never inflate competitive benchmark scores.
const CODE_EXTS = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.py', '.go', '.rs', '.sql', '.swift', '.kt']);
const SKIP_DIRS = new Set([
  'node_modules', '.git', 'vendor', 'dist', 'build', 'out', '.next', '_next', '.github-scan-cache', '.vite', '.vite-cache',
  'coverage', 'Pods', 'testenv', 'venv', '__pycache__', 'fincept_analytics', 'FinceptTerminal_reference',
  'tile_cache', 'Crucix', 'osiris', 'ruview', 'moneyprinterturbo', 'open-seo', 'openmontage',
  'short-video-generator-AI', 'general-legal-mcp', 'contract-risk-auditor', 'tmp_awesome_llm_apps',
  'allama-repo', 'archive', 'scratch', 'react_backup', 'backups_perfect', 'public_html_backup',
  'playwright-report', 'test-results', 'tmp_npm', 'images', 'avatars', 'audio', 'sounds',
]);

function scanCodeOnly(dirsInput, pattern, workspaceRoot, maxFiles = 350) {
  const dirs = Array.isArray(dirsInput) ? dirsInput : [dirsInput];
  let visited = 0;
  for (const startDir of dirs) {
    if (!startDir || !fs.existsSync(startDir)) continue;
    const stack = [startDir];
    while (stack.length > 0 && visited < maxFiles) {
      const cur = stack.pop();
      let entries = [];
      try {
        entries = fs.readdirSync(cur, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of entries) {
        if (ent.name.startsWith('.')) continue;
        const full = path.join(cur, ent.name);
        if (ent.isDirectory()) {
          if (!SKIP_DIRS.has(ent.name)) stack.push(full);
        } else if (ent.isFile() && CODE_EXTS.has(path.extname(ent.name).toLowerCase()) && ent.name !== 'out.js') {
          try {
            if (fs.statSync(full).size > 512 * 1024) continue;
            visited += 1;
            const content = fs.readFileSync(full, 'utf8');
            if (pattern.test(content)) {
              return workspaceRoot ? path.relative(workspaceRoot, full) : full;
            }
          } catch {}
        }
      }
    }
  }
  return null;
}

export const CATEGORY_BENCHMARKS = {
  'sentaient-web': {
    categoryName: 'Enterprise AI Ecosystem & Spatial 3D Conversion Hub',
    competitors: ['Vercel', 'Linear', 'Spline / Luma 3D', 'Intercom Fin', 'Perplexity Enterprise', 'Vanta'],
    checks: [
      {
        label: 'Interactive 3D Spatial Hub & Waypoint Navigation (vs. Spline / Luma 3D)',
        pattern: /MiniWorldsHub|WaypointNavigator/,
        missingHint: 'Implement 3D WebGL spatial world navigation (vs. Spline / Luma 3D)',
      },
      {
        label: 'Full-Duplex Real-Time WebRTC Voice AI Concierge (vs. Intercom Fin Voice)',
        pattern: /LiveKitRoom|useVoiceAssistant|RoomEvent|VoiceAgent/,
        depKeys: ['livekit-client', '@livekit/components-react'],
        missingHint: 'Add low-latency WebRTC voice concierge (vs. Intercom Fin Voice)',
      },
      {
        label: 'Unified Multi-App SSO & Cross-Portfolio Router (vs. Vercel / Atlassian)',
        pattern: /AuthProvider[\s\S]{0,400}Routes|signInWithPopup|OAuthProvider/,
        missingHint: 'Add unified cross-app SSO & hub routing (vs. Vercel / Atlassian)',
      },
      {
        label: 'Closed-Loop Behavioral Funnel & Bayesian A/B Engine (vs. PostHog / Optimizely)',
        pattern: /posthog\.capture|AutonomousABEngine|ComprehensiveAnalytics/,
        depKeys: ['posthog-js'],
        missingHint: 'Add behavioral funnel & Bayesian A/B experimentation (vs. PostHog)',
      },
      {
        label: 'Draco/glTF 3D Mesh Compression & Edge Caching (vs. Linear / Vercel)',
        pattern: /DRACOLoader|gltf-transform|MeshoptDecoder/,
        depKeys: ['@gltf-transform/core'],
        missingHint: 'Add Draco/Meshopt glTF compression pipeline (vs. Linear / Spline)',
      },
      {
        label: 'Generative Engine Optimization / AI Search Citability (vs. Perplexity Enterprise)',
        files: ['public/llms.txt', 'llms.txt'],
        missingHint: 'Publish llms.txt + structured citations for AI answer engines (vs. Perplexity)',
      },
      {
        label: 'Live Trust, WCAG 2.2 AA & EU AI Act Transparency Hub (vs. Vanta / Drata)',
        pattern: /TrustTransparencyHub|ComplianceSentry/,
        missingHint: 'Add public Trust & Regulatory Transparency Hub (vs. Vanta / Drata)',
      },
      {
        label: 'Zero-Login Interactive 3D & Device Product Sandbox (vs. Linear / Stripe)',
        pattern: /InteractiveDeviceSimulator|Demo3D|MiniWorldsHub/,
        missingHint: 'Add instant no-signup interactive product sandbox (vs. Linear / Stripe)',
      },
      {
        label: 'Self-Serve Multi-Tier Stripe Billing & Dunning Recovery (vs. Stripe Billing SOTA)',
        pattern: /RevenueRecoveryEngine|checkout\.sessions|loadStripe/,
        depKeys: ['@stripe/stripe-js', 'stripe'],
        missingHint: 'Add self-serve Stripe checkout & smart dunning recovery (vs. Stripe)',
      },
      {
        label: 'Viral Growth Loop, Referral Attribution & Social Cards (vs. Raycast / Warp)',
        pattern: /ViralShareModal|navigator\.share/,
        files: ['VIRAL_GROWTH_PLAYBOOK.md'],
        missingHint: 'Add viral share modal & referral loop (vs. Raycast / Warp)',
      },
    ],
  },

  matrix: {
    categoryName: 'Autonomous Software Engineering Lab & Multi-Platform App Factory',
    competitors: ['Cursor', 'Devin (Cognition)', 'Bolt.new / v0', 'Expo EAS + Fastlane', 'Sentry Seer', 'Glean'],
    checks: [
      {
        label: 'Visual Multi-Agent DAG Orchestration + Persistent Memory (vs. Devin / CrewAI)',
        pattern: /WorkflowEditor|ReactFlow|BackgroundVariant/,
        depKeys: ['@xyflow/react', 'mem0ai'],
        missingHint: 'Add visual multi-agent DAG orchestration + persistent memory (vs. Devin)',
      },
      {
        label: 'Zero-Cost In-Browser WebGPU Local LLM Execution (vs. Cursor Cloud Lock-In)',
        pattern: /CreateMLCEngine|LocalWebLLM/,
        depKeys: ['@mlc-ai/web-llm'],
        missingHint: 'Add zero-cost local WebGPU LLM inference engine (vs. Cursor)',
      },
      {
        label: 'Interactive 3D AST & Repository Dependency Graph (vs. Sourcegraph / GitNexus)',
        pattern: /CodeGraphViewer3D|GitHubRepoScanner/,
        missingHint: 'Add 3D repository AST & dependency visualizer (vs. Sourcegraph)',
      },
      {
        label: 'Automated Apple & Google Store Submission Packager (vs. Expo EAS / Runway)',
        pattern: /AppStoreComplianceCockpit|FastlaneAutopilot/,
        files: ['fastlane/Fastfile'],
        missingHint: 'Add automated PrivacyInfo + Data Safety + Fastlane bundler (vs. Expo EAS)',
      },
      {
        label: 'Live Multi-Device Viewport Simulator & Store PNG Exporter (vs. Xcode / Bolt.new)',
        pattern: /InteractiveDeviceSimulator/,
        missingHint: 'Add multi-device responsive iframe simulator & PNG exporter (vs. Bolt.new)',
      },
      {
        label: 'Adversarial Dual-Model Code & Policy Review Harness (vs. CodeRabbit / Devin)',
        pattern: /AdversarialReviewHarness[\s\S]*ZeroMockDataRig|AdversarialReviewHarness/,
        missingHint: 'Add adversarial dual-reviewer gate & zero-mock static scanner (vs. CodeRabbit)',
      },
      {
        label: 'Real-Time Crash Stack-Frame Localizer & Hotfix Generator (vs. Sentry Seer AI)',
        pattern: /CrashlyticsHotfixSentry|lookupStackSnippet/,
        missingHint: 'Add stack-trace source localizer & automated patch generator (vs. Sentry Seer)',
      },
      {
        label: 'Hybrid Dense Vector + Sparse BM25 Enterprise RAG Hub (vs. Glean / Cursor @Docs)',
        pattern: /RAGDocumentHub/,
        depKeys: ['@orama/orama'],
        missingHint: 'Add hybrid BM25 + vector document RAG hub (vs. Glean)',
      },
      {
        label: 'Hands-Free WebRTC Voice-to-Diff DevPod Coding (vs. Copilot Voice / Superwhisper)',
        pattern: /VoiceDevPod/,
        missingHint: 'Add real-time voice-to-diff coding DevPod (vs. Copilot Voice)',
      },
      {
        label: 'Portfolio-Wide Readiness Matrix & Live Policy RSS Radar (vs. Backstage / Cortex)',
        pattern: /LaunchReadinessChecklist|SelfEvolvingStandardsRadar/,
        missingHint: 'Add multi-repo readiness scorecards & live Apple/Google policy radar (vs. Cortex)',
      },
    ],
  },

  autopilot: {
    categoryName: 'Autonomous Omnichannel Marketing, Ad Creative & Growth Studio',
    competitors: ['Jasper AI', 'AdCreative.ai', 'HubSpot Breeze', 'Klaviyo AI', 'HeyGen / Runway', 'Buffer'],
    checks: [
      {
        label: 'Multi-Format Ad Creative & Copy Variant Synthesis (vs. AdCreative.ai / Jasper)',
        pattern: /adCreative|generateCopy|adVariant|campaignBrief|creativeStudio/i,
        missingHint: 'Build multi-format ad creative & copy variant generator (vs. AdCreative.ai)',
      },
      {
        label: 'AI Short-Form Video, Avatar Lip-Sync & Storyboard Pipeline (vs. HeyGen / Runway)',
        pattern: /heygen|runway|elevenlabs|remotion|ffmpeg|videoRender|storyboard/i,
        depKeys: ['remotion', '@remotion/player'],
        missingHint: 'Add Remotion/FFmpeg/HeyGen AI video & reels render pipeline (vs. HeyGen)',
      },
      {
        label: 'Autonomous Cross-Network Social Calendar & Cron Queue (vs. Buffer / Sprout)',
        pattern: /scheduledAt|publishQueue|socialCalendar|cronExpression|crossPost/i,
        missingHint: 'Add scheduled cross-network publishing calendar & queue (vs. Buffer)',
      },
      {
        label: 'Persistent Brand Voice Embeddings & Guardrail Memory (vs. Jasper Brand IQ)',
        pattern: /brandVoice|toneOfVoice|brandGuidelines|styleEmbedding|forbiddenWords/i,
        missingHint: 'Add persistent Brand Voice vector profile & style guardrails (vs. Jasper)',
      },
      {
        label: 'Multi-Touch ROAS Attribution & Bayesian A/B Winner Auto-Shift (vs. Triple Whale)',
        pattern: /roas|multiTouch|bayesian|utm_campaign|conversionLift|cpaTarget/i,
        missingHint: 'Add multi-touch ROAS attribution & auto-budget reallocation (vs. Triple Whale)',
      },
      {
        label: 'Automated Lifecycle Email & SMS Cart/Drip Sequences (vs. Klaviyo AI)',
        pattern: /dripSequence|abandonedCart|resend|sendgrid|twilio|klaviyo/i,
        depKeys: ['resend', '@sendgrid/mail', 'twilio'],
        missingHint: 'Add automated email/SMS lifecycle drip & cart flows (vs. Klaviyo AI)',
      },
      {
        label: 'Live Meta/TikTok Competitor Ad Library Intelligence Scraper (vs. Foreplay / Semrush)',
        pattern: /adLibrary|competitorAds|swipeFile|hookRate|trendRadar/i,
        missingHint: 'Add live competitor ad library & viral hook analyzer (vs. Foreplay)',
      },
      {
        label: 'Programmatic SEO Cluster + GEO AI Search Citability (vs. SurferSEO / Profound)',
        files: ['public/llms.txt', 'llms.txt'],
        pattern: /keywordCluster|serpAnalysis|internalLinking|jsonLdSchema/i,
        missingHint: 'Add programmatic SEO topic clusters & llms.txt GEO mirror (vs. SurferSEO)',
      },
      {
        label: 'Native Mobile Push Approval & Campaign Kill-Switch App (vs. HubSpot Mobile)',
        files: ['autopilot-mobile/app.json', 'capacitor.config.json', 'ios/App/App.xcodeproj'],
        missingHint: 'Complete native iOS/Android mobile campaign approval companion (vs. HubSpot)',
      },
      {
        label: 'Direct OAuth Ad-Spend Connectors — Meta, Google Ads, TikTok, LinkedIn (vs. Madgicx)',
        pattern: /graph\.facebook\.com|googleads\.googleapis|business-api\.tiktok|adAccountId/i,
        missingHint: 'Add live OAuth ad-account connectors for Meta, Google & TikTok (vs. Madgicx)',
      },
    ],
  },

  'fantasy-quant': {
    categoryName: 'Institutional Sports Quant, +EV Betting & DFS Lineup Optimizer',
    competitors: ['Action Network Pro', 'FantasyLabs', 'SaberSim', 'OddsJam', 'Sleeper', 'Unabated'],
    checks: [
      {
        label: 'Monte Carlo Play-by-Play Distribution Simulator (vs. SaberSim)',
        pattern: /monteCarlo|boxMuller|numSimulations|percentile95|ceilingProjection/i,
        missingHint: 'Add 10,000-run Monte Carlo player/game distribution engine (vs. SaberSim)',
      },
      {
        label: 'Real-Time Multi-Sportsbook +EV & Arbitrage Line Scanner (vs. OddsJam)',
        pattern: /the-odds-api|impliedProb|noVig|arbitrage|expectedValue|americanOdds/i,
        missingHint: 'Add live multi-sportsbook no-vig +EV & arbitrage scanner (vs. OddsJam)',
      },
      {
        label: 'Multi-Entry Salary-Cap DFS Optimizer w/ Correlation Stacking (vs. FantasyLabs)',
        pattern: /draftkings|fanduel|salaryCap|lineupOptimizer|qbStack|bringBack/i,
        missingHint: 'Add constrained DFS multi-lineup optimizer w/ QB/stack rules (vs. FantasyLabs)',
      },
      {
        label: 'Live Injury, Weather Wind/Temp & Sharp Steam Alerts (vs. Action Network Pro)',
        pattern: /sharpMoney|reverseLineMovement|steamMove|injuryStatus|windSpeed/i,
        missingHint: 'Add sharp reverse-line-movement & stadium weather impact feed (vs. Action Pro)',
      },
      {
        label: 'Player Prop Covariance Matrix & Same-Game Parlay (SGP) Pricer (vs. Outlier / Unabated)',
        pattern: /correlationMatrix|sameGameParlay|sgp|propCorrelation|covariance/i,
        missingHint: 'Add player prop covariance matrix & true-odds SGP pricer (vs. Unabated)',
      },
      {
        label: 'Fractional Kelly Criterion Sizing & Bankroll Drawdown Guard (vs. Pikkit)',
        pattern: /kellyCriterion|kellyFraction|quarterKelly|maxDrawdown|bankroll/i,
        missingHint: 'Add fractional Kelly stake calculator & bankroll sync (vs. Pikkit)',
      },
      {
        label: 'Live In-Game Win Probability & Play-by-Play WebSocket Stream (vs. Sleeper / ESPN)',
        pattern: /winProbability|playByPlay|liveScore|WebSocket|espn/i,
        missingHint: 'Add real-time in-game win-probability WebSocket feed (vs. Sleeper)',
      },
      {
        label: 'Natural-Language AI Quant Copilot w/ Grounded Stat Tool-Use (vs. Sportradar AI)',
        pattern: /gemini|openai|anthropic|quantCopilot|toolCall/i,
        missingHint: 'Add tool-calling AI sports quant research copilot (vs. Sportradar AI)',
      },
      {
        label: 'Walk-Forward Backtesting, Brier Score & Closing-Line Value — CLV (vs. Unabated)',
        pattern: /closingLineValue|\bclv\b|brierScore|calibrationCurve|backtest/i,
        missingHint: 'Add Closing-Line Value (CLV) & Brier calibration tracker (vs. Unabated)',
      },
      {
        label: 'Unified Web + Native iOS/Android Push Line-Alert Companion (vs. Sleeper / Action)',
        files: ['ios/App/App.xcodeproj', 'android/app/build.gradle', 'fantasy-quant-mobile/app.json'],
        missingHint: 'Complete native iOS/Android push line-movement alerts (vs. Action Network)',
      },
    ],
  },

  pyramid: {
    categoryName: 'Autonomous AI Executive Suite, Enterprise Orchestration & Profit Engine',
    competitors: ['Palantir AIP', 'Hebbia', 'Glean', 'Ramp Intelligence', 'Rippling', 'Pigment'],
    checks: [
      {
        label: 'Hierarchical C-Suite Multi-Agent DAG Orchestration (vs. Palantir AIP)',
        pattern: /StateGraph|LangGraph|ceoAgent|cfoAgent|cooAgent|agentHierarchy/i,
        missingHint: 'Add stateful C-Suite multi-agent DAG orchestration (vs. Palantir AIP)',
      },
      {
        label: 'Real-Time Unit Economics, EBITDA & Cash-Burn Telemetry (vs. Ramp / Mosaic)',
        pattern: /ebitda|grossMargin|burnMultiple|ltvToCac|netRevenueRetention|cashRunway/i,
        missingHint: 'Add live SaaS/enterprise unit-economics & burn telemetry (vs. Ramp)',
      },
      {
        label: 'Human-in-the-Loop Policy Engine & Cryptographic Approval Gates (vs. Rippling)',
        pattern: /approvalWorkflow|requireHumanApproval|policyRule|escalationMatrix/i,
        missingHint: 'Add human-in-the-loop approval queue & spend/action policies (vs. Rippling)',
      },
      {
        label: 'Multi-Document Matrix RAG w/ Inline Cell Citations (vs. Hebbia / Glean)',
        pattern: /pgvector|orama|qdrant|rerank|inlineCitation|chunkOverlap/i,
        missingHint: 'Add hybrid vector + BM25 matrix RAG with inline citations (vs. Hebbia)',
      },
      {
        label: 'Statistical KPI Anomaly Detection & Automated RCA (vs. Anodot / Datadog)',
        pattern: /zScore|anomalyDetection|rootCause|ewma|deviationThreshold/i,
        missingHint: 'Add statistical KPI anomaly detection & automated RCA (vs. Anodot)',
      },
      {
        label: 'Bidirectional ERP, CRM & Stripe Webhook Sync (vs. Merge.dev / Workato)',
        pattern: /stripe\.webhooks|hubspot|salesforce|quickbooks|netsuite/i,
        missingHint: 'Add live Stripe/CRM/ERP webhook & OAuth connectors (vs. Merge.dev)',
      },
      {
        label: 'Interactive Monte Carlo Financial & Headcount Scenario Planner (vs. Pigment)',
        pattern: /scenarioModel|headcountPlan|monteCarlo|sensitivityTable|forecastHorizon/i,
        missingHint: 'Add multi-variable financial & headcount scenario planner (vs. Pigment)',
      },
      {
        label: 'Automated Board Deck & Executive Briefing PDF/PPTX Generator (vs. Hebbia)',
        pattern: /jspdf|pdfkit|pptxgen|boardMemo|executiveBriefing/i,
        missingHint: 'Add one-click board memo & slide deck exporter (vs. Hebbia)',
      },
      {
        label: 'Multi-Tenant Postgres RLS, RBAC & Immutable Audit Trail (vs. Okta / Vanta)',
        pattern: /ENABLE ROW LEVEL SECURITY|audit_logs|organization_id/i,
        missingHint: 'Add Postgres Row-Level Security & immutable audit trail (vs. Vanta)',
      },
      {
        label: 'Real-Time Streaming Executive Command Bar & Voice Briefing (vs. Gong / Linear)',
        pattern: /ReadableStream|EventSource|livekit|cmdk|commandPalette/i,
        missingHint: 'Add Cmd+K executive action bar & streaming voice briefing (vs. Linear)',
      },
    ],
  },

  liquid: {
    categoryName: 'Autonomous AI Accounting, Tax Optimization & Web3/Crypto Treasury',
    competitors: ['Mercury', 'Ramp', 'Digits AI / Pilot', 'CoinTracker / TaxBit', 'Monarch Money', 'QuickBooks AI'],
    checks: [
      {
        label: 'Automated Plaid / Open-Banking Feed & Auto-Reconciliation (vs. Mercury / Monarch)',
        pattern: /usePlaidLink|plaidClient|link_token|bankReconciliation/i,
        depKeys: ['react-plaid-link', 'plaid'],
        missingHint: 'Integrate Plaid bank-feed linking & auto-reconciliation (vs. Mercury)',
      },
      {
        label: 'Multi-Chain Web3 Wallet, DeFi & FIFO/HIFO Cost-Basis Engine (vs. CoinTracker / TaxBit)',
        pattern: /ethers|viem|wagmi|@solana\/web3|hifo|fifo|costBasis/i,
        depKeys: ['ethers', 'viem', 'wagmi', '@solana/web3.js'],
        missingHint: 'Add EVM/Solana wallet sync & FIFO/HIFO cost-basis engine (vs. CoinTracker)',
      },
      {
        label: 'Real-Time Tax-Loss Harvesting & IRS Form 8949 / Schedule C Estimator (vs. TaxBit)',
        pattern: /taxLossHarvest|washSale|form8949|scheduleC|estimatedQuarterlyTax/i,
        missingHint: 'Add wash-sale-aware tax-loss harvesting & Form 8949 export (vs. TaxBit)',
      },
      {
        label: 'Vision-LLM / OCR Receipt Extraction & GL Code Auto-Tagging (vs. Ramp / Brex)',
        pattern: /tesseract|receiptOcr|extractLineItems|chartOfAccounts|glCode/i,
        depKeys: ['tesseract.js'],
        missingHint: 'Add Vision/OCR receipt line-item extraction & GL auto-coding (vs. Ramp)',
      },
      {
        label: 'True Double-Entry General Ledger, Trial Balance & GAAP Exports (vs. Digits / QuickBooks)',
        pattern: /doubleEntry|journalEntry|trialBalance|balanceSheet|incomeStatement/i,
        missingHint: 'Enforce balanced debit/credit double-entry ledger & GAAP reports (vs. Digits)',
      },
      {
        label: 'Stablecoin (USDC) Treasury Yield & Multi-Currency FX Revaluation (vs. Mercury Treasury)',
        pattern: /usdc|treasuryBill|fxRate|multiCurrency|unrealizedFx/i,
        missingHint: 'Add USDC/T-Bill treasury tracking & live FX revaluation (vs. Mercury)',
      },
      {
        label: 'Duplicate Charge, Zombie SaaS & Burn-Rate Spike Detector (vs. Ramp / Rocket Money)',
        pattern: /duplicateCharge|recurringSubscription|zombieSaas|burnRateAlert/i,
        missingHint: 'Add recurring vendor leak & duplicate-charge detector (vs. Ramp)',
      },
      {
        label: 'Tool-Calling AI CPA & CFO Tax Strategy Copilot (vs. Digits AI / Keeper)',
        pattern: /taxCopilot|cpaAgent|deductionFinder|financialAdvisor/i,
        missingHint: 'Add grounded AI CPA copilot with ledger query tools (vs. Digits AI)',
      },
      {
        label: 'Automated AR/AP Invoicing, Net-30 Reminders & Stripe Payout Sync (vs. Bill.com)',
        pattern: /accountsPayable|accountsReceivable|stripe\.payouts|agingSchedule/i,
        missingHint: 'Add AR/AP aging schedule & Stripe payout reconciliation (vs. Bill.com)',
      },
      {
        label: 'Tenant Row-Level Security, Field Encryption & Audit Log (vs. SOC2 FinTech SOTA)',
        pattern: /ENABLE ROW LEVEL SECURITY|aes-256|crypto\.subtle|auditTrail/i,
        missingHint: 'Add Postgres RLS, field-level encryption & immutable audit log (vs. Mercury)',
      },
    ],
  },

  contango: {
    categoryName: 'Institutional Algorithmic Trading, Futures Curve & Quant Terminal',
    competitors: ['Bloomberg / Koyfin', 'TradingView', 'QuantConnect', 'Composer.trade', 'TrendSpider'],
    checks: [
      {
        label: '60fps WebGL/Canvas OHLCV Candlestick & L2 Orderbook Depth (vs. TradingView)',
        pattern: /createChart|lightweight-charts|CandlestickSeries|orderBookDepth/i,
        depKeys: ['lightweight-charts'],
        missingHint: 'Integrate TradingView lightweight-charts + L2 depth book (vs. TradingView)',
      },
      {
        label: 'Polyglot Low-Latency Go + Python Market Execution Engine (vs. QuantConnect LEAN)',
        files: ['backend_go', 'backend_python'],
        missingHint: 'Provide low-latency Go + Python quantitative backend (vs. QuantConnect)',
      },
      {
        label: 'Event-Driven Walk-Forward Backtester w/ Sharpe, Sortino & Calmar (vs. QuantConnect)',
        pattern: /sharpeRatio|sortinoRatio|maxDrawdown|walkForward|equityCurve|sharpe_ratio/i,
        missingHint: 'Add walk-forward backtester with Sharpe/Sortino/drawdown tearsheet (vs. QuantConnect)',
      },
      {
        label: 'Futures Term-Structure Curve (Contango/Backwardation) & Roll Yield (vs. Bloomberg / Koyfin)',
        pattern: /contango|backwardation|term_structure|termStructure|rollYield|futuresCurve/i,
        missingHint: 'Add live futures term-structure curve & roll-yield analytics (vs. Koyfin)',
      },
      {
        label: 'AI Natural-Language-to-Strategy AST Compiler (vs. Composer.trade)',
        pattern: /strategyCompiler|naturalLanguage|generateStrategy|rebalanceRule/i,
        missingHint: 'Add natural-language AI quant strategy builder (vs. Composer.trade)',
      },
      {
        label: 'Live Broker OMS Adapter — Alpaca, IBKR, Binance & Paper Trading (vs. Alpaca / IBKR)',
        pattern: /alpaca|ib_insync|ccxt|paperTrading|submitOrder|limitOrder/i,
        missingHint: 'Add live/paper broker OMS execution adapters via Alpaca/IBKR/CCXT (vs. QuantConnect)',
      },
      {
        label: 'Portfolio Value-at-Risk (VaR), Covariance & Kill-Switch Circuit Breaker (vs. Aladdin)',
        pattern: /valueAtRisk|var95|covarianceMatrix|circuitBreaker|positionLimit/i,
        missingHint: 'Add parametric/Monte-Carlo VaR & drawdown kill-switch (vs. Koyfin)',
      },
      {
        label: 'Real-Time SEC EDGAR, Macro Calendar & FinBERT Sentiment Alpha (vs. AlphaSense)',
        pattern: /finbert|edgar|macroCalendar|newsSentiment|alphaSignal/i,
        missingHint: 'Add SEC filings & FinBERT/LLM news sentiment alpha stream (vs. AlphaSense)',
      },
      {
        label: 'Multi-Timeframe Technical & Seasonality Screener (vs. TrendSpider / LIM)',
        pattern: /seasonality|screener|bollinger|vwap|rsi|z_score/i,
        missingHint: 'Add multi-timeframe seasonality & factor screener (vs. TrendSpider)',
      },
      {
        label: 'Columnar Time-Series Bar Store — DuckDB / Timescale / Parquet (vs. Polygon / KDB+)',
        pattern: /duckdb|timescaledb|clickhouse|parquet|polars|pandas/i,
        missingHint: 'Add DuckDB/Parquet/Timescale columnar market bar engine (vs. KDB+)',
      },
    ],
  },

  icebreaker: {
    categoryName: 'Real-World Proximity Social Discovery & Local Venue Perks Ecosystem',
    competitors: ['Hinge / Raya', 'Partiful', 'Snap Map', 'Foursquare Swarm', 'Toast / Seated'],
    checks: [
      {
        label: 'Privacy-First Geofenced Venue Check-In & Haversine/PostGIS Radar (vs. Snap Map / Swarm)',
        pattern: /geolocation|haversine|ST_DWithin|geofence|checkInVenue/i,
        missingHint: 'Add opt-in geofenced check-in & radius proximity query (vs. Swarm)',
      },
      {
        label: 'AI Shared-Interest Icebreaker Opener Generator (vs. Hinge Prompt AI)',
        pattern: /icebreakerPrompt|conversationStarter|sharedInterests|matchScore/i,
        missingHint: 'Add contextual AI icebreaker prompt synthesis (vs. Hinge AI)',
      },
      {
        label: 'Real-Time Ephemeral Venue Chat, Typing Indicators & Read Receipts (vs. Partiful / Hinge)',
        pattern: /onSnapshot|supabase\.channel|WebSocket|ephemeral|typingIndicator/i,
        missingHint: 'Add real-time ephemeral venue chat & presence channels (vs. Partiful)',
      },
      {
        label: 'Dedicated B2B Merchant Portal & Rotating QR Perk Redemption (vs. Seated / Toast)',
        files: ['b2b-portal'],
        pattern: /qrCode|redeemPerk|merchantId|venueOffer/i,
        missingHint: 'Add B2B merchant portal with signed rotating QR redemptions (vs. Seated)',
      },
      {
        label: 'Selfie Liveness / ID Trust Verification, Block/Report & AI Moderation (vs. Hinge Safety)',
        pattern: /reportAbuse|blockUser|verifyIdentity|VisionModerator|contentFilter/i,
        missingHint: 'Add user block/report, selfie verification & AI message safety (vs. Hinge)',
      },
      {
        label: 'Drop-In Social Tables, Flash Events & One-Tap SMS/Link RSVP (vs. Partiful / Luma)',
        pattern: /rsvp|createEvent|guestList|flashEvent|tableInvite/i,
        missingHint: 'Add Partiful-style instant event pages & one-tap RSVPs (vs. Partiful)',
      },
      {
        label: 'Native Mobile Wrapper, Push Notifications & One-Tap Ghost Mode (vs. Snap Map)',
        files: ['mobile', 'capacitor.config.json'],
        pattern: /ghostMode|PushNotifications|visibilityMode/i,
        missingHint: 'Add native push alerts & instant Ghost Mode invisibility toggle (vs. Snap Map)',
      },
      {
        label: 'Viral Squad Passes, Apple/Google Wallet Pass & Story Share Cards (vs. Raya / Partiful)',
        pattern: /pkpass|ViralShareModal|inviteCode|referralReward/i,
        missingHint: 'Add shareable invite passes & referral perk unlocks (vs. Partiful)',
      },
      {
        label: 'Merchant Foot-Traffic Attribution, Dwell Time & ROI Dashboard (vs. Placer.ai / Square)',
        pattern: /footTraffic|dwellTime|redemptionRate|merchantAnalytics/i,
        missingHint: 'Add merchant foot-traffic & perk conversion ROI dashboard (vs. Seated)',
      },
      {
        label: 'Stripe Connect Split-Payouts & Instant Merchant Billing (vs. Stripe Connect SOTA)',
        pattern: /stripeConnect|application_fee_amount|transfer_data|checkout\.sessions/i,
        missingHint: 'Add Stripe Connect merchant payouts & subscription billing (vs. Toast)',
      },
    ],
  },

  maya: {
    categoryName: 'Empathetic Multimodal 3D AI Companion & Affective Voice Avatar',
    competitors: ['Hume AI (EVI)', 'OpenAI Advanced Voice', 'Tavus / HeyGen Interactive', 'Character.ai', 'Replika'],
    checks: [
      {
        label: 'Sub-500ms Full-Duplex WebRTC Voice w/ VAD Barge-In (vs. OpenAI Realtime / Hume EVI)',
        pattern: /livekit|RTCPeerConnection|voiceActivityDetection|bargeIn|SpeechRecognition/i,
        depKeys: ['livekit-client'],
        missingHint: 'Add full-duplex WebRTC voice with VAD barge-in interruption (vs. Hume EVI)',
      },
      {
        label: 'Real-Time 3D WebGL Avatar w/ Phoneme Viseme Lip-Sync (vs. Tavus / Replika 3D)',
        pattern: /morphTargetInfluences|viseme|VRM|blendShape|lipSync/i,
        missingHint: 'Add phoneme-driven 3D morphTarget/viseme lip-sync (vs. Tavus / Replika)',
      },
      {
        label: 'Vocal Prosody, Acoustic Pitch/Energy & Affective Emotion Engine (vs. Hume AI EVI)',
        pattern: /prosody|emotionalState|valence|arousal|empathetic|affective/i,
        missingHint: 'Add vocal prosody & affective valence/arousal detection (vs. Hume AI)',
      },
      {
        label: 'Long-Term Episodic Vector Memory & Knowledge Graph Recall (vs. Replika / Kin AI)',
        pattern: /episodicMemory|mem0|memoryGraph|longTermMemory|extractFacts/i,
        depKeys: ['mem0ai'],
        missingHint: 'Add persistent episodic vector memory extraction & recall (vs. Replika)',
      },
      {
        label: 'Multimodal Live Camera / Screen Perception During Voice Calls (vs. Gemini Live)',
        pattern: /getUserMedia[\s\S]{0,200}video|captureFrame|visionContext/i,
        missingHint: 'Add live camera/screen visual perception during conversation (vs. Gemini Live)',
      },
      {
        label: 'Customizable Persona Traits, Neural Voice Timbre & 3D Environments (vs. Character.ai)',
        pattern: /voiceId|personaConfig|ambientEnvironment|avatarOutfit/i,
        missingHint: 'Add customizable neural voices, persona sliders & 3D rooms (vs. Character.ai)',
      },
      {
        label: 'Crisis/Self-Harm Helpline Guardrail & AI Attachment Transparency (vs. 2026 Safety Standard)',
        pattern: /988|crisisHelpline|selfHarm|aiDisclosure|safetyClassifier/i,
        missingHint: 'Add 988 crisis intervention guardrails & AI nature reminders (vs. Character.ai 2026)',
      },
      {
        label: 'Proactive Daily Check-In Rituals, Guided Journaling & Mood Trends (vs. Rosebud / Finch)',
        pattern: /dailyCheckIn|moodLog|guidedReflection|gratitudeJournal/i,
        missingHint: 'Add structured daily mood check-ins & reflection journal (vs. Rosebud)',
      },
      {
        label: 'Transparent User Memory Inspector & One-Click Local/Cloud Wipe (vs. Kin Privacy AI)',
        pattern: /memoryInspector|forgetMemory|deleteAllMemories|exportMemories/i,
        missingHint: 'Add editable user memory inspector & instant memory wipe (vs. Kin AI)',
      },
      {
        label: 'Installable Offline-Shell PWA & Native iOS/Android Companion (vs. Pi / Replika)',
        files: ['ios/App/App.xcodeproj', 'android/app/build.gradle', 'capacitor.config.json'],
        missingHint: 'Add native iOS/Android mobile companion wrapper w/ push check-ins (vs. Replika)',
      },
    ],
  },

  legaleagle: {
    categoryName: 'Autonomous AI Contract Review, Redlining & Legal Defense Platform',
    competitors: ['Harvey AI', 'Spellbook', 'Ironclad AI', 'CoCounsel (Thomson Reuters)', 'Robin AI'],
    checks: [
      {
        label: 'Clause-by-Clause Risk Severity Scoring & Market-Standard Redlines (vs. Spellbook / Robin)',
        pattern: /indemnification|limitationOfLiability|riskSeverity|redlineSuggestion|clauseAnalysis/i,
        missingHint: 'Add structured clause taxonomy & severity redlining engine (vs. Spellbook)',
      },
      {
        label: 'Citation-Verified Statutory & Case-Law Grounding — Zero Hallucination (vs. CoCounsel / Harvey)',
        pattern: /courtlistener|caseCitation|statuteRef|verifyCitation|groundedQuote/i,
        missingHint: 'Verify every legal citation against CourtListener/statute corpus (vs. CoCounsel)',
      },
      {
        label: 'Native PDF, DOCX (OOXML) & Scanned Contract OCR Parser (vs. Ironclad)',
        pattern: /pdfjs|mammoth|docx|tesseract|extractContractText/i,
        depKeys: ['pdfjs-dist', 'mammoth', 'docx'],
        missingHint: 'Add client/server PDF + DOCX + OCR ingestion pipeline (vs. Ironclad)',
      },
      {
        label: 'Configurable Negotiation Playbooks — Mutual NDA, SaaS MSA, DPA, Offer Letter (vs. Lexion)',
        pattern: /negotiationPlaybook|fallbackClause|mutualNda|dataProcessingAgreement/i,
        missingHint: 'Add customizable firm/company negotiation playbooks (vs. Ironclad AI)',
      },
      {
        label: 'Visual Track-Changes Diff & Exportable Word (.docx) Redline File (vs. Spellbook)',
        pattern: /diffWords|trackChanges|exportDocx|sideBySideDiff/i,
        missingHint: 'Add visual word-level diff & .docx Track Changes export (vs. Spellbook)',
      },
      {
        label: 'Multi-Jurisdiction Governing-Law & GDPR/CCPA/Non-Compete Checker (vs. Harvey AI)',
        pattern: /governingLaw|venueJurisdiction|nonCompete|gdprDpa|arbitrationOptOut/i,
        missingHint: 'Add state/country jurisdiction conflict & non-compete checker (vs. Harvey)',
      },
      {
        label: 'Auto-Renewal Trap, Notice Window & Obligation ICS Calendar Export (vs. Ironclad CLM)',
        pattern: /autoRenewal|noticePeriodDays|obligationCalendar|exportIcs/i,
        missingHint: 'Extract auto-renewal notice deadlines & .ics calendar alerts (vs. Ironclad CLM)',
      },
      {
        label: 'Zero-Retention Ephemeral Vault & PII Redaction Before Cloud Inference (vs. Harvey Vault)',
        pattern: /redactPii|zeroDataRetention|ephemeralSession|clientSideEncrypt/i,
        missingHint: 'Add automatic PII/entity redaction & zero-retention vault mode (vs. Harvey)',
      },
      {
        label: 'Mandatory UPL Legal Disclaimer & Verified Attorney Escalation Handoff (vs. Bar Rules)',
        pattern: /not constitute legal advice|attorney-client relationship|unauthorized practice/i,
        missingHint: 'Display prominent UPL non-attorney disclaimer & counsel referral flow',
      },
      {
        label: 'Signed Audit Trail & Downloadable Executive Risk Memo PDF (vs. Robin AI)',
        pattern: /jspdf|pdf-lib|executiveRiskSummary|downloadAuditReport/i,
        missingHint: 'Add downloadable PDF executive risk summary & audit log (vs. Robin AI)',
      },
    ],
  },

  lightspeed: {
    categoryName: 'Autonomous AI CTO, Zero-Ops Cloud Provisioning & FinOps Platform',
    competitors: ['Vercel', 'Railway / Render', 'Pulumi Copilot', 'Datadog Bits AI', 'Vantage / CloudZero', 'Wiz'],
    checks: [
      {
        label: 'Natural-Language-to-IaC Compiler — Terraform / Pulumi / Bare-Metal (vs. Pulumi Copilot)',
        pattern: /terraform|pulumi|cloudformation|foreman|generateIac/i,
        missingHint: 'Add validated Terraform/Pulumi/Bare-Metal IaC generator (vs. Pulumi Copilot)',
      },
      {
        label: 'Autonomous Incident RCA, Log Correlation & One-Click Rollback (vs. Datadog Bits AI)',
        pattern: /rootCauseAnalysis|autoRollback|incidentTimeline|errorBudget/i,
        missingHint: 'Add automated incident log correlation & instant rollback (vs. Datadog Bits AI)',
      },
      {
        label: 'Real-Time Multi-Cloud FinOps Spend & Idle GPU/VM Right-Sizing (vs. Vantage / CloudZero)',
        pattern: /rightSizing|idleInstances|reservedInstance|spotSavings|finops/i,
        missingHint: 'Add live AWS/GCP/GPU cost anomaly & right-sizing engine (vs. CloudZero)',
      },
      {
        label: 'Zero-Downtime Blue/Green & Canary Edge Traffic Splitting (vs. Vercel / Cloudflare)',
        pattern: /canaryDeploy|blueGreen|trafficSplit|edgeWorker/i,
        missingHint: 'Add progressive canary & blue/green traffic shifting (vs. Vercel)',
      },
      {
        label: 'Automated GitHub PR Preview Environments & CI Workflow Synthesis (vs. Vercel / Railway)',
        pattern: /previewEnvironment|githubActions|pull_request|ephemeralEnv/i,
        missingHint: 'Add ephemeral PR preview URLs & GitHub Actions generator (vs. Railway)',
      },
      {
        label: 'OpenTelemetry Distributed Tracing, p95/p99 Latency & SLO Burn Alerts (vs. Honeycomb)',
        pattern: /opentelemetry|p99Latency|sloBurnRate|spanTrace/i,
        missingHint: 'Add OpenTelemetry trace waterfall & SLO burn-rate alerts (vs. Honeycomb)',
      },
      {
        label: 'Zero-Trust Secret Vault, Automated Cert Rotation & WAF Rules (vs. Doppler / Cloudflare)',
        pattern: /secretRotation|kms|wafRule|rateLimitRule|mtls/i,
        missingHint: 'Add encrypted secret rotation & edge WAF rule synthesis (vs. Doppler)',
      },
      {
        label: 'Database Branching, Safe Migration Dry-Runs & PITR Backup Checks (vs. Neon / Supabase)',
        pattern: /dbBranch|migrationDryRun|pointInTimeRecovery|readReplica/i,
        missingHint: 'Add safe SQL migration dry-runs & PITR backup verification (vs. Neon)',
      },
      {
        label: 'Continuous CVE, Containerless SBOM & Cloud Posture Graph (vs. Wiz / Snyk)',
        pattern: /cyclonedx|spdx|\bsbom\b|cveId|cvssScore|securityPosture/i,
        missingHint: 'Add SBOM generation & CVSS vulnerability posture graph (vs. Wiz)',
      },
      {
        label: 'Interactive Live Service Dependency & Latency Topology Canvas (vs. IcePanel / Railway)',
        pattern: /ReactFlow|serviceTopology|dependencyGraph|ForceGraph/i,
        missingHint: 'Add interactive live service & DB topology canvas (vs. Railway)',
      },
    ],
  },

  sphinx: {
    categoryName: 'Global OSINT, Cyber Threat & Geospatial Asset Intelligence Suite',
    competitors: ['Palantir Gotham', 'Recorded Future', 'CrowdStrike Charlotte AI', 'Dataminr', 'Maltego'],
    checks: [
      {
        label: 'Hardware-Accelerated 3D Geospatial Threat Globe & Trajectory Arcs (vs. Palantir / Dataminr)',
        pattern: /globe\.gl|cesium|deck\.gl|mapbox-gl|three[\s\S]{0,300}SphereGeometry/i,
        depKeys: ['globe.gl', 'mapbox-gl', 'deck.gl', 'cesium'],
        missingHint: 'Add 3D WebGL geospatial threat globe & live event arcs (vs. Palantir)',
      },
      {
        label: 'Live NVD CVE, CISA KEV & MITRE ATT&CK TTP Ingestion (vs. Recorded Future)',
        pattern: /mitre|cisaKev|nvd\.nist|stix|taxii|iocFeed/i,
        missingHint: 'Ingest live CISA KEV / NVD CVE & MITRE ATT&CK matrices (vs. Recorded Future)',
      },
      {
        label: 'Interactive Entity-Resolution & Link-Analysis Graph (vs. Maltego / Palantir Gotham)',
        pattern: /entityResolution|linkAnalysis|cytoscape|d3-force|ForceGraph/i,
        missingHint: 'Add Maltego-style interactive entity link-analysis graph (vs. Maltego)',
      },
      {
        label: 'AI Alert Deduplication, Kill-Chain Correlation & Triage (vs. CrowdStrike Charlotte AI)',
        pattern: /killChain|alertCorrelation|falsePositive|triageScore/i,
        missingHint: 'Add AI kill-chain alert correlation & triage scoring (vs. Charlotte AI)',
      },
      {
        label: 'External Attack-Surface Recon — Subdomains, Cert Transparency & ASN (vs. Censys / Wiz)',
        pattern: /crt\.sh|certTransparency|subdomainEnum|asnLookup|whois/i,
        missingHint: 'Add Certificate Transparency & external asset exposure recon (vs. Censys)',
      },
      {
        label: 'Source-Cited Executive Threat SitRep & Flash Briefing Generator (vs. Recorded Future AI)',
        pattern: /sitrep|intelligenceBrief|threatActorProfile|confidenceLevel/i,
        missingHint: 'Add confidence-graded intelligence SitRep generator (vs. Recorded Future)',
      },
      {
        label: 'Geopolitical, Sanctions (OFAC) & Maritime/Supply-Chain Watchlists (vs. Dataminr / Sayari)',
        pattern: /ofac|sanctionsList|aisVessel|supplyChainRisk|geopoliticalAlert/i,
        missingHint: 'Add OFAC sanctions & supply-chain/geopolitical watchlists (vs. Dataminr)',
      },
      {
        label: 'Automated SOAR Containment Playbooks & Signed Webhook Dispatch (vs. Palo Alto XSOAR)',
        pattern: /soarPlaybook|quarantineHost|blockIndicator|pagerduty|slackWebhook/i,
        missingHint: 'Add executable SOAR containment & webhook playbooks (vs. XSOAR)',
      },
      {
        label: 'SHA-256 Hash-Chained Forensic Evidence Log & STIX/JSON Export (vs. Splunk ES)',
        pattern: /sha256|chainOfCustody|stixBundle|forensicTimeline/i,
        missingHint: 'Add SHA-256 tamper-evident forensic log & STIX 2.1 export (vs. Splunk)',
      },
      {
        label: 'Compartmentalized Clearance RBAC, RLS & Zero-Trust Session Locks (vs. Defense SOTA)',
        pattern: /ENABLE ROW LEVEL SECURITY|clearanceLevel|needToKnow|webauthn/i,
        missingHint: 'Add compartmentalized RLS & hardware/passkey auth (vs. Palantir)',
      },
    ],
  },

  elevate: {
    categoryName: '3D Freeride Snowboard Physics Sim & Mountain Telemetry Companion',
    competitors: ['Shredders', 'Slopes', 'FATMAP / Strava 3D', 'OpenSnow', 'Carv Digital Coach'],
    checks: [
      {
        label: '60fps Three.js / WebGL Alpine Terrain & Edge-Carving Physics (vs. Shredders)',
        pattern: /PlaneGeometry|SimplexNoise|rapier|cannon|carveAngle|snowParticles/i,
        depKeys: ['three', '@react-three/rapier', 'cannon-es'],
        missingHint: 'Add 3D procedural alpine terrain & edge-carving physics (vs. Shredders)',
      },
      {
        label: 'Airtime, Spin/Grab Trick State-Machine & Combo Multiplier (vs. Shredders / Steep)',
        pattern: /trickCombo|spinDegrees|grabType|airtimeMs|landingClean/i,
        missingHint: 'Add spin/grab trick detection & clean-landing combo engine (vs. Shredders)',
      },
      {
        label: 'Live Mountain Powder, Wind-Hold & Avalanche Rose Telemetry (vs. OpenSnow / UtahAvy)',
        pattern: /avalancheDanger|powderDepth|freezingLevel|windGust|open-meteo/i,
        missingHint: 'Integrate live elevation snow/wind & avalanche rose telemetry (vs. OpenSnow)',
      },
      {
        label: '3D GPS/Sim Run Replay, Speed Heatmap Ribbon & Ghost Racer (vs. Slopes 3D / FATMAP)',
        pattern: /ghostFrames|replayRun|speedHeatmap|verticalFeet|maxGForce/i,
        missingHint: 'Add 3D run replay ribbon & personal-best ghost racer (vs. Slopes 3D)',
      },
      {
        label: 'Piste / Backcountry Difficulty Grading, Slalom Gates & Zones (vs. FATMAP)',
        pattern: /doubleBlack|slalomGate|terrainPark|backcountryZone|pitchDegrees/i,
        missingHint: 'Add multi-zone trail grading, terrain park & backcountry gates (vs. FATMAP)',
      },
      {
        label: 'Global & Friends Time-Trial Leaderboards & Ghost Sharing (vs. Strava Segments)',
        pattern: /leaderboard|segmentRecord|ghostData|submitScore/i,
        missingHint: 'Add verified run segment leaderboards & ghost challenges (vs. Strava)',
      },
      {
        label: 'Snowboard Quiver Physics — Camber, Sidecut Radius, Flex & Wax (vs. Burton / Carv)',
        pattern: /sidecutRadius|boardFlex|camberProfile|waxTemp|stanceAngles/i,
        missingHint: 'Model real board sidecut, flex & snow-temp wax physics (vs. Carv)',
      },
      {
        label: 'Gamepad API + Multi-Touch Carve Controls & Dynamic Wind/Edge Audio (vs. Apple Arcade)',
        pattern: /navigator\.getGamepads|AudioContext[\s\S]{0,400}wind|haptic/i,
        missingHint: 'Add Gamepad API controller support & procedural edge-scrape audio',
      },
      {
        label: 'Offline Backcountry PWA Cache — Zero Mountain Cell Signal Ready (vs. Slopes Offline)',
        files: ['public/sw.js', 'sw.js'],
        missingHint: 'Add Service Worker offline mode for zero-signal mountain use (vs. Slopes)',
      },
      {
        label: 'Post-Run Biomechanical Edge-Symmetry & Line Coaching AI (vs. Carv Ski/Board IQ)',
        pattern: /edgeSymmetry|turnSmoothness|boardIq|coachingTip/i,
        missingHint: 'Add Carv-style turn symmetry score & AI carving coach (vs. Carv)',
      },
    ],
  },

  mindwave: {
    categoryName: 'Neuro-Acoustic Brainwave Entrainment, Binaural DSP & Sound Healing',
    competitors: ['Endel', 'Brain.fm', 'Calm', 'Headspace', 'Monroe Institute Expand'],
    checks: [
      {
        label: 'Sample-Accurate WebAudio Dual-Oscillator Binaural & Isochronic DSP (vs. Brain.fm / Expand)',
        pattern: /createOscillator[\s\S]{0,600}frequency/,
        missingHint: 'Add sample-accurate dual-oscillator WebAudio DSP engine (vs. Brain.fm)',
      },
      {
        label: 'True Hard-Panned Left/Right Ear Channel Isolation + Peak Limiter (vs. Expand)',
        pattern: /createChannelMerger|createStereoPanner|createDynamicsCompressor/,
        missingHint: 'Use ChannelMerger/StereoPanner + DynamicsCompressor for safe L/R isolation',
      },
      {
        label: 'Full Clinical Entrainment Bands — Delta, Theta, Alpha, SMR, Beta & 40Hz Gamma (vs. Brain.fm)',
        pattern: /delta[\s\S]{0,400}theta[\s\S]{0,400}alpha[\s\S]{0,400}gamma/i,
        missingHint: 'Provide full Delta, Theta, Alpha, Beta & 40Hz Gamma protocols (vs. Brain.fm)',
      },
      {
        label: 'Procedural Pink/Brown Noise & Circadian Soundscape Synthesis (vs. Endel)',
        pattern: /createBuffer[\s\S]{0,500}getChannelData|pinkNoise|brownNoise/i,
        missingHint: 'Add procedural pink/brown noise & circadian ambient layers (vs. Endel)',
      },
      {
        label: '60fps FFT Spectrum / Cymatic Canvas & Coherent Breathwork Pacer (vs. Calm / Othership)',
        pattern: /createAnalyser|getByteTimeDomainData|getByteFrequencyData/,
        missingHint: 'Add real-time WebAudio AnalyserNode visualizer & breath pacer (vs. Othership)',
      },
      {
        label: 'Click-Free Exponential Gain Ramp, Sleep Fade-Out & Wake Alarm (vs. Endel / Calm)',
        pattern: /exponentialRampToValueAtTime|linearRampToValueAtTime|setTargetAtTime/,
        missingHint: 'Use WebAudio gain ramping for click-free transitions & sleep fade-out',
      },
      {
        label: 'OS Lock-Screen MediaSession Controls & Background WakeLock (vs. Calm / Headspace)',
        pattern: /navigator\.mediaSession|MediaMetadata/,
        missingHint: 'Add navigator.mediaSession lock-screen controls for mobile playback (vs. Calm)',
      },
      {
        label: 'Multi-Layer Frequency/Ambient Mixer w/ Custom Saved Protocols (vs. Noisli / Portal)',
        pattern: /savedPresets|customPreset|harmonicLayer|noiseGain/i,
        missingHint: 'Add multi-layer stem mixer & user-saved frequency protocols (vs. Endel)',
      },
      {
        label: 'Circadian / Ultradian Rhythm & Mood-Adaptive AI Prescription (vs. Endel AI)',
        pattern: /circadianPhase|circadianBlue|ultradian|focusBlock|prescribeFrequency/i,
        missingHint: 'Add circadian time-of-day & goal-adaptive session engine (vs. Endel AI)',
      },
      {
        label: 'Offline Airplane-Mode PWA Synthesis + Mindful Streak Analytics (vs. Apple Mindfulness)',
        files: ['public/sw.js', 'sw.js'],
        missingHint: 'Add offline Service Worker so sessions run in Airplane Mode (vs. Endel)',
      },
    ],
  },

  interstellar: {
    categoryName: '3D WebGL Galactic 4X Strategy, Space Combat & Procedural Exploration',
    competitors: ['EVE Online / Galaxy Conquest', 'Stellaris', "No Man's Sky", 'Elite Dangerous', 'Starfield'],
    checks: [
      {
        label: 'Hardware-Accelerated Three.js Instanced Starfield & Custom GLSL Shaders (vs. Elite / NMS)',
        pattern: /InstancedMesh|ShaderMaterial|UnrealBloomPass|PointsMaterial/,
        depKeys: ['three', '@react-three/postprocessing'],
        missingHint: 'Use Three.js InstancedMesh + bloom/GLSL planet shaders (vs. NMS)',
      },
      {
        label: 'Seeded Procedural Galaxy, Star Classes & Planetary Biome Generator (vs. No Man\'s Sky)',
        pattern: /spectralClass|orbitalRadius|planetBiome|galaxySeed|proceduralSystem/i,
        missingHint: 'Add seeded procedural star classes & planetary resource biomes (vs. NMS)',
      },
      {
        label: '4X Colony Infrastructure, Tech-Tree DAG & Ship Construction Queue (vs. Stellaris)',
        pattern: /techTree|buildQueue|colonyPopulation|researchPoints|shipClass/i,
        missingHint: 'Add 4X colony production queue & branching tech tree (vs. Stellaris)',
      },
      {
        label: 'Tactical Shield/Armor/Hull Space Combat & Turret/Fleet Targeting (vs. EVE Online)',
        pattern: /shieldPoints|hullIntegrity|weaponCooldown|damageType|targetLock/i,
        missingHint: 'Add shield/armor/hull tactical combat & weapon cooldowns (vs. EVE Online)',
      },
      {
        label: 'Dynamic Supply/Demand Galactic Commodity Market & Trade Routes (vs. EVE / X4)',
        pattern: /marketOrder|commodityPrice|tradeRoute|cargoHold|arbitrage/i,
        missingHint: 'Add dynamic supply/demand galactic market & trade convoys (vs. EVE Online)',
      },
      {
        label: 'AI Empire Diplomacy, Territory Borders & Deep-Space Anomaly Events (vs. Stellaris)',
        pattern: /diplomaticStance|factionReputation|anomalyEvent|treaty|warScore/i,
        missingHint: 'Add AI faction diplomacy, territory control & anomaly chains (vs. Stellaris)',
      },
      {
        label: 'Multi-Slot IndexedDB / Cloud Galaxy Save-State Serialization (vs. Steam Cloud / Paradox)',
        pattern: /saveSlot|serializeGalaxy|indexedDB|loadGameState/i,
        missingHint: 'Add versioned multi-slot IndexedDB + cloud save serialization (vs. Stellaris)',
      },
      {
        label: 'Diegetic 3D Star-Chart Nav Computer, Hyperspace Jump & Radar HUD (vs. Elite Dangerous)',
        pattern: /hyperspace|jumpRange|fuelConsumption|sectorMap|OrbitControls/i,
        missingHint: 'Add fuel-constrained hyperspace jump router & 3D sector radar (vs. Elite)',
      },
      {
        label: 'Procedural WebAudio Sci-Fi Engine Hum, Warp & Weapon SFX (vs. AAA Space Sims)',
        pattern: /AudioContext|PannerNode|playWarpSound|laserSfx/i,
        missingHint: 'Add spatial WebAudio thruster, warp & weapon sound synthesis',
      },
      {
        label: '60fps Responsive Desktop Hotkeys + Mobile Pinch-Zoom Touch Command (vs. EVE Mobile)',
        pattern: /touchstart|pinchZoom|PointerEvent|hotkey/i,
        missingHint: 'Add pinch-zoom touch star-map & tactical mobile command UI (vs. EVE Mobile)',
      },
    ],
  },
};

export function evaluateCategoryBenchmark({
  targetId,
  baseDir,
  srcDir,
  pubDir,
  deps = {},
  findFirstExisting,
  workspaceRoot,
}) {
  const spec = CATEGORY_BENCHMARKS[targetId] || CATEGORY_BENCHMARKS['sentaient-web'];
  const codeDirs = [...(srcDir || []), ...(baseDir || [])];
  const fileDirs = [...(baseDir || []), ...(pubDir || [])];

  const items = spec.checks.map((chk) => {
    let evidence = null;

    if (chk.depKeys && chk.depKeys.some((k) => Boolean(deps[k]))) {
      const matchedDep = chk.depKeys.find((k) => Boolean(deps[k]));
      evidence = `Dependency verified: ${matchedDep}`;
    }

    if (!evidence && chk.files && findFirstExisting) {
      const fHit = findFirstExisting(fileDirs, chk.files);
      if (fHit) evidence = `Verified at ${fHit.rel}`;
    }

    if (!evidence && chk.pattern) {
      const sHit = scanCodeOnly(codeDirs, chk.pattern, workspaceRoot);
      if (sHit) evidence = `Verified in ${sHit}`;
    }

    return {
      label: chk.label,
      done: Boolean(evidence),
      detail: evidence || `Gap vs. Top Apps: ${chk.missingHint}`,
    };
  });

  return {
    id: 'competitive_benchmark',
    title: '10. Competitive Category Benchmark (vs. Top Category Leaders)',
    categoryName: spec.categoryName,
    competitors: spec.competitors,
    items,
  };
}
