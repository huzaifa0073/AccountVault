const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/** Demo-only generator so the redesign can show the generate affordance without vault crypto. */
export function generatePassword(length = 20) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += PASSWORD_ALPHABET[Math.floor(Math.random() * PASSWORD_ALPHABET.length)];
  }
  return out;
}

export function generateEmail(username = 'vault') {
  const slug = username.toLowerCase().replace(/[^a-z0-9]/g, '') || 'vault';
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${slug}${suffix}@privatesolution.org`;
}

export function statusTone(status) {
  if (status === 'Active') return 'ok';
  if (status === 'Expired') return 'warn';
  if (status === 'Obsolete') return 'neutral';
  return 'neutral';
}

export function initialOf(value = '') {
  return (value.trim()[0] || '?').toUpperCase();
}

export function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}
