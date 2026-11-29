import React, { useState, useEffect } from 'react';
import { GO_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

export default function ResearchNotebookVault() {
  const { addToast } = useToast();
  const [snapshots, setSnapshots] = useState([]);
  const [title, setTitle] = useState('');
  const [symbol, setSymbol] = useState('NVDA');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadSnapshots = async () => {
    try {
      const res = await fetch(`${GO_API_BASE}/api/research/snapshots`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setSnapshots(json?.snapshots || []);
    } catch (err) {
      addToast(`Failed to load research snapshots: ${err.message}`, 'error');
    }
  };

  useEffect(() => {
    loadSnapshots();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      addToast('Enter a snapshot title.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${GO_API_BASE}/api/research/snapshots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          author: 'Quant PM',
          symbol,
          engine_id: 'research_vault',
          parameters: { captured_at: new Date().toISOString() },
          notes_markdown: notes,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created = await res.json();
      setTitle('');
      setNotes('');
      await loadSnapshots();
      addToast(`Created SHA-256 snapshot ${created.snapshot_id}`, 'success');
    } catch (err) {
      addToast(`Failed to seal snapshot: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const copyPermalink = (snapId) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(`${window.location.origin}/?snapshot=${snapId}`);
      addToast(`Copied permalink for ${snapId}`, 'success');
    }
  };

  return (
    <div style={{ padding: '20px', color: '#e2e8f0', maxWidth: '1240px', margin: '0 auto' }}>
      <div style={{ marginBottom: '18px' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#a855f7' }}>📓 Reproducible Research Notebooks &amp; SHA-256 Snapshot Vault</h2>
        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
          Freeze quant parameters, thesis notes &amp; trade rationale into immutable SHA-256 sealed briefs with shareable IDs
        </p>
      </div>

      {/* Create Form */}
      <form onSubmit={handleCreate} style={{ background: '#0f172a', border: '1px solid rgba(168,85,247,0.35)', borderRadius: '10px', padding: '16px', marginBottom: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Brief Title (e.g. Q4 Vol Dispersion Thesis)"
            style={{ flex: '1 1 260px', padding: '8px 10px', borderRadius: '6px', border: '1px solid #334155', background: '#020617', color: '#f8fafc' }}
          />
          <input
            type="text"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            placeholder="Symbol"
            style={{ width: '110px', padding: '8px 10px', borderRadius: '6px', border: '1px solid #334155', background: '#020617', color: '#f8fafc' }}
          />
          <button
            type="submit"
            disabled={saving}
            style={{ padding: '8px 18px', borderRadius: '6px', border: 'none', background: '#9333ea', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
          >
            {saving ? 'Sealing...' : '📌 Seal Snapshot'}
          </button>
        </div>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Markdown thesis notes, hedging parameters, and entry criteria..."
          style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #334155', background: '#020617', color: '#f8fafc', fontSize: '0.84rem' }}
        />
      </form>

      {/* Snapshot List */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
        {snapshots.map((snap) => (
          <div key={snap.snapshot_id} style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.22)', borderRadius: '10px', padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <strong style={{ color: '#f8fafc', fontSize: '0.98rem' }}>{snap.title}</strong>
              <span style={{ padding: '2px 7px', borderRadius: '4px', background: 'rgba(168,85,247,0.16)', color: '#e9d5ff', fontSize: '0.72rem', fontWeight: 700 }}>
                {snap.symbol}
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginBottom: '8px' }}>
              ID: <code>{snap.snapshot_id}</code> • By {snap.author}
            </div>
            <div style={{ fontSize: '0.83rem', color: '#cbd5e1', marginBottom: '10px', lineHeight: 1.45 }}>
              {snap.notes_markdown}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', wordBreak: 'break-all', marginBottom: '10px' }}>
              SHA-256: <code>{snap.sha256_hash}</code>
            </div>
            <button
              onClick={() => copyPermalink(snap.snapshot_id)}
              style={{ padding: '6px 12px', borderRadius: '5px', border: '1px solid rgba(56,189,248,0.35)', background: 'rgba(56,189,248,0.12)', color: '#38bdf8', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
            >
              🔗 Copy Shareable Link
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
