import { describe, expect, it, vi } from 'vitest';
import {
  AUTOPILOT_DRIP_PRESETS as TS_DRIPS,
  AUTOPILOT_SYNC_CHANNEL as TS_SYNC_CHANNEL,
  buildAutopilotAbCampaignPack as tsBuildAbPack,
  buildAutopilotDripSchedule as tsBuildDrip,
  buildUtmTrackingUrl as tsBuildUtm,
  dispatchToAutopilotEngine as tsDispatch,
} from '@/lib/autopilot-bridge';
import {
  AUTOPILOT_DRIP_PRESETS as JS_DRIPS,
  AUTOPILOT_SYNC_CHANNEL as JS_SYNC_CHANNEL,
  buildAutopilotAbCampaignPack as jsBuildAbPack,
  buildAutopilotDripSchedule as jsBuildDrip,
  buildUtmTrackingUrl as jsBuildUtm,
  dispatchToAutopilotEngine as jsDispatch,
} from '../../../src/services/autopilotBridge';
import { compileConversationToAutoEditedProject } from '@/lib/convo-video-director';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const autopilotDispatchHandler = require('../../../netlify/functions/autopilot-dispatch.js');

const SAMPLE_CONV = {
  id: 'conv_ap_bridge',
  title: 'Autonomous Treasury & Growth ROI',
  messages: [
    { role: 'user', content: 'How do Liquid and Autopilot compound ROI together?' },
    {
      role: 'assistant',
      content: [
        'Liquid tracks GAAP cash flow while Autopilot allocates ad spend into highest-margin offers.',
        '',
        '```chart',
        JSON.stringify({
          chartType: 'bar',
          title: 'ROAS by Channel',
          unit: 'x',
          data: [
            { label: 'Icebreaker', value: 4.8 },
            { label: 'LinkedIn', value: 3.6 },
          ],
        }),
        '```',
      ].join('\n'),
    },
  ],
};

describe('Bidirectional Maya ↔ Autopilot Bridge & Dispatch Gateway', () => {
  it('maintains 1:1 parity across TypeScript Maya app and JS Website Autopilot bridge', () => {
    expect(TS_SYNC_CHANNEL).toBe(JS_SYNC_CHANNEL);
    expect(TS_DRIPS.map((d) => d.id)).toEqual(JS_DRIPS.map((d: any) => d.id));
    expect(TS_DRIPS).toHaveLength(4);
  });

  it('builds safe UTM attribution URLs preserving existing query params', () => {
    const outTs = tsBuildUtm('https://sentaient.com/clip?c=abc123', {
      source: 'Icebreaker App',
      medium: 'drip_social',
      campaign: 'Q4 Launch!',
      content: 'variant_a',
    });
    const outJs = (jsBuildUtm as any)('https://sentaient.com/clip?c=abc123', {
      source: 'Icebreaker App',
      medium: 'drip_social',
      campaign: 'Q4 Launch!',
      content: 'variant_a',
    });
    expect(outTs).toBe(outJs);
    const parsed = new URL(outTs);
    expect(parsed.searchParams.get('c')).toBe('abc123');
    expect(parsed.searchParams.get('utm_source')).toBe('icebreaker_app');
    expect(parsed.searchParams.get('utm_campaign')).toBe('q4_launch');

    expect(tsBuildUtm('javascript:alert(1)')).toBe('https://sentaient.com');
  });

  it('generates a 3-Variant A/B pack (9:16 + 16:9 + 1:1) preserving visual inserts and drip schedules', () => {
    const baseProj = compileConversationToAutoEditedProject(SAMPLE_CONV, {
      selectedMessageIndices: [0, 1],
      aestheticId: 'cyber_keynote',
    });
    const tsPack = tsBuildAbPack(baseProj, { roleId: 'spokesperson', brandName: 'sentAIent' });
    const jsPack = (jsBuildAbPack as any)(baseProj, { roleId: 'spokesperson', brandName: 'sentAIent' });

    expect(tsPack).toHaveLength(3);
    expect(jsPack).toHaveLength(3);
    expect(tsPack.map((v) => v.aspectRatio)).toEqual(['9:16', '16:9', '1:1']);
    expect(tsPack[0].project.visualInserts?.length).toBeGreaterThanOrEqual(1);
    expect(tsPack[1].exportPackage.emailHtml).toContain('utm_source=linkedin');

    const scheduleTs = tsBuildDrip(baseProj, 'omnichannel_launch_pack', {
      scheduledAt: '2026-12-15T12:00:00.000Z',
    });
    const scheduleJs = (jsBuildDrip as any)(baseProj, 'omnichannel_launch_pack', {
      scheduledAt: '2026-12-15T12:00:00.000Z',
    });
    expect(scheduleTs.steps).toHaveLength(5);
    expect(scheduleJs.steps.map((s: any) => s.scheduledAtIso)).toEqual(
      scheduleTs.steps.map((s) => s.scheduledAtIso)
    );
  });

  it('validates & processes campaigns in netlify/functions/autopilot-dispatch.js and client dispatch', async () => {
    const statusRes = await autopilotDispatchHandler.handler({ httpMethod: 'GET', headers: {} });
    expect(statusRes.statusCode).toBe(200);
    const statusBody = JSON.parse(statusRes.body);
    expect(statusBody.ok).toBe(true);
    expect(statusBody.supportedDripPresets).toContain('b2b_authority_funnel');

    const badRes = await autopilotDispatchHandler.handler({
      httpMethod: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ campaignTitle: '' }),
    });
    expect(badRes.statusCode).toBe(400);

    const internalBlockedRes = await autopilotDispatchHandler.handler({
      httpMethod: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        campaignTitle: 'Q4 SentAIent Blitz',
        brandName: 'sentAIent',
        dripPresetId: 'b2b_authority_funnel',
        platforms: ['icebreaker', 'linkedin'],
        variants: [{ title: 'Variant A', aspectRatio: '9:16' }],
        scheduleSteps: [{ stepNumber: 1, dayOffset: 0, channel: 'social_video' }],
        utmBaseUrl: 'https://sentaient.com/clip?c=1',
      }),
    });
    expect(internalBlockedRes.statusCode).toBe(403);
    const internalBlockedBody = JSON.parse(internalBlockedRes.body);
    expect(internalBlockedBody.adminRequired).toBe(true);

    const postRes = await autopilotDispatchHandler.handler({
      httpMethod: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        campaignTitle: 'Q4 Treasury Blitz',
        brandName: 'Acme Studio',
        dripPresetId: 'b2b_authority_funnel',
        platforms: ['icebreaker', 'linkedin'],
        variants: [{ title: 'Variant A', aspectRatio: '9:16' }],
        scheduleSteps: [{ stepNumber: 1, dayOffset: 0, channel: 'social_video' }],
        utmBaseUrl: 'https://sentaient.com/clip?c=1',
      }),
    });
    expect(postRes.statusCode).toBe(200);
    const postBody = JSON.parse(postRes.body);
    expect(postBody.ok).toBe(true);
    expect(postBody.queuedVariants).toBe(1);
    expect(postBody.scheduledStepsCount).toBe(1);

    // Offline client dispatch test
    const baseProj = compileConversationToAutoEditedProject(SAMPLE_CONV);
    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline')) as any;
    try {
      const tsOut = await tsDispatch({
        project: baseProj,
        dripPresetId: 'flash_social_blitz',
        includeAbVariants: true,
        explicitOrigin: 'https://sentaient.com',
      });
      const jsOut = await (jsDispatch as any)({
        project: baseProj,
        dripPresetId: 'flash_social_blitz',
        includeAbVariants: true,
        explicitOrigin: 'https://sentaient.com',
      });
      expect(tsOut.queuedVariants).toBe(3);
      expect(jsOut.queuedVariants).toBe(3);
      expect(tsOut.dripSchedule.steps).toHaveLength(3);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
