import { describe, it, expect, beforeEach } from 'vitest';
import {
  AUTOPILOT_CAMPAIGN_QUEUE_STORAGE_KEY,
  AUTOPILOT_PENDING_CLIP_STORAGE_KEY,
  AVATAR_TALENT_ROLES,
  CLIP_CHANNEL_PROFILES,
  CLIP_LIBRARY_TONE_PREFS_STORAGE_KEY,
  CLIP_SCRIPT_CATEGORIES,
  CLIP_SCRIPT_LIBRARY,
  applyGlobalToneToAllTemplates,
  buildChannelExportPackage,
  consumeAutopilotPendingClip,
  deleteAutopilotCampaignItem,
  enqueueAutopilotAvatarCampaign,
  estimateScriptMetrics,
  generateAbHookVariants,
  getChannelProfileById,
  getTalentRoleById,
  hydrateScriptTemplate,
  loadAutopilotCampaignQueue,
  loadLibraryTonePreferences,
  peekAutopilotPendingClip,
  renderTemplateWithTone,
  resolveTemplateEffectiveTone,
  saveLibraryTonePreferences,
  searchScriptLibrary,
  stageClipForAutopilot,
  updateAutopilotCampaignStatus,
} from '@/lib/clip-studio-library';
import { createClipProject } from '@/lib/avatar-clip-studio';

describe('Clip Studio Library, AI Talent Roles, Channels & Autopilot Integration', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as Record<string, unknown>).window = {
      location: { origin: 'https://sentaient.com' },
      localStorage: {
        getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => {
          store.clear();
        },
      },
    };
  });

  it('provides 10 AI talent roles, 12 channels, 12 scenarios, and 64+ unique conversational scripts', () => {
    expect(AVATAR_TALENT_ROLES).toHaveLength(10);
    expect(CLIP_CHANNEL_PROFILES).toHaveLength(12);
    expect(CLIP_SCRIPT_CATEGORIES).toHaveLength(12);
    expect(CLIP_SCRIPT_LIBRARY.length).toBeGreaterThanOrEqual(64);

    const ids = new Set(CLIP_SCRIPT_LIBRARY.map((t) => t.id));
    expect(ids.size).toBe(CLIP_SCRIPT_LIBRARY.length);

    // Every category has multiple ready scripts
    for (const cat of CLIP_SCRIPT_CATEGORIES) {
      const catMatches = searchScriptLibrary({ categoryId: cat.id });
      expect(catMatches.length).toBeGreaterThanOrEqual(5);
    }

    // Zero unresolved template placeholders after hydration
    for (const tpl of CLIP_SCRIPT_LIBRARY) {
      const hydrated = hydrateScriptTemplate(tpl.script, {
        brand: 'AcmeAI',
        product: 'GrowthBot',
        recipient: 'Jordan',
        sender: 'Maya',
        company: 'Northstar',
        offer: '20% off annual',
        cta: 'click below',
        occasion: 'Annual Gala',
        milestone: '10k customers',
      });
      expect(hydrated).not.toContain('{{');
      expect(hydrated).not.toContain('}}');
      expect(hydrated.length).toBeGreaterThan(30);
    }
  });

  it('finds scenario scripts across business, holidays, birthdays, new baby, graduation, recognition, reddit & SMS', () => {
    expect(searchScriptLibrary({ query: 'new baby birth' }).length).toBeGreaterThanOrEqual(1);
    expect(searchScriptLibrary({ query: 'high school graduation' }).length).toBeGreaterThanOrEqual(1);
    expect(searchScriptLibrary({ query: 'birthday' }).length).toBeGreaterThanOrEqual(4);
    expect(searchScriptLibrary({ query: 'holiday' }).length).toBeGreaterThanOrEqual(4);
    expect(searchScriptLibrary({ query: 'promotion' }).length).toBeGreaterThanOrEqual(1);
    expect(searchScriptLibrary({ query: 'reddit' }).length).toBeGreaterThanOrEqual(1);
    expect(searchScriptLibrary({ query: 'ugc' }).length).toBeGreaterThanOrEqual(2);
    expect(searchScriptLibrary({ channelId: 'sms_mms' }).length).toBeGreaterThanOrEqual(5);
    expect(searchScriptLibrary({ roleId: 'fashion_model' }).length).toBeGreaterThanOrEqual(2);
  });

  it('computes script pacing/hook metrics, generates 3 A/B hooks, and builds channel export packages', () => {
    const sample = '[wave, happy] Hey Jordan! Quick drop on our new GrowthBot launch — click below!';
    const metrics = estimateScriptMetrics(sample);
    expect(metrics.wordCount).toBe(12);
    expect(metrics.estimatedSec).toBeGreaterThan(2);
    expect(metrics.hasActionTags).toBe(true);
    expect(metrics.hookScore).toBeGreaterThanOrEqual(75);

    const hooks = generateAbHookVariants(sample, 'ugc_creator', {
      brand: 'AcmeAI',
      recipient: 'Jordan',
      product: 'GrowthBot',
    });
    expect(hooks).toHaveLength(3);
    expect(new Set(hooks.map((h) => h.script)).size).toBe(3);

    const personalHooks = generateAbHookVariants(sample, 'personal_concierge', { recipient: 'Alex' });
    expect(personalHooks).toHaveLength(3);
    expect(personalHooks[0].script).toContain('Alex');

    const proj = createClipProject({
      title: 'Q4 Launch Note',
      senderName: 'Maya',
      recipientName: 'Sam',
      brandName: 'sentAIent',
      ctaBannerText: 'Book Demo',
      script: sample,
      durationSec: 12,
    });
    const pkg = buildChannelExportPackage(proj, 'https://sentaient.com/clip?c=abc', 'email_video');
    expect(pkg.emailSubject).toContain('Q4 Launch Note');
    expect(pkg.emailHtml).toContain('Book Demo');
    expect(pkg.emailHtml).toContain('https://sentaient.com/clip?c=abc');
    expect(pkg.blogIframeHtml).toContain('<iframe');
    expect(pkg.websiteWidgetHtml).toContain('maya-widget.js');
    expect(pkg.redditMarkdown).toContain('https://sentaient.com/clip?c=abc');
    expect(pkg.smsText).toContain('https://sentaient.com/clip?c=abc');
  });

  it('stages pending clips and manages Autopilot Avatar Campaign Queue with full persistence', () => {
    const proj = createClipProject({
      title: 'Graduation Video Drop',
      script: 'Huge congrats on graduating!',
      avatarRole: 'personal_concierge',
      channelId: 'sms_mms',
      aspectRatio: '9:16',
    });

    stageClipForAutopilot({
      project: proj,
      roleId: 'personal_concierge',
      channelId: 'sms_mms',
      brand: 'sentAIent',
      campaignTitle: proj.title,
    });
    expect(window.localStorage.getItem(AUTOPILOT_PENDING_CLIP_STORAGE_KEY)).toBeTruthy();
    expect(peekAutopilotPendingClip()?.project.title).toBe('Graduation Video Drop');
    const consumed = consumeAutopilotPendingClip();
    expect(consumed?.project.title).toBe('Graduation Video Drop');
    expect(peekAutopilotPendingClip()).toBeNull();

    const q1 = enqueueAutopilotAvatarCampaign({
      status: 'scheduled',
      title: 'UGC Ad 1',
      brand: 'sentAIent',
      avatarName: 'Claire Beaumont',
      avatarUrl: '/avatars/claire.glb',
      roleId: 'ugc_creator',
      channelId: 'paid_ad',
      aspectRatio: '9:16',
      script: 'Wait — check this out!',
      emailSubject: 'UGC Ad 1',
      shareUrl: 'https://sentaient.com/clip?c=xyz',
      hasVideoBlob: true,
      projectSnapshot: proj,
    });
    expect(q1).toHaveLength(1);
    expect(window.localStorage.getItem(AUTOPILOT_CAMPAIGN_QUEUE_STORAGE_KEY)).toBeTruthy();

    const updated = updateAutopilotCampaignStatus(q1[0].id, 'published');
    expect(updated[0].status).toBe('published');
    expect(loadAutopilotCampaignQueue()[0].status).toBe('published');

    const afterDel = deleteAutopilotCampaignItem(q1[0].id);
    expect(afterDel).toHaveLength(0);
  });

  it('maintains 1:1 parity across Maya TS, sentAIent Widget JS, and Autopilot TS libraries', async () => {
    const jsLib: any = await import('../../../src/services/clipStudioLibrary.js');
    const autopilotLib = await import('../../../autopilot/lib/clip-studio-library');

    expect(jsLib.AVATAR_TALENT_ROLES).toHaveLength(AVATAR_TALENT_ROLES.length);
    expect(jsLib.CLIP_CHANNEL_PROFILES).toHaveLength(CLIP_CHANNEL_PROFILES.length);
    expect(jsLib.CLIP_SCRIPT_CATEGORIES).toHaveLength(CLIP_SCRIPT_CATEGORIES.length);
    expect(jsLib.CLIP_SCRIPT_LIBRARY).toHaveLength(CLIP_SCRIPT_LIBRARY.length);

    expect(autopilotLib.AVATAR_TALENT_ROLES).toHaveLength(AVATAR_TALENT_ROLES.length);
    expect(autopilotLib.CLIP_CHANNEL_PROFILES).toHaveLength(CLIP_CHANNEL_PROFILES.length);
    expect(autopilotLib.CLIP_SCRIPT_LIBRARY).toHaveLength(CLIP_SCRIPT_LIBRARY.length);

    expect(getTalentRoleById('ugc_creator').label).toBe(jsLib.getTalentRoleById('ugc_creator').label);
    expect(getChannelProfileById('reddit_post').label).toBe(jsLib.getChannelProfileById('reddit_post').label);
    expect(jsLib.searchScriptLibrary({ query: 'baby' }).length).toBe(
      searchScriptLibrary({ query: 'baby' }).length
    );
  });

  it('adjusts all library templates at once, supports per-template overrides & persistence, and maintains TS/JS parity', async () => {
    const mergeVars = {
      brand: 'sentAIent',
      recipient: 'Jordan',
      sender: 'Victoria Vance',
      product: 'Conversion Hub',
      cta: 'Reply to book a walkthrough',
    };

    const firstId = CLIP_SCRIPT_LIBRARY[0].id;
    const secondId = CLIP_SCRIPT_LIBRARY[1].id;

    // Persist preferences cleanly
    const saved = saveLibraryTonePreferences({
      globalTone: 'executive',
      templateOverrides: { [firstId]: 'playful' },
    });
    expect(saved.globalTone).toBe('executive');
    expect(saved.templateOverrides[firstId]).toBe('playful');
    expect(window.localStorage.getItem(CLIP_LIBRARY_TONE_PREFS_STORAGE_KEY)).toBeTruthy();

    const reloaded = loadLibraryTonePreferences();
    expect(reloaded.globalTone).toBe('executive');
    expect(reloaded.templateOverrides[firstId]).toBe('playful');

    expect(resolveTemplateEffectiveTone(firstId, reloaded)).toEqual({
      toneId: 'playful',
      source: 'individual',
    });
    expect(resolveTemplateEffectiveTone(secondId, reloaded)).toEqual({
      toneId: 'executive',
      source: 'global',
    });

    // Apply global tone + individual override across all templates at once
    const bulkRendered = applyGlobalToneToAllTemplates(
      CLIP_SCRIPT_LIBRARY,
      mergeVars,
      'executive',
      { [firstId]: 'playful' }
    );
    expect(Object.keys(bulkRendered)).toHaveLength(CLIP_SCRIPT_LIBRARY.length);
    expect(bulkRendered[firstId].toneId).toBe('playful');
    expect(bulkRendered[secondId].toneId).toBe('executive');

    for (const rendered of Object.values(bulkRendered)) {
      expect(rendered.script).not.toMatch(/\{\{[^}]+\}\}/);
      expect(rendered.emailSubject).not.toMatch(/\{\{[^}]+\}\}/);
      expect(rendered.metrics.wordCount).toBeGreaterThan(0);
    }

    const hooksExec = generateAbHookVariants(bulkRendered[secondId].baseScript, 'spokesperson', mergeVars, 'executive');
    expect(hooksExec).toHaveLength(3);

    const jsLib: any = await import('../../../src/services/clipStudioLibrary.js');
    const jsRendered = jsLib.applyGlobalToneToAllTemplates(
      jsLib.CLIP_SCRIPT_LIBRARY,
      mergeVars,
      'executive',
      { [firstId]: 'playful' }
    );
    expect(Object.keys(jsRendered)).toHaveLength(CLIP_SCRIPT_LIBRARY.length);
    expect(jsRendered[firstId].script).toBe(bulkRendered[firstId].script);
    expect(jsRendered[secondId].script).toBe(bulkRendered[secondId].script);
    expect(jsLib.renderTemplateWithTone(jsLib.CLIP_SCRIPT_LIBRARY[1], mergeVars, 'luxury').emailSubject).toBe(
      renderTemplateWithTone(CLIP_SCRIPT_LIBRARY[1], mergeVars, 'luxury').emailSubject
    );
  });
});
