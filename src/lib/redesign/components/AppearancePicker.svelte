<script>
  import { createEventDispatcher } from 'svelte';
  import {
    ACCENT_OPTIONS,
    MODE_OPTIONS,
    RADIUS_OPTIONS,
    SURFACE_OPTIONS,
    THEME_PRESETS,
    matchingPresetId
  } from '../appearance.js';
  import { IconCheck } from '../icons.js';

  /** @type {import('../appearance.js').AppearancePrefs} */
  export let value = {
    mode: 'system',
    accent: 'neutral',
    radius: 'soft',
    surface: 'solid'
  };

  const dispatch = createEventDispatcher();

  $: activePreset = matchingPresetId(value);

  function patch(partial) {
    dispatch('change', { ...value, ...partial });
  }

  function applyPreset(preset) {
    dispatch('change', { ...preset.prefs });
  }

  /** Preview card background for a mode option */
  function modePreviewStyle(modeId) {
    if (modeId === 'light') {
      return 'background: linear-gradient(145deg, #f4f4f5 0%, #e4e4e7 55%, #fafafa 100%);';
    }
    if (modeId === 'dark') {
      return 'background: linear-gradient(145deg, #171717 0%, #0a0a0a 55%, #262626 100%);';
    }
    return 'background: linear-gradient(90deg, #171717 0%, #171717 50%, #f4f4f5 50%, #f4f4f5 100%);';
  }

  function modePanelStyle(modeId) {
    if (modeId === 'light') return 'background:#fff;border-color:#e5e5e5;';
    if (modeId === 'dark') return 'background:#111;border-color:#333;';
    return 'background: linear-gradient(90deg,#111 0%,#111 50%,#fff 50%,#fff 100%);border-color:#666;';
  }
</script>

<section class="grid gap-6">
  <div>
    <h3 class="text-[13px] font-medium text-ink">Quick themes</h3>
    <p class="mt-0.5 text-[12px] text-mute">One-tap mixes — then tweak colors, shape, and glass below.</p>
    <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {#each THEME_PRESETS as preset (preset.id)}
        <button
          type="button"
          class="rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-colors duration-150 {activePreset ===
          preset.id
            ? 'border-[var(--color-ink)] bg-[var(--color-paper-3)]'
            : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:bg-[var(--color-paper-2)]'}"
          on:click={() => applyPreset(preset)}
        >
          <span class="block text-[13px] font-medium text-ink">{preset.label}</span>
          <span class="mt-0.5 block truncate text-[11px] text-mute">
            {preset.prefs.mode} · {preset.prefs.accent} · {preset.prefs.radius}
            {preset.prefs.surface === 'glass' ? ' · glass' : ''}
          </span>
        </button>
      {/each}
    </div>
  </div>

  <div>
    <h3 class="text-[13px] font-medium text-ink">Mode</h3>
    <p class="mt-0.5 text-[12px] text-mute">Light, dark, or follow the system.</p>
    <div class="mt-3 grid grid-cols-3 gap-2.5">
      {#each MODE_OPTIONS as option (option.id)}
        <button
          type="button"
          class="group text-left"
          aria-pressed={value.mode === option.id}
          on:click={() => patch({ mode: option.id })}
        >
          <div
            class="relative overflow-hidden rounded-[var(--radius-lg)] border-2 p-3 transition-colors duration-150 {value.mode ===
            option.id
              ? 'border-[var(--color-ink)]'
              : 'border-[var(--color-line)] group-hover:border-[var(--color-mute-2)]'}"
            style={modePreviewStyle(option.id)}
          >
            <div
              class="h-14 rounded-[calc(var(--radius-md)-2px)] border shadow-sm"
              style={modePanelStyle(option.id)}
            >
              <div class="flex h-full flex-col justify-center gap-1.5 px-2.5">
                <span
                  class="block h-1.5 w-[75%] rounded-full opacity-40 {option.id === 'light'
                    ? 'bg-neutral-400'
                    : 'bg-neutral-500'}"
                ></span>
                <span
                  class="block h-1.5 w-1/2 rounded-full opacity-30 {option.id === 'light'
                    ? 'bg-neutral-400'
                    : 'bg-neutral-500'}"
                ></span>
              </div>
            </div>
            {#if value.mode === option.id}
              <span
                class="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-ink)] text-paper"
              >
                <IconCheck size={12} stroke={2.4} />
              </span>
            {/if}
          </div>
          <span class="mt-2 block text-[13px] font-medium text-ink">{option.label}</span>
          <span class="block text-[11px] text-mute">{option.caption}</span>
        </button>
      {/each}
    </div>
  </div>

  <div>
    <h3 class="text-[13px] font-medium text-ink">Color</h3>
    <p class="mt-0.5 text-[12px] text-mute">
      Accents and surface tint — mint starts from <span class="font-mono text-ink">#B3FFAA</span>.
    </p>
    <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {#each ACCENT_OPTIONS as option (option.id)}
        <button
          type="button"
          class="flex items-center gap-2.5 rounded-[var(--radius-md)] border px-2.5 py-2 text-left transition-colors duration-150 {value.accent ===
          option.id
            ? 'border-[var(--color-ink)] bg-[var(--color-paper-3)]'
            : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:bg-[var(--color-paper-2)]'}"
          aria-pressed={value.accent === option.id}
          on:click={() => patch({ accent: option.id })}
        >
          <span
            class="h-8 w-8 shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-line)] shadow-inner"
            style="background: linear-gradient(145deg, {option.swatch}, {option.tint});"
          ></span>
          <span class="min-w-0">
            <span class="block truncate text-[13px] font-medium text-ink">{option.label}</span>
            <span class="block font-mono text-[10px] text-mute">{option.swatch}</span>
          </span>
        </button>
      {/each}
    </div>
  </div>

  <div>
    <h3 class="text-[13px] font-medium text-ink">Shape</h3>
    <p class="mt-0.5 text-[12px] text-mute">Corner radius across cards, inputs, and panels.</p>
    <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {#each RADIUS_OPTIONS as option (option.id)}
        <button
          type="button"
          class="rounded-[var(--radius-md)] border px-3 py-3 text-left transition-colors duration-150 {value.radius ===
          option.id
            ? 'border-[var(--color-ink)] bg-[var(--color-paper-3)]'
            : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:bg-[var(--color-paper-2)]'}"
          aria-pressed={value.radius === option.id}
          on:click={() => patch({ radius: option.id })}
        >
          <span
            class="mb-2 block h-9 border border-[var(--color-line)] bg-[var(--color-paper-2)]"
            style="border-radius: {option.id === 'sharp'
              ? '2px'
              : option.id === 'soft'
                ? '10px'
                : option.id === 'round'
                  ? '16px'
                  : '999px'};"
          ></span>
          <span class="block text-[13px] font-medium text-ink">{option.label}</span>
          <span class="block text-[11px] text-mute">{option.caption}</span>
        </button>
      {/each}
    </div>
  </div>

  <div>
    <h3 class="text-[13px] font-medium text-ink">Surface</h3>
    <p class="mt-0.5 text-[12px] text-mute">Solid panels or frosted glass over a tinted backdrop.</p>
    <div class="mt-3 grid grid-cols-2 gap-2.5">
      {#each SURFACE_OPTIONS as option (option.id)}
        <button
          type="button"
          class="overflow-hidden rounded-[var(--radius-lg)] border-2 text-left transition-colors duration-150 {value.surface ===
          option.id
            ? 'border-[var(--color-ink)]'
            : 'border-[var(--color-line)] hover:border-[var(--color-mute-2)]'}"
          aria-pressed={value.surface === option.id}
          on:click={() => patch({ surface: option.id })}
        >
          <div
            class="relative h-24 px-3 py-3"
            style={option.id === 'glass'
              ? `background:
                  radial-gradient(120px 80px at 20% 20%, color-mix(in oklab, var(--color-accent) 45%, transparent), transparent),
                  linear-gradient(135deg, #1a1a1a, #0d0d0d);`
              : 'background: var(--color-paper-2);'}
          >
            <div
              class="h-full rounded-[var(--radius-md)] border border-[var(--color-line)] px-3 py-2"
              style={option.id === 'glass'
                ? 'background: color-mix(in oklab, #ffffff 18%, transparent); backdrop-filter: blur(10px);'
                : 'background: var(--color-paper);'}
            >
              <span class="block h-1.5 w-[66%] rounded-full bg-[var(--color-mute-2)] opacity-50"></span>
              <span class="mt-1.5 block h-1.5 w-1/2 rounded-full bg-[var(--color-mute-2)] opacity-35"></span>
            </div>
          </div>
          <div class="border-t border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-2.5">
            <span class="block text-[13px] font-medium text-ink">{option.label}</span>
            <span class="block text-[11px] text-mute">{option.caption}</span>
          </div>
        </button>
      {/each}
    </div>
  </div>
</section>
