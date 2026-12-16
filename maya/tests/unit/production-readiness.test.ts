import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildUserDataExportBundle } from '@/lib/gdpr-export';
import { submitAiContentReport } from '@/lib/content-moderation';
import { getTextDirection, isRtlLocale, tLocale } from '@/lib/i18n-rtl';
import { getAppIntegrityHeaders } from '@/lib/app-integrity';
import { trackConversionEvent } from '@/lib/analytics-attribution';
import { saveDailyCheckIn, computeMoodTrendSummary } from '@/lib/daily-rituals';
import { saveMemory, deleteMemoryById, wipeAllMemoriesLocalAndCloud, loadMemories } from '@/lib/companion-memory';

describe('Production Distribution & Store Readiness', () => {
  it('supports GDPR user data export bundle', () => {
    const bundle = buildUserDataExportBundle('user_123');
    expect(bundle.schemaVersion).toBe('1.0');
    expect(bundle.userId).toBe('user_123');
    expect(bundle.exportedAt).toBeTruthy();
  });

  it('records AI content moderation reports gracefully even offline', async () => {
    const report = await submitAiContentReport({
      messageId: 'msg_test_1',
      reason: 'inappropriate_or_nsfw',
      excerpt: 'sample response',
    });
    expect(report.id).toContain('rep_');
    expect(report.messageId).toBe('msg_test_1');
  });

  it('supports multi-locale i18n and RTL direction detection', () => {
    expect(isRtlLocale('ar')).toBe(true);
    expect(isRtlLocale('ar-AE')).toBe(true);
    expect(getTextDirection('ar')).toBe('rtl');
    expect(getTextDirection('vi')).toBe('ltr');
    expect(tLocale('vi', 'reportAi')).toBe('Báo cáo nội dung AI');
    expect(tLocale('ar', 'exportData')).toBe('تصدير بياناتي');
  });

  it('builds app integrity attestation headers and tracks conversion events', async () => {
    const headers = await getAppIntegrityHeaders();
    expect(headers['X-App-Platform']).toBeTruthy();
    const evt = trackConversionEvent('signup_completed', { method: 'apple' });
    expect(evt.event).toBe('signup_completed');
  });

  it('includes required Apple, Google Play, Legal, Marketing, and RLS files', () => {
    const root = process.cwd();
    const required = [
      'ios/App/App/Info.plist',
      'android/app/build.gradle',
      'public/.well-known/apple-app-site-association',
      'public/.well-known/assetlinks.json',
      'public/robots.txt',
      'public/llms.txt',
      'public/_headers',
      'public/privacy.html',
      'public/terms.html',
      'public/delete-account.html',
      'APP_STORE_REVIEW_NOTES.md',
      'PLAY_STORE_DATA_SAFETY.md',
      'supabase/migrations/20261126_rls_and_gdpr.sql',
      'scripts/adversarial-review-rig.mjs',
    ];
    for (const rel of required) {
      expect(fs.existsSync(path.join(root, rel))).toBe(true);
    }
    const plist = fs.readFileSync(path.join(root, 'ios/App/App/Info.plist'), 'utf8');
    expect(plist).toContain('ITSAppUsesNonExemptEncryption');
    const gradle = fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8');
    expect(gradle).toContain('useLegacyPackaging = false');

    expect(fs.existsSync(path.join(root, 'fastlane/Fastfile'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'supabase/policies.sql'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'scripts/policy-radar.mjs'))).toBe(true);
    expect(fs.existsSync(path.join(root, '.github/workflows/policy-radar.yml'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'Dockerfile'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'docker-compose.yml'))).toBe(false);

    const robots = fs.readFileSync(path.join(root, 'public/robots.txt'), 'utf8');
    expect(robots).toContain('GPTBot');
    expect(robots).toContain('ClaudeBot');
  });

  it('supports daily check-in rituals, mood trends, and transparent memory inspector wipe', async () => {
    const entry = saveDailyCheckIn({
      ritualPeriod: 'morning',
      moodScore: 5,
      moodLabel: 'Phenomenal',
      prompt: 'What is one thing you want to feel proud of by tonight?',
      journalText: 'Shipping Maya cleanly!',
    });
    const summary = computeMoodTrendSummary([entry]);
    expect(summary.averageMood).toBe(5);

    const mem = saveMemory({
      userId: 'test-mem-user',
      category: 'goal',
      content: 'Speak Japanese fluently',
      importance: 5,
      tags: ['japanese'],
    });
    expect(deleteMemoryById(mem.id, 'test-mem-user').length).toBe(0);
    await wipeAllMemoriesLocalAndCloud('test-mem-user');
    expect(loadMemories('test-mem-user').length).toBe(0);
  });
});
