import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    getPortfolios: vi.fn(),
    getPortfolioById: vi.fn(),
    deletePortfolio: vi.fn(),
}));

vi.mock('next/router', () => ({
    default: { push: mocks.push },
    withRouter: (Component) => Component,
}));

vi.mock('next/link', () => ({
    default: ({ href, children, ...rest }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

vi.mock('../../actions', () => ({
    getPortfolios: mocks.getPortfolios,
    getPortfolioById: mocks.getPortfolioById,
    deletePortfolio: mocks.deletePortfolio,
}));

vi.mock('../../components/layouts/BaseLayout', () => ({
    default: ({ children }) => <div>{children}</div>,
}));

vi.mock('../../components/BasePage', () => ({
    default: ({ children }) => <div>{children}</div>,
}));

import Portfolios from '../../pages/portfolios';
import PortfolioDetail from '../../pages/portfolio/[id]';

const ADMIN_AUTH = {
    isAuthenticated: true,
    user: { 'https://guhaprasaanth-portfolio.com/roles': ['admin'] },
};

describe('pages/portfolios', () => {
    beforeEach(() => {
        mocks.push.mockReset();
        mocks.getPortfolios.mockReset();
        mocks.deletePortfolio.mockReset();
    });

    it('loads portfolios via getInitialProps handling arrays, non-arrays, and errors', async () => {
        mocks.getPortfolios.mockResolvedValueOnce([{ id: 'p-1' }]);
        await expect(Portfolios.getInitialProps()).resolves.toEqual({
            portfolios: [{ id: 'p-1' }],
            loadError: false,
        });

        mocks.getPortfolios.mockResolvedValueOnce(null);
        await expect(Portfolios.getInitialProps()).resolves.toEqual({
            portfolios: [],
            loadError: false,
        });

        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mocks.getPortfolios.mockRejectedValueOnce(new Error('offline'));
        await expect(Portfolios.getInitialProps()).resolves.toEqual({
            portfolios: [],
            loadError: true,
        });
        expect(errSpy).toHaveBeenCalledTimes(1);
        errSpy.mockRestore();
    });

    it('renders unavailable and empty states cleanly', () => {
        const { unmount } = render(
            <Portfolios portfolios={null} loadError={true} auth={{ isAuthenticated: false }} />
        );
        expect(screen.getByText('Portfolios Unavailable')).toBeInTheDocument();
        unmount();

        render(<Portfolios portfolios={[]} loadError={false} auth={{ isAuthenticated: false }} />);
        expect(screen.getByText('No Matching Entries')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Show All' })).not.toBeInTheDocument();
    });

    it('filters by top tech pills, handles admin deletes (including empty-after-delete reset and errors)', async () => {
        const confirmSpy = vi.spyOn(window, 'confirm');
        const portfolios = [
            {
                id: 'p-1',
                company: 'Alpha Corp',
                jobTitle: 'Sr Engineer',
                title: 'Alpha Role',
                techStack: ['React', 'TypeScript', 'Next.js', 'Node.js', '  ', 'GraphQL'],
                highlights: ['Win'],
            },
            {
                id: 'p-2',
                company: 'Beta Inc',
                title: 'Beta Role',
                techStack: ['React', 'AWS', 'Docker', 'Redis', 'SQL', 'Python'],
            },
            {
                company: 'NoId Org',
                title: 'Fallback Role',
                techStack: null,
            },
        ];

        const ref = React.createRef();
        render(
            <Portfolios ref={ref} portfolios={portfolios} loadError={false} auth={ADMIN_AUTH} />
        );

        expect(screen.getByText('+ New Portfolio Entry').closest('a')).toHaveAttribute(
            'href',
            '/admin/create-portfolio'
        );

        // Guard branch for missing id
        await ref.current.handleDeletePortfolio({ company: 'NoId Org' });
        expect(mocks.deletePortfolio).not.toHaveBeenCalled();

        // Filter to GraphQL (only p-1)
        fireEvent.click(screen.getByRole('button', { name: 'GraphQL' }));
        expect(screen.getByText('Alpha Corp')).toBeInTheDocument();
        expect(screen.queryByText('Beta Inc')).not.toBeInTheDocument();

        // Cancel delete
        confirmSpy.mockReturnValueOnce(false);
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        expect(mocks.deletePortfolio).not.toHaveBeenCalled();

        // Delete error with message
        confirmSpy.mockReturnValueOnce(true);
        mocks.deletePortfolio.mockRejectedValueOnce({ message: 'Delete denied' });
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        await waitFor(() =>
            expect(screen.getByRole('alert')).toHaveTextContent('Delete denied')
        );

        // Delete error without message -> fallback
        confirmSpy.mockReturnValueOnce(true);
        mocks.deletePortfolio.mockRejectedValueOnce({});
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        await waitFor(() =>
            expect(screen.getByRole('alert')).toHaveTextContent(
                'Failed to delete portfolio entry.'
            )
        );

        // Delete succeeds -> active filter is now empty -> click Show All
        confirmSpy.mockReturnValueOnce(true);
        mocks.deletePortfolio.mockResolvedValueOnce({ deleted: true });
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        await waitFor(() =>
            expect(screen.getByText('No Matching Entries')).toBeInTheDocument()
        );

        fireEvent.click(screen.getByRole('button', { name: 'Show All' }));
        expect(screen.getByText('Beta Inc')).toBeInTheDocument();

        // Also cover portfolio.title fallback in confirm prompt when jobTitle is absent
        confirmSpy.mockReturnValueOnce(false);
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
        expect(confirmSpy).toHaveBeenLastCalledWith(
            'Delete "Beta Inc — Beta Role"? This cannot be undone.'
        );
        confirmSpy.mockRestore();
    });
});

describe('pages/portfolio/[id]', () => {
    beforeEach(() => {
        mocks.push.mockReset();
        mocks.getPortfolios.mockReset();
        mocks.getPortfolioById.mockReset();
        mocks.deletePortfolio.mockReset();
    });

    it('hydrates via getInitialProps for missing id, adjacent prev/next roles, absent id, and failures', async () => {
        await expect(PortfolioDetail.getInitialProps({ query: {} })).resolves.toEqual({
            portfolio: null,
            prevPortfolio: null,
            nextPortfolio: null,
        });

        const list = [{ id: 'p-1' }, { id: 'p-2' }, { id: 'p-3' }];
        mocks.getPortfolioById.mockResolvedValueOnce({ id: 'p-2' });
        mocks.getPortfolios.mockResolvedValueOnce(list);
        await expect(PortfolioDetail.getInitialProps({ query: { id: 'p-2' } })).resolves.toEqual({
            portfolio: { id: 'p-2' },
            prevPortfolio: { id: 'p-1' },
            nextPortfolio: { id: 'p-3' },
        });

        mocks.getPortfolioById.mockResolvedValueOnce({ id: 'p-1' });
        mocks.getPortfolios.mockResolvedValueOnce(list);
        await expect(PortfolioDetail.getInitialProps({ query: { id: 'p-1' } })).resolves.toEqual({
            portfolio: { id: 'p-1' },
            prevPortfolio: null,
            nextPortfolio: { id: 'p-2' },
        });

        mocks.getPortfolioById.mockResolvedValueOnce({ id: 'p-3' });
        mocks.getPortfolios.mockResolvedValueOnce(list);
        await expect(PortfolioDetail.getInitialProps({ query: { id: 'p-3' } })).resolves.toEqual({
            portfolio: { id: 'p-3' },
            prevPortfolio: { id: 'p-2' },
            nextPortfolio: null,
        });

        mocks.getPortfolioById.mockResolvedValueOnce({ id: 'p-99' });
        mocks.getPortfolios.mockResolvedValueOnce(list);
        await expect(PortfolioDetail.getInitialProps({ query: { id: 'p-99' } })).resolves.toEqual({
            portfolio: { id: 'p-99' },
            prevPortfolio: null,
            nextPortfolio: null,
        });

        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mocks.getPortfolioById.mockRejectedValueOnce(new Error('404'));
        mocks.getPortfolios.mockResolvedValueOnce(null);
        await expect(PortfolioDetail.getInitialProps({ query: { id: 'p-x' } })).resolves.toEqual({
            portfolio: null,
            prevPortfolio: null,
            nextPortfolio: null,
        });
        expect(errSpy).toHaveBeenCalledTimes(1);
        errSpy.mockRestore();
    });

    it('renders not-found state when portfolio is null', () => {
        render(<PortfolioDetail portfolio={null} auth={{ isAuthenticated: false }} />);
        expect(screen.getByText('Portfolio Entry Not Found')).toBeInTheDocument();
    });

    it('renders full case study with dates/durations, pager links, and admin edit/delete flow', async () => {
        const confirmSpy = vi.spyOn(window, 'confirm');
        const fullPortfolio = {
            id: 'p-10',
            title: 'Principal Frontend Lead',
            jobTitle: 'Sr Software Developer',
            company: 'JP Morgan Chase',
            companyWebsite: 'https://www.jpmorganchase.com/',
            location: 'Westerville, OH',
            summary: 'Unique summary text',
            description: 'Paragraph one.\n\nParagraph two.',
            highlights: ['Led architecture', 'Cut LCP by 40%'],
            techStack: ['React', 'TypeScript'],
            startDate: '2022-01-01',
            endDate: '2024-03-01',
        };

        render(
            <PortfolioDetail
                portfolio={fullPortfolio}
                prevPortfolio={{ id: 'p-11', company: 'Newer Co', jobTitle: 'Lead' }}
                nextPortfolio={{ id: 'p-9', company: 'Older Co', title: 'Engineer' }}
                auth={ADMIN_AUTH}
            />
        );

        expect(screen.getByText('Unique summary text')).toBeInTheDocument();
        expect(screen.getByText(/Jan 2022 — Mar 2024 \(2 yrs 3 mos\)/)).toBeInTheDocument();
        expect(screen.getByText('Edit Entry').closest('a')).toHaveAttribute(
            'href',
            '/portfolio/p-10/edit'
        );
        expect(screen.getByText('Newer Co').closest('a')).toHaveAttribute('href', '/portfolio/p-11');
        expect(screen.getByText('Older Co').closest('a')).toHaveAttribute('href', '/portfolio/p-9');

        confirmSpy.mockReturnValueOnce(false);
        fireEvent.click(screen.getByRole('button', { name: 'Delete Entry' }));
        expect(mocks.deletePortfolio).not.toHaveBeenCalled();

        confirmSpy.mockReturnValueOnce(true);
        mocks.deletePortfolio.mockRejectedValueOnce({ message: 'Forbidden' });
        fireEvent.click(screen.getByRole('button', { name: 'Delete Entry' }));
        await waitFor(() => expect(screen.getByText('Forbidden')).toBeInTheDocument());

        confirmSpy.mockReturnValueOnce(true);
        mocks.deletePortfolio.mockRejectedValueOnce({});
        fireEvent.click(screen.getByRole('button', { name: 'Delete Entry' }));
        await waitFor(() =>
            expect(screen.getByText('Failed to delete portfolio entry.')).toBeInTheDocument()
        );

        confirmSpy.mockReturnValueOnce(true);
        mocks.deletePortfolio.mockResolvedValueOnce({ deleted: true });
        fireEvent.click(screen.getByRole('button', { name: 'Delete Entry' }));
        await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/portfolios'));
        confirmSpy.mockRestore();
    });

    it('covers date/duration edge cases, minimal optional fields, and missing-id delete guard', async () => {
        const ref = React.createRef();
        const cases = [
            {
                id: 'c1',
                title: 'Singular Dur',
                company: 'Co1',
                startDate: '2022-01-01',
                endDate: '2022-12-01',
                summary: 'Same text',
                description: 'Same text',
                companyWebsite: 'javascript:alert(1)',
                prevPortfolio: { id: 'p-prev', company: 'PrevOnly', title: 'PrevRole' },
            },
            {
                id: 'c1b',
                title: 'Single Month',
                company: 'Co1b',
                startDate: '2022-01-01',
                endDate: '2022-01-01',
            },
            {
                id: 'c2',
                title: 'Invalid Dates',
                company: 'Co2',
                startDate: '2019-13',
                endDate: 'custom',
                nextPortfolio: { id: 'p-next', company: 'NextOnly', jobTitle: 'NextRole' },
            },
            {
                id: 'c3',
                title: 'Non-ISO Start',
                company: 'Co3',
                startDate: 'Early 2018',
                endDate: '2019-01-01',
            },
            {
                id: 'c4',
                title: 'Negative Range',
                company: 'Co4',
                startDate: '2023-05-01',
                endDate: '2023-01-01',
            },
            {
                id: 'c4b',
                title: 'Ongoing Role',
                company: 'Co4b',
                startDate: '2023-05-01',
                endDate: '',
                summary: 'Summary without description',
                description: '',
            },
            {
                title: 'Empty Fields',
                company: 'Co5',
                startDate: null,
                endDate: '',
            },
        ];

        const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
        for (const item of cases) {
            const { prevPortfolio = null, nextPortfolio = null, ...portfolio } = item;
            const { unmount } = render(
                <PortfolioDetail
                    ref={ref}
                    portfolio={portfolio}
                    prevPortfolio={prevPortfolio}
                    nextPortfolio={nextPortfolio}
                    auth={ADMIN_AUTH}
                />
            );
            if (!portfolio.id) {
                await ref.current.handleDelete();
                expect(mocks.deletePortfolio).not.toHaveBeenCalled();
            } else if (portfolio.id === 'c4b') {
                await ref.current.handleDelete();
                expect(confirmSpy).toHaveBeenLastCalledWith(
                    'Delete "Co4b — Ongoing Role"? This cannot be undone.'
                );
            }
            unmount();
        }
        confirmSpy.mockRestore();
    });
});
