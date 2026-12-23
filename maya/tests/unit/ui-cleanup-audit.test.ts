import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { WORKFLOW_MODES } from '@/components/chat-panel';

const rootDir = path.resolve(__dirname, '../../..');

function readRepoFile(rel: string): string {
  return fs.readFileSync(path.join(rootDir, rel), 'utf8');
}

function countVisibleRawCheckboxes(source: string): number {
  const matches = source.match(/<input\b[\s\S]*?\/>/g) || [];
  return matches
    .filter((tag) => /type=["']checkbox["']/.test(tag))
    .filter((tag) => !tag.includes('sr-only')).length;
}

describe('Chat & Avatar UI Cleanup Audit', () => {
  it('removes dead raw voice-transcript checkbox and duplicate Report button from chat-panel.tsx', () => {
    const src = readRepoFile('maya/src/components/chat-panel.tsx');
    expect(countVisibleRawCheckboxes(src)).toBe(0);
    expect(src).not.toContain('Save voice transcripts to chat history');
    expect(src).toContain('data-testid="maya-chat-apps-btn"');
    expect(src).toContain('data-testid="maya-chat-text-size-control"');
    expect(WORKFLOW_MODES.length).toBeGreaterThanOrEqual(3);
    // Ensure only a single Report AI Content button remains in the message footer
    const reportBtnCount = (src.match(/aria-label="Report AI Content"/g) || []).length;
    expect(reportBtnCount).toBe(1);
  });

  it('upgrades settings-panel.tsx Privacy & Data toggles to accessible pill switches', () => {
    const src = readRepoFile('maya/src/components/settings-panel.tsx');
    expect(src).toContain('Save Voice Transcripts to Chat History');
    expect(src).toContain('aria-label="Save Conversation History"');
    expect(src).toContain('aria-label="Save Voice Transcripts to Chat History"');
    expect(src).toContain('aria-label="Enable Emotion Tracking"');
    expect(src).not.toMatch(/className="w-5 h-5 rounded border-cyan-400\/30/);
  });

  it('removes raw checkboxes and duplicate avatar/studio controls from embedded Maya widget', () => {
    const widget = readRepoFile('src/components/ecosystem/AskMayaConcierge.jsx');
    const media = readRepoFile('src/components/ecosystem/MayaMediaControlsPanel.jsx');
    const studioSections = readRepoFile('src/components/ecosystem/MayaSettingsStudioSections.jsx');

    expect(countVisibleRawCheckboxes(widget)).toBe(0);
    expect(countVisibleRawCheckboxes(media)).toBe(0);
    expect(countVisibleRawCheckboxes(studioSections)).toBe(0);

    expect(widget).not.toContain('aria-label="Select Avatar Model"');
    const studioBtnCount = (widget.match(/data-testid="widget-content-studio-btn"/g) || []).length;
    expect(studioBtnCount).toBe(1);
    expect(widget).toContain('data-testid="maya-header-more-btn"');
    expect(widget).toContain('data-testid="maya-widget-text-size-control"');
    expect(widget).toContain('data-testid="maya-mi-amor-btn"');
  });

  it('keeps Maya header and stage bars streamlined with popover menus', () => {
    const header = readRepoFile('maya/src/components/maya-header.tsx');
    const display = readRepoFile('maya/src/components/maya-display.tsx');
    const stage = readRepoFile('src/components/ecosystem/MayaAvatarStage.jsx');

    expect(header).toContain('data-testid="maya-header-workspace-btn"');
    expect(display).toContain('data-testid="maya-studio-stage-menu-btn"');
    expect(display).toContain('data-testid="maya-studio-more-tools-btn"');
    expect(stage).toContain('data-testid="maya-stage-more-btn"');
  });
});
