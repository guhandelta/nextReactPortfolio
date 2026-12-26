import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../components/layouts/BaseLayout', () => ({
    default: ({ children }) => <div data-testid="layout">{children}</div>,
}));

vi.mock('../../components/BasePage', () => ({
    default: ({ children }) => <div data-testid="page">{children}</div>,
}));

import withAuth from '../../components/hoc/withAuth';

describe('components/hoc/withAuth', () => {
    it('shows login message when unauthenticated or auth prop is omitted', () => {
        const Secret = () => <div>Top Secret</div>;
        const Wrapped = withAuth('admin')(Secret);

        const { rerender } = render(<Wrapped />);
        expect(screen.getByText(/Login to view this page/i)).toBeInTheDocument();

        rerender(<Wrapped auth={{ isAuthenticated: false, user: null }} />);
        expect(screen.getByText(/Login to view this page/i)).toBeInTheDocument();
    });

    it('shows unauthorized message when signed in without required role', () => {
        const Secret = () => <div>Top Secret</div>;
        const Wrapped = withAuth('admin')(Secret);

        render(
            <Wrapped
                auth={{
                    isAuthenticated: true,
                    user: { 'https://guhaprasaanth-portfolio.com/roles': ['viewer'] },
                }}
            />
        );
        expect(screen.getByText(/not authorized to access this page/i)).toBeInTheDocument();
    });

    it('renders wrapped component when authorized with role or when no role is required', () => {
        const Secret = ({ greeting }) => <div>{greeting}</div>;
        const AdminWrapped = withAuth('admin')(Secret);
        const AnyAuthWrapped = withAuth()(Secret);

        render(
            <AdminWrapped
                greeting="Hello Admin"
                auth={{
                    isAuthenticated: true,
                    user: { 'https://guhaprasaanth-portfolio.com/roles': ['admin'] },
                }}
            />
        );
        expect(screen.getByText('Hello Admin')).toBeInTheDocument();

        render(
            <AnyAuthWrapped
                greeting="Hello Member"
                auth={{ isAuthenticated: true, user: { sub: 'u1' } }}
            />
        );
        expect(screen.getByText('Hello Member')).toBeInTheDocument();
    });

    it('forwards getInitialProps when present on wrapped component', async () => {
        const WithProps = () => <div />;
        WithProps.getInitialProps = vi.fn().mockResolvedValue({ item: 42 });
        const WrappedWith = withAuth('admin')(WithProps);
        expect(await WrappedWith.getInitialProps({ req: {} })).toEqual({ item: 42 });

        const WithoutProps = () => <div />;
        const WrappedWithout = withAuth('admin')(WithoutProps);
        expect(await WrappedWithout.getInitialProps({ req: {} })).toEqual({});
    });
});
