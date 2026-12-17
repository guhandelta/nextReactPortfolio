import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    createBlog: vi.fn(),
    getUserBlogs: vi.fn(),
    updateBlog: vi.fn(),
}));

vi.mock('next/router', () => ({ default: { push: mocks.push } }));
vi.mock('next/link', () => ({
    default: ({ href, children, ...rest }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));
vi.mock('../../actions', () => ({
    createBlog: mocks.createBlog,
    getUserBlogs: mocks.getUserBlogs,
    updateBlog: mocks.updateBlog,
}));
vi.mock('../../components/layouts/BaseLayout', () => ({
    default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/BasePage', () => ({
    default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/blog/BlogEditorForm', () => ({
    default: ({ onSubmit, error, submitLabel }) => (
        <div>
            {error && <div role="alert">{error}</div>}
            <button
                type="button"
                onClick={() =>
                    onSubmit({
                        title: 'T',
                        subTitle: 'S',
                        content: '<p>C</p>',
                        tags: [],
                        status: 'published',
                    })
                }
            >
                {submitLabel}
            </button>
        </div>
    ),
    blogToFormValues: (b) => b,
}));

import BlogNew from '../../pages/blogs/new';
import BlogEdit from '../../pages/blogs/[id]/edit';

const ADMIN_AUTH = {
    isAuthenticated: true,
    user: { 'https://guhaprasaanth-portfolio.com/roles': ['admin'] },
};

describe('pages/blogs/new & pages/blogs/[id]/edit', () => {
    beforeEach(() => {
        mocks.push.mockReset();
        mocks.createBlog.mockReset();
        mocks.getUserBlogs.mockReset();
        mocks.updateBlog.mockReset();
    });

    it('creates published and draft posts and surfaces creation errors on BlogNew', async () => {
        render(<BlogNew auth={ADMIN_AUTH} />);

        mocks.createBlog.mockResolvedValueOnce({ status: 'published', slug: 'new-slug' });
        fireEvent.click(screen.getByRole('button', { name: 'Create Post' }));
        await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/blog/new-slug'));

        mocks.createBlog.mockResolvedValueOnce({ status: 'draft', slug: null });
        fireEvent.click(screen.getByRole('button', { name: 'Create Post' }));
        await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/blogs/dashboard'));

        mocks.createBlog.mockRejectedValueOnce({ message: 'Validation error' });
        fireEvent.click(screen.getByRole('button', { name: 'Create Post' }));
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Validation error'));

        mocks.createBlog.mockRejectedValueOnce({});
        fireEvent.click(screen.getByRole('button', { name: 'Create Post' }));
        await waitFor(() =>
            expect(screen.getByRole('alert')).toHaveTextContent('Failed to create blog post.')
        );
    });

    it('hydrates BlogEdit from /blogs/me and handles missing id, non-array, and errors', async () => {
        expect(await BlogEdit.getInitialProps({ query: {}, req: {} })).toEqual({ blog: null });

        mocks.getUserBlogs.mockResolvedValueOnce([{ id: 'b1', title: 'Found' }]);
        expect(await BlogEdit.getInitialProps({ query: { id: 'b1' }, req: {} })).toEqual({
            blog: { id: 'b1', title: 'Found' },
        });

        mocks.getUserBlogs.mockResolvedValueOnce([{ id: 'b2' }]);
        expect(await BlogEdit.getInitialProps({ query: { id: 'b1' }, req: {} })).toEqual({
            blog: null,
        });

        mocks.getUserBlogs.mockResolvedValueOnce(null);
        expect(await BlogEdit.getInitialProps({ query: { id: 'b1' }, req: {} })).toEqual({
            blog: null,
        });

        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mocks.getUserBlogs.mockRejectedValueOnce(new Error('401'));
        expect(await BlogEdit.getInitialProps({ query: { id: 'b1' }, req: {} })).toEqual({
            blog: null,
        });
        errSpy.mockRestore();
    });

    it('renders not-found state when blog is null and saves updates on BlogEdit', async () => {
        const { rerender } = render(<BlogEdit auth={ADMIN_AUTH} blog={null} />);
        expect(screen.getByText('Blog Post Not Found')).toBeInTheDocument();

        rerender(<BlogEdit auth={ADMIN_AUTH} blog={{ id: 'b1', title: 'My Post' }} />);
        expect(screen.getByText('My Post')).toBeInTheDocument();

        mocks.updateBlog.mockResolvedValueOnce({ status: 'published', slug: 'my-post' });
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/blog/my-post'));

        mocks.updateBlog.mockResolvedValueOnce({ status: 'draft', slug: null });
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/blogs/dashboard'));

        mocks.updateBlog.mockRejectedValueOnce({ message: 'Slug conflict' });
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Slug conflict'));

        mocks.updateBlog.mockRejectedValueOnce({});
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() =>
            expect(screen.getByRole('alert')).toHaveTextContent('Failed to update blog post.')
        );

        // Guard branch when blog lacks id
        rerender(<BlogEdit auth={ADMIN_AUTH} blog={{ title: 'No ID' }} />);
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        expect(mocks.updateBlog).toHaveBeenCalledTimes(4);
    });
});
