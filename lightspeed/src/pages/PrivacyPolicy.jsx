import React from 'react';
import { ShieldCheck, Lock, AlertTriangle, ArrowLeft } from 'lucide-react';

export default function PrivacyPolicy() {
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
            LightSpeed Sentinel is engineered around zero-trust least privilege and sovereign client privacy.
          </div>
        </div>
      </div>

      <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <ShieldCheck color="#3b82f6" size={32} /> Privacy Policy
      </h1>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>
        Last Updated: November 26, 2026 • Effective Date: November 26, 2026
      </p>

      <section style={{ marginBottom: '2rem', lineHeight: '1.7', color: '#cbd5e1' }}>
        <h2 style={{ color: '#fff', fontSize: '1.3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          1. Zero Third-Party AI Data Sharing (Strict Zero-OpenAI Policy)
        </h2>
        <p>
          LightSpeed Sentinel operates under a strict sovereign architecture. We <strong>do NOT share, route, train, or transmit</strong> your proprietary source code, infrastructure configurations, telemetry streams, or identity credentials with OpenAI, public AI models, or third-party data brokers.
        </p>
        <p>
          All AI-assisted evaluations (e.g. CISO briefings, blast radius evaluations, and GitOps least-privilege pull requests) execute using:
        </p>
        <ul>
          <li><strong>Client-Side WebGPU</strong>: On-device execution (Llama-3-8B) inside your browser memory with zero network egress.</li>
          <li><strong>Private Air-Gapped Clusters</strong>: Sovereign Ray/vLLM instances (DeepSeek-R1 / Mistral-Small) deployed within your enterprise VPC.</li>
          <li><strong>Google Cloud Sovereign VPC Endpoints</strong>: Private dedicated Gemini endpoints without public model training.</li>
        </ul>
      </section>

      <section style={{ marginBottom: '2rem', lineHeight: '1.7', color: '#cbd5e1' }}>
        <h2 style={{ color: '#fff', fontSize: '1.3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          2. Data We Collect & How It Is Used
        </h2>
        <p>
          We collect only the minimum data required to deliver real-time security observability and compliance assurance:
        </p>
        <ul>
          <li><strong>Authentication Credentials</strong>: Email address and bcrypt/Argon2 hashed credentials managed via sovereign Supabase auth.</li>
          <li><strong>Runtime Security Telemetry</strong>: eBPF system call events, OpenTelemetry spans, and process drift signals.</li>
          <li><strong>Cryptographic Evidence</strong>: SHA-256 Merkle proofs generated to satisfy SOC2, ISO 27001, and HIPAA compliance requirements.</li>
        </ul>
      </section>

      <section style={{ marginBottom: '2rem', lineHeight: '1.7', color: '#cbd5e1' }}>
        <h2 style={{ color: '#fff', fontSize: '1.3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          3. GDPR, CCPA & Global Privacy Rights
        </h2>
        <p>
          Regardless of your jurisdiction, you retain full ownership and control of your security telemetry:
        </p>
        <ul>
          <li><strong>Right of Access & Portability (GDPR Art. 15 & 20)</strong>: Download your full tenant dossier at any time via <code>Settings ➔ Export Complete User Data Dossier (.JSON)</code>.</li>
          <li><strong>Right to Erasure (GDPR Art. 17 / Apple Guideline 5.1.1)</strong>: Permanently delete your account and cascade-purge all data directly in the app or via our public portal at <a href="/account-deletion" style={{ color: '#3b82f6' }}>/account-deletion</a>.</li>
        </ul>
      </section>

      <section style={{ marginBottom: '2rem', lineHeight: '1.7', color: '#cbd5e1' }}>
        <h2 style={{ color: '#fff', fontSize: '1.3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          4. Contact Our Data Protection Officer (DPO)
        </h2>
        <p>
          If you have questions regarding this Privacy Policy or wish to submit an enterprise data processing agreement (DPA), please contact our Data Protection Officer at:
        </p>
        <p style={{ fontFamily: 'monospace', color: '#93c5fd' }}>
          privacy@sentaient.com • dpo@sentaient.com
        </p>
      </section>
    </div>
  );
}
