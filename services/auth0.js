import auth0 from 'auth0-js';
import Cookies from 'js-cookie';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { getCookieFromReq } from '../helpers/utils';

const domain = (process.env.NEXT_PUBLIC_AUTH0_DOMAIN || 'guhaprasaanth.auth0.com')
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
const clientID = process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || 'pcZ8trYSuvn2qMqE720lSdIPaBQPSHLE';
const audience = process.env.NEXT_PUBLIC_AUTH0_AUDIENCE || `https://${domain}/api/v2/`;

const JWKS = createRemoteJWKSet(new URL(`https://${domain}/.well-known/jwks.json`));

class Auth0 {
    constructor() {
        const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4000';

        this.auth0 = typeof window !== 'undefined'
            ? new auth0.WebAuth({
                domain,
                clientID,
                audience,
                redirectUri: `${origin}/callback`,
                responseType: 'token id_token',
                scope: 'openid profile email',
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

                const expiresInSeconds = Number(authResult.expiresIn) || 7200;
                const expiresAt = expiresInSeconds * 1000 + Date.now();
                const cookieOpts = { path: '/', sameSite: 'lax' };
                Cookies.set('user', authResult.idTokenPayload, cookieOpts);
                Cookies.set('jwt', authResult.idToken, cookieOpts);
                if (authResult.accessToken) {
                    Cookies.set('access_token', authResult.accessToken, cookieOpts);
                }
                Cookies.set('expiresAt', expiresAt, cookieOpts);
                resolve();
            });
        });
    }

    logout() {
        const removeOpts = { path: '/' };
        Cookies.remove('user', removeOpts);
        Cookies.remove('jwt', removeOpts);
        Cookies.remove('access_token', removeOpts);
        Cookies.remove('expiresAt', removeOpts);

        if (this.auth0) {
            const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4000';
            this.auth0.logout({
                returnTo: `${origin}/`,
                clientID,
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

        try {
            const { payload } = await jwtVerify(token, JWKS, {
                issuer: `https://${domain}/`,
                audience: clientID,
            });
            if (typeof payload.exp === 'number' && Date.now() >= payload.exp * 1000) {
                return undefined;
            }
            return payload;
        } catch {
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
