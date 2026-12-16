import { describe, it, expect } from 'vitest';
import {
    formatBlogDate,
    estimateReadingTime,
    getAuthorInitials,
    resolveBlogCoverImage,
} from '../../helpers/blogUtils';

describe('helpers/blogUtils', () => {
    describe('formatBlogDate', () => {
        it('returns empty string for non-string or blank input', () => {
            expect(formatBlogDate(null)).toBe('');
            expect(formatBlogDate('   ')).toBe('');
        });

        it('formats valid ISO dates deterministically', () => {
            expect(formatBlogDate('2026-12-09T10:00:00.000Z')).toBe('Dec 9, 2026');
            expect(formatBlogDate('2026-01-05')).toBe('Jan 5, 2026');
        });

        it('falls back to sliced string on non-ISO or out-of-range month', () => {
            expect(formatBlogDate('December 2026')).toBe('December 2');
            expect(formatBlogDate('2026-13-01')).toBe('2026-13-01');
            expect(formatBlogDate('2026-00-01')).toBe('2026-00-01');
        });
    });

    describe('estimateReadingTime', () => {
        it('returns null for non-string, blank, or tag-only HTML', () => {
            expect(estimateReadingTime(null)).toBeNull();
            expect(estimateReadingTime('   ')).toBeNull();
            expect(estimateReadingTime('<p>   </p>')).toBeNull();
        });

        it('computes minimum 1 min read and scales with word count', () => {
            expect(estimateReadingTime('<p>Hello world</p>')).toBe('1 min read');
            const longText = `<p>${Array(441).fill('word').join(' ')}</p>`;
            expect(estimateReadingTime(longText)).toBe('3 min read');
        });
    });

    describe('getAuthorInitials', () => {
        it('returns AU for empty or non-string names', () => {
            expect(getAuthorInitials(null)).toBe('AU');
            expect(getAuthorInitials('  ')).toBe('AU');
        });

        it('extracts initials for single-word and multi-word names', () => {
            expect(getAuthorInitials('Guha')).toBe('GU');
            expect(getAuthorInitials('Guhaprasaanth Nandagopal')).toBe('GN');
            expect(getAuthorInitials('A B C')).toBe('AC');
        });
    });

    describe('resolveBlogCoverImage', () => {
        it('returns null for invalid blog objects', () => {
            expect(resolveBlogCoverImage(null)).toBeNull();
            expect(resolveBlogCoverImage('nope')).toBeNull();
        });

        it('resolves explicit cover fields in priority order', () => {
            expect(
                resolveBlogCoverImage({ coverImage: ' /images/blog/cover.jpg ' })
            ).toBe('/images/blog/cover.jpg');
            expect(
                resolveBlogCoverImage({
                    coverImage: 'javascript:alert(1)',
                    heroImage: 'https://cdn.example.com/a.jpg',
                })
            ).toBe('https://cdn.example.com/a.jpg');
        });

        it('optionally falls back to the first safe inline content image', () => {
            const blog = {
                content: '<p>Hi</p><img src="/images/blog/pic.jpg" alt="pic" />',
            };
            expect(resolveBlogCoverImage(blog)).toBeNull();
            expect(resolveBlogCoverImage(blog, { fallbackToContent: true })).toBe(
                '/images/blog/pic.jpg'
            );
            expect(
                resolveBlogCoverImage(
                    { content: '<img src="javascript:alert(1)" />' },
                    { fallbackToContent: true }
                )
            ).toBeNull();
            expect(
                resolveBlogCoverImage({ content: '<p>No images</p>' }, { fallbackToContent: true })
            ).toBeNull();
        });
    });
});
