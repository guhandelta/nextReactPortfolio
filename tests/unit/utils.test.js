import { describe, it, expect } from 'vitest';
import {
    getCookieFromReq,
    isSafeHttpUrl,
    isSafeImageUrl,
    sanitizeHtml,
} from '../../helpers/utils';

describe('helpers/utils', () => {
    describe('getCookieFromReq', () => {
        it('returns undefined when request or cookie header is missing', () => {
            expect(getCookieFromReq(null, 'jwt')).toBeUndefined();
            expect(getCookieFromReq({}, 'jwt')).toBeUndefined();
            expect(getCookieFromReq({ headers: {} }, 'jwt')).toBeUndefined();
        });

        it('returns undefined when key is not present', () => {
            const req = { headers: { cookie: 'foo=bar; baz=qux' } };
            expect(getCookieFromReq(req, 'jwt')).toBeUndefined();
        });

        it('extracts and decodes cookie values including embedded equals signs', () => {
            const req = { headers: { cookie: 'a=1; jwt=abc%3D%3D; z=2' } };
            expect(getCookieFromReq(req, 'jwt')).toBe('abc==');
        });

        it('returns raw value if URI decoding fails', () => {
            const req = { headers: { cookie: 'jwt=%E0%A4%A' } };
            expect(getCookieFromReq(req, 'jwt')).toBe('%E0%A4%A');
        });
    });

    describe('isSafeHttpUrl', () => {
        it('allows http and https URLs and rejects others', () => {
            expect(isSafeHttpUrl('https://example.com/a')).toBe(true);
            expect(isSafeHttpUrl('http://example.com')).toBe(true);
            expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
            expect(isSafeHttpUrl('ftp://example.com')).toBe(false);
            expect(isSafeHttpUrl('not-a-url')).toBe(false);
            expect(isSafeHttpUrl('')).toBe(false);
            expect(isSafeHttpUrl(null)).toBe(false);
        });
    });

    describe('isSafeImageUrl', () => {
        it('allows root-relative paths and http(s) URLs, rejects protocol-relative and invalid inputs', () => {
            expect(isSafeImageUrl('/images/blog/a.jpg')).toBe(true);
            expect(isSafeImageUrl('https://cdn.example.com/a.jpg')).toBe(true);
            expect(isSafeImageUrl('//evil.com/a.jpg')).toBe(false);
            expect(isSafeImageUrl('/images/has space.jpg')).toBe(false);
            expect(isSafeImageUrl('   ')).toBe(false);
            expect(isSafeImageUrl(123)).toBe(false);
        });
    });

    describe('sanitizeHtml', () => {
        it('returns empty string for non-string input', () => {
            expect(sanitizeHtml(null)).toBe('');
        });

        it('strips dangerous tags, event handlers, and unsafe URLs while adding lazy/async to imgs', () => {
            const dirty = [
                '<script>alert(1)</script>',
                '<iframe src="https://evil.com" />',
                '<p onclick="evil()">Hello</p>',
                '<a href="javascript:alert(1)">Bad</a>',
                '<a href=data:text/html,hi>Unquoted</a>',
                '<img src="/images/blog/a.jpg" alt="a" />',
                '<img src="/images/blog/b.jpg" loading="eager" decoding="sync" />',
            ].join('');

            const clean = sanitizeHtml(dirty);
            expect(clean).not.toContain('<script');
            expect(clean).not.toContain('<iframe');
            expect(clean).not.toContain('onclick');
            expect(clean).not.toContain('javascript:');
            expect(clean).not.toContain('data:text');
            expect(clean).toContain('loading="lazy"');
            expect(clean).toContain('decoding="async"');
            expect(clean).toContain('loading="eager" decoding="sync"');
        });
    });
});
