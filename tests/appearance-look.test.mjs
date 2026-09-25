import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BACKGROUND_OPTIONS,
  CTA_OPTIONS,
  DEFAULT_APPEARANCE,
  FEATURED_THEME_IDS,
  RADIUS_OPTIONS,
  SURFACE_OPTIONS,
  THEME_PRESETS,
  sameLook,
  withLook
} from '../src/lib/redesign/appearance.js';

test('themes change the look but keep the chosen light/dark mode', () => {
  const current = { ...DEFAULT_APPEARANCE, mode: 'light' };
  const midnight = THEME_PRESETS.find((preset) => preset.id === 'midnight');
  const next = withLook(current, midnight.prefs);
  assert.equal(next.mode, 'light');
  assert.equal(next.accent, midnight.prefs.accent);
  assert.equal(next.background, midnight.prefs.background);
  assert.ok(sameLook(next, midnight.prefs));
});

test('reset restores the default look without touching mode', () => {
  const custom = { mode: 'system', accent: 'rose', radius: 'pill', surface: 'glass', background: 'beams', cta: 'glow' };
  const reset = withLook(custom, DEFAULT_APPEARANCE);
  assert.equal(reset.mode, 'system');
  assert.ok(sameLook(reset, DEFAULT_APPEARANCE));
  assert.ok(!sameLook(custom, DEFAULT_APPEARANCE));
});

test('featured themes exist and are distinct looks', () => {
  const featured = FEATURED_THEME_IDS.map((id) => THEME_PRESETS.find((preset) => preset.id === id));
  assert.ok(featured.every(Boolean));
  assert.equal(featured[0].id, 'classic');
  for (let i = 0; i < featured.length; i += 1) {
    for (let j = i + 1; j < featured.length; j += 1) {
      assert.ok(!sameLook(featured[i].prefs, featured[j].prefs), `${featured[i].id} vs ${featured[j].id}`);
    }
  }
});

test('option captions use plain language', () => {
  const captions = [...BACKGROUND_OPTIONS, ...CTA_OPTIONS, ...RADIUS_OPTIONS, ...SURFACE_OPTIONS].map((o) => o.caption);
  for (const caption of captions) assert.doesNotMatch(caption, /\b(SVG|CTA|radius|opaque)\b/i, caption);
});
