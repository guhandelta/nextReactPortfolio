import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mockActions = vi.hoisted(() => ({
    getUserBlogs: vi.fn(),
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

import BlogDashboard from '../../pages/blogs/dashboard';

const ADMIN_AUTH = {
    isAuthenticated: true,
    user: { 'https://guhaprasaanth-portfolio.com/roles': ['admin'] },
};

describe('pages/blogs/dashboard', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        mockActions.getUserBlogs.mockReset();
        mockActions.updateBlog.mockReset();
        mockActions.deleteBlog.mockReset();
    });

    it('loads blogs in getInitialProps and handles array, non-array, and API error responses', async () => {
        mockActions.getUserBlogs.mockResolvedValueOnce([{ id: 'b1' }]);
        expect(await BlogDashboard.getInitialProps({ req: {} })).toEqual({
            blogs: [{ id: 'b1' }],
            loadError: null,
        });

        mockActions.getUserBlogs.mockResolvedValueOnce('unexpected');
        expect(await BlogDashboard.getInitialProps({ req: {} })).toEqual({
            blogs: [],
            loadError: null,
        });

        mockActions.getUserBlogs.mockRejectedValueOnce({ message: 'Forbidden' });
        expect(await BlogDashboard.getInitialProps({ req: {} })).toEqual({
            blogs: [],
            loadError: 'Forbidden',
        });

        mockActions.getUserBlogs.mockRejectedValueOnce({});
        expect(await BlogDashboard.getInitialProps({ req: {} })).toEqual({
            blogs: [],
            loadError: 'Unable to load your blog posts.',
        });
    });

    it('filters by All / Published / Drafts, toggles publish status, and soft-deletes posts', async () => {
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

        render(<BlogDashboard auth={ADMIN_AUTH} blogs={blogs} loadError={null} />);
        expect(screen.getByText('Published Post')).toBeInTheDocument();
        expect(screen.getByText('Draft Post')).toBeInTheDocument();
        expect(screen.getByText('View').closest('a')).toHaveAttribute('href', '/blog/pub-post');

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

        // Toggle published -> draft (failure with message & without message)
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

    it('renders empty state when blogs prop is empty or non-array', () => {
        render(<BlogDashboard auth={ADMIN_AUTH} blogs={null} loadError="Offline" />);
        expect(screen.getByText('Offline')).toBeInTheDocument();
        expect(screen.getByText('No posts in this view')).toBeInTheDocument();
    });
});
