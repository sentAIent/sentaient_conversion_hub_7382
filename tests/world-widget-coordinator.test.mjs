import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeWorldWidgetId,
  resolveWorldWidgetAction,
} from '../src/services/worldWidgetCoordinator.js';

test('normalizeWorldWidgetId normalizes world names consistently', () => {
  assert.equal(normalizeWorldWidgetId('MindWave'), 'mindwave');
  assert.equal(normalizeWorldWidgetId('Maya'), 'maya');
  assert.equal(normalizeWorldWidgetId('Sphinx'), 'sphinx');
  assert.equal(normalizeWorldWidgetId('Legal Eagle'), 'legaleagle');
  assert.equal(normalizeWorldWidgetId(null), null);
  assert.equal(normalizeWorldWidgetId(''), null);
});

test('entering MindWave expands only MindWave and collapses Maya and Sphinx', () => {
  assert.equal(resolveWorldWidgetAction('mindwave', 'mindwave', false), 'expand');
  assert.equal(resolveWorldWidgetAction('maya', 'mindwave', false), 'collapse');
  assert.equal(resolveWorldWidgetAction('sphinx', 'mindwave', true), 'collapse');
});

test('entering Maya expands only Maya and collapses MindWave and Sphinx', () => {
  assert.equal(resolveWorldWidgetAction('maya', 'maya', false), 'expand');
  assert.equal(resolveWorldWidgetAction('mindwave', 'maya', true), 'collapse');
  assert.equal(resolveWorldWidgetAction('sphinx', 'maya', false), 'collapse');
});

test('entering Sphinx expands only Sphinx and collapses Maya and MindWave', () => {
  assert.equal(resolveWorldWidgetAction('sphinx', 'sphinx', false), 'expand');
  assert.equal(resolveWorldWidgetAction('maya', 'sphinx', true), 'collapse');
  assert.equal(resolveWorldWidgetAction('mindwave', 'sphinx', false), 'collapse');
});

test('entering Icebreaker expands only Icebreaker and collapses Maya, MindWave, and Sphinx', () => {
  assert.equal(resolveWorldWidgetAction('icebreaker', 'icebreaker', false), 'expand');
  assert.equal(resolveWorldWidgetAction('maya', 'icebreaker', true), 'collapse');
  assert.equal(resolveWorldWidgetAction('mindwave', 'icebreaker', false), 'collapse');
  assert.equal(resolveWorldWidgetAction('sphinx', 'icebreaker', true), 'collapse');
});

test('leaving a world collapses auto-expanded widgets and preserves manually opened ones', () => {
  assert.equal(resolveWorldWidgetAction('mindwave', null, true), 'collapse');
  assert.equal(resolveWorldWidgetAction('maya', 'elevate', true), 'collapse');
  assert.equal(resolveWorldWidgetAction('sphinx', 'pyramid', true), 'collapse');

  assert.equal(resolveWorldWidgetAction('mindwave', null, false), 'noop');
  assert.equal(resolveWorldWidgetAction('maya', 'elevate', false), 'noop');
  assert.equal(resolveWorldWidgetAction('sphinx', 'pyramid', false), 'noop');
});
