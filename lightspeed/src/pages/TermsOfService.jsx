import React from 'react';
import { FileText, ArrowLeft, AlertTriangle } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div className="page-content fade-in" style={{ padding: '2.5rem', maxWidth: '900px', margin: '0 auto', color: '#f1f5f9' }}>
      <a href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8', textDecoration: 'none', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
        <ArrowLeft size={16} /> Back to Dashboard
      </a>

      <div style={{
        background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.15) 0%, rgba(30, 41, 59, 0.6) 100%)',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        borderRadius: '8px',
        padding: '1.2rem 1.5rem',
        marginBottom: '2rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1rem'
      }}>
        <AlertTriangle color="#ef4444" size={28} style={{ flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.95rem' }}>
            Core Value Metric: 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
          </div>
          <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
            LightSpeed Sentinel provides autonomous continuous validation to eliminate ClickOps identity sprawl.
          </div>
        </div>
      </div>

      <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <FileText color="#10b981" size={32} /> Terms of Service & End User License Agreement (EULA)
      </h1>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>
        Last Updated: November 26, 2026 • Version 2.0
      </p>

      <section style={{ marginBottom: '2rem', lineHeight: '1.7', color: '#cbd5e1' }}>
        <h2 style={{ color: '#fff', fontSize: '1.3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          1. Agreement to Terms & Enterprise Licensing
        </h2>
        <p>
          By accessing or using the LightSpeed Sentinel web application, mobile applications (iOS/macOS via Apple App Store, Android via Google Play Console), or Chrome Enterprise extensions, you agree to be bound by these Terms of Service and End User License Agreement (EULA). If you are entering into this agreement on behalf of a company or other legal entity, you represent that you have the authority to bind such entity.
        </p>
      </section>

      <section style={{ marginBottom: '2rem', lineHeight: '1.7', color: '#cbd5e1' }}>
        <h2 style={{ color: '#fff', fontSize: '1.3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          2. Subscriptions, In-App Purchases & Billing
        </h2>
        <p>
          LightSpeed offers auto-renewing subscription tiers (Pro SecOps and Sovereign Enterprise) billed monthly or annually.
        </p>
        <ul>
          <li><strong>Apple App Store Purchases</strong>: Subscriptions purchased via iOS are billed through Apple StoreKit 2 and managed under Apple Media Services Terms and Conditions.</li>
          <li><strong>Google Play Purchases</strong>: Subscriptions purchased via Android are billed through Google Play Billing and managed in accordance with Google Play Terms of Service.</li>
          <li><strong>Cancellation</strong>: Subscriptions auto-renew unless canceled at least 24 hours prior to the end of the current billing cycle. You can cancel anytime via your device app store subscription settings.</li>
        </ul>
      </section>

      <section style={{ marginBottom: '2rem', lineHeight: '1.7', color: '#cbd5e1' }}>
        <h2 style={{ color: '#fff', fontSize: '1.3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          3. Autonomous GitOps Actions & System Modification
        </h2>
        <p>
          LightSpeed provides autonomous closed-loop infrastructure-as-code remediation (Terraform and Kubernetes pull requests) and eBPF kernel network micro-segmentation. You acknowledge that autonomous containment actions (e.g. severing network ingress or freezing suspicious container threads) are executed based on real-time security rules and your configured sensitivity thresholds.
        </p>
      </section>

      <section style={{ marginBottom: '2rem', lineHeight: '1.7', color: '#cbd5e1' }}>
        <h2 style={{ color: '#fff', fontSize: '1.3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          4. Contact Information
        </h2>
        <p>
          For legal inquiries, enterprise MSA negotiations, or SLA questions, contact:
        </p>
        <p style={{ fontFamily: 'monospace', color: '#93c5fd' }}>
          legal@sentaient.com • compliance@sentaient.com
        </p>
      </section>
    </div>
  );
}
