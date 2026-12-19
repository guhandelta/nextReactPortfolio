/**
 * Color theme engine for the portfolio site.
 *
 * Users can pick one of five choices from the header `ThemeSwitcher`:
 * - `auto`: follows the OS/browser `prefers-color-scheme` preference (default)
 * - `calm`: light, teal — quiet, open background
 * - `energize`: light, orange — warmer, lively background
 * - `focus`: dark, indigo — low glare for long reading sessions
 * - `warm`: dark, amber — soft, cozy dark background
 *
 * Named palettes set `data-palette` and `data-theme` on `<html>`, update
 * `<meta name="color-scheme">` to keep native browser UI in sync, and persist
 * under `THEME_STORAGE_KEY`. Selecting `auto` clears attributes and removes
 * the stored override so the site follows system preference changes again.
 */

export const THEME_STORAGE_KEY = 'portfolio-theme';

export const PALETTES = {
    calm: {
        label: 'Calm',
        base: 'light',
        description: 'Light, teal: a quiet, open background',
        sample: {
            bg: '#dce6e3',
            surface: '#e8efec',
            ink: '#182c29',
            muted: '#455c57',
            accent: '#245b56',
            statusTealBg: '#d7ebe5',
            statusTealLabel: '#0b4f46',
            statusTealInk: '#0f2926',
            statusGoldBg: '#f4e8cb',
            statusGoldInk: '#614200',
            statusDangerBg: '#f9e1e1',
            statusDangerInk: '#931919',
        },
    },
    energize: {
        label: 'Energize',
        base: 'light',
        description: 'Light, orange: a brighter, lively background',
        sample: {
            bg: '#e5ddd1',
            surface: '#efe8dd',
            ink: '#2a1b16',
            muted: '#68544d',
            accent: '#914015',
            statusTealBg: '#dcece4',
            statusTealLabel: '#0e4f3b',
            statusTealInk: '#172b23',
            statusGoldBg: '#f6e7c6',
            statusGoldInk: '#613d00',
            statusDangerBg: '#fae1dd',
            statusDangerInk: '#8f1d14',
        },
    },
    focus: {
        label: 'Focus',
        base: 'dark',
        description: 'Dark, indigo: low glare for long sessions',
        sample: {
            bg: '#141824',
            surface: '#1E2433',
            ink: '#E8ECF4',
            muted: '#9BA6BD',
            accent: '#8FA8FF',
            statusTealBg: '#162c2e',
            statusTealLabel: '#6ee7d8',
            statusTealInk: '#eefcf9',
            statusGoldBg: '#2c2618',
            statusGoldInk: '#f6d379',
            statusDangerBg: '#351c24',
            statusDangerInk: '#fca5a5',
        },
    },
    warm: {
        label: 'Warm',
        base: 'dark',
        description: 'Dark, amber: a soft, cozy background',
        sample: {
            bg: '#221B16',
            surface: '#2E251E',
            ink: '#F5EBDD',
            muted: '#BFA891',
            accent: '#E0B36B',
            statusTealBg: '#1d2f28',
            statusTealLabel: '#84e8be',
            statusTealInk: '#f5fbf8',
            statusGoldBg: '#3a2c1a',
            statusGoldInk: '#f7d788',
            statusDangerBg: '#3d201f',
            statusDangerInk: '#fdb2a8',
        },
    },
};

export const PALETTE_NAMES = Object.keys(PALETTES);

/**
 * Returns true when `value` matches one of the four named palettes.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isPalette(value) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PALETTES, value);
}

/**
 * Reads the persisted theme choice from `localStorage`.
 * Migrates legacy `'light'`/`'dark'` values to `'calm'`/`'focus'`,
 * and falls back safely to `'auto'` when missing, invalid, or blocked.
 *
 * @returns {'auto' | 'calm' | 'energize' | 'focus' | 'warm'}
 */
export function readStoredChoice() {
    try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light') return 'calm';
        if (stored === 'dark') return 'focus';
        if (stored === 'auto' || isPalette(stored)) return stored;
        return 'auto';
    } catch {
        return 'auto';
    }
}

/**
 * Persists the chosen theme to `localStorage`.
 * Removes the key when reverting to `'auto'` so the site follows system changes.
 * Swallows storage exceptions (e.g. private browsing / blocked storage).
 *
 * @param {'auto' | 'calm' | 'energize' | 'focus' | 'warm'} choice
 */
export function writeStoredChoice(choice) {
    try {
        if (choice === 'auto') {
            window.localStorage.removeItem(THEME_STORAGE_KEY);
        } else {
            window.localStorage.setItem(THEME_STORAGE_KEY, choice);
        }
    } catch {
        // Theme still applies for the current session even if persistence is blocked.
    }
}

/**
 * Checks whether the OS/browser currently prefers a dark color scheme.
 *
 * @returns {boolean}
 */
export function systemPrefersDark() {
    return Boolean(
        typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-color-scheme: dark)').matches
    );
}

/**
 * Updates `<meta name="color-scheme">` if present so native UI reflects the active scheme.
 *
 * @param {'light dark' | 'light' | 'dark'} content
 */
export function syncColorSchemeMeta(content) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
        meta.setAttribute('content', content);
    }
}

/**
 * Applies a theme choice (`'auto'` or a named palette) to `document.documentElement`
 * and returns the resolved color scheme (`'light'` or `'dark'`).
 *
 * @param {'auto' | 'calm' | 'energize' | 'focus' | 'warm'} choice
 * @returns {'light' | 'dark'}
 */
export function applyChoice(choice) {
    if (typeof document === 'undefined') {
        return 'light';
    }

    const root = document.documentElement;
    if (!isPalette(choice)) {
        const resolved = systemPrefersDark() ? 'dark' : 'light';
        root.removeAttribute('data-palette');
        root.removeAttribute('data-theme');
        root.classList.remove('light', 'dark');
        root.classList.add(resolved);
        root.style.removeProperty('color-scheme');
        syncColorSchemeMeta('light dark');
        return resolved;
    }

    const { base } = PALETTES[choice];
    root.setAttribute('data-palette', choice);
    root.setAttribute('data-theme', base);
    root.classList.remove('light', 'dark');
    root.classList.add(base);
    root.style.colorScheme = base;
    syncColorSchemeMeta(base);
    return base;
}

/**
 * Reads and applies the stored theme choice. Returns the applied choice name.
 *
 * @returns {'auto' | 'calm' | 'energize' | 'focus' | 'warm'}
 */
export function applyStoredChoice() {
    const choice = readStoredChoice();
    applyChoice(choice);
    return choice;
}

/**
 * Computes the WCAG relative luminance of a `#RRGGBB` hex color.
 *
 * @param {string} hex
 * @returns {number}
 */
function luminance(hex) {
    const value = hex.replace('#', '');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
    const linear = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/**
 * Computes the WCAG 2.1 contrast ratio (1 to 21) between two `#RRGGBB` colors.
 *
 * @param {string} hexA
 * @param {string} hexB
 * @returns {number}
 */
export function contrastRatio(hexA, hexB) {
    const [lighter, darker] = [luminance(hexA), luminance(hexB)].sort((x, y) => y - x);
    return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Synchronous inline boot script injected in `pages/_document.js` immediately after
 * `<meta name="color-scheme" content="light dark" />` to prevent a flash of wrong theme.
 */
export const THEME_BOOT_SCRIPT =
    "(function(){try{var s=localStorage.getItem('portfolio-theme');if(s==='light')s='calm';if(s==='dark')s='focus';var m={calm:'light',energize:'light',focus:'dark',warm:'dark'};var b=m[s];var r=document.documentElement;var meta=document.querySelector('meta[name=\"color-scheme\"]');if(b){r.setAttribute('data-palette',s);r.setAttribute('data-theme',b);r.classList.add(b);r.style.colorScheme=b;if(meta)meta.content=b;}else{var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';r.classList.add(d);if(meta)meta.content='light dark';}}catch(e){}})();";
