<script>
  import { IconFingerprint, IconKey, IconLock, IconShieldLock } from '@tabler/icons-svelte';

  export let theme = 'light';
</script>

<div class="auth-ambient" class:dark={theme === 'dark'} aria-hidden="true">
  <span class="auth-ambient-glow glow-a"></span>
  <span class="auth-ambient-glow glow-b"></span>
  <span class="auth-ambient-glow glow-c"></span>
  <span class="auth-orbit orbit-a"></span>
  <span class="auth-orbit orbit-b"></span>
  <span class="auth-orbit-core"><IconLock size={34} stroke={1.55} /></span>
</div>

<div class="auth-security-icons" aria-hidden="true">
  <span class="auth-security-icon auth-security-icon-lock"><IconLock size={24} stroke={1.8} /></span>
  <span class="auth-security-icon auth-security-icon-fingerprint"><IconFingerprint size={24} stroke={1.7} /></span>
  <span class="auth-security-icon auth-security-icon-key"><IconKey size={24} stroke={1.8} /></span>
  <span class="auth-security-icon auth-security-icon-shield"><IconShieldLock size={24} stroke={1.8} /></span>
</div>

<style>
  :global {
    .auth-ambient {
      position: fixed;
      z-index: 0;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
      contain: strict;
    }

    .auth-ambient-glow {
      position: absolute;
      border-radius: 50%;
      filter: blur(72px);
      opacity: 0.16;
      will-change: transform;
      animation: auth-ambient-drift 18s ease-in-out infinite;
    }

    .glow-a {
      top: 6%;
      right: -8%;
      width: min(420px, 58vw);
      height: min(420px, 58vw);
      background: #8b5cf6;
    }

    .glow-b {
      bottom: -16%;
      left: -8%;
      width: min(360px, 52vw);
      height: min(360px, 52vw);
      background: #4f46a5;
      animation-delay: -7s;
    }

    .glow-c {
      top: 42%;
      left: 38%;
      width: min(280px, 40vw);
      height: min(280px, 40vw);
      background: #6366f1;
      opacity: 0.1;
      animation-delay: -12s;
    }

    .auth-orbit {
      position: absolute;
      top: 52%;
      left: 14%;
      border: 1px solid rgba(139, 92, 246, 0.18);
      border-radius: 50%;
      transform: translate(-50%, -50%);
      opacity: 0.55;
    }

    .orbit-a {
      width: min(340px, 42vw);
      height: min(340px, 42vw);
    }

    .orbit-b {
      width: min(220px, 28vw);
      height: min(220px, 28vw);
      border-color: rgba(139, 92, 246, 0.28);
      background: radial-gradient(circle, rgba(118, 81, 213, 0.12), transparent 68%);
    }

    .auth-orbit-core {
      position: absolute;
      top: 52%;
      left: 14%;
      display: grid;
      width: min(88px, 14vw);
      height: min(88px, 14vw);
      place-items: center;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 22px;
      background: linear-gradient(145deg, #1c1828, #111219);
      color: #a884f1;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.08),
        0 18px 42px rgba(0, 0, 0, 0.28);
      transform: translate(-50%, -50%);
    }

    .auth-ambient:not(.dark) .auth-orbit {
      border-color: rgba(99, 102, 241, 0.16);
    }

    .auth-ambient:not(.dark) .orbit-b {
      background: radial-gradient(circle, rgba(99, 102, 241, 0.08), transparent 68%);
    }

    .auth-ambient:not(.dark) .auth-orbit-core {
      background: linear-gradient(145deg, #ffffff, #ece8fb);
      color: #6d53c7;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.9),
        0 16px 34px rgba(88, 70, 160, 0.12);
    }

    .auth-security-icons {
      position: fixed;
      z-index: 0;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
      contain: layout paint;
    }

    .auth-security-icon {
      position: absolute;
      display: grid;
      width: 48px;
      height: 48px;
      place-items: center;
      border: 1px solid rgba(118, 81, 213, 0.2);
      border-radius: 15px;
      background: rgba(255, 255, 255, 0.72);
      color: #6d53c7;
      opacity: 0.58;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7);
      transform: translateZ(0);
      animation: auth-security-drift 14s ease-in-out infinite;
    }

    .auth-security-icon-lock {
      top: 18%;
      left: 6%;
    }

    .auth-security-icon-fingerprint {
      top: 8%;
      left: 28%;
      animation-delay: -3s;
    }

    .auth-security-icon-key {
      top: 12%;
      right: 9%;
      animation-delay: -6s;
    }

    .auth-security-icon-shield {
      right: 6%;
      bottom: 16%;
      animation-delay: -9s;
    }

    :root[data-theme="dark"] .auth-security-icon {
      border-color: rgba(168, 132, 241, 0.18);
      background: rgba(20, 21, 29, 0.82);
      color: #a884f1;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
    }

    @keyframes auth-security-drift {
      0%,
      100% {
        transform: translate3d(0, 0, 0);
      }
      50% {
        transform: translate3d(0, -4px, 0);
      }
    }

    @keyframes auth-ambient-drift {
      0%,
      100% {
        transform: translate3d(0, 0, 0) scale(1);
      }
      50% {
        transform: translate3d(12px, -10px, 0) scale(1.04);
      }
    }
  }
</style>
