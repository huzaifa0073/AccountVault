import { writable } from 'svelte/store';

/** Unread support replies for the signed-in user (drives Settings/Support badges). */
export const supportUnread = writable({ count: 0, latestTicketId: null });

/** Admin: tickets with unread customer activity. */
export const adminSupportUnread = writable(0);

/** Draft handed from Ask Lilly to the Settings → Support form ("Edit"). */
export const supportPrefill = writable(null);

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Support request failed.');
    error.status = response.status;
    error.code = data.code;
    throw error;
  }
  return data;
}

/** User-side support API. `credentials` is vault state's mailCredentials. */
export function supportApi(action, payload = {}, credentials = {}) {
  return postJson('/api/support', { action, ...credentials, ...payload });
}

export function adminSupportApi(action, payload = {}) {
  return postJson('/api/admin', { action, ...payload });
}

export async function refreshSupportUnread(credentials = {}) {
  try {
    const data = await supportApi('unread', {}, credentials);
    supportUnread.set({ count: Number(data.unreadCount) || 0, latestTicketId: data.latestTicketId || null });
  } catch {
    /* keep the last known count */
  }
}

/**
 * Upload one file with progress. Returns { promise, abort }.
 * @param {File} file
 * @param {{ credentials?: { username?: string, authHash?: string }, admin?: boolean, onProgress?: (fraction: number) => void }} options
 */
export function uploadSupportFile(file, { credentials = {}, admin = false, onProgress } = {}) {
  const xhr = new XMLHttpRequest();
  const promise = new Promise((resolve, reject) => {
    xhr.open('POST', '/api/support/upload');
    xhr.withCredentials = true;
    xhr.setRequestHeader('content-type', 'application/octet-stream');
    xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name || 'attachment'));
    if (admin) {
      xhr.setRequestHeader('x-support-role', 'admin');
    } else if (credentials.username && credentials.authHash) {
      xhr.setRequestHeader('x-support-user', credentials.username);
      xhr.setRequestHeader('x-support-auth', credentials.authHash);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.attachment) resolve(data.attachment);
      else reject(new Error(data.error || 'Upload failed.'));
    };
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection.'));
    xhr.onabort = () => reject(Object.assign(new Error('Upload canceled.'), { aborted: true }));
    xhr.send(file);
  });
  return { promise, abort: () => xhr.abort() };
}

export function formatSupportDate(value, { time = false } = {}) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
    ...(time ? { hour: 'numeric', minute: '2-digit' } : {})
  });
}

/**
 * Keep still-valid signed attachment URLs from the previous copy of a ticket so
 * polling does not reload every image.
 */
export function mergeSignedUrls(next, previous) {
  if (!previous || !next) return next;
  const old = new Map();
  for (const message of previous.messages || []) {
    for (const file of message.attachments || []) old.set(file.id, file.url);
  }
  const now = Math.floor(Date.now() / 1000);
  for (const message of next.messages || []) {
    for (const file of message.attachments || []) {
      const prior = old.get(file.id);
      const exp = Number(new URLSearchParams(String(prior || '').split('?')[1] || '').get('exp'));
      if (prior && exp - now > 120) file.url = prior;
    }
  }
  return next;
}
