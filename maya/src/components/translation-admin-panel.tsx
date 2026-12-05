'use client';

import React, { useEffect, useState } from 'react';
import {
  clearTranslationMemory,
  getTenantGlossary,
  loadTranslationMemory,
  saveTranslationMemory,
  upsertTenantGlossary,
  type TranslationMemoryEntry,
} from '@/lib/translation-memory';
import {
  translateDirectMessage,
  type TranslationRegister,
} from '@/lib/translation-engine';

export default function TranslationAdminPanel() {
  const [tenantId, setTenantId] = useState('default');
  const [tmEntries, setTmEntries] = useState<TranslationMemoryEntry[]>([]);
  const [glossary, setGlossary] = useState<Record<string, string>>({});

  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('vi');
  const [tmSource, setTmSource] = useState('');
  const [tmTarget, setTmTarget] = useState('');

  const [csvGlossaryInput, setCsvGlossaryInput] = useState('');
  const [docInput, setDocInput] = useState('');
  const [docRegister, setDocRegister] = useState<TranslationRegister>('business');
  const [docOutput, setDocOutput] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = (tid = tenantId) => {
    setTmEntries(loadTranslationMemory(tid));
    setGlossary(getTenantGlossary(tid));
  };

  useEffect(() => {
    refresh(tenantId);
  }, [tenantId]);

  const handleAddTm = () => {
    if (!tmSource.trim() || !tmTarget.trim()) return;
    saveTranslationMemory({
      tenantId,
      sourceLang,
      targetLang,
      sourceText: tmSource,
      translatedText: tmTarget,
      approved: true,
    });
    setTmSource('');
    setTmTarget('');
    refresh();
  };

  const handleImportCsvGlossary = () => {
    const pairs: Record<string, string> = {};
    csvGlossaryInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => {
        const [k, v] = line.split(',').map((s) => s?.trim());
        if (k && v) pairs[k] = v;
      });
    if (Object.keys(pairs).length > 0) {
      upsertTenantGlossary(tenantId, pairs);
      setCsvGlossaryInput('');
      refresh();
    }
  };

  const handleTranslateDoc = async () => {
    if (!docInput.trim()) return;
    setBusy(true);
    const lines = docInput.split(/\n+/).filter((l) => l.trim());
    const translatedLines: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const res = await translateDirectMessage({
        messageId: `admin_doc_${Date.now()}_${i}`,
        senderId: 'admin',
        senderLang: sourceLang,
        recipientLang: targetLang,
        text: lines[i],
        register: docRegister,
        glossary,
      });
      translatedLines.push(res.translatedText);
    }
    setDocOutput(translatedLines.join('\n\n'));
    setBusy(false);
  };

  return (
    <div className="mt-10 space-y-6 rounded-2xl border border-slate-800 bg-slate-950/90 p-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">
            Enterprise Translation Memory, Glossaries &amp; Document Studio
          </h2>
          <p className="text-xs text-slate-400">
            Manage approved bilingual phrase pairs, CSV terminology locks, and side-by-side translation.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Tenant:</span>
          <input
            type="text"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value || 'default')}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-white"
          />
        </div>
      </div>

      {/* 1. Translation Memory Manager */}
      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-cyan-300">
            Approved Translation Memory ({tmEntries.length})
          </h3>
          <button
            onClick={() => {
              clearTranslationMemory(tenantId);
              refresh();
            }}
            className="text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
          >
            Clear TM
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
          <input
            value={tmSource}
            onChange={(e) => setTmSource(e.target.value)}
            placeholder={`Source (${sourceLang})`}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white sm:col-span-2"
          />
          <input
            value={tmTarget}
            onChange={(e) => setTmTarget(e.target.value)}
            placeholder={`Approved (${targetLang})`}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
          />
          <button
            onClick={handleAddTm}
            className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
          >
            Save TM Entry
          </button>
        </div>
        {tmEntries.slice(0, 5).map((e) => (
          <div key={e.id} className="flex items-center justify-between rounded bg-slate-950/80 px-3 py-1.5 text-xs">
            <span className="text-slate-300">{e.sourceText}</span>
            <span className="text-emerald-300 font-medium">→ {e.translatedText}</span>
          </div>
        ))}
      </div>

      {/* 2. CSV Glossary Importer */}
      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="text-sm font-semibold text-indigo-300">
          Tenant Terminology Glossary ({Object.keys(glossary).length} terms)
        </h3>
        <div className="flex gap-2">
          <textarea
            rows={2}
            value={csvGlossaryInput}
            onChange={(e) => setCsvGlossaryInput(e.target.value)}
            placeholder="Paste CSV lines: sourceTerm,approvedTranslation"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs text-white"
          />
          <button
            onClick={handleImportCsvGlossary}
            className="rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
          >
            Import CSV
          </button>
        </div>
      </div>

      {/* 3. Side-by-Side Document Translator */}
      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-emerald-300">
            Side-by-Side Document Translation
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <select
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
            >
              <option value="en">EN</option>
              <option value="vi">VI</option>
              <option value="zh">ZH</option>
              <option value="es">ES</option>
              <option value="it">IT</option>
              <option value="de">DE</option>
              <option value="ru">RU</option>
            </select>
            <span>→</span>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
            >
              <option value="vi">VI</option>
              <option value="en">EN</option>
              <option value="zh">ZH</option>
              <option value="es">ES</option>
              <option value="it">IT</option>
              <option value="de">DE</option>
              <option value="ru">RU</option>
            </select>
            <select
              value={docRegister}
              onChange={(e) => setDocRegister(e.target.value as TranslationRegister)}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
            >
              <option value="business">Business</option>
              <option value="formal">Formal</option>
              <option value="casual">Casual</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <textarea
            rows={4}
            value={docInput}
            onChange={(e) => setDocInput(e.target.value)}
            placeholder="Paste source document paragraphs..."
            className="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-white"
          />
          <textarea
            rows={4}
            readOnly
            value={docOutput}
            placeholder="Translated output appears here..."
            className="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-emerald-200"
          />
        </div>
        <button
          onClick={handleTranslateDoc}
          disabled={busy || !docInput.trim()}
          className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-40 cursor-pointer"
        >
          {busy ? 'Translating...' : 'Translate Document'}
        </button>
      </div>
    </div>
  );
}
