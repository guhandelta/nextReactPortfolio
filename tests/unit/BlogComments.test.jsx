import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
    login: vi.fn(),
    createBlogComment: vi.fn(),
    deleteBlogComment: vi.fn(),
}));

vi.mock('../../services/auth0', () => ({ default: { login: mocks.login } }));
vi.mock('../../actions', () => ({
    createBlogComment: mocks.createBlogComment,
    deleteBlogComment: mocks.deleteBlogComment,
}));

import BlogComments from '../../components/blog/BlogComments';

describe('components/blog/BlogComments', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        mocks.login.mockReset();
        mocks.createBlogComment.mockReset();
        mocks.deleteBlogComment.mockReset();
    });

    it('renders sign-in CTA for unauthenticated visitors and displays existing comments', () => {
        const comments = [
            {
                id: 'c1',
                userId: 'auth0|u1',
                authorName: 'Jane Reader',
                authorPicture: 'https://cdn.example.com/jane.jpg',
                content: 'Really helpful!',
                createdAt: '2026-12-16T10:00:00Z',
            },
            {
                id: 'c2',
                userId: 'auth0|u2',
                authorName: 'Bob Dev',
                authorPicture: '',
                content: 'Thanks for sharing.',
                createdAt: '2026-12-16T11:00:00Z',
            },
        ];

        render(
            <BlogComments
                slug="a11y-post"
                initialComments={comments}
                auth={{ isAuthenticated: false, user: null }}
            />
        );

        expect(screen.getByText('Discussion (2)')).toBeInTheDocument();
        expect(screen.getByText('Really helpful!')).toBeInTheDocument();
        expect(screen.getByAltText('Jane Reader')).toHaveAttribute(
            'src',
            'https://cdn.example.com/jane.jpg'
        );
        expect(screen.getByText('BD')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Sign In to Comment' }));
        expect(mocks.login).toHaveBeenCalledTimes(1);
    });

    it('validates comment length, posts comments for authenticated readers, and handles API errors', async () => {
        const readerAuth = {
            isAuthenticated: true,
            user: {
                sub: 'auth0|reader-1',
                name: 'Jane Reader',
                picture: 'https://cdn.example.com/jane.jpg',
            },
        };

        render(<BlogComments slug="a11y-post" initialComments={null} auth={readerAuth} />);
        expect(screen.getByText('No comments yet. Be the first to start the conversation!')).toBeInTheDocument();

        // Too short (< 2 chars)
        fireEvent.change(screen.getByPlaceholderText('Write a thoughtful comment...'), {
            target: { value: 'a' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Post Comment' }));
        expect(screen.getByRole('alert')).toHaveTextContent('at least 2 characters');

        // Too long (> 2000 chars)
        fireEvent.change(screen.getByPlaceholderText('Write a thoughtful comment...'), {
            target: { value: 'x'.repeat(2005) },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Post Comment' }));
        expect(screen.getByRole('alert')).toHaveTextContent('2000 characters or fewer');

        // Valid post -> API error with & without message
        fireEvent.change(screen.getByPlaceholderText('Write a thoughtful comment...'), {
            target: { value: 'Awesome article!' },
        });
        mocks.createBlogComment.mockRejectedValueOnce({ message: 'Rate limited' });
        fireEvent.click(screen.getByRole('button', { name: 'Post Comment' }));
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Rate limited'));

        mocks.createBlogComment.mockRejectedValueOnce({});
        fireEvent.click(screen.getByRole('button', { name: 'Post Comment' }));
        await waitFor(() =>
            expect(screen.getByRole('alert')).toHaveTextContent('Failed to post comment.')
        );

        // Valid post -> success appends comment & clears input
        mocks.createBlogComment.mockResolvedValueOnce({
            id: 'c-new',
            userId: 'auth0|reader-1',
            authorName: 'Jane Reader',
            authorPicture: 'https://cdn.example.com/jane.jpg',
            content: 'Awesome article!',
            createdAt: '2026-12-17T00:00:00Z',
        });
        fireEvent.click(screen.getByRole('button', { name: 'Post Comment' }));
        await waitFor(() => expect(screen.getByText('Awesome article!')).toBeInTheDocument());
        expect(screen.getByPlaceholderText('Write a thoughtful comment...').value).toBe('');
    });

    it('supports email/minimal user fallbacks, author self-delete, and admin moderation', async () => {
        // Email-only user posting
        const emailUserAuth = {
            isAuthenticated: true,
            user: { sub: 'auth0|sam', email: 'sam@example.com' },
        };
        const { rerender } = render(
            <BlogComments slug="a11y-post" initialComments={[]} auth={emailUserAuth} />
        );
        expect(screen.getByText('sam@example.com')).toBeInTheDocument();

        mocks.createBlogComment.mockResolvedValueOnce({
            id: 'c-sam',
            userId: 'auth0|sam',
            authorName: 'sam',
            authorPicture: '',
            content: 'From email account',
            createdAt: '2026-12-17T00:00:00Z',
        });
        fireEvent.change(screen.getByPlaceholderText('Write a thoughtful comment...'), {
            target: { value: 'From email account' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Post Comment' }));
        await waitFor(() => expect(mocks.createBlogComment).toHaveBeenCalledWith('a11y-post', {
            content: 'From email account',
            authorName: 'sam',
        }));

        // Minimal user (user: null while isAuthenticated: true)
        rerender(
            <BlogComments
                slug="a11y-post"
                initialComments={[]}
                auth={{ isAuthenticated: true, user: null }}
            />
        );
        expect(screen.getByText('Reader')).toBeInTheDocument();
        mocks.createBlogComment.mockResolvedValueOnce({
            id: 'c-anon',
            userId: 'auth0|anon',
            authorName: 'Reader',
            authorPicture: '',
            content: 'Minimal user post',
            createdAt: '2026-12-17T00:00:00Z',
        });
        fireEvent.change(screen.getByPlaceholderText('Write a thoughtful comment...'), {
            target: { value: 'Minimal user post' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Post Comment' }));
        await waitFor(() =>
            expect(mocks.createBlogComment).toHaveBeenLastCalledWith('a11y-post', {
                content: 'Minimal user post',
            })
        );

        // Admin moderation delete (cancel, error with/without message, and success)
        const adminAuth = {
            isAuthenticated: true,
            user: {
                sub: 'auth0|admin',
                'https://guhaprasaanth-portfolio.com/roles': ['admin'],
            },
        };
        rerender(<BlogComments slug="a11y-post" initialComments={[]} auth={adminAuth} />);

        vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        expect(mocks.deleteBlogComment).not.toHaveBeenCalled();

        vi.spyOn(window, 'confirm').mockReturnValue(true);
        mocks.deleteBlogComment.mockRejectedValueOnce({ message: 'Delete denied' });
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Delete denied'));

        mocks.deleteBlogComment.mockRejectedValueOnce({});
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        await waitFor(() =>
            expect(screen.getByRole('alert')).toHaveTextContent('Failed to delete comment.')
        );

        mocks.deleteBlogComment.mockResolvedValueOnce({ id: 'c-sam' });
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        await waitFor(() => expect(screen.queryByText('From email account')).not.toBeInTheDocument());
    });
});
