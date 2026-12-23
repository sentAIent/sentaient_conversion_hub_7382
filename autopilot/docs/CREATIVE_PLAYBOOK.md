# AutoPilot Sales, Marketing & Creative Direction Playbook

> **Canonical internal manual** for designing, writing, rendering, and QA-ing high-converting campaigns across all 15 SentAIent brands. Linked rules: [autopilot_creative_standards.md](file:///Users/ute/Dev/sentaient_conversion_hub_7382-Website/.agents/rules/autopilot_creative_standards.md) and machine-enforced DNA: [brand-creative-dna.json](file:///Users/ute/Dev/sentaient_conversion_hub_7382-Website/autopilot/publisher/config/brand-creative-dna.json).

---

## 1. Core Doctrine: Sell Emotion First, Prove Craft Second

Most automated social tools fail because they publish **PowerPoint slides disguised as ads**. Real audiences on Instagram, TikTok, LinkedIn, and Facebook decide whether to stop scrolling in **400 milliseconds**.

### Direct-Response & CMO Principles We Enforce
1. **The 2-Second Casual Scroller Test (CMO Law):**
   - If a casual social media user scrolling past can't tell **(a) what app this is, (b) what it does, and (c) why they should care** in 2 seconds, the ad fails.
   - **ZERO cryptic acronyms or engineer jargon** (`0ms`/`Oms`, `telemetry`, `triangulate`, `high consequence lines`, `technical alpine terrain`, `sub-second anomaly`). Machine-enforced by [cmo-guardrails.mjs](file:///Users/ute/Dev/sentaient_conversion_hub_7382-Website/autopilot/publisher/src/cmo-guardrails.mjs).
2. **Brand Authority Prominence Scale:**
   - Every cover carries a **`94px–100px` high-contrast logo badge**, **`42px–52px` bold App Name**, and a plain-English **`appDescriptor`** right beneath the name (e.g., `REAL-TIME DISASTER & SAFETY ALERTS`, `3D SNOWBOARDING SURVIVAL GAME`). Never hide a 54px logo in the corner!
3. **Hook → Features → Benefits ON THE VISUAL:**
   - Never ship an empty dark void with a floating stat. Every poster pairs a punchy plain-English hook with **2–3 scannable Feature → User Benefit cards** right on the graphic.
4. **Eugene Schwartz — Match Awareness Stage:**
   - *Unaware / Problem-Aware* (IG/FB/TikTok cold scroll): Lead with visceral visual drama + a sharp moment of tension or wonder (e.g., lone rider poised above a 400ft Alaskan cliff drop).
   - *Solution-Aware* (Carousels / Stories): Contrast the flat status quo against tangible craft (e.g., floaty arcade snow games vs. committed edge carving & survival conditions).
   - *Product-Aware* (End-cards / LinkedIn): Give one crisp URL and one domain-authentic CTA verb.
2. **David Ogilvy — Specificity Beats Adjectives:**
   - Replace *"amazing realistic graphics"* with *"400ft sheer granite cliff drops, powder spines, and whiteout survival"*.
   - Replace *"powerful AI platform"* with *"10,000+ Monte Carlo slate simulations"*.
3. **Alex Hormozi — Compress Time-to-Thrill:**
   - SentAIent's killer edge is **browser-native immediacy** — zero 60GB console install, zero app-store wait. Frame it as instant access to the experience itself, NOT generic "free signup" bait.
4. **AIDA Visual Hierarchy:**
   - **A (Attention):** Full-bleed hero artwork occupying 65–100% of frame + stark atmospheric scrim.
   - **I (Interest):** 2–6 word high-contrast poster headline inside safe zone.
   - **D (Desire):** Single vivid subline or tactile HUD telemetry chip (`DROP 416FT`, `60FPS WEBGL`, `40HZ GAMMA`).
   - **A (Action):** Clean minimal colophon + single authentic CTA verb.

---

## 2. Archetype Library (9 Distinct Visual Grammars)

| Archetype ID | Polarity | Visual Photo | Best For |
|---|---|---|---|
| `cinematic_action_poster` | `cinema` | **100% Full-Bleed** | Games, survival, space, action key-art posters (Hollywood movie-poster energy) |
| `game_hud_keyart` | `dark` | **100% Full-Bleed** | In-game HUD telemetry overlay (`ALT`, `DROP`, `WIND`, `SIM`) over live action art |
| `editorial_magazine_cover` | `cinema` | **100% Full-Bleed** | Glossy feature-cover layout (*Outside*, *Wired*, *Red Bull Bulletin*) over full-bleed photography |
| `split_editorial_diptych` | `hybrid` | **Top 52% Full-Bleed** | Crisp hero visual above + clean editorial bottom spread |
| `monolith_hardware_frame` | `dark` | **Framed Double-Bezel** | Floating obsidian hardware display spotlighting live product imagery |
| `editorial_ivory_magazine` | `light` | Inset Frame | Executive essays, legal/finance briefs, thoughtful newsletters |
| `swiss_color_flood` | `color` | Typographic Grid | Contrarian executive takes, announcements, analytical brands |
| `sculptural_data_poster` | `dark` | Procedural SVG | Quantitative proof stats (`10K+`, `0.4ms`, `40Hz`) for technical brands |
| `bold_manifesto_quote` | `light` | Typographic Poster | Sharp founder POV / contrarian manifesto for B2B & strategy brands |

**Hard Rule:** Brands with `requireFullBleedVisual: true` (`elevate`, `interstellar`, `icebreaker`, `mindwave`, `maya`) **NEVER** use the bottom 4 text/SVG-only archetypes. On carousels and Reels, every inner slide retains darkened/vignetted full-bleed hero art rotated across `heroGallery`.

---

## 3. Canonical Creative Playbook — All 15 SentAIent Brands

### 1. **Elevate** (`elevate`) — *FULL-BLEED VISUAL ONLY*
- **True Identity:** **3D Backcountry Snowboarding Survival & Snowboarding Game** (browser-native). Alaskan razor spines, sheer granite/basalt cliff drops (416ft & 334ft vertical drops), blizzard/whiteout survival tension, deep powder undulations, alpine pine forests, and carving physics.
- **Visual Direction:** AAA game key art (Steep / Riders Republic / The Revenant grading). Golden-hour sunlit powder spray, twilight storm cornices with headlamp/flare contrast, dramatic cliff-drop airtime. **BANNED:** hiking/trekking stock photos, flat PDF slides, text-only boxes, neuroscience/dopamine copy.
- **Copy Voice:** Visceral, kinetic, alpine-authentic, zero corporate fluff. Think Red Bull Snow meets indie survival-game launch trailer.
- **CTA Verbs:** `DROP IN LIVE`, `SURVIVE THE DESCENT`, `RIDE THE SPINE`, `PLAY IN BROWSER`.
- **Hero Gallery:** `elevate_action_hero.jpg`, `elevate_survival_storm.jpg`, `elevate_cliff_drop.jpg`.

### 2. **Interstellar** (`interstellar`) — *FULL-BLEED VISUAL ONLY*
- **True Identity:** 3D WebGL space exploration, orbital mechanics & galactic fleet strategy in browser.
- **Visual Direction:** Deep-space IMAX cinema, orbital sunlight arcs, planetary horizons, glowing propulsion trails.
- **Copy Voice:** Wondrous, tactical, precise, sci-fi cinema trailer energy.
- **CTA Verbs:** `LAUNCH NOW`, `COMMAND YOUR FLEET`, `ENTER ORBIT`.

### 3. **Icebreaker** (`icebreaker`) — *FULL-BLEED VISUAL ONLY*
- **True Identity:** Real-world location-based social discovery & authentic IRL connection.
- **Visual Direction:** Warm golden-hour cafe, rooftop, campus, and live event lifestyle energy + real product mockups.
- **Copy Voice:** Warm, observant, socially effortless, anti-awkward, anti-swipe-fatigue.
- **CTA Verbs:** `MEET IRL`, `OPEN ICEBREAKER`, `JOIN THE MOMENT`.

### 4. **MindWave** (`mindwave`) — *FULL-BLEED VISUAL ONLY*
- **True Identity:** Audio-visual binaural brainwave entrainment (40Hz Gamma, Alpha, Theta, Delta), focus, calm & restorative sleep.
- **Visual Direction:** Atmospheric luminous calm, hypnotic acoustic ripples, deep indigo/violet serenity, tactile breathing room.
- **Copy Voice:** Grounded, sensory, serene, neuroscience-literate without hype.
- **CTA Verbs:** `TUNE IN LIVE`, `START A SESSION`, `EXPERIENCE MINDWAVE`.

### 5. **Maya** (`maya`) — *FULL-BLEED VISUAL ONLY*
- **True Identity:** Expressive 3D AI concierge, voice companion & multimodal brand director.
- **Visual Direction:** Studio portrait lighting, lush chromatic rim glow, confident human warmth, cinema-grade depth of field.
- **Copy Voice:** Direct, warm, intelligent, creatively alive.
- **CTA Verbs:** `TALK TO MAYA`, `MEET MAYA LIVE`, `START CONVERSATION`.

### 6. **Fantasy Quant** (`fantasyquant`)
- **True Identity:** Quantitative sports analytics, DFS game theory & 10K+ Monte Carlo simulations.
- **Visual Direction:** Stadium floodlight drama + razor-sharp quantitative data posters & split diptychs.
- **Copy Voice:** Sharp, mathematical, contrarian against consensus chalk.
- **CTA Verbs:** `MODEL YOUR SLATE`, `RUN THE SIMS`, `EXPLORE FANTASY QUANT`.

### 7. **LightSpeed** (`lightspeed`)
- **True Identity:** Autonomous AI CTO cybersecurity, cloud runtime defense & zero-downtime latency.
- **Visual Direction:** High-contrast tactical amber/obsidian runtime cinema & architectural Swiss clarity.
- **Copy Voice:** Calm under fire, engineering-grade specificity, zero fear-mongering fluff.
- **CTA Verbs:** `HARDEN YOUR STACK`, `EXPLORE LIGHTSPEED`, `INSPECT RUNTIME`.

### 8. **Sphinx** (`sphinx`)
- **True Identity:** Real-time threat intelligence, crisis & disaster alerts, zero-trust perimeter safety.
- **Visual Direction:** Precision emerald command-center telemetry, geospatial radar, calm editorial authority.
- **Copy Voice:** Decisive, concise, situational awareness before impact.
- **CTA Verbs:** `OPEN RADAR`, `EXPLORE SPHINX`, `ACTIVATE ALERTS`.

### 9. **Legal Eagle** (`legaleagle`)
- **True Identity:** Clause-by-clause commercial contract drafting, redlining & risk analysis.
- **Visual Direction:** Editorial magazine sophistication, obsidian/brass courtroom warmth, razor Swiss typography.
- **Copy Voice:** Counsel-grade clarity, practical deal velocity, plain-English risk focus.
- **CTA Verbs:** `AUDIT A CONTRACT`, `EXPLORE LEGAL EAGLE`, `REVIEW CLAUSES`.

### 10. **PyRAmid** (`pyramid`)
- **True Identity:** Autonomous AI business operations, opportunity discovery & venture execution.
- **Visual Direction:** Warm copper/terracotta architectural precision, Swiss grid & manifesto covers.
- **Copy Voice:** Strategic, margin-obsessed, founder-to-founder execution discipline. (Never ancient Egypt tropes.)
- **CTA Verbs:** `VALIDATE A VENTURE`, `EXPLORE PYRAMID`, `OPEN STUDIO`.

### 11. **Liquid** (`liquid`)
- **True Identity:** Financial accounting, tax liability forecasting, cash flow & compliant liquidity telemetry.
- **Visual Direction:** Cool oceanic clarity, precision glass frames, serene institutional control.
- **Copy Voice:** Disciplined, transparent, CFO-grade precision.
- **CTA Verbs:** `TRACK LIQUIDITY`, `EXPLORE LIQUID`, `OPEN LEDGER`.

### 12. **Contango Quant** (`contangoquant`)
- **True Identity:** Quantitative futures curves, derivatives, volatility term structures & algorithmic trading.
- **Visual Direction:** Amber/gold mathematical term-curve posters & institutional editorial spreads.
- **Copy Voice:** Rigorous, terse, desk-ready market structure fluency.
- **CTA Verbs:** `READ THE CURVE`, `EXPLORE CONTANGO`, `INSPECT SIGNALS`.

### 13. **Matrix** (`matrix`)
- **True Identity:** Autonomous AI coding agents, engineering workflows & production telemetry.
- **Visual Direction:** Emerald dark-studio hardware frames & crisp architectural grid layouts.
- **Copy Voice:** Builder-first, architectural, honest about multi-agent trade-offs.
- **CTA Verbs:** `ORCHESTRATE AGENTS`, `OPEN MATRIX`, `EXPLORE WORKFLOWS`.

### 14. **AutoPilot** (`autopilot`)
- **True Identity:** Autonomous multi-brand marketing, editorial creative studio & closed-loop syndication.
- **Visual Direction:** Rotating full showcase across emerald/alabaster/cinema editorial formats — practice what we preach.
- **Copy Voice:** Sharp agency creative director, allergic to generic templates and filler.
- **CTA Verbs:** `EXPLORE AUTOPILOT`, `LAUNCH CAMPAIGNS`, `OPEN STUDIO`.

### 15. **SentAIent** (`sentaient`)
- **True Identity:** Human-centered AI web app ecosystem — 15 specialized browser-native apps under one roof.
- **Visual Direction:** High-contrast electric cobalt + fine-art alabaster editorial magazine variety.
- **Copy Voice:** Confident, curious, concise ecosystem builder.
- **CTA Verbs:** `EXPLORE SENTAIENT`, `OPEN ECOSYSTEM`, `DISCOVER APPS`.

---

## 4. Platform-Specific Creative Checklist
- **Instagram Feed (4:5, 1080×1350):** Focal action & headline stay inside centered 1:1 grid safe zone. Max 1 visual focal point + 1 headline + 1 micro-subline/stat.
- **Instagram Stories (9:16, 1080×1920):** Keep top `168px` and bottom `186px` clear of essential copy. Use bold poster framing — Stories are swiped past in under 1.5s.
- **Instagram Reels (9:16, 12–18s):** Dynamic Ken Burns / parallax motion over distinct key-art scenes, smooth crossfades, crisp neural voiceover, matching 4:5 grid cover.
- **Carousels (3–5 slides):** Slide 1 sells the swipe; slides 2–4 deepen tension/contrast/edge with fresh rotated imagery; final slide holds clean colophon + domain.
- **LinkedIn:** Executive angle, sharper contrast between old vs. new way, zero meme fluff, clean tracked URL.
- **Telegram / X / Facebook:** Hook-first scannable copy matched to visual asset, zero unverified promos, concise hashtags.
