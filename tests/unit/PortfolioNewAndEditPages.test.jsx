import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    createPortfolio: vi.fn(),
    getPortfolioById: vi.fn(),
    updatePortfolio: vi.fn(),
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
    createPortfolio: mocks.createPortfolio,
    getPortfolioById: mocks.getPortfolioById,
    updatePortfolio: mocks.updatePortfolio,
}));
vi.mock('../../components/layouts/BaseLayout', () => ({
    default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/BasePage', () => ({
    default: ({ children }) => <div>{children}</div>,
}));
vi.mock('../../components/portfolios/PortfolioCreateForm', () => ({
    default: ({ onSubmit, error, submitLabel }) => (
        <div>
            {error && <div role="alert">{error}</div>}
            <button
                type="button"
                onClick={() =>
                    onSubmit({ title: 'Eng' }, { setSubmitting: vi.fn() })
                }
            >
                {submitLabel}
            </button>
        </div>
    ),
    portfolioToFormValues: (p) => p,
    buildPortfolioPayload: (v) => v,
}));

import PortfolioNew from '../../pages/admin/create-portfolio';
import PortfolioEdit from '../../pages/portfolio/[id]/edit';

const ADMIN_AUTH = {
    isAuthenticated: true,
    user: { 'https://guhaprasaanth-portfolio.com/roles': ['admin'] },
};

describe('pages/admin/create-portfolio & pages/portfolio/[id]/edit', () => {
    beforeEach(() => {
        mocks.push.mockReset();
        mocks.createPortfolio.mockReset();
        mocks.getPortfolioById.mockReset();
        mocks.updatePortfolio.mockReset();
    });

    it('creates a portfolio and navigates or displays errors on PortfolioNew', async () => {
        render(<PortfolioNew auth={ADMIN_AUTH} />);

        mocks.createPortfolio.mockResolvedValueOnce({ id: 'p-99' });
        fireEvent.click(screen.getByRole('button', { name: 'Create Portfolio' }));
        await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/portfolio/p-99'));

        mocks.createPortfolio.mockResolvedValueOnce({});
        fireEvent.click(screen.getByRole('button', { name: 'Create Portfolio' }));
        await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/portfolios'));

        mocks.createPortfolio.mockRejectedValueOnce({ message: 'Bad input' });
        fireEvent.click(screen.getByRole('button', { name: 'Create Portfolio' }));
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Bad input'));

        mocks.createPortfolio.mockRejectedValueOnce({ error: 'Unauthorized' });
        fireEvent.click(screen.getByRole('button', { name: 'Create Portfolio' }));
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Unauthorized'));

        mocks.createPortfolio.mockRejectedValueOnce({});
        fireEvent.click(screen.getByRole('button', { name: 'Create Portfolio' }));
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Server Error!'));
    });

    it('hydrates PortfolioEdit via getInitialProps and handles missing id or fetch error', async () => {
        expect(await PortfolioEdit.getInitialProps({ query: {} })).toEqual({ portfolio: null });

        mocks.getPortfolioById.mockResolvedValueOnce({ id: 'p-1', company: 'Acme' });
        expect(await PortfolioEdit.getInitialProps({ query: { id: 'p-1' } })).toEqual({
            portfolio: { id: 'p-1', company: 'Acme' },
        });

        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mocks.getPortfolioById.mockRejectedValueOnce(new Error('404'));
        expect(await PortfolioEdit.getInitialProps({ query: { id: 'p-1' } })).toEqual({
            portfolio: null,
        });
        errSpy.mockRestore();
    });

    it('renders not-found state and updates existing portfolios on PortfolioEdit', async () => {
        const { rerender } = render(<PortfolioEdit auth={ADMIN_AUTH} portfolio={null} />);
        expect(screen.getByText('Portfolio Entry Not Found')).toBeInTheDocument();

        rerender(<PortfolioEdit auth={ADMIN_AUTH} portfolio={{ id: 'p-1', company: 'Acme' }} />);
        expect(screen.getByText('Edit Portfolio: Acme')).toBeInTheDocument();

        mocks.updatePortfolio.mockResolvedValueOnce({ id: 'p-1' });
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/portfolio/p-1'));

        mocks.updatePortfolio.mockRejectedValueOnce({ message: 'Invalid field' });
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Invalid field'));

        mocks.updatePortfolio.mockRejectedValueOnce({ error: 'Forbidden' });
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Forbidden'));

        mocks.updatePortfolio.mockRejectedValueOnce({});
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() =>
            expect(screen.getByRole('alert')).toHaveTextContent('Failed to update portfolio.')
        );

        // Guard branch when portfolio lacks id
        rerender(<PortfolioEdit auth={ADMIN_AUTH} portfolio={{ company: 'NoID' }} />);
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        expect(mocks.updatePortfolio).toHaveBeenCalledTimes(4);
    });
});
