import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';

const mockActions = vi.hoisted(() => ({
    getVideos: vi.fn(),
}));

vi.mock('../../actions', () => mockActions);
vi.mock('../../components/layouts/BaseLayout', () => ({
    default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/BasePage', () => ({
    default: ({ children }) => <div>{children}</div>,
}));

import Videos from '../../pages/videos';
import VideoGallery, {
    resolveHighResThumbnail,
    resolveVideoEmbedUrl,
    resolveVideoWatchUrl,
} from '../../components/videos/VideoGallery';

const SAMPLE_VIDEOS = [
    {
        videoId: 'nJjm7Z00d2I',
        title: 'Episode 1 The Territory Shift',
        url: 'https://www.youtube.com/watch?v=nJjm7Z00d2I',
        thumbnail: 'https://i.ytimg.com/vi/nJjm7Z00d2I/hqdefault.jpg',
    },
    {
        videoId: 'DpmkYiN6brM',
        title: 'The Autopsy of a 200 OK',
        url: 'https://www.youtube.com/watch?v=DpmkYiN6brM',
        thumbnail: 'https://i.ytimg.com/vi/DpmkYiN6brM/hqdefault.jpg',
    },
    {
        videoId: 'GUBqTgzJN0o',
        title: '',
        url: 'javascript:alert(1)',
        thumbnail: 'javascript:alert(1)',
    },
    {
        videoId: '',
        title: 'Video Without ID',
        url: '',
        thumbnail: '',
    },
];

describe('components/videos/VideoGallery & pages/videos', () => {
    const origMatchMedia = window.matchMedia;

    beforeEach(() => {
        mockActions.getVideos.mockReset();
        window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    });

    afterEach(() => {
        vi.useRealTimers();
        window.matchMedia = origMatchMedia;
        Object.defineProperty(document, 'fullscreenElement', {
            configurable: true,
            value: null,
        });
    });

    it('resolves safe watch URLs, embed URLs, and high-resolution thumbnail fallbacks', () => {
        expect(resolveVideoWatchUrl({ url: 'https://www.youtube.com/watch?v=abc' })).toBe(
            'https://www.youtube.com/watch?v=abc'
        );
        expect(resolveVideoWatchUrl({ url: 'javascript:bad', videoId: 'xyz' })).toBe(
            'https://www.youtube.com/watch?v=xyz'
        );
        expect(resolveVideoWatchUrl({ url: '', videoId: '' })).toBe(
            'https://www.youtube.com/guhandelta'
        );
        expect(resolveVideoWatchUrl(null)).toBe('https://www.youtube.com/guhandelta');

        expect(resolveVideoEmbedUrl({ videoId: 'nJjm7Z00d2I' })).toBe(
            'https://www.youtube-nocookie.com/embed/nJjm7Z00d2I?autoplay=1&mute=1&controls=1&playsinline=1&rel=0'
        );
        expect(resolveVideoEmbedUrl({ videoId: 'bad!' })).toBe('');
        expect(resolveVideoEmbedUrl({ videoId: '' })).toBe('');
        expect(resolveVideoEmbedUrl(null)).toBe('');

        expect(resolveHighResThumbnail({ videoId: 'abc123' }, false)).toBe(
            'https://i.ytimg.com/vi/abc123/maxresdefault.jpg'
        );
        expect(
            resolveHighResThumbnail(
                { videoId: 'abc123', thumbnail: 'https://i.ytimg.com/vi/abc123/hqdefault.jpg' },
                true
            )
        ).toBe('https://i.ytimg.com/vi/abc123/hqdefault.jpg');
        expect(
            resolveHighResThumbnail({ videoId: 'abc123', thumbnail: 'javascript:bad' }, true)
        ).toBe('https://i.ytimg.com/vi/abc123/hqdefault.jpg');
        expect(resolveHighResThumbnail({ videoId: '', thumbnail: '' }, false)).toBe('');
        expect(resolveHighResThumbnail(null, true)).toBe('');
    });

    it('loads videos via getInitialProps and handles missing data and API errors', async () => {
        mockActions.getVideos.mockResolvedValueOnce({
            channel: { url: 'https://www.youtube.com/@guhandelta' },
            videos: SAMPLE_VIDEOS,
        });
        expect(await Videos.getInitialProps()).toEqual({
            videos: SAMPLE_VIDEOS,
            channelUrl: 'https://www.youtube.com/@guhandelta',
            loadError: null,
        });

        mockActions.getVideos.mockResolvedValueOnce({ videos: null, channel: {} });
        expect(await Videos.getInitialProps()).toEqual({
            videos: [],
            channelUrl: 'https://www.youtube.com/guhandelta',
            loadError: null,
        });

        mockActions.getVideos.mockRejectedValueOnce({ message: 'YouTube offline' });
        expect(await Videos.getInitialProps()).toEqual({
            videos: [],
            channelUrl: 'https://www.youtube.com/guhandelta',
            loadError: 'YouTube offline',
        });

        mockActions.getVideos.mockRejectedValueOnce({});
        expect(await Videos.getInitialProps()).toEqual({
            videos: [],
            channelUrl: 'https://www.youtube.com/guhandelta',
            loadError: 'Unable to load YouTube videos right now.',
        });
    });

    it('renders Latest upload hero card, More uploads grid, thumbnail fallback, and empty states', () => {
        const { container } = render(
            <Videos
                auth={{ isAuthenticated: false }}
                videos={SAMPLE_VIDEOS}
                channelUrl="https://www.youtube.com/@guhandelta"
                loadError={null}
            />
        );

        expect(screen.getByText('Latest upload')).toBeInTheDocument();
        expect(screen.getByText('Episode 1 The Territory Shift')).toBeInTheDocument();
        expect(screen.getByText('More uploads')).toBeInTheDocument();
        expect(screen.getByText('The Autopsy of a 200 OK')).toBeInTheDocument();
        expect(screen.getByText('Video Without ID')).toBeInTheDocument();

        const heroImg = container.querySelector('.yt-featured-card img');
        expect(heroImg).toHaveAttribute(
            'src',
            'https://i.ytimg.com/vi/nJjm7Z00d2I/maxresdefault.jpg'
        );
        fireEvent.error(heroImg);
        expect(heroImg).toHaveAttribute('src', 'https://i.ytimg.com/vi/nJjm7Z00d2I/hqdefault.jpg');

        // Single-video gallery omits "More uploads" section
        const { rerender } = render(<VideoGallery videos={[SAMPLE_VIDEOS[0]]} />);
        expect(screen.getAllByText('Latest upload')).toHaveLength(2);

        // Empty states (with default message, error message, non-array videos, and unsafe channel URL)
        rerender(<VideoGallery videos={[]} loadError={null} channelUrl="javascript:alert(1)" />);
        expect(screen.getByText('No videos available right now')).toBeInTheDocument();
        expect(
            screen.getByText('Check back soon or browse all uploads directly on YouTube.')
        ).toBeInTheDocument();

        rerender(<VideoGallery videos={null} loadError="Feed unavailable" />);
        expect(screen.getByText('Feed unavailable')).toBeInTheDocument();
    });

    it('mounts a single muted interactive inline YouTube iframe on hover and honors reduced motion & fullscreen', () => {
        try {
            vi.useFakeTimers();
            const { container, unmount } = render(
                <VideoGallery videos={SAMPLE_VIDEOS} hoverDelayMs={350} />
            );

            const featuredCard = container.querySelector('.yt-featured-card');
            const gridCards = container.querySelectorAll('.yt-video-card');

            // Leaving before hoverDelayMs cancels mounting
            fireEvent.mouseEnter(featuredCard);
            act(() => {
                vi.advanceTimersByTime(150);
            });
            fireEvent.mouseLeave(featuredCard);
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(container.querySelector('iframe')).not.toBeInTheDocument();

            // Hovering past hoverDelayMs mounts muted interactive player
            fireEvent.mouseEnter(featuredCard);
            act(() => {
                vi.advanceTimersByTime(350);
            });
            const featuredIframe = featuredCard.querySelector('iframe.yt-card-iframe');
            expect(featuredIframe).toBeInTheDocument();
            expect(featuredIframe).toHaveAttribute(
                'src',
                'https://www.youtube-nocookie.com/embed/nJjm7Z00d2I?autoplay=1&mute=1&controls=1&playsinline=1&rel=0'
            );
            expect(featuredIframe).toHaveAttribute(
                'title',
                'Episode 1 The Territory Shift inline player'
            );
            expect(featuredCard).toHaveClass('is-playing');
            fireEvent.load(featuredIframe);
            expect(featuredIframe).toHaveClass('is-loaded');

            // Re-entering already active card keeps it playing
            fireEvent.mouseEnter(featuredCard);
            expect(featuredCard.querySelector('iframe.yt-card-iframe')).toBeInTheDocument();

            // Hovering a grid card (untitled video) replaces the single active iframe
            fireEvent.mouseEnter(gridCards[1]);
            act(() => {
                vi.advanceTimersByTime(350);
            });
            expect(featuredCard.querySelector('iframe')).not.toBeInTheDocument();
            const gridIframe = gridCards[1].querySelector('iframe.yt-card-iframe');
            expect(gridIframe).toBeInTheDocument();
            expect(gridIframe).toHaveAttribute('title', 'YouTube video player');
            fireEvent.load(gridIframe);
            expect(gridIframe).toHaveClass('is-loaded');

            // Leaving while fullscreenElement is active keeps player mounted
            Object.defineProperty(document, 'fullscreenElement', {
                configurable: true,
                value: gridIframe,
            });
            fireEvent.mouseLeave(gridCards[1]);
            expect(gridCards[1].querySelector('iframe')).toBeInTheDocument();

            // Leaving outside fullscreen immediately unmounts player
            Object.defineProperty(document, 'fullscreenElement', {
                configurable: true,
                value: null,
            });
            fireEvent.mouseLeave(gridCards[1]);
            expect(container.querySelector('iframe')).not.toBeInTheDocument();

            // Video without valid videoId never mounts an iframe
            fireEvent.mouseEnter(gridCards[2]);
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(container.querySelector('iframe')).not.toBeInTheDocument();

            // prefers-reduced-motion: reduce suppresses hover autoplay
            window.matchMedia = vi.fn().mockReturnValue({ matches: true });
            fireEvent.mouseEnter(gridCards[0]);
            act(() => {
                vi.advanceTimersByTime(500);
            });
            expect(container.querySelector('iframe')).not.toBeInTheDocument();

            // Unmount cleanup while timer is pending
            window.matchMedia = vi.fn().mockReturnValue({ matches: false });
            fireEvent.mouseEnter(featuredCard);
            unmount();
        } finally {
            vi.useRealTimers();
        }
    });
});
