import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const auth0Mocks = vi.hoisted(() => ({
    login: vi.fn(),
    logout: vi.fn(),
}));

vi.mock('next/link', () => ({
    default: ({ href, children, ...rest }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

vi.mock('../../services/auth0', () => ({
    default: auth0Mocks,
}));

vi.mock('../../components/shared/ThemeSwitcher', () => ({
    default: () => <div data-testid="theme-switcher">ThemeSwitcher</div>,
}));

import Header from '../../components/shared/Header';

describe('components/shared/Header', () => {
    beforeEach(() => {
        auth0Mocks.login.mockReset();
        auth0Mocks.logout.mockReset();
    });

    it('renders all primary nav links and handles unauthenticated Login state', () => {
        render(<Header isAuthenticated={false} user={null} className="port-nav-default" />);

        expect(screen.getByText('Home').closest('a')).toHaveAttribute('href', '/');
        expect(screen.getByText('About').closest('a')).toHaveAttribute('href', '/about');
        expect(screen.getByText('Blog').closest('a')).toHaveAttribute('href', '/blog');
        expect(screen.getByText('Portfolio').closest('a')).toHaveAttribute('href', '/portfolios');
        expect(screen.getByText('Videos').closest('a')).toHaveAttribute('href', '/videos');
        expect(screen.getByText('CV').closest('a')).toHaveAttribute('href', '/cv');
        expect(screen.getByTestId('theme-switcher')).toBeInTheDocument();

        expect(screen.queryByText('Admin')).not.toBeInTheDocument();
        expect(screen.queryByText('Logout')).not.toBeInTheDocument();

        fireEvent.click(screen.getByText('Login'));
        expect(auth0Mocks.login).toHaveBeenCalledTimes(1);
    });

    it('hides Admin link for authenticated non-admin users and triggers Logout', () => {
        render(
            <Header
                isAuthenticated={true}
                user={{ 'https://guhaprasaanth-portfolio.com/roles': ['reader'] }}
                className="port-nav-default"
            />
        );

        expect(screen.queryByText('Login')).not.toBeInTheDocument();
        expect(screen.queryByText('Admin')).not.toBeInTheDocument();

        fireEvent.click(screen.getByText('Logout'));
        expect(auth0Mocks.logout).toHaveBeenCalledTimes(1);
    });

    it('renders Admin link (/admin) for authenticated admin users and toggles mobile menu', async () => {
        const { container } = render(
            <Header
                isAuthenticated={true}
                user={{ 'https://guhaprasaanth-portfolio.com/roles': ['admin'] }}
                className="port-nav-default"
            />
        );

        expect(screen.getByText('Admin').closest('a')).toHaveAttribute('href', '/admin');
        expect(screen.getByText('Logout')).toBeInTheDocument();

        const toggler = container.querySelector('.navbar-toggler');
        const collapse = container.querySelector('.navbar-collapse');
        expect(collapse).not.toHaveClass('show');

        fireEvent.click(toggler);
        await waitFor(() => expect(collapse).toHaveClass('show'));

        fireEvent.click(toggler);
        await waitFor(() => expect(collapse).not.toHaveClass('show'));
    });
});
