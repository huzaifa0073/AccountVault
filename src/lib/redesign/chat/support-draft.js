import { SUPPORT_LIMITS, supportCategoryLabel } from '../../support-shared.js';

/** Phrases that always mean "get me to a human". */
const EXPLICIT_SUPPORT =
  /\b(?:need (?:some )?(?:help|support)|contact (?:support|someone|somebody|a human|a person|you|the team)|talk to (?:someone|somebody|a human|a person|support|the team)|report (?:a |an )?(?:bug|problem|issue)|(?:create|open|file|submit|raise|start|make) (?:a |an )?(?:support )?(?:ticket|case|request)|support ticket|something(?:'s| is)? (?:broken|wrong|not working)|customer (?:service|support)|get support)\b/i;

/** Problem descriptions that are worth offering a ticket for. */
const PROBLEM_STATEMENT =
  /\b(?:bug|broken|glitch(?:y|ed)?|crash(?:es|ed|ing)?|error|stuck|freez(?:e|es|ing)|not working|(?:does|do|is|are|was|were)n'?t (?:work|working|load|loading|show|showing|receiv\w*|arriv\w*|sav\w*|send\w*)|not (?:receiv\w*|load\w*|show\w*|get+ing|arriv\w*|send\w*|sav\w*)|fail(?:s|ed|ing)?|charged twice|double charged)\b/i;

const CATEGORY_RULES = [
  ['billing', /\b(?:bill(?:ing|ed)?|charged?|charges|refund|payment|paid|invoice|subscription|renew\w*|receipt)\b/i],
  ['feature', /\b(?:feature|would be (?:nice|great|cool)|please add|could you add|can you add|suggest\w*|wish|idea)\b/i],
  ['complaint', /\b(?:complain\w*|terrible|awful|unhappy|disappointed|frustrat\w*|feedback|rude)\b/i],
  ['bug', PROBLEM_STATEMENT],
  ['account', /\b(?:account|log ?in|sign ?in|pin|password|google|locked out)\b/i]
];

const FILLER = new Set(
  (
    'i im i\'m me my we you your it its a an the to of for with and or but so please pls can could would ' +
    'like want need needs some help support hi hey hello there ticket tickets create open file make submit ' +
    'raise start contact someone somebody human person team talk report bug problem issue something ' +
    'is are was broken wrong not working customer service get a case request thanks thank'
  ).split(' ')
);

export function isSupportIntent(value) {
  const input = String(value || '');
  return EXPLICIT_SUPPORT.test(input) || PROBLEM_STATEMENT.test(input);
}

function meaningfulWordCount(input) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !FILLER.has(word)).length;
}

function subjectFrom(input) {
  const first = input.split(/(?<=[.!?])\s+|\n+/)[0] || input;
  let subject = first.replace(/[.!?\s]+$/, '').replace(/\s+/g, ' ').trim();
  const max = Math.min(90, SUPPORT_LIMITS.subject);
  if (subject.length > max) {
    subject = `${subject.slice(0, max).replace(/\s+\S*$/, '')}…`;
  }
  return subject ? subject[0].toUpperCase() + subject.slice(1) : '';
}

/**
 * Turn a chat message into a ticket draft for the user to review.
 * `needsDetails` means the message only asked for support ("create a ticket")
 * and Lilly should ask what is going on first.
 */
export function buildSupportDraft(value) {
  const input = String(value || '').trim().slice(0, SUPPORT_LIMITS.body);
  const category = CATEGORY_RULES.find(([, pattern]) => pattern.test(input))?.[0] || 'other';
  return {
    category,
    categoryLabel: supportCategoryLabel(category),
    subject: subjectFrom(input),
    description: input,
    needsDetails: meaningfulWordCount(input) < 2
  };
}
