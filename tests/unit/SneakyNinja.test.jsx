import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import SneakyNinja, {
    NINJA_ANIMATIONS,
    SYNDICATE_LEDGER_URL,
    pickNextAnimation,
    pickRandomSpot,
    computeNearestCornerWalk,
} from '../../components/shared/SneakyNinja';

describe('components/shared/SneakyNinja', () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('picks non-repeating animations across consecutive calls and covers default randomFn', () => {
        for (const prev of NINJA_ANIMATIONS) {
            const next = pickNextAnimation(prev, () => 0);
            expect(NINJA_ANIMATIONS).toContain(next);
            expect(next).not.toBe(prev);

            const last = pickNextAnimation(prev, () => 0.9999);
            expect(NINJA_ANIMATIONS).toContain(last);
            expect(last).not.toBe(prev);
        }

        const defaultPick = pickNextAnimation('');
        expect(NINJA_ANIMATIONS).toContain(defaultPick);
    });

    it('picks viewport-safe random spots and computes nearest corner walk vectors for all 4 quadrants', () => {
        expect(pickRandomSpot(() => 0)).toEqual({ xPct: 12, yPct: 16 });
        expect(pickRandomSpot(() => 1)).toEqual({ xPct: 88, yPct: 84 });
        const spot = pickRandomSpot();
        expect(spot.xPct).toBeGreaterThanOrEqual(12);
        expect(spot.xPct).toBeLessThanOrEqual(88);
        expect(spot.yPct).toBeGreaterThanOrEqual(16);
        expect(spot.yPct).toBeLessThanOrEqual(84);

        expect(computeNearestCornerWalk(20, 20, 1000, 1000)).toEqual({
            corner: 'top-left',
            dxPx: -180,
            dyPx: -170,
            facing: 'left',
        });
        expect(computeNearestCornerWalk(80, 20, 1000, 1000)).toEqual({
            corner: 'top-right',
            dxPx: 180,
            dyPx: -170,
            facing: 'right',
        });
        expect(computeNearestCornerWalk(20, 80, 1000, 1000)).toEqual({
            corner: 'bottom-left',
            dxPx: -180,
            dyPx: 170,
            facing: 'left',
        });
        expect(computeNearestCornerWalk(80, 80)).toEqual({
            corner: 'bottom-right',
            dxPx: Math.round(((98 - 80) / 100) * 1280),
            dyPx: Math.round(((97 - 80) / 100) * 800),
            facing: 'right',
        });
    });

    it('cycles through sneaking appearances with different animations and hides after visible duration', () => {
        try {
            vi.useFakeTimers();
            // Order per cycle: initialDelay, anim, duration, x, y, reappearDelay, anim2, duration2, x2, y2
            const randomValues = [0, 0, 0, 0.3, 0.4, 0, 0.4, 0, 0.7, 0.8, 0];
            let rIdx = 0;
            vi.spyOn(Math, 'random').mockImplementation(() => randomValues[rIdx++ % randomValues.length]);

            const { container, unmount } = render(
                <SneakyNinja
                    initialDelayRange={[1000, 1000]}
                    visibleDurationRange={[2000, 2000]}
                    reappearDelayRange={[3000, 3000]}
                    walkDurationMs={1500}
                />
            );

            expect(container.firstChild).toBeNull();

            // First appearance (smoke-poof)
            act(() => {
                vi.advanceTimersByTime(1000);
            });
            const firstAnchor = container.querySelector('.sneaky-ninja-anchor');
            expect(firstAnchor).toBeInTheDocument();
            const firstAnim = firstAnchor.getAttribute('data-animation');
            expect(firstAnim).toBe('smoke-poof');
            expect(container.querySelector('.ninja-smoke')).toBeInTheDocument();

            // Auto-hides after visibleDurationMs
            act(() => {
                vi.advanceTimersByTime(2000);
            });
            expect(container.firstChild).toBeNull();

            // Re-appears with a DIFFERENT animation
            act(() => {
                vi.advanceTimersByTime(3000);
            });
            const secondAnchor = container.querySelector('.sneaky-ninja-anchor');
            expect(secondAnchor).toBeInTheDocument();
            const secondAnim = secondAnchor.getAttribute('data-animation');
            expect(secondAnim).not.toBe(firstAnim);

            unmount();
        } finally {
            vi.useRealTimers();
        }
    });

    it('shows sad sulking face-down prompt on catch, links Yes to Syndicate Ledger, and renders rope-drop', () => {
        const origShow = HTMLDialogElement.prototype.show;
        const mockShow = vi.fn(function show() {
            this.setAttribute('open', '');
        });
        HTMLDialogElement.prototype.show = mockShow;

        try {
            vi.useFakeTimers();
            // Order: initialDelay, anim(rope-drop=0.2), duration, x(0.8 -> >55), y(0.9 -> >62), reappearDelay
            const seq = [0, 0.2, 0, 0.8, 0.9, 0];
            let i = 0;
            vi.spyOn(Math, 'random').mockImplementation(() => seq[i++ % seq.length]);

            const { container } = render(
                <SneakyNinja
                    initialDelayRange={[500, 500]}
                    visibleDurationRange={[4000, 4000]}
                    reappearDelayRange={[2000, 2000]}
                    walkDurationMs={1200}
                />
            );

            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(container.querySelector('.ninja-rope')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'Catch the sneaky ninja' }));
            expect(mockShow).toHaveBeenCalledTimes(1);
            expect(container.querySelector('.sneaky-ninja-svg.is-sulking')).toBeInTheDocument();
            expect(container.querySelector('.ninja-sulk-lines')).toBeInTheDocument();

            const dialog = container.querySelector('dialog.sneaky-ninja-dialog');
            expect(dialog).toHaveClass('is-left', 'is-up');
            expect(dialog).toHaveTextContent("Ok, you've got me, would you help me solve a crime?");

            const yesLink = screen.getByRole('link', { name: 'Yes' });
            expect(yesLink).toHaveAttribute('href', SYNDICATE_LEDGER_URL);
            expect(yesLink).toHaveFocus();

            // Prevent jsdom navigation warning while still invoking onClick={handleYes}
            yesLink.addEventListener('click', (e) => e.preventDefault());
            fireEvent.click(yesLink);
            expect(container.firstChild).toBeNull();
        } finally {
            HTMLDialogElement.prototype.show = origShow;
            vi.useRealTimers();
        }
    });

    it('walks sulking ninja to nearest corner on No or Escape and ignores other keys (jsdom fallback)', () => {
        try {
            vi.useFakeTimers();
            // Order: initialDelay, anim, duration, x(0.05 -> top-left), y(0.05 -> top-left), reappearDelay
            const seq = [0, 0.5, 0, 0.05, 0.05, 0];
            let i = 0;
            vi.spyOn(Math, 'random').mockImplementation(() => seq[i++ % seq.length]);

            const { container } = render(
                <SneakyNinja
                    initialDelayRange={[500, 500]}
                    visibleDurationRange={[4000, 4000]}
                    reappearDelayRange={[2000, 2000]}
                    walkDurationMs={1200}
                />
            );

            // Click No flow
            act(() => {
                vi.advanceTimersByTime(500);
            });
            fireEvent.click(screen.getByRole('button', { name: 'Catch the sneaky ninja' }));

            const dialog = container.querySelector('dialog.sneaky-ninja-dialog');
            expect(dialog).toHaveAttribute('open', '');
            expect(dialog).toHaveClass('is-right', 'is-down');

            // Non-Escape key does nothing
            fireEvent.keyDown(window, { key: 'a' });
            expect(container.querySelector('.sneaky-ninja-layer')).toHaveAttribute(
                'data-phase',
                'caught'
            );

            fireEvent.click(screen.getByRole('button', { name: 'No' }));
            expect(container.querySelector('.sneaky-ninja-layer')).toHaveAttribute(
                'data-phase',
                'sulking-away'
            );
            const anchor = container.querySelector('.sneaky-ninja-anchor');
            expect(anchor).toHaveClass('is-sulking-away');
            expect(anchor).toHaveAttribute('data-corner', 'top-left');
            expect(container.querySelector('.sneaky-ninja-svg.is-sulking.is-walking')).toBeInTheDocument();

            // Disappears after walkDurationMs
            act(() => {
                vi.advanceTimersByTime(1200);
            });
            expect(container.firstChild).toBeNull();

            // Reappears later, catch again, and dismiss with Escape
            act(() => {
                vi.advanceTimersByTime(2000);
            });
            fireEvent.click(screen.getByRole('button', { name: 'Catch the sneaky ninja' }));
            fireEvent.keyDown(window, { key: 'Escape' });
            expect(container.querySelector('.sneaky-ninja-layer')).toHaveAttribute(
                'data-phase',
                'sulking-away'
            );
        } finally {
            vi.useRealTimers();
        }
    });
});
