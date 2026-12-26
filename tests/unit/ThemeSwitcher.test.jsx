import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import ThemeSwitcher, { THEME_OPTIONS } from '../../components/shared/ThemeSwitcher';
import { THEME_STORAGE_KEY } from '../../helpers/theme';

describe('components/shared/ThemeSwitcher', () => {
    let mediaChangeHandler;
    let mediaMatches;
    const originalMatchMedia = window.matchMedia;

    beforeEach(() => {
        window.localStorage.clear();
        document.documentElement.removeAttribute('data-palette');
        document.documentElement.removeAttribute('data-theme');
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.style.removeProperty('color-scheme');
        document.head.innerHTML = '<meta name="color-scheme" content="light dark">';

        mediaMatches = false;
        mediaChangeHandler = null;
        window.matchMedia = vi.fn().mockImplementation(() => ({
            get matches() {
                return mediaMatches;
            },
            addEventListener: vi.fn((event, handler) => {
                if (event === 'change') mediaChangeHandler = handler;
            }),
            removeEventListener: vi.fn((event, handler) => {
                if (event === 'change' && mediaChangeHandler === handler) mediaChangeHandler = null;
            }),
        }));
    });

    afterEach(() => {
        window.matchMedia = originalMatchMedia;
        vi.restoreAllMocks();
    });

    it('renders all five theme options with accessible names, tooltips, and default Auto selected', () => {
        render(<ThemeSwitcher />);
        expect(screen.getByRole('group', { name: 'Color theme' })).toBeInTheDocument();
        expect(THEME_OPTIONS).toHaveLength(5);

        const autoBtn = screen.getByRole('button', { name: /Auto theme:/i });
        expect(autoBtn).toHaveAttribute('aria-pressed', 'true');

        for (const label of ['Calm', 'Energize', 'Focus', 'Warm']) {
            const btn = screen.getByRole('button', { name: new RegExp(`^${label} theme:`, 'i') });
            expect(btn).toHaveAttribute('aria-pressed', 'false');
        }
        expect(screen.getAllByRole('tooltip')).toHaveLength(5);
    });

    it('switches palettes, updates DOM attributes/meta/storage, and clears storage on Auto', () => {
        render(<ThemeSwitcher />);
        const meta = document.querySelector('meta[name="color-scheme"]');

        const focusBtn = screen.getByRole('button', { name: /^Focus theme:/i });
        fireEvent.click(focusBtn);
        expect(focusBtn).toHaveAttribute('aria-pressed', 'true');
        expect(document.documentElement.getAttribute('data-palette')).toBe('focus');
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
        expect(meta.getAttribute('content')).toBe('dark');
        expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('focus');

        const energizeBtn = screen.getByRole('button', { name: /^Energize theme:/i });
        fireEvent.click(energizeBtn);
        expect(energizeBtn).toHaveAttribute('aria-pressed', 'true');
        expect(document.documentElement.getAttribute('data-palette')).toBe('energize');
        expect(document.documentElement.getAttribute('data-theme')).toBe('light');
        expect(meta.getAttribute('content')).toBe('light');

        const autoBtn = screen.getByRole('button', { name: /^Auto theme:/i });
        fireEvent.click(autoBtn);
        expect(autoBtn).toHaveAttribute('aria-pressed', 'true');
        expect(document.documentElement.getAttribute('data-palette')).toBeNull();
        expect(meta.getAttribute('content')).toBe('light dark');
        expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    });

    it('follows live OS color-scheme changes while in Auto mode and stops when pinned', () => {
        render(<ThemeSwitcher />);
        expect(mediaChangeHandler).toBeTypeOf('function');

        act(() => {
            mediaMatches = true;
            mediaChangeHandler();
        });
        expect(document.documentElement.classList.contains('dark')).toBe(true);

        fireEvent.click(screen.getByRole('button', { name: /^Warm theme:/i }));
        expect(mediaChangeHandler).toBeNull();
    });

    it('syncs theme across tabs on storage events and tolerates missing matchMedia', () => {
        window.matchMedia = undefined;
        render(<ThemeSwitcher />);

        // Unrelated storage key is ignored
        act(() => {
            window.localStorage.setItem(THEME_STORAGE_KEY, 'calm');
            window.dispatchEvent(new StorageEvent('storage', { key: 'other-key' }));
        });
        expect(screen.getByRole('button', { name: /^Auto theme:/i })).toHaveAttribute('aria-pressed', 'true');

        // Matching key updates active choice
        act(() => {
            window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }));
        });
        expect(screen.getByRole('button', { name: /^Calm theme:/i })).toHaveAttribute('aria-pressed', 'true');

        // Null key (localStorage.clear()) resets to auto
        act(() => {
            window.localStorage.clear();
            window.dispatchEvent(new StorageEvent('storage', { key: null }));
        });
        expect(screen.getByRole('button', { name: /^Auto theme:/i })).toHaveAttribute('aria-pressed', 'true');
    });
});
