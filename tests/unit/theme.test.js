import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
    PALETTES,
    PALETTE_NAMES,
    THEME_BOOT_SCRIPT,
    THEME_STORAGE_KEY,
    applyChoice,
    applyStoredChoice,
    contrastRatio,
    isPalette,
    readStoredChoice,
    syncColorSchemeMeta,
    systemPrefersDark,
    writeStoredChoice,
} from '../../helpers/theme';

function ensureColorSchemeMeta(initial = 'light dark') {
    let meta = document.querySelector('meta[name="color-scheme"]');
    if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'color-scheme');
        document.head.appendChild(meta);
    }
    meta.setAttribute('content', initial);
    return meta;
}

describe('helpers/theme', () => {
    const originalMatchMedia = window.matchMedia;

    beforeEach(() => {
        window.localStorage.clear();
        document.documentElement.removeAttribute('data-palette');
        document.documentElement.removeAttribute('data-theme');
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.style.removeProperty('color-scheme');
        document.head.innerHTML = '';
        window.matchMedia = vi.fn().mockReturnValue({
            matches: false,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        });
    });

    afterEach(() => {
        window.matchMedia = originalMatchMedia;
        vi.restoreAllMocks();
    });

    it('provides four palettes that meet WCAG AA contrast requirements', () => {
        expect(PALETTE_NAMES).toEqual(['calm', 'energize', 'focus', 'warm']);
        expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
        for (const name of PALETTE_NAMES) {
            const { sample } = PALETTES[name];
            expect(contrastRatio(sample.ink, sample.surface)).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(sample.muted, sample.surface)).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(sample.ink, sample.bg)).toBeGreaterThanOrEqual(4.5);
            // Adaptive semantic status/callout tokens meet WCAG AAA (>= 7:1)
            expect(
                contrastRatio(sample.statusTealLabel, sample.statusTealBg)
            ).toBeGreaterThanOrEqual(7.0);
            expect(
                contrastRatio(sample.statusTealInk, sample.statusTealBg)
            ).toBeGreaterThanOrEqual(7.0);
            expect(
                contrastRatio(sample.statusGoldInk, sample.statusGoldBg)
            ).toBeGreaterThanOrEqual(7.0);
            expect(
                contrastRatio(sample.statusDangerInk, sample.statusDangerBg)
            ).toBeGreaterThanOrEqual(7.0);
            expect(
                contrastRatio(sample.statusDangerInk, sample.surface)
            ).toBeGreaterThanOrEqual(7.0);
        }
    });

    it('validates palette names safely', () => {
        expect(isPalette('calm')).toBe(true);
        expect(isPalette('energize')).toBe(true);
        expect(isPalette('focus')).toBe(true);
        expect(isPalette('warm')).toBe(true);
        expect(isPalette('auto')).toBe(false);
        expect(isPalette('toString')).toBe(false);
        expect(isPalette(null)).toBe(false);
    });

    it('reads, migrates, and falls back stored theme choices cleanly', () => {
        expect(readStoredChoice()).toBe('auto');

        window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
        expect(readStoredChoice()).toBe('calm');

        window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
        expect(readStoredChoice()).toBe('focus');

        window.localStorage.setItem(THEME_STORAGE_KEY, 'warm');
        expect(readStoredChoice()).toBe('warm');

        window.localStorage.setItem(THEME_STORAGE_KEY, 'auto');
        expect(readStoredChoice()).toBe('auto');

        window.localStorage.setItem(THEME_STORAGE_KEY, 'invalid-palette');
        expect(readStoredChoice()).toBe('auto');

        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        expect(readStoredChoice()).toBe('auto');
    });

    it('writes and clears stored choices while swallowing storage errors', () => {
        writeStoredChoice('energize');
        expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('energize');

        writeStoredChoice('auto');
        expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('quota exceeded');
        });
        expect(() => writeStoredChoice('focus')).not.toThrow();
    });

    it('detects system dark preference safely including when matchMedia is unavailable', () => {
        expect(systemPrefersDark()).toBe(false);

        window.matchMedia = vi.fn().mockReturnValue({ matches: true });
        expect(systemPrefersDark()).toBe(true);

        window.matchMedia = undefined;
        expect(systemPrefersDark()).toBe(false);
    });

    it('applies named palettes and auto mode with and without color-scheme meta', () => {
        const meta = ensureColorSchemeMeta('light dark');

        expect(applyChoice('focus')).toBe('dark');
        expect(document.documentElement.getAttribute('data-palette')).toBe('focus');
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(document.documentElement.style.colorScheme).toBe('dark');
        expect(meta.getAttribute('content')).toBe('dark');

        expect(applyChoice('calm')).toBe('light');
        expect(document.documentElement.getAttribute('data-palette')).toBe('calm');
        expect(document.documentElement.getAttribute('data-theme')).toBe('light');
        expect(document.documentElement.classList.contains('light')).toBe(true);
        expect(meta.getAttribute('content')).toBe('light');

        // Auto mode follows OS light
        expect(applyChoice('auto')).toBe('light');
        expect(document.documentElement.getAttribute('data-palette')).toBeNull();
        expect(document.documentElement.getAttribute('data-theme')).toBeNull();
        expect(document.documentElement.style.colorScheme).toBe('');
        expect(meta.getAttribute('content')).toBe('light dark');

        // Auto mode follows OS dark
        window.matchMedia = vi.fn().mockReturnValue({ matches: true });
        expect(applyChoice('auto')).toBe('dark');
        expect(document.documentElement.classList.contains('dark')).toBe(true);

        // Safe when meta tag is absent
        document.head.innerHTML = '';
        expect(() => syncColorSchemeMeta('dark')).not.toThrow();

        // applyStoredChoice reads and applies
        window.localStorage.setItem(THEME_STORAGE_KEY, 'warm');
        expect(applyStoredChoice()).toBe('warm');
        expect(document.documentElement.getAttribute('data-palette')).toBe('warm');
    });

    it('handles missing document gracefully during SSR and exposes the boot script', () => {
        const originalDocument = globalThis.document;
        vi.stubGlobal('document', undefined);
        expect(applyChoice('calm')).toBe('light');
        vi.stubGlobal('document', originalDocument);

        expect(THEME_BOOT_SCRIPT).toContain('portfolio-theme');
        expect(THEME_BOOT_SCRIPT).toContain('color-scheme');
    });
});
