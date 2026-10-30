<script>
  import { onDestroy } from 'svelte';
  import { IconEye, IconEyeOff } from '../icons.js';

  /** Where the form starts: 'signin' (email + password) or 'create' (email a code first). */
  export let start = 'signin';
  /** Tighter spacing for menus and sheets. */
  export let compact = false;
  /** async ({ email, password }) => void. Throw an Error with a message to show. */
  export let onSignIn = async () => {};
  /** async (email) => void. Emails a 6-digit code. */
  export let onSendCode = async () => {};
  /** async ({ email, code, password }) => void. Checks the code and sets the password. */
  export let onVerify = async () => {};

  const uid = Math.random().toString(36).slice(2, 8);
  /** 'signin' | 'email' | 'code' */
  let step = start === 'create' ? 'email' : 'signin';
  /** 'create' | 'reset' */
  let purpose = start === 'create' ? 'create' : 'reset';
  let email = '';
  let password = '';
  let code = '';
  let newPassword = '';
  let reveal = false;
  let busy = false;
  let error = '';
  let resendIn = 0;
  let timer;

  onDestroy(() => clearInterval(timer));

  function startResendTimer() {
    resendIn = 30;
    clearInterval(timer);
    timer = setInterval(() => {
      resendIn -= 1;
      if (resendIn <= 0) clearInterval(timer);
    }, 1000);
  }

  function go(next, kind = purpose) {
    step = next;
    purpose = kind;
    error = '';
    reveal = false;
  }

  async function run(task) {
    if (busy) return;
    busy = true;
    error = '';
    try {
      await task();
      // Success leaves the page (the app reloads into the account), so stay busy.
    } catch (err) {
      error = err?.message || 'Something went wrong. Try again.';
      busy = false;
    }
  }

  function signIn() {
    if (!email.trim() || !password) {
      error = 'Enter your email and password.';
      return;
    }
    void run(() => onSignIn({ email: email.trim(), password }));
  }

  async function sendCode() {
    if (!email.trim()) {
      error = 'Enter your email.';
      return;
    }
    if (busy) return;
    busy = true;
    error = '';
    try {
      await onSendCode(email.trim());
      step = 'code';
      code = '';
      startResendTimer();
    } catch (err) {
      error = err?.message || "We couldn't send the code. Try again.";
    } finally {
      busy = false;
    }
  }

  function verify() {
    if (code.replace(/\D/g, '').length !== 6) {
      error = 'Enter the 6-digit code from the email.';
      return;
    }
    if (newPassword.length < 8) {
      error = 'Use at least 8 characters for your password.';
      return;
    }
    void run(() => onVerify({ email: email.trim(), code, password: newPassword }));
  }
</script>

<div class="esf" class:compact>
  {#if step === 'signin'}
    <form on:submit|preventDefault={signIn} novalidate>
      <label for="esf-email-{uid}">Email</label>
      <input
        id="esf-email-{uid}"
        type="email"
        inputmode="email"
        autocomplete="email"
        autocapitalize="off"
        spellcheck="false"
        placeholder="you@example.com"
        bind:value={email}
      />
      <label for="esf-pass-{uid}">Password</label>
      <div class="esf-pass">
        <input
          id="esf-pass-{uid}"
          type={reveal ? 'text' : 'password'}
          autocomplete="current-password"
          value={password}
          on:input={(event) => (password = event.currentTarget.value)}
        />
        <button type="button" class="esf-eye" aria-label={reveal ? 'Hide password' : 'Show password'} on:click={() => (reveal = !reveal)}>
          {#if reveal}<IconEyeOff size={16} stroke={1.8} />{:else}<IconEye size={16} stroke={1.8} />{/if}
        </button>
      </div>
      {#if error}<p class="esf-error" role="alert">{error}</p>{/if}
      <button type="submit" class="esf-primary rd-btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <div class="esf-links">
        <button type="button" on:click={() => go('email', 'reset')}>Forgot password?</button>
        <button type="button" on:click={() => go('email', 'create')}>New? Create with email</button>
      </div>
    </form>
  {:else if step === 'email'}
    <form on:submit|preventDefault={sendCode} novalidate>
      <p class="esf-title">{purpose === 'create' ? 'Create a login with your email' : 'Reset your password'}</p>
      <p class="esf-sub">We will email you a 6-digit code to prove the address is yours.</p>
      <label for="esf-email2-{uid}">Email</label>
      <input
        id="esf-email2-{uid}"
        type="email"
        inputmode="email"
        autocomplete="email"
        autocapitalize="off"
        spellcheck="false"
        placeholder="you@example.com"
        bind:value={email}
      />
      {#if error}<p class="esf-error" role="alert">{error}</p>{/if}
      <button type="submit" class="esf-primary rd-btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Email me a code'}</button>
      <div class="esf-links">
        <button type="button" on:click={() => go('signin')}>I already have a password</button>
      </div>
    </form>
  {:else}
    <form on:submit|preventDefault={verify} novalidate>
      <p class="esf-sub">We sent a 6-digit code to <strong>{email.trim()}</strong>. It expires in 10 minutes.</p>
      <label for="esf-code-{uid}">Code</label>
      <input
        id="esf-code-{uid}"
        class="esf-code"
        inputmode="numeric"
        autocomplete="one-time-code"
        maxlength="7"
        placeholder="123456"
        bind:value={code}
      />
      <label for="esf-new-{uid}">{purpose === 'create' ? 'Choose a password' : 'New password'}</label>
      <div class="esf-pass">
        <input
          id="esf-new-{uid}"
          type={reveal ? 'text' : 'password'}
          autocomplete="new-password"
          value={newPassword}
          on:input={(event) => (newPassword = event.currentTarget.value)}
        />
        <button type="button" class="esf-eye" aria-label={reveal ? 'Hide password' : 'Show password'} on:click={() => (reveal = !reveal)}>
          {#if reveal}<IconEyeOff size={16} stroke={1.8} />{:else}<IconEye size={16} stroke={1.8} />{/if}
        </button>
      </div>
      <p class="esf-hint">At least 8 characters.</p>
      {#if error}<p class="esf-error" role="alert">{error}</p>{/if}
      <button type="submit" class="esf-primary rd-btn-primary" disabled={busy}>
        {busy ? 'Checking…' : purpose === 'create' ? 'Create login' : 'Save password and sign in'}
      </button>
      <div class="esf-links">
        <button type="button" disabled={resendIn > 0 || busy} on:click={sendCode}>
          {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
        </button>
        <button type="button" on:click={() => go('email')}>Use another email</button>
      </div>
    </form>
  {/if}
</div>

<style>
  .esf form { display: grid; gap: 8px; }
  .esf label { margin-top: 2px; color: var(--color-mute); font-size: 12px; font-weight: 600; }
  .esf input {
    width: 100%;
    height: 44px;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    background: var(--color-paper);
    padding: 0 12px;
    color: var(--color-ink);
    font: inherit;
    font-size: 15px;
    outline: none;
    transition: border-color 150ms ease, box-shadow 150ms ease;
  }
  .esf input:focus {
    border-color: color-mix(in oklab, var(--color-accent) 60%, var(--color-line));
    box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent) 16%, transparent);
  }
  .esf .esf-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 18px; letter-spacing: 0.3em; }
  .esf-pass { position: relative; }
  .esf-pass input { padding-right: 44px; }
  .esf-eye {
    position: absolute;
    top: 50%;
    right: 6px;
    display: grid;
    width: 32px;
    height: 32px;
    place-items: center;
    border-radius: 999px;
    color: var(--color-mute);
    transform: translateY(-50%);
  }
  .esf-eye:hover { background: var(--color-paper-3); color: var(--color-ink); }
  .esf-title { margin: 0; color: var(--color-ink); font-size: 15px; font-weight: 650; }
  .esf-sub, .esf-hint { margin: 0; color: var(--color-mute); font-size: 12.5px; line-height: 1.45; }
  .esf-sub strong { color: var(--color-ink); font-weight: 600; overflow-wrap: anywhere; }
  .esf-error {
    margin: 2px 0 0;
    border: 1px solid color-mix(in oklab, var(--color-danger, #e5484d) 45%, var(--color-line));
    border-radius: 10px;
    background: color-mix(in oklab, var(--color-danger, #e5484d) 10%, transparent);
    padding: 7px 10px;
    color: var(--color-ink);
    font-size: 12.5px;
    line-height: 1.4;
  }
  .esf-primary {
    height: 44px;
    margin-top: 6px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 650;
  }
  .esf-primary:disabled { opacity: 0.6; }
  .esf-links { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 12px; margin-top: 2px; }
  .esf-links button {
    color: color-mix(in oklab, var(--color-accent) 75%, var(--color-ink));
    font-size: 12.5px;
    font-weight: 600;
  }
  .esf-links button:hover:not(:disabled) { text-decoration: underline; }
  .esf-links button:disabled { color: var(--color-mute); cursor: default; }
  .compact form { gap: 6px; }
  .compact input { height: 40px; font-size: 14px; }
  .compact .esf-primary { height: 40px; }
  @media (max-width: 639px) {
    .esf input { font-size: 16px; }
  }
</style>
