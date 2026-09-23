import assert from 'node:assert/strict';
import test from 'node:test';
import { getNode, matchCasualConversation, matchIntent } from '../src/lib/redesign/chat/conversation.js';
import { SCROLL_TARGET_ROUTES, zoneFromPath } from '../src/lib/redesign/chat/route-zone.js';

test('route zones cover marketing, auth, dashboard, and billing paths', () => {
  assert.equal(zoneFromPath('/'), 'home');
  assert.equal(zoneFromPath('/pricing'), 'pricing');
  assert.equal(zoneFromPath('/features'), 'features');
  assert.equal(zoneFromPath('/login'), 'auth');
  assert.equal(zoneFromPath('/signup'), 'auth');
  assert.equal(zoneFromPath('/onboarding'), 'onboarding');
  assert.equal(zoneFromPath('/app'), 'dashboard');
  assert.equal(zoneFromPath('/app/settings'), 'settings');
  assert.equal(zoneFromPath('/app/temp-mail'), 'dashboard');
  assert.equal(zoneFromPath('/contact'), 'support');
  assert.equal(SCROLL_TARGET_ROUTES.pricing, '/pricing');
});

test('welcome copy and replies follow the current page zone', () => {
  const welcome = getNode('welcome', { zone: 'home' });
  assert.match(welcome.messages[0].text, /I'm Lilly/);
  assert.doesNotMatch(welcome.messages[0].text, /Marcel|Dani/);

  const dashboard = getNode('welcome', { zone: 'dashboard' });
  assert.match(dashboard.messages[1].text, /add accounts/i);
  assert.equal(dashboard.replies[0].id, 'start-account-draft');

  const auth = getNode('welcome', { zone: 'auth' });
  assert.match(auth.messages[1].text, /Google or Discord sign-in/i);
  assert.equal(auth.replies[0].id, 'auth-help');

  const settings = getNode('welcome', { zone: 'settings' });
  assert.match(settings.messages[1].text, /billing/i);
});

test('typed questions about adding accounts and Google sign-in resolve to help nodes', () => {
  assert.equal(matchIntent('How do I add account?').node, 'dashboardHelp');
  assert.equal(matchIntent('Continue with Google is not working').node, 'authHelp');
});

test('Lilly handles casual chat before the product-intent fallback', () => {
  assert.match(matchCasualConversation('hi', { turn: 1 }).messages[0].text, /^Hey!/);
  assert.match(matchCasualConversation('hello', { turn: 2 }).messages[0].text, /Hey again|Hi!/);
  assert.match(matchCasualConversation('hey', { turn: 3 }).messages[0].text, /Hi!|Hey!/);
  assert.match(matchCasualConversation('how are you').messages[0].text, /Doing good|All good/);
  assert.match(matchCasualConversation('thanks').messages[0].text, /No problem|Anytime|You got it/);
  assert.match(matchCasualConversation('ok').messages[0].text, /Sounds good|Got it|Perfect/);
  assert.match(matchCasualConversation('what can you do').messages[0].text, /manage your LoginScout accounts/i);
  assert.match(matchCasualConversation('help').messages[0].text, /what are you trying to do/i);
  assert.equal(matchCasualConversation('purple bicycle tomorrow'), null);
  assert.match(getNode(matchIntent('purple bicycle tomorrow').node).messages[0].text, /give me a little more detail/i);
});

test('password recovery and pricing keep their dedicated product routes', () => {
  assert.equal(matchIntent('I forgot my password').node, 'forgotPassword');
  assert.equal(matchIntent('pricing').node, 'pricing');
});
