import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';

const mocks = vi.hoisted(() => ({
    eventsOn: vi.fn(),
    eventsOff: vi.fn(),
    clientAuth: vi.fn(),
    serverAuth: vi.fn(),
    recordPageVisit: vi.fn(),
}));

vi.mock('next/router', () => ({
    default: {
        events: {
            on: mocks.eventsOn,
            off: mocks.eventsOff,
        },
    },
}));

vi.mock('next/document', () => ({
    Html: ({ lang, children }) => (
        <div data-testid="doc-html" data-lang={lang}>
            {children}
        </div>
    ),
    Head: ({ children }) => <div data-testid="doc-head">{children}</div>,
    Main: () => <div data-testid="doc-main" />,
    NextScript: () => <div data-testid="doc-next-script" />,
}));

vi.mock('../../services/auth0', () => ({
    default: {
        clientAuth: mocks.clientAuth,
        serverAuth: mocks.serverAuth,
    },
}));

vi.mock('../../actions', () => ({
    recordPageVisit: mocks.recordPageVisit,
}));

import MyApp from '../../pages/_app';
import Document from '../../pages/_document';
import { THEME_BOOT_SCRIPT } from '../../helpers/theme';

describe('pages/_app & pages/_document', () => {
    beforeEach(() => {
        mocks.eventsOn.mockReset();
        mocks.eventsOff.mockReset();
        mocks.clientAuth.mockReset();
        mocks.serverAuth.mockReset();
        mocks.recordPageVisit.mockReset();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('runs clientAuth and serverAuth properly in MyApp.getInitialProps', async () => {
        const PageWithProps = {
            getInitialProps: vi.fn().mockResolvedValue({ foo: 'bar' }),
        };
        mocks.clientAuth.mockResolvedValueOnce({ sub: 'client-user' });
        await expect(
            MyApp.getInitialProps({ Component: PageWithProps, router: {}, ctx: { req: {} } })
        ).resolves.toEqual({
            pageProps: { foo: 'bar' },
            auth: { user: { sub: 'client-user' }, isAuthenticated: true },
        });
        expect(PageWithProps.getInitialProps).toHaveBeenCalledTimes(1);

        // Browser path without Component.getInitialProps
        mocks.clientAuth.mockResolvedValueOnce(undefined);
        await expect(
            MyApp.getInitialProps({ Component: { getInitialProps: undefined }, router: {}, ctx: { req: {} } })
        ).resolves.toEqual({
            pageProps: {},
            auth: { user: undefined, isAuthenticated: false },
        });

        // Server path without Component.getInitialProps
        mocks.serverAuth.mockResolvedValueOnce(undefined);
        let serverResult;
        try {
            vi.stubGlobal('window', undefined);
            serverResult = await MyApp.getInitialProps({
                Component: {},
                router: {},
                ctx: { req: { headers: {} } },
            });
        } finally {
            vi.unstubAllGlobals();
        }
        expect(mocks.serverAuth).toHaveBeenCalledWith({ headers: {} });
        expect(serverResult).toEqual({
            pageProps: {},
            auth: { user: undefined, isAuthenticated: false },
        });
    });

    it('tracks initial page visit, listens to routeChangeComplete, and cleans up on unmount', () => {
        const DummyPage = ({ label, auth }) => (
            <div>
                {label}:{String(auth.isAuthenticated)}
            </div>
        );

        const { unmount } = render(
            <MyApp
                Component={DummyPage}
                pageProps={{ label: 'Home' }}
                auth={{ isAuthenticated: true }}
            />
        );

        expect(screen.getByText('Home:true')).toBeInTheDocument();
        expect(mocks.recordPageVisit).toHaveBeenCalledWith(window.location.pathname);
        expect(mocks.eventsOn).toHaveBeenCalledWith('routeChangeComplete', expect.any(Function));

        const handler = mocks.eventsOn.mock.calls[0][1];
        handler('/videos');
        expect(mocks.recordPageVisit).toHaveBeenLastCalledWith('/videos');

        unmount();
        expect(mocks.eventsOff).toHaveBeenCalledWith('routeChangeComplete', handler);
    });

    it('renders Document with color-scheme meta and theme boot script', () => {
        const html = renderToStaticMarkup(<Document />);
        expect(html).toContain('data-testid="doc-html"');
        expect(html).toContain('data-lang="en"');
        expect(html).toContain('data-testid="doc-main"');
        expect(html).toContain('data-testid="doc-next-script"');
        expect(html).toContain('<meta name="color-scheme" content="light dark"/>');
        expect(html).toContain(THEME_BOOT_SCRIPT);
    });
});
