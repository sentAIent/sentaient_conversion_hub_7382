import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  DIRECTOR_STYLE_PRESETS,
  DOMAIN_TERMINOLOGY_GLOSSARY,
  compileBlueprintToClipProject,
  deleteSmartPlaylist,
  detectContentGapsFromConversations,
  enrichClipWithCatalogMeta,
  evaluateSmartPlaylist,
  expandQueryTerms,
  extractKeywordsAndTerminology,
  generateClipSummary,
  generateDirectedBlueprint,
  generateDirectedSeries,
  loadSmartPlaylists,
  saveBlueprintToClipVaultAndAutopilot,
  saveEnrichedClipToInbox,
  saveSmartPlaylist,
  searchUnifiedContentVault,
  syncBlueprintPronunciations,
  updateClipCatalogMetadata,
} from '@/lib/clip-catalog-director';
import {
  CLIP_INBOX_STORAGE_KEY,
  createClipProject,
  loadSavedClips,
} from '@/lib/avatar-clip-studio';
import { loadAutopilotCampaignQueue } from '@/lib/clip-studio-library';
import { loadStoredPronunciations } from '@/lib/pronunciation';
import * as widgetDirector from '../../../src/services/mayaClipCatalogDirector.js';
import {
  APP_FEATURE_BRIEFINGS,
  getAppFeatureBriefing,
} from '../../../src/services/mayaEngine.js';

const PRONUNCIATION_KEY = 'sentaient_maya_pronunciations_v1';

const storageMap = new Map<string, string>();
const memStorage = {
  getItem: (k: string) => (storageMap.has(k) ? storageMap.get(k)! : null),
  setItem: (k: string, v: string) => {
    storageMap.set(k, String(v));
  },
  removeItem: (k: string) => {
    storageMap.delete(k);
  },
  clear: () => {
    storageMap.clear();
  },
  get length() {
    return storageMap.size;
  },
  key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
};

describe('Smart Clip Vault, Keyword/Terminology Search & Zero-Gap AI Director', () => {
  beforeEach(() => {
    storageMap.clear();
    (globalThis as Record<string, unknown>).window = { localStorage: memStorage };
    (globalThis as Record<string, unknown>).localStorage = memStorage;
  });

  it('extracts domain terminology and expands query synonyms', () => {
    const text =
      'Our SaaS workflow cuts customer acquisition ROI payback under 60 days while enforcing zero-trust HIPAA and SOC2 governance with lower CAPEX.';
    const { keywords, terminology, terminologyDetails } = extractKeywordsAndTerminology(text, {
      title: 'SaaS ROI Launch',
    });
    expect(terminology).toContain('SaaS');
    expect(terminology).toContain('ROI');
    expect(terminology).toContain('HIPAA');
    expect(terminology).toContain('SOC2');
    expect(terminology).toContain('CAPEX');
    expect(terminologyDetails.length).toBeGreaterThanOrEqual(5);
    expect(keywords.length).toBeGreaterThanOrEqual(5);

    const expanded = expandQueryTerms('capex');
    expect(expanded).toContain('capex');
    expect(expanded).toContain('capital expenditure');
    expect(DOMAIN_TERMINOLOGY_GLOSSARY.length).toBeGreaterThanOrEqual(10);
  });

  it('generates structured summaries (oneLiner, synopsis, takeaways) and enriches saved clips', () => {
    const rawClip = createClipProject({
      title: 'Contango Basis Arbitrage Walkthrough',
      script:
        'Today we walk through automated contango curve execution. First, monitor term structure spread velocity in real time. Second, sync fills straight into Liquid GAAP ledgers for tax-loss harvesting.',
      aspectRatio: '16:9',
    });

    const summary = generateClipSummary({ title: rawClip.title, script: rawClip.script });
    expect(summary.oneLiner.length).toBeGreaterThan(10);
    expect(summary.synopsis.length).toBeGreaterThan(20);
    expect(summary.takeaways.length).toBeGreaterThanOrEqual(1);

    const saved = saveEnrichedClipToInbox(rawClip);
    expect(saved.length).toBe(1);
    expect(saved[0].keywords?.length).toBeGreaterThan(2);
    expect(saved[0].terminology).toContain('GAAP');
    expect(saved[0].oneLiner).toBeTruthy();

    // Verify manual tag updates persist in localStorage
    const updated = updateClipCatalogMetadata(rawClip.id, {
      keywords: [...(saved[0].keywords || []), 'custom-quant-tag'],
    });
    expect(updated[0].keywords).toContain('custom-quant-tag');
    const reloaded = loadSavedClips();
    expect(reloaded[0].keywords).toContain('custom-quant-tag');
  });

  it('searches across recorded clips, Autopilot queue, conversations, and templates with hasGap detection', () => {
    const clip = createClipProject({
      title: 'HIPAA Zero-Trust Onboarding',
      script: 'Learn how our HIPAA compliant LightSpeed edge keeps healthcare SaaS pipelines encrypted end-to-end.',
    });
    saveEnrichedClipToInbox(clip);

    const hitRes = searchUnifiedContentVault('HIPAA', { includeTemplates: false, conversations: [] });
    expect(hitRes.totalMatches).toBeGreaterThanOrEqual(1);
    expect(hitRes.videoItems.length).toBeGreaterThanOrEqual(1);
    expect(hitRes.hasGap).toBe(false);
    expect(hitRes.items[0].title).toContain('HIPAA');

    const missRes = searchUnifiedContentVault('Quantum Photonic Underwater Basketweaving XYZ', {
      includeTemplates: true,
      conversations: [],
    });
    expect(missRes.videoItems.length).toBe(0);
    expect(missRes.hasGap).toBe(true);
  });

  it('generates full Zero-Gap AI Director blueprints (6 styles), 3-part mini-series, and syncs pronunciations', () => {
    expect(DIRECTOR_STYLE_PRESETS.length).toBe(6);

    for (const style of DIRECTOR_STYLE_PRESETS) {
      const bp = generateDirectedBlueprint('CAPEX Tax-Loss Harvesting', {
        stylePreset: style.id,
        toneId: 'executive',
        brandName: 'sentAIent',
      });
      expect(bp.stylePreset.id).toBe(style.id);
      expect(bp.beats.length).toBeGreaterThanOrEqual(3);
      expect(bp.script.length).toBeGreaterThan(40);
      expect(bp.cameraPlan.shotProgression.length).toBeGreaterThan(5);
      expect(bp.castingPlan.recommendedOutfitLabel.length).toBeGreaterThan(5);
      expect(bp.terminology).toContain('CAPEX');

      const compiled = compileBlueprintToClipProject(bp);
      expect(compiled.actions.length).toBeGreaterThanOrEqual(3);
      expect(compiled.subtitles.length).toBeGreaterThanOrEqual(3);
      expect(compiled.emojis.length).toBeGreaterThanOrEqual(3);
      expect(compiled.keywords?.length).toBeGreaterThan(2);
    }

    const series = generateDirectedSeries('Sphinx Commercial Real Estate CAPEX', {
      toneId: 'casual',
      brandName: 'sentAIent',
    });
    expect(series.length).toBe(3);
    expect(series.map((s) => s.cameraPlan.aspectRatio)).toEqual(['9:16', '16:9', '1:1']);

    // Save to Vault + Autopilot and sync pronunciation rules
    const { project, queue } = saveBlueprintToClipVaultAndAutopilot(series[0], {
      brandName: 'sentAIent',
    });
    expect(project.savedToAutopilotAt).toBeTruthy();
    expect(loadSavedClips().some((c) => c.id === project.id)).toBe(true);
    expect(loadAutopilotCampaignQueue().length).toBe(queue.length);
    expect(queue.some((q) => q.title === series[0].title)).toBe(true);

    const addedPron = syncBlueprintPronunciations(series[0].pronunciationRules);
    expect(addedPron).toBeGreaterThanOrEqual(1);
    expect(loadStoredPronunciations().rules.length).toBeGreaterThan(0);
    expect(window.localStorage.getItem(CLIP_INBOX_STORAGE_KEY)).toBeTruthy();
    expect(window.localStorage.getItem(PRONUNCIATION_KEY)).toBeTruthy();
  });

  it('detects unfilmed topics via Gap Radar and evaluates Smart Living Playlists', () => {
    const convs = [
      {
        id: 'conv_gap_1',
        title: 'Cross-Border Settlement & Liquidity Velocity',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [
          {
            role: 'user' as const,
            content: 'How does settlement velocity improve multi-currency treasury settlement velocity?',
          },
          {
            role: 'assistant' as const,
            content: 'Treasury settlement velocity automates liquidity sweeping across institutional accounts.',
          },
        ],
      },
    ];

    const gaps = detectContentGapsFromConversations(convs, []);
    expect(gaps.length).toBeGreaterThan(0);
    expect(gaps.some((g) => /settlement|velocity|treasury/i.test(g.topic))).toBe(true);

    saveEnrichedClipToInbox(
      createClipProject({
        title: 'Treasury Settlement Velocity Explainer',
        script: 'Treasury settlement velocity automates real-time liquidity.',
      })
    );
    const updatedPlaylists = saveSmartPlaylist('Settlement Clips', 'settlement velocity');
    const customPl = updatedPlaylists.find((p) => p.name === 'Settlement Clips')!;
    expect(customPl).toBeDefined();
    expect(loadSmartPlaylists().length).toBeGreaterThanOrEqual(1);

    const matched = evaluateSmartPlaylist(customPl, { conversations: convs });
    expect(matched.items.length).toBeGreaterThanOrEqual(1);

    const afterDelete = deleteSmartPlaylist(customPl.id);
    expect(afterDelete.some((p) => p.id === customPl.id)).toBe(false);
  });

  it('maintains 1:1 API and behavior parity with src/services/mayaClipCatalogDirector.js', () => {
    expect(widgetDirector.DIRECTOR_STYLE_PRESETS.length).toBe(DIRECTOR_STYLE_PRESETS.length);
    const tsBp = generateDirectedBlueprint('Embedded SaaS Security');
    const jsBp = widgetDirector.generateDirectedBlueprint('Embedded SaaS Security');
    expect(jsBp.beats.length).toBe(tsBp.beats.length);
    expect(jsBp.cameraPlan.aspectRatio).toBe(tsBp.cameraPlan.aspectRatio);
    expect(jsBp.keywords.length).toBe(tsBp.keywords.length);

    const jsProj = widgetDirector.compileBlueprintToClipProject(jsBp);
    expect(jsProj.actions.length).toBeGreaterThanOrEqual(3);
    expect(jsProj.emojis.length).toBeGreaterThanOrEqual(3);
    expect(widgetDirector.enrichClipWithCatalogMeta(jsProj).oneLiner).toBeTruthy();
  });

  it('equips sentAIent.com Maya with all 14 apps + sentAIent Hub and native Autopilot video-save tools', () => {
    const requiredApps = [
      'sphinx',
      'contango',
      'liquid',
      'legal',
      'autopilot',
      'pyramid',
      'matrix',
      'lightspeed',
      'fantasy',
      'mindwave',
      'elevate',
      'icebreaker',
      'interstellar',
      'maya',
      'sentaient',
    ];
    const briefings = APP_FEATURE_BRIEFINGS as Record<string, { id: string; summary: string }>;
    for (const id of requiredApps) {
      expect(briefings[id]).toBeDefined();
      expect(briefings[id].summary.length).toBeGreaterThan(30);
    }
    const autopilotBrief = getAppFeatureBriefing('autopilot');
    expect(autopilotBrief.text.toLowerCase()).toContain('autopilot');
    expect(autopilotBrief.text.toLowerCase()).toContain('video');

    const mayaAgentPath = path.resolve(process.cwd(), '../netlify/functions/maya-agent.js');
    const mayaAgentSrc = fs.readFileSync(mayaAgentPath, 'utf8');
    expect(mayaAgentSrc).toContain('save_video_to_autopilot');
    expect(mayaAgentSrc).toContain('/autopilot/studio');
    expect(mayaAgentSrc).toContain("'studio'");
  });
});
