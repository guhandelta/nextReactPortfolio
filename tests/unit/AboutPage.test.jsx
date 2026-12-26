import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const mockGetProfile = vi.hoisted(() => vi.fn());

vi.mock('next/link', () => ({
    default: ({ href, children, ...rest }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

vi.mock('../../actions', () => ({
    getProfile: mockGetProfile,
}));

vi.mock('../../components/layouts/BaseLayout', () => ({
    default: ({ children }) => <div>{children}</div>,
}));

vi.mock('../../components/BasePage', () => ({
    default: ({ children }) => <div>{children}</div>,
}));

import About from '../../pages/about';
import {
    SectionHeader,
    ChipList,
    SocialLinks,
    CurrentFocusPanel,
} from '../../components/about/AboutSections';
import aboutData from '../../data/aboutData.json';

describe('pages/about & components/about/AboutSections', () => {
    beforeEach(() => {
        mockGetProfile.mockReset();
    });

    it('loads profile via getInitialProps and falls back cleanly on error', async () => {
        mockGetProfile.mockResolvedValueOnce({ name: 'Guha' });
        await expect(About.getInitialProps()).resolves.toEqual({ profile: { name: 'Guha' } });

        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mockGetProfile.mockRejectedValueOnce(new Error('API down'));
        await expect(About.getInitialProps()).resolves.toEqual({ profile: null });
        expect(errSpy).toHaveBeenCalledTimes(1);
        errSpy.mockRestore();
    });

    it('renders full About page with fallback aboutData.json when profile is null', () => {
        render(<About profile={null} auth={{ isAuthenticated: false }} />);

        expect(screen.getByText(`Hi, I'm ${aboutData.fallbackProfile.name}`)).toBeInTheDocument();
        expect(screen.getByText(aboutData.sections.focusTitle)).toBeInTheDocument();
        expect(screen.getByText(aboutData.sections.principlesTitle)).toBeInTheDocument();
        expect(screen.getByText(aboutData.sections.impactTitle)).toBeInTheDocument();
        expect(screen.getByText(aboutData.sections.currentFocusTitle)).toBeInTheDocument();
        expect(screen.getByText(aboutData.outsideOfCode.title)).toBeInTheDocument();
        expect(screen.getByText(aboutData.contact.title)).toBeInTheDocument();
        expect(screen.getByAltText(aboutData.hero.portrait.alt)).toHaveAttribute(
            'src',
            aboutData.hero.portrait.src
        );
    });

    it('renders custom profile values, filters unsafe URLs, and handles empty fallback branches', () => {
        const customProfile = {
            name: '',
            headline: 'Staff Engineer',
            bio: 'Custom bio',
            openTo: '',
            tracks: [
                { title: 'Frontend', summary: 'UI systems', skills: ['React', 'Next.js'] },
                { title: '', summary: 'Untagged track', skills: [] },
            ],
            nowItems: [
                {
                    category: 'Video',
                    label: 'YouTube',
                    detail: 'New series',
                    url: 'https://www.youtube.com/guhandelta',
                },
                {
                    category: 'Unsafe',
                    label: '',
                    detail: 'Filtered link',
                    url: 'javascript:alert(1)',
                },
            ],
            socials: [
                { label: 'GitHub', url: 'https://github.com/guhandelta' },
                { label: 'BadLink', url: 'javascript:alert(1)' },
            ],
        };

        render(<About profile={customProfile} auth={{ isAuthenticated: false }} />);

        expect(screen.getByText(`Hi, I'm ${aboutData.fallbackProfile.name}`)).toBeInTheDocument();
        expect(screen.getByText('Staff Engineer')).toBeInTheDocument();
        expect(screen.getByText('Custom bio')).toBeInTheDocument();
        expect(screen.getByText('Watch →').closest('a')).toHaveAttribute(
            'href',
            'https://www.youtube.com/guhandelta'
        );
        expect(screen.queryByText('BadLink')).not.toBeInTheDocument();
        expect(screen.getByText(aboutData.fallbackProfile.openTo)).toBeInTheDocument();

        // Empty arrays trigger fallback branches in resolveArray
        render(
            <About
                profile={{
                    name: 'Guha',
                    headline: 'Engineer',
                    bio: 'Bio',
                    tracks: [],
                    nowItems: [],
                    socials: [],
                }}
                auth={{ isAuthenticated: false }}
            />
        );
        expect(screen.getAllByText(aboutData.fallbackProfile.tracks[0].title).length).toBeGreaterThanOrEqual(1);
    });

    it('covers standalone empty/optional branches in AboutSections helpers', () => {
        const { container } = render(
            <>
                <SectionHeader title="Solo Header" />
                <SectionHeader title="Linked Header" link={{ href: '/portfolios', label: 'See all' }} />
                <ChipList items={[]} containerClassName="c" chipClassName="chip" />
                <SocialLinks socials={null} className="s" />
                <SocialLinks socials={[]} className="s" />
                <CurrentFocusPanel title="Now" nowItems={[]} openTo="" />
            </>
        );

        expect(screen.getByText('Solo Header')).toBeInTheDocument();
        expect(screen.getByText('Linked Header')).toBeInTheDocument();
        expect(screen.getByText(/See all/).closest('a')).toHaveAttribute('href', '/portfolios');
        expect(screen.queryByText('Availability:')).not.toBeInTheDocument();
        expect(container.querySelector('.chip')).toBeNull();
    });
});
