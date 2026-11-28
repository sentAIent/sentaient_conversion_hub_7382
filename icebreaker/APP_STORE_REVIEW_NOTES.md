# Icebreaker — Master App Store & Google Play Review Submission Notes

Use this document to copy and paste directly into **App Store Connect** (App Review Information -> Notes) and the **Google Play Console** (App content -> App access / Data safety notes).

---

## 1. App Store Connect: App Review Information

### Sign-In Information
* **Sign-in required:** Yes
* **User Name / Email:** `appreview@sentaient.com`
* **Password:** `AppleReview2026!`
* *(Note: There is also a one-tap "App Reviewer / Demo Access Auto-Fill" button on the sign-in screen for your convenience).*

---

### Review Notes (Copy & Paste into App Store Connect "Notes" field)

```text
Hello Apple Review Team,

Thank you for reviewing Icebreaker! Below are helpful details to facilitate your testing:

1. DEMO CREDENTIALS:
- Email: appreview@sentaient.com
- Password: AppleReview2026!
- Alternatively, tap the "App Reviewer / Demo Access Auto-Fill" button directly beneath the sign-in options on the login screen.

2. LOCATION SERVICES & DISCOVERY (Guideline 5.1.5):
Icebreaker is a real-time, hyperlocal social discovery platform that connects people at live events and partner venues. 
- Location is strictly used in the foreground and geofenced background to show active Geo-Swarms, nearby community members, and live video bounties.
- For testing anywhere in the world (including Cupertino), the Map screen dynamically seeds nearby showcase swarms and bounties relative to the test device's GPS coordinates. You can tap the pulsing bee icons (Geo-Swarms) to view details, test the countdown timer, and check in. You can also tap the money bag icons to inspect and test bounties.

3. PHYSICAL GOODS & SERVICES STOREFRONT (Guideline 3.1.3(e)):
Icebreaker allows users to purchase physical merchandise, event entry tickets, and food/beverage vouchers directly from registered physical partner venues. 
- All checkout transactions within the Storefront are processed via Stripe for physical goods and on-premise services consumed outside the app, in full compliance with App Review Guideline 3.1.3(e).

4. USER-GENERATED CONTENT (UGC) & SAFETY (Guideline 1.2):
- Content Reporting: Every post in the social feed includes an immediate "Report Post" option with a 24-hour moderation SLA.
- User Blocking: Users can block any account directly from that user's profile, immediately filtering out their messages and content.
- EULA & Terms: Terms of Service prohibiting objectionable content are enforced at registration.

5. ACCOUNT DELETION (Guideline 5.1.1(v)):
- Users can immediately and permanently delete their account and associated data inside the app by navigating to Profile -> Settings -> Delete Account.

6. CONTACT & SUPPORT:
- Support URL: https://sentaient.com/support
- Marketing / Privacy: https://sentaient.com/privacy
- Terms of Service: https://sentaient.com/terms
- Contact Phone: [Your Phone Number]
- Contact Email: support@sentaient.com
```

---

## 2. Google Play Console: Declarations & Data Safety

### App Access
* **Option:** "All or some functionality in my app is restricted"
* **Instructions:**
  * Add credential:
    * **Username:** `appreview@sentaient.com`
    * **Password:** `AppleReview2026!`
    * **Instructions:** *"Sign in using these credentials or tap the 'App Reviewer / Demo Access Auto-Fill' link on the sign-in screen to access the full map, swarms, feed, and bounties."*

### Location Permission Disclosure (Prominent In-App Disclosure)
* Icebreaker displays a dedicated location permission prompt before the OS system dialogue, detailing why location is required to calculate distance to nearby Geo-Swarms and verify check-in proximity.

### Data Safety Form Answers
1. **Location:**
   * Approximate Location: Yes (Collected, Shared with nearby users within chosen privacy tier: exact, neighborhood, city).
   * Precise Location: Yes (Collected for swarm check-in verification).
2. **Personal Info:**
   * Name, Email address, User IDs: Yes (Collected for account authentication).
3. **Photos and Videos:**
   * Photos/Videos: Yes (Uploaded by users when claiming video bounties or posting to the community feed).
4. **Financial Info:**
   * Payment info: Processed securely through PCI-DSS compliant Stripe SDK; raw card numbers are never stored on Icebreaker servers.
5. **Data Deletion:**
   * In-app deletion mechanism: Yes (Settings -> Delete Account).
   * Web deletion request URL: `https://sentaient.com/delete-account.html` (and `https://sentaient.com/privacy.html`).

---

## 3. Privacy Manifest, AI Disclosure & WCAG 2.1/2.2 AA Compliance

* **PrivacyInfo.xcprivacy:** Declared Required Reason APIs (`UserDefaults`, `FileTimestamp`, `SystemBootTime`, `DiskSpace`) in `mobile/ios/Icebreaker/PrivacyInfo.xcprivacy`.
* **Export Compliance:** `ITSAppUsesNonExemptEncryption = false` set in `Info.plist` and `app.json`.
* **Third-Party AI Consent (Guideline 5.1.2(i)) & Moderation (Guideline 1.2):** Explicit prior consent modal (`AIConsentModal.tsx`) required before AI Concierge / Door Fit Check requests, plus one-tap **Report AI Output** wired to `reportContent`.
* **WCAG 2.1/2.2 AA Accessibility:** Semantic landmarks, keyboard focus indicators, `aria-live` status regions, and `accessibilityRole` / `accessibilityLabel` attributes verified across web and mobile surfaces.
