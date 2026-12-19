import axios from 'axios';
import Cookies from 'js-cookie';
import { getCookieFromReq } from '../helpers/utils';

const DEFAULT_API_ORIGIN = 'https://portfolio-api.next-hono-redis-quicksearch.workers.dev';
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_ORIGIN).replace(/\/+$/, '');
const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(API_ORIGIN);

const axiosInstance = axios.create({
    baseURL: `${API_ORIGIN}/api/v1/`,
    timeout: 10000,
    ...(isLocalApi ? { proxy: false } : {}),
});

const setAuthHeader = (req) => {
    // Prefer the Auth0 access_token (scoped to AUTH0_AUDIENCE for the Workers API),
    // falling back to the legacy jwt cookie if access_token is not set.
    const token = req
        ? getCookieFromReq(req, 'access_token') || getCookieFromReq(req, 'jwt')
        : Cookies.get('access_token') || Cookies.get('jwt');

    if (token) {
        return { headers: { Authorization: `Bearer ${token}` } };
    }
    return undefined;
};

const rejectPromise = (resError) => {
    if (resError && resError.response) {
        const { status, data } = resError.response;
        if (typeof data === 'string' && data.trim()) {
            return Promise.reject({ status, message: data.trim() });
        }
        if (data && typeof data === 'object') {
            if (typeof data.error === 'string') {
                return Promise.reject({ ...data, status, message: data.error });
            }
            if (data.error && Array.isArray(data.error.issues) && data.error.issues.length > 0) {
                const detail = data.error.issues
                    .map((issue) => `${issue.path?.join('.') || 'field'}: ${issue.message}`)
                    .join('; ');
                return Promise.reject({ ...data, status, message: detail });
            }
            return Promise.reject({
                ...data,
                status,
                message: data.message || data.detail || data.title || resError.message || 'Request failed',
            });
        }
        return Promise.reject({ status, message: resError.message || 'Request failed' });
    }

    return Promise.reject({
        message: resError?.message || 'Network error',
        cause: resError,
    });
};

// ---------------- Portfolios ----------------

export const getPortfolios = async (tech) => {
    const params = tech ? { tech } : undefined;
    return await axiosInstance
        .get('portfolios', { params })
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const getPortfolioById = async (id) => {
    return await axiosInstance
        .get(`portfolios/${encodeURIComponent(id)}`)
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const createPortfolio = async (portfolioData) => {
    return await axiosInstance
        .post('portfolios', portfolioData, setAuthHeader())
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const updatePortfolio = async (id, portfolioData) => {
    return await axiosInstance
        .patch(`portfolios/${encodeURIComponent(id)}`, portfolioData, setAuthHeader())
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const deletePortfolio = async (id) => {
    return await axiosInstance
        .delete(`portfolios/${encodeURIComponent(id)}`, setAuthHeader())
        .then((response) => response.data)
        .catch(rejectPromise);
};

// ---------------- Blogs ----------------

export const getBlogs = async (tag) => {
    const params = tag ? { tag } : undefined;
    return await axiosInstance
        .get('blogs', { params })
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const getBlogBySlug = async (slug) => {
    return await axiosInstance
        .get(`blogs/s/${encodeURIComponent(slug)}`)
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const getUserBlogs = async (req) => {
    return await axiosInstance
        .get('blogs/me', setAuthHeader(req))
        .then((response) => response.data)
        .catch(rejectPromise);
};

/**
 * Creates a new blog post (`POST /api/v1/blogs`, admin JWT required).
 * Defaults to `status: 'draft'` unless `blogData.status === 'published'`.
 *
 * @param {{ title: string, subTitle: string, content: string, tags?: string[], status?: 'draft'|'published' }} blogData
 */
export const createBlog = async (blogData) => {
    return await axiosInstance
        .post('blogs', blogData, setAuthHeader())
        .then((response) => response.data)
        .catch(rejectPromise);
};

/**
 * Partially updates a blog post (`PATCH /api/v1/blogs/:id`, admin JWT required).
 * Auto-generates a unique slug server-side the first time a draft transitions to `'published'`.
 *
 * @param {string} id - Blog UUID.
 * @param {Record<string, unknown>} blogData - Fields to update (at least one required).
 */
export const updateBlog = async (id, blogData) => {
    return await axiosInstance
        .patch(`blogs/${encodeURIComponent(id)}`, blogData, setAuthHeader())
        .then((response) => response.data)
        .catch(rejectPromise);
};

/**
 * Soft-deletes a blog post (`PATCH /api/v1/blogs/:id` with `{ status: 'deleted' }`).
 * The Workers API uses soft deletion so deleted slugs are excluded from both public and `/blogs/me` queries.
 *
 * @param {string} id - Blog UUID.
 */
export const deleteBlog = async (id) => {
    return await updateBlog(id, { status: 'deleted' });
};

/**
 * Fetches public reader comments for a published blog post (`GET /api/v1/blogs/s/:slug/comments`).
 *
 * @param {string} slug
 */
export const getBlogComments = async (slug) => {
    return await axiosInstance
        .get(`blogs/s/${encodeURIComponent(slug)}/comments`)
        .then((response) => response.data)
        .catch(rejectPromise);
};

/**
 * Posts a new comment on a published blog (`POST /api/v1/blogs/s/:slug/comments`).
 * Accepts any authenticated Auth0 user (email/password or OAuth); no admin role required.
 *
 * @param {string} slug
 * @param {{ content: string, authorName?: string, authorPicture?: string }} commentData
 */
export const createBlogComment = async (slug, commentData) => {
    return await axiosInstance
        .post(`blogs/s/${encodeURIComponent(slug)}/comments`, commentData, setAuthHeader())
        .then((response) => response.data)
        .catch(rejectPromise);
};

/**
 * Deletes a blog comment (`DELETE /api/v1/blogs/comments/:commentId`).
 * Permitted for the comment's author or an admin user.
 *
 * @param {string} commentId
 */
export const deleteBlogComment = async (commentId) => {
    return await axiosInstance
        .delete(`blogs/comments/${encodeURIComponent(commentId)}`, setAuthHeader())
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const uploadBlogImage = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const authConfig = setAuthHeader() || {};
    return await axiosInstance
        .post('uploads', formData, {
            ...authConfig,
            timeout: 30000,
        })
        .then((response) => response.data)
        .catch(rejectPromise);
};

// ---------------- Profile & Now ----------------

export const getProfile = async () => {
    return await axiosInstance
        .get('profile')
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const getProfileNow = async () => {
    return await axiosInstance
        .get('profile/now')
        .then((response) => response.data)
        .catch(rejectPromise);
};

// ---------------- Playground & Videos ----------------

export const getPlaygroundDemos = async (params) => {
    return await axiosInstance
        .get('playground', { params })
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const getPlaygroundDemoBySlug = async (slug) => {
    return await axiosInstance
        .get(`playground/${encodeURIComponent(slug)}`)
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const getVideos = async (params) => {
    return await axiosInstance
        .get('videos', { params })
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const getFeaturedVideos = async () => {
    return await axiosInstance
        .get('videos/featured')
        .then((response) => response.data)
        .catch(rejectPromise);
};

// ---------------- AI ----------------

export const getAiPrompts = async () => {
    return await axiosInstance
        .get('ai/prompts')
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const askAi = async (question) => {
    return await axiosInstance
        .post('ai/ask', { question, stream: false }, { timeout: 30000 })
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const checkRoleFit = async (payload) => {
    return await axiosInstance
        .post('ai/role-fit', payload, { timeout: 30000 })
        .then((response) => response.data)
        .catch(rejectPromise);
};

export const getBlogTldr = async (slug) => {
    return await axiosInstance
        .post('ai/tldr', { slug }, { timeout: 30000 })
        .then((response) => response.data)
        .catch(rejectPromise);
};

// ---------------- Analytics & Admin Stats ----------------

const INTERNAL_VISIT_PATH = /^\/(admin|callback|owner|secret|blogs)(\/|$)/i;

/**
 * Records a public page visit in Cloudflare D1 (`POST /api/v1/analytics/visit`).
 * Skips internal/admin routes and swallows failures so tracking never disrupts navigation.
 *
 * @param {string} path
 */
export const recordPageVisit = async (path) => {
    if (typeof path !== 'string') return null;
    const cleanPath = path.split(/[?#]/)[0].trim();
    if (!cleanPath.startsWith('/') || INTERNAL_VISIT_PATH.test(cleanPath) || /\/edit$/i.test(cleanPath)) {
        return null;
    }
    try {
        const response = await axiosInstance.post('analytics/visit', { path: cleanPath });
        return response.data;
    } catch {
        return null;
    }
};

/**
 * Fetches aggregated site visit, blog, comment, portfolio, and playground statistics
 * for `/admin` (`GET /api/v1/analytics/stats`, admin JWT required).
 *
 * @param {import('http').IncomingMessage} [req]
 */
export const getAdminStats = async (req) => {
    return await axiosInstance
        .get('analytics/stats', setAuthHeader(req))
        .then((response) => response.data)
        .catch(rejectPromise);
};

// Backwards-compatible alias for legacy /secret page (now backed by authenticated /blogs/me)
export const getSecretData = async (req) => {
    return await getUserBlogs(req);
};
