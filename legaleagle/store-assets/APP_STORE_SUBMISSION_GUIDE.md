# Legal Eagle — App Store Connect & Google Play Console Submission Package

Complete production submission guide and metadata package for deploying Legal Eagle to Apple App Store and Google Play Console.

---

## 1. App Store Connect Metadata

- **App Name**: Legal Eagle: AI Contract Audit
- **Subtitle**: Review, Redline & E-Sign Deals
- **Bundle ID**: `com.sentaient.legaleagle`
- **SKU**: `LEGAL_EAGLE_PRO_2026`
- **Primary Category**: Business
- **Secondary Category**: Productivity
- **Age Rating**: 4+ (No unrestricted web access, no objectionable content)

### Promotional Text (170 characters max)
> Turn 60-page contracts into instant redlines. Detect stealth clauses, audit liability traps under US & international law, and sign tamper-evident agreements in seconds.

### Keywords (100 characters max, comma-separated)
> contract review,legal ai,redline,nda,e-signature,contract audit,legal counsel,docusign,docx,law

### Full App Description
```text
Legal Eagle is the world's most comprehensive AI legal co-counsel, engineered for business owners, executives, freelancers, and legal professionals.

Whether you're signing a 5-page freelancer agreement or negotiating a 120-page Master Services Agreement, Legal Eagle audits your contract clause-by-clause, exposing one-sided traps, hidden auto-renewals, unilateral liability transfers, and statutory violations before you sign.

KEY FEATURES:

🦅 INSTANT CONTRACT AUDIT & ROAST MODE
Drop any PDF, Word (.docx), or text document. Legal Eagle parses agreements up to 100+ pages, analyzes exposure, and delivers an objective 0-100 Enforceability Safety Score. Toggle "Roast Mode" for brutally honest feedback on predatory terms.

📸 MOBILE CAMERA OCR ("SNAP & AUDIT")
At a client dinner, real estate closing, or job site with a paper contract? Snap photos of physical pages. Advanced adaptive contrast enhancement and multimodal AI transcribe physical agreements into clean digital redlines in seconds.

⚖️ MULTI-JURISDICTION CITATIONS
Switch between governing jurisdictions seamlessly:
- United States (UCC Articles 1-9, Restatement 2nd, Delaware DGCL, California CCPA)
- United Kingdom (English Common Law, UCTA 1977, Consumer Rights Act 2015)
- European Union (GDPR Article 28 DPA requirements, Directive 93/13/EEC, eIDAS)
- Canada (PIPEDA, Competition Act, Duty of Good Faith Performance)
- Australia (Australian Consumer Law ACL, Unfair Contract Terms 2022 amendments)

🤝 COLLABORATIVE COUNTERPARTY REVIEW & AI COMPROMISE GENERATOR
Share tamper-proof redline links with counterparties. Disputed clause? Slide between Aggressive, Market Standard, or Dealmaker stances to synthesize mutually acceptable compromise language that closes deals without stalling.

🔒 CLIENT-SIDE ZERO-LEAKAGE PII REDACTION
Enterprise-grade confidentiality: Credit cards (Luhn-verified), bank account routing numbers, SSNs, Tax IDs, passports, and IP addresses are automatically masked on-device before any AI call. Zero retention.

✍️ CRYPTOGRAPHIC E-SIGNATURES
Execute finalized agreements directly with legally binding electronic signatures compliant with the US ESIGN Act (15 U.S.C. § 7001) and UETA. Generates a SHA-256 digital certificate of completion stamped into the finalized PDF.

EXPORT EVERYWHERE:
Download clean redlines as formatted Microsoft Word (.docx), PDF with execution seal, or export directly to Google Docs.

DISCLAIMER:
Legal Eagle provides automated contract analysis and educational insights powered by artificial intelligence. Legal Eagle is not a law firm and does not provide formal legal representation.
```

---

## 2. In-App Purchase & Subscription Setup (RevenueCat Linkage)

| Product ID | Type | Display Name | Price (USD) | Description |
|---|---|---|---|---|
| `legal_eagle_monthly_pro` | Auto-Renewable Subscription | Legal Eagle Pro (Monthly) | $29.99 / mo | Unlimited contract audits, camera OCR, and Word export |
| `legal_eagle_annual_pro` | Auto-Renewable Subscription | Legal Eagle Pro (Annual) | $199.99 / yr | Best value (Save 45%). Priority AI co-counsel & export |
| `legal_eagle_enterprise_lifetime` | Non-Consuming IAP | Enterprise Lifetime Pass | $499.00 once | Lifetime unlimited audits, multi-user redlines, and API |

---

## 3. URLs & Disclosures

- **Privacy Policy URL**: `https://legaleagle.sentaient.com/privacy`
- **Terms of Service (EULA) URL**: `https://legaleagle.sentaient.com/tos` (Apple Standard EULA: https://www.apple.com/legal/internet-services/itunes/dev/stdeula/)
- **Support & Feedback URL**: `https://legaleagle.sentaient.com/support`
- **Marketing URL**: `https://legaleagle.sentaient.com`

---

## 4. App Store Reviewer Information

- **Demo Account Username**: `appstore-review@sentaient.com`
- **Demo Account Password**: `LegalEagleReview2026!`
- **Reviewer Notes**:
  ```text
  Welcome App Store Review Team!
  
  To test Legal Eagle:
  1. The app includes pre-loaded sample agreements (e.g. Master Services Agreement and NDA). Tap any sample on the home screen to test contract auditing without uploading external files.
  2. To test Camera OCR: Tap the "Snap" button in the Editor Toolbar to test paper document capture.
  3. To test E-Signatures: Tap the "SIGN" button in the Toolbar or Analysis action bar. You can draw or type a signature, view the SHA-256 cryptographic audit digest, and generate a certificate of completion.
  4. Incognito Zero-Retention Mode: Users can toggle local AI or Incognito mode in Settings. Client-side PII masking sanitizes all personal data before network transmission.
  
  If you have any questions or require additional test configurations, please reach out directly to team@sentaient.com.
  ```
