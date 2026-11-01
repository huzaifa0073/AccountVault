// Marketing pages must not import the logrocket package (it downloads a
// ~130 KB recorder on import), yet product events from the chat widget must
// still reach LogRocket once the vault starts a session.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { connectProductEvents, pendingProductEventCount, trackProductEvent } from '../src/lib/product-events.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('events wait for the vault session, then flush in order', () => {
  trackProductEvent('chatbot_opened', { context: 'landing' });
  trackProductEvent('chat_support_ticket_created', { context: 'landing' });
  assert.equal(pendingProductEventCount(), 2);

  const seen = [];
  connectProductEvents({ track: (name, properties) => seen.push([name, properties]) });
  assert.deepEqual(seen, [
    ['chatbot_opened', { context: 'landing' }],
    ['chat_support_ticket_created', { context: 'landing' }]
  ]);
  assert.equal(pendingProductEventCount(), 0);

  trackProductEvent('chat_account_created', { context: 'vault' });
  assert.deepEqual(seen.at(-1), ['chat_account_created', { context: 'vault' }]);
});

test('a broken analytics client never throws into the product', () => {
  connectProductEvents({
    track() {
      throw new Error('offline');
    }
  });
  assert.doesNotThrow(() => trackProductEvent('chatbot_opened'));
});

test('the chat widget does not import LogRocket; the vault connects it after init', () => {
  const assistant = read('src/lib/redesign/components/SalesAssistant.svelte');
  assert.doesNotMatch(assistant, /from ['"]logrocket['"]/);
  assert.doesNotMatch(assistant, /lib\/logrocket\.js/);
  assert.match(assistant, /from '\$lib\/product-events\.js'/);
  const events = read('src/lib/product-events.js');
  assert.doesNotMatch(events, /from ['"]logrocket['"]/);
  const provider = read('src/lib/VaultAppProvider.svelte');
  assert.match(provider, /LogRocket\.init\(LOGROCKET_APP_ID, logRocketOptions\(\)\);\s*connectProductEvents\(LogRocket\);/);
});
