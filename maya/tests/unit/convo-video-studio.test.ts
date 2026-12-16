import { describe, expect, it, vi } from 'vitest';
import {
  VIDEO_DESIGN_AESTHETICS as TS_AESTHETICS,
  extractVisualAssetsFromMessages as tsExtractVisuals,
  inferChartFromTable as tsInferChartFromTable,
  isSafeVisualImageUrl as tsIsSafeImageUrl,
  parseRichMessageBlocks as tsParseRichBlocks,
} from '@/lib/rich-visuals';
import {
  VIDEO_DESIGN_AESTHETICS as JS_AESTHETICS,
  extractVisualAssetsFromMessages as jsExtractVisuals,
  inferChartFromTable as jsInferChartFromTable,
  isSafeVisualImageUrl as jsIsSafeImageUrl,
  parseRichMessageBlocks as jsParseRichBlocks,
} from '../../../src/services/mayaRichVisuals';
import {
  SOCIAL_DIRECT_PLATFORMS as TS_PLATFORMS,
  STUDIO_QUICK_WARDROBE_LOOKS as TS_LOOKS,
  VIDEO_REMIX_RECIPES as TS_RECIPES,
  buildPlatformSocialPostCopy as tsBuildCopy,
  compileConversationToAutoEditedProject as tsCompileVideo,
  publishVideoToSocialPlatforms as tsPublishSocial,
  remixVideoProject as tsRemixVideo,
} from '@/lib/convo-video-director';
import {
  SOCIAL_DIRECT_PLATFORMS as JS_PLATFORMS,
  STUDIO_QUICK_WARDROBE_LOOKS as JS_LOOKS,
  VIDEO_REMIX_RECIPES as JS_RECIPES,
  buildPlatformSocialPostCopy as jsBuildCopy,
  compileConversationToAutoEditedProject as jsCompileVideo,
  publishVideoToSocialPlatforms as jsPublishSocial,
  remixVideoProject as jsRemixVideo,
} from '../../../src/services/mayaConvoVideoDirector';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const socialPublishHandler = require('../../../netlify/functions/social-publish.js');

const SAMPLE_CONV = {
  id: 'conv_q4_growth',
  title: 'Q4 AI Automation ROI Breakdown',
  messages: [
    {
      role: 'user',
      content: 'How does Q4 automation compare across departments?',
      timestamp: '2026-12-12T10:00:00Z',
    },
    {
      role: 'assistant',
      content: [
        'Here is the department ROI breakdown from this quarter.',
        '',
        '### Q4 Automation Savings',
        '| Department | Hours Saved | ROI |',
        '|---|---|---|',
        '| Finance | 140 | +32% |',
        '| Support | 210 | +48% |',
        '| Growth | 175 | +41% |',
        '',
        '```chart',
        JSON.stringify({
          chartType: 'bar',
          title: 'Monthly Pipeline Growth',
          unit: '$',
          data: [
            { label: 'Oct', value: 42000, delta: '+14%' },
            { label: 'Nov', value: 58000, delta: '+38%' },
            { label: 'Dec', value: 79000, delta: '+36%' },
          ],
        }),
        '```',
        '> Teams saving 150+ hours monthly compound faster.',
      ].join('\n'),
      imageDataUri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      timestamp: '2026-12-12T10:00:10Z',
    },
    {
      role: 'user',
      content: 'What about mobile social distribution?',
      timestamp: '2026-12-12T10:01:00Z',
    },
    {
      role: 'assistant',
      content: 'Publish directly to Icebreaker, LinkedIn, and TikTok in one click.',
      timestamp: '2026-12-12T10:01:08Z',
    },
  ],
};

describe('Rich Chat Visuals, Auto-Edited Conversation Video, Remix Engine & Direct Social Publish', () => {
  it('maintains 1:1 parity across TypeScript Maya app and JS Website widget engines', () => {
    expect(TS_AESTHETICS.map((a) => a.id)).toEqual(JS_AESTHETICS.map((a) => a.id));
    expect(TS_AESTHETICS).toHaveLength(8);
    expect(TS_LOOKS.map((l) => l.id)).toEqual(JS_LOOKS.map((l) => l.id));
    expect(TS_RECIPES.map((r) => r.id)).toEqual(JS_RECIPES.map((r) => r.id));
    expect(TS_PLATFORMS.map((p) => p.id)).toEqual(JS_PLATFORMS.map((p) => p.id));
    expect(TS_PLATFORMS.some((p) => p.id === 'icebreaker')).toBe(true);
    expect(TS_PLATFORMS).toHaveLength(12);
  });

  it('parses markdown tables, chart blocks, blockquotes, and safe screenshots while rejecting unsafe URLs', () => {
    const blocks = tsParseRichBlocks(
      SAMPLE_CONV.messages[1].content,
      [
        { name: 'bad-svg', mimeType: 'image/svg+xml', dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' },
        { name: 'bad-js', mimeType: 'image/png', url: 'javascript:alert(1)' },
      ],
      SAMPLE_CONV.messages[1].imageDataUri
    );
    const jsBlocks = (jsParseRichBlocks as any)(SAMPLE_CONV.messages[1].content, [], SAMPLE_CONV.messages[1].imageDataUri);
    expect(blocks.map((b) => b.type)).toEqual(jsBlocks.map((b: any) => b.type));
    expect(blocks.some((b) => b.type === 'table')).toBe(true);
    expect(blocks.some((b) => b.type === 'chart')).toBe(true);
    expect(blocks.some((b) => b.type === 'quote')).toBe(true);
    expect(blocks.filter((b) => b.type === 'screenshot')).toHaveLength(1);

    const tableBlock = blocks.find((b) => b.type === 'table') as any;
    const derived = tsInferChartFromTable(tableBlock.table);
    expect(derived).not.toBeNull();
    expect(derived?.data).toHaveLength(3);
    expect(jsInferChartFromTable(tableBlock.table)?.title).toBe(derived?.title);

    // Malformed chart JSON degrades gracefully to prose text without throwing
    const safeMalformed = tsParseRichBlocks('```chart\n{bad_json:\n```\nHello!');
    expect(safeMalformed.length).toBeGreaterThan(0);

    expect(tsIsSafeImageUrl('https://sentaient.com/shot.png')).toBe(true);
    expect(jsIsSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(tsIsSafeImageUrl('data:image/svg+xml;base64,abc')).toBe(false);
  });

  it('extracts visual assets for any chosen subset of conversation turns', () => {
    const firstTurnOnly = tsExtractVisuals(SAMPLE_CONV.messages, [0, 1]);
    expect(firstTurnOnly.some((a) => a.kind === 'chart')).toBe(true);
    expect(firstTurnOnly.some((a) => a.kind === 'table')).toBe(true);
    expect(firstTurnOnly.some((a) => a.kind === 'screenshot')).toBe(true);
    expect(firstTurnOnly.every((a) => a.messageIndex <= 1)).toBe(true);

    const lastTurnOnly = (jsExtractVisuals as any)(SAMPLE_CONV.messages, [2, 3]);
    expect(lastTurnOnly.some((a: any) => a.kind === 'chart')).toBe(false);
    expect(lastTurnOnly.some((a: any) => a.kind === 'chat_card')).toBe(true);
  });

  it('compiles selected conversation turns into an auto-edited video across all aesthetics and tones with editable scripts', () => {
    for (const aes of TS_AESTHETICS) {
      const proj = tsCompileVideo(SAMPLE_CONV, {
        selectedMessageIndices: [0, 1],
        aestheticId: aes.id,
        toneId: 'executive',
        layoutMode: 'split_screen',
        aspectRatio: '16:9',
        avatarCustomization: { topGarment: 'blazer', clothingColor: '#0f172a' },
      });
      expect(proj.aestheticId).toBe(aes.id);
      expect(proj.visualInserts?.length).toBeGreaterThanOrEqual(3);
      expect(proj.subtitles.length).toBeGreaterThan(0);
      expect(proj.actions.length).toBeGreaterThan(0);
      expect(proj.scriptTone).toBe('executive');
      expect(proj.avatarCustomization?.topGarment).toBe('blazer');
    }

    const customJs = jsCompileVideo(SAMPLE_CONV, {
      selectedMessageIndices: [0, 1],
      customScript: 'Look at these Q4 savings — 210 hours saved in support alone!',
      preserveExactScript: true,
    });
    expect(customJs.script).toBe('Look at these Q4 savings — 210 hours saved in support alone!');
  });

  it('remixes projects non-destructively across all recipes with preserved lineage', () => {
    const v1 = tsCompileVideo(SAMPLE_CONV, {
      selectedMessageIndices: [0, 1],
      aestheticId: 'cyber_keynote',
      aspectRatio: '16:9',
    });

    const v2 = tsRemixVideo(v1, 'viral_shorts');
    expect(v2.id).not.toBe(v1.id);
    expect(v2.aspectRatio).toBe('9:16');
    expect(v2.aestheticId).toBe('viral_creator');
    expect(v2.scriptTone).toBe('hype');
    expect(v2.remixMeta?.version).toBe(2);
    expect(v2.remixMeta?.remixedFromId).toBe(v1.id);
    expect(v2.visualInserts?.length).toBe(v1.visualInserts?.length);

    const v3 = jsRemixVideo(v2, 'recast_talent');
    expect(v3.avatarUrl).not.toBe(v2.avatarUrl);
    expect(v3.remixMeta?.version).toBe(3);

    const iceCaption = tsBuildCopy(v2, 'icebreaker', 'https://sentaient.com/clip?c=1');
    const xCaption = jsBuildCopy(v2, 'x', 'https://sentaient.com/clip?c=1');
    expect(iceCaption).toContain('#Icebreaker');
    expect(xCaption.length).toBeLessThanOrEqual(280);
  });

  it('dispatches multi-platform publishing with Icebreaker handoff and handles serverless social-publish cleanly', async () => {
    const statusRes = await socialPublishHandler.handler({ httpMethod: 'GET', headers: {} });
    expect(statusRes.statusCode).toBe(200);
    const statusBody = JSON.parse(statusRes.body);
    expect(statusBody.ok).toBe(true);
    expect(statusBody.platforms.icebreaker.connected).toBe(true);

    const postRes = await socialPublishHandler.handler({
      httpMethod: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        platforms: ['icebreaker', 'linkedin', 'x', 'unknown_platform'],
        title: 'Q4 ROI Video',
        shareUrl: 'https://sentaient.com/clip?c=demo',
        captions: {
          icebreaker: 'Icebreaker live breakdown!',
          linkedin: 'Executive Q4 briefing',
          x: 'Quick Q4 wins',
        },
      }),
    });
    expect(postRes.statusCode).toBe(200);
    const postBody = JSON.parse(postRes.body);
    expect(postBody.results.map((r: any) => r.platformId)).toEqual(['icebreaker', 'linkedin', 'x']);
    expect(postBody.results.find((r: any) => r.platformId === 'icebreaker').status).toBe('icebreaker_ready');

    // Empty platforms returns 400
    const badRes = await socialPublishHandler.handler({
      httpMethod: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ platforms: ['not_real'] }),
    });
    expect(badRes.statusCode).toBe(400);

    // Client publishVideoToSocialPlatforms handles Icebreaker + social handoff even if fetch fails offline
    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline')) as any;
    try {
      const proj = tsCompileVideo(SAMPLE_CONV, { selectedMessageIndices: [0, 1] });
      const res = await tsPublishSocial({
        platforms: ['icebreaker', 'x'],
        project: proj,
        explicitOrigin: 'https://sentaient.com',
        openWindows: false,
      });
      const jsRes = await (jsPublishSocial as any)({
        platforms: ['icebreaker', 'x'],
        project: proj,
        explicitOrigin: 'https://sentaient.com',
        openWindows: false,
      });
      expect(res.results.map((r) => r.platformId)).toEqual(['icebreaker', 'x']);
      expect(jsRes.results.map((r: any) => r.platformId)).toEqual(['icebreaker', 'x']);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
