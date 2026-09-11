import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ATTENTION_DELAY_MS,
  attentionBadgeVisible,
  loadAttentionState,
  saveAttentionState
} from '../src/lib/redesign/chat/session.js';

function mockSessionStorage() {
  const store = new Map();
  globalThis.sessionStorage = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(key);
    }
  };
}

test('the launcher attention delay is 10 seconds', () => {
  assert.equal(ATTENTION_DELAY_MS, 10_000);
});

test('the unread badge only shows while chat is collapsed', () => {
  assert.equal(attentionBadgeVisible({ state: 'shown', open: false, suppressed: false }), true);
  assert.equal(attentionBadgeVisible({ state: 'shown', open: true, suppressed: false }), false);
  assert.equal(attentionBadgeVisible({ state: 'shown', open: false, suppressed: true }), false);
  assert.equal(attentionBadgeVisible({ state: '', open: false, suppressed: false }), false);
  assert.equal(attentionBadgeVisible({ state: 'dismissed', open: false, suppressed: false }), false);
});

test('opening chat persists a one-time dismissed attention state', () => {
  mockSessionStorage();
  saveAttentionState('shown');
  assert.equal(loadAttentionState(), 'shown');
  saveAttentionState('dismissed');
  assert.equal(loadAttentionState(), 'dismissed');
  saveAttentionState('shown');
  assert.equal(loadAttentionState(), 'shown');
});
