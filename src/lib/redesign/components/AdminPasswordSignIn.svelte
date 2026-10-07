<script>
  import { createEventDispatcher } from 'svelte';
  import Button from './Button.svelte';

  /** Unique per page so labels stay linked to their inputs. */
  export let idPrefix = 'admin-pw';

  const dispatch = createEventDispatcher();

  let email = '';
  let password = '';
  let busy = false;
  let error = '';

  async function submit() {
    error = '';
    if (!email.trim() || !password.trim()) {
      error = 'Enter the email and password you were given.';
      return;
    }
    busy = true;
    try {
      const response = await fetch('/api/auth/admin-login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        error = data.error || 'Could not sign in. Try again.';
        return;
      }
      password = '';
      dispatch('signedIn', data);
    } catch {
      error = 'Could not reach LoginScout. Check your connection and try again.';
    } finally {
      busy = false;
    }
  }
</script>

<form class="pw-form" on:submit|preventDefault={submit} aria-labelledby="{idPrefix}-title">
  <div class="divider" aria-hidden="true"><span>or</span></div>
  <p id="{idPrefix}-title" class="title">Sign in with an emergency admin login</p>
  <label for="{idPrefix}-email">Email</label>
  <input
    id="{idPrefix}-email"
    type="email"
    autocomplete="username"
    inputmode="email"
    bind:value={email}
    disabled={busy}
    placeholder="helper@example.com"
  />
  <label for="{idPrefix}-password">Password</label>
  <input
    id="{idPrefix}-password"
    type="password"
    autocomplete="current-password"
    autocapitalize="off"
    spellcheck="false"
    bind:value={password}
    disabled={busy}
    placeholder="xxxxx-xxxxx-xxxxx-xxxxx"
  />
  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
  <Button type="submit" variant="secondary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
  <p class="hint">A LoginScout admin creates these logins on the admin page and can revoke them at any time.</p>
</form>

<style>
  .pw-form { display: grid; gap: 6px; width: 100%; max-width: 22rem; text-align: left; }
  .divider { display: flex; align-items: center; gap: 10px; margin: 8px 0 4px; color: var(--color-mute); font-size: 12px; }
  .divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: var(--color-line); }
  .title { font-size: 13px; font-weight: 600; color: var(--color-ink); margin-bottom: 2px; }
  label { font-size: 12px; font-weight: 500; color: var(--color-mute); }
  input {
    width: 100%;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    background: var(--color-paper-2);
    padding: 9px 12px;
    font-size: 14px;
    color: var(--color-ink);
    outline: none;
  }
  input:focus { border-color: var(--color-accent); }
  .error { font-size: 12px; color: var(--color-danger); }
  .hint { font-size: 11px; color: var(--color-mute); line-height: 1.45; }
</style>
