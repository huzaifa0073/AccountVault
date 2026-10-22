<script>
  import { createEventDispatcher } from 'svelte';
  import {
    ACCENT_OPTIONS,
    BACKGROUND_OPTIONS,
    CTA_OPTIONS,
    DEFAULT_APPEARANCE,
    FEATURED_THEME_IDS,
    MODE_OPTIONS,
    RADIUS_OPTIONS,
    SURFACE_OPTIONS,
    THEME_PRESETS,
    sameLook,
    withLook
  } from '../appearance.js';
  import { IconCheck, IconChevronDown, IconRefresh } from '../icons.js';

  /** @type {import('../appearance.js').AppearancePrefs} */
  export let value = { ...DEFAULT_APPEARANCE };

  const dispatch = createEventDispatcher();

  const featuredThemes = FEATURED_THEME_IDS.map((id) => THEME_PRESETS.find((preset) => preset.id === id)).filter(Boolean);
  const moreThemes = THEME_PRESETS.filter((preset) => !FEATURED_THEME_IDS.includes(preset.id));

  let showMore = false;

  $: isDefaultLook = sameLook(value, DEFAULT_APPEARANCE);
  $: advancedSummary = [
    labelOf(BACKGROUND_OPTIONS, value.background),
    `${labelOf(CTA_OPTIONS, value.cta)} buttons`,
    `${labelOf(RADIUS_OPTIONS, value.radius)} corners`,
    `${labelOf(SURFACE_OPTIONS, value.surface)} panels`
  ].join(' · ');

  function labelOf(options, id) {
    return options.find((option) => option.id === id)?.label || id;
  }

  function patch(partial) {
    dispatch('change', { ...value, ...partial });
  }

  /** Themes change the look but keep the user's Light / Dark / System choice. */
  function applyTheme(preset) {
    dispatch('change', withLook(value, preset.prefs));
  }

  function resetLook() {
    dispatch('change', withLook(value, DEFAULT_APPEARANCE));
  }

  function accentSwatch(id) {
    return ACCENT_OPTIONS.find((option) => option.id === id)?.swatch || '#37BB3D';
  }

  function cornerRadius(id) {
    return id === 'sharp' ? '2px' : id === 'soft' ? '6px' : id === 'round' ? '10px' : '999px';
  }

  /** Preview card background for a mode option */
  function modePreviewStyle(modeId) {
    if (modeId === 'light') {
      return 'background: linear-gradient(145deg, #fcfff7 0%, #e6efd9 55%, #f2f8ea 100%);';
    }
    if (modeId === 'dark') {
      return 'background: linear-gradient(145deg, #121e0c 0%, #040b01 55%, #0a1506 100%);';
    }
    return 'background: linear-gradient(90deg, #171717 0%, #171717 50%, #f4f4f5 50%, #f4f4f5 100%);';
  }

  function modePanelStyle(modeId) {
    if (modeId === 'light') return 'background:#fff;border-color:#e5e5e5;';
    if (modeId === 'dark') return 'background:#111;border-color:#333;';
    return 'background: linear-gradient(90deg,#111 0%,#111 50%,#fff 50%,#fff 100%);border-color:#666;';
  }

  function bgPreviewStyle(id) {
    if (id === 'grid') {
      return `background-color:#111;background-image:linear-gradient(to right,rgba(255,255,255,.12) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.12) 1px,transparent 1px);background-size:12px 12px;`;
    }
    if (id === 'dots') {
      return `background-color:#151515;background-image:radial-gradient(rgba(255,255,255,.35) 1px,transparent 1px);background-size:10px 10px;`;
    }
    if (id === 'icons') {
      return `background-color:#121212;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36' fill='none'%3E%3Crect x='12' y='16' width='8' height='6' rx='1' stroke='white' stroke-opacity='.45'/%3E%3Cpath d='M14 16v-2a2 2 0 0 1 4 0v2' stroke='white' stroke-opacity='.45'/%3E%3C/svg%3E");background-size:36px 36px;`;
    }
    if (id === 'mesh') {
      return `background:radial-gradient(circle at 78% 30%,rgba(86,214,255,.45),transparent 42%),radial-gradient(circle at 90% 60%,rgba(122,167,255,.35),transparent 40%),#f7f7f8;`;
    }
    if (id === 'topo') {
      return `background-color:#101010;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='40' fill='none'%3E%3Cpath d='M0 12c12-8 24-4 36 4s24 8 36 2' stroke='white' stroke-opacity='.28'/%3E%3Cpath d='M0 26c14-8 26-2 38 4s22 6 34 0' stroke='white' stroke-opacity='.2'/%3E%3C/svg%3E");background-size:60px 40px;`;
    }
    if (id === 'aurora') {
      return `background:linear-gradient(120deg,#1a1030,#0d2218 45%,#102238);`;
    }
    if (id === 'beams') {
      return `background:repeating-linear-gradient(-32deg,transparent 0 8px,rgba(179,255,170,.18) 8px 9px,transparent 9px 20px),#121212;`;
    }
    return 'background:#171717;';
  }

  function ctaPreviewStyle(id) {
    if (id === 'accent') return 'background:var(--color-accent);color:#0a0a0a;';
    if (id === 'soft') {
      return 'background:color-mix(in oklab, var(--color-accent) 30%, var(--color-paper));color:var(--color-ink);';
    }
    if (id === 'outline') {
      return 'background:transparent;color:var(--color-ink);border:1px solid color-mix(in oklab, var(--color-accent) 70%, var(--color-line));';
    }
    if (id === 'glow') {
      return 'background:var(--color-accent);color:#0a0a0a;box-shadow:0 0 16px color-mix(in oklab, var(--color-accent) 55%, transparent);';
    }
    if (id === 'gradient') {
      return 'background:linear-gradient(135deg,var(--color-accent),color-mix(in oklab,var(--color-accent) 40%, var(--color-ink)));color:#0a0a0a;';
    }
    if (id === 'mesh') {
      return 'background:radial-gradient(circle at 78% 50%,rgba(86,214,255,.55) 0%,transparent 42%),radial-gradient(circle at 92% 40%,rgba(122,167,255,.4) 0%,transparent 38%),var(--color-paper);color:var(--color-ink);border:1px solid var(--color-line);';
    }
    return 'background:var(--color-ink);color:var(--color-paper);';
  }
</script>

{#snippet themeCard(preset)}
  {@const active = sameLook(value, preset.prefs)}
  <button
    type="button"
    class="overflow-hidden rounded-[var(--radius-md)] border-2 text-left transition-colors duration-150 {active
      ? 'border-[var(--color-ink)]'
      : 'border-[var(--color-line)] hover:border-[var(--color-mute-2)]'}"
    aria-pressed={active}
    on:click={() => applyTheme(preset)}
  >
    <div class="relative flex h-16 items-end gap-1.5 p-2.5" style={bgPreviewStyle(preset.prefs.background)} aria-hidden="true">
      <span
        class="h-6 flex-1 border border-white/15 bg-white/10"
        style="border-radius:{cornerRadius(preset.prefs.radius)};"
      ></span>
      <span
        class="h-6 w-10 shrink-0"
        style="background:{accentSwatch(preset.prefs.accent)};border-radius:{cornerRadius(preset.prefs.radius)};"
      ></span>
      {#if active}
        <span class="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-ink)] text-paper">
          <IconCheck size={12} stroke={2.4} />
        </span>
      {/if}
    </div>
    <div class="border-t border-[var(--color-line)] bg-[var(--color-paper)] px-2.5 py-2">
      <span class="block truncate text-[13px] font-medium text-ink">{preset.label}</span>
    </div>
  </button>
{/snippet}

<section class="grid grid-cols-[minmax(0,1fr)] gap-7">
  <div>
    <h3 class="text-[13px] font-medium text-ink">Mode</h3>
    <p class="mt-0.5 text-[12px] text-mute">Light, dark, or match your device.</p>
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
    <h3 class="text-[13px] font-medium text-ink">Accent color</h3>
    <p class="mt-0.5 text-[12px] text-mute">Used for buttons, highlights, and selected items.</p>
    <div class="mt-3 flex flex-wrap gap-2">
      {#each ACCENT_OPTIONS as option (option.id)}
        <button
          type="button"
          class="flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-left transition-colors duration-150 {value.accent ===
          option.id
            ? 'border-[var(--color-ink)] bg-[var(--color-paper-3)]'
            : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:bg-[var(--color-paper-2)]'}"
          aria-pressed={value.accent === option.id}
          on:click={() => patch({ accent: option.id })}
        >
          <span
            class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-black/10"
            style="background: {option.swatch};"
            aria-hidden="true"
          >
            {#if value.accent === option.id}<IconCheck size={13} stroke={2.6} class="text-[#0a0a0a]" />{/if}
          </span>
          <span class="text-[13px] font-medium text-ink">{option.label}</span>
        </button>
      {/each}
    </div>
  </div>

  <div>
    <div class="flex items-end justify-between gap-3">
      <div>
        <h3 class="text-[13px] font-medium text-ink">Theme</h3>
        <p class="mt-0.5 text-[12px] text-mute">Sets color, background, and button style in one tap. Keeps your mode.</p>
      </div>
      {#if !isDefaultLook}
        <button
          type="button"
          class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-line)] px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-[var(--color-paper-2)]"
          on:click={resetLook}
        >
          <IconRefresh size={13} stroke={1.8} />
          Reset to default
        </button>
      {/if}
    </div>
    <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {#each featuredThemes as preset (preset.id)}
        {@render themeCard(preset)}
      {/each}
    </div>
  </div>

  <div class="rounded-[var(--radius-lg)] border border-[var(--color-line)]">
    <button
      type="button"
      class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      aria-expanded={showMore}
      aria-controls="appearance-more"
      on:click={() => (showMore = !showMore)}
    >
      <span class="min-w-0">
        <span class="block text-[13px] font-medium text-ink">More options</span>
        <span class="block truncate text-[12px] text-mute">{advancedSummary}</span>
      </span>
      <IconChevronDown
        size={18}
        stroke={1.8}
        class="shrink-0 text-mute transition-transform duration-200 {showMore ? 'rotate-180' : ''}"
      />
    </button>

    {#if showMore}
      <div id="appearance-more" class="grid gap-6 border-t border-[var(--color-line)] px-4 pb-4 pt-4">
        <div>
          <h4 class="text-[13px] font-medium text-ink">More themes</h4>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {#each moreThemes as preset (preset.id)}
              {@render themeCard(preset)}
            {/each}
          </div>
        </div>

        <div>
          <h4 class="text-[13px] font-medium text-ink">Background</h4>
          <p class="mt-0.5 text-[12px] text-mute">A pattern behind your library. "None" is the calmest.</p>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {#each BACKGROUND_OPTIONS as option (option.id)}
              <button
                type="button"
                class="overflow-hidden rounded-[var(--radius-md)] border-2 text-left transition-colors duration-150 {value.background ===
                option.id
                  ? 'border-[var(--color-ink)]'
                  : 'border-[var(--color-line)] hover:border-[var(--color-mute-2)]'}"
                aria-pressed={value.background === option.id}
                on:click={() => patch({ background: option.id })}
              >
                <div class="h-14" style={bgPreviewStyle(option.id)}></div>
                <div class="border-t border-[var(--color-line)] bg-[var(--color-paper)] px-2.5 py-2">
                  <span class="block text-[13px] font-medium text-ink">{option.label}</span>
                  <span class="block text-[11px] text-mute">{option.caption}</span>
                </div>
              </button>
            {/each}
          </div>
        </div>

        <div>
          <h4 class="text-[13px] font-medium text-ink">Button style</h4>
          <p class="mt-0.5 text-[12px] text-mute">How main buttons like "Save" look.</p>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {#each CTA_OPTIONS as option (option.id)}
              <button
                type="button"
                class="rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-colors duration-150 {value.cta ===
                option.id
                  ? 'border-[var(--color-ink)] bg-[var(--color-paper-3)]'
                  : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:bg-[var(--color-paper-2)]'}"
                aria-pressed={value.cta === option.id}
                on:click={() => patch({ cta: option.id })}
              >
                <span
                  class="mb-2 inline-flex h-7 items-center rounded-[var(--radius-sm)] px-3 text-[12px] font-medium"
                  style={ctaPreviewStyle(option.id)}
                >
                  Save
                </span>
                <span class="block text-[13px] font-medium text-ink">{option.label}</span>
                <span class="block text-[11px] text-mute">{option.caption}</span>
              </button>
            {/each}
          </div>
        </div>

        <div>
          <h4 class="text-[13px] font-medium text-ink">Corners</h4>
          <p class="mt-0.5 text-[12px] text-mute">How rounded cards, fields, and buttons are.</p>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {#each RADIUS_OPTIONS as option (option.id)}
              <button
                type="button"
                class="rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-colors duration-150 {value.radius ===
                option.id
                  ? 'border-[var(--color-ink)] bg-[var(--color-paper-3)]'
                  : 'border-[var(--color-line)] bg-[var(--color-paper)] hover:bg-[var(--color-paper-2)]'}"
                aria-pressed={value.radius === option.id}
                on:click={() => patch({ radius: option.id })}
              >
                <span
                  class="mb-2 block h-7 border border-[var(--color-line)] bg-[var(--color-paper-2)]"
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
          <h4 class="text-[13px] font-medium text-ink">Panels</h4>
          <p class="mt-0.5 text-[12px] text-mute">Solid panels, or see-through glass over the background.</p>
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
                  class="relative h-20 px-3 py-3"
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
      </div>
    {/if}
  </div>
</section>
