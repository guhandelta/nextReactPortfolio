import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('next/link', () => ({
    default: ({ href, children, ...rest }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

import PortfolioCard, {
    resolveCompanyLogoUrl,
    getCompanyMonogram,
} from '../../components/portfolios/PortfolioCard';

describe('components/portfolios/PortfolioCard', () => {
    it('resolves local vector SVG logos, favicon fallbacks, and monograms safely', () => {
        expect(resolveCompanyLogoUrl('https://www.jpmorganchase.com/')).toBe(
            '/images/logos/jpmorganchase.svg'
        );
        expect(resolveCompanyLogoUrl('', 'Stadium Sports')).toBe(
            '/images/logos/stadium-sports.svg'
        );
        expect(resolveCompanyLogoUrl('', 'Sri Krishna College of Engineering and Technology')).toBe(
            '/images/logos/skcet.png'
        );
        expect(resolveCompanyLogoUrl('', 'Essent Guaranty')).toBe(
            '/images/logos/essent.png'
        );
        expect(resolveCompanyLogoUrl('', 'FreeWire Technologies')).toBe(
            '/images/logos/freewire.png'
        );
        expect(resolveCompanyLogoUrl('', 'Express Scripts')).toBe(
            '/images/logos/express-scripts.png'
        );
        expect(resolveCompanyLogoUrl('', 'Blue Shield of California')).toBe(
            '/images/logos/blueshieldca.png'
        );
        expect(resolveCompanyLogoUrl('https://www.n2sglobal.com/', 'N2 Services')).toBe(
            '/images/logos/n2services.png'
        );
        expect(resolveCompanyLogoUrl('https://example.org/', 'Example Corp')).toBe(
            'https://www.google.com/s2/favicons?domain=example.org&sz=256'
        );
        expect(resolveCompanyLogoUrl('')).toBeNull();
        expect(resolveCompanyLogoUrl('javascript:alert(1)')).toBeNull();

        expect(getCompanyMonogram('FreeWire Technologies')).toBe('FT');
        expect(getCompanyMonogram('Cigna')).toBe('CI');
        expect(getCompanyMonogram('')).toBe('');
        expect(getCompanyMonogram(null)).toBe('');
    });

    it('returns null when portfolio prop is missing', () => {
        const { container } = render(<PortfolioCard portfolio={null} />);
        expect(container.firstChild).toBeNull();
    });

    it('renders full portfolio details, background logo with error fallback, capped tech chips (+N), and formatted dates', () => {
        const portfolio = {
            id: 'portfolio-19',
            title: 'Sr Software Developer',
            jobTitle: 'Sr Software Developer',
            company: 'JP Morgan Chase',
            companyWebsite: 'https://www.jpmorganchase.com/',
            location: 'Westerville, OH',
            summary: 'Building CTLX UI with React & TanStack Query.',
            description: 'Full description',
            highlights: ['Win 1', 'Win 2'],
            techStack: ['React', 'TypeScript', 'MDS Web UI', 'TanStack Query', 'RTL', 'Jest'],
            startDate: '2025-10-01',
            endDate: null,
        };

        const { container } = render(<PortfolioCard portfolio={portfolio} />);
        expect(screen.getByText('JP Morgan Chase')).toBeInTheDocument();
        expect(screen.getByText('Westerville, OH')).toBeInTheDocument();
        expect(screen.getByText('Oct 2025 – Present')).toBeInTheDocument();
        expect(screen.getByText('+2')).toBeInTheDocument();
        expect(screen.getByText('2 key highlights')).toBeInTheDocument();
        expect(screen.queryByText('Edit')).not.toBeInTheDocument();

        const bgLogo = container.querySelector('.portfolio-card-bg-logo img');
        expect(bgLogo).toBeInTheDocument();
        expect(bgLogo).toHaveAttribute('src', '/images/logos/jpmorganchase.svg');

        // If the logo image fails to load, it falls back cleanly to the company monogram
        fireEvent.error(bgLogo);
        expect(container.querySelector('.portfolio-card-bg-logo img')).not.toBeInTheDocument();
        expect(container.querySelector('.portfolio-card-bg-monogram')).toHaveTextContent('JM');
    });

    it('handles fallback fields, single highlight, non-ISO/invalid dates, and admin controls', () => {
        const onDelete = vi.fn();
        const portfolio = {
            id: 'p-1',
            title: 'Engineer',
            company: 'Acme',
            description: 'Desc only',
            highlights: ['Only one'],
            techStack: ['React'],
            startDate: '2020-13-01',
            endDate: 'custom-end',
        };

        const { rerender } = render(
            <PortfolioCard portfolio={portfolio} isAdmin={true} onDelete={onDelete} />
        );
        expect(screen.getByText('2020 – custom-end')).toBeInTheDocument();
        expect(screen.getByText('1 key highlight')).toBeInTheDocument();
        expect(screen.getByText('Edit').closest('a')).toHaveAttribute('href', '/portfolio/p-1/edit');

        fireEvent.click(screen.getByText('Delete'));
        expect(onDelete).toHaveBeenCalledWith(portfolio);

        // Also cover missing startDate, missing highlights/techStack, and missing onDelete handler
        rerender(
            <PortfolioCard
                portfolio={{
                    id: 'p-2',
                    title: 'Solo Role',
                    company: 'Beta',
                    description: 'Fallback desc',
                    startDate: '',
                    endDate: '',
                }}
                isAdmin={true}
            />
        );
        expect(screen.getByText('Beta')).toBeInTheDocument();
        expect(screen.getAllByText('Solo Role').length).toBeGreaterThanOrEqual(1);
        fireEvent.click(screen.getByText('Delete'));
    });
});
