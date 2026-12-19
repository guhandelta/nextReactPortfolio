import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mockActions = vi.hoisted(() => ({
    getUserBlogs: vi.fn(),
    getAdminStats: vi.fn(),
    getPortfolios: vi.fn(),
    updateBlog: vi.fn(),
    deleteBlog: vi.fn(),
}));

vi.mock('../../actions', () => mockActions);
vi.mock('next/link', () => ({
    default: ({ href, children, ...rest }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));
vi.mock('../../components/layouts/BaseLayout', () => ({
    default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/BasePage', () => ({
    default: ({ children }) => <div>{children}</div>,
}));

import AdminDashboard from '../../pages/admin/index';

const ADMIN_AUTH = {
    isAuthenticated: true,
    user: { 'https://guhaprasaanth-portfolio.com/roles': ['admin'] },
};

const SAMPLE_STATS = {
    visits: {
        total: 42,
        today: 5,
        last7Days: 20,
        last30Days: 38,
        dailySeries: [
            { date: null, count: 0 },
            { date: '2026-12-14', count: 4 },
            { date: '2026-12-15', count: 6 },
            { date: '2026-12-16', count: 2 },
            { date: '2026-12-17', count: 3 },
            { date: '2026-12-18', count: 0 },
            { date: 'invalid-date', count: 5 },
        ],
        topPages: [
            { path: '/', count: 18 },
            { path: '/portfolios', count: 14 },
            { path: '/blog', count: 10 },
        ],
    },
    blogs: {
        total: 2,
        published: 1,
        drafts: 1,
        totalComments: 7,
        uniqueTags: 4,
    },
    portfolios: {
        total: 2,
        currentRoles: 1,
        uniqueCompanies: 2,
        uniqueTechCount: 6,
    },
};

describe('pages/admin/index', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        mockActions.getUserBlogs.mockReset();
        mockActions.getAdminStats.mockReset();
        mockActions.getPortfolios.mockReset();
        mockActions.updateBlog.mockReset();
        mockActions.deleteBlog.mockReset();
    });

    it('loads blogs, stats, and portfolios in parallel via getInitialProps with graceful fallbacks', async () => {
        mockActions.getUserBlogs.mockResolvedValueOnce([{ id: 'b1' }]);
        mockActions.getAdminStats.mockResolvedValueOnce(SAMPLE_STATS);
        mockActions.getPortfolios.mockResolvedValueOnce([{ id: 'p1' }]);

        expect(await AdminDashboard.getInitialProps({ req: {} })).toEqual({
            blogs: [{ id: 'b1' }],
            loadError: null,
            stats: SAMPLE_STATS,
            portfolios: [{ id: 'p1' }],
        });

        mockActions.getUserBlogs.mockResolvedValueOnce('unexpected');
        mockActions.getAdminStats.mockRejectedValueOnce({ message: 'Unauthorized' });
        mockActions.getPortfolios.mockResolvedValueOnce('unexpected');

        expect(await AdminDashboard.getInitialProps({ req: {} })).toEqual({
            blogs: [],
            loadError: null,
            stats: null,
            portfolios: [],
        });

        mockActions.getUserBlogs.mockRejectedValueOnce({ message: 'Forbidden' });
        mockActions.getAdminStats.mockResolvedValueOnce(null);
        mockActions.getPortfolios.mockRejectedValueOnce(new Error('Offline'));

        expect(await AdminDashboard.getInitialProps({ req: {} })).toEqual({
            blogs: [],
            loadError: 'Forbidden',
            stats: null,
            portfolios: [],
        });

        mockActions.getUserBlogs.mockRejectedValueOnce({});
        mockActions.getAdminStats.mockResolvedValueOnce(null);
        mockActions.getPortfolios.mockResolvedValueOnce([]);

        expect(await AdminDashboard.getInitialProps({ req: {} })).toEqual({
            blogs: [],
            loadError: 'Unable to load your blog posts.',
            stats: null,
            portfolios: [],
        });
    });

    it('renders create cards, live analytics, blog controls, and recent portfolios', async () => {
        const blogs = [
            {
                id: 'b1',
                slug: 'pub-post',
                title: 'Published Post',
                subTitle: 'Pub sub',
                status: 'published',
                updatedAt: '2026-12-10T00:00:00Z',
            },
            {
                id: 'b2',
                slug: null,
                title: 'Draft Post',
                subTitle: '',
                status: 'draft',
                createdAt: '2026-12-09T00:00:00Z',
            },
        ];
        const portfolios = [
            {
                id: 'p1',
                jobTitle: 'Sr Software Developer',
                company: 'JP Morgan Chase',
                startDate: '2025-10-01',
                endDate: null,
            },
            {
                id: 'p2',
                title: 'UI Engineer',
                company: '',
                startDate: '',
                endDate: '2024-06-01',
            },
        ];

        render(
            <AdminDashboard
                auth={ADMIN_AUTH}
                blogs={blogs}
                portfolios={portfolios}
                stats={SAMPLE_STATS}
                loadError={null}
            />
        );

        // Quick-create links route to /admin/create-blog and /admin/create-portfolio
        expect(screen.getByRole('link', { name: '+ Create Blog Post' })).toHaveAttribute(
            'href',
            '/admin/create-blog'
        );
        expect(screen.getByRole('link', { name: '+ Create Portfolio' })).toHaveAttribute(
            'href',
            '/admin/create-portfolio'
        );

        // Live KPIs, 7-day chart, top pages, and recent portfolios
        expect(screen.getByText('42')).toBeInTheDocument();
        expect(screen.getByText('7 Comments')).toBeInTheDocument();
        expect(screen.getByRole('img', { name: '7-day visit bar chart' })).toBeInTheDocument();
        expect(screen.getByText('/portfolios')).toBeInTheDocument();
        expect(screen.getByText('Sr Software Developer')).toBeInTheDocument();
        expect(screen.getByText('UI Engineer')).toBeInTheDocument();
        expect(screen.getAllByText('View')[0].closest('a')).toHaveAttribute('href', '/blog/pub-post');

        // Refresh stats success and error branches
        mockActions.getAdminStats.mockResolvedValueOnce({
            ...SAMPLE_STATS,
            visits: { ...SAMPLE_STATS.visits, total: 99, dailySeries: [], topPages: [] },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Refresh Stats' }));
        await waitFor(() => expect(screen.getByText('99')).toBeInTheDocument());

        mockActions.getAdminStats.mockRejectedValueOnce({ message: 'Stats down' });
        fireEvent.click(screen.getByRole('button', { name: 'Refresh Stats' }));
        await waitFor(() => expect(screen.getByText('Stats down')).toBeInTheDocument());

        mockActions.getAdminStats.mockRejectedValueOnce({});
        fireEvent.click(screen.getByRole('button', { name: 'Refresh Stats' }));
        await waitFor(() =>
            expect(screen.getByText('Unable to load live analytics.')).toBeInTheDocument()
        );

        // Filter tabs
        fireEvent.click(screen.getByRole('button', { name: 'Published (1)' }));
        expect(screen.queryByText('Draft Post')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Drafts (1)' }));
        expect(screen.getByText('Draft Post')).toBeInTheDocument();
        expect(screen.queryByText('Published Post')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'All (2)' }));

        // Toggle draft -> published (success)
        mockActions.updateBlog.mockResolvedValueOnce({
            ...blogs[1],
            status: 'published',
            slug: 'draft-post',
        });
        fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
        await waitFor(() => {
            expect(mockActions.updateBlog).toHaveBeenCalledWith('b2', { status: 'published' });
        });

        // Toggle published -> draft (failure with and without message)
        mockActions.updateBlog.mockRejectedValueOnce({ message: 'Toggle failed' });
        fireEvent.click(screen.getAllByRole('button', { name: 'Unpublish' })[0]);
        await waitFor(() => {
            expect(screen.getByText('Toggle failed')).toBeInTheDocument();
        });

        mockActions.updateBlog.mockRejectedValueOnce({});
        fireEvent.click(screen.getAllByRole('button', { name: 'Unpublish' })[0]);
        await waitFor(() => {
            expect(screen.getByText('Failed to update blog status.')).toBeInTheDocument();
        });

        // Cancel delete confirmation
        vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        expect(mockActions.deleteBlog).not.toHaveBeenCalled();

        // Confirm delete -> API error (with and without message)
        vi.spyOn(window, 'confirm').mockReturnValue(true);
        mockActions.deleteBlog.mockRejectedValueOnce({ message: 'Delete failed' });
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        await waitFor(() => {
            expect(screen.getByText('Delete failed')).toBeInTheDocument();
        });

        mockActions.deleteBlog.mockRejectedValueOnce({});
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        await waitFor(() => {
            expect(screen.getByText('Failed to delete blog post.')).toBeInTheDocument();
        });

        // Confirm delete -> success removes post
        mockActions.deleteBlog.mockResolvedValueOnce({ id: 'b1', status: 'deleted' });
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        await waitFor(() => {
            expect(screen.queryByText('Published Post')).not.toBeInTheDocument();
        });
    });

    it('renders empty states and retries stats automatically when initial stats are null', async () => {
        mockActions.getAdminStats.mockResolvedValueOnce({
            visits: {
                total: 0,
                today: 0,
                last7Days: 0,
                last30Days: 0,
                dailySeries: null,
                topPages: null,
            },
            blogs: { total: 0, published: 0, drafts: 0, totalComments: 0, uniqueTags: 0 },
            portfolios: { total: 0, currentRoles: 0, uniqueCompanies: 0, uniqueTechCount: 0 },
        });

        const { unmount } = render(
            <AdminDashboard
                auth={ADMIN_AUTH}
                blogs={null}
                portfolios={[
                    { id: 'p-fb-1', title: 'Fallback Role', company: 'Acme', startDate: '2025-01-01', endDate: null },
                    { id: 'p-fb-2', title: 'No Company', company: '', startDate: '', endDate: '2024-01-01' },
                ]}
                stats={null}
                loadError="Offline"
            />
        );

        await waitFor(() => expect(mockActions.getAdminStats).toHaveBeenCalledTimes(1));
        expect(screen.getByText('Offline')).toBeInTheDocument();
        expect(screen.getByText('No posts in this view')).toBeInTheDocument();
        expect(
            screen.getByText('Daily traffic bars will appear once visit stats load.')
        ).toBeInTheDocument();
        expect(
            screen.getByText('Visits will appear here as readers browse public pages.')
        ).toBeInTheDocument();

        unmount();
        render(
            <AdminDashboard
                auth={ADMIN_AUTH}
                blogs={null}
                portfolios={null}
                stats={SAMPLE_STATS}
                loadError={null}
            />
        );
        expect(screen.getByText('No portfolio entries yet')).toBeInTheDocument();
    });
});
