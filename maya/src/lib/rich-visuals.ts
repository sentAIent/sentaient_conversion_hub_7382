/**
 * 1:1 Mirror of src/services/mayaRichVisuals.js
 * Parses charts, markdown tables, screenshots, and blockquotes from Maya conversations,
 * extracts visual assets for auto-edited videos, and renders animated high-DPI 2D canvas graphics.
 */

export interface RichChartDatum {
  label: string;
  value: number;
  delta?: string;
  color?: string;
}

export interface RichChartPayload {
  chartType: 'bar' | 'line' | 'donut' | 'kpi';
  title: string;
  subtitle?: string;
  unit?: string;
  data: RichChartDatum[];
}

export interface RichTablePayload {
  title?: string;
  headers: string[];
  rows: string[][];
}

export interface RichScreenshotPayload {
  title: string;
  src: string;
  mimeType?: string;
}

export type RichMessageBlock =
  | { type: 'text'; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'quote'; text: string }
  | { type: 'chart'; chart: RichChartPayload }
  | { type: 'table'; table: RichTablePayload }
  | { type: 'screenshot'; screenshot: RichScreenshotPayload };

export interface ConvoVisualAsset {
  id: string;
  kind: 'chart' | 'table' | 'screenshot' | 'chat_card';
  title: string;
  messageIndex: number;
  summary: string;
  payload: any;
  derivedChart?: RichChartPayload | null;
}

export interface CanvasRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CanvasVisualTheme {
  cardBg?: string;
  cardBorder?: string;
  accent?: string;
  secondaryAccent?: string;
  textPrimary?: string;
  textMuted?: string;
  fontFamily?: string;
  isLight?: boolean;
}

export interface VideoDesignAesthetic {
  id: string;
  name: string;
  tagline: string;
  swatch: [string, string, string];
  backdropStops: [string, string, string];
  sceneBackdrop: 'studio-dark' | 'sunset-warm' | 'emerald-lux' | 'clean-light' | 'neon-cyber';
  subtitleStyle: 'kinetic' | 'classic' | 'minimal';
  cardBg: string;
  cardBorder: string;
  accent: string;
  secondaryAccent: string;
  textPrimary: string;
  textMuted: string;
  fontFamily: string;
  isLight: boolean;
  gridPattern: boolean;
  defaultLayout: 'split_screen' | 'pip_visual' | 'avatar_full';
  defaultTone: string;
}

export const VIDEO_DESIGN_AESTHETICS: VideoDesignAesthetic[] = [
  {
    id: 'cyber_keynote',
    name: 'Obsidian Keynote',
    tagline: 'Electric cyan grid & keynote stage',
    swatch: ['#060b19', '#06b6d4', '#818cf8'],
    backdropStops: ['#050814', '#0b132b', '#172554'],
    sceneBackdrop: 'studio-dark',
    subtitleStyle: 'kinetic',
    cardBg: 'rgba(9, 15, 34, 0.88)',
    cardBorder: 'rgba(34, 211, 238, 0.45)',
    accent: '#22d3ee',
    secondaryAccent: '#818cf8',
    textPrimary: '#f8fafc',
    textMuted: '#94a3b8',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    isLight: false,
    gridPattern: true,
    defaultLayout: 'split_screen',
    defaultTone: 'executive',
  },
  {
    id: 'viral_creator',
    name: 'Viral Creator',
    tagline: 'High-contrast hooks & bouncy captions',
    swatch: ['#140826', '#f43f5e', '#facc15'],
    backdropStops: ['#120524', '#2e1065', '#4c0519'],
    sceneBackdrop: 'neon-cyber',
    subtitleStyle: 'kinetic',
    cardBg: 'rgba(20, 10, 42, 0.90)',
    cardBorder: 'rgba(244, 63, 94, 0.55)',
    accent: '#fb7185',
    secondaryAccent: '#facc15',
    textPrimary: '#ffffff',
    textMuted: '#cbd5e1',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    isLight: false,
    gridPattern: false,
    defaultLayout: 'pip_visual',
    defaultTone: 'hype',
  },
  {
    id: 'bloomberg_desk',
    name: 'Quant Desk',
    tagline: 'Terminal precision for metrics & ROI',
    swatch: ['#02131d', '#10b981', '#38bdf8'],
    backdropStops: ['#020c14', '#06202e', '#0a2e38'],
    sceneBackdrop: 'emerald-lux',
    subtitleStyle: 'classic',
    cardBg: 'rgba(3, 18, 28, 0.92)',
    cardBorder: 'rgba(16, 185, 129, 0.48)',
    accent: '#10b981',
    secondaryAccent: '#38bdf8',
    textPrimary: '#ecfdf5',
    textMuted: '#94a3b8',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    isLight: false,
    gridPattern: true,
    defaultLayout: 'split_screen',
    defaultTone: 'professional',
  },
  {
    id: 'editorial_luxury',
    name: 'Editorial Luxury',
    tagline: 'Warm obsidian, gold serif & executive poise',
    swatch: ['#17120e', '#eab308', '#f5f5f4'],
    backdropStops: ['#120e0b', '#231b15', '#3b2c1d'],
    sceneBackdrop: 'sunset-warm',
    subtitleStyle: 'minimal',
    cardBg: 'rgba(24, 19, 15, 0.90)',
    cardBorder: 'rgba(234, 179, 8, 0.45)',
    accent: '#facc15',
    secondaryAccent: '#fbbf24',
    textPrimary: '#fafaf9',
    textMuted: '#d6d3d1',
    fontFamily: 'Georgia, Cambria, serif',
    isLight: false,
    gridPattern: false,
    defaultLayout: 'split_screen',
    defaultTone: 'luxury',
  },
  {
    id: 'neon_synth',
    name: 'Neon Icebreaker',
    tagline: 'Vivid night-out glow for social drops',
    swatch: ['#0d0221', '#ec4899', '#22d3ee'],
    backdropStops: ['#090218', '#3b0764', '#083344'],
    sceneBackdrop: 'neon-cyber',
    subtitleStyle: 'kinetic',
    cardBg: 'rgba(17, 7, 36, 0.88)',
    cardBorder: 'rgba(236, 72, 153, 0.55)',
    accent: '#f472b6',
    secondaryAccent: '#22d3ee',
    textPrimary: '#fdf4ff',
    textMuted: '#e9d5ff',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    isLight: false,
    gridPattern: true,
    defaultLayout: 'pip_visual',
    defaultTone: 'playful',
  },
  {
    id: 'warm_podcast',
    name: 'Fireside Studio',
    tagline: 'Amber lounge light & conversational flow',
    swatch: ['#1c110d', '#f97316', '#fde047'],
    backdropStops: ['#180e0a', '#431407', '#7c2d12'],
    sceneBackdrop: 'sunset-warm',
    subtitleStyle: 'classic',
    cardBg: 'rgba(38, 18, 12, 0.88)',
    cardBorder: 'rgba(251, 146, 60, 0.5)',
    accent: '#fb923c',
    secondaryAccent: '#fde047',
    textPrimary: '#fff7ed',
    textMuted: '#fed7aa',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    isLight: false,
    gridPattern: false,
    defaultLayout: 'split_screen',
    defaultTone: 'warm',
  },
  {
    id: 'swiss_minimal',
    name: 'Swiss Blueprint',
    tagline: 'Clean architectural paper & crisp type',
    swatch: ['#f8fafc', '#0f172a', '#ef4444'],
    backdropStops: ['#f8fafc', '#f1f5f9', '#e2e8f0'],
    sceneBackdrop: 'clean-light',
    subtitleStyle: 'classic',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    cardBorder: 'rgba(15, 23, 42, 0.18)',
    accent: '#ef4444',
    secondaryAccent: '#0f172a',
    textPrimary: '#0f172a',
    textMuted: '#475569',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    isLight: true,
    gridPattern: true,
    defaultLayout: 'split_screen',
    defaultTone: 'direct',
  },
  {
    id: 'cinematic_doc',
    name: 'Cinematic Widescreen',
    tagline: 'Deep slate film vignette & silver accent',
    swatch: ['#09090b', '#e4e4e7', '#38bdf8'],
    backdropStops: ['#09090b', '#18181b', '#27272a'],
    sceneBackdrop: 'studio-dark',
    subtitleStyle: 'minimal',
    cardBg: 'rgba(24, 24, 27, 0.9)',
    cardBorder: 'rgba(228, 228, 231, 0.35)',
    accent: '#38bdf8',
    secondaryAccent: '#e4e4e7',
    textPrimary: '#fafafa',
    textMuted: '#a1a1aa',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    isLight: false,
    gridPattern: false,
    defaultLayout: 'split_screen',
    defaultTone: 'casual',
  },
];

export function getVideoAestheticById(id?: string): VideoDesignAesthetic {
  return VIDEO_DESIGN_AESTHETICS.find((a) => a.id === id) || VIDEO_DESIGN_AESTHETICS[0];
}

export function isSafeVisualImageUrl(src?: string | null): boolean {
  const s = String(src || '').trim();
  if (!s) return false;
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(s)) return true;
  if (/^https:\/\//i.test(s)) return true;
  if (s.startsWith('/') && !s.startsWith('//')) return true;
  return false;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function parseNumericToken(raw: unknown): number | null {
  const s = String(raw || '').trim();
  if (!s) return null;
  const cleaned = s.replace(/[$,\s]/g, '').replace(/[%xX+]$/g, '');
  if (!/^-?\d+(?:\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function detectUnitFromStrings(values: unknown[]): string {
  for (const raw of values) {
    const s = String(raw || '');
    if (s.includes('$')) return '$';
    if (s.includes('%')) return '%';
    if (/\d\s*x$/i.test(s.trim())) return 'x';
  }
  return '';
}

function normalizeChartPayload(rawObj: any): RichChartPayload | null {
  if (!rawObj || typeof rawObj !== 'object') return null;
  const rawType = String(rawObj.chartType || rawObj.type || 'bar').toLowerCase();
  const chartType: RichChartPayload['chartType'] =
    rawType === 'line' || rawType === 'donut' || rawType === 'pie' || rawType === 'kpi'
      ? rawType === 'pie'
        ? 'donut'
        : (rawType as RichChartPayload['chartType'])
      : 'bar';
  const rawData = Array.isArray(rawObj.data)
    ? rawObj.data
    : Array.isArray(rawObj.items)
    ? rawObj.items
    : [];
  const data = rawData
    .map((item: any, idx: number): RichChartDatum | null => {
      if (!item || typeof item !== 'object') return null;
      const label = String(item.label ?? item.name ?? item.category ?? `Item ${idx + 1}`).trim();
      const val =
        typeof item.value === 'number'
          ? item.value
          : parseNumericToken(item.value ?? item.amount ?? item.score ?? 0);
      if (!label || val === null) return null;
      return {
        label: label.slice(0, 40),
        value: val,
        ...(item.delta ? { delta: String(item.delta).slice(0, 24) } : {}),
        ...(item.color && /^#[0-9a-f]{3,8}$/i.test(String(item.color)) ? { color: String(item.color) } : {}),
      };
    })
    .filter(Boolean)
    .slice(0, 12) as RichChartDatum[];

  if (data.length === 0) return null;
  return {
    chartType,
    title: String(rawObj.title || 'Analytics Breakdown').trim().slice(0, 80),
    subtitle: rawObj.subtitle ? String(rawObj.subtitle).trim().slice(0, 110) : '',
    unit: rawObj.unit ? String(rawObj.unit).trim().slice(0, 12) : '',
    data,
  };
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  const stripped = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return stripped.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

export function inferChartFromTable(table: RichTablePayload | null | undefined): RichChartPayload | null {
  if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows)) return null;
  if (table.headers.length < 2 || table.rows.length < 2) return null;

  let bestCol = -1;
  let bestScore = 0;
  for (let col = 1; col < table.headers.length; col += 1) {
    let numericHits = 0;
    for (const row of table.rows) {
      if (parseNumericToken(row[col]) !== null) numericHits += 1;
    }
    if (numericHits >= 2 && numericHits > bestScore) {
      bestScore = numericHits;
      bestCol = col;
    }
  }
  if (bestCol === -1) return null;

  const colVals = table.rows.map((r) => r[bestCol]);
  const unit = detectUnitFromStrings(colVals);
  const data = table.rows
    .map((row): RichChartDatum | null => {
      const value = parseNumericToken(row[bestCol]);
      const label = String(row[0] || '').trim();
      if (!label || value === null) return null;
      const deltaCell =
        table.headers.length > bestCol + 1 && /[+\-%]/.test(String(row[bestCol + 1] || ''))
          ? String(row[bestCol + 1]).trim()
          : undefined;
      return {
        label: label.slice(0, 36),
        value,
        ...(deltaCell ? { delta: deltaCell.slice(0, 20) } : {}),
      };
    })
    .filter(Boolean)
    .slice(0, 10) as RichChartDatum[];

  if (data.length < 2) return null;
  return {
    chartType: 'bar',
    title: table.title || `${table.headers[bestCol]} by ${table.headers[0]}`,
    subtitle: `Derived from ${table.rows.length}-row table`,
    unit,
    data,
  };
}

export function parseRichMessageBlocks(
  content: string,
  attachments: Array<{ name?: string; mimeType?: string; dataUrl?: string; dataUri?: string; url?: string }> = [],
  imageDataUri?: string | null
): RichMessageBlock[] {
  const raw = String(content || '').replace(/\r\n/g, '\n');
  const blocks: RichMessageBlock[] = [];

  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const segments: Array<
    | { kind: 'prose'; text: string }
    | { kind: 'chart'; chart: RichChartPayload }
    | { kind: 'code'; lang: string; code: string }
  > = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(raw)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ kind: 'prose', text: raw.slice(lastIdx, match.index) });
    }
    const lang = String(match[1] || '').toLowerCase();
    const code = match[2] || '';
    if (lang === 'chart' || lang === 'json-chart') {
      let parsedChart: RichChartPayload | null = null;
      try {
        parsedChart = normalizeChartPayload(JSON.parse(code.trim()));
      } catch {
        parsedChart = null;
      }
      if (parsedChart) {
        segments.push({ kind: 'chart', chart: parsedChart });
      } else {
        segments.push({ kind: 'prose', text: match[0] });
      }
    } else {
      segments.push({ kind: 'code', lang, code: code.trim() });
    }
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < raw.length) {
    segments.push({ kind: 'prose', text: raw.slice(lastIdx) });
  }

  for (const seg of segments) {
    if (seg.kind === 'chart') {
      blocks.push({ type: 'chart', chart: seg.chart });
      continue;
    }
    if (seg.kind === 'code') {
      blocks.push({ type: 'code', lang: seg.lang, code: seg.code });
      continue;
    }

    const lines = seg.text.split('\n');
    let textAcc: string[] = [];
    const flushText = () => {
      const joined = textAcc.join('\n').trim();
      if (joined) {
        blocks.push({ type: 'text', text: joined });
      }
      textAcc = [];
    };

    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const nextLine = lines[i + 1];

      if (line.includes('|') && nextLine && isTableSeparatorLine(nextLine)) {
        let inferredTitle = '';
        if (textAcc.length > 0) {
          const prevNonEmptyIdx = [...textAcc].reverse().findIndex((l) => l.trim().length > 0);
          if (prevNonEmptyIdx === 0) {
            const candidate = textAcc[textAcc.length - 1].trim();
            if (/^(?:#{1,4}\s+.+|\*\*[^*]+\*\*)$/.test(candidate)) {
              inferredTitle = candidate.replace(/^#{1,4}\s+/, '').replace(/^\*\*|\*\*$/g, '').trim();
              textAcc.pop();
            }
          }
        }
        flushText();

        const headers = splitTableRow(line);
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
          const cells = splitTableRow(lines[i]);
          if (cells.length >= 2) {
            rows.push(headers.map((_, colIdx) => String(cells[colIdx] ?? '').trim()));
          }
          i += 1;
        }
        if (headers.length >= 2 && rows.length >= 1) {
          blocks.push({
            type: 'table',
            table: {
              title: inferredTitle || 'Structured Comparison',
              headers,
              rows,
            },
          });
        }
        continue;
      }

      if (/^\s*>\s?/.test(line)) {
        flushText();
        const quoteLines: string[] = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
          i += 1;
        }
        const quoteText = quoteLines.join(' ').trim();
        if (quoteText) {
          blocks.push({ type: 'quote', text: quoteText });
        }
        continue;
      }

      textAcc.push(line);
      i += 1;
    }
    flushText();
  }

  const seenSrc = new Set<string>();
  if (imageDataUri && isSafeVisualImageUrl(imageDataUri)) {
    seenSrc.add(imageDataUri);
    blocks.push({
      type: 'screenshot',
      screenshot: {
        title: 'Captured Screen / Vision Frame',
        src: imageDataUri,
        mimeType: 'image/jpeg',
      },
    });
  }
  if (Array.isArray(attachments)) {
    for (const att of attachments) {
      const src = att?.dataUrl || att?.dataUri || att?.url;
      const mime = String(att?.mimeType || '');
      if (src && !seenSrc.has(src) && isSafeVisualImageUrl(src) && (!mime || mime.startsWith('image/'))) {
        seenSrc.add(src);
        blocks.push({
          type: 'screenshot',
          screenshot: {
            title: String(att?.name || 'Shared Screenshot').slice(0, 64),
            src,
            mimeType: mime || 'image/png',
          },
        });
      }
    }
  }

  return blocks;
}

function summarizeTextForCard(raw: unknown, maxLen = 175): string {
  const cleaned = String(raw || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\|[^\n]+\|/g, ' ')
    .replace(/\[([^\]]+)\]/g, (_, inner) =>
      /wave|smile|nod|laugh|think|encouraging|surprised|happy/i.test(inner) ? '' : inner
    )
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.length <= maxLen ? cleaned : `${cleaned.slice(0, maxLen - 3)}...`;
}

export function extractVisualAssetsFromMessages(
  messages: Array<any> = [],
  selectedIndices?: number[] | null
): ConvoVisualAsset[] {
  const list = Array.isArray(messages) ? messages : [];
  const chosenSet =
    Array.isArray(selectedIndices) && selectedIndices.length > 0
      ? new Set(selectedIndices.filter((n) => Number.isInteger(n) && n >= 0 && n < list.length))
      : null;

  const assets: ConvoVisualAsset[] = [];
  const targetIndices = chosenSet
    ? list.map((_, idx) => idx).filter((idx) => chosenSet.has(idx))
    : list.map((_, idx) => idx);

  let assetCounter = 1;
  for (const idx of targetIndices) {
    const msg = list[idx];
    if (!msg) continue;
    const text = msg.text ?? msg.content ?? '';
    const blocks = parseRichMessageBlocks(text, msg.attachments, msg.imageDataUri);

    for (const b of blocks) {
      if (b.type === 'chart') {
        assets.push({
          id: `vis_chart_${idx}_${assetCounter++}`,
          kind: 'chart',
          title: b.chart.title,
          messageIndex: idx,
          summary: `${b.chart.chartType.toUpperCase()} • ${b.chart.data.length} data points`,
          payload: b.chart,
        });
      } else if (b.type === 'table') {
        assets.push({
          id: `vis_table_${idx}_${assetCounter++}`,
          kind: 'table',
          title: b.table.title || 'Data Table',
          messageIndex: idx,
          summary: `${b.table.rows.length} rows × ${b.table.headers.length} cols`,
          payload: b.table,
          derivedChart: inferChartFromTable(b.table),
        });
      } else if (b.type === 'screenshot') {
        assets.push({
          id: `vis_shot_${idx}_${assetCounter++}`,
          kind: 'screenshot',
          title: b.screenshot.title,
          messageIndex: idx,
          summary: 'Image / Screenshot',
          payload: b.screenshot,
        });
      }
    }
  }

  let pendingPrompt = '';
  for (const idx of targetIndices) {
    const msg = list[idx];
    if (!msg) continue;
    const raw = msg.text ?? msg.content ?? '';
    const role = msg.role === 'user' ? 'user' : 'assistant';
    if (role === 'user') {
      pendingPrompt = summarizeTextForCard(raw, 110);
    } else {
      const answerSummary = summarizeTextForCard(raw, 190);
      if (answerSummary) {
        assets.push({
          id: `vis_chat_${idx}_${assetCounter++}`,
          kind: 'chat_card',
          title: pendingPrompt ? `Q: ${pendingPrompt.slice(0, 44)}` : 'Maya Key Takeaway',
          messageIndex: idx,
          summary: answerSummary.slice(0, 72),
          payload: {
            prompt: pendingPrompt || 'Executive Briefing',
            answer: answerSummary,
            roleLabel: 'Maya AI',
          },
        });
        pendingPrompt = '';
      }
    }
  }

  return assets;
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 4): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

export function formatMetricValue(val: unknown, unit = ''): string {
  const n = Number(val);
  if (!Number.isFinite(n)) return String(val ?? '');
  const formatted = Math.abs(n) >= 1000 ? Math.round(n).toLocaleString() : Number.isInteger(n) ? String(n) : n.toFixed(1);
  if (unit === '$') return `$${formatted}`;
  if (unit === '%') return `${formatted}%`;
  if (unit) return `${formatted}${unit}`;
  return formatted;
}

export function drawVisualAssetToCanvas(
  ctx: CanvasRenderingContext2D,
  asset: ConvoVisualAsset,
  rect: CanvasRect,
  aesthetic: CanvasVisualTheme = {},
  progress01 = 1,
  imageCache: Map<string, HTMLImageElement> | null = null
) {
  if (!ctx || !asset || !rect || rect.w < 40 || rect.h < 40) return;
  const t = clamp(progress01, 0, 1);
  const ease = 1 - Math.pow(1 - t, 3);
  const {
    cardBg = 'rgba(15, 23, 42, 0.88)',
    cardBorder = 'rgba(34, 211, 238, 0.42)',
    accent = '#22d3ee',
    secondaryAccent = '#818cf8',
    textPrimary = '#f8fafc',
    textMuted = '#94a3b8',
    fontFamily = 'system-ui, -apple-system, sans-serif',
    isLight = false,
  } = aesthetic;

  const { x, y, w, h } = rect;
  ctx.save();

  ctx.fillStyle = cardBg;
  drawRoundedRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, x + 1, y + 1, w - 2, h - 2, 15);
  ctx.clip();

  const pad = Math.max(12, Math.round(Math.min(w, h) * 0.045));
  const titlePx = Math.max(13, Math.min(22, Math.round(w * 0.042)));
  const subPx = Math.max(10, Math.round(titlePx * 0.68));

  const badgeLabel =
    asset.kind === 'chart'
      ? 'LIVE CHART'
      : asset.kind === 'table'
      ? 'DATA TABLE'
      : asset.kind === 'screenshot'
      ? 'SCREEN CAPTURE'
      : 'CONVO HIGHLIGHT';
  ctx.font = `800 ${Math.max(9, subPx - 1)}px ${fontFamily}`;
  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(badgeLabel, x + pad, y + pad);

  ctx.font = `800 ${titlePx}px ${fontFamily}`;
  ctx.fillStyle = textPrimary;
  const headerTitle = String(asset.title || 'Maya Visual').slice(0, 52);
  ctx.fillText(headerTitle, x + pad, y + pad + subPx + 4, w - pad * 2);

  const bodyTop = y + pad + subPx + titlePx + 14;
  const bodyH = Math.max(40, y + h - pad - bodyTop);
  const bodyW = Math.max(40, w - pad * 2);

  const palette = [accent, secondaryAccent, '#34d399', '#f472b6', '#fbbf24', '#38bdf8'];

  if (asset.kind === 'chart' && asset.payload) {
    const chart: RichChartPayload = asset.payload;
    const data = chart.data || [];
    const maxVal = Math.max(1e-6, ...data.map((d) => Math.abs(d.value)));

    if (chart.chartType === 'kpi') {
      const cols = data.length <= 2 ? data.length : 2;
      const rows = Math.ceil(Math.min(4, data.length) / cols);
      const gap = 10;
      const tileW = (bodyW - gap * (cols - 1)) / cols;
      const tileH = (bodyH - gap * (rows - 1)) / rows;
      data.slice(0, 4).forEach((d, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const tx = x + pad + col * (tileW + gap);
        const ty = bodyTop + row * (tileH + gap);
        ctx.fillStyle = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.05)';
        drawRoundedRect(ctx, tx, ty, tileW, tileH, 10);
        ctx.fill();
        ctx.font = `600 ${Math.max(10, Math.round(tileH * 0.17))}px ${fontFamily}`;
        ctx.fillStyle = textMuted;
        ctx.fillText(d.label, tx + 10, ty + 10, tileW - 20);

        const animVal = d.value * ease;
        ctx.font = `800 ${Math.max(16, Math.round(tileH * 0.34))}px ${fontFamily}`;
        ctx.fillStyle = d.color || palette[idx % palette.length];
        ctx.fillText(formatMetricValue(animVal, chart.unit), tx + 10, ty + tileH * 0.4, tileW - 20);

        if (d.delta) {
          ctx.font = `700 ${Math.max(10, Math.round(tileH * 0.16))}px ${fontFamily}`;
          ctx.fillStyle = d.delta.startsWith('-') ? '#fb7185' : '#34d399';
          ctx.fillText(d.delta, tx + 10, ty + tileH * 0.76, tileW - 20);
        }
      });
    } else if (chart.chartType === 'donut') {
      const cx = x + pad + Math.min(bodyW * 0.34, bodyH * 0.45);
      const cy = bodyTop + bodyH * 0.5;
      const radius = Math.max(24, Math.min(bodyW * 0.28, bodyH * 0.4));
      const total = data.reduce((s, d) => s + Math.max(0.01, Math.abs(d.value)), 0);
      let startAng = -Math.PI / 2;
      const sweepTotal = Math.PI * 2 * ease;
      let drawn = 0;

      data.forEach((d, idx) => {
        const slice = (Math.max(0.01, Math.abs(d.value)) / total) * Math.PI * 2;
        const avail = Math.max(0, Math.min(slice, sweepTotal - drawn));
        if (avail > 0.01) {
          ctx.beginPath();
          ctx.arc(cx, cy, radius, startAng, startAng + avail);
          ctx.strokeStyle = d.color || palette[idx % palette.length];
          ctx.lineWidth = Math.max(12, radius * 0.34);
          ctx.stroke();
        }
        startAng += slice;
        drawn += slice;
      });

      ctx.font = `800 ${Math.max(13, Math.round(radius * 0.34))}px ${fontFamily}`;
      ctx.fillStyle = textPrimary;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatMetricValue(total * ease, chart.unit), cx, cy);

      const legX = cx + radius + 22;
      const legW = Math.max(60, x + pad + bodyW - legX);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      data.slice(0, 6).forEach((d, idx) => {
        const ly = bodyTop + idx * Math.min(26, bodyH / 6);
        ctx.fillStyle = d.color || palette[idx % palette.length];
        drawRoundedRect(ctx, legX, ly + 3, 10, 10, 3);
        ctx.fill();
        ctx.font = `600 ${Math.max(10, subPx)}px ${fontFamily}`;
        ctx.fillStyle = textPrimary;
        ctx.fillText(`${d.label} (${formatMetricValue(d.value, chart.unit)})`, legX + 16, ly, legW - 18);
      });
    } else if (chart.chartType === 'line') {
      const plotX = x + pad + 12;
      const plotY = bodyTop + 14;
      const plotW = Math.max(40, bodyW - 24);
      const plotH = Math.max(36, bodyH - 36);
      const pts = data.map((d, idx) => {
        const rx = data.length <= 1 ? 0.5 : idx / (data.length - 1);
        const ry = 1 - clamp(Math.abs(d.value) / maxVal, 0, 1);
        return {
          px: plotX + rx * plotW,
          py: plotY + ry * (plotH - 8),
          d,
        };
      });

      ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      for (let g = 0; g <= 3; g += 1) {
        const gy = plotY + (g / 3) * plotH;
        ctx.beginPath();
        ctx.moveTo(plotX, gy);
        ctx.lineTo(plotX + plotW, gy);
        ctx.stroke();
      }

      if (pts.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plotX - 8, plotY - 14, (plotW + 16) * ease, plotH + 34);
        ctx.clip();

        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.px, p.py) : ctx.lineTo(p.px, p.py)));
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.lineTo(pts[pts.length - 1].px, plotY + plotH);
        ctx.lineTo(pts[0].px, plotY + plotH);
        ctx.closePath();
        ctx.fillStyle = isLight ? 'rgba(8,145,178,0.14)' : 'rgba(34,211,238,0.18)';
        ctx.fill();

        pts.forEach((p, idx) => {
          ctx.beginPath();
          ctx.arc(p.px, p.py, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = palette[idx % palette.length];
          ctx.fill();
          ctx.font = `700 ${Math.max(10, subPx - 1)}px ${fontFamily}`;
          ctx.fillStyle = textPrimary;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(formatMetricValue(p.d.value, chart.unit), p.px, p.py - 6);
        });
        ctx.restore();
      }

      pts.forEach((p) => {
        ctx.font = `600 ${Math.max(9, subPx - 2)}px ${fontFamily}`;
        ctx.fillStyle = textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(p.d.label.slice(0, 12), p.px, plotY + plotH + 6);
      });
    } else {
      const count = Math.min(7, data.length);
      const slotW = bodyW / count;
      const barW = Math.max(14, Math.min(48, slotW * 0.56));
      const baseLineY = bodyTop + bodyH - 22;
      const maxBarH = Math.max(24, bodyH - 44);

      data.slice(0, count).forEach((d, idx) => {
        const bx = x + pad + idx * slotW + (slotW - barW) / 2;
        const targetH = Math.max(4, (Math.abs(d.value) / maxVal) * maxBarH);
        const curH = targetH * ease;
        const by = baseLineY - curH;

        ctx.fillStyle = d.color || palette[idx % palette.length];
        drawRoundedRect(ctx, bx, by, barW, curH, 6);
        ctx.fill();

        ctx.font = `700 ${Math.max(10, subPx - 1)}px ${fontFamily}`;
        ctx.fillStyle = textPrimary;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(formatMetricValue(d.value * ease, chart.unit), bx + barW / 2, by - 4, slotW - 4);

        ctx.font = `600 ${Math.max(9, subPx - 2)}px ${fontFamily}`;
        ctx.fillStyle = textMuted;
        ctx.textBaseline = 'top';
        ctx.fillText(d.label.slice(0, 11), bx + barW / 2, baseLineY + 5, slotW - 4);
      });
    }
  } else if (asset.kind === 'table' && asset.payload) {
    const { headers = [], rows = [] } = asset.payload as RichTablePayload;
    const visCols = Math.min(4, headers.length);
    const visRows = Math.min(6, rows.length);
    const rowH = Math.max(22, Math.min(34, bodyH / (visRows + 1)));
    const colW = bodyW / Math.max(1, visCols);

    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.09)' : 'rgba(255,255,255,0.09)';
    drawRoundedRect(ctx, x + pad, bodyTop, bodyW, rowH, 8);
    ctx.fill();

    ctx.font = `700 ${Math.max(10, subPx)}px ${fontFamily}`;
    ctx.fillStyle = accent;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    for (let c = 0; c < visCols; c += 1) {
      ctx.fillText(String(headers[c] || '').slice(0, 18), x + pad + c * colW + 8, bodyTop + rowH / 2, colW - 12);
    }

    const activeHighlightIdx = Math.min(visRows - 1, Math.floor(ease * visRows));
    for (let r = 0; r < visRows; r += 1) {
      const ry = bodyTop + (r + 1) * rowH + 2;
      const isActiveRow = r === activeHighlightIdx;
      ctx.fillStyle = isActiveRow
        ? isLight
          ? 'rgba(8,145,178,0.14)'
          : 'rgba(34,211,238,0.16)'
        : r % 2 === 1
        ? isLight
          ? 'rgba(15,23,42,0.03)'
          : 'rgba(255,255,255,0.03)'
        : 'transparent';
      if (ctx.fillStyle !== 'transparent') {
        drawRoundedRect(ctx, x + pad, ry, bodyW, rowH - 2, 6);
        ctx.fill();
      }
      ctx.font = `${isActiveRow ? '700' : '500'} ${Math.max(10, subPx - 1)}px ${fontFamily}`;
      ctx.fillStyle = textPrimary;
      for (let c = 0; c < visCols; c += 1) {
        const cell = String(rows[r]?.[c] ?? '').slice(0, 22);
        ctx.fillText(cell, x + pad + c * colW + 8, ry + (rowH - 2) / 2, colW - 12);
      }
    }
  } else if (asset.kind === 'screenshot' && asset.payload) {
    const src = asset.payload.src;
    const chromeH = 22;
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.1)' : 'rgba(2,6,23,0.75)';
    drawRoundedRect(ctx, x + pad, bodyTop, bodyW, bodyH, 10);
    ctx.fill();

    ['#fb7185', '#fbbf24', '#34d399'].forEach((dotColor, idx) => {
      ctx.beginPath();
      ctx.arc(x + pad + 14 + idx * 12, bodyTop + chromeH / 2, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();
    });

    const imgEl = imageCache && typeof imageCache.get === 'function' ? imageCache.get(src) : null;
    const frameX = x + pad + 4;
    const frameY = bodyTop + chromeH;
    const frameW = Math.max(20, bodyW - 8);
    const frameH = Math.max(20, bodyH - chromeH - 4);
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      const scale = Math.min(frameW / imgEl.naturalWidth, frameH / imgEl.naturalHeight) * (1 + 0.03 * ease);
      const dw = imgEl.naturalWidth * scale;
      const dh = imgEl.naturalHeight * scale;
      const dx = frameX + (frameW - dw) / 2;
      const dy = frameY + (frameH - dh) / 2;
      ctx.save();
      drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 6);
      ctx.clip();
      ctx.drawImage(imgEl, dx, dy, dw, dh);
      ctx.restore();
    } else {
      ctx.font = `600 ${Math.max(11, subPx)}px ${fontFamily}`;
      ctx.fillStyle = textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`📷 ${asset.payload.title || 'Attached Screenshot'}`, frameX + frameW / 2, frameY + frameH / 2, frameW - 16);
    }
  } else {
    const payload = asset.payload || {};
    const promptH = Math.min(bodyH * 0.34, 62);
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)';
    drawRoundedRect(ctx, x + pad, bodyTop, bodyW, promptH, 10);
    ctx.fill();

    ctx.font = `700 ${Math.max(10, subPx)}px ${fontFamily}`;
    ctx.fillStyle = secondaryAccent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('ASKED:', x + pad + 10, bodyTop + 7);
    ctx.fillStyle = textPrimary;
    ctx.fillText(String(payload.prompt || '').slice(0, 74), x + pad + 56, bodyTop + 7, bodyW - 66);

    const ansTop = bodyTop + promptH + 10;
    const ansH = Math.max(40, bodyTop + bodyH - ansTop);
    ctx.fillStyle = isLight ? 'rgba(8,145,178,0.1)' : 'rgba(34,211,238,0.1)';
    drawRoundedRect(ctx, x + pad, ansTop, bodyW, ansH, 10);
    ctx.fill();

    ctx.fillStyle = accent;
    drawRoundedRect(ctx, x + pad, ansTop, 5, ansH, 3);
    ctx.fill();

    const ansFont = Math.max(12, Math.min(18, Math.round(titlePx * 0.88)));
    ctx.font = `600 ${ansFont}px ${fontFamily}`;
    ctx.fillStyle = textPrimary;
    const lines = wrapTextLines(ctx, payload.answer || asset.summary || '', bodyW - 26, Math.max(2, Math.floor((ansH - 18) / (ansFont * 1.38))));
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, x + pad + 14, ansTop + 10 + idx * Math.round(ansFont * 1.38), bodyW - 26);
    });
  }

  ctx.restore();
  ctx.restore();
}

export async function compressImageDataUrl(dataUrl: string, maxDim = 960, quality = 0.78): Promise<string> {
  const s = String(dataUrl || '');
  if (!isSafeVisualImageUrl(s) || !s.startsWith('data:image/')) return s;
  if (typeof document === 'undefined' || typeof Image === 'undefined') return s;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = s;
    });
    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;
    if (!w || !h || (w <= maxDim && h <= maxDim && s.length < 180000)) return s;
    const ratio = Math.min(1, maxDim / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) return s;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } catch {
    return s;
  }
}
