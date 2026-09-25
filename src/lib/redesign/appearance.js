/** Composable appearance prefs for the redesign shell. */

export const APPEARANCE_KEY = 'account-vault.appearance.v1';

/** @typedef {'light' | 'dark' | 'system'} AppearanceMode */
/** @typedef {'neutral' | 'mint' | 'forest' | 'ocean' | 'sand' | 'rose' | 'violet' | 'slate'} AppearanceAccent */
/** @typedef {'sharp' | 'soft' | 'round' | 'pill'} AppearanceRadius */
/** @typedef {'solid' | 'glass'} AppearanceSurface */
/** @typedef {'none' | 'grid' | 'dots' | 'icons' | 'mesh' | 'topo' | 'aurora' | 'beams'} AppearanceBackground */
/** @typedef {'ink' | 'accent' | 'soft' | 'outline' | 'glow' | 'gradient' | 'mesh'} AppearanceCta */

/**
 * @typedef {object} AppearancePrefs
 * @property {AppearanceMode} mode
 * @property {AppearanceAccent} accent
 * @property {AppearanceRadius} radius
 * @property {AppearanceSurface} surface
 * @property {AppearanceBackground} background
 * @property {AppearanceCta} cta
 */

/** @type {AppearancePrefs} */
export const DEFAULT_APPEARANCE = {
  mode: 'dark',
  accent: 'forest',
  radius: 'soft',
  surface: 'solid',
  background: 'none',
  cta: 'accent'
};

const LEGACY_OCEAN_FLAT_DEFAULT = {
  mode: 'dark',
  accent: 'ocean',
  radius: 'soft',
  surface: 'solid',
  background: 'none',
  cta: 'ink'
};

const LEGACY_OCEAN_MESH_DEFAULT = {
  mode: 'dark',
  accent: 'ocean',
  radius: 'soft',
  surface: 'solid',
  background: 'mesh',
  cta: 'ink'
};

/** Previous shipped defaults — upgrade installs to the current default theme. */
const LEGACY_FLAT_DEFAULT = {
  mode: 'system',
  accent: 'neutral',
  radius: 'soft',
  surface: 'solid',
  background: 'none',
  cta: 'ink'
};

const LEGACY_SHELL_DEFAULT = {
  mode: 'light',
  accent: 'sand',
  radius: 'round',
  surface: 'solid',
  background: 'grid',
  cta: 'soft'
};

const LEGACY_MESH_SHELL_DEFAULT = {
  mode: 'light',
  accent: 'sand',
  radius: 'round',
  surface: 'solid',
  background: 'grid',
  cta: 'mesh'
};

/** @param {AppearancePrefs} prefs */
function matchesPrefs(prefs, target) {
  return (
    prefs.mode === target.mode &&
    prefs.accent === target.accent &&
    prefs.radius === target.radius &&
    prefs.surface === target.surface &&
    prefs.background === target.background &&
    prefs.cta === target.cta
  );
}

export const MODE_OPTIONS = [
  { id: 'light', label: 'Light', caption: 'Bright surfaces' },
  { id: 'dark', label: 'Dark', caption: 'Low-light surfaces' },
  { id: 'system', label: 'System', caption: 'Match the device' }
];

export const ACCENT_OPTIONS = [
  { id: 'neutral', label: 'Neutral', swatch: '#a3a3a3', tint: '#f5f5f5' },
  { id: 'mint', label: 'Mint', swatch: '#B3FFAA', tint: '#e9ffe4' },
  { id: 'forest', label: 'Forest', swatch: '#37BB3D', tint: '#e8efdc' },
  { id: 'ocean', label: 'Ocean', swatch: '#38bdf8', tint: '#e7f6fe' },
  { id: 'sand', label: 'Sand', swatch: '#d6b28a', tint: '#f7f0e7' },
  { id: 'rose', label: 'Rose', swatch: '#fb7185', tint: '#fdecef' },
  { id: 'violet', label: 'Violet', swatch: '#a78bfa', tint: '#f3effe' },
  { id: 'slate', label: 'Slate', swatch: '#94a3b8', tint: '#eef2f6' }
];

export const RADIUS_OPTIONS = [
  { id: 'sharp', label: 'Sharp', caption: 'Square corners' },
  { id: 'soft', label: 'Soft', caption: 'Slightly rounded' },
  { id: 'round', label: 'Round', caption: 'More rounded' },
  { id: 'pill', label: 'Pill', caption: 'Fully rounded' }
];

export const SURFACE_OPTIONS = [
  { id: 'solid', label: 'Solid', caption: 'Easiest to read' },
  { id: 'glass', label: 'Glass', caption: 'See-through, frosted' }
];

export const BACKGROUND_OPTIONS = [
  { id: 'none', label: 'None', caption: 'Plain background' },
  { id: 'grid', label: 'Grid', caption: 'Faint grid lines' },
  { id: 'dots', label: 'Dots', caption: 'Faint dot pattern' },
  { id: 'icons', label: 'Icons', caption: 'Faint lock pattern' },
  { id: 'mesh', label: 'Mesh', caption: 'Soft color blobs' },
  { id: 'topo', label: 'Topo', caption: 'Map-style lines' },
  { id: 'aurora', label: 'Aurora', caption: 'Moving color glow' },
  { id: 'beams', label: 'Beams', caption: 'Diagonal light streaks' }
];

export const CTA_OPTIONS = [
  { id: 'ink', label: 'Ink', caption: 'Black or white' },
  { id: 'accent', label: 'Accent', caption: 'Your accent color' },
  { id: 'soft', label: 'Soft', caption: 'Light tint' },
  { id: 'outline', label: 'Outline', caption: 'Border only' },
  { id: 'glow', label: 'Glow', caption: 'Color with a soft glow' },
  { id: 'gradient', label: 'Gradient', caption: 'Two-tone color' },
  { id: 'mesh', label: 'Mesh', caption: 'Moving color glow' }
];

/** The themes shown up front; the rest live under "More options". */
export const FEATURED_THEME_IDS = ['classic', 'midnight', 'ocean-breeze', 'warm-sand', 'rose-soft', 'violet-glow'];

const LOOK_KEYS = /** @type {const} */ (['accent', 'radius', 'surface', 'background', 'cta']);

/**
 * Everything except light/dark. Themes and "Reset" change the look but keep
 * the user's Light / Dark / System choice.
 * @param {AppearancePrefs} a
 * @param {AppearancePrefs} b
 */
export function sameLook(a, b) {
  return LOOK_KEYS.every((key) => a?.[key] === b?.[key]);
}

/**
 * @param {AppearancePrefs} current
 * @param {Partial<AppearancePrefs>} look
 * @returns {AppearancePrefs}
 */
export function withLook(current, look) {
  const next = { ...current };
  for (const key of LOOK_KEYS) if (look?.[key]) next[key] = look[key];
  return next;
}

/** Curated mixes users can apply in one tap, then tweak. */
export const THEME_PRESETS = [
  {
    id: 'classic',
    label: 'Scout green',
    prefs: { ...DEFAULT_APPEARANCE }
  },
  {
    id: 'midnight',
    label: 'Midnight',
    prefs: {
      mode: 'dark',
      accent: 'slate',
      radius: 'soft',
      surface: 'solid',
      background: 'grid',
      cta: 'ink'
    }
  },
  {
    id: 'mint-mist',
    label: 'Mint mist',
    prefs: {
      mode: 'light',
      accent: 'mint',
      radius: 'round',
      surface: 'glass',
      background: 'mesh',
      cta: 'accent'
    }
  },
  {
    id: 'mint-night',
    label: 'Mint night',
    prefs: {
      mode: 'dark',
      accent: 'mint',
      radius: 'soft',
      surface: 'solid',
      background: 'aurora',
      cta: 'glow'
    }
  },
  {
    id: 'forest-glass',
    label: 'Forest glass',
    prefs: {
      mode: 'dark',
      accent: 'forest',
      radius: 'round',
      surface: 'glass',
      background: 'topo',
      cta: 'soft'
    }
  },
  {
    id: 'ocean-breeze',
    label: 'Ocean breeze',
    prefs: {
      mode: 'light',
      accent: 'ocean',
      radius: 'pill',
      surface: 'glass',
      background: 'dots',
      cta: 'gradient'
    }
  },
  {
    id: 'mesh-bloom',
    label: 'Mesh bloom',
    prefs: {
      mode: 'light',
      accent: 'ocean',
      radius: 'pill',
      surface: 'solid',
      background: 'mesh',
      cta: 'mesh'
    }
  },
  {
    id: 'warm-sand',
    label: 'Warm sand',
    prefs: {
      mode: 'light',
      accent: 'sand',
      radius: 'soft',
      surface: 'solid',
      background: 'icons',
      cta: 'soft'
    }
  },
  {
    id: 'rose-soft',
    label: 'Rose soft',
    prefs: {
      mode: 'light',
      accent: 'rose',
      radius: 'pill',
      surface: 'solid',
      background: 'mesh',
      cta: 'accent'
    }
  },
  {
    id: 'violet-glow',
    label: 'Violet glow',
    prefs: {
      mode: 'dark',
      accent: 'violet',
      radius: 'round',
      surface: 'glass',
      background: 'aurora',
      cta: 'glow'
    }
  },
  {
    id: 'sharp-mono',
    label: 'Sharp mono',
    prefs: {
      mode: 'dark',
      accent: 'neutral',
      radius: 'sharp',
      surface: 'solid',
      background: 'grid',
      cta: 'outline'
    }
  },
  {
    id: 'system-mint',
    label: 'System mint',
    prefs: {
      mode: 'system',
      accent: 'mint',
      radius: 'soft',
      surface: 'solid',
      background: 'beams',
      cta: 'accent'
    }
  },
  {
    id: 'slate-glass',
    label: 'Slate glass',
    prefs: {
      mode: 'system',
      accent: 'slate',
      radius: 'round',
      surface: 'glass',
      background: 'icons',
      cta: 'gradient'
    }
  },
  {
    id: 'blueprint',
    label: 'Blueprint',
    prefs: {
      mode: 'dark',
      accent: 'ocean',
      radius: 'sharp',
      surface: 'solid',
      background: 'grid',
      cta: 'outline'
    }
  },
  {
    id: 'aurora-mint',
    label: 'Aurora mint',
    prefs: {
      mode: 'dark',
      accent: 'mint',
      radius: 'pill',
      surface: 'glass',
      background: 'aurora',
      cta: 'gradient'
    }
  },
  {
    id: 'icon-vault',
    label: 'Icon vault',
    prefs: {
      mode: 'light',
      accent: 'neutral',
      radius: 'soft',
      surface: 'solid',
      background: 'icons',
      cta: 'ink'
    }
  },
  {
    id: 'beam-rose',
    label: 'Beam rose',
    prefs: {
      mode: 'dark',
      accent: 'rose',
      radius: 'round',
      surface: 'glass',
      background: 'beams',
      cta: 'glow'
    }
  }
];

/** @param {Partial<AppearancePrefs> | null | undefined} value */
export function normalizeAppearance(value) {
  const mode = MODE_OPTIONS.some((o) => o.id === value?.mode) ? value.mode : DEFAULT_APPEARANCE.mode;
  const accent = ACCENT_OPTIONS.some((o) => o.id === value?.accent)
    ? value.accent
    : DEFAULT_APPEARANCE.accent;
  const radius = RADIUS_OPTIONS.some((o) => o.id === value?.radius)
    ? value.radius
    : DEFAULT_APPEARANCE.radius;
  const surface = SURFACE_OPTIONS.some((o) => o.id === value?.surface)
    ? value.surface
    : DEFAULT_APPEARANCE.surface;
  const background = BACKGROUND_OPTIONS.some((o) => o.id === value?.background)
    ? value.background
    : DEFAULT_APPEARANCE.background;
  const cta = CTA_OPTIONS.some((o) => o.id === value?.cta) ? value.cta : DEFAULT_APPEARANCE.cta;
  return { mode, accent, radius, surface, background, cta };
}

export function prefersDarkScheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** @param {AppearancePrefs} prefs */
export function resolveAppearanceMode(prefs) {
  if (prefs.mode === 'system') return prefersDarkScheme() ? 'dark' : 'light';
  return prefs.mode === 'dark' ? 'dark' : 'light';
}

export function readAppearancePrefs() {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY);
    if (raw) {
      const parsed = normalizeAppearance(JSON.parse(raw));
      // Users still on older shipped defaults get the current scout green theme.
      if (
        matchesPrefs(parsed, LEGACY_FLAT_DEFAULT) ||
        matchesPrefs(parsed, LEGACY_SHELL_DEFAULT) ||
        matchesPrefs(parsed, LEGACY_MESH_SHELL_DEFAULT) ||
        matchesPrefs(parsed, LEGACY_OCEAN_MESH_DEFAULT) ||
        matchesPrefs(parsed, LEGACY_OCEAN_FLAT_DEFAULT)
      ) {
        const upgraded = { ...DEFAULT_APPEARANCE };
        try {
          localStorage.setItem(APPEARANCE_KEY, JSON.stringify(upgraded));
        } catch {
          /* ignore */
        }
        return upgraded;
      }
      return parsed;
    }
  } catch {
    /* ignore */
  }

  // Migrate legacy light/dark theme key.
  try {
    const legacy = localStorage.getItem('account-vault.theme.v1');
    if (legacy === 'light' || legacy === 'dark') {
      return normalizeAppearance({ ...DEFAULT_APPEARANCE, mode: legacy });
    }
  } catch {
    /* ignore */
  }

  return { ...DEFAULT_APPEARANCE };
}

/** @param {AppearancePrefs} prefs */
export function persistAppearancePrefs(prefs) {
  const next = normalizeAppearance(prefs);
  localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next));
  // Keep legacy key in sync for older readers.
  localStorage.setItem('account-vault.theme.v1', resolveAppearanceMode(next));
  return next;
}

/**
 * @param {HTMLElement | null | undefined} el
 * @param {AppearancePrefs} prefs
 */
export function applyAppearanceToElement(el, prefs) {
  if (!el) return;
  const next = normalizeAppearance(prefs);
  const resolved = resolveAppearanceMode(next);
  el.classList.toggle('dark', resolved === 'dark');
  el.dataset.accent = next.accent;
  el.dataset.radius = next.radius;
  el.dataset.surface = next.surface;
  el.dataset.background = next.background;
  el.dataset.cta = next.cta;
  el.dataset.mode = next.mode;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = resolved;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    themeColor?.setAttribute('content', resolved === 'dark' ? '#040b01' : '#f6f8f6');
  }
}

/** @param {AppearancePrefs} prefs */
export function matchingPresetId(prefs) {
  const next = normalizeAppearance(prefs);
  return (
    THEME_PRESETS.find(
      (preset) =>
        preset.prefs.mode === next.mode &&
        preset.prefs.accent === next.accent &&
        preset.prefs.radius === next.radius &&
        preset.prefs.surface === next.surface &&
        preset.prefs.background === next.background &&
        preset.prefs.cta === next.cta
    )?.id || ''
  );
}
