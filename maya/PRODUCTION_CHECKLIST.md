# Security & Production Maintenance Checklist

This document details additional configurations that must be done outside of the codebase to ensure 100% production readiness.

## 1. Spend Caps for Paid APIs
You must configure hard spend limits in the consoles of your paid API providers to prevent billing attacks or runaway loops.
- **OpenAI:** Go to `platform.openai.com` -> `Settings` -> `Billing` -> `Usage limits`. Set a Hard Limit.
- **Google Cloud (Vertex/Gemini):** Go to `console.cloud.google.com` -> `Billing` -> `Budgets & alerts`. Create a budget and link it to a Cloud Function that disables billing if the budget is exceeded.

## 2. Subdomain App Emails
To ensure emails sent from your app (e.g., password resets, welcome emails) don't go to spam:
- Use a dedicated subdomain (e.g., `app.sentaient.com` or `mail.sentaient.com`).
- Configure **DKIM**, **SPF**, and **DMARC** records in your DNS provider for that subdomain.
- Verify the domain in your email provider (e.g., SendGrid, Mailgun, or Firebase Authentication email settings).

## 3. Automated Database Backups
- **Firebase/Firestore:** Go to the Google Cloud Console -> Firestore -> Backups. Enable Point-in-Time Recovery (PITR) for the database. Also, set up a daily scheduled export to a Google Cloud Storage bucket.

## 4. Mobile Certificate Pinning
To prevent Man-in-the-Middle (MITM) attacks on public Wi-Fi for your mobile app users:
- Add your server's SSL certificate hash to the native Android (`network_security_config.xml`) and iOS (`Info.plist`) configuration files.
- Alternatively, use the `@capacitor-community/http` plugin and configure it to strictly validate the server certificates against a known pinned list.

## 5. Bot & DDoS Protection (WAF)
- Go to your CDN/Proxy provider (e.g., Cloudflare) and enable "Under Attack Mode" or configure strict WAF rules to challenge suspicious IPs before they reach your backend API routes.
- If using Firebase Hosting natively, ensure Firebase App Check is strictly enforced to drop unauthorized traffic automatically.
