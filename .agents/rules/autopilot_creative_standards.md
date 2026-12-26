# AutoPilot Creative & Marketing Standards (Permanent Rule)

These rules govern **every** social post, Story, Reel, Carousel, and ad designed or published by AutoPilot across all 15 SentAIent brands.

## 1. Visual-First Thumb-Stop Law
- **Scrolling feeds are visual-first media, NOT slide decks.** Never ship flat solid-color PDF/PowerPoint text boxes for visual, gaming, survival, action, space, or lifestyle brands.
- Every ad cover MUST arrest attention within **0.4 seconds** via real, high-contrast, domain-accurate key art, cinematic lighting, unmistakable subject scale, and decisive visual hierarchy.
- **Zero generic stock mismatches:** Verify the actual hero image visually before assigning or publishing. (Example: `elevate` is a 3D backcountry snowboarding survival game — hiking or lake trekking photos are strictly forbidden.)

## 2. Category-to-Format Mandate
- **Full-Bleed Visual Brands (`requireFullBleedVisual: true`):**
  - `elevate` (3D Backcountry Snowboarding Survival Game)
  - `interstellar` (3D WebGL Space Strategy & Orbital Sim)
  - `icebreaker` (Real-World Social Discovery & IRL Connection)
  - `mindwave` (Audio-Visual Neuro-Acoustics & Calm Entrainment)
  - `maya` (Expressive 3D AI Concierge & Avatar)
  - **ALLOWED archetypes:** `cinematic_action_poster`, `game_hud_keyart`, `editorial_magazine_cover`, `split_editorial_diptych`, `monolith_hardware_frame`.
  - **BANNED archetypes:** `bold_manifesto_quote`, `swiss_color_flood`, `editorial_ivory_magazine`, `sculptural_data_poster`.
  - Every inner carousel slide and Reel beat for these brands MUST keep atmospheric, darkened/vignetted full-bleed photography underneath — never flat white/solid PowerPoint cards.
- **Analytical / Executive / Editorial Brands** (`fantasyquant`, `lightspeed`, `sphinx`, `legaleagle`, `pyramid`, `liquid`, `contangoquant`, `matrix`, `autopilot`, `sentaient`) may mix all 9 archetypes, alternating light/dark/cinema/color polarity across consecutive posts.

## 3. Direct-Response Copy & Conversion Law
Apply timeless direct-response discipline (Schwartz awareness stages, Ogilvy headline specificity, Hormozi value equation, AIDA pacing):
- **Headline (2–6 punchy words, ≤ 38 chars):** Lead with concrete stakes, visceral sensation, or sharp contrast. Never corporate filler. Never trailing periods or ellipsis (`...` / `…`).
- **Subheadline (1 complete sentence, ≤ 84 chars):** Immediately anchor *what it is* and *why it hits different* with zero hanging words.
- **Bans:** Zero unverified promo claims (`free signup`, `sign up free`, `free trial`, `$0`, `guaranteed`), zero buzzword soup (`synergy`, `revolutionary`, `unlock your potential`, `game-changing`, `empower`, `next-generation`), zero cross-brand leakage (e.g., never mention neuroscience/dopamine in Elevate).
- **Single Earned CTA:** One domain-matched action verb (`DROP IN LIVE`, `COMMAND YOUR FLEET`, `PLAY IN BROWSER`, `EXPLORE LIVE`) paired with clean brand URL — never fake non-clickable buttons overlapping copy.

## 4. Platform-Native Specifications
- **Instagram Feed / Carousel (`1080×1350`, 4:5):** Primary focal subject & headline centered inside the 1:1 / 3:4 profile grid safe zone.
- **Instagram Story (`1080×1920`, 9:16):** Respect top 168px (profile chrome) and bottom 186px (reply bar) safe zones.
- **Instagram Reel (`1080×1920`, 9:16 H.264/AAC):** Dynamic motion across full-bleed key art, crisp visual beat transitions, neural voiceover when enabled, and bespoke 4:5 grid cover.
- **Carousel Rotation:** Rotate hero imagery from `heroGallery` across slides and consecutive posts so feeds never look cloned.

## 5. Mandatory CMO 2-Second Casual Scroller Rule
- **ZERO cryptic acronyms or engineer jargon** on headlines, sublines, hero badges, or benefit bullets:
  - Strictly banned: `0ms` / `Oms` / `0.4ms`, `OMS`, `telemetry`, `triangulate`, `high consequence lines`, `technical alpine terrain`, `sub-second anomaly`, `cognitive bandwidth`, `term structure`, `asymmetric liability`, `lock-free throughput`, or unexplained abbreviations (`N×N`, `TERM`, `IRL`).
  - Every post is enforced programmatically via `autopilot/publisher/src/cmo-guardrails.mjs`.
- **Mandatory Hook → Features → Benefits ON THE VISUAL:** Every ad MUST pair a scroll-stopping plain-English hook with **2–3 scannable, concrete Feature → User Benefit proof rows** right on the graphic itself (never an empty black void with a floating number).
- **Mandatory Brand Prominence Scale:** Every single archetype across 4:5 Feed Posts, 9:16 Stories, and Carousels MUST render:
  - Logo emblem: **`≥ 94px–100px`** square high-contrast badge with accent rim border
  - App Name: **`≥ 42px–52px`** bold display typography
  - Plain-English `appDescriptor`: **`16px–18px`** uppercase label right beneath the App Name explaining immediately what the app does (e.g., `REAL-TIME DISASTER & SAFETY ALERTS`, `3D SNOWBOARDING SURVIVAL GAME`).

## 6. Mandatory Visual Self-Critique Before Publishing
- Never ship an archetype or newly generated asset without inspecting the rendered PNG/JPG pixels directly via `read_file` (or passing `visual-qa.mjs` deterministic + CMO + vision checks).
- Deterministic hard-fail: If a `requireFullBleedVisual: true` brand ever resolves to a banned text/PDF archetype OR fails `auditCmoCreativePackage()`, **block publication immediately**.
