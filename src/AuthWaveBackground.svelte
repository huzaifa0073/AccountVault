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
