import { isSafeImageUrl } from './utils.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Deterministically formats an ISO date string (e.g. "2026-12-09T...") as "Dec 9, 2026"
 * without relying on environment locale/timezone, preventing SSR hydration mismatches.
 */
export const formatBlogDate = (dateString) => {
    if (typeof dateString !== 'string' || !dateString.trim()) {
        return '';
    }
    const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) {
        return dateString.slice(0, 10);
    }
    const year = match[1];
    const monthIndex = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    if (monthIndex < 0 || monthIndex > 11 || Number.isNaN(day)) {
        return dateString.slice(0, 10);
    }
    return `${MONTHS[monthIndex]} ${day}, ${year}`;
};

/**
 * Estimates reading time in minutes from HTML or plain text content.
 */
export const estimateReadingTime = (html) => {
    if (typeof html !== 'string' || !html.trim()) {
        return null;
    }
    const plainText = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!plainText) {
        return null;
    }
    const words = plainText.split(' ').length;
    const minutes = Math.max(1, Math.ceil(words / 220));
    return `${minutes} min read`;
};

/**
 * Extracts up to two uppercase initials from an author name.
 */
export const getAuthorInitials = (name) => {
    if (typeof name !== 'string' || !name.trim()) {
        return 'AU';
    }
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * Resolves a validated cover image URL from a blog object, if present.
 * When `fallbackToContent` is true, falls back to the first safe `<img src="...">` in `blog.content`
 * so listing cards automatically display a thumbnail without duplicating inline images on detail pages.
 */
export const resolveBlogCoverImage = (blog, { fallbackToContent = false } = {}) => {
    if (!blog || typeof blog !== 'object') {
        return null;
    }
    const candidates = [blog.coverImage, blog.coverImageUrl, blog.heroImage, blog.image];
    for (const candidate of candidates) {
        if (isSafeImageUrl(candidate)) {
            return candidate.trim();
        }
    }
    if (fallbackToContent && typeof blog.content === 'string') {
        const match = blog.content.match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i);
        if (match && isSafeImageUrl(match[1])) {
            return match[1].trim();
        }
    }
    return null;
};
