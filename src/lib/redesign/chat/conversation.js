import { CHAT_AGENT } from './agent.js';
import { isAndroidApp } from '../../../app/android-app-mode.js';

export const CHAT_PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: '$0',
    period: 'forever',
    summary: 'A private starting point for the accounts you use most.',
    features: ['Up to 5 accounts', 'Local encryption', 'Temp mail'],
    primaryAction: 'start-free',
    primaryLabel: 'Create free vault',
    secondaryAction: 'compare-plans',
    secondaryLabel: 'Compare plans'
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    price: '$4.99',
    period: 'per month',
    note: '$49/year includes a 3-day trial',
    summary: 'More room and connected tools for a growing account library.',
    features: ['Up to 100 accounts', 'Private temp mailbox', 'Burner SMS numbers'],
    primaryAction: 'continue-premium',
    primaryLabel: 'Start 3-day free trial',
    secondaryAction: 'compare-plans',
    secondaryLabel: 'Compare plans'
  }
};

const reply = (id, label, tone = 'default') => ({ id, label, tone });
const text = (value) => ({ kind: 'text', text: value });
const recommendation = (plan) => ({ kind: 'recommendation', plan });

const defaultWelcomeReplies = [
  reply('product-overview', 'See what LoginScout does'),
  reply('begin-onboarding', 'Help me get started', 'primary'),
  reply('choose-plan', 'Find the right plan'),
  reply('view-pricing', 'View pricing'),
  reply('existing-customer', 'I already use LoginScout')
];

const nodes = {
  welcome: {
    messages: (context) => [
      text(CHAT_AGENT.greeting),
      text(
        context.zone === 'pricing'
          ? 'I can help you compare Free and Premium, including the yearly trial. What would you like to know?'
          : context.zone === 'closing'
            ? 'Ready to begin? I can help you choose a plan or create your first vault.'
          : context.zone === 'auth'
            ? 'I can help with Google Sign-In, username and PIN unlock, or creating a new vault.'
          : context.zone === 'dashboard'
            ? 'I can help you add accounts, search your library, or explain vault tools like temp mail and MFA.'
          : context.zone === 'settings'
            ? 'I can help with profile, plan, billing, PIN, and vault backup settings.'
          : context.zone === 'onboarding'
            ? 'I can walk you through setup and help you pick Free or Premium.'
          : context.zone === 'features'
            ? 'I can explain the account library, temp mail, authenticator codes, and notes.'
          : context.zone === 'support'
            ? 'I can point you to guides, billing help, or the contact page.'
            : 'I can explain the product, compare plans, or help you create your first vault. What would you like to do?'
      )
    ],
    replies: (context) => {
      if (context.zone === 'auth') {
        return [
          reply('auth-help', 'Google Sign-In or PIN unlock'),
          reply('start-free', 'Create a vault', 'primary'),
          reply('existing-customer', 'I already have a vault')
        ];
      }
      if (context.zone === 'dashboard') {
        return [
          reply('start-account-draft', 'Add an account', 'primary'),
          reply('feature-details', 'What can I store?'),
          reply('choose-plan', 'Upgrade or plans'),
          reply('ask-question', 'I have a question')
        ];
      }
      if (context.zone === 'settings') {
        return [
          reply('billing', 'Billing and upgrades', 'primary'),
          reply('security', 'PIN and encryption'),
          reply('account-settings', 'Open settings'),
          reply('ask-question', 'I have a question')
        ];
      }
      if (context.zone === 'onboarding') {
        return [
          reply('begin-onboarding', 'Help me get started', 'primary'),
          reply('choose-plan', 'Find the right plan'),
          reply('ask-question', 'I have a question')
        ];
      }
      if (context.zone === 'pricing') {
        return [
          reply('choose-plan', 'Help me choose', 'primary'),
          reply('recommend-free', 'Show me Free'),
          reply('recommend-premium', 'Show me Premium'),
          reply('trial', 'How does the trial work?')
        ];
      }
      return defaultWelcomeReplies;
    }
  },
  overview: {
    messages: [
      text('LoginScout is a private library for the account details and recovery context you own.'),
      text('It keeps credentials, notes, authenticator codes, and related details together so you can find the right account quickly.')
    ],
    replies: [
      reply('how-it-works', 'Show me how it works'),
      reply('choose-plan', 'Help me choose'),
      reply('start-free', 'Create a free vault', 'primary'),
      reply('ask-question', 'I have a question')
    ]
  },
  how: {
    messages: [
      text('Create a vault, add the account details you own, then organize them by platform, category, status, and notes.'),
      text('Your vault unlocks locally and syncs to your account in encrypted form, on every plan.')
    ],
    replies: [
      reply('begin-onboarding', 'Help me start', 'primary'),
      reply('feature-details', 'Explore features'),
      reply('view-pricing', 'See pricing')
    ]
  },
  features: {
    messages: [
      text('The library stores credentials and recovery context. LoginScout also includes temp mail, authenticator codes, notes, and account search.'),
      text('Premium increases capacity to 100 accounts and adds a private temp mailbox and burner SMS numbers.')
    ],
    replies: [
      reply('choose-plan', 'Which plan fits me?'),
      reply('security', 'How is my vault protected?'),
      reply('start-free', 'Create a free vault', 'primary')
    ]
  },
  pricing: {
    messages: [
      text('Free is $0 forever for up to 5 accounts. Premium is $4.99 monthly or $49 yearly for up to 100 accounts.'),
      text('Yearly Premium starts with a 3-day trial. Monthly Premium does not include a trial.')
    ],
    replies: [
      reply('recommend-free', 'Show me Free'),
      reply('recommend-premium', 'Show me Premium'),
      reply('choose-plan', 'Help me choose'),
      reply('start-free', 'Create a vault', 'primary')
    ]
  },
  choose: {
    messages: [
      text('I can narrow it down with one question.'),
      text('How many accounts do you expect to keep in LoginScout?')
    ],
    replies: [
      reply('size-small', 'Up to 5 accounts'),
      reply('size-large', 'More than 5'),
      reply('size-unsure', 'I am not sure')
    ]
  },
  onboardingGoal: {
    messages: [
      text('Let us set up the right starting point. What do you mainly want to keep organized?')
    ],
    progress: { current: 1, total: 3, label: 'Getting started' },
    replies: [
      reply('goal-accounts', 'Account logins'),
      reply('goal-recovery', 'Recovery details and notes'),
      reply('goal-tools', 'Temp mail and authenticator codes'),
      reply('goal-everything', 'A bit of everything')
    ]
  },
  onboardingSize: {
    messages: (context) => [
      text(
        context.goal === 'tools'
          ? 'Got it. Those tools live beside your account library.'
          : 'Got it. LoginScout keeps that context attached to the right account.'
      ),
      text('About how many accounts do you want room for?')
    ],
    progress: { current: 2, total: 3, label: 'Getting started' },
    replies: [
      reply('onboarding-small', '5 or fewer'),
      reply('onboarding-large', 'More than 5'),
      reply('onboarding-unsure', 'Still deciding')
    ]
  },
  freeRecommendation: {
    messages: [
      text('Free is the clearest place to start. You can organize up to 5 accounts and upgrade later without rebuilding your vault.'),
      recommendation('free')
    ],
    progress: (context) => context.onboarding ? { current: 3, total: 3, label: 'Ready to begin' } : null,
    replies: [reply('ask-question', 'Ask another question')]
  },
  premiumRecommendation: {
    messages: [
      text('Premium is the better fit for a larger library. Create your vault first, then choose monthly billing or the yearly plan with a 3-day trial.'),
      recommendation('premium')
    ],
    progress: (context) => context.onboarding ? { current: 3, total: 3, label: 'Ready to begin' } : null,
    replies: [reply('ask-question', 'Ask another question')]
  },
  unsureRecommendation: {
    messages: [
      text('Start with Free. It costs nothing, supports 5 accounts, and gives you enough of the product to see whether it fits.'),
      recommendation('free')
    ],
    progress: (context) => context.onboarding ? { current: 3, total: 3, label: 'Ready to begin' } : null,
    replies: [reply('recommend-premium', 'See Premium instead'), reply('ask-question', 'Ask another question')]
  },
  existing: {
    messages: [text('Welcome back. I can take you to your vault or point you to account and billing help.')],
    replies: [
      reply('sign-in', 'Sign in', 'primary'),
      reply('account-settings', 'Billing and account settings'),
      reply('help-center', 'Help center'),
      reply('contact-support', 'Contact support')
    ]
  },
  security: {
    messages: [
      text('Your vault is encrypted on your device with AES-256-GCM before it is saved to your account, and it unlocks on your device.'),
      text('2FA codes and quick notes are saved only on this device. The Security page explains the limits of a 4-digit PIN and Google sign-in.')
    ],
    replies: [reply('how-it-works', 'How it works'), reply('start-free', 'Create a free vault', 'primary'), reply('help-center', 'Read the guides')]
  },
  trial: {
    messages: [
      text('The 3-day trial is available on yearly Premium. Monthly Premium has no trial.'),
      text('Create your vault first, then select yearly Premium from the upgrade screen.')
    ],
    replies: [reply('continue-premium', 'Start 3-day free trial', 'primary'), reply('view-pricing', 'Compare plans')]
  },
  signup: {
    messages: [text('You can create a free vault without a card. If you want Premium, upgrade after the vault is ready.')],
    replies: [reply('start-free', 'Create my vault', 'primary'), reply('how-it-works', 'Show me how it works')]
  },
  billing: {
    messages: [text('Billing controls are in Settings after you unlock your vault. From there you can upgrade or manage an active plan.')],
    replies: [reply('account-settings', 'Open account settings', 'primary'), reply('sign-in', 'Sign in'), reply('contact-support', 'Contact support')]
  },
  support: {
    messages: [text('The help center covers setup and product questions. For account-specific help, contact LoginScout support.')],
    replies: [
      reply('create-support-ticket', 'Create a support ticket', 'primary'),
      reply('help-center', 'Open help center'),
      reply('contact-support', 'Contact support')
    ]
  },
  supportSignedOut: {
    messages: [text('Support tickets are linked to your LoginScout account. Sign in and I can send one for you, or use the contact page.')],
    replies: [reply('sign-in', 'Sign in', 'primary'), reply('contact-support', 'Contact page')]
  },
  authHelp: {
    messages: [
      text('Continue with Google opens the encrypted vault for that Google account. You can also unlock with your username and 4-digit PIN.'),
      text('Allow pop-ups if Google does not open. A legacy PIN vault may ask for the old PIN once to move it to Google.')
    ],
    replies: [
      reply('sign-in', 'Open sign in', 'primary'),
      reply('start-free', 'Create a vault'),
      reply('support', 'I still need help')
    ]
  },
  dashboardHelp: {
    messages: [
      text('In your library, click Add Account. Choose a game or platform, then save the email and password with any recovery notes.'),
      text('After it is saved, click the card to view, copy, edit, or delete it. Search and filters stay at the top of the library.')
    ],
    replies: [
      reply('start-account-draft', 'Add an account with Lilly', 'primary'),
      reply('feature-details', 'What else can I store?'),
      reply('choose-plan', 'Need more than 5 accounts?'),
      reply('ask-question', 'I have another question')
    ]
  },
  availability: {
    messages: [
      text('The LoginScout vault works in a modern browser. Temp mailbox access is built into the product.'),
      text('Burner number countries and services depend on current provider inventory after you sign in.')
    ],
    replies: [reply('feature-details', 'See product features'), reply('start-free', 'Create a free vault', 'primary'), reply('help-center', 'Check the guides')]
  },
  tempTools: {
    messages: [
      text('LoginScout includes temp mail and authenticator code management beside your account library.'),
      text('Premium adds a private temp mailbox. Burner numbers are also a Premium feature and depend on provider availability.')
    ],
    replies: [reply('recommend-premium', 'See Premium'), reply('feature-details', 'Explore features'), reply('start-free', 'Create a vault', 'primary')]
  },
  prompt: {
    messages: [text('Go ahead. Ask about features, plans, setup, billing, or account help.')],
    replies: []
  },
  fallback: {
    messages: [text('Hmm, can you give me a little more detail?')],
    replies: [reply('product-overview', 'What is LoginScout?'), reply('view-pricing', 'View pricing'), reply('support', 'Get support')]
  },
  forgotPassword: {
    messages: [text('No worries. If you forgot your LoginScout PIN, use “Forgot PIN” on the sign-in page. If you mean a password saved in your vault, unlock it and open that account card to view or copy it.')],
    replies: [reply('sign-in', 'Open sign in', 'primary'), reply('dashboard-help', 'Manage saved accounts')]
  },
  handoffSignup: {
    messages: [text('I will take you to secure vault setup. You can begin on the Free plan without a card.')],
    replies: []
  },
  handoffPremium: {
    messages: [text('I will take you to vault setup. Once it is ready, choose yearly Premium to start the included 3-day trial.')],
    replies: []
  },
  handoffLogin: {
    messages: [text('Opening the LoginScout sign-in page now.')],
    replies: []
  },
  handoffSettings: {
    messages: [text('Opening account settings. If your vault is locked, LoginScout will ask you to sign in first.')],
    replies: []
  },
  handoffHelp: {
    messages: [text('Opening the LoginScout help center.')],
    replies: []
  },
  handoffContact: {
    messages: [text('Opening the support contact page.')],
    replies: []
  }
};

const actions = {
  'product-overview': { label: 'See what LoginScout does', next: 'overview' },
  'how-it-works': { label: 'Show me how it works', next: 'how', scrollTarget: 'how-it-works' },
  'feature-details': { label: 'Explore features', next: 'features', scrollTarget: 'product' },
  'view-pricing': { label: 'View pricing', next: 'pricing', scrollTarget: 'pricing', event: 'pricing_clicked' },
  'compare-plans': { label: 'Compare plans', next: 'pricing', scrollTarget: 'pricing', event: 'pricing_clicked' },
  'choose-plan': { label: 'Help me choose', next: 'choose' },
  'begin-onboarding': { label: 'Help me get started', next: 'onboardingGoal', set: { onboarding: true }, event: 'onboarding_started' },
  'goal-accounts': { label: 'Account logins', next: 'onboardingSize', set: { goal: 'accounts' } },
  'goal-recovery': { label: 'Recovery details and notes', next: 'onboardingSize', set: { goal: 'recovery' } },
  'goal-tools': { label: 'Temp mail and authenticator codes', next: 'onboardingSize', set: { goal: 'tools' } },
  'goal-everything': { label: 'A bit of everything', next: 'onboardingSize', set: { goal: 'everything' } },
  'size-small': { label: 'Up to 5 accounts', next: 'freeRecommendation', set: { plan: 'free' }, event: 'plan_recommendation_viewed' },
  'size-large': { label: 'More than 5', next: 'premiumRecommendation', set: { plan: 'premium' }, event: 'plan_recommendation_viewed' },
  'size-unsure': { label: 'I am not sure', next: 'unsureRecommendation', set: { plan: 'free' }, event: 'plan_recommendation_viewed' },
  'onboarding-small': { label: '5 or fewer', next: 'freeRecommendation', set: { plan: 'free' }, event: 'onboarding_completed' },
  'onboarding-large': { label: 'More than 5', next: 'premiumRecommendation', set: { plan: 'premium' }, event: 'onboarding_completed' },
  'onboarding-unsure': { label: 'Still deciding', next: 'unsureRecommendation', set: { plan: 'free' }, event: 'onboarding_completed' },
  'recommend-free': { label: 'Show me Free', next: 'freeRecommendation', set: { plan: 'free' }, event: 'plan_recommendation_viewed' },
  'recommend-premium': { label: 'Show me Premium', next: 'premiumRecommendation', set: { plan: 'premium' }, event: 'plan_recommendation_viewed' },
  'existing-customer': { label: 'I already use LoginScout', next: 'existing' },
  'auth-help': { label: 'Google Sign-In or PIN unlock', next: 'authHelp' },
  'dashboard-help': { label: 'How do I add an account?', next: 'dashboardHelp' },
  security: { label: 'How is my vault protected?', next: 'security' },
  trial: { label: 'How does the trial work?', next: 'trial' },
  signup: { label: 'How do I sign up?', next: 'signup' },
  billing: { label: 'Billing help', next: 'billing' },
  support: { label: 'Get support', next: 'support' },
  'create-support-ticket': { label: 'Create a support ticket', next: 'supportSignedOut' },
  'ask-question': { label: 'I have a question', next: 'prompt', focusComposer: true },
  'start-free': { label: 'Create free vault', next: 'handoffSignup', destination: '/signup', event: 'signup_clicked' },
  'continue-premium': { label: 'Start 3-day free trial', next: 'handoffPremium', destination: '/signup', event: 'trial_clicked' },
  'sign-in': { label: 'Sign in', next: 'handoffLogin', destination: '/login' },
  'account-settings': { label: 'Billing and account settings', next: 'handoffSettings', destination: '/app/settings' },
  'help-center': { label: 'Help center', next: 'handoffHelp', destination: '/help' },
  'contact-support': { label: 'Contact support', next: 'handoffContact', destination: '/contact' }
};

const intents = [
  { id: 'add-account', pattern: /\b(add account|new account|save (a )?login|create (an )?account entry)\b/i, node: 'dashboardHelp' },
  { id: 'forgot-password', pattern: /\b(forgot|lost|reset)\b[\s\S]{0,36}\b(password|pin)\b/i, node: 'forgotPassword' },
  { id: 'auth', pattern: /\b(google|continue with google|sign in|log in|login|pin|unlock)\b/i, node: 'authHelp' },
  { id: 'billing', pattern: /\b(bill|billing|invoice|payment|cancel|subscription|manage plan)\b/i, node: 'billing' },
  { id: 'trial', pattern: /\b(trial|3 day|three day)\b/i, node: 'trial' },
  { id: 'pricing', pattern: /\b(price|pricing|cost|how much|monthly|yearly|annual|plan|premium|free tier)\b/i, node: 'pricing' },
  { id: 'signup', pattern: /\b(sign up|signup|create (an )?account|create (a )?vault|get started|register|buy|purchase|checkout)\b/i, node: 'signup' },
  { id: 'login', pattern: /\b(existing customer|my account|already (have|use))\b/i, node: 'existing' },
  { id: 'support', pattern: /\b(help|support|contact|problem|issue|broken|not working)\b/i, node: 'support' },
  { id: 'security', pattern: /\b(security|secure|privacy|private|encrypt|encryption|pin|cloud sync)\b/i, node: 'security' },
  { id: 'tools', pattern: /\b(temp mail|temporary email|mailbox|mfa|2fa|authenticator|burner|phone|sms|verification code)\b/i, node: 'tempTools' },
  { id: 'availability', pattern: /\b(country|countries|location|available|availability|service|region|where)\b/i, node: 'availability' },
  { id: 'features', pattern: /\b(feature|search|notes|recovery|quick link|account library|store password)\b/i, node: 'features' },
  { id: 'how', pattern: /\b(how|work|what is|what does|explain|show me|product)\b/i, node: 'overview' }
];

/**
 * Android app (Google Play): Lilly never shows plans, prices, trials, or checkout
 * there, and never offers burner numbers (the app hides them). These nodes are
 * answered by an app version, the replies below are left out, and replies that
 * would open a marketing page stay in the chat (the app does not show those pages).
 */
const APP_NODE_SWAPS = {
  pricing: 'appPremium',
  choose: 'appPremium',
  trial: 'appPremium',
  freeRecommendation: 'appPremium',
  premiumRecommendation: 'appPremium',
  unsureRecommendation: 'appPremium',
  onboardingSize: 'appReady',
  handoffPremium: 'handoffSignup',
  billing: 'appBilling',
  signup: 'appSignup',
  existing: 'appExisting',
  features: 'appFeatures',
  tempTools: 'appTempTools',
  availability: 'appAvailability',
  prompt: 'appPrompt'
};

const APP_HIDDEN_REPLIES = new Set([
  'view-pricing',
  'compare-plans',
  'choose-plan',
  'recommend-free',
  'recommend-premium',
  'trial',
  'continue-premium',
  'billing',
  'size-small',
  'size-large',
  'size-unsure',
  'onboarding-small',
  'onboarding-large',
  'onboarding-unsure'
]);

const APP_REPLY_LABELS = { 'account-settings': 'Account settings' };

/** Lilly's first line in the app, by zone. Sign-in and the vault keep the website line. */
const APP_WELCOME = {
  settings: 'I can help with your profile, PIN, and vault backup settings.',
  onboarding: 'I can walk you through setup and your first account.',
  support: 'I can point you to the guides or the contact page.',
  default: 'I can explain LoginScout or help you create your first vault. What would you like to do?'
};

const appNodes = {
  welcome: {
    messages: (context) => {
      const web = nodes.welcome.messages(context);
      if (context.zone === 'auth' || context.zone === 'dashboard') return web;
      return [web[0], text(APP_WELCOME[context.zone] || APP_WELCOME.default)];
    },
    replies: nodes.welcome.replies
  },
  appPremium: {
    messages: [text('The free vault holds 5 accounts. Room for 100 accounts and a private temp inbox are part of LoginScout Premium.')],
    replies: [reply('start-free', 'Create a free vault', 'primary'), reply('ask-question', 'Ask another question')]
  },
  appReady: {
    messages: (context) => [
      nodes.onboardingSize.messages(context)[0],
      text('Create your vault, then add your first account. The free vault holds 5 accounts.')
    ],
    progress: { current: 3, total: 3, label: 'Ready to begin' },
    replies: [reply('start-free', 'Create my vault', 'primary'), reply('ask-question', 'Ask another question')]
  },
  appBilling: {
    messages: [text('Your plan is in Settings, under Plan & usage, after you unlock your vault.')],
    replies: [reply('account-settings', 'Open account settings', 'primary'), reply('sign-in', 'Sign in'), reply('contact-support', 'Contact support')]
  },
  appSignup: {
    messages: [text('You can create a free vault without a card.')],
    replies: [reply('start-free', 'Create my vault', 'primary'), reply('how-it-works', 'Show me how it works')]
  },
  appExisting: {
    messages: [text('Welcome back. I can take you to your vault or point you to account help.')],
    replies: nodes.existing.replies
  },
  appFeatures: {
    messages: [
      nodes.features.messages[0],
      text('Room for 100 accounts and a private temp mailbox are part of LoginScout Premium.')
    ],
    replies: [reply('security', 'How is my vault protected?'), reply('start-free', 'Create a free vault', 'primary')]
  },
  appTempTools: {
    messages: [
      text('LoginScout includes temp mail and authenticator code management beside your account library.'),
      text('A private temp mailbox is part of LoginScout Premium.')
    ],
    replies: [reply('feature-details', 'Explore features'), reply('start-free', 'Create a vault', 'primary')]
  },
  appAvailability: {
    messages: [text('The LoginScout vault works in this app and in a modern browser. Temp mailbox access is built into the product.')],
    replies: [reply('feature-details', 'See product features'), reply('start-free', 'Create a free vault', 'primary'), reply('help-center', 'Check the guides')]
  },
  appPrompt: {
    messages: [text('Go ahead. Ask about features, setup, or account help.')],
    replies: []
  }
};

/** @param {{ id: string, label: string, tone?: string }[]} replies */
function appReplies(replies) {
  return replies
    .filter((item) => !APP_HIDDEN_REPLIES.has(item.id))
    .map((item) => (APP_REPLY_LABELS[item.id] ? { ...item, label: APP_REPLY_LABELS[item.id] } : item));
}

/**
 * @param {string} id
 * @param {Record<string, any>} [context]
 * @param {boolean} [inApp] Android app mode (see android-app-mode.js)
 */
export function getNode(id, context = {}, inApp = isAndroidApp()) {
  const node = (inApp && appNodes[APP_NODE_SWAPS[id] || id]) || nodes[id] || nodes.fallback;
  const messages = typeof node.messages === 'function' ? node.messages(context) : node.messages;
  const replies = typeof node.replies === 'function' ? node.replies(context) : node.replies || [];
  return {
    id: nodes[id] ? id : 'fallback',
    messages: inApp ? messages.filter((message) => message.kind !== 'recommendation') : messages,
    replies: inApp ? appReplies(replies) : replies,
    progress: typeof node.progress === 'function' ? node.progress(context) : node.progress || null
  };
}

/**
 * @param {string} id
 * @param {boolean} [inApp] Android app mode: plan and pricing actions do not exist there.
 */
export function getAction(id, inApp = isAndroidApp()) {
  const action = actions[id] || null;
  if (!action || !inApp) return action;
  if (APP_HIDDEN_REPLIES.has(id)) return null;
  return { ...action, scrollTarget: undefined, label: APP_REPLY_LABELS[id] || action.label };
}

export function applyAction(id, context = {}, inApp = isAndroidApp()) {
  const action = getAction(id, inApp);
  if (!action) return { node: getNode('fallback', context, inApp), context, action: null };
  const nextContext = { ...context, ...(action.set || {}) };
  return { node: getNode(action.next || 'fallback', nextContext, inApp), context: nextContext, action };
}

export function matchIntent(value) {
  const input = String(value || '').trim();
  if (!input) return { id: 'fallback', node: 'fallback' };
  return intents.find((intent) => intent.pattern.test(input)) || { id: 'fallback', node: 'fallback' };
}

const CASUAL_RESPONSES = {
  greeting: ['Hey! How can I help?', 'Hey again 😄 What do you need?', 'Hi! What can I help you with?'],
  wellbeing: ['Doing good! What can I help you with?', 'All good here — what can I help with?'],
  thanks: ['No problem!', 'Anytime!', 'You got it!'],
  acknowledgement: ['Sounds good.', 'Got it.', 'Perfect.'],
  capabilities: ['I can help you manage your LoginScout accounts, add new ones, answer questions about the site, and work through anything that is giving you trouble.'],
  help: ['Of course — what are you trying to do?']
};

function casualNode(id, message) {
  return { id: `casual-${id}`, messages: [text(message)], replies: [], progress: null };
}

/**
 * Handles brief human conversation before the product-intent router. `turn` is
 * supplied by the widget so repeated greetings do not receive the same reply.
 */
export function matchCasualConversation(value, { turn = 0 } = {}) {
  const input = String(value || '').trim().toLowerCase().replace(/[!?.,]+$/g, '');
  const choose = (responses) => responses[Math.max(0, turn - 1) % responses.length];

  if (/^(?:hi|hello|hey|hiya|yo|good morning|good afternoon|good evening)$/.test(input)) {
    return casualNode('greeting', choose(CASUAL_RESPONSES.greeting));
  }
  if (/^(?:how are you|how are things|hows it going|how's it going)$/.test(input)) {
    return casualNode('wellbeing', choose(CASUAL_RESPONSES.wellbeing));
  }
  if (/^(?:thanks|thank you|thx|ty)$/.test(input)) {
    return casualNode('thanks', choose(CASUAL_RESPONSES.thanks));
  }
  if (/^(?:ok|okay|k|sounds good|got it|alright)$/.test(input)) {
    return casualNode('acknowledgement', choose(CASUAL_RESPONSES.acknowledgement));
  }
  if (/^(?:what can you do|what do you do|how can you help)$/.test(input)) {
    return casualNode('capabilities', CASUAL_RESPONSES.capabilities[0]);
  }
  if (/^(?:help|can you help me)$/.test(input)) {
    return casualNode('help', CASUAL_RESPONSES.help[0]);
  }

  return null;
}

export function createMessage(role, payload) {
  return {
    id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role,
    ...(typeof payload === 'string' ? { kind: 'text', text: payload } : payload)
  };
}
