import React from 'react';
import Link from 'next/link';

export default function PrivacyPolicy() {
  return (
    <div className="max-w-4xl mx-auto p-8 prose dark:prose-invert text-slate-200">
      <div className="mb-6">
        <Link href="/" className="text-sm font-mono text-cyan-400 hover:text-cyan-300 underline">
          &larr; Back to Sentaient
        </Link>
      </div>

      <h1 className="text-3xl font-bold text-cyan-400">Privacy Policy</h1>
      <p className="text-xs text-slate-400 font-mono">Last Updated: November 5, 2026</p>

      <h2>1. Introduction</h2>
      <p>
        At Sentaient (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;), we believe privacy is a fundamental human right. This Privacy Policy details how we handle and protect your personal information when you use the Sentaient mobile and web applications.
      </p>

      <h2>2. Data We Collect &amp; How It Is Used</h2>
      <ul>
        <li>
          <strong>Microphone Audio:</strong> Used solely in real-time to transcribe your voice conversations and execute hands-free voice commands with your 3D avatar companion. Audio streams are processed securely in real-time and are never sold or used for cross-app advertising.
        </li>
        <li>
          <strong>Camera &amp; Vision Data:</strong> Used strictly for augmented reality (AR) placement and optional real-time emotion/expression detection on your device. Camera frames are processed on-device and are not recorded or uploaded to remote databases.
        </li>
        <li>
          <strong>Conversation Text:</strong> Stored locally on your device or in your secure private database so you can view conversation history and action plans. You can delete individual chats or purge all history at any time.
        </li>
        <li>
          <strong>Biometric Data (Face ID / Fingerprint):</strong> If enabled, authentication occurs entirely within your device&apos;s native hardware Secure Enclave. Sentaient never accesses, collects, or transmits your biometric data.
        </li>
      </ul>

      <h2>3. Third-Party AI Subprocessors</h2>
      <p>
        To generate natural language responses and lifelike voice speech, text queries are processed through enterprise API endpoints (e.g., Google Cloud AI, LiveKit, ElevenLabs). These subprocessors are bound by strict enterprise data agreements prohibiting the use of customer data for training public foundation models.
      </p>

      <h2>4. Zero Cross-App Tracking &amp; No Data Selling</h2>
      <p>
        Sentaient does not sell your personal information, does not track you across third-party websites or apps, and does not serve targeted third-party advertising.
      </p>

      <h2>5. Right to Delete (Account &amp; Data Erasure)</h2>
      <p>
        You have complete control over your data. You may delete your account and all associated messages and data at any time directly in the app under <strong>Settings &gt; Delete Account</strong>. Upon confirmation, your user records and stored messages are permanently eradicated.
      </p>

      <h2>6. Security</h2>
      <p>
        We employ industry-standard TLS 1.3 encryption in transit and AES-256 encryption at rest to safeguard all account credentials and private conversation stores.
      </p>

      <h2>7. Contact</h2>
      <p>
        For data inquiries or privacy assistance, please contact our Data Protection team at: <a href="mailto:privacy@sentaient.com" className="text-cyan-400 underline">privacy@sentaient.com</a>.
      </p>
    </div>
  );
}
