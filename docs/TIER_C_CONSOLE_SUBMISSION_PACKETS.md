# Tier C Console Submission Packets — All 8 Tier 1 & Tier 2 Apps

*Yes — completing App Store Connect / Google Play Console listings, Privacy Nutrition Labels, Data Safety forms, age ratings, signing IDs, and live-device verification is **Tier C** (the final manual gate that cannot be automated purely in code). Everything below is pre-filled from each app's real `package.json`, `Info.plist`, and native config so you can copy-paste straight into both consoles.*

---

## 0. One-Time Local Mac Toolchain Setup

Your Mac already has CocoaPods (`pod`) and Android SDK (`~/Library/Android/sdk`). Run these commands once before building signed `.ipa` / `.aab` binaries locally:

```bash
# 1. Install Xcode from the Mac App Store, then activate it:
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer

# 2. Install JDK 17 (required for Gradle) and Fastlane:
brew install openjdk@17 fastlane

# 3. (Icebreaker Expo cloud builds only):
npm install -g eas-cli
```

Once you have your Apple Team ID and Google Play App Signing SHA-256 fingerprints, inject the final 3 placeholders automatically (no hand-editing JSON):

```bash
npm --prefix matrix run configure:signing -- \
  --apple-team-id=<10-CHAR-TEAM-ID> \
  --sha256-icebreaker=<AA:BB:...:FF> \
  --sha256-maya=<AA:BB:...:FF>
```

Check live status or record completed Tier C attestations from the terminal anytime:

```bash
npm --prefix matrix run preflight:tiers12
npm --prefix matrix run preflight:tiers12 -- --attest <appId> <checkKey> passed "Verified in console"
```

---

## Standard Screenshot Resolutions (All 8 Apps)
- **Apple App Store:** iPhone 6.9" (`1320×2868`) or 6.7" (`1290×2796`), iPad 13" (`2064×2752`) — 3–10 clean PNG/JPEG captures, **no device frames or promo prices** (Guideline 2.3.4 / 2.3.14).
- **Google Play:** Phone (`1080×1920`, min 2), 7" & 10" Tablet (`1200×1920` / `1600×2560`), Feature Graphic (`1024×500`), Hi-Res Icon (`512×512`).
- **Export Compliance (All 8):** `ITSAppUsesNonExemptEncryption = false` (standard HTTPS/TLS only — select **"No"**).
- **China Mainland (All 8):** Uncheck **China mainland** in App Store Connect *Pricing & Availability* unless completing MIIT / generative AI filing before **January 31, 2027**.

---

## 1. Interstellar — Tier 1 (`com.sentaient.interstellar`)
- **App Name (<=30):** `Interstellar 4X`
- **Subtitle (<=30):** `Galactic Strategy & Fleet AI`
- **Play Short Desc (<=80):** `Command star fleets, explore procedural galaxies, and battle rival AI empires.`
- **Keywords (<=100):** `4x,space,strategy,galaxy,fleet,sci-fi,command,tactics,3d,game,singleplayer,ai`
- **Categories:** Games → Strategy (Primary), Simulation (Secondary)
- **URLs:** Support `https://sentaient.com/support` · Privacy `https://sentaient.com/privacy` · Delete `https://sentaient.com/delete-account`
- **Detected SDKs:** RevenueCat, Capacitor Haptics & Local Notifications
- **Pending Placeholder:** Replace `TEAMID` in `public/interstellar-game/.well-known/apple-app-site-association` via `configure:signing --apple-team-id=...`.
- **Privacy Nutrition / Data Safety:**
  - *Purchases* (Purchase History — Linked, App Functionality, Tracking: **No**)
  - *Diagnostics* (Crash/Performance — Not Linked, App Functionality, Tracking: **No**)
- **Age Rating & IARC:** **9+ / 13+** (Mild Fantasy/Sci-Fi Violence — no realistic violence, no gambling, no user-generated chat)
- **Reviewer Demo Path:** Launch directly into sector map (no login wall). Voice Copilot uses microphone/speech recognition only on tap. Test IAP restore in Settings.

---

## 2. Legal Eagle — Tier 1 (`com.sentaient.legaleagle`)
- **App Name (<=30):** `Legal Eagle AI`
- **Subtitle (<=30):** `Contract Review & Redlines`
- **Play Short Desc (<=80):** `Scan contracts, flag risk clauses, and export tracked redlines in seconds.`
- **Keywords (<=100):** `legal,contract,nda,msa,redline,review,ai,compliance,dpa,clause,lawyer,business`
- **Categories:** Business (Primary), Productivity (Secondary)
- **URLs:** Support `https://sentaient.com/support` · Privacy `https://sentaient.com/privacy` · Delete `https://sentaient.com/delete-account`
- **Detected SDKs:** Supabase, RevenueCat, Stripe, PostHog, Capacitor Network
- **Privacy Nutrition / Data Safety:**
  - *Contact Info* (Email — Linked, Account/Auth, Tracking: **No**)
  - *User Content* (Uploaded Contracts — Linked, App Functionality, Tracking: **No**)
  - *Purchases* (Subscription Status — Linked, App Functionality, Tracking: **No**)
  - *Usage Data* (PostHog Product Interaction — Linked, Analytics, Tracking: **No**)
- **Age Rating & IARC:** **4+ / Everyone** (Business productivity; add disclaimer that outputs are AI-assisted and not legal advice)
- **Reviewer Demo Path:** Sign in with demo credentials from `legaleagle/APP_STORE_REVIEW_NOTES.md` or Sign in with Apple; upload sample NDA to test OCR & redline diff; delete account under Settings.

---

## 3. SPHINX — Tier 1 (`ai.sentaient.sphinx`)
- **App Name (<=30):** `SPHINX Tactical OS`
- **Subtitle (<=30):** `Geospatial & Threat Intel`
- **Play Short Desc (<=80):** `Offline-ready tactical mapping, geofence alerts, and radio mesh situational intel.`
- **Keywords (<=100):** `tactical,geospatial,map,intel,threat,geofence,mesh,lora,recon,security,offline`
- **Categories:** Utilities (Primary), Navigation (Secondary)
- **URLs:** Support `https://sentaient.com/support` · Privacy `https://sentaient.com/privacy` · Delete `https://sentaient.com/delete-account`
- **Detected SDKs:** Supabase
- **Privacy Nutrition / Data Safety:**
  - *Location* (Precise/Coarse + Background Geofence — Linked, App Functionality, Tracking: **No**)
  - *User Content* (SITREP Photos/Audio — Linked, App Functionality, Tracking: **No**)
  - *Contact Info* (Email — Linked, Account/Auth, Tracking: **No**)
- **Age Rating & IARC:** **13+ / Teen** (Real-world emergency/hazard alerts; note background location is strictly for armed geofence tripwires)
- **Reviewer Demo Path:** Use demo credentials in `sphinx/APP_STORE_REVIEW_NOTES.md`; grant foreground location to inspect tactical HUD & sensor horizon.

---

## 4. Liquid — Tier 1 (`com.sentaient.liquid`)
- **App Name (<=30):** `Liquid CFO & Tax`
- **Subtitle (<=30):** `AI Accounting, Tax & Crypto`
- **Play Short Desc (<=80):** `Automated bookkeeping, quarterly tax estimates, receipt OCR, and crypto ledger.`
- **Keywords (<=100):** `accounting,tax,cfo,crypto,bookkeeping,ledger,receipt,finance,invoice,portfolio`
- **Categories:** Finance (Primary), Business (Secondary)
- **URLs:** Support `https://sentaient.com/support` · Privacy `https://sentaient.com/privacy` · Delete `https://sentaient.com/delete-account`
- **Detected SDKs:** Supabase, Plaid, Capacitor Biometric Auth
- **Special Gate:** **Google Play Organization Account + Verified D-U-N-S Number REQUIRED (FinTech policy).**
- **Privacy Nutrition / Data Safety:**
  - *Financial Info* (Plaid bank links, receipts, ledger — Linked, App Functionality, Tracking: **No**)
  - *Contact Info* (Email — Linked, Account/Auth, Tracking: **No**)
  - *Identifiers* (User ID — Linked, App Functionality, Tracking: **No**)
- **Age Rating & IARC:** **4+ / Everyone** (Add Financial Features Declaration in Play Console: accounting/tax tracking, no lending/money transmission)
- **Reviewer Demo Path:** Provide demo credentials + Plaid Sandbox note in `finance_app/APP_STORE_REVIEW_NOTES.md`; verify Face ID vault lock & receipt scan.

---

## 5. Icebreaker — Tier 2 (`com.sentaient.icebreaker`)
- **App Name (<=30):** `Icebreaker Social`
- **Subtitle (<=30):** `Local Venues & Geo-Swarms`
- **Play Short Desc (<=80):** `Discover live local venue bounties, social challenges, and instant creator drops.`
- **Keywords (<=100):** `social,nightlife,venue,events,bounty,video,local,friends,rewards,swarm,map`
- **Categories:** Social Networking (Primary), Entertainment (Secondary)
- **URLs:** Support `https://sentaient.com/support` · Privacy `https://sentaient.com/privacy` · Delete `https://sentaient.com/delete-account`
- **Detected SDKs:** Firebase, Stripe React Native, Sentry, PostHog, Expo Notifications
- **Pending Placeholder:** Replace `00:00:...` in `icebreaker/b2b-portal/public/.well-known/assetlinks.json` via `configure:signing --sha256-icebreaker=...`.
- **Privacy Nutrition / Data Safety:**
  - *Location* (Precise/Coarse for Geo-Swarms — Linked, App Functionality, Tracking: **No**)
  - *User Content* (Bounty Videos/Photos — Linked, App Functionality, Tracking: **No**)
  - *Contact Info* (Email — Linked, Account/Auth, Tracking: **No**)
  - *Diagnostics* (Sentry Crash Logs — Not Linked, App Functionality, Tracking: **No**)
  - *Usage Data* (PostHog Analytics — Linked, Analytics, Tracking: **No**)
- **Age Rating & IARC:** **16+ / Mature 17+** (Social venue UGC + nightlife rewards; verify report/block buttons for Guideline 1.2)
- **Reviewer Demo Path:** Log in via demo account in `icebreaker/APP_STORE_REVIEW_NOTES.md`; verify bounty report button & Settings → Delete Account.

---

## 6. Maya — Tier 2 (`com.sentaient.maya`)
- **App Name (<=30):** `Maya AI Companion`
- **Subtitle (<=30):** `3D Voice Tutor & Coach`
- **Play Short Desc (<=80):** `Conversational 3D AI companion for language tutoring, habits, and daily coaching.`
- **Keywords (<=100):** `ai,companion,avatar,tutor,language,voice,coach,3d,habits,chat,productivity`
- **Categories:** Productivity (Primary), Education (Secondary)
- **URLs:** Support `https://sentaient.com/support` · Privacy `https://sentaient.com/privacy` · Delete `https://sentaient.com/delete-account`
- **Detected SDKs:** Supabase, RevenueCat, Stripe, LiveKit, Google GenAI, Sentry, Native Biometric, Secure Storage
- **Pending Placeholder:** Replace `00:00:...` in `maya/public/.well-known/assetlinks.json` via `configure:signing --sha256-maya=...`.
- **Special Gate:** Complete Apple's **AI Companion & Shared Content Questionnaire** (deadline **January 12, 2027**).
- **Privacy Nutrition / Data Safety:**
  - *Audio / User Content* (LiveKit Voice & Chat Prompts — Linked, App Functionality, Tracking: **No**)
  - *Purchases* (RevenueCat / Stripe — Linked, App Functionality, Tracking: **No**)
  - *Diagnostics* (Sentry — Not Linked, App Functionality, Tracking: **No**)
- **Age Rating & IARC:** **13+ / Teen** (or **16+** if enabling open-ended companion chat — verify AI disclosure banner & Report AI Content button)
- **Reviewer Demo Path:** Launch guest mode directly on 3D avatar HUD; test AI consent banner, Report AI Content action, and Settings → Export/Delete Account.

---

## 7. Contango — Tier 2 (`com.sentaient.contangoquant`)
- **App Name (<=30):** `Contango Quant`
- **Subtitle (<=30):** `Options & Futures Analytics`
- **Play Short Desc (<=80):** `Term-structure analytics, volatility scanners, and voice-assisted quant research.`
- **Keywords (<=100):** `trading,quant,options,futures,volatility,analytics,stocks,portfolio,charts,finance`
- **Categories:** Finance (Primary), Productivity (Secondary)
- **URLs:** Support `https://sentaient.com/support` · Privacy `https://sentaient.com/privacy` · Delete `https://sentaient.com/delete-account`
- **Detected SDKs:** Capacitor Core (plus Google Play Billing v8 in `android/app/build.gradle`)
- **Special Gate:** **Google Play Organization Account + Verified D-U-N-S Number REQUIRED (FinTech policy).**
- **Privacy Nutrition / Data Safety:**
  - *Contact Info* (Email — Linked, Account/Auth, Tracking: **No**)
  - *Audio* (Voice Quant Copilot on tap — Not Stored, App Functionality, Tracking: **No**)
  - *Purchases* (Play Billing / IAP — Linked, App Functionality, Tracking: **No**)
- **Age Rating & IARC:** **4+ / Everyone** (Add Play Console Financial Features Declaration: analytics/research only)
- **Reviewer Demo Path:** Sign in with demo credentials in `lim_clone/APP_STORE_REVIEW_NOTES.md`; test Face ID trade guard & simulated paper workspace.

---

## 8. MindWave — Tier 2 (`com.sentaient.mindwave`)
- **App Name (<=30):** `MindWave Audio`
- **Subtitle (<=30):** `Binaural Beats & Focus Sound`
- **Play Short Desc (<=80):** `Adaptive binaural beats, ambient focus soundscapes, and guided voice sessions.`
- **Keywords (<=100):** `binaural,beats,sleep,focus,meditation,soundscape,audio,wellness,relax,calm`
- **Categories:** Health & Fitness (Primary), Music (Secondary)
- **URLs:** Support `https://sentaient.com/support` · Privacy `https://sentaient.com/privacy` · Delete `https://sentaient.com/delete-account`
- **Detected SDKs:** RevenueCat, LiveKit, Capacitor Push & Local Notifications, Preferences, Haptics
- **Pending Placeholder:** Replace `YOUR_APPLE_TEAM_ID` in `public/.well-known/apple-app-site-association` via `configure:signing --apple-team-id=...`.
- **Privacy Nutrition / Data Safety:**
  - *Purchases* (RevenueCat — Linked, App Functionality, Tracking: **No**)
  - *Audio* (LiveKit session only when initiated — Not Stored, App Functionality, Tracking: **No**)
  - *Identifiers* (Push Notification Token — Linked, App Functionality, Tracking: **No**)
- **Age Rating & IARC:** **4+ / Everyone** (Add medical disclaimer: wellness/focus audio only, not a medical device)
- **Reviewer Demo Path:** Test offline binaural audio playback with screen locked (background audio mode enabled in `Info.plist`) and IAP restore.

---

## Final Tier C Sign-Off Sequence Per App

1. Upload signed `.ipa` / `.aab` via `fastlane beta` (or `eas build --platform all --auto-submit` for Icebreaker).
2. Paste Listing Fields, Privacy Nutrition Labels / Data Safety, and Age Rating from the app's packet above.
3. Run a physical-device cold launch, sandbox IAP purchase + restore, and account deletion test.
4. Attest each of the 9 items with `npm --prefix matrix run preflight:tiers12 -- --attest <appId> <checkKey> passed "<note>"` (or inside Matrix UI).
5. Click **Submit for Review** in App Store Connect and **Send for Review** in Google Play Console.
