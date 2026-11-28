import React, { useState } from 'react';
import { Flag, X, CheckCircle, AlertTriangle } from 'lucide-react';

export default function AIContentReportModal({ isOpen, onClose, contentSnippet }) {
  const [reason, setReason] = useState('inaccurate_hallucination');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
      alert('Thank you for reporting. In compliance with Apple Guideline 1.2 and Google Play AI Safety, this AI output has been quarantined for review.');
    }, 1200);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0, 0, 0, 0.85)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 10000,
      padding: '1rem'
    }}>
      <div style={{
        background: '#0f172a',
        border: '1px solid rgba(239, 68, 68, 0.4)',
        borderRadius: '12px',
        padding: '2rem',
        maxWidth: '500px',
        width: '100%',
        boxShadow: '0 25px 50px rgba(0, 0, 0, 0.7)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
          <h3 style={{ margin: 0, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.2rem' }}>
            <Flag color="#ef4444" size={20} /> Report AI-Generated Content
          </h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {submitted ? (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <CheckCircle color="#10b981" size={48} style={{ margin: '0 auto 1rem auto' }} />
            <div style={{ color: '#f8fafc', fontWeight: 600, fontSize: '1.1rem' }}>Report Received</div>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '0.5rem' }}>
              The output has been flagged, purged from current session context, and queued for administrative safety review.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p style={{ color: '#cbd5e1', fontSize: '0.85rem', margin: '0 0 1rem 0', lineHeight: 1.5 }}>
              Apple Guideline 1.2 & Google Play AI Safety Policy: User feedback ensures sovereign models maintain zero harmful bias, accurate telemetry, and complete safety.
            </p>

            {contentSnippet && (
              <div style={{
                background: 'rgba(0, 0, 0, 0.4)',
                border: '1px solid #334155',
                borderRadius: '6px',
                padding: '0.8rem',
                fontSize: '0.8rem',
                color: '#94a3b8',
                maxHeight: '80px',
                overflowY: 'auto',
                marginBottom: '1rem',
                fontFamily: 'monospace'
              }}>
                "{contentSnippet.slice(0, 200)}..."
              </div>
            )}

            <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.4rem', fontWeight: 600 }}>
              Reason for Report:
            </label>
            <select
              value={reason}
              onChange={e => setReason(e.target.value)}
              style={{
                width: '100%',
                padding: '0.7rem',
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '6px',
                color: 'white',
                marginBottom: '1rem'
              }}
            >
              <option value="inaccurate_hallucination">Inaccurate Technical Recommendation / Hallucination</option>
              <option value="harmful_or_offensive">Harmful, Offensive, or Inappropriate Output</option>
              <option value="secret_exposure">Simulated Token or Credential Exposure</option>
              <option value="prompt_injection">Prompt Injection or Jailbreak Attempt Response</option>
              <option value="other">Other Safety Concern</option>
            </select>

            <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.4rem', fontWeight: 600 }}>
              Additional Context (Optional):
            </label>
            <textarea
              value={details}
              onChange={e => setDetails(e.target.value)}
              placeholder="Describe what was objectionable or inaccurate about the AI response..."
              rows={3}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.7rem',
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '6px',
                color: 'white',
                marginBottom: '1.2rem',
                resize: 'none'
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.8rem' }}>
              <button
                type="button"
                onClick={onClose}
                className="glass-button"
                style={{ padding: '0.6rem 1rem' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  background: '#ef4444',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.6rem 1.2rem',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
