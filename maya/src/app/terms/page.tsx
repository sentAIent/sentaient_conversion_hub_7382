import React from 'react';
import Link from 'next/link';

export default function TermsOfService() {
  return (
    <div className="max-w-4xl mx-auto p-8 prose dark:prose-invert text-slate-200">
      <div className="mb-6">
        <Link href="/" className="text-sm font-mono text-cyan-400 hover:text-cyan-300 underline">
          &larr; Back to Sentaient
        </Link>
      </div>

      <h1 className="text-3xl font-bold text-cyan-400">Terms of Service &amp; End User License Agreement (EULA)</h1>
      <p className="text-xs text-slate-400 font-mono">Last Updated: November 5, 2026</p>

      <h2>1. Acceptance of Terms</h2>
      <p>
        By downloading, installing, accessing, or using the Sentaient application (&quot;the App&quot;, &quot;Service&quot;, or &quot;Maya Studio&quot;), you agree to be bound by this End User License Agreement (&quot;EULA&quot;) and Terms of Service. If you do not agree, do not use the App.
      </p>

      <h2>2. Objectionable Content &amp; Abusive Behavior (Zero Tolerance Policy)</h2>
      <p>
        In accordance with Apple App Store and Google Play Developer guidelines, Sentaient enforces a <strong>strict zero-tolerance policy</strong> against objectionable, abusive, harassing, hateful, or unlawful content:
      </p>
      <ul>
        <li>
          <strong>Prohibited Conduct:</strong> You may not transmit, generate, or prompt content that is defamatory, obscene, pornographic, promoting violence, hate speech, illegal activities, or copyright infringement.
        </li>
        <li>
          <strong>User Reporting &amp; Moderation:</strong> Users have access to an in-app &quot;Report&quot; mechanism on all AI responses. Flagged content is reviewed by our safety moderation team within 24 hours.
        </li>
        <li>
          <strong>Termination:</strong> Any user found violating these guidelines or attempting to jailbreak safety guardrails will have their account terminated immediately without refund.
        </li>
      </ul>

      <h2>3. AI Companion &amp; Advisory Disclaimer</h2>
      <p>
        Sentaient provides AI-driven 3D avatars, voice communication, and conversational responses powered by large language models. The advice, scripts, and communication suggestions provided by Sentaient are for informational, creative, and coaching purposes only. Sentaient does not provide formal legal, medical, or certified financial advice. You retain sole discretion and responsibility for any actions you take based on the App&apos;s output.
      </p>

      <h2>4. Auto-Renewable Subscriptions &amp; Billing (App Store &amp; Google Play)</h2>
      <p>
        If you purchase an auto-renewable subscription (such as Growth Pro or Enterprise):
      </p>
      <ul>
        <li>
          <strong>Payment:</strong> Payment is charged to your Apple App Store or Google Play account upon confirmation of purchase.
        </li>
        <li>
          <strong>Auto-Renewal:</strong> Subscriptions renew automatically unless canceled at least 24 hours before the end of the current billing period.
        </li>
        <li>
          <strong>Account Charging:</strong> Your account will be charged for renewal within 24 hours prior to the end of the current period.
        </li>
        <li>
          <strong>Managing Subscriptions:</strong> You can manage or cancel your subscription anytime via your Apple ID Settings or Google Play Subscriptions center.
        </li>
        <li>
          <strong>Restoration:</strong> You can restore previously purchased subscriptions on new devices using the &quot;Restore Purchases&quot; button located on the Pricing page.
        </li>
      </ul>

      <h2>5. Intellectual Property &amp; User Data</h2>
      <p>
        All 3D assets, software, algorithms, branding, and interfaces are the proprietary property of Sentaient. You retain ownership of your personal notes, inputs, and conversation text, which are processed according to our <Link href="/privacy" className="text-cyan-400 underline">Privacy Policy</Link>.
      </p>

      <h2>6. Account Deletion &amp; Data Rights</h2>
      <p>
        You have the right to delete your account and all associated personal data at any time directly within the App via Settings &gt; Delete Account.
      </p>

      <h2>7. Limitation of Liability</h2>
      <p>
        Sentaient and its affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the Service.
      </p>

      <h2>8. Contact &amp; Safety Team</h2>
      <p>
        For inquiries, safety concerns, or terms inquiries, please contact our team at: <a href="mailto:support@sentaient.com" className="text-cyan-400 underline">support@sentaient.com</a>.
      </p>
    </div>
  );
}
