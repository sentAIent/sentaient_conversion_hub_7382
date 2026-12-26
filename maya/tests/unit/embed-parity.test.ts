import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { AVATAR_PRESET_OPTIONS } from '@/lib/avatar-presets';
import {
  CONCIERGE_FEATURE_METADATA,
  CONCIERGE_ROLE_PRESETS,
  DEFAULT_CONCIERGE_CONFIG,
  DEFAULT_EXTERNAL_CLIENT_FEATURES,
  buildEmbedPreviewUrl,
  generateEmbedSnippet,
} from '@/lib/web-concierge';
import {
  EXTERNAL_CLIENT_DEFAULT_FEATURES,
  MAYA_FEATURE_DEFINITIONS,
  SENTAIENT_SITE_DEFAULT_FEATURES,
  SPECIALIZED_CLIENT_ROLES,
  decodeEmbedConfig,
} from '../../../src/services/mayaWidgetConfig.js';

describe('sentAIent Website, Maya Studio & Embeddable Chatbot 1:1 Parity', () => {
  it('keeps all 24 embed feature flags & external defaults synchronized across Maya Studio and sentAIent.com', () => {
    const mayaKeys = CONCIERGE_FEATURE_METADATA.map((f) => f.key).sort();
    const websiteKeys = MAYA_FEATURE_DEFINITIONS.map((f) => f.key).sort();
    expect(mayaKeys).toEqual(websiteKeys);
    expect(mayaKeys).toHaveLength(24);

    for (const requiredKey of [
      'expressionControls',
      'fourVoiceCouncil',
      'clipRecorder',
      'adminIntegrations',
      'personalityEvaluation',
      'conversationHistory',
      'contentStudio',
      'translation',
      'languageLearning',
    ]) {
      expect(mayaKeys).toContain(requiredKey);
    }

    expect(DEFAULT_EXTERNAL_CLIENT_FEATURES).toEqual(EXTERNAL_CLIENT_DEFAULT_FEATURES);
    expect(DEFAULT_EXTERNAL_CLIENT_FEATURES.expressionControls).toBe(true);
    expect(DEFAULT_EXTERNAL_CLIENT_FEATURES.fourVoiceCouncil).toBe(false);
    expect(SENTAIENT_SITE_DEFAULT_FEATURES.expressionControls).toBe(true);
    expect(SENTAIENT_SITE_DEFAULT_FEATURES.fourVoiceCouncil).toBe(true);
    expect(SENTAIENT_SITE_DEFAULT_FEATURES.clipRecorder).toBe(true);

    expect(CONCIERGE_ROLE_PRESETS.map((r) => r.id)).toEqual(
      SPECIALIZED_CLIENT_ROLES.map((r) => r.id)
    );
  });

  it('keeps root public/maya-concierge.js and maya/public/maya-concierge.js byte-for-byte identical with dynamic resize', () => {
    const rootLoader = fs.readFileSync(
      path.resolve(process.cwd(), '../public/maya-concierge.js'),
      'utf8'
    );
    const mayaLoader = fs.readFileSync(
      path.resolve(process.cwd(), 'public/maya-concierge.js'),
      'utf8'
    );

    expect(rootLoader).toBe(mayaLoader);
    expect(rootLoader).toContain("iframe.title = siteName + ' 3D AI Concierge'");
    expect(rootLoader).toContain('fullscreen');
    expect(rootLoader).toContain("ev.data.type === 'maya:resize'");
    expect(rootLoader).toContain("ev.data.type === 'maya:close'");
    expect(rootLoader).toContain("type: 'maya:update-config'");
  });

  it('maintains 1:1 avatar IDs, full titles, genders, and voices between Maya Studio and sentAIent.com', () => {
    const engineSrc = fs.readFileSync(
      path.resolve(process.cwd(), '../src/services/mayaEngine.js'),
      'utf8'
    );
    const match = engineSrc.match(/export const MAYA_AVATAR_PRESETS = (\[[\s\S]*?\n\]);/);
    expect(match).toBeTruthy();

    const websitePresets = Function(`"use strict"; return (${match![1]});`)() as Array<{
      id: string;
      name: string;
      gender: string;
      defaultVoice: string;
    }>;

    expect(websitePresets).toHaveLength(AVATAR_PRESET_OPTIONS.length);
    for (const mayaAv of AVATAR_PRESET_OPTIONS) {
      const siteAv = websitePresets.find((a) => a.id === mayaAv.id);
      expect(siteAv, `Missing avatar ${mayaAv.id} in sentAIent mayaEngine.js`).toBeTruthy();
      if (mayaAv.id.startsWith('/avatars/enterprise/') || mayaAv.id === 'procedural://sovereign-monolith') {
        expect(siteAv!.name).toBe(mayaAv.name);
      } else {
        expect(siteAv!.name.length).toBeGreaterThan(2);
      }
      expect(siteAv!.gender).toBe(mayaAv.gender);
      expect(siteAv!.defaultVoice).toBe(mayaAv.defaultVoice);
      expect((siteAv as any).thumbnailUrl).toBe(mayaAv.thumbnailUrl);
    }
  });

  it('round-trips Maya Web Concierge snippet & preview URL into decoded embed widget config with framing and council roster', () => {
    const customCouncil = [
      '/avatars/enterprise/business-male-ceo.glb',
      '/avatars/enterprise/business-female-01.glb',
      '/avatars/enterprise/business-male-04.glb',
      '/avatars/enterprise/business-female-05.glb',
    ];
    const cfg = {
      ...DEFAULT_CONCIERGE_CONFIG,
      siteName: 'Apex Holdings',
      avatarPresetId: '/avatars/enterprise/business-male-ceo.glb',
      framing: 'full' as const,
      councilAvatars: customCouncil,
      features: {
        ...DEFAULT_EXTERNAL_CLIENT_FEATURES,
        expressionControls: true,
        fourVoiceCouncil: true,
        clipRecorder: true,
        adminIntegrations: true,
      },
    };

    const previewUrl = buildEmbedPreviewUrl(cfg, 'https://sentaient.com');
    const snippet = generateEmbedSnippet(cfg, 'https://sentaient.com');
    expect(snippet).toContain('https://sentaient.com/maya-concierge.js');

    const configParam = previewUrl.split('config=')[1];
    expect(configParam).toBeTruthy();
    const decoded = decodeEmbedConfig(configParam)!;
    expect(decoded).toBeTruthy();
    expect(decoded.siteName).toBe('Apex Holdings');
    expect(decoded.avatarUrl).toBe('/avatars/enterprise/business-male-ceo.glb');
    expect(decoded.framing).toBe('full');
    expect(decoded.councilAvatars).toEqual(customCouncil);
    const decodedFeatures = decoded.features as Record<string, boolean>;
    expect(decodedFeatures.expressionControls).toBe(true);
    expect(decodedFeatures.fourVoiceCouncil).toBe(true);
    expect(decodedFeatures.clipRecorder).toBe(true);
    expect(decodedFeatures.adminIntegrations).toBe(true);
  });

  it('supports expanded avatar, council, clip, and framing query params in MayaEmbedPage.jsx', () => {
    const embedPageSrc = fs.readFileSync(
      path.resolve(process.cwd(), '../src/pages/MayaEmbedPage.jsx'),
      'utf8'
    );
    for (const expectedParam of [
      "params.get('framing')",
      "params.get('councilAvatars')",
      "params.has('clipRecorder')",
      "params.has('fourVoiceCouncil')",
      "params.has('expressionControls')",
      "params.has('workflows')",
      "params.has('adminIntegrations')",
    ]) {
      expect(embedPageSrc).toContain(expectedParam);
    }
  });
});
