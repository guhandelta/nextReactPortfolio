import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';

const mockActions = vi.hoisted(() => ({
    getBlogs: vi.fn(),
    getBlogBySlug: vi.fn(),
    getBlogComments: vi.fn(),
}));

vi.mock('next/link', () => ({
    default: ({ href, children, ...rest }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

vi.mock('../../actions', () => mockActions);

vi.mock('../../components/layouts/BaseLayout', () => ({
    default: ({ children }) => <div>{children}</div>,
}));

vi.mock('../../components/BasePage', () => ({
    default: ({ children }) => <div>{children}</div>,
}));

vi.mock('../../components/blog/BlogComments', () => ({
    default: ({ slug }) => <div data-testid="blog-comments">Comments for {slug}</div>,
}));

import ImageLightbox from '../../components/blog/ImageLightbox';
import Blog from '../../pages/blog';
import BlogDetail from '../../pages/blog/[slug]';

const ADMIN_AUTH = {
    isAuthenticated: true,
    user: { 'https://guhaprasaanth-portfolio.com/roles': ['admin'] },
};

describe('components/blog/ImageLightbox', () => {
    it('returns null when closed or out of bounds', () => {
        const { container, rerender } = render(<ImageLightbox />);
        expect(container.firstChild).toBeNull();

        rerender(<ImageLightbox images={[{ src: '/a.jpg' }]} activeIndex={5} onClose={vi.fn()} />);
        expect(container.firstChild).toBeNull();
    });

    it('renders single image without navigation controls and handles Escape, backdrop, and stopPropagation', () => {
        const onClose = vi.fn();
        const onNavigate = vi.fn();
        document.body.style.overflow = 'auto';

        const { container, unmount } = render(
            <ImageLightbox
                images={[{ src: '/a.jpg', alt: '', caption: '' }]}
                activeIndex={0}
                onClose={onClose}
                onNavigate={onNavigate}
            />
        );

        const dialog = screen.getByRole('dialog', { name: 'Enlarged image' });
        expect(document.body.style.overflow).toBe('hidden');
        expect(screen.queryByLabelText('Previous image')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Next image')).not.toBeInTheDocument();

        // Single-image arrow keys do nothing
        fireEvent.keyDown(window, { key: 'ArrowLeft' });
        fireEvent.keyDown(window, { key: 'ArrowRight' });
        expect(onNavigate).not.toHaveBeenCalled();

        // Clicking inside topbar or figure stage must not close
        fireEvent.click(container.querySelector('.blog-lightbox-topbar'));
        fireEvent.click(container.querySelector('.blog-lightbox-stage'));
        expect(onClose).not.toHaveBeenCalled();

        // Escape and backdrop click close lightbox
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(1);
        fireEvent.click(dialog);
        expect(onClose).toHaveBeenCalledTimes(2);

        unmount();
        expect(document.body.style.overflow).toBe('auto');
    });

    it('navigates multiple images with keyboard arrows and buttons using wraparound', () => {
        const onClose = vi.fn();
        const onNavigate = vi.fn();

        const { rerender } = render(
            <ImageLightbox
                images={[
                    { src: '/a.jpg', alt: 'Alt A', caption: '' },
                    { src: '/b.jpg', alt: 'Alt B', caption: 'Cap B' },
                ]}
                activeIndex={0}
                onClose={onClose}
                onNavigate={onNavigate}
            />
        );

        expect(screen.getByText('1 / 2')).toBeInTheDocument();
        expect(screen.getByText('Alt A')).toBeInTheDocument();

        fireEvent.keyDown(window, { key: 'ArrowLeft' });
        expect(onNavigate).toHaveBeenLastCalledWith(1);
        fireEvent.keyDown(window, { key: 'ArrowRight' });
        expect(onNavigate).toHaveBeenLastCalledWith(1);

        fireEvent.click(screen.getByLabelText('Previous image'));
        expect(onNavigate).toHaveBeenLastCalledWith(1);
        fireEvent.click(screen.getByLabelText('Next image'));
        expect(onNavigate).toHaveBeenLastCalledWith(1);
        expect(onClose).not.toHaveBeenCalled();

        rerender(
            <ImageLightbox
                images={[
                    { src: '/a.jpg', alt: 'Alt A', caption: '' },
                    { src: '/b.jpg', alt: 'Alt B', caption: 'Cap B' },
                ]}
                activeIndex={1}
                onClose={onClose}
                onNavigate={onNavigate}
            />
        );
        expect(screen.getByText('2 / 2')).toBeInTheDocument();
        expect(screen.getByText('Cap B')).toBeInTheDocument();
        fireEvent.click(screen.getByLabelText('Close image viewer'));
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});

describe('pages/blog', () => {
    beforeEach(() => {
        mockActions.getBlogs.mockReset();
    });

    it('loads blogs via getInitialProps and handles errors gracefully', async () => {
        mockActions.getBlogs.mockResolvedValueOnce([{ blog: { id: '1' } }]);
        await expect(Blog.getInitialProps()).resolves.toEqual({ blogs: [{ blog: { id: '1' } }] });

        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mockActions.getBlogs.mockRejectedValueOnce(new Error('network fail'));
        await expect(Blog.getInitialProps()).resolves.toEqual({ blogs: [] });
        expect(errSpy).toHaveBeenCalledTimes(1);
        errSpy.mockRestore();
    });

    it('renders empty state for default/non-array blogs and singular tagless/slugless post', () => {
        const { unmount } = render(<Blog auth={{ isAuthenticated: false }} />);
        expect(screen.getByText('No published posts yet')).toBeInTheDocument();
        unmount();

        const { unmount: unmountBad } = render(
            <Blog auth={{ isAuthenticated: false }} blogs="not-an-array" />
        );
        expect(screen.getByText('No published posts yet')).toBeInTheDocument();
        unmountBad();

        const { container, unmount: unmountSingle } = render(
            <Blog
                auth={{ isAuthenticated: false }}
                blogs={[{ blog: { title: 'Drafty Note' } }]}
            />
        );
        expect(screen.getByText('Article')).toBeInTheDocument();
        expect(screen.queryByText('Topic')).not.toBeInTheDocument();
        expect(container.querySelector('article.blog-featured-card')).toBeInTheDocument();
        expect(screen.queryByRole('group', { name: 'Filter by topic' })).not.toBeInTheDocument();
        unmountSingle();

        // Single-topic, untitled, id-less posts with cover images hit alt/key/singular-Topic fallbacks
        const { unmount: unmountFallbacks } = render(
            <Blog
                auth={{ isAuthenticated: false }}
                blogs={[
                    {
                        blog: {
                            slug: 'no-title-featured',
                            title: '',
                            coverImage: '/images/blog/f.jpg',
                            tags: ['OnlyTopic'],
                        },
                    },
                    {
                        blog: {
                            slug: 'no-title-grid',
                            title: '',
                            coverImage: '/images/blog/g.jpg',
                            tags: ['OnlyTopic'],
                        },
                    },
                ]}
            />
        );
        expect(screen.getByText('Topic')).toBeInTheDocument();
        expect(screen.getAllByAltText('Article cover')).toHaveLength(2);
        unmountFallbacks();
    });

    it('renders featured + grid posts, filters by tag/search, resets filters, and shows admin CTAs', () => {
        const blogs = [
            {
                blog: {
                    id: 'b-1',
                    slug: 'featured-post',
                    title: 'Edge SSR Architecture',
                    subTitle: 'Fast rendering at the edge',
                    tags: ['Architecture', 'Next.js'],
                    coverImage: '/images/blog/edge.jpg',
                    createdAt: '2026-12-01T12:00:00Z',
                    content: '<p>Hello world</p>',
                },
                author: { name: 'Guha Nandagopal' },
            },
            {
                blog: {
                    id: 'b-2',
                    slug: 'wasm-apps',
                    title: 'Desktop Class WebAssembly',
                    subTitle: 'Near native apps',
                    tags: ['WASM', 'Performance', 'Browser', 'ExtraTag'],
                    createdAt: '2026-11-15T12:00:00Z',
                    content: '<p>Wasm content</p>',
                },
                author: { name: 'Guha' },
            },
            {
                blog: {
                    title: 'Slugless Grid Card',
                    coverImage: '/images/blog/grid.jpg',
                    tags: ['Notes'],
                },
            },
            null,
        ];

        render(<Blog blogs={blogs} auth={ADMIN_AUTH} />);

        expect(screen.getByText('+ Write Post').closest('a')).toHaveAttribute(
            'href',
            '/admin/create-blog'
        );
        expect(screen.getByText('Manage Blogs').closest('a')).toHaveAttribute('href', '/admin');
        expect(screen.getByText('Articles')).toBeInTheDocument();
        expect(screen.getByText('Topics')).toBeInTheDocument();
        expect(screen.getByText('Latest Article')).toBeInTheDocument();
        expect(screen.getByText('Edge SSR Architecture')).toBeInTheDocument();
        expect(screen.getByText('Desktop Class WebAssembly')).toBeInTheDocument();
        expect(screen.getByText('Slugless Grid Card')).toBeInTheDocument();

        // Filter by tag
        fireEvent.click(screen.getByRole('button', { name: 'WASM' }));
        expect(screen.getByText('Desktop Class WebAssembly')).toBeInTheDocument();
        expect(screen.queryByText('Edge SSR Architecture')).not.toBeInTheDocument();

        // Switch back to All
        fireEvent.click(screen.getByRole('button', { name: 'All' }));
        expect(screen.getByText('Edge SSR Architecture')).toBeInTheDocument();

        // Search by subtitle & tag
        const searchInput = screen.getByLabelText('Search articles');
        fireEvent.change(searchInput, { target: { value: 'near native' } });
        expect(screen.getByText('Desktop Class WebAssembly')).toBeInTheDocument();
        expect(screen.queryByText('Edge SSR Architecture')).not.toBeInTheDocument();

        fireEvent.change(searchInput, { target: { value: 'extratag' } });
        expect(screen.getByText('Desktop Class WebAssembly')).toBeInTheDocument();

        // No matching articles -> Reset filters
        fireEvent.change(searchInput, { target: { value: 'zzzz-no-match' } });
        expect(screen.getByText('No matching articles')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
        expect(screen.getByText('Edge SSR Architecture')).toBeInTheDocument();
    });
});

describe('pages/blog/[slug]', () => {
    const originalClipboard = navigator.clipboard;

    beforeEach(() => {
        mockActions.getBlogBySlug.mockReset();
        mockActions.getBlogComments.mockReset();
    });

    afterEach(() => {
        vi.useRealTimers();
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: originalClipboard,
        });
        Object.defineProperty(document.documentElement, 'scrollHeight', {
            configurable: true,
            value: 0,
        });
        Object.defineProperty(document.documentElement, 'clientHeight', {
            configurable: true,
            value: 0,
        });
        Object.defineProperty(window, 'scrollY', {
            configurable: true,
            value: 0,
        });
    });

    it('hydrates via getInitialProps with empty slug, success, and failure branches', async () => {
        await expect(BlogDetail.getInitialProps({ query: {} })).resolves.toEqual({
            entry: null,
            comments: [],
        });

        mockActions.getBlogBySlug.mockResolvedValueOnce({ blog: { id: 'b-1' } });
        mockActions.getBlogComments.mockResolvedValueOnce([{ id: 'c-1' }]);
        await expect(BlogDetail.getInitialProps({ query: { slug: 'hello' } })).resolves.toEqual({
            entry: { blog: { id: 'b-1' } },
            comments: [{ id: 'c-1' }],
        });

        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mockActions.getBlogBySlug.mockRejectedValueOnce(new Error('404'));
        mockActions.getBlogComments.mockResolvedValueOnce('not-an-array');
        await expect(BlogDetail.getInitialProps({ query: { slug: 'missing' } })).resolves.toEqual({
            entry: null,
            comments: [],
        });
        expect(errSpy).toHaveBeenCalledTimes(1);
        errSpy.mockRestore();
    });

    it('renders not-found state for missing entry or missing blog', () => {
        const { rerender } = render(<BlogDetail entry={null} auth={{ isAuthenticated: false }} />);
        expect(screen.getByText('Post not found')).toBeInTheDocument();

        rerender(<BlogDetail entry={{ blog: null }} auth={{ isAuthenticated: false }} />);
        expect(screen.getByText('Post not found')).toBeInTheDocument();
    });

    it('handles scroll progress, copy link timer, back-to-top, minimal metadata, and lightbox interactions', async () => {
        const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText },
        });
        Object.defineProperty(document.documentElement, 'scrollHeight', {
            configurable: true,
            value: 1000,
        });
        Object.defineProperty(document.documentElement, 'clientHeight', {
            configurable: true,
            value: 200,
        });

        const ref = React.createRef();
        const entry = {
            blog: {
                id: 'b-1',
                slug: 'edge-ssr',
                title: 'Edge SSR',
                subTitle: 'Fast edge rendering',
                tags: ['SSR'],
                coverImage: '/images/blog/cover.jpg',
                createdAt: '2026-12-01T12:00:00Z',
                content:
                    '<p>Intro</p><figure><img src="/images/blog/fig.jpg" alt="Fig" /><figcaption>Caption text</figcaption></figure><a href="https://example.com"><img src="/images/blog/linked.jpg" alt="Linked" /></a><img alt="NoSrc" /><img src="/images/blog/plain.jpg" alt="Plain" />',
            },
            author: { name: 'Guha' },
        };

        try {
            vi.useFakeTimers();
            const { container, unmount } = render(
                <BlogDetail ref={ref} entry={entry} comments={[]} auth={ADMIN_AUTH} />
            );

            expect(screen.getByText('Edit post').closest('a')).toHaveAttribute(
                'href',
                '/blogs/b-1/edit'
            );
            expect(screen.getByTestId('blog-comments')).toHaveTextContent('Comments for edge-ssr');

            // Scroll progress updates when delta >= 0.5 and skips when < 0.5
            Object.defineProperty(window, 'scrollY', { configurable: true, value: 400 });
            fireEvent.scroll(window);
            expect(container.querySelector('.blog-reading-progress-bar')).toHaveStyle({
                width: '50%',
            });
            Object.defineProperty(window, 'scrollY', { configurable: true, value: 401 });
            fireEvent.scroll(window);
            expect(container.querySelector('.blog-reading-progress-bar')).toHaveStyle({
                width: '50%',
            });

            // Copy link: click twice to clear existing timer, then advance timers to reset
            fireEvent.click(screen.getByRole('button', { name: /Copy link/i }));
            await act(async () => {
                await Promise.resolve();
            });
            expect(screen.getByText('Link copied')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: /Link copied/i }));
            await act(async () => {
                await Promise.resolve();
            });
            act(() => {
                vi.advanceTimersByTime(2200);
            });
            expect(screen.getByText('Copy link')).toBeInTheDocument();

            // Click non-IMG, linked IMG, and standalone figure IMG to open lightbox
            fireEvent.click(screen.getByText('Edge SSR'));
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

            const linkedImg = container.querySelector('a img');
            fireEvent.click(linkedImg);
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

            // Defensive direct calls on openLightboxForImg
            ref.current.openLightboxForImg(null);
            ref.current.openLightboxForImg(document.createElement('img'));
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

            const figImg = container.querySelector('figure figcaption').previousElementSibling;
            fireEvent.click(figImg);
            expect(screen.getByRole('dialog')).toBeInTheDocument();
            expect(container.querySelector('.blog-lightbox-caption')).toHaveTextContent(
                'Caption text'
            );

            fireEvent.click(screen.getByLabelText('Next image'));
            fireEvent.click(screen.getByLabelText('Close image viewer'));
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

            // Back to top button
            fireEvent.click(screen.getByRole('button', { name: /Back to top/i }));
            expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });

            // Leave a copyTimer active on unmount to cover cleanup branch
            fireEvent.click(screen.getByRole('button', { name: /Copy link/i }));
            await act(async () => {
                await Promise.resolve();
            });
            unmount();

            // Rejection & missing clipboard branches + minimal blog metadata
            writeText.mockRejectedValueOnce(new Error('denied'));
            const { unmount: unmount2, container: c2 } = render(
                <BlogDetail
                    entry={{
                        blog: {
                            title: '',
                            coverImage: '/images/blog/untitled.jpg',
                            content: '<img src="/images/blog/no-alt.jpg" />',
                        },
                    }}
                    auth={{ isAuthenticated: false }}
                />
            );
            expect(screen.getByText('Author')).toBeInTheDocument();
            expect(screen.getByAltText('Article cover')).toBeInTheDocument();
            fireEvent.click(c2.querySelector('.blog-prose img'));
            expect(screen.getByRole('dialog')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: /Copy link/i }));
            await act(async () => {
                await Promise.resolve();
            });
            unmount2();

            Object.defineProperty(navigator, 'clipboard', {
                configurable: true,
                value: undefined,
            });
            render(
                <BlogDetail
                    entry={{ blog: { title: 'No Clipboard Post', content: '' } }}
                    auth={{ isAuthenticated: false }}
                />
            );
            fireEvent.click(screen.getByRole('button', { name: /Copy link/i }));
        } finally {
            vi.useRealTimers();
            scrollToSpy.mockRestore();
        }
    });
});
