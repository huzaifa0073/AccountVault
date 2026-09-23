import { providerCallbackUrl } from './oauth.js';

export function discordCallbackUrl(request) {
  return providerCallbackUrl(request, 'discord');
}

export function discordDisplayName(user) {
  return String(user?.global_name || user?.username || '').trim();
}

export function discordAvatarUrl(user) {
  const id = String(user?.id ?? '').trim();
  if (!/^\d{1,32}$/.test(id)) return '';

  const avatar = String(user?.avatar ?? '').trim();
  if (/^(?:a_)?[a-f0-9]{8,64}$/i.test(avatar)) {
    const ext = avatar.startsWith('a_') ? 'gif' : 'png';
    return `https://cdn.discordapp.com/avatars/${id}/${avatar}.${ext}`;
  }

  const discriminator = String(user?.discriminator ?? '0');
  const index = /^[1-9]\d*$/.test(discriminator)
    ? Number(discriminator) % 5
    : Number((BigInt(id) >> 22n) % 6n);
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}
