<script>
  import {
    IconArrowLeft,
    IconArrowRight,
    IconBrandDiscord,
    IconCheck,
    IconChevronRight,
    IconDeviceGamepad2,
    IconFingerprint,
    IconKey,
    IconLock,
    IconMail,
    IconShieldCheck,
    IconSparkles,
    IconWorld
  } from '@tabler/icons-svelte';
  import Paywall from './Paywall.svelte';

  export let initialStep = 0;
  export let isUnlocked = false;
  export let accountCount = 0;
  export let billing = { plan: 'free' };
  export let billingBusy = '';
  export let billingMessage = '';
  export let onCreateVault = () => {};
  export let onCheckout = () => {};
  export let onFinish = () => {};

  const totalSteps = 7;
  const useCases = [
    { id: 'gaming', label: 'Gaming', detail: 'Launchers, consoles, and game accounts', icon: IconDeviceGamepad2 },
    { id: 'email', label: 'Email', detail: 'Personal and recovery inboxes', icon: IconMail },
    { id: 'social', label: 'Social', detail: 'Communities and connected profiles', icon: IconBrandDiscord },
    { id: 'other', label: 'Everything else', detail: 'Subscriptions, work, and custom logins', icon: IconWorld }
  ];

  let step = Math.min(Math.max(Number(initialStep) || 0, 0), totalSteps - 1);
  let lastInitialStep = Number(initialStep) || 0;
  let selectedUses = ['gaming'];
  let direction = 1;

  $: if ((Number(initialStep) || 0) !== lastInitialStep) {
    step = Math.min(Math.max(Number(initialStep) || 0, 0), totalSteps - 1);
    lastInitialStep = Number(initialStep) || 0;
  }

  function goTo(nextStep) {
    direction = nextStep > step ? 1 : -1;
    step = Math.min(Math.max(nextStep, 0), totalSteps - 1);
    const url = new URL(window.location.href);
    url.searchParams.set('step', String(step));
    window.history.replaceState(null, '', `${url.pathname}?${url.searchParams.toString()}`);
  }

  function next() {
    goTo(step + 1);
  }

  function back() {
    goTo(step - 1);
  }

  function toggleUse(id) {
    selectedUses = selectedUses.includes(id)
      ? selectedUses.filter((item) => item !== id)
      : [...selectedUses, id];
  }

  function handleSetup() {
    if (isUnlocked) next();
    else onCreateVault(step + 1);
  }
</script>

<svelte:head>
  <title>Welcome to Account Vault</title>
  <meta
    name="description"
    content="Set up your private Account Vault and keep every login organized in one secure place."
  />
</svelte:head>

<main class="onboarding-shell">
  <div class="onboarding-ambient" aria-hidden="true">
    <span class="ambient-one"></span>
    <span class="ambient-two"></span>
  </div>

  <header class="onboarding-header">
    <a class="onboarding-brand" href="/">
      <span><IconLock size={19} stroke={2.1} /></span>
      <strong>Account Vault</strong>
    </a>
    <div class="onboarding-progress" aria-label={`Onboarding step ${step + 1} of ${totalSteps}`}>
      {#each Array(totalSteps) as _, index}
        <span class:complete={index <= step}></span>
      {/each}
    </div>
    <button class="skip-link" type="button" on:click={() => onFinish(false)}>Skip</button>
  </header>

  <section class:paywall-step={step === 6} class="onboarding-stage">
    {#key step}
      <div class:reverse={direction < 0} class="step-frame">
        {#if step === 0}
          <div class="step-layout welcome-layout">
            <div class="step-copy">
              <p class="step-kicker">Your private account library</p>
              <h1>Every account. Always within reach.</h1>
              <p>Organize gaming, email, social, and subscription logins without losing the details that matter.</p>
              <button class="onboarding-primary" type="button" on:click={next}>
                Get started <IconArrowRight size={19} stroke={2.3} />
              </button>
              <button class="returning-link" type="button" on:click={() => onFinish(false)}>I already have a vault</button>
            </div>

            <div class="vault-orbit" aria-hidden="true">
              <span class="orbit orbit-large"></span>
              <span class="orbit orbit-small"></span>
              <span class="orbit-lock"><IconLock size={48} stroke={1.55} /></span>
              <span class="orbit-chip chip-game"><IconDeviceGamepad2 size={22} stroke={1.8} /></span>
              <span class="orbit-chip chip-mail"><IconMail size={21} stroke={1.8} /></span>
              <span class="orbit-chip chip-key"><IconKey size={21} stroke={1.8} /></span>
            </div>
          </div>
        {:else if step === 1}
          <div class="centered-step">
            <div class="step-icon"><IconSparkles size={27} stroke={1.8} /></div>
            <p class="step-kicker">Less searching, more playing</p>
            <h1>One calm place for the details you forget.</h1>
            <p class="step-lead">Find usernames, recovery notes, linked accounts, and renewal dates in seconds.</p>

            <div class="benefit-stack">
              <article>
                <IconFingerprint size={23} stroke={1.8} />
                <span><strong>Unlock quickly</strong><small>Your four-digit PIN opens the vault on trusted devices.</small></span>
                <IconChevronRight class="benefit-chevron" size={18} stroke={2} />
              </article>
              <article>
                <IconShieldCheck size={23} stroke={1.8} />
                <span><strong>Keep context together</strong><small>Store recovery details and connected profiles beside each login.</small></span>
                <IconChevronRight class="benefit-chevron" size={18} stroke={2} />
              </article>
              <article>
                <IconWorld size={23} stroke={1.8} />
                <span><strong>Reach it anywhere</strong><small>Your encrypted library stays synced across your devices.</small></span>
                <IconChevronRight class="benefit-chevron" size={18} stroke={2} />
              </article>
            </div>
          </div>
        {:else if step === 2}
          <div class="centered-step uses-step">
            <p class="step-kicker">Make it yours</p>
            <h1>What will you keep in your vault?</h1>
            <p class="step-lead">Pick everything that fits. You can organize more later.</p>

            <div class="use-grid">
              {#each useCases as use}
                <button
                  class:selected={selectedUses.includes(use.id)}
                  type="button"
                  aria-pressed={selectedUses.includes(use.id)}
                  on:click={() => toggleUse(use.id)}
                >
                  <span class="use-icon"><svelte:component this={use.icon} size={23} stroke={1.8} /></span>
                  <span><strong>{use.label}</strong><small>{use.detail}</small></span>
                  <span class="use-check"><IconCheck size={15} stroke={2.6} /></span>
                </button>
              {/each}
            </div>
          </div>
        {:else if step === 3}
          <div class="step-layout security-layout">
            <div class="security-visual" aria-hidden="true">
              <span class="security-ring ring-one"></span>
              <span class="security-ring ring-two"></span>
              <span class="security-shield"><IconShieldCheck size={68} stroke={1.35} /></span>
            </div>
            <div class="step-copy">
              <p class="step-kicker">Security you control</p>
              <h1>Your vault is encrypted before it syncs.</h1>
              <p>Account Vault protects your library with device-side encryption and a PIN only you know.</p>
              <div class="security-points">
                <span><IconCheck size={17} stroke={2.5} /> AES-GCM encryption</span>
                <span><IconCheck size={17} stroke={2.5} /> PIN-derived vault key</span>
                <span><IconCheck size={17} stroke={2.5} /> Encrypted cloud backup</span>
              </div>
            </div>
          </div>
        {:else if step === 4}
          <div class="centered-step setup-step">
            <div class="step-icon"><IconKey size={27} stroke={1.8} /></div>
            <p class="step-kicker">Quick setup</p>
            <h1>{isUnlocked ? 'Your vault is ready.' : 'Create your private vault.'}</h1>
            <p class="step-lead">
              {isUnlocked
                ? 'Your secure account library is unlocked. Let us show you what comes next.'
                : 'Choose a vault username or Google sign-in, then protect it with your four-digit PIN.'}
            </p>

            <div class="setup-summary">
              <span><IconCheck size={18} stroke={2.5} /> Takes about one minute</span>
              <span><IconCheck size={18} stroke={2.5} /> No card required</span>
              <span><IconCheck size={18} stroke={2.5} /> Five accounts included free</span>
            </div>

            <button class="onboarding-primary wide" type="button" on:click={handleSetup}>
              {isUnlocked ? 'Continue' : 'Create my vault'} <IconArrowRight size={19} stroke={2.3} />
            </button>
          </div>
        {:else if step === 5}
          <div class="centered-step unlocked-step">
            <div class="unlocked-mark"><IconCheck size={34} stroke={2.4} /></div>
            <p class="step-kicker">Everything in one place</p>
            <h1>{accountCount ? `${accountCount} ${accountCount === 1 ? 'account' : 'accounts'}, organized.` : 'Your first win starts here.'}</h1>
            <p class="step-lead">Add an account once, then find every detail without digging through inboxes or reset screens.</p>

            <div class="value-strip">
              <span><strong>Fast search</strong><small>Find anything as you type</small></span>
              <span><strong>Secure backup</strong><small>Encrypted cloud sync</small></span>
              <span><strong>Easy recovery</strong><small>Keep useful notes nearby</small></span>
            </div>
          </div>
        {:else}
          <Paywall
            embedded={true}
            {billing}
            busy={billingBusy}
            message={billingMessage}
            {onCheckout}
          />
          <button class="paywall-skip" type="button" on:click={() => onFinish(true)}>Continue with Free</button>
        {/if}
      </div>
    {/key}
  </section>

  {#if step > 0 && step < 6}
    <footer class="onboarding-controls">
      <button class="back-button" type="button" aria-label="Previous step" on:click={back}>
        <IconArrowLeft size={19} stroke={2.2} /> Back
      </button>
      {#if step !== 4}
        <button class="onboarding-primary compact" type="button" on:click={next}>
          Continue <IconArrowRight size={18} stroke={2.3} />
        </button>
      {/if}
    </footer>
  {/if}
</main>

<style>
  :global(body:has(.onboarding-shell)) {
    background: #080a0f;
  }

  .onboarding-shell {
    position: relative;
    display: grid;
    min-height: 100dvh;
    grid-template-rows: auto 1fr auto;
    isolation: isolate;
    overflow: hidden;
    background:
      radial-gradient(circle at 12% 10%, rgba(115, 77, 214, 0.13), transparent 26%),
      radial-gradient(circle at 88% 82%, rgba(83, 58, 165, 0.1), transparent 25%),
      #080a0f;
    color: #f3f2f7;
    --text: #f3f2f7;
    --muted: #a9a5b4;
    --border: rgba(255, 255, 255, 0.1);
    --panel-soft: rgba(255, 255, 255, 0.045);
    --panel-strong: #11131a;
    --page: #080a0f;
    --accent: #7651d5;
    --active: #79d993;
  }

  .onboarding-ambient {
    position: fixed;
    z-index: -1;
    inset: 0;
    pointer-events: none;
  }

  .onboarding-ambient span {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0.13;
  }

  .ambient-one {
    top: 8%;
    right: -9%;
    width: 380px;
    height: 380px;
    background: #8b5cf6;
  }

  .ambient-two {
    bottom: -15%;
    left: -7%;
    width: 320px;
    height: 320px;
    background: #4f46a5;
  }

  .onboarding-header {
    display: grid;
    width: min(1180px, calc(100% - 40px));
    min-height: 70px;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 24px;
    margin: 0 auto;
  }

  .onboarding-brand {
    display: inline-flex;
    width: fit-content;
    align-items: center;
    gap: 10px;
    color: #f3f2f7;
    font-size: 0.86rem;
    text-decoration: none;
  }

  .onboarding-brand > span {
    display: grid;
    width: 32px;
    height: 32px;
    place-items: center;
    border-radius: 10px;
    background: #7651d5;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  }

  .onboarding-progress {
    display: grid;
    grid-template-columns: repeat(7, 28px);
    gap: 5px;
  }

  .onboarding-progress span {
    height: 3px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.11);
    transition: background 260ms ease, transform 260ms ease;
  }

  .onboarding-progress span.complete {
    background: #8a63e8;
    transform: scaleX(1.04);
  }

  .skip-link {
    justify-self: end;
    border: 0;
    padding: 8px;
    background: transparent;
    color: #a9a5b4;
    font-size: 0.8rem;
    font-weight: 750;
  }

  .onboarding-stage {
    display: grid;
    width: min(1080px, calc(100% - 40px));
    place-items: center;
    margin: 0 auto;
    padding: 24px 0;
  }

  .onboarding-stage.paywall-step {
    align-items: start;
    overflow-y: auto;
    padding-top: 10px;
  }

  .step-frame {
    width: 100%;
    animation: step-forward 460ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .step-frame.reverse {
    animation-name: step-back;
  }

  .step-layout {
    display: grid;
    grid-template-columns: minmax(0, 0.92fr) minmax(380px, 1.08fr);
    align-items: center;
    gap: clamp(42px, 8vw, 100px);
  }

  .step-copy h1,
  .centered-step h1 {
    margin: 0;
    font-size: clamp(2.35rem, 6vw, 4.8rem);
    letter-spacing: -0.065em;
    line-height: 0.98;
  }

  .centered-step h1 {
    max-width: 760px;
    margin-inline: auto;
    font-size: clamp(2.15rem, 5vw, 3.8rem);
  }

  .step-copy > p:not(.step-kicker),
  .step-lead {
    max-width: 560px;
    margin: 18px 0 0;
    color: #aaa7b3;
    font-size: clamp(0.96rem, 2vw, 1.08rem);
    line-height: 1.65;
  }

  .centered-step .step-lead {
    margin-inline: auto;
  }

  .step-kicker {
    margin: 0 0 13px;
    color: #9a76ee;
    font-size: 0.74rem;
    font-weight: 900;
    letter-spacing: 0.075em;
    text-transform: uppercase;
  }

  .onboarding-primary {
    display: inline-flex;
    min-height: 52px;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 28px;
    border: 1px solid #8360dc;
    border-radius: 14px;
    padding: 0 22px;
    background: #7651d5;
    color: #faf9ff;
    font-weight: 900;
    box-shadow: 0 16px 34px rgba(94, 60, 178, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.18);
    transition: transform 180ms ease, filter 180ms ease;
  }

  .onboarding-primary:hover {
    filter: brightness(1.08);
  }

  .onboarding-primary:active {
    transform: scale(0.975);
  }

  .onboarding-primary.wide {
    width: min(360px, 100%);
  }

  .onboarding-primary.compact {
    min-height: 44px;
    margin: 0;
    padding-inline: 18px;
  }

  .returning-link {
    display: block;
    margin-top: 14px;
    border: 0;
    padding: 4px 0;
    background: transparent;
    color: #94909d;
    font-size: 0.8rem;
  }

  .vault-orbit {
    position: relative;
    width: min(470px, 45vw);
    aspect-ratio: 1;
    justify-self: center;
  }

  .orbit {
    position: absolute;
    border: 1px solid rgba(139, 92, 246, 0.22);
    border-radius: 50%;
  }

  .orbit-large {
    inset: 6%;
  }

  .orbit-small {
    inset: 25%;
    background: radial-gradient(circle, rgba(118, 81, 213, 0.13), transparent 68%);
  }

  .orbit-lock,
  .orbit-chip {
    position: absolute;
    display: grid;
    place-items: center;
    border: 1px solid rgba(255, 255, 255, 0.11);
    background: #14151d;
    color: #a884f1;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 22px 50px rgba(0, 0, 0, 0.28);
  }

  .orbit-lock {
    inset: 35%;
    border-radius: 24px;
    background: linear-gradient(145deg, #1c1828, #111219);
  }

  .orbit-chip {
    width: 56px;
    height: 56px;
    border-radius: 17px;
  }

  .chip-game { top: 13%; left: 12%; }
  .chip-mail { top: 15%; right: 9%; }
  .chip-key { right: 5%; bottom: 16%; }

  .centered-step {
    width: min(820px, 100%);
    margin: 0 auto;
    text-align: center;
  }

  .step-icon,
  .unlocked-mark {
    display: grid;
    width: 56px;
    height: 56px;
    place-items: center;
    margin: 0 auto 18px;
    border: 1px solid rgba(152, 112, 235, 0.38);
    border-radius: 18px;
    background: rgba(118, 81, 213, 0.13);
    color: #a984f3;
  }

  .benefit-stack {
    display: grid;
    width: min(650px, 100%);
    gap: 10px;
    margin: 30px auto 0;
    text-align: left;
  }

  .benefit-stack article {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 14px;
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 16px;
    padding: 15px 17px;
    background: rgba(255, 255, 255, 0.035);
    color: #a984f3;
  }

  .benefit-stack article > span {
    display: grid;
    gap: 4px;
    color: #f3f2f7;
  }

  .benefit-stack small {
    color: #96929f;
    font-size: 0.76rem;
  }

  .benefit-stack :global(.benefit-chevron) {
    color: #67636f;
  }

  .use-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin-top: 30px;
    text-align: left;
  }

  .use-grid button {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 13px;
    min-height: 86px;
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 17px;
    padding: 14px;
    background: rgba(255, 255, 255, 0.035);
    color: #f3f2f7;
    text-align: left;
    transition: border-color 180ms ease, background 180ms ease, transform 180ms ease;
  }

  .use-grid button.selected {
    border-color: #7651d5;
    background: rgba(118, 81, 213, 0.13);
  }

  .use-grid button:active {
    transform: scale(0.985);
  }

  .use-icon {
    display: grid;
    width: 42px;
    height: 42px;
    place-items: center;
    border-radius: 13px;
    background: rgba(255, 255, 255, 0.055);
    color: #aa87f2;
  }

  .use-grid button > span:nth-child(2) {
    display: grid;
    gap: 4px;
  }

  .use-grid small {
    color: #94909d;
    font-size: 0.72rem;
    line-height: 1.35;
  }

  .use-check {
    display: grid;
    width: 24px;
    height: 24px;
    place-items: center;
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: 8px;
    color: transparent;
  }

  .selected .use-check {
    border-color: #7651d5;
    background: #7651d5;
    color: #faf9ff;
  }

  .security-layout {
    grid-template-columns: minmax(340px, 0.9fr) minmax(0, 1.1fr);
  }

  .security-visual {
    position: relative;
    width: min(400px, 40vw);
    aspect-ratio: 1;
    justify-self: center;
  }

  .security-ring {
    position: absolute;
    border: 1px solid rgba(140, 98, 229, 0.22);
    border-radius: 38%;
    transform: rotate(45deg);
  }

  .ring-one { inset: 7%; }
  .ring-two { inset: 24%; border-color: rgba(154, 118, 238, 0.35); }

  .security-shield {
    position: absolute;
    display: grid;
    inset: 34%;
    place-items: center;
    border-radius: 24px;
    background: linear-gradient(145deg, rgba(118, 81, 213, 0.28), rgba(118, 81, 213, 0.08));
    color: #b18df4;
    box-shadow: 0 24px 70px rgba(77, 45, 149, 0.25);
  }

  .security-points,
  .setup-summary {
    display: grid;
    gap: 12px;
    margin-top: 24px;
  }

  .security-points span,
  .setup-summary span {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #c7c4ce;
    font-size: 0.85rem;
  }

  .security-points :global(svg),
  .setup-summary :global(svg) {
    color: #79d993;
  }

  .setup-summary {
    width: fit-content;
    margin: 28px auto 0;
    text-align: left;
  }

  .unlocked-mark {
    border-color: rgba(121, 217, 147, 0.34);
    background: rgba(121, 217, 147, 0.1);
    color: #79d993;
  }

  .value-strip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1px;
    margin-top: 34px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 18px;
    background: rgba(255, 255, 255, 0.09);
  }

  .value-strip span {
    display: grid;
    gap: 5px;
    padding: 20px 16px;
    background: #0e1016;
  }

  .value-strip small {
    color: #8f8b98;
    font-size: 0.72rem;
  }

  .paywall-skip {
    display: block;
    margin: 12px auto 0;
    border: 0;
    padding: 7px 10px;
    background: transparent;
    color: #9b97a4;
    font-size: 0.76rem;
    font-weight: 750;
  }

  .onboarding-controls {
    display: flex;
    width: min(820px, calc(100% - 40px));
    min-height: 76px;
    align-items: center;
    justify-content: space-between;
    margin: 0 auto;
  }

  .back-button {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    border: 0;
    padding: 10px 0;
    background: transparent;
    color: #9b97a4;
    font-size: 0.8rem;
    font-weight: 800;
  }

  @keyframes step-forward {
    from { opacity: 0; transform: translateX(24px) scale(0.992); }
    to { opacity: 1; transform: translateX(0) scale(1); }
  }

  @keyframes step-back {
    from { opacity: 0; transform: translateX(-24px) scale(0.992); }
    to { opacity: 1; transform: translateX(0) scale(1); }
  }

  @media (max-width: 760px) {
    .onboarding-header {
      width: min(100% - 28px, 1180px);
      grid-template-columns: 1fr auto;
    }

    .onboarding-brand strong {
      display: none;
    }

    .onboarding-progress {
      grid-row: 2;
      grid-column: 1 / -1;
      width: 100%;
      grid-template-columns: repeat(7, 1fr);
      margin-bottom: 8px;
    }

    .skip-link {
      grid-column: 2;
      grid-row: 1;
    }

    .onboarding-stage {
      width: min(100% - 32px, 1080px);
      padding: 20px 0;
    }

    .step-layout,
    .security-layout {
      grid-template-columns: 1fr;
      gap: 30px;
      text-align: center;
    }

    .welcome-layout .vault-orbit {
      grid-row: 1;
    }

    .step-copy > p:not(.step-kicker) {
      margin-inline: auto;
    }

    .vault-orbit,
    .security-visual {
      width: min(300px, 78vw);
    }

    .security-points {
      width: fit-content;
      margin-inline: auto;
      text-align: left;
    }

    .use-grid {
      grid-template-columns: 1fr;
    }

    .value-strip {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 440px) {
    .onboarding-stage.paywall-step {
      width: 100%;
      padding-inline: 16px;
    }

    .step-copy h1,
    .centered-step h1 {
      font-size: clamp(2rem, 11vw, 2.8rem);
    }

    .vault-orbit {
      width: 245px;
    }

    .orbit-chip {
      width: 48px;
      height: 48px;
    }

    .benefit-stack article {
      grid-template-columns: auto 1fr;
    }

    .benefit-stack :global(.benefit-chevron) {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .step-frame {
      animation: none;
    }

    .onboarding-progress span,
    .onboarding-primary,
    .use-grid button {
      transition-duration: 0.01ms;
    }
  }
</style>
