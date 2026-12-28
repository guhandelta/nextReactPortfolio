import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import SneakyNinja, {
    DEFAULT_INITIAL_DELAY_RANGE,
    DEFAULT_VISIBLE_DURATION_RANGE,
    NINJA_ANIMATIONS,
    SYNDICATE_LEDGER_URL,
    computeScrollDrift,
    pickNextAnimation,
    pickRandomSpot,
    pickSporadicDelay,
    pickStealthOpacity,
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

    it('computes sporadic delays skewed toward longer gaps and faded stealth opacities', () => {
        expect(pickSporadicDelay([10000, 50000], () => 0)).toBe(10000);
        expect(pickSporadicDelay([10000, 50000], () => 1)).toBe(50000);
        // Skew exponent 0.72 makes midpoint random 0.5 land above linear midpoint (30000)
        expect(pickSporadicDelay([10000, 50000], () => 0.5)).toBeGreaterThan(30000);
        expect(pickSporadicDelay([5000, 5000], () => 0.4)).toBe(5000);
        const defaultDelay = pickSporadicDelay([1000, 2000]);
        expect(defaultDelay).toBeGreaterThanOrEqual(1000);
        expect(defaultDelay).toBeLessThanOrEqual(2000);

        // ~70% faded (0.22–0.48), ~30% clearer (0.72–0.96)
        expect(pickStealthOpacity(() => 0)).toBe(0.22);
        expect(pickStealthOpacity(() => 0.69)).toBeLessThanOrEqual(0.48);
        expect(pickStealthOpacity(() => 0.7)).toBe(0.72);
        expect(pickStealthOpacity(() => 1)).toBe(0.96);
        const defaultOpacity = pickStealthOpacity();
        expect(defaultOpacity).toBeGreaterThanOrEqual(0.22);
        expect(defaultOpacity).toBeLessThanOrEqual(0.96);
    });

    it('computes dynamic scroll drift, fade attenuation, clamping, and off-screen loss', () => {
        // Default viewportHeight = 800, zero scroll
        expect(computeScrollDrift(50, 100, 100)).toEqual({
            deltaY: 0,
            scrollFade: 1,
            effectiveYPct: 50,
            isLost: false,
        });

        // Moderate scroll down (100px): deltaY = -100, maxDrift = 360
        expect(computeScrollDrift(50, 200, 300, 800)).toEqual({
            deltaY: -100,
            scrollFade: 0.72,
            effectiveYPct: 38,
            isLost: false,
        });

        // Moderate scroll up (100px) and clamping near bottom (effectiveYPct <= 86)
        expect(computeScrollDrift(84, 300, 200, 800)).toEqual({
            deltaY: 100,
            scrollFade: 0.72,
            effectiveYPct: 86,
            isLost: false,
        });

        // Clamping near top (effectiveYPct >= 14) without losing
        expect(computeScrollDrift(18, 200, 300, 800)).toEqual({
            deltaY: -100,
            scrollFade: 0.72,
            effectiveYPct: 14,
            isLost: false,
        });

        // Scroll past maxDrift (0.45 * 800 = 360)
        expect(computeScrollDrift(50, 0, 360, 800)).toEqual({
            deltaY: -360,
            scrollFade: 0,
            effectiveYPct: 14,
            isLost: true,
        });

        // Scrolled off top (currentViewportY < -60) with small delta relative to height
        expect(computeScrollDrift(1, 0, 100, 800).isLost).toBe(true);

        // Scrolled off bottom (currentViewportY > safeHeight + 60)
        expect(computeScrollDrift(99, 100, 0, 800).isLost).toBe(true);

        // Non-positive viewportHeight falls back to 800
        expect(computeScrollDrift(50, 100, 100, 0)).toEqual({
            deltaY: 0,
            scrollFade: 1,
            effectiveYPct: 50,
            isLost: false,
        });
    });

    it('uses stable default delay ranges when rendered with no props', () => {
        try {
            vi.useFakeTimers();
            vi.spyOn(Math, 'random').mockReturnValue(0.5);

            const expectedInitialDelay = pickSporadicDelay(DEFAULT_INITIAL_DELAY_RANGE, () => 0.5);
            const expectedVisibleMs = Math.round(
                DEFAULT_VISIBLE_DURATION_RANGE[0] +
                    0.5 * (DEFAULT_VISIBLE_DURATION_RANGE[1] - DEFAULT_VISIBLE_DURATION_RANGE[0])
            );

            const { container, unmount } = render(<SneakyNinja />);
            expect(container.firstChild).toBeNull();

            // Spawns at the exact scheduled initial delay
            act(() => {
                vi.advanceTimersByTime(expectedInitialDelay);
            });
            expect(container.querySelector('.sneaky-ninja-anchor.is-sneaking')).toBeInTheDocument();

            // Remains visible just before its duration elapses
            act(() => {
                vi.advanceTimersByTime(expectedVisibleMs - 100);
            });
            expect(container.querySelector('.sneaky-ninja-anchor.is-sneaking')).toBeInTheDocument();

            // Auto-hides cleanly when visible duration completes (timer was not reset)
            act(() => {
                vi.advanceTimersByTime(100);
            });
            expect(container.firstChild).toBeNull();

            unmount();
        } finally {
            vi.useRealTimers();
        }
    });

    it('cycles through sneaking appearances with different animations and faded/clear stealth levels', () => {
        try {
            vi.useFakeTimers();
            // Order per cycle: initialDelay, anim, duration, x, y, opacity, reappearDelay, anim2, duration2, x2, y2, opacity2
            const randomValues = [0, 0, 0, 0.3, 0.4, 0.2, 0, 0.4, 0, 0.7, 0.8, 0.85];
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

            // First appearance (smoke-poof, faded)
            act(() => {
                vi.advanceTimersByTime(1000);
            });
            const firstAnchor = container.querySelector('.sneaky-ninja-anchor');
            expect(firstAnchor).toBeInTheDocument();
            const firstAnim = firstAnchor.getAttribute('data-animation');
            expect(firstAnim).toBe('smoke-poof');
            expect(firstAnchor).toHaveAttribute('data-faded', 'true');
            expect(container.querySelector('.ninja-smoke')).toBeInTheDocument();

            // Auto-hides after visibleDurationMs
            act(() => {
                vi.advanceTimersByTime(2000);
            });
            expect(container.firstChild).toBeNull();

            // Re-appears with a DIFFERENT animation and clearer opacity
            act(() => {
                vi.advanceTimersByTime(3000);
            });
            const secondAnchor = container.querySelector('.sneaky-ninja-anchor');
            expect(secondAnchor).toBeInTheDocument();
            expect(secondAnchor.getAttribute('data-animation')).not.toBe(firstAnim);
            expect(secondAnchor).toHaveAttribute('data-faded', 'false');

            unmount();
        } finally {
            vi.useRealTimers();
        }
    });

    it('dynamically drifts and fades on scroll, snaps on catch, and vanishes when scrolled away', () => {
        const origScrollY = window.scrollY;
        const origInnerHeight = window.innerHeight;
        const setScroll = (y) => {
            Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
        };

        try {
            vi.useFakeTimers();
            Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
            setScroll(200);

            // Cycle 1: y = 16 + 0.5 * 68 = 50%
            // Cycle 2: y = 16 + 0.5 * 68 = 50%
            const seq = [0, 0, 0, 0.4, 0.5, 0.2, 0, 0.2, 0, 0.6, 0.5, 0.8];
            let i = 0;
            vi.spyOn(Math, 'random').mockImplementation(() => seq[i++ % seq.length]);

            const { container } = render(
                <SneakyNinja
                    initialDelayRange={[500, 500]}
                    visibleDurationRange={[4000, 4000]}
                    reappearDelayRange={[2500, 2500]}
                    walkDurationMs={1200}
                />
            );

            act(() => {
                vi.advanceTimersByTime(500);
            });
            const anchor1 = container.querySelector('.sneaky-ninja-anchor');
            expect(anchor1).toHaveClass('is-sneaking');
            expect(anchor1.style.getPropertyValue('--ninja-scroll-y')).toBe('0px');
            expect(anchor1.style.getPropertyValue('--ninja-scroll-fade')).toBe('1');

            // Slight scroll down: drifts with page and fades progressively instead of disappearing
            setScroll(300);
            fireEvent.scroll(window);
            expect(anchor1).toBeInTheDocument();
            expect(anchor1.style.getPropertyValue('--ninja-scroll-y')).toBe('-100px');
            expect(anchor1.style.getPropertyValue('--ninja-scroll-fade')).toBe('0.72');

            // Scrolling far enough loses the ninja immediately and reschedules
            setScroll(900);
            fireEvent.scroll(window);
            expect(container.firstChild).toBeNull();

            // Reappears at scrollY = 0 (covers falsy scrollY || 0 branches on spawn and scroll)
            setScroll(0);
            act(() => {
                vi.advanceTimersByTime(2500);
            });
            const anchor2 = container.querySelector('.sneaky-ninja-anchor');
            expect(anchor2).toHaveClass('is-sneaking');
            fireEvent.scroll(window);
            expect(anchor2.style.getPropertyValue('--ninja-scroll-y')).toBe('0px');

            // Drift slightly while sneaking, then catch mid-scroll
            setScroll(100);
            fireEvent.scroll(window);
            expect(anchor2.style.getPropertyValue('--ninja-scroll-y')).toBe('-100px');

            fireEvent.click(screen.getByRole('button', { name: 'Catch the sneaky ninja' }));
            const caughtAnchor = container.querySelector('.sneaky-ninja-anchor');
            expect(caughtAnchor).not.toHaveClass('is-sneaking');
            expect(caughtAnchor).toHaveAttribute('data-faded', 'false');
            expect(caughtAnchor.style.getPropertyValue('--ninja-scroll-y')).toBe('0px');
            expect(caughtAnchor.style.getPropertyValue('--ninja-scroll-fade')).toBe('1');
            expect(caughtAnchor.style.getPropertyValue('--ninja-y')).toBe('38%');

            // Further scrolling keeps the caught dialog open
            setScroll(800);
            fireEvent.scroll(window);
            expect(container.querySelector('.sneaky-ninja-layer')).toHaveAttribute(
                'data-phase',
                'caught'
            );
        } finally {
            Object.defineProperty(window, 'scrollY', { value: origScrollY, configurable: true });
            Object.defineProperty(window, 'innerHeight', { value: origInnerHeight, configurable: true });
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
            // Order: initialDelay, anim(rope-drop=0.2), duration, x(0.8 -> >55), y(0.9 -> >62), opacity(0.1 -> faded), reappearDelay
            const seq = [0, 0.2, 0, 0.8, 0.9, 0.1, 0];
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
            expect(container.querySelector('.sneaky-ninja-anchor')).toHaveAttribute(
                'data-faded',
                'true'
            );

            fireEvent.click(screen.getByRole('button', { name: 'Catch the sneaky ninja' }));
            expect(mockShow).toHaveBeenCalledTimes(1);
            expect(container.querySelector('.sneaky-ninja-anchor')).toHaveAttribute(
                'data-faded',
                'false'
            );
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
            // Order: initialDelay, anim, duration, x(0.05 -> top-left), y(0.05 -> top-left), opacity(0.3), reappearDelay
            const seq = [0, 0.5, 0, 0.05, 0.05, 0.3, 0];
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
