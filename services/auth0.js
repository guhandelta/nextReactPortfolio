import auth0 from 'auth0-js';
import Cookies from 'js-cookie';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { getCookieFromReq } from '../helper/utils';

const domain = 'guhaprasaanth.auth0.com';
const clientID = 'pcZ8trYSuvn2qMqE720lSdIPaBQPSHLE';

class Auth0 {
    constructor() {
        this.auth0 = new auth0.WebAuth({
            domain,
            clientID,
            redirectUri: 'http://localhost:4000/callback',
            responseType: 'token id_token',
            scope: 'openid profile'
        });

        this.login = this.login.bind(this);
        this.handleAuthentication = this.handleAuthentication.bind(this);
        this.logout = this.logout.bind(this);
    }

    handleAuthentication() {
        return new Promise((resolve, reject) => {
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

        this.auth0.logout({
            returnTo: 'http://localhost:4000/',
            clientID
        });
    }

    login() {
        this.auth0.authorize();
    }

    async verifyToken(token) {
        if (!token) {
            return undefined;
        }

        const decodedToken = jwt.decode(token, { complete: true });
        if (!decodedToken) {
            return undefined;
        }

        const response = await axios.get(`https://${domain}/.well-known/jwks.json`);
        const jwk = response.data.keys.find(key => key.kid === decodedToken.header.kid);
        if (!jwk || !jwk.x5c || !jwk.x5c[0]) {
            return undefined;
        }

        const certificate = jwk.x5c[0].match(/.{1,64}/g).join('\n');
        const publicKey = `-----BEGIN CERTIFICATE-----\n${certificate}\n-----END CERTIFICATE-----\n`;

        try {
            const verifiedToken = jwt.verify(token, publicKey, {
                issuer: `https://${domain}/`
            });
            const expiresAt = verifiedToken.exp * 1000;
            return Date.now() < expiresAt ? verifiedToken : undefined;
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
