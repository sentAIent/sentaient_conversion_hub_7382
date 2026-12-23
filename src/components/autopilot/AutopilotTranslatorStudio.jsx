import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileAudio,
  FileText,
  Film,
  Globe,
  Languages,
  Loader2,
  Terminal,
  Upload,
  Volume2,
} from 'lucide-react';
import { getAuthHeaders } from '../../utils/authToken';

const LANGUAGES = [
  { code: 'en', label: 'English', region: 'global', rtl: false },
  { code: 'es', label: 'Español', region: 'latam', rtl: false },
  { code: 'pt', label: 'Português', region: 'latam', rtl: false },
  { code: 'fr', label: 'Français', region: 'europe', rtl: false },
  { code: 'de', label: 'Deutsch', region: 'europe', rtl: false },
  { code: 'it', label: 'Italiano', region: 'europe', rtl: false },
  { code: 'nl', label: 'Nederlands', region: 'europe', rtl: false },
  { code: 'ru', label: 'Русский', region: 'europe', rtl: false },
  { code: 'ar', label: 'العربية', region: 'mena', rtl: true },
  { code: 'hi', label: 'हिन्दी', region: 'apac', rtl: false },
  { code: 'zh', label: '中文 (简体)', region: 'apac', rtl: false },
  { code: 'zh-tw', label: '繁體中文', region: 'apac', rtl: false },
  { code: 'ja', label: '日本語', region: 'apac', rtl: false },
  { code: 'ko', label: '한국어', region: 'apac', rtl: false },
  { code: 'tr', label: 'Türkçe', region: 'mena', rtl: false },
  { code: 'pl', label: 'Polski', region: 'europe', rtl: false },
  { code: 'vi', label: 'Tiếng Việt', region: 'apac', rtl: false },
  { code: 'id', label: 'Bahasa Indonesia', region: 'apac', rtl: false },
  { code: 'th', label: 'ภาษาไทย', region: 'apac', rtl: false },
  { code: 'sv', label: 'Svenska', region: 'europe', rtl: false },
  { code: 'uk', label: 'Українська', region: 'europe', rtl: false },
  { code: 'he', label: 'עברית', region: 'mena', rtl: true },
  { code: 'tl', label: 'Tagalog / Filipino', region: 'apac', rtl: false },
  { code: 'sw', label: 'Kiswahili', region: 'mena', rtl: false },
];

const REGION_PRESETS = [
  { id: 'top5', label: 'Top 5 Global', codes: ['es', 'fr', 'pt', 'ja', 'ar'] },
  { id: 'europe', label: 'Europe', codes: ['es', 'fr', 'de', 'it', 'nl', 'pt'] },
  { id: 'apac', label: 'Asia-Pacific', codes: ['ja', 'ko', 'zh', 'hi', 'vi', 'id'] },
  { id: 'mena', label: 'LATAM & MENA', codes: ['es', 'pt', 'ar', 'tr', 'he', 'sw'] },
];

const FORMAT_OPTIONS = [
  { id: 'text', label: 'Translated Text' },
  { id: 'social_kit', label: 'Social Media Kit' },
  { id: 'srt', label: 'SRT Subtitles' },
  { id: 'vtt', label: 'WebVTT Subtitles' },
  { id: 'voice_audio', label: 'AI Human Voice (WAV)' },
  { id: 'markdown', label: 'Markdown Export' },
];

const VOICE_OPTIONS = [
  { id: 'Laomedeia', label: 'Claire (Warm Female)' },
  { id: 'Despina', label: 'Maya (Approachable Female)' },
  { id: 'Kore', label: 'Victoria (Executive Female)' },
  { id: 'Algenib', label: 'Richard (CEO Male)' },
  { id: 'Charon', label: 'Julian (Authoritative Male)' },
  { id: 'Orus', label: 'Alexander (Broadcast Male)' },
];

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AutopilotTranslatorStudio() {
  const [inputType, setInputType] = useState('text');
  const [sourceText, setSourceText] = useState(
    'Seven specialized AI web apps are live right now in your browser at sentaient.com.'
  );
  const [mediaFile, setMediaFile] = useState(null);
  const [sourceLang, setSourceLang] = useState('auto');
  const [targetLangs, setTargetLangs] = useState(['es', 'fr', 'ja']);
  const [outputFormats, setOutputFormats] = useState(['text', 'social_kit', 'srt', 'vtt', 'voice_audio']);
  const [tone, setTone] = useState('professional');
  const [voiceName, setVoiceName] = useState('Laomedeia');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [response, setResponse] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  const toggleLang = (code) => {
    setTargetLangs((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code].slice(0, 6)
    );
  };

  const toggleFormat = (id) => {
    setOutputFormats((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  };

  const cliCommand = useMemo(() => {
    const langArg = (targetLangs.length ? targetLangs : ['es']).join(',');
    const cliFormats = outputFormats
      .map((f) => (f === 'voice_audio' ? 'voice_mp3' : f))
      .concat(inputType === 'video' ? ['dubbed_video'] : [])
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .join(',');
    if (inputType === 'video') {
      return `npm --prefix autopilot/publisher run translate -- --video ${mediaFile?.name || 'input.mp4'} --from ${sourceLang} --to ${langArg} --formats ${cliFormats}`;
    }
    if (inputType === 'audio') {
      return `npm --prefix autopilot/publisher run translate -- --audio ${mediaFile?.name || 'input.mp3'} --from ${sourceLang} --to ${langArg} --formats ${cliFormats}`;
    }
    return `npm --prefix autopilot/publisher run translate -- --text "${sourceText.slice(0, 60).replace(/"/g, '\\"')}" --to ${langArg} --formats ${cliFormats}`;
  }, [inputType, mediaFile, sourceLang, targetLangs, outputFormats, sourceText]);

  const copyText = (key, text) => {
    navigator.clipboard?.writeText(text || '');
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleRun = async () => {
    setError('');
    setResponse(null);
    if (!targetLangs.length) {
      setError('Select at least one target language.');
      return;
    }
    if (inputType === 'text' && !sourceText.trim()) {
      setError('Enter source text to translate.');
      return;
    }
    if ((inputType === 'audio' || inputType === 'video') && !mediaFile) {
      setError(`Upload an ${inputType} file first.`);
      return;
    }

    setLoading(true);
    try {
      let mediaBase64 = null;
      let mimeType = null;
      if (mediaFile && (inputType === 'audio' || inputType === 'video')) {
        if (mediaFile.size > 4.5 * 1024 * 1024) {
          setError(
            'File exceeds the 4.5MB browser upload limit. Copy and run the local CLI command below to transcribe, translate, and dub full-length media.'
          );
          setLoading(false);
          return;
        }
        mimeType = mediaFile.type || (inputType === 'video' ? 'video/mp4' : 'audio/mp3');
        mediaBase64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read selected file'));
          reader.readAsDataURL(mediaFile);
        });
      }

      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/autopilot-translate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          inputType,
          text: inputType === 'text' ? sourceText : '',
          mediaBase64,
          mimeType,
          fileName: mediaFile?.name || '',
          sourceLang,
          targetLangs,
          outputFormats,
          tone,
          voiceName,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || `Translation failed (HTTP ${res.status})`);
      }
      setResponse(data);
    } catch (err) {
      setError(err.message || 'Translation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 sm:p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-cyan-300">
              <Globe className="w-4 h-4" /> Universal Multimodal Translator &amp; Dubbing Studio
            </div>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              Translate Text, Audio &amp; Video into 24 Languages &amp; Any Output Format
            </h2>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-mono text-emerald-300 self-start">
            24 Major Languages • Voice + Subtitles + Social Kits
          </span>
        </div>

        {/* Input Modality Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'text', label: 'Text / Script', icon: FileText },
            { id: 'audio', label: 'Audio Upload (.mp3/.wav/.m4a)', icon: FileAudio },
            { id: 'video', label: 'Video Upload (.mp4/.mov)', icon: Film },
          ].map((m) => {
            const Icon = m.icon;
            const active = inputType === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setInputType(m.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition ${
                  active
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {m.label}
              </button>
            );
          })}
        </div>

        {/* Input Field */}
        {inputType === 'text' ? (
          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            rows={4}
            placeholder="Paste any script, social post, article, or voiceover text..."
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
          />
        ) : (
          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-cyan-500/40 bg-slate-950/80 p-6 cursor-pointer hover:border-cyan-400 transition">
            <Upload className="w-6 h-6 text-cyan-300" />
            <span className="text-xs font-semibold text-white">
              {mediaFile ? `${mediaFile.name} (${(mediaFile.size / 1024 / 1024).toFixed(2)} MB)` : `Click to select an ${inputType} file (<= 4.5MB in browser, unlimited via CLI)`}
            </span>
            <input
              type="file"
              accept={inputType === 'video' ? 'video/*' : 'audio/*'}
              className="hidden"
              onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
            />
          </label>
        )}

        {/* Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="space-y-1 text-xs">
            <span className="text-slate-400 font-mono uppercase text-[10px]">Source Language</span>
            <select
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              <option value="auto">Auto-Detect Source Language</option>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.code})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-slate-400 font-mono uppercase text-[10px]">Voice &amp; Delivery Preset</span>
            <select
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-slate-400 font-mono uppercase text-[10px]">Adaptation Tone</span>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              <option value="professional">Executive / Professional</option>
              <option value="conversational">Warm Conversational</option>
              <option value="energetic">Social / Energetic Hook</option>
              <option value="technical">Technical / Analytical</option>
              <option value="editorial">Editorial / Storytelling</option>
            </select>
          </label>
        </div>

        {/* Target Language Selector */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-cyan-300" /> Target Languages (up to 6 per web run)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {REGION_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setTargetLangs(p.codes.slice(0, 6))}
                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 hover:border-cyan-400 text-[10px] font-semibold text-cyan-200 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LANGUAGES.map((l) => {
              const selected = targetLangs.includes(l.code);
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => toggleLang(l.code)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition ${
                    selected
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {l.label} {l.rtl ? '• RTL' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Output Format Selector */}
        <div className="space-y-2">
          <span className="text-[10px] font-mono uppercase text-slate-400">Output Formats</span>
          <div className="flex flex-wrap gap-2">
            {FORMAT_OPTIONS.map((f) => {
              const active = outputFormats.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleFormat(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {active && <Check className="w-3 h-3" />} {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <button
            type="button"
            onClick={handleRun}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 hover:brightness-110 transition cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            {loading ? 'Transcribing & Translating...' : 'Translate & Generate Outputs'}
          </button>
          <span className="text-[11px] text-slate-400">
            Full-length video dubbing, ASS burn-in &amp; 20+ language bulk exports run locally via CLI below.
          </span>
        </div>

        {/* Auto-Generated CLI Helper */}
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="w-4 h-4 text-cyan-300 shrink-0" />
            <code className="text-[11px] font-mono text-slate-300 truncate">{cliCommand}</code>
          </div>
          <button
            type="button"
            onClick={() => copyText('cli', cliCommand)}
            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-cyan-200 shrink-0 cursor-pointer flex items-center gap-1"
          >
            {copiedKey === 'cli' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copiedKey === 'cli' ? 'Copied' : 'Copy CLI'}
          </button>
        </div>
      </div>

      {/* Results Display */}
      {response && (
        <div className="space-y-4">
          {response.sourceTranscript && inputType !== 'text' && (
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-cyan-300">
                Source Transcript (Detected: {response.detectedLanguage})
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{response.sourceTranscript}</p>
            </div>
          )}

          {response.voiceCapNote && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 px-4 py-2 text-xs text-amber-200">
              {response.voiceCapNote}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {(response.results || []).map((item) => (
              <div
                key={item.targetLang}
                dir={item.rtl ? 'rtl' : 'ltr'}
                className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-extrabold text-white">{item.label}</span>
                    <span className="ml-2 text-[10px] font-mono uppercase text-cyan-300">
                      {item.targetLang} {item.rtl ? '• RTL' : ''}
                    </span>
                  </div>
                  {item.ok && (
                    <button
                      type="button"
                      onClick={() => copyText(item.targetLang, item.translatedText)}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === item.targetLang ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  )}
                </div>

                {!item.ok ? (
                  <p className="text-xs text-rose-300">{item.error || 'Translation failed.'}</p>
                ) : (
                  <>
                    <div className="text-xs font-bold text-cyan-200">{item.hook}</div>
                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">{item.translatedText}</p>

                    {item.audioDataUrl && (
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5 space-y-1.5">
                        <div className="text-[10px] font-mono uppercase text-emerald-300 flex items-center gap-1">
                          <Volume2 className="w-3.5 h-3.5" /> Synthesized AI Voice ({voiceName})
                        </div>
                        <audio controls src={item.audioDataUrl} className="w-full h-9" />
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.srt && (
                        <button
                          type="button"
                          onClick={() => downloadBlob(item.srt, `subtitles_${item.targetLang}.srt`, 'text/plain')}
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-cyan-200 flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> .SRT
                        </button>
                      )}
                      {item.vtt && (
                        <button
                          type="button"
                          onClick={() => downloadBlob(item.vtt, `subtitles_${item.targetLang}.vtt`, 'text/vtt')}
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-cyan-200 flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> .VTT
                        </button>
                      )}
                      {item.markdown && (
                        <button
                          type="button"
                          onClick={() => downloadBlob(item.markdown, `translated_${item.targetLang}.md`, 'text/markdown')}
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-cyan-200 flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> .MD
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => downloadBlob(JSON.stringify(item, null, 2), `bundle_${item.targetLang}.json`, 'application/json')}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-emerald-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" /> .JSON
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
