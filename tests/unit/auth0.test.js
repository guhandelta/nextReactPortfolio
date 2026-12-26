import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mocks = vi.hoisted(() => {
    const parseHash = vi.fn();
    const webAuthLogout = vi.fn();
    const authorize = vi.fn();
    const WebAuth = vi.fn(function MockWebAuth() {
        this.parseHash = parseHash;
        this.logout = webAuthLogout;
        this.authorize = authorize;
    });
    return {
        parseHash,
        webAuthLogout,
        authorize,
        WebAuth,
        cookiesSet: vi.fn(),
        cookiesGet: vi.fn(),
        cookiesRemove: vi.fn(),
        createRemoteJWKSet: vi.fn(() => 'JWKS_INSTANCE'),
        jwtVerify: vi.fn(),
    };
});

vi.mock('auth0-js', () => ({
    default: {
        WebAuth: mocks.WebAuth,
    },
}));

vi.mock('js-cookie', () => ({
    default: {
        set: mocks.cookiesSet,
        get: mocks.cookiesGet,
        remove: mocks.cookiesRemove,
    },
}));

vi.mock('jose', () => ({
    createRemoteJWKSet: mocks.createRemoteJWKSet,
    jwtVerify: mocks.jwtVerify,
}));

import auth0Client from '../../services/auth0';
const initialWebAuthCalls = mocks.WebAuth.mock.calls.slice();

describe('services/auth0.js', () => {
    const origDomain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN;
    const origClientId = process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID;
    const origAudience = process.env.NEXT_PUBLIC_AUTH0_AUDIENCE;

    beforeEach(() => {
        mocks.parseHash.mockReset();
        mocks.webAuthLogout.mockReset();
        mocks.authorize.mockReset();
        mocks.cookiesSet.mockReset();
        mocks.cookiesGet.mockReset();
        mocks.cookiesRemove.mockReset();
        mocks.jwtVerify.mockReset();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        if (origDomain === undefined) delete process.env.NEXT_PUBLIC_AUTH0_DOMAIN;
        else process.env.NEXT_PUBLIC_AUTH0_DOMAIN = origDomain;
        if (origClientId === undefined) delete process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID;
        else process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID = origClientId;
        if (origAudience === undefined) delete process.env.NEXT_PUBLIC_AUTH0_AUDIENCE;
        else process.env.NEXT_PUBLIC_AUTH0_AUDIENCE = origAudience;
    });

    it('initializes WebAuth with default browser config', () => {
        expect(initialWebAuthCalls[0][0]).toEqual(
            expect.objectContaining({
                domain: 'guhaprasaanth.auth0.com',
                clientID: 'vJ0vMVR0dBPAD3s4FHLVDnEoM3szvEb6',
                audience: 'https://guhaprasaanth.auth0.com/api/v2/',
                responseType: 'token id_token',
                scope: 'openid profile email',
            })
        );
    });

    it('handles authentication success, defaults, and errors in browser mode', async () => {
        // Parse error
        const authErr = new Error('hash error');
        mocks.parseHash.mockImplementationOnce((cb) => cb(authErr));
        await expect(auth0Client.handleAuthentication()).rejects.toBe(authErr);

        // Missing authResult
        mocks.parseHash.mockImplementationOnce((cb) => cb(null, null));
        await expect(auth0Client.handleAuthentication()).rejects.toThrow(
            'Auth0 did not return an ID token.'
        );

        // Missing idToken
        mocks.parseHash.mockImplementationOnce((cb) => cb(null, { idToken: '' }));
        await expect(auth0Client.handleAuthentication()).rejects.toThrow(
            'Auth0 did not return an ID token.'
        );

        // Full authResult with accessToken and explicit expiresIn
        const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1000000);
        mocks.parseHash.mockImplementationOnce((cb) =>
            cb(null, {
                idToken: 'id-tok-1',
                idTokenPayload: { sub: 'user-1' },
                accessToken: 'acc-tok-1',
                expiresIn: 1800,
            })
        );
        await expect(auth0Client.handleAuthentication()).resolves.toBeUndefined();
        expect(mocks.cookiesSet).toHaveBeenCalledWith(
            'user',
            { sub: 'user-1' },
            { path: '/', sameSite: 'lax' }
        );
        expect(mocks.cookiesSet).toHaveBeenCalledWith('jwt', 'id-tok-1', {
            path: '/',
            sameSite: 'lax',
        });
        expect(mocks.cookiesSet).toHaveBeenCalledWith('access_token', 'acc-tok-1', {
            path: '/',
            sameSite: 'lax',
        });
        expect(mocks.cookiesSet).toHaveBeenCalledWith('expiresAt', 1000000 + 1800 * 1000, {
            path: '/',
            sameSite: 'lax',
        });

        // Without accessToken and without expiresIn -> 7200 fallback
        mocks.cookiesSet.mockClear();
        mocks.parseHash.mockImplementationOnce((cb) =>
            cb(null, {
                idToken: 'id-tok-2',
                idTokenPayload: { sub: 'user-2' },
            })
        );
        await expect(auth0Client.handleAuthentication()).resolves.toBeUndefined();
        expect(mocks.cookiesSet).not.toHaveBeenCalledWith(
            'access_token',
            expect.anything(),
            expect.anything()
        );
        expect(mocks.cookiesSet).toHaveBeenCalledWith('expiresAt', 1000000 + 7200 * 1000, {
            path: '/',
            sameSite: 'lax',
        });
        nowSpy.mockRestore();
    });

    it('supports login and logout in browser mode and handles missing window fallback', () => {
        auth0Client.login();
        expect(mocks.authorize).toHaveBeenCalledTimes(1);

        auth0Client.logout();
        expect(mocks.cookiesRemove).toHaveBeenCalledTimes(4);
        expect(mocks.cookiesRemove).toHaveBeenCalledWith('user', { path: '/' });
        expect(mocks.cookiesRemove).toHaveBeenCalledWith('jwt', { path: '/' });
        expect(mocks.cookiesRemove).toHaveBeenCalledWith('access_token', { path: '/' });
        expect(mocks.cookiesRemove).toHaveBeenCalledWith('expiresAt', { path: '/' });
        expect(mocks.webAuthLogout).toHaveBeenCalledWith({
            returnTo: `${window.location.origin}/`,
            clientID: 'vJ0vMVR0dBPAD3s4FHLVDnEoM3szvEb6',
        });

        // Fallback origin when window is temporarily undefined while this.auth0 is truthy
        mocks.webAuthLogout.mockClear();
        try {
            vi.stubGlobal('window', undefined);
            auth0Client.logout();
        } finally {
            vi.unstubAllGlobals();
        }
        expect(mocks.webAuthLogout).toHaveBeenCalledWith({
            returnTo: 'http://localhost:4000/',
            clientID: 'vJ0vMVR0dBPAD3s4FHLVDnEoM3szvEb6',
        });
    });

    it('handles server-side initialization (window undefined) and custom env vars', async () => {
        vi.resetModules();
        process.env.NEXT_PUBLIC_AUTH0_DOMAIN = 'https://custom.auth0.com/';
        process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID = 'custom-cid';
        process.env.NEXT_PUBLIC_AUTH0_AUDIENCE = 'https://custom-api.example/';

        let serverAuth0;
        try {
            vi.stubGlobal('window', undefined);
            ({ default: serverAuth0 } = await import('../../services/auth0'));
        } finally {
            vi.unstubAllGlobals();
        }

        expect(serverAuth0.auth0).toBeNull();
        await expect(serverAuth0.handleAuthentication()).rejects.toThrow(
            'Auth0 client is only available in the browser.'
        );
        // Safe no-ops on server instance
        serverAuth0.login();
        serverAuth0.logout();
        expect(mocks.authorize).not.toHaveBeenCalled();
        expect(mocks.webAuthLogout).not.toHaveBeenCalled();
        expect(mocks.cookiesRemove).toHaveBeenCalledTimes(4);
    });

    it('verifies JWT tokens via verifyToken, clientAuth, and serverAuth', async () => {
        expect(await auth0Client.verifyToken('')).toBeUndefined();
        expect(await auth0Client.verifyToken(undefined)).toBeUndefined();

        const futureExp = Math.floor(Date.now() / 1000) + 3600;
        mocks.jwtVerify.mockResolvedValueOnce({ payload: { sub: 'u1', exp: futureExp } });
        await expect(auth0Client.verifyToken('valid-jwt')).resolves.toEqual({
            sub: 'u1',
            exp: futureExp,
        });

        // No exp claim -> accepted
        mocks.jwtVerify.mockResolvedValueOnce({ payload: { sub: 'u2' } });
        await expect(auth0Client.verifyToken('no-exp-jwt')).resolves.toEqual({ sub: 'u2' });

        // Expired exp claim -> rejected
        const pastExp = Math.floor(Date.now() / 1000) - 60;
        mocks.jwtVerify.mockResolvedValueOnce({ payload: { sub: 'u3', exp: pastExp } });
        await expect(auth0Client.verifyToken('expired-jwt')).resolves.toBeUndefined();

        // Verification error -> rejected
        mocks.jwtVerify.mockRejectedValueOnce(new Error('invalid signature'));
        await expect(auth0Client.verifyToken('bad-jwt')).resolves.toBeUndefined();

        // clientAuth
        mocks.cookiesGet.mockReturnValueOnce('client-jwt');
        mocks.jwtVerify.mockResolvedValueOnce({ payload: { sub: 'client' } });
        await expect(auth0Client.clientAuth()).resolves.toEqual({ sub: 'client' });

        // serverAuth with cookie, without cookie, and null req
        mocks.jwtVerify.mockResolvedValueOnce({ payload: { sub: 'server' } });
        await expect(
            auth0Client.serverAuth({ headers: { cookie: 'jwt=server-jwt' } })
        ).resolves.toEqual({ sub: 'server' });

        await expect(auth0Client.serverAuth({ headers: {} })).resolves.toBeUndefined();
        await expect(auth0Client.serverAuth(null)).resolves.toBeUndefined();
    });
});
