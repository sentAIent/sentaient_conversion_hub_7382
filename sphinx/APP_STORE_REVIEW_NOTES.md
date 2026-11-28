# SPHINX Tactical OS — App Store Review Notes (Guideline 2.1)

## 1. Application Overview
**SPHINX Tactical OS** is a sovereign geospatial intelligence and tactical field navigation platform designed for search and rescue (SAR) operators, defense analysts, emergency first responders, and off-grid expeditions. It provides sub-second 2D/3D WebGL cartography, real-time ADS-B and maritime AIS tracking, thermal wildfire hotspots, and decentralized offline telemetry.

---

## 2. Test Account Credentials
For App Review testing of non-free capabilities (Pro Tactical & Sovereign Sentinel):

- **Username / Test Apple ID:** `appstore-review@sentaient.com`
- **Password:** `SphinxTactical2026!Review`
- **Demo Mode Override:** The app automatically unlocks Pro Tactical demo mode if launched with the query parameter `?demo=review` or by tapping the "Restore Purchases" button in the Tier Upgrade modal.

---

## 3. Verified Demonstration Scenarios & Geographic Coordinates

### Scenario A: Alpine Search and Rescue & Hazard Horizon
- **Location:** Mount Baldy Peak, San Gabriel Mountains, CA
- **Coordinates:** `34.2891° N, -117.6464° W`
- **Action:** Open Quick Actions -> Tap `🛟 SAR Grid`. Observe dynamic 1km x 1km NATO-standard search pattern overlaid with terrain contours.

### Scenario B: Wildfire Thermal Plume & Evacuation Corridor
- **Location:** Lake Tahoe Basin / Caldor Fire Perimeter, CA
- **Coordinates:** `38.8026° N, -120.0433° W`
- **Action:** Toggle `🔥 Active Fires (FIRMS)`. Observe live MODIS/VIIRS thermal anomalies with satellite heat gradients.

### Scenario C: Tactical Off-Grid & Offline Simulation
- **Action:** Toggle your device to Airplane Mode. The application utilizes cached offline vector tiles and local client-side spatial indexing without presenting network error alerts.

---

## 4. Hardware & Sensor Permissions Justification
- **Location (When In Use / Always):** Orient tactical heading, calculate line-of-sight RF coverage horizons, and tripwire geofence hazards.
- **Camera:** AR terrain alignment and reconnaissance photo attachments for field SITREPs.
- **Microphone:** Tactical acoustic signature recognition and emergency radio voice notes.
- **Bluetooth:** Meshtastic LoRa radio hardware pairing for off-grid mesh communications.

---

## 5. Third-Party AI Data Consent & Content Moderation
- **Guideline 5.1.2(i):** The AI Assistant features an upfront consent modal before any data is sent to external inference models.
- **Guideline 1.2:** Every AI-generated output includes a flag/report icon (`AIContentReportModal`) allowing instant submission of harmful or inaccurate responses for human review.
- **Guideline 5.1.1(v):** Full in-app account deletion is accessible directly in Settings -> Danger Zone -> Delete Account (`AccountDeletionModal.tsx`).

---

## 6. Contact for App Review Team
- **Emergency Engineering Contact:** `review-team@sentaient.com`
- **Technical Hotline:** `+1 (415) 890-4820`
