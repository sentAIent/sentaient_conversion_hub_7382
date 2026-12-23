import { BRAND_INTEGRITY_RULES, validateBrandContentIntegrity } from './brand-integrity.mjs';
import { findJargonMatches } from './cmo-guardrails.mjs';
import { GEMINI_CREATIVE_MODELS } from './creative-director.mjs';
import { makeDedupeKey, normalizeBrandKey, sanitizeLibraryCopy } from './library-publisher.mjs';
import { fetchLiveTrends } from './trends.mjs';

export const FRESH_EDITORIAL_ANGLES = [
  'product_spotlight',
  'contrarian_insight',
  'operator_playbook',
  'under_the_hood',
  'mistake_vs_mastery',
  'future_shift',
];

const CURATED_FRESH_BANK = {
  elevate: [
    {
      angle: 'product_spotlight',
      title: 'Drop off 400ft Alaskan cliffs inside your browser',
      bodyText: 'Elevate is a 3D backcountry snowboarding survival game built for instant web play. Carve razor-steep Alaskan spines, launch off sheer granite cliff drops, and hold your edge through shifting powder and brutal whiteouts. Zero console install, pure mountain stakes.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Most snowboard games forget the mountain fights back',
      bodyText: 'Floaty arcade tricks lose the tension that makes backcountry riding unforgettable. Elevate models steep spine geometry, committed edge carving, avalanche exposure, and storm survival so every vertical drop feels genuinely earned.',
    },
    {
      angle: 'operator_playbook',
      title: 'Survive your first Alaskan spine descent in three moves',
      bodyText: 'Commit your edge early before the cornice breaks, spot your cliff landing zone two turns ahead, and keep speed controlled through tight alpine pines. Elevate rewards real backcountry snowboarding instincts over reckless button mashing.',
    },
    {
      angle: 'under_the_hood',
      title: 'Carving physics and sheer cliff scale running at 60FPS',
      bodyText: 'Elevate simulates deep powder drag, high-angle basalt cliff drops over 400 feet, and dynamic alpine blizzard visibility straight inside WebGL. Every backcountry line reads differently depending on snowpack, wind, and line choice.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Skidding flat down a cornice vs locking a true spine carve',
      bodyText: 'Wash out on steep Alaskan terrain and the cliff line ends your run fast. Elevate rewards aggressive heel-to-toe edge transitions across wind-scoured ridges and untouched deep backcountry powder bowls.',
    },
    {
      angle: 'future_shift',
      title: 'AAA backcountry snowboarding survival just went browser-native',
      bodyText: 'High-stakes winter survival games used to demand massive desktop downloads. Elevate drops riders straight onto lethal Alaskan spines, towering granite cliffs, and twilight whiteout runs from a single link.',
    },
  ],
  mindwave: [
    {
      angle: 'product_spotlight',
      title: 'Calibrate deep focus with synchronized binaural brainwave acoustics',
      bodyText: 'MindWave blends precision binaural beats, 40Hz gamma focus entrainment, and soothing acoustic cymatics in one calm studio. Instead of fighting noisy playlists, tune your nervous system for deep work, calm recovery, or restorative sleep in minutes.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Why random focus playlists break your attention span every afternoon',
      bodyText: 'Lyric-heavy tracks and abrupt tempo shifts pull your brain out of calm concentration. MindWave uses steady acoustic frequency entrainment and alpha-to-gamma transitions designed specifically for stress relief and sustained deep focus.',
    },
    {
      angle: 'operator_playbook',
      title: 'Build a ninety-minute acoustic focus ritual with alpha and gamma waves',
      bodyText: 'Open with five minutes of calming alpha frequencies to quiet mental clutter and steady your nervous system. Shift into gentle 40Hz gamma binaural entrainment for deep analytical work, then close with theta recovery acoustics.',
    },
    {
      angle: 'under_the_hood',
      title: 'How dual-ear binaural beats support calm and restorative sleep',
      bodyText: 'When each ear receives a slightly different acoustic frequency, the brain tracks the smooth difference rhythm. MindWave pairs clean stereo binaural tones with minimalist visual cymatics to guide effortless calm, mindfulness, and deeper sleep cycles.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Cranking volume to drown noise versus tuning true acoustic calm',
      bodyText: 'Loud ambient tracks elevate fatigue rather than calming anxiety. MindWave focuses on gentle, balanced brainwave frequencies tuned for nervous system regulation, peaceful meditation, and crisp focus without ear strain.',
    },
    {
      angle: 'future_shift',
      title: 'Personalized acoustic wellness tools are replacing passive noise apps',
      bodyText: 'Listeners are moving beyond static rain loops toward intentional audio-visual neuro-wellness sessions. MindWave brings adaptive binaural focus, calm breath pacing, and evening delta sleep entrainment directly into your daily routine.',
    },
  ],
  icebreaker: [
    {
      angle: 'product_spotlight',
      title: 'Turn everyday coffee shops into effortless real-world conversations',
      bodyText: 'Icebreaker removes the awkward guesswork of meeting people in person. When you share a real-world space like a cafe, campus, or networking event, Icebreaker surfaces who is genuinely open to chat right now for authentic IRL connection.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Endless swiping never replaced real-world human chemistry',
      bodyText: 'Social feeds keep people staring down at screens while sitting ten feet away from future friends and collaborators. Icebreaker flips social discovery back to physical presence, making in-person serendipity effortless and natural.',
    },
    {
      angle: 'operator_playbook',
      title: 'How to break the ice at networking events without awkward small talk',
      bodyText: 'Shared context beats rehearsed openers every single time. Icebreaker highlights mutual curiosity inside the same venue so your first conversation feels warm, organic, and grounded in real-world presence.',
    },
    {
      angle: 'under_the_hood',
      title: 'Designing location-based social discovery with real privacy respect',
      bodyText: 'Great IRL social apps show availability only when you choose to be visible in a shared space. Icebreaker makes meeting friends at campuses and community events frictionless without exposing constant background tracking.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Collecting digital followers versus building real-world community',
      bodyText: 'A thousand online likes rarely create a single meaningful coffee conversation. Icebreaker prioritizes real-world social discovery so people turn shared physical spaces into lasting friendships and collaborations.',
    },
    {
      angle: 'future_shift',
      title: 'Why IRL-first social discovery is surging past passive scroll apps',
      bodyText: 'People are craving genuine presence at local cafes, conferences, and community gatherings. Icebreaker bridges the last ten feet with effortless radar-free prompts that turn proximity into real conversation.',
    },
  ],
  fantasyquant: [
    {
      angle: 'product_spotlight',
      title: 'Stop chasing consensus DFS lineups and model true tournament leverage',
      bodyText: 'Fantasy Quant runs Monte Carlo sports simulations across target share, red zone usage, and team pace to expose overlooked winning rosters. Turn raw player projections into disciplined ownership leverage for every league and GPP slate.',
    },
    {
      angle: 'contrarian_insight',
      title: 'The highest projected fantasy roster rarely wins a large tournament',
      bodyText: 'Chalky lineups split payouts with thousands of identical entries. Fantasy Quant models correlated stacking and roster uniqueness so your fantasy football and DFS builds capture upside when variance breaks your way.',
    },
    {
      angle: 'operator_playbook',
      title: 'Three waiver wire and stacking signals sharp fantasy managers track',
      bodyText: 'Prioritize rising route participation, red zone target share, and pace-up game environments over last week box scores. Fantasy Quant surfaces those quantitative sports edges before the rest of your league reacts.',
    },
    {
      angle: 'under_the_hood',
      title: 'Inside ten thousand Monte Carlo simulations for DFS roster construction',
      bodyText: 'Static player averages hide explosive ceiling outcomes. Fantasy Quant simulates correlated game scripts across entire slates to reveal which player stacks deliver optimal leverage and realistic tournament equity.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Gut-feel lineup tinkering versus disciplined quantitative sports modeling',
      bodyText: 'Emotional start-sit swaps erase long-term fantasy edge. Fantasy Quant grounds every waiver wire move and DFS lineup allocation in repeatable math, ownership projections, and league-calibrated risk.',
    },
    {
      angle: 'future_shift',
      title: 'Quantitative analytics is leveling the playing field for everyday fantasy players',
      bodyText: 'Pro-grade tournament modeling used to stay locked behind expensive spreadsheets. Fantasy Quant puts Monte Carlo simulations, roster stacking logic, and live ownership leverage right inside a fast web app.',
    },
  ],
  lightspeed: [
    {
      angle: 'product_spotlight',
      title: 'Autonomous AI CTO defense built for zero-downtime cloud runtimes',
      bodyText: 'LightSpeed monitors your cloud infrastructure, cache locality, and runtime telemetry to neutralize zero-day exploits before outages cascade. Keep distributed systems fast, secure, and resilient around the clock.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Manual alert fatigue is the silent cause of modern cloud downtime',
      bodyText: 'Piling more dashboards onto on-call engineers slows incident response when zero-day exploits strike. LightSpeed pairs low-latency runtime defense with autonomous remediation so security teams stay ahead of attacks.',
    },
    {
      angle: 'operator_playbook',
      title: 'Cut tail latency and harden cloud security in one runtime pass',
      bodyText: 'Track lock-free throughput alongside anomaly detection instead of separating performance from cybersecurity. LightSpeed aligns server optimization with continuous runtime protection for mission-critical uptime.',
    },
    {
      angle: 'under_the_hood',
      title: 'How cache-aware telemetry keeps distributed cloud infrastructure fast',
      bodyText: 'Micro-stalls reveal runtime degradation long before full outages appear. LightSpeed inspects live server latency and exploit patterns continuously so teams protect throughput and uptime proactively.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Reacting after a breach versus autonomous zero-day runtime defense',
      bodyText: 'Post-incident patching cannot recover lost customer trust or uptime SLAs. LightSpeed deploys proactive AI CTO guardrails that spot abnormal execution and contain threats in real time.',
    },
    {
      angle: 'future_shift',
      title: 'Why self-healing cloud runtimes are redefining enterprise cybersecurity',
      bodyText: 'Modern software ships faster than human security review cycles can follow. LightSpeed embeds autonomous defense directly into your cloud runtime so speed and resilience scale together.',
    },
  ],
  interstellar: [
    {
      angle: 'product_spotlight',
      title: 'Command full 3D orbital strategy right from a single browser tab',
      bodyText: 'Interstellar puts real-time WebGL space simulation, fleet navigation, and exoplanet colonization directly in your browser. Plan gravitational slingshots, expand stellar supply lines, and master galactic tactics without giant installs.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Browser-based space simulations no longer need to compromise on physics',
      bodyText: 'Players once assumed rich orbital mechanics and deep cosmic strategy required multi-gigabyte desktop downloads. Interstellar delivers crisp 3D fleet command and stellar maps instantly on the open web.',
    },
    {
      angle: 'operator_playbook',
      title: 'Mastering gravitational corridors and early exoplanet resource routes',
      bodyText: 'Winning orbital campaigns starts with efficient propulsion timing and smart star map positioning. Interstellar rewards players who balance fleet fuel efficiency with steady planetary expansion across the galaxy.',
    },
    {
      angle: 'under_the_hood',
      title: 'Engineering smooth 60FPS galactic simulation inside modern WebGL',
      bodyText: 'Interstellar simulates orbital trajectories, planetary orbits, and dynamic space fleet maneuvers smoothly inside standard browsers. Strategy fans jump straight into deep cosmic exploration in seconds.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Overextending your space fleet versus disciplined orbital logistics',
      bodyText: 'Rushing distant star systems without resilient supply orbits stalls galactic campaigns. Interstellar rewards careful route planning, balanced propulsion upgrades, and timed planetary colonization.',
    },
    {
      angle: 'future_shift',
      title: 'Instant-load 3D space strategy is opening galactic sims to everyone',
      bodyText: 'Share a link and drop friends directly into the same real-time orbital universe. Interstellar removes download barriers so pure cosmic curiosity and tactical mastery lead the experience.',
    },
  ],
  legaleagle: [
    {
      angle: 'product_spotlight',
      title: 'Clause-by-clause contract intelligence built for faster commercial deals',
      bodyText: 'Legal Eagle scans commercial agreements, flags risky indemnification clauses, and prepares clear redline guidance in seconds. Keep counsel focused on high-stakes negotiation while accelerating every contract cycle.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Hidden auto-renewal and IP clauses drain more value than headline rates',
      bodyText: 'Teams often debate pricing while missing asymmetric liability language buried on page nineteen. Legal Eagle audits every contract clause automatically so legal risk never surprises your business after signature.',
    },
    {
      angle: 'operator_playbook',
      title: 'A three-point pre-signature contract checklist for busy founders',
      bodyText: 'Verify intellectual property ownership, cap mutual indemnification fairly, and confirm clean termination rights before signing any commercial agreement. Legal Eagle highlights every regulatory deviation immediately.',
    },
    {
      angle: 'under_the_hood',
      title: 'How structured clause extraction accelerates due diligence and redlines',
      bodyText: 'Rather than summarizing agreements loosely, Legal Eagle maps every obligation against your compliance playbook and case law benchmarks. Counsel gains crisp, defensible contract reviews at dramatically higher velocity.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Slow email redline chains versus structured instant contract review',
      bodyText: 'Waiting days for first-pass agreement markup stalls revenue momentum. Legal Eagle delivers rapid, accurate clause analysis so legal teams and deal owners close cleanly and safely.',
    },
    {
      angle: 'future_shift',
      title: 'Legal counsel is shifting from manual proofreading to strategic risk design',
      bodyText: 'AI contract intelligence handles repetitive compliance scanning and first-pass M&A due diligence in seconds. Legal Eagle equips teams to review agreements rigorously without slowing growth.',
    },
  ],
  sphinx: [
    {
      angle: 'product_spotlight',
      title: 'Proactive threat intelligence that spots perimeter risk before impact',
      bodyText: 'Sphinx unifies real-time security alerts, zero-trust telemetry, and disaster awareness into one decisive containment shield. Protect API keys, smart home perimeters, and critical infrastructure before anomalies escalate.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Waiting for a breach notification means your threat shield is too late',
      bodyText: 'Legacy alert logs bury urgent ransomware and intrusion signals beneath noise. Sphinx continuously monitors risk telemetry so real threats trigger clear, actionable containment immediately.',
    },
    {
      angle: 'operator_playbook',
      title: 'Tighten zero-trust perimeter safety in three disciplined steps',
      bodyText: 'Rotate exposed API keys fast, isolate anomalous network access automatically, and monitor environmental crisis alerts alongside cyber risk. Sphinx unites digital security and real-world safety in one live stream.',
    },
    {
      angle: 'under_the_hood',
      title: 'Sub-second anomaly correlation across digital and physical threat feeds',
      bodyText: 'Sphinx correlates firewall events, credential alerts, and regional weather or disaster warnings to cut false positives cleanly. Operators receive calm, verified intelligence when speed matters most.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Fragmented security alerts versus unified real-time threat containment',
      bodyText: 'Juggling disconnected firewall and safety apps creates dangerous blind spots during a crisis. Sphinx delivers one sharp threat intelligence view engineered for fast, confident response.',
    },
    {
      angle: 'future_shift',
      title: 'Modern safety demands unified cyber and physical perimeter intelligence',
      bodyText: 'From ransomware defense to severe weather and smart perimeter alerts, protection works best when signals converge. Sphinx keeps households and teams proactively shielded around the clock.',
    },
  ],
  pyramid: [
    {
      angle: 'product_spotlight',
      title: 'Turn raw market data into autonomous venture execution with PyRAmid',
      bodyText: 'PyRAmid acts as an autonomous AI business operations studio built to discover high-margin opportunities, validate demand, and ship strategic roadmaps faster. Replace slow guesswork with disciplined venture execution.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Most corporate strategy decks stall because execution stays disconnected',
      bodyText: 'Teams spend quarters polishing roadmaps while real market windows shift overnight. PyRAmid links continuous opportunity discovery directly to automated operational milestones and revenue tracking.',
    },
    {
      angle: 'operator_playbook',
      title: 'Validate new business ventures rapidly using autonomous market signals',
      bodyText: 'Score unit margins early, test buyer urgency against live market data, and kill weak concepts before burning runway. PyRAmid streamlines strategic venture evaluation across your entire portfolio.',
    },
    {
      angle: 'under_the_hood',
      title: 'Inside the AI ops loop driving disciplined enterprise margin growth',
      bodyText: 'PyRAmid continuously synthesizes competitive shifts, revenue bottlenecks, and operational capacity into prioritized execution sprints. Founders stay focused on high-leverage strategic decisions.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Chasing shiny ideas versus structured autonomous venture validation',
      bodyText: 'Spreading enterprise focus across unvalidated projects erodes margin and speed. PyRAmid brings quantitative opportunity scoring and autonomous roadmap tracking to every new launch.',
    },
    {
      angle: 'future_shift',
      title: 'Autonomous AI ops studios are multiplying what lean teams can launch',
      bodyText: 'Small strategic teams can now evaluate markets, model revenue, and run complex business operations at enterprise velocity. PyRAmid powers the next era of autonomous venture building.',
    },
  ],
  liquid: [
    {
      angle: 'product_spotlight',
      title: 'Real-time liquidity and treasury visibility without spreadsheet sprawl',
      bodyText: 'Liquid unifies cash flow forecasting, expense tracking, tax liability planning, and compliant tokenomics inside one sharp financial view. Replace fragile multi-tab spreadsheets with live capital efficiency.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Lagging month-end accounting blinds teams to real cash flow risk',
      bodyText: 'Discovering tax exposure or liquidity bottlenecks weeks after close forces expensive decisions. Liquid monitors revenue, expenses, and treasury allocation continuously so financial leaders act with confidence.',
    },
    {
      angle: 'operator_playbook',
      title: 'Forecast tax liability and runway cleanly every single week',
      bodyText: 'Track recurring revenue volatility alongside reserve ratios and live treasury obligations. Liquid turns complex accounting and multi-market liquidity telemetry into crystal-clear weekly execution decisions.',
    },
    {
      angle: 'under_the_hood',
      title: 'How automated reconciliation accelerates financial and crypto treasury ops',
      bodyText: 'Liquid normalizes multi-venue balances, expense ledgers, and revenue inflows into a unified liquidity engine. Teams monitor capital efficiency and compliant tokenomics without manual spreadsheet errors.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Reconciling spreadsheets quarterly versus continuous live liquidity intel',
      bodyText: 'Manual close rituals waste hours and hide emerging cash shortfalls. Liquid delivers automated financial clarity so founders steward revenue, taxes, and treasury proactively.',
    },
    {
      angle: 'future_shift',
      title: 'Modern treasury teams are moving to real-time autonomous liquidity engines',
      bodyText: 'As digital markets move nonstop, financial visibility must keep pace. Liquid brings institutional cash flow discipline, tax forecasting, and compliant tokenomics into one streamlined workspace.',
    },
  ],
  contangoquant: [
    {
      angle: 'product_spotlight',
      title: 'Read futures curves and volatility regimes with quantitative precision',
      bodyText: 'Contango Quant transforms complex term structures, roll yield dynamics, and derivatives order book flows into structured quantitative intelligence. Replace delayed guesswork with disciplined market modeling.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Spot price charts hide the real story written across the futures curve',
      bodyText: 'Shifts between contango and backwardation often telegraph supply stress before headline prices react. Contango Quant tracks volatility term structures and roll yield shifts mathematically in real time.',
    },
    {
      angle: 'operator_playbook',
      title: 'Three quantitative curve signals serious derivatives traders monitor daily',
      bodyText: 'Watch front-to-back spread compression, implied volatility skew, and order book liquidity imbalances across regimes. Contango Quant organizes those mathematical signals into clear, repeatable risk parity insight.',
    },
    {
      angle: 'under_the_hood',
      title: 'Modeling algorithmic execution edge across shifting term structures',
      bodyText: 'Static correlations break down during macro volatility spikes. Contango Quant continuously recalibrates futures curve models and arbitrage indicators so portfolio risk stays measured and explicit.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Ignoring roll yield drag versus mastering contango and backwardation',
      bodyText: 'Holding futures positions blindly through steep contango silently erodes returns. Contango Quant highlights exact term-structure costs and volatility regime shifts before capital commits.',
    },
    {
      angle: 'future_shift',
      title: 'Structured quantitative curve analytics is going real-time for lean desks',
      bodyText: 'Derivatives researchers no longer need bloated legacy terminals to dissect volatility term structures. Contango Quant delivers crisp mathematical market intelligence inside a nimble modern interface.',
    },
  ],
  matrix: [
    {
      angle: 'product_spotlight',
      title: 'Orchestrate autonomous AI coding agents from one visual workflow studio',
      bodyText: 'Matrix unites software engineering agents, automated debugging, research synthesis, and production telemetry inside one clean workspace. Ship reliable production code faster with coordinated multi-agent execution.',
    },
    {
      angle: 'contrarian_insight',
      title: 'One giant prompt cannot replace coordinated multi-agent engineering',
      bodyText: 'Single-pass scripts lose architectural context across large codebases. Matrix orchestrates specialized coding, review, and documentation agents with shared memory and strict anomaly checks.',
    },
    {
      angle: 'operator_playbook',
      title: 'Split research, architecture, and debugging across dedicated AI agents',
      bodyText: 'Assign one Matrix workflow to gather repo context, another to implement clean patches, and a third to verify telemetry and edge cases. Developers stay firmly in control of production quality.',
    },
    {
      angle: 'under_the_hood',
      title: 'How local and cloud agent orchestration accelerates real software teams',
      bodyText: 'Matrix pairs structured research synthesis with real-time engineering telemetry so teams catch regressions quickly. Every autonomous workflow remains transparent, auditable, and easy to iterate.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Copy-pasting ad-hoc snippets versus orchestrated multi-agent architecture',
      bodyText: 'Disconnected chat windows slow down complex refactoring and obscure system dependencies. Matrix keeps coding agents, documentation, and debugging loops tightly synchronized end to end.',
    },
    {
      angle: 'future_shift',
      title: 'Software engineering is evolving into multi-agent system orchestration',
      bodyText: 'Top developers multiply output by directing cohesive teams of specialized autonomous agents. Matrix provides the visual orchestration fabric built for reliable, high-velocity engineering.',
    },
  ],
  maya: [
    {
      angle: 'product_spotlight',
      title: 'Meet the expressive 3D AI concierge built for real-time brand engagement',
      bodyText: 'Maya brings lifelike 3D avatar presence, multimodal vision understanding, and warm executive coaching directly into your browser. Replace flat text widgets with a memorable AI assistant that guides visitors naturally.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Static text chatbots push high-intent visitors away in seconds',
      bodyText: 'Modern audiences expect responsive, human-centered interaction that matches your brand craft. Maya combines expressive 3D avatars with tailored creative styling and intelligent customer support.',
    },
    {
      angle: 'operator_playbook',
      title: 'Upgrade customer onboarding and brand storytelling with a live 3D assistant',
      bodyText: 'Deploy Maya to greet visitors, answer nuanced product questions, and walk prospects straight to the right app experience. Multimodal branding feels cohesive, warm, and genuinely helpful.',
    },
    {
      angle: 'under_the_hood',
      title: 'Blending vision models, voice expression, and crisp 3D browser rendering',
      bodyText: 'Maya coordinates real-time speech, facial expression, and intelligent design-system context right inside the web experience. Teams elevate personal productivity and support quality without heavy app installs.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Generic scripted FAQ boxes versus adaptive multimodal AI concierge care',
      bodyText: 'Rigid bot trees frustrate real customers looking for thoughtful guidance. Maya listens flexibly, understands visual brand context, and delivers responsive, high-trust support.',
    },
    {
      angle: 'future_shift',
      title: 'Expressive 3D AI assistants are becoming the new front door of the web',
      bodyText: 'Websites are transforming from static brochures into interactive, voice-enabled brand experiences. Maya powers personal coaching, creative direction, and executive concierge support live online.',
    },
  ],
  autopilot: [
    {
      angle: 'product_spotlight',
      title: 'Run rule-governed editorial marketing across every brand without burnout',
      bodyText: 'AutoPilot turns verified brand knowledge into cohesive multi-channel social campaigns, editorial carousels, and closed-loop telemetry. Grow organic reach consistently while keeping strict brand integrity on every post.',
    },
    {
      angle: 'contrarian_insight',
      title: 'Posting more generic templates actually hurts brand trust and reach',
      bodyText: 'Audiences scroll straight past repetitive dark-box graphics and recycled copy. AutoPilot pairs varied editorial archetypes, strict brand-content rules, and continuous performance calibration for distinctive feeds.',
    },
    {
      angle: 'operator_playbook',
      title: 'Balance high-rated archive gems with fresh timely campaigns automatically',
      bodyText: 'Combine your top-performing evergreen content library with scheduled fresh posts across all brand channels. AutoPilot enforces cooldown spacing, platform pairing, and quality tier gates effortlessly.',
    },
    {
      angle: 'under_the_hood',
      title: 'How closed-loop telemetry calibrates creative direction every single day',
      bodyText: 'AutoPilot measures live syndication results, rotates visual polarity across Instagram grids, and blocks mismatched cross-brand drafts before publication. Agentic marketing finally runs with editorial discipline.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Manual posting chaos versus disciplined autonomous brand syndication',
      bodyText: 'Inconsistent scheduling and last-minute copy cause founder burnout and uneven conversion results. AutoPilot delivers steady, integrity-checked campaigns tailored cleanly to each platform.',
    },
    {
      angle: 'future_shift',
      title: 'Autonomous creative engines are replacing brittle social scheduling queues',
      bodyText: 'The next era of marketing blends brand guardrails, live creative direction, and self-improving performance loops. AutoPilot helps teams scale authentic organic reach across every channel.',
    },
  ],
  sentaient: [
    {
      angle: 'product_spotlight',
      title: 'One unified ecosystem of specialized human-centered AI web apps',
      bodyText: 'SentAIent brings focused autonomous agents, privacy-respecting local LLM workflows, and domain-specific web apps under one cohesive roof. Every product solves a real-world workflow with crisp craft and zero bloat.',
    },
    {
      angle: 'contrarian_insight',
      title: 'All-in-one bloated AI suites rarely match specialized focused tools',
      bodyText: 'Stitching generic chat boxes into every problem slows real teams down. SentAIent engineers dedicated AI web apps calibrated precisely for strategy, wellness, security, action gaming, and creative automation.',
    },
    {
      angle: 'operator_playbook',
      title: 'Choose AI tools built around clear outcomes, privacy, and speed',
      bodyText: 'Start with fast browser-native workflows, keep tight telemetry over real results, and protect brand data carefully. SentAIent prioritizes practical autonomous leverage over empty hype.',
    },
    {
      angle: 'under_the_hood',
      title: 'How shared agent infrastructure powers fifteen distinct SentAIent apps',
      bodyText: 'Reusable orchestration, privacy guardrails, and intelligent routing let every SentAIent product innovate quickly while maintaining consistent design standards and reliable production telemetry.',
    },
    {
      angle: 'mistake_vs_mastery',
      title: 'Collecting disconnected AI subscriptions versus a cohesive app ecosystem',
      bodyText: 'Tool sprawl fragments brand context, slows workflows, and inflates overhead. SentAIent aligns focused web apps around shared human-centered principles for cleaner daily execution.',
    },
    {
      angle: 'future_shift',
      title: 'Human-centered AI ecosystems are shaping the next decade of the web',
      bodyText: 'Users want trustworthy autonomous agents that feel effortless, private, and genuinely useful from the very first click. SentAIent builds that future directly inside your browser.',
    },
  ],
};

/**
 * Determines whether the next publish tick should generate a brand-new post
 * vs drain the next highest-rated item from the accumulated content library.
 * Default hybrid ratio (`newContentEveryNPosts: 3`) yields: Library -> Library -> New -> repeat.
 */
export function shouldGenerateFreshPost({
  ledgerEntries = [],
  contentMix = {},
  sourceOverride = 'auto',
} = {}) {
  const override = String(sourceOverride || 'auto').trim().toLowerCase();
  if (override === 'new' || override === 'fresh') return true;
  if (override === 'library' || override === 'archive') return false;

  const mode = String(contentMix?.mode || 'hybrid').trim().toLowerCase();
  if (mode === 'new_only') return true;
  if (mode === 'library_only') return false;

  const everyN = Math.max(2, Math.min(10, Math.round(Number(contentMix?.newContentEveryNPosts) || 3)));
  const liveEntries = (ledgerEntries || [])
    .filter((e) => !e.dryRun && (e.status === 'published' || e.status === 'partial'))
    .sort((a, b) => new Date(a.publishedAt || 0).getTime() - new Date(b.publishedAt || 0).getTime());

  let libraryStreak = 0;
  for (let i = liveEntries.length - 1; i >= 0; i -= 1) {
    if (liveEntries[i]?.contentOrigin === 'fresh_generated') break;
    libraryStreak += 1;
  }

  return libraryStreak >= everyN - 1;
}

/**
 * Picks the next brand for a freshly generated post, prioritizing brands with
 * the fewest fresh posts published so far and oldest overall publish timestamp.
 */
export function pickNextFreshBrand({
  ledgerEntries = [],
  brandFilter = null,
  avoidBrandId = null,
  brandBlacklist = [],
  brandIds = Object.keys(CURATED_FRESH_BANK),
} = {}) {
  if (brandFilter) return normalizeBrandKey(brandFilter);

  const blacklisted = new Set((brandBlacklist || []).map((b) => normalizeBrandKey(b)));
  const available = brandIds
    .map((id) => normalizeBrandKey(id))
    .filter((id, idx, arr) => id && arr.indexOf(id) === idx && !blacklisted.has(id));

  if (available.length === 0) return 'sentaient';

  const candidates = available.filter((id) => id !== normalizeBrandKey(avoidBrandId));
  const pool = candidates.length > 0 ? candidates : available;

  const liveEntries = (ledgerEntries || []).filter(
    (e) => !e.dryRun && (e.status === 'published' || e.status === 'partial')
  );

  const stats = pool.map((id, orderIdx) => {
    const brandAll = liveEntries.filter((e) => normalizeBrandKey(e.brandId || e.brandName) === id);
    const freshCount = brandAll.filter((e) => e.contentOrigin === 'fresh_generated').length;
    const lastTs = brandAll.reduce((max, e) => Math.max(max, new Date(e.publishedAt || 0).getTime() || 0), 0);
    return { id, freshCount, lastTs, orderIdx };
  });

  stats.sort((a, b) => {
    if (a.freshCount !== b.freshCount) return a.freshCount - b.freshCount;
    if (a.lastTs !== b.lastTs) return a.lastTs - b.lastTs;
    return a.orderIdx - b.orderIdx;
  });

  return stats[0].id;
}

function selectDomainRelevantTrend(brandId, trendItems = []) {
  const rule = BRAND_INTEGRITY_RULES[brandId];
  if (!rule || !Array.isArray(trendItems) || trendItems.length === 0) return null;
  for (const item of trendItems) {
    const title = String(item?.title || '').trim();
    if (!title) continue;
    const check = validateBrandContentIntegrity({ brandId, title, bodyText: title });
    if (check.valid) return item;
  }
  return null;
}

function pickUnusedDeterministicDraft(brandId, usedKeys) {
  const bank = CURATED_FRESH_BANK[brandId] || CURATED_FRESH_BANK.sentaient;
  for (const entry of bank) {
    const key = makeDedupeKey(brandId, entry.title);
    if (!usedKeys.has(key)) return entry;
  }
  // Cycle cleanly with a unique fresh edition marker if all curated angles were already used
  const fallbackIdx = usedKeys.size % bank.length;
  const base = bank[fallbackIdx];
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(new Date());
  return {
    ...base,
    title: `${base.title} (${monthLabel})`,
  };
}

/**
 * Generates a brand-new, integrity-verified candidate post for the specified brand.
 * Attempts Gemini 3.5 Flash Lite when configured, then falls back cleanly to a
 * curated domain-verified multi-angle bank. ALWAYS enforces validateBrandContentIntegrity.
 */
export async function generateFreshBrandCandidate({
  brandId,
  brandMeta,
  ledgerEntries = [],
  skipLlm = false,
  env = process.env,
} = {}) {
  const canonicalId = normalizeBrandKey(brandId || brandMeta?.id || 'sentaient');
  const rule = BRAND_INTEGRITY_RULES[canonicalId] || BRAND_INTEGRITY_RULES.sentaient;
  const brandName = brandMeta?.name || rule.name || 'SentAIent';
  const usedKeys = new Set(
    (ledgerEntries || [])
      .filter((e) => !e.dryRun && (e.status === 'published' || e.status === 'partial' || e.status === 'awaiting_approval'))
      .map((e) => e.dedupeKey || makeDedupeKey(e.brandId || e.brandName, e.title))
  );

  const deterministicDraft = pickUnusedDeterministicDraft(canonicalId, usedKeys);
  const targetAngle = deterministicDraft.angle || FRESH_EDITORIAL_ANGLES[0];
  let chosen = {
    title: sanitizeLibraryCopy(deterministicDraft.title),
    bodyText: sanitizeLibraryCopy(deterministicDraft.bodyText),
    angle: targetAngle,
    generatedBy: 'curated_fresh_bank',
  };

  const apiKey = String(env.GEMINI_API_KEY || env.GOOGLE_AI_API_KEY || '').trim();
  if (!skipLlm && apiKey) {
    let matchedTrend = null;
    try {
      const feed = await fetchLiveTrends({ timeoutMs: 2500 });
      matchedTrend = selectDomainRelevantTrend(canonicalId, feed?.items || []);
    } catch {
      matchedTrend = null;
    }

    const recentTitles = (ledgerEntries || [])
      .filter((e) => normalizeBrandKey(e.brandId || e.brandName) === canonicalId)
      .slice(-8)
      .map((e) => `- ${e.title}`)
      .join('\n');

    const prompt = `You are a Principal Brand Strategist writing ONE brand-new original social post for "${brandName}".
CANONICAL PRODUCT DOMAIN (MUST STAY 100% TRUE TO THIS): ${rule.canonicalDomain}
CATEGORY: ${brandMeta?.category || rule.name}
TAGLINE: ${brandMeta?.tagline || ''}
TARGET AUDIENCE: ${brandMeta?.audience || 'Builders and enthusiasts'}
EDITORIAL ANGLE: ${targetAngle}
${matchedTrend ? `OPTIONAL RELEVANT TREND: ${matchedTrend.title}` : ''}
${recentTitles ? `RECENT TITLES TO AVOID REPEATING:\n${recentTitles}` : ''}

STRICT NON-NEGOTIABLE CMO & BRAND RULES:
- Write for a CASUAL social media user — plain English, strong hook, crystal-clear features and user benefits!
- NEVER use cryptic acronyms or stiff technical jargon ("0ms", "Oms", "telemetry", "triangulate", "high consequence lines", "technical alpine terrain", "cognitive bandwidth", "asymmetric liability").
- Stay 100% strictly inside "${brandName}"'s canonical domain above. NEVER mix topics from other SentAIent apps (for example, Elevate is strictly 3D snowboarding survival & alpine cliff drops, NOT neuroscience/dopamine).
- ZERO unverified promo claims ("free signup", "sign up free", "free trial", "for free", "$0", "guaranteed").
- ZERO ellipsis ("..." or "…").
- "title": 4 to 9 punchy, everyday-English words, no period at the end.
- "bodyText": 2 to 3 complete, benefit-driven sentences (220 to 420 chars total) clearly articulating what the user gets.

Return ONLY valid JSON:
{"title":"","bodyText":"","angle":"${targetAngle}"}`;

    for (const model of GEMINI_CREATIVE_MODELS) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort('fresh_content_timeout'), 18000);
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.7,
              },
            }),
          }
        );
        if (!res.ok) continue;
        const data = await res.json().catch(() => null);
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) continue;
        const parsed = JSON.parse(rawText);
        const cleanTitle = sanitizeLibraryCopy(String(parsed?.title || '').replace(/\.+$/, '').trim());
        const cleanBody = sanitizeLibraryCopy(String(parsed?.bodyText || '').replace(/\u2026|\.{2,}/g, '.').trim());
        if (cleanTitle.length >= 16 && cleanBody.length >= 100) {
          const llmKey = makeDedupeKey(canonicalId, cleanTitle);
          const integrity = validateBrandContentIntegrity({
            brandId: canonicalId,
            title: cleanTitle,
            bodyText: cleanBody,
          });
          const hasJargon = findJargonMatches(cleanTitle).length > 0 || findJargonMatches(cleanBody).length > 0;
          if (integrity.valid && !hasJargon && !usedKeys.has(llmKey)) {
            chosen = {
              title: cleanTitle,
              bodyText: cleanBody,
              angle: String(parsed?.angle || targetAngle),
              generatedBy: model,
            };
            break;
          }
        }
      } catch {
        // Try next model or fall back to verified bank
      } finally {
        clearTimeout(timer);
      }
    }
  }

  // Final hard integrity verification — guarantees zero cross-brand contamination
  const finalCheck = validateBrandContentIntegrity({
    brandId: canonicalId,
    title: chosen.title,
    bodyText: chosen.bodyText,
  });
  if (!finalCheck.valid) {
    const safeBase = CURATED_FRESH_BANK[canonicalId]?.[0] || CURATED_FRESH_BANK.sentaient[0];
    chosen = {
      title: sanitizeLibraryCopy(safeBase.title),
      bodyText: sanitizeLibraryCopy(safeBase.bodyText),
      angle: safeBase.angle,
      generatedBy: 'curated_fresh_bank_verified',
    };
    const safeCheck = validateBrandContentIntegrity({
      brandId: canonicalId,
      title: chosen.title,
      bodyText: chosen.bodyText,
    });
    if (!safeCheck.valid) {
      throw new Error(`[FreshContentGenerator] Integrity validation failed for ${canonicalId}: ${safeCheck.reason}`);
    }
  }

  const ts = Date.now();
  return {
    libraryId: `fresh_${canonicalId}_${ts}`,
    dedupeKey: makeDedupeKey(canonicalId, chosen.title),
    brandId: canonicalId,
    brandName,
    title: chosen.title,
    type: 'social',
    status: 'ready',
    grade: 'NEW',
    score: 95,
    platform: 'instagram,facebook,linkedin',
    bodyText: chosen.bodyText,
    contentOrigin: 'fresh_generated',
    angle: chosen.angle,
    generatedBy: chosen.generatedBy,
    projectedPerformance: null,
    projectedScores: null,
    websiteUrl: brandMeta?.webUrl || 'https://sentaient.com',
    timestamp: new Date(ts).toISOString(),
  };
}
