import auth0 from 'auth0-js';
import Cookies from 'js-cookie';
// UPGRADE (Next.js 7 -> 16): Replaced Node-only `jsonwebtoken` + manual `axios` JWKS fetching with `jose`.
// Next.js 11+ (webpack 5 / Turbopack) no longer polyfills Node.js core modules (`crypto`, `stream`, `util`)
// in browser bundles. `jose` uses standard Web Crypto APIs and runs natively on both client and server.
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { getCookieFromReq } from '../helper/utils';

const domain = 'guhaprasaanth.auth0.com';
const clientID = 'pcZ8trYSuvn2qMqE720lSdIPaBQPSHLE';
// UPGRADE (Next.js 7 -> 16): Remote JWKS resolver with built-in caching via `jose`.
const JWKS = createRemoteJWKSet(new URL(`https://${domain}/.well-known/jwks.json`));

class Auth0 {
    constructor() {
        // UPGRADE (Next.js 7 -> 16): Guard `auth0.WebAuth` instantiation for browser-only execution
        // so server-side rendering (SSR) never touches browser globals.
        this.auth0 = typeof window !== 'undefined'
            ? new auth0.WebAuth({
                domain,
                clientID,
                redirectUri: 'http://localhost:4000/callback',
                responseType: 'token id_token',
                scope: 'openid profile'
            })
            : null;

        this.login = this.login.bind(this);
        this.handleAuthentication = this.handleAuthentication.bind(this);
        this.logout = this.logout.bind(this);
    }

    handleAuthentication() {
        return new Promise((resolve, reject) => {
            if (!this.auth0) {
                reject(new Error('Auth0 client is only available in the browser.'));
                return;
            }
            this.auth0.parseHash((error, authResult) => {
                if (error) {
                    reject(error);
                    return;
                }

                if (!authResult || !authResult.idToken) {
                    reject(new Error('Auth0 did not return an ID token.'));
                    return;
                }

                const expiresAt = (authResult.expiresIn * 1000) + Date.now();
                Cookies.set('user', authResult.idTokenPayload);
                Cookies.set('jwt', authResult.idToken);
                Cookies.set('expiresAt', expiresAt);
                resolve();
            });
        });
    }

    logout() {
        Cookies.remove('user');
        Cookies.remove('jwt');
        Cookies.remove('expiresAt');

        if (this.auth0) {
            this.auth0.logout({
                returnTo: 'http://localhost:4000/',
                clientID
            });
        }
    }

    login() {
        if (this.auth0) {
            this.auth0.authorize();
        }
    }

    async verifyToken(token) {
        if (!token) {
            return undefined;
        }

        // UPGRADE (Next.js 7 -> 16): Verify JWT signature, issuer, and expiration isomorphically with `jose`.
        try {
            const { payload } = await jwtVerify(token, JWKS, {
                issuer: `https://${domain}/`
            });
            const expiresAt = payload.exp * 1000;
            return Date.now() < expiresAt ? payload : undefined;
        } catch (error) {
            return undefined;
        }
    }

    async clientAuth() {
        return this.verifyToken(Cookies.get('jwt'));
    }

    async serverAuth(req) {
        const token = req && req.headers && req.headers.cookie
            ? getCookieFromReq(req, 'jwt')
            : undefined;
        return this.verifyToken(token);
    }
}

const auth0Client = new Auth0();

export default auth0Client;
